"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  COSTS,
  MAX_LINES,
  MONTH_OPTIONS,
  deleteTrip,
  doneCount,
  fmtRunway,
  money,
  monthsUntil,
  parseTrips,
  saveTrip,
  serverSnapshot,
  snapshot,
  subscribe,
  taskCount,
  toMarkdown,
  totals,
  type CostKey,
  type Line,
  type Trip,
} from "@/lib/trips";
import { tool } from "@/lib/tools";

const STEPS = ["Where", "Costs", "Money", "Go"] as const;
const label = "text-caption font-bold uppercase tracking-label";
const help = "text-body text-muted-foreground";
const navLink = "text-meta text-primary underline decoration-sky underline-offset-[3px]";
const pill = (on: boolean) =>
  `min-h-11 min-w-11 rounded-full border px-3 text-meta font-semibold ${on ? "bg-primary text-primary-foreground border-primary" : "bg-card border-input text-foreground"}`;

function MoneyInput(props: { id: string; label: string; value: string; onChange: (v: string) => void; className?: string }) {
  return (
    <div className={`relative ${props.className ?? ""}`}>
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden>$</span>
      <Input id={props.id} aria-label={props.label} inputMode="decimal" placeholder="0" className="pl-7 tabular-nums" value={props.value} onChange={(e) => props.onChange(e.target.value)} />
    </div>
  );
}

function Stat(props: { title: string; value: string; note?: string; strong?: boolean }) {
  return (
    <div className={`rounded-lg p-5 ${props.strong ? "bg-primary text-primary-foreground" : "bg-card"}`}>
      <p className={`${label} opacity-80`}>{props.title}</p>
      <p className="mt-1 text-figure font-semibold tabular-nums">{props.value}</p>
      {props.note && <p className={`mt-1 text-meta ${props.strong ? "opacity-90" : "text-muted-foreground"}`}>{props.note}</p>}
    </div>
  );
}

export default function TripEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const trip = useMemo<Trip | null | undefined>(() => (raw === null ? undefined : (parseTrips(raw).find((t) => t.id === id) ?? null)), [raw, id]);
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState(false);

  if (trip === undefined) return null;
  if (trip === null)
    return (
      <div className="space-y-4">
        <p>This plan is not on this device.</p>
        <Link className="underline" href="/trip">Back</Link>
      </div>
    );

  // Autosave: every edit is written straight to localStorage, which re-renders through the store.
  const update = (patch: Partial<Trip>) => saveTrip({ ...trip, ...patch });
  const setLine = (k: CostKey, i: number, patch: Partial<Line>) => update({ [k]: trip[k].map((l, j) => (j === i ? { ...l, ...patch } : l)) });
  const addLine = (k: CostKey) => trip[k].length < MAX_LINES && update({ [k]: [...trip[k], { label: "", cost: "" }] });
  const removeLine = (k: CostKey, i: number) => update({ [k]: trip[k].filter((_, j) => j !== i) });
  const go = (s: number) => {
    setStep(s);
    window.scrollTo({ top: 0 });
  };

  const x = totals(trip);
  const until = monthsUntil(trip);
  const place = trip.place.trim() || "there";
  const md = toMarkdown(trip, money);
  const copy = async () => {
    await navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `mini-retirement-${trip.createdAt.slice(0, 10)}.md` });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <nav className="flex items-center justify-between text-sm">
        <Link href="/trip" className={navLink}>{tool("trip").back}</Link>
        <span className="text-caption text-muted-foreground">Saved</span>
      </nav>

      <ol className="grid grid-cols-4 gap-2" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button
              type="button"
              onClick={() => go(i)}
              aria-current={i === step ? "step" : undefined}
              className={`w-full min-h-11 rounded-full border px-1 text-meta font-semibold ${i === step ? "bg-primary text-primary-foreground border-primary" : "bg-card border-input text-foreground"}`}
            >
              {s}
            </button>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <section className="space-y-5">
          <div className="space-y-1">
            <h1 className="text-section font-semibold tracking-tight">Where, and for how long?</h1>
            <p className={help}>A few months living somewhere else, not a holiday. Often cheaper than you think.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="place">Where</Label>
            <Input id="place" placeholder="Lisbon" value={trip.place} onChange={(e) => update({ place: e.target.value })} />
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">How many months</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="How many months">
              {MONTH_OPTIONS.map((m) => (
                <button key={m} type="button" className={pill(trip.months === m)} aria-pressed={trip.months === m} onClick={() => update({ months: m })}>
                  {m}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="start">Leaving in</Label>
            <Input id="start" type="month" className="w-auto" value={trip.start} onChange={(e) => update({ start: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="homeNow">What a month costs you now, at home</Label>
            <MoneyInput id="homeNow" label="What a month costs you now, at home" value={trip.homeNow} onChange={(v) => update({ homeNow: v })} className="max-w-48" />
          </div>
        </section>
      )}

      {step === 1 && (
        <section className="space-y-6">
          <h1 className="text-section font-semibold tracking-tight">What it costs</h1>
          {COSTS.map((c) => (
            <div key={c.key} className="space-y-3" role="group" aria-label={c.title}>
              <div className="flex items-baseline justify-between gap-3">
                <div>
                  <h2 className="font-semibold">{c.title}</h2>
                  <p className="text-meta text-muted-foreground">{c.hint}</p>
                </div>
                <span className="shrink-0 font-semibold tabular-nums">{money(x[c.key])}</span>
              </div>
              {trip[c.key].map((l, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input aria-label={`${c.title}: item ${i + 1}`} placeholder="What" value={l.label} onChange={(e) => setLine(c.key, i, { label: e.target.value })} />
                  <MoneyInput id={`${c.key}-${i}`} label={`${l.label.trim() || `${c.title}: item ${i + 1}`} cost`} value={l.cost} onChange={(v) => setLine(c.key, i, { cost: v })} className="w-32 shrink-0" />
                  <button
                    type="button"
                    onClick={() => removeLine(c.key, i)}
                    className="size-11 shrink-0 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                    aria-label={`Remove ${l.label.trim() || `item ${i + 1}`}`}
                  >
                    ✕
                  </button>
                </div>
              ))}
              {trip[c.key].length < MAX_LINES && <Button variant="outline" onClick={() => addLine(c.key)}>Add</Button>}
            </div>
          ))}
        </section>
      )}

      {step === 2 && (
        <section className="space-y-5">
          <h1 className="text-section font-semibold tracking-tight">The numbers</h1>
          <div className="grid gap-3 sm:grid-cols-2" aria-label="Totals" role="group">
            <Stat title="A month away" value={money(x.monthlyAway)} note={`Living in ${place}, plus what keeps running at home.`} />
            <Stat
              title={`${trip.months} month${trip.months > 1 ? "s" : ""}, all in`}
              value={money(x.away)}
              note={x.stay ? (x.diff >= 0 ? `${money(x.diff)} more than staying home` : `${money(-x.diff)} less than staying home`) : "Add what home costs to compare."}
              strong
            />
          </div>
          <div className="space-y-4 rounded-lg bg-card p-5">
            <p className={label}>How long your money lasts there</p>
            <div className="grid grid-cols-2 items-end gap-3">
              <div className="space-y-2">
                <Label htmlFor="savings">Savings set aside</Label>
                <MoneyInput id="savings" label="Savings set aside" value={trip.savings} onChange={(v) => update({ savings: v })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="income">Income while away, a month</Label>
                <MoneyInput id="income" label="Income while away, a month" value={trip.income} onChange={(v) => update({ income: v })} />
              </div>
            </div>
            <p className="text-lead font-semibold" aria-live="polite">
              {x.savings ? (
                <>
                  <span className="tabular-nums">{fmtRunway(x.runway)}</span>
                  <span className="text-muted-foreground">
                    {x.runway === Infinity ? ": income covers it." : x.runway >= trip.months ? `, enough for the ${trip.months}.` : `, short of the ${trip.months}.`}
                  </span>
                </>
              ) : (
                <span className="text-muted-foreground">Add your savings to see.</span>
              )}
            </p>
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="space-y-6">
          <div className="space-y-1">
            <h1 className="text-section font-semibold tracking-tight">Before you go</h1>
            <p className={help} aria-live="polite">
              {until === null ? "Set a month to count down." : until > 1 ? `${until} months to go.` : until === 1 ? "Next month." : until === 0 ? "This month." : "Underway."}{" "}
              {doneCount(trip)} of {taskCount(trip)} done.
            </p>
          </div>
          <fieldset className="space-y-2">
            <legend className="sr-only">Checklist</legend>
            {trip.tasks.map((k, i) => (
              <label key={i} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg bg-card px-4 py-3">
                <input
                  type="checkbox"
                  className="size-5 shrink-0 accent-[var(--blue)]"
                  checked={k.done}
                  onChange={(e) => update({ tasks: trip.tasks.map((t, j) => (j === i ? { ...t, done: e.target.checked } : t)) })}
                />
                <span className={k.done ? "text-muted-foreground line-through" : ""}>{k.text}</span>
              </label>
            ))}
          </fieldset>
          <div className="grid gap-2 sm:grid-cols-2">
            <Link href="/fear-setting" className="rounded-lg bg-card p-4 text-meta hover:bg-secondary">
              <span className="font-semibold">Scared to go?</span> <span className="text-primary">Fear-set it →</span>
            </Link>
            <Link href="/dreamline" className="rounded-lg bg-card p-4 text-meta hover:bg-secondary">
              <span className="font-semibold">Part of a bigger plan?</span> <span className="text-primary">Dreamline it →</span>
            </Link>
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
                if (window.confirm("Delete this plan from this device?")) {
                  deleteTrip(trip.id);
                  router.push("/trip");
                }
              }}
            >
              Delete this plan
            </button>
          </div>
        </section>
      )}

      <div className="flex justify-between pt-2">
        <Button variant="ghost" disabled={step === 0} onClick={() => go(step - 1)}>Back</Button>
        {step < STEPS.length - 1 ? <Button onClick={() => go(step + 1)}>Next</Button> : <Button onClick={() => router.push("/trip")}>Done</Button>}
      </div>
    </div>
  );
}
