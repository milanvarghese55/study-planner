import { daysBetween } from "./dates";
import { DUE_SOON_DAYS } from "./planner";
import type { Assignment, Exam, IsoDate, Plan } from "./types";

export type DeadlineStatus = "overdue" | "today" | "soon" | "later" | "past" | "done";

export type DeadlineRow = {
  id: string;
  kind: "exam" | "assignment";
  moduleId: string;
  title: string;
  date: IsoDate;
  days: number;
  status: DeadlineStatus;
  done: boolean;
};

const STATUS_RANK: Record<DeadlineStatus, number> = {
  overdue: 0,
  today: 1,
  soon: 2,
  later: 3,
  past: 4,
  done: 5,
};

export function assignmentStatus(dueDate: IsoDate, today: IsoDate, done: boolean): DeadlineStatus {
  if (done) return "done";
  return openStatus(daysBetween(today, dueDate), "assignment");
}

export function examStatus(date: IsoDate, today: IsoDate): DeadlineStatus {
  return openStatus(daysBetween(today, date), "exam");
}

function openStatus(days: number, kind: "exam" | "assignment"): DeadlineStatus {
  if (days < 0) return kind === "exam" ? "past" : "overdue";
  if (days === 0) return "today";
  if (days <= DUE_SOON_DAYS) return "soon";
  return "later";
}

export function listDeadlines(
  plan: Pick<Plan, "assignments" | "exams">,
  today: IsoDate,
): DeadlineRow[] {
  const rows: DeadlineRow[] = [
    ...plan.assignments.map((assignment) => assignmentRow(assignment, today)),
    ...plan.exams.map((exam) => examRow(exam, today)),
  ];
  return rows.sort((a, b) => {
    if (a.status !== b.status) return STATUS_RANK[a.status] - STATUS_RANK[b.status];
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.title.localeCompare(b.title);
  });
}

function assignmentRow(assignment: Assignment, today: IsoDate): DeadlineRow {
  const days = daysBetween(today, assignment.dueDate);
  return {
    id: assignment.id,
    kind: "assignment",
    moduleId: assignment.moduleId,
    title: assignment.title,
    date: assignment.dueDate,
    days,
    status: assignment.done ? "done" : openStatus(days, "assignment"),
    done: assignment.done,
  };
}

function examRow(exam: Exam, today: IsoDate): DeadlineRow {
  const days = daysBetween(today, exam.date);
  const label = exam.label.trim();
  return {
    id: exam.id,
    kind: "exam",
    moduleId: exam.moduleId,
    title: label.length > 0 ? label : "Exam",
    date: exam.date,
    days,
    status: openStatus(days, "exam"),
    done: false,
  };
}

export type DeadlineFilter = "open" | "overdue" | "soon" | "all";

export function filterDeadlines(rows: DeadlineRow[], filter: DeadlineFilter): DeadlineRow[] {
  if (filter === "all") return rows;
  if (filter === "overdue") return rows.filter((row) => row.status === "overdue");
  if (filter === "soon")
    return rows.filter((row) => row.status === "today" || row.status === "soon");
  return rows.filter(
    (row) =>
      row.status === "overdue" ||
      row.status === "today" ||
      row.status === "soon" ||
      row.status === "later",
  );
}

export function flagSummary(rows: DeadlineRow[]): string {
  const overdue = rows.filter((row) => row.status === "overdue").length;
  const soon = rows.filter((row) => row.status === "today" || row.status === "soon").length;
  const open = rows.filter(
    (row) =>
      row.status === "overdue" ||
      row.status === "today" ||
      row.status === "soon" ||
      row.status === "later",
  ).length;
  if (overdue === 0 && soon === 0) {
    if (open === 0) return "No deadlines yet.";
    return "Nothing due in the next 7 days.";
  }
  const parts: string[] = [];
  if (overdue === 1) parts.push("1 overdue");
  else if (overdue > 1) parts.push(`${overdue} overdue`);
  if (soon === 1) parts.push("1 due soon");
  else if (soon > 1) parts.push(`${soon} due soon`);
  return parts.join(" · ");
}

export function statusLabel(status: DeadlineStatus): string {
  switch (status) {
    case "overdue":
      return "Overdue";
    case "today":
      return "Today";
    case "soon":
      return "Due soon";
    case "later":
      return "Upcoming";
    case "past":
      return "Past";
    case "done":
      return "Done";
  }
}
