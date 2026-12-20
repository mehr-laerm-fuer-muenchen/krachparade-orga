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

::: warning Die Formulare für Kollektive bitte noch nicht benutzen
Antworten auf die Bestätigungsmails gehen fest an das Postfach von Mehr Lärm für München, und die Datenschutzseite nennt die Initiative als Betreiberin. In unseren Anleitungen bleiben die Formulare deshalb aus.
:::

- **Name, Logo und Datenschutztext sind fest eingebaut.** Überall steht „Krachparade“ und „Mehr Lärm für München“. Beim Ausprobieren seht ihr als Beispiel die Planung einer Clubnacht. Im Echtbetrieb starten AKs und Plan mit unserer Vorlage für die Krachparade. Plan, AKs und das Datum könnt ihr in der App ändern.
- **Auf einem Server geht nur Neon als Datenbank.** Ein eigenes Postgres reicht nicht, weil die App über eine Schnittstelle von Neon spricht.
- **Ein Raspberry Pi oder ein anderer ARM-Server geht nicht.** Auf Macs mit Apple-Chip läuft die App über Docker Desktop, nur langsamer.
- **Ihr seid für die Daten verantwortlich.** In der App stehen Namen, E-Mail-Adressen und Protokolle. Klärt vorher, wer Zugriff hat, wer Updates macht und wann ihr Daten wieder löscht.
