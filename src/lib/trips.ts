// Mini-retirement plans, stored only in this browser's localStorage. Nothing here touches the network.
// Method: price a few months living somewhere else against staying home, see how long your savings
// last there, then work through a countdown checklist before you go.

import { amount } from "./dreamlines";

export { amount, money } from "./dreamlines";

export type Line = { label: string; cost: string };
export type Task = { text: string; done: boolean };
export type CostKey = "there" | "home" | "once";

export type Trip = {
  id: string;
  createdAt: string;
  updatedAt: string;
  place: string;
  months: number;
  /** YYYY-MM, or "" if not set. */
  start: string;
  /** What a month costs you now, living at home. */
  homeNow: string;
  there: Line[];
  home: Line[];
  once: Line[];
  savings: string;
  income: string;
  tasks: Task[];
};

export const COSTS: { key: CostKey; title: string; hint: string; examples: string[] }[] = [
  { key: "there", title: "Living there, per month", hint: "Rent, food, transport, phone, fun.", examples: ["Rent", "Food", "Transport"] },
  { key: "home", title: "Still paying at home, per month", hint: "Whatever keeps running while you are away.", examples: ["Storage", "Subscriptions"] },
  { key: "once", title: "One-off costs", hint: "Paid once for the whole trip.", examples: ["Flights", "Visa", "Travel insurance"] },
];

export const DEFAULT_TASKS = [
  "Pick dates and book the flight out",
  "Decide what happens to your home (sublet, store, give notice)",
  "Move bills to autopay or cancel them",
  "Scan passport, licence and key documents",
  "Buy travel and health insurance",
  "Tell your bank and card issuer where you will be",
  "Set an away message and tell people how to reach you",
  "Pack light: one bag you can carry",
];

export const MONTH_OPTIONS = [1, 2, 3, 4, 6, 9, 12] as const;
export const MAX_LINES = 12;
const KEY = "ferrisswheel-trips-v1";

const lines = (labels: string[]): Line[] => labels.map((label) => ({ label, cost: "" }));

export function newTrip(): Trip {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
    place: "",
    months: 3,
    start: "",
    homeNow: "",
    there: lines(COSTS[0].examples),
    home: lines(COSTS[1].examples),
    once: lines(COSTS[2].examples),
    savings: "",
    income: "",
    tasks: DEFAULT_TASKS.map((text) => ({ text, done: false })),
  };
}

const sum = (ls: Line[]) => ls.reduce((s, l) => s + amount(l.cost), 0);

export function totals(t: Trip) {
  const there = sum(t.there);
  const home = sum(t.home);
  const once = sum(t.once);
  const monthlyAway = there + home;
  const away = monthlyAway * t.months + once;
  const stay = amount(t.homeNow) * t.months;
  const income = amount(t.income);
  const savings = amount(t.savings);
  // Months your savings carry you there, after the one-off costs, with any income while away.
  const burn = monthlyAway - income;
  const left = savings - once;
  const runway = left <= 0 ? 0 : burn <= 0 ? Infinity : left / burn;
  return { there, home, once, monthlyAway, away, stay, diff: away - stay, runway, savings, income };
}

/** Whole months from now until the start month; negative once it has started. Null if no start. */
export function monthsUntil(t: Trip, today = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})$/.exec(t.start);
  if (!m) return null;
  return (Number(m[1]) - today.getFullYear()) * 12 + (Number(m[2]) - 1 - today.getMonth());
}

export const doneCount = (t: Trip) => t.tasks.filter((x) => x.text.trim() && x.done).length;
export const taskCount = (t: Trip) => t.tasks.filter((x) => x.text.trim()).length;

const parseList = (raw: string | null): Trip[] => {
  try {
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

export const loadTrips = (): Trip[] => (typeof window === "undefined" ? [] : parseList(window.localStorage.getItem(KEY)));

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
export const parseTrips = (raw: string) => parseList(raw);

function saveAll(list: Trip[]) {
  window.localStorage.setItem(KEY, JSON.stringify(list));
  listeners.forEach((cb) => cb());
}

export function saveTrip(t: Trip) {
  const list = loadTrips();
  const next = { ...t, updatedAt: new Date().toISOString() };
  const i = list.findIndex((x) => x.id === t.id);
  if (i >= 0) list[i] = next;
  else list.unshift(next);
  saveAll(list);
}

export function deleteTrip(id: string) {
  saveAll(loadTrips().filter((t) => t.id !== id));
}

export const fmtRunway = (n: number) => (n === Infinity ? "Indefinitely" : `${(Math.floor(n * 10) / 10).toLocaleString("en-US")} months`);

export function toMarkdown(t: Trip, money: (n: number) => string): string {
  const x = totals(t);
  const lines = [`# Mini-retirement: ${t.place.trim() || "Somewhere"}, ${t.months} month${t.months > 1 ? "s" : ""}`, ""];
  if (t.start) lines.push(`Starting ${t.start}.`, "");
  for (const c of COSTS) {
    lines.push(`## ${c.title}`, "");
    const ls = t[c.key].filter((l) => l.label.trim() || amount(l.cost));
    if (!ls.length) lines.push("_Nothing._");
    ls.forEach((l) => lines.push(`- ${l.label.trim() || "Other"}: ${money(amount(l.cost))}`));
    lines.push("");
  }
  lines.push(
    "## Numbers",
    "",
    `- A month away: ${money(x.monthlyAway)}`,
    `- The whole trip: ${money(x.away)}`,
    `- Staying home for the same time: ${money(x.stay)}`,
    `- Difference: ${x.diff >= 0 ? `${money(x.diff)} more` : `${money(-x.diff)} less`} than staying home`,
    `- Savings last there: ${fmtRunway(x.runway)}`,
    "",
    "## Before you go",
    "",
  );
  t.tasks.filter((k) => k.text.trim()).forEach((k) => lines.push(`- [${k.done ? "x" : " "}] ${k.text.trim()}`));
  lines.push("");
  return lines.join("\n");
}
