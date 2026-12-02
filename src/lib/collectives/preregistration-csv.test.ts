import { describe, expect, it } from "vitest";
import { preregistrationsCsv, type CsvPreregistration } from "./preregistration-csv";

function stored(overrides: Partial<CsvPreregistration> = {}): CsvPreregistration {
  return {
    createdAt: new Date("2027-01-20T10:15:00Z"),
    confirmationSentAt: null,
    status: "new",
    internalNote: null,
    collectiveName: "Testkollektiv Vorlauf",
    contactFirstName: "Robin",
    contactLastName: "Beispiel",
    contactEmail: "robin.beispiel@example.org",
    contactPhone: "+49 000 0000088",
    ...overrides,
  };
}

describe("preregistrationsCsv", () => {
  it("starts with a BOM and a header, one line per entry, CRLF", () => {
    const csv = preregistrationsCsv([stored(), stored({ collectiveName: "Klangkollektiv Ost" })]);
    expect(csv.startsWith("﻿Eingegangen;Status;")).toBe(true);
    const lines = csv.slice(1).split("\r\n");
    expect(lines).toHaveLength(4);
    expect(lines[3]).toBe("");
    expect(lines[1]).toBe(
      "20.01.2027, 11:15;Neu;nein;;Testkollektiv Vorlauf;Robin;Beispiel;robin.beispiel@example.org;'+49 000 0000088"
    );
  });

  it("shows status label and sending time", () => {
    const csv = preregistrationsCsv([
      stored({ status: "invited", confirmationSentAt: new Date("2027-01-20T10:16:00Z") }),
    ]);
    expect(csv).toContain(";Eingeladen;20.01.2027, 11:16;");
  });

  it("defuses formulas and quotes separators", () => {
    const csv = preregistrationsCsv([
      stored({ collectiveName: "=HYPERLINK(1)", internalNote: "@x; y", contactLastName: "-1", contactFirstName: "+1" }),
    ]);
    expect(csv).toContain(";'=HYPERLINK(1);");
    expect(csv).toContain(';"\'@x; y";');
    expect(csv).toContain(";'+1;'-1;");
  });
});
