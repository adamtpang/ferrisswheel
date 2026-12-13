// The tools, in nav order. One list feeds the nav bar, the overview and each tool's page.
export type ToolKey = "fear" | "dream" | "audit" | "focus" | "filter" | "reset" | "trip" | "challenge" | "journal" | "interview";

export const TOOLS: {
  key: ToolKey;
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
  { key: "fear", href: "/fear-setting", nav: "Fear-setting", title: "Fear-setting", blurb: "Define your fears instead of your goals.", back: "All fear-settings", when: "Every 3 months", also: ["/run"] },
  { key: "dream", href: "/dreamline", nav: "Dreamline", title: "Dreamlining", blurb: "Price your dreams and find your target monthly income.", back: "All dreamlines", when: "Every 6 or 12 months", also: [] },
  { key: "audit", href: "/audit", nav: "80/20", title: "80/20 audit", blurb: "Find the few things that bring most of the good, and most of the trouble.", back: "All audits", when: "Monthly", also: [] },
  { key: "focus", href: "/focus", nav: "One thing", title: "Today's one thing", blurb: "Pick what would make today a success, then give it one focused block.", back: "All plans", when: "Daily", also: [] },
  { key: "filter", href: "/filter", nav: "Yes / no", title: "Yes / no filter", blurb: "Run a request through five quick tests before you agree to it.", back: "All requests", when: "Whenever asked", also: [] },
  { key: "reset", href: "/reset", nav: "Reset", title: "Overwhelm reset", blurb: "When it is all too much: body first, empty your head, sort it, pick one thing.", back: "All resets", when: "When it is too much", also: [] },
  { key: "trip", href: "/trip", nav: "Mini-retirement", title: "Mini-retirement", blurb: "Price a few months living abroad against staying home, then count down to going.", back: "All mini-retirements", when: "Once or twice a year", also: [] },
  { key: "challenge", href: "/challenge", nav: "Challenges", title: "Comfort challenges", blurb: "Eight small real-world dares, one at a time. Log each try and watch the nerves drop.", back: "All challenge runs", when: "About six weeks", also: [] },
  { key: "journal", href: "/journal", nav: "Journal", title: "Journal", blurb: "Five minutes, morning and night.", back: "All days", when: "Daily", also: [] },
  { key: "interview", href: "/interview", nav: "Interview", title: "Self-interview", blurb: "Answer the eleven questions every mentor got, about yourself.", back: "All interviews", when: "Yearly", also: [] },
];

export const tool = (key: ToolKey) => TOOLS.find((t) => t.key === key)!;

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);
export const toolForPath = (path: string) => TOOLS.find((t) => [t.href, ...t.also].some((b) => under(path, b))) ?? null;
