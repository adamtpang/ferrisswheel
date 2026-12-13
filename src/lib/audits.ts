// 80/20 audits, stored only in this browser's localStorage. Nothing here touches the network.
// Method: list the sources in one area of life, score the good each brings and the trouble each
// causes, find the few that account for 80% of each, decide what to do more of, keep or cut,
// and keep a not-to-do list.

import { amount } from "./dreamlines";

export type Tag = "" | "more" | "keep" | "cut";

export type Item = { name: string; good: string; trouble: string; tag: Tag };

export type Audit = {
  id: string;
  createdAt: string;
  updatedAt: string;
  area: string;
  items: Item[];
  common: string;
  notToDo: string[];
};

export const AREAS = ["Clients", "Activities", "People", "Products"] as const;
export const TAGS: { key: Exclude<Tag, "">; label: string }[] = [
  { key: "more", label: "More" },
  { key: "keep", label: "Keep" },
  { key: "cut", label: "Cut" },
];
export const MAX_ITEMS = 30;
export const SHARE = 0.8;
const KEY = "ferrisswheel-audits-v1";

export const emptyItem = (): Item => ({ name: "", good: "", trouble: "", tag: "" });

export function newAudit(): Audit {
  const now = new Date().toISOString();
  return { id: crypto.randomUUID(), createdAt: now, updatedAt: now, area: "", items: [emptyItem()], common: "", notToDo: [""] };
}

const parseList = (raw: string | null): Audit[] => {
  try {
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

export const loadAudits = (): Audit[] => (typeof window === "undefined" ? [] : parseList(window.localStorage.getItem(KEY)));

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
export const parseAudits = (raw: string) => parseList(raw);

function saveAll(list: Audit[]) {
  window.localStorage.setItem(KEY, JSON.stringify(list));
  listeners.forEach((cb) => cb());
}

export function saveAudit(a: Audit) {
  const list = loadAudits();
  const next = { ...a, updatedAt: new Date().toISOString() };
  const i = list.findIndex((x) => x.id === a.id);
  if (i >= 0) list[i] = next;
  else list.unshift(next);
  saveAll(list);
}

export function deleteAudit(id: string) {
  saveAll(loadAudits().filter((a) => a.id !== id));
}

/** Items with a name, keeping their original index. */
export const named = (a: Audit) => a.items.map((item, index) => ({ item, index })).filter((x) => x.item.name.trim());

export type Row = { index: number; name: string; value: number; share: number; cumulative: number; inTop: boolean };

/**
 * Sorts named items by one score and marks the smallest group, from the top down,
 * that adds up to at least 80% of the total.
 */
export function pareto(a: Audit, key: "good" | "trouble") {
  const scored = named(a)
    .map(({ item, index }) => ({ index, name: item.name.trim(), value: amount(item[key]) }))
    .filter((r) => r.value > 0)
    .sort((x, y) => y.value - x.value);
  const total = scored.reduce((t, r) => t + r.value, 0);
  let running = 0;
  let reached = false;
  const rows: Row[] = scored.map((r) => {
    const inTop = !reached;
    running += r.value;
    if (running >= total * SHARE - 1e-9) reached = true;
    return { ...r, share: r.value / total, cumulative: running / total, inTop };
  });
  const top = rows.filter((r) => r.inTop);
  return { rows, total, top, scored: rows.length, of: named(a).length };
}

export function revisitDate(a: Audit): Date {
  const d = new Date(a.createdAt);
  d.setMonth(d.getMonth() + 1);
  return d;
}

const pct = (n: number) => `${Math.round(n * 100)}%`;

export function toMarkdown(a: Audit, fmtDate: (d: Date | string) => string): string {
  const good = pareto(a, "good");
  const trouble = pareto(a, "trouble");
  const lines = [`# 80/20 audit: ${a.area.trim() || "Untitled"}`, "", `Done ${fmtDate(a.createdAt)}. Redo on ${fmtDate(revisitDate(a))}.`, ""];
  const section = (title: string, p: ReturnType<typeof pareto>) => {
    lines.push(`## ${title}`, "");
    if (!p.top.length) lines.push("_No scores yet._", "");
    else {
      lines.push(`${p.top.length} of ${p.scored} account for ${pct(p.top[p.top.length - 1].cumulative)}.`, "");
      p.top.forEach((r) => lines.push(`- ${r.name} (${pct(r.share)})`));
      lines.push("");
    }
  };
  section("Most of the good", good);
  section("Most of the trouble", trouble);
  lines.push("## Decisions", "");
  const list = named(a);
  if (!list.length) lines.push("_Nothing listed._");
  for (const { item } of list) {
    const tag = TAGS.find((t) => t.key === item.tag)?.label ?? "Undecided";
    lines.push(`- ${item.name.trim()}: ${tag}`);
  }
  lines.push("", "## What the best ones have in common", "", a.common.trim() || "_Not written._", "", "## Not-to-do list", "");
  const nots = a.notToDo.map((s) => s.trim()).filter(Boolean);
  if (!nots.length) lines.push("_Empty._");
  nots.forEach((s) => lines.push(`- ${s}`));
  lines.push("");
  return lines.join("\n");
}
