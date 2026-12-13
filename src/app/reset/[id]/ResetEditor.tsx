"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  BODY,
  MAX_ITEMS,
  SORTS,
  deleteReset,
  emptyItem,
  letGo,
  named,
  parseResets,
  saveReset,
  serverSnapshot,
  snapshot,
  sorted,
  subscribe,
  toMarkdown,
  unmet,
  type Item,
  type Reset,
} from "@/lib/resets";
import { fmtDate } from "@/lib/runs";
import { tool } from "@/lib/tools";

const STEPS = ["Body", "Dump", "Sort", "Focus"] as const;
const label = "text-caption font-bold uppercase tracking-label";
const help = "text-body text-muted-foreground";
const navLink = "text-meta text-primary underline decoration-sky underline-offset-[3px]";
const pill = (on: boolean) =>
  `min-h-11 whitespace-nowrap rounded-full border px-1 text-meta font-semibold ${on ? "bg-primary text-primary-foreground border-primary" : "bg-card border-input text-foreground"}`;
// Next.js keeps a visited reset mounted but hidden, so ids can repeat: look ids up inside this reset only.
const focusIn = (from: HTMLElement, id: string) => from.closest("[data-reset]")?.querySelector<HTMLElement>(`[id="${id}"]`)?.focus();

export default function ResetEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const reset = useMemo<Reset | null | undefined>(() => (raw === null ? undefined : (parseResets(raw).find((r) => r.id === id) ?? null)), [raw, id]);
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState(false);

  if (reset === undefined) return null;
  if (reset === null)
    return (
      <div className="space-y-4">
        <p>This reset is not on this device.</p>
        <Link className="underline" href="/reset">Back</Link>
      </div>
    );

  // Autosave: every edit is written straight to localStorage, which re-renders through the store.
  const update = (patch: Partial<Reset>) => saveReset({ ...reset, ...patch });
  const setItem = (i: number, patch: Partial<Item>) => update({ items: reset.items.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  const addItem = () => {
    if (reset.items.length >= MAX_ITEMS) return;
    update({ items: [...reset.items, emptyItem()] });
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-reset="${reset.id}"] [id="item-${reset.items.length}"]`)?.focus());
  };
  const removeItem = (i: number) => update({ items: reset.items.length > 1 ? reset.items.filter((_, j) => j !== i) : [emptyItem()] });
  const go = (s: number) => {
    setStep(s);
    window.scrollTo({ top: 0 });
  };

  const missing = unmet(reset);
  const list = named(reset);
  const now = sorted(reset, "now");
  const later = sorted(reset, "later");
  const gone = letGo(reset);
  const md = toMarkdown(reset, fmtDate);
  const copy = async () => {
    await navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `reset-${reset.createdAt.slice(0, 10)}.md` });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6" data-reset={reset.id}>
      <nav className="flex items-center justify-between text-sm">
        <Link href="/reset" className={navLink}>{tool("reset").back}</Link>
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
        <section className="space-y-4">
          <div className="space-y-1">
            <h1 className="text-section font-semibold tracking-tight">Body first</h1>
            <p className={help}>A lot of overwhelm is hunger, tiredness or a held breath. Tick what is true.</p>
          </div>
          <fieldset className="space-y-2">
            <legend className="sr-only">Body checks</legend>
            {BODY.map((b) => (
              <label key={b.key} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg bg-card px-4 py-3">
                <input type="checkbox" className="size-5 accent-[var(--blue)]" checked={reset.body[b.key]} onChange={(e) => update({ body: { ...reset.body, [b.key]: e.target.checked } })} />
                <span>{b.label}</span>
              </label>
            ))}
          </fieldset>
          <div className="rounded-lg bg-card p-5 ring-2 ring-sky" aria-live="polite">
            <p className={label}>First</p>
            <p className="mt-1 text-lead font-semibold">{missing.length ? missing[0].fix : "Body is covered. On to your head."}</p>
          </div>
        </section>
      )}

      {step === 1 && (
        <section className="space-y-4">
          <div className="space-y-1">
            <h1 className="text-section font-semibold tracking-tight">Empty your head</h1>
            <p className={help}>Everything pulling at you, big or small. One per row. Enter adds a row.</p>
          </div>
          <div className="space-y-2">
            {reset.items.map((item, i) => (
              <div key={i} className="flex items-center gap-2">
                <Input
                  id={`item-${i}`}
                  aria-label={`Item ${i + 1}`}
                  placeholder={i === 0 ? "Reply to the landlord" : ""}
                  value={item.text}
                  onChange={(e) => setItem(i, { text: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter") return;
                    e.preventDefault();
                    if (i === reset.items.length - 1) addItem();
                    else focusIn(e.currentTarget, `item-${i + 1}`);
                  }}
                />
                <button
                  type="button"
                  onClick={() => removeItem(i)}
                  className="size-11 shrink-0 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                  aria-label={`Remove item ${i + 1}`}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          {reset.items.length < MAX_ITEMS && <Button variant="outline" onClick={addItem}>Add</Button>}
        </section>
      )}

      {step === 2 && (
        <section className="space-y-4">
          <div className="space-y-1">
            <h1 className="text-section font-semibold tracking-tight">Sort it</h1>
            <p className={help}>Now if it matters and you can act today. Later if it matters but can wait. Drop if it will not matter in a month. Not mine if it is someone else&apos;s to carry.</p>
          </div>
          {list.length === 0 && <p className={help}>Empty your head first.</p>}
          <ul className="space-y-2">
            {list.map(({ item, index }) => (
              <li key={index} className="space-y-3 rounded-lg bg-card p-4">
                <p className={`font-medium ${item.sort === "drop" || item.sort === "notmine" ? "text-muted-foreground line-through" : ""}`}>{item.text.trim()}</p>
                <div className="grid grid-cols-[1fr_1fr_1fr_1.35fr] gap-1.5" role="group" aria-label={`Sort ${item.text.trim()}`}>
                  {SORTS.map((s) => (
                    <button key={s.key} type="button" className={pill(item.sort === s.key)} aria-pressed={item.sort === s.key} onClick={() => setItem(index, { sort: item.sort === s.key ? "" : s.key })}>
                      {s.label}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          {list.length > 0 && (
            <p className="text-caption text-muted-foreground">
              {now.length} now · {later.length} later · {gone.length} let go
            </p>
          )}
        </section>
      )}

      {step === 3 && (
        <section className="space-y-6">
          <div className="space-y-1">
            <h1 className="text-section font-semibold tracking-tight">One sentence</h1>
            <p className={help}>What will you do next, and only that?</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="focus">For the next hour, I will</Label>
            <Input id="focus" placeholder="reply to the landlord, then go for a walk" value={reset.focus} onChange={(e) => update({ focus: e.target.value })} />
            {now.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {now.map(({ item, index }) => (
                  <button key={index} type="button" className="min-h-11 rounded-full border border-input bg-card px-4 text-meta" onClick={() => update({ focus: item.text.trim() })} aria-label={`Use ${item.text.trim()}`}>
                    {item.text.trim()}
                  </button>
                ))}
              </div>
            )}
          </div>

          {gone.length > 0 && (
            <div className="space-y-2 rounded-lg bg-card p-5">
              <p className={label}>Let go of</p>
              <ul className="space-y-1">
                {gone.map(({ item, index }) => (
                  <li key={index} className="text-muted-foreground line-through">{item.text.trim()}</li>
                ))}
              </ul>
            </div>
          )}
          {later.length > 0 && (
            <div className="space-y-2 rounded-lg bg-card p-5">
              <p className={label}>Parked for later</p>
              <ul className="list-disc space-y-1 pl-5">
                {later.map(({ item, index }) => (
                  <li key={index}>{item.text.trim()}</li>
                ))}
              </ul>
            </div>
          )}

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
                if (window.confirm("Delete this reset from this device?")) {
                  deleteReset(reset.id);
                  router.push("/reset");
                }
              }}
            >
              Delete this reset
            </button>
          </div>
        </section>
      )}

      <div className="flex justify-between pt-2">
        <Button variant="ghost" disabled={step === 0} onClick={() => go(step - 1)}>Back</Button>
        {step < STEPS.length - 1 ? <Button onClick={() => go(step + 1)}>Next</Button> : <Button onClick={() => router.push("/reset")}>Done</Button>}
      </div>
    </div>
  );
}
