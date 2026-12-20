import { getBranding } from "@/db/branding";

/** "Fragen oder Änderungen? Schreibt uns an …" on the pages after sending. */
export async function ContactLine() {
  const { contactEmail } = await getBranding();
  if (!contactEmail) return null;
  return <p className="text-muted">Fragen oder Änderungen? Schreibt uns an {contactEmail}.</p>;
}
