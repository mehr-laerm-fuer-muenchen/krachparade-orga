"use client";

import { useEffect, useRef, useState } from "react";
import { dateInputText, parseGermanDate } from "@/lib/german-date";

const HINT = "Bitte als TT.MM.JJJJ eingeben, z. B. 08.05.2027.";

/**
 * Date field in German format (TT.MM.JJJJ) instead of the browser's
 * `type="date"`, whose display follows the browser language.
 * Values in and out are always "YYYY-MM-DD" (or "" for empty).
 * `onChange` only fires for complete, valid dates or an emptied field.
 * With `name`, a hidden input carries the ISO value for form actions.
 */
export function DateInput({
  id,
  name,
  value,
  defaultValue,
  onChange,
  onBlur,
  required,
  disabled,
  className,
  "aria-invalid": ariaInvalid,
}: {
  id?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (iso: string) => void;
  onBlur?: (iso: string) => void;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  "aria-invalid"?: boolean;
}) {
  const [text, setText] = useState(() => dateInputText(value ?? defaultValue ?? ""));
  const [shownValue, setShownValue] = useState(value);
  const ref = useRef<HTMLInputElement>(null);

  // A controlled value changed from outside (e.g. after saving): show it,
  // unless the text already means that day.
  if (value !== shownValue) {
    setShownValue(value);
    if (value !== undefined && parseGermanDate(text) !== value && !(value === "" && text.trim() === "")) {
      setText(dateInputText(value));
    }
  }

  const iso = parseGermanDate(text);
  const invalid = text.trim() !== "" && iso === null;

  useEffect(() => {
    ref.current?.setCustomValidity(invalid ? HINT : "");
  }, [invalid]);

  return (
    <>
      <input
        ref={ref}
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="TT.MM.JJJJ"
        maxLength={10}
        value={text}
        required={required}
        disabled={disabled}
        title={invalid ? HINT : undefined}
        aria-invalid={invalid || ariaInvalid || undefined}
        onChange={(event) => {
          const next = event.target.value;
          setText(next);
          const parsed = parseGermanDate(next);
          if (parsed !== null) onChange?.(parsed);
          else if (next.trim() === "") onChange?.("");
        }}
        onBlur={() => {
          if (iso !== null) setText(dateInputText(iso));
          onBlur?.(iso ?? "");
        }}
        className={`${className ?? ""} tabular-nums aria-invalid:border-status-late`}
      />
      {name ? <input type="hidden" name={name} value={iso ?? ""} /> : null}
    </>
  );
}
