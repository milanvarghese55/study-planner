import { describe, expect, it } from "vitest";
import { reducePlan } from "../src/reducer";
import { createSeedPlan } from "../src/seed";

describe("plan updates", () => {
  it("adds, edits, and deletes a module together with its work", () => {
    let plan = createSeedPlan("2026-12-16");
    plan = reducePlan(plan, {
      type: "add-module",
      id: "new",
      code: " cs310 ",
      title: "  ",
      colour: "#112233",
    });
    expect(plan.modules.at(-1)).toMatchObject({
      id: "new",
      code: "CS310",
      title: "",
      colour: "#112233",
    });

    plan = reducePlan(plan, {
      type: "add-assignment",
      id: "work",
      moduleId: "new",
      title: "  Essay  ",
      dueDate: "2027-03-01",
    });
    plan = reducePlan(plan, {
      type: "add-exam",
      id: "paper",
      moduleId: "new",
      label: "",
      date: "2027-05-10",
    });
    plan = reducePlan(plan, {
      type: "add-session",
      id: "sit",
      moduleId: "new",
      date: "2026-12-16",
      minutes: 45,
      focus: "",
    });
    expect(
      plan.sessions.some(
        (session) => session.id === "sit" && session.focus === "Review notes" && !session.generated,
      ),
    ).toBe(true);

    plan = reducePlan(plan, { type: "delete-module", id: "new" });
    expect(plan.modules.some((module) => module.id === "new")).toBe(false);
    expect(plan.assignments.some((assignment) => assignment.id === "work")).toBe(false);
    expect(plan.exams.some((exam) => exam.id === "paper")).toBe(false);
    expect(plan.sessions.some((session) => session.id === "sit")).toBe(false);
  });

  it("ignores a blank code, a bad date, and a pace outside the allowed range", () => {
    const plan = createSeedPlan("2026-12-16");
    expect(
      reducePlan(plan, { type: "add-module", id: "x", code: " ", title: "", colour: "#112233" }),
    ).toBe(plan);
    expect(reducePlan(plan, { type: "set-first-exam", date: "2027-02-31" })).toBe(plan);
    expect(reducePlan(plan, { type: "set-pace", hoursPerWeek: 80, sessionMinutes: 60 })).toBe(plan);
    const moved = reducePlan(plan, { type: "set-first-exam", date: "2027-01-12" });
    expect(moved.settings.firstExamDate).toBe("2027-01-12");
  });

  it("rebuilds a week without taking ids that are already in use", () => {
    const plan = createSeedPlan("2026-12-16");
    const kept = plan.sessions[0];
    const marked = reducePlan(plan, { type: "toggle-session", id: kept.id });
    const rebuilt = reducePlan(marked, {
      type: "generate-week",
      weekStart: "2026-12-16",
      today: "2026-12-16",
      ids: [kept.id, "fresh-1", "fresh-2", "fresh-3", "fresh-4", "fresh-5", "fresh-6", "fresh-7"],
    });
    expect(rebuilt.sessions.filter((session) => session.id === kept.id)).toHaveLength(1);
    expect(rebuilt.sessions.find((session) => session.id === kept.id)?.done).toBe(true);
    expect(rebuilt.sessions.some((session) => session.id === "fresh-1")).toBe(true);
    expect(
      rebuilt.sessions.filter(
        (session) => session.date >= "2026-12-14" && session.date <= "2026-12-20",
      ).length,
    ).toBeGreaterThan(1);
  });

  it("marks an assignment done", () => {
    let plan = createSeedPlan("2026-12-16");
    plan = reducePlan(plan, {
      type: "add-assignment",
      id: "sheet",
      moduleId: "module-cs210",
      title: "Sheet",
      dueDate: "2026-12-20",
    });
    plan = reducePlan(plan, { type: "toggle-assignment", id: "sheet" });
    expect(plan.assignments[0].done).toBe(true);
    plan = reducePlan(plan, {
      type: "update-assignment",
      id: "sheet",
      moduleId: "module-cs220",
      title: "Sheet 2",
      dueDate: "2026-12-22",
    });
    expect(plan.assignments[0]).toMatchObject({
      moduleId: "module-cs220",
      title: "Sheet 2",
      done: true,
    });
  });
});
