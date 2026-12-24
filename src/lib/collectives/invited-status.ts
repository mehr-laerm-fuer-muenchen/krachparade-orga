import type { PreregistrationStatus } from "./options";

/**
 * Spec 045: the status after the confirmation mail went out. Only a mail with
 * a date is a real invitation to the Vortreffen; without one it just announces
 * that the date follows. A status set by hand is never overwritten.
 */
export function statusAfterMail(status: PreregistrationStatus, eventDate: string | null): PreregistrationStatus {
  return status === "new" && eventDate ? "invited" : status;
}
