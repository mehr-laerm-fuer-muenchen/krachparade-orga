// Names, contact address and privacy text of the collective that runs this
// app (spec 042), set by admins in the settings. Without an entry in the
// database the values of Mehr Lärm für München apply. Pure functions, usable
// in the browser; loading: src/db/branding.ts.
import { z } from "zod";

export const ARTICLES = ["die", "der", "das"] as const;
export type Article = (typeof ARTICLES)[number];

/** What the collective plans, with its article: "die Krachparade", "der Rave", "das Sommerfest". */
export type EventWord = { name: string; article: Article };

export type Branding = {
  appName: string;
  orgName: string;
  event: EventWord;
  /** Null until a self-hosted app has been set up. */
  contactEmail: string | null;
  /** Page with the legal notice; no link without it. */
  imprintUrl: string | null;
  /** Own privacy text (plain text); null = none entered. */
  privacyText: string | null;
};

export const DEFAULT_EVENT: EventWord = { name: "Krachparade", article: "die" };

const ORGA_EMAIL = "mehr.laerm.fuer.muenchen@gmail.com";

export const DEFAULT_BRANDING: Branding = {
  appName: "Krachparade Orga",
  orgName: "Mehr Lärm für München",
  event: DEFAULT_EVENT,
  contactEmail: ORGA_EMAIL,
  imprintUrl: "https://mehrlaermfuermuenchen.jimdofree.com/about/",
  privacyText: null,
};

/** "der Krachparade", "dem Rave": after "vor", "nach", "ab". */
export function eventDative({ name, article }: EventWord): string {
  return `${article === "die" ? "der" : "dem"} ${name}`;
}

/** "zur Krachparade", "zum Rave" */
export function eventTo({ name, article }: EventWord): string {
  return `${article === "die" ? "zur" : "zum"} ${name}`;
}

/** "bei der Krachparade", "beim Rave" */
export function eventAt({ name, article }: EventWord): string {
  return `${article === "die" ? "bei der" : "beim"} ${name}`;
}

/** "an der Krachparade", "am Rave" */
export function eventOn({ name, article }: EventWord): string {
  return `${article === "die" ? "an der" : "am"} ${name}`;
}

/** "die Krachparade", "den Rave": after "für", "um". */
export function eventAccusative({ name, article }: EventWord): string {
  return `${article === "der" ? "den" : article} ${name}`;
}

/**
 * "der Krachparade" as in "Datum der Krachparade". Names with "der" or "das"
 * would have to be inflected ("des Sommerfests"), so they get a neutral word.
 */
export function eventGenitive({ name, article }: EventWord): string {
  return article === "die" ? `der ${name}` : "der Veranstaltung";
}

/** "Krachparade-Orga", "Rave-gegen-Rechts-Orga" */
export function eventTeam({ name }: EventWord): string {
  return `${name.trim().replace(/\s+/g, "-")}-Orga`;
}

/** The built-in privacy text names Mehr Lärm für München, so it only fits them. */
export function usesBuiltInPrivacy(branding: Pick<Branding, "orgName" | "privacyText">): boolean {
  return branding.privacyText === null && branding.orgName === DEFAULT_BRANDING.orgName;
}

/** Public forms collect personal data: only with a contact address and a fitting privacy text. */
export function formsReady(
  branding: Branding
): branding is Branding & { contactEmail: string } {
  return branding.contactEmail !== null && (branding.privacyText !== null || usesBuiltInPrivacy(branding));
}

/** What the mails and public forms need to know about the collective. */
export type Sender = { orgName: string; event: EventWord; contactEmail: string };

export const DEFAULT_SENDER: Sender = {
  orgName: DEFAULT_BRANDING.orgName,
  event: DEFAULT_EVENT,
  contactEmail: ORGA_EMAIL,
};

export function senderOf({ orgName, event, contactEmail }: Branding & { contactEmail: string }): Sender {
  return { orgName, event, contactEmail };
}

export const ERROR_FORMS_NOT_READY =
  "Tragt zuerst unter Einstellungen → Euer Kollektiv eine Kontaktadresse und euren Datenschutztext ein.";

export const BRANDING_NAME_MAX = 60;
export const EVENT_WORD_MAX = 40;
export const PRIVACY_TEXT_MAX = 100_000;

const name = (label: string, limit: number) =>
  z
    .string()
    // One line: the names end up in mail subjects.
    .transform((value) => value.replace(/\s+/g, " ").trim())
    .pipe(
      z
        .string()
        .min(1, `${label}: Bitte ausfüllen.`)
        .max(limit, `${label}: Höchstens ${limit} Zeichen.`)
    );

const optional = <T extends z.ZodType<string, string>>(schema: T) =>
  z
    .string()
    .transform((value) => value.trim())
    .pipe(z.union([z.literal(""), schema]))
    .transform((value) => (value === "" ? null : value));

export const brandingInput = z.object({
  appName: name("Name der App", BRANDING_NAME_MAX),
  orgName: name("Name eures Kollektivs", BRANDING_NAME_MAX),
  eventName: name("Eure Veranstaltung", EVENT_WORD_MAX),
  eventArticle: z.enum(ARTICLES, "Bitte einen Artikel wählen."),
  contactEmail: optional(z.email("Bitte eine gültige E-Mail-Adresse eingeben.").max(200)),
  imprintUrl: optional(
    z
      .url({ protocol: /^https?$/, error: "Impressum: Bitte eine Adresse mit https:// eingeben." })
      .max(300, "Impressum: Die Adresse ist zu lang.")
  ),
  privacyText: optional(z.string().max(PRIVACY_TEXT_MAX, `Datenschutztext: Höchstens ${PRIVACY_TEXT_MAX} Zeichen.`)),
});
