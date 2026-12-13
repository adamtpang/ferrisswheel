// Overwhelm resets, stored only in this browser's localStorage. Nothing here touches the network.
// Method: check the body first, empty your head, sort each item (now, later, drop, not mine),
// then write one sentence about what you will do next and nothing else.

export type Sort = "" | "now" | "later" | "drop" | "notmine";
export type Item = { text: string; sort: Sort };
export type BodyKey = "sleep" | "food" | "water" | "move" | "breathe";

export type Reset = {
  id: string;
  createdAt: string;
  updatedAt: string;
  body: Record<BodyKey, boolean>;
  items: Item[];
  focus: string;
};

export const BODY: { key: BodyKey; label: string; fix: string }[] = [
  { key: "sleep", label: "Slept enough last night", fix: "Plan an early night. Lower the bar for today." },
  { key: "food", label: "Eaten in the last few hours", fix: "Eat something real first." },
  { key: "water", label: "Had water recently", fix: "Drink a full glass of water." },
  { key: "move", label: "Moved or been outside today", fix: "Walk for ten minutes, outside if you can." },
  { key: "breathe", label: "Taken five slow breaths", fix: "Breathe in for four, out for six, five times." },
];

export const SORTS: { key: Exclude<Sort, "">; label: string }[] = [
  { key: "now", label: "Now" },
  { key: "later", label: "Later" },
  { key: "drop", label: "Drop" },
  { key: "notmine", label: "Not mine" },
];

export const MAX_ITEMS = 30;
const KEY = "ferrisswheel-resets-v1";

export const emptyItem = (): Item => ({ text: "", sort: "" });

export function newReset(): Reset {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
    body: { sleep: false, food: false, water: false, move: false, breathe: false },
    items: [emptyItem()],
    focus: "",
  };
}

export const named = (r: Reset) => r.items.map((item, index) => ({ item, index })).filter((x) => x.item.text.trim());
export const sorted = (r: Reset, s: Sort) => named(r).filter((x) => x.item.sort === s);
/** Items let go of: dropped, or someone else's to carry. */
export const letGo = (r: Reset) => named(r).filter((x) => x.item.sort === "drop" || x.item.sort === "notmine");
/** Body checks not done yet, in order: the first one is the thing to fix first. */
export const unmet = (r: Reset) => BODY.filter((b) => !r.body[b.key]);

const parseList = (raw: string | null): Reset[] => {
  try {
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

export const loadResets = (): Reset[] => (typeof window === "undefined" ? [] : parseList(window.localStorage.getItem(KEY)));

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
export const parseResets = (raw: string) => parseList(raw);

function saveAll(list: Reset[]) {
  window.localStorage.setItem(KEY, JSON.stringify(list));
  listeners.forEach((cb) => cb());
}

export function saveReset(r: Reset) {
  const list = loadResets();
  const next = { ...r, updatedAt: new Date().toISOString() };
  const i = list.findIndex((x) => x.id === r.id);
  if (i >= 0) list[i] = next;
  else list.unshift(next);
  saveAll(list);
}

export function deleteReset(id: string) {
  saveAll(loadResets().filter((r) => r.id !== id));
}

export function toMarkdown(r: Reset, fmtDate: (iso: string) => string): string {
  const lines = [`# Overwhelm reset: ${fmtDate(r.createdAt)}`, ""];
  lines.push(`**Next:** ${r.focus.trim() || "_Not written._"}`, "", "## Body", "");
  BODY.forEach((b) => lines.push(`- [${r.body[b.key] ? "x" : " "}] ${b.label}`));
  const section = (title: string, s: Sort) => {
    lines.push("", `## ${title}`, "");
    const xs = sorted(r, s);
    if (!xs.length) lines.push("_Nothing._");
    xs.forEach(({ item }) => lines.push(`- ${item.text.trim()}`));
  };
  section("Now", "now");
  section("Later", "later");
  section("Dropped", "drop");
  section("Not mine to carry", "notmine");
  const loose = sorted(r, "");
  if (loose.length) section("Not sorted", "");
  lines.push("");
  return lines.join("\n");
}
