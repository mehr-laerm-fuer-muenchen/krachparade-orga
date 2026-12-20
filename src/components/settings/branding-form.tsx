"use client";

import { startTransition, useActionState, type FormEvent, type ReactNode } from "react";
import { updateBranding } from "@/actions/settings";
import {
  ARTICLES,
  BRANDING_NAME_MAX,
  EVENT_WORD_MAX,
  PRIVACY_TEXT_MAX,
  usesBuiltInPrivacy,
  type Branding,
} from "@/lib/branding";
import { FormMessage } from "./forms";

const INPUT = "min-h-11 w-full rounded-md border border-line-strong bg-surface px-3 text-base text-text";

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {children}
      {hint ? (
        <p id={`${id}Hint`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Spec 042: what self-hosted apps replace instead of our names. */
export function BrandingForm({ branding }: { branding: Branding }) {
  const [state, action, pending] = useActionState(updateBranding, null);

  // Not as the form's `action`: React would empty the fields after an error.
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  };

  return (
    <form onSubmit={submit} aria-label="Euer Kollektiv" className="flex flex-col gap-4">
      <div className="grid gap-4 desk:grid-cols-2">
        <Field id="orgName" label="Name eures Kollektivs" hint="Steht oben neben dem Logo und unter den Mails.">
          <input
            id="orgName"
            name="orgName"
            required
            maxLength={BRANDING_NAME_MAX}
            autoComplete="off"
            defaultValue={branding.orgName}
            aria-describedby="orgNameHint"
            className={INPUT}
          />
        </Field>
        <Field id="appName" label="Name der App" hint="Steht oben, beim Login und im Browser-Tab.">
          <input
            id="appName"
            name="appName"
            required
            maxLength={BRANDING_NAME_MAX}
            autoComplete="off"
            defaultValue={branding.appName}
            aria-describedby="appNameHint"
            className={INPUT}
          />
        </Field>
        <Field
          id="eventName"
          label="Eure Veranstaltung"
          hint="Kurz und ohne Jahr, mit passendem Artikel. Daraus werden Sätze wie „Noch 10 Tage bis zum Sommerfest“."
        >
          <div className="flex gap-2">
            <select
              name="eventArticle"
              aria-label="Artikel"
              defaultValue={branding.event.article}
              className={`${INPUT} w-20! shrink-0`}
            >
              {ARTICLES.map((article) => (
                <option key={article}>{article}</option>
              ))}
            </select>
            <input
              id="eventName"
              name="eventName"
              required
              maxLength={EVENT_WORD_MAX}
              autoComplete="off"
              defaultValue={branding.event.name}
              aria-describedby="eventNameHint"
              className={INPUT}
            />
          </div>
        </Field>
        <Field id="contactEmail" label="Kontaktadresse" hint="Öffentlich sichtbar. Antworten auf Mails gehen dorthin.">
          <input
            id="contactEmail"
            name="contactEmail"
            type="email"
            autoComplete="off"
            defaultValue={branding.contactEmail ?? ""}
            aria-describedby="contactEmailHint"
            className={INPUT}
          />
        </Field>
        <Field id="imprintUrl" label="Link zum Impressum" hint="Steht unten auf allen Seiten ohne Login. Leer: kein Link.">
          <input
            id="imprintUrl"
            name="imprintUrl"
            type="url"
            autoComplete="off"
            placeholder="https://"
            defaultValue={branding.imprintUrl ?? ""}
            aria-describedby="imprintUrlHint"
            className={INPUT}
          />
        </Field>
      </div>
      <Field
        id="privacyText"
        label="Datenschutztext"
        hint={
          usesBuiltInPrivacy(branding)
            ? "Leer: Es gilt der eingebaute Text von Mehr Lärm für München. Ändert ihr den Namen des Kollektivs, braucht ihr einen eigenen."
            : "Euer eigener Text, steht auf der Seite Datenschutzerklärung. Absätze bleiben erhalten, Links und Formatierung nicht."
        }
      >
        <textarea
          id="privacyText"
          name="privacyText"
          rows={6}
          maxLength={PRIVACY_TEXT_MAX}
          defaultValue={branding.privacyText ?? ""}
          aria-describedby="privacyTextHint"
          className={`${INPUT} py-2`}
        />
      </Field>
      <div>
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 shrink-0 rounded-md bg-primary px-4 font-semibold text-on-primary disabled:opacity-50"
        >
          Angaben speichern
        </button>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
