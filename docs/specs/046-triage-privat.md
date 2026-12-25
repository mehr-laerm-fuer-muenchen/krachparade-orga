# SPEC 046 – Feedback-Triage in ein privates Repo

Freigabe Franz: ☑
Zweig: `agent/046-triage-privat` · Risikoklasse **C** (`.github/`, `scripts/`, `AGENTS.md`) · **lokal, Auto-Modus aus** · DB: nein

## Ziel

Die tägliche Feedback-Triage (Spec 022) läuft wieder, ohne dass Feedback öffentlich wird. Sie stammt aus der Zeit, als das App-Repo privat war. Jetzt ist es öffentlich: Issues, Job-Zusammenfassungen, Logs und Artefakte sind für andere lesbar.

Danach landen alle Ergebnisse als Issues im **privaten** Repo `mehr-laerm-fuer-muenchen/krachparade-feedback`. Im öffentlichen Repo sieht man nur noch, ob der Lauf geklappt hat, und Zahlen.

## Entscheidungen (Franz, 25.12.2026)

1. Ziel ist ein eigenes privates Repo in der Organisation, sichtbar für das Team `krach_techies`.
2. Der Claude-Token gilt nur für die Triage. Er liegt als Secret in der Umgebung `feedback-triage`, nicht im ganzen Repo. Build- und Fix-Agent bekommen ihn nicht.
3. Kein Umzug der alten Themen. Der erste Lauf findet im neuen Repo keinen Stand vor und sortiert deshalb alle offenen Meldungen neu (höchstens 40, der Rest am Folgetag, wie in 022).

## Nicht in dieser Spec

- Regeln, nach denen der Agent sortiert (`agents/feedback-triage.md`), seine Rechte (`agents/feedback-triage.settings.json`) und sein Aufruf (`agent.sh`)
- Datenbank, Sicht `feedback_triage`, Rolle `triage_reader`
- Build-Agent, Fix-Agent und deren Token
- App-Oberfläche in `src/app/` und `src/components/`
- Freigabe-Regeln in `AGENTS.md` und `README.md` (eigener PR)

## Vorab: Abgleich mit dem Code

Nur lesen und kurz berichten. **Erst nach „Weiter“ von Franz** etwas ändern.

- Alle Stellen, an denen die Triage etwas ins öffentliche Repo schreibt: Issues, `GITHUB_STEP_SUMMARY`, `console.*`, `::error::`, Artefakte. Gibt es mehr als die in B2 genannten?
- Kommt `gh` in allen Skripten über `GH_REPO` ans Ziel-Repo, oder steht irgendwo ein festes Repo?
- Können Fehlertexte aus `gh.ts` oder `PublishError` Inhalte aus Meldungen, Themen-Titel oder Schlüssel enthalten?
- Welche Unit-Tests hängen an den geänderten Texten?

## Umsetzung

### B1 · Ziel-Repo

In `.github/workflows/feedback-triage.yml`:

- `GH_REPO` ist fest `mehr-laerm-fuer-muenchen/krachparade-feedback` statt `${{ github.repository }}`.
- Der Schritt „Bot-Token erzeugen“ bekommt `owner: mehr-laerm-fuer-muenchen` und `repositories: krachparade-feedback`. Das Token gilt damit nur für dieses Repo. `permission-issues: write` bleibt.
- Neuer Schritt **„Ziel-Repo ist privat?“** direkt nach dem Bot-Token, vor dem Lesen der Datenbank: fragt die Sichtbarkeit über `gh` ab. Ist sie nicht `PRIVATE` oder nicht lesbar, bricht der Lauf ab: „Ziel-Repo ist nicht privat oder nicht erreichbar. Nichts gelesen, nichts veröffentlicht.“

### B2 · Nichts Inhaltliches mehr im öffentlichen Repo

- **Artefakte:** Die Schritte „Eingabe aus dem Artefakt nehmen“, „triage-out sichern“ und „Protokoll des Agenten sichern“ entfallen ersatzlos.
- **Job-Zusammenfassung und Log:** nur Schritt, allgemeiner Grund und Zahlen. Der Inhalt von `AGENT_STOPP.md` und die einzelnen Gründe aus `publish.ts` erscheinen dort nicht mehr, nur ihre Anzahl. Das gilt auch für `fail(...)` in `publish.ts`.
- Kommentare und Texte, die auf das Artefakt verweisen, anpassen.

### B3 · Fehler und Vorschau als private Issues

Ohne Artefakte braucht es einen anderen Ort zum Nachsehen. Neues Skript `scripts/feedback-triage/report-private.ts`:

- **Bei einem Fehler** (Schritt mit `if: failure()`): Issue „Feedback-Triage: Fehler“ mit Label `triage-fehler` im privaten Repo. Inhalt: Datum, Link zum Lauf, Grund, dazu falls vorhanden `AGENT_STOPP.md`, `fehler.txt` und aus dem Agenten-Protokoll nur die letzte Ergebnis-Zeile (Art und höchstens 500 Zeichen Text). Gibt es schon ein offenes Fehler-Issue, wird es kommentiert statt ein neues angelegt.
- **Nach einem erfolgreichen echten Lauf** schließt das Skript ein offenes Fehler-Issue mit „Läuft wieder.“
- **Bei `trocken = ja`:** Issue „Feedback-Triage: Vorschau TT.MM.JJJJ“ mit Label `triage-vorschau`, Inhalt aus `triage-out/vorschau/`, gekürzt auf die Issue-Grenze. Themen, Entwürfe und Tages-Issue entstehen weiterhin nicht, es wird auch nichts geschlossen.
- Alle Texte laufen vorher durch `maskSensitive`, `neutralizeMentions` und `findSecretPatterns`. Bei einem Geheimnis-Treffer steht nur „Text enthielt ein Geheimnis-Muster und wurde weggelassen“.
- Texte gehen wie bisher nur über `--body-file` an `gh`.
- Das Zusammenbauen des Textes ist eine reine Funktion in `src/lib/feedback-triage/private-report.ts` mit Vitest.
- Klappt auch das nicht (z. B. weil das Bot-Token fehlt), bleibt es bei der allgemeinen Meldung im öffentlichen Lauf. Der Lauf ist in jedem Fehlerfall rot.

### B4 · AGENTS.md, Abschnitt „Feedback-Triage“

- Ziel-Repo, private Fehler- und Vorschau-Issues, die zwei neuen Labels, keine Artefakte
- `CLAUDE_CODE_OAUTH_TOKEN` für die Triage liegt in der Umgebung `feedback-triage`
- **Ein Entwurf wird zur Spec:** Das Label `go` im privaten Repo startet nichts. Stattdessen Text des Entwurfs als Datei nach `docs/specs/NNN-kurzname.md` im App-Repo übernehmen, Nummer eintragen, Zitate und Hinweise auf Personen entfernen, dann der normale Weg für Specs.
- **Skizze:** Text des Themas in den Chat geben, weil Claude das private Repo nicht ohne Weiteres lesen kann.

## Neuigkeiten

keiner

## Akzeptanzkriterien

1. Ein Lauf legt im App-Repo keine Issues, Labels oder Artefakte an.
2. Log und Job-Zusammenfassung enthalten keine Meldungstexte, Themen-Titel, Schlüssel, Antworttexte oder Inhalte aus `AGENT_STOPP.md` und `fehler.txt`.
3. Ist das Ziel-Repo nicht privat oder nicht erreichbar, endet der Lauf rot, bevor die Datenbank gelesen wird.
4. Vitest für `private-report.ts`: Fehler mit und ohne `AGENT_STOPP.md`, Kürzung, Maskierung von Telefonnummer und E-Mail, Geheimnis-Muster, Vorschau. Testdaten sind ausgedacht (`@example.org`).
5. Die Datenbank-Variable steht weiter nur in „DB lesen“, der Claude-Token nur im Agent-Schritt, das GitHub-Token nicht im Agent-Schritt.
6. `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` grün. Workflow gegengelesen (`actionlint`, falls vorhanden). Kein Klicktest, weil sich an der App nichts ändert.
7. Nach dem Einrichten: ein Lauf mit `trocken = ja` legt genau ein Vorschau-Issue im privaten Repo an. Danach legt ein echter Lauf Themen und Tages-Issue dort an.

## Deploy

Keine DB-Änderung.

1. **Einrichten durch Franz, vor dem Mergen:**
   - Privates Repo `krachparade-feedback` in der Organisation anlegen, Team `krach_techies` hinzufügen
   - GitHub App des Bots (Client-ID in `KPORGA_BOT_CLIENT_ID`) Zugriff auf das neue Repo geben
   - Prüfen, dass die Umgebung `feedback-triage` nur für `main` gilt
   - 🔐 `CLAUDE_CODE_OAUTH_TOKEN` als Secret **in dieser Umgebung** hinterlegen
2. Diff von `.github/workflows/feedback-triage.yml` und `scripts/feedback-triage/` durchsehen.
3. `deploy`, danach `live`.
4. Workflow von Hand mit `trocken = ja` starten, Vorschau-Issue prüfen, dann mit `trocken = nein`.

Rückweg: Repo-Variable `AGENT_TRIAGE` auf `aus` stellen. Dann läuft die Triage nicht, die App ist davon nicht betroffen.

## Abweichungen beim Bau

(von Claude Code zu ergänzen, mit „(von Franz freigegeben)“; den Haken oben setzt nur Franz)

- B1: „Ziel-Repo ist privat?“ nennt `gh repo view` das Repo ausdrücklich, weil der Befehl `GH_REPO` ignoriert und sonst das Repo im aktuellen Ordner prüft. (von Franz freigegeben)
- B2: Die Fehlerausgabe (stderr) des Agenten landete im öffentlichen Log. Der Workflow leitet sie in eine Datei unter `runner.temp`, `agent.sh` bleibt unverändert. Ins private Fehler-Issue kommen höchstens die letzten 500 Zeichen, geprüft und maskiert wie die anderen Texte. (von Franz freigegeben)
- B2: Bei `gh`-Fehlern und `PublishError` stehen im öffentlichen Log nur allgemeiner Grund und Anzahl, der genaue Text nur in `fehler.txt`. (von Franz freigegeben)
- B3: Der Link zum Lauf wird nicht maskiert, weil `maskSensitive` die Lauf-Nummer für eine Telefonnummer hält. (von Franz freigegeben)
- B3: Bei einem Geheimnis-Treffer nennt `publish.ts` nur noch die Stelle, nicht das Muster; dessen Name würde die Prüfung des Fehler-Issues erneut auslösen. Jeder Textteil wird einzeln geprüft, nur der betroffene fällt weg. (von Franz freigegeben)
- B3: Fehler- und Vorschau-Issues entstehen nur, wenn „Ziel-Repo ist privat?“ erfolgreich war. (von Franz freigegeben)
- B3: Auch „GitHub lesen“, „DB lesen“ und „Agent nachprüfen“ schreiben ihren Grund nach `fehler.txt`. (von Franz freigegeben)
- B3: Der Agent-Schritt hat ein eigenes Zeitlimit von 20 Minuten, weil `failure()` beim Zeitlimit des ganzen Jobs nicht greift. (von Franz freigegeben)
- B3: Ein Trockenlauf ohne Neues legt trotzdem ein Vorschau-Issue an („Keine neuen Meldungen“). (von Franz freigegeben)
- B1: `publish.ts` (ohne `--trocken`) und `report-private.ts` brechen sofort ab, wenn `GH_REPO` nicht genau `mehr-laerm-fuer-muenchen/krachparade-feedback` ist. Beide nutzen dieselbe Prüfung `requireTargetRepo` in `gh.ts`. So kann auch ein lokaler Start nichts ins öffentliche Repo schreiben. (von Franz freigegeben)
