import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { cache } from "react";
import { db } from "./index";
import { editions, type Edition } from "./schema";

/** The current edition, or undefined before the first seed. Queried once per request (React `cache`). */
export const getCurrentEdition = cache(async (): Promise<Edition | undefined> => {
  const [edition] = await db.select().from(editions).where(eq(editions.isCurrent, true)).limit(1);
  return edition;
});

/** Call `updateTag` with this after changing the name, the D-Day, a window or the preparatory meeting of an edition. */
export const PUBLIC_EDITION_TAG = "edition";

export type PublicEdition = Pick<
  Edition,
  | "name"
  | "dDay"
  | "registrationOpensOn"
  | "registrationClosesOn"
  | "preregistrationOpensOn"
  | "preregistrationClosesOn"
  | "preregistrationEventDate"
  | "preregistrationEventTime"
>;

/**
 * D-Day and windows for the pages without login (spec 039), cached across
 * requests so visitors and bots do not keep the database awake. "Today" is
 * never part of it, and the server actions check the window with
 * `getCurrentEdition`. The place of the preparatory meeting is left out on
 * purpose: it only goes out by mail (spec 044). Null before the first seed.
 */
export async function getPublicEdition(): Promise<PublicEdition | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(PUBLIC_EDITION_TAG);
  const [edition] = await db
    .select({
      name: editions.name,
      dDay: editions.dDay,
      registrationOpensOn: editions.registrationOpensOn,
      registrationClosesOn: editions.registrationClosesOn,
      preregistrationOpensOn: editions.preregistrationOpensOn,
      preregistrationClosesOn: editions.preregistrationClosesOn,
      preregistrationEventDate: editions.preregistrationEventDate,
      preregistrationEventTime: editions.preregistrationEventTime,
    })
    .from(editions)
    .where(eq(editions.isCurrent, true))
    .limit(1);
  return edition ?? null;
}
