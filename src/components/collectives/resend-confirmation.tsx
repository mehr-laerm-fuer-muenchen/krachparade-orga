"use client";

import { useState, useTransition } from "react";
import { resendConfirmation, resendPreregistrationConfirmation } from "@/actions/collective-registrations-admin";

const GENERIC_ERROR = "Das hat nicht geklappt. Bitte noch einmal versuchen.";

/**
 * Sends a missing confirmation mail (spec 039). Stays mounted once the mail is
 * out, so the success message remains visible; only the button disappears.
 */
export function ResendConfirmation({
  id,
  kind,
  sent,
}: {
  id: string;
  kind: "registration" | "preregistration";
  sent: boolean;
}) {
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const send = () => {
    if (pending) return;
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await (kind === "registration" ? resendConfirmation(id) : resendPreregistrationConfirmation(id));
        setMessage(result.ok ? { ok: true, text: "Bestätigung verschickt." } : { ok: false, text: result.message });
      } catch {
        setMessage({ ok: false, text: GENERIC_ERROR });
      }
    });
  };

  if (sent && !message) return null;
  return (
    <div className="flex flex-col gap-2 desk:flex-row desk:items-center desk:gap-3">
      {sent ? null : (
        <button
          type="button"
          onClick={send}
          disabled={pending}
          className="min-h-11 w-fit rounded-md border border-line-strong bg-surface px-4 font-medium hover:bg-surface-2 disabled:opacity-50"
        >
          {pending ? "Wird gesendet …" : "Bestätigung jetzt senden"}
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
