/**
 * German date entry for text fields: "08.05.2027" ⇄ "2027-05-08".
 * Pure calendar days, no time zone involved.
 */

import { formatGermanDate } from "./dday";

const GERMAN = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/;
const DIGITS = /^(\d{2})(\d{2})(\d{4})$/;
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

function toIso(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || year < 1000) return null;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (day > daysInMonth) return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * Parses "8.5.2027", "08.05.2027", "08052027" or "2027-05-08" (pasted) into
 * "2027-05-08". Returns null for anything incomplete or not a real day.
 * Two-digit years are rejected on purpose: fields that save while typing
 * would otherwise save "08.05.20" as 2020.
 */
export function parseGermanDate(text: string): string | null {
  const value = text.trim();
  const german = GERMAN.exec(value) ?? DIGITS.exec(value);
  if (german) return toIso(Number(german[3]), Number(german[2]), Number(german[1]));
  const iso = ISO.exec(value);
  if (iso) return toIso(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  return null;
}

/** Field text for an ISO day: "2027-05-08" → "08.05.2027"; "" stays "". */
export function dateInputText(iso: string): string {
  return ISO.test(iso) ? formatGermanDate(iso) : iso;
}
