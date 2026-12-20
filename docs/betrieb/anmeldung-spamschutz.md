# Spamschutz der öffentlichen Anmeldung (`/anmeldung`) und Voranmeldung (`/voranmeldung`)

Seit Spec 037 gibt es ein zweites öffentliches Formular: die Voranmeldung unter `/voranmeldung`. Sie hat **dieselben Schichten** wie die Anmeldung (Honeypot, signierter Start-Zeitpunkt, Turnstile, Zeitfenster, Duplikat-Check, Obergrenze) und nutzt dieselben Turnstile-Schlüssel. Das Rate-Limit in Traefik deckt beide Formulare ab (Abschnitt 2).

Das Formular unter `/anmeldung` ist ohne Login erreichbar und verschickt Bestätigungs-Mails von unserer Domain. Damit niemand es per Skript füllen kann (bis zu 300 Plätze, Spam-Mails an fremde Adressen), gibt es mehrere Schichten:

| Schicht | Wo | Was sie abfängt |
|---|---|---|
| Honeypot | App | einfache Bots, die jedes Feld ausfüllen |
| Signierter Start-Zeitpunkt | App (`src/lib/collectives/form-token.ts`) | Skripte, die schneller als 20 s absenden; die Uhr im Browser zählt nicht mehr |
| Cloudflare Turnstile | App (`src/lib/collectives/turnstile.ts`) | automatisierte Browser und Skripte ohne Mensch |
| Rate-Limit pro IP | Traefik (dynamische Konfiguration in Coolify, unten) | viele Anmeldungen von einer Adresse in kurzer Zeit |
| Zeitfenster, Duplikat-Check, Obergrenze | App | alles, was trotzdem durchkommt |

## 1. Turnstile einrichten (einmalig, vor dem Merge)

**Wichtig:** Mit `APP_ENV=production` und ohne Turnstile-Schlüssel nimmt `/anmeldung` nichts mehr an, die Seite zeigt dann „technisch nicht erreichbar“. Deshalb zuerst die Schlüssel in Coolify eintragen und danach mergen.

1. Bei Cloudflare anmelden (kostenloses Konto reicht) → **Turnstile** → **Add widget**.
2. Name `Krachparade Orga`, Hostname `krachparade-orga.de`. Widget-Modus **Managed**. Speichern.
3. Coolify → App → **Environment Variables** (Production):
   - `TURNSTILE_SITE_KEY` = Site Key
   - `TURNSTILE_SECRET_KEY` = Secret Key
4. In den Vorschauen braucht es keine Schlüssel, Turnstile ist dort dann aus. Wer es in einer Vorschau testen will, nimmt die Testschlüssel von Cloudflare. Sie lassen immer durch:
   - `TURNSTILE_SITE_KEY=1x00000000000000000000AA`
   - `TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA`
5. Redeploy, dann `/anmeldung` öffnen: Über dem Knopf „Verbindlich anmelden“ erscheint das Cloudflare-Kästchen. Bei geöffnetem Zeitfenster der Voranmeldung erscheint es auf `/voranmeldung` über „Unverbindlich voranmelden“ (dasselbe Widget, kein zweites nötig).

Den Start-Zeitpunkt signiert die App mit `AUTH_SECRET`. Dafür ist kein weiterer Schlüssel nötig. Wird `AUTH_SECRET` neu gesetzt, müssen offene Formulare einmal neu geladen werden. Die Eingaben bleiben dabei erhalten.

## 2. Rate-Limit in Traefik (Coolify)

Begrenzt **nur das Absenden** (POST auf `/anmeldung` und `/voranmeldung`) auf 5 Anfragen pro Minute und IP, mit eigenem Zähler je Formular. Seitenaufrufe bleiben unbegrenzt. Wird die Grenze überschritten, antwortet Traefik mit `429`, und das Formular zeigt „Das hat nicht geklappt. Bitte noch einmal versuchen.“

**Nicht als Container-Labels eintragen.** Mit „Label management: Managed manually“ bekommen auch die PR-Vorschauen dieselben Labels. Dann definieren zwei Container dieselben Router, Traefik verwirft sie („defined multiple times“) und das Rate-Limit ist aus. Im schlimmsten Fall landen echte Anmeldungen in einer Vorschau. Deshalb liegt das Rate-Limit in einer eigenen Datei beim Proxy, die nur für Production gilt.

1. **Labels zurück auf Coolify:** Coolify → App (Production) → **Configuration** → **General** → **Container Labels** → „Label management“ auf **Managed by Coolify**. Waren schon eigene Zeilen `anmeldung-…`/`voranmeldung-…` eingetragen, „Reset To Defaults“ drücken. Speichern und **Redeploy**.
2. **Service-Name ablesen:** In denselben Labels die Zeile
   ```
   traefik.http.services.https-0-<ID>.loadbalancer.server.port=3000
   ```
   suchen. Der Teil zwischen `services.` und `.loadbalancer` ist der Service-Name, z. B. `https-0-3n9cq20oj7dfxlmncxqccvvc`. Er bleibt gleich, solange die App nicht neu angelegt wird.
3. **Datei anlegen:** Coolify → **Servers** → Server → **Proxy** → **Dynamic Configurations** → **Add**. Name `ratelimit.yaml`, Inhalt unten. `<SERVICE>` zweimal durch den Service-Namen ersetzen, das `@docker` dahinter bleibt stehen. Speichern. Traefik liest die Datei sofort, ein Redeploy ist nicht nötig.
   ```yaml
   http:
     middlewares:
       anmeldung-ratelimit:
         rateLimit:
           average: 5
           period: 1m
           burst: 5
       voranmeldung-ratelimit:
         rateLimit:
           average: 5
           period: 1m
           burst: 5
     routers:
       anmeldung-post:
         rule: "(Host(`krachparade-orga.de`) || Host(`www.krachparade-orga.de`)) && Path(`/anmeldung`) && Method(`POST`)"
         entryPoints:
           - https
         priority: 1000
         middlewares:
           - anmeldung-ratelimit
         service: <SERVICE>@docker
         tls:
           certResolver: letsencrypt
       voranmeldung-post:
         rule: "(Host(`krachparade-orga.de`) || Host(`www.krachparade-orga.de`)) && Path(`/voranmeldung`) && Method(`POST`)"
         entryPoints:
           - https
         priority: 1000
         middlewares:
           - voranmeldung-ratelimit
         service: <SERVICE>@docker
         tls:
           certResolver: letsencrypt
   ```
   `@docker` sagt Traefik, dass der Service aus den Container-Labels kommt. Ohne das sucht Traefik ihn in der Datei und findet ihn nicht.
4. **Prüfen** (Git Bash). Die ersten 5 Antworten sind etwas anderes als `429` (meist `405`, weil das POST leer ist), danach kommt `429`:
   ```bash
   for i in $(seq 1 8); do curl -s -o /dev/null -w "%{http_code}\n" -X POST https://krachparade-orga.de/anmeldung; done
   for i in $(seq 1 8); do curl -s -o /dev/null -w "%{http_code}\n" -X POST https://krachparade-orga.de/voranmeldung; done
   ```
   Kommt nie `429`, in Coolify die Proxy-Logs ansehen (Servers → Proxy → Logs) und nach `ratelimit` oder `anmeldung` suchen. Typisch ist „service … does not exist“: dann stimmt der Service-Name nicht oder `@docker` fehlt.

Hinweise:
- Wird die App in Coolify neu angelegt, ändert sich die ID im Service-Namen. Dann Schritt 2 und 3 wiederholen.
- Die Vorschauen bekommen kein Rate-Limit. Ihre Router heißen anders und haben andere Hosts.
- Traefik sieht die echte IP der Besucher:innen direkt, weil kein CDN davor ist. Kommt später ein CDN oder ein Proxy davor (z. B. Cloudflare mit oranger Wolke), muss das Rate-Limit auf dessen Header umgestellt werden: unter `rateLimit` zusätzlich `sourceCriterion: { requestHeaderName: CF-Connecting-IP }`.
