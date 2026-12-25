# SPEC 045 – Status „Eingeladen“ nach dem Mail-Versand

Freigabe: ☑ (24.12.2026, „ja bitte bauen“ im Chat)
Zweig: `agent/045-status-eingeladen` (nach Spec 044) · Risikoklasse C (`src/actions/collective-preregistration.ts`) · lokal · DB: nein

## Ziel

Geht die Bestätigungs-Mail mit der Einladung zum Vortreffen an ein vorangemeldetes Kollektiv raus, springt sein Status von selbst von „Neu“ auf „Eingeladen“. Die Orga muss ihn nicht mehr von Hand umstellen.

## Nicht in dieser Spec

- Die verbindliche Anmeldung: Sie hat keinen Status „Eingeladen“.
- Voranmeldungen, deren Mail schon vor dieser Spec rausging: Ihr Status bleibt, wie er ist.
- Eine zweite Mail, wenn der Termin erst nach der Bestätigung eingetragen wird.

## Umsetzung

### B1 · Regel

- Der Status wechselt nur, wenn die Mail erfolgreich verschickt wurde **und** ein Datum fürs Vortreffen enthielt. Ohne Datum steht in der Mail nur „Datum und Ort schicken wir euch noch“; das Kollektiv bleibt „Neu“, damit sichtbar ist, wer noch eine Einladung braucht.
- Nur „Neu“ wird zu „Eingeladen“. Ein von Hand gesetztes „Erledigt“ bleibt.
- Von Hand lässt sich der Status weiter jederzeit ändern.
- Die Regel gilt für beide Wege: die automatische Mail nach dem Absenden (`src/actions/collective-preregistration.ts`) und den Knopf „Bestätigung jetzt senden“ (`src/actions/collective-registrations-admin.ts`). Gemeinsame Datenbank-Funktion in `src/db/collectives.ts`, die Regel als reine Funktion in `src/lib/collectives/`.
- Klappt der Versand, aber nicht der Statuswechsel, gilt die Mail weiter als verschickt. So geht keine zweite raus.

### B2 · Anzeige

- Nach „Bestätigung jetzt senden“ zeigt die Detailseite den neuen Status sofort, ohne Neuladen (`src/components/collectives/preregistration-review.tsx`).

### B3 · Tests

- Unit-Test für die Regel: mit und ohne Datum, „Neu“, „Eingeladen“, „Erledigt“.
- `e2e/kollektiv-voranmeldung.spec.ts`: Ging die Mail raus, steht das Kollektiv auf „Eingeladen“, sonst auf „Neu“. Danach lässt sich der Status von Hand ändern.

## Neuigkeiten

`045-status-eingeladen`: „Eingeladene Kollektive erkennst du von selbst“.

## Akzeptanzkriterien

1. Mail mit Datum verschickt → Status „Eingeladen“, bei beiden Versandwegen.
2. Mail ohne Datum oder Versand fehlgeschlagen → Status unverändert.
3. „Erledigt“ wird nie überschrieben.
4. Die Detailseite zeigt den neuen Status nach dem Nachsenden ohne Neuladen.
5. Der Klicktest deckt die Funktion ab und ist grün.
6. `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` grün.
7. Bei 375 × 812 und 1280 × 800 geprüft.

## Deploy

Datenbank-Änderung nein → mergen, der Deploy läuft automatisch.
