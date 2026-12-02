import { describe, expect, it } from "vitest";
import { preregistrationInput, preregistrationLocationInput } from "./preregistration-schema";
import { registrationFieldErrors } from "./registration-schema";

const VALID = {
  collectiveName: "  Testkollektiv Vorlauf ",
  contactFirstName: "Robin",
  contactLastName: "Beispiel",
  contactEmail: " Robin.Beispiel@Example.org ",
  contactPhone: "+49 000 0000088",
  privacyConfirmed: true,
};

function errorsOf(input: unknown) {
  const result = preregistrationInput.safeParse(input);
  return result.success ? {} : registrationFieldErrors(result.error);
}

describe("preregistrationInput", () => {
  it("accepts a valid preregistration, trims and lower-cases the e-mail", () => {
    const data = preregistrationInput.parse(VALID);
    expect(data.collectiveName).toBe("Testkollektiv Vorlauf");
    expect(data.contactEmail).toBe("robin.beispiel@example.org");
    expect(data.privacyConfirmed).toBe(true);
  });

  it("names every missing field in German", () => {
    const errors = errorsOf({});
    expect(Object.keys(errors).sort()).toEqual(
      ["collectiveName", "contactEmail", "contactFirstName", "contactLastName", "contactPhone", "privacyConfirmed"].sort()
    );
    expect(errors.privacyConfirmed).toBe("Bitte stimmt der Speicherung zu.");
  });

  it("refuses blanks, too long names, bad e-mails and phone numbers", () => {
    expect(errorsOf({ ...VALID, collectiveName: "   " }).collectiveName).toBe("Bitte ausfüllen.");
    expect(errorsOf({ ...VALID, contactFirstName: "x".repeat(81) }).contactFirstName).toBe("Höchstens 80 Zeichen.");
    expect(errorsOf({ ...VALID, collectiveName: "x".repeat(201) }).collectiveName).toBe("Höchstens 200 Zeichen.");
    expect(errorsOf({ ...VALID, contactEmail: "keine-mail" }).contactEmail).toMatch(/E-Mail/);
    expect(errorsOf({ ...VALID, contactPhone: "abc" }).contactPhone).toMatch(/Handynummer/);
    expect(errorsOf({ ...VALID, privacyConfirmed: false }).privacyConfirmed).toBeDefined();
  });
});

describe("preregistrationLocationInput", () => {
  it("turns empty values into null", () => {
    expect(preregistrationLocationInput.parse({ eventDate: "", eventTime: " ", eventLocation: null })).toEqual({
      eventDate: null,
      eventTime: null,
      eventLocation: null,
    });
  });

  it("keeps trimmed values and checks date and lengths", () => {
    expect(
      preregistrationLocationInput.parse({ eventDate: "2027-01-16", eventTime: " 19 Uhr ", eventLocation: "Halle" })
    ).toEqual({ eventDate: "2027-01-16", eventTime: "19 Uhr", eventLocation: "Halle" });
    expect(preregistrationLocationInput.safeParse({ eventDate: "16.01.2027" }).success).toBe(false);
    expect(preregistrationLocationInput.safeParse({ eventTime: "x".repeat(41) }).success).toBe(false);
    expect(preregistrationLocationInput.safeParse({ eventLocation: "x".repeat(201) }).success).toBe(false);
  });
});
