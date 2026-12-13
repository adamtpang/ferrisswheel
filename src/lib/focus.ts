// Daily plans, one per day, stored only in this browser's localStorage. Nothing here touches the network.
// Method: empty your head, pick at most two tasks that would make the day a success on their own,
// choose the one to do first, then give it one uninterrupted, timed block.

import { dayKey, parseDay, shiftDay, today } from "./journal";

export { dayKey, parseDay, shiftDay, today };

export type Task = { text: string; picked: boolean; done: boolean };

export type Plan = {
  /** Local calendar day, YYYY-MM-DD. Also the id. */
  date: string;
  createdAt: string;
  updatedAt: string;
  tasks: Task[];
  /** Index of the task to do first, or -1. */
  one: number;
  minutes: number;
  /** While running: when the block ends. */
  endsAt: string | null;
  /** While paused: milliseconds left. */
  left: number | null;
  /** Finished focus blocks today. */
  blocks: number;
};

export const MAX_TASKS = 12;
export const MAX_PICKED = 2;
export const LENGTHS = [25, 50, 90] as const;
const KEY = "ferrisswheel-focus-v1";

export const emptyTask = (): Task => ({ text: "", picked: false, done: false });

export function emptyPlan(date: string): Plan {
  const now = new Date().toISOString();
  return { date, createdAt: now, updatedAt: now, tasks: [emptyTask()], one: -1, minutes: 50, endsAt: null, left: null, blocks: 0 };
}

export const named = (p: Plan) => p.tasks.map((task, index) => ({ task, index })).filter((x) => x.task.text.trim());
export const picked = (p: Plan) => named(p).filter((x) => x.task.picked);
export const hasContent = (p: Plan) => named(p).length > 0;
/** The task to do first: the chosen one if it is still picked, else the first picked. */
export const theOne = (p: Plan) => picked(p).find((x) => x.index === p.one) ?? picked(p)[0] ?? null;

const parseList = (raw: string | null): Plan[] => {
  try {
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

export const loadPlans = (): Plan[] => (typeof window === "undefined" ? [] : parseList(window.localStorage.getItem(KEY)));

// A tiny external store over localStorage, for React's useSyncExternalStore.
const listeners = new Set<() => void>();
export function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
export const snapshot = () => window.localStorage.getItem(KEY) ?? "[]";
export const serverSnapshot = () => null;
/** Plans with something written, newest day first. */
export const parsePlans = (raw: string) => parseList(raw).filter(hasContent).sort((a, b) => b.date.localeCompare(a.date));

function saveAll(list: Plan[]) {
  window.localStorage.setItem(KEY, JSON.stringify(list));
  listeners.forEach((cb) => cb());
}

/** Saves a day's plan. A plan with nothing written is removed instead of kept. */
export function savePlan(p: Plan) {
  const list = loadPlans().filter((x) => x.date !== p.date);
  if (hasContent(p)) list.push({ ...p, updatedAt: new Date().toISOString() });
  saveAll(list);
}

export function deletePlan(date: string) {
  saveAll(loadPlans().filter((x) => x.date !== date));
}

// Timer. The plan stores an end time while running, so a reload or a sleeping laptop keeps time.
export type TimerState = "idle" | "running" | "paused";
export const timerState = (p: Plan): TimerState => (p.endsAt ? "running" : p.left !== null ? "paused" : "idle");
export const msLeft = (p: Plan, now: number) =>
  p.endsAt ? Math.max(0, new Date(p.endsAt).getTime() - now) : (p.left ?? p.minutes * 60_000);

export const start = (p: Plan, now: number): Plan => ({ ...p, endsAt: new Date(now + msLeft(p, now)).toISOString(), left: null });
export const pause = (p: Plan, now: number): Plan => ({ ...p, endsAt: null, left: msLeft(p, now) });
export const reset = (p: Plan): Plan => ({ ...p, endsAt: null, left: null });
export const finish = (p: Plan): Plan => ({ ...p, endsAt: null, left: null, blocks: p.blocks + 1 });

export const clock = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export function toMarkdown(p: Plan, fmtDate: (d: Date) => string): string {
  const one = theOne(p);
  const lines = [`# Today's one thing: ${fmtDate(parseDay(p.date)!)}`, ""];
  lines.push(`**The one thing:** ${one ? `${one.task.text.trim()}${one.task.done ? " (done)" : ""}` : "_Not picked._"}`, "");
  lines.push("## Picked", "");
  const ps = picked(p);
  if (!ps.length) lines.push("_None._");
  ps.forEach(({ task }) => lines.push(`- [${task.done ? "x" : " "}] ${task.text.trim()}`));
  lines.push("", `Focus blocks finished: ${p.blocks}`, "", "## Everything else", "");
  const rest = named(p).filter((x) => !x.task.picked);
  if (!rest.length) lines.push("_Nothing._");
  rest.forEach(({ task }) => lines.push(`- ${task.text.trim()}`));
  lines.push("");
  return lines.join("\n");
}
