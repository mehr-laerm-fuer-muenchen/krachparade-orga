// Spec 022: calls the GitHub CLI without a shell (execFile). The token comes
// from GH_TOKEN (read by `gh` itself). Texts always go in via --body-file.
//
// Spec 046: the workflow log is public. `fail` prints only a general reason;
// the exact reasons go to triage-out/fehler.txt for the private error issue.

import { execFile } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);

export const OUT_DIR = "triage-out";
export const ERROR_FILE = "fehler.txt";

/** The message holds output of `gh`: only for fehler.txt, never for the log. */
export class GhError extends Error {
  constructor(command: string, detail: string) {
    super(`gh ${command} fehlgeschlagen${detail ? `: ${detail}` : ""}`);
    this.name = "GhError";
  }
}

/** Runs `gh <args>` and returns stdout. Errors name only the subcommand. */
export async function gh(args: string[]): Promise<string> {
  try {
    const { stdout } = await run("gh", args, { maxBuffer: 50 * 1024 * 1024, env: process.env });
    return stdout;
  } catch (error) {
    const stderr = (error as { stderr?: unknown }).stderr;
    const detail = typeof stderr === "string" ? stderr.trim().split("\n")[0]?.slice(0, 200) ?? "" : "";
    throw new GhError(args.slice(0, 2).join(" "), detail);
  }
}

export async function ghJson<T>(args: string[]): Promise<T> {
  return JSON.parse(await gh(args)) as T;
}

let bodyDir: string | null = null;
let bodyCount = 0;

/** Writes a text to a temporary file for `--body-file`. */
export async function bodyFile(text: string): Promise<string> {
  bodyDir ??= await mkdtemp(join(tmpdir(), "triage-"));
  bodyCount += 1;
  const file = join(bodyDir, `body-${bodyCount}.md`);
  await writeFile(file, text);
  return file;
}

export type Label = { name: string; color: string; description: string };

/** Creates the labels that do not exist yet. */
export async function ensureLabels(labels: Label[]): Promise<void> {
  const existing = await ghJson<{ name: string }[]>(["label", "list", "--limit", "500", "--json", "name"]);
  const names = new Set(existing.map((label) => label.name));
  for (const label of labels) {
    if (names.has(label.name)) continue;
    await gh(["label", "create", label.name, "--color", label.color, "--description", label.description]);
  }
}

/** General reason and exact details for any error caught at the top level. */
export function describeError(error: unknown): { reason: string; details: string[] } {
  if (error instanceof GhError) return { reason: "Aufruf von GitHub fehlgeschlagen.", details: [error.message] };
  const name = error instanceof Error ? error.name : "unbekannt";
  return { reason: "Unerwarteter Fehler.", details: [`Unerwarteter Fehler (${name}).`] };
}

/**
 * Stops the script. `message` is public: no feedback texts, titles or keys.
 * `details` go only to triage-out/fehler.txt.
 */
export function fail(message: string, details: string[] = [message]): never {
  try {
    mkdirSync(OUT_DIR, { recursive: true });
    writeFileSync(join(OUT_DIR, ERROR_FILE), details.join("\n") + "\n");
  } catch {
    // The run is red either way; only the private issue lacks the details.
  }
  console.error(`Abbruch: ${message}`);
  process.exit(1);
}

const TARGET_REPO = "mehr-laerm-fuer-muenchen/krachparade-feedback";

/**
 * Call before anything is written to GitHub. Without GH_REPO, gh would write
 * to the repo of the current folder, which is public.
 */
export function requireTargetRepo(): void {
  if (process.env.GH_REPO !== TARGET_REPO) fail("GH_REPO ist nicht das private Ziel-Repo. Nichts veröffentlicht.");
}
