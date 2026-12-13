"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  KINDS,
  MAX_PER_KIND,
  MAX_STARRED,
  deleteDreamline,
  emptyDream,
  money,
  monthlyCost,
  parseDreamlines,
  revisitDate,
  saveDreamline,
  serverSnapshot,
  snapshot,
  starred,
  subscribe,
  toMarkdown,
  totals,
  type Dream,
  type Dreamline,
  type Kind,
} from "@/lib/dreamlines";
import { fmtDate, fmtShort } from "@/lib/runs";

const STEPS = ["Dreams", "Pick 4", "Cost", "Steps"] as const;
const STEP_LABELS = ["Now", "Tomorrow", "Day after"] as const;
const label = "text-[13px] font-bold uppercase tracking-[0.1em]";
const heading = "text-[21px] leading-tight font-semibold sm:text-2xl";
const help = "text-base leading-[1.6] text-muted-foreground";
const pill = (on: boolean) =>
  `min-h-11 rounded-full border px-4 text-[15px] font-semibold ${on ? "bg-primary text-primary-foreground border-primary" : "bg-card border-input text-foreground"}`;

// A whole-currency amount field with a fixed $ in front.
function MoneyInput(props: { id: string; value: string; onChange: (v: string) => void; className?: string }) {
  return (
    <div className={`relative ${props.className ?? ""}`}>
      <span aria-hidden className="pointer-events-none absolute inset-y-0 left-5 flex items-center text-muted-foreground">$</span>
      <Input id={props.id} inputMode="decimal" placeholder="0" className="pl-9 tabular-nums" value={props.value} onChange={(e) => props.onChange(e.target.value.replace(/\$/g, ""))} />
    </div>
  );
}

export default function DreamlineEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const dl = useMemo<Dreamline | null | undefined>(() => (raw === null ? undefined : (parseDreamlines(raw).find((d) => d.id === id) ?? null)), [raw, id]);
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState(false);
  const focusNext = useRef<string | null>(null);

  useEffect(() => {
    if (focusNext.current === null) return;
    document.getElementById(focusNext.current)?.focus();
    focusNext.current = null;
  });

  if (dl === undefined) return null;
  if (dl === null)
    return (
      <div className="space-y-4">
        <p>This dreamline is not on this device.</p>
        <Link className="underline" href="/">Back</Link>
      </div>
    );

  // Autosave: every edit is written straight to localStorage, which re-renders through the store.
  const update = (patch: Partial<Dreamline>) => saveDreamline({ ...dl, ...patch });
  const setDream = (kind: Kind, i: number, patch: Partial<Dream>) =>
    update({ [kind]: dl[kind].map((d, j) => (j === i ? { ...d, ...patch } : d)) } as Partial<Dreamline>);
  const addDream = (kind: Kind) => {
    if (dl[kind].length >= MAX_PER_KIND) return;
    focusNext.current = `${kind}-${dl[kind].length}`;
    update({ [kind]: [...dl[kind], emptyDream()] } as Partial<Dreamline>);
  };
  const removeDream = (kind: Kind, i: number) =>
    update({ [kind]: dl[kind].length > 1 ? dl[kind].filter((_, j) => j !== i) : [emptyDream()] } as Partial<Dreamline>);
  const go = (s: number) => {
    setStep(s);
    window.scrollTo({ top: 0 });
  };

  const picks = starred(dl);
  const t = totals(dl);
  const md = toMarkdown(dl, fmtDate);
  const day = new Date(dl.createdAt);
  const fileName = `dreamline-${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}.md`;
  const copy = async () => {
    await navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: fileName });
    a.click();
    URL.revokeObjectURL(url);
  };
  const name = (kind: Kind, d: Dream) => (kind === "being" && d.doing.trim() ? d.doing.trim() : d.text.trim()) || "Untitled";

  return (
    <div className="space-y-6">
      <nav className="flex items-center justify-between text-sm">
        <Link href="/" className="text-[15px] text-primary underline decoration-[#87CEFF] underline-offset-[3px]">Home</Link>
        <span className="text-[13px] text-muted-foreground">Saved · revisit {fmtShort(revisitDate(dl))}</span>
      </nav>

      <ol className="grid grid-cols-4 gap-2" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button
              type="button"
              onClick={() => go(i)}
              aria-current={i === step ? "step" : undefined}
              className={`w-full min-h-11 whitespace-nowrap rounded-full border px-1 text-[13px] font-semibold ${i === step ? "bg-primary text-primary-foreground border-primary" : "bg-card border-input text-foreground"}`}
            >
              <span className="hidden sm:inline">{i + 1}. </span>{s}
            </button>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <section className="space-y-6">
          <div className="space-y-2">
            <h1 className="text-[34px] leading-[1.1] font-semibold tracking-[-0.02em] sm:text-[42px]">What if you couldn&apos;t fail?</h1>
            <p className={help}>Up to five of each. Don&apos;t judge it and don&apos;t worry about how yet. Stuck? Write the opposite of what you hate or fear.</p>
          </div>
          <div className="flex items-center gap-2" role="group" aria-label="Timeline">
            <span className={`${label} mr-2`}>Timeline</span>
            {([6, 12] as const).map((m) => (
              <button key={m} type="button" className={pill(dl.months === m)} aria-pressed={dl.months === m} onClick={() => update({ months: m })}>
                {m} months
              </button>
            ))}
          </div>
          {KINDS.map((k) => (
            <div key={k.key} className="space-y-3 rounded-lg bg-card p-4">
              <div className="space-y-0.5">
                <h2 className={label}>{k.label}</h2>
                <p className="text-[15px] leading-6 text-muted-foreground">{k.hint}</p>
              </div>
              {dl[k.key].map((d, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Input
                      id={`${k.key}-${i}`}
                      aria-label={`${k.label} ${i + 1}`}
                      value={d.text}
                      onChange={(e) => setDream(k.key, i, { text: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key !== "Enter") return;
                        e.preventDefault();
                        if (k.key === "being") document.getElementById(`being-${i}-doing`)?.focus();
                        else if (i === dl[k.key].length - 1) addDream(k.key);
                        else document.getElementById(`${k.key}-${i + 1}`)?.focus();
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => removeDream(k.key, i)}
                      className="size-11 shrink-0 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                      aria-label={`Remove ${k.label.toLowerCase()} ${i + 1}`}
                    >
                      ✕
                    </button>
                  </div>
                  {k.key === "being" && (
                    <div className="flex items-center gap-2 pl-4">
                      <span aria-hidden className="text-muted-foreground">→</span>
                      <Input
                        id={`being-${i}-doing`}
                        aria-label={`What would show you got there, for being ${i + 1}`}
                        placeholder="What would show you got there?"
                        value={d.doing}
                        onChange={(e) => setDream("being", i, { doing: e.target.value })}
                        onKeyDown={(e) => {
                          if (e.key !== "Enter") return;
                          e.preventDefault();
                          if (i === dl.being.length - 1) addDream("being");
                          else document.getElementById(`being-${i + 1}`)?.focus();
                        }}
                      />
                    </div>
                  )}
                </div>
              ))}
              {dl[k.key].length < MAX_PER_KIND && (
                <Button variant="outline" onClick={() => addDream(k.key)}>Add</Button>
              )}
            </div>
          ))}
        </section>
      )}

      {step === 1 && (
        <section className="space-y-4">
          <div className="space-y-1">
            <h1 className={heading}>Which four would change everything?</h1>
            <p className={help}>Pick the most exciting or important, from any column.</p>
          </div>
          <p className="text-[21px] font-semibold tabular-nums">
            {picks.length} <span className="text-muted-foreground">of {MAX_STARRED}</span>
          </p>
          {KINDS.map((k) => {
            const list = dl[k.key].map((d, i) => ({ d, i })).filter(({ d }) => d.text.trim());
            if (!list.length) return null;
            return (
              <div key={k.key} className="space-y-2">
                <h2 className={label}>{k.label}</h2>
                <ul className="space-y-2">
                  {list.map(({ d, i }) => {
                    const full = !d.starred && picks.length >= MAX_STARRED;
                    return (
                      <li key={i}>
                        <button
                          type="button"
                          aria-pressed={d.starred}
                          aria-label={`Pick ${d.text.trim()}`}
                          disabled={full}
                          onClick={() => setDream(k.key, i, { starred: !d.starred })}
                          className={`flex w-full min-h-11 items-center gap-3 rounded-lg border px-4 py-3 text-left disabled:opacity-50 ${d.starred ? "border-primary bg-card" : "border-input bg-card"}`}
                        >
                          <span aria-hidden className={`text-xl ${d.starred ? "text-primary" : "text-muted-foreground"}`}>{d.starred ? "★" : "☆"}</span>
                          <span>
                            {d.text}
                            {k.key === "being" && d.doing.trim() && <span className="text-muted-foreground"> → {d.doing}</span>}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
          {KINDS.every((k) => dl[k.key].every((d) => !d.text.trim())) && <p className={help}>Write some dreams first.</p>}
        </section>
      )}

      {step === 2 && (
        <section className="space-y-5">
          <div className="space-y-1">
            <h1 className={heading}>What would it cost per month?</h1>
            <p className={help}>Think in monthly cash flow, not totals. Things often cost less than you expect. One-time costs are spread over {dl.months} months.</p>
          </div>
          {picks.length === 0 && <p className={help}>Pick your four dreams first.</p>}
          {picks.map(({ kind, index, dream }) => (
            <div key={`${kind}-${index}`} className="space-y-2 rounded-lg bg-card p-4">
              <Label htmlFor={`cost-${kind}-${index}`} className="block font-semibold">{name(kind, dream)}</Label>
              <div className="flex items-center gap-2">
                <MoneyInput id={`cost-${kind}-${index}`} className="min-w-0 flex-1" value={dream.cost} onChange={(v) => setDream(kind, index, { cost: v })} />
                <div className="flex shrink-0 rounded-full border border-input bg-card p-1" role="group" aria-label="How often">
                  {(["month", "once"] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={dream.costType === c}
                      onClick={() => setDream(kind, index, { costType: c })}
                      className={`min-h-10 rounded-full px-3 text-[13px] font-semibold ${dream.costType === c ? "bg-primary text-primary-foreground" : "text-foreground"}`}
                    >
                      {c === "month" ? "/month" : "once"}
                    </button>
                  ))}
                </div>
              </div>
              {dream.costType === "once" && dream.cost.trim() && (
                <p className="text-[15px] leading-6 text-muted-foreground">{money(monthlyCost(dream, dl.months))} a month over {dl.months} months</p>
              )}
            </div>
          ))}
          <div className="space-y-2">
            <Label htmlFor="expenses" className={label}>Your monthly expenses now</Label>
            <MoneyInput id="expenses" className="w-44" value={dl.expenses} onChange={(v) => update({ expenses: v })} />
          </div>
          <div className="space-y-3 rounded-lg bg-card p-4">
            <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-[15px] leading-6">
              <dt className="text-muted-foreground">Having</dt>
              <dd className="tabular-nums text-right">{money(t.A)}</dd>
              <dt className="text-muted-foreground">Being</dt>
              <dd className="tabular-nums text-right">{money(t.B)}</dd>
              <dt className="text-muted-foreground">Doing</dt>
              <dd className="tabular-nums text-right">{money(t.C)}</dd>
              <dt className="text-muted-foreground">Expenses + 30% buffer</dt>
              <dd className="tabular-nums text-right">{money(t.buffered)}</dd>
            </dl>
            <div className="border-t border-border pt-3">
              <p className={label}>Target monthly income</p>
              <p className="text-[34px] leading-[1.1] font-semibold tracking-[-0.02em] tabular-nums">{money(t.tmi)}</p>
              <p className="text-[15px] leading-6 text-muted-foreground">
                That is <span className="font-semibold text-foreground tabular-nums">{money(t.tdi)}</span> a day.
              </p>
            </div>
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="space-y-5">
          <div className="space-y-1">
            <h1 className={heading}>Three steps for each, starting now</h1>
            <p className={help}>Small and concrete. Do the first one today.</p>
          </div>
          {picks.length === 0 && <p className={help}>Pick your four dreams first.</p>}
          {picks.map(({ kind, index, dream }) => (
            <div key={`${kind}-${index}`} className="space-y-3 rounded-lg bg-card p-4">
              <p className="font-semibold">{name(kind, dream)}</p>
              {STEP_LABELS.map((s, i) => (
                <div key={s} className="space-y-1">
                  <Label htmlFor={`step-${kind}-${index}-${i}`} className={label}>{s}</Label>
                  <Input
                    id={`step-${kind}-${index}-${i}`}
                    value={dream.steps[i]}
                    onChange={(e) => {
                      const steps = [...dream.steps] as Dream["steps"];
                      steps[i] = e.target.value;
                      setDream(kind, index, { steps });
                    }}
                  />
                </div>
              ))}
            </div>
          ))}
          <p className={label}>Save as Markdown</p>
          <div className="-mt-3 grid grid-cols-2 gap-2 sm:flex">
            <Button variant="outline" onClick={copy}>{copied ? "Copied" : "Copy"}</Button>
            <Button variant="outline" onClick={download}>Download</Button>
          </div>
          <button
            type="button"
            className="text-[13px] text-muted-foreground underline decoration-[#D0D2D4] underline-offset-[3px]"
            onClick={() => {
              if (window.confirm("Delete this dreamline from this device?")) {
                deleteDreamline(dl.id);
                router.push("/");
              }
            }}
          >
            Delete dreamline
          </button>
        </section>
      )}

      <div className="flex justify-between pt-2">
        <Button variant="ghost" disabled={step === 0} onClick={() => go(step - 1)}>Back</Button>
        {step < STEPS.length - 1 ? (
          <Button onClick={() => go(step + 1)}>Next</Button>
        ) : (
          <Button onClick={() => router.push("/")}>Done</Button>
        )}
      </div>
    </div>
  );
}
