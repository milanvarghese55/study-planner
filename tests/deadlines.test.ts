import { describe, expect, it } from "vitest";
import { filterDeadlines, flagSummary, listDeadlines } from "../src/deadlines";
import { progressPercent, sessionProgress, taskProgress } from "../src/progress";
import { createSeedPlan } from "../src/seed";

describe("deadlines and progress", () => {
  it("flags overdue coursework and treats a past exam as past", () => {
    const plan = createSeedPlan("2026-12-16");
    plan.assignments = [
      { id: "late", moduleId: "module-cs210", title: "Lab", dueDate: "2026-12-14", done: false },
      { id: "soon", moduleId: "module-cs220", title: "Sheet", dueDate: "2026-12-20", done: false },
      { id: "later", moduleId: "module-cs265", title: "Essay", dueDate: "2027-02-01", done: false },
      { id: "edge", moduleId: "module-cs285", title: "Quiz", dueDate: "2026-12-23", done: false },
      {
        id: "finished",
        moduleId: "module-st221",
        title: "Notes",
        dueDate: "2026-12-10",
        done: true,
      },
    ];
    plan.exams = [
      { id: "old", moduleId: "module-cs210", label: "", date: "2026-12-01" },
      { id: "today", moduleId: "module-mt201s", label: "Final", date: "2026-12-16" },
    ];

    const rows = listDeadlines(plan, "2026-12-16");
    const byId = new Map(rows.map((row) => [row.id, row.status]));
    expect(byId.get("late")).toBe("overdue");
    expect(byId.get("soon")).toBe("soon");
    expect(byId.get("edge")).toBe("soon");
    expect(byId.get("later")).toBe("later");
    expect(byId.get("finished")).toBe("done");
    expect(byId.get("old")).toBe("past");
    expect(byId.get("today")).toBe("today");
    expect(rows[0].status).toBe("overdue");

    expect(filterDeadlines(rows, "open").map((row) => row.id)).toEqual([
      "late",
      "today",
      "soon",
      "edge",
      "later",
    ]);
    expect(
      filterDeadlines(rows, "soon")
        .map((row) => row.id)
        .sort(),
    ).toEqual(["edge", "soon", "today"]);
    expect(filterDeadlines(rows, "overdue").map((row) => row.id)).toEqual(["late"]);
    expect(flagSummary(rows)).toBe("1 overdue · 3 due soon");
  });

  it("counts sessions inside the week and tasks that are done", () => {
    const plan = createSeedPlan("2026-12-16");
    plan.sessions = [
      ...plan.sessions.map((session, index) => ({ ...session, done: index === 0 })),
      {
        id: "outside",
        moduleId: "module-cs210",
        date: "2026-12-21",
        minutes: 60,
        focus: "Review notes",
        done: true,
        generated: true,
      },
    ];
    plan.assignments = [
      { id: "a", moduleId: "module-cs210", title: "A", dueDate: "2027-01-01", done: true },
      { id: "b", moduleId: "module-cs220", title: "B", dueDate: "2027-01-02", done: false },
    ];
    expect(sessionProgress(plan.sessions, "2026-12-14")).toEqual({ done: 1, total: 8 });
    expect(taskProgress(plan.assignments)).toEqual({ done: 1, total: 2 });
    expect(progressPercent({ done: 1, total: 8 })).toBe(13);
    expect(progressPercent({ done: 0, total: 0 })).toBe(0);
    expect(flagSummary([])).toBe("No deadlines yet.");
  });
});
