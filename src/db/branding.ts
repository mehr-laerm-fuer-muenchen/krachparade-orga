import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { cache } from "react";
import { ARTICLES, DEFAULT_BRANDING, type Branding } from "@/lib/branding";
import { db } from "./index";
import { appSettings } from "./schema";

/** Call `updateTag` with this after changing the settings of the collective. */
export const BRANDING_TAG = "branding";

/** Postgres error 42P01; drizzle keeps the original error in `cause`. */
function isMissingTable(error: unknown): boolean {
  const cause = error instanceof Error && error.cause ? error.cause : error;
  return typeof cause === "object" && cause !== null && "code" in cause && cause.code === "42P01";
}

/** Cached across requests like the public edition (spec 039): every page needs it. */
async function loadBranding(): Promise<Branding> {
  "use cache";
  cacheLife("hours");
  cacheTag(BRANDING_TAG);
  let row: typeof appSettings.$inferSelect | undefined;
  try {
    [row] = await db.select().from(appSettings).limit(1);
  } catch (error) {
    // Right after a deploy the table may not be there yet: nothing was ever set.
    if (isMissingTable(error)) return DEFAULT_BRANDING;
    throw error;
  }
  if (!row) return DEFAULT_BRANDING;
  return {
    appName: row.appName,
    orgName: row.orgName,
    event: { name: row.eventName, article: ARTICLES.find((article) => article === row.eventArticle) ?? "die" },
    contactEmail: row.contactEmail,
    imprintUrl: row.imprintUrl,
    privacyText: row.privacyText,
  };
}

/**
 * Like `getBranding`, but fails if the database is down: a self-hosted app
 * must never send a mail with our names and reply address.
 */
export async function getStoredBranding(): Promise<Branding> {
  await connection();
  return loadBranding();
}

/**
 * Names of the collective (spec 042), only at request time: the image is
 * built without a database. If the database is down, the built-in values
 * apply, so no page fails because of a name. Server actions that open forms or
 * send mails use `getStoredBranding` instead.
 */
export const getBranding = cache(async (): Promise<Branding> => {
  await connection();
  try {
    return await loadBranding();
  } catch {
    console.error("Could not load the settings of the collective.");
    return DEFAULT_BRANDING;
  }
});
