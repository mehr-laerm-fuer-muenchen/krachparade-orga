// Made-up example for trying out a self-hosted app (spec 041): a collective
// plans a night in a club. Dates are relative to the day of the setup, so the
// plan never looks outdated. Same test members as the normal seed.
import { dayToDate } from "../lib/plan-days";
import type { ExampleData } from "./seed";

const KIM = "kim.brenner@example.org";
const ALEX = "alex.rauch@example.org";
const SASCHA = "sascha.moeller@example.org";
const ROBIN = "robin.tal@example.org";
const JO = "jo.kranz@example.org";
const MIKA = "mika.sonnleitner@example.org";
const LUCA = "luca.pfeffer@example.org";
const NOA = "noa.fink@example.org";
const IVY = "ivy.lamm@example.org";

const LOCATION = "Location & Technik";
const PROGRAM = "Programm";
const PROMO = "Werbung";
const AWARENESS = "Awareness & Einlass";
const MONEY = "Kasse & Bar";

/** The first Saturday at least nine weeks after `today` ("YYYY-MM-DD"). */
export function exampleEventDate(today: string): string {
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  return dayToDate(63 + ((6 - weekday + 7) % 7), today);
}

export function clubExample(today: string): ExampleData {
  const inDays = (days: number) => dayToDate(days, today);
  return {
    edition: { name: "Clubnacht (Beispiel)", dDay: exampleEventDate(today) },
    departments: [
      { name: "Location", lead: KIM },
      { name: "Licht & Ton", lead: ALEX },
      { name: "Booking", lead: MIKA },
      { name: "Ablauf", lead: SASCHA },
      { name: "Social Media", lead: LUCA },
      { name: "Flyer & Plakate", lead: IVY },
      { name: "Awareness-Team", lead: JO },
      { name: "Einlass & Garderobe", lead: ROBIN },
      { name: "Finanzen", lead: NOA },
      { name: "Bar", lead: NOA },
    ],
    workingGroups: [
      { name: LOCATION, departments: ["Location", "Licht & Ton"] },
      { name: PROGRAM, departments: ["Booking", "Ablauf"] },
      { name: PROMO, departments: ["Social Media", "Flyer & Plakate"] },
      { name: AWARENESS, departments: ["Awareness-Team", "Einlass & Garderobe"] },
      { name: MONEY, departments: ["Finanzen", "Bar"] },
    ],
    memberships: [
      { email: KIM, groups: [LOCATION, AWARENESS] },
      { email: ALEX, groups: [LOCATION] },
      { email: SASCHA, groups: [PROGRAM] },
      { email: MIKA, groups: [PROGRAM] },
      { email: LUCA, groups: [PROMO] },
      { email: IVY, groups: [PROMO] },
      { email: JO, groups: [AWARENESS] },
      { email: ROBIN, groups: [AWARENESS] },
      { email: NOA, groups: [MONEY] },
    ],
    meeting: {
      title: "Planungstreffen Clubnacht",
      date: inDays(-4),
      place: "Gemeinschaftsraum (Beispiel)",
      moderator: KIM,
      minuteTaker: SASCHA,
      attendees: [KIM, ALEX, SASCHA, MIKA, LUCA, NOA],
      guests: "Gast Beispiel",
      summary:
        "Wir machen eine Soli-Nacht im Club. Der Termin steht, die Eintrittspreise auch. Offen ist noch, wer das Awareness-Team übernimmt.",
      createdBy: KIM,
      items: [
        { topic: "Location", kind: "info", text: "Der Club hält uns den Samstag zwei Wochen frei." },
        { topic: "Location", kind: "todo", text: "Beim Club nach Lautstärke und Sperrstunde fragen", owner: KIM, dueDate: inDays(-1), department: "Location" },
        { topic: "Eintritt", kind: "entscheidung", text: "Eintritt nach Selbsteinschätzung: 8, 12 oder 16 Euro." },
        { topic: "Eintritt", kind: "entscheidung", text: "Der Gewinn geht als Spende an ein Projekt, das wir gemeinsam aussuchen." },
        { topic: "Line-up", kind: "diskussion", text: "Lieber drei lange Sets oder fünf kurze?" },
        { topic: "Line-up", kind: "todo", text: "Wunschliste für DJs und Live-Acts herumschicken", owner: MIKA, dueDate: inDays(3), department: "Booking" },
        { topic: "Awareness", kind: "todo", text: "In befreundeten Gruppen nach Leuten fürs Awareness-Team fragen", owner: JO, dueDate: inDays(7), department: "Awareness-Team" },
        { topic: "Finanzen", kind: "todo", text: "Angebot für die Veranstaltungs-Versicherung einholen", ownerName: "Gast Beispiel", dueDate: inDays(10), department: "Finanzen" },
      ],
    },
    plan: [
      { name: "Vertrag mit dem Club klären", group: LOCATION, kind: "task", durationDays: 7, department: "Location", owner: KIM, next: [{ to: "Clubvertrag unterschrieben", lag: 0 }] },
      { name: "Clubvertrag unterschrieben", group: LOCATION, kind: "milestone", department: "Location", owner: KIM, next: [{ to: "Vorverkauf startet", lag: 7 }, { to: "Technik mit dem Club abgestimmt", lag: 14 }] },
      { name: "Technik-Wünsche der Acts einsammeln", group: LOCATION, kind: "task", durationDays: 10, department: "Licht & Ton", owner: ALEX, next: [{ to: "Technik mit dem Club abgestimmt", lag: 0 }] },
      { name: "Technik mit dem Club abgestimmt", group: LOCATION, kind: "milestone", department: "Licht & Ton", owner: ALEX, next: [{ to: null, lag: 10 }] },
      { name: "Deko planen und bauen", group: LOCATION, kind: "task", durationDays: 14, department: "Location", next: [{ to: null, lag: 2 }] },
      { name: "DJs & Live-Acts anfragen", group: PROGRAM, kind: "task", durationDays: 14, department: "Booking", owner: MIKA, next: [{ to: "Line-up steht", lag: 0 }] },
      { name: "Line-up steht", group: PROGRAM, kind: "milestone", department: "Booking", owner: MIKA, next: [{ to: "Flyer & Plakate gestalten", lag: 0 }, { to: "Vorverkauf startet", lag: 2 }, { to: "Technik-Wünsche der Acts einsammeln", lag: 1 }] },
      { name: "Ablaufplan mit Set-Zeiten", group: PROGRAM, kind: "task", durationDays: 5, department: "Ablauf", owner: SASCHA, next: [{ to: null, lag: 7 }] },
      { name: "Flyer & Plakate gestalten", group: PROMO, kind: "task", durationDays: 7, department: "Flyer & Plakate", owner: IVY, next: [{ to: "Flyer im Druck", lag: 0 }] },
      { name: "Flyer im Druck", group: PROMO, kind: "milestone", department: "Flyer & Plakate", owner: IVY, next: [{ to: "Plakatieren & Flyer verteilen", lag: 5 }], wobbly: true },
      { name: "Plakatieren & Flyer verteilen", group: PROMO, kind: "task", durationDays: 14, department: "Flyer & Plakate", next: [{ to: null, lag: 3 }] },
      { name: "Vorverkauf startet", group: PROMO, kind: "milestone", department: "Social Media", owner: LUCA, next: [{ to: "Line-up auf Social Media vorstellen", lag: 1 }] },
      { name: "Line-up auf Social Media vorstellen", group: PROMO, kind: "task", durationDays: 20, department: "Social Media", owner: LUCA, next: [{ to: null, lag: 5 }] },
      { name: "Leute fürs Awareness-Team finden", group: AWARENESS, kind: "task", durationDays: 21, department: "Awareness-Team", owner: JO, next: [{ to: "Briefing Awareness & Einlass", lag: 3 }] },
      { name: "Awareness-Konzept schreiben", group: AWARENESS, kind: "task", durationDays: 10, department: "Awareness-Team", owner: JO, next: [{ to: "Briefing Awareness & Einlass", lag: 0 }] },
      { name: "Briefing Awareness & Einlass", group: AWARENESS, kind: "milestone", department: "Awareness-Team", owner: ROBIN, next: [{ to: null, lag: 4 }] },
      { name: "Schichtplan für Einlass, Garderobe & Bar", group: AWARENESS, kind: "task", durationDays: 10, department: "Einlass & Garderobe", owner: ROBIN, next: [{ to: "Briefing Awareness & Einlass", lag: 0 }] },
      { name: "Budget und Eintrittspreise festlegen", group: MONEY, kind: "task", durationDays: 5, department: "Finanzen", owner: NOA, next: [{ to: "Vorverkauf startet", lag: 3 }] },
      { name: "GEMA & Versicherung erledigt", group: MONEY, kind: "milestone", department: "Finanzen", owner: NOA, next: [{ to: null, lag: 21 }] },
      { name: "Getränke mit dem Club absprechen", group: MONEY, kind: "task", durationDays: 5, department: "Bar", next: [{ to: null, lag: 14 }] },
      { name: "Wechselgeld & Abendkasse bereit", group: MONEY, kind: "milestone", department: "Finanzen", owner: NOA, next: [{ to: null, lag: 1 }] },
    ],
    planTodos: [
      { element: "Vertrag mit dem Club klären", text: "Miete oder Umsatzbeteiligung geklärt", owner: KIM, anchor: "end", daysBefore: 3 },
      { element: "Vertrag mit dem Club klären", text: "Haftung und Kaution geklärt", owner: NOA, anchor: "end", daysBefore: 2 },
      { element: "Line-up steht", text: "Gagen und Fahrtkosten abgesprochen", owner: MIKA, anchor: "start", daysBefore: 2 },
      { element: "Line-up steht", text: "Schlafplätze für Acts von auswärts gefunden", anchor: "start", daysBefore: 1 },
      { element: "Flyer im Druck", text: "Text und Datum von zwei Leuten gegengelesen", owner: LUCA, anchor: "start", daysBefore: 1 },
      { element: "Briefing Awareness & Einlass", text: "Rückzugsraum mit dem Club festgelegt", owner: JO, anchor: "start", daysBefore: 3 },
      { element: "Briefing Awareness & Einlass", text: "Notfallnummern ausgedruckt", owner: ROBIN, anchor: "start", daysBefore: 1 },
      { element: "Wechselgeld & Abendkasse bereit", text: "Kassenbuch und Stempel eingepackt", owner: NOA, anchor: "start", daysBefore: 1 },
    ],
    planNotes: [
      { element: "Flyer im Druck", author: IVY, text: "Die Druckerei braucht gerade länger. Falls es knapp wird, drucken wir im Copyshop." },
      { element: "Briefing Awareness & Einlass", author: JO, text: "Bitte das ganze Team einplanen, auch die späten Schichten." },
    ],
    ongoing: [
      {
        department: "Awareness-Team",
        todos: [
          { text: "Ohrstöpsel und Wasser besorgen", owner: JO, done: false },
          { text: "Westen oder Armbinden zählen", done: false },
          { text: "Erfahrungen vom letzten Mal sammeln", done: true },
        ],
        note: { author: JO, text: "Eine Schicht dauert höchstens drei Stunden." },
      },
      {
        department: "Social Media",
        todos: [
          { text: "Fotos von früheren Partys heraussuchen", owner: LUCA, done: false },
          { text: "Befreundete Kollektive ums Teilen bitten", done: false },
        ],
        note: { author: LUCA, text: "Keine Fotos von Gästen ohne deren Einverständnis." },
      },
    ],
    groupNotes: [{ group: PROGRAM, author: MIKA, text: "Ideen fürs Line-up bitte bis Ende der Woche hier sammeln." }],
    feedback: [],
    day: {
      tracks: ["Programm", "Technik & Aufbau", "Einlass & Awareness"],
      entries: [
        { track: "Technik & Aufbau", title: "Aufbau & Deko", start: "16:00", end: "18:30", place: "Großer Raum", group: LOCATION, person: { email: KIM }, checks: ["Deko hängt", "Notausgänge sind frei", { text: "Nebelmaschine mit dem Club geklärt", person: { email: ALEX } }] },
        { track: "Technik & Aufbau", title: "Soundcheck", start: "18:30", end: "20:30", place: "Großer Raum", group: LOCATION, person: { email: ALEX }, checks: ["DJ-Pult", "Live-Act", "Licht"] },
        { track: "Einlass & Awareness", title: "Briefing für alle Schichten", start: "21:00", end: "21:30", place: "Garderobe", group: AWARENESS, person: { email: ROBIN }, checks: ["Schichtplan hängt", "Notfallnummern verteilt"] },
        { track: "Einlass & Awareness", title: "Abendkasse aufbauen", start: "21:30", end: "22:00", place: "Eingang", group: MONEY, person: { email: NOA }, checks: ["Wechselgeld gezählt", "Gästeliste liegt bereit"] },
        { track: "Einlass & Awareness", title: "Türen auf", start: "22:00", place: "Eingang", group: AWARENESS, person: { email: ROBIN } },
        { track: "Programm", title: "Warm-up-Set", start: "22:00", end: "23:15", place: "Großer Raum", group: PROGRAM, person: { name: "DJ Beispiel" } },
        { track: "Programm", title: "Live-Act", start: "23:15", end: "23:59", approx: true, place: "Großer Raum", group: PROGRAM, person: { name: "Band Beispiel" } },
        { track: "Programm", title: "Sets nach Mitternacht", start: null, note: "0 bis 5 Uhr, alle 90 Minuten Wechsel.", group: PROGRAM, person: { email: SASCHA } },
        { track: "Technik & Aufbau", title: "Abbau & Aufräumen", start: null, note: "Ab 5 Uhr. Wer aufgebaut hat, darf schlafen.", checks: ["Deko abgebaut", "Pfand sortiert", "Fundsachen eingepackt"] },
      ],
      roles: [
        { title: "Abendleitung", task: "Ansprechperson für den Club, behält den Überblick.", mark: "Funkgerät 1", group: LOCATION, people: [{ email: KIM }] },
        { title: "Awareness-Team", task: "Ist ansprechbar, wenn es jemandem nicht gut geht.", mark: "Leuchtende Armbinde", group: AWARENESS, people: [{ email: JO }, { name: "Team Beispiel" }] },
        { title: "Abendkasse", task: "Eintritt, Stempel und Gästeliste.", group: MONEY, people: [{ email: NOA }] },
        { title: "Künstler:innen-Betreuung", task: "Empfang, Getränke, Schlafplätze.", group: PROGRAM },
      ],
    },
    collectives: [],
    preregistrations: [],
  };
}
