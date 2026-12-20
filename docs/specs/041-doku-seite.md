# SPEC 041 – Doku-Seite und Anleitung zum Selbst-Einrichten

Freigabe: ☑
Go: Chat-Freigabe („bitte mit lizent adden“, „alles in einem Feature branch machen“), 20.12.2026 – samt MIT-Lizenz
Zweig: `agent/041-doku-seite` · Risikoklasse C (`.github/**`, `agents/**`, `AGENTS.md`, `.dockerignore`, `.gitignore`, `eslint.config.mjs`) · lokal · DB: kein neues Schema, der Seed nimmt Beispieldaten als Parameter

## Ziel

Es gibt eine öffentliche Doku-Seite, nach dem Vorbild von [isi-frontend](https://github.com/it-at-m/isi-frontend/tree/dev/docs). Sie erklärt, was die App kann, wie sie funktioniert und welche Technik dahintersteckt. Kollektive finden dort außerdem eine Anleitung, mit der sie die App für sich selbst einrichten: ein Weg für Laien, einer für technisch Versierte. Beide nutzen das fertige Docker-Image aus Spec 040 und den Stand aus Git.

## Nicht in dieser Spec

- Name, Logo, Kontaktadresse und Datenschutztext pro Kollektiv einstellbar machen (eigene Spec, siehe „Grenzen“).
- Andere Datenbanken als Neon auf einem Server.
- Images für ARM-Rechner (z. B. Raspberry Pi).
- Umzug der bestehenden Dateien in `docs/specs/` und `docs/betrieb/`.
- Englische Fassung.

## Entscheidungen vorab

1. **Ort:** GitHub Pages, Adresse `https://mehr-laerm-fuer-muenchen.github.io/krachparade-orga/`. Kostenlos, belastet den Server nicht und bleibt erreichbar, wenn die App ausfällt. Eine eigene Adresse wie `doku.krachparade-orga.de` geht später per DNS-Eintrag.
2. **Lizenz:** Das Repo hat keine. Ohne Lizenz dürfen Kollektive den Code zwar ansehen, aber nicht ohne Weiteres selbst betreiben. Vorschlag: **MIT** (erlaubt fast alles, kurz und verständlich), das Logo ausgenommen. Alle, die Code beigetragen haben, müssen zustimmen. **Ohne geklärte Lizenz geht der Teil „Selbst einrichten“ nicht online.**

## Umsetzung

### B1 · Doku-Projekt

- Neuer Ordner `doku/` mit [VitePress](https://vitepress.dev) (macht aus Markdown-Dateien eine Webseite), wie beim Vorbild. `docs/` bleibt für Specs und interne Betriebsanleitungen.
- Eigene `doku/package.json` und eigene Lock-Datei. Die Pakete der App und das Image ändern sich dadurch nicht.
- Deutsch, Suche ohne externen Dienst, keine Schriften oder Skripte von Dritten, `noindex` wie in der App, ruhiger Stil mit dem Forest-Grün der App, helles und dunkles Design.
- Fußzeile: GitHub-Repo, Datenschutzerklärung der App und ein Hinweis, dass GitHub die Seite ausliefert und dabei IP-Adressen verarbeitet.

### B2 · Seiten

| Seite | Inhalt |
|---|---|
| Start | Was ist das, für wen, Einstieg in die drei Bereiche |
| So funktioniert die App | Plan rückwärts vom Tag der Krachparade, AKs, Protokolle mit Beschlüssen und To-dos, „Meine Aufgaben“, Voranmeldung und Anmeldung der Kollektive, Rollen (Admin, Mitglied) |
| Technik | Next.js, React, TypeScript, Tailwind, Drizzle, Neon, Auth.js, Zod, Vitest, Playwright, Docker, Coolify; je ein Satz, wofür. Schaubild: Browser → App → Datenbank, Google-Login, Mail |
| Vom Code zur Live-Seite | Spec, Pull Request, Prüfungen, Image, Deploy |
| Selbst einrichten: Überblick | Welcher Weg passt, was man braucht, Kosten, Grenzen |
| Selbst einrichten: für Laien | B4 |
| Selbst einrichten: für technisch Versierte | B5 |
| Aktualisieren, sichern, Hilfe | Neue Version holen, Backup, häufige Fehler |

Screenshots nur mit ausgedachten Daten aus dem Seed. Keine internen Adressen, Zugänge oder Server-Details.

### B3 · Dateien zum Selbst-Einrichten

Neuer Ordner `selbst-einrichten/`:

- `compose.yaml` mit drei Diensten:
  - `app`: fertiges Image `ghcr.io/mehr-laerm-fuer-muenchen/krachparade-orga:main`.
  - `einrichten`: läuft einmal und beendet sich. Nutzt den Git-Stand, legt die Tabellen an und spielt die Stammdaten ein. Nötig, weil das Image dafür keine Werkzeuge enthält. So muss niemand Node oder pnpm installieren.
  - `caddy`: nur auf einem Server, holt automatisch das HTTPS-Zertifikat.
- `einstellungen.beispiel.env`: Vorlage mit erklärten, leeren Werten. Die ausgefüllte `einstellungen.env` steht in `.gitignore` und `.dockerignore`.
- Testdaten zum Ausprobieren (Wunsch im Chat, 20.12.2026): die Planung einer Clubnacht statt der Krachparade, in `src/db/example-club.ts`. Die Daten rechnen sich ab dem Tag der Einrichtung. Der normale Seed bleibt gleich, weil die Klicktests an ihm hängen.
- `einrichten` ergänzt nur. Würde etwas gelöscht oder umbenannt, bricht es ab (Logik aus `scripts/db-push-ci.ts` wiederverwenden, falls sie ohne GitHub läuft).

### B4 · Weg für Laien

Jeder Fachbegriff wird beim ersten Mal erklärt, jeder Befehl steht zum Kopieren da, nach jedem Schritt steht „Das solltest du jetzt sehen“.

1. **Ausprobieren auf dem eigenen Rechner** (Windows und Mac): Docker Desktop und Git installieren, kostenloses Neon-Projekt anlegen, Git-Stand holen, Vorlage ausfüllen, starten, `http://localhost:3000` öffnen. Mit Testdaten und Dev-Login, also ohne Google-Konto.
2. **Richtig benutzen:** kleiner Server mit eigener Domain, **neue, leere** Datenbank, Google-Login, erster Admin.
3. Deutlicher Hinweis: Der Testmodus (`APP_ENV=preview`, Dev-Login) darf nie auf einen öffentlichen Server. Dort käme jede Person ohne Passwort hinein.
4. Kasten „Hol dir Hilfe, wenn …“: Für Teil 2 braucht es jemanden, der sich dauerhaft um Updates und Backups kümmert.

### B5 · Weg für technisch Versierte

Kurz und ohne Grundlagen: Voraussetzungen, Befehle am Stück, Tabelle aller Umgebungsvariablen (Pflicht, optional, Wirkung), Betrieb hinter Traefik, Caddy oder Coolify, feste Version über `sha-<Commit>` mit passendem Git-Stand, Update, Rückweg, Healthcheck, Rate-Limit, Entwicklung ohne Image (Verweis auf README und `docker/README.md`).

### Grenzen, die offen in der Anleitung stehen

- **Server braucht Neon:** Die App spricht nur das HTTP-Protokoll von Neon. Ein normales Postgres reicht auf einem Server nicht.
- **Startdaten:** AKs, Aufgabenbereiche und Plan beginnen im Echtbetrieb mit unserer Vorlage. Namen, Kontakt und Datenschutztext sind seit Spec 042 einstellbar, das Logo wird als Datei getauscht.
- **Öffentliche Anmeldeformulare** passen nur zu einer Demo mit Wagen. Sie bleiben zu, bis Kontaktadresse und Datenschutztext eingetragen sind (Spec 042), und brauchen Turnstile-Schlüssel.
- **Datenschutz:** Wer die App betreibt, ist selbst für die gespeicherten Daten verantwortlich.
- **Nur x86-Server (amd64).** Macs mit Apple-Chip führen das Image über die Emulation von Docker Desktop aus.
- **Alte Images:** Nur die letzten 10 Versionen bleiben abrufbar.

### B6 · Veröffentlichen

- Neuer Workflow `.github/workflows/doku.yml`: baut bei Pull Requests, die `doku/**` ändern (zur Kontrolle, ohne Veröffentlichung), und veröffentlicht nach dem Merge auf `main`. Tote interne Links machen den Build rot.
- Nur der Veröffentlichungs-Job bekommt `pages: write` und `id-token: write`. Keine Secrets.
- Einmalig von Hand (Admin): GitHub → Settings → Pages → Source: **GitHub Actions**.

### B7 · Regeln und Verweise

- `AGENTS.md` (Ordnerliste, Risikoklassen) und `agents/risikoklassen.json`: `selbst-einrichten/**`, `doku/package.json` und die Lock-Datei als Klasse C, Texte in `doku/` als A. Test `scripts/risikoklasse.test.ts` ergänzen.
- README: Link zur Doku.
- `doku/` und `selbst-einrichten/` in `.dockerignore`, Build-Ausgabe der Doku in `.gitignore` und ESLint ausnehmen.
- `LICENSE` nach Entscheidung 2.

### B8 · Link in der App und Klicktest

- `/einstellungen`: Link „Doku: So funktioniert die App“, öffnet in einem neuen Tab.
- Klicktest in `e2e/`: Link ist da und zeigt auf die richtige Adresse. Er ruft die Doku-Seite nicht auf.

### B9 · Name der Ausgabe ändern (Wunsch im Chat, 20.12.2026)

- Admins ändern unter **Einstellungen → Ausgabe** den Namen (1 bis 60 Zeichen), alle anderen sehen ihn nur. Der Server prüft Recht und Eingabe.
- Der Menüpunkt „Krachparade“, der Eintrag unter „Mehr“ am Handy und die Überschrift des Tagesablaufs zeigen diesen Namen. Die Adresse `/krachparade` bleibt.
- Der Seed sucht die aktuelle Ausgabe nicht mehr über den Namen, sonst legt er nach dem Umbenennen eine zweite an.
- Klicktest `e2e/ausgabe-name.spec.ts`.

## Neuigkeiten

ID `041-doku-seite`, Titel „Es gibt jetzt eine Doku“:

- **Nachlesen:** Unter Einstellungen findest du den Link zur Doku mit allen Bereichen der App.
- **Für Kollektive:** Dort steht auch, wie ihr die App für euch selbst einrichtet.
- **Name der Ausgabe:** Admins ändern ihn unter Einstellungen, er steht dann auch im Menü und über dem Tagesablauf.

## Akzeptanzkriterien

1. Die Doku ist unter der GitHub-Pages-Adresse erreichbar und aktualisiert sich nach einem Merge von selbst.
2. Alle Seiten aus B2 sind da, die Suche funktioniert, der Browser lädt nichts von Dritten.
3. Das Image lässt sich ohne GitHub-Anmeldung laden (`docker logout ghcr.io`, dann `docker pull`).
4. Der Laien-Weg, Teil 1, ist mit einem leeren Neon-Projekt genau nach Anleitung durchgespielt, am besten von jemandem ohne Technik-Hintergrund.
5. Teil 2 und der Weg für Versierte sind einmal auf einem Test-Server durchgespielt: HTTPS, Google-Login, erster Admin, `/dev/login` antwortet mit 404.
6. Ein Update auf eine neuere Version erhält die Daten.
7. Die Lizenz ist geklärt, bevor „Selbst einrichten“ online geht.
8. Keine Geheimnisse, echten Personendaten oder internen Adressen in der Doku.
9. Der Klicktest aus B8 ist grün.
10. `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` grün; „Prüfungen“ und „Klicktests“ im PR grün.
11. Doku und `/einstellungen` bei 375 × 812 und 1280 × 800 geprüft.

## Deploy

Datenbank-Änderung nein → mergen. Vorher einmalig GitHub Pages einschalten (B6).
