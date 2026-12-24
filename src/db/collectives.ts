import { and, count, desc, eq, gte, isNull, sql } from "drizzle-orm";
import { statusAfterMail } from "@/lib/collectives/invited-status";
import type {
  EventSize,
  HomeBase,
  MusicType,
  PreregistrationStatus,
  RegistrationStatus,
  Vehicle,
  VestSize,
} from "@/lib/collectives/options";
import type { PreregistrationData, PreregistrationLocationData } from "@/lib/collectives/preregistration-schema";
import type { RegistrationData } from "@/lib/collectives/registration-schema";
import { db } from "./index";
import {
  collectivePreregistrations,
  collectiveRegistrations,
  editions,
  type CollectivePreregistration,
  type CollectiveRegistration,
} from "./schema";

// Spec 031: registrations of collectives. Pages and actions check access
// before calling these functions.

/** A stored registration with the text columns narrowed to their options. */
export type Registration = Omit<
  CollectiveRegistration,
  "status" | "musicType" | "homeBase" | "eventSize" | "vehicle" | "vehicleLeadSize"
> & {
  status: RegistrationStatus;
  musicType: MusicType;
  homeBase: HomeBase;
  eventSize: EventSize;
  vehicle: Vehicle;
  vehicleLeadSize: VestSize;
};

/** Checked form input → row values (confirmations become timestamps). */
export function registrationRow(data: RegistrationData, editionId: string, now: Date) {
  const { stewardsConfirmed, privacyConfirmed, ...fields } = data;
  if (stewardsConfirmed !== true || privacyConfirmed !== true) {
    throw new Error("Bestätigungen fehlen");
  }
  return { ...fields, editionId, stewardsConfirmedAt: now, privacyConfirmedAt: now };
}

/** All registrations of an edition, newest first. */
export async function listRegistrations(editionId: string): Promise<Registration[]> {
  const rows = await db
    .select()
    .from(collectiveRegistrations)
    .where(eq(collectiveRegistrations.editionId, editionId))
    .orderBy(desc(collectiveRegistrations.createdAt));
  return rows as Registration[];
}

/** One registration of an edition, or null. */
export async function getRegistration(editionId: string, id: string): Promise<Registration | null> {
  const [row] = await db
    .select()
    .from(collectiveRegistrations)
    .where(and(eq(collectiveRegistrations.editionId, editionId), eq(collectiveRegistrations.id, id)))
    .limit(1);
  return (row as Registration | undefined) ?? null;
}

/** Name and cost inputs for the thank-you page; only shortly after sending. */
export async function getRecentRegistrationSummary(
  id: string,
  withinMinutes: number
): Promise<{ collectiveName: string; tuev: boolean | null; shirts: CollectiveRegistration["shirts"] } | null> {
  const [row] = await db
    .select({
      collectiveName: collectiveRegistrations.collectiveName,
      tuev: collectiveRegistrations.tuev,
      shirts: collectiveRegistrations.shirts,
    })
    .from(collectiveRegistrations)
    .where(
      and(
        eq(collectiveRegistrations.id, id),
        gte(collectiveRegistrations.createdAt, sql`now() - make_interval(mins => ${Math.trunc(withinMinutes)})`)
      )
    )
    .limit(1);
  return row ?? null;
}

export async function countRegistrations(editionId: string): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(collectiveRegistrations)
    .where(eq(collectiveRegistrations.editionId, editionId));
  return row?.total ?? 0;
}

/** Same collective name (ignoring case) and contact e-mail in the edition. */
export async function registrationExists(
  editionId: string,
  collectiveName: string,
  contactEmail: string
): Promise<boolean> {
  const [row] = await db
    .select({ id: collectiveRegistrations.id })
    .from(collectiveRegistrations)
    .where(
      and(
        eq(collectiveRegistrations.editionId, editionId),
        sql`lower(${collectiveRegistrations.collectiveName}) = lower(${collectiveName})`,
        eq(collectiveRegistrations.contactEmail, contactEmail)
      )
    )
    .limit(1);
  return Boolean(row);
}

export async function setRegistrationWindow(editionId: string, opensOn: string | null, closesOn: string | null) {
  await db
    .update(editions)
    .set({ registrationOpensOn: opensOn, registrationClosesOn: closesOn })
    .where(eq(editions.id, editionId));
}

/**
 * Spec 039: marks the confirmation as sent before sending it again. False if
 * it already is, so two clicks at the same time send only one mail.
 */
export async function claimConfirmation(id: string, now: Date): Promise<boolean> {
  const claimed = await db
    .update(collectiveRegistrations)
    .set({ confirmationSentAt: now })
    .where(and(eq(collectiveRegistrations.id, id), isNull(collectiveRegistrations.confirmationSentAt)))
    .returning({ id: collectiveRegistrations.id });
  return claimed.length > 0;
}

/** Back to "not sent" after a failed attempt. */
export async function releaseConfirmation(id: string) {
  await db
    .update(collectiveRegistrations)
    .set({ confirmationSentAt: null })
    .where(eq(collectiveRegistrations.id, id));
}

// Spec 037: preregistrations of collectives (/voranmeldung).

/** A stored preregistration with the status narrowed to its options. */
export type Preregistration = Omit<CollectivePreregistration, "status"> & { status: PreregistrationStatus };

/** Checked form input → row values (the confirmation becomes a timestamp). */
export function preregistrationRow(data: PreregistrationData, editionId: string, now: Date) {
  const { privacyConfirmed, ...fields } = data;
  if (privacyConfirmed !== true) {
    throw new Error("Bestätigung fehlt");
  }
  return { ...fields, editionId, privacyConfirmedAt: now };
}

/** All preregistrations of an edition, newest first. */
export async function listPreregistrations(editionId: string): Promise<Preregistration[]> {
  const rows = await db
    .select()
    .from(collectivePreregistrations)
    .where(eq(collectivePreregistrations.editionId, editionId))
    .orderBy(desc(collectivePreregistrations.createdAt));
  return rows as Preregistration[];
}

/** One preregistration of an edition, or null. */
export async function getPreregistration(editionId: string, id: string): Promise<Preregistration | null> {
  const [row] = await db
    .select()
    .from(collectivePreregistrations)
    .where(and(eq(collectivePreregistrations.editionId, editionId), eq(collectivePreregistrations.id, id)))
    .limit(1);
  return (row as Preregistration | undefined) ?? null;
}

/** Only the collective name for the thank-you page; only shortly after sending. */
export async function getRecentPreregistrationSummary(
  id: string,
  withinMinutes: number
): Promise<{ collectiveName: string } | null> {
  const [row] = await db
    .select({ collectiveName: collectivePreregistrations.collectiveName })
    .from(collectivePreregistrations)
    .where(
      and(
        eq(collectivePreregistrations.id, id),
        gte(collectivePreregistrations.createdAt, sql`now() - make_interval(mins => ${Math.trunc(withinMinutes)})`)
      )
    )
    .limit(1);
  return row ?? null;
}

export async function countPreregistrations(editionId: string): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(collectivePreregistrations)
    .where(eq(collectivePreregistrations.editionId, editionId));
  return row?.total ?? 0;
}

/** Same collective name (ignoring case) and contact e-mail in the edition. */
export async function preregistrationExists(
  editionId: string,
  collectiveName: string,
  contactEmail: string
): Promise<boolean> {
  const [row] = await db
    .select({ id: collectivePreregistrations.id })
    .from(collectivePreregistrations)
    .where(
      and(
        eq(collectivePreregistrations.editionId, editionId),
        sql`lower(${collectivePreregistrations.collectiveName}) = lower(${collectiveName})`,
        eq(collectivePreregistrations.contactEmail, contactEmail)
      )
    )
    .limit(1);
  return Boolean(row);
}

export async function setPreregistrationWindow(editionId: string, opensOn: string | null, closesOn: string | null) {
  await db
    .update(editions)
    .set({ preregistrationOpensOn: opensOn, preregistrationClosesOn: closesOn })
    .where(eq(editions.id, editionId));
}

export async function setPreregistrationLocation(editionId: string, location: PreregistrationLocationData) {
  await db
    .update(editions)
    .set({
      preregistrationEventDate: location.eventDate,
      preregistrationEventTime: location.eventTime,
      preregistrationEventLocation: location.eventLocation,
    })
    .where(eq(editions.id, editionId));
}

/** Spec 039: like `claimConfirmation`, for a preregistration. */
export async function claimPreregistrationConfirmation(id: string, now: Date): Promise<boolean> {
  const claimed = await db
    .update(collectivePreregistrations)
    .set({ confirmationSentAt: now })
    .where(and(eq(collectivePreregistrations.id, id), isNull(collectivePreregistrations.confirmationSentAt)))
    .returning({ id: collectivePreregistrations.id });
  return claimed.length > 0;
}

/** Back to "not sent" after a failed attempt. */
export async function releasePreregistrationConfirmation(id: string) {
  await db
    .update(collectivePreregistrations)
    .set({ confirmationSentAt: null })
    .where(eq(collectivePreregistrations.id, id));
}

/**
 * Spec 045: "Neu" becomes "Eingeladen" once the mail with the date of the
 * Vortreffen is out. The status is checked in the update itself, so a change
 * made by hand in the meantime stays. Never throws: the mail is already out.
 */
export async function markPreregistrationInvited(id: string, eventDate: string | null) {
  const status = statusAfterMail("new", eventDate);
  if (status === "new") return;
  try {
    await db
      .update(collectivePreregistrations)
      .set({ status, updatedAt: new Date() })
      .where(and(eq(collectivePreregistrations.id, id), eq(collectivePreregistrations.status, "new")));
  } catch (error) {
    console.error(`[voranmeldung] Status: ${error instanceof Error ? error.name : "Fehler"}`);
  }
}
