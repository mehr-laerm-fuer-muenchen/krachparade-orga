# SPEC 044 – Vortreffen auf der Voranmeldung anzeigen

Freigabe: ☑ (24.12.2026, „spec 044 umsetzen“ im Chat)
Zweig: `agent/044-vortreffen-anzeigen` · Risikoklasse C (`src/app/(public)/**`) · lokal · DB: nein

## Ziel

Kollektive sehen Tag und Uhrzeit des Vortreffens schon auf `/voranmeldung`, bevor sie das Formular ausfüllen, und können den Termin einplanen.

## Nicht in dieser Spec

- Den Ort öffentlich zeigen: Er steht weiter nur in der Bestätigungs-Mail, weil die Seite ohne Login erreichbar ist.
- Status der Kollektive automatisch ändern.

## Umsetzung

### B1 · Kasten auf `/voranmeldung`

- Über dem Formular, nur bei offenem Zeitfenster und eingetragenem Datum: „Vortreffen“, darunter z. B. „Samstag, 16.01.2027, 19:00 Uhr“ und „Die Teilnahme am Vortreffen ist Voraussetzung für die Teilnahme an der Krachparade.“
- Ohne Uhrzeit steht dort nur das Datum. Ohne Datum fehlt der Kasten.
- Datum und Uhrzeit kommen aus den Feldern, die Admins unter `/kollektive` für die Bestätigungs-Mail pflegen. `getPublicEdition` liest sie mit, den Ort nicht. Beim Speichern wird der Zwischenspeicher erneuert, damit die Seite sofort stimmt.

### B2 · Hinweis für Admins

- Beim Formular „Location-Einladung in der Bestätigungs-Mail“ steht, dass Datum und Uhrzeit auch öffentlich auf der Voranmeldung erscheinen und der Ort nur in der Mail.

### B3 · Tests

- Unit-Test für die Terminzeile.
- `e2e/kollektiv-voranmeldung.spec.ts`: ohne Datum kein Kasten; mit Datum Tag und Uhrzeit sichtbar, Ort nicht im Seiteninhalt.

## Neuigkeiten

`044-vortreffen-anzeigen`: „Vortreffen steht auf der Voranmeldung“.

## Akzeptanzkriterien

1. Mit eingetragenem Datum zeigt `/voranmeldung` Tag und Uhrzeit über dem Formular, ohne Datum bleibt die Seite wie bisher.
2. Eine Änderung unter `/kollektive` ist beim nächsten Laden der Seite sichtbar.
3. Der Ort steht nirgends im Inhalt der öffentlichen Seite.
4. Der Klicktest deckt die Funktion ab und ist grün.
5. `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` grün.
6. Bei 375 × 812 und 1280 × 800 geprüft.

## Deploy

Datenbank-Änderung nein → mergen, der Deploy läuft automatisch.
