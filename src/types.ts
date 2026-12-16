/** Calendar date in local time, `YYYY-MM-DD`. Never a timestamp. */
export type IsoDate = string;

export type Module = {
  id: string;
  /** Module code only, for example CS210. The title is separate and may be blank. */
  code: string;
  /** Empty until the student types the real title. The app does not invent one. */
  title: string;
  colour: string;
};

export type Assignment = {
  id: string;
  moduleId: string;
  title: string;
  dueDate: IsoDate;
  done: boolean;
};

export type Exam = {
  id: string;
  moduleId: string;
  /** Optional label such as "Final". Blank displays as "Exam". */
  label: string;
  date: IsoDate;
};

export type StudySession = {
  id: string;
  moduleId: string;
  date: IsoDate;
  minutes: number;
  focus: string;
  done: boolean;
  /** True when the weekly planner created it. A rebuild leaves manual sessions alone. */
  generated: boolean;
};

export type Settings = {
  /**
   * The date used by the big countdown. It is the first exam date, not a paper
   * attached to one module, until the student adds real exams.
   */
  firstExamDate: IsoDate;
  hoursPerWeek: number;
  sessionMinutes: number;
};

export type Plan = {
  version: 1;
  settings: Settings;
  modules: Module[];
  assignments: Assignment[];
  exams: Exam[];
  sessions: StudySession[];
};

export const PLAN_VERSION = 1 as const;
export const STORAGE_KEY = "study-desk.v1";
export const DEFAULT_FIRST_EXAM: IsoDate = "2027-01-09";
export const DEFAULT_HOURS_PER_WEEK = 8;
export const DEFAULT_SESSION_MINUTES = 60;
/** Three sessions a day is the most the week view stays readable. */
export const MAX_SESSIONS_PER_WEEK = 21;

export const MODULE_COLOURS = [
  "#1F6B4A",
  "#C4622D",
  "#215C98",
  "#6D4C9A",
  "#8D6A14",
  "#0E7474",
  "#9C3B55",
  "#3F5C3A",
] as const;

export const SESSION_LENGTHS = [30, 45, 60, 90] as const;
export type SessionLength = (typeof SESSION_LENGTHS)[number];

export const SEEDED_MODULE_CODES = ["CS210", "CS220", "CS265", "CS285", "ST221", "MT201S"] as const;
