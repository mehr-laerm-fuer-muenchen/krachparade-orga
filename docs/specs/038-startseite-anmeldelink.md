# SPEC 038 – Link zur offenen Anmeldung auf der Startseite

Freigabe: ☑
Go: Chat-Freigabe („bauen“), 19.12.2026
Zweig: `agent/038-startseite-anmeldelink` · Risikoklasse B (`src/app/start/page.tsx`; durch die Freigabe-Zeile dieser Spec stuft das Skript den PR als C ein) · lokal · DB: nein

## Ziel

Kollektive, die `krachparade-orga.de` ohne Login öffnen, finden dort direkt den Weg zum passenden Formular: Solange das Zeitfenster der Voranmeldung oder der verbindlichen Anmeldung offen ist, steht oben auf der Startseite ein gut sichtbarer Kasten mit Link. Außerhalb der Zeitfenster sieht die Startseite aus wie bisher. Niemand muss den Link von Hand ein- oder ausschalten, es zählt das unter `/kollektive` eingestellte Zeitfenster.

## Nicht in dieser Spec

- Automatische Weiterleitung von `/` auf ein Formular. Die Beschreibung der App bleibt stehen, Google verlangt sie für das Login-Branding (Spec 036).
- Ankündigung vor dem Start („öffnet am …“) oder Hinweis nach dem Ende.
- Änderungen für angemeldete Mitglieder (sie sehen unter `/` weiter den Plan), an `/login`, an den Formularen oder am Zeitfenster selbst.

## Umsetzung

### B1 · Welche Formulare sind offen?

- Neue reine Funktion `openForms(edition, today)` in `src/lib/collectives/open-forms.ts`. Nutzt `registrationState` aus `window.ts`, „heute“ ist Parameter. Ergebnis: Liste der offenen Formulare mit Art, Adresse und letztem Tag; leer, wenn nichts offen ist.
- Unit-Tests: nichts eingestellt, vor dem Start, erster Tag, letzter Tag, nach dem Ende, beide offen.

### B2 · Kasten auf der Startseite

- `src/app/start/page.tsx`: Kasten zwischen der Einleitung und „Wofür die App da ist“, je offenem Formular einer. Sind beide offen, steht die verbindliche Anmeldung zuerst.
- Texte:
  - Voranmeldung: Überschrift „Voranmeldung für Kollektive“, Text „Ihr wollt bei der Krachparade am <dDay> dabei sein? Meldet euch hier unverbindlich vorab an. Offen bis <Datum>.“, Knopf „Zur Voranmeldung“ → `/voranmeldung`.
  - Anmeldung: Überschrift „Anmeldung für Kollektive“, Text „Meldet euer Kollektiv hier verbindlich für die Krachparade am <dDay> an. Offen bis <Datum>.“, Knopf „Zur Anmeldung“ → `/anmeldung`.
- Der Knopf im Kasten ist die Primär-Aktion. Solange ein Kasten da ist, wird der Login-Knopf „Anmelden“ unten schlichter (nur Rahmen) und heißt „Login für die Orga“, damit Kollektive ihn nicht mit der Anmeldung verwechseln. Ohne Kasten bleibt er, wie er ist.
- Das Zeitfenster wird bei jedem Aufruf geprüft (kein Cache). Ist die Datenbank nicht erreichbar oder der Spamschutz (Turnstile) nicht eingerichtet, fehlt nur der Kasten; die Startseite lädt trotzdem.

### B3 · Klicktests (Pflicht)

- `e2e/kollektiv-voranmeldung.spec.ts` und `e2e/kollektiv-anmeldung.spec.ts` ergänzen, weil dort das Zeitfenster schon geöffnet und zurückgesetzt wird: Bei offenem Fenster ohne Login `/` öffnen → Kasten sichtbar, kein horizontales Scrollen, Klick führt zum Formular. Bei geschlossenem Fenster fehlt der Kasten.
- `e2e/startseite.spec.ts`: Der Login-Test akzeptiert beide Beschriftungen, weil andere Tests das Zeitfenster gleichzeitig öffnen können.

## Neuigkeiten

Eintrag in `src/lib/news/entries.ts`:

- ID: `038-startseite-anmeldelink`
- Titel: `Startseite zeigt die offene Anmeldung`
- Punkt: **Link für Kollektive:** Solange Voranmeldung oder Anmeldung offen ist, steht der Link dazu ohne Login auf krachparade-orga.de.

## Akzeptanzkriterien

1. Ist nur die Voranmeldung offen, zeigt `/` ohne Login genau einen Kasten mit Link auf `/voranmeldung`; ist nur die Anmeldung offen, genau einen mit Link auf `/anmeldung`; sind beide offen, beide.
2. Der erste und der letzte Tag des Zeitfensters zählen als offen. Außerhalb sieht die Startseite aus wie bisher.
3. Angemeldete Mitglieder sehen unter `/` weiter den Plan.
4. Die Klicktests aus B3 decken die neue Funktion ab und sind grün.
5. `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` grün; „Prüfungen“ und „Klicktests“ im PR grün.
6. Bei 375 × 812 und 1280 × 800 geprüft.

## Deploy

Datenbank-Änderung nein → mergen, Coolify deployt automatisch.
