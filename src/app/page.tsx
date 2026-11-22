"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { fmtDate, newRun, parseRuns, revisitDate, saveRun, serverSnapshot, snapshot, subscribe } from "@/lib/runs";

export default function Home() {
  const router = useRouter();
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const runs = useMemo(() => (raw === null ? null : parseRuns(raw)), [raw]);

  function start() {
    const run = newRun();
    saveRun(run);
    router.push(`/run/${run.id}`);
  }

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">fearset</h1>
        <p className="text-muted-foreground">Define your fears instead of your goals.</p>
      </header>

      <Button size="lg" className="w-full sm:w-auto h-12 px-6 text-base" onClick={start}>
        New fear-setting
      </Button>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">Past runs</h2>
        {runs === null ? null : runs.length === 0 ? (
          <p className="text-sm text-muted-foreground">None yet. Redo it every 3 months.</p>
        ) : (
          <ul className="divide-y rounded-xl border">
            {runs.map((r) => (
              <li key={r.id}>
                <Link href={`/run/${r.id}`} className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-muted/50">
                  <div className="min-w-0">
                    <p className="truncate font-medium">What if I {r.title.trim() || "..."}?</p>
                    <p className="text-xs text-muted-foreground">
                      {fmtDate(r.createdAt)} · revisit {fmtDate(revisitDate(r))}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm tabular-nums" title="Worst case vs upside">
                    {r.worst} <span className="text-muted-foreground">vs</span> {r.upside}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
