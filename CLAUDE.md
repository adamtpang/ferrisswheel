@AGENTS.md

# CLAUDE.md - ferrisswheel

A suite of lifestyle design tools from Tim Ferriss's exercises (formerly fearset, renamed 2026-12-12).
Tool 1: fear-setting (spec: HANDOFF.md, v1 built 2026-11-21). Tool 2: dreamlining with target monthly
income (4HWW, Definition step), built 2026-12-12 at `/dreamline/[id]`, storage `ferrisswheel-dreamlines-v1`
(`src/lib/dreamlines.ts`). Tool 3: 80/20 audit (4HWW Pareto chapter), built 2026-12-12 at `/audit/[id]`,
storage `ferrisswheel-audits-v1` (`src/lib/audits.ts`): list, 80/20 split of good and trouble, more/keep/cut, not-to-do list.
Tool 4: morning and evening journal (Tools of Titans), built 2026-12-12 at `/journal/[YYYY-MM-DD]`, one page
per day, storage `ferrisswheel-journal-v1` (`src/lib/journal.ts`), streak on home. Generic name only, never the
branded journal's name.
Tool 6: today's one thing (4HWW elimination: at most two key tasks, then one focused block), built 2026-12-12 at
`/focus/[YYYY-MM-DD]`, storage `ferrisswheel-focus-v1` (`src/lib/focus.ts`): List, Pick, Focus with a timer that
stores its end time, so it survives reloads. Reuses the journal's day helpers.
Tool 7: yes / no filter (Tribe of Mentors, several guests' tests, paraphrased), built 2026-12-12 at `/filter/[id]`,
storage `ferrisswheel-filters-v1` (`src/lib/filters.ts`): five yes/no tests, the gut test decides alone, verdict
Yes / Sleep on it / No, record the decision and how you'll say no (never sent), count of declined requests.
Tool 8: overwhelm reset (Tribe of Mentors' overwhelm answers combined, paraphrased), built 2026-12-12 at
`/reset/[id]`, storage `ferrisswheel-resets-v1` (`src/lib/resets.ts`): Body checks (first unmet one is the fix),
brain dump, sort each item Now / Later / Drop / Not mine, one next-hour sentence.
Tool 9: mini-retirement planner (4HWW), built 2026-12-12 at `/trip/[id]`, storage `ferrisswheel-trips-v1`
(`src/lib/trips.ts`): place, months, start month; costs there, still at home, one-off; total vs staying home;
runway = (savings - one-off) / (monthly away - income); countdown checklist; links to fear-setting and dreamlining.
Tool 10: comfort challenges (4HWW chapter-end challenges, rewritten as our own eight), built 2026-12-12 at
`/challenge/[id]`, storage `ferrisswheel-challenges-v1` (`src/lib/challenges.ts`): one at a time (later ones locked),
log tries with nerves before and after (0 to 10) and a note, done or skip, nerves first-to-latest per challenge.
Tool 11: skill planner (4-Hour Chef: break down, pick the few key pieces, order, stake, learning curve), built 2026-12-13
at `/skill/[id]`, storage `ferrisswheel-skills-v1` (`src/lib/skills.ts`): pieces with up to 3 starred as key, practice order,
a stake and who checks (never sent), eight checkpoints spread over the weeks, each on one key piece, the middle three marked as the dip.
Tool 12: good things jar (Tools of Titans, generic name only), built 2026-12-13 at `/jar` (one jar per device, no editor route),
storage `ferrisswheel-jar-v1` (`src/lib/jar.ts`): drop in a note, pull one out at random (never the same twice in a row),
see and remove notes, export. In the Daily group.
Tool 5: self-interview (Tribe of Mentors' 11 questions, paraphrased, never quoted), built 2026-12-12 at
`/interview/[id]`, storage `ferrisswheel-interviews-v1` (`src/lib/interviews.ts`), yearly, review compares with the
previous interview. Use the book's structure and math only, never its text: the repo is public. Never put Tim's name or branding in the UI beyond the footer credit.
Session name: `🎡 ferrisswheel`.

## Deployment record (2026-11-21)

- Live: https://ferrisswheel.vercel.app, and the old https://fearset.vercel.app still serves the same project.
  localStorage is per address, so runs saved on fearset.vercel.app do not appear on ferrisswheel. Do not
  redirect fearset.vercel.app until Adam has moved his runs (Download Markdown).
- GitHub: https://github.com/adamtpang/ferrisswheel (public, renamed by hand from fearset), branch `main`
- Vercel: project `ferrisswheel` (renamed from fearset 2026-12-12) in `adamtpangs-projects`, linked to the repo, framework Next.js, production branch `main`
- Git-triggered builds are off (Ignored Build Step `exit 0`), per the rule for vercel.app-only sites.
  Deploy by hand from this folder: `vercel deploy --prod --scope adamtpangs-projects`, only from a clean, pushed commit.
- No custom domain. Listed in `Aether/fleet.json` (tier 3, added 2026-11-21); no PostHog by design.
- Design: tim.blog-inspired system (DM Sans, warm paper, navy ink, blue pills). Direction and the
  line not to cross (no gold, no Tim branding): `docs/design/TIM_BLOG_DIRECTION.md`.

- Template: official `create-next-app` (Next.js 16, App Router, TypeScript, Tailwind v4, ESLint, src dir),
  https://github.com/vercel/next.js/tree/canary/packages/create-next-app, then `shadcn init --defaults`
  (base-nova, Base UI primitives) with button, input, textarea, slider and label.
- Storage: localStorage key `fearset-runs-v1` only (`src/lib/runs.ts`). No backend, no accounts, no analytics.
  Fear-setting content must never leave the device. Do not add PostHog or any tracker without Adam's say-so.
- Pages: `/` is the overview (what the site is, one card per tool). Each tool has its own page listing what is
  saved (`/fear-setting`, `/dreamline`, `/audit`, `/focus`, `/filter`, `/reset`, `/trip`, `/challenge`, `/skill`, `/journal`, `/jar`, `/interview`, all in `src/components/tool-pages.tsx`),
  and its editor (`/run/[id]`, `/dreamline/[id]`, `/audit/[id]`, `/focus/[date]`, `/filter/[id]`, `/reset/[id]`, `/trip/[id]`, `/challenge/[id]`, `/skill/[id]`, `/journal/[date]`, `/interview/[id]`).
  The glass pill nav bar (`src/components/ToolNav.tsx`, `.glass` in globals.css) is fed by `src/lib/tools.ts`;
  add a new tool there first, with its group. Tools are grouped (Daily, When stuck, Planning, `GROUPS`): the top row
  is Overview plus the groups, and the open group's tools show in a smaller row under it. The overview groups cards the same way. Editors sit behind Suspense, and so does the nav (it reads the URL).
- Checks before pushing to main: `npm run lint`, then `npm run test:e2e` (builds, then runs both tools end
  to end on phone and desktop in installed Microsoft Edge, including export, reload, delete, and a check
  that nothing typed leaves the device). Tests live in `e2e/`. After a deploy, check production with
  `E2E_BASE_URL=https://ferrisswheel.vercel.app npx playwright test`.
- Design tokens: `src/app/globals.css`, measured live from tim.blog's theme 2026-12-12; use token classes
  (`text-display`, `text-caption`, `text-sky`...), never raw hex or px. Icons: edit `src/app/icon.svg`,
  then `node scripts/make-icons.mjs`. Next tool candidates: `IDEAS.md`.
- Deploy: Vercel project `ferrisswheel`, production builds from `main` only. No preview builds.
- UI copy: minimal text, no em dashes.
