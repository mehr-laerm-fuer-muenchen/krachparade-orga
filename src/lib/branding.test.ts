import { describe, expect, it } from "vitest";
import {
  DEFAULT_BRANDING,
  DEFAULT_EVENT,
  brandingInput,
  eventAccusative,
  eventAt,
  eventDative,
  eventOn,
  eventGenitive,
  eventTeam,
  eventTo,
  formsReady,
  usesBuiltInPrivacy,
  type EventWord,
} from "./branding";

const RAVE: EventWord = { name: "Rave gegen Rechts", article: "der" };
const FEST: EventWord = { name: "Sommerfest", article: "das" };

describe("event word in sentences", () => {
  it("keeps the texts of the Krachparade", () => {
    expect(eventDative(DEFAULT_EVENT)).toBe("der Krachparade");
    expect(eventTo(DEFAULT_EVENT)).toBe("zur Krachparade");
    expect(eventAt(DEFAULT_EVENT)).toBe("bei der Krachparade");
    expect(eventOn(DEFAULT_EVENT)).toBe("an der Krachparade");
    expect(eventAccusative(DEFAULT_EVENT)).toBe("die Krachparade");
    expect(eventGenitive(DEFAULT_EVENT)).toBe("der Krachparade");
    expect(eventTeam(DEFAULT_EVENT)).toBe("Krachparade-Orga");
  });

  it("bends the other articles", () => {
    expect(eventDative(RAVE)).toBe("dem Rave gegen Rechts");
    expect(eventTo(FEST)).toBe("zum Sommerfest");
    expect(eventAt(FEST)).toBe("beim Sommerfest");
    expect(eventOn(RAVE)).toBe("am Rave gegen Rechts");
    expect(eventAccusative(RAVE)).toBe("den Rave gegen Rechts");
    expect(eventAccusative(FEST)).toBe("das Sommerfest");
    expect(eventGenitive(FEST)).toBe("der Veranstaltung");
    expect(eventTeam(RAVE)).toBe("Rave-gegen-Rechts-Orga");
  });
});

describe("formsReady", () => {
  const own = { ...DEFAULT_BRANDING, orgName: "Beispielkollektiv", contactEmail: "orga@example.org" };

  it("is true for the built-in values", () => {
    expect(formsReady(DEFAULT_BRANDING)).toBe(true);
    expect(usesBuiltInPrivacy(DEFAULT_BRANDING)).toBe(true);
  });

  it("needs an own privacy text and a contact address for other collectives", () => {
    expect(usesBuiltInPrivacy(own)).toBe(false);
    expect(formsReady(own)).toBe(false);
    expect(formsReady({ ...own, privacyText: "Text" })).toBe(true);
    expect(formsReady({ ...own, privacyText: "Text", contactEmail: null })).toBe(false);
  });
});

describe("brandingInput", () => {
  const input = {
    appName: " Planer ",
    orgName: "Beispiel\nkollektiv",
    eventName: "Clubnacht",
    eventArticle: "die",
    contactEmail: "",
    imprintUrl: "",
    privacyText: " \n ",
  };

  it("trims, keeps names on one line and turns empty fields into null", () => {
    expect(brandingInput.parse(input)).toEqual({
      appName: "Planer",
      orgName: "Beispiel kollektiv",
      eventName: "Clubnacht",
      eventArticle: "die",
      contactEmail: null,
      imprintUrl: null,
      privacyText: null,
    });
  });

  it("rejects missing names, wrong addresses and scripts as a link", () => {
    expect(brandingInput.safeParse({ ...input, orgName: " " }).success).toBe(false);
    expect(brandingInput.safeParse({ ...input, contactEmail: "orga" }).success).toBe(false);
    expect(brandingInput.safeParse({ ...input, imprintUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(brandingInput.safeParse({ ...input, imprintUrl: "https://example.org/impressum" }).success).toBe(true);
    expect(brandingInput.safeParse({ ...input, eventArticle: "den" }).success).toBe(false);
  });
});
