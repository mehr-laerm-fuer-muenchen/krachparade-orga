// Checks before the setup of a self-hosted app (spec 041). Pure functions:
// the messages name the setting, never its value.

/** The variables of the process, see einstellungen.beispiel.env. */
export type SetupEnv = Record<string, string | undefined>;

/** What is wrong with the settings, one sentence each; empty if all is fine. */
export function settingsProblems(env: SetupEnv): string[] {
  const value = (name: string) => env[name]?.trim() ?? "";
  const problems: string[] = [];
  const mode = value("APP_ENV");
  if (mode !== "preview" && mode !== "production") {
    problems.push("APP_ENV muss preview (Ausprobieren) oder production (richtig benutzen) sein.");
  }
  if (!value("DATABASE_URL")) {
    problems.push("DATABASE_URL fehlt. Die Adresse steht bei Neon unter „Connect“.");
  } else if (!/^postgres(ql)?:\/\/[^\s'"]+$/.test(value("DATABASE_URL"))) {
    problems.push("DATABASE_URL muss mit postgresql:// beginnen, ohne Anführungszeichen und ohne „psql“ davor.");
  }
  if (value("AUTH_SECRET").length < 32) {
    problems.push("AUTH_SECRET fehlt oder ist zu kurz. Erzeugen mit: openssl rand -base64 33");
  }
  if (mode === "production") {
    if (!value("ADMIN_EMAILS").includes("@")) {
      problems.push("ADMIN_EMAILS fehlt. Ohne diese Adresse kommt niemand in die App.");
    }
    if (!value("AUTH_GOOGLE_ID") || !value("AUTH_GOOGLE_SECRET")) {
      problems.push("AUTH_GOOGLE_ID oder AUTH_GOOGLE_SECRET fehlt. Ohne sie klappt der Google-Login nicht.");
    }
  }
  if (mode === "preview" && value("ENABLE_DEV_LOGIN") !== "1") {
    problems.push("ENABLE_DEV_LOGIN=1 fehlt. Ohne diese Zeile kommst du beim Ausprobieren nicht hinein.");
  }
  return problems;
}

/**
 * Test data and real data never share a database: why this one does not fit
 * the mode, or null. `testMembers` are the made-up @example.org people.
 */
export function databaseProblem(
  mode: "preview" | "production",
  members: { testMembers: number; realMembers: number }
): string | null {
  if (mode === "preview" && members.realMembers > 0) {
    return "In dieser Datenbank stehen echte Mitglieder. Zum Ausprobieren bitte eine eigene, leere Datenbank nehmen.";
  }
  if (mode === "production" && members.testMembers > 0) {
    return "In dieser Datenbank stehen Testdaten. Zum richtigen Benutzen bitte eine neue, leere Datenbank nehmen.";
  }
  return null;
}
