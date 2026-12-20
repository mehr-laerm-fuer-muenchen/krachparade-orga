import { describe, expect, it } from "vitest";
import { canResend } from "./resend";

describe("canResend (spec 039)", () => {
  const createdAt = new Date("2027-01-20T10:00:00.000Z");

  it("not while the first mail may still be on its way", () => {
    expect(canResend(createdAt, createdAt)).toBe(false);
    expect(canResend(createdAt, new Date("2027-01-20T10:01:59.999Z"))).toBe(false);
  });

  it("from exactly two minutes on", () => {
    expect(canResend(createdAt, new Date("2027-01-20T10:02:00.000Z"))).toBe(true);
    expect(canResend(createdAt, new Date("2027-01-21T08:00:00.000Z"))).toBe(true);
  });
});
