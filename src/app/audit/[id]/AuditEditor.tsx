"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AREAS,
  MAX_ITEMS,
  TAGS,
  deleteAudit,
  emptyItem,
  named,
  pareto,
  parseAudits,
  revisitDate,
  saveAudit,
  serverSnapshot,
  snapshot,
  subscribe,
  toMarkdown,
  type Audit,
  type Item,
} from "@/lib/audits";
import { fmtDate, fmtShort } from "@/lib/runs";

const STEPS = ["List", "80/20", "Decide", "Not-to-do"] as const;
const label = "text-caption font-bold uppercase tracking-label";
const heading = "text-title font-semibold";
const help = "text-body text-muted-foreground";
const pill = (on: boolean) =>
  `min-h-11 rounded-full border px-4 text-meta font-semibold ${on ? "bg-primary text-primary-foreground border-primary" : "bg-card border-input text-foreground"}`;
const pct = (n: number) => `${Math.round(n * 100)}%`;

function Breakdown(props: { title: string; noun: string; p: ReturnType<typeof pareto>; tone: "good" | "trouble" }) {
  const { p } = props;
  const bar = props.tone === "good" ? "bg-primary" : "bg-ink-3";
  return (
    <section className="rounded-lg bg-card p-5 space-y-4">
      <p className={label}>{props.title}</p>
      {p.top.length === 0 ? (
        <p className={help}>Add {props.noun} scores to see this.</p>
      ) : (
        <>
          <p className="text-lead font-semibold">
            <span className="text-figure tabular-nums">{p.top.length}</span>
            <span className="text-muted-foreground"> of {p.scored}</span> bring {pct(p.top[p.top.length - 1].cumulative)} of the {props.noun}.
          </p>
          <ul className="space-y-2">
            {p.rows.map((r) => (
              <li key={r.index} className={r.inTop ? "" : "opacity-50"}>
                <div className="flex justify-between gap-3 text-meta">
                  <span className={`truncate ${r.inTop ? "font-semibold" : ""}`}>{r.name}</span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">{pct(r.share)}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-secondary">
                  <div className={`h-2 rounded-full ${bar}`} style={{ width: `${Math.max(2, r.share * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

export default function AuditEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const audit = useMemo<Audit | null | undefined>(() => (raw === null ? undefined : (parseAudits(raw).find((a) => a.id === id) ?? null)), [raw, id]);
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState(false);
  const focusNext = useRef<string | null>(null);

  useEffect(() => {
    if (focusNext.current === null) return;
    document.getElementById(focusNext.current)?.focus();
    focusNext.current = null;
  });

  if (audit === undefined) return null;
  if (audit === null)
    return (
      <div className="space-y-4">
        <p>This audit is not on this device.</p>
        <Link className="underline" href="/audit">Back</Link>
      </div>
    );

  // Autosave: every edit is written straight to localStorage, which re-renders through the store.
  const update = (patch: Partial<Audit>) => saveAudit({ ...audit, ...patch });
  const setItem = (i: number, patch: Partial<Item>) => update({ items: audit.items.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  const addItem = () => {
    if (audit.items.length >= MAX_ITEMS) return;
    focusNext.current = `item-${audit.items.length}-name`;
    update({ items: [...audit.items, emptyItem()] });
  };
  const removeItem = (i: number) => update({ items: audit.items.length > 1 ? audit.items.filter((_, j) => j !== i) : [emptyItem()] });
  const setNot = (i: number, v: string) => update({ notToDo: audit.notToDo.map((s, j) => (j === i ? v : s)) });
  const addNot = (text = "") => {
    focusNext.current = `not-${audit.notToDo.length}`;
    update({ notToDo: [...audit.notToDo, text] });
  };
  const removeNot = (i: number) => update({ notToDo: audit.notToDo.length > 1 ? audit.notToDo.filter((_, j) => j !== i) : [""] });
  const go = (s: number) => {
    setStep(s);
    window.scrollTo({ top: 0 });
  };

  const good = pareto(audit, "good");
  const trouble = pareto(audit, "trouble");
  const topGood = new Set(good.top.map((r) => r.index));
  const topTrouble = new Set(trouble.top.map((r) => r.index));
  const list = named(audit);
  const existing = new Set(audit.notToDo.map((s) => s.trim().toLowerCase()));
  const cuts = list.map(({ item }) => item).filter((item) => item.tag === "cut" && !existing.has(`stop: ${item.name.trim()}`.toLowerCase()));
  const addCuts = () => {
    const kept = audit.notToDo.filter((s) => s.trim());
    update({ notToDo: [...kept, ...cuts.map((c) => `Stop: ${c.name.trim()}`)] });
  };

  const md = toMarkdown(audit, fmtDate);
  const day = new Date(audit.createdAt);
  const fileName = `80-20-audit-${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}.md`;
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

  return (
    <div className="space-y-6">
      <nav className="flex items-center justify-between text-sm">
        <Link href="/audit" className="text-meta text-primary underline decoration-sky underline-offset-[3px]">All audits</Link>
        <span className="text-caption text-muted-foreground">Saved · redo {fmtShort(revisitDate(audit))}</span>
      </nav>

      <ol className="grid grid-cols-4 gap-2" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button
              type="button"
              onClick={() => go(i)}
              aria-current={i === step ? "step" : undefined}
              className={`w-full min-h-11 whitespace-nowrap rounded-full border px-1 text-caption font-semibold ${i === step ? "bg-primary text-primary-foreground border-primary" : "bg-card border-input text-foreground"}`}
            >
              <span className="hidden sm:inline">{i + 1}. </span>{s}
            </button>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <section className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="area" className="text-display font-semibold tracking-tight">What are you auditing?</Label>
            <Input id="area" placeholder="Clients, my week, people, products" value={audit.area} onChange={(e) => update({ area: e.target.value })} />
            <div className="flex flex-wrap gap-2" role="group" aria-label="Common areas">
              {AREAS.map((a) => (
                <button key={a} type="button" className={pill(audit.area === a)} aria-pressed={audit.area === a} onClick={() => update({ area: a })}>
                  {a}
                </button>
              ))}
            </div>
          </div>
          <p className={help}>
            List each one, then score the good it brings and the trouble it causes. Use one unit per column: dollars a month, hours a week, or a score from 1 to 10.
          </p>

          <div className="hidden sm:grid grid-cols-[1fr_7rem_7rem_2.75rem] gap-2">
            <p className={label}>Source</p>
            <p className={label}>Good</p>
            <p className={label}>Trouble</p>
          </div>
          <div className="space-y-3">
            {audit.items.map((item, i) => (
              <div key={i} className="grid grid-cols-2 gap-3 rounded-lg bg-card p-4 sm:grid-cols-[1fr_7rem_7rem_2.75rem] sm:gap-2 sm:bg-transparent sm:p-0">
                <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
                  <Label htmlFor={`item-${i}-name`} className="sr-only">Source {i + 1}</Label>
                  <Input
                    id={`item-${i}-name`}
                    placeholder={i === 0 ? "Acme Co." : ""}
                    value={item.name}
                    onChange={(e) => setItem(i, { name: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key !== "Enter") return;
                      e.preventDefault();
                      document.getElementById(`item-${i}-good`)?.focus();
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(i)}
                    className="size-11 shrink-0 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground sm:hidden"
                    aria-label={`Remove source ${i + 1}`}
                  >
                    ✕
                  </button>
                </div>
                {(["good", "trouble"] as const).map((k) => (
                  <div key={k} className="space-y-1 sm:space-y-0">
                    <Label htmlFor={`item-${i}-${k}`} className={`${label} sm:sr-only`}>
                      {k === "good" ? "Good" : "Trouble"}
                      <span className="sr-only"> {i + 1}</span>
                    </Label>
                    <Input
                      id={`item-${i}-${k}`}
                      inputMode="decimal"
                      placeholder="0"
                      className="tabular-nums"
                      value={item[k]}
                      onChange={(e) => setItem(i, { [k]: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key !== "Enter") return;
                        e.preventDefault();
                        if (k === "good") document.getElementById(`item-${i}-trouble`)?.focus();
                        else if (i === audit.items.length - 1) addItem();
                        else document.getElementById(`item-${i + 1}-name`)?.focus();
                      }}
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => removeItem(i)}
                  className="hidden size-11 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground sm:block sm:self-center"
                  aria-label={`Remove source ${i + 1}`}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          {audit.items.length < MAX_ITEMS && <Button variant="outline" onClick={addItem}>Add</Button>}
        </section>
      )}

      {step === 1 && (
        <section className="space-y-4">
          <div className="space-y-1">
            <h1 className={heading}>Where the good and the trouble come from</h1>
            <p className={help}>A few sources usually account for most of both. Dimmed rows are the rest.</p>
          </div>
          <Breakdown title="Most of the good" noun="good" p={good} tone="good" />
          <Breakdown title="Most of the trouble" noun="trouble" p={trouble} tone="trouble" />
        </section>
      )}

      {step === 2 && (
        <section className="space-y-5">
          <div className="space-y-1">
            <h1 className={heading}>More, keep or cut?</h1>
            <p className={help}>Do more with the few that bring the most good. Cut or hand off the few that cause the most trouble.</p>
          </div>
          {list.length === 0 && <p className={help}>List some sources first.</p>}
          <div className="space-y-3">
            {list.map(({ item, index }) => (
              <div key={index} className="space-y-3 rounded-lg bg-card p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{item.name.trim()}</p>
                  {topGood.has(index) && <span className="rounded-full bg-sky px-2.5 py-0.5 text-caption font-semibold text-ink-1">Top good</span>}
                  {topTrouble.has(index) && <span className="rounded-full bg-secondary px-2.5 py-0.5 text-caption font-semibold text-ink-3">Top trouble</span>}
                </div>
                <div className="flex gap-2" role="group" aria-label={`Decision for ${item.name.trim()}`}>
                  {TAGS.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      className={`${pill(item.tag === t.key)} flex-1 sm:flex-none`}
                      aria-pressed={item.tag === t.key}
                      onClick={() => setItem(index, { tag: item.tag === t.key ? "" : t.key })}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-2">
            <Label htmlFor="common" className={label}>What do your best ones have in common?</Label>
            <Textarea id="common" value={audit.common} onChange={(e) => update({ common: e.target.value })} />
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="space-y-5">
          <div className="space-y-1">
            <h1 className={heading}>Your not-to-do list</h1>
            <p className={help}>What you will stop doing. Keep it where you will see it.</p>
          </div>
          <div className="space-y-2">
            {audit.notToDo.map((s, i) => (
              <div key={i} className="flex items-center gap-2">
                <Input
                  id={`not-${i}`}
                  aria-label={`Not-to-do ${i + 1}`}
                  placeholder={i === 0 ? "Check email before 11am" : ""}
                  value={s}
                  onChange={(e) => setNot(i, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter") return;
                    e.preventDefault();
                    if (i === audit.notToDo.length - 1) addNot();
                    else document.getElementById(`not-${i + 1}`)?.focus();
                  }}
                />
                <button
                  type="button"
                  onClick={() => removeNot(i)}
                  className="size-11 shrink-0 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                  aria-label={`Remove not-to-do ${i + 1}`}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => addNot()}>Add</Button>
            {cuts.length > 0 && (
              <Button variant="outline" onClick={addCuts}>
                Add what you cut ({cuts.length})
              </Button>
            )}
          </div>

          <p className={label}>Save as Markdown</p>
          <div className="-mt-3 grid grid-cols-2 gap-2 sm:flex">
            <Button variant="outline" onClick={copy}>{copied ? "Copied" : "Copy"}</Button>
            <Button variant="outline" onClick={download}>Download</Button>
          </div>
          <button
            type="button"
            className="text-caption text-muted-foreground underline decoration-ink-line underline-offset-[3px]"
            onClick={() => {
              if (window.confirm("Delete this audit from this device?")) {
                deleteAudit(audit.id);
                router.push("/audit");
              }
            }}
          >
            Delete audit
          </button>
        </section>
      )}

      <div className="flex justify-between pt-2">
        <Button variant="ghost" disabled={step === 0} onClick={() => go(step - 1)}>Back</Button>
        {step < STEPS.length - 1 ? <Button onClick={() => go(step + 1)}>Next</Button> : <Button onClick={() => router.push("/audit")}>Done</Button>}
      </div>
    </div>
  );
}
