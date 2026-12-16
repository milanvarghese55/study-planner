# How Study desk works

This is the version I would want in front of me before an interview. It stays in ordinary language. The code is the detail.

## What the app is

Study desk is a single-page planner. I open it, see how long it is until my first exam, see what is due, and get a week of study sessions. The six modules I am taking in 2026–27 are already there as codes only: CS210, CS220, CS265, CS285, ST221, and MT201S. I did not put titles or exam dates on them, because I only knew the codes when the app was set up. I type a title or a date when I actually have it.

The big countdown starts at 9 January 2027. The screen calls that the first exam date. It is not an exam row on CS210 or any other module. If the real first paper is a different day, I change the date and the number updates.

## Architecture

There is no backend and no account. The browser holds one JavaScript object, the plan, and writes it to `localStorage` after every change.

```
screen (React)
    |
    |  dispatch(action)
    v
reducer  ----builds a new plan----> localStorage
    |
    +-- planner.ts    when I press "Build this week"
    +-- dates.ts      every countdown and weekday
    +-- storage.ts    when I export or import JSON
```

React only draws the plan. It does not decide how many sessions CS220 gets. That decision is a plain function in `planner.ts`. I can test it by calling the function. I do not need a browser, a clock, or a click.

`reducer.ts` is the only place that changes the plan. “Add assignment”, “mark session done”, and “delete module” are actions. The reducer returns a new plan and leaves the old one alone. Deleting a module also deletes its assignments, exams, and sessions, so the screen cannot point at a module that is gone.

## The shape of the data

A plan is one JSON object:

- `settings` — first exam date, hours per week (default 8), session length (default 60 minutes)
- `modules` — `id`, `code`, `title`, `colour`. The title may be `""`.
- `assignments` — title, module, due date, and `done`
- `exams` — module, date, and an optional label. A blank label is shown as “Exam”.
- `sessions` — module, date, minutes, a focus line, `done`, and `generated`

`generated` means the weekly planner made that session. A session I add myself has `generated: false`. That flag matters when I rebuild the week.

Every date is a string like `"2027-01-09"`. It is not a timestamp. IDs are the real keys. Two modules could theoretically share a code; the id is what assignments point at.

The storage key is `study-desk.v1`. The `version` field is `1`. A file from a future version is rejected instead of being half-read.

## How a week is planned

I pick hours per week and a session length. The number of sessions is

```
round(hours × 60 / minutes)
```

and it is capped at 21, which is three a day. Eight hours and 60 minutes is 8 sessions.

Each module gets a weight:

- No open deadline: weight `1`. It still appears, but it does not crowd out a module that has a date.
- A deadline in `days` time: weight `1 + 10 / (days + 1)`. Tomorrow is about `6`. A date 24 days away is `1.4`. The `+ 1` stops a deadline today from dividing by zero. Today is weight `11`.
- Overdue coursework: weight `17`. Being more overdue does not keep adding weight. One late lab is already the urgent thing.
- A past exam is ignored. That paper is over. An unfinished assignment is not ignored just because the date has passed.

The “nearest” item is the one with the smallest day count. If an exam and an assignment fall on the same day, the exam wins, and the focus line is “Exam revision”. An open assignment uses its title. An overdue assignment uses `Finish: …`. A module with nothing open uses “Review notes”.

Weights are turned into whole sessions with the largest remainder method (also called Hamilton’s method):

1. Share the sessions in proportion to the weights.
2. Give each module the whole number, and ignore the fraction for a moment.
3. Hand out the leftover sessions one at a time, first to the largest fraction.
4. If two fractions match, the earlier module in the list gets the spare. The result does not change if I press the button twice.

Worked example, with today as 16 December 2026 and a week of 8 sessions:

- CS220 has an assignment due 18 December, which is 2 days away. Weight `1 + 10 / 3`, about `4.33`.
- CS210 has an exam on 9 January, which is 24 days away. Weight `1 + 10 / 25 = 1.4`.

Out of 8 sessions, CS220 gets 6 and CS210 gets 2. The closer deadline gets more time. CS210 still gets some, because an exam three weeks out is not nothing.

The sessions are then placed on Monday to Sunday. I deal them out round-robin, busiest module first, so one module does not take Monday, Tuesday, and Wednesday in a block. Each session goes on the day that currently has the fewest sessions. If two days are equally light, I prefer a day that does not already have that module, then the earlier day. Eight sessions across seven days means one day has two, and the rest have one.

“Rebuild this week” deletes unfinished generated sessions in that week only. A session I marked done stays. A session I added by hand stays. Other weeks stay. That way a rebuild is not a wipe.

The first visit builds this even plan immediately, because no module is closer than another yet. After I add a real date I rebuild, and the weights move.

## Dates and countdowns

A deadline is a calendar day, not a moment. “Due 9 January” means that whole day in whatever timezone the laptop is set to.

The bug I am avoiding is this: `new Date("2027-01-09")` is midnight UTC on 9 January. In California that instant is still the evening of 8 January. A countdown written that way would tell a student the exam was tomorrow when it was today, or the other way around, depending on where they were sitting.

`parseLocalDate` splits the string and calls `new Date(year, monthIndex, day)`. That constructor uses the computer’s local calendar. `formatLocalDate` reads the local year, month, and day back. A time of 23:59 stays on that day. 00:01 is the next day. I check the round trip, so 31 February is rejected instead of quietly becoming 3 March.

The gap between two dates is not “subtract the timestamps and divide by 24 hours”. Across the spring clock change, one of those days is 23 hours long, and a raw division can land on 0.95 or 1.04. I take the year, month, and day from each local date, build those dates in UTC, and divide. The result is a whole number of calendar days in Dublin, in California, and on a clock-change weekend. The test runs the same functions in `America/Los_Angeles`, `Europe/Dublin`, and `Pacific/Kiritimati`.

“Due soon” means 0 to 7 days, including today. An assignment before today is overdue. An exam before today is past. Those are different: I can still finish a late lab, but I cannot sit a paper that has already happened.

The first-exam countdown uses the same day count. The screen says “days to go”, “Today”, or “days since the first exam”. The weekday in “Saturday 9 January 2027” comes from the calendar parts, not from a hardcoded label.

The open tab checks the date every 30 seconds, and again when the window is focused. If I leave it open past midnight, “today” moves.

## Saving, export, and import

`localStorage` is a small store tied to this site on this browser. Clearing site data clears the plan. It is not a backup, and it does not follow me to my phone. Export downloads `study-desk-YYYY-MM-DD.json`. Import parses that file and, after I confirm, replaces the plan.

Import checks the file before it touches the screen:

- It must be JSON, and an object, with `version` 1.
- Dates must be real `YYYY-MM-DD` days.
- Hours are a whole number from 1 to 40. Session length is 30, 45, 60, or 90.
- Every assignment, exam, and session must point at a module in the file.
- Ids are unique, lists are capped at 300 items, and text is length-capped.

A broken value throws `ImportError` with a sentence I can show. I copy fields into new objects. I do not spread the raw JSON into the live plan, so an extra or odd field cannot sneak into state.

If `localStorage` holds garbage, the app falls back to the six module codes rather than crashing. The next save replaces that garbage. Export first if the data matters.

## Design choices

- **No server.** The data is mine and it is small. A server would mean accounts, passwords, and hosting for a planner I use on one laptop. Export is the escape hatch.
- **One reducer.** The screen stays thin, and the tests can run a sequence of edits without clicking.
- **Codes only in the seed.** Inventing a module title or an exam date would look like official timetable data. It is not. The empty title says “Title not set”.
- **First exam is a setting.** I know the first exam is 9 January 2027. I do not know which module that is. Putting it on a module would be a guess.
- **Weights instead of a hand-written timetable.** I would rather press one button and then move a session than fill 8 boxes by hand every Sunday. I can still add or remove a session when the button is wrong.
- **Largest remainder.** Rounding each share on its own can hand out 7 sessions or 9 when I asked for 8. The leftover step makes the total exact.
- **React, Vite, and Vitest.** Same kind of stack as my other browser projects: TypeScript, a production build, and tests that do not need a network.

## Likely interview questions

**Why is there no backend?**
The plan is personal and it fits in a few kilobytes. `localStorage` is enough on one machine. A server would add accounts and a database I do not need yet. Export and import is how I move the file.

**Why store dates as `YYYY-MM-DD` instead of timestamps?**
A due date is a day, not a millisecond. A timestamp shifts when the timezone or daylight saving changes. A date-only string sorts in order, and `"2026-12-31"` is still less than `"2027-01-01"`.

**What is wrong with `new Date("2027-01-09")`?**
The language treats a date-only string as midnight UTC. In a timezone behind UTC that is still the previous evening, so `getDate()` returns 8. I construct the date from the year, month, and day in local time instead. There is a test that runs in `America/Los_Angeles` and expects the UTC parse to be the 8th while my parser stays on the 9th.

**How does the week decide who gets more time?**
Each module has a weight. No deadline is 1. A future deadline is `1 + 10 / (days + 1)`. Overdue work is 17. I share the sessions in proportion to those weights, then fix the rounding so the total is exact. Closer work gets more sessions, and a module with no date still gets a little.

**Why not just round each share?**
Independent rounding can add up to the wrong number of sessions. Largest remainder keeps the total exact and is deterministic when two fractions are equal.

**What happens to finished sessions when I rebuild?**
Only unfinished generated sessions in that week are replaced. Done sessions and sessions I added myself stay, including their ids. The rebuild also refuses to reuse an id that is already taken.

**What if the JSON file is invalid?**
`parsePlan` throws before the current plan changes. The message says what is wrong: bad JSON, wrong version, impossible date, a session pointing at a missing module, a duplicate id. The screen shows that sentence and leaves the old plan in place until I confirm a file that parsed.

**How would you sync this to my phone?**
Not with `localStorage`. I would add a small API and an account, or start with the JSON file I already export. I would keep the reducer and the planner as they are. Only the load and save step would change, because those are already separate from the UI.

**How do you test the day boundary without a flaky clock?**
The functions take a date string. Tests pass `"2026-12-16"` instead of reading the clock. One test builds a local `Date` at 23:59 and another at 00:01 and checks they are different days. Another test starts Node with `TZ` set, so the same source runs in other timezones.

**Why is 9 January not an exam on a module?**
I know the first exam date. I do not know which module it belongs to. The countdown is a setting I can edit. Module exams are a separate list, and they only appear after I add them.

**What would you change first if you had another week?**
Drag and drop on the week view, then an `.ics` export. The planner is good enough to explain. Moving one session by hand is the gap I would feel while using it.
