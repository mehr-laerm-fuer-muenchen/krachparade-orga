import { defineConfig } from "vitepress";

// Docs site of the app (spec 041), served by GitHub Pages below /krachparade-orga/.
// No third-party scripts or fonts; the search runs in the browser.
const REPO = "https://github.com/mehr-laerm-fuer-muenchen/krachparade-orga";

export default defineConfig({
  lang: "de",
  title: "Krachparade Orga",
  description: "Doku der Planungs-App der Krachparade: wie sie funktioniert und wie ihr sie selbst einrichtet",
  base: "/krachparade-orga/",
  cleanUrls: true,
  // http://localhost:3000 is the reader's own app, not a page of this site.
  ignoreDeadLinks: "localhostLinks",
  head: [
    ["meta", { name: "robots", content: "noindex, nofollow" }],
    ["link", { rel: "icon", href: "/krachparade-orga/mlfm-logo.png" }],
  ],
  themeConfig: {
    logo: "/mlfm-logo.png",
    nav: [
      { text: "Die App", link: "/app" },
      { text: "Technik", link: "/technik" },
      { text: "Selbst einrichten", link: "/selbst-einrichten/" },
    ],
    sidebar: [
      {
        text: "Verstehen",
        items: [
          { text: "So funktioniert die App", link: "/app" },
          { text: "Technik", link: "/technik" },
          { text: "Vom Code zur Live-Seite", link: "/entwicklung" },
        ],
      },
      {
        text: "Selbst einrichten",
        items: [
          { text: "Überblick", link: "/selbst-einrichten/" },
          { text: "Für Laien", link: "/selbst-einrichten/laien" },
          { text: "Für technisch Versierte", link: "/selbst-einrichten/versierte" },
          { text: "Aktualisieren, sichern, Hilfe", link: "/selbst-einrichten/betrieb" },
        ],
      },
    ],
    socialLinks: [{ icon: "github", link: REPO }],
    search: {
      provider: "local",
      options: {
        translations: {
          button: { buttonText: "Suchen", buttonAriaLabel: "Suchen" },
          modal: {
            noResultsText: "Nichts gefunden für",
            resetButtonTitle: "Eingabe löschen",
            displayDetails: "Details anzeigen",
            footer: { selectText: "öffnen", navigateText: "wählen", closeText: "schließen" },
          },
        },
      },
    },
    outline: { label: "Auf dieser Seite", level: [2, 3] },
    docFooter: { prev: "Zurück", next: "Weiter" },
    darkModeSwitchLabel: "Darstellung",
    lightModeSwitchTitle: "Hell anzeigen",
    darkModeSwitchTitle: "Dunkel anzeigen",
    sidebarMenuLabel: "Menü",
    returnToTopLabel: "Nach oben",
    skipToContentLabel: "Zum Inhalt springen",
    notFound: {
      title: "Seite nicht gefunden",
      quote: "Diese Seite gibt es nicht (mehr).",
      linkLabel: "Zur Startseite",
      linkText: "Zur Startseite",
    },
    // The default theme shows it on the home page only; .vitepress/theme adds
    // it to all other pages.
    footer: {
      message: `<a href="${REPO}">Code auf GitHub</a> (MIT-Lizenz, Logo ausgenommen) · <a href="https://krachparade-orga.de/datenschutz">Datenschutz der App</a> · <a href="https://mehrlaermfuermuenchen.jimdofree.com/about/">Impressum</a>`,
      copyright: "Diese Doku liefert GitHub Pages aus. GitHub verarbeitet dabei deine IP-Adresse.",
    },
  },
});
