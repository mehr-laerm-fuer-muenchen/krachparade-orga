# Aktualisieren, sichern, Hilfe

Alle Befehle laufen im Ordner `krachparade-orga/selbst-einrichten`.

## Euer Logo einsetzen {#logo}

1. Speichert euer Logo als **PNG**, quadratisch und mindestens 200 × 200 Pixel. Die App zeigt es in einem Kreis auf weißem Grund.
2. Nennt die Datei `mlfm-logo.png` und ersetzt damit die vorhandene Datei im Ordner `krachparade-orga/public`. Der Name muss genau so bleiben, sonst findet die App sie nicht.
3. Startet die App neu:

   ```bash
   docker compose up -d --force-recreate app
   ```

Seht ihr noch das alte Logo, ladet die Seite mit Strg + F5 neu (Mac: Cmd + Shift + R). Das kleine Symbol im Browser-Tab steckt fest im Image und ändert sich nicht.

Liegt die App auf einem Server, kopiert ihr die Datei von eurem Rechner dorthin:

```bash
scp mlfm-logo.png root@DEINE-IP-ADRESSE:krachparade-orga/public/mlfm-logo.png
```

## Neue Version holen

Am besten einmal im Monat, und nicht am Tag vor eurer Demo. Vorher eine [Sicherung](#daten-sichern) anlegen.

```bash
git pull
docker compose pull app
docker compose run --rm --build einrichten
docker compose --profile server up -d
```

Die Befehle holen den neuen Git-Stand und das neue Image, ergänzen die Datenbank und starten die App neu. Eure Daten bleiben erhalten. Auf dem eigenen Rechner lässt du beim letzten Befehl `--profile server` weg. Euer Logo bleibt dabei erhalten. Nur wenn wir unseres einmal ändern, meldet `git pull` einen Konflikt: dann euer Logo woanders sichern, `git checkout ../public/mlfm-logo.png` eingeben, noch einmal `git pull` und das Logo wieder einsetzen.

Auf dem Server gehören auch die Updates des Systems dazu: `apt update && apt upgrade -y`.

## Daten sichern

Alle Daten der App liegen bei Neon, nicht auf dem Server.

- **Vor jedem Update:** In Neon unter **Branches** einen neuen Zweig anlegen, zum Beispiel `sicherung-2027-01-15`. Das ist eine Kopie der Datenbank zu diesem Zeitpunkt.
- **Zurückholen:** In Neon beim Hauptzweig **Restore** wählen und die Kopie angeben.
- **Außerhalb von Neon** (für technisch Versierte): `pg_dump` mit der direkten Adresse, also ohne `-pooler`. Die Datei enthält personenbezogene Daten, deshalb verschlüsselt ablegen.

Bewahrt auch den Inhalt von `einstellungen.env` sicher auf, zum Beispiel in einem Passwort-Manager.

## Zurück zu einer älteren Version

Die Namen der Versionen (`sha-…`) stehen auf der [Paket-Seite bei GitHub](https://github.com/mehr-laerm-fuer-muenchen/krachparade-orga/pkgs/container/krachparade-orga).

```bash
KP_VERSION=sha-NUMMER docker compose --profile server up -d
```

Die Datenbank bleibt, wie sie ist. Beim Aktualisieren kommen nur Tabellen und Spalten dazu, deshalb läuft auch eine ältere Version damit.

## Wenn etwas nicht klappt

| Was du siehst | Was hilft |
|---|---|
| `Cannot connect to the Docker daemon` oder `failed to connect to the docker API` | Docker Desktop ist nicht offen. Starten, kurz warten, Befehl wiederholen. |
| `einstellungen.env not found` | Du bist im falschen Ordner, oder die Vorlage ist noch nicht kopiert. |
| „Bitte einstellungen.env prüfen“ | Darunter steht, welcher Wert fehlt. |
| „In dieser Datenbank stehen Testdaten“ | Zum richtigen Benutzen ein neues, leeres Neon-Projekt anlegen. |
| `port is already allocated` | Ein anderes Programm nutzt Port 3000. Starte mit `KP_PORT=3100 docker compose up -d` und öffne `http://localhost:3100/dev/login`. |
| `/dev/login` zeigt beim Ausprobieren 404 | In `einstellungen.env` müssen `APP_ENV=preview` und `ENABLE_DEV_LOGIN=1` stehen. |
| Google meldet `redirect_uri_mismatch` | Die Adresse in der Google Cloud Console stimmt nicht genau. Achte auf `https` und die Domain. |
| „Dieses Google-Konto ist nicht für … freigeschaltet“ | Die Adresse steht nicht in `ADMIN_EMAILS` und wurde nicht eingeladen. |
| Die Seite ist nicht erreichbar oder der Browser warnt | Zeigt der DNS-Eintrag auf den Server? Sind die Ports 80 und 443 offen? Mehr steht in `docker compose logs caddy`. |

Nach jeder Änderung an `einstellungen.env` die App neu starten: noch einmal `docker compose up -d`, auf dem Server mit `--profile server`.

Was die App gerade meldet, zeigt:

```bash
docker compose logs --tail 50 app
```

Kommst du nicht weiter, öffne ein [Issue auf GitHub](https://github.com/mehr-laerm-fuer-muenchen/krachparade-orga/issues). **Schreib dort nie den Inhalt von `einstellungen.env` hinein**, Issues sind öffentlich.

## Alles wieder löschen

```bash
docker compose --profile server down -v
```

Danach das Projekt bei Neon löschen. Damit sind die Daten weg.
