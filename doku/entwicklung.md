# Vom Code zur Live-Seite

So wird aus einer Idee eine Änderung in der App.

1. **Spec:** Größere Änderungen beginnen mit einer kurzen Beschreibung: Was soll anders werden, für wen, und woran merken wir, dass es klappt? Alle Specs liegen offen im [Repo](https://github.com/mehr-laerm-fuer-muenchen/krachparade-orga/tree/main/docs/specs).
2. **Freigabe:** Eine Person aus dem Entwicklungsteam sagt Ja.
3. **Bau:** Die Änderung entsteht auf einem eigenen Zweig, also einer Kopie des Codes. Wir bauen viel mit Claude Code, einem KI-Werkzeug. Was gebaut wird und was live geht, entscheiden Menschen.
4. **Pull Request:** Die Änderung wird zur Übernahme vorgeschlagen. Automatische Prüfungen und Klicktests laufen, dazu entsteht eine Vorschau mit ausgedachten Daten.
5. **Zweites Paar Augen:** Eine andere Person prüft und gibt frei.
6. **Live:** Nach der Übernahme baut GitHub ein neues Docker-Image. Unser Server lädt es und startet die neue Version.

## Mitmachen

Ideen und Fehler gern als [Issue auf GitHub](https://github.com/mehr-laerm-fuer-muenchen/krachparade-orga/issues). Bitte keine persönlichen Daten hineinschreiben, Issues sind öffentlich.

Wie du die App zum Entwickeln startest, steht im [README](https://github.com/mehr-laerm-fuer-muenchen/krachparade-orga#lokal-starten).

## Diese Doku ändern

Die Texte sind Markdown-Dateien im Ordner `doku`. Landet eine Änderung daran auf `main`, veröffentlicht GitHub die Seiten neu. Lokal ansehen:

```bash
cd doku
pnpm install
pnpm dev
```
