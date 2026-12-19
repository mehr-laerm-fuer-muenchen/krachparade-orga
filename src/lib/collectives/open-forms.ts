import { registrationState } from "./window";

// Public forms that are open right now, linked on the start page (spec 038).

export type OpenForm = {
  kind: "registration" | "preregistration";
  href: "/anmeldung" | "/voranmeldung";
  /** Last day the form is open, "YYYY-MM-DD". */
  closesOn: string;
};

export type FormWindows = {
  registrationOpensOn: string | null;
  registrationClosesOn: string | null;
  preregistrationOpensOn: string | null;
  preregistrationClosesOn: string | null;
};

/** Open forms of an edition, the binding registration first; empty if none is open. */
export function openForms(edition: FormWindows, today: string): OpenForm[] {
  const forms: OpenForm[] = [];
  const add = (kind: OpenForm["kind"], href: OpenForm["href"], opensOn: string | null, closesOn: string | null) => {
    if (closesOn && registrationState({ opensOn, closesOn }, today) === "open") {
      forms.push({ kind, href, closesOn });
    }
  };
  add("registration", "/anmeldung", edition.registrationOpensOn, edition.registrationClosesOn);
  add("preregistration", "/voranmeldung", edition.preregistrationOpensOn, edition.preregistrationClosesOn);
  return forms;
}
