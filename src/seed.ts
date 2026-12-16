import { startOfWeek } from "./dates";
import { generateWeekPlan } from "./planner";
import {
  DEFAULT_FIRST_EXAM,
  DEFAULT_HOURS_PER_WEEK,
  DEFAULT_SESSION_MINUTES,
  MODULE_COLOURS,
  SEEDED_MODULE_CODES,
  type IsoDate,
  type Module,
  type Plan,
} from "./types";

export function moduleIdForCode(code: string): string {
  return `module-${code.toLowerCase()}`;
}

export function nextColour(modules: Module[]): string {
  const used = new Set(modules.map((module) => module.colour.toLowerCase()));
  const free = MODULE_COLOURS.find((colour) => !used.has(colour.toLowerCase()));
  if (free) return free;
  return MODULE_COLOURS[modules.length % MODULE_COLOURS.length] ?? MODULE_COLOURS[0];
}

/**
 * The 2026–27 codes only. Titles, assignment dates, and module exam dates are
 * left blank on purpose: those facts were not known when the app was seeded.
 * The first visit also builds an even week, because nothing is closer yet.
 */
export function createSeedPlan(today: IsoDate): Plan {
  const modules: Module[] = SEEDED_MODULE_CODES.map((code, index) => ({
    id: moduleIdForCode(code),
    code,
    title: "",
    colour: MODULE_COLOURS[index] ?? MODULE_COLOURS[0],
  }));
  const settings = {
    firstExamDate: DEFAULT_FIRST_EXAM,
    hoursPerWeek: DEFAULT_HOURS_PER_WEEK,
    sessionMinutes: DEFAULT_SESSION_MINUTES,
  };
  const weekStart = startOfWeek(today);
  const sessions = generateWeekPlan({
    modules,
    assignments: [],
    exams: [],
    weekStart,
    today,
    hoursPerWeek: settings.hoursPerWeek,
    sessionMinutes: settings.sessionMinutes,
    createId: (index) => `session-${weekStart}-${index}`,
  });
  return {
    version: 1,
    settings,
    modules,
    assignments: [],
    exams: [],
    sessions,
  };
}

export function displayModuleTitle(title: string): string {
  const trimmed = title.trim();
  return trimmed.length > 0 ? trimmed : "Title not set";
}

export function hasModuleTitle(title: string): boolean {
  return title.trim().length > 0;
}
