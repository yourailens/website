"use client";

import { useMemo, useState } from "react";
import type { PlannerMember, PlannerTask } from "@/data/planner";
import TaskCard from "@/components/planner/TaskCard";
import { useSetPlannerHeader } from "@/components/planner/planner-header";
import { P_PAGE } from "@/components/planner/planner-ui";

type View = "all" | "mine" | "hold" | "completed";
type When = "today" | "any";

function live(task: PlannerTask) {
  return task.status !== "done" && task.status !== "on_hold";
}

function todayKey() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

function dueKey(deadline: string | null) {
  return deadline ? deadline.slice(0, 10) : "";
}

export default function TasksDesk({
  me,
  initialTasks,
}: {
  me: PlannerMember;
  initialTasks: PlannerTask[];
}) {
  const [view, setView] = useState<View>("all");
  const [when, setWhen] = useState<When>("today");
  const today = useMemo(() => todayKey(), []);

  const shown = useMemo(() => {
    const tasks =
      view === "completed"
        ? initialTasks.filter((task) => task.status === "done")
        : view === "hold"
          ? initialTasks.filter((task) => task.status === "on_hold")
          : view === "mine"
            ? initialTasks.filter((task) => task.assignee_id === me.id && live(task))
            : initialTasks.filter(live);
    const dated = when === "today" ? tasks.filter((task) => dueKey(task.deadline) === today) : tasks;
    return dated.slice().sort((a, b) => {
      const aDue = dueKey(a.deadline) || "9999-99-99";
      const bDue = dueKey(b.deadline) || "9999-99-99";
      return aDue.localeCompare(bDue);
    });
  }, [initialTasks, view, me.id, when, today]);

  const liveCount = initialTasks.filter(live).length;
  const doneCount = initialTasks.filter((task) => task.status === "done").length;
  useSetPlannerHeader({ kind: "tasks", open: liveCount, done: doneCount });

  function cards(tasks: PlannerTask[], empty: string) {
    if (!tasks.length) return <p className="text-[16px] text-white/50">{empty}</p>;
    return (
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {tasks.map((task) => (
          <li key={task.id} className="min-w-0">
            <TaskCard
              task={task}
              mine={me.is_ceo || task.assignee_id === me.id}
              canRank={me.is_ceo || task.assignee_id === me.id || task.created_by === me.id}
            />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className={P_PAGE}>
      <div className="grid grid-cols-4 gap-1 rounded-[22px] border border-white/15 bg-white/[0.06] p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]">
        {(
          [
            ["all", "All"],
            ["mine", "Mine"],
            ["hold", "On hold"],
            ["completed", "Completed"],
          ] as const
        ).map(([id, label]) => {
          const on = view === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              onClick={() => setView(id)}
              className={`flex min-h-12 min-w-0 items-center justify-center gap-1 rounded-[16px] px-1 text-[12px] font-semibold sm:gap-1.5 sm:text-[14px] ${
                on
                  ? id === "completed"
                    ? "bg-[#34c759] text-white shadow-[0_8px_18px_-10px_rgba(52,199,89,0.95)]"
                    : id === "hold"
                      ? "bg-[#facc15] text-[#1a1408] shadow-[0_8px_18px_-10px_rgba(250,204,21,0.95)]"
                      : "bg-white text-[#111] shadow-[0_8px_18px_-12px_rgba(0,0,0,0.6)]"
                  : "text-white/70"
              }`}
            >
              {id === "all" ? (
                <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" aria-hidden>
                  <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
                  <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
                  <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
                  <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
                </svg>
              ) : null}
              {id === "mine" ? (
                <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" aria-hidden>
                  <circle cx="12" cy="8" r="3" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M6 18.5c.8-2.4 2.8-3.5 6-3.5s5.2 1.1 6 3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              ) : null}
              {id === "hold" ? (
                <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" aria-hidden>
                  <path d="M8 6v12M16 6v12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                </svg>
              ) : null}
              {id === "completed" ? (
                <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" aria-hidden>
                  <path d="M6 12.5 10 16.5 18 8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : null}
              {label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-[22px] border border-white/15 bg-white/[0.06] p-1.5 sm:flex sm:w-fit">
        {(
          [
            ["today", "Today"],
            ["any", "All tasks"],
          ] as const
        ).map(([id, label]) => {
          const on = when === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              onClick={() => setWhen(id)}
              className={`inline-flex h-12 min-w-0 items-center justify-center gap-2 rounded-[16px] px-4 text-[15px] font-semibold sm:px-5 ${
                on ? "bg-white text-[#111]" : "text-white/70"
              }`}
            >
              {id === "today" ? (
                <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" aria-hidden>
                  <rect x="4" y="5" width="16" height="15" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M8 3.5v3M16 3.5v3M4 10h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" aria-hidden>
                  <path d="M5 7h14M5 12h14M5 17h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              )}
              {label}
            </button>
          );
        })}
      </div>

      <section>
        <h3 className="mb-3 text-[20px] font-bold">
          {when === "today"
            ? view === "hold"
              ? "On hold today"
              : view === "completed"
                ? "Completed today"
                : view === "mine"
                  ? "Mine today"
                  : "Today"
            : view === "hold"
              ? "On hold"
              : view === "completed"
                ? "Completed"
                : view === "mine"
                  ? "Mine"
                  : "Open"}
        </h3>
        {cards(
          shown,
          when === "today"
            ? "Nothing due today."
            : view === "hold"
              ? "Nothing on hold."
              : view === "completed"
                ? "Nothing completed yet."
                : view === "mine"
                  ? "Nothing assigned to you."
                  : "Nothing open.",
        )}
      </section>
    </div>
  );
}
