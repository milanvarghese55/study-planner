import { isWithinWeek } from "./dates";
import type { Assignment, IsoDate, StudySession } from "./types";

export type Progress = { done: number; total: number };

export function sessionProgress(sessions: StudySession[], weekStart: IsoDate): Progress {
  const inWeek = sessions.filter((session) => isWithinWeek(session.date, weekStart));
  return { done: inWeek.filter((session) => session.done).length, total: inWeek.length };
}

export function taskProgress(assignments: Assignment[]): Progress {
  return {
    done: assignments.filter((assignment) => assignment.done).length,
    total: assignments.length,
  };
}

export function progressPercent(progress: Progress): number {
  if (progress.total <= 0) return 0;
  return Math.round((progress.done / progress.total) * 100);
}
