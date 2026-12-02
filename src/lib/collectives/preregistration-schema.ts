import { z } from "zod";
import {
  ERROR_PRIVACY,
  NAME_MAX,
  SHORT_MAX,
  email,
  optionalText,
  phone,
  requiredText,
} from "./registration-schema";

/** Input rules of the public preregistration form /voranmeldung (spec 037). */

export const EVENT_TIME_MAX = 40;
export const EVENT_LOCATION_MAX = 200;

export const preregistrationInput = z.object({
  collectiveName: requiredText(SHORT_MAX),
  contactFirstName: requiredText(NAME_MAX),
  contactLastName: requiredText(NAME_MAX),
  contactEmail: email,
  contactPhone: phone,
  privacyConfirmed: z.literal(true, { error: ERROR_PRIVACY }),
});

export type PreregistrationInput = z.input<typeof preregistrationInput>;
export type PreregistrationData = z.output<typeof preregistrationInput>;

const optionalIsoDate = z
  .string()
  .nullish()
  .transform((value) => value?.trim() ?? "")
  .pipe(z.union([z.literal(""), z.iso.date("Bitte ein gültiges Datum wählen.")]))
  .transform((value) => (value.length > 0 ? value : null));

export const preregistrationLocationInput = z.object({
  eventDate: optionalIsoDate,
  eventTime: optionalText(EVENT_TIME_MAX),
  eventLocation: optionalText(EVENT_LOCATION_MAX),
});

export type PreregistrationLocationData = z.output<typeof preregistrationLocationInput>;
