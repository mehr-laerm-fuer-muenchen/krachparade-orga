# Images aus GitHub (Spec 040)

Ein Docker-Image ist die fertig gebaute App samt allem, was sie zum Laufen braucht. GitHub baut es nach jedem Merge, Coolify lädt es nur noch herunter und startet es. So braucht der Server (4 Kerne, 4 GB RAM) keinen Speicher mehr für Production-Builds. Die PR-Vorschauen baut Coolify weiter auf dem Server, bis auch sie umgestellt sind (Abschnitt „Vorschauen umstellen“).

## So läuft ein Merge

1. „Prüfungen“ läuft auf `main`.
2. Ist sie grün, startet der Workflow **„Image“** (`.github/workflows/image.yml`): bauen, Kurztest (`scripts/image-test.sh`), hochladen nach `ghcr.io/mehr-laerm-fuer-muenchen/krachparade-orga`.
3. Er wartet, bis „Schema Production“ fertig ist. War der letzte Lauf davon rot, geht nichts live.
4. Das Image bekommt den Namen `main`, Coolify bekommt Bescheid.
5. Der Workflow prüft, ob auf `krachparade-orga.de` wirklich der neue Commit läuft (`data-dpl-id` im HTML von `/login`).

Schritt 5 und der Bescheid an Coolify laufen nur, wenn die Repository-Variable `IMAGE_DEPLOY` auf `an` steht. Jedes Image heißt zusätzlich `sha-<Commit>`, die letzten 10 bleiben liegen.

Das Image ist öffentlich und enthält **keine Geheimnisse**. Die echten Werte stehen nur in Coolify.

## Einmalig umstellen

Nicht während der Anmeldephase. Vorher im netcup-SCP einen Snapshot anlegen.

**Vorbereiten (die Seite läuft dabei normal weiter)**

1. Der PR zu Spec 040 ist gemergt und der Workflow „Image“ war einmal grün. `IMAGE_DEPLOY` gibt es noch nicht.
2. GitHub → Organisation → **Packages** → `krachparade-orga` → **Package settings**: Sichtbarkeit **Public**. Sonst kann der Server das Image nicht laden.
3. Coolify → **+ New** → **Docker Image**: `ghcr.io/mehr-laerm-fuer-muenchen/krachparade-orga`, Tag `main`, Port `3000`.
4. Eine Test-Adresse eintragen, z. B. `https://neu.preview.krachparade-orga.de`.
5. Die **Vorschau-Werte** eintragen (Demo-Datenbank, `APP_ENV=preview`, `ENABLE_DEV_LOGIN=1`, `AUTH_SECRET`, `AUTH_TRUST_HOST=true`), alle nur zur Laufzeit.
6. RAM-Limit auf 1 GB setzen und deployen.
7. Testen: `/login`, `/dev/login` mit einem Test-Mitglied, Plan, Logo. Coolify zeigt „healthy“ (der Check steckt im Image und ruft `/login` auf).

**Umziehen (die Seite ist kurz weg)**

8. In der neuen App alle Variablen auf die Production-Werte der alten App stellen: `APP_ENV=production`, **ohne** `ENABLE_DEV_LOGIN`.
9. Bei der alten App die Domain `krachparade-orga.de` durch `https://preview.krachparade-orga.de` ersetzen, bei der neuen `krachparade-orga.de` eintragen, beide neu deployen. Ganz ohne Domain bekämen neue Vorschauen der alten App keine Adresse.
10. **Rate-Limit:** In den Labels der neuen App den Service-Namen ablesen und in `ratelimit.yaml` zweimal eintragen ([Anleitung](anmeldung-spamschutz.md), Abschnitt 2). Danach mit der Schleife dort prüfen, dass `429` kommt. Ohne diesen Schritt funktioniert das Absenden der Formulare nicht oder ist ungeschützt.
11. Prüfen: Google-Login klappt, `/dev/login` antwortet mit 404, `/kollektive` zeigt die echten Daten, eine Test-Anmeldung kommt samt Mail an (danach löschen).

**Automatik einschalten**

12. Coolify → **Keys & Tokens → API tokens**: neuer Token nur mit dem Recht **deploy**.
13. GitHub → Settings → Environments → `production` → zwei Secrets: `COOLIFY_WEBHOOK` (Deploy-Webhook der neuen App) und `COOLIFY_TOKEN`.
14. GitHub → Settings → Secrets and variables → Actions → **Variables**: `IMAGE_DEPLOY` = `an`.
15. Actions → **Image** → **Run workflow**. Der Lauf muss bis „Deploy“ grün sein.
16. Bei der alten App die automatischen Deploys von `main` abschalten. Sie bleibt zwei Wochen als Rückweg stehen. Die Vorschauen laufen weiter über sie, also nicht löschen.
17. Auf dem Server `docker stats --no-stream` ausführen und das Ergebnis im PR notieren.

## Vorschauen umstellen (Stufe 2)

Danach baut GitHub auch die Vorschauen. Zwei Workflows teilen sich die Arbeit:

| Workflow | Läuft | Macht |
|---|---|---|
| **„Vorschau-Image“** (`vorschau-image.yml`) | im PR, bei jedem Commit | Image bauen, Kurztest, hochladen nach `ghcr.io/mehr-laerm-fuer-muenchen/krachparade-orga-vorschau`. Kennt den Coolify-Token nicht. |
| **„Vorschau“** (`vorschau.yml`) | immer in der Fassung von `main` | Vorschau starten und prüfen, beim Schließen des PRs Vorschau und Images löschen |

**Wichtig:** Der Token für die Vorschauen darf in Coolify schreiben und löschen und gilt für das ganze Team, also auch für Production. Deshalb darf in `vorschau.yml` nie Code aus einem PR laufen (kein Checkout, keine Artefakte), und das Environment `vorschau` darf nur `main` nutzen. PRs aus Forks und von Dependabot bekommen keine Vorschau.

**Vorbereiten**

1. Coolify → **+ New** → **Docker Image**: `ghcr.io/mehr-laerm-fuer-muenchen/krachparade-orga-vorschau`, Tag `main` (den gibt es nicht, das ist Absicht), Port `3000`, Name `Krachparade Orga (Vorschauen)`. **Nicht deployen**, die App selbst läuft nie.
2. Domain `https://vorschau.krachparade-orga.de`, Port `3000`, „Memory limit“ und „Memory and swap limit“ je `512m`. Die Domain ist nur ein Platzhalter, damit es keinen Konflikt mit `https://preview.krachparade-orga.de` aus der alten App gibt. Die Meldung „DNS mismatch“ ist hier egal, die Vorschauen bekommen ihre Adresse aus der Vorlage in Schritt 3.
3. **Preview Deployments** einschalten, Vorlage `{{pr_id}}.preview.krachparade-orga.de`.
4. Variablen, im Production- **und** im Vorschau-Bereich **nur Demo-Werte**: `APP_ENV=preview`, `ENABLE_DEV_LOGIN=1`, `AUTH_TRUST_HOST=true`, `AUTH_SECRET`, `ADMIN_EMAILS`, `DATABASE_URL` der Demo-Datenbank. Nur zur Laufzeit.
5. GitHub → Settings → Environments → **New environment** `vorschau`. Unter „Deployment branches and tags“ **Selected branches and tags** wählen und nur `main` eintragen. Diesen Schritt **vor** dem Token machen.
6. Coolify → **Keys & Tokens → API tokens**: neuer Token `github-vorschau` mit `write`, `deploy` und `delete`, gültig 1 Jahr. In GitHub im Environment `vorschau` als **Secret** `COOLIFY_VORSCHAU_TOKEN` eintragen.
7. Im selben Environment zwei **Variablen**: `COOLIFY_URL` = `https://coolify.krachparade-orga.de` (ohne `/` am Ende) und `COOLIFY_VORSCHAU_APP` = ID der Vorschau-App. Die ID steht in Coolify in der Adresszeile hinter `application/`.

**Testen und umschalten**

8. Offene PRs schließen oder mergen, damit die alte App keine Vorschau mehr hat. Dann dort die **Preview Deployments** abschalten. Sonst wollen zwei Apps dieselbe Adresse.
9. GitHub → Settings → Secrets and variables → Actions → **Variables**: `IMAGE_VORSCHAU` = `an`.
10. Einen Test-PR öffnen. „Vorschau-Image“ und „Vorschau“ werden grün. Wird „Vorschau“ beim ersten Mal rot, ist das neue Paket vermutlich noch privat: Paket `krachparade-orga-vorschau` auf **Public** stellen und „Vorschau“ neu starten (**Re-run failed jobs**).
11. Prüfen: Die Vorschau läuft, der Dev-Login klappt und zeigt nur Demo-Daten. Im PR steht der Status „Vorschau“ mit Link.
12. Noch einen Commit schicken: Die Vorschau zeigt den neuen Stand. PR schließen: Vorschau und Images verschwinden. Das allerletzte Image eines Pakets behält GitHub.
13. Nach zwei Wochen ohne Probleme kann die alte App weg.

**Zurück:** `IMAGE_VORSCHAU` auf `aus`, übrige Vorschauen in der Vorschau-App löschen, in der alten App die Preview Deployments wieder einschalten.

## Zurück zu einer älteren Version

1. GitHub → Packages → `krachparade-orga`: den Namen `sha-…` der letzten guten Version kopieren.
2. Coolify → neue App → Tag `main` durch diesen Namen ersetzen → **Deploy**.
3. `IMAGE_DEPLOY` auf `aus` stellen, damit der nächste Merge nicht dazwischenfunkt.
4. Fehler per PR beheben, Tag zurück auf `main`, `IMAGE_DEPLOY` wieder auf `an`.

Das Datenbank-Schema bleibt dabei, wie es ist. Es kommen immer nur Tabellen und Spalten dazu, deshalb läuft auch eine ältere Version damit.

**Die ganze Umstellung zurücknehmen:** `IMAGE_DEPLOY` auf `aus`, Domain zurück auf die alte App, alten Service-Namen in `ratelimit.yaml` eintragen, automatische Deploys der alten App wieder einschalten.

## Wenn „Image“ oder „Vorschau“ rot ist

| Meldung | Was tun |
|---|---|
| Kurztest schlägt fehl | Die alte Version läuft weiter. Log ansehen, per PR beheben. |
| „Schema Production“ ist nicht grün | Erst das Schema klären, dann „Image“ von Hand neu starten. |
| „Vorschau“: Coolify antwortet mit `401` oder `403` | Token abgelaufen oder ohne die Rechte `write`, `deploy`, `delete`. |
| „Vorschau“ läuft nach 5 Minuten nicht | Ist das Paket `krachparade-orga-vorschau` öffentlich? Sonst die Deploy-Logs der Vorschau-App ansehen. |
| Läuft noch nicht die neue Version | In Coolify die Deploy-Logs ansehen. Oft konnte das Image nicht geladen werden. |

## Lokal ausprobieren

Docker Desktop muss laufen, Befehle für Git Bash:

```bash
docker build --build-arg NODE_VERSION="$(cat .node-version)" --build-arg GIT_SHA=test -t krachparade-orga .
bash scripts/image-test.sh krachparade-orga test
```
