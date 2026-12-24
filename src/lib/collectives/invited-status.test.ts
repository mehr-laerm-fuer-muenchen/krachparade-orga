import { describe, expect, it } from "vitest";
import { statusAfterMail } from "./invited-status";

describe("statusAfterMail (spec 045)", () => {
  it("turns new into invited when the mail names a date", () => {
    expect(statusAfterMail("new", "2027-01-16")).toBe("invited");
  });

  it("stays new without a date", () => {
    expect(statusAfterMail("new", null)).toBe("new");
  });

  it("keeps a status set by hand", () => {
    for (const eventDate of ["2027-01-16", null]) {
      expect(statusAfterMail("invited", eventDate)).toBe("invited");
      expect(statusAfterMail("done", eventDate)).toBe("done");
    }
  });
});
