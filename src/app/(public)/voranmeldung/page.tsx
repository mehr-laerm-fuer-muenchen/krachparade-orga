import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { PreregistrationForm } from "@/components/collectives/preregistration-form";
import { PageTitle } from "@/components/placeholder";
import { getBranding } from "@/db/branding";
import { getPublicEdition } from "@/db/editions";
import { eventAt, formsReady, senderOf } from "@/lib/branding";
import { newFormToken } from "@/lib/collectives/form-token";
import { attendanceRequired, publicEventLabel } from "@/lib/collectives/preregistration-mail";
import { retentionEnd } from "@/lib/collectives/retention";
import { turnstileEnvFromProcess, turnstileMode } from "@/lib/collectives/turnstile";
import { registrationState } from "@/lib/collectives/window";
import { formatGermanDate, todayInBerlin } from "@/lib/dday";

export async function generateMetadata(): Promise<Metadata> {
  return { title: { absolute: `Voranmeldung ${(await getBranding()).event.name}` } };
}

/** Public preregistration form of the collectives, no login (spec 037). */
export default function PreregistrationPage() {
  return (
    <Suspense fallback={<p className="text-muted">Lade Voranmeldung …</p>}>
      <Preregistration />
    </Suspense>
  );
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <PageTitle>{title}</PageTitle>
      <p className="rounded-md border border-line bg-surface px-4 py-3">{children}</p>
    </div>
  );
}

async function Preregistration() {
  await connection();
  const branding = await getBranding();
  const title = `Voranmeldung ${branding.event.name}`;
  const edition = await getPublicEdition();
  const today = todayInBerlin(new Date());
  const state = edition
    ? registrationState(
        { opensOn: edition.preregistrationOpensOn, closesOn: edition.preregistrationClosesOn },
        today
      )
    : "not_configured";

  // Spec 042: without a contact address and an own privacy text the form stays closed.
  if (!edition || state !== "open" || !formsReady(branding)) {
    return (
      <Notice title={title}>
        {formsReady(branding) && state === "upcoming" && edition?.preregistrationOpensOn
          ? `Die Voranmeldung öffnet am ${formatGermanDate(edition.preregistrationOpensOn)}.`
          : `Die Voranmeldung ist geschlossen.${branding.contactEmail ? ` Fragen? Schreibt uns an ${branding.contactEmail}.` : ""}`}
      </Notice>
    );
  }

  const turnstile = turnstileMode(turnstileEnvFromProcess());
  if (turnstile.mode === "misconfigured") {
    // Production without Turnstile keys: the action would refuse every
    // preregistration, so say so right away.
    return (
      <Notice title={title}>
        {`Die Voranmeldung ist gerade technisch nicht erreichbar. Bitte versucht es später noch einmal oder schreibt uns an ${branding.contactEmail}.`}
      </Notice>
    );
  }
  // Signed start time (minimum fill time), checked by the action.
  const formToken = newFormToken();

  const dDay = formatGermanDate(edition.dDay);
  const meeting = publicEventLabel(edition.preregistrationEventDate, edition.preregistrationEventTime);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <PageTitle>{title} {dDay}</PageTitle>
        {edition.preregistrationClosesOn ? (
          <p className="text-sm text-muted">
            Voranmeldung offen bis {formatGermanDate(edition.preregistrationClosesOn)}.
          </p>
        ) : null}
      </div>
      <div className="flex flex-col gap-3 rounded-md border border-line bg-surface p-4 desk:p-6">
        <p>Hallo Lärmgemeinschaft,</p>
        <p>
          ihr wollt {eventAt(branding.event)} am {dDay} dabei sein? Meldet euch hier kurz und <strong>unverbindlich</strong>{" "}
          vorab an – wir brauchen nur den Namen eures Kollektivs und eine Ansprechperson.
        </p>
        <p>
          Danach bekommt ihr eine Bestätigung per E-Mail mit einer Einladung zu unserem{" "}
          <strong>verbindlichen</strong> Vortreffen. {attendanceRequired(branding.event)} Die verbindliche
          Anmeldung mit allen Angaben zu eurem Wagen folgt später.
        </p>
      </div>
      {meeting ? (
        <section
          aria-labelledby="vortreffen"
          className="flex flex-col gap-1 rounded-md border border-line bg-surface p-4 desk:p-6"
        >
          <h2 id="vortreffen" className="text-lg font-semibold">
            Vortreffen
          </h2>
          <p className="text-lg">{meeting}</p>
          <p>{attendanceRequired(branding.event)}</p>
        </section>
      ) : null}
      <PreregistrationForm
        retentionEndLabel={formatGermanDate(retentionEnd(edition.dDay))}
        formToken={formToken}
        sender={senderOf(branding)}
        dDayLabel={dDay}
        turnstileSiteKey={turnstile.mode === "on" ? turnstile.siteKey : null}
      />
    </div>
  );
}
