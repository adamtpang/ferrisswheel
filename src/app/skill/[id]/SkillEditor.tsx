"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CHECKPOINTS,
  MAX_KEY,
  MAX_PIECES,
  WEEK_OPTIONS,
  deletePlan,
  fmtDay,
  move,
  ordered,
  parsePlans,
  reachedCount,
  removePiece,
  savePlan,
  schedule,
  serverSnapshot,
  snapshot,
  subscribe,
  toMarkdown,
  toggleKey,
  type SkillPlan,
} from "@/lib/skills";
import { tool } from "@/lib/tools";

const STEPS = ["Skill", "Pieces", "Order", "Stake", "Plan"] as const;
const label = "text-caption font-bold uppercase tracking-label";
const help = "text-body text-muted-foreground";
const navLink = "text-meta text-primary underline decoration-sky underline-offset-[3px]";
const pill = (on: boolean) =>
  `min-h-11 min-w-11 rounded-full border px-3 text-meta font-semibold ${on ? "bg-primary text-primary-foreground border-primary" : "bg-card border-input text-foreground"}`;
const round = "size-11 shrink-0 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent";

export default function SkillEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const plan = useMemo<SkillPlan | null | undefined>(() => (raw === null ? undefined : (parsePlans(raw).find((p) => p.id === id) ?? null)), [raw, id]);
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState(false);

  if (plan === undefined) return null;
  if (plan === null)
    return (
      <div className="space-y-4">
        <p>This plan is not on this device.</p>
        <Link className="underline" href="/skill">Back</Link>
      </div>
    );

  // Autosave: every edit is written straight to localStorage, which re-renders through the store.
  const update = (patch: Partial<SkillPlan> | null) => patch && savePlan({ ...plan, ...patch });
  const setPiece = (i: number, text: string) => update({ pieces: plan.pieces.map((x, j) => (j === i ? { ...x, text } : x)) });
  const addPiece = () => plan.pieces.length < MAX_PIECES && update({ pieces: [...plan.pieces, { text: "", key: false }] });
  const go = (s: number) => {
    setStep(s);
    window.scrollTo({ top: 0 });
  };

  const keyCount = plan.pieces.filter((x) => x.key).length;
  const order = ordered(plan);
  const stops = schedule(plan);
  const name = plan.skill.trim() || "this skill";
  const md = toMarkdown(plan);
  const copy = async () => {
    await navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `skill-plan-${plan.createdAt.slice(0, 10)}.md` });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <nav className="flex items-center justify-between text-sm">
        <Link href="/skill" className={navLink}>{tool("skill").back}</Link>
        <span className="text-caption text-muted-foreground">Saved</span>
      </nav>

      <ol className="grid grid-cols-5 gap-2" aria-label="Steps">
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
            <h1 className="text-section font-semibold tracking-tight">What do you want to learn?</h1>
            <p className={help}>Aim for good enough, not mastery. Weeks, not years.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="skill">Skill</Label>
            <Input id="skill" placeholder="Swimming" value={plan.skill} onChange={(e) => update({ skill: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="goal">Good enough means</Label>
            <Input id="goal" placeholder="Swim 500 m without stopping" value={plan.goal} onChange={(e) => update({ goal: e.target.value })} />
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">How many weeks</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="How many weeks">
              {WEEK_OPTIONS.map((w) => (
                <button key={w} type="button" className={pill(plan.weeks === w)} aria-pressed={plan.weeks === w} onClick={() => update({ weeks: w })}>
                  {w}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="start">Starting</Label>
            <Input id="start" type="date" className="w-auto" value={plan.start} onChange={(e) => update({ start: e.target.value })} />
          </div>
        </section>
      )}

      {step === 1 && (
        <section className="space-y-5">
          <div className="space-y-1">
            <h1 className="text-section font-semibold tracking-tight">Break it into pieces</h1>
            <p className={help}>List the parts of {name}. Then star the few that would give you most of the result.</p>
          </div>
          <p className={label} aria-live="polite">{keyCount} of {MAX_KEY} key pieces</p>
          <div className="space-y-2">
            {plan.pieces.map((x, i) => {
              const what = x.text.trim() || `piece ${i + 1}`;
              return (
                <div key={i} className="flex items-center gap-2">
                  <Input aria-label={`Piece ${i + 1}`} placeholder="A part of the skill" value={x.text} onChange={(e) => setPiece(i, e.target.value)} onKeyDown={(e) => e.key === "Enter" && i === plan.pieces.length - 1 && addPiece()} />
                  <button
                    type="button"
                    onClick={() => update(toggleKey(plan, i))}
                    disabled={!x.text.trim() || (!x.key && keyCount >= MAX_KEY)}
                    aria-pressed={x.key}
                    aria-label={`Key: ${what}`}
                    className={`${round} text-lg ${x.key ? "text-primary" : ""}`}
                  >
                    {x.key ? "★" : "☆"}
                  </button>
                  <button type="button" onClick={() => update(removePiece(plan, i))} className={round} aria-label={`Remove ${what}`}>
                    ✕
                  </button>
                </div>
              );
            })}
          </div>
          {plan.pieces.length < MAX_PIECES && <Button variant="outline" onClick={addPiece}>Add</Button>}
        </section>
      )}

      {step === 2 && (
        <section className="space-y-5">
          <div className="space-y-1">
            <h1 className="text-section font-semibold tracking-tight">Practice order</h1>
            <p className={help}>Put first what makes the rest easier.</p>
          </div>
          {order.length ? (
            <ol className="space-y-2" aria-label="Practice order">
              {order.map((i, k) => (
                <li key={i} className="flex items-center gap-2 rounded-lg bg-card py-1 pl-4 pr-1">
                  <span className="w-5 shrink-0 font-semibold tabular-nums text-primary">{k + 1}</span>
                  <span className="flex-1">{plan.pieces[i].text}</span>
                  <button type="button" className={round} disabled={k === 0} onClick={() => update(move(plan, k, -1))} aria-label={`Move ${plan.pieces[i].text} up`}>
                    ↑
                  </button>
                  <button type="button" className={round} disabled={k === order.length - 1} onClick={() => update(move(plan, k, 1))} aria-label={`Move ${plan.pieces[i].text} down`}>
                    ↓
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <p className="rounded-lg bg-card p-5 text-muted-foreground">
              Star up to {MAX_KEY} key pieces first.{" "}
              <button type="button" className={navLink} onClick={() => go(1)}>Back to pieces</button>
            </p>
          )}
        </section>
      )}

      {step === 3 && (
        <section className="space-y-5">
          <div className="space-y-1">
            <h1 className="text-section font-semibold tracking-tight">Put something on the line</h1>
            <p className={help}>A small cost for skipping makes showing up easier. Nothing here is sent to anyone.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="stake">If I skip a practice, I will</Label>
            <Input id="stake" placeholder="Pay a friend $20" value={plan.stake} onChange={(e) => update({ stake: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="checker">Who checks on me</Label>
            <Input id="checker" placeholder="A friend's name" value={plan.checker} onChange={(e) => update({ checker: e.target.value })} />
          </div>
        </section>
      )}

      {step === 4 && (
        <section className="space-y-6">
          <div className="space-y-1">
            <h1 className="text-section font-semibold tracking-tight">Eight checkpoints</h1>
            <p className={help}>
              Early progress is fast, the middle feels slow, then it picks up. Expect the dip. <span aria-live="polite">{reachedCount(plan)} of {CHECKPOINTS} reached.</span>
            </p>
          </div>
          <ol className="space-y-2" aria-label="Checkpoints">
            {stops.map((s, k) => {
              const c = plan.checkpoints[k] ?? { reached: false, note: "" };
              const setCp = (patch: Partial<typeof c>) => update({ checkpoints: plan.checkpoints.map((x, j) => (j === k ? { ...x, ...patch } : x)) });
              return (
                <li key={s.n} className={`space-y-3 rounded-lg p-4 ${s.dip ? "bg-secondary" : "bg-card"}`}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3">
                    <input type="checkbox" className="size-5 shrink-0 accent-[var(--blue)]" checked={c.reached} onChange={(e) => setCp({ reached: e.target.checked })} aria-label={`Checkpoint ${s.n} reached`} />
                    <span className="flex-1">
                      <span className="block text-caption font-bold uppercase tracking-label text-muted-foreground">
                        {s.n} · Day {s.day} · {fmtDay(s.date)}
                        {s.dip && " · The dip"}
                      </span>
                      <span className={c.reached ? "text-muted-foreground line-through" : ""}>{s.focus || "Practice"}</span>
                    </span>
                  </label>
                  <Input aria-label={`Checkpoint ${s.n} note`} placeholder="How it went (optional)" value={c.note} onChange={(e) => setCp({ note: e.target.value })} />
                </li>
              );
            })}
          </ol>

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
                  deletePlan(plan.id);
                  router.push("/skill");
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
        {step < STEPS.length - 1 ? <Button onClick={() => go(step + 1)}>Next</Button> : <Button onClick={() => router.push("/skill")}>Done</Button>}
      </div>
    </div>
  );
}
