# Selbst einrichten: Überblick

Ihr könnt die App für euer eigenes Kollektiv betreiben, getrennt von unserer und mit euren eigenen Daten. Der Code steht unter der [MIT-Lizenz](https://github.com/mehr-laerm-fuer-muenchen/krachparade-orga/blob/main/LICENSE): Ihr dürft ihn benutzen und verändern. Ausgenommen ist das Logo von Mehr Lärm für München.

## Welcher Weg passt zu euch?

| | Für Laien | Für technisch Versierte |
|---|---|---|
| Vorwissen | keins, alles wird erklärt | Docker, Git, Kommandozeile |
| Erklärung | jeder Schritt einzeln | Befehle am Stück, Tabelle aller Variablen |
| Auf einem Server | am besten mit jemandem, der sich auskennt | Caddy liegt bei, eigener Proxy geht auch |
| | [Zur Anleitung](./laien) | [Zur Anleitung](./versierte) |

## Was ihr braucht

| | Ausprobieren | Richtig benutzen |
|---|---|---|
| Rechner | Windows oder Mac | Server mit x86-Prozessor (amd64), am besten mit 2 GB RAM oder mehr |
| Programme | Docker Desktop und Git | Docker und Git |
| Datenbank | Konto bei Neon, kostenloser Tarif | Konto bei Neon |
| Domain | nein | ja, zum Beispiel `orga.example.org` |
| Google-Konto | nein | ja, für den Login |
| Kosten | keine | Miete für Server und Domain |

## Was ihr vorher wissen solltet

- **Namen, Kontakt und Datenschutztext gehören euch.** Nach dem Einrichten stehen neutrale Namen wie „Unser Kollektiv“ in der App. Admins ändern sie unter **Einstellungen → Euer Kollektiv**: Name des Kollektivs, Name der App, eure Veranstaltung, Kontaktadresse, Impressum und Datenschutztext. Name und Datum der aktuellen Ausgabe stehen direkt darüber unter **Ausgabe**.
- **Euer Logo** kommt als Datei dazu: `mlfm-logo.png` austauschen, App neu starten. [So geht’s](./betrieb#logo).
- **Die Startdaten kommen von uns.** Beim Ausprobieren seht ihr als Beispiel die Planung einer Clubnacht. Im Echtbetrieb starten AKs, Plan und Tagesablauf mit unserer Vorlage für die Krachparade. Alles davon könnt ihr in der App ändern oder löschen.
- **Die Formulare für Kollektive sind für eine Demo mit Wagen gemacht.** Sie fragen zum Beispiel nach Fahrzeug und TÜV. Passt das nicht zu euch, lasst sie einfach zu. Öffnen lassen sie sich erst, wenn Kontaktadresse und Datenschutztext eingetragen sind.
- **Auf einem Server geht nur Neon als Datenbank.** Ein eigenes Postgres reicht nicht, weil die App über eine Schnittstelle von Neon spricht.
- **Ein Raspberry Pi oder ein anderer ARM-Server geht nicht.** Auf Macs mit Apple-Chip läuft die App über Docker Desktop, nur langsamer.
- **Ihr seid für die Daten verantwortlich.** In der App stehen Namen, E-Mail-Adressen und Protokolle. Klärt vorher, wer Zugriff hat, wer Updates macht und wann ihr Daten wieder löscht.
