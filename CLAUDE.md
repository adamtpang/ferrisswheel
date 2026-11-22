@AGENTS.md

# CLAUDE.md - fearset

Fear-setting tool (Tim Ferriss's exercise). Spec: HANDOFF.md. v1 built 2026-11-21.

- Template: official `create-next-app` (Next.js 16, App Router, TypeScript, Tailwind v4, ESLint, src dir),
  https://github.com/vercel/next.js/tree/canary/packages/create-next-app, then `shadcn init --defaults`
  (base-nova, Base UI primitives) with button, input, textarea, slider and label.
- Storage: localStorage key `fearset-runs-v1` only (`src/lib/runs.ts`). No backend, no accounts, no analytics.
  Fear-setting content must never leave the device. Do not add PostHog or any tracker without Adam's say-so.
- Pages: `/` (history and new run), `/run/[id]` (the four steps in `RunEditor.tsx`, behind Suspense).
- Checks before pushing to main: `npm run lint`, `npm run build`.
- Deploy: Vercel project `fearset`, production builds from `main` only. No preview builds.
- UI copy: minimal text, no em dashes.
