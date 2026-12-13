"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import * as dreams from "@/lib/dreamlines";
import { fmtDate, newRun, parseRuns, revisitDate, saveRun, serverSnapshot, snapshot, subscribe } from "@/lib/runs";

export default function Home() {
  const router = useRouter();
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const runs = useMemo(() => (raw === null ? null : parseRuns(raw)), [raw]);
  const rawDreams = useSyncExternalStore(dreams.subscribe, dreams.snapshot, dreams.serverSnapshot);
  const dreamlines = useMemo(() => (rawDreams === null ? null : dreams.parseDreamlines(rawDreams)), [rawDreams]);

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

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-[34px] leading-[1.1] font-semibold tracking-[-0.02em] sm:text-[42px]">ferrisswheel</h1>
        <p className="text-base leading-[1.6] text-muted-foreground sm:text-lg">Lifestyle design exercises. Everything stays on your device.</p>
      </header>

      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-[21px] leading-tight font-semibold sm:text-2xl">Fear-setting</h2>
          <p className="text-base leading-[1.6] text-muted-foreground sm:text-lg">Define your fears instead of your goals.</p>
        </div>
        <Button size="lg" className="w-full sm:w-auto" onClick={start}>
          New fear-setting
        </Button>
      </section>

      <section className="space-y-3">
        <h2 className="text-[13px] font-bold uppercase tracking-[0.1em]">Past runs</h2>
        {runs === null ? null : runs.length === 0 ? (
          <p className="text-[15px] leading-6 text-muted-foreground">None yet. Redo it every 3 months.</p>
        ) : (
          <ul className="divide-y divide-border rounded-lg bg-card">
            {runs.map((r) => (
              <li key={r.id}>
                <Link href={`/run/${r.id}`} className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-secondary rounded-lg">
                  <div className="min-w-0">
                    <p className="truncate font-medium">What if I {r.title.trim() || "..."}?</p>
                    <p className="text-[15px] leading-6 text-muted-foreground">
                      {fmtDate(r.createdAt)} · revisit {fmtDate(revisitDate(r))}
                    </p>
                  </div>
                  <p className="shrink-0 text-[21px] font-semibold tabular-nums" title="Worst case vs upside">
                    {r.worst} <span className="text-muted-foreground">vs</span> {r.upside}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4 border-t border-border pt-6">
        <div className="space-y-1">
          <h2 className="text-[21px] leading-tight font-semibold sm:text-2xl">Dreamlining</h2>
          <p className="text-base leading-[1.6] text-muted-foreground sm:text-lg">Price your dreams and find your target monthly income.</p>
        </div>
        <Button size="lg" className="w-full sm:w-auto" onClick={startDreamline}>
          New dreamline
        </Button>
      </section>

      <section className="space-y-3">
        <h2 className="text-[13px] font-bold uppercase tracking-[0.1em]">Past dreamlines</h2>
        {dreamlines === null ? null : dreamlines.length === 0 ? (
          <p className="text-[15px] leading-6 text-muted-foreground">None yet.</p>
        ) : (
          <ul className="divide-y divide-border rounded-lg bg-card">
            {dreamlines.map((d) => {
              const picked = dreams.starred(d).map((p) => p.dream.text.trim()).filter(Boolean);
              return (
                <li key={d.id}>
                  <Link href={`/dreamline/${d.id}`} className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-secondary rounded-lg">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{picked.length ? picked.join(", ") : `${d.months}-month dreamline`}</p>
                      <p className="text-[15px] leading-6 text-muted-foreground">
                        {fmtDate(d.createdAt)} · revisit {fmtDate(dreams.revisitDate(d))}
                      </p>
                    </div>
                    <p className="shrink-0 text-[21px] font-semibold tabular-nums" title="Target monthly income">
                      {dreams.money(dreams.totals(d).tmi)}
                      <span className="text-[15px] text-muted-foreground">/mo</span>
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
