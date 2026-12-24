"use server";

import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { after } from "next/server";
import { z } from "zod";
import {
  countPreregistrations,
  markPreregistrationInvited,
  preregistrationExists,
  preregistrationRow,
} from "@/db/collectives";
import { getStoredBranding } from "@/db/branding";
import { getCurrentEdition } from "@/db/editions";
import { db } from "@/db/index";
import { collectivePreregistrations } from "@/db/schema";
import { formsReady, senderOf } from "@/lib/branding";
import { checkFormToken } from "@/lib/collectives/form-token";
import { MAX_REGISTRATIONS, MIN_FILL_SECONDS } from "@/lib/collectives/limits";
import { preregistrationMail, type PreregistrationMail } from "@/lib/collectives/preregistration-mail";
import { preregistrationInput } from "@/lib/collectives/preregistration-schema";
import { registrationFieldErrors } from "@/lib/collectives/registration-schema";
import { turnstileEnvFromProcess, turnstileMode, verifyTurnstile } from "@/lib/collectives/turnstile";
import { registrationState } from "@/lib/collectives/window";
import { todayInBerlin } from "@/lib/dday";
import { sendMail } from "@/lib/mail/send";

// Spec 037: second server action reachable WITHOUT a login (exception to
// rule 8 in AGENTS.md), same protection as submitRegistration (spec 031):
// honeypot, signed start time (minimum fill time), Cloudflare Turnstile, the
// preregistration window, a duplicate check and a limit per edition; Traefik
// limits the requests per IP. Form contents are never logged.

export type SubmitPreregistrationResult =
  | { ok: true; id: string }
  | { ok: false; message?: string; fieldErrors?: Record<string, string> };

const GENERIC_ERROR = "Das hat nicht geklappt. Bitte noch einmal versuchen.";
const ERROR_TOO_FAST = "Bitte nimm dir etwas mehr Zeit.";
const ERROR_STALE = "Die Seite ist zu lange offen. Bitte neu laden – eure Eingaben bleiben erhalten.";
const ERROR_BOT_CHECK = "Die Prüfung, dass ihr kein Bot seid, hat nicht geklappt. Bitte noch einmal bestätigen.";
const ERROR_CLOSED = "Die Voranmeldung ist geschlossen.";
const errorDuplicate = (contactEmail: string) =>
  `Ihr seid schon vorangemeldet. Für Änderungen schreibt uns eine Mail an ${contactEmail}.`;
const errorFull = (contactEmail: string) =>
  `Die Voranmeldung ist voll. Schreibt uns eine Mail an ${contactEmail}.`;
const ERROR_INPUT = "Bitte prüft die markierten Felder.";

const meta = z.object({
  /** Honeypot: hidden from people, bots fill it in. */
  website: z.string().max(500).optional(),
  /** Signed start time, issued by the page on the server (form-token.ts). */
  formToken: z.string().max(200),
  /** Cloudflare Turnstile response; missing when Turnstile is off. */
  turnstileToken: z.string().max(2048).optional(),
});

/** Sends the mail, notes the time and marks the collective as invited (spec 045); a failure leaves the preregistration as it is. */
async function sendPreregistrationConfirmation(
  preregistrationId: string,
  mail: PreregistrationMail,
  eventDate: string | null
) {
  try {
    if (!(await sendMail(mail))) return;
    await db
      .update(collectivePreregistrations)
      .set({ confirmationSentAt: new Date() })
      .where(eq(collectivePreregistrations.id, preregistrationId));
    await markPreregistrationInvited(preregistrationId, eventDate);
  } catch (error) {
    console.error(`[voranmeldung] Bestätigung: ${error instanceof Error ? error.name : "Fehler"}`);
  }
}

export async function submitPreregistration(
  input: unknown,
  metaInput: unknown
): Promise<SubmitPreregistrationResult> {
  const parsedMeta = meta.safeParse(metaInput);
  if (!parsedMeta.success) return { ok: false, message: GENERIC_ERROR };
  if (parsedMeta.data.website) {
    // Pretend it worked, so bots learn nothing; nothing is stored.
    return { ok: true, id: randomUUID() };
  }
  const started = checkFormToken(parsedMeta.data.formToken, Date.now(), process.env.AUTH_SECRET ?? "", MIN_FILL_SECONDS);
  if (started === "too_fast") return { ok: false, message: ERROR_TOO_FAST };
  if (started !== "ok") return { ok: false, message: ERROR_STALE };

  const turnstile = turnstileMode(turnstileEnvFromProcess());
  if (turnstile.mode === "misconfigured") {
    console.error("[voranmeldung] Turnstile nicht eingerichtet (TURNSTILE_SITE_KEY/TURNSTILE_SECRET_KEY)");
    return { ok: false, message: GENERIC_ERROR };
  }

  // Spec 042: without a contact address and an own privacy text the forms stay closed.
  const branding = await getStoredBranding();
  if (!formsReady(branding)) return { ok: false, message: ERROR_CLOSED };
  const sender = senderOf(branding);
  const edition = await getCurrentEdition();
  const today = todayInBerlin(new Date());
  if (
    !edition ||
    registrationState(
      { opensOn: edition.preregistrationOpensOn, closesOn: edition.preregistrationClosesOn },
      today
    ) !== "open"
  ) {
    return { ok: false, message: ERROR_CLOSED };
  }

  const parsed = preregistrationInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: ERROR_INPUT, fieldErrors: registrationFieldErrors(parsed.error) };
  }
  const data = parsed.data;

  // Last check before the database: one request to Cloudflare per attempt.
  if (turnstile.mode === "on" && !(await verifyTurnstile(parsedMeta.data.turnstileToken, turnstile.secretKey))) {
    return { ok: false, message: ERROR_BOT_CHECK };
  }

  try {
    const [exists, total] = await Promise.all([
      preregistrationExists(edition.id, data.collectiveName, data.contactEmail),
      countPreregistrations(edition.id),
    ]);
    if (exists) return { ok: false, message: errorDuplicate(sender.contactEmail) };
    if (total >= MAX_REGISTRATIONS) return { ok: false, message: errorFull(sender.contactEmail) };
    const [row] = await db
      .insert(collectivePreregistrations)
      .values(preregistrationRow(data, edition.id, new Date()))
      .onConflictDoNothing()
      .returning({ id: collectivePreregistrations.id });
    if (!row) return { ok: false, message: errorDuplicate(sender.contactEmail) };
    // Exactly one confirmation mail per stored preregistration, sent after
    // the response so the form does not wait for the mail server.
    const mail = preregistrationMail(
      data,
      edition.dDay,
      {
        eventDate: edition.preregistrationEventDate,
        eventTime: edition.preregistrationEventTime,
        eventLocation: edition.preregistrationEventLocation,
      },
      sender
    );
    after(() => sendPreregistrationConfirmation(row.id, mail, edition.preregistrationEventDate));
    return { ok: true, id: row.id };
  } catch (error) {
    console.error(`[voranmeldung] ${error instanceof Error ? error.name : "Fehler"}`);
    return { ok: false, message: GENERIC_ERROR };
  }
}
