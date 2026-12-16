import { useState } from "react";
import { isValidIsoDate } from "../dates";
import { MODULE_COLOURS, SESSION_LENGTHS, type Exam, type Module } from "../types";
import { Field, FormError, ModuleSelect } from "./bits";

export function ModuleEditor({
  initial,
  suggestedColour,
  onCancel,
  onSave,
}: {
  initial?: Module;
  suggestedColour: string;
  onCancel: () => void;
  onSave: (value: { code: string; title: string; colour: string }) => void;
}) {
  const [code, setCode] = useState(initial?.code ?? "");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [colour, setColour] = useState(initial?.colour ?? suggestedColour);
  const [error, setError] = useState<string | null>(null);
  const colours = MODULE_COLOURS.includes(colour as (typeof MODULE_COLOURS)[number])
    ? MODULE_COLOURS
    : [colour, ...MODULE_COLOURS];

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!code.trim()) {
          setError("Enter a module code.");
          return;
        }
        onSave({ code, title, colour });
      }}
    >
      <Field label="Code" hint="The code is enough. Add the title when you have it.">
        {(id) => (
          <input
            id={id}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            autoComplete="off"
            placeholder="CS210"
          />
        )}
      </Field>
      <Field label="Title" hint="Optional. Leave this blank if you do not want to guess the name.">
        {(id) => (
          <input
            id={id}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            autoComplete="off"
            placeholder="Optional module title"
          />
        )}
      </Field>
      <div className="field">
        <span className="label">Colour</span>
        <div className="swatches" role="radiogroup" aria-label="Colour">
          {colours.map((swatch) => (
            <button
              key={swatch}
              type="button"
              className="swatch"
              style={{ background: swatch }}
              aria-label={swatch}
              aria-checked={colour.toLowerCase() === swatch.toLowerCase()}
              role="radio"
              onClick={() => setColour(swatch)}
            />
          ))}
        </div>
      </div>
      <FormError message={error} />
      <div className="form-actions">
        <button type="button" className="ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="primary">
          {initial ? "Save module" : "Add module"}
        </button>
      </div>
    </form>
  );
}

export function AssignmentEditor({
  modules,
  initial,
  mode,
  onCancel,
  onSave,
}: {
  modules: Module[];
  initial?: { moduleId: string; title: string; dueDate: string };
  mode: "add" | "edit";
  onCancel: () => void;
  onSave: (value: { moduleId: string; title: string; dueDate: string }) => void;
}) {
  const [moduleId, setModuleId] = useState(initial?.moduleId ?? modules[0]?.id ?? "");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? "");
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!title.trim()) {
          setError("Enter a title.");
          return;
        }
        if (!isValidIsoDate(dueDate)) {
          setError("Choose a due date.");
          return;
        }
        onSave({ moduleId, title, dueDate });
      }}
    >
      <Field label="Module">
        {(id) => <ModuleSelect id={id} modules={modules} value={moduleId} onChange={setModuleId} />}
      </Field>
      <Field label="Title">
        {(id) => (
          <input
            id={id}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            autoComplete="off"
            placeholder="Problem sheet, essay, lab report"
          />
        )}
      </Field>
      <Field label="Due date">
        {(id) => (
          <input
            id={id}
            type="date"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
          />
        )}
      </Field>
      <FormError message={error} />
      <div className="form-actions">
        <button type="button" className="ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="primary">
          {mode === "edit" ? "Save assignment" : "Add assignment"}
        </button>
      </div>
    </form>
  );
}

export function ExamEditor({
  modules,
  initial,
  mode,
  onCancel,
  onSave,
}: {
  modules: Module[];
  initial?: Pick<Exam, "moduleId" | "label" | "date">;
  mode: "add" | "edit";
  onCancel: () => void;
  onSave: (value: { moduleId: string; label: string; date: string }) => void;
}) {
  const [moduleId, setModuleId] = useState(initial?.moduleId ?? modules[0]?.id ?? "");
  const [label, setLabel] = useState(initial?.label ?? "");
  const [date, setDate] = useState(initial?.date ?? "");
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!isValidIsoDate(date)) {
          setError("Choose the exam date.");
          return;
        }
        onSave({ moduleId, label, date });
      }}
    >
      <Field label="Module">
        {(id) => <ModuleSelect id={id} modules={modules} value={moduleId} onChange={setModuleId} />}
      </Field>
      <Field label="Label" hint="Optional. If you leave it blank, the planner calls it Exam.">
        {(id) => (
          <input
            id={id}
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            autoComplete="off"
            placeholder="Exam"
          />
        )}
      </Field>
      <Field label="Exam date" hint="Only fill this in when you know the real date.">
        {(id) => (
          <input
            id={id}
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        )}
      </Field>
      <FormError message={error} />
      <div className="form-actions">
        <button type="button" className="ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="primary">
          {mode === "edit" ? "Save exam" : "Add exam"}
        </button>
      </div>
    </form>
  );
}

export function SessionEditor({
  modules,
  initialDate,
  defaultMinutes,
  onCancel,
  onSave,
}: {
  modules: Module[];
  initialDate: string;
  defaultMinutes: number;
  onCancel: () => void;
  onSave: (value: { moduleId: string; date: string; minutes: number; focus: string }) => void;
}) {
  const [moduleId, setModuleId] = useState(modules[0]?.id ?? "");
  const [date, setDate] = useState(initialDate);
  const [minutes, setMinutes] = useState(defaultMinutes);
  const [focus, setFocus] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!isValidIsoDate(date)) {
          setError("Choose a day.");
          return;
        }
        onSave({ moduleId, date, minutes, focus });
      }}
    >
      <Field label="Module">
        {(id) => <ModuleSelect id={id} modules={modules} value={moduleId} onChange={setModuleId} />}
      </Field>
      <Field label="Day">
        {(id) => (
          <input
            id={id}
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        )}
      </Field>
      <Field label="Length">
        {(id) => (
          <select
            id={id}
            value={minutes}
            onChange={(event) => setMinutes(Number(event.target.value))}
          >
            {SESSION_LENGTHS.map((length) => (
              <option key={length} value={length}>
                {length} minutes
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Focus" hint="Optional. Blank sessions are labelled Review notes.">
        {(id) => (
          <input
            id={id}
            value={focus}
            onChange={(event) => setFocus(event.target.value)}
            autoComplete="off"
            placeholder="Past paper, lecture notes"
          />
        )}
      </Field>
      <FormError message={error} />
      <div className="form-actions">
        <button type="button" className="ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="primary">
          Add session
        </button>
      </div>
    </form>
  );
}

export function FirstExamEditor({
  date,
  onCancel,
  onSave,
}: {
  date: string;
  onCancel: () => void;
  onSave: (date: string) => void;
}) {
  const [value, setValue] = useState(date);
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!isValidIsoDate(value)) {
          setError("Choose a date.");
          return;
        }
        onSave(value);
      }}
    >
      <p className="dialog-copy">
        This is the countdown to your first exam. It is not attached to CS210 or any other module.
        The starting value is 9 January 2027. Change it when your timetable says something else.
      </p>
      <Field label="First exam date">
        {(id) => (
          <input
            id={id}
            type="date"
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        )}
      </Field>
      <FormError message={error} />
      <div className="form-actions">
        <button type="button" className="ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="primary">
          Save date
        </button>
      </div>
    </form>
  );
}
