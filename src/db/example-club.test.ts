import { describe, expect, it } from "vitest";
import { dateToDay } from "../lib/plan-days";
import { validateDayTemplate } from "../lib/day-plan";
import { computePlan, type PlanElementInput, type PlanLinkInput } from "../lib/plan-engine";
import { clubExample, exampleEventDate } from "./example-club";
import { templatePlacement, TEST_MEMBERS } from "./seed";

const WEEK = ["2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07", "2027-01-08", "2027-01-09", "2027-01-10"];

describe("exampleEventDate", () => {
  it("is a Saturday nine to ten weeks ahead", () => {
    for (const today of WEEK) {
      const date = exampleEventDate(today);
      expect(new Date(`${date}T00:00:00Z`).getUTCDay(), today).toBe(6);
      expect(dateToDay(date, today), today).toBeGreaterThanOrEqual(63);
      expect(dateToDay(date, today), today).toBeLessThan(70);
    }
  });
});

describe("clubExample", () => {
  const data = clubExample("2027-01-04");
  const emails = new Set(TEST_MEMBERS.map((member) => member.email));
  const departments = new Set(data.departments.map((department) => department.name));
  const groups = new Set(data.workingGroups.map((group) => group.name));
  const elements = new Set(data.plan.map((element) => element.name));

  it("starts without anything late, whatever the weekday of the setup", () => {
    for (const today of WEEK) {
      const example = clubExample(today);
      const inputs: PlanElementInput[] = example.plan.map((element, index) => ({
        id: element.name,
        name: element.name,
        kind: element.kind,
        durationDays: element.durationDays ?? 0,
        placement: element.placement ?? templatePlacement(element),
        fixedDay: null,
        fixedOffsetDays: null,
        freeStartDay: null,
        done: false,
        doneDay: null,
        wobbly: element.wobbly ?? false,
        sortOrder: index,
      }));
      const links: PlanLinkInput[] = example.plan.flatMap((element) =>
        element.next.map((link) => ({ fromId: element.name, toId: link.to, lagDays: link.lag }))
      );
      const plan = computePlan(inputs, links, dateToDay(today, example.edition.dDay));
      expect(plan.counts.late, today).toBe(0);
    }
  });

  it("only refers to people, departments, groups and elements that exist", () => {
    const text = JSON.stringify(data);
    for (const email of text.match(/[\w.]+@[\w.]+/g) ?? []) expect(emails, email).toContain(email);
    for (const group of data.workingGroups) for (const name of group.departments) expect(departments).toContain(name);
    for (const membership of data.memberships) for (const name of membership.groups) expect(groups).toContain(name);
    for (const element of data.plan) {
      expect(groups).toContain(element.group);
      if (element.department) expect(departments).toContain(element.department);
      for (const link of element.next) if (link.to !== null) expect(elements).toContain(link.to);
    }
    for (const entry of [...data.planTodos, ...data.planNotes]) expect(elements).toContain(entry.element);
    for (const item of data.meeting.items) if (item.department) expect(departments).toContain(item.department);
    for (const entry of data.ongoing) expect(departments).toContain(entry.department);
    for (const note of data.groupNotes) expect(groups).toContain(note.group);
    for (const entry of [...data.day.entries, ...data.day.roles]) if (entry.group) expect(groups).toContain(entry.group);
  });

  it("has a valid day plan and does not mention the Krachparade", () => {
    expect(validateDayTemplate(data.day)).toEqual([]);
    expect(JSON.stringify(data)).not.toMatch(/Krachparade|Demo|KVR/);
  });
});
