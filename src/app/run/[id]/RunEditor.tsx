"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { deleteRun, emptyFear, fmtDate, parseRuns, revisitDate, saveRun, serverSnapshot, snapshot, subscribe, toMarkdown, type Fear, type Run } from "@/lib/runs";

const STEPS = ["Fears", "Benefits", "Inaction", "Result"] as const;
const COLS: { key: keyof Fear; label: string; hint: string }[] = [
  { key: "define", label: "Define", hint: "Worst that could happen" },
  { key: "prevent", label: "Prevent", hint: "How to make it less likely" },
  { key: "repair", label: "Repair", hint: "How to fix it, or who to ask" },
];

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
        <Link className="underline" href="/">Back</Link>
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
  const fileName = `fearset-${localDay}-${(run.title || "run").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "run"}.md`;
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
        <Link href="/" className="text-muted-foreground hover:text-foreground">← All runs</Link>
        <span className="text-xs text-muted-foreground">Saved · revisit {fmtDate(revisitDate(run))}</span>
      </nav>

      <ol className="grid grid-cols-4 gap-2" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button
              type="button"
              onClick={() => go(i)}
              aria-current={i === step ? "step" : undefined}
              className={`w-full rounded-full border px-2 py-1.5 text-xs ${i === step ? "bg-primary text-primary-foreground border-primary" : "text-muted-foreground"}`}
            >
              {i + 1}. {s}
            </button>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <section className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="title" className="text-lg font-semibold">What if I...?</Label>
            <Input
              id="title"
              className="h-12 text-base"
              placeholder="quit my job, post the essay, move abroad"
              value={run.title}
              onChange={(e) => update({ title: e.target.value })}
            />
          </div>
          <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
            Has anyone else in history, less smart or less driven, figured this out?
          </p>
          <p className="text-sm text-muted-foreground">Aim for 10 to 20 rows. Enter adds a row.</p>

          <div className="hidden sm:grid grid-cols-[1fr_1fr_1fr_2rem] gap-2 text-sm font-medium">
            {COLS.map((c) => (
              <div key={c.key}>
                {c.label} <span className="font-normal text-muted-foreground">· {c.hint}</span>
              </div>
            ))}
          </div>
          <div className="space-y-3">
            {run.fears.map((f, i) => (
              <div key={i} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[1fr_1fr_1fr_2rem] sm:border-0 sm:p-0">
                {COLS.map((c) => (
                  <div key={c.key} className="space-y-1 sm:space-y-0">
                    <Label htmlFor={`fear-${i}-${c.key}`} className="text-xs text-muted-foreground sm:sr-only">
                      {c.label}: {c.hint}
                    </Label>
                    <Input
                      id={`fear-${i}-${c.key}`}
                      className="h-11 sm:h-10"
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
                  className="justify-self-end text-muted-foreground hover:text-foreground text-sm sm:self-center"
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
          <h1 className="text-lg font-semibold">What would an attempt or a partial success get you?</h1>
          <p className="text-sm text-muted-foreground">Confidence, skills, emotional or financial gains. A base hit counts. Take 10 to 15 minutes.</p>
          <Textarea className="min-h-64 text-base" value={run.benefits} onChange={(e) => update({ benefits: e.target.value })} />
        </section>
      )}

      {step === 2 && (
        <section className="space-y-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-destructive">Don&apos;t skip this one</p>
            <h1 className="text-lg font-semibold">If you avoid this, and choices like it, what does life look like?</h1>
            <p className="text-sm text-muted-foreground">Emotional, financial and physical costs.</p>
          </div>
          {([
            ["m6", "In 6 months"],
            ["m12", "In 12 months"],
            ["y3", "In 3 years"],
          ] as const).map(([k, label]) => (
            <div key={k} className="space-y-1">
              <Label htmlFor={`cost-${k}`}>{label}</Label>
              <Textarea
                id={`cost-${k}`}
                className="min-h-28 text-base"
                value={run.costs[k]}
                onChange={(e) => update({ costs: { ...run.costs, [k]: e.target.value } })}
              />
            </div>
          ))}
        </section>
      )}

      {step === 3 && (
        <section className="space-y-6">
          <h1 className="text-lg font-semibold">Result</h1>
          {([
            ["worst", "Worst case impact", "How bad, and how temporary or reversible?"],
            ["upside", "Upside impact", "How good if it works, even partly?"],
          ] as const).map(([k, label, hint]) => (
            <div key={k} className="space-y-3">
              <div className="flex items-baseline justify-between">
                <Label>{label}</Label>
                <span className="text-2xl font-semibold tabular-nums">{run[k]}</span>
              </div>
              <Slider
                min={1}
                max={10}
                step={1}
                value={[run[k]]}
                onValueChange={(v) => update({ [k]: Array.isArray(v) ? v[0] : v } as Partial<Run>)}
                thumbLabel={label}
              />
              <p className="text-xs text-muted-foreground">{hint}</p>
            </div>
          ))}
          <p className="rounded-xl bg-muted px-4 py-3 text-center">
            Risking a <strong>{run.worst}</strong> of pain for a <strong>{run.upside}</strong> of upside.
          </p>
          <div className="space-y-2">
            <Label htmlFor="step">Smallest first step</Label>
            <Input id="step" className="h-11 text-base" value={run.firstStep} onChange={(e) => update({ firstStep: e.target.value })} />
            <Label htmlFor="when" className="pt-2">When</Label>
            <Input id="when" className="h-11 text-base" placeholder="Tomorrow 9am" value={run.firstStepWhen} onChange={(e) => update({ firstStepWhen: e.target.value })} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={copy}>{copied ? "Copied" : "Copy Markdown"}</Button>
            <Button variant="outline" onClick={download}>Download .md</Button>
          </div>
          <button
            type="button"
            className="text-xs text-muted-foreground underline underline-offset-2"
            onClick={() => {
              if (window.confirm("Delete this run from this device?")) {
                deleteRun(run.id);
                router.push("/");
              }
            }}
          >
            Delete run
          </button>
        </section>
      )}

      <div className="flex justify-between pt-2">
        <Button variant="ghost" className="h-11" disabled={step === 0} onClick={() => go(step - 1)}>Back</Button>
        {step < STEPS.length - 1 ? (
          <Button className="h-11 px-6" onClick={() => go(step + 1)}>Next</Button>
        ) : (
          <Button variant="outline" className="h-11" onClick={() => router.push("/")}>Done</Button>
        )}
      </div>
    </div>
  );
}
