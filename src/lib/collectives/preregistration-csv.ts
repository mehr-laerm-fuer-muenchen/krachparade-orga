import { csvCell, formatDateTime } from "./csv";
import { PREREGISTRATION_STATUS_LABELS, type PreregistrationStatus } from "./options";

/** One stored preregistration as the CSV export needs it (spec 037). */
export type CsvPreregistration = {
  createdAt: Date;
  confirmationSentAt: Date | null;
  status: PreregistrationStatus;
  internalNote: string | null;
  collectiveName: string;
  contactFirstName: string;
  contactLastName: string;
  contactEmail: string;
  contactPhone: string;
};

const COLUMNS: [header: string, value: (entry: CsvPreregistration) => string | null][] = [
  ["Eingegangen", (entry) => formatDateTime(entry.createdAt)],
  ["Status", (entry) => PREREGISTRATION_STATUS_LABELS[entry.status]],
  ["Bestätigung verschickt", (entry) => (entry.confirmationSentAt ? formatDateTime(entry.confirmationSentAt) : "nein")],
  ["Interne Notiz", (entry) => entry.internalNote],
  ["Name Kollektiv", (entry) => entry.collectiveName],
  ["Vorname Hauptansprechperson", (entry) => entry.contactFirstName],
  ["Nachname Hauptansprechperson", (entry) => entry.contactLastName],
  ["E-Mail Hauptansprechperson", (entry) => entry.contactEmail],
  ["Handynummer Hauptansprechperson", (entry) => entry.contactPhone],
];

/**
 * Semicolon separated, CRLF line ends, with BOM so Excel reads UTF-8;
 * formulas are defused by csvCell.
 */
export function preregistrationsCsv(entries: readonly CsvPreregistration[]): string {
  const lines = [
    COLUMNS.map(([header]) => csvCell(header)).join(";"),
    ...entries.map((entry) => COLUMNS.map(([, value]) => csvCell(value(entry))).join(";")),
  ];
  return `﻿${lines.join("\r\n")}\r\n`;
}
