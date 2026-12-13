// The good things jar, stored only in this browser's localStorage. Nothing here touches the network.
// Method: when something good happens, drop a short note in. On a bad day, pull one out at random.

export type Note = { id: string; at: string; text: string };

const KEY = "ferrisswheel-jar-v1";

const parseList = (raw: string | null): Note[] => {
  try {
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

export const loadNotes = (): Note[] => (typeof window === "undefined" ? [] : parseList(window.localStorage.getItem(KEY)));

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
export const parseNotes = (raw: string) => parseList(raw);

function saveAll(list: Note[]) {
  window.localStorage.setItem(KEY, JSON.stringify(list));
  listeners.forEach((cb) => cb());
}

/** Newest first. Returns the new note, or null for blank text. */
export function addNote(text: string): Note | null {
  const t = text.trim();
  if (!t) return null;
  const note = { id: crypto.randomUUID(), at: new Date().toISOString(), text: t };
  saveAll([note, ...loadNotes()]);
  return note;
}

export function deleteNote(id: string) {
  saveAll(loadNotes().filter((n) => n.id !== id));
}

/** A random note, never the one just shown (unless it is the only one). */
export function pull(notes: Note[], not?: string, rand = Math.random): Note | null {
  const pool = notes.length > 1 ? notes.filter((n) => n.id !== not) : notes;
  return pool.length ? pool[Math.floor(rand() * pool.length)] : null;
}

export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export function toMarkdown(notes: Note[]): string {
  const lines = ["# Good things jar", "", `${notes.length} note${notes.length === 1 ? "" : "s"}.`, ""];
  notes.forEach((n) => lines.push(`- ${n.at.slice(0, 10)}: ${n.text}`));
  lines.push("");
  return lines.join("\n");
}
