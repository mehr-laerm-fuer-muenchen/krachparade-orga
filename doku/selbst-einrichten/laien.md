# Einrichten für Laien

Diese Anleitung hat zwei Teile. In **Teil 1** probierst du die App auf deinem eigenen Rechner aus, mit ausgedachten Daten. Kaputt machen kannst du dabei nichts. **Teil 2** bringt die App für dein Kollektiv ins Internet.

Nach den meisten Schritten steht, was du sehen solltest. Siehst du etwas anderes, schau erst unter [Hilfe](./betrieb#wenn-etwas-nicht-klappt) nach.

## Teil 1: Ausprobieren

### 1. Zwei Programme installieren

- **[Docker Desktop](https://www.docker.com/products/docker-desktop/)** startet fertig verpackte Programme, sogenannte Images. Unsere App ist so ein Image. Nach der Installation einmal öffnen und offen lassen.
- **[Git](https://git-scm.com/downloads)** lädt Dateien von GitHub, wo unser Code liegt. Bei der Installation kannst du alle Vorgaben lassen.

**Das solltest du jetzt sehen:** Docker Desktop ist offen und zeigt unten links „Engine running“.

### 2. Das Terminal öffnen

Im Terminal gibst du Befehle als Text ein. Kopiere die Befehle aus dieser Anleitung, füge sie ein und drücke Enter.

- **Windows:** Startmenü öffnen, „Git Bash“ tippen, Enter. Einfügen geht mit Rechtsklick → *Paste*.
- **Mac:** Cmd und Leertaste drücken, „Terminal“ tippen, Enter. Einfügen geht mit Cmd und V.

Prüfe, ob beide Programme da sind:

```bash
docker --version
git --version
```

**Das solltest du jetzt sehen:** zwei Zeilen mit Versionsnummern.

### 3. Die Dateien holen

```bash
git clone https://github.com/mehr-laerm-fuer-muenchen/krachparade-orga.git
cd krachparade-orga/selbst-einrichten
```

Der erste Befehl lädt den aktuellen Stand herunter, der zweite wechselt in den Ordner mit den Einrichtungs-Dateien. **Alle weiteren Befehle gibst du in diesem Ordner ein.**

**Das solltest du jetzt sehen:** Vor der Stelle, an der du tippst, steht `selbst-einrichten`.

### 4. Eine Datenbank anlegen

In der Datenbank speichert die App alles, was ihr eintragt. Wir nutzen Neon, der kostenlose Tarif reicht.

1. Auf [neon.com](https://neon.com) ein Konto anlegen.
2. Ein neues Projekt erstellen, Name zum Beispiel `krachparade-test`. Als Region **Frankfurt** wählen.
3. Auf **Connect** klicken und die Adresse kopieren, die mit `postgresql://` beginnt. Steht davor `psql`, lass das Wort und die Anführungszeichen weg.

::: warning Behandle diese Adresse wie ein Passwort
Darin steckt der Zugang zu deiner Datenbank. Nicht in Chats oder Mails schicken.
:::

### 5. Die Einstellungen ausfüllen

Kopiere die Vorlage:

```bash
cp einstellungen.beispiel.env einstellungen.env
```

Erzeuge einen geheimen Zufallswert. Damit sichert die App die Anmeldung ab:

```bash
openssl rand -base64 33
```

Öffne jetzt die Datei `einstellungen.env`:

- **Windows:** `notepad einstellungen.env`
- **Mac:** `open -e einstellungen.env`

Trage zwei Werte direkt hinter das `=` ein, ohne Leerzeichen:

- `DATABASE_URL=` die Adresse von Neon
- `AUTH_SECRET=` der Zufallswert

Den Rest lässt du, wie er ist. Speichern und schließen.

### 6. Die Datenbank vorbereiten

```bash
docker compose run --rm --build einrichten
```

Das legt die Tabellen an und füllt sie mit einem ausgedachten Beispiel: Ein Kollektiv plant eine Nacht im Club, mit Booking, Flyern, Awareness-Team und Abendkasse. Beim ersten Mal kann es ein paar Minuten dauern.

**Das solltest du jetzt sehen:** Die letzte Zeile lautet „Fertig. Die App kann jetzt gestartet werden.“ Fehlt ein Wert, sagt dir das Programm, welcher.

### 7. Die App starten

```bash
docker compose up -d
```

Öffne im Browser [http://localhost:3000/dev/login](http://localhost:3000/dev/login) und klicke auf eine der Testpersonen. „Kim Brenner“ ist Admin und darf alles.

**Das solltest du jetzt sehen:** den Plan der Clubnacht. Glückwunsch, deine eigene App läuft!

### Beenden und wieder starten

Beenden:

```bash
docker compose down
```

Wieder starten:

```bash
docker compose up -d
```

Deine Daten bleiben dabei erhalten, sie liegen bei Neon.

## Teil 2: Richtig benutzen

::: warning Hol dir für diesen Teil Hilfe, wenn …
- du noch nie einen Server benutzt hast,
- niemand von euch dauerhaft Updates und Sicherungen übernehmen kann.

Server im Internet werden ständig automatisch nach Schwachstellen abgesucht. Es braucht jemanden, der sich kümmert.
:::

::: danger Der Testmodus darf nie ins Internet
In Teil 1 kommst du ohne Passwort hinein. Auf einem öffentlichen Server könnte das jede Person. Deshalb steht unten `APP_ENV=production`. Ohne diese Zeile startet der Dienst nicht, der die App ins Internet bringt.
:::

### 1. Server und Domain besorgen

- Miete einen kleinen **Linux-Server (VPS)** mit **Ubuntu**, x86-Prozessor und mindestens 2 GB RAM. Der Anbieter schickt dir eine **IP-Adresse**, also die Nummer des Servers im Netz, und Zugangsdaten.
- Besorge eine **Domain** oder nimm eine, die ihr schon habt.
- Lege beim Domain-Anbieter einen **DNS-Eintrag** an: Typ `A`, Name zum Beispiel `orga`, Wert ist die IP-Adresse. Damit führt `orga.eure-domain.de` zu eurem Server. Bis das überall ankommt, können ein paar Stunden vergehen.
- Hat der Anbieter eine Firewall, müssen die Ports **80** und **443** offen sein.

### 2. Auf dem Server anmelden und Docker installieren

Im Terminal auf deinem Rechner, mit deiner IP-Adresse:

```bash
ssh root@DEINE-IP-ADRESSE
```

Ab jetzt laufen alle Befehle auf dem Server. Erst das System aktualisieren, dann Docker installieren:

```bash
apt update && apt upgrade -y && apt install -y git
curl -fsSL https://get.docker.com | sh
```

Die zweite Zeile lädt das offizielle Installations-Skript von Docker und führt es aus.

**Das solltest du jetzt sehen:** `docker --version` zeigt eine Versionsnummer.

### 3. Die Dateien holen

```bash
git clone https://github.com/mehr-laerm-fuer-muenchen/krachparade-orga.git
cd krachparade-orga/selbst-einrichten
cp einstellungen.beispiel.env einstellungen.env
```

### 4. Eine neue Datenbank anlegen

Lege bei Neon ein **zweites, leeres Projekt** an, zum Beispiel `krachparade-echt`. Die Datenbank aus Teil 1 enthält Testdaten und wird hier nicht angenommen.

### 5. Den Google-Login einrichten

Eure Mitglieder melden sich mit ihrem Google-Konto an. Dafür muss Google eure App kennen.

1. Die [Google Cloud Console](https://console.cloud.google.com) öffnen und oben ein neues Projekt anlegen.
2. **APIs & Services → OAuth consent screen:** Als Nutzertyp **External** wählen, Name und eure E-Mail-Adresse eintragen, unter *Authorized domains* eure Domain. Danach **Publish app** klicken. Sonst kommen nur einzeln eingetragene Testpersonen hinein.
3. **Credentials → Create credentials → OAuth client ID:** Typ **Web application**. Unter *Authorized redirect URIs* genau diese Adresse eintragen, mit eurer Domain:

   ```
   https://orga.eure-domain.de/api/auth/callback/google
   ```

4. **Client ID** und **Client Secret** brauchst du gleich.

Google baut diese Seiten ab und zu um. Heißt ein Knopf anders, such dort nach „OAuth“.

### 6. Die Einstellungen ausfüllen

Erzeuge einen **neuen** Zufallswert und öffne dann die Datei:

```bash
openssl rand -base64 33
nano einstellungen.env
```

| Zeile | Wert |
|---|---|
| `APP_ENV=` | `production` |
| `DATABASE_URL=` | Adresse der neuen Datenbank |
| `AUTH_SECRET=` | der neue Zufallswert |
| `ENABLE_DEV_LOGIN=` | leer, die `1` löschen |
| `DOMAIN=` | `orga.eure-domain.de`, ohne `https://` |
| `ADMIN_EMAILS=` | deine Google-Adresse |
| `AUTH_GOOGLE_ID=` | Client ID |
| `AUTH_GOOGLE_SECRET=` | Client Secret |

Speichern mit Strg und O, dann Enter. Schließen mit Strg und X.

### 7. Einrichten und starten

```bash
docker compose run --rm --build einrichten
docker compose --profile server up -d
```

**Das solltest du jetzt sehen:** `https://orga.eure-domain.de` zeigt die Startseite, ohne Warnung im Browser. Das Zertifikat für die Verschlüsselung holt sich der Server selbst, das kann eine Minute dauern.

### 8. Prüfen und Leute einladen

1. Auf **Anmelden** klicken und mit der Adresse aus `ADMIN_EMAILS` einloggen.
2. `https://orga.eure-domain.de/dev/login` öffnen. Dort muss ein **Fehler 404** kommen. Kommt etwas anderes, stoppe die App mit `docker compose --profile server down` und prüfe `APP_ENV`.
3. Unter **Einstellungen → Personen** die anderen mit ihrer Google-Adresse einladen.
4. Unter **Einstellungen → Ausgabe** den Namen und das Datum eurer Veranstaltung eintragen. Der Name steht danach auch im Menü.
5. Unter **Einstellungen → Euer Kollektiv** eure Namen, die Kontaktadresse den Link zu eurem Impressum und euren Datenschutztext eintragen. Die Datenschutzseite ist öffentlich und bleibt ohne euren Text leer.
6. [Euer Logo einsetzen](./betrieb#logo).

Lies danach, wie ihr die App [aktuell haltet und eure Daten sichert](./betrieb).
