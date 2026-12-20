import { describe, expect, it } from "vitest";
import { databaseProblem, settingsProblems } from "./pruefen";

const PREVIEW = {
  APP_ENV: "preview",
  DATABASE_URL: "postgresql://user:geheim@db.example.org/main?sslmode=require",
  AUTH_SECRET: "x".repeat(44),
  ENABLE_DEV_LOGIN: "1",
};
const PRODUCTION = {
  ...PREVIEW,
  APP_ENV: "production",
  ENABLE_DEV_LOGIN: "",
  ADMIN_EMAILS: "admin@example.org",
  AUTH_GOOGLE_ID: "id",
  AUTH_GOOGLE_SECRET: "secret",
};

describe("settingsProblems", () => {
  it("accepts complete settings", () => {
    expect(settingsProblems(PREVIEW)).toEqual([]);
    expect(settingsProblems(PRODUCTION)).toEqual([]);
  });

  it("names everything missing in the empty template", () => {
    const problems = settingsProblems({ APP_ENV: "preview", DATABASE_URL: "", AUTH_SECRET: "", ENABLE_DEV_LOGIN: "1" });
    expect(problems).toHaveLength(2);
    expect(problems.join()).toMatch(/DATABASE_URL.*AUTH_SECRET/);
  });

  it("requires Google and an admin in production, the dev login in preview", () => {
    expect(settingsProblems({ ...PRODUCTION, ADMIN_EMAILS: "", AUTH_GOOGLE_SECRET: " " })).toHaveLength(2);
    expect(settingsProblems({ ...PREVIEW, ENABLE_DEV_LOGIN: undefined })).toHaveLength(1);
  });

  it("refuses an unknown mode and a copied psql command, without showing the value", () => {
    expect(settingsProblems({ ...PREVIEW, APP_ENV: "test" })[0]).toContain("APP_ENV");
    const [problem] = settingsProblems({ ...PREVIEW, DATABASE_URL: `psql '${PREVIEW.DATABASE_URL}'` });
    expect(problem).toContain("DATABASE_URL");
    expect(problem).not.toContain("geheim");
  });
});

describe("databaseProblem", () => {
  it("keeps test data and real data apart", () => {
    expect(databaseProblem("preview", { testMembers: 9, realMembers: 1 })).toContain("echte Mitglieder");
    expect(databaseProblem("production", { testMembers: 9, realMembers: 0 })).toContain("Testdaten");
  });

  it("accepts an empty or matching database", () => {
    expect(databaseProblem("preview", { testMembers: 0, realMembers: 0 })).toBeNull();
    expect(databaseProblem("preview", { testMembers: 9, realMembers: 0 })).toBeNull();
    expect(databaseProblem("production", { testMembers: 0, realMembers: 4 })).toBeNull();
  });
});
