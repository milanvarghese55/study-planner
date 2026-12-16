# Study desk

Study desk is a planner for modules, assignments, exams, and the week of study in between. It runs in the browser. Nothing is sent to a server.

![Today, with the countdown to the first exam and this week’s progress](docs/screenshots/today.png)

Built by Milan Varghese, second-year Computer Science & Software Engineering at Maynooth University.

## Features

- Starts with the 2026–27 module codes CS210, CS220, CS265, CS285, ST221, and MT201S. Titles are blank until you add them.
- Add, edit, and delete modules, assignments, and exams. Assignments have due dates. Exams have dates. A blank exam label shows as “Exam”.
- A countdown to your first exam. The starting date is 9 January 2027, labelled as the first exam date, and you can change it. It is not stored as a paper for one module.
- Countdowns for every assignment and exam. Overdue coursework and anything due within 7 days are flagged. A past exam is marked past, not overdue.
- A weekly study plan. Sessions are shared across modules, and a module with a closer exam or unfinished deadline gets more of them. Mark a session done, add one by hand, or rebuild the week. Completed sessions and handwritten ones stay.
- A week view, plus progress for sessions done this week and tasks done.
- Saved in `localStorage` on this computer. Export and import the whole plan as JSON.
- Dates are calendar days in local time, so a deadline does not jump to the day before when the clock passes midnight.

![The week of study sessions](docs/screenshots/week.png)

![Module codes, with titles left unset](docs/screenshots/modules.png)

![Example deadlines typed into the app. These dates are not part of the seed.](docs/screenshots/deadlines.png)

![The same countdown on a phone, with the section tabs along the bottom](docs/screenshots/today-mobile.png)

## Tech stack

TypeScript, React, and Vite. Vitest for tests. ESLint and Prettier. GitHub Actions runs lint, format, typecheck, tests, and the production build.

## Run it locally

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

| Command                | What it does                  |
| ---------------------- | ----------------------------- |
| `npm run dev`          | Start the app                 |
| `npm test`             | Run the unit tests            |
| `npm run lint`         | ESLint                        |
| `npm run format:check` | Prettier                      |
| `npm run typecheck`    | TypeScript, no emit           |
| `npm run build`        | Production build into `dist/` |
| `npm run preview`      | Serve that build locally      |

## Project structure

```
src/
  dates.ts            local calendar dates and countdowns
  planner.ts          how a week of sessions is shared out
  deadlines.ts        overdue, due soon, past, done
  reducer.ts          every edit to the plan
  storage.ts          localStorage, export, and import checks
  seed.ts             the six module codes
  ui/                 the screens
tests/                unit tests, including timezones
.github/workflows/    CI
```

`HOW_IT_WORKS.md` explains the data, the week planner, and the date handling in plain language, and ends with interview questions and short answers.

## Testing

CI runs on every pull request and on pushes to `main`:

1. `npm run lint`
2. `npm run format:check`
3. `npm run typecheck`
4. `npm test`
5. `npm run build`

The tests cover calendar-day maths (including a timezone behind UTC, where `new Date("2027-01-09")` lands on 8 January), the weighted week plan, rebuilding a week without deleting finished work, import validation, and overdue versus past exams.

## Future improvements

- Drag a session onto another day.
- Export the week as an `.ics` file for a phone calendar.
- A real account, if the plan needs to follow you to another computer. Export is the stand-in for that.
- Spaced repetition inside a module, instead of one focus line per session.

## Licence

[MIT](LICENSE).
