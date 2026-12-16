import { addDays, daysBetween } from "./dates";
import {
  MAX_SESSIONS_PER_WEEK,
  type Assignment,
  type Exam,
  type IsoDate,
  type Module,
  type StudySession,
} from "./types";

export const DUE_SOON_DAYS = 7;

export type UrgentItem = {
  kind: "exam" | "assignment";
  days: number;
  title: string;
  date: IsoDate;
};

export function sessionCount(hoursPerWeek: number, sessionMinutes: number): number {
  if (!Number.isFinite(hoursPerWeek) || !Number.isFinite(sessionMinutes)) return 0;
  if (hoursPerWeek <= 0 || sessionMinutes <= 0) return 0;
  const raw = Math.round((hoursPerWeek * 60) / sessionMinutes);
  if (raw <= 0) return 0;
  return Math.min(MAX_SESSIONS_PER_WEEK, raw);
}

/**
 * Open work for one module.
 * A past exam is ignored (that paper is over). An unfinished assignment still
 * counts when it is overdue.
 */
export function moduleDeadlines(
  moduleId: string,
  assignments: Assignment[],
  exams: Exam[],
  today: IsoDate,
): UrgentItem[] {
  const items: UrgentItem[] = [];
  for (const exam of exams) {
    if (exam.moduleId !== moduleId) continue;
    const days = daysBetween(today, exam.date);
    if (days < 0) continue;
    const label = exam.label.trim();
    items.push({ kind: "exam", days, title: label.length > 0 ? label : "Exam", date: exam.date });
  }
  for (const assignment of assignments) {
    if (assignment.moduleId !== moduleId || assignment.done) continue;
    items.push({
      kind: "assignment",
      days: daysBetween(today, assignment.dueDate),
      title: assignment.title,
      date: assignment.dueDate,
    });
  }
  return items;
}

/** Soonest item. A tie prefers an exam, then the earlier date string. */
export function mostUrgent(items: UrgentItem[]): UrgentItem | null {
  if (items.length === 0) return null;
  return [...items].sort((a, b) => {
    if (a.days !== b.days) return a.days - b.days;
    if (a.kind !== b.kind) return a.kind === "exam" ? -1 : 1;
    return a.date.localeCompare(b.date);
  })[0];
}

/**
 * Every module starts at 1 so it still appears in the week.
 * A future deadline adds `10 / (days + 1)`, so tomorrow outweighs next month.
 * Overdue coursework uses a flat high weight. More overdue does not stack forever.
 */
export function weightForDays(days: number | null): number {
  if (days === null) return 1;
  if (days < 0) return 17;
  return 1 + 10 / (days + 1);
}

export function focusFor(item: UrgentItem | null): string {
  if (!item) return "Review notes";
  if (item.kind === "exam") return "Exam revision";
  if (item.days < 0) return `Finish: ${item.title}`;
  return item.title;
}

/**
 * Split `total` into whole sessions that follow the weights.
 * Largest remainder (Hamilton): give each module the whole part of its share,
 * then hand leftover sessions to the biggest fractional parts. Equal fractions
 * go to the earlier module in the list, so the result does not flicker.
 */
export function allocateByWeight(weights: number[], total: number): number[] {
  if (weights.length === 0 || total <= 0) return weights.map(() => 0);
  const sum = weights.reduce((totalWeight, weight) => totalWeight + weight, 0);
  if (sum <= 0) return weights.map(() => 0);
  const exact = weights.map((weight) => (weight / sum) * total);
  const counts = exact.map((value) => Math.floor(value));
  let left = total - counts.reduce((totalCount, count) => totalCount + count, 0);
  const order = exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (const entry of order) {
    if (left <= 0) break;
    counts[entry.index] += 1;
    left -= 1;
  }
  return counts;
}

type Slot = { moduleId: string; focus: string };

/** Round-robin in weight order, so one module does not take Monday through Wednesday. */
export function interleave(entries: { id: string; count: number; focus: string }[]): Slot[] {
  const ordered = [...entries].sort((a, b) => b.count - a.count || a.id.localeCompare(b.id));
  const left = new Map(ordered.map((entry) => [entry.id, entry.count]));
  const sequence: Slot[] = [];
  const total = ordered.reduce((sum, entry) => sum + entry.count, 0);
  while (sequence.length < total) {
    let moved = false;
    for (const entry of ordered) {
      const remaining = left.get(entry.id) ?? 0;
      if (remaining <= 0) continue;
      sequence.push({ moduleId: entry.id, focus: entry.focus });
      left.set(entry.id, remaining - 1);
      moved = true;
    }
    if (!moved) break;
  }
  return sequence;
}

/**
 * Day index 0 is Monday. Prefer the day with the fewest sessions.
 * If loads match, prefer a day that does not already have this module, then the earlier day.
 */
export function spreadAcrossWeek(sequence: { moduleId: string }[]): number[] {
  const load = Array.from({ length: 7 }, () => 0);
  const seen: Array<Set<string>> = Array.from({ length: 7 }, () => new Set());
  const days: number[] = [];
  for (const item of sequence) {
    let best = 0;
    let bestScore = Number.POSITIVE_INFINITY;
    for (let day = 0; day < 7; day += 1) {
      const repeat = seen[day].has(item.moduleId) ? 1 : 0;
      const score = load[day] * 10 + repeat * 5 + day * 0.01;
      if (score < bestScore) {
        bestScore = score;
        best = day;
      }
    }
    load[best] += 1;
    seen[best].add(item.moduleId);
    days.push(best);
  }
  return days;
}

export function generateWeekPlan(input: {
  modules: Module[];
  assignments: Assignment[];
  exams: Exam[];
  weekStart: IsoDate;
  today: IsoDate;
  hoursPerWeek: number;
  sessionMinutes: number;
  createId?: (index: number) => string;
}): StudySession[] {
  const count = sessionCount(input.hoursPerWeek, input.sessionMinutes);
  if (count === 0 || input.modules.length === 0) return [];

  const ranked = input.modules.map((module) => {
    const urgent = mostUrgent(
      moduleDeadlines(module.id, input.assignments, input.exams, input.today),
    );
    return {
      id: module.id,
      weight: weightForDays(urgent ? urgent.days : null),
      focus: focusFor(urgent),
    };
  });
  const counts = allocateByWeight(
    ranked.map((entry) => entry.weight),
    count,
  );
  const sequence = interleave(
    ranked.map((entry, index) => ({
      id: entry.id,
      count: counts[index] ?? 0,
      focus: entry.focus,
    })),
  );
  const dayIndexes = spreadAcrossWeek(sequence);
  return sequence.map((slot, index) => ({
    id: input.createId ? input.createId(index) : `session-${input.weekStart}-${index}`,
    moduleId: slot.moduleId,
    date: addDays(input.weekStart, dayIndexes[index] ?? 0),
    minutes: input.sessionMinutes,
    focus: slot.focus,
    done: false,
    generated: true,
  }));
}

/**
 * Replace unfinished generated sessions in this week.
 * Completed sessions and sessions the student added by hand stay where they are.
 */
export function applyGeneratedWeek(
  existing: StudySession[],
  generated: StudySession[],
  weekStart: IsoDate,
): StudySession[] {
  const kept = existing.filter((session) => {
    if (!isInWeek(session.date, weekStart)) return true;
    if (session.done) return true;
    if (!session.generated) return true;
    return false;
  });
  return [...kept, ...generated].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      a.moduleId.localeCompare(b.moduleId) ||
      a.id.localeCompare(b.id),
  );
}

function isInWeek(iso: IsoDate, weekStart: IsoDate): boolean {
  const end = addDays(weekStart, 6);
  return iso >= weekStart && iso <= end;
}
