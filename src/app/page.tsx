"use client";

import Link from "next/link";
import { useAudits, useCourses, useDreamlines, useInterviews, useJar, useJournal, usePlans, useRequests, useResets, useRuns, useSkills, useTrips } from "@/components/tool-pages";
import { streak } from "@/lib/journal";
import { GROUPS, toolsIn, type ToolKey } from "@/lib/tools";

const FACTS = [
  ["Private", "Everything stays in this browser. No account, no tracking."],
  ["Short", "Each one takes minutes, not an afternoon."],
  ["Yours", "Copy or download any of it as Markdown."],
] as const;

export default function Overview() {
  const runs = useRuns();
  const dreamlines = useDreamlines();
  const audits = useAudits();
  const entries = useJournal();
  const plans = usePlans();
  const requests = useRequests();
  const resetList = useResets();
  const tripList = useTrips();
  const courses = useCourses();
  const skillPlans = useSkills();
  const interviews = useInterviews();
  const notes = useJar();

  const saved = (n: number | undefined) => (n ? `${n} saved` : null);
  const days = entries ? streak(entries) : 0;
  const status: Record<ToolKey, string | null> = {
    fear: saved(runs?.length),
    dream: saved(dreamlines?.length),
    audit: saved(audits?.length),
    focus: saved(plans?.length),
    filter: saved(requests?.length),
    reset: saved(resetList?.length),
    trip: saved(tripList?.length),
    challenge: courses?.length ? `${courses[0].status.filter((x) => x === "done").length} of 8 done` : null,
    skill: saved(skillPlans?.length),
    journal: days > 1 ? `${days} days in a row` : saved(entries?.length),
    jar: notes?.length ? `${notes.length} in the jar` : null,
    interview: saved(interviews?.length),
  };

  return (
    <div className="space-y-12">
      <header className="space-y-4">
        <p className="text-caption font-bold uppercase tracking-label text-muted-foreground">ferrisswheel</p>
        <h1 className="text-display font-semibold tracking-tight">Design the life you want, one exercise at a time.</h1>
        <p className="text-lead text-muted-foreground">
          Twelve short lifestyle design exercises. Face a fear, price a dream, cut what drains you, protect your focus, say no more often, calm down when it is too much, plan time away, stretch your comfort zone, learn a new skill fast, keep the good days close, and check in with yourself.
        </p>
      </header>

      <section aria-label="The tools" className="space-y-10">
        {GROUPS.map((g) => (
          <div key={g.key} className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h2 className="text-section font-semibold">{g.label}</h2>
              <p className="text-meta text-muted-foreground">{g.blurb}</p>
            </div>
            <ol className="grid gap-3 sm:grid-cols-2">
              {toolsIn(g.key).map((t) => (
                <li key={t.key}>
                  <Link
                    href={t.href}
                    className="group flex h-full flex-col gap-3 rounded-lg bg-card p-5 transition-[transform,box-shadow] duration-200 hover:shadow-[0_10px_30px_-14px_rgb(0_21_35/0.25)] active:scale-[0.985] motion-reduce:transition-none"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-caption font-bold uppercase tracking-label text-muted-foreground">{t.when}</span>
                      {status[t.key] && <span className="text-caption font-semibold text-primary">{status[t.key]}</span>}
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-title font-semibold">{t.title}</h3>
                      <p className="text-body text-muted-foreground">{t.blurb}</p>
                    </div>
                    <span className="mt-auto text-meta font-semibold text-primary">
                      Open <span aria-hidden className="inline-block transition-transform duration-200 group-hover:translate-x-0.5">→</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>

      <section aria-label="How it works" className="grid gap-6 border-t border-border pt-8 sm:grid-cols-3">
        {FACTS.map(([title, text]) => (
          <div key={title} className="space-y-1">
            <h2 className="font-semibold">{title}</h2>
            <p className="text-meta text-muted-foreground">{text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
