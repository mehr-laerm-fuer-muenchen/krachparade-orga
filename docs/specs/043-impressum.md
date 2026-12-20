# SPEC 043 – Impressum überall verlinken

Freigabe: ☑ (20.12.2026, „ja bitte einbauen“ und „in einem neuen branch“ im Chat)
Zweig: `agent/043-impressum` · Risikoklasse C (`src/app/(public)/**`) · lokal · DB: nein

## Ziel

Das Impressum ist von jeder Seite ohne Login und von der Doku aus mit einem Klick erreichbar.

## Umsetzung

- **B1 · App:** Startseite, Login, Anmeldung, Voranmeldung, Danke-Seiten und Datenschutzerklärung zeigen unten „Datenschutzerklärung“ und „Impressum“. Andere Kollektive tragen ihren Link unter **Einstellungen → Euer Kollektiv** ein (Spec 042), ohne Link erscheint nichts.
- **B2 · Ziel:** Unser Link führt direkt auf `https://mehrlaermfuermuenchen.jimdofree.com/about/` statt auf die Startseite von `krachparade.de`.
- **B3 · Doku:** Link in der Fußzeile aller Seiten.

- **B4 · Anmeldung:** Der Ordner-Hinweis nennt die eingestellte Kontaktadresse statt `www.krachparade.de` (in Spec 042 übersehen).

## Nicht in dieser Spec

Der Text des Impressums. Er liegt bei Jimdo und muss dort ergänzt werden (Geltungsbereich, aktuelle Gesetze).

## Neuigkeiten

keiner

## Akzeptanzkriterien

1. Auf allen Seiten aus B1 und in der Doku steht der Link zum Impressum.
2. Klicktest (`e2e/eigener-name.spec.ts`), typecheck, lint, test und build grün, geprüft bei 375 × 812 und 1280 × 800.
