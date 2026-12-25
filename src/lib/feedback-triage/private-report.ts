// Spec 046: texts for the error and preview issues in the private feedback
// repo. Every text from outside is checked for secret patterns on its own
// (one hit drops only that part), then masked, and only then shortened: a cut
// first could split a secret or a phone number so that it is not recognized.

import { formatGermanDate, todayInBerlin } from "../dday";
import { maskSensitive, neutralizeMentions } from "./sanitize";
import { findSecretPatterns } from "./secrets";

export const ISSUE_MAX = 60_000;
export const AGENT_TEXT_MAX = 500;
export const REASON_MAX = 10_000;
export const STOP_MAX = 5_000;

export const SECRET_NOTE = "Text enthielt ein Geheimnis-Muster und wurde weggelassen";
const CUT_NOTE = "… (gekürzt)";
const MAIN_PREVIEW = "tages-issue.md";

export const ERROR_TITLE = "Feedback-Triage: Fehler";

export function previewTitle(now: Date): string {
  return `Feedback-Triage: Vorschau ${formatGermanDate(todayInBerlin(now))}`;
}

function clean(text: string): string {
  if (findSecretPatterns(text).length > 0) return SECRET_NOTE;
  return neutralizeMentions(maskSensitive(text.replace(/\r\n?/g, "\n"))).trim();
}

/** Shortens to at most `max` characters, note included. */
function cutEnd(text: string, max: number): string {
  if (text.length <= max) return text;
  const note = `\n\n${CUT_NOTE}`;
  return text.slice(0, max - note.length).trimEnd() + note;
}

/** Code block whose fence is longer than any run of backticks in the text. */
function codeBlock(text: string): string {
  const longest = Math.max(2, ...[...text.matchAll(/`+/g)].map((match) => match[0].length));
  const fence = "`".repeat(longest + 1);
  return `${fence}text\n${text}\n${fence}`;
}

export type AgentResult = { art: string; text: string };

/** The last result line of the agent's log (stream-json); nothing else is used. */
export function readAgentResult(protocol: string): AgentResult | null {
  for (const line of protocol.split("\n").reverse()) {
    let data: unknown;
    try {
      data = JSON.parse(line);
    } catch {
      continue;
    }
    if (typeof data !== "object" || data === null) continue;
    const { type, subtype, result, errors } = data as Record<string, unknown>;
    if (type !== "result") continue;
    const text =
      typeof result === "string"
        ? result
        : Array.isArray(errors)
          ? errors.filter((item) => typeof item === "string").join("\n")
          : "";
    return { art: typeof subtype === "string" ? subtype : "unbekannt", text };
  }
  return null;
}

export type ErrorReport = {
  now: Date;
  /** Built by the workflow, not masked: the run number looks like a phone number. */
  runUrl: string;
  /** fehler.txt, one reason per line. */
  reasons: string | null;
  /** AGENT_STOPP.md */
  stop: string | null;
  agentResult: AgentResult | null;
  /** Error output of the agent; only the end is used. */
  agentStderr: string | null;
};

/** Body of the error issue, or of a comment in an open one. */
export function renderErrorReport(report: ErrorReport): string {
  const parts = [`**${formatGermanDate(todayInBerlin(report.now))}** · [Lauf ansehen](${report.runUrl})`];

  // Line by line, so that a secret in one reason does not hide the others.
  const reasons = (report.reasons ?? "")
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map(clean)
    .join("\n");
  parts.push("## Grund", reasons === "" ? "Kein Grund hinterlegt, siehe Lauf." : codeBlock(cutEnd(reasons, REASON_MAX)));

  const stop = clean(report.stop ?? "");
  if (stop !== "") parts.push("## AGENT_STOPP.md", codeBlock(cutEnd(stop, STOP_MAX)));

  if (report.agentResult) {
    const text = clean(report.agentResult.text).slice(0, AGENT_TEXT_MAX);
    parts.push("## Ergebnis des Agenten", codeBlock(`Art: ${clean(report.agentResult.art).slice(0, 50)}\n${text}`.trimEnd()));
  }

  const stderr = clean(report.agentStderr ?? "").slice(-AGENT_TEXT_MAX);
  if (stderr !== "") parts.push("## Fehlerausgabe des Agenten (Ende)", codeBlock(stderr));

  return parts.join("\n\n") + "\n";
}

export type PreviewFile = { name: string; text: string };

/** Body of the preview issue: daily report first, then the others by name. */
export function renderPreview(files: PreviewFile[], runUrl: string, max = ISSUE_MAX): string {
  const head = `Trockenlauf, nichts angelegt und nichts geschlossen · [Lauf ansehen](${runUrl})`;
  if (files.length === 0) return `${head}\n\nKeine neuen Meldungen.\n`;
  const sorted = [...files].sort(
    (a, b) => Number(b.name === MAIN_PREVIEW) - Number(a.name === MAIN_PREVIEW) || a.name.localeCompare(b.name)
  );
  const body = [`${head} · Texte: ${files.length}`, ...sorted.map((file) => clean(file.text))].join("\n\n---\n\n");
  return cutEnd(body, max - 1) + "\n";
}
