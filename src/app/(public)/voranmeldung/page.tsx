import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { PreregistrationForm } from "@/components/collectives/preregistration-form";
import { PageTitle } from "@/components/placeholder";
import { getCurrentEdition } from "@/db/editions";
import { newFormToken } from "@/lib/collectives/form-token";
import { ORGA_EMAIL } from "@/lib/collectives/options";
import { retentionEnd } from "@/lib/collectives/retention";
import { turnstileEnvFromProcess, turnstileMode } from "@/lib/collectives/turnstile";
import { registrationState } from "@/lib/collectives/window";
import { formatGermanDate, todayInBerlin } from "@/lib/dday";

export const metadata: Metadata = {
  title: "Voranmeldung Krachparade 2027",
};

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
  const edition = await getCurrentEdition();
  const today = todayInBerlin(new Date());
  const state = edition
    ? registrationState(
        { opensOn: edition.preregistrationOpensOn, closesOn: edition.preregistrationClosesOn },
        today
      )
    : "not_configured";

  if (!edition || state !== "open") {
    return (
      <Notice title="Voranmeldung Krachparade">
        {state === "upcoming" && edition?.preregistrationOpensOn
          ? `Die Voranmeldung öffnet am ${formatGermanDate(edition.preregistrationOpensOn)}.`
          : `Die Voranmeldung ist geschlossen. Fragen? Schreibt uns an ${ORGA_EMAIL}.`}
      </Notice>
    );
  }

  const turnstile = turnstileMode(turnstileEnvFromProcess());
  if (turnstile.mode === "misconfigured") {
    // Production without Turnstile keys: the action would refuse every
    // preregistration, so say so right away.
    return (
      <Notice title="Voranmeldung Krachparade">
        {`Die Voranmeldung ist gerade technisch nicht erreichbar. Bitte versucht es später noch einmal oder schreibt uns an ${ORGA_EMAIL}.`}
      </Notice>
    );
  }
  // Signed start time (minimum fill time), checked by the action.
  const formToken = newFormToken();

  const dDay = formatGermanDate(edition.dDay);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <PageTitle>Voranmeldung Krachparade {dDay}</PageTitle>
        {edition.preregistrationClosesOn ? (
          <p className="text-sm text-muted">
            Voranmeldung offen bis {formatGermanDate(edition.preregistrationClosesOn)}.
          </p>
        ) : null}
      </div>
      <div className="flex flex-col gap-3 rounded-md border border-line bg-surface p-4 desk:p-6">
        <p>Hallo Lärmgemeinschaft,</p>
        <p>
          ihr wollt bei der Krachparade am {dDay} dabei sein? Meldet euch hier kurz und <strong>unverbindlich</strong>{" "}
          vorab an – wir brauchen nur den Namen eures Kollektivs und eine Ansprechperson.
        </p>
        <p>
          Danach bekommt ihr eine Bestätigung per E-Mail mit einer Einladung zu unserem Kennenlern- und
          Location-Treffen. Die verbindliche Anmeldung mit allen Angaben zu eurem Wagen folgt später.
        </p>
      </div>
      <PreregistrationForm
        retentionEndLabel={formatGermanDate(retentionEnd(edition.dDay))}
        formToken={formToken}
        turnstileSiteKey={turnstile.mode === "on" ? turnstile.siteKey : null}
      />
    </div>
  );
}
