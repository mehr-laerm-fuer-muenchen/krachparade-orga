"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  PREREGISTRATION_STATUSES,
  PREREGISTRATION_STATUS_LABELS,
  type PreregistrationStatus,
} from "@/lib/collectives/options";
import { MissingConfirmation, PreregistrationStatusPill } from "./status-pill";

/** Only what the list shows; contact details stay on the detail page. */
export type PreregistrationListEntry = {
  id: string;
  collectiveName: string;
  contactName: string;
  status: PreregistrationStatus;
  /** "18.11.2026" */
  createdLabel: string;
  /** The confirmation mail did not go out (spec 039). */
  confirmationMissing: boolean;
};

const SELECT = "min-h-11 w-full rounded-md border border-line-strong bg-surface px-3 text-base desk:w-auto";

/** Search and status filter for the preregistrations on /kollektive (spec 037), all in the browser. */
export function PreregistrationsList({ entries }: { entries: PreregistrationListEntry[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<PreregistrationStatus | "">("");

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return entries.filter(
      (entry) =>
        (needle === "" ||
          entry.collectiveName.toLowerCase().includes(needle) ||
          entry.contactName.toLowerCase().includes(needle)) &&
        (status === "" || entry.status === status)
    );
  }, [entries, query, status]);

  const filtered = query !== "" || status !== "";

  return (
    <section aria-labelledby="voranmeldungen" className="flex flex-col gap-3">
      <h3 id="voranmeldungen" className="text-lg font-semibold">
        Voranmeldungen
      </h3>
      <div className="flex flex-col gap-2 desk:flex-row desk:items-end">
        <label className="flex flex-col gap-1 desk:min-w-64">
          <span className="text-sm text-muted">Suche nach Kollektiv oder Person</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="min-h-11 rounded-md border border-line-strong bg-surface px-3 text-base"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-muted">Status</span>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as PreregistrationStatus | "")}
            className={SELECT}
          >
            <option value="">Alle</option>
            {PREREGISTRATION_STATUSES.map((value) => (
              <option key={value} value={value}>
                {PREREGISTRATION_STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="text-sm text-muted" aria-live="polite">
        {filtered ? `${visible.length} von ${entries.length} Voranmeldungen` : `${entries.length} Voranmeldungen`}
      </p>

      {visible.length === 0 ? (
        <p className="rounded-md border border-line bg-surface px-4 py-3 text-muted">
          {entries.length === 0 ? "Noch keine Voranmeldungen." : "Keine Voranmeldung passt zu den Filtern."}
        </p>
      ) : (
        <>
          {/* Phones: cards. */}
          <ul aria-label="Voranmeldungen" className="flex flex-col rounded-md border border-line bg-surface desk:hidden">
            {visible.map((entry) => (
              <li key={entry.id} className="border-b border-line last:border-b-0">
                <Link
                  href={`/kollektive/voranmeldung/${entry.id}`}
                  className="flex min-h-11 flex-col gap-1 px-4 py-3 hover:bg-surface-2"
                >
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold break-words">{entry.collectiveName}</span>
                    <PreregistrationStatusPill status={entry.status} />
                    {entry.confirmationMissing ? <MissingConfirmation /> : null}
                  </span>
                  <span className="text-sm break-words text-muted">
                    {entry.contactName} · {entry.createdLabel}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {/* Wide screens: table. */}
          <div className="hidden overflow-x-auto rounded-md border border-line bg-surface desk:block">
            <table className="w-full text-left">
              <thead className="border-b border-line text-sm text-muted">
                <tr>
                  <th scope="col" className="px-4 py-2 font-medium">Kollektiv</th>
                  <th scope="col" className="px-4 py-2 font-medium">Hauptansprechperson</th>
                  <th scope="col" className="px-4 py-2 font-medium">Status</th>
                  <th scope="col" className="px-4 py-2 font-medium">Eingegangen</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((entry) => (
                  <tr key={entry.id} className="border-b border-line last:border-b-0 hover:bg-surface-2">
                    <td className="px-4 py-2">
                      <Link
                        href={`/kollektive/voranmeldung/${entry.id}`}
                        className="flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline"
                      >
                        {entry.collectiveName}
                      </Link>
                    </td>
                    <td className="px-4 py-2">{entry.contactName}</td>
                    <td className="px-4 py-2">
                      <span className="flex flex-wrap items-center gap-2">
                        <PreregistrationStatusPill status={entry.status} />
                        {entry.confirmationMissing ? <MissingConfirmation /> : null}
                      </span>
                    </td>
                    <td className="px-4 py-2 tabular-nums">{entry.createdLabel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
