import { useState } from "react";
import {
  daysBetween,
  firstExamCountdown,
  formatLongDate,
  formatShortDate,
  relativeDayLabel,
  startOfWeek,
} from "../dates";
import { filterDeadlines, flagSummary, listDeadlines } from "../deadlines";
import { sessionProgress, taskProgress } from "../progress";
import { displayModuleTitle, hasModuleTitle } from "../seed";
import type { Action } from "../reducer";
import type { Plan } from "../types";
import { Badge, Meter, moduleMap } from "./bits";
import { FirstExamEditor } from "./editors";
import { Modal } from "./Modal";

export function TodayView({
  plan,
  today,
  dispatch,
  onOpenModules,
}: {
  plan: Plan;
  today: string;
  dispatch: (action: Action) => void;
  onOpenModules: () => void;
}) {
  const [editingDate, setEditingDate] = useState(false);
  const days = daysBetween(today, plan.settings.firstExamDate);
  const countdown = firstExamCountdown(days);
  const weekStart = startOfWeek(today);
  const sessions = sessionProgress(plan.sessions, weekStart);
  const tasks = taskProgress(plan.assignments);
  const rows = listDeadlines(plan, today);
  const upcoming = filterDeadlines(rows, "open").slice(0, 4);
  const modules = moduleMap(plan.modules);
  const todaySessions = plan.sessions
    .filter((session) => session.date === today)
    .sort((a, b) => a.moduleId.localeCompare(b.moduleId));

  return (
    <div className="stack">
      <div className="today-grid">
        <section className="hero card">
          <p className="eyebrow">First exam</p>
          <p className={countdown.value === "Today" ? "hero-num word" : "hero-num"}>
            {countdown.value}
          </p>
          <p className="hero-unit">{countdown.unit}</p>
          <p className="hero-date">{formatLongDate(plan.settings.firstExamDate)}</p>
          <p className="hero-note">
            This is the date you set for your first exam, not a paper for one module. The starting
            date is 9 January 2027.
          </p>
          <button type="button" className="ghost" onClick={() => setEditingDate(true)}>
            Change first exam date
          </button>
        </section>

        <section className="card side-card">
          <h2>This week</h2>
          <Meter
            label="Sessions done"
            progress={sessions}
            hint={sessions.total === 0 ? "Build a week to start counting sessions." : undefined}
          />
          <Meter
            label="Tasks done"
            progress={tasks}
            hint={tasks.total === 0 ? "Assignments you add show up here." : undefined}
          />
          <p className="flag-line">{flagSummary(rows)}</p>
        </section>
      </div>

      <section className="card">
        <div className="section-head">
          <h2>Coming up</h2>
          <p className="hint">Due soon means within 7 days. Overdue work is flagged in red.</p>
        </div>
        {upcoming.length === 0 ? (
          <p className="empty">
            No open deadlines yet. Add an assignment or an exam on a module and the countdown for
            that date will show here.
          </p>
        ) : (
          <ul className="deadline-list">
            {upcoming.map((row) => {
              const module = modules.get(row.moduleId);
              if (!module) return null;
              return (
                <li key={`${row.kind}-${row.id}`} className="deadline-row">
                  <span className="dot" style={{ background: module.colour }} aria-hidden="true" />
                  <div>
                    <p className="row-title">
                      <span className="code">{module.code}</span>
                      {row.title}
                    </p>
                    <p className="meta">
                      {row.kind === "exam" ? "Exam" : "Due"} {formatShortDate(row.date)} ·{" "}
                      {relativeDayLabel(row.days, row.kind)}
                    </p>
                  </div>
                  <Badge status={row.status} />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="card">
        <div className="section-head">
          <h2>{formatLongDate(today)}</h2>
        </div>
        {todaySessions.length === 0 ? (
          <p className="empty">
            Nothing planned today. Open Week and build a plan, or add a session by hand.
          </p>
        ) : (
          <ul className="session-list">
            {todaySessions.map((session) => {
              const module = modules.get(session.moduleId);
              if (!module) return null;
              return (
                <li
                  key={session.id}
                  className={session.done ? "session-row is-done" : "session-row"}
                >
                  <span className="bar" style={{ background: module.colour }} aria-hidden="true" />
                  <div>
                    <p className="row-title">
                      <span className="code">{module.code}</span>
                      {session.focus}
                    </p>
                    <p className="meta">
                      {session.minutes} min{session.generated ? "" : " · Added by you"}
                    </p>
                  </div>
                  <button
                    type="button"
                    className={session.done ? "ghost" : "primary"}
                    aria-pressed={session.done}
                    onClick={() => dispatch({ type: "toggle-session", id: session.id })}
                  >
                    {session.done ? "Done" : "Mark done"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="card">
        <div className="section-head">
          <h2>Modules</h2>
          <button type="button" className="ghost" onClick={onOpenModules}>
            Edit modules
          </button>
        </div>
        <ul className="chips">
          {plan.modules.map((module) => (
            <li key={module.id}>
              <button type="button" className="chip" onClick={onOpenModules}>
                <span className="dot" style={{ background: module.colour }} aria-hidden="true" />
                <span>{module.code}</span>
                <span className={hasModuleTitle(module.title) ? "chip-title" : "chip-title muted"}>
                  {displayModuleTitle(module.title)}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {plan.modules.length === 0 ? (
          <p className="empty">Add a module to start planning.</p>
        ) : null}
      </section>

      {editingDate ? (
        <Modal title="First exam date" onClose={() => setEditingDate(false)}>
          <FirstExamEditor
            date={plan.settings.firstExamDate}
            onCancel={() => setEditingDate(false)}
            onSave={(date) => {
              dispatch({ type: "set-first-exam", date });
              setEditingDate(false);
            }}
          />
        </Modal>
      ) : null}
    </div>
  );
}
