// Spec 039: sending a missing confirmation mail again by hand.

/** The first mail goes out right after the registration; give it this long. */
export const RESEND_AFTER_MINUTES = 2;

/** Whether the first mail can no longer be on its way. */
export function canResend(createdAt: Date, now: Date): boolean {
  return now.getTime() - createdAt.getTime() >= RESEND_AFTER_MINUTES * 60 * 1000;
}
