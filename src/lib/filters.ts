// Yes / no filter: requests run through five quick tests, stored only in this browser's localStorage.
// Nothing here touches the network, and nothing is ever sent to the person who asked.
// Method: the gut test decides on its own (not excited means no); the other four add weight.

export type Answer = "" | "yes" | "no";
export type Decision = "" | "yes" | "no";
export type Verdict = "yes" | "sleep" | "no";

export const TESTS = [
  { key: "gut", q: "Are you excited about it?", hint: "Not a polite maybe. If it is not a clear yes, it is a no.", want: "yes" },
  { key: "tomorrow", q: "Would you say yes if it were tomorrow?", hint: "A far-off date makes anything feel free.", want: "yes" },
  { key: "cost", q: "Is it worth what you would have to drop for it?", hint: "Every yes is a no to something else.", want: "yes" },
  { key: "regret", q: "Would you regret saying no a year from now?", hint: "Picture the year, not the awkward moment.", want: "yes" },
  { key: "guilt", q: "Are you saying yes mostly out of guilt or to avoid awkwardness?", hint: "Obligation is a bad reason.", want: "no" },
] as const;
export type TestKey = (typeof TESTS)[number]["key"];

export type Request = {
  id: string;
  createdAt: string;
  updatedAt: string;
  what: string;
  who: string;
  answers: Record<TestKey, Answer>;
  decision: Decision;
  /** How you will say it, in your words. Never sent anywhere. */
  reply: string;
};

const KEY = "ferrisswheel-filters-v1";

export function newRequest(): Request {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
    what: "",
    who: "",
    answers: { gut: "", tomorrow: "", cost: "", regret: "", guilt: "" },
    decision: "",
    reply: "",
  };
}

export const answered = (r: Request) => TESTS.filter((t) => r.answers[t.key] !== "").length;
/** Tests that point toward yes. */
export const passed = (r: Request) => TESTS.filter((t) => r.answers[t.key] === t.want).length;

/** Null until every test is answered. */
export function verdict(r: Request): Verdict | null {
  if (answered(r) < TESTS.length) return null;
  if (r.answers.gut === "no") return "no";
  const n = passed(r);
  return n >= 4 ? "yes" : n === 3 ? "sleep" : "no";
}

export const VERDICTS: Record<Verdict, { title: string; line: string }> = {
  yes: { title: "Yes", line: "It passes. Say yes and put it on the calendar." },
  sleep: { title: "Sleep on it", line: "Mixed. Decide tomorrow, not now." },
  no: { title: "No", line: "Say no, kindly and soon." },
};

const parseList = (raw: string | null): Request[] => {
  try {
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

export const loadRequests = (): Request[] => (typeof window === "undefined" ? [] : parseList(window.localStorage.getItem(KEY)));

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
export const parseRequests = (raw: string) => parseList(raw);

function saveAll(list: Request[]) {
  window.localStorage.setItem(KEY, JSON.stringify(list));
  listeners.forEach((cb) => cb());
}

export function saveRequest(r: Request) {
  const list = loadRequests();
  const next = { ...r, updatedAt: new Date().toISOString() };
  const i = list.findIndex((x) => x.id === r.id);
  if (i >= 0) list[i] = next;
  else list.unshift(next);
  saveAll(list);
}

export function deleteRequest(id: string) {
  saveAll(loadRequests().filter((r) => r.id !== id));
}

export const declined = (list: Request[]) => list.filter((r) => r.decision === "no");

export function toMarkdown(r: Request, fmtDate: (iso: string) => string): string {
  const v = verdict(r);
  const lines = [`# Yes / no: ${r.what.trim() || "Untitled request"}`, "", `${fmtDate(r.createdAt)}${r.who.trim() ? ` · from ${r.who.trim()}` : ""}`, ""];
  lines.push("## Tests", "");
  TESTS.forEach((t) => lines.push(`- ${t.q} **${r.answers[t.key] || "-"}**`));
  lines.push("", `**Verdict:** ${v ? VERDICTS[v].title : "_Not finished._"}`);
  lines.push(`**Decision:** ${r.decision ? (r.decision === "yes" ? "Said yes" : "Said no") : "_Not decided._"}`);
  if (r.reply.trim()) lines.push("", "## How I'll say it", "", r.reply.trim());
  lines.push("");
  return lines.join("\n");
}
