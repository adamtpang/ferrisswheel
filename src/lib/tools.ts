// The tools, grouped by when you reach for them. One list feeds the nav bar, the overview and
// each tool's page; tools are listed in group order.
export type GroupKey = "daily" | "stuck" | "plan";

export const GROUPS: { key: GroupKey; label: string; blurb: string }[] = [
  { key: "daily", label: "Daily", blurb: "A few minutes, every day." },
  { key: "stuck", label: "When stuck", blurb: "For a fear, a request, or a day that is too much." },
  { key: "plan", label: "Planning", blurb: "Step back and design the next stretch." },
];

export type ToolKey = "fear" | "dream" | "audit" | "focus" | "filter" | "reset" | "trip" | "challenge" | "skill" | "journal" | "jar" | "interview";

export const TOOLS: {
  key: ToolKey;
  group: GroupKey;
  href: string;
  /** Short name for the nav pill. */
  nav: string;
  title: string;
  blurb: string;
  /** Label for the link from an editor back to this tool's page. */
  back: string;
  /** How often to come back. */
  when: string;
  /** Other routes that belong to this tool (its editor). */
  also: string[];
}[] = [
  { key: "focus", group: "daily", href: "/focus", nav: "One thing", title: "Today's one thing", blurb: "Pick what would make today a success, then give it one focused block.", back: "All plans", when: "Daily", also: [] },
  { key: "journal", group: "daily", href: "/journal", nav: "Journal", title: "Journal", blurb: "Five minutes, morning and night.", back: "All days", when: "Daily", also: [] },
  { key: "jar", group: "daily", href: "/jar", nav: "Jar", title: "Good things jar", blurb: "Drop in a note when something good happens. Pull one out on a bad day.", back: "Good things jar", when: "Whenever something good happens", also: [] },
  { key: "fear", group: "stuck", href: "/fear-setting", nav: "Fear-setting", title: "Fear-setting", blurb: "Define your fears instead of your goals.", back: "All fear-settings", when: "Every 3 months", also: ["/run"] },
  { key: "filter", group: "stuck", href: "/filter", nav: "Yes / no", title: "Yes / no filter", blurb: "Run a request through five quick tests before you agree to it.", back: "All requests", when: "Whenever asked", also: [] },
  { key: "reset", group: "stuck", href: "/reset", nav: "Reset", title: "Overwhelm reset", blurb: "When it is all too much: body first, empty your head, sort it, pick one thing.", back: "All resets", when: "When it is too much", also: [] },
  { key: "dream", group: "plan", href: "/dreamline", nav: "Dreamline", title: "Dreamlining", blurb: "Price your dreams and find your target monthly income.", back: "All dreamlines", when: "Every 6 or 12 months", also: [] },
  { key: "audit", group: "plan", href: "/audit", nav: "80/20", title: "80/20 audit", blurb: "Find the few things that bring most of the good, and most of the trouble.", back: "All audits", when: "Monthly", also: [] },
  { key: "trip", group: "plan", href: "/trip", nav: "Mini-retirement", title: "Mini-retirement", blurb: "Price a few months living abroad against staying home, then count down to going.", back: "All mini-retirements", when: "Once or twice a year", also: [] },
  { key: "challenge", group: "plan", href: "/challenge", nav: "Challenges", title: "Comfort challenges", blurb: "Eight small real-world dares, one at a time. Log each try and watch the nerves drop.", back: "All challenge runs", when: "About six weeks", also: [] },
  { key: "skill", group: "plan", href: "/skill", nav: "Skills", title: "Skill planner", blurb: "Break a new skill into pieces, practice the few that matter, and plan eight checkpoints.", back: "All skill plans", when: "Per new skill", also: [] },
  { key: "interview", group: "plan", href: "/interview", nav: "Interview", title: "Self-interview", blurb: "Answer the eleven questions every mentor got, about yourself.", back: "All interviews", when: "Yearly", also: [] },
];

export const tool = (key: ToolKey) => TOOLS.find((t) => t.key === key)!;
export const toolsIn = (group: GroupKey) => TOOLS.filter((t) => t.group === group);

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);
export const toolForPath = (path: string) => TOOLS.find((t) => [t.href, ...t.also].some((b) => under(path, b))) ?? null;
