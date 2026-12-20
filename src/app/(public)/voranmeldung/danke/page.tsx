import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { z } from "zod";
import { ContactLine } from "@/components/collectives/contact-line";
import { PageTitle } from "@/components/placeholder";
import { getBranding } from "@/db/branding";
import { getRecentPreregistrationSummary } from "@/db/collectives";
import { THANKS_VISIBLE_MINUTES } from "@/lib/collectives/limits";
import { attendanceRequired } from "@/lib/collectives/preregistration-mail";

export async function generateMetadata(): Promise<Metadata> {
  return { title: { absolute: `Danke – Voranmeldung ${(await getBranding()).event.name}` } };
}

/**
 * After sending (spec 037): only the collective name, never contact details,
 * and only shortly after sending.
 */
export default function PreregistrationThanksPage({ searchParams }: PageProps<"/voranmeldung/danke">) {
  return (
    <div className="flex flex-col gap-4">
      <PageTitle>Danke, eure Voranmeldung ist da!</PageTitle>
      <Suspense fallback={null}>
        <CollectiveName searchParams={searchParams} />
      </Suspense>
      <div className="flex flex-col gap-2 rounded-md border border-line bg-surface p-4">
        <p>
          Ihr bekommt gleich eine Bestätigung per E-Mail an die angegebene Adresse – mit der Einladung zu unserem
          Vortreffen. Schaut auch im Spam-Ordner nach.
        </p>
        <p>
          <Suspense fallback={null}>
            <AttendanceRequired />
          </Suspense>
        </p>
        <p>
          Die Voranmeldung ist <strong>unverbindlich</strong>. Die verbindliche Anmeldung mit allen Angaben zu eurem
          Wagen folgt später.
        </p>
        <Suspense fallback={null}>
          <ContactLine />
        </Suspense>
      </div>
    </div>
  );
}

async function AttendanceRequired() {
  return <strong>{attendanceRequired((await getBranding()).event)}</strong>;
}

async function CollectiveName({ searchParams }: Pick<PageProps<"/voranmeldung/danke">, "searchParams">) {
  await connection();
  const { id } = await searchParams;
  const parsed = z.uuid().safeParse(id);
  if (!parsed.success) return null;
  const preregistration = await getRecentPreregistrationSummary(parsed.data, THANKS_VISIBLE_MINUTES);
  if (!preregistration) return null;
  return (
    <section aria-label="Voranmeldung" className="rounded-md border border-line bg-surface p-4">
      <h2 className="text-lg font-semibold">{preregistration.collectiveName}</h2>
    </section>
  );
}
