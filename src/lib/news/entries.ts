// Release notes behind the bell in the header (spec 015). Every spec brings
// its entry; it goes live with the deploy. Newest first.

export type NewsItem = { lead: string; text?: string };

export type NewsEntry = {
  /** Unique, e.g. the spec name "015-neuigkeiten" or "r1-start". */
  id: string;
  /** "YYYY-MM-DD", calendar day in Europe/Berlin. */
  date: string;
  /** Short, at most 60 characters. */
  title: string;
  /** 1–5 points. */
  items: NewsItem[];
};

export const NEWS: NewsEntry[] = [
  {
    id: "045-status-eingeladen",
    date: "2026-12-24",
    title: "Eingeladene Kollektive erkennst du von selbst",
    items: [
      {
        lead: "Status springt um",
        text: "Geht die Mail mit dem Termin fürs Vortreffen raus, steht die Voranmeldung auf „Eingeladen“.",
      },
      {
        lead: "Ohne Termin bleibt „Neu“",
        text: "So siehst du, wer noch eine Einladung mit Datum braucht. Von Hand ändern geht weiter.",
      },
    ],
  },
  {
    id: "044-vortreffen-anzeigen",
    date: "2026-12-24",
    title: "Vortreffen steht auf der Voranmeldung",
    items: [
      {
        lead: "Termin vorab sichtbar",
        text: "Kollektive sehen Tag und Uhrzeit des Vortreffens schon, bevor sie das Formular ausfüllen.",
      },
      {
        lead: "Eintragen wie bisher",
        text: "Admins pflegen den Termin unter „Kollektive“, der Ort steht weiter nur in der Bestätigungs-Mail.",
      },
    ],
  },
  {
    id: "041-doku-seite",
    date: "2026-12-20",
    title: "Es gibt jetzt eine Doku",
    items: [
      {
        lead: "Nachlesen",
        text: "Unter Einstellungen findest du den Link zur Doku mit allen Bereichen der App.",
      },
      {
        lead: "Für Kollektive",
        text: "Dort steht auch, wie ihr die App für euch selbst einrichtet.",
      },
      {
        lead: "Name der Ausgabe",
        text: "Admins ändern ihn unter Einstellungen, er steht dann auch im Menü und über dem Tagesablauf.",
      },
      {
        lead: "Euer Kollektiv",
        text: "Darunter stellen Admins Namen, Kontaktadresse und Datenschutztext ein. Für uns bleibt alles gleich.",
      },
    ],
  },
  {
    id: "039-anmeldung-entlasten",
    date: "2026-12-20",
    title: "Fehlende Bestätigungen nachsenden",
    items: [
      {
        lead: "Siehst du in der Liste",
        text: "Unter „Kollektive“ steht „Bestätigung fehlt“, wenn die Mail an ein Kollektiv nicht rausging.",
      },
      {
        lead: "Mit einem Klick nachsenden",
        text: "Öffne die Anmeldung und tippe auf „Bestätigung jetzt senden“.",
      },
    ],
  },
  {
    id: "038-startseite-anmeldelink",
    date: "2026-12-19",
    title: "Startseite zeigt die offene Anmeldung",
    items: [
      {
        lead: "Link für Kollektive",
        text: "Solange Voranmeldung oder Anmeldung offen ist, steht der Link dazu ohne Login auf krachparade-orga.de.",
      },
    ],
  },
  {
    id: "037-kollektiv-voranmeldung",
    date: "2026-12-02",
    title: "Voranmeldung für Kollektive",
    items: [
      {
        lead: "Öffentliche Voranmeldung unter /voranmeldung",
        text: "Kollektive melden sich mit Namen, E-Mail und Handynummer unverbindlich vorab an.",
      },
      {
        lead: "Automatische Einladungs-Mail",
        text: "Nach dem Absenden geht eine formatierte HTML-Mail mit Bestätigung und Location-Einladung raus.",
      },
      {
        lead: "Zwei Bereiche unter „Kollektive“",
        text: "Du klappst jetzt getrennt zwischen „Voranmeldung Kollektive“ und „Verbindliche Anmeldung“ auf.",
      },
    ],
  },
  {
    id: "034-dunkles-design",
    date: "2026-11-18",
    title: "Hell oder dunkel – du entscheidest",
    items: [
      {
        lead: "Neuer Schalter unter Einstellungen → Darstellung",
        text: "Mit Sonne und Mond wechselst du zwischen hellem und dunklem Design.",
      },
      {
        lead: "Gilt pro Gerät",
        text: "Die Wahl bleibt auf diesem Handy oder Laptop gespeichert. Mit „Wie das Gerät“ folgt die App wieder deiner Systemeinstellung.",
      },
    ],
  },
  {
    id: "033-tshirt-uebersicht",
    date: "2026-11-18",
    title: "T-Shirt-Übersicht",
    items: [
      {
        lead: "Alle Shirts auf einen Blick",
        text: "Unter „Kollektive“ siehst du, wie viele Shirts je Art und Größe bestellt sind.",
      },
      {
        lead: "Wer hat was bestellt",
        text: "Je Kollektiv Anzahl, Größen und Betrag.",
      },
      {
        lead: "Umsatz",
        text: "Was die Shirts einbringen, zugesagt und erwartet, mit dem Soli-Anteil.",
      },
    ],
  },
  {
    id: "032-bestaetigungs-mail",
    date: "2026-11-18",
    title: "Bestätigungs-Mail für Kollektive",
    items: [
      {
        lead: "Mail nach der Anmeldung",
        text: "Kollektive bekommen nach dem Absenden eine Bestätigung mit Kosten, die oder der Wagenverantwortliche in Kopie.",
      },
      {
        lead: "Siehst du unter „Kollektive“",
        text: "An jeder Anmeldung steht, ob die Mail rausging.",
      },
    ],
  },
  {
    id: "031-kollektiv-anmeldung",
    date: "2026-11-18",
    title: "Anmeldung der Kollektive",
    items: [
      {
        lead: "Eigenes Formular statt Google",
        text: "Kollektive melden sich unter /anmeldung an, ohne Google-Konto.",
      },
      {
        lead: "Alles unter „Kollektive“",
        text: "Du siehst alle Anmeldungen mit Fahrzeugen, TÜV, Soundkopplung, Westen und Shirts.",
      },
      {
        lead: "Zusagen und Warteliste",
        text: "Setze den Status direkt an der Anmeldung und schreib interne Notizen.",
      },
      {
        lead: "CSV-Export",
        text: "Für die Auswahlkommission mit einem Klick.",
      },
    ],
  },
  {
    id: "030-krachparade-tag",
    date: "2026-11-07",
    title: "Der Tag der Krachparade",
    items: [
      {
        lead: "Neue Seite „Krachparade“",
        text: "Ablauf des Tages mit Spalten für Programm, Demozug und Orga. Am Laptop verschiebst du Blöcke per Drag & Drop, am Handy mit ±15 min.",
      },
      {
        lead: "Checklisten am Ablauf",
        text: "Jeder Eintrag hat eine Checkliste zum Abhaken, z. B. „Schild „Ab hier Sound AUS“ gestellt“.",
      },
      {
        lead: "Rollen am Tag",
        text: "Wer macht Versammlungsleitung, Demozentrale & Co.? Unbesetzte Rollen siehst du sofort.",
      },
      { lead: "Startet mit dem Ablauf von 2026", text: "Passt ihn gemeinsam an." },
    ],
  },
  {
    id: "029-top-loeschen",
    date: "2026-11-07",
    title: "TOPs löschen",
    items: [
      {
        lead: "Papierkorb am TOP",
        text: "Im Bearbeiten-Modus löschst du einen TOP jetzt samt seinen Punkten. Vorher fragt die App nach und sagt dir, wie viele Beschlüsse und To-dos dabei mit verschwinden.",
      },
    ],
  },
  {
    id: "028-punkt-mehrzeilig",
    date: "2026-11-07",
    title: "Längere Punkte im Protokoll",
    items: [
      {
        lead: "Mehrere Zeilen",
        text: "Punkte im Protokoll dürfen jetzt mehrere Zeilen haben. Am Laptop geht das mit Umschalt+Enter, am Handy mit Enter. Gespeichert wird am Handy mit „Speichern“.",
      },
      {
        lead: "Bleibt erhalten",
        text: "Die Zeilen siehst du auch in der Leseansicht, in deinen Aufgaben und beim Kopieren als Text oder Markdown.",
      },
    ],
  },
  {
    id: "026-gantt-zeitfenster",
    date: "2026-10-17",
    title: "Zeitfenster im Gantt",
    items: [
      {
        lead: "Helles Band",
        text: "Hinter jedem Balken zeigt ein helles Band das Zeitfenster von frühestens bis spätestens. Über „Fenster“ blendest du die Bänder aus und ein.",
      },
      {
        lead: "Luft und Pin",
        text: "Im Label steht jetzt die Luft, feste Termine haben einen Pin.",
      },
      {
        lead: "Kritisch und knapp",
        text: "Kritisch (keine Luft) hat einen pinken Rahmen, knapp (höchstens 7 Tage) einen gestrichelten – im Gantt und in der Wochenliste. Der Filter „Kritisch & knapp“ erklärt, was das heißt.",
      },
      {
        lead: "Ursache",
        text: "Ist etwas nur im Verzug, weil davor etwas klemmt, nennt das Element jetzt die Ursache – ein Tipp darauf führt direkt hin.",
      },
    ],
  },
  {
    id: "025-zeitfenster-rechnung",
    date: "2026-10-17",
    title: "Zeitfenster statt fester Abstände",
    items: [
      {
        lead: "Zeitfenster und Lage",
        text: "Jedes Plan-Element hat jetzt ein Zeitfenster von frühestens bis spätestens und eine Lage: fest, so früh wie möglich, so spät wie möglich oder frei im Fenster. Du findest beides im Element.",
      },
      {
        lead: "Abstände sind Mindestabstände",
        text: "(„mind. 7 T danach“). 0 heißt: nur die Reihenfolge zählt.",
      },
      {
        lead: "Luft",
        text: "zeigt, wie weit etwas noch rutschen kann. Der Filter heißt jetzt „Kritisch & knapp“: kritisch = keine Luft, knapp = höchstens 7 Tage.",
      },
      {
        lead: "Neuer Status „Zu früh“",
        text: "(gelb), wenn etwas vor seinem Vorgänger liegt. Erreichte Elemente bleiben an dem Tag, an dem sie abgehakt wurden.",
      },
      {
        lead: "Ziehen legt den Termin selbst fest",
        text: "(Lage „Frei im Fenster“). Deine bisherigen Termine sind gleich geblieben; die Fenster im Gantt kommen mit dem nächsten Update.",
      },
    ],
  },
  {
    id: "024-fortschritt-aks",
    date: "2026-10-17",
    title: "Fortschritt in den AKs",
    items: [
      {
        lead: "AK-Karten",
        text: "zeigen jetzt, wie viele To-dos schon erledigt sind – mit Fortschrittsleiste.",
      },
      {
        lead: "Aufgabenbereiche",
        text: "erkennst du am Pfeil als aufklappbar; im Kopf steht ihr Fortschritt.",
      },
      {
        lead: "Alles erledigt ✓",
        text: "erscheint, sobald in einem Bereich nichts mehr offen ist.",
      },
    ],
  },
  {
    id: "023-klarer-machen",
    date: "2026-10-17",
    title: "Fälligkeiten mit Datum, Fortschritt im Panel",
    items: [
      {
        lead: "Fälligkeiten von To-dos",
        text: "stehen jetzt mit Datum da, z. B. „fällig 18.12. (3 Tage vor Start)“.",
      },
      {
        lead: "Fortschritt",
        text: "siehst du auch oben im Panel, neben Status und Puffer.",
      },
      {
        lead: "Der Käfer",
        text: "heißt jetzt „Feedback zur App“ – Inhaltliches zur Krachparade gehört in die Notizen.",
      },
    ],
  },
  {
    id: "018-ak-arbeitsbereich",
    date: "2026-10-16",
    title: "Arbeitsbereich für jeden AK",
    items: [
      {
        lead: "AKs auf einen Blick.",
        text: "Die Seite „AKs“ zeigt für jeden AK, was in Verzug ist, was wackelt, wie viele To-dos offen sind und was als Nächstes ansteht.",
      },
      {
        lead: "Arbeitsbereich je AK.",
        text: "Tipp eine AK-Karte an: Oben steht, was Aufmerksamkeit braucht, darunter je Aufgabenbereich Plan, To-dos aus Treffen und Beschlüsse. Abhaken geht direkt dort.",
      },
      {
        lead: "Laufende Aufgaben.",
        text: "Punkte ohne Termin trägst du im Aufgabenbereich ein. Sie stehen nicht im Gantt, aber in „Meine“ unter „Ohne Datum“.",
      },
      {
        lead: "Notizen.",
        text: "Freie Notizen gibt es jetzt für den ganzen AK und für jeden Aufgabenbereich.",
      },
      {
        lead: "AKs verwalten.",
        text: "Wer in welchem AK ist und welche Bereiche dazugehören, pflegst du über „AKs verwalten“ oben auf der Seite.",
      },
    ],
  },
  {
    id: "017-protokoll-lesen",
    date: "2026-10-16",
    title: "Protokolle lesen und bearbeiten",
    items: [
      {
        lead: "Leseansicht.",
        text: "Fertige Protokolle zeigen oben die Kurzfassung, dann Beschlüsse und To-dos, darunter die Infos je TOP – ohne Eingabefelder.",
      },
      {
        lead: "Ein Knopf zum Wechseln.",
        text: "Mit „Bearbeiten“ und „Leseansicht“ wechselst du jederzeit. Entwürfe öffnen zum Bearbeiten, finale Protokolle zum Lesen.",
      },
      {
        lead: "Kurzfassung.",
        text: "Ein paar Sätze zum Treffen, die oben in der Leseansicht und im Telegram-Text stehen.",
      },
    ],
  },
  {
    id: "016-checklisten-fortschritt",
    date: "2026-10-16",
    title: "Abhaken und Fortschritt im Plan",
    items: [
      {
        lead: "Fortschritt auf einen Blick.",
        text: "Hat ein Element To-dos, zeigen Gantt und Wochenliste, wie viele davon erledigt sind, zum Beispiel „3/10“.",
      },
      {
        lead: "Abhaken in der Wochenliste.",
        text: "Das Kästchen vor einem Element markiert es als erreicht. Über „3/10“ klappst du die To-dos auf und hakst sie einzeln ab.",
      },
      {
        lead: "Alles erledigt?",
        text: "Ist das letzte To-do abgehakt, fragt die App, ob das Element erreicht ist.",
      },
      {
        lead: "„Gespeichert ✓“.",
        text: "Neben jedem Feld siehst du kurz, dass deine Eingabe gespeichert ist.",
      },
      {
        lead: "Beschluss statt Entscheidung.",
        text: "Im Protokoll heißt es jetzt überall „Beschluss“.",
      },
    ],
  },
  {
    id: "015-neuigkeiten",
    date: "2026-10-16",
    title: "Neuigkeiten in der App",
    items: [
      {
        lead: "Glocke in der Kopfleiste.",
        text: "Hier steht ab jetzt nach jedem Update, was neu ist. Ein pinker Punkt zeigt, dass es seit deinem letzten Blick etwas Neues gibt.",
      },
      {
        lead: "Am Handy nur noch das Logo.",
        text: "Damit Glocke, Käfer und Countdown in eine Zeile passen, entfällt am Handy der Schriftzug.",
      },
    ],
  },
  {
    id: "013-begriff-krachparade",
    date: "2026-10-16",
    title: "Alles zählt auf die Krachparade",
    items: [
      {
        lead: "Neuer Begriff.",
        text: "Der große Tag heißt in der App jetzt überall „Krachparade“, auch die Linie im Gantt.",
      },
      {
        lead: "Countdown in Tagen.",
        text: "Oben steht, wie viele Tage es noch sind, zum Beispiel „noch 204 T“. Termine im Plan zeigen den Abstand als „80 T vorher“.",
      },
    ],
  },
  {
    id: "014-feedback",
    date: "2026-10-16",
    title: "Feedback direkt in der App",
    items: [
      {
        lead: "Käfer in der Kopfleiste.",
        text: "Fehler oder Wunsch melden, ohne die Seite zu verlassen. Seite, Gerät und das gerade offene Plan-Element hängen automatisch dran.",
      },
      {
        lead: "Alle Meldungen einsehbar.",
        text: "Unter Einstellungen → Feedback (am Handy unter „Mehr“) siehst du alle Meldungen mit Status und Antwort.",
      },
    ],
  },
  {
    id: "r1-start",
    date: "2026-10-15",
    title: "Start der Orga-App",
    items: [
      {
        lead: "Plan bis zur Krachparade.",
        text: "Alle Meilensteine und Vorgänge als Gantt oder Liste am Laptop und als Liste nach Wochen am Handy, rückwärts von der Krachparade gerechnet. Verschiebt sich etwas, rechnet die App alle abhängigen Termine neu und zeigt Puffer und Verzug.",
      },
      {
        lead: "Bearbeiten direkt im Plan.",
        text: "Balken ziehen oder an den Rändern verlängern, am Handy über −7/−1/+1/+7 T. Jedes Element hat To-dos, Notizen und einen Verlauf.",
      },
      {
        lead: "AKs.",
        text: "Die vorgeschlagenen Arbeitskreise mit ihren Aufgabenbereichen. Über „Mach ich mit“ trägst du dich selbst ein. Die AKs sind noch ein Vorschlag, bis sie gemeinsam beschlossen sind.",
      },
      {
        lead: "Protokolle.",
        text: "Treffen mit TOPs, Beschlüssen und To-dos mitschreiben oder Notizen und Transkripte einfügen.",
      },
      {
        lead: "Meine Aufgaben.",
        text: "Alles, was bei dir liegt, als Zeitliste: eigene Plan-Elemente und To-dos aus Plan und Protokollen. Abhaken direkt in der Liste, die pinke Zahl zeigt Überfälliges.",
      },
    ],
  },
];
