// Spec 046: errors and previews as issues in the private feedback repo. The
// app repo is public, so its log only gets a general reason and numbers.
//
//   GH_TOKEN=… GH_REPO=… RUN_URL=… pnpm exec tsx scripts/feedback-triage/report-private.ts --fehler|--vorschau|--laeuft-wieder
//
// --fehler         creates the error issue, or comments in the open one. Reads
//                  fehler.txt, AGENT_STOPP.md, $PROTOKOLL and $AGENT_FEHLER.
// --vorschau       creates the preview issue from triage-out/vorschau/.
// --laeuft-wieder  closes open error issues.
//
// The workflow calls this only after the step "Ziel-Repo ist privat?" passed.
// Texts are built and checked in src/lib/feedback-triage/private-report.ts.

import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import {
  ERROR_TITLE,
  previewTitle,
  readAgentResult,
  renderErrorReport,
  renderPreview,
  type PreviewFile,
} from "../../src/lib/feedback-triage/private-report";
import { ERROR_FILE, OUT_DIR, bodyFile, describeError, ensureLabels, fail, gh, ghJson, type Label } from "./gh";

const ERROR_LABEL: Label = { name: "triage-fehler", color: "b60205", description: "Die Feedback-Triage ist fehlgeschlagen" };
const PREVIEW_LABEL: Label = { name: "triage-vorschau", color: "ededed", description: "Vorschau aus einem Trockenlauf der Triage" };

const mode = process.argv[2];

async function readIfThere(file: string | undefined): Promise<string | null> {
  return file && existsSync(file) ? readFile(file, "utf8") : null;
}

async function openErrorIssues(): Promise<number[]> {
  const issues = await ghJson<{ number: number }[]>([
    "issue", "list", "--label", ERROR_LABEL.name, "--state", "open", "--json", "number",
  ]);
  return issues.map((issue) => issue.number);
}

async function createIssue(title: string, body: string, label: Label): Promise<void> {
  await ensureLabels([label]);
  await gh(["issue", "create", "--title", title, "--body-file", await bodyFile(body), "--label", label.name]);
}

async function reportError(runUrl: string): Promise<void> {
  const protocol = await readIfThere(process.env.PROTOKOLL);
  const body = renderErrorReport({
    now: new Date(),
    runUrl,
    reasons: await readIfThere(join(OUT_DIR, ERROR_FILE)),
    stop: await readIfThere(join(OUT_DIR, "AGENT_STOPP.md")),
    agentResult: protocol === null ? null : readAgentResult(protocol),
    agentStderr: await readIfThere(process.env.AGENT_FEHLER),
  });
  const [open] = await openErrorIssues();
  if (open === undefined) await createIssue(ERROR_TITLE, body, ERROR_LABEL);
  else await gh(["issue", "comment", String(open), "--body-file", await bodyFile(body)]);
  console.log("Fehler im privaten Repo gemeldet.");
}

async function reportPreview(runUrl: string): Promise<void> {
  const dir = join(OUT_DIR, "vorschau");
  const names = existsSync(dir) ? (await readdir(dir)).filter((name) => name.endsWith(".md")) : [];
  const files: PreviewFile[] = await Promise.all(
    names.map(async (name) => ({ name, text: await readFile(join(dir, name), "utf8") }))
  );
  await createIssue(previewTitle(new Date()), renderPreview(files, runUrl), PREVIEW_LABEL);
  console.log(`Vorschau im privaten Repo angelegt, Texte: ${files.length}`);
}

async function closeErrors(): Promise<void> {
  const open = await openErrorIssues();
  for (const number of open) {
    await gh(["issue", "comment", String(number), "--body-file", await bodyFile("Läuft wieder.\n")]);
    await gh(["issue", "close", String(number), "--reason", "completed"]);
  }
  console.log(`Fehler-Issues geschlossen: ${open.length}`);
}

async function main() {
  const runUrl = process.env.RUN_URL;
  // Without GH_REPO, gh would write to the repo of this folder, which is public.
  if (!process.env.GH_TOKEN || !process.env.GH_REPO || !runUrl) fail("GH_TOKEN, GH_REPO oder RUN_URL fehlt.");
  if (mode === "--fehler") return reportError(runUrl);
  if (mode === "--vorschau") return reportPreview(runUrl);
  if (mode === "--laeuft-wieder") return closeErrors();
  fail("Aufruf mit --fehler, --vorschau oder --laeuft-wieder.");
}

main().catch((error: unknown) => {
  const { reason, details } = describeError(error);
  fail(`Privates Issue: ${reason}`, details.map((detail) => `Privates Issue: ${detail}`));
});
