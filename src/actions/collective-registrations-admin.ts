"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import {
  claimConfirmation,
  claimPreregistrationConfirmation,
  getPreregistration,
  getRegistration,
  markPreregistrationInvited,
  releaseConfirmation,
  releasePreregistrationConfirmation,
  setPreregistrationLocation,
  setPreregistrationWindow,
  setRegistrationWindow,
} from "@/db/collectives";
import { getCurrentEdition, PUBLIC_EDITION_TAG } from "@/db/editions";
import { getStoredBranding } from "@/db/branding";
import { db } from "@/db/index";
import { findMemberById } from "@/db/members";
import { collectivePreregistrations, collectiveRegistrations, type Member } from "@/db/schema";
import { ERROR_FORMS_NOT_READY, formsReady, senderOf } from "@/lib/branding";
import { confirmationMail } from "@/lib/collectives/confirmation-mail";
import { NOTE_MAX } from "@/lib/collectives/limits";
import { PREREGISTRATION_STATUSES, REGISTRATION_STATUSES } from "@/lib/collectives/options";
import { preregistrationMail } from "@/lib/collectives/preregistration-mail";
import { preregistrationLocationInput } from "@/lib/collectives/preregistration-schema";
import { canResend } from "@/lib/collectives/resend";
import { isPastRetention, retentionEnd } from "@/lib/collectives/retention";
import { windowError } from "@/lib/collectives/window";
import { formatGermanDate, todayInBerlin } from "@/lib/dday";
import { sendMail, type OutgoingMail } from "@/lib/mail/send";

// Spec 031: evaluating registrations on /kollektive. Every signed-in, active
// member may set status and note; deleting and the registration window are
// for admins. The acting member always comes from the database.

export type CollectiveActionResult = { ok: true } | { ok: false; message: string };

const NO_ACCESS = "Kein Zugriff.";
const ADMINS_ONLY = "Nur Admins können das ändern.";
const NOT_FOUND = "Diese Anmeldung gibt es nicht.";
const NO_EDITION = "Es gibt keine aktuelle Ausgabe.";
const GENERIC_ERROR = "Das hat nicht geklappt. Bitte noch einmal versuchen.";

const id = z.uuid();
const isoDate = z.iso.date();

async function loadActor(): Promise<Member | null> {
  const session = await auth();
  const actor = session?.memberId ? await findMemberById(session.memberId) : undefined;
  return actor?.active ? actor : null;
}

function revalidate(registrationId?: string) {
  revalidatePath("/kollektive");
  if (registrationId) revalidatePath(`/kollektive/${registrationId}`);
}

/** Updates one registration of the current edition; false if there is none. */
async function updateRegistration(
  registrationId: string,
  values: Partial<typeof collectiveRegistrations.$inferInsert>
): Promise<boolean> {
  const edition = await getCurrentEdition();
  if (!edition) return false;
  const updated = await db
    .update(collectiveRegistrations)
    .set({ ...values, updatedAt: new Date() })
    .where(and(eq(collectiveRegistrations.id, registrationId), eq(collectiveRegistrations.editionId, edition.id)))
    .returning({ id: collectiveRegistrations.id });
  return updated.length > 0;
}

export async function setRegistrationStatus(
  registrationId: unknown,
  status: unknown
): Promise<CollectiveActionResult> {
  const actor = await loadActor();
  if (!actor) return { ok: false, message: NO_ACCESS };
  const parsedId = id.safeParse(registrationId);
  const parsedStatus = z.enum(REGISTRATION_STATUSES).safeParse(status);
  if (!parsedId.success) return { ok: false, message: NOT_FOUND };
  if (!parsedStatus.success) return { ok: false, message: "Bitte einen Status wählen." };
  if (!(await updateRegistration(parsedId.data, { status: parsedStatus.data }))) {
    return { ok: false, message: NOT_FOUND };
  }
  revalidate(parsedId.data);
  return { ok: true };
}

export async function setRegistrationNote(registrationId: unknown, note: unknown): Promise<CollectiveActionResult> {
  const actor = await loadActor();
  if (!actor) return { ok: false, message: NO_ACCESS };
  const parsedId = id.safeParse(registrationId);
  if (!parsedId.success) return { ok: false, message: NOT_FOUND };
  const parsedNote = z
    .string()
    .nullish()
    .transform((value) => value?.trim() ?? "")
    .pipe(z.string().max(NOTE_MAX, `Höchstens ${NOTE_MAX} Zeichen.`))
    .safeParse(note);
  if (!parsedNote.success) return { ok: false, message: parsedNote.error.issues[0]?.message ?? GENERIC_ERROR };
  const internalNote = parsedNote.data.length > 0 ? parsedNote.data : null;
  if (!(await updateRegistration(parsedId.data, { internalNote }))) {
    return { ok: false, message: NOT_FOUND };
  }
  revalidate(parsedId.data);
  return { ok: true };
}

const RESEND_TOO_EARLY =
  "Die Mail ist vielleicht gerade noch unterwegs. Bitte versuch es in zwei Minuten noch einmal.";
const RESEND_ALREADY_SENT = "Die Bestätigung ist schon raus.";
const RESEND_FAILED =
  "Die Mail ging nicht raus. Vielleicht ist das Tageslimit erreicht, dann versuch es morgen noch einmal.";

/**
 * Sends a missing confirmation (spec 039). It is marked as sent first
 * (`claim`), so two clicks never send two mails, and unmarked (`release`) if
 * the mail does not go out.
 */
async function sendMissingConfirmation(
  entry: { confirmationSentAt: Date | null; createdAt: Date },
  mail: OutgoingMail,
  claim: (now: Date) => Promise<boolean>,
  release: () => Promise<void>
): Promise<CollectiveActionResult> {
  if (entry.confirmationSentAt) return { ok: false, message: RESEND_ALREADY_SENT };
  const now = new Date();
  if (!canResend(entry.createdAt, now)) return { ok: false, message: RESEND_TOO_EARLY };
  if (!(await claim(now))) return { ok: false, message: RESEND_ALREADY_SENT };
  if (!(await sendMail(mail))) {
    await release();
    return { ok: false, message: RESEND_FAILED };
  }
  return { ok: true };
}

/** For every active member, like status and note. The addresses come from the database. */
export async function resendConfirmation(registrationId: unknown): Promise<CollectiveActionResult> {
  const actor = await loadActor();
  if (!actor) return { ok: false, message: NO_ACCESS };
  const parsedId = id.safeParse(registrationId);
  if (!parsedId.success) return { ok: false, message: NOT_FOUND };
  const edition = await getCurrentEdition();
  const entry = edition ? await getRegistration(edition.id, parsedId.data) : null;
  if (!edition || !entry) return { ok: false, message: NOT_FOUND };
  const branding = await getStoredBranding();
  if (!formsReady(branding)) return { ok: false, message: ERROR_FORMS_NOT_READY };
  const result = await sendMissingConfirmation(
    entry,
    confirmationMail(entry, edition.dDay, senderOf(branding)),
    (now) => claimConfirmation(entry.id, now),
    () => releaseConfirmation(entry.id)
  );
  revalidate(entry.id);
  return result;
}

export async function deleteRegistration(registrationId: unknown): Promise<CollectiveActionResult> {
  const actor = await loadActor();
  if (!actor) return { ok: false, message: NO_ACCESS };
  if (!actor.isAdmin) return { ok: false, message: ADMINS_ONLY };
  const parsedId = id.safeParse(registrationId);
  if (!parsedId.success) return { ok: false, message: NOT_FOUND };
  const edition = await getCurrentEdition();
  if (!edition) return { ok: false, message: NOT_FOUND };
  const deleted = await db
    .delete(collectiveRegistrations)
    .where(and(eq(collectiveRegistrations.id, parsedId.data), eq(collectiveRegistrations.editionId, edition.id)))
    .returning({ id: collectiveRegistrations.id });
  if (deleted.length === 0) return { ok: false, message: NOT_FOUND };
  revalidate();
  return { ok: true };
}

/** Both dates set, or both empty (= registration closed). */
export async function updateRegistrationWindow(opensOn: unknown, closesOn: unknown): Promise<CollectiveActionResult> {
  const actor = await loadActor();
  if (!actor) return { ok: false, message: NO_ACCESS };
  if (!actor.isAdmin) return { ok: false, message: ADMINS_ONLY };
  const edition = await getCurrentEdition();
  if (!edition) return { ok: false, message: NO_EDITION };

  const empty = (value: unknown) => value === null || value === undefined || value === "";
  if (empty(opensOn) && empty(closesOn)) {
    await setRegistrationWindow(edition.id, null, null);
    revalidate();
    updateTag(PUBLIC_EDITION_TAG);
    return { ok: true };
  }
  const opens = isoDate.safeParse(opensOn);
  const closes = isoDate.safeParse(closesOn);
  if (!opens.success || !closes.success) return { ok: false, message: "Bitte Start und Ende angeben." };
  const branding = await getStoredBranding();
  const error = formsReady(branding)
    ? windowError(opens.data, closes.data, edition.dDay, branding.event)
    : ERROR_FORMS_NOT_READY;
  if (error) return { ok: false, message: error };
  await setRegistrationWindow(edition.id, opens.data, closes.data);
  revalidate();
  updateTag(PUBLIC_EDITION_TAG);
  return { ok: true };
}

/** Deletes every registration of the current edition, from the retention end on. */
export async function deleteAllRegistrations(): Promise<CollectiveActionResult> {
  const actor = await loadActor();
  if (!actor) return { ok: false, message: NO_ACCESS };
  if (!actor.isAdmin) return { ok: false, message: ADMINS_ONLY };
  const edition = await getCurrentEdition();
  if (!edition) return { ok: false, message: NO_EDITION };
  if (!isPastRetention(edition.dDay, todayInBerlin(new Date()))) {
    return {
      ok: false,
      message: `Löschen geht erst ab dem ${formatGermanDate(retentionEnd(edition.dDay))}.`,
    };
  }
  await db.delete(collectiveRegistrations).where(eq(collectiveRegistrations.editionId, edition.id));
  revalidate();
  return { ok: true };
}

// Spec 037: preregistrations (/voranmeldung). Same rules as above: status and
// note for every active member; deleting, window and location invite for admins.

const PREREGISTRATION_NOT_FOUND = "Diese Voranmeldung gibt es nicht.";

function revalidatePreregistration(preregistrationId?: string) {
  revalidatePath("/kollektive");
  if (preregistrationId) revalidatePath(`/kollektive/voranmeldung/${preregistrationId}`);
}

/** Updates one preregistration of the current edition; false if there is none. */
async function updatePreregistration(
  preregistrationId: string,
  values: Partial<typeof collectivePreregistrations.$inferInsert>
): Promise<boolean> {
  const edition = await getCurrentEdition();
  if (!edition) return false;
  const updated = await db
    .update(collectivePreregistrations)
    .set({ ...values, updatedAt: new Date() })
    .where(
      and(
        eq(collectivePreregistrations.id, preregistrationId),
        eq(collectivePreregistrations.editionId, edition.id)
      )
    )
    .returning({ id: collectivePreregistrations.id });
  return updated.length > 0;
}

export async function setPreregistrationStatus(
  preregistrationId: unknown,
  status: unknown
): Promise<CollectiveActionResult> {
  const actor = await loadActor();
  if (!actor) return { ok: false, message: NO_ACCESS };
  const parsedId = id.safeParse(preregistrationId);
  const parsedStatus = z.enum(PREREGISTRATION_STATUSES).safeParse(status);
  if (!parsedId.success) return { ok: false, message: PREREGISTRATION_NOT_FOUND };
  if (!parsedStatus.success) return { ok: false, message: "Bitte einen Status wählen." };
  if (!(await updatePreregistration(parsedId.data, { status: parsedStatus.data }))) {
    return { ok: false, message: PREREGISTRATION_NOT_FOUND };
  }
  revalidatePreregistration(parsedId.data);
  return { ok: true };
}

export async function setPreregistrationNote(
  preregistrationId: unknown,
  note: unknown
): Promise<CollectiveActionResult> {
  const actor = await loadActor();
  if (!actor) return { ok: false, message: NO_ACCESS };
  const parsedId = id.safeParse(preregistrationId);
  if (!parsedId.success) return { ok: false, message: PREREGISTRATION_NOT_FOUND };
  const parsedNote = z
    .string()
    .nullish()
    .transform((value) => value?.trim() ?? "")
    .pipe(z.string().max(NOTE_MAX, `Höchstens ${NOTE_MAX} Zeichen.`))
    .safeParse(note);
  if (!parsedNote.success) return { ok: false, message: parsedNote.error.issues[0]?.message ?? GENERIC_ERROR };
  const internalNote = parsedNote.data.length > 0 ? parsedNote.data : null;
  if (!(await updatePreregistration(parsedId.data, { internalNote }))) {
    return { ok: false, message: PREREGISTRATION_NOT_FOUND };
  }
  revalidatePreregistration(parsedId.data);
  return { ok: true };
}

/** Like `resendConfirmation`, with the current invitation to the meeting. */
export async function resendPreregistrationConfirmation(
  preregistrationId: unknown
): Promise<CollectiveActionResult> {
  const actor = await loadActor();
  if (!actor) return { ok: false, message: NO_ACCESS };
  const parsedId = id.safeParse(preregistrationId);
  if (!parsedId.success) return { ok: false, message: PREREGISTRATION_NOT_FOUND };
  const edition = await getCurrentEdition();
  const entry = edition ? await getPreregistration(edition.id, parsedId.data) : null;
  if (!edition || !entry) return { ok: false, message: PREREGISTRATION_NOT_FOUND };
  const branding = await getStoredBranding();
  if (!formsReady(branding)) return { ok: false, message: ERROR_FORMS_NOT_READY };
  const mail = preregistrationMail(
    entry,
    edition.dDay,
    {
      eventDate: edition.preregistrationEventDate,
      eventTime: edition.preregistrationEventTime,
      eventLocation: edition.preregistrationEventLocation,
    },
    senderOf(branding)
  );
  const result = await sendMissingConfirmation(
    entry,
    mail,
    (now) => claimPreregistrationConfirmation(entry.id, now),
    () => releasePreregistrationConfirmation(entry.id)
  );
  if (result.ok) await markPreregistrationInvited(entry.id, edition.preregistrationEventDate);
  revalidatePreregistration(entry.id);
  return result;
}

export async function deletePreregistration(preregistrationId: unknown): Promise<CollectiveActionResult> {
  const actor = await loadActor();
  if (!actor) return { ok: false, message: NO_ACCESS };
  if (!actor.isAdmin) return { ok: false, message: ADMINS_ONLY };
  const parsedId = id.safeParse(preregistrationId);
  if (!parsedId.success) return { ok: false, message: PREREGISTRATION_NOT_FOUND };
  const edition = await getCurrentEdition();
  if (!edition) return { ok: false, message: PREREGISTRATION_NOT_FOUND };
  const deleted = await db
    .delete(collectivePreregistrations)
    .where(
      and(eq(collectivePreregistrations.id, parsedId.data), eq(collectivePreregistrations.editionId, edition.id))
    )
    .returning({ id: collectivePreregistrations.id });
  if (deleted.length === 0) return { ok: false, message: PREREGISTRATION_NOT_FOUND };
  revalidatePreregistration();
  return { ok: true };
}

/** Both dates set, or both empty (= preregistration closed). */
export async function updatePreregistrationWindow(
  opensOn: unknown,
  closesOn: unknown
): Promise<CollectiveActionResult> {
  const actor = await loadActor();
  if (!actor) return { ok: false, message: NO_ACCESS };
  if (!actor.isAdmin) return { ok: false, message: ADMINS_ONLY };
  const edition = await getCurrentEdition();
  if (!edition) return { ok: false, message: NO_EDITION };

  const empty = (value: unknown) => value === null || value === undefined || value === "";
  if (empty(opensOn) && empty(closesOn)) {
    await setPreregistrationWindow(edition.id, null, null);
    revalidatePreregistration();
    updateTag(PUBLIC_EDITION_TAG);
    return { ok: true };
  }
  const opens = isoDate.safeParse(opensOn);
  const closes = isoDate.safeParse(closesOn);
  if (!opens.success || !closes.success) return { ok: false, message: "Bitte Start und Ende angeben." };
  const branding = await getStoredBranding();
  const error = formsReady(branding)
    ? windowError(opens.data, closes.data, edition.dDay, branding.event)
    : ERROR_FORMS_NOT_READY;
  if (error) return { ok: false, message: error };
  await setPreregistrationWindow(edition.id, opens.data, closes.data);
  revalidatePreregistration();
  updateTag(PUBLIC_EDITION_TAG);
  return { ok: true };
}

/** Date, time and place for the invite in the confirmation mail; each may be empty. */
export async function updatePreregistrationLocation(
  eventDate: unknown,
  eventTime: unknown,
  eventLocation: unknown
): Promise<CollectiveActionResult> {
  const actor = await loadActor();
  if (!actor) return { ok: false, message: NO_ACCESS };
  if (!actor.isAdmin) return { ok: false, message: ADMINS_ONLY };
  const edition = await getCurrentEdition();
  if (!edition) return { ok: false, message: NO_EDITION };
  const parsed = preregistrationLocationInput.safeParse({ eventDate, eventTime, eventLocation });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? GENERIC_ERROR };
  await setPreregistrationLocation(edition.id, parsed.data);
  revalidatePreregistration();
  // Spec 044: /voranmeldung shows date and time.
  updateTag(PUBLIC_EDITION_TAG);
  return { ok: true };
}

/** Deletes every preregistration of the current edition, from the retention end on. */
export async function deleteAllPreregistrations(): Promise<CollectiveActionResult> {
  const actor = await loadActor();
  if (!actor) return { ok: false, message: NO_ACCESS };
  if (!actor.isAdmin) return { ok: false, message: ADMINS_ONLY };
  const edition = await getCurrentEdition();
  if (!edition) return { ok: false, message: NO_EDITION };
  if (!isPastRetention(edition.dDay, todayInBerlin(new Date()))) {
    return {
      ok: false,
      message: `Löschen geht erst ab dem ${formatGermanDate(retentionEnd(edition.dDay))}.`,
    };
  }
  await db.delete(collectivePreregistrations).where(eq(collectivePreregistrations.editionId, edition.id));
  revalidatePreregistration();
  return { ok: true };
}
