import { Suspense } from "react";
import { OrgName } from "@/components/branding";
import { LegalLinks } from "@/components/legal-links";
import { Logo } from "@/components/logo";
import { getBranding } from "@/db/branding";
import { getPublicEdition } from "@/db/editions";

/**
 * Frame of the public pages without login (spec 031): forest header with
 * logo, no navigation, no member, no bell or feedback button.
 */
export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="border-b-[3px] border-accent bg-header-bg pt-[env(safe-area-inset-top)] text-header-text">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-[max(1rem,env(safe-area-inset-left))] py-2 desk:px-6">
          <Logo />
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-base font-semibold">
              <Suspense fallback={"\u00a0"}>
                <PublicTitle />
              </Suspense>
            </span>
            <span className="truncate text-xs text-header-muted">
              <OrgName />
            </span>
          </span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-6 pb-10 desk:px-6">{children}</main>
      <footer className="mx-auto w-full max-w-3xl px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] desk:px-6">
        <LegalLinks />
      </footer>
    </>
  );
}

async function PublicTitle() {
  const { event } = await getBranding();
  let name = event.name;
  try {
    name = (await getPublicEdition())?.name ?? name;
  } catch {
    // Without the database the name of the event is enough for the header.
  }
  return `${name} · Anmeldung`;
}
