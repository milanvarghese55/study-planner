import { isValidIsoDate } from "./dates";
import { createSeedPlan } from "./seed";
import {
  PLAN_VERSION,
  SESSION_LENGTHS,
  STORAGE_KEY,
  type Assignment,
  type Exam,
  type Module,
  type Plan,
  type Settings,
  type StudySession,
} from "./types";

const MAX_ITEMS = 300;
const MAX_ID = 80;
const MAX_CODE = 20;
const MAX_TITLE = 120;
const MAX_FOCUS = 160;

export class ImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImportError";
  }
}

type Store = Pick<Storage, "getItem" | "setItem">;

export function loadPlan(storage: Pick<Storage, "getItem">, today: string): Plan {
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) return createSeedPlan(today);
  try {
    return parsePlan(raw);
  } catch {
    return createSeedPlan(today);
  }
}

export function savePlan(storage: Pick<Storage, "setItem">, plan: Plan): void {
  storage.setItem(STORAGE_KEY, serialisePlan(plan));
}

export function serialisePlan(plan: Plan): string {
  const file: Plan = {
    version: PLAN_VERSION,
    settings: {
      firstExamDate: plan.settings.firstExamDate,
      hoursPerWeek: plan.settings.hoursPerWeek,
      sessionMinutes: plan.settings.sessionMinutes,
    },
    modules: plan.modules.map((module) => ({
      id: module.id,
      code: module.code,
      title: module.title,
      colour: module.colour,
    })),
    assignments: plan.assignments.map((assignment) => ({
      id: assignment.id,
      moduleId: assignment.moduleId,
      title: assignment.title,
      dueDate: assignment.dueDate,
      done: assignment.done,
    })),
    exams: plan.exams.map((exam) => ({
      id: exam.id,
      moduleId: exam.moduleId,
      label: exam.label,
      date: exam.date,
    })),
    sessions: plan.sessions.map((session) => ({
      id: session.id,
      moduleId: session.moduleId,
      date: session.date,
      minutes: session.minutes,
      focus: session.focus,
      done: session.done,
      generated: session.generated,
    })),
  };
  return `${JSON.stringify(file, null, 2)}\n`;
}

export function parsePlan(json: string): Plan {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new ImportError("That file is not valid JSON.");
  }
  if (!isRecord(parsed)) throw new ImportError("The plan file must be a JSON object.");
  if (parsed.version !== PLAN_VERSION) {
    throw new ImportError("This file is from a different version of Study desk.");
  }

  const settings = readSettings(parsed.settings);
  const modules = readList(parsed.modules, "modules", readModule);
  const moduleIds = new Set(modules.map((module) => module.id));
  const assignments = readList(parsed.assignments, "assignments", (value) =>
    readAssignment(value, moduleIds),
  );
  const exams = readList(parsed.exams, "exams", (value) => readExam(value, moduleIds));
  const sessions = readList(parsed.sessions, "sessions", (value) => readSession(value, moduleIds));

  const ids = new Set<string>();
  for (const id of [
    ...modules.map((item) => item.id),
    ...assignments.map((item) => item.id),
    ...exams.map((item) => item.id),
    ...sessions.map((item) => item.id),
  ]) {
    if (ids.has(id)) throw new ImportError(`The id “${id}” is used more than once.`);
    ids.add(id);
  }

  return { version: PLAN_VERSION, settings, modules, assignments, exams, sessions };
}

export function exportFilename(today: string): string {
  return `study-desk-${today}.json`;
}

export function memoryStore(initial?: string): Store & { snapshot(): string | null } {
  const map = new Map<string, string>();
  if (initial !== undefined) map.set(STORAGE_KEY, initial);
  return {
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
    snapshot() {
      return map.get(STORAGE_KEY) ?? null;
    },
  };
}

function readSettings(value: unknown): Settings {
  if (!isRecord(value)) throw new ImportError("Settings are missing.");
  const firstExamDate = readDate(value.firstExamDate, "First exam date");
  const hoursPerWeek = readInteger(value.hoursPerWeek, "Hours per week");
  if (hoursPerWeek < 1 || hoursPerWeek > 40) {
    throw new ImportError("Hours per week must be between 1 and 40.");
  }
  const sessionMinutes = readInteger(value.sessionMinutes, "Session length");
  if (!SESSION_LENGTHS.includes(sessionMinutes as (typeof SESSION_LENGTHS)[number])) {
    throw new ImportError("Session length must be 30, 45, 60, or 90 minutes.");
  }
  return { firstExamDate, hoursPerWeek, sessionMinutes };
}

function readModule(value: unknown): Module {
  if (!isRecord(value)) throw new ImportError("Each module must be an object.");
  const code = readCode(value.code);
  return {
    id: readId(value.id),
    code,
    title: readText(value.title, "Module title", MAX_TITLE, true),
    colour: readColour(value.colour),
  };
}

function readAssignment(value: unknown, moduleIds: Set<string>): Assignment {
  if (!isRecord(value)) throw new ImportError("Each assignment must be an object.");
  const moduleId = readId(value.moduleId);
  if (!moduleIds.has(moduleId)) {
    throw new ImportError("An assignment refers to a module that is not in the file.");
  }
  const title = readText(value.title, "Assignment title", MAX_TITLE, false);
  if (!title) throw new ImportError("An assignment is missing its title.");
  return {
    id: readId(value.id),
    moduleId,
    title,
    dueDate: readDate(value.dueDate, "Assignment due date"),
    done: readBoolean(value.done, "Assignment done"),
  };
}

function readExam(value: unknown, moduleIds: Set<string>): Exam {
  if (!isRecord(value)) throw new ImportError("Each exam must be an object.");
  const moduleId = readId(value.moduleId);
  if (!moduleIds.has(moduleId)) {
    throw new ImportError("An exam refers to a module that is not in the file.");
  }
  return {
    id: readId(value.id),
    moduleId,
    label: readText(value.label, "Exam label", MAX_TITLE, true),
    date: readDate(value.date, "Exam date"),
  };
}

function readSession(value: unknown, moduleIds: Set<string>): StudySession {
  if (!isRecord(value)) throw new ImportError("Each study session must be an object.");
  const moduleId = readId(value.moduleId);
  if (!moduleIds.has(moduleId)) {
    throw new ImportError("A study session refers to a module that is not in the file.");
  }
  const minutes = readInteger(value.minutes, "Session length");
  if (!SESSION_LENGTHS.includes(minutes as (typeof SESSION_LENGTHS)[number])) {
    throw new ImportError("A study session has a length that Study desk does not use.");
  }
  const focus = readText(value.focus, "Session focus", MAX_FOCUS, false);
  return {
    id: readId(value.id),
    moduleId,
    date: readDate(value.date, "Session date"),
    minutes,
    focus: focus || "Review notes",
    done: readBoolean(value.done, "Session done"),
    generated: readBoolean(value.generated, "Session generated"),
  };
}

function readList<T>(value: unknown, label: string, read: (item: unknown) => T): T[] {
  if (!Array.isArray(value)) throw new ImportError(`“${label}” must be a list.`);
  if (value.length > MAX_ITEMS) throw new ImportError(`Too many ${label}.`);
  return value.map((item) => read(item));
}

function readId(value: unknown): string {
  if (typeof value !== "string" || value.trim() === "" || value.length > MAX_ID) {
    throw new ImportError("An item is missing a valid id.");
  }
  return value;
}

function readCode(value: unknown): string {
  if (typeof value !== "string") throw new ImportError("A module is missing its code.");
  const code = value.trim().toUpperCase();
  if (!code || code.length > MAX_CODE) throw new ImportError("A module code is empty or too long.");
  return code;
}

function readText(value: unknown, label: string, max: number, allowEmpty: boolean): string {
  if (typeof value !== "string") throw new ImportError(`${label} must be text.`);
  const text = value.trim();
  if (!allowEmpty && text.length === 0) throw new ImportError(`${label} is empty.`);
  if (text.length > max) throw new ImportError(`${label} is too long.`);
  return text;
}

function readColour(value: unknown): string {
  if (typeof value !== "string" || !/^#[0-9a-fA-F]{6}$/.test(value)) {
    throw new ImportError("A module colour must look like #1F6B4A.");
  }
  return value.toUpperCase();
}

function readDate(value: unknown, label: string): string {
  if (typeof value !== "string" || !isValidIsoDate(value)) {
    throw new ImportError(`${label} must be a real calendar date, written YYYY-MM-DD.`);
  }
  return value;
}

function readInteger(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    throw new ImportError(`${label} must be a whole number.`);
  }
  return value;
}

function readBoolean(value: unknown, label: string): boolean {
  if (typeof value !== "boolean") throw new ImportError(`${label} must be true or false.`);
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
