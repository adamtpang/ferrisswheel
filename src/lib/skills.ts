// Skill plans, stored only in this browser's localStorage. Nothing here touches the network.
// Method: break a skill into pieces, pick the few that give most of the result, put them in
// practice order, set a stake, then spread eight checkpoints over the weeks so the slow middle
// is expected instead of a reason to quit.

export type Piece = { text: string; key: boolean };
export type Checkpoint = { reached: boolean; note: string };

export type SkillPlan = {
  id: string;
  createdAt: string;
  updatedAt: string;
  skill: string;
  /** What "good enough" looks like at the end. */
  goal: string;
  weeks: number;
  /** YYYY-MM-DD. */
  start: string;
  pieces: Piece[];
  /** Indexes into pieces, the key ones in practice order. */
  order: number[];
  stake: string;
  checker: string;
  checkpoints: Checkpoint[];
};

export const WEEK_OPTIONS = [2, 4, 6, 8, 12] as const;
export const MAX_PIECES = 12;
export const MAX_KEY = 3;
export const CHECKPOINTS = 8;
const KEY = "ferrisswheel-skills-v1";

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function newPlan(): SkillPlan {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
    skill: "",
    goal: "",
    weeks: 4,
    start: today(),
    pieces: [{ text: "", key: false }, { text: "", key: false }, { text: "", key: false }],
    order: [],
    stake: "",
    checker: "",
    checkpoints: Array.from({ length: CHECKPOINTS }, () => ({ reached: false, note: "" })),
  };
}

/** Key pieces in practice order: the saved order first, then any key piece not yet placed. */
export function ordered(p: SkillPlan): number[] {
  const keys = p.pieces.flatMap((x, i) => (x.key && x.text.trim() ? [i] : []));
  return [...p.order.filter((i) => keys.includes(i)), ...keys.filter((i) => !p.order.includes(i))];
}

/** Toggle a piece as key, keeping at most MAX_KEY. Returns null if the limit blocks it. */
export function toggleKey(p: SkillPlan, i: number): Partial<SkillPlan> | null {
  const on = !p.pieces[i].key;
  if (on && p.pieces.filter((x) => x.key).length >= MAX_KEY) return null;
  const pieces = p.pieces.map((x, j) => (j === i ? { ...x, key: on } : x));
  const order = on ? [...ordered(p), i] : ordered(p).filter((j) => j !== i);
  return { pieces, order };
}

/** Removing a piece shifts later indexes down. */
export function removePiece(p: SkillPlan, i: number): Partial<SkillPlan> {
  return {
    pieces: p.pieces.filter((_, j) => j !== i),
    order: p.order.filter((j) => j !== i).map((j) => (j > i ? j - 1 : j)),
  };
}

export function move(p: SkillPlan, at: number, by: -1 | 1): Partial<SkillPlan> {
  const o = ordered(p);
  const to = at + by;
  if (to < 0 || to >= o.length) return {};
  [o[at], o[to]] = [o[to], o[at]];
  return { order: o };
}

const addDays = (ymd: string, n: number) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date();
  d.setDate(d.getDate() + n);
  return d;
};

export type Stop = { n: number; day: number; date: Date; focus: string; dip: boolean };

/** Eight evenly spaced checkpoints. Each works on one key piece, in order; the middle three are the dip. */
export function schedule(p: SkillPlan): Stop[] {
  const days = p.weeks * 7;
  const keys = ordered(p).map((i) => p.pieces[i].text.trim());
  return Array.from({ length: CHECKPOINTS }, (_, k) => {
    const day = Math.round((days * (k + 1)) / CHECKPOINTS);
    return {
      n: k + 1,
      day,
      date: addDays(p.start, day),
      focus: keys.length ? keys[Math.min(keys.length - 1, Math.floor((k * keys.length) / CHECKPOINTS))] : "",
      dip: k >= 2 && k <= 4,
    };
  });
}

export const reachedCount = (p: SkillPlan) => p.checkpoints.filter((c) => c.reached).length;

const parseList = (raw: string | null): SkillPlan[] => {
  try {
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

export const loadPlans = (): SkillPlan[] => (typeof window === "undefined" ? [] : parseList(window.localStorage.getItem(KEY)));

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
export const parsePlans = (raw: string) => parseList(raw);

function saveAll(list: SkillPlan[]) {
  window.localStorage.setItem(KEY, JSON.stringify(list));
  listeners.forEach((cb) => cb());
}

export function savePlan(p: SkillPlan) {
  const list = loadPlans();
  const next = { ...p, updatedAt: new Date().toISOString() };
  const i = list.findIndex((x) => x.id === p.id);
  if (i >= 0) list[i] = next;
  else list.unshift(next);
  saveAll(list);
}

export function deletePlan(id: string) {
  saveAll(loadPlans().filter((p) => p.id !== id));
}

export const fmtDay = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });

export function toMarkdown(p: SkillPlan): string {
  const lines = [`# Skill plan: ${p.skill.trim() || "A new skill"}`, ""];
  lines.push(`${p.weeks} weeks from ${p.start}.${p.goal.trim() ? ` Goal: ${p.goal.trim()}` : ""}`, "");
  lines.push("## Pieces", "");
  const pieces = p.pieces.filter((x) => x.text.trim());
  if (!pieces.length) lines.push("_None yet._");
  pieces.forEach((x) => lines.push(`- ${x.text.trim()}${x.key ? " (key)" : ""}`));
  lines.push("", "## Practice order", "");
  const o = ordered(p);
  if (!o.length) lines.push("_No key pieces picked._");
  o.forEach((i, k) => lines.push(`${k + 1}. ${p.pieces[i].text.trim()}`));
  lines.push("", "## Stake", "");
  lines.push(p.stake.trim() ? `If I skip practice: ${p.stake.trim()}` : "_None set._");
  if (p.checker.trim()) lines.push(`Checking on me: ${p.checker.trim()}`);
  lines.push("", `## Checkpoints (${reachedCount(p)} of ${CHECKPOINTS} reached)`, "");
  schedule(p).forEach((s, k) => {
    const c = p.checkpoints[k];
    lines.push(`- [${c?.reached ? "x" : " "}] ${s.n}. Day ${s.day}, ${fmtDay(s.date)}${s.focus ? `: ${s.focus}` : ""}${c?.note.trim() ? `. ${c.note.trim()}` : ""}`);
  });
  lines.push("");
  return lines.join("\n");
}
