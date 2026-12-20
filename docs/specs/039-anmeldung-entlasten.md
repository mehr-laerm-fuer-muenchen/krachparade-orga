# SPEC 039 – Anmeldung entlasten und Bestätigungen nachsenden

Freigabe: ☑
Go: Chat-Freigabe („fange erst mit der 040 an und dann mit der 039“), 20.12.2026
Zweig: `agent/039-anmeldung-entlasten` · Risikoklasse C (`src/app/(public)/**`, `src/actions/collective-registration.ts`, `src/actions/collective-preregistration.ts`) · lokal · DB: nein

## Ziel

Die verbindliche Anmeldung öffnet um den 17.01.2027. Bis dahin sollen zwei Grenzen der kostenlosen Tarife keine Anmeldungen mehr stören:

- **Resend:** höchstens 100 Mails am Tag. Eine Anmeldung braucht bis zu zwei (die oder der Wagenverantwortliche bekommt eine Kopie). Geht eine Bestätigung nicht raus, sieht die Orga das in der Liste und schickt sie mit einem Klick nach.
- **Neon:** 100 CU-Stunden im Monat, also höchstens rund 400 Stunden Wachzeit. Aufrufe der öffentlichen Seiten wecken die Datenbank nur noch etwa einmal pro Stunde statt jedes Mal.

Dazu laden die Seiten der Orga mit weniger Abfragen, und der CSV-Export rechnet schneller.

## Nicht in dieser Spec

- Automatischer Nachversand oder Warteschlange für Mails. Bei erreichtem Tageslimit schickt die Orga am nächsten Tag von Hand nach.
- Erneutes Senden einer Bestätigung, die schon als verschickt gilt, und ein Knopf „alle nachsenden“.
- Einstellungen außerhalb des Codes: Coolify (ein Build gleichzeitig, RAM-Limit für Vorschauen), Swap, Tarife bei Resend und Neon.
- Zod im Formular erst beim Absenden laden und `findCause` beschleunigen. Beides bringt derzeit zu wenig.
- Änderungen an Formularfeldern, Spamschutz, Obergrenze, Mailtexten oder Schema.

## Umsetzung

### B1 · Bestätigung nachsenden

- Zwei neue Server Actions in `src/actions/collective-registrations-admin.ts`: `resendConfirmation(id)` und `resendPreregistrationConfirmation(id)`. Erlaubt für alle aktiven Mitglieder, wie bei Status und Notiz. Die Empfänger kommen immer aus der Datenbank, nie aus dem Browser.
- Die Mail entsteht mit `confirmationMail` bzw. `preregistrationMail` aus der gespeicherten Zeile und den aktuellen Daten der Ausgabe.
- **Keine doppelten Mails:**
  - Gesendet wird nur, wenn `confirmation_sent_at` leer ist und die Anmeldung mindestens 2 Minuten alt ist. So kommt der Knopf dem ersten Versand nicht in die Quere. Die Altersprüfung ist eine reine Funktion in `src/lib/collectives/`, „jetzt“ ist Parameter.
  - Vor dem Senden setzt die Action `confirmation_sent_at` in einem einzigen `UPDATE … WHERE confirmation_sent_at IS NULL`. Trifft es keine Zeile, sendet sie nichts. Schlägt der Versand fehl, setzt sie das Feld wieder auf leer.
- Knopf **„Bestätigung jetzt senden“** auf `/kollektive/[id]` und `/kollektive/voranmeldung/[id]`, direkt unter „Bestätigungs-Mail: nicht verschickt“ und nur dann sichtbar. Mindestens 44 px hoch, während des Sendens gesperrt.
- Meldungen:
  - Erfolg: „Bestätigung verschickt.“
  - Zu früh: „Die Mail ist vielleicht gerade noch unterwegs. Bitte versuch es in zwei Minuten noch einmal.“
  - Schon verschickt: „Die Bestätigung ist schon raus.“
  - Fehler: „Die Mail ging nicht raus. Vielleicht ist das Tageslimit erreicht, dann versuch es morgen noch einmal.“
- In den Listen „Verbindliche Anmeldung“ und „Voranmeldung Kollektive“ steht an betroffenen Einträgen „Bestätigung fehlt“ (Text, nicht nur Farbe).
- Adressen und Mailinhalte kommen nicht ins Log.

### B2 · Öffentliche Seiten mit Cache

- Neue Funktion `getPublicEdition()` in `src/db/editions.ts` mit `"use cache"`, `cacheLife("hours")` und `cacheTag("edition")`. Sie liefert nur, was die Seiten brauchen: Datum der Krachparade und die beiden Zeitfenster.
- `/anmeldung`, `/voranmeldung` und die Startseite ohne Login (`src/app/start/page.tsx`) nutzen sie. Damit gilt der Satz „kein Cache“ aus Spec 038 (B2) nicht mehr.
- „Heute“ wird weiter bei jedem Aufruf bestimmt und liegt **außerhalb** des Caches. Auch der signierte Start-Zeitpunkt kommt nie in den Cache. Die Formulare öffnen und schließen deshalb weiter pünktlich um Mitternacht.
- `updateTag("edition")` nach jeder Änderung in der App: beide Zeitfenster (`collective-registrations-admin.ts`, auch beim Schließen) und das Datum der Krachparade (`updateDDay` in `settings.ts`).
- Das **Absenden** prüft das Zeitfenster weiter direkt in der Datenbank (`getCurrentEdition`).
- Fehler werden nicht gespeichert: Ist die Datenbank nicht erreichbar, fehlt auf der Startseite wie bisher nur der Kasten.
- Bekannte Grenze: Änderungen direkt in der Datenbank oder aus einer anderen Vorschau mit derselben Demo-Datenbank erscheinen erst, wenn der Cache abgelaufen ist (etwa eine Stunde).

### B3 · Absenden verschlanken

- `submitRegistration` und `submitPreregistration`: Duplikat-Check und Zählung laufen gleichzeitig (`Promise.all`). Die Reihenfolge der Meldungen bleibt: erst „schon angemeldet“, dann „voll“.
- `revalidatePath("/kollektive")` entfällt in beiden Actions. `/kollektive` lädt bei jedem Aufruf frisch; der Aufruf rendert bisher nur das Formular für die Absender:innen ein zweites Mal.
- Alle Schutzschichten bleiben in derselben Reihenfolge.

### B4 · Weniger doppelte Abfragen

- `getCurrentEdition`, `loadPlan`, `loadPlanDetails`, `loadPlanOptions`, `listWorkingGroups` und `listWorkingGroupMembers` bekommen `cache` aus React: Innerhalb eines Seitenaufrufs fragt jede Funktion die Datenbank mit denselben Parametern nur einmal. Über Aufrufe hinweg wird nichts gespeichert.
- Vorher prüfen, dass niemand die zurückgegebenen Listen verändert, weil sich mehrere Stellen dasselbe Ergebnis teilen.
- Erwartung für den Plan unter `/` als Admin: 17 statt 29 Abfragen (im Code gezählt). Beim Bau einmal lokal nachzählen und das Ergebnis in den PR schreiben; die Zählung kommt nicht in den Code.

### B5 · CSV-Export

- `formatDateTime` in `src/lib/collectives/csv.ts` nutzt ein gemeinsames `Intl.DateTimeFormat` statt eines neuen je Zelle. Gemessen für 300 Anmeldungen: rund 36 ms → unter 1 ms für die Datumsangaben. Der Inhalt der Datei bleibt gleich.

### B6 · Tests (Pflicht)

- Unit-Tests: Altersprüfung aus B1 (zu früh, genau 2 Minuten, später). Die bestehenden CSV-Tests bleiben unverändert grün.
- `e2e/kollektiv-anmeldung.spec.ts` und `e2e/kollektiv-voranmeldung.spec.ts` ergänzen:
  - Zeitfenster ändern → `/anmeldung` bzw. `/voranmeldung` und `/` zeigen den neuen Stand sofort.
  - Nach dem Absenden steht die neue Anmeldung ohne `revalidatePath` unter `/kollektive`.
  - Ohne Mailversand (Vorschau, GitHub): „Bestätigung fehlt“ steht in der Liste, der Knopf ist da, und ein Klick direkt nach dem Absenden zeigt die Meldung „Zu früh“. Mit Mailpit: kein Knopf, sobald die Mail verschickt ist.
- Den erfolgreichen Nachversand beim Bau einmal lokal mit Mailpit von Hand prüfen: Mailpit stoppen, anmelden, wieder starten, nach 2 Minuten senden, genau eine Mail kommt an.
- Test-Daten mit Präfix „E2E “, nur `@example.org`, am Ende löschen.

## Neuigkeiten

Eintrag in `src/lib/news/entries.ts`:

- ID: `039-anmeldung-entlasten`
- Titel: `Fehlende Bestätigungen nachsenden`
- Punkte:
  - **Siehst du in der Liste:** Unter „Kollektive“ steht „Bestätigung fehlt“, wenn die Mail an ein Kollektiv nicht rausging.
  - **Mit einem Klick nachsenden:** Öffne die Anmeldung und tippe auf „Bestätigung jetzt senden“.

## Akzeptanzkriterien

1. Fehlt eine Bestätigung, steht das in der Liste und auf der Detailseite, und jedes aktive Mitglied kann sie nachsenden. Danach zeigt die Seite den Zeitpunkt und keinen Knopf mehr.
2. Zwei gleichzeitige Klicks verschicken höchstens eine Mail. Schlägt der Versand fehl, bleibt „nicht verschickt“ stehen.
3. Mehrere Aufrufe von `/`, `/anmeldung` und `/voranmeldung` ohne Login lösen innerhalb einer Stunde höchstens eine Datenbank-Abfrage aus (lokal nachgezählt).
4. Änderungen an Zeitfenster und Datum in der App sind auf den öffentlichen Seiten sofort sichtbar. Nach dem letzten Tag sind die Formulare geschlossen, auch mit gefülltem Cache.
5. Alle Schutzschichten und Meldungen der Formulare verhalten sich wie vorher.
6. Die CSV-Dateien sind inhaltlich unverändert.
7. Die Klicktests aus B6 decken die neuen Funktionen ab und sind grün.
8. `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` grün; „Prüfungen“ und „Klicktests“ im PR grün.
9. Bei 375 × 812 und 1280 × 800 geprüft.

## Deploy

Datenbank-Änderung nein → mergen, Coolify deployt automatisch. Möglichst vor dem 17.01.2027.
