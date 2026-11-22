@AGENTS.md

# CLAUDE.md - fearset

Fear-setting tool (Tim Ferriss's exercise). Spec: HANDOFF.md. v1 built 2026-11-21.
Session name: `🦁 fearset`.

## Deployment record (2026-11-21)

- Live: https://fearset.vercel.app (verified 200, run saves and survives reload, no requests carry content)
- GitHub: https://github.com/adamtpang/fearset (public), branch `main`
- Vercel: project `fearset` in `adamtpangs-projects`, linked to the repo, framework Next.js, production branch `main`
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
- Pages: `/` (history and new run), `/run/[id]` (the four steps in `RunEditor.tsx`, behind Suspense).
- Checks before pushing to main: `npm run lint`, `npm run build`.
- Deploy: Vercel project `fearset`, production builds from `main` only. No preview builds.
- UI copy: minimal text, no em dashes.
