"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useSyncExternalStore, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import * as audits from "@/lib/audits";
import * as dreams from "@/lib/dreamlines";
import * as interviews from "@/lib/interviews";
import * as journal from "@/lib/journal";
import { fmtMonth, fmtShort, newRun, parseRuns, revisitDate, saveRun, serverSnapshot, snapshot, subscribe } from "@/lib/runs";

type Row = { id: string; href: string; title: string; meta: string; figure: ReactNode; figureLabel: string };

function Tool(props: { title: string; blurb: string; action: string; onStart: () => void; past: Row[] | null; empty: string }) {
  return (
    <section className="rounded-lg bg-card">
      <div className="space-y-4 p-5">
        <div className="space-y-1">
          <h2 className="text-title font-semibold">{props.title}</h2>
          <p className="text-body text-muted-foreground">{props.blurb}</p>
        </div>
        <Button size="lg" className="w-full sm:w-auto" onClick={props.onStart}>
          {props.action}
        </Button>
      </div>
      {props.past === null ? null : props.past.length === 0 ? (
        <p className="border-t border-border px-5 py-4 text-meta text-muted-foreground">{props.empty}</p>
      ) : (
        <ul className="divide-y divide-border border-t border-border">
          {props.past.map((r) => (
            <li key={r.id}>
              <Link href={r.href} className="flex items-center gap-4 px-5 py-3 hover:bg-secondary last:rounded-b-lg">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{r.title}</p>
                  <p className="text-meta text-muted-foreground">{r.meta}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-lead font-semibold tabular-nums">{r.figure}</p>
                  <p className="text-caption text-muted-foreground">{r.figureLabel}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Home() {
  const router = useRouter();
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const runs = useMemo(() => (raw === null ? null : parseRuns(raw)), [raw]);
  const rawDreams = useSyncExternalStore(dreams.subscribe, dreams.snapshot, dreams.serverSnapshot);
  const dreamlines = useMemo(() => (rawDreams === null ? null : dreams.parseDreamlines(rawDreams)), [rawDreams]);
  const rawAudits = useSyncExternalStore(audits.subscribe, audits.snapshot, audits.serverSnapshot);
  const rawJournal = useSyncExternalStore(journal.subscribe, journal.snapshot, journal.serverSnapshot);
  const entries = useMemo(() => (rawJournal === null ? null : journal.parseEntries(rawJournal)), [rawJournal]);
  const rawInterviews = useSyncExternalStore(interviews.subscribe, interviews.snapshot, interviews.serverSnapshot);
  const interviewList = useMemo(() => (rawInterviews === null ? null : interviews.parseInterviews(rawInterviews)), [rawInterviews]);
  const auditList = useMemo(() => (rawAudits === null ? null : audits.parseAudits(rawAudits)), [rawAudits]);

  function start() {
    const run = newRun();
    saveRun(run);
    router.push(`/run/${run.id}`);
  }

  function startDreamline() {
    const dl = dreams.newDreamline();
    dreams.saveDreamline(dl);
    router.push(`/dreamline/${dl.id}`);
  }

  function startAudit() {
    const a = audits.newAudit();
    audits.saveAudit(a);
    router.push(`/audit/${a.id}`);
  }

  const runRows: Row[] | null =
    runs?.map((r) => ({
      id: r.id,
      href: `/run/${r.id}`,
      title: `What if I ${r.title.trim() || "..."}?`,
      meta: `${fmtShort(r.createdAt)} · revisit ${fmtMonth(revisitDate(r))}`,
      figure: (
        <>
          {r.worst} <span className="text-muted-foreground">vs</span> {r.upside}
        </>
      ),
      figureLabel: "pain vs upside",
    })) ?? null;

  const dreamRows: Row[] | null =
    dreamlines?.map((d) => {
      const picked = dreams.starred(d).map((p) => p.dream.text.trim()).filter(Boolean);
      return {
        id: d.id,
        href: `/dreamline/${d.id}`,
        title: picked.length ? picked.join(", ") : `${d.months}-month dreamline`,
        meta: `${fmtShort(d.createdAt)} · revisit ${fmtMonth(dreams.revisitDate(d))}`,
        figure: dreams.money(dreams.totals(d).tmi),
        figureLabel: "a month",
      };
    }) ?? null;

  const auditRows: Row[] | null =
    auditList?.map((a) => {
      const top = audits.pareto(a, "good");
      return {
        id: a.id,
        href: `/audit/${a.id}`,
        title: a.area.trim() || "80/20 audit",
        meta: `${fmtShort(a.createdAt)} · redo ${fmtMonth(audits.revisitDate(a))}`,
        figure: top.top.length ? (
          <>
            {top.top.length} <span className="text-muted-foreground">of</span> {top.scored}
          </>
        ) : (
          "-"
        ),
        figureLabel: "bring 80%",
      };
    }) ?? null;

  function startInterview() {
    const iv = interviews.newInterview();
    interviews.saveInterview(iv);
    router.push(`/interview/${iv.id}`);
  }

  const interviewRows: Row[] | null =
    interviewList?.map((iv) => ({
      id: iv.id,
      href: `/interview/${iv.id}`,
      title: `${new Date(iv.createdAt).getFullYear()} self-interview`,
      meta: `${fmtShort(iv.createdAt)} · redo ${fmtMonth(interviews.revisitDate(iv))}`,
      figure: (
        <>
          {interviews.answered(iv)} <span className="text-muted-foreground">of</span> {interviews.QUESTIONS.length}
        </>
      ),
      figureLabel: "answered",
    })) ?? null;

  const streak = entries ? journal.streak(entries) : 0;
  const journalRows: Row[] | null =
    entries?.slice(0, 7).map((e) => {
      const day = journal.parseDay(e.date)!;
      const parts = [journal.morningDone(e) && "Morning", journal.eveningDone(e) && "Evening"].filter(Boolean);
      return {
        id: e.date,
        href: `/journal/${e.date}`,
        title: day.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }),
        meta: parts.join(" · "),
        figure: `${parts.length}/2`,
        figureLabel: "done",
      };
    }) ?? null;

  return (
    <div className="space-y-6">
      <header className="space-y-2 pb-2">
        <h1 className="text-display font-semibold tracking-tight">ferrisswheel</h1>
        <p className="text-body text-muted-foreground sm:text-lg">Lifestyle design exercises. Everything stays on your device.</p>
      </header>

      <Tool
        title="Fear-setting"
        blurb="Define your fears instead of your goals."
        action="New fear-setting"
        onStart={start}
        past={runRows}
        empty="None yet. Redo it every 3 months."
      />

      <Tool
        title="Dreamlining"
        blurb="Price your dreams and find your target monthly income."
        action="New dreamline"
        onStart={startDreamline}
        past={dreamRows}
        empty="None yet."
      />

      <Tool
        title="Journal"
        blurb={streak > 1 ? `Five minutes, morning and night. ${streak} days in a row.` : "Five minutes, morning and night."}
        action="Today's page"
        onStart={() => router.push(`/journal/${journal.today()}`)}
        past={journalRows}
        empty="None yet."
      />

      <Tool
        title="80/20 audit"
        blurb="Find the few things that bring most of the good, and most of the trouble."
        action="New audit"
        onStart={startAudit}
        past={auditRows}
        empty="None yet. Redo it monthly."
      />

      <Tool
        title="Self-interview"
        blurb="Answer the eleven questions every mentor got, about yourself."
        action="New interview"
        onStart={startInterview}
        past={interviewRows}
        empty="None yet. Redo it every year and compare."
      />
    </div>
  );
}
