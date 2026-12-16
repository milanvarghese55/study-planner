import { isValidIsoDate, startOfWeek } from "./dates";
import { applyGeneratedWeek, generateWeekPlan } from "./planner";
import type { IsoDate, Plan, StudySession } from "./types";
import { SESSION_LENGTHS } from "./types";

export type Action =
  | { type: "replace"; plan: Plan }
  | { type: "add-module"; id: string; code: string; title: string; colour: string }
  | { type: "update-module"; id: string; code: string; title: string; colour: string }
  | { type: "delete-module"; id: string }
  | { type: "add-assignment"; id: string; moduleId: string; title: string; dueDate: string }
  | { type: "update-assignment"; id: string; moduleId: string; title: string; dueDate: string }
  | { type: "toggle-assignment"; id: string }
  | { type: "delete-assignment"; id: string }
  | { type: "add-exam"; id: string; moduleId: string; label: string; date: string }
  | { type: "update-exam"; id: string; moduleId: string; label: string; date: string }
  | { type: "delete-exam"; id: string }
  | {
      type: "add-session";
      id: string;
      moduleId: string;
      date: string;
      minutes: number;
      focus: string;
    }
  | { type: "toggle-session"; id: string }
  | { type: "delete-session"; id: string }
  | { type: "set-first-exam"; date: string }
  | { type: "set-pace"; hoursPerWeek: number; sessionMinutes: number }
  | { type: "generate-week"; weekStart: string; today: string; ids: string[] };

export function reducePlan(plan: Plan, action: Action): Plan {
  switch (action.type) {
    case "replace":
      return action.plan.version === 1 ? action.plan : plan;
    case "add-module":
      return addModule(plan, action);
    case "update-module":
      return updateModule(plan, action);
    case "delete-module":
      return deleteModule(plan, action.id);
    case "add-assignment":
      return addAssignment(plan, action);
    case "update-assignment":
      return updateAssignment(plan, action);
    case "toggle-assignment":
      return toggleAssignment(plan, action.id);
    case "delete-assignment":
      return {
        ...plan,
        assignments: plan.assignments.filter((assignment) => assignment.id !== action.id),
      };
    case "add-exam":
      return addExam(plan, action);
    case "update-exam":
      return updateExam(plan, action);
    case "delete-exam":
      return { ...plan, exams: plan.exams.filter((exam) => exam.id !== action.id) };
    case "add-session":
      return addSession(plan, action);
    case "toggle-session":
      return mapSession(plan, action.id, (session) => ({ ...session, done: !session.done }));
    case "delete-session":
      return { ...plan, sessions: plan.sessions.filter((session) => session.id !== action.id) };
    case "set-first-exam":
      if (!isValidIsoDate(action.date)) return plan;
      return { ...plan, settings: { ...plan.settings, firstExamDate: action.date } };
    case "set-pace":
      return setPace(plan, action.hoursPerWeek, action.sessionMinutes);
    case "generate-week":
      return generateWeek(plan, action);
    default:
      return plan;
  }
}

function addModule(plan: Plan, action: Extract<Action, { type: "add-module" }>): Plan {
  const code = cleanCode(action.code);
  const colour = cleanColour(action.colour);
  if (!code || !colour || !action.id || hasId(plan, action.id)) return plan;
  return {
    ...plan,
    modules: [
      ...plan.modules,
      { id: action.id, code, title: cleanText(action.title, 120), colour },
    ],
  };
}

function updateModule(plan: Plan, action: Extract<Action, { type: "update-module" }>): Plan {
  const code = cleanCode(action.code);
  const colour = cleanColour(action.colour);
  if (!code || !colour) return plan;
  const index = plan.modules.findIndex((module) => module.id === action.id);
  if (index < 0) return plan;
  const modules = plan.modules.slice();
  modules[index] = { ...modules[index], code, title: cleanText(action.title, 120), colour };
  return { ...plan, modules };
}

function deleteModule(plan: Plan, id: string): Plan {
  if (!plan.modules.some((module) => module.id === id)) return plan;
  return {
    ...plan,
    modules: plan.modules.filter((module) => module.id !== id),
    assignments: plan.assignments.filter((assignment) => assignment.moduleId !== id),
    exams: plan.exams.filter((exam) => exam.moduleId !== id),
    sessions: plan.sessions.filter((session) => session.moduleId !== id),
  };
}

function addAssignment(plan: Plan, action: Extract<Action, { type: "add-assignment" }>): Plan {
  const title = cleanText(action.title, 120);
  if (!title || !isValidIsoDate(action.dueDate) || !hasModule(plan, action.moduleId)) return plan;
  if (!action.id || hasId(plan, action.id)) return plan;
  return {
    ...plan,
    assignments: [
      ...plan.assignments,
      { id: action.id, moduleId: action.moduleId, title, dueDate: action.dueDate, done: false },
    ],
  };
}

function updateAssignment(
  plan: Plan,
  action: Extract<Action, { type: "update-assignment" }>,
): Plan {
  const title = cleanText(action.title, 120);
  if (!title || !isValidIsoDate(action.dueDate) || !hasModule(plan, action.moduleId)) return plan;
  const index = plan.assignments.findIndex((assignment) => assignment.id === action.id);
  if (index < 0) return plan;
  const assignments = plan.assignments.slice();
  assignments[index] = {
    ...assignments[index],
    moduleId: action.moduleId,
    title,
    dueDate: action.dueDate,
  };
  return { ...plan, assignments };
}

function toggleAssignment(plan: Plan, id: string): Plan {
  const index = plan.assignments.findIndex((assignment) => assignment.id === id);
  if (index < 0) return plan;
  const assignments = plan.assignments.slice();
  assignments[index] = { ...assignments[index], done: !assignments[index].done };
  return { ...plan, assignments };
}

function addExam(plan: Plan, action: Extract<Action, { type: "add-exam" }>): Plan {
  if (!isValidIsoDate(action.date) || !hasModule(plan, action.moduleId)) return plan;
  if (!action.id || hasId(plan, action.id)) return plan;
  return {
    ...plan,
    exams: [
      ...plan.exams,
      {
        id: action.id,
        moduleId: action.moduleId,
        label: cleanText(action.label, 120),
        date: action.date,
      },
    ],
  };
}

function updateExam(plan: Plan, action: Extract<Action, { type: "update-exam" }>): Plan {
  if (!isValidIsoDate(action.date) || !hasModule(plan, action.moduleId)) return plan;
  const index = plan.exams.findIndex((exam) => exam.id === action.id);
  if (index < 0) return plan;
  const exams = plan.exams.slice();
  exams[index] = {
    ...exams[index],
    moduleId: action.moduleId,
    label: cleanText(action.label, 120),
    date: action.date,
  };
  return { ...plan, exams };
}

function addSession(plan: Plan, action: Extract<Action, { type: "add-session" }>): Plan {
  if (!isValidIsoDate(action.date) || !hasModule(plan, action.moduleId)) return plan;
  if (!isSessionLength(action.minutes) || !action.id || hasId(plan, action.id)) return plan;
  const focus = cleanText(action.focus, 160) || "Review notes";
  const session: StudySession = {
    id: action.id,
    moduleId: action.moduleId,
    date: action.date,
    minutes: action.minutes,
    focus,
    done: false,
    generated: false,
  };
  return { ...plan, sessions: [...plan.sessions, session] };
}

function setPace(plan: Plan, hoursPerWeek: number, sessionMinutes: number): Plan {
  if (!Number.isInteger(hoursPerWeek) || hoursPerWeek < 1 || hoursPerWeek > 40) return plan;
  if (!isSessionLength(sessionMinutes)) return plan;
  return { ...plan, settings: { ...plan.settings, hoursPerWeek, sessionMinutes } };
}

function generateWeek(plan: Plan, action: Extract<Action, { type: "generate-week" }>): Plan {
  if (!isValidIsoDate(action.weekStart) || !isValidIsoDate(action.today)) return plan;
  const weekStart = startOfWeek(action.weekStart);
  const generated = generateWeekPlan({
    modules: plan.modules,
    assignments: plan.assignments,
    exams: plan.exams,
    weekStart,
    today: action.today,
    hoursPerWeek: plan.settings.hoursPerWeek,
    sessionMinutes: plan.settings.sessionMinutes,
  });
  const used = new Set(plan.sessions.map((session) => session.id));
  const withIds = generated.map((session, index) => {
    const preferred = action.ids[index];
    const id = preferred && !used.has(preferred) ? preferred : freshId(used, weekStart, index);
    used.add(id);
    return { ...session, id };
  });
  return { ...plan, sessions: applyGeneratedWeek(plan.sessions, withIds, weekStart) };
}

function freshId(used: Set<string>, weekStart: IsoDate, index: number): string {
  let n = index;
  let id = `session-${weekStart}-${n}`;
  while (used.has(id)) {
    n += 1;
    id = `session-${weekStart}-${n}`;
  }
  return id;
}

function mapSession(plan: Plan, id: string, update: (session: StudySession) => StudySession): Plan {
  const index = plan.sessions.findIndex((session) => session.id === id);
  if (index < 0) return plan;
  const sessions = plan.sessions.slice();
  sessions[index] = update(sessions[index]);
  return { ...plan, sessions };
}

function hasModule(plan: Plan, moduleId: string): boolean {
  return plan.modules.some((module) => module.id === moduleId);
}

function hasId(plan: Plan, id: string): boolean {
  return (
    plan.modules.some((module) => module.id === id) ||
    plan.assignments.some((assignment) => assignment.id === id) ||
    plan.exams.some((exam) => exam.id === id) ||
    plan.sessions.some((session) => session.id === id)
  );
}

function cleanCode(code: string): string {
  return code.trim().toUpperCase().slice(0, 20);
}

function cleanText(text: string, max: number): string {
  return text.trim().slice(0, max);
}

function cleanColour(colour: string): string | null {
  if (!/^#[0-9a-fA-F]{6}$/.test(colour)) return null;
  return colour.toUpperCase();
}

function isSessionLength(minutes: number): minutes is (typeof SESSION_LENGTHS)[number] {
  return SESSION_LENGTHS.includes(minutes as (typeof SESSION_LENGTHS)[number]);
}
