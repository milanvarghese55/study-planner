import { useEffect, useReducer, useRef, useState } from "react";
import { createSeedPlan } from "../seed";
import { reducePlan, type Action } from "../reducer";
import { exportFilename, loadPlan, parsePlan, savePlan, serialisePlan } from "../storage";
import type { Plan } from "../types";
import { DeadlinesView } from "./DeadlinesView";
import { ModulesView } from "./ModulesView";
import { ConfirmDialog } from "./Modal";
import { TodayView } from "./TodayView";
import { useToday } from "./useToday";
import { WeekView } from "./WeekView";

type ViewId = "today" | "week" | "modules" | "deadlines";

const VIEWS: { id: ViewId; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "week", label: "Week" },
  { id: "modules", label: "Modules" },
  { id: "deadlines", label: "Deadlines" },
];

export function App() {
  const today = useToday();
  const [plan, dispatch] = useReducer(reducePlan, today, (day) =>
    loadPlan(window.localStorage, day),
  );
  const [view, setView] = useState<ViewId>("today");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      savePlan(window.localStorage, plan);
    } catch {
      setError("This browser blocked saving. Export a copy so the plan is not only on this page.");
    }
  }, [plan]);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(id);
  }, [notice]);

  return (
    <div className="app">
      <a className="skip" href="#content">
        Skip to content
      </a>
      <header className="top">
        <div className="brand">
          <Logo />
          <div>
            <p className="eyebrow">Maynooth · 2026–27</p>
            <h1>Study desk</h1>
          </div>
        </div>
        <nav className="nav" aria-label="Sections">
          {VIEWS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-current={view === item.id ? "page" : undefined}
              onClick={() => setView(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <PlanMenu
          plan={plan}
          today={today}
          dispatch={dispatch}
          onNotice={(message) => {
            setError(null);
            setNotice(message);
          }}
          onError={(message) => {
            setNotice(null);
            setError(message);
          }}
        />
      </header>

      <main id="content">
        {error ? (
          <p className="banner error" role="alert">
            {error}
            <button type="button" className="text-btn" onClick={() => setError(null)}>
              Dismiss
            </button>
          </p>
        ) : null}
        {notice ? (
          <p className="banner" role="status">
            {notice}
          </p>
        ) : null}

        {view === "today" ? (
          <TodayView
            plan={plan}
            today={today}
            dispatch={dispatch}
            onOpenModules={() => setView("modules")}
          />
        ) : null}
        {view === "week" ? <WeekView plan={plan} today={today} dispatch={dispatch} /> : null}
        {view === "modules" ? <ModulesView plan={plan} today={today} dispatch={dispatch} /> : null}
        {view === "deadlines" ? (
          <DeadlinesView plan={plan} today={today} dispatch={dispatch} />
        ) : null}
      </main>

      <footer className="foot">
        <p>
          Saved in this browser. Export a JSON copy before you clear site data or switch computers.
        </p>
      </footer>
    </div>
  );
}

function PlanMenu({
  plan,
  today,
  dispatch,
  onNotice,
  onError,
}: {
  plan: Plan;
  today: string;
  dispatch: (action: Action) => void;
  onNotice: (message: string) => void;
  onError: (message: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<Plan | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  function download() {
    const blob = new Blob([serialisePlan(plan)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = exportFilename(today);
    link.click();
    URL.revokeObjectURL(url);
    onNotice(`Downloaded ${exportFilename(today)}.`);
  }

  function onFile(file: File) {
    file
      .text()
      .then((text) => {
        try {
          setPendingImport(parsePlan(text));
        } catch (caught) {
          onError(caught instanceof Error ? caught.message : "Could not read that file.");
        }
      })
      .catch(() => onError("Could not read that file."));
  }

  return (
    <div className="plan-menu">
      <button type="button" className="ghost" onClick={download}>
        Export
      </button>
      <button type="button" className="ghost" onClick={() => fileRef.current?.click()}>
        Import
      </button>
      <button type="button" className="ghost" onClick={() => setConfirmReset(true)}>
        Reset
      </button>
      <input
        ref={fileRef}
        className="file-input"
        type="file"
        accept="application/json,.json"
        aria-label="Import plan JSON"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onFile(file);
        }}
      />
      {pendingImport ? (
        <ConfirmDialog
          title="Replace this plan?"
          body="The file will replace the modules, deadlines, and sessions saved in this browser. Export first if you still want the current plan."
          confirmLabel="Replace plan"
          danger
          onCancel={() => setPendingImport(null)}
          onConfirm={() => {
            dispatch({ type: "replace", plan: pendingImport });
            setPendingImport(null);
            onNotice("Imported the plan from the file.");
          }}
        />
      ) : null}
      {confirmReset ? (
        <ConfirmDialog
          title="Reset to the six module codes?"
          body="Titles, deadlines, and sessions are cleared. The modules go back to CS210, CS220, CS265, CS285, ST221, and MT201S, and the first exam date goes back to 9 January 2027."
          confirmLabel="Reset plan"
          danger
          onCancel={() => setConfirmReset(false)}
          onConfirm={() => {
            dispatch({ type: "replace", plan: createSeedPlan(today) });
            setConfirmReset(false);
            onNotice("Reset to the 2026–27 module codes.");
          }}
        />
      ) : null}
    </div>
  );
}

function Logo() {
  return (
    <svg className="logo" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#1B4D3E" />
      <rect x="8" y="7" width="16" height="18" rx="2" fill="#F6F1E7" />
      <path d="M8 12h16" stroke="#1B4D3E" strokeWidth="1.5" />
      <path d="M12 6.5v3M20 6.5v3" stroke="#F6F1E7" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="16" cy="19" r="2.2" fill="#C4622D" />
    </svg>
  );
}
