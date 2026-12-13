// Comfort challenges, stored only in this browser's localStorage. Nothing here touches the network.
// Method: eight small real-world challenges, one at a time, each for a few days. Log every try with
// how nervous you were before and after, so you can watch the nerves drop.

export type Status = "todo" | "done" | "skipped";
export type Attempt = { at: string; before: number; after: number; note: string };

export type Course = {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: Status[];
  tries: Attempt[][];
};

export const CHALLENGES: { title: string; task: string; days: number; link?: { href: string; label: string } }[] = [
  { title: "Hold eye contact", task: "Look people you pass in the eye and hold it until they look away.", days: 2 },
  { title: "Start a conversation", task: "Ask three strangers a question each day. Directions, a recommendation, anything.", days: 3 },
  { title: "Propose, don't ask", task: "When making plans, name a time and place instead of asking what others want to do.", days: 5 },
  { title: "Ask for a no", task: "Ask for something you expect to be refused, like a discount or an upgrade. The point is the asking.", days: 3 },
  { title: "Be unusual in public", task: "Lie down on the floor somewhere busy for ten seconds. Then get up and carry on.", days: 1 },
  { title: "Say no", task: "Turn down one request a day that you would normally accept.", days: 5, link: { href: "/filter", label: "Run it through the yes / no filter" } },
  { title: "Speak first", task: "In a meeting or a group, be the first to give an opinion.", days: 5 },
  { title: "Face the big one", task: "Fear-set the thing you have been putting off, then take the first small step.", days: 3, link: { href: "/fear-setting", label: "Start a fear-setting" } },
];

const KEY = "ferrisswheel-challenges-v1";

export function newCourse(): Course {
  const now = new Date().toISOString();
  return { id: crypto.randomUUID(), createdAt: now, updatedAt: now, status: CHALLENGES.map(() => "todo"), tries: CHALLENGES.map(() => []) };
}

/** The challenge to work on now: the first one not finished or skipped. CHALLENGES.length when all are through. */
export const current = (c: Course) => {
  const i = c.status.findIndex((s) => s === "todo");
  return i < 0 ? CHALLENGES.length : i;
};
export const doneCount = (c: Course) => c.status.filter((s) => s === "done").length;
export const tryCount = (c: Course) => c.tries.reduce((n, t) => n + t.length, 0);

/** Nerves before the first try and after the latest one, for one challenge. Null with no tries. */
export function nerves(tries: Attempt[]) {
  if (!tries.length) return null;
  return { first: tries[0].before, last: tries[tries.length - 1].after };
}

const parseList = (raw: string | null): Course[] => {
  try {
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

export const loadCourses = (): Course[] => (typeof window === "undefined" ? [] : parseList(window.localStorage.getItem(KEY)));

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
export const parseCourses = (raw: string) => parseList(raw);

function saveAll(list: Course[]) {
  window.localStorage.setItem(KEY, JSON.stringify(list));
  listeners.forEach((cb) => cb());
}

export function saveCourse(c: Course) {
  const list = loadCourses();
  const next = { ...c, updatedAt: new Date().toISOString() };
  const i = list.findIndex((x) => x.id === c.id);
  if (i >= 0) list[i] = next;
  else list.unshift(next);
  saveAll(list);
}

export function deleteCourse(id: string) {
  saveAll(loadCourses().filter((c) => c.id !== id));
}

export function toMarkdown(c: Course, fmtDate: (iso: string) => string): string {
  const lines = [`# Comfort challenges, started ${fmtDate(c.createdAt)}`, "", `${doneCount(c)} of ${CHALLENGES.length} done, ${tryCount(c)} tries.`, ""];
  CHALLENGES.forEach((ch, i) => {
    const mark = c.status[i] === "done" ? " (done)" : c.status[i] === "skipped" ? " (skipped)" : "";
    lines.push(`## ${i + 1}. ${ch.title}${mark}`, "", ch.task, "");
    const n = nerves(c.tries[i]);
    if (n) lines.push(`Nerves: ${n.first} before the first try, ${n.last} after the latest.`, "");
    c.tries[i].forEach((t) => lines.push(`- ${fmtDate(t.at)}: nerves ${t.before} to ${t.after}${t.note.trim() ? `. ${t.note.trim()}` : ""}`));
    if (c.tries[i].length) lines.push("");
  });
  return lines.join("\n");
}
