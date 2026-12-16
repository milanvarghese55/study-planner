import type { IsoDate } from "./types";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/**
 * Build a Date from calendar parts in the computer's local timezone.
 * `new Date("2027-01-09")` is not used: the spec treats a date-only string as
 * UTC midnight, which is still the previous evening in timezones behind UTC.
 */
export function parseLocalDate(iso: IsoDate): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function formatLocalDate(date: Date): IsoDate {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isValidIsoDate(iso: string): iso is IsoDate {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  return formatLocalDate(parseLocalDate(iso)) === iso;
}

export function todayIso(now: Date = new Date()): IsoDate {
  return formatLocalDate(now);
}

/** Whole calendar days from `fromIso` to `toIso`. Negative when `toIso` is earlier. */
export function daysBetween(fromIso: IsoDate, toIso: IsoDate): number {
  const from = parseLocalDate(fromIso);
  const to = parseLocalDate(toIso);
  const fromUtc = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const toUtc = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

export function addDays(iso: IsoDate, days: number): IsoDate {
  const date = parseLocalDate(iso);
  date.setDate(date.getDate() + days);
  return formatLocalDate(date);
}

/** Monday of the week that contains `iso`. Weeks start on Monday. */
export function startOfWeek(iso: IsoDate): IsoDate {
  const date = parseLocalDate(iso);
  const weekday = date.getDay();
  const delta = weekday === 0 ? -6 : 1 - weekday;
  return addDays(iso, delta);
}

export function endOfWeek(weekStart: IsoDate): IsoDate {
  return addDays(weekStart, 6);
}

export function isWithinWeek(iso: IsoDate, weekStart: IsoDate): boolean {
  return iso >= weekStart && iso <= endOfWeek(weekStart);
}

export function weekdayIndex(iso: IsoDate): number {
  return parseLocalDate(iso).getDay();
}

export function formatLongDate(iso: IsoDate): string {
  const date = parseLocalDate(iso);
  return `${WEEKDAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatShortDate(iso: IsoDate): string {
  const date = parseLocalDate(iso);
  return `${WEEKDAYS_SHORT[date.getDay()]} ${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`;
}

export function formatDayNumber(iso: IsoDate): string {
  return String(parseLocalDate(iso).getDate());
}

export function formatWeekdayShort(iso: IsoDate): string {
  return WEEKDAYS_SHORT[parseLocalDate(iso).getDay()];
}

export function formatWeekRange(weekStart: IsoDate): string {
  const end = endOfWeek(weekStart);
  const startDate = parseLocalDate(weekStart);
  const endDate = parseLocalDate(end);
  const sameMonth =
    startDate.getMonth() === endDate.getMonth() &&
    startDate.getFullYear() === endDate.getFullYear();
  if (sameMonth) {
    return `${startDate.getDate()}–${endDate.getDate()} ${MONTHS[endDate.getMonth()]} ${endDate.getFullYear()}`;
  }
  return `${startDate.getDate()} ${MONTHS_SHORT[startDate.getMonth()]} ${startDate.getFullYear()} – ${endDate.getDate()} ${MONTHS_SHORT[endDate.getMonth()]} ${endDate.getFullYear()}`;
}

export type CountdownTone = "future" | "today" | "past";

export function firstExamCountdown(days: number): {
  value: string;
  unit: string;
  tone: CountdownTone;
} {
  if (days > 1) return { value: String(days), unit: "days to go", tone: "future" };
  if (days === 1) return { value: "1", unit: "day to go", tone: "future" };
  if (days === 0) return { value: "Today", unit: "the first exam is today", tone: "today" };
  const ago = Math.abs(days);
  if (ago === 1) return { value: "1", unit: "day since the first exam", tone: "past" };
  return { value: String(ago), unit: "days since the first exam", tone: "past" };
}

export function relativeDayLabel(days: number, kind: "exam" | "assignment"): string {
  if (days < 0) {
    const ago = Math.abs(days);
    if (kind === "exam") return ago === 1 ? "Yesterday" : `${ago} days ago`;
    return ago === 1 ? "1 day overdue" : `${ago} days overdue`;
  }
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}
