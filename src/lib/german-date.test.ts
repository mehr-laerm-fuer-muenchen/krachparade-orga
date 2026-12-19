import { describe, expect, it } from "vitest";
import { dateInputText, parseGermanDate } from "./german-date";

describe("parseGermanDate", () => {
  it("reads German dates with dots", () => {
    expect(parseGermanDate("08.05.2027")).toBe("2027-05-08");
    expect(parseGermanDate("8.5.2027")).toBe("2027-05-08");
    expect(parseGermanDate(" 31.12.2026 ")).toBe("2026-12-31");
  });

  it("reads eight digits and pasted ISO dates", () => {
    expect(parseGermanDate("08052027")).toBe("2027-05-08");
    expect(parseGermanDate("2027-05-08")).toBe("2027-05-08");
  });

  it("rejects incomplete input and two-digit years", () => {
    expect(parseGermanDate("")).toBeNull();
    expect(parseGermanDate("08.05.")).toBeNull();
    expect(parseGermanDate("08.05.20")).toBeNull();
    expect(parseGermanDate("08.05.202")).toBeNull();
    expect(parseGermanDate("08/05/2027")).toBeNull();
  });

  it("rejects days that do not exist", () => {
    expect(parseGermanDate("31.04.2027")).toBeNull();
    expect(parseGermanDate("29.02.2027")).toBeNull();
    expect(parseGermanDate("29.02.2028")).toBe("2028-02-29");
    expect(parseGermanDate("00.05.2027")).toBeNull();
    expect(parseGermanDate("08.13.2027")).toBeNull();
  });
});

describe("dateInputText", () => {
  it("formats ISO days with dots", () => {
    expect(dateInputText("2027-05-08")).toBe("08.05.2027");
  });

  it("leaves empty or unknown values alone", () => {
    expect(dateInputText("")).toBe("");
    expect(dateInputText("bald")).toBe("bald");
  });
});
