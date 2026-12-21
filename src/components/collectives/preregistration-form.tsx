"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { submitPreregistration } from "@/actions/collective-preregistration";
import { eventDative, eventGenitive, type Sender } from "@/lib/branding";
import { preregistrationInput } from "@/lib/collectives/preregistration-schema";
import { NAME_MAX, SHORT_MAX, registrationFieldErrors } from "@/lib/collectives/registration-schema";
import { Confirm, Section, TextField, fieldId } from "./registration-fields";
import { TurnstileWidget } from "./turnstile-widget";

const DRAFT_KEY = "kp-voranmeldung-entwurf";
const GENERIC_ERROR = "Das hat nicht geklappt. Bitte noch einmal versuchen.";
const ERROR_INPUT = "Bitte prüft die markierten Felder.";
const ERROR_BOT_CHECK = "Bitte bestätigt unten kurz, dass ihr kein Bot seid.";

type Values = {
  collectiveName: string;
  contactFirstName: string;
  contactLastName: string;
  contactEmail: string;
  contactPhone: string;
  privacyConfirmed: boolean;
};

type TextName = Exclude<keyof Values, "privacyConfirmed">;

const TEXT_FIELDS: readonly TextName[] = [
  "collectiveName",
  "contactFirstName",
  "contactLastName",
  "contactEmail",
  "contactPhone",
];
/** Order of the fields on the page, for the jump to the first error. */
const FIELD_ORDER: readonly (keyof Values)[] = [...TEXT_FIELDS, "privacyConfirmed"];

const EMPTY: Values = {
  collectiveName: "",
  contactFirstName: "",
  contactLastName: "",
  contactEmail: "",
  contactPhone: "",
  privacyConfirmed: false,
};

/** A stored draft → values; anything unexpected is dropped, the consent never restored. */
function parseDraft(raw: unknown): Values | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  const values = { ...EMPTY };
  for (const name of TEXT_FIELDS) {
    const value = record[name];
    if (typeof value === "string") values[name] = value.slice(0, 500);
  }
  return values;
}

// Storage can be missing or blocked, so every access is wrapped.
function readDraft(): Values | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    return raw ? parseDraft(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function writeDraft(values: Values) {
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...values, privacyConfirmed: false }));
  } catch {
    // Not remembered on this device.
  }
}

function clearDraft() {
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Nothing to clear.
  }
}

function focusField(name: string) {
  const element = document.getElementById(fieldId(name));
  if (!element) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  element.focus({ preventScroll: true });
}

function localErrors(values: Values): Record<string, string> {
  const result = preregistrationInput.safeParse(values);
  return result.success ? {} : registrationFieldErrors(result.error);
}

/**
 * The public preregistration form of the collectives (spec 037): five fields
 * and the consent; checked in the browser and again on the server.
 */
export function PreregistrationForm({
  retentionEndLabel,
  formToken,
  sender,
  dDayLabel,
  turnstileSiteKey,
}: {
  retentionEndLabel: string;
  /** Names and contact address of the collective that runs the app (spec 042). */
  sender: Sender;
  /** Date of the event, "08.05.2027". */
  dDayLabel: string;
  /** Signed start time from the server (src/lib/collectives/form-token.ts). */
  formToken: string;
  /** Null when Turnstile is off (locally, click tests). */
  turnstileSiteKey: string | null;
}) {
  const { event } = sender;
  const router = useRouter();
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [website, setWebsite] = useState("");
  const [pending, startTransition] = useTransition();
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);
  const restored = useRef(false);

  // The first render is empty (same as on the server); a draft of this device
  // applies right after.
  useEffect(() => {
    const draft = readDraft();
    restored.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only storage after hydration
    if (draft) setValues(draft);
  }, []);

  useEffect(() => {
    if (restored.current) writeDraft(values);
  }, [values]);

  const set = <K extends keyof Values>(name: K, value: Values[K]) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => {
      if (!(name in current)) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
    setMessage(null);
  };

  const text = (name: TextName) => ({
    name,
    value: values[name],
    onChange: (value: string) => set(name, value),
    error: errors[name],
  });

  const showErrors = (next: Record<string, string>) => {
    setErrors(next);
    const first = FIELD_ORDER.find((name) => name in next);
    if (first) requestAnimationFrame(() => focusField(first));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const local = localErrors(values);
    if (Object.keys(local).length > 0) {
      setMessage(ERROR_INPUT);
      showErrors(local);
      return;
    }
    if (turnstileSiteKey && !turnstileToken) {
      setMessage(ERROR_BOT_CHECK);
      return;
    }
    setMessage(null);
    // A Turnstile token is valid only once: after a refused attempt the
    // widget asks again.
    const retry = () => {
      if (turnstileSiteKey) setTurnstileReset((count) => count + 1);
    };
    startTransition(async () => {
      try {
        const result = await submitPreregistration(values, {
          website,
          formToken,
          turnstileToken: turnstileToken ?? undefined,
        });
        if (result.ok) {
          clearDraft();
          restored.current = false;
          router.push(`/voranmeldung/danke?id=${encodeURIComponent(result.id)}`);
          return;
        }
        setMessage(result.message ?? GENERIC_ERROR);
        if (result.fieldErrors) showErrors(result.fieldErrors);
        retry();
      } catch {
        setMessage(GENERIC_ERROR);
        retry();
      }
    });
  };

  return (
    <form onSubmit={submit} noValidate aria-label="Voranmeldung" className="flex flex-col gap-6">
      {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="website">Website</label>
        <input
          id="website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
        />
      </div>

      <p className="text-sm text-muted">
        Felder mit <span className="text-status-late">*</span> sind Pflicht. Deine Eingaben bleiben auf diesem
        Gerät, bis du absendest.
      </p>

      <Section id="voranmeldung" title="Kollektiv und Hauptansprechperson">
        <TextField {...text("collectiveName")} label="Name des Kollektivs" required maxLength={SHORT_MAX} />
        <div className="grid gap-5 desk:grid-cols-2">
          <TextField
            {...text("contactFirstName")}
            label="Vorname Hauptansprechperson"
            required
            autoComplete="given-name"
            maxLength={NAME_MAX}
          />
          <TextField
            {...text("contactLastName")}
            label="Nachname Hauptansprechperson"
            required
            autoComplete="family-name"
            maxLength={NAME_MAX}
          />
          <TextField {...text("contactEmail")} label="E-Mail" type="email" required autoComplete="email" />
          <TextField {...text("contactPhone")} label="Handynummer" type="tel" required autoComplete="tel" />
        </div>
      </Section>

      <Section id="datenschutz" title="Datenschutz">
        <Confirm
          name="privacyConfirmed"
          checked={values.privacyConfirmed}
          onChange={(checked) => set("privacyConfirmed", checked)}
          error={errors.privacyConfirmed}
        >
          Wir sind einverstanden, dass die Orga {eventGenitive(event)} diese Angaben zur Planung
          {" "}{eventGenitive(event)} am {dDayLabel} speichert. Alle Angaben, auch die Handynummer, löschen wir drei Monate nach {eventDative(event)} (am{" "}
          {retentionEndLabel}). Eine Bestätigung mit der Einladung zum verbindlichen Vortreffen schicken wir per E-Mail.
        </Confirm>
        <p className="text-sm">
          Mehr dazu in unserer{" "}
          <a href="/datenschutz" target="_blank" rel="noopener" className="font-medium text-primary underline underline-offset-2">
            Datenschutzerklärung
          </a>
          .
        </p>
      </Section>

      <div className="flex flex-col gap-3">
        {turnstileSiteKey ? (
          <TurnstileWidget
            siteKey={turnstileSiteKey}
            resetSignal={turnstileReset}
            onToken={(token) => {
              setTurnstileToken(token);
              if (token) setMessage((current) => (current === ERROR_BOT_CHECK ? null : current));
            }}
          />
        ) : null}
        {message ? (
          <p role="alert" className="font-medium text-status-late">
            {message}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 w-full rounded-md bg-primary px-4 font-semibold text-on-primary hover:opacity-90 disabled:opacity-50 desk:w-fit"
        >
          {pending ? "Wird gesendet …" : "Unverbindlich voranmelden"}
        </button>
      </div>
    </form>
  );
}
