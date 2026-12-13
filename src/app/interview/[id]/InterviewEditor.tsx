"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  QUESTIONS,
  answered,
  deleteInterview,
  parseInterviews,
  previous,
  revisitDate,
  saveInterview,
  serverSnapshot,
  snapshot,
  subscribe,
  toMarkdown,
  type Interview,
} from "@/lib/interviews";
import { fmtDate, fmtShort } from "@/lib/runs";

const REVIEW = QUESTIONS.length;
const label = "text-caption font-bold uppercase tracking-label";
const help = "text-body text-muted-foreground";

export default function InterviewEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const all = useMemo(() => (raw === null ? null : parseInterviews(raw)), [raw]);
  const iv = all === null ? undefined : (all.find((x) => x.id === id) ?? null);
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState(false);

  if (iv === undefined || all === null) return null;
  if (iv === null)
    return (
      <div className="space-y-4">
        <p>This interview is not on this device.</p>
        <Link className="underline" href="/interview">Back</Link>
      </div>
    );

  const prev = previous(all, iv);
  const setAnswer = (i: number, v: string) => saveInterview({ ...iv, answers: iv.answers.map((a, j) => (j === i ? v : a)) } as Interview);
  const go = (s: number) => {
    setStep(s);
    window.scrollTo({ top: 0 });
  };
  const md = toMarkdown(iv, prev, fmtDate);
  const day = new Date(iv.createdAt);
  const fileName = `self-interview-${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}.md`;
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
        <Link href="/interview" className="text-meta text-primary underline decoration-sky underline-offset-[3px]">All interviews</Link>
        <span className="text-caption text-muted-foreground">Saved · redo {fmtShort(revisitDate(iv))}</span>
      </nav>

      <div className="space-y-3">
        <ol className="flex flex-wrap items-center gap-1.5" aria-label="Questions">
          {QUESTIONS.map((_, i) => {
            const done = !!iv.answers[i]?.trim();
            return (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Question ${i + 1}${done ? ", answered" : ""}`}
                  aria-current={i === step ? "step" : undefined}
                  className={`size-8 rounded-full border text-caption font-semibold tabular-nums ${
                    i === step ? "border-primary bg-primary text-primary-foreground" : done ? "border-sky bg-sky text-ink-1" : "border-input bg-card text-muted-foreground"
                  }`}
                >
                  {i + 1}
                </button>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => go(REVIEW)}
              aria-current={step === REVIEW ? "step" : undefined}
              className={`h-8 rounded-full border px-3 text-caption font-semibold ${step === REVIEW ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card"}`}
            >
              Review
            </button>
          </li>
        </ol>
        <p className="text-caption text-muted-foreground">{answered(iv)} of {QUESTIONS.length} answered</p>
      </div>

      {step < REVIEW && (
        <section className="space-y-4">
          <p className={label}>Question {step + 1} of {QUESTIONS.length}</p>
          <label htmlFor="answer" className="block text-display font-semibold tracking-tight">{QUESTIONS[step]}</label>
          {step === 0 && <p className={help}>Answer the ones that pull you and skip the rest. Redo it once a year and compare.</p>}
          <Textarea id="answer" key={step} rows={6} value={iv.answers[step] ?? ""} onChange={(e) => setAnswer(step, e.target.value)} />
        </section>
      )}

      {step === REVIEW && (
        <section className="space-y-5">
          <div className="space-y-1">
            <h1 className="text-title font-semibold">Your answers</h1>
            <p className={help}>{prev ? `Next to what you wrote on ${fmtDate(prev.createdAt)}.` : "Next year, last year's answers show here too."}</p>
          </div>
          <ul className="space-y-3">
            {QUESTIONS.map((q, i) => {
              const a = iv.answers[i]?.trim();
              const p = prev?.answers[i]?.trim();
              return (
                <li key={i} className="space-y-2 rounded-lg bg-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold">{i + 1}. {q}</p>
                    <button type="button" onClick={() => go(i)} className="shrink-0 text-meta text-primary underline decoration-sky underline-offset-[3px]" aria-label={`Edit answer ${i + 1}`}>
                      Edit
                    </button>
                  </div>
                  <p className={`whitespace-pre-wrap ${a ? "" : "text-muted-foreground"}`}>{a || "Skipped"}</p>
                  {p && (
                    <p className="whitespace-pre-wrap border-l-2 border-sky pl-3 text-meta text-muted-foreground">
                      <span className="font-semibold">{fmtShort(prev!.createdAt)}:</span> {p}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>

          <p className={label}>Save as Markdown</p>
          <div className="-mt-3 grid grid-cols-2 gap-2 sm:flex">
            <Button variant="outline" onClick={copy}>{copied ? "Copied" : "Copy"}</Button>
            <Button variant="outline" onClick={download}>Download</Button>
          </div>
          <button
            type="button"
            className="text-caption text-muted-foreground underline decoration-ink-line underline-offset-[3px]"
            onClick={() => {
              if (window.confirm("Delete this interview from this device?")) {
                deleteInterview(iv.id);
                router.push("/interview");
              }
            }}
          >
            Delete interview
          </button>
        </section>
      )}

      <div className="flex justify-between pt-2">
        <Button variant="ghost" disabled={step === 0} onClick={() => go(step - 1)}>Back</Button>
        {step < REVIEW ? (
          <Button onClick={() => go(step + 1)}>{iv.answers[step]?.trim() ? "Next" : "Skip"}</Button>
        ) : (
          <Button onClick={() => router.push("/interview")}>Done</Button>
        )}
      </div>
    </div>
  );
}
