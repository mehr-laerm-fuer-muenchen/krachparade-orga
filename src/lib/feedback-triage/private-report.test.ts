import { describe, expect, it } from "vitest";
import {
  AGENT_TEXT_MAX,
  ISSUE_MAX,
  SECRET_NOTE,
  previewTitle,
  readAgentResult,
  renderErrorReport,
  renderPreview,
  type ErrorReport,
} from "./private-report";

// 23:30 UTC is already the next day in Berlin.
const NOW = new Date("2026-12-25T23:30:00.000Z");
const RUN_URL = "https://github.com/example/app/actions/runs/12345678901";

function report(overrides: Partial<ErrorReport> = {}): string {
  return renderErrorReport({
    now: NOW,
    runUrl: RUN_URL,
    reasons: "Veröffentlichen: meldungen: Kurz-ID aaaaaaaa fehlt\n",
    stop: null,
    agentResult: null,
    agentStderr: null,
    ...overrides,
  });
}

describe("renderErrorReport", () => {
  it("without AGENT_STOPP.md: date, unmasked link to the run and reason only", () => {
    const text = report();
    expect(text).toContain("26.12.2026");
    expect(text).toContain(`(${RUN_URL})`);
    expect(text).toContain("Kurz-ID aaaaaaaa fehlt");
    expect(text).not.toContain("AGENT_STOPP.md");
    expect(text).not.toContain("des Agenten");
  });

  it("with AGENT_STOPP.md, result line and error output", () => {
    const text = report({
      stop: "Die Eingabe ist kaputt.",
      agentResult: { art: "success", text: "Ich habe aufgehört." },
      agentStderr: "Warnung: ausgedacht",
    });
    expect(text).toContain("## AGENT_STOPP.md");
    expect(text).toContain("Die Eingabe ist kaputt.");
    expect(text).toContain("Art: success\nIch habe aufgehört.");
    expect(text).toContain("Warnung: ausgedacht");
  });

  it("says so when no reason was stored", () => {
    expect(report({ reasons: null })).toContain("Kein Grund hinterlegt");
  });

  it("masks phone numbers, e-mail addresses and mentions in every part", () => {
    const outside = "Ruf +49 000 1234567 an, mail an kim@example.org, frag @kim";
    const text = report({
      reasons: outside,
      stop: outside,
      agentResult: { art: "success", text: outside },
      agentStderr: outside,
    });
    expect(text).not.toContain("1234567 an");
    expect(text).not.toContain("example.org");
    expect(text).not.toContain("@kim");
    expect(text.match(/＠kim/g)).toHaveLength(4);
  });

  it("drops only the part with a secret pattern", () => {
    const text = report({
      reasons: "Erster Grund\npostgres://ausgedacht\nDritter Grund",
      stop: "sk-ant-ausgedacht",
      agentStderr: "harmlos",
    });
    expect(text.split(SECRET_NOTE)).toHaveLength(3);
    expect(text).not.toContain("ausgedacht");
    expect(text).toContain("Erster Grund");
    expect(text).toContain("Dritter Grund");
    expect(text).toContain("harmlos");
  });

  it("checks for secrets before shortening", () => {
    const text = report({ agentStderr: `ghp_ausgedacht${"x".repeat(AGENT_TEXT_MAX)}` });
    expect(text).toContain(SECRET_NOTE);
    expect(text).not.toContain("xxx");
  });

  it("keeps the start of the result and the end of the error output", () => {
    const long = `ANFANG${"x".repeat(1000)}ENDE`;
    const result = report({ agentResult: { art: "success", text: long } });
    expect(result).toContain("ANFANG");
    expect(result).not.toContain("ENDE");
    const stderr = report({ agentStderr: long });
    expect(stderr).toContain(`\n${"x".repeat(AGENT_TEXT_MAX - 4)}ENDE\n`);
    expect(stderr).not.toContain("ANFANG");
  });

  it("stays below the issue limit", () => {
    const long = "wort ".repeat(20_000);
    const text = report({ reasons: long, stop: long, agentStderr: long });
    expect(text).toContain("… (gekürzt)");
    expect(text.length).toBeLessThan(ISSUE_MAX);
  });

  it("a code fence in the text does not end the block", () => {
    expect(report({ stop: "```\n# Titel" })).toContain("````text\n```\n# Titel\n````");
  });
});

describe("readAgentResult", () => {
  it("takes only the last result line", () => {
    const protocol = [
      JSON.stringify({ type: "user", message: "Meldungstext" }),
      JSON.stringify({ type: "result", subtype: "success", result: "alt" }),
      JSON.stringify({ type: "result", subtype: "error_max_turns", errors: ["Limit erreicht"] }),
      "kaputte Zeile",
      "",
    ].join("\n");
    expect(readAgentResult(protocol)).toEqual({ art: "error_max_turns", text: "Limit erreicht" });
  });

  it("returns null without a result line", () => {
    expect(readAgentResult('{"type":"system"}\nnull\n')).toBeNull();
    expect(readAgentResult("")).toBeNull();
  });
});

describe("renderPreview", () => {
  it("title has the day in Berlin", () => {
    expect(previewTitle(NOW)).toBe("Feedback-Triage: Vorschau 26.12.2026");
  });

  it("puts the daily report first and masks", () => {
    const text = renderPreview(
      [
        { name: "entwurf-export.md", text: "# Entwurf: export" },
        { name: "tages-issue.md", text: "# Feedback-Triage, Kontakt kim@example.org" },
      ],
      RUN_URL
    );
    expect(text).toContain(RUN_URL);
    expect(text).toContain("Texte: 2");
    expect(text.indexOf("# Feedback-Triage")).toBeLessThan(text.indexOf("# Entwurf: export"));
    expect(text).not.toContain("example.org");
  });

  it("drops only the file with a secret pattern", () => {
    const text = renderPreview(
      [
        { name: "a.md", text: "github_pat_ausgedacht" },
        { name: "b.md", text: "bleibt" },
      ],
      RUN_URL
    );
    expect(text).toContain(SECRET_NOTE);
    expect(text).not.toContain("ausgedacht");
    expect(text).toContain("bleibt");
  });

  it("is cut to the issue limit", () => {
    const text = renderPreview([{ name: "tages-issue.md", text: "wort ".repeat(20_000) }], RUN_URL);
    expect(text.length).toBeLessThanOrEqual(ISSUE_MAX);
    expect(text).toContain("… (gekürzt)");
  });

  it("says so without anything new", () => {
    expect(renderPreview([], RUN_URL)).toContain("Keine neuen Meldungen.");
  });
});
