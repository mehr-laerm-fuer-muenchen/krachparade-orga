# SPEC 042 – Namen, Kontakt und Datenschutztext einstellbar

Freigabe: ☑ (20.12.2026, Auftrag im Chat: Stellen mit „Krachparade“ und „Mehr Lärm für München“ sollen Kollektive in der Admin-Ansicht ändern können, das Logo tauschen sie als Datei `mlfm-logo.png` aus)
Zweig: `agent/041-doku-seite` (gemeinsam mit Spec 041, so im Chat gewünscht) · Risikoklasse C (`src/app/(public)/**`, `src/actions/collective-*.ts`, `src/app/layout.tsx`, `selbst-einrichten/**`) · lokal · DB: ja, nur hinzufügend: neue Tabelle `app_settings`

## Ziel

Ein Kollektiv, das die App selbst betreibt (Spec 041), stellt in der App seine eigenen Namen, seine Kontaktadresse und seinen Datenschutztext ein. Danach steht „Mehr Lärm für München“ nirgends mehr in der Oberfläche, und Antworten auf Mails landen beim richtigen Kollektiv. Für uns ändert sich fast nichts.

## Nicht in dieser Spec

- Logo hochladen. Das Logo wird als Datei ausgetauscht.
- Farben und das Symbol im Browser-Tab.
- Umbau der Formulare. Sie fragen nach Wagen und TÜV und passen nur zu einer Demo.
- Startdaten: Echtbetrieb beginnt weiter mit unserer Vorlage für AKs, Plan und Tagesablauf.
- Mehrere Kollektive in einer App. Die Adresse `/krachparade` bleibt.

## Umsetzung

### B1 · Einstellungen

- Neue Tabelle `app_settings` mit höchstens einer Zeile: Name der App, Name des Kollektivs, Veranstaltung mit Artikel (die, der, das), Kontaktadresse, Link zum Impressum, Datenschutztext.
- Fehlt die Zeile, gelten die bisherigen Werte (`DEFAULT_BRANDING` in `src/lib/branding.ts`).
- Neuer Bereich **Einstellungen → Euer Kollektiv**, nur für Admins. Der Server prüft Rechte und Eingaben.

### B2 · Überall verwenden

- Kopfleiste, Startseite, Login, Seitentitel, Plan, Formulare und Mails nutzen die eingestellten Werte. Der Artikel sorgt für richtige Sätze: „bis zur Krachparade“, „bis zum Sommerfest“.
- Antwortadresse der Mails ist die Kontaktadresse.
- Die Werte liegen im Zwischenspeicher (wie Spec 039) und werden erst bei einer Anfrage geladen, weil beim Bauen des Images keine Datenbank da ist. Ist die Datenbank weg, gelten für die Anzeige die bisherigen Werte, Formulare und Mails brechen dagegen ab.

### B3 · Datenschutz

- Der eingebaute Text gilt nur, solange das Kollektiv „Mehr Lärm für München“ heißt. Sonst zeigt `/datenschutz` den eigenen Text als reinen Text mit Absätzen, oder den Hinweis, dass noch keiner da ist.
- Ohne Kontaktadresse und passenden Datenschutztext bleiben die Formulare geschlossen: Admins können sie nicht öffnen, und der Server nimmt nichts an.

### B4 · Selbst einrichten

- `einrichten` legt neutrale Namen an („Unser Kollektiv“, „Orga-App“).
- `compose.yaml` hängt `public/mlfm-logo.png` in den Container ein. Datei ersetzen und App neu starten genügt.
- Doku: Schritte „Euer Kollektiv eintragen“ und „Euer Logo einsetzen“, die alten Warnungen entfallen.

### B5 · Klicktest

- Admin ändert die Namen, sie erscheinen in Kopfleiste, Plan und Startseite, danach werden sie zurückgestellt. Mitglieder ohne Admin-Recht sehen den Bereich nicht.

## Neuigkeiten

Ein Punkt im Eintrag von Spec 041.

## Kleine Textänderungen bei uns

- Startseite: „Betrieben wird sie von Mehr Lärm für München.“ statt „… von der Initiative …“, ohne „in München“ und „2027“.
- Formulare: „Krachparade am 08.05.2027“ statt „Krachparade 2027“ in der Einwilligung.
- Login: „nicht für „Krachparade Orga“ freigeschaltet“ ohne Artikel.
- Einstellungen: „Vorlage für die nächste Ausgabe erzeugen“ statt „Vorlage für KP28 erzeugen“.

## Akzeptanzkriterien

1. Ohne Eintrag in `app_settings` sieht die App aus wie vorher, bis auf die Textänderungen oben.
2. Nach dem Ausfüllen kommt „Mehr Lärm für München“ auf keiner Seite und in keiner Mail mehr vor. Ausnahmen: Neuigkeiten, Doku, Lizenz und die Startdaten.
3. Antworten auf Bestätigungsmails gehen an die eingestellte Adresse.
4. Die Formulare bleiben zu, solange Kontaktadresse oder passender Datenschutztext fehlen.
5. Ein ausgetauschtes `mlfm-logo.png` erscheint nach dem Neustart in der App.
6. Klicktest grün, `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` grün, geprüft bei 375 × 812 und 1280 × 800.

## Deploy

Datenbank-Änderung ja, nur hinzufügend. „Schema Vorschau“ und „Schema Production“ erledigen den Abgleich. Bis die Tabelle da ist, gelten die bisherigen Werte.
