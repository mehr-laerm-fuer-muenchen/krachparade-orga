import { describe, expect, it } from "vitest";
import { openForms, type FormWindows } from "./open-forms";

const NONE: FormWindows = {
  registrationOpensOn: null,
  registrationClosesOn: null,
  preregistrationOpensOn: null,
  preregistrationClosesOn: null,
};
const PRE_WINDOW = { preregistrationOpensOn: "2027-01-10", preregistrationClosesOn: "2027-01-20" };
const REG_WINDOW = { registrationOpensOn: "2027-01-20", registrationClosesOn: "2027-02-10" };
const PRE: FormWindows = { ...NONE, ...PRE_WINDOW };
const REG: FormWindows = { ...NONE, ...REG_WINDOW };

describe("openForms", () => {
  it("is empty without a window", () => {
    expect(openForms(NONE, "2027-01-15")).toEqual([]);
  });

  it("is empty before the first and after the last day", () => {
    expect(openForms(PRE, "2027-01-09")).toEqual([]);
    expect(openForms(PRE, "2027-01-21")).toEqual([]);
  });

  it("includes the first and the last day", () => {
    const form = { kind: "preregistration", href: "/voranmeldung", closesOn: "2027-01-20" };
    expect(openForms(PRE, "2027-01-10")).toEqual([form]);
    expect(openForms(PRE, "2027-01-20")).toEqual([form]);
  });

  it("links the registration on its own", () => {
    expect(openForms(REG, "2027-02-01")).toEqual([
      { kind: "registration", href: "/anmeldung", closesOn: "2027-02-10" },
    ]);
  });

  it("puts the binding registration first when both are open", () => {
    const both: FormWindows = { ...PRE_WINDOW, ...REG_WINDOW };
    expect(openForms(both, "2027-01-20").map((form) => form.kind)).toEqual(["registration", "preregistration"]);
  });
});
