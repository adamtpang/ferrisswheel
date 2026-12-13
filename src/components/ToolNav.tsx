"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { TOOLS, toolForPath } from "@/lib/tools";

const ITEMS = [{ href: "/", label: "Overview" }, ...TOOLS.map((t) => ({ href: t.href, label: t.nav }))];

// A floating glass capsule of pills, one per tool. The active pill is a single blue shape that
// slides between tools, always starting from where it is on screen, so a quick second tap
// redirects it mid-flight. Scrolls sideways on small screens, with soft edges instead of a cut.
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
  const active = path === null ? -1 : path === "/" ? 0 : TOOLS.indexOf(toolForPath(path)!) + 1;
  const scroller = useRef<HTMLDivElement>(null);
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);
  const [animate, setAnimate] = useState(false);
  const [edges, setEdges] = useState({ left: false, right: false });

  useLayoutEffect(() => {
    const measure = () => {
      // Measure the list item, whose offset is relative to the row (the link's is relative to its item).
      const el = links.current[active]?.parentElement;
      setPill(el ? { x: el.offsetLeft, w: el.offsetWidth } : null);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (scroller.current) ro.observe(scroller.current);
    return () => ro.disconnect();
  }, [active]);

  // Turn the slide on only after the first placement, so the page never loads mid-animation.
  useEffect(() => {
    if (pill && !animate) requestAnimationFrame(() => setAnimate(true));
  }, [pill, animate]);

  // Keep the active pill in view on narrow screens.
  useEffect(() => {
    const box = scroller.current;
    const el = links.current[active]?.parentElement;
    if (!box || !el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.scrollTo({ left: el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2, behavior: animate && !reduce ? "smooth" : "auto" });
  }, [active, animate]);

  const onScroll = () => {
    const box = scroller.current;
    if (!box) return;
    const left = box.scrollLeft > 2;
    const right = box.scrollLeft + box.clientWidth < box.scrollWidth - 2;
    setEdges((e) => (e.left === left && e.right === right ? e : { left, right }));
  };
  useEffect(onScroll, [pill]);

  const fade = `linear-gradient(to right, ${edges.left ? "transparent, black 24px" : "black"}, ${edges.right ? "black calc(100% - 24px), transparent" : "black"})`;

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:pt-4">
      <nav aria-label="Tools" className="glass mx-auto w-fit max-w-full rounded-full p-1">
        <div ref={scroller} onScroll={onScroll} className="no-scrollbar overflow-x-auto rounded-full" style={{ maskImage: fade, WebkitMaskImage: fade }}>
          <ul className="relative flex">
            {pill && (
              <li
                aria-hidden
                className={`pointer-events-none absolute inset-y-0 left-0 rounded-full bg-primary shadow-[0_2px_8px_-2px_rgb(0_113_192/0.5)] motion-reduce:transition-none ${
                  animate ? "transition-[transform,width] duration-[380ms] ease-[cubic-bezier(0.32,0.72,0,1)]" : ""
                }`}
                style={{ width: pill.w, transform: `translateX(${pill.x}px)` }}
              />
            )}
            {ITEMS.map((item, i) => {
              const on = i === active;
              return (
                <li key={item.href} className="relative z-10">
                  <Link
                    ref={(el) => {
                      links.current[i] = el;
                    }}
                    href={item.href}
                    aria-current={on ? "page" : undefined}
                    className={`block whitespace-nowrap rounded-full px-4 py-2.5 text-meta font-semibold tracking-[0.005em] transition-[color,transform] duration-200 active:scale-[0.96] motion-reduce:transition-none ${
                      on ? `text-primary-foreground ${pill ? "" : "bg-primary"}` : "text-ink-2 hover:text-ink-1"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>
    </header>
  );
}
