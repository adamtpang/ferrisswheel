// Dreamlines, stored only in this browser's localStorage. Nothing here touches the network.
// Method: list what you want to have, be and do; pick the four that would change the most;
// price them per month; Target Monthly Income = their total + 1.3 x monthly expenses.

export type Kind = "having" | "being" | "doing";

export type Dream = {
  text: string;
  /** Being only: the action that would show you got there. */
  doing: string;
  /** Cost as typed, in whole currency units. */
  cost: string;
  /** "month" = a monthly cost, "once" = a one-time cost spread over the timeline. */
  costType: "month" | "once";
  starred: boolean;
  steps: [string, string, string];
};

export type Dreamline = {
  id: string;
  createdAt: string;
  updatedAt: string;
  months: 6 | 12;
  having: Dream[];
  being: Dream[];
  doing: Dream[];
  expenses: string;
};

export const KINDS: { key: Kind; label: string; hint: string; letter: "A" | "B" | "C" }[] = [
  { key: "having", label: "Having", hint: "Things you want to own", letter: "A" },
  { key: "being", label: "Being", hint: "Who you want to be. Then turn it into something to do", letter: "B" },
  { key: "doing", label: "Doing", hint: "Places, experiences, things to learn", letter: "C" },
];

export const MAX_PER_KIND = 5;
export const MAX_STARRED = 4;
const KEY = "ferrisswheel-dreamlines-v1";

export const emptyDream = (): Dream => ({ text: "", doing: "", cost: "", costType: "month", starred: false, steps: ["", "", ""] });

export function newDreamline(): Dreamline {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
    months: 6,
    having: [emptyDream()],
    being: [emptyDream()],
    doing: [emptyDream()],
    expenses: "",
  };
}

const parseList = (raw: string | null): Dreamline[] => {
  try {
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

export const loadDreamlines = (): Dreamline[] => (typeof window === "undefined" ? [] : parseList(window.localStorage.getItem(KEY)));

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
export const parseDreamlines = (raw: string) => parseList(raw);

function saveAll(list: Dreamline[]) {
  window.localStorage.setItem(KEY, JSON.stringify(list));
  listeners.forEach((cb) => cb());
}

export function saveDreamline(d: Dreamline) {
  const list = loadDreamlines();
  const next = { ...d, updatedAt: new Date().toISOString() };
  const i = list.findIndex((x) => x.id === d.id);
  if (i >= 0) list[i] = next;
  else list.unshift(next);
  saveAll(list);
}

export function deleteDreamline(id: string) {
  saveAll(loadDreamlines().filter((d) => d.id !== id));
}

/** Reads a typed amount like "2,000" or "$45.50". Anything unreadable counts as 0. */
export function amount(s: string): number {
  const n = Number(s.replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

export const monthlyCost = (d: Dream, months: number) => (d.costType === "once" ? amount(d.cost) / months : amount(d.cost));

export const starred = (dl: Dreamline) =>
  KINDS.flatMap((k) => dl[k.key].map((dream, index) => ({ kind: k.key, index, dream }))).filter((x) => x.dream.starred);

export function totals(dl: Dreamline) {
  const sum = (kind: Kind) => dl[kind].filter((d) => d.starred).reduce((t, d) => t + monthlyCost(d, dl.months), 0);
  const A = sum("having");
  const B = sum("being");
  const C = sum("doing");
  const buffered = amount(dl.expenses) * 1.3;
  const tmi = A + B + C + buffered;
  return { A, B, C, buffered, tmi, tdi: tmi / 30 };
}

export const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

export function revisitDate(dl: Dreamline): Date {
  const d = new Date(dl.createdAt);
  d.setMonth(d.getMonth() + dl.months);
  return d;
}

const dreamName = (kind: Kind, d: Dream) => (kind === "being" && d.doing.trim() ? `${d.text.trim()} (${d.doing.trim()})` : d.text.trim());

export function toMarkdown(dl: Dreamline, fmtDate: (d: Date | string) => string): string {
  const t = totals(dl);
  const lines = [`# Dreamline: ${dl.months} months`, "", `Started ${fmtDate(dl.createdAt)}. Revisit on ${fmtDate(revisitDate(dl))}.`, ""];
  for (const k of KINDS) {
    const list = dl[k.key].filter((d) => d.text.trim());
    lines.push(`## ${k.label}`, "");
    if (!list.length) lines.push("_None._");
    for (const d of list) {
      const cost = amount(d.cost) ? ` (${money(amount(d.cost))}${d.costType === "once" ? " once" : "/month"})` : "";
      lines.push(`- ${d.starred ? "**[picked]** " : ""}${dreamName(k.key, d)}${cost}`);
    }
    lines.push("");
  }
  lines.push(
    "## Target monthly income",
    "",
    `- Having (A): ${money(t.A)}/month`,
    `- Being (B): ${money(t.B)}/month`,
    `- Doing (C): ${money(t.C)}/month`,
    `- Monthly expenses x 1.3: ${money(t.buffered)}`,
    "",
    `**Target monthly income: ${money(t.tmi)}.** Target daily income: ${money(t.tdi)}.`,
    "",
    "## Steps",
    "",
  );
  const picks = starred(dl);
  if (!picks.length) lines.push("_No dreams picked._", "");
  for (const p of picks) {
    lines.push(`**${dreamName(p.kind, p.dream) || "Untitled"}**`, "");
    ["Now", "Tomorrow", "Day after"].forEach((label, i) => lines.push(`${i + 1}. ${label}: ${p.dream.steps[i].trim() || "_Not set._"}`));
    lines.push("");
  }
  return lines.join("\n");
}
