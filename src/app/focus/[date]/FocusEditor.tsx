"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  LENGTHS,
  MAX_PICKED,
  MAX_TASKS,
  clock,
  deletePlan,
  emptyPlan,
  emptyTask,
  finish,
  hasContent,
  loadPlans,
  msLeft,
  named,
  parseDay,
  pause,
  picked,
  reset,
  savePlan,
  serverSnapshot,
  shiftDay,
  snapshot,
  start,
  subscribe,
  theOne,
  timerState,
  today,
  toMarkdown,
  type Plan,
  type Task,
} from "@/lib/focus";
import { fmtDate } from "@/lib/runs";
import { tool } from "@/lib/tools";

const PARTS = ["List", "Pick", "Focus"] as const;
const label = "text-caption font-bold uppercase tracking-label";
const help = "text-body text-muted-foreground";
const navLink = "text-meta text-primary underline decoration-sky underline-offset-[3px]";
const pill = (on: boolean) =>
  `min-h-11 rounded-full border px-4 text-meta font-semibold disabled:opacity-40 ${on ? "bg-primary text-primary-foreground border-primary" : "bg-card border-input text-foreground"}`;
const dayName = (d: Date) => d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
// Next.js keeps a visited day mounted but hidden, so ids repeat: look ids up inside this day only.
const focusIn = (from: HTMLElement, id: string) => from.closest("[data-day]")?.querySelector<HTMLElement>(`[id="${id}"]`)?.focus();

export default function FocusEditor() {
  const { date } = useParams<{ date: string }>();
  const router = useRouter();
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const plan = useMemo<Plan | undefined>(() => (raw === null ? undefined : (loadPlans().find((p) => p.date === date) ?? emptyPlan(date))), [raw, date]);
  const [part, setPart] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);
  const running = plan ? timerState(plan) === "running" : false;

  // Tick while a block runs; finish it when time is up.
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [running]);
  useEffect(() => {
    if (plan && running && msLeft(plan, now) === 0) savePlan(finish(plan));
  }, [plan, running, now]);
  useEffect(() => {
    if (!plan || !running) return;
    const before = document.title;
    document.title = `${clock(msLeft(plan, now))} · focus`;
    return () => {
      document.title = before;
    };
  }, [plan, running, now]);

  if (plan === undefined) return null;
  const day = parseDay(date);
  if (!day)
    return (
      <div className="space-y-4">
        <p>That is not a date.</p>
        <Link className="underline" href="/focus">Back</Link>
      </div>
    );

  const isToday = date === today();
  const one = theOne(plan);
  const shown = part ?? (one ? 2 : 0);
  const update = (patch: Partial<Plan>) => savePlan({ ...plan, ...patch });
  const setTask = (i: number, patch: Partial<Task>) => update({ tasks: plan.tasks.map((t, j) => (j === i ? { ...t, ...patch } : t)) });
  const addTask = () => {
    if (plan.tasks.length >= MAX_TASKS) return;
    update({ tasks: [...plan.tasks, emptyTask()] });
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-day="${date}"] [id="task-${plan.tasks.length}"]`)?.focus());
  };
  const removeTask = (i: number) => {
    const tasks = plan.tasks.length > 1 ? plan.tasks.filter((_, j) => j !== i) : [emptyTask()];
    update({ tasks, one: plan.one === i ? -1 : plan.one > i ? plan.one - 1 : plan.one });
  };
  const go = (s: number) => {
    setPart(s);
    window.scrollTo({ top: 0 });
  };
  const pickedCount = picked(plan).length;
  const state = timerState(plan);
  const left = msLeft(plan, now);

  const md = toMarkdown(plan, fmtDate);
  const copy = async () => {
    await navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `one-thing-${date}.md` });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6" data-day={date}>
      <nav className="flex items-center justify-between text-sm">
        <Link href="/focus" className={navLink}>{tool("focus").back}</Link>
        <span className="text-caption text-muted-foreground">{hasContent(plan) ? "Saved" : "Nothing written yet"}</span>
      </nav>

      <header className="space-y-3">
        <h1 className="text-display font-semibold tracking-tight">{isToday ? "Today" : dayName(day)}</h1>
        <div className="flex items-center gap-4 text-meta">
          <Link href={`/focus/${shiftDay(date, -1)}`} className={navLink}>Previous day</Link>
          {!isToday && date < today() && <Link href={`/focus/${shiftDay(date, 1)}`} className={navLink}>Next day</Link>}
          {isToday && <span className="text-muted-foreground">{dayName(day)}</span>}
        </div>
      </header>

      <ol className="grid grid-cols-3 gap-2" aria-label="Steps">
        {PARTS.map((p, i) => (
          <li key={p}>
            <button
              type="button"
              onClick={() => go(i)}
              aria-current={i === shown ? "step" : undefined}
              className={`w-full min-h-11 rounded-full border px-1 text-meta font-semibold ${i === shown ? "bg-primary text-primary-foreground border-primary" : "bg-card border-input text-foreground"}`}
            >
              {p}
            </button>
          </li>
        ))}
      </ol>

      {shown === 0 && (
        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-title font-semibold">What is on your mind?</h2>
            <p className={help}>Everything that feels urgent or keeps nagging you. Enter adds a row.</p>
          </div>
          <div className="space-y-2">
            {plan.tasks.map((task, i) => (
              <div key={i} className="flex items-center gap-2">
                <Input
                  id={`task-${i}`}
                  aria-label={`Task ${i + 1}`}
                  placeholder={i === 0 ? "Send the proposal" : ""}
                  value={task.text}
                  onChange={(e) => setTask(i, { text: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter") return;
                    e.preventDefault();
                    if (i === plan.tasks.length - 1) addTask();
                    else focusIn(e.currentTarget, `task-${i + 1}`);
                  }}
                />
                <button
                  type="button"
                  onClick={() => removeTask(i)}
                  className="size-11 shrink-0 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                  aria-label={`Remove task ${i + 1}`}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          {plan.tasks.length < MAX_TASKS && <Button variant="outline" onClick={addTask}>Add</Button>}
        </section>
      )}

      {shown === 1 && (
        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-title font-semibold">Pick at most two</h2>
            <p className={help}>For each, ask: if this were the only thing I did today, would I be satisfied? Leave the rest for later.</p>
          </div>
          {named(plan).length === 0 && <p className={help}>List some tasks first.</p>}
          <ul className="space-y-2">
            {named(plan).map(({ task, index }) => {
              const full = pickedCount >= MAX_PICKED && !task.picked;
              const first = one?.index === index;
              return (
                <li key={index} className={`flex flex-wrap items-center gap-3 rounded-lg p-4 ${task.picked ? "bg-card ring-2 ring-sky" : "bg-card"}`}>
                  <p className="min-w-0 flex-1 font-medium">{task.text.trim()}</p>
                  {task.picked && pickedCount > 1 && (
                    <button type="button" className={pill(first)} aria-pressed={first} onClick={() => update({ one: index })} aria-label={`Do ${task.text.trim()} first`}>
                      First
                    </button>
                  )}
                  <button
                    type="button"
                    className={pill(task.picked)}
                    aria-pressed={task.picked}
                    disabled={full}
                    onClick={() => setTask(index, { picked: !task.picked })}
                    aria-label={`Pick ${task.text.trim()}`}
                  >
                    {task.picked ? "Picked" : "Pick"}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="text-caption text-muted-foreground">{pickedCount} of {MAX_PICKED} picked</p>
        </section>
      )}

      {shown === 2 && (
        <section className="space-y-6">
          <div className="space-y-2">
            <p className={label}>The one thing</p>
            {one ? (
              <h2 className="text-section font-semibold tracking-tight">{one.task.text.trim()}</h2>
            ) : (
              <p className={help}>Pick something first.</p>
            )}
          </div>

          <div className="space-y-5 rounded-lg bg-card p-5">
            <p className="text-[clamp(3.5rem,14vw,6rem)] leading-none font-semibold tabular-nums tracking-tight" role="timer" aria-label="Time left">
              {clock(left)}
            </p>
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Block length">
              {LENGTHS.map((m) => (
                <button key={m} type="button" className={pill(plan.minutes === m)} aria-pressed={plan.minutes === m} disabled={state !== "idle"} onClick={() => update({ minutes: m })}>
                  {m} min
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {state === "running" ? (
                <Button size="lg" onClick={() => update(pause(plan, Date.now()))}>Pause</Button>
              ) : (
                <Button size="lg" onClick={() => {
                    const at = Date.now();
                    setNow(at);
                    update(start(plan, at));
                  }}>{state === "paused" ? "Resume" : "Start"}</Button>
              )}
              {state !== "idle" && <Button size="lg" variant="outline" onClick={() => update(reset(plan))}>Reset</Button>}
            </div>
            <p className="text-meta text-muted-foreground">
              {plan.blocks === 1 ? "1 block finished today." : `${plan.blocks} blocks finished today.`} Close everything else. If you catch yourself switching, ask: productive, or just active?
            </p>
          </div>

          {picked(plan).length > 0 && (
            <fieldset className="space-y-2">
              <legend className={`${label} mb-2`}>Done?</legend>
              {picked(plan).map(({ task, index }) => (
                <label key={index} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg bg-card px-4 py-3">
                  <input type="checkbox" className="size-5 accent-[var(--blue)]" checked={task.done} onChange={(e) => setTask(index, { done: e.target.checked })} />
                  <span className={task.done ? "text-muted-foreground line-through" : ""}>{task.text.trim()}</span>
                </label>
              ))}
            </fieldset>
          )}

          {hasContent(plan) && (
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
                  if (window.confirm("Delete this day's plan from this device?")) {
                    deletePlan(date);
                    router.push("/focus");
                  }
                }}
              >
                Delete this plan
              </button>
            </div>
          )}
        </section>
      )}

      <div className="flex justify-between pt-2">
        <Button variant="ghost" disabled={shown === 0} onClick={() => go(shown - 1)}>Back</Button>
        {shown < 2 ? <Button onClick={() => go(shown + 1)}>Next</Button> : <Button onClick={() => router.push("/focus")}>Done</Button>}
      </div>
    </div>
  );
}
