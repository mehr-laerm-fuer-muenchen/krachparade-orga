# SPEC 042 – Name, Logo und Kontakt einstellbar

Freigabe: ☐
Zweig: `agent/041-doku-seite` (gemeinsam mit Spec 041, so im Chat gewünscht) · Risikoklasse C (`src/app/(public)/**`, `src/actions/collective-*.ts`, `selbst-einrichten/**`) · lokal · DB: ja, nur hinzufügend: neue Tabelle `app_settings`

## Ziel

Ein Kollektiv, das die App selbst betreibt (Spec 041), stellt in der App seinen eigenen Namen, sein Logo, seine Kontaktadresse und seinen Datenschutztext ein. Danach steht nirgends mehr „Mehr Lärm für München“, und Antworten auf Mails landen beim richtigen Kollektiv. Für uns ändert sich nichts.

## Nicht in dieser Spec

- Farben einstellbar machen.
- Umbau der verbindlichen Anmeldung (`/anmeldung`). Sie fragt nach Wagen, TÜV und Soundkopplung und passt nur zu einer Demo. Bei anderen Kollektiven bleibt sie ausgeblendet.
- Mehrere Kollektive in einer App.

## Umsetzung

### B1 · Einstellungen

- Neue Tabelle `app_settings` mit einer Zeile: Name der App, Name der Veranstaltung, Name des Kollektivs, Kontaktadresse, Logo, Datenschutztext, „Verbindliche Anmeldung anzeigen“.
- Fehlt die Zeile, gelten die heutigen Werte. Production bleibt dadurch ohne Zutun gleich.
- Neuer Bereich **Einstellungen → Euer Kollektiv**, nur für Admins. Der Server prüft Rechte und Eingaben.
- Logo: PNG, JPEG oder WebP bis 200 KB, gespeichert in der Datenbank. Kein SVG, weil darin Skripte stecken können.

### B2 · Überall verwenden

- Kopfleiste, Startseite, Login, Seitentitel, Formulare, Plan und Tagesablauf nutzen den eingestellten Namen.
- Bestätigungsmails: Name und Antwortadresse aus den Einstellungen.
- Die öffentlichen Seiten behalten ihren Zwischenspeicher aus Spec 039, damit sie die Datenbank nicht ständig wecken.

### B3 · Datenschutz

- `/datenschutz` zeigt den eigenen Text, sobald einer hinterlegt ist. Er wird als reiner Text mit Absätzen angezeigt, ohne HTML.
- Auf selbst betriebenen Apps lassen sich die Formulare erst öffnen, wenn Kontaktadresse und Datenschutztext ausgefüllt sind.

### B4 · Selbst einrichten

- `einrichten` legt neutrale Werte an („Unser Kollektiv“, kein Logo) und startet mit leerem Plan statt der Krachparade-Vorlage. Beim Ausprobieren bleibt es bei der Clubnacht aus Spec 041.
- Doku: Die Warnungen zu Name und Formularen entfallen, dafür kommt ein Schritt „Euer Kollektiv eintragen“ dazu.

### B5 · Klicktest

- Admin ändert den Namen, er erscheint in Kopfleiste und Startseite, danach wird er zurückgestellt. Mitglieder ohne Admin-Recht sehen den Bereich nicht.

## Neuigkeiten

keiner

## Akzeptanzkriterien

1. Ohne Einträge in `app_settings` sieht die App aus wie vorher.
2. Nach dem Ausfüllen kommt „Mehr Lärm für München“ auf keiner Seite und in keiner Mail mehr vor, außer im Lizenzhinweis.
3. Antworten auf Bestätigungsmails gehen an die eingestellte Adresse.
4. Die Formulare bleiben zu, solange Kontaktadresse oder Datenschutztext fehlen (nur selbst betriebene Apps).
5. Ein zu großes oder falsches Logo wird mit verständlicher Meldung abgelehnt.
6. Klicktest grün, `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` grün, geprüft bei 375 × 812 und 1280 × 800.

## Deploy

Datenbank-Änderung ja, nur hinzufügend. „Schema Vorschau“ und „Schema Production“ erledigen den Abgleich.
