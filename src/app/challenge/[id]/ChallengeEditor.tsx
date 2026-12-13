"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CHALLENGES,
  current,
  deleteCourse,
  doneCount,
  nerves,
  parseCourses,
  saveCourse,
  serverSnapshot,
  snapshot,
  subscribe,
  toMarkdown,
  type Course,
  type Status,
} from "@/lib/challenges";
import { fmtDate, fmtShort } from "@/lib/runs";
import { tool } from "@/lib/tools";

const label = "text-caption font-bold uppercase tracking-label";
const help = "text-body text-muted-foreground";
const navLink = "text-meta text-primary underline decoration-sky underline-offset-[3px]";

function Nerves(props: { id: string; label: string; value: number; onChange: (n: number) => void }) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <label htmlFor={props.id} className="text-sm font-medium">{props.label}</label>
        <span className="font-semibold tabular-nums">{props.value}<span className="text-muted-foreground"> / 10</span></span>
      </div>
      <input
        id={props.id}
        type="range"
        min={0}
        max={10}
        step={1}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
        className="h-11 w-full cursor-pointer accent-[var(--blue)]"
      />
      <div className="flex justify-between text-caption text-muted-foreground" aria-hidden>
        <span>Calm</span>
        <span>Terrified</span>
      </div>
    </div>
  );
}

export default function ChallengeEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const course = useMemo<Course | null | undefined>(() => (raw === null ? undefined : (parseCourses(raw).find((c) => c.id === id) ?? null)), [raw, id]);
  const [picked, setPicked] = useState<number | null>(null);
  const [before, setBefore] = useState(6);
  const [after, setAfter] = useState(3);
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState(false);

  if (course === undefined) return null;
  if (course === null)
    return (
      <div className="space-y-4">
        <p>These challenges are not on this device.</p>
        <Link className="underline" href="/challenge">Back</Link>
      </div>
    );

  const now = current(course);
  const shown = picked !== null && picked <= now ? picked : Math.min(now, CHALLENGES.length - 1);
  const ch = CHALLENGES[shown];
  const tries = course.tries[shown];
  const n = nerves(tries);
  const allThrough = now === CHALLENGES.length;

  // Autosave: every change is written straight to localStorage, which re-renders through the store.
  const update = (patch: Partial<Course>) => saveCourse({ ...course, ...patch });
  const setStatus = (i: number, s: Status) => {
    update({ status: course.status.map((x, j) => (j === i ? s : x)) });
    setPicked(null);
    window.scrollTo({ top: 0 });
  };
  const logTry = () => {
    update({ tries: course.tries.map((t, j) => (j === shown ? [...t, { at: new Date().toISOString(), before, after, note: note.trim() }] : t)) });
    setNote("");
  };
  const removeTry = (k: number) => update({ tries: course.tries.map((t, j) => (j === shown ? t.filter((_, x) => x !== k) : t)) });

  const md = toMarkdown(course, fmtDate);
  const copy = async () => {
    await navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `comfort-challenges-${course.createdAt.slice(0, 10)}.md` });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <nav className="flex items-center justify-between text-sm">
        <Link href="/challenge" className={navLink}>{tool("challenge").back}</Link>
        <span className="text-caption text-muted-foreground">{doneCount(course)} of {CHALLENGES.length} done</span>
      </nav>

      <ol className="grid grid-cols-8 gap-1.5" aria-label="Challenges">
        {CHALLENGES.map((c, i) => {
          const s = course.status[i];
          const locked = i > now;
          const on = i === shown;
          return (
            <li key={c.title}>
              <button
                type="button"
                disabled={locked}
                onClick={() => setPicked(i)}
                aria-current={on ? "step" : undefined}
                aria-label={`Challenge ${i + 1}, ${locked ? "locked" : s === "done" ? "done" : s === "skipped" ? "skipped" : "current"}`}
                className={`flex aspect-square w-full min-h-9 items-center justify-center rounded-full border text-meta font-semibold tabular-nums disabled:opacity-35 ${
                  on ? "border-primary bg-primary text-primary-foreground" : s === "done" ? "border-sky bg-card text-primary" : "border-input bg-card"
                }`}
              >
                {s === "done" ? "✓" : i + 1}
              </button>
            </li>
          );
        })}
      </ol>

      {allThrough && picked === null && (
        <section className="space-y-2 rounded-lg bg-primary p-5 text-primary-foreground">
          <p className={`${label} opacity-80`}>All through</p>
          <p className="text-lead font-semibold">{doneCount(course)} done. Pick any challenge above to look back at your tries.</p>
        </section>
      )}

      <section className="space-y-3">
        <p className={label}>Challenge {shown + 1} of {CHALLENGES.length} · {ch.days} day{ch.days > 1 ? "s" : ""}</p>
        <h1 className="text-section font-semibold tracking-tight">{ch.title}</h1>
        <p className="text-lead">{ch.task}</p>
        {ch.link && (
          <Link href={ch.link.href} className={navLink}>{ch.link.label} →</Link>
        )}
      </section>

      <section className="space-y-4 rounded-lg bg-card p-5" aria-label="Log a try">
        <p className={label}>Log a try</p>
        <Nerves id="before" label="Nerves before" value={before} onChange={setBefore} />
        <Nerves id="after" label="Nerves after" value={after} onChange={setAfter} />
        <div className="space-y-2">
          <label htmlFor="note" className="text-sm font-medium">What happened (optional)</label>
          <Input id="note" value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => e.key === "Enter" && logTry()} />
        </div>
        <Button onClick={logTry}>Log this try</Button>
      </section>

      {tries.length > 0 && (
        <section className="space-y-3" aria-label="Tries">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className={label}>{tries.length === 1 ? "1 try" : `${tries.length} tries`}</h2>
            {n && tries.length > 0 && (
              <p className="text-meta">
                Nerves <span className="font-semibold tabular-nums">{n.first}</span> → <span className="font-semibold tabular-nums">{n.last}</span>
              </p>
            )}
          </div>
          <ul className="divide-y divide-border rounded-lg bg-card">
            {tries.map((t, k) => (
              <li key={k} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-meta text-muted-foreground">{fmtShort(t.at)} · nerves {t.before} → {t.after}</p>
                  {t.note && <p className="break-words">{t.note}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => removeTry(k)}
                  className="size-11 shrink-0 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                  aria-label={`Remove try ${k + 1}`}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap gap-2">
        {course.status[shown] === "todo" ? (
          <>
            <Button size="lg" onClick={() => setStatus(shown, "done")}>Done, next challenge</Button>
            <Button size="lg" variant="ghost" onClick={() => setStatus(shown, "skipped")}>Skip for now</Button>
          </>
        ) : (
          <Button size="lg" variant="outline" onClick={() => setStatus(shown, "todo")}>
            {course.status[shown] === "done" ? "Not done after all" : "Come back to it"}
          </Button>
        )}
      </div>

      <div className="space-y-3 border-t border-border pt-6">
        <p className={label}>Save as Markdown</p>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Button variant="outline" onClick={copy}>{copied ? "Copied" : "Copy"}</Button>
          <Button variant="outline" onClick={download}>Download</Button>
        </div>
        <button
          type="button"
          className="text-caption text-muted-foreground underline decoration-ink-line underline-offset-[3px]"
          onClick={() => {
            if (window.confirm("Delete these challenges and every try from this device?")) {
              deleteCourse(course.id);
              router.push("/challenge");
            }
          }}
        >
          Delete these challenges
        </button>
      </div>
      <p className={help + " text-meta"}>One at a time. A few days each, then move on.</p>
    </div>
  );
}
