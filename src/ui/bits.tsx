import { useId, type ReactNode } from "react";
import { progressPercent, type Progress } from "../progress";
import { statusLabel, type DeadlineStatus } from "../deadlines";
import type { Module } from "../types";

export function Meter({
  label,
  progress,
  hint,
}: {
  label: string;
  progress: Progress;
  hint?: string;
}) {
  const percent = progressPercent(progress);
  return (
    <div className="meter-block">
      <div className="meter-top">
        <span>{label}</span>
        <span className="nums">
          {progress.done}/{progress.total}
        </span>
      </div>
      <div
        className="meter"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={progress.total}
        aria-valuenow={progress.done}
        aria-label={label}
      >
        <span style={{ width: `${percent}%` }} />
      </div>
      {hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}

export function Badge({ status }: { status: DeadlineStatus }) {
  return <span className={`badge badge-${status}`}>{statusLabel(status)}</span>;
}

export function ModuleSelect({
  id,
  modules,
  value,
  onChange,
}: {
  id: string;
  modules: Module[];
  value: string;
  onChange: (moduleId: string) => void;
}) {
  return (
    <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
      {modules.map((module) => (
        <option key={module.id} value={module.id}>
          {module.code}
          {module.title.trim() ? ` · ${module.title.trim()}` : ""}
        </option>
      ))}
    </select>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children(id)}
      {hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p className="form-error" role="alert">
      {message}
    </p>
  );
}

export function moduleMap(modules: Module[]): Map<string, Module> {
  return new Map(modules.map((module) => [module.id, module]));
}
