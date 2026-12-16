import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import {
  addDays,
  daysBetween,
  firstExamCountdown,
  formatLocalDate,
  formatLongDate,
  formatWeekRange,
  isValidIsoDate,
  parseLocalDate,
  relativeDayLabel,
  startOfWeek,
} from "../src/dates";

describe("local calendar dates", () => {
  it("reads a date-only string as that calendar day", () => {
    const date = parseLocalDate("2027-01-09");
    expect(date.getFullYear()).toBe(2027);
    expect(date.getMonth()).toBe(0);
    expect(date.getDate()).toBe(9);
    expect(formatLocalDate(date)).toBe("2027-01-09");
  });

  it("keeps 23:59 and 00:01 on their own calendar days", () => {
    const late = new Date(2026, 11, 16, 23, 59, 30);
    const early = new Date(2026, 11, 17, 0, 1, 0);
    expect(formatLocalDate(late)).toBe("2026-12-16");
    expect(formatLocalDate(early)).toBe("2026-12-17");
    expect(daysBetween(formatLocalDate(late), formatLocalDate(early))).toBe(1);
  });

  it("counts calendar days across the new year and a 23-hour spring day", () => {
    expect(daysBetween("2026-12-16", "2027-01-09")).toBe(24);
    expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1);
    expect(daysBetween("2027-03-27", "2027-03-29")).toBe(2);
    expect(daysBetween("2027-01-09", "2026-12-16")).toBe(-24);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-01-09", -1)).toBe("2027-01-08");
  });

  it("rejects dates that are not real calendar days", () => {
    expect(isValidIsoDate("2027-01-09")).toBe(true);
    expect(isValidIsoDate("2028-02-29")).toBe(true);
    expect(isValidIsoDate("2027-02-29")).toBe(false);
    expect(isValidIsoDate("2027-02-31")).toBe(false);
    expect(isValidIsoDate("2027-1-9")).toBe(false);
    expect(isValidIsoDate("09-01-2027")).toBe(false);
  });

  it("starts the week on Monday, including when the day is Sunday", () => {
    expect(startOfWeek("2026-12-16")).toBe("2026-12-14");
    expect(startOfWeek("2026-12-14")).toBe("2026-12-14");
    expect(startOfWeek("2026-12-13")).toBe("2026-12-07");
    expect(startOfWeek("2027-01-01")).toBe("2026-12-28");
  });

  it("formats dates without asking the runtime for a locale string", () => {
    expect(formatLongDate("2027-01-09")).toBe("Saturday 9 January 2027");
    expect(formatWeekRange("2026-12-14")).toBe("14–20 December 2026");
    expect(formatWeekRange("2026-12-28")).toBe("28 Dec 2026 – 3 Jan 2027");
  });

  it("phrases the first-exam countdown and deadline labels", () => {
    expect(firstExamCountdown(24)).toEqual({ value: "24", unit: "days to go", tone: "future" });
    expect(firstExamCountdown(1).unit).toBe("day to go");
    expect(firstExamCountdown(0)).toMatchObject({ value: "Today", tone: "today" });
    expect(firstExamCountdown(-3).unit).toBe("days since the first exam");
    expect(relativeDayLabel(-2, "assignment")).toBe("2 days overdue");
    expect(relativeDayLabel(-1, "exam")).toBe("Yesterday");
    expect(relativeDayLabel(0, "exam")).toBe("Today");
    expect(relativeDayLabel(1, "assignment")).toBe("Tomorrow");
    expect(relativeDayLabel(8, "exam")).toBe("In 8 days");
  });

  it("stays on the right calendar day in timezones either side of UTC", () => {
    const losAngeles = runDateProbe("America/Los_Angeles");
    expect(losAngeles.localDate).toBe(9);
    expect(losAngeles.formatted).toBe("2027-01-09");
    expect(losAngeles.utcParsedDate).toBe(8);
    expect(losAngeles.span).toBe(2);
    expect(losAngeles.late).toBe("2026-12-16");
    expect(losAngeles.early).toBe("2026-12-17");

    const ahead = runDateProbe("Pacific/Kiritimati");
    expect(ahead.localDate).toBe(9);
    expect(ahead.formatted).toBe("2027-01-09");
    expect(ahead.span).toBe(2);

    const dublin = runDateProbe("Europe/Dublin");
    expect(dublin.localDate).toBe(9);
    expect(dublin.span).toBe(2);
    expect(dublin.late).toBe("2026-12-16");
    expect(dublin.early).toBe("2026-12-17");
  });
});

function runDateProbe(timeZone: string) {
  const script = `
    import { parseLocalDate, formatLocalDate, daysBetween } from "./src/dates.ts";
    const parsed = parseLocalDate("2027-01-09");
    const utcParsed = new Date("2027-01-09");
    console.log(JSON.stringify({
      localDate: parsed.getDate(),
      formatted: formatLocalDate(parsed),
      utcParsedDate: utcParsed.getDate(),
      span: daysBetween("2027-03-27", "2027-03-29"),
      late: formatLocalDate(new Date(2026, 11, 16, 23, 59, 30)),
      early: formatLocalDate(new Date(2026, 11, 17, 0, 1, 0)),
    }));
  `;
  const result = spawnSync(
    process.execPath,
    [
      "--experimental-strip-types",
      "--disable-warning=ExperimentalWarning",
      "--input-type=module",
      "-e",
      script,
    ],
    {
      cwd: process.cwd(),
      env: { ...process.env, TZ: timeZone },
      encoding: "utf8",
    },
  );
  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || "date probe failed");
  }
  return JSON.parse(result.stdout) as {
    localDate: number;
    formatted: string;
    utcParsedDate: number;
    span: number;
    late: string;
    early: string;
  };
}
