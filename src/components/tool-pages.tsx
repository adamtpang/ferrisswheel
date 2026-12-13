"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useSyncExternalStore, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import * as audits from "@/lib/audits";
import * as challenges from "@/lib/challenges";
import * as dreams from "@/lib/dreamlines";
import * as filters from "@/lib/filters";
import * as focus from "@/lib/focus";
import * as interviews from "@/lib/interviews";
import * as jar from "@/lib/jar";
import * as journal from "@/lib/journal";
import * as resets from "@/lib/resets";
import * as runs from "@/lib/runs";
import * as skills from "@/lib/skills";
import * as trips from "@/lib/trips";
import { tool, type ToolKey } from "@/lib/tools";

type Row = { id: string; href: string; title: string; meta: string; figure: ReactNode; figureLabel: string };
const { fmtMonth, fmtShort } = runs;

// Each store is localStorage behind useSyncExternalStore; null means "not read yet" (server render).
export function useRuns() {
  const raw = useSyncExternalStore(runs.subscribe, runs.snapshot, runs.serverSnapshot);
  return useMemo(() => (raw === null ? null : runs.parseRuns(raw)), [raw]);
}
export function useDreamlines() {
  const raw = useSyncExternalStore(dreams.subscribe, dreams.snapshot, dreams.serverSnapshot);
  return useMemo(() => (raw === null ? null : dreams.parseDreamlines(raw)), [raw]);
}
export function useAudits() {
  const raw = useSyncExternalStore(audits.subscribe, audits.snapshot, audits.serverSnapshot);
  return useMemo(() => (raw === null ? null : audits.parseAudits(raw)), [raw]);
}
export function usePlans() {
  const raw = useSyncExternalStore(focus.subscribe, focus.snapshot, focus.serverSnapshot);
  return useMemo(() => (raw === null ? null : focus.parsePlans(raw)), [raw]);
}
export function useRequests() {
  const raw = useSyncExternalStore(filters.subscribe, filters.snapshot, filters.serverSnapshot);
  return useMemo(() => (raw === null ? null : filters.parseRequests(raw)), [raw]);
}
export function useResets() {
  const raw = useSyncExternalStore(resets.subscribe, resets.snapshot, resets.serverSnapshot);
  return useMemo(() => (raw === null ? null : resets.parseResets(raw)), [raw]);
}
export function useTrips() {
  const raw = useSyncExternalStore(trips.subscribe, trips.snapshot, trips.serverSnapshot);
  return useMemo(() => (raw === null ? null : trips.parseTrips(raw)), [raw]);
}
export function useSkills() {
  const raw = useSyncExternalStore(skills.subscribe, skills.snapshot, skills.serverSnapshot);
  return useMemo(() => (raw === null ? null : skills.parsePlans(raw)), [raw]);
}
export function useCourses() {
  const raw = useSyncExternalStore(challenges.subscribe, challenges.snapshot, challenges.serverSnapshot);
  return useMemo(() => (raw === null ? null : challenges.parseCourses(raw)), [raw]);
}
export function useJournal() {
  const raw = useSyncExternalStore(journal.subscribe, journal.snapshot, journal.serverSnapshot);
  return useMemo(() => (raw === null ? null : journal.parseEntries(raw)), [raw]);
}
export function useJar() {
  const raw = useSyncExternalStore(jar.subscribe, jar.snapshot, jar.serverSnapshot);
  return useMemo(() => (raw === null ? null : jar.parseNotes(raw)), [raw]);
}
export function useInterviews() {
  const raw = useSyncExternalStore(interviews.subscribe, interviews.snapshot, interviews.serverSnapshot);
  return useMemo(() => (raw === null ? null : interviews.parseInterviews(raw)), [raw]);
}

function ToolPage(props: { k: ToolKey; blurb?: string; action: string; onStart: () => void; rows: Row[] | null; empty: string }) {
  const t = tool(props.k);
  return (
    <div className="space-y-8">
      <header className="space-y-4">
        <div className="space-y-2">
          <p className="text-caption font-bold uppercase tracking-label text-muted-foreground">{t.when}</p>
          <h1 className="text-display font-semibold tracking-tight">{t.title}</h1>
          <p className="text-lead text-muted-foreground">{props.blurb ?? t.blurb}</p>
        </div>
        <Button size="lg" className="w-full sm:w-auto" onClick={props.onStart}>
          {props.action}
        </Button>
      </header>

      {props.rows !== null && (
        <section className="space-y-3" aria-label="Saved on this device">
          <h2 className="text-caption font-bold uppercase tracking-label">Saved on this device</h2>
          {props.rows.length === 0 ? (
            <p className="rounded-lg bg-card px-5 py-4 text-meta text-muted-foreground">{props.empty}</p>
          ) : (
            <ul className="divide-y divide-border rounded-lg bg-card">
              {props.rows.map((r) => (
                <li key={r.id}>
                  <Link href={r.href} className="flex items-center gap-4 px-5 py-3 first:rounded-t-lg last:rounded-b-lg hover:bg-secondary">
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
      )}
    </div>
  );
}

const of = (a: ReactNode, b: ReactNode) => (
  <>
    {a} <span className="text-muted-foreground">of</span> {b}
  </>
);

export function FearSettingPage() {
  const router = useRouter();
  const list = useRuns();
  const rows =
    list?.map((r) => ({
      id: r.id,
      href: `/run/${r.id}`,
      title: `What if I ${r.title.trim() || "..."}?`,
      meta: `${fmtShort(r.createdAt)} · revisit ${fmtMonth(runs.revisitDate(r))}`,
      figure: (
        <>
          {r.worst} <span className="text-muted-foreground">vs</span> {r.upside}
        </>
      ),
      figureLabel: "pain vs upside",
    })) ?? null;
  const start = () => {
    const run = runs.newRun();
    runs.saveRun(run);
    router.push(`/run/${run.id}`);
  };
  return <ToolPage k="fear" action="New fear-setting" onStart={start} rows={rows} empty="None yet. Redo it every 3 months." />;
}

export function DreamlinePage() {
  const router = useRouter();
  const list = useDreamlines();
  const rows =
    list?.map((d) => {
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
  const start = () => {
    const dl = dreams.newDreamline();
    dreams.saveDreamline(dl);
    router.push(`/dreamline/${dl.id}`);
  };
  return <ToolPage k="dream" action="New dreamline" onStart={start} rows={rows} empty="None yet." />;
}

export function AuditPage() {
  const router = useRouter();
  const list = useAudits();
  const rows =
    list?.map((a) => {
      const top = audits.pareto(a, "good");
      return {
        id: a.id,
        href: `/audit/${a.id}`,
        title: a.area.trim() || "80/20 audit",
        meta: `${fmtShort(a.createdAt)} · redo ${fmtMonth(audits.revisitDate(a))}`,
        figure: top.top.length ? of(top.top.length, top.scored) : "-",
        figureLabel: "bring 80%",
      };
    }) ?? null;
  const start = () => {
    const a = audits.newAudit();
    audits.saveAudit(a);
    router.push(`/audit/${a.id}`);
  };
  return <ToolPage k="audit" action="New audit" onStart={start} rows={rows} empty="None yet. Redo it monthly." />;
}

export function FocusPage() {
  const router = useRouter();
  const list = usePlans();
  const rows =
    list?.slice(0, 14).map((p) => {
      const one = focus.theOne(p);
      const ps = focus.picked(p);
      const day = focus.parseDay(p.date)!;
      return {
        id: p.date,
        href: `/focus/${p.date}`,
        title: one?.task.text.trim() || "Nothing picked",
        meta: `${day.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}${p.blocks ? ` · ${p.blocks} block${p.blocks > 1 ? "s" : ""}` : ""}`,
        figure: ps.length ? `${ps.filter((x) => x.task.done).length}/${ps.length}` : "-",
        figureLabel: "done",
      };
    }) ?? null;
  return <ToolPage k="focus" action="Plan today" onStart={() => router.push(`/focus/${focus.today()}`)} rows={rows} empty="None yet." />;
}

export function FilterPage() {
  const router = useRouter();
  const list = useRequests();
  const no = list ? filters.declined(list).length : 0;
  const rows =
    list?.map((r) => {
      const v = filters.verdict(r);
      return {
        id: r.id,
        href: `/filter/${r.id}`,
        title: r.what.trim() || "Untitled request",
        meta: `${fmtShort(r.createdAt)}${r.who.trim() ? ` · ${r.who.trim()}` : ""}`,
        figure: r.decision ? (r.decision === "yes" ? "Yes" : "No") : v ? filters.VERDICTS[v].title : `${filters.answered(r)}/5`,
        figureLabel: r.decision ? "decided" : v ? "verdict" : "tests",
      };
    }) ?? null;
  const start = () => {
    const r = filters.newRequest();
    filters.saveRequest(r);
    router.push(`/filter/${r.id}`);
  };
  const blurb = no > 0 ? `${tool("filter").blurb} ${no} declined so far.` : undefined;
  return <ToolPage k="filter" blurb={blurb} action="New request" onStart={start} rows={rows} empty="None yet. Run the next request you get through it." />;
}

export function ResetPage() {
  const router = useRouter();
  const list = useResets();
  const rows =
    list?.map((r) => ({
      id: r.id,
      href: `/reset/${r.id}`,
      title: r.focus.trim() || "No next step written",
      meta: `${fmtShort(r.createdAt)} · ${resets.named(r).length} on your mind`,
      figure: resets.letGo(r).length,
      figureLabel: "let go",
    })) ?? null;
  const start = () => {
    const r = resets.newReset();
    resets.saveReset(r);
    router.push(`/reset/${r.id}`);
  };
  return <ToolPage k="reset" action="Start a reset" onStart={start} rows={rows} empty="None yet. Come here when it is all too much." />;
}

export function TripPage() {
  const router = useRouter();
  const list = useTrips();
  const rows =
    list?.map((t) => ({
      id: t.id,
      href: `/trip/${t.id}`,
      title: `${t.place.trim() || "Somewhere"}, ${t.months} month${t.months > 1 ? "s" : ""}`,
      meta: `${t.start ? `Leaving ${t.start}` : fmtShort(t.createdAt)} · ${trips.doneCount(t)} of ${trips.taskCount(t)} ready`,
      figure: trips.money(trips.totals(t).away),
      figureLabel: "all in",
    })) ?? null;
  const start = () => {
    const t = trips.newTrip();
    trips.saveTrip(t);
    router.push(`/trip/${t.id}`);
  };
  return <ToolPage k="trip" action="New plan" onStart={start} rows={rows} empty="None yet." />;
}

export function ChallengePage() {
  const router = useRouter();
  const list = useCourses();
  const rows =
    list?.map((c) => {
      const i = challenges.current(c);
      return {
        id: c.id,
        href: `/challenge/${c.id}`,
        title: i < challenges.CHALLENGES.length ? `Now: ${challenges.CHALLENGES[i].title}` : "All through",
        meta: `Started ${fmtShort(c.createdAt)} · ${challenges.tryCount(c)} tries`,
        figure: of(challenges.doneCount(c), challenges.CHALLENGES.length),
        figureLabel: "done",
      };
    }) ?? null;
  const start = () => {
    const c = challenges.newCourse();
    challenges.saveCourse(c);
    router.push(`/challenge/${c.id}`);
  };
  return <ToolPage k="challenge" action="Start the challenges" onStart={start} rows={rows} empty="None yet." />;
}

export function JournalPage() {
  const router = useRouter();
  const list = useJournal();
  const streak = list ? journal.streak(list) : 0;
  const rows =
    list?.slice(0, 14).map((e) => {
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
    <ToolPage
      k="journal"
      blurb={streak > 1 ? `Five minutes, morning and night. ${streak} days in a row.` : undefined}
      action="Today's page"
      onStart={() => router.push(`/journal/${journal.today()}`)}
      rows={rows}
      empty="None yet."
    />
  );
}

export function InterviewPage() {
  const router = useRouter();
  const list = useInterviews();
  const rows =
    list?.map((iv) => ({
      id: iv.id,
      href: `/interview/${iv.id}`,
      title: `${new Date(iv.createdAt).getFullYear()} self-interview`,
      meta: `${fmtShort(iv.createdAt)} · redo ${fmtMonth(interviews.revisitDate(iv))}`,
      figure: of(interviews.answered(iv), interviews.QUESTIONS.length),
      figureLabel: "answered",
    })) ?? null;
  const start = () => {
    const iv = interviews.newInterview();
    interviews.saveInterview(iv);
    router.push(`/interview/${iv.id}`);
  };
  return <ToolPage k="interview" action="New interview" onStart={start} rows={rows} empty="None yet. Redo it every year and compare." />;
}

export function SkillPage() {
  const router = useRouter();
  const list = useSkills();
  const rows =
    list?.map((p) => ({
      id: p.id,
      href: `/skill/${p.id}`,
      title: p.skill.trim() || "A new skill",
      meta: `From ${p.start} · ${p.weeks} weeks`,
      figure: of(skills.reachedCount(p), skills.CHECKPOINTS),
      figureLabel: "checkpoints",
    })) ?? null;
  const start = () => {
    const p = skills.newPlan();
    skills.savePlan(p);
    router.push(`/skill/${p.id}`);
  };
  return <ToolPage k="skill" action="New skill plan" onStart={start} rows={rows} empty="None yet." />;
}
