import { expect, test } from "@playwright/test";

// Spec 041: the settings link to the public docs. The docs site itself is not
// opened, the test only checks the address.

test("Einstellungen verlinken die Doku", async ({ page }) => {
  await page.goto("/dev/login");
  await page.getByRole("button", { name: /Als Alex Rauch anmelden/ }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/einstellungen");
  const link = page.getByRole("link", { name: /Doku: So funktioniert die App/ });
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute("href", "https://mehr-laerm-fuer-muenchen.github.io/krachparade-orga/");
  await expect(link).toHaveAttribute("target", "_blank");
  expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(44);
});
