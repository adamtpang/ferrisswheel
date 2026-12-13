// Fear-setting runs, stored only in this browser's localStorage. Nothing here touches the network.

export type Fear = { define: string; prevent: string; repair: string };

export type Run = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  fears: Fear[];
  benefits: string;
  costs: { m6: string; m12: string; y3: string };
  worst: number;
  upside: number;
  firstStep: string;
  firstStepWhen: string;
};

const KEY = "fearset-runs-v1";

export const emptyFear = (): Fear => ({ define: "", prevent: "", repair: "" });

export function newRun(): Run {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title: "",
    createdAt: now,
    updatedAt: now,
    fears: [emptyFear(), emptyFear(), emptyFear()],
    benefits: "",
    costs: { m6: "", m12: "", y3: "" },
    worst: 3,
    upside: 7,
    firstStep: "",
    firstStepWhen: "",
  };
}

export function loadRuns(): Run[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const runs = raw ? (JSON.parse(raw) as Run[]) : [];
    return Array.isArray(runs) ? runs : [];
  } catch {
    return [];
  }
}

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
export function parseRuns(raw: string): Run[] {
  try {
    const runs = JSON.parse(raw);
    return Array.isArray(runs) ? runs : [];
  } catch {
    return [];
  }
}

function saveRuns(runs: Run[]) {
  window.localStorage.setItem(KEY, JSON.stringify(runs));
  listeners.forEach((cb) => cb());
}

export function saveRun(run: Run) {
  const runs = loadRuns();
  const next = { ...run, updatedAt: new Date().toISOString() };
  const i = runs.findIndex((r) => r.id === run.id);
  if (i >= 0) runs[i] = next;
  else runs.unshift(next);
  saveRuns(runs);
}

export function deleteRun(id: string) {
  saveRuns(loadRuns().filter((r) => r.id !== id));
}

export function revisitDate(run: Run): Date {
  const d = new Date(run.createdAt);
  d.setMonth(d.getMonth() + 3);
  return d;
}

export const fmtDate = (d: Date | string) =>
  new Date(d).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });

/** "Mar 12", with the year only when it is not this year. */
export const fmtShort = (d: Date | string) => {
  const date = new Date(d);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString(undefined, sameYear ? { month: "short", day: "numeric" } : { year: "numeric", month: "short", day: "numeric" });
};

const filled = (f: Fear) => f.define.trim() || f.prevent.trim() || f.repair.trim();
const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ").trim();
const block = (s: string) => s.trim() || "_Not filled in._";

export function toMarkdown(run: Run): string {
  const fears = run.fears.filter(filled);
  return [
    `# What if I ${run.title.trim() || "..."}?`,
    "",
    `Started ${fmtDate(run.createdAt)}. Revisit on ${fmtDate(revisitDate(run))}.`,
    "",
    "## 1. Define, prevent, repair",
    "",
    "| Define (worst case) | Prevent | Repair |",
    "| --- | --- | --- |",
    ...(fears.length ? fears.map((f) => `| ${cell(f.define)} | ${cell(f.prevent)} | ${cell(f.repair)} |`) : ["| _None yet._ | | |"]),
    "",
    "## 2. Benefits of an attempt or partial success",
    "",
    block(run.benefits),
    "",
    "## 3. The cost of inaction",
    "",
    "**6 months:**",
    "",
    block(run.costs.m6),
    "",
    "**12 months:**",
    "",
    block(run.costs.m12),
    "",
    "**3 years:**",
    "",
    block(run.costs.y3),
    "",
    "## Result",
    "",
    `Risking a **${run.worst}/10** of worst-case impact for a **${run.upside}/10** of upside.`,
    "",
    `**Smallest first step:** ${run.firstStep.trim() || "_Not set._"}${run.firstStepWhen.trim() ? ` (${run.firstStepWhen.trim()})` : ""}`,
    "",
  ].join("\n");
}

/** "Mar 2027": month and year, for revisit dates in tight lists. */
export const fmtMonth = (d: Date | string) => new Date(d).toLocaleDateString(undefined, { year: "numeric", month: "short" });
