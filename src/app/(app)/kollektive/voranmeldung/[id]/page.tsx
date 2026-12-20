import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { z } from "zod";
import { BackLink } from "@/components/back-link";
import { DeletePreregistration, PreregistrationReview } from "@/components/collectives/preregistration-review";
import { ResendConfirmation } from "@/components/collectives/resend-confirmation";
import { PreregistrationStatusPill } from "@/components/collectives/status-pill";
import { getCurrentMember } from "@/components/current-member";
import { PageTitle } from "@/components/placeholder";
import { getPreregistration } from "@/db/collectives";
import { getCurrentEdition } from "@/db/editions";
import { formatGermanDateTime } from "@/lib/date-time";

export const metadata: Metadata = {
  title: "Voranmeldung – Krachparade Orga",
};

// The id is only known at request time (as on /kollektive/[id]).
export const instant = false;

/** One preregistration (spec 037), signed-in members only. */
export default function PreregistrationDetailPage({ params }: PageProps<"/kollektive/voranmeldung/[id]">) {
  return (
    <div className="flex flex-col gap-4">
      <BackLink href="/kollektive">Kollektive</BackLink>
      <Suspense fallback={<p className="text-muted">Lade Voranmeldung …</p>}>
        <Detail params={params} />
      </Suspense>
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-sm text-muted desk:text-base">{label}</dt>
      <dd className="break-words">{children}</dd>
    </>
  );
}

async function Detail({ params }: Pick<PageProps<"/kollektive/voranmeldung/[id]">, "params">) {
  const { id } = await params;
  const parsed = z.uuid().safeParse(id);
  if (!parsed.success) notFound();
  const [viewer, edition] = await Promise.all([getCurrentMember(), getCurrentEdition()]);
  if (!edition) notFound();
  const entry = await getPreregistration(edition.id, parsed.data);
  if (!entry) notFound();

  return (
    <>
      <div className="flex flex-col gap-2">
        <PageTitle>{entry.collectiveName}</PageTitle>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-muted">
          <PreregistrationStatusPill status={entry.status} />
          <span>Voranmeldung eingegangen {formatGermanDateTime(entry.createdAt)}</span>
        </p>
        <p className="text-muted" data-testid="bestaetigung">
          Bestätigungs-Mail mit Location-Einladung:{" "}
          {entry.confirmationSentAt ? (
            `verschickt am ${formatGermanDateTime(entry.confirmationSentAt)}`
          ) : (
            <span className="font-medium text-status-late">nicht verschickt</span>
          )}
        </p>
        <ResendConfirmation id={entry.id} kind="preregistration" sent={entry.confirmationSentAt !== null} />
      </div>

      <PreregistrationReview id={entry.id} status={entry.status} note={entry.internalNote ?? ""} />

      <section className="flex flex-col gap-2 rounded-md border border-line bg-surface p-4">
        <h2 className="text-lg font-semibold">Hauptansprechperson</h2>
        <dl className="grid gap-x-4 gap-y-2 desk:grid-cols-[14rem_1fr]">
          <Row label="Name">
            {entry.contactFirstName} {entry.contactLastName}
          </Row>
          <Row label="E-Mail">
            <a href={`mailto:${entry.contactEmail}`} className="text-primary underline underline-offset-4">
              {entry.contactEmail}
            </a>
          </Row>
          <Row label="Handynummer">
            <a
              href={`tel:${entry.contactPhone.replace(/[^\d+]/g, "")}`}
              className="text-primary underline underline-offset-4"
            >
              {entry.contactPhone}
            </a>
          </Row>
        </dl>
      </section>

      {viewer.isAdmin ? <DeletePreregistration id={entry.id} name={entry.collectiveName} /> : null}
    </>
  );
}
