# Technik

Diese Seite erklärt, woraus die App besteht. Für die Benutzung musst du nichts davon wissen.

## Wie alles zusammenhängt

<div class="kp-flow">
  <div class="kp-box"><strong>Dein Browser</strong><span>Handy oder Laptop, verschlüsselt über HTTPS</span></div>
  <div class="kp-arrow" aria-hidden="true">↓ ↑</div>
  <div class="kp-box kp-main"><strong>Die App</strong><span>Next.js in einem Docker-Container auf einem Server. Sie baut die Seiten, prüft die Rechte und speichert Änderungen.</span></div>
  <div class="kp-arrow" aria-hidden="true">↓ ↑</div>
  <div class="kp-row">
    <div class="kp-box"><strong>Datenbank</strong><span>Postgres bei Neon, hier liegen alle Daten</span></div>
    <div class="kp-box"><strong>Google</strong><span>bestätigt beim Login, wer du bist</span></div>
    <div class="kp-box"><strong>Mail-Dienst</strong><span>verschickt Bestätigungen an Kollektive</span></div>
    <div class="kp-box"><strong>Cloudflare Turnstile</strong><span>hält Bots von den Formularen fern</span></div>
  </div>
</div>

Der Browser spricht nie direkt mit der Datenbank. Ob jemand etwas darf, entscheidet immer der Server.

## Womit die App gebaut ist

| Werkzeug | Wofür |
|---|---|
| [Next.js](https://nextjs.org) und [React](https://react.dev) | Grundgerüst der App: Seiten anzeigen und Änderungen speichern |
| [TypeScript](https://www.typescriptlang.org) | JavaScript mit Typen, findet viele Fehler schon beim Schreiben |
| [Tailwind CSS](https://tailwindcss.com) | Gestaltung |
| [PostgreSQL](https://www.postgresql.org) bei [Neon](https://neon.com) | Datenbank |
| [Drizzle](https://orm.drizzle.team) | verbindet Code und Datenbank |
| [Auth.js](https://authjs.dev) | Login mit Google |
| [Zod](https://zod.dev) | prüft alle Eingaben, bevor sie gespeichert werden |
| [Vitest](https://vitest.dev) | automatische Tests der Berechnungen |
| [Playwright](https://playwright.dev) | klickt die App automatisch durch, im Handy- und im Laptop-Format |

## Wo die App läuft

| Werkzeug | Wofür |
|---|---|
| [Docker](https://www.docker.com) | verpackt die App samt allem, was sie braucht, in ein **Image**. Das läuft auf jedem passenden Server gleich. |
| [GitHub](https://github.com/mehr-laerm-fuer-muenchen/krachparade-orga) | Hier liegt der Code, hier laufen die Prüfungen, hier entsteht das Image. |
| [Coolify](https://coolify.io) | startet das Image auf unserem eigenen Server und kümmert sich um HTTPS. |
| [VitePress](https://vitepress.dev) | macht aus Textdateien diese Doku. |

## Daten und Schutz

- Nur Startseite, Login, Datenschutz und die beiden Formulare sind ohne Login erreichbar.
- Passwörter speichert die App keine, der Login läuft über Google.
- Geheime Schlüssel stehen nur auf dem Server, nie im Code oder im Image.
- Die Anmeldungen der Kollektive löscht die Orga drei Monate nach der Krachparade.
- Suchmaschinen sollen die App nicht aufnehmen.

## Ordner im Code

| Ordner | Inhalt |
|---|---|
| `src/app` | Seiten |
| `src/components` | Bausteine der Oberfläche |
| `src/actions` | alles, was Daten ändert |
| `src/lib` | Berechnungen, zum Beispiel für den Plan |
| `src/db` | Aufbau der Datenbank und Startdaten |
| `e2e` | Klicktests |
| `docs/specs` | Beschreibungen der Änderungen |
| `selbst-einrichten` | Dateien für eure eigene App |
| `doku` | diese Seiten |
