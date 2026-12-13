// Journal pages, one per day, stored only in this browser's localStorage. Nothing here touches the network.
// Method: in the morning, three things you are grateful for, three that would make today great and
// one line about who you are today. At night, three good things that happened and what would have
// made the day better.

export type Three = [string, string, string];

export type Entry = {
  /** Local calendar day, YYYY-MM-DD. Also the id. */
  date: string;
  createdAt: string;
  updatedAt: string;
  grateful: Three;
  great: Three;
  iam: string;
  good: Three;
  better: string;
};

export const GRATEFUL_HINTS: Three = ["Someone who helped you", "A chance you have today", "Something simple near you"];
const KEY = "ferrisswheel-journal-v1";

const pad = (n: number) => String(n).padStart(2, "0");
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => dayKey(new Date());

/** Parses YYYY-MM-DD as a local date, or null if it is not a real day. */
export function parseDay(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return dayKey(d) === s ? d : null;
}

export const shiftDay = (s: string, by: number) => {
  const d = parseDay(s)!;
  d.setDate(d.getDate() + by);
  return dayKey(d);
};

export function emptyEntry(date: string): Entry {
  const now = new Date().toISOString();
  return { date, createdAt: now, updatedAt: now, grateful: ["", "", ""], great: ["", "", ""], iam: "", good: ["", "", ""], better: "" };
}

const filled = (xs: string[]) => xs.some((x) => x.trim());
export const morningDone = (e: Entry) => filled([...e.grateful, ...e.great, e.iam]);
export const eveningDone = (e: Entry) => filled([...e.good, e.better]);
export const hasContent = (e: Entry) => morningDone(e) || eveningDone(e);

const parseList = (raw: string | null): Entry[] => {
  try {
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

export const loadEntries = (): Entry[] => (typeof window === "undefined" ? [] : parseList(window.localStorage.getItem(KEY)));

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
/** Entries with something written, newest day first. */
export const parseEntries = (raw: string) => parseList(raw).filter(hasContent).sort((a, b) => b.date.localeCompare(a.date));

function saveAll(list: Entry[]) {
  window.localStorage.setItem(KEY, JSON.stringify(list));
  listeners.forEach((cb) => cb());
}

/** Saves a day's page. A page with nothing written is removed instead of kept. */
export function saveEntry(e: Entry) {
  const list = loadEntries().filter((x) => x.date !== e.date);
  if (hasContent(e)) list.push({ ...e, updatedAt: new Date().toISOString() });
  saveAll(list);
}

export function deleteEntry(date: string) {
  saveAll(loadEntries().filter((x) => x.date !== date));
}

/** Days in a row with something written, ending today, or yesterday if today is still blank. */
export function streak(entries: Entry[], from = today()): number {
  const days = new Set(entries.filter(hasContent).map((e) => e.date));
  let day = days.has(from) ? from : shiftDay(from, -1);
  let n = 0;
  while (days.has(day)) {
    n++;
    day = shiftDay(day, -1);
  }
  return n;
}

const list = (xs: string[]) => {
  const kept = xs.map((x) => x.trim()).filter(Boolean);
  return kept.length ? kept.map((x, i) => `${i + 1}. ${x}`) : ["_Blank._"];
};

export function toMarkdown(e: Entry, fmtDate: (d: Date) => string): string {
  return [
    `# Journal: ${fmtDate(parseDay(e.date)!)}`,
    "",
    "## Morning",
    "",
    "**Grateful for**",
    "",
    ...list(e.grateful),
    "",
    "**What would make today great**",
    "",
    ...list(e.great),
    "",
    `**Today I am** ${e.iam.trim() || "_Blank._"}`,
    "",
    "## Evening",
    "",
    "**Good things that happened**",
    "",
    ...list(e.good),
    "",
    "**What would have made today better**",
    "",
    e.better.trim() || "_Blank._",
    "",
  ].join("\n");
}
