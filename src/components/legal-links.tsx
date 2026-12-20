import Link from "next/link";
import { Suspense } from "react";
import { getBranding } from "@/db/branding";

const LINK = "flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4";

/** Privacy policy and legal notice, on every page without login (spec 043). */
export function LegalLinks() {
  return (
    <nav aria-label="Rechtliches" className="flex flex-wrap gap-x-6">
      <Link href="/datenschutz" className={LINK}>
        Datenschutzerklärung
      </Link>
      <Suspense fallback={null}>
        <Imprint />
      </Suspense>
    </nav>
  );
}

/** Set by admins (spec 042); without an address there is no link. */
async function Imprint() {
  const { imprintUrl } = await getBranding();
  if (!imprintUrl) return null;
  return (
    <a href={imprintUrl} target="_blank" rel="noreferrer" className={LINK}>
      Impressum
    </a>
  );
}
