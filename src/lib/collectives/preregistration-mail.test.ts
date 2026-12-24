import { describe, expect, it } from "vitest";
import { DEFAULT_EVENT } from "../branding";
import {
  attendanceRequired,
  CONCRETE_INVITATION,
  GENERAL_INVITATION,
  escapeHtml,
  formatEventDate,
  preregistrationMail,
  publicEventLabel,
  type PreregistrationEvent,
} from "./preregistration-mail";

const PERSON = {
  contactFirstName: "Robin",
  contactEmail: "robin.beispiel@example.org",
  collectiveName: "Testkollektiv Vorlauf",
};
const NO_EVENT: PreregistrationEvent = { eventDate: null, eventTime: null, eventLocation: null };
const EVENT: PreregistrationEvent = { eventDate: "2027-01-16", eventTime: "19:00 Uhr", eventLocation: "Feierwerk" };

describe("publicEventLabel", () => {
  it("shows weekday, date and time", () => {
    expect(publicEventLabel("2027-01-16", "19:00 Uhr")).toBe("Samstag, 16.01.2027, 19:00 Uhr");
  });

  it("shows only the date without a time and nothing without a date", () => {
    expect(publicEventLabel("2027-01-16", null)).toBe("Samstag, 16.01.2027");
    expect(publicEventLabel("2027-01-16", " ")).toBe("Samstag, 16.01.2027");
    expect(publicEventLabel(null, "19:00 Uhr")).toBeNull();
  });
});

describe("preregistrationMail", () => {
  it("goes to the contact person with a clear subject", () => {
    const mail = preregistrationMail(PERSON, "2027-05-08", NO_EVENT);
    expect(mail.to).toBe("robin.beispiel@example.org");
    expect(mail.subject).toBe("Eure Voranmeldung zur Krachparade 08.05.2027: Testkollektiv Vorlauf");
  });

  it("asks not to reply and points to the orga mailbox", () => {
    const mail = preregistrationMail(PERSON, "2027-05-08", NO_EVENT);
    const line = "Bitte antwortet nicht auf diese Mail. Bei Fragen schreibt an mehr.laerm.fuer.muenchen@gmail.com";
    expect(mail.text).toContain(line);
    expect(mail.text).not.toContain(`${line}.`);
    expect(mail.html).toContain("Bitte antwortet nicht auf diese Mail. Bei Fragen schreibt an <a href=");
  });

  it("uses the general invitation without a maintained date or place", () => {
    const mail = preregistrationMail(PERSON, "2027-05-08", NO_EVENT);
    expect(mail.text).toContain("Hallo Robin,");
    expect(mail.text).toContain("Testkollektiv Vorlauf");
    expect(mail.text).toContain("Krachparade am 08.05.2027");
    expect(mail.text).toContain(GENERAL_INVITATION);
    expect(mail.text).not.toContain(CONCRETE_INVITATION);
    expect(mail.html).toContain(escapeHtml(GENERAL_INVITATION));
  });

  it("lists date, time and place when maintained", () => {
    const mail = preregistrationMail(PERSON, "2027-05-08", EVENT);
    expect(mail.text).toContain(CONCRETE_INVITATION);
    expect(mail.text).toContain("Datum: Samstag, 16.01.2027");
    expect(mail.text).toContain("Uhrzeit: 19:00 Uhr");
    expect(mail.text).toContain("Ort: Feierwerk");
    expect(mail.text).not.toContain(GENERAL_INVITATION);
    expect(mail.html).toContain("Samstag, 16.01.2027");
    expect(mail.html).toContain("Feierwerk");
  });

  it("says that attending the Vortreffen is required, with and without a date", () => {
    for (const event of [NO_EVENT, EVENT]) {
      const mail = preregistrationMail(PERSON, "2027-05-08", event);
      expect(mail.text).toContain(attendanceRequired(DEFAULT_EVENT));
      expect(mail.html).toContain(escapeHtml(attendanceRequired(DEFAULT_EVENT)));
      expect(mail.text + mail.html).not.toContain("Location-Treffen");
    }
  });

  it("shows only the maintained parts", () => {
    const mail = preregistrationMail(PERSON, "2027-05-08", { ...NO_EVENT, eventLocation: "Feierwerk" });
    expect(mail.text).toContain("Ort: Feierwerk");
    expect(mail.text).not.toContain("Datum:");
    expect(mail.text).not.toContain("Uhrzeit:");
  });

  it("escapes HTML and removes line breaks from form values", () => {
    const mail = preregistrationMail(
      { ...PERSON, contactFirstName: "<b>Robin</b>", collectiveName: 'Lärm & "Krach"\r\nBcc: x@example.org' },
      "2027-05-08",
      { ...EVENT, eventLocation: "<script>alert(1)</script>" }
    );
    expect(mail.html).not.toContain("<b>Robin</b>");
    expect(mail.html).toContain("&lt;b&gt;Robin&lt;/b&gt;");
    expect(mail.html).toContain("Lärm &amp; &quot;Krach&quot; Bcc: x@example.org");
    expect(mail.html).not.toContain("<script>");
    expect(mail.subject).not.toMatch(/[\r\n]/);
  });

  it("is a full HTML document without external resources", () => {
    const { html } = preregistrationMail(PERSON, "2027-05-08", EVENT);
    expect(html).toMatch(/^<!doctype html>/);
    expect(html).toContain("#0f3a2d");
    expect(html).toContain("#ff6fa0");
    expect(html).not.toMatch(/<img|<link|@import|https?:\/\//);
  });

  it("uses the names of another collective, escaped", () => {
    const mail = preregistrationMail(PERSON, "2027-05-08", EVENT, {
      orgName: "Bass & Beispiel",
      event: { name: "Sommerfest", article: "das" },
      contactEmail: "orga@example.org",
    });
    expect(mail.subject).toBe("Eure Voranmeldung zum Sommerfest 08.05.2027: Testkollektiv Vorlauf");
    expect(mail.replyTo).toBe("orga@example.org");
    expect(mail.text).toContain("Teilnahme am Sommerfest");
    expect(mail.html).toContain("Bass &amp; Beispiel");
    expect(`${mail.text}${mail.html}`).not.toMatch(/Krachparade|Mehr Lärm|muenchen@/);
  });

  it("never contains a phone number", () => {
    const mail = preregistrationMail({ ...PERSON, contactPhone: "+49 000 0000088" } as typeof PERSON, "2027-05-08", EVENT);
    expect(mail.text).not.toContain("0000088");
    expect(mail.html).not.toContain("0000088");
  });
});

describe("formatEventDate", () => {
  it("adds the weekday without a time zone shift", () => {
    expect(formatEventDate("2027-05-08")).toBe("Samstag, 08.05.2027");
  });
});
