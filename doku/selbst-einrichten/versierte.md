# Einrichten für technisch Versierte

Die App ist ein zustandsloser Container auf Port 3000, alle Daten liegen in Neon. Das Image enthält keine Datenbank-Werkzeuge. Tabellen und Startdaten legt deshalb der Dienst `einrichten` an, gebaut aus dem Git-Stand.

## Voraussetzungen

- Docker mit Compose v2, Git
- amd64 (auf Apple Silicon per Emulation)
- Ein Projekt bei [Neon](https://neon.com). Die App nutzt den HTTP-Treiber (`drizzle-orm/neon-http`), ein gewöhnliches Postgres genügt nicht.
- Für den Echtbetrieb: Domain und Google-OAuth-Client mit der Weiterleitung `https://<domain>/api/auth/callback/google`

## Ausprobieren

```bash
git clone https://github.com/mehr-laerm-fuer-muenchen/krachparade-orga.git
cd krachparade-orga/selbst-einrichten
cp einstellungen.beispiel.env einstellungen.env   # DATABASE_URL und AUTH_SECRET eintragen
docker compose run --rm --build einrichten
docker compose up -d
```

Dann [http://localhost:3000/dev/login](http://localhost:3000/dev/login) öffnen. Anderer Port: `KP_PORT=3100 docker compose up -d`.

Als Testdaten kommt die Planung einer Clubnacht hinein (`src/db/example-club.ts`), gerechnet ab dem Tag der Einrichtung.

## Echtbetrieb

Eine neue, leere Datenbank nehmen, `APP_ENV=production` setzen und `ENABLE_DEV_LOGIN` leeren. `einrichten` verweigert eine Datenbank mit Testdaten.

```bash
docker compose run --rm --build einrichten
docker compose --profile server up -d      # mit Caddy und Let's Encrypt
```

Das Profil `server` belegt die Ports 80 und 443. Caddy startet nur mit `APP_ENV=production`.

### Eigener Reverse-Proxy

Ohne Profil starten, dann lauscht die App nur auf `127.0.0.1:3000`. Der Proxy muss `X-Forwarded-Proto` und `Host` oder `X-Forwarded-Host` setzen. Daraus baut die App die Adresse für den Google-Login. Kein `AUTH_URL` setzen.

### Coolify und Ähnliches

Neue Ressource vom Typ *Docker Image*: `ghcr.io/mehr-laerm-fuer-muenchen/krachparade-orga`, Tag `main`, Port `3000`. Variablen aus der Tabelle eintragen, zusätzlich `AUTH_TRUST_HOST=true`. Die Datenbank vorher mit `einrichten` vorbereiten, das geht von jedem Rechner mit Docker aus.

## Umgebungsvariablen

| Variable | Nötig | Wirkung |
|---|---|---|
| `APP_ENV` | ja | `production`: nur Google-Login. `preview`: Testmodus, nie öffentlich |
| `DATABASE_URL` | ja | Verbindungsadresse von Neon |
| `AUTH_SECRET` | ja | signiert Sitzungen, mindestens 32 Zeichen. Ein neuer Wert meldet alle ab |
| `AUTH_TRUST_HOST` | ja | `true`, steht schon in `compose.yaml` |
| `ADMIN_EMAILS` | Echtbetrieb | Google-Adressen der Admins, mit Komma getrennt. Sie kommen immer hinein |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Echtbetrieb | OAuth-Client |
| `DOMAIN` | Profil `server` | Adresse für Caddy, ohne `https://` |
| `ENABLE_DEV_LOGIN` | Testmodus | `1` schaltet `/dev/login` ein, wirkt nur mit `APP_ENV=preview` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | nein | Bestätigungsmails der Formulare |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | nein | Bot-Schutz der Formulare. Fehlen sie, nehmen die Formulare mit `APP_ENV=production` nichts an |

### Formulare für Kollektive

`/anmeldung` und `/voranmeldung` sind ohne Login erreichbar und auf eine Demo mit Wagen zugeschnitten. Wer sie öffnen will, braucht:

1. Kontaktadresse und Datenschutztext unter **Einstellungen → Euer Kollektiv**. Vorher lehnt der Server das Öffnen ab.
2. Turnstile-Schlüssel und die SMTP-Variablen.
3. Ein Rate-Limit vor `POST /anmeldung` und `POST /voranmeldung`, das bringt das mitgelieferte Caddy nicht mit.

## Namen und Logo

Die Namen liegen in der Tabelle `app_settings`. `einrichten` legt sie neutral an, geändert werden sie in der App. Das Logo ist die Datei `public/mlfm-logo.png`, `compose.yaml` hängt sie in den Container ein, siehe [Euer Logo](./betrieb#logo). Ohne unser Compose, zum Beispiel mit Coolify, die eigene Datei nach `/app/public/mlfm-logo.png` einhängen.

## Feste Version

`main` ist immer der neueste Stand. Jedes Image heißt zusätzlich `sha-<Commit>`, mit der vollen Commit-Nummer. Git-Stand und Image gehören zusammen:

```bash
git checkout <commit>
KP_VERSION=sha-<commit> docker compose up -d
```

Wir heben nur die letzten 10 Images auf. Wer länger auf einer Version bleiben will, kopiert das Image in eine eigene Registry oder baut es selbst. Im Hauptordner:

```bash
docker build --build-arg NODE_VERSION="$(cat .node-version)" --build-arg GIT_SHA="$(git rev-parse HEAD)" -t krachparade-orga .
```

## Gut zu wissen

- **Healthcheck:** steckt im Image und ruft `/login` auf, ohne die Datenbank zu wecken.
- **`einrichten`:** darf beliebig oft laufen. Es ergänzt Tabellen und Spalten und bricht ab, sobald etwas gelöscht, umbenannt oder im Typ geändert würde. Startdaten kommen nur beim ersten Mal.
- **Benutzer im Container:** `node`, ohne Root-Rechte. Daten liegen nicht im Container, eingehängt wird nur das Logo.
- **Updates, Sicherung, Rückweg:** [Aktualisieren, sichern, Hilfe](./betrieb).
- **Am Code arbeiten:** Ohne Image geht es nach dem [README](https://github.com/mehr-laerm-fuer-muenchen/krachparade-orga#lokal-starten), eine lokale Datenbank steht in [`docker/`](https://github.com/mehr-laerm-fuer-muenchen/krachparade-orga/tree/main/docker).
