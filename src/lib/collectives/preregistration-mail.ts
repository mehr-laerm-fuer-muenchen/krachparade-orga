import { DEFAULT_SENDER, eventOn, eventTeam, eventTo, type EventWord, type Sender } from "../branding";
import { formatGermanDate } from "../dday";
import { singleLine } from "./confirmation-mail";
import type { PreregistrationData } from "./preregistration-schema";

// Spec 037: the confirmation mail after a preregistration, with an invitation
// to the preparatory meeting ("Vortreffen"). Plain text plus a simple HTML part
// in the app style (inline CSS, no external images, fonts or links to trackers). Never contains
// the phone number. Every value from the form is reduced to one line and
// HTML-escaped.

export type PreregistrationMailInput = Pick<
  PreregistrationData,
  "contactFirstName" | "contactEmail" | "collectiveName"
>;

/** Location invite maintained by admins on /kollektive; every part optional. */
export type PreregistrationEvent = {
  eventDate: string | null;
  eventTime: string | null;
  eventLocation: string | null;
};

export type PreregistrationMail = { to: string; subject: string; text: string; html: string; replyTo: string };

export const GENERAL_INVITATION =
  "Wir laden euch herzlich zu unserem Vortreffen ein – das genaue Datum und den Ort schicken wir euch noch rechtzeitig vorab.";
export const CONCRETE_INVITATION = "Wir laden euch herzlich zu unserem Vortreffen ein:";
/** Also shown on /voranmeldung/danke. */
export function attendanceRequired(event: EventWord): string {
  return `Die Teilnahme am Vortreffen ist Voraussetzung für die Teilnahme ${eventOn(event)}.`;
}

const COLORS = {
  header: "#0f3a2d",
  accent: "#ff6fa0",
  background: "#f5f6f4",
  card: "#ffffff",
  border: "#dce2de",
  text: "#18231e",
  muted: "#5b6b63",
  highlight: "#eef4f0",
};

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const WEEKDAY = new Intl.DateTimeFormat("de-DE", { weekday: "long", timeZone: "UTC" });

/** "Samstag, 16.01.2027" – calendar day, no time zone shift. */
export function formatEventDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return `${WEEKDAY.format(new Date(Date.UTC(year, month - 1, day)))}, ${formatGermanDate(date)}`;
}

/** Spec 044: "Samstag, 16.01.2027, 19:00 Uhr" for the public page; null without a date. */
export function publicEventLabel(eventDate: string | null, eventTime: string | null): string | null {
  if (!eventDate) return null;
  const time = eventTime ? singleLine(eventTime) : "";
  return time ? `${formatEventDate(eventDate)}, ${time}` : formatEventDate(eventDate);
}

/** The maintained parts of the invite as label/value pairs, empty when none. */
export function eventLines(event: PreregistrationEvent): [label: string, value: string][] {
  const time = event.eventTime ? singleLine(event.eventTime) : "";
  const location = event.eventLocation ? singleLine(event.eventLocation) : "";
  const lines: [string, string][] = [];
  if (event.eventDate) lines.push(["Datum", formatEventDate(event.eventDate)]);
  if (time) lines.push(["Uhrzeit", time]);
  if (location) lines.push(["Ort", location]);
  return lines;
}

export function preregistrationMail(
  registration: PreregistrationMailInput,
  dDay: string,
  event: PreregistrationEvent,
  sender: Sender = DEFAULT_SENDER
): PreregistrationMail {
  const to = eventTo(sender.event);
  const required = attendanceRequired(sender.event);
  const team = `Eure ${eventTeam(sender.event)}`;
  const firstName = singleLine(registration.contactFirstName);
  const name = singleLine(registration.collectiveName);
  const day = formatGermanDate(dDay);
  const details = eventLines(event);

  const intro = `danke für eure Voranmeldung von ${name} ${to} am ${day}! Sie ist bei uns angekommen.`;
  const nonBinding =
    "Die Voranmeldung ist unverbindlich. Die verbindliche Anmeldung mit allen Angaben zu eurem Wagen folgt später – wir melden uns rechtzeitig bei euch.";
  const questions = `Bitte antwortet nicht auf diese Mail. Bei Fragen schreibt an ${sender.contactEmail}`;

  const text = [
    `Hallo ${firstName},`,
    "",
    intro,
    "",
    "Einladung zum Vortreffen",
    ...(details.length > 0
      ? [CONCRETE_INVITATION, ...details.map(([label, value]) => `  ${label}: ${value}`)]
      : [GENERAL_INVITATION]),
    required,
    "",
    nonBinding,
    "",
    questions,
    "",
    team,
    sender.orgName,
  ].join("\n");

  const paragraph = (content: string) =>
    `<p style="margin:0 0 16px 0;font-size:16px;line-height:1.5;color:${COLORS.text};">${content}</p>`;

  const invitation =
    details.length > 0
      ? `${paragraph(escapeHtml(CONCRETE_INVITATION))}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
${details
  .map(
    ([label, value]) =>
      `<tr><td style="padding:4px 16px 4px 0;font-size:16px;line-height:1.4;color:${COLORS.muted};vertical-align:top;">${escapeHtml(label)}</td><td style="padding:4px 0;font-size:16px;line-height:1.4;font-weight:bold;color:${COLORS.text};vertical-align:top;">${escapeHtml(value)}</td></tr>`
  )
  .join("\n")}
</table>`
      : `<p style="margin:0;font-size:16px;line-height:1.5;color:${COLORS.text};">${escapeHtml(GENERAL_INVITATION)}</p>`;

  const html = `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(`Voranmeldung ${sender.event.name} ${day}`)}</title>
</head>
<body style="margin:0;padding:0;background-color:${COLORS.background};font-family:${FONT};color:${COLORS.text};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${COLORS.background};">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;border-collapse:separate;">
<tr><td style="background-color:${COLORS.header};border-bottom:3px solid ${COLORS.accent};border-radius:8px 8px 0 0;padding:16px 24px;">
<p style="margin:0;font-size:18px;font-weight:bold;line-height:1.3;color:#ffffff;">${escapeHtml(`${sender.event.name} ${day}`)} · Voranmeldung</p>
<p style="margin:4px 0 0 0;font-size:13px;line-height:1.3;color:#cfe0d6;">${escapeHtml(sender.orgName)}</p>
</td></tr>
<tr><td style="background-color:${COLORS.card};border:1px solid ${COLORS.border};border-top:0;border-radius:0 0 8px 8px;padding:24px;">
${paragraph(`Hallo ${escapeHtml(firstName)},`)}
${paragraph(`danke für eure Voranmeldung von <strong>${escapeHtml(name)}</strong> ${escapeHtml(`${to} am ${day}`)}! Sie ist bei uns angekommen.`)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px 0;">
<tr><td style="background-color:${COLORS.highlight};border-left:4px solid ${COLORS.accent};border-radius:4px;padding:16px;">
<p style="margin:0 0 8px 0;font-size:17px;font-weight:bold;line-height:1.3;color:${COLORS.header};">Einladung zum Vortreffen</p>
${invitation}
<p style="margin:12px 0 0 0;font-size:16px;font-weight:bold;line-height:1.5;color:${COLORS.text};">${escapeHtml(required)}</p>
</td></tr>
</table>
${paragraph(escapeHtml(nonBinding))}
${paragraph(`Bitte antwortet nicht auf diese Mail. Bei Fragen schreibt an <a href="mailto:${escapeHtml(sender.contactEmail)}" style="color:${COLORS.header};">${escapeHtml(sender.contactEmail)}</a>`)}
<p style="margin:0;font-size:16px;line-height:1.5;color:${COLORS.text};">${escapeHtml(team)}<br>${escapeHtml(sender.orgName)}</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`;

  return {
    to: singleLine(registration.contactEmail),
    subject: `Eure Voranmeldung ${to} ${day}: ${name}`,
    text: `${text}\n`,
    html,
    replyTo: sender.contactEmail,
  };
}
