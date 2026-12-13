"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  TESTS,
  VERDICTS,
  answered,
  deleteRequest,
  parseRequests,
  saveRequest,
  serverSnapshot,
  snapshot,
  subscribe,
  toMarkdown,
  verdict,
  type Answer,
  type Request,
  type TestKey,
} from "@/lib/filters";
import { fmtDate } from "@/lib/runs";
import { tool } from "@/lib/tools";

const label = "text-caption font-bold uppercase tracking-label";
const help = "text-body text-muted-foreground";
const navLink = "text-meta text-primary underline decoration-sky underline-offset-[3px]";
const pill = (on: boolean) =>
  `min-h-11 min-w-20 rounded-full border px-4 text-meta font-semibold ${on ? "bg-primary text-primary-foreground border-primary" : "bg-card border-input text-foreground"}`;

export default function FilterEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const req = useMemo<Request | null | undefined>(() => (raw === null ? undefined : (parseRequests(raw).find((r) => r.id === id) ?? null)), [raw, id]);
  const [copied, setCopied] = useState(false);

  if (req === undefined) return null;
  if (req === null)
    return (
      <div className="space-y-4">
        <p>This request is not on this device.</p>
        <Link className="underline" href="/filter">Back</Link>
      </div>
    );

  // Autosave: every edit is written straight to localStorage, which re-renders through the store.
  const update = (patch: Partial<Request>) => saveRequest({ ...req, ...patch });
  const answer = (k: TestKey, a: Answer) => update({ answers: { ...req.answers, [k]: req.answers[k] === a ? "" : a } });
  const v = verdict(req);
  const md = toMarkdown(req, fmtDate);
  const copy = async () => {
    await navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `yes-no-${req.createdAt.slice(0, 10)}.md` });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <nav className="flex items-center justify-between text-sm">
        <Link href="/filter" className={navLink}>{tool("filter").back}</Link>
        <span className="text-caption text-muted-foreground">Saved</span>
      </nav>

      <section className="space-y-4">
        <h1 className="text-display font-semibold tracking-tight">Yes or no?</h1>
        <div className="space-y-2">
          <Label htmlFor="what">What are you being asked?</Label>
          <Input id="what" placeholder="Speak at a meetup in March" value={req.what} onChange={(e) => update({ what: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="who">Who is asking? (optional)</Label>
          <Input id="who" value={req.who} onChange={(e) => update({ who: e.target.value })} />
        </div>
      </section>

      <section className="space-y-3" aria-label="Tests">
        <div className="flex items-baseline justify-between">
          <h2 className={label}>Five tests</h2>
          <span className="text-caption text-muted-foreground">{answered(req)} of {TESTS.length}</span>
        </div>
        <ol className="space-y-2">
          {TESTS.map((t, i) => (
            <li key={t.key} className="space-y-3 rounded-lg bg-card p-4">
              <div className="space-y-1">
                <p className="font-medium">{i + 1}. {t.q}</p>
                <p className="text-meta text-muted-foreground">{t.hint}</p>
              </div>
              <div className="flex gap-2" role="group" aria-label={t.q}>
                {(["yes", "no"] as const).map((a) => (
                  <button key={a} type="button" className={pill(req.answers[t.key] === a)} aria-pressed={req.answers[t.key] === a} onClick={() => answer(t.key, a)}>
                    {a === "yes" ? "Yes" : "No"}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-live="polite" aria-label="Verdict">
        {v ? (
          <div className={`space-y-1 rounded-lg p-5 ${v === "yes" ? "bg-primary text-primary-foreground" : "bg-card ring-2 ring-sky"}`}>
            <p className={`${label} opacity-80`}>Verdict</p>
            <p className="text-section font-semibold tracking-tight">{VERDICTS[v].title}</p>
            <p className={v === "yes" ? "" : help}>{VERDICTS[v].line}</p>
          </div>
        ) : (
          <p className={help}>Answer all five for a verdict.</p>
        )}
      </section>

      {v && (
        <section className="space-y-4">
          <div className="space-y-2">
            <p className={label}>What did you decide?</p>
            <div className="flex gap-2" role="group" aria-label="Decision">
              {(["yes", "no"] as const).map((d) => (
                <button key={d} type="button" className={pill(req.decision === d)} aria-pressed={req.decision === d} onClick={() => update({ decision: req.decision === d ? "" : d })}>
                  {d === "yes" ? "I said yes" : "I said no"}
                </button>
              ))}
            </div>
          </div>
          {req.decision === "no" && (
            <div className="space-y-2">
              <Label htmlFor="reply">How you&apos;ll say it</Label>
              <Textarea
                id="reply"
                rows={3}
                placeholder="Thanks for thinking of me. I can't take this on, but I hope it goes well."
                value={req.reply}
                onChange={(e) => update({ reply: e.target.value })}
              />
              <p className="text-caption text-muted-foreground">Kept here for you to copy. Nothing is sent.</p>
            </div>
          )}
        </section>
      )}

      <div className="space-y-3 border-t border-border pt-6">
        <p className={label}>Save as Markdown</p>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Button variant="outline" onClick={copy}>{copied ? "Copied" : "Copy"}</Button>
          <Button variant="outline" onClick={download}>Download</Button>
        </div>
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            className="text-caption text-muted-foreground underline decoration-ink-line underline-offset-[3px]"
            onClick={() => {
              if (window.confirm("Delete this request from this device?")) {
                deleteRequest(req.id);
                router.push("/filter");
              }
            }}
          >
            Delete this request
          </button>
          <Button onClick={() => router.push("/filter")}>Done</Button>
        </div>
      </div>
    </div>
  );
}
