import { expect, test, type Page } from "@playwright/test";

// Spec 041: admins rename the edition; the name also shows up in the menu and
// above the day plan. The old name is always restored.

const NEW_NAME = "E2E Clubnacht";

async function devLogin(page: Page, name: string) {
  await page.goto("/dev/login");
  await page.getByRole("button", { name: new RegExp(`Als ${name} anmelden`) }).click();
  await expect(page).toHaveURL(/\/$/);
}

const field = (page: Page) => page.getByLabel("Name der Ausgabe", { exact: true });

async function rename(page: Page, name: string) {
  await page.goto("/einstellungen");
  await field(page).fill(name);
  await page.getByRole("button", { name: "Name speichern" }).click();
  await expect(page.getByText("Name gespeichert.")).toBeVisible();
  await expect(field(page)).toHaveValue(name);
}

function menuItem(page: Page, name: string) {
  const narrow = (page.viewportSize()?.width ?? 0) <= 900;
  return narrow
    ? page.getByRole("link", { name: `${name} – Ablauf & Rollen` })
    : page.getByRole("navigation", { name: "Hauptnavigation" }).getByRole("link", { name, exact: true });
}

test("Admin ändert den Namen der Ausgabe, das Menü zieht mit", async ({ page }) => {
  await devLogin(page, "Kim Brenner");
  await page.goto("/einstellungen");
  await expect(field(page)).toBeEnabled();
  const saved = await field(page).inputValue();
  // A broken run may have left the test name behind.
  const before = saved === NEW_NAME ? "Krachparade 2027" : saved;
  try {
    await rename(page, NEW_NAME);
    await menuItem(page, NEW_NAME).click();
    await expect(page.getByRole("heading", { level: 1, name: new RegExp(`^${NEW_NAME} · `) })).toBeVisible();
  } finally {
    await rename(page, before);
  }
  await expect(menuItem(page, before)).toBeVisible();
});

test("Ohne Admin-Recht ist der Name gesperrt", async ({ page }) => {
  await devLogin(page, "Alex Rauch");
  await page.goto("/einstellungen");
  await expect(field(page)).toBeDisabled();
  await expect(page.getByRole("button", { name: "Name speichern" })).toHaveCount(0);
});
