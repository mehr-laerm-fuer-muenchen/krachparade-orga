// Sets up the database of a self-hosted app (spec 041), see compose.yaml:
// checks the settings, creates missing tables and columns (only additive,
// scripts/db-push-ci.ts) and fills in the first data once. Running it again
// after an update only touches the schema.
import { spawnSync } from "node:child_process";
import { eq, sql } from "drizzle-orm";
import { todayInBerlin } from "../src/lib/dday";
import { databaseProblem, settingsProblems } from "./pruefen";

const DONE_KEY = "selbst_einrichten";

async function main() {
  const problems = settingsProblems(process.env);
  if (problems.length > 0) {
    throw new Error(`Bitte einstellungen.env prüfen:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
  }
  const mode = process.env.APP_ENV?.trim() === "production" ? "production" : "preview";

  const { db } = await import("../src/db/index");
  const { appMeta, appSettings } = await import("../src/db/schema");

  const tables = await db.execute(sql`select to_regclass('public.members') is not null as present`);
  if (tables.rows[0]?.present) {
    const counts = await db.execute(
      sql`select count(*) filter (where email like '%@example.org')::int as test,
                 count(*) filter (where email not like '%@example.org')::int as real from members`
    );
    const problem = databaseProblem(mode, {
      testMembers: Number(counts.rows[0]?.test),
      realMembers: Number(counts.rows[0]?.real),
    });
    if (problem) throw new Error(problem);
  }

  console.log("1/2 Tabellen anlegen oder ergänzen …");
  const push = spawnSync(process.execPath, ["--import", "tsx", "scripts/db-push-ci.ts", "--apply"], {
    env: { ...process.env, PUSH_DATABASE_URL: process.env.DATABASE_URL },
    encoding: "utf8",
  });
  if (push.status !== 0) {
    console.error(push.stdout, push.stderr);
    throw new Error("Die Tabellen konnten nicht angelegt werden. An deinen Daten wurde nichts gelöscht.");
  }

  const [done] = await db.select().from(appMeta).where(eq(appMeta.key, DONE_KEY));
  if (done) {
    console.log("2/2 Startdaten sind schon da, nichts geändert.");
  } else {
    console.log("2/2 Startdaten einspielen …");
    const { seed, EDITION, KRACHPARADE_EXAMPLE } = await import("../src/db/seed");
    // Neutral names instead of ours (spec 042); admins change them in the settings.
    await db
      .insert(appSettings)
      .values({
        appName: "Orga-App",
        orgName: "Unser Kollektiv",
        eventName: mode === "production" ? "Veranstaltung" : "Clubnacht",
        eventArticle: "die",
      })
      .onConflictDoNothing();
    if (mode === "production") {
      const edition = { ...EDITION, name: "Unsere Veranstaltung" };
      await seed({ prod: true, data: { ...KRACHPARADE_EXAMPLE, edition } });
    } else {
      // A night in a club: closer to what most collectives plan.
      const { clubExample } = await import("../src/db/example-club");
      await seed({ prod: false, data: clubExample(todayInBerlin(new Date())) });
    }
    await db.insert(appMeta).values({ key: DONE_KEY, value: mode });
  }
  console.log("\nFertig. Die App kann jetzt gestartet werden.");
}

main().catch((error: unknown) => {
  // Only the message: the error object may carry the connection string.
  console.error(`\nAbbruch: ${error instanceof Error ? error.message : "Unbekannter Fehler"}`);
  process.exitCode = 1;
});
