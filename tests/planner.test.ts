import { describe, expect, it } from "vitest";
import { addDays } from "../src/dates";
import {
  allocateByWeight,
  applyGeneratedWeek,
  focusFor,
  generateWeekPlan,
  moduleDeadlines,
  mostUrgent,
  sessionCount,
  weightForDays,
} from "../src/planner";
import { createSeedPlan } from "../src/seed";
import type { Module, StudySession } from "../src/types";
import { SEEDED_MODULE_CODES } from "../src/types";

const modules: Module[] = [
  { id: "cs210", code: "CS210", title: "", colour: "#1F6B4A" },
  { id: "cs220", code: "CS220", title: "", colour: "#C4622D" },
];

describe("weekly study plan", () => {
  it("gives more sessions to the closer deadline", () => {
    const sessions = generateWeekPlan({
      modules,
      assignments: [
        {
          id: "sheet",
          moduleId: "cs220",
          title: "Problem sheet",
          dueDate: "2026-12-18",
          done: false,
        },
      ],
      exams: [{ id: "paper", moduleId: "cs210", label: "", date: "2027-01-09" }],
      weekStart: "2026-12-14",
      today: "2026-12-16",
      hoursPerWeek: 8,
      sessionMinutes: 60,
    });

    expect(count(sessions, "cs220")).toBe(6);
    expect(count(sessions, "cs210")).toBe(2);
    expect(
      sessions
        .filter((session) => session.moduleId === "cs220")
        .every((session) => session.focus === "Problem sheet"),
    ).toBe(true);
    expect(
      sessions
        .filter((session) => session.moduleId === "cs210")
        .every((session) => session.focus === "Exam revision"),
    ).toBe(true);
    expect(
      sessions.every((session) => session.date >= "2026-12-14" && session.date <= "2026-12-20"),
    ).toBe(true);
    expect(sessions.every((session) => session.generated && !session.done)).toBe(true);
    expect(maxOnOneDay(sessions)).toBeLessThanOrEqual(2);
    expect(noModuleTwiceOnADay(sessions)).toBe(true);
  });

  it("weights overdue coursework above a distant exam", () => {
    const sessions = generateWeekPlan({
      modules,
      assignments: [
        { id: "late", moduleId: "cs220", title: "Lab", dueDate: "2026-12-10", done: false },
      ],
      exams: [{ id: "paper", moduleId: "cs210", label: "Exam", date: "2027-01-15" }],
      weekStart: "2026-12-14",
      today: "2026-12-16",
      hoursPerWeek: 8,
      sessionMinutes: 60,
    });
    expect(count(sessions, "cs220")).toBeGreaterThan(count(sessions, "cs210"));
    expect(sessions.find((session) => session.moduleId === "cs220")?.focus).toBe("Finish: Lab");
  });

  it("ignores a finished assignment and an exam that has already happened", () => {
    const items = moduleDeadlines(
      "cs210",
      [
        { id: "done", moduleId: "cs210", title: "Done sheet", dueDate: "2026-12-01", done: true },
        { id: "open", moduleId: "cs210", title: "Open sheet", dueDate: "2026-12-20", done: false },
      ],
      [
        { id: "old", moduleId: "cs210", label: "", date: "2026-12-01" },
        { id: "next", moduleId: "cs210", label: "", date: "2027-01-09" },
      ],
      "2026-12-16",
    );
    expect(items.map((item) => item.title).sort()).toEqual(["Exam", "Open sheet"]);
    expect(mostUrgent(items)?.title).toBe("Open sheet");
    expect(weightForDays(null)).toBe(1);
    expect(weightForDays(-1)).toBe(17);
    expect(weightForDays(0)).toBe(11);
  });

  it("splits equal weights with the largest remainder and never drops a session", () => {
    const counts = allocateByWeight([1, 1, 1, 1, 1, 1], 8);
    expect(counts).toEqual([2, 2, 1, 1, 1, 1]);
    expect(counts.reduce((sum, count) => sum + count, 0)).toBe(8);
    expect(sessionCount(8, 60)).toBe(8);
    expect(sessionCount(40, 30)).toBe(21);
    expect(sessionCount(0, 60)).toBe(0);
  });

  it("spreads one module across the week instead of stacking Monday", () => {
    const only = generateWeekPlan({
      modules: [modules[0]],
      assignments: [],
      exams: [],
      weekStart: "2026-12-14",
      today: "2026-12-16",
      hoursPerWeek: 8,
      sessionMinutes: 60,
    });
    expect(only).toHaveLength(8);
    expect(new Set(only.map((session) => session.date)).size).toBe(7);
    expect(maxOnOneDay(only)).toBe(2);
    expect(only.every((session) => session.focus === "Review notes")).toBe(true);
  });

  it("keeps finished and handwritten sessions when a week is rebuilt", () => {
    const done: StudySession = {
      id: "done",
      moduleId: "cs210",
      date: "2026-12-14",
      minutes: 60,
      focus: "Exam revision",
      done: true,
      generated: true,
    };
    const unfinished: StudySession = {
      id: "old",
      moduleId: "cs210",
      date: "2026-12-15",
      minutes: 60,
      focus: "Review notes",
      done: false,
      generated: true,
    };
    const manual: StudySession = {
      id: "mine",
      moduleId: "cs220",
      date: "2026-12-16",
      minutes: 45,
      focus: "Notes",
      done: false,
      generated: false,
    };
    const otherWeek: StudySession = {
      id: "next",
      moduleId: "cs210",
      date: "2026-12-21",
      minutes: 60,
      focus: "Review notes",
      done: false,
      generated: true,
    };
    const generated: StudySession[] = [
      {
        id: "new",
        moduleId: "cs220",
        date: "2026-12-17",
        minutes: 60,
        focus: "Problem sheet",
        done: false,
        generated: true,
      },
    ];
    const next = applyGeneratedWeek([done, unfinished, manual, otherWeek], generated, "2026-12-14");
    expect(next.map((session) => session.id).sort()).toEqual(["done", "mine", "new", "next"]);
  });

  it("seeds the six codes with no titles and an even week", () => {
    const plan = createSeedPlan("2026-12-16");
    expect(plan.modules.map((module) => module.code)).toEqual([...SEEDED_MODULE_CODES]);
    expect(plan.modules.every((module) => module.title === "")).toBe(true);
    expect(plan.assignments).toEqual([]);
    expect(plan.exams).toEqual([]);
    expect(plan.settings.firstExamDate).toBe("2027-01-09");
    expect(plan.sessions).toHaveLength(8);
    expect(
      plan.sessions.every(
        (session) => session.date >= "2026-12-14" && session.date <= "2026-12-20",
      ),
    ).toBe(true);
    expect(count(plan.sessions, "module-cs210")).toBe(2);
    expect(count(plan.sessions, "module-cs220")).toBe(2);
    expect(count(plan.sessions, "module-mt201s")).toBe(1);
    expect(focusFor(null)).toBe("Review notes");
    expect(addDays("2026-12-14", 6)).toBe("2026-12-20");
  });
});

function count(sessions: StudySession[], moduleId: string): number {
  return sessions.filter((session) => session.moduleId === moduleId).length;
}

function maxOnOneDay(sessions: StudySession[]): number {
  const loads = new Map<string, number>();
  for (const session of sessions) loads.set(session.date, (loads.get(session.date) ?? 0) + 1);
  return Math.max(...loads.values());
}

function noModuleTwiceOnADay(sessions: StudySession[]): boolean {
  const seen = new Set<string>();
  for (const session of sessions) {
    const key = `${session.date}:${session.moduleId}`;
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}
