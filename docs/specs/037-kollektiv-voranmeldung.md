# SPEC 037 – Voranmeldung der Kollektive

Freigabe: ☑
Go: Chat-Freigabe (Ja), 02.12.2026
Zweig: `agent/037-kollektiv-voranmeldung` · Risikoklasse **C** (neue öffentliche Seite ohne Login: `src/proxy.ts`, `src/app/(public)/**`, neue öffentliche Action `src/actions/collective-preregistration.ts`, `AGENTS.md`, `agents/risikoklassen.json`; Einschätzung, maßgeblich ist das Skript) · lokal · DB: ja (1 neue Tabelle `collective_preregistrations`, 5 neue Spalten an `editions`)

## Ziel

Kollektive melden sich über die öffentliche Seite **`/voranmeldung`** (ohne Login) kurz und unverbindlich vorab an – nur mit Name des Kollektivs, Name der Hauptansprechperson (Vor- und Nachname), E-Mail und Handynummer. Nach dem Absenden erhalten sie automatisch eine schön formatierte HTML-E-Mail (im App-Stil, ohne externe Server, mit Text-Fallback), die den Eingang bestätigt und zu einer Location einlädt (mit Ort, Datum und Uhrzeit aus der App oder einem allgemeinen Einladungstext, falls noch kein Termin eingetragen ist). Unter **`/kollektive`** wählt die Orga zwischen zwei klappbaren Bereichen: **„Voranmeldung Kollektive“** (neue Übersicht mit Zeitfenster, Location-Einstellungen, Liste, CSV-Export und Link-Kopie) und **„Verbindliche Anmeldung“** (bisherige Übersicht aus Spec 031). Beide Bereiche klappen per Klick ihren Info-Bereich auf und zu.

## Nicht in dieser Spec

- Automatische Übernahme von Voranmeldungs-Daten in das verbindliche Formular `/anmeldung`
- Erneutes Versenden der Bestätigungs-Mail aus `/kollektive`
- Info-Mail an das Orga-Postfach bei neuer Voranmeldung
- Externe Bilder, Webfonts oder Tracking-Links in der HTML-E-Mail
- Verknüpfung oder Abgleich zwischen Voranmeldungen und verbindlichen Anmeldungen

## Umsetzung

### Teil A · Datenmodell, Regeln & Actions

**A1 · Tabellen** (`src/db/schema.ts`, nur hinzufügend)

- `editions`: fünf neue nullable Spalten:
  - `preregistration_opens_on` (`date`), `preregistration_closes_on` (`date`): Zeitfenster für `/voranmeldung`. Beide leer heißt: Voranmeldung geschlossen.
  - `preregistration_event_date` (`date`), `preregistration_event_time` (`text`), `preregistration_event_location` (`text`): optionale Termindaten für die Location-Einladung in der Bestätigungs-Mail (mit Check-Constraints auf die Längen).
- Neue Tabelle `collective_preregistrations` (Speicherung wie bei `collective_registrations`, inkl. 3-Monats-Löschfrist):
  - `id` (uuid), `edition_id` (→ `editions`, Pflicht)
  - `status` (`text`, Default `'new'`, Check: `'new'`, `'invited'`, `'done'`)
  - `internal_note` (`text`, nullable)
  - `collective_name` (`text`, Pflicht)
  - `contact_first_name` (`text`, Pflicht), `contact_last_name` (`text`, Pflicht)
  - `contact_email` (`text`, Pflicht, klein geschrieben), `contact_phone` (`text`, Pflicht)
  - `privacy_confirmed_at` (`timestamptz`, Pflicht)
  - `confirmation_sent_at` (`timestamptz`, nullable)
  - `created_at`, `updated_at` (`timestamptz`)
  - Index auf `(edition_id, created_at)` sowie Unique-Index auf `(edition_id, lower(collective_name), contact_email)`.

**A2 · Reine Funktionen & Mail-Versand** (`src/lib/collectives/`, `src/lib/mail/`, mit Unit-Tests)

- `src/lib/collectives/preregistration-schema.ts`: Zod-Schema für `/voranmeldung` mit deutschen Fehlermeldungen (wiederverwendet Längen/Validierung aus `registration-schema.ts`):
  - `collectiveName` (1–200 Zeichen, getrimmt, Pflicht)
  - `contactFirstName`, `contactLastName` (1–80 Zeichen, getrimmt, Pflicht)
  - `contactEmail` (gültige E-Mail, klein geschrieben, max. 254 Zeichen)
  - `contactPhone` (`isValidPhone`, 6–30 Zeichen, Pflicht)
  - `privacyConfirmed` (`true`, Pflicht)
- `src/lib/collectives/preregistration-mail.ts`: Baut die Bestätigungs-Mail (`to`, `subject`, `text`, `html`):
  - Inhalt: persönliche Anrede (`Hallo <Vorname>,`), Bestätigung dass die Voranmeldung für `<Kollektiv>` zur Krachparade (`dDay`) eingegangen ist, sowie ein klar hervorgehobener Block für die Location-Einladung:
    - Sind Datum, Uhrzeit oder Ort durch Admins gepflegt, stehen die konkreten Angaben darin.
    - Sind keine Termindaten eingetragen, greift ein sauber formulierter allgemeiner Einladungstext („Wir laden euch herzlich zu unserem Kennenlern- und Location-Treffen ein – das genaue Datum und den Ort schicken wir euch noch rechtzeitig vorab.“).
  - Gestaltung (`html`): schlichtes, responsives HTML mit Inline-CSS im App-Stil (Forest-Kopfleiste `#0f3a2d` mit Pink-Akzentlinie `#ff6fa0`, heller Hintergrund `#f5f6f4`, weiße Karte `#ffffff` mit Rahmen `#dce2de`, Text `#18231e`), komplett ohne externe Bilder oder Schriften; alle dynamischen Inhalte werden HTML-escaped, einzeilige Werte mit `singleLine` bereinigt. Keine Telefonnummer in der Mail.
  - Text-Teil (`text`): vollständige Textfassung als Fallback.
- `src/lib/mail/send.ts`: `OutgoingMail` um optionales `html?: string` ergänzen und an `nodemailer` übergeben.
- `src/lib/collectives/preregistration-csv.ts` (oder gemeinsamer CSV-Helfer mit `csv.ts`): CSV-Export der Voranmeldungen mit Semikolon, UTF-8 BOM und CSV-Injection-Schutz (`=`, `+`, `-`, `@`).
- `src/lib/collectives/window.ts`: bestehende Funktionen `registrationState` und `windowError` werden unverändert für das Voranmeldungs-Zeitfenster mitgenutzt.

**A3 · Actions & DB-Helfer**

- `src/db/collectives.ts`: Abfragen für Voranmeldungen (`listPreregistrations`, `getPreregistration`, `getRecentPreregistrationSummary`, `countPreregistrations`, `preregistrationExists`, `setPreregistrationWindow`, `setPreregistrationLocation`).
- `src/actions/collective-preregistration.ts` (Ausnahme von Regel 8, ohne Login):
  - `submitPreregistration(input, metaInput)`: gleicher Schutz wie `submitRegistration` (Honeypot `website`, signierter `formToken` mit `MIN_FILL_SECONDS`, Cloudflare Turnstile, Zeitfenster `open`, Zod-Prüfung, Duplikat-Check, Obergrenze `MAX_REGISTRATIONS`, danach `after(() => sendPreregistrationConfirmation(...))`). Weiterleitung auf `/voranmeldung/danke?id=…`.
- `src/actions/collective-registrations-admin.ts` (mit `requireMember()` / `actor`, IDs per Zod geprüft):
  - `setPreregistrationStatus(id, status)` und `setPreregistrationNote(id, note)` (alle aktiven Mitglieder)
  - `deletePreregistration(id)` (nur Admins)
  - `updatePreregistrationWindow(opensOn, closesOn)` (nur Admins, `opensOn <= closesOn <= dDay`)
  - `updatePreregistrationLocation(eventDate, eventTime, eventLocation)` (nur Admins; alle Felder optional/leerbar, Längen und Datumsformat per Zod geprüft)
  - `deleteAllPreregistrations()` (nur Admins, erst ab `retentionEnd`)

**A4 · Seed** (`src/db/seed.ts`, ohne `--prod`)

- Zwei ausgedachte Voranmeldungen (`@example.org`, `+49 000 …`), z. B. „Testkollektiv Vorlauf“ und „Klangkollektiv Ost“. Zeitfenster und Location bleiben in Dev zunächst leer. `SEED_VERSION` erhöhen.

### Teil B · Öffentliche Seite `/voranmeldung`

- `src/proxy.ts`: `/voranmeldung` zu `PUBLIC_PATHS` hinzufügen (erlaubt `/voranmeldung` und `/voranmeldung/danke` ohne Login).
- `src/app/(public)/voranmeldung/page.tsx`:
  - Bei geschlossenem/zukünftigem Zeitfenster oder fehlender Turnstile-Konfiguration: gleicher Hinweis-Kasten wie `/anmeldung`, angepasst auf „Voranmeldung“.
  - Bei offenem Zeitfenster: kurze Einleitung („Voranmeldung Krachparade <dDay>“), Hinweis auf Zeitfenster-Ende („Voranmeldung offen bis …“), Formular mit:
    1. Name des Kollektivs*
    2. Vorname Hauptansprechperson* (`autocomplete="given-name"`)
    3. Nachname Hauptansprechperson* (`autocomplete="family-name"`)
    4. E-Mail* (`autocomplete="email"`)
    5. Handynummer* (`autocomplete="tel"`)
    6. Datenschutz-Checkbox* (Speicherung zur Planung der Krachparade 2027, Löschfrist 3 Monate nach dem D-Day am `08.08.2027`, Bestätigung inkl. Location-Einladung per E-Mail)
  - Turnstile (wenn aktiv), Entwurf im `localStorage` (nach Hydration laden, nach Absenden löschen), `text-base` (16 px) auf Feldern, mindestens 44 × 44 px Tippflächen, Fehler am Feld (`FieldError`) mit Sprung zum ersten Fehler.
- `src/app/(public)/voranmeldung/danke/page.tsx`:
  - Zeigt „Danke, eure Voranmeldung ist da!“, innerhalb von 60 Min den Namen des Kollektivs und den Hinweis auf die Bestätigungs-Mail inkl. Location-Einladung (inkl. Spam-Ordner-Hinweis). Keine Kontaktdaten.

### Teil C · Auswertung `/kollektive` & Regeln

**C1 · Regeln** (Klasse C, von dieser Spec ausdrücklich verlangt)

- `AGENTS.md` (Abschnitt 1 „Daten“, Regel 8 und Abschnitt 5 „Risikoklassen“) und `agents/risikoklassen.json` ergänzen um:
  - `src/actions/collective-preregistration.ts` als öffentliche Action (Ausnahme von Regel 8, Klasse C)
  - `collective_preregistrations` bei der Handynummer-/Löschfrist-Ausnahme (Abschnitt 1 und Regel 9).

**C2 · Zwei klappbare Bereiche unter `/kollektive`** (`src/app/(app)/kollektive/page.tsx`, `src/components/collectives/`)

- Oben Löschfrist-Hinweis (sobald ab `08.08.2027` noch Voranmeldungen oder Anmeldungen existieren).
- Darunter zwei klappbare Bereiche (mit gut bedienbaren 44 px+ Kopfzeilen, standardmäßig eingeklappt oder per Klick unabhängig auf- und zuklappbar):
  1. **„Voranmeldung Kollektive“**:
     - Zeitfenster-Status + „Link zur Voranmeldung kopieren“ (`/voranmeldung`) + „CSV exportieren“ (`/kollektive/voranmeldung/export`).
     - Kennzahlen-Kacheln (Gesamt, je Status).
     - Such- und Filterleiste + Liste (Laptop: Tabelle; Handy: Karten) mit Link auf `/kollektive/voranmeldung/[id]`.
     - Für Admins: Zeitfenster der Voranmeldung einstellen, Location-Einladung für die Bestätigungs-Mail (Datum, Uhrzeit, Ort) pflegen, „Alle Voranmeldungen löschen“ (ab `retentionEnd`).
  2. **„Verbindliche Anmeldung“**:
     - Enthält den gesamten bisherigen Bereich aus Spec 031 unverändert (Zeitfenster, Link zur Anmeldung kopieren, CSV exportieren, Kennzahlen, Westen, Anmelde-Liste, T-Shirts, Admin-Bereich).
- `src/app/(app)/kollektive/voranmeldung/export/route.ts`: prüft `requireMember()`, Dateiname `kollektive-voranmeldung-kp27-JJJJ-MM-TT.csv`.
- `src/app/(app)/kollektive/voranmeldung/[id]/page.tsx`: Detailansicht mit `mailto:` / `tel:`, Status-Auswahl (`Neu`, `Eingeladen`, `Erledigt`), interner Notiz, Mail-Versandzeitpunkt und Admin-Löschen.

### Teil D · Klicktest & Unit-Tests (Pflicht)

- `e2e/kollektiv-voranmeldung.spec.ts`:
  - Als Admin unter `/kollektive` den Bereich „Voranmeldung Kollektive“ aufklappen, Zeitfenster auf heute setzen und Location-Infos („E2E Location“, Datum, Uhrzeit) speichern (alte Werte merken).
  - Ohne Login `/voranmeldung` öffnen → leeres Formular absenden → Fehlermeldung am Pflichtfeld.
  - Formular mit „E2E Voranmeldung“, `voranmeldung@example.org`, `+49 000 0000088`, Vor-/Nachname und Datenschutz-Haken ausfüllen, Mindestzeit per `page.clock` vorspulen, absenden → Weiterleitung auf `/voranmeldung/danke`.
  - Mailpit-Prüfung (wenn Mailpit lokal läuft, sonst wie in `e2e/kollektiv-anmeldung.spec.ts` mit Hinweis überspringen): genau eine Mail an `voranmeldung@example.org`, HTML- und Text-Inhalt vorhanden, enthält Kollektivname und „E2E Location“, keine Telefonnummer.
  - Unter `/kollektive`: Beide Bereiche „Voranmeldung Kollektive“ und „Verbindliche Anmeldung“ per Klick aufklappen; „E2E Voranmeldung“ steht in der Voranmeldungs-Liste, Detail öffnen, Status ändern, danach löschen; alte Werte wiederherstellen.
  - Bei 375 × 812 und 1280 × 800 kein horizontales Scrollen auf `/voranmeldung` und `/kollektive`.
- Unit-Tests für `preregistration-schema.ts`, `preregistration-mail.ts` (mit und ohne gepflegte Location, HTML-Escaping, Text-Fallback) und `preregistration-csv.ts`.

## Neuigkeiten

Eintrag in `src/lib/news/entries.ts`:
- ID: `037-kollektiv-voranmeldung`
- Titel: `Voranmeldung für Kollektive`
- Punkte:
  - **Öffentliche Voranmeldung unter /voranmeldung:** Kollektive melden sich mit Namen, E-Mail und Handynummer unverbindlich vorab an.
  - **Automatische Einladungs-Mail:** Nach dem Absenden geht eine formatierte HTML-Mail mit Bestätigung und Location-Einladung raus.
  - **Zwei Bereiche unter „Kollektive“:** Du klappst jetzt getrennt zwischen „Voranmeldung Kollektive“ und „Verbindliche Anmeldung“ auf.

## Akzeptanzkriterien

1. `/voranmeldung` ist ohne Login erreichbar, zeigt außerhalb des Zeitfensters nur den Hinweis und prüft innerhalb des Zeitfensters die 5 Eingabefelder + Datenschutz-Checkbox sowie den Spamschutz (Honeypot, Mindestzeit, Turnstile).
2. Nach dem Absenden landet der Eintrag in `collective_preregistrations`, die Danke-Seite `/voranmeldung/danke` erscheint ohne Kontaktdaten, und es wird eine formatierte HTML-E-Mail (mit Text-Fallback) mit Bestätigung und Location-Einladung verschickt.
3. Admins können unter `/kollektive` im Bereich „Voranmeldung Kollektive“ das Zeitfenster sowie Ort, Datum und Uhrzeit für die Location-Einladung einstellen und nach der Löschfrist alle Voranmeldungen löschen.
4. Unter `/kollektive` sind die beiden klappbaren Bereiche „Voranmeldung Kollektive“ und „Verbindliche Anmeldung“ getrennt auswähl- und einklappbar; im Bereich „Verbindliche Anmeldung“ bleibt die bisherige Übersicht vollständig erhalten.
5. Mindestens ein Klicktest in `e2e/` (`e2e/kollektiv-voranmeldung.spec.ts`) deckt die neue Funktion ab und ist grün.
6. `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` grün; „Prüfungen“ und „Klicktests“ im PR grün.
7. Bei 375 × 812 und 1280 × 800 geprüft.

## Deploy

Datenbank-Änderung ja → Neon-Backup-Zweig `backup-vor-037` von `production` → `pnpm db:push:prod` (vom PR-Zweig, durch berechtigte Entwickler:in) → mergen → `deploy --db-erledigt`.
