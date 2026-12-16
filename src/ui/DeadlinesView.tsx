import { useState } from "react";
import { formatShortDate, relativeDayLabel } from "../dates";
import {
  filterDeadlines,
  listDeadlines,
  type DeadlineFilter,
  type DeadlineRow,
} from "../deadlines";
import type { Action } from "../reducer";
import type { Plan } from "../types";
import { Badge, moduleMap } from "./bits";
import { AssignmentEditor, ExamEditor } from "./editors";
import { Modal } from "./Modal";

const FILTERS: { id: DeadlineFilter; label: string }[] = [
  { id: "open", label: "Open" },
  { id: "overdue", label: "Overdue" },
  { id: "soon", label: "Due soon" },
  { id: "all", label: "All" },
];

export function DeadlinesView({
  plan,
  today,
  dispatch,
}: {
  plan: Plan;
  today: string;
  dispatch: (action: Action) => void;
}) {
  const [filter, setFilter] = useState<DeadlineFilter>("open");
  const [adding, setAdding] = useState<null | "assignment" | "exam">(null);
  const [editing, setEditing] = useState<DeadlineRow | null>(null);
  const modules = moduleMap(plan.modules);
  const rows = filterDeadlines(listDeadlines(plan, today), filter);
  const noModules = plan.modules.length === 0;

  return (
    <div className="stack">
      <div className="section-head bare">
        <div>
          <p className="eyebrow">Countdowns</p>
          <h2>Deadlines</h2>
          <p className="hint">
            Assignments that slip past their date are overdue. An exam date that has passed is
            marked past, because the paper is over. Due soon means the next 7 days, including today.
          </p>
        </div>
        <div className="inline-actions">
          <button
            type="button"
            className="ghost"
            disabled={noModules}
            onClick={() => setAdding("assignment")}
          >
            Add assignment
          </button>
          <button
            type="button"
            className="primary"
            disabled={noModules}
            onClick={() => setAdding("exam")}
          >
            Add exam
          </button>
        </div>
      </div>

      <div className="filters" role="toolbar" aria-label="Filter deadlines">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            className="ghost"
            aria-pressed={filter === item.id}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="empty card">
          {filter === "open"
            ? "Nothing open. Add a due date or an exam date and it will count down here."
            : "Nothing in this filter."}
        </p>
      ) : (
        <ul className="deadline-list card">
          {rows.map((row) => {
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
                    {formatShortDate(row.date)} · {relativeDayLabel(row.days, row.kind)}
                  </p>
                </div>
                <Badge status={row.status} />
                <div className="inline-actions">
                  {row.kind === "assignment" ? (
                    <button
                      type="button"
                      className="text-btn"
                      aria-pressed={row.done}
                      onClick={() => dispatch({ type: "toggle-assignment", id: row.id })}
                    >
                      {row.done ? "Done" : "Mark done"}
                    </button>
                  ) : null}
                  <button type="button" className="text-btn" onClick={() => setEditing(row)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className="text-btn"
                    onClick={() =>
                      dispatch(
                        row.kind === "exam"
                          ? { type: "delete-exam", id: row.id }
                          : { type: "delete-assignment", id: row.id },
                      )
                    }
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {adding === "assignment" ? (
        <Modal title="Add assignment" onClose={() => setAdding(null)}>
          <AssignmentEditor
            modules={plan.modules}
            mode="add"
            onCancel={() => setAdding(null)}
            onSave={(value) => {
              dispatch({ type: "add-assignment", id: crypto.randomUUID(), ...value });
              setAdding(null);
            }}
          />
        </Modal>
      ) : null}

      {adding === "exam" ? (
        <Modal title="Add exam" onClose={() => setAdding(null)}>
          <ExamEditor
            modules={plan.modules}
            mode="add"
            onCancel={() => setAdding(null)}
            onSave={(value) => {
              dispatch({ type: "add-exam", id: crypto.randomUUID(), ...value });
              setAdding(null);
            }}
          />
        </Modal>
      ) : null}

      {editing?.kind === "assignment" ? (
        <Modal title="Edit assignment" onClose={() => setEditing(null)}>
          <AssignmentEditor
            modules={plan.modules}
            mode="edit"
            initial={{
              moduleId: editing.moduleId,
              title: editing.title,
              dueDate: editing.date,
            }}
            onCancel={() => setEditing(null)}
            onSave={(value) => {
              dispatch({ type: "update-assignment", id: editing.id, ...value });
              setEditing(null);
            }}
          />
        </Modal>
      ) : null}

      {editing?.kind === "exam" ? (
        <Modal title="Edit exam" onClose={() => setEditing(null)}>
          <ExamEditor
            modules={plan.modules}
            mode="edit"
            initial={{
              moduleId: editing.moduleId,
              label: editing.title === "Exam" ? "" : editing.title,
              date: editing.date,
            }}
            onCancel={() => setEditing(null)}
            onSave={(value) => {
              dispatch({ type: "update-exam", id: editing.id, ...value });
              setEditing(null);
            }}
          />
        </Modal>
      ) : null}
    </div>
  );
}
