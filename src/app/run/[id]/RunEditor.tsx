"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { deleteRun, emptyFear, fmtShort, parseRuns, revisitDate, saveRun, serverSnapshot, snapshot, subscribe, toMarkdown, type Fear, type Run } from "@/lib/runs";

const STEPS = ["Fears", "Benefits", "Inaction", "Result"] as const;
const COLS: { key: keyof Fear; label: string; hint: string }[] = [
  { key: "define", label: "Define", hint: "Worst that could happen" },
  { key: "prevent", label: "Prevent", hint: "How to make it less likely" },
  { key: "repair", label: "Repair", hint: "How to fix it, or who to ask" },
];

// "an 8" and "an 11" but "a 3".
const article = (n: number) => (n === 8 || n === 11 || n === 18 ? "an" : "a");

export default function RunEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const run = useMemo<Run | null | undefined>(() => (raw === null ? undefined : (parseRuns(raw).find((r) => r.id === id) ?? null)), [raw, id]);
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState(false);
  const focusRow = useRef<number | null>(null);

  useEffect(() => {
    if (focusRow.current === null) return;
    document.getElementById(`fear-${focusRow.current}-define`)?.focus();
    focusRow.current = null;
  });

  if (run === undefined) return null;
  if (run === null)
    return (
      <div className="space-y-4">
        <p>This run is not on this device.</p>
        <Link className="underline" href="/fear-setting">Back</Link>
      </div>
    );

  // Autosave: every edit is written straight to localStorage, which re-renders through the store.
  const update = (patch: Partial<Run>) => saveRun({ ...run, ...patch });
  const setFear = (i: number, key: keyof Fear, value: string) =>
    update({ fears: run.fears.map((f, j) => (j === i ? { ...f, [key]: value } : f)) });
  const addRow = () => {
    focusRow.current = run.fears.length;
    update({ fears: [...run.fears, emptyFear()] });
  };
  const removeRow = (i: number) => update({ fears: run.fears.length > 1 ? run.fears.filter((_, j) => j !== i) : [emptyFear()] });
  const go = (s: number) => {
    setStep(s);
    window.scrollTo({ top: 0 });
  };

  const md = toMarkdown(run);
  const day = new Date(run.createdAt);
  const localDay = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
  const fileName = `fear-setting-${localDay}-${(run.title || "run").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "run"}.md`;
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
        <Link href="/fear-setting" className="text-meta text-primary underline decoration-sky underline-offset-[3px]">All fear-settings</Link>
        <span className="text-caption text-muted-foreground">Saved · revisit {fmtShort(revisitDate(run))}</span>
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
            <Label htmlFor="title" className="text-display font-semibold tracking-tight">What if I...?</Label>
            <Input
              id="title"
              className=""
              placeholder="quit my job, post the essay, move abroad"
              value={run.title}
              onChange={(e) => update({ title: e.target.value })}
            />
          </div>
          <p className="border-l-2 border-sky pl-4 text-body">
            Has anyone else in history, less smart or less driven, figured this out?
          </p>
          <p className="text-meta text-muted-foreground">Aim for 10 to 20 rows. Enter adds a row.</p>

          <div className="hidden sm:grid grid-cols-[1fr_1fr_1fr_2.75rem] gap-2">
            {COLS.map((c) => (
              <div key={c.key} className="space-y-0.5">
                <p className="text-caption font-bold uppercase tracking-label">{c.label}</p>
                <p className="text-caption text-muted-foreground">{c.hint}</p>
              </div>
            ))}
          </div>
          <div className="space-y-3">
            {run.fears.map((f, i) => (
              <div key={i} className="grid gap-4 rounded-lg bg-card p-4 sm:grid-cols-[1fr_1fr_1fr_2.75rem] sm:gap-2 sm:bg-transparent sm:p-0">
                <div className="-mt-1 -mr-2 flex items-center justify-between sm:hidden">
                  <p className="text-meta font-semibold text-muted-foreground">Fear {i + 1}</p>
                  <button
                    type="button"
                    onClick={() => removeRow(i)}
                    className="size-11 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                    aria-label={`Remove row ${i + 1}`}
                  >
                    ✕
                  </button>
                </div>
                {COLS.map((c) => (
                  <div key={c.key} className="space-y-2 sm:space-y-0">
                    <Label htmlFor={`fear-${i}-${c.key}`} className="flex flex-col items-start gap-0.5 sm:sr-only">
                      <span className="text-caption font-bold uppercase tracking-label">{c.label}</span>
                      <span className="text-caption font-medium text-muted-foreground">{c.hint}</span>
                    </Label>
                    <Input
                      id={`fear-${i}-${c.key}`}
                      className=""
                      value={f[c.key]}
                      onChange={(e) => setFear(i, c.key, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          if (i === run.fears.length - 1) addRow();
                          else document.getElementById(`fear-${i + 1}-define`)?.focus();
                        }
                      }}
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => removeRow(i)}
                  className="hidden size-11 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground sm:block sm:self-center"
                  aria-label={`Remove row ${i + 1}`}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          <Button variant="outline" onClick={addRow}>Add row</Button>
        </section>
      )}

      {step === 1 && (
        <section className="space-y-3">
          <h1 className="text-title font-semibold">What would an attempt or a partial success get you?</h1>
          <p className="text-body text-muted-foreground">Confidence, skills, emotional or financial gains. A base hit counts. Take 10 to 15 minutes.</p>
          <Textarea aria-label="Benefits" className="min-h-64" value={run.benefits} onChange={(e) => update({ benefits: e.target.value })} />
        </section>
      )}

      {step === 2 && (
        <section className="space-y-4">
          <div className="space-y-1">
            <p className="text-caption font-bold uppercase tracking-label text-destructive">Don&apos;t skip this one</p>
            <h1 className="text-title font-semibold">If you avoid this, and choices like it, what does life look like?</h1>
            <p className="text-body text-muted-foreground">Emotional, financial and physical costs.</p>
          </div>
          {([
            ["m6", "In 6 months"],
            ["m12", "In 12 months"],
            ["y3", "In 3 years"],
          ] as const).map(([k, label]) => (
            <div key={k} className="space-y-1">
              <Label htmlFor={`cost-${k}`} className="text-caption font-bold uppercase tracking-label">{label}</Label>
              <Textarea
                id={`cost-${k}`}
                className=""
                value={run.costs[k]}
                onChange={(e) => update({ costs: { ...run.costs, [k]: e.target.value } })}
              />
            </div>
          ))}
        </section>
      )}

      {step === 3 && (
        <section className="space-y-6">
          <h1 className="text-title font-semibold">Result</h1>
          {([
            ["worst", "Worst case impact", "How bad, and how temporary or reversible?"],
            ["upside", "Upside impact", "How good if it works, even partly?"],
          ] as const).map(([k, label, hint]) => (
            <div key={k} className="space-y-3">
              <div className="flex items-baseline justify-between">
                <Label className="text-caption font-bold uppercase tracking-label">{label}</Label>
                <span className="text-title font-semibold tabular-nums">{run[k]}</span>
              </div>
              <Slider
                min={1}
                max={10}
                step={1}
                value={[run[k]]}
                onValueChange={(v) => update({ [k]: Array.isArray(v) ? v[0] : v } as Partial<Run>)}
                thumbLabel={label}
              />
              <p className="text-meta text-muted-foreground">{hint}</p>
            </div>
          ))}
          <div className="rounded-lg bg-card p-5">
            <div className="grid grid-cols-2 divide-x divide-border text-center">
              <div>
                <p className="text-figure font-semibold tabular-nums">{run.worst}</p>
                <p className="pt-2 text-caption font-bold uppercase tracking-label text-muted-foreground">Pain</p>
              </div>
              <div>
                <p className="text-figure font-semibold tabular-nums text-primary">{run.upside}</p>
                <p className="pt-2 text-caption font-bold uppercase tracking-label text-muted-foreground">Upside</p>
              </div>
            </div>
            <p className="pt-4 text-center text-body">
              Risking {article(run.worst)} <strong>{run.worst}</strong> of pain for {article(run.upside)} <strong>{run.upside}</strong> of upside.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="step" className="text-caption font-bold uppercase tracking-label">Smallest first step</Label>
            <Input id="step" value={run.firstStep} onChange={(e) => update({ firstStep: e.target.value })} />
            <Label htmlFor="when" className="text-caption font-bold uppercase tracking-label pt-2">When</Label>
            <Input id="when" placeholder="Tomorrow 9am" value={run.firstStepWhen} onChange={(e) => update({ firstStepWhen: e.target.value })} />
          </div>
          <p className="text-caption font-bold uppercase tracking-label">Save as Markdown</p>
          <div className="-mt-4 grid grid-cols-2 gap-2 sm:flex">
            <Button variant="outline" onClick={copy}>{copied ? "Copied" : "Copy"}</Button>
            <Button variant="outline" onClick={download}>Download</Button>
          </div>
          <button
            type="button"
            className="text-caption text-muted-foreground underline decoration-ink-line underline-offset-[3px]"
            onClick={() => {
              if (window.confirm("Delete this run from this device?")) {
                deleteRun(run.id);
                router.push("/fear-setting");
              }
            }}
          >
            Delete run
          </button>
        </section>
      )}

      <div className="flex justify-between pt-2">
        <Button variant="ghost" disabled={step === 0} onClick={() => go(step - 1)}>Back</Button>
        {step < STEPS.length - 1 ? (
          <Button onClick={() => go(step + 1)}>Next</Button>
        ) : (
          <Button onClick={() => router.push("/fear-setting")}>Done</Button>
        )}
      </div>
    </div>
  );
}
