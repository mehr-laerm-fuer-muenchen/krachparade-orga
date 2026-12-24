"use client";

import { useState, useTransition, type FormEvent } from "react";
import { DateInput } from "@/components/date-input";
import { useEventWord } from "@/components/event-context";
import { eventDative } from "@/lib/branding";
import {
  deleteAllPreregistrations,
  deleteAllRegistrations,
  updatePreregistrationLocation,
  updatePreregistrationWindow,
  updateRegistrationWindow,
} from "@/actions/collective-registrations-admin";
import { EVENT_LOCATION_MAX, EVENT_TIME_MAX } from "@/lib/collectives/preregistration-schema";

const GENERIC_ERROR = "Das hat nicht geklappt. Bitte noch einmal versuchen.";
const BUTTON =
  "min-h-11 rounded-md border border-line-strong bg-surface px-4 font-medium hover:bg-surface-2 disabled:opacity-50";
const INPUT = "min-h-11 rounded-md border border-line-strong bg-surface px-3 text-base";

/**
 * Spec 037: the tools exist for the binding registration (spec 031, default)
 * and for the preregistration.
 */
export type CollectiveFormKind = "registration" | "preregistration";

const KIND = {
  registration: {
    path: "/anmeldung",
    noun: "Anmeldung",
    nounPlural: "Anmeldungen",
    headingId: "zeitfenster",
    saveWindow: updateRegistrationWindow,
    deleteAll: deleteAllRegistrations,
  },
  preregistration: {
    path: "/voranmeldung",
    noun: "Voranmeldung",
    nounPlural: "Voranmeldungen",
    headingId: "zeitfenster-voranmeldung",
    saveWindow: updatePreregistrationWindow,
    deleteAll: deleteAllPreregistrations,
  },
} as const;

/** "Link zur Anmeldung kopieren"; the link is built from the current address. */
export function CopyRegistrationLink({ kind = "registration" }: { kind?: CollectiveFormKind }) {
  const { path, noun } = KIND[kind];
  const [copied, setCopied] = useState<"ok" | "failed" | null>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      setCopied("ok");
    } catch {
      setCopied("failed");
    }
  };
  return (
    <span className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={copy} className={BUTTON}>
        Link zur {noun} kopieren
      </button>
      {copied ? (
        <span role="status" className={copied === "ok" ? "text-primary" : "text-status-late"}>
          {copied === "ok" ? "Kopiert." : `Kopieren ging nicht – der Link ist …${path}.`}
        </span>
      ) : null}
    </span>
  );
}

/** Admins: registration window (both dates or both empty). */
export function RegistrationWindowForm({
  opensOn,
  closesOn,
  kind = "registration",
}: {
  opensOn: string;
  closesOn: string;
  kind?: CollectiveFormKind;
}) {
  const { noun, headingId, saveWindow } = KIND[kind];
  const [opens, setOpens] = useState(opensOn);
  const [closes, setCloses] = useState(closesOn);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const save = (clear: boolean) => {
    if (pending) return;
    setMessage(null);
    startTransition(async () => {
      try {
        const result = clear ? await saveWindow(null, null) : await saveWindow(opens, closes);
        if (result.ok) {
          if (clear) {
            setOpens("");
            setCloses("");
          }
          setMessage({ ok: true, text: "Gespeichert." });
        } else {
          setMessage({ ok: false, text: result.message });
        }
      } catch {
        setMessage({ ok: false, text: GENERIC_ERROR });
      }
    });
  };

  return (
    <form
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        save(false);
      }}
      aria-labelledby={headingId} className="flex flex-col gap-3">
      <h3 id={headingId} className="font-semibold">
        Zeitfenster der {noun}
      </h3>
      <div className="flex flex-wrap gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm text-muted">Offen ab</span>
          <DateInput value={opens} onChange={setOpens} className={INPUT} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-muted">Offen bis</span>
          <DateInput value={closes} onChange={setCloses} className={INPUT} />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 rounded-md bg-primary px-4 font-semibold text-on-primary hover:opacity-90 disabled:opacity-50"
        >
          Zeitfenster speichern
        </button>
        <button type="button" disabled={pending} onClick={() => save(true)} className={BUTTON}>
          {noun} schließen
        </button>
        {message ? (
          <p role={message.ok ? "status" : "alert"} className={message.ok ? "text-primary" : "font-medium text-status-late"}>
            {message.text}
          </p>
        ) : null}
      </div>
    </form>
  );
}

/** Admins, from the retention end on: deletes every registration of the edition. */
export function DeleteAllRegistrations({
  count,
  allowed,
  allowedFromLabel,
  kind = "registration",
}: {
  count: number;
  allowed: boolean;
  allowedFromLabel: string;
  kind?: CollectiveFormKind;
}) {
  const { nounPlural, deleteAll } = KIND[kind];
  const event = useEventWord();
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const remove = () => {
    startTransition(async () => {
      try {
        const result = await deleteAll();
        setConfirming(false);
        setMessage(result.ok ? { ok: true, text: `Alle ${nounPlural} gelöscht.` } : { ok: false, text: result.message });
      } catch {
        setMessage({ ok: false, text: GENERIC_ERROR });
      }
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-semibold">Alle {nounPlural} löschen</h3>
      {!allowed ? (
        <p className="text-sm text-muted">Geht erst ab dem {allowedFromLabel} (3 Monate nach {eventDative(event)}).</p>
      ) : confirming ? (
        <div role="alertdialog" aria-label="Löschen bestätigen" className="flex flex-col gap-2 rounded-md border border-status-late p-3">
          <p>
            Alle {count} {nounPlural} endgültig löschen? Exportiere vorher die CSV, falls du sie
            brauchst.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={remove}
              disabled={pending}
              className="min-h-11 rounded-md bg-status-late px-4 font-semibold text-on-status-late disabled:opacity-50"
            >
              Endgültig löschen
            </button>
            <button type="button" onClick={() => setConfirming(false)} className={BUTTON}>
              Abbrechen
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirming(true)} disabled={count === 0} className={`${BUTTON} w-fit`}>
          Alle {nounPlural} löschen
        </button>
      )}
      {message ? (
        <p role={message.ok ? "status" : "alert"} className={message.ok ? "text-primary" : "font-medium text-status-late"}>
          {message.text}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Admins (spec 037): date, time and place of the location meeting for the
 * confirmation mail of the preregistration. Everything may stay empty; then
 * the mail carries a general invitation.
 */
export function PreregistrationLocationForm({
  eventDate,
  eventTime,
  eventLocation,
}: {
  eventDate: string;
  eventTime: string;
  eventLocation: string;
}) {
  const [date, setDate] = useState(eventDate);
  const [time, setTime] = useState(eventTime);
  const [location, setLocation] = useState(eventLocation);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const save = (clear: boolean) => {
    if (pending) return;
    setMessage(null);
    startTransition(async () => {
      try {
        const result = clear
          ? await updatePreregistrationLocation(null, null, null)
          : await updatePreregistrationLocation(date, time, location);
        if (result.ok) {
          if (clear) {
            setDate("");
            setTime("");
            setLocation("");
          }
          setMessage({ ok: true, text: "Gespeichert." });
        } else {
          setMessage({ ok: false, text: result.message });
        }
      } catch {
        setMessage({ ok: false, text: GENERIC_ERROR });
      }
    });
  };

  return (
    <form
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        save(false);
      }}
      aria-labelledby="location-einladung"
      className="flex flex-col gap-3"
    >
      <h3 id="location-einladung" className="font-semibold">
        Location-Einladung in der Bestätigungs-Mail
      </h3>
      <p className="text-sm text-muted">
        Leer gelassen, steht in der Mail eine allgemeine Einladung: Datum und Ort schicken wir noch rechtzeitig.
        Datum und Uhrzeit stehen auch öffentlich auf der Voranmeldung, der Ort nur in der Mail.
      </p>
      <div className="grid gap-3 desk:grid-cols-[auto_auto_1fr]">
        <label className="flex flex-col gap-1">
          <span className="text-sm text-muted">Datum</span>
          <DateInput value={date} onChange={setDate} className={INPUT} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-muted">Uhrzeit</span>
          <input
            type="text"
            value={time}
            onChange={(event) => setTime(event.target.value)}
            maxLength={EVENT_TIME_MAX}
            placeholder="z. B. 19:00 Uhr"
            className={INPUT}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-muted">Ort</span>
          <input
            type="text"
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            maxLength={EVENT_LOCATION_MAX}
            className={`${INPUT} w-full`}
          />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 rounded-md bg-primary px-4 font-semibold text-on-primary hover:opacity-90 disabled:opacity-50"
        >
          Location speichern
        </button>
        <button type="button" disabled={pending} onClick={() => save(true)} className={BUTTON}>
          Location leeren
        </button>
        {message ? (
          <p role={message.ok ? "status" : "alert"} className={message.ok ? "text-primary" : "font-medium text-status-late"}>
            {message.text}
          </p>
        ) : null}
      </div>
    </form>
  );
}
