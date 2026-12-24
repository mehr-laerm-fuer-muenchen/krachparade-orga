import { expect, test, type APIRequestContext, type Browser, type Page } from "@playwright/test";
import { MIN_FILL_SECONDS } from "../src/lib/collectives/limits";

// Spec 037: public preregistration of the collectives. The admin (seed "Kim
// Brenner") opens the preregistration window and sets the location invite, a
// visitor without login preregisters "E2E Voranmeldung …", the confirmation
// mail is checked in Mailpit (if running), the admin sets the status, deletes
// the entry and restores the former values. Only made-up data.

const EMAIL = "voranmeldung@example.org";
const PHONE = "+49 000 0000088";

function isNarrow(page: Page) {
  return (page.viewportSize()?.width ?? 0) <= 900;
}

async function devLogin(page: Page, name: string) {
  await page.goto("/dev/login");
  await page.getByRole("button", { name: new RegExp(`Als ${name} anmelden`) }).click();
  await expect(page).toHaveURL(/\/$/);
}

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow, "Seite scrollt horizontal").toBeLessThanOrEqual(0);
}

/** "YYYY-MM-DD" in Europe/Berlin, `offset` days from today. */
function berlinDay(offset: number): string {
  const moment = new Date(Date.now() + offset * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(moment);
}

function section(page: Page, title: string) {
  return page.locator("details").filter({ has: page.getByRole("heading", { level: 2, name: title }) });
}

/**
 * Opens one of the two areas on /kollektive by clicking its heading row. After
 * a fresh load both are closed; after a client-side navigation back (e.g.
 * router.push after deleting) Next.js keeps the former page state, so the
 * area may still be open – pass `freshlyLoaded: false` there.
 */
async function openSection(page: Page, title: string, { freshlyLoaded = true } = {}) {
  const details = section(page, title);
  await expect(details).toHaveCount(1);
  if (freshlyLoaded) {
    await expect(details).not.toHaveAttribute("open");
  }
  if (!(await details.evaluate((element) => (element as HTMLDetailsElement).open))) {
    await details.locator(":scope > summary").click();
  }
  await expect(details).toHaveAttribute("open", "");
  return details;
}

async function openPreregistrations(page: Page) {
  await page.goto("/kollektive");
  return openSection(page, "Voranmeldung Kollektive");
}

type Former = { opens: string; closes: string; date: string; time: string; location: string };

async function readFormer(page: Page): Promise<Former> {
  const area = await openPreregistrations(page);
  const windowForm = area.getByRole("form", { name: "Zeitfenster der Voranmeldung" });
  const locationForm = area.getByRole("form", { name: "Location-Einladung in der Bestätigungs-Mail" });
  return {
    opens: await windowForm.getByLabel("Offen ab").inputValue(),
    closes: await windowForm.getByLabel("Offen bis").inputValue(),
    date: await locationForm.getByLabel("Datum").inputValue(),
    time: await locationForm.getByLabel("Uhrzeit").inputValue(),
    location: await locationForm.getByLabel("Ort").inputValue(),
  };
}

async function setWindow(page: Page, opensOn: string, closesOn: string) {
  const area = await openPreregistrations(page);
  const form = area.getByRole("form", { name: "Zeitfenster der Voranmeldung" });
  if (opensOn === "" && closesOn === "") {
    await form.getByRole("button", { name: "Voranmeldung schließen" }).click();
  } else {
    await form.getByLabel("Offen ab").fill(opensOn);
    await form.getByLabel("Offen bis").fill(closesOn);
    await form.getByRole("button", { name: "Zeitfenster speichern" }).click();
  }
  await expect(form.getByRole("status")).toHaveText("Gespeichert.");
}

async function setLocation(page: Page, date: string, time: string, location: string) {
  const area = await openPreregistrations(page);
  const form = area.getByRole("form", { name: "Location-Einladung in der Bestätigungs-Mail" });
  await form.getByLabel("Datum").fill(date);
  await form.getByLabel("Uhrzeit").fill(time);
  await form.getByLabel("Ort").fill(location);
  await form.getByRole("button", { name: "Location speichern" }).click();
  await expect(form.getByRole("status")).toHaveText("Gespeichert.");
}

/** A visitor without a session, same viewport as the project. */
async function visitor(browser: Browser, page: Page) {
  const context = await browser.newContext({
    viewport: page.viewportSize() ?? undefined,
    hasTouch: isNarrow(page),
    isMobile: isNarrow(page),
    locale: "de-DE",
    timezoneId: "Europe/Berlin",
    reducedMotion: "reduce",
  });
  return { context, page: await context.newPage() };
}

function field(page: Page, name: string) {
  return page.locator(`#f-${name}`);
}

// Local Mailpit of docker/compose.yaml; not reachable in CI or against a
// deployed preview, where the mail part is skipped.
const MAILPIT_URL = process.env.MAILPIT_URL ?? "http://localhost:8026";

type MailpitSummary = { ID: string; Subject: string; To: { Address: string }[] };

async function mailpitReachable(request: APIRequestContext): Promise<boolean> {
  try {
    return (await request.get(`${MAILPIT_URL}/api/v1/messages`, { timeout: 2000 })).ok();
  } catch {
    return false;
  }
}

/** Checks the confirmation mail of `name` and deletes it again; false when Mailpit is not running. */
async function expectConfirmationMail(request: APIRequestContext, name: string): Promise<boolean> {
  if (!(await mailpitReachable(request))) {
    test.info().annotations.push({ type: "hinweis", description: "Mailpit läuft nicht – Mail nicht geprüft." });
    return false;
  }
  const find = async () => {
    const response = await request.get(`${MAILPIT_URL}/api/v1/messages?limit=200`);
    const { messages } = (await response.json()) as { messages: MailpitSummary[] };
    return messages.filter((message) => message.Subject.includes(name));
  };
  await expect.poll(async () => (await find()).length, { timeout: 15_000 }).toBe(1);
  const [summary] = await find();
  try {
    expect(summary.Subject).toBe(`Eure Voranmeldung zur Krachparade 08.05.2027: ${name}`);
    expect(summary.To.map((to) => to.Address)).toEqual([EMAIL]);
    const message = (await (await request.get(`${MAILPIT_URL}/api/v1/message/${summary.ID}`)).json()) as {
      Text: string;
      HTML: string;
    };
    for (const part of [message.Text, message.HTML]) {
      expect(part.length).toBeGreaterThan(0);
      expect(part).toContain(name);
      expect(part).toContain("E2E Location");
      expect(part).not.toContain("0000088");
    }
    expect(message.Text).toContain("Hallo Robin,");
    expect(message.HTML).toContain("#0f3a2d");
  } finally {
    await request.delete(`${MAILPIT_URL}/api/v1/messages`, { data: { IDs: [summary.ID] } });
  }
  return true;
}

/**
 * Spec 039: without a mail server (CI, previews) the confirmation is missing.
 * Right after the registration the button only says that it is too early.
 */
async function expectResendTooEarly(page: Page) {
  await expect(page.getByTestId("bestaetigung")).toContainText("nicht verschickt");
  await page.getByRole("button", { name: "Bestätigung jetzt senden" }).click();
  await expect(page.getByText(/Bitte versuch es in zwei Minuten noch einmal\./)).toBeVisible();
  await expectNoHorizontalScroll(page);
}

test.describe("Kollektiv-Voranmeldung", () => {
  test("ohne Login voranmelden, Mail mit Location, Orga bearbeitet und löscht", async ({
    page,
    browser,
    request,
  }, testInfo) => {
    const name = `E2E Voranmeldung ${testInfo.project.name} ${Date.now()}`;

    await devLogin(page, "Kim Brenner");
    const former = await readFormer(page);

    const guest = await visitor(browser, page);
    const errors: string[] = [];
    guest.page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    guest.page.on("pageerror", (error) => errors.push(error.message));

    try {
      await setWindow(page, berlinDay(0), berlinDay(7));

      // Spec 044: the public page shows the Vortreffen only once it has a date.
      const meeting = guest.page.getByRole("region", { name: "Vortreffen", exact: true });
      await setLocation(page, "", "", "");
      await guest.page.goto("/voranmeldung");
      await expect(guest.page.getByRole("button", { name: "Unverbindlich voranmelden" })).toBeVisible();
      await expect(meeting).toHaveCount(0);
      await setLocation(page, berlinDay(30), "19:00 Uhr", "E2E Location");

      // Spec 038: the public start page links to the open form.
      await guest.page.goto("/");
      const startBox = guest.page.getByRole("region", { name: "Voranmeldung für Kollektive", exact: true });
      await expect(startBox).toContainText(`Offen bis ${berlinDay(7).split("-").reverse().join(".")}.`);
      await expect(guest.page.getByRole("link", { name: "Login für die Orga" })).toBeVisible();
      await expectNoHorizontalScroll(guest.page);
      await startBox.getByRole("link", { name: "Zur Voranmeldung" }).click();
      await expect(guest.page).toHaveURL(/\/voranmeldung$/);

      // The server signs the start time, so the minimum fill time cannot be
      // skipped with page.clock; the test really waits before sending.
      const loadedAt = Date.now();
      await expect(guest.page.getByRole("heading", { level: 1, name: /Voranmeldung Krachparade/ })).toBeVisible();
      await expect(guest.page.getByText(/Voranmeldung offen bis/)).toBeVisible();
      await expect(meeting).toContainText(`${berlinDay(30).split("-").reverse().join(".")}, 19:00 Uhr`);
      await expect(meeting).toContainText("Teilnahme am Vortreffen ist Voraussetzung");
      expect(await guest.page.content(), "Ort darf nicht öffentlich sein").not.toContain("E2E Location");
      // The Vortreffen is binding: without it no participation.
      await expect(guest.page.getByText(/verbindlichen Vortreffen\. Die Teilnahme am Vortreffen ist Voraussetzung/)).toBeVisible();
      await expectNoHorizontalScroll(guest.page);

      // Empty → message, error at the field and focus on the first field.
      const submit = guest.page.getByRole("button", { name: "Unverbindlich voranmelden" });
      await expect(async () => {
        await submit.click();
        await expect(guest.page.getByText("Bitte prüft die markierten Felder.")).toBeVisible({ timeout: 1000 });
      }).toPass();
      await expect(field(guest.page, "collectiveName")).toBeFocused();
      await expect(guest.page.locator("#f-collectiveName-error")).toHaveText("Bitte ausfüllen.");

      await field(guest.page, "collectiveName").fill(name);
      await field(guest.page, "contactFirstName").fill("Robin");
      await field(guest.page, "contactLastName").fill("Beispiel");
      await field(guest.page, "contactEmail").fill(EMAIL);
      await field(guest.page, "contactPhone").fill(PHONE);
      await field(guest.page, "privacyConfirmed").check();

      await guest.page.waitForTimeout(Math.max(0, MIN_FILL_SECONDS * 1000 + 2000 - (Date.now() - loadedAt)));
      await submit.click();
      await expect(guest.page).toHaveURL(/\/voranmeldung\/danke\?id=/);
      await expect(
        guest.page.getByRole("heading", { level: 1, name: "Danke, eure Voranmeldung ist da!" })
      ).toBeVisible();
      await expect(guest.page.getByRole("heading", { level: 2, name })).toBeVisible();
      await expect(guest.page.getByText(/Spam-Ordner/)).toBeVisible();
      // The form page may stay hidden in the DOM; the thanks page shows the sentence in bold.
      await expect(
        guest.page.getByRole("strong").filter({ hasText: /Teilnahme am Vortreffen ist Voraussetzung/ })
      ).toBeVisible();
      await expect(guest.page.getByText(EMAIL)).toHaveCount(0);
      await expect(guest.page.getByText(PHONE)).toHaveCount(0);
      await expectNoHorizontalScroll(guest.page);

      // The evaluation stays closed without a login.
      await guest.page.goto("/kollektive/voranmeldung/export");
      await expect(guest.page).toHaveURL(/\/login$/);

      expect(errors, "Konsolen-Fehler auf der Voranmeldung").toEqual([]);

      const mailSent = await expectConfirmationMail(request, name);

      // Both areas open and close on their own.
      await page.goto("/kollektive");
      const preArea = await openSection(page, "Voranmeldung Kollektive");
      const regArea = await openSection(page, "Verbindliche Anmeldung");
      await expect(regArea.getByRole("form", { name: "Zeitfenster der Anmeldung" })).toBeVisible();
      await expectNoHorizontalScroll(page);
      await regArea.locator(":scope > summary").click();
      await expect(regArea).not.toHaveAttribute("open");
      await expect(preArea).toHaveAttribute("open", "");

      const link = preArea.getByRole("link", { name }).filter({ visible: true });
      await expect(link).toHaveCount(1);
      // Spec 039: the list says when the confirmation mail is missing.
      const listRow = preArea
        .getByRole("listitem")
        .or(preArea.getByRole("row"))
        .filter({ hasText: name })
        .filter({ visible: true });
      await expect(listRow).toHaveCount(1);
      await expect(listRow.getByText("Bestätigung fehlt")).toHaveCount(mailSent ? 0 : 1);
      await link.click();
      await expect(page).toHaveURL(/\/kollektive\/voranmeldung\/[0-9a-f-]+$/);
      await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
      await expect(page.getByRole("link", { name: PHONE })).toHaveAttribute("href", "tel:+490000000088");
      await expect(page.getByRole("link", { name: EMAIL })).toHaveAttribute("href", `mailto:${EMAIL}`);
      if (mailSent) {
        await expect(page.getByTestId("bestaetigung")).toContainText("verschickt am");
        await expect(page.getByRole("button", { name: "Bestätigung jetzt senden" })).toHaveCount(0);
      } else {
        await expectResendTooEarly(page);
      }
      // Spec 045: the sent mail with the date sets "Eingeladen"; without a mail it stays "Neu".
      const statusGroup = page.getByRole("group", { name: "Status" });
      const statusButton = (label: string) => statusGroup.getByRole("button", { name: label });
      await expect(async () => {
        await page.reload();
        await expect(statusButton(mailSent ? "Eingeladen" : "Neu")).toHaveAttribute("aria-pressed", "true", {
          timeout: 2000,
        });
      }).toPass({ timeout: 15_000 });
      const other = mailSent ? "Neu" : "Eingeladen";
      await expect(async () => {
        await statusButton(other).click();
        await expect(page.getByText(`Status: ${other}.`)).toBeVisible({ timeout: 2000 });
      }).toPass();
      await expect(statusButton(other)).toHaveAttribute("aria-pressed", "true");
      await expectNoHorizontalScroll(page);

      await page.getByRole("button", { name: "Voranmeldung löschen" }).click();
      await page
        .getByRole("alertdialog", { name: "Löschen bestätigen" })
        .getByRole("button", { name: "Endgültig löschen" })
        .click();
      await expect(page).toHaveURL(/\/kollektive$/);
      const after = await openSection(page, "Voranmeldung Kollektive", { freshlyLoaded: false });
      await expect(after.getByRole("link", { name })).toHaveCount(0);
    } finally {
      await setLocation(page, former.date, former.time, former.location);
      await setWindow(page, former.opens, former.closes);
      await guest.context.close();
    }
  });

  test("geschlossene Voranmeldung zeigt nur einen Hinweis", async ({ page, browser }) => {
    await devLogin(page, "Kim Brenner");
    const former = await readFormer(page);
    const guest = await visitor(browser, page);
    try {
      await setWindow(page, "", "");
      await page.goto("/voranmeldung");
      await expect(page.getByText(/Die Voranmeldung ist geschlossen\./)).toBeVisible();
      await expect(page.getByRole("button", { name: "Unverbindlich voranmelden" })).toHaveCount(0);
      await expectNoHorizontalScroll(page);

      // Spec 038: no link on the start page (goto waits for the whole stream).
      await guest.page.goto("/");
      await expect(guest.page.getByRole("heading", { level: 2, name: "Wofür die App da ist" })).toBeVisible();
      await expect(guest.page.getByRole("link", { name: "Zur Voranmeldung" })).toHaveCount(0);
    } finally {
      await setWindow(page, former.opens, former.closes);
      await guest.context.close();
    }
  });
});
