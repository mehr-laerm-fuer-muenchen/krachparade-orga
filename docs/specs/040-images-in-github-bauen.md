# SPEC 040 – Images in GitHub bauen

Freigabe: ☑
Go: Chat-Freigabe („fange erst mit der 040 an und dann mit der 039“), 20.12.2026 – Stufe 1; Stufe 2 erst nach der Entscheidung a oder b
Zweig: `agent/040-images-in-github-bauen` · Risikoklasse C (`.github/**`, `next.config.ts`, `src/app/dev/**`, `AGENTS.md`, `agents/**`) · lokal · DB: nein

## Ziel

Bisher baut Coolify die App bei jedem Merge und jedem PR-Commit auf dem Live-Server. Der hat 4 GB RAM; ein Build braucht geschätzt 1–2 GB davon und kann im schlimmsten Fall die laufende App verdrängen. Künftig baut GitHub ein fertiges Docker-Image (die App samt allem, was sie zum Laufen braucht) und legt es in der GitHub-Registry (GHCR) ab. Der Server lädt es nur noch herunter und startet es. Zurück zu einer älteren Version geht es ohne neuen Build.

Für Mitglieder der Kern-Orga ändert sich nichts.

## Nicht in dieser Spec

- Umzug der Datenbank, der Mails oder auf einen anderen Server.
- Mehrere App-Container nebeneinander.
- Klicktests gegen das fertige Image. Sie bauen die App weiter selbst.
- Änderungen an „Schema Vorschau“ und „Schema Production“.

## Zeitpunkt

Die Anmeldung soll um den 17.01.2027 öffnen und läuft laut Plan 21 Tage. Production wird entweder bis zum **10.01.2027** umgestellt oder erst nach dem Ende der Anmeldung. Dazwischen wird nicht umgestellt. Spec 039 geht vor.

## Umsetzung

### Stufe 1 · Production

#### B1 · Image

- `next.config.ts`: `output: "standalone"` (Next.js packt nur die benötigten Dateien), aber **nur im Docker-Build** (`BUILD_STANDALONE=1`). Der bisherige Build in Coolify und die Klicktests starten mit `pnpm start` und brauchen die normale Ausgabe. Die Commit-Nummer kommt über `NEXT_DEPLOYMENT_ID` ins Image. Vor dem Bau die Anleitungen in `node_modules/next/dist/docs/` lesen.
- Neues `Dockerfile` im Hauptordner, mehrstufig: Pakete installieren (samt `patches/`), bauen, schlankes Laufzeit-Image. Node-Version aus `.node-version`, als Build-Argument übergeben.
- Laufzeit: eigener Benutzer ohne Root-Rechte, Port 3000, `HOSTNAME=0.0.0.0`, `public/` und `.next/static` mitkopiert. `HEALTHCHECK` auf `/login` mit Node selbst, weil schlanke Images kein `curl` haben.
- Neue `.dockerignore`: mindestens `.env*`, `.git`, `node_modules`, `.next`, `docs`, `e2e`.
- **Keine Geheimnisse im Image.** Das Image ist öffentlich wie das Repo. Der Build bekommt dieselben Platzhalter wie „Prüfungen“; echte Werte setzt Coolify erst beim Start.

#### B2 · Werte erst beim Start lesen

- `src/app/dev/login/page.tsx` entscheidet heute schon beim Build, ob es den Dev-Login gibt. Mit Platzhaltern gebaut, wäre er in der Vorschau dauerhaft 404. Die Prüfung wandert deshalb hinter `await connection()`. Am Schutz ändert sich nichts: In Production bleibt `/dev/**` gesperrt (`src/proxy.ts` und `isDevLoginEnabled`).
- Beim Bau alle Seiten durchgehen, die `process.env` nutzen. Keine darf einen Wert aus dem Build festhalten.

#### B3 · Workflow „Image“

Neue Datei `.github/workflows/image.yml`:

1. Startet, wenn „Prüfungen“ auf `main` grün fertig ist, und baut genau diesen Commit.
2. **Kurztest vor dem Hochladen**, mit Platzhaltern und ohne echte Datenbank:
   - `/login` antwortet mit 200.
   - Mit `APP_ENV=production` antwortet `/dev/login` mit 404.
   - Mit `APP_ENV=preview` und `ENABLE_DEV_LOGIN=1` erscheint dort die Überschrift „Dev-Login“.
3. Lädt das Image als `ghcr.io/mehr-laerm-fuer-muenchen/krachparade-orga` hoch, mit zwei Namen: `sha-<Commit>` (bleibt gleich) und `main` (immer das neueste).
4. **Deploy:**
   - Der Schritt wartet auf den letzten Lauf von „Schema Production“. War er nicht grün, wird nicht deployt, auch wenn der Fehler aus einem früheren Merge stammt.
   - Ist inzwischen ein neuerer Commit auf `main`, wird der alte übersprungen.
   - Dann ruft er den Deploy-Webhook von Coolify auf. Das passiert nur mit der Repository-Variable `IMAGE_DEPLOY=an`, also erst nach der Umstellung.
5. **Prüfen, ob wirklich die neue Version läuft:** Kann Coolify ein Image nicht laden, startet es unter Umständen still das alte. Der Workflow ruft deshalb `https://krachparade-orga.de/login` auf, bis die Commit-Nummer aus `deploymentId` im HTML steht, höchstens 5 Minuten. Sonst wird er rot.

Rechte: Nur der Upload-Job bekommt `packages: write`. Webhook und Token liegen im GitHub-Environment `production`, das nur `main` nutzen darf. Der Token darf in Coolify nur deployen. Build-Schritte sehen ihn nicht.

Aufräumen: Die letzten 10 Images von `main` bleiben, ältere löscht der Workflow.

#### B4 · Regeln und Doku

- `Dockerfile` und `.dockerignore` als Klasse C in `agents/risikoklassen.json` **und** `AGENTS.md` eintragen, sonst stuft das Skript sie als A ein. Den Test `scripts/risikoklasse.test.ts` ergänzen.
- README (Abschnitt Hosting), `AGENTS.md` (Abschnitte 0, 2 und 11) und neue Anleitung `docs/betrieb/images.md`: Ablauf, Umstellung, Rückweg. In die Hosting-Tabelle kommt der Server: 4 Kerne, 4 GB RAM, 128 GB Festplatte.

#### B5 · Umstellung in Coolify (von Hand, Entwickler:in)

1. Nach dem ersten Upload prüfen, ob das Paket in GitHub öffentlich ist.
2. In Coolify eine **neue** App vom Typ „Docker Image“ mit dem Namen `main` anlegen, zuerst mit Test-Adresse und den **Demo-Werten** der Vorschau. RAM-Limit 1 GB. Automatische Deploys aus.
3. Testen: Startseite, Dev-Login, `/anmeldung`, Bilder, Healthcheck.
4. Die Variablen der neuen App auf die Production-Werte stellen (`APP_ENV=production`, **ohne** `ENABLE_DEV_LOGIN`).
5. Die Domain `krachparade-orga.de` von der alten auf die neue App umziehen. Dabei ist die Seite kurz nicht erreichbar.
6. **Rate-Limit anpassen:** In `ratelimit.yaml` den neuen Service-Namen eintragen und mit der Schleife aus `docs/betrieb/anmeldung-spamschutz.md` prüfen, dass `429` kommt. Ohne diesen Schritt ist das Rate-Limit aus oder das Absenden kaputt.
7. Google-Login, `/dev/login` (404) und eine Anmeldung samt Mail prüfen.
8. In der alten App die automatischen Deploys abschalten. Sie bleibt zwei Wochen gestoppt stehen. Die Vorschauen laufen bis Stufe 2 weiter über sie; ist das mit gestoppter App nicht möglich, bleibt sie ohne Domain an.

### Stufe 2 · Vorschauen

Eigener PR, frühestens wenn Stufe 1 eine Woche ohne Probleme läuft.

- Bei jedem Commit in einem PR baut GitHub das Image `pr-<Nummer>` und startet über die Coolify-Schnittstelle die Vorschau `https://<Nummer>.preview.krachparade-orga.de`. Beim Schließen des PRs werden Vorschau und Image gelöscht.
- Nur für Zweige in diesem Repo. Forks und Dependabot bekommen keine Geheimnisse und damit keine Vorschau.
- Vorschauen bekommen die Demo-Datenbank und 512 MB RAM-Limit.
- **Entscheidung vorab:** Eine neue Vorschau zu öffnen braucht in Coolify einen Token mit **Schreibrecht**, der nur fürs Deployen reicht nicht. Wer auf einen Zweig pushen darf, käme über einen geänderten Workflow an ihn heran und könnte damit auch Production in Coolify verändern. Möglichkeiten:
  - **a)** Vorschauen bauen weiter auf dem Server, höchstens eine gleichzeitig. Kein neues Risiko, aber weiter Builds auf dem Server.
  - **b)** Eigenes Coolify-Team nur für Vorschauen. Vorher prüfen, dass ein Token aus diesem Team nicht an die Production-App kommt.
- Empfehlung: **b**, wenn die Trennung nachweislich funktioniert, sonst **a**.

### Rückweg

- **Fehlerhafte Version:** In Coolify beim Image statt `main` den Namen `sha-<voriger Commit>` eintragen und neu starten. Danach den Fehler per PR beheben und zurück auf `main` stellen.
- **Umstellung klappt nicht:** Domain zurück auf die alte App, Service-Name in `ratelimit.yaml` zurück.
- Das Schema wird nie zurückgedreht. Das ist unkritisch, weil es nur hinzufügende Änderungen gibt.

### Tests

- Der Kurztest aus B3 läuft bei jedem Image und ersetzt für diese Spec einen eigenen Klicktest, weil es keine neue Funktion in der Oberfläche gibt.
- Die bestehenden Klicktests bleiben grün. Sie decken auch den Dev-Login nach der Änderung aus B2 ab.
- Den Workflow vor der Umstellung einmal komplett laufen lassen, ohne Deploy.

## Neuigkeiten

keiner

## Akzeptanzkriterien

**Stufe 1**

1. Ein Merge auf `main` bringt die neue Version live, ohne dass auf dem Server gebaut wird.
2. Sind „Prüfungen“, Kurztest oder „Schema Production“ rot, bleibt die alte Version online.
3. Der Workflow wird nur grün, wenn die neue Version wirklich läuft.
4. Im Image stecken keine `.env`-Dateien und keine echten Geheimnisse (Inhalt und Build-Verlauf geprüft).
5. Derselbe Build zeigt den Dev-Login in der Vorschau und 404 in Production.
6. Nach der Umstellung greift das Rate-Limit auf `/anmeldung` und `/voranmeldung` (`429`).
7. Der Rückweg auf ein älteres Image ist einmal ausprobiert.
8. `docker stats` vor und nach der Umstellung steht im PR oder in einem Kommentar dazu.
9. `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` grün; „Prüfungen“ und „Klicktests“ im PR grün.

**Stufe 2**

10. Die Entscheidung a oder b ist getroffen und in dieser Spec eingetragen.
11. Bei b: Ein PR bekommt seine Vorschau ohne Build auf dem Server, und beim Schließen verschwinden Vorschau und Image.

## Deploy

Datenbank-Änderung nein. Erst mergen, dann die Umstellung nach B5. Der erste Merge geht noch über die alte App live, die Umstellung passiert danach.
