import { useEffect, useState } from "react";
import {
  addDays,
  formatDayNumber,
  formatLongDate,
  formatWeekdayShort,
  formatWeekRange,
  isWithinWeek,
  startOfWeek,
} from "../dates";
import { sessionCount } from "../planner";
import { sessionProgress } from "../progress";
import type { Action } from "../reducer";
import { SESSION_LENGTHS, type Plan, type StudySession } from "../types";
import { Meter, moduleMap } from "./bits";
import { SessionEditor } from "./editors";
import { ConfirmDialog, Modal } from "./Modal";

export function WeekView({
  plan,
  today,
  dispatch,
}: {
  plan: Plan;
  today: string;
  dispatch: (action: Action) => void;
}) {
  const [weekStart, setWeekStart] = useState(() => startOfWeek(today));
  const [adding, setAdding] = useState(false);
  const [confirmRebuild, setConfirmRebuild] = useState(false);
  const [hours, setHours] = useState(String(plan.settings.hoursPerWeek));
  const modules = moduleMap(plan.modules);
  const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const inWeek = plan.sessions.filter((session) => isWithinWeek(session.date, weekStart));
  const progress = sessionProgress(plan.sessions, weekStart);
  const plannedMinutes = inWeek.reduce((total, session) => total + session.minutes, 0);
  const unfinishedGenerated = inWeek.some((session) => session.generated && !session.done);
  const nextCount = sessionCount(plan.settings.hoursPerWeek, plan.settings.sessionMinutes);

  useEffect(() => {
    setHours(String(plan.settings.hoursPerWeek));
  }, [plan.settings.hoursPerWeek]);

  function commitHours() {
    const parsed = Number(hours);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 40) {
      dispatch({
        type: "set-pace",
        hoursPerWeek: parsed,
        sessionMinutes: plan.settings.sessionMinutes,
      });
    } else {
      setHours(String(plan.settings.hoursPerWeek));
    }
  }

  function build(ids: string[]) {
    dispatch({ type: "generate-week", weekStart, today, ids });
    setConfirmRebuild(false);
  }

  function askToBuild() {
    if (plan.modules.length === 0) return;
    if (unfinishedGenerated) {
      setConfirmRebuild(true);
      return;
    }
    build(freshIds(nextCount));
  }

  return (
    <div className="stack">
      <section className="card">
        <div className="week-toolbar">
          <div>
            <p className="eyebrow">Week view</p>
            <h2>{formatWeekRange(weekStart)}</h2>
          </div>
          <div className="week-nav">
            <button
              type="button"
              className="ghost"
              onClick={() => setWeekStart(addDays(weekStart, -7))}
            >
              Previous week
            </button>
            <button
              type="button"
              className="ghost"
              onClick={() => setWeekStart(startOfWeek(today))}
            >
              This week
            </button>
            <button
              type="button"
              className="ghost"
              onClick={() => setWeekStart(addDays(weekStart, 7))}
            >
              Next week
            </button>
          </div>
        </div>

        <div className="pace">
          <label className="field compact">
            <span>Hours per week</span>
            <input
              type="number"
              min={1}
              max={40}
              value={hours}
              onChange={(event) => setHours(event.target.value)}
              onBlur={commitHours}
            />
          </label>
          <label className="field compact">
            <span>Session length</span>
            <select
              value={plan.settings.sessionMinutes}
              onChange={(event) =>
                dispatch({
                  type: "set-pace",
                  hoursPerWeek: plan.settings.hoursPerWeek,
                  sessionMinutes: Number(event.target.value),
                })
              }
            >
              {SESSION_LENGTHS.map((length) => (
                <option key={length} value={length}>
                  {length} min
                </option>
              ))}
            </select>
          </label>
          <p className="hint pace-note">
            The next build makes about {nextCount} {nextCount === 1 ? "session" : "sessions"}.
            Changing this does not move sessions you already have.
          </p>
        </div>

        <div className="week-actions">
          <button
            type="button"
            className="primary"
            onClick={askToBuild}
            disabled={plan.modules.length === 0}
          >
            {inWeek.some((session) => session.generated) ? "Rebuild this week" : "Build this week"}
          </button>
          <button
            type="button"
            className="ghost"
            onClick={() => setAdding(true)}
            disabled={plan.modules.length === 0}
          >
            Add a session
          </button>
          <p className="meta">
            {inWeek.length} planned · {Math.round(plannedMinutes / 60)} h {plannedMinutes % 60} min
          </p>
        </div>
        <p className="explain">
          Sessions are shared across your modules. A module with a closer exam or unfinished
          deadline gets more of them. Completed sessions, and ones you added yourself, stay put when
          you rebuild.
        </p>
        <Meter label="Sessions done" progress={progress} />
      </section>

      <div className="week-grid">
        {days.map((day) => {
          const sessions = inWeek
            .filter((session) => session.date === day)
            .sort((a, b) => a.moduleId.localeCompare(b.moduleId));
          const isToday = day === today;
          return (
            <section key={day} className={isToday ? "day is-today" : "day"}>
              <header>
                <span className="dow">{formatWeekdayShort(day)}</span>
                <span className="dom">{formatDayNumber(day)}</span>
                {isToday ? <span className="today-pill">Today</span> : null}
              </header>
              {sessions.length === 0 ? <p className="free">Free</p> : null}
              <ul>
                {sessions.map((session) => (
                  <SessionCard
                    key={session.id}
                    session={session}
                    code={modules.get(session.moduleId)?.code ?? "Module"}
                    colour={modules.get(session.moduleId)?.colour ?? "#1B4D3E"}
                    dispatch={dispatch}
                  />
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      {adding ? (
        <Modal title="Add a session" onClose={() => setAdding(false)}>
          <SessionEditor
            modules={plan.modules}
            initialDate={isWithinWeek(today, weekStart) ? today : weekStart}
            defaultMinutes={plan.settings.sessionMinutes}
            onCancel={() => setAdding(false)}
            onSave={(value) => {
              dispatch({ type: "add-session", id: crypto.randomUUID(), ...value });
              setAdding(false);
            }}
          />
        </Modal>
      ) : null}

      {confirmRebuild ? (
        <ConfirmDialog
          title="Rebuild this week?"
          body="Unfinished sessions from the last build are replaced. Sessions you marked done, and sessions you added yourself, stay."
          confirmLabel="Rebuild"
          onCancel={() => setConfirmRebuild(false)}
          onConfirm={() => build(freshIds(nextCount))}
        />
      ) : null}

      <p className="sr-only">{formatLongDate(weekStart)}</p>
    </div>
  );
}

function SessionCard({
  session,
  code,
  colour,
  dispatch,
}: {
  session: StudySession;
  code: string;
  colour: string;
  dispatch: (action: Action) => void;
}) {
  return (
    <li className={session.done ? "session is-done" : "session"} style={{ borderTopColor: colour }}>
      <p className="code">{code}</p>
      <p className="focus">{session.focus}</p>
      <p className="meta">
        {session.minutes} min{session.generated ? "" : " · Yours"}
      </p>
      <div className="session-actions">
        <button
          type="button"
          className="check"
          aria-pressed={session.done}
          onClick={() => dispatch({ type: "toggle-session", id: session.id })}
        >
          {session.done ? "Done" : "Mark done"}
        </button>
        <button
          type="button"
          className="text-btn"
          onClick={() => dispatch({ type: "delete-session", id: session.id })}
        >
          Remove
        </button>
      </div>
    </li>
  );
}

function freshIds(count: number): string[] {
  return Array.from({ length: count }, () => crypto.randomUUID());
}
