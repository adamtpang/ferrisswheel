"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { GROUPS, toolForPath, toolsIn, type GroupKey } from "@/lib/tools";

// A floating glass capsule: Overview plus one pill per group. A single blue shape slides between
// them, always from where it is on screen, so a quick second tap redirects it mid-flight. The open
// group's tools sit in a smaller capsule underneath, with the current tool on a white chip.
export default function ToolNav() {
  // Reading the URL needs Suspense on dynamic routes; the fallback is the same bar with nothing selected.
  return (
    <Suspense fallback={<Bar path={null} />}>
      <LiveBar />
    </Suspense>
  );
}

function LiveBar() {
  return <Bar path={usePathname()} />;
}

function Bar({ path }: { path: string | null }) {
  const here = path ? toolForPath(path) : null;
  const home = here?.group ?? null;
  // Which group's tools are showing. Follows the page, until a group pill is tapped.
  const [picked, setPicked] = useState<{ path: string | null; group: GroupKey | null } | null>(null);
  const open = picked && picked.path === path ? picked.group : home;

  // Index into the top row: 0 is Overview, then the groups.
  const active = path === null ? -1 : open ? GROUPS.findIndex((g) => g.key === open) + 1 : path === "/" ? 0 : -1;
  const top = useRef<(HTMLElement | null)[]>([]);
  const row = useRef<HTMLUListElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);
  const [animate, setAnimate] = useState(false);

  useLayoutEffect(() => {
    const measure = () => {
      // Measure the list item, whose offset is relative to the row.
      const el = top.current[active]?.parentElement;
      setPill(el ? { x: el.offsetLeft, w: el.offsetWidth } : null);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (row.current) ro.observe(row.current);
    return () => ro.disconnect();
  }, [active]);

  // Turn the slide on only after the first placement, so the page never loads mid-animation.
  useEffect(() => {
    if (pill && !animate) requestAnimationFrame(() => setAnimate(true));
  }, [pill, animate]);

  const pick = (g: GroupKey) => setPicked({ path, group: open === g && g !== home ? home : g });

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:pt-4">
      <nav aria-label="Tools" className="mx-auto flex w-fit max-w-full flex-col items-center gap-2">
        <Capsule focus={active}>
          <ul ref={row} className="relative flex">
            {pill && (
              <li
                aria-hidden
                className={`pointer-events-none absolute inset-y-0 left-0 rounded-full bg-primary shadow-[0_2px_8px_-2px_rgb(0_113_192/0.5)] motion-reduce:transition-none ${
                  animate ? "transition-[transform,width] duration-[380ms] ease-[cubic-bezier(0.32,0.72,0,1)]" : ""
                }`}
                style={{ width: pill.w, transform: `translateX(${pill.x}px)` }}
              />
            )}
            <li className="relative z-10">
              <Link
                ref={(el) => {
                  top.current[0] = el;
                }}
                href="/"
                onClick={() => setPicked(null)}
                aria-current={path === "/" ? "page" : undefined}
                className={`${PILL} ${active === 0 ? ON : OFF}`}
              >
                Overview
              </Link>
            </li>
            {GROUPS.map((g, i) => (
              <li key={g.key} className="relative z-10">
                <button
                  ref={(el) => {
                    top.current[i + 1] = el;
                  }}
                  type="button"
                  onClick={() => pick(g.key)}
                  aria-expanded={open === g.key}
                  aria-controls="tool-row"
                  className={`${PILL} ${active === i + 1 ? ON : OFF}`}
                >
                  {g.label}
                </button>
              </li>
            ))}
          </ul>
        </Capsule>

        {open && (
          <Capsule small key={open} focus={here?.key}>
            <ul id="tool-row" className="flex animate-in fade-in-0 slide-in-from-top-1 duration-200 motion-reduce:animate-none">
              {toolsIn(open).map((t) => {
                const on = here?.key === t.key;
                return (
                  <li key={t.key}>
                    <Link
                      href={t.href}
                      aria-current={on ? "page" : undefined}
                      className={`block whitespace-nowrap rounded-full px-3.5 py-2 text-meta font-semibold transition-[color,background-color,transform] duration-200 active:scale-[0.96] motion-reduce:transition-none ${
                        on ? "bg-card text-primary shadow-[0_1px_4px_rgb(0_21_35/0.14)]" : "text-ink-2 hover:text-ink-1"
                      }`}
                    >
                      {t.nav}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Capsule>
        )}
      </nav>
    </header>
  );
}

const PILL =
  "block whitespace-nowrap rounded-full px-2.5 py-2.5 text-meta font-semibold tracking-[0.005em] min-[400px]:px-4 transition-[color,transform] duration-200 active:scale-[0.96] motion-reduce:transition-none";
const ON = "text-primary-foreground";
const OFF = "text-ink-2 hover:text-ink-1";

// A glass capsule that scrolls sideways when it is wider than the screen, with soft edges instead of a cut.
// Keeps the current item in view.
function Capsule({ children, small, focus }: { children: ReactNode; small?: boolean; focus: unknown }) {
  const box = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const onScroll = () => {
    const b = box.current;
    if (!b) return;
    const left = b.scrollLeft > 2;
    const right = b.scrollLeft + b.clientWidth < b.scrollWidth - 2;
    setEdges((e) => (e.left === left && e.right === right ? e : { left, right }));
  };

  useEffect(() => {
    const b = box.current;
    const el = b?.querySelector<HTMLElement>('[aria-current="page"], [aria-expanded="true"]')?.parentElement;
    if (b && el) b.scrollTo({ left: el.offsetLeft - (b.clientWidth - el.offsetWidth) / 2 });
  }, [focus]);

  useEffect(() => {
    const b = box.current;
    if (!b) return;
    onScroll();
    const ro = new ResizeObserver(onScroll);
    ro.observe(b);
    return () => ro.disconnect();
  }, []);

  const fade = `linear-gradient(to right, ${edges.left ? "transparent, black 24px" : "black"}, ${edges.right ? "black calc(100% - 24px), transparent" : "black"})`;

  return (
    <div className={`glass w-fit max-w-full rounded-full ${small ? "p-0.5" : "p-1"}`}>
      <div ref={box} onScroll={onScroll} className="no-scrollbar overflow-x-auto rounded-full" style={{ maskImage: fade, WebkitMaskImage: fade }}>
        {children}
      </div>
    </div>
  );
}
