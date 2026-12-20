import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { logout } from "@/actions/auth";
import { getCurrentMember } from "@/components/current-member";
import { EditionName } from "@/components/edition-name";
import { PageTitle } from "@/components/placeholder";
import { DDayForm, EditionNameForm, InviteForm, MemberActionButton } from "@/components/settings/forms";
import { BrandingForm } from "@/components/settings/branding-form";
import { ThemeSwitch } from "@/components/settings/theme-switch";
import { BugIcon } from "@/components/feedback-button";
import { getBranding } from "@/db/branding";
import { getCurrentEdition } from "@/db/editions";
import { countNewFeedback } from "@/db/feedback";
import { listMembers } from "@/db/members";
import type { Edition, Member } from "@/db/schema";
import { isAdminEmail, parseAdminEmails } from "@/lib/access";
import { eventDative, formsReady, type Branding, type EventWord } from "@/lib/branding";
import { DOCS_URL } from "@/lib/docs-url";
import { newFeedbackText } from "@/lib/feedback/count";

export const metadata: Metadata = {
  title: "Einstellungen",
};

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-6">
      {/* Spec 014: for everyone, on all screen widths. */}
      <Suspense fallback={<FeedbackLink text={" "} />}>
        <FeedbackEntry />
      </Suspense>
      <DocsLink />

      {/* "Mehr" on narrow screens: what the header holds on wide screens. */}
      <section aria-label="Mehr" className="flex flex-col gap-3 desk:hidden">
        {/* Spec 030: the bottom bar is full, so the Krachparade page sits here. */}
        <Link
          href="/krachparade"
          className="flex min-h-11 items-center justify-between rounded-md border border-line bg-surface px-4 text-base font-medium"
        >
          <span className="min-w-0 truncate">
            <EditionName /> – Ablauf &amp; Rollen
          </span>
          <span aria-hidden className="text-muted">
            ›
          </span>
        </Link>
        <Link
          href="/kollektive"
          className="flex min-h-11 items-center justify-between rounded-md border border-line bg-surface px-4 text-base font-medium"
        >
          Kollektive – Anmeldungen
          <span aria-hidden className="text-muted">
            ›
          </span>
        </Link>
        <Suspense fallback={<div className="min-h-11" />}>
          <SignedInAs />
        </Suspense>
      </section>

      <PageTitle>Einstellungen</PageTitle>
      {/* Spec 034: per device, for everyone. */}
      <section aria-labelledby="darstellung" className={SECTION}>
        <h2 id="darstellung" className="text-lg font-semibold">
          Darstellung
        </h2>
        <ThemeSwitch />
      </section>
      <Suspense fallback={<p className="text-muted">Lade Einstellungen …</p>}>
        <SettingsSections />
      </Suspense>
    </div>
  );
}

/** Number of new reports, shown to everyone (the number at the bug only to admins). */
async function FeedbackEntry() {
  await connection();
  let text: string;
  try {
    text = newFeedbackText(await countNewFeedback());
  } catch {
    text = "Meldungen ansehen";
  }
  return <FeedbackLink text={text} />;
}

function FeedbackLink({ text }: { text: string }) {
  return (
    <Link
      href="/feedback"
      className="flex min-h-11 items-center justify-between gap-3 rounded-md border border-line bg-surface px-4 py-2 text-base"
    >
      <span className="flex items-center gap-3">
        <BugIcon className="size-5 shrink-0 text-muted" />
        <span className="flex flex-col leading-tight">
          <span className="font-medium">Feedback zur App</span>
          <span className="text-sm text-muted">{text}</span>
        </span>
      </span>
      <span aria-hidden className="text-muted">
        ›
      </span>
    </Link>
  );
}

/** Public docs on GitHub Pages (spec 041). */
function DocsLink() {
  return (
    <a
      href={DOCS_URL}
      target="_blank"
      rel="noreferrer"
      className="flex min-h-11 items-center justify-between gap-3 rounded-md border border-line bg-surface px-4 py-2 text-base font-medium"
    >
      Doku: So funktioniert die App
      <span className="text-sm font-normal text-muted">
        neuer Tab <span aria-hidden>↗</span>
      </span>
    </a>
  );
}

async function SignedInAs() {
  const member = await getCurrentMember();
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 rounded-md border border-line bg-surface px-4">
      <p className="py-2">
        Angemeldet als <span className="font-medium">{member.name}</span>
      </p>
      <form action={logout}>
        <button
          type="submit"
          className="min-h-11 text-base font-medium text-primary underline underline-offset-4"
        >
          Abmelden
        </button>
      </form>
    </div>
  );
}

const SECTION = "flex flex-col gap-4 rounded-md border border-line bg-surface p-4";

/**
 * Edition and people (spec 003), plus a link to the working groups (spec
 * 005). Admin controls are only shown to admins; the server actions check the
 * rights again on every call.
 */
async function SettingsSections() {
  const viewer = await getCurrentMember();
  const [edition, people, branding] = await Promise.all([getCurrentEdition(), listMembers(), getBranding()]);
  return (
    <>
      <EditionSection edition={edition} event={branding.event} canEdit={viewer.isAdmin} />
      {viewer.isAdmin ? <BrandingSection branding={branding} /> : null}
      <PeopleSection people={people} viewerId={viewer.id} isAdmin={viewer.isAdmin} />
      <WorkingGroupsSection />
    </>
  );
}

/** Spec 042: only for admins; everyone sees the result anyway. */
function BrandingSection({ branding }: { branding: Branding }) {
  return (
    <section aria-labelledby="kollektiv" className={SECTION}>
      <h2 id="kollektiv" className="text-lg font-semibold">
        Euer Kollektiv
      </h2>
      {formsReady(branding) ? null : (
        <p className="rounded-md border border-status-warn px-4 py-3">
          Anmeldung und Voranmeldung bleiben geschlossen, bis hier eine Kontaktadresse und euer Datenschutztext stehen.
        </p>
      )}
      <BrandingForm branding={branding} />
      <p className="text-sm text-muted">
        Euer Logo: Betreibt ihr die App selbst, tauscht die Datei <code>public/mlfm-logo.png</code> aus.{" "}
        <a
          href={`${DOCS_URL}selbst-einrichten/betrieb#logo`}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-primary underline underline-offset-2"
        >
          So geht’s
        </a>
      </p>
    </section>
  );
}

function EditionSection({
  edition,
  event,
  canEdit,
}: {
  edition: Edition | undefined;
  event: EventWord;
  canEdit: boolean;
}) {
  return (
    <section aria-labelledby="ausgabe" className={SECTION}>
      <h2 id="ausgabe" className="text-lg font-semibold">
        Ausgabe
      </h2>
      {edition ? (
        <>
          <EditionNameForm name={edition.name} canEdit={canEdit} />
          <DDayForm dDay={edition.dDay} canEdit={canEdit} />
          <p className="text-muted">Ab R1 rechnen sich alle Meilensteine rückwärts ab {eventDative(event)} neu.</p>
        </>
      ) : (
        <p className="text-muted">Noch keine aktuelle Ausgabe angelegt.</p>
      )}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <button
          type="button"
          disabled
          className="min-h-11 rounded-md border border-line-strong px-4 font-medium text-muted opacity-60"
        >
          Vorlage für die nächste Ausgabe erzeugen
        </button>
        <span className="text-xs text-muted">ab R4</span>
      </div>
    </section>
  );
}

function PeopleSection({
  people,
  viewerId,
  isAdmin,
}: {
  people: readonly Member[];
  viewerId: string;
  isAdmin: boolean;
}) {
  // Only the result per person leaves the server, never the list itself.
  const adminEmails = isAdmin ? parseAdminEmails(process.env.ADMIN_EMAILS) : [];
  return (
    <section aria-labelledby="personen" className={SECTION}>
      <h2 id="personen" className="text-lg font-semibold">
        Personen
      </h2>
      <p className="text-muted">Login mit Google-Konto. Nur eingeladene Adressen kommen rein.</p>
      <ul aria-label="Personen" className="flex flex-col rounded-md border border-line">
        {people.map((person) => {
          const self = person.id === viewerId;
          const lockedByServer = isAdmin && isAdminEmail(person.email, adminEmails);
          return (
            <li
              key={person.id}
              aria-label={person.name}
              className="flex flex-col gap-2 border-b border-line px-4 py-3 last:border-b-0 desk:flex-row desk:items-start desk:justify-between"
            >
              <div className={`flex min-w-0 flex-col ${person.active ? "" : "text-muted opacity-70"}`}>
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{person.name}</span>
                  <span className="rounded-sm border border-line-strong px-1.5 text-xs font-semibold text-muted">
                    {person.isAdmin ? "Admin" : "Kern-Orga"}
                  </span>
                  {person.active ? null : <span className="text-xs">deaktiviert</span>}
                </span>
                {isAdmin ? <span className="truncate text-xs text-muted">{person.email}</span> : null}
              </div>
              {isAdmin ? (
                <div className="flex flex-wrap gap-2">
                  <MemberActionButton
                    kind="active"
                    memberId={person.id}
                    value={!person.active}
                    label={person.active ? "Deaktivieren" : "Wieder aktivieren"}
                    lockedReason={
                      !person.active
                        ? undefined
                        : lockedByServer
                          ? "Admin über Server-Einstellung festgelegt"
                          : self
                            ? "Das bist du."
                            : undefined
                    }
                  />
                  <MemberActionButton
                    kind="admin"
                    memberId={person.id}
                    value={!person.isAdmin}
                    label={person.isAdmin ? "Admin nehmen" : "Admin geben"}
                    lockedReason={
                      !person.isAdmin
                        ? undefined
                        : lockedByServer
                          ? "Admin über Server-Einstellung festgelegt"
                          : self
                            ? "Das bist du."
                            : undefined
                    }
                  />
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      {isAdmin ? <InviteForm /> : null}
    </section>
  );
}

/** Departments are kept on the AK page since spec 005, on "AKs verwalten" since spec 018. */
function WorkingGroupsSection() {
  return (
    <section aria-labelledby="arbeitskreise" className={SECTION}>
      <h2 id="arbeitskreise" className="text-lg font-semibold">
        AKs und Aufgabenbereiche
      </h2>
      <Link
        href="/arbeitskreise/verwalten"
        className="flex min-h-11 w-fit items-center font-medium text-primary underline underline-offset-4"
      >
        Auf der Seite AKs pflegen
      </Link>
    </section>
  );
}
