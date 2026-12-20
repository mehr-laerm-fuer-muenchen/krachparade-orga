import { connection } from "next/server";
import { Suspense } from "react";
import { getBranding } from "@/db/branding";

const BLANK = "\u00a0";

/** Name of the app (spec 042); while it loads the line stays empty. */
export function AppName() {
  return (
    <Suspense fallback={BLANK}>
      <AppNameText />
    </Suspense>
  );
}

async function AppNameText() {
  return (await getBranding()).appName;
}

/** Name of the collective that runs the app. */
export function OrgName() {
  return (
    <Suspense fallback={BLANK}>
      <OrgNameText />
    </Suspense>
  );
}

async function OrgNameText() {
  return (await getBranding()).orgName;
}

/**
 * Marks a page as rendered at request time: the title comes from the
 * database, which is not there while the image is built.
 */
export function RequestTime() {
  return (
    <Suspense fallback={null}>
      <Connection />
    </Suspense>
  );
}

async function Connection() {
  await connection();
  return null;
}
