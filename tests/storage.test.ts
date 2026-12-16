import { describe, expect, it } from "vitest";
import { createSeedPlan } from "../src/seed";
import {
  ImportError,
  loadPlan,
  memoryStore,
  parsePlan,
  savePlan,
  serialisePlan,
} from "../src/storage";
import type { Plan } from "../src/types";

describe("saved plans", () => {
  it("round-trips a plan through JSON", () => {
    const plan = sample();
    const again = parsePlan(serialisePlan(plan));
    expect(again).toEqual(plan);
  });

  it("loads the seed when nothing is stored and when the stored text is broken", () => {
    const empty = memoryStore();
    const seeded = loadPlan(empty, "2026-12-16");
    expect(seeded.modules.map((module) => module.code)).toContain("MT201S");
    expect(seeded.settings.firstExamDate).toBe("2027-01-09");

    const broken = memoryStore("{");
    expect(loadPlan(broken, "2026-12-16").modules).toHaveLength(6);

    savePlan(empty, seeded);
    expect(loadPlan(empty, "2027-02-01")).toEqual(seeded);
  });

  it("rejects a file that is not a plan", () => {
    expect(() => parsePlan("not json")).toThrow(ImportError);
    expect(() => parsePlan("null")).toThrow(/JSON object/);
    const plan = sample();
    expect(() => parsePlan(JSON.stringify({ ...plan, version: 2 }))).toThrow(/version/);
    expect(() =>
      parsePlan(swap(plan, { settings: { ...plan.settings, firstExamDate: "2027-02-31" } })),
    ).toThrow(/First exam date/);
    expect(() =>
      parsePlan(
        swap(plan, {
          assignments: [
            {
              id: "orphan",
              moduleId: "missing",
              title: "Sheet",
              dueDate: "2027-01-02",
              done: false,
            },
          ],
        }),
      ),
    ).toThrow(/module that is not in the file/);
    expect(() =>
      parsePlan(
        swap(plan, {
          sessions: [
            {
              id: plan.modules[0].id,
              moduleId: plan.modules[0].id,
              date: "2026-12-14",
              minutes: 60,
              focus: "Review notes",
              done: false,
              generated: true,
            },
          ],
        }),
      ),
    ).toThrow(/used more than once/);
    expect(() =>
      parsePlan(swap(plan, { settings: { ...plan.settings, hoursPerWeek: 0 } })),
    ).toThrow(/Hours per week/);
    expect(() =>
      parsePlan(swap(plan, { settings: { ...plan.settings, sessionMinutes: 50 } })),
    ).toThrow(/Session length/);
    expect(() =>
      parsePlan(swap(plan, { modules: Array.from({ length: 301 }, () => plan.modules[0]) })),
    ).toThrow(/Too many modules/);
  });
});

function sample(): Plan {
  const plan = createSeedPlan("2026-12-16");
  plan.modules[0] = { ...plan.modules[0], title: "" };
  plan.assignments = [
    {
      id: "assignment-1",
      moduleId: plan.modules[1].id,
      title: "Problem sheet",
      dueDate: "2026-12-18",
      done: false,
    },
  ];
  plan.exams = [{ id: "exam-1", moduleId: plan.modules[0].id, label: "", date: "2027-01-20" }];
  return plan;
}

function swap(plan: Plan, patch: Record<string, unknown>): string {
  return JSON.stringify({ ...plan, ...patch });
}
