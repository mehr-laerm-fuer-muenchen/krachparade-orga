import { expect, test, type Page } from "@playwright/test";

// Spec 042: admins set the names of their collective; they show up in the
// header, the plan and on the public start page. The old values are restored.

async function devLogin(page: Page, name: string) {
  await page.goto("/dev/login");
  await page.getByRole("button", { name: new RegExp(`Als ${name} anmelden`) }).click();
  await expect(page).toHaveURL(/\/$/);
}

type Values = { org: string; app: string; article: string; event: string; contact: string; imprint: string; privacy: string };

const DEFAULTS: Values = {
  org: "Mehr Lärm für München",
  app: "Krachparade Orga",
  article: "die",
  event: "Krachparade",
  contact: "mehr.laerm.fuer.muenchen@gmail.com",
  imprint: "https://mehrlaermfuermuenchen.jimdofree.com/about/",
  privacy: "",
};
const OWN: Values = {
  org: "E2E Kollektiv",
  app: "E2E Planer",
  article: "das",
  event: "Sommerfest",
  contact: "orga@example.org",
  imprint: "https://example.org/impressum",
  privacy: "E2E Datenschutz\n\nZweiter Absatz <b>ohne HTML</b>",
};

async function save(page: Page, values: Values) {
  await page.goto("/einstellungen");
  const form = page.getByRole("form", { name: "Euer Kollektiv" });
  await form.getByLabel("Name eures Kollektivs").fill(values.org);
  await form.getByLabel("Name der App").fill(values.app);
  await form.getByLabel("Artikel").selectOption(values.article);
  await form.getByLabel("Eure Veranstaltung").fill(values.event);
  await form.getByLabel("Kontaktadresse").fill(values.contact);
  await form.getByLabel("Link zum Impressum").fill(values.imprint);
  await form.getByLabel("Datenschutztext").fill(values.privacy);
  await form.getByRole("button", { name: "Angaben speichern" }).click();
  await expect(form.getByText("Angaben gespeichert.")).toBeVisible();
}

test("Admin trägt eigene Namen ein, sie stehen überall", async ({ page, browser, baseURL }) => {
  await devLogin(page, "Kim Brenner");
  try {
    await save(page, OWN);
    await expect(page.getByRole("banner").getByRole("link", { name: OWN.app })).toBeVisible();
    await expect(page.getByRole("banner").getByRole("img", { name: OWN.org })).toBeVisible();
    await expect(page).toHaveTitle(`Einstellungen – ${OWN.app}`);

    await page.goto("/");
    await expect(page.getByText("Rückwärts gerechnet ab dem Sommerfest")).toBeVisible();

    const visitor = await browser.newPage({ baseURL });
    await visitor.goto("/");
    await expect(visitor.getByRole("heading", { level: 1, name: OWN.app })).toBeVisible();
    await expect(visitor.getByText(`Betrieben wird sie von ${OWN.org}.`)).toBeVisible();
    await expect(visitor.locator("body")).not.toContainText(/Krachparade|Mehr Lärm/);
    // Spec 043: the legal notice is linked on every page without login.
    for (const path of ["/", "/login", "/anmeldung", "/voranmeldung", "/datenschutz"]) {
      await visitor.goto(path);
      await expect(visitor.getByRole("link", { name: "Impressum" }), path).toHaveAttribute("href", OWN.imprint);
      await expect(visitor.getByRole("link", { name: "Datenschutzerklärung" }).last(), path).toBeVisible();
    }
    await expect(visitor.getByText("Zweiter Absatz <b>ohne HTML</b>")).toBeVisible();
    await expect(visitor.locator("main")).not.toContainText("Mehr Lärm");
    await visitor.close();

    // Without a privacy text of their own, admins cannot open a form.
    await save(page, { ...OWN, privacy: "" });
    await expect(page.getByText("Anmeldung und Voranmeldung bleiben geschlossen")).toBeVisible();
    await page.goto("/voranmeldung");
    await expect(page.getByText("Die Voranmeldung ist geschlossen.")).toBeVisible();
  } finally {
    await save(page, DEFAULTS);
  }
  await page.goto("/datenschutz");
  await expect(page.getByRole("heading", { name: "Präambel" })).toBeVisible();
});

test("Falsche Adresse: Meldung, Eingaben bleiben stehen", async ({ page }) => {
  await devLogin(page, "Kim Brenner");
  await page.goto("/einstellungen");
  const form = page.getByRole("form", { name: "Euer Kollektiv" });
  await form.getByLabel("Name der App").fill("E2E bleibt stehen");
  // Passes the check of the browser, not the one on the server.
  await form.getByLabel("Link zum Impressum").fill("ftp://example.org");
  await form.getByRole("button", { name: "Angaben speichern" }).click();
  await expect(form.getByRole("alert")).toContainText("Impressum");
  await expect(form.getByLabel("Name der App")).toHaveValue("E2E bleibt stehen");
  await page.reload();
  await expect(page.getByLabel("Name der App")).toHaveValue(DEFAULTS.app);
});

test("Ohne Admin-Recht gibt es den Bereich nicht", async ({ page }) => {
  await devLogin(page, "Alex Rauch");
  await page.goto("/einstellungen");
  await expect(page.getByRole("heading", { name: "Ausgabe" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Euer Kollektiv" })).toHaveCount(0);
});
