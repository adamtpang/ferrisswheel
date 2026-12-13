// Self-interviews, stored only in this browser's localStorage. Nothing here touches the network.
// Method: answer the eleven questions asked of every mentor in the book, about yourself, once a
// year, and compare with last year's answers. The questions are paraphrased, not quoted.

export const QUESTIONS = [
  "Which book have you given away most, or which ones changed you most?",
  "What purchase under $100 has helped you most lately?",
  "Which failure set you up for a later win?",
  "If you could put one message on a giant billboard, what would it say?",
  "What is the best thing you have ever put your time, money or energy into?",
  "What odd habit or strange thing do you love?",
  "What new belief or habit has most improved your life in the last five years?",
  "What would you tell a smart student about to start work, and what advice should they ignore?",
  "What bad advice do you hear in your field?",
  "What have you gotten better at saying no to, and how?",
  "When you feel overwhelmed or lose focus, what do you do?",
] as const;

export type Interview = { id: string; createdAt: string; updatedAt: string; answers: string[] };

const KEY = "ferrisswheel-interviews-v1";

export function newInterview(): Interview {
  const now = new Date().toISOString();
  return { id: crypto.randomUUID(), createdAt: now, updatedAt: now, answers: QUESTIONS.map(() => "") };
}

const parseList = (raw: string | null): Interview[] => {
  try {
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

export const loadInterviews = (): Interview[] => (typeof window === "undefined" ? [] : parseList(window.localStorage.getItem(KEY)));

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
/** Newest first. */
export const parseInterviews = (raw: string) => parseList(raw).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

function saveAll(list: Interview[]) {
  window.localStorage.setItem(KEY, JSON.stringify(list));
  listeners.forEach((cb) => cb());
}

export function saveInterview(iv: Interview) {
  const list = loadInterviews();
  const next = { ...iv, updatedAt: new Date().toISOString() };
  const i = list.findIndex((x) => x.id === iv.id);
  if (i >= 0) list[i] = next;
  else list.unshift(next);
  saveAll(list);
}

export function deleteInterview(id: string) {
  saveAll(loadInterviews().filter((x) => x.id !== id));
}

export const answered = (iv: Interview) => iv.answers.filter((a) => a?.trim()).length;

/** The most recent interview started before this one, to compare against. */
export const previous = (all: Interview[], iv: Interview) =>
  all.filter((x) => x.id !== iv.id && x.createdAt < iv.createdAt).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;

export function revisitDate(iv: Interview): Date {
  const d = new Date(iv.createdAt);
  d.setFullYear(d.getFullYear() + 1);
  return d;
}

export function toMarkdown(iv: Interview, prev: Interview | null, fmtDate: (d: Date | string) => string): string {
  const lines = [`# Self-interview`, "", `Answered ${fmtDate(iv.createdAt)}. Redo on ${fmtDate(revisitDate(iv))}.`, ""];
  QUESTIONS.forEach((q, i) => {
    const a = iv.answers[i]?.trim();
    const p = prev?.answers[i]?.trim();
    if (!a && !p) return;
    lines.push(`## ${i + 1}. ${q}`, "", a || "_Skipped._", "");
    if (p) lines.push(`> ${fmtDate(prev!.createdAt)}: ${p.replace(/\n/g, " ")}`, "");
  });
  if (!answered(iv)) lines.push("_Nothing answered yet._", "");
  return lines.join("\n");
}
