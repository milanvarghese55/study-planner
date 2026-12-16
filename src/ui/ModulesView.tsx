import { useState } from "react";
import { formatShortDate, relativeDayLabel } from "../dates";
import { daysBetween } from "../dates";
import type { Action } from "../reducer";
import { displayModuleTitle, hasModuleTitle, nextColour } from "../seed";
import type { Plan } from "../types";
import { AssignmentEditor, ExamEditor, ModuleEditor } from "./editors";
import { ConfirmDialog, Modal } from "./Modal";

type Editor =
  | { kind: "module-add" }
  | { kind: "module-edit"; id: string }
  | { kind: "assignment-add"; moduleId: string }
  | { kind: "assignment-edit"; id: string }
  | { kind: "exam-add"; moduleId: string }
  | { kind: "exam-edit"; id: string }
  | { kind: "delete-module"; id: string }
  | null;

export function ModulesView({
  plan,
  today,
  dispatch,
}: {
  plan: Plan;
  today: string;
  dispatch: (action: Action) => void;
}) {
  const [editor, setEditor] = useState<Editor>(null);
  const close = () => setEditor(null);

  return (
    <div className="stack">
      <div className="section-head bare">
        <div>
          <p className="eyebrow">2026–27</p>
          <h2>Modules</h2>
          <p className="hint">Codes are filled in. Titles stay blank until you add them.</p>
        </div>
        <button type="button" className="primary" onClick={() => setEditor({ kind: "module-add" })}>
          Add module
        </button>
      </div>

      {plan.modules.length === 0 ? <p className="empty card">No modules yet.</p> : null}

      <ul className="module-grid">
        {plan.modules.map((module) => {
          const assignments = plan.assignments.filter(
            (assignment) => assignment.moduleId === module.id,
          );
          const exams = plan.exams.filter((exam) => exam.moduleId === module.id);
          return (
            <li key={module.id} className="card module-card">
              <span
                className="module-stripe"
                style={{ background: module.colour }}
                aria-hidden="true"
              />
              <div className="module-top">
                <div>
                  <h3 className="code-lg">{module.code}</h3>
                  <p
                    className={
                      hasModuleTitle(module.title) ? "module-title" : "module-title missing"
                    }
                  >
                    {displayModuleTitle(module.title)}
                  </p>
                </div>
                <div className="inline-actions">
                  <button
                    type="button"
                    className="ghost"
                    onClick={() => setEditor({ kind: "module-edit", id: module.id })}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="ghost danger-text"
                    onClick={() => setEditor({ kind: "delete-module", id: module.id })}
                  >
                    Delete
                  </button>
                </div>
              </div>

              <div className="module-block">
                <div className="block-head">
                  <h4>Exams</h4>
                  <button
                    type="button"
                    className="text-btn"
                    onClick={() => setEditor({ kind: "exam-add", moduleId: module.id })}
                  >
                    Add exam
                  </button>
                </div>
                {exams.length === 0 ? <p className="hint">No exam date yet.</p> : null}
                <ul className="mini-list">
                  {exams.map((exam) => (
                    <li key={exam.id}>
                      <div>
                        <p>{exam.label.trim() || "Exam"}</p>
                        <p className="meta">
                          {formatShortDate(exam.date)} ·{" "}
                          {relativeDayLabel(daysBetween(today, exam.date), "exam")}
                        </p>
                      </div>
                      <div className="inline-actions">
                        <button
                          type="button"
                          className="text-btn"
                          onClick={() => setEditor({ kind: "exam-edit", id: exam.id })}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="text-btn"
                          onClick={() => dispatch({ type: "delete-exam", id: exam.id })}
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="module-block">
                <div className="block-head">
                  <h4>Assignments</h4>
                  <button
                    type="button"
                    className="text-btn"
                    onClick={() => setEditor({ kind: "assignment-add", moduleId: module.id })}
                  >
                    Add assignment
                  </button>
                </div>
                {assignments.length === 0 ? <p className="hint">No assignments yet.</p> : null}
                <ul className="mini-list">
                  {assignments.map((assignment) => (
                    <li key={assignment.id} className={assignment.done ? "is-done" : undefined}>
                      <div>
                        <p>{assignment.title}</p>
                        <p className="meta">
                          {formatShortDate(assignment.dueDate)} ·{" "}
                          {assignment.done
                            ? "Done"
                            : relativeDayLabel(
                                daysBetween(today, assignment.dueDate),
                                "assignment",
                              )}
                        </p>
                      </div>
                      <div className="inline-actions">
                        <button
                          type="button"
                          className="text-btn"
                          aria-pressed={assignment.done}
                          onClick={() => dispatch({ type: "toggle-assignment", id: assignment.id })}
                        >
                          {assignment.done ? "Done" : "Mark done"}
                        </button>
                        <button
                          type="button"
                          className="text-btn"
                          onClick={() => setEditor({ kind: "assignment-edit", id: assignment.id })}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="text-btn"
                          onClick={() => dispatch({ type: "delete-assignment", id: assignment.id })}
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          );
        })}
      </ul>

      {editor?.kind === "module-add" ? (
        <Modal title="Add module" onClose={close}>
          <ModuleEditor
            suggestedColour={nextColour(plan.modules)}
            onCancel={close}
            onSave={(value) => {
              dispatch({ type: "add-module", id: crypto.randomUUID(), ...value });
              close();
            }}
          />
        </Modal>
      ) : null}

      {editor?.kind === "module-edit" ? renderModuleEdit(plan, editor.id, close, dispatch) : null}

      {editor?.kind === "assignment-add" ? (
        <Modal title="Add assignment" onClose={close}>
          <AssignmentEditor
            modules={plan.modules}
            mode="add"
            initial={{ moduleId: editor.moduleId, title: "", dueDate: "" }}
            onCancel={close}
            onSave={(value) => {
              dispatch({ type: "add-assignment", id: crypto.randomUUID(), ...value });
              close();
            }}
          />
        </Modal>
      ) : null}

      {editor?.kind === "assignment-edit"
        ? renderAssignmentEdit(plan, editor.id, close, dispatch)
        : null}

      {editor?.kind === "exam-add" ? (
        <Modal title="Add exam" onClose={close}>
          <ExamEditor
            modules={plan.modules}
            mode="add"
            initial={{ moduleId: editor.moduleId, label: "", date: "" }}
            onCancel={close}
            onSave={(value) => {
              dispatch({ type: "add-exam", id: crypto.randomUUID(), ...value });
              close();
            }}
          />
        </Modal>
      ) : null}

      {editor?.kind === "exam-edit" ? renderExamEdit(plan, editor.id, close, dispatch) : null}

      {editor?.kind === "delete-module" ? (
        <ConfirmDialog
          title={`Delete ${plan.modules.find((module) => module.id === editor.id)?.code ?? "this module"}?`}
          body="Its assignments, exams, and study sessions are deleted too."
          confirmLabel="Delete module"
          danger
          onCancel={close}
          onConfirm={() => {
            dispatch({ type: "delete-module", id: editor.id });
            close();
          }}
        />
      ) : null}
    </div>
  );
}

function renderModuleEdit(
  plan: Plan,
  id: string,
  close: () => void,
  dispatch: (action: Action) => void,
) {
  const module = plan.modules.find((item) => item.id === id);
  if (!module) return null;
  return (
    <Modal title={`Edit ${module.code}`} onClose={close}>
      <ModuleEditor
        initial={module}
        suggestedColour={module.colour}
        onCancel={close}
        onSave={(value) => {
          dispatch({ type: "update-module", id, ...value });
          close();
        }}
      />
    </Modal>
  );
}

function renderAssignmentEdit(
  plan: Plan,
  id: string,
  close: () => void,
  dispatch: (action: Action) => void,
) {
  const assignment = plan.assignments.find((item) => item.id === id);
  if (!assignment) return null;
  return (
    <Modal title="Edit assignment" onClose={close}>
      <AssignmentEditor
        modules={plan.modules}
        mode="edit"
        initial={assignment}
        onCancel={close}
        onSave={(value) => {
          dispatch({ type: "update-assignment", id, ...value });
          close();
        }}
      />
    </Modal>
  );
}

function renderExamEdit(
  plan: Plan,
  id: string,
  close: () => void,
  dispatch: (action: Action) => void,
) {
  const exam = plan.exams.find((item) => item.id === id);
  if (!exam) return null;
  return (
    <Modal title="Edit exam" onClose={close}>
      <ExamEditor
        modules={plan.modules}
        mode="edit"
        initial={exam}
        onCancel={close}
        onSave={(value) => {
          dispatch({ type: "update-exam", id, ...value });
          close();
        }}
      />
    </Modal>
  );
}
