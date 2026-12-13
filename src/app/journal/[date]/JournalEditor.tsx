"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  GRATEFUL_HINTS,
  deleteEntry,
  emptyEntry,
  hasContent,
  loadEntries,
  parseDay,
  saveEntry,
  serverSnapshot,
  shiftDay,
  snapshot,
  subscribe,
  today,
  toMarkdown,
  type Entry,
  type Three,
} from "@/lib/journal";
import { fmtDate } from "@/lib/runs";

const PARTS = ["Morning", "Evening"] as const;
const label = "text-caption font-bold uppercase tracking-label";
const help = "text-body text-muted-foreground";
const navLink = "text-meta text-primary underline decoration-sky underline-offset-[3px]";
// Next.js keeps a visited day's page mounted but hidden, so ids repeat across days:
// always look an id up inside the page the user is typing in.
const focusIn = (from: HTMLElement, id: string) => from.closest("[data-day]")?.querySelector<HTMLElement>(`[id="${id}"]`)?.focus();
const dayName = (d: Date) => d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

function ThreeInputs(props: { id: string; title: string; hints?: Three; values: Three; onChange: (v: Three) => void; next?: string }) {
  return (
    <fieldset className="space-y-2">
      <legend className={`${label} mb-2`}>{props.title}</legend>
      {props.values.map((v, i) => (
        <div key={i} className="flex items-center gap-3">
          <span aria-hidden className="w-4 shrink-0 text-right text-meta text-muted-foreground tabular-nums">{i + 1}</span>
          <Input
            id={`${props.id}-${i}`}
            aria-label={`${props.title} ${i + 1}`}
            placeholder={props.hints?.[i] ?? ""}
            value={v}
            onChange={(e) => props.onChange(props.values.map((x, j) => (j === i ? e.target.value : x)) as Three)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              focusIn(e.currentTarget, i < 2 ? `${props.id}-${i + 1}` : (props.next ?? ""));
            }}
          />
        </div>
      ))}
    </fieldset>
  );
}

export default function JournalEditor() {
  const { date } = useParams<{ date: string }>();
  const router = useRouter();
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const day = parseDay(date);
  const isToday = date === today();
  const [part, setPart] = useState(() => (isToday && new Date().getHours() >= 17 ? 1 : 0));
  const [copied, setCopied] = useState(false);
  const entry = useMemo<Entry | undefined>(() => {
    if (raw === null) return undefined;
    return loadEntries().find((e) => e.date === date) ?? emptyEntry(date);
  }, [raw, date]);

  if (raw === null || entry === undefined) return null;
  if (!day)
    return (
      <div className="space-y-4">
        <p>That is not a date.</p>
        <Link className="underline" href="/journal">Back</Link>
      </div>
    );

  // Autosave: every edit is written straight to localStorage, which re-renders through the store.
  const update = (patch: Partial<Entry>) => saveEntry({ ...entry, ...patch });
  const md = toMarkdown(entry, fmtDate);
  const copy = async () => {
    await navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `journal-${date}.md` });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6" data-day={date}>
      <nav className="flex items-center justify-between text-sm">
        <Link href="/journal" className={navLink}>All days</Link>
        <span className="text-caption text-muted-foreground">{hasContent(entry) ? "Saved" : "Nothing written yet"}</span>
      </nav>

      <header className="space-y-3">
        <h1 className="text-display font-semibold tracking-tight">{isToday ? "Today" : dayName(day)}</h1>
        <div className="flex items-center gap-4 text-meta">
          <Link href={`/journal/${shiftDay(date, -1)}`} className={navLink}>Previous day</Link>
          {!isToday && date < today() && <Link href={`/journal/${shiftDay(date, 1)}`} className={navLink}>Next day</Link>}
          {isToday && <span className="text-muted-foreground">{dayName(day)}</span>}
        </div>
      </header>

      <ol className="grid grid-cols-2 gap-2" aria-label="Parts">
        {PARTS.map((p, i) => (
          <li key={p}>
            <button
              type="button"
              onClick={() => setPart(i)}
              aria-current={i === part ? "step" : undefined}
              className={`w-full min-h-11 rounded-full border px-1 text-meta font-semibold ${i === part ? "bg-primary text-primary-foreground border-primary" : "bg-card border-input text-foreground"}`}
            >
              {p}
            </button>
          </li>
        ))}
      </ol>

      {part === 0 && (
        <section className="space-y-6">
          <p className={help}>Five minutes. Write fast, specific beats general.</p>
          <ThreeInputs id="grateful" title="I am grateful for" hints={GRATEFUL_HINTS} values={entry.grateful} onChange={(v) => update({ grateful: v })} next="great-0" />
          <ThreeInputs id="great" title="What would make today great" values={entry.great} onChange={(v) => update({ great: v })} next="iam" />
          <div className="space-y-2">
            <Label htmlFor="iam" className={label}>Today I am</Label>
            <Input id="iam" placeholder="Patient, focused, kind" value={entry.iam} onChange={(e) => update({ iam: e.target.value })} />
          </div>
        </section>
      )}

      {part === 1 && (
        <section className="space-y-6">
          <p className={help}>Before bed. Small wins count.</p>
          <ThreeInputs id="good" title="Good things that happened today" values={entry.good} onChange={(v) => update({ good: v })} next="better" />
          <div className="space-y-2">
            <Label htmlFor="better" className={label}>What would have made today better?</Label>
            <Textarea id="better" value={entry.better} onChange={(e) => update({ better: e.target.value })} />
          </div>
        </section>
      )}

      {hasContent(entry) && (
        <section className="space-y-3 border-t border-border pt-6">
          <p className={label}>Save as Markdown</p>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Button variant="outline" onClick={copy}>{copied ? "Copied" : "Copy"}</Button>
            <Button variant="outline" onClick={download}>Download</Button>
          </div>
          <button
            type="button"
            className="text-caption text-muted-foreground underline decoration-ink-line underline-offset-[3px]"
            onClick={() => {
              if (window.confirm("Delete this day's page from this device?")) {
                deleteEntry(date);
                router.push("/journal");
              }
            }}
          >
            Delete this page
          </button>
        </section>
      )}

      <div className="flex justify-between pt-2">
        <Button variant="ghost" disabled={part === 0} onClick={() => setPart(0)}>Back</Button>
        {part === 0 ? <Button onClick={() => setPart(1)}>Next</Button> : <Button onClick={() => router.push("/journal")}>Done</Button>}
      </div>
    </div>
  );
}
