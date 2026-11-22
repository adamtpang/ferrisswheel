# fearset: build handoff

Goal: a simple web tool that walks Adam (and anyone) through Tim Ferriss's fear-setting exercise, saves every run, and makes it easy to repeat once a quarter. Deploy to **fearset.vercel.app**.

Source: Tim Ferriss, "Why you should define your fears instead of your goals" (TED, 2017), https://www.youtube.com/watch?v=5J6jAC6XxAI. Fear-setting is built on Seneca's *premeditatio malorum*.

## The exercise (must match the talk)

**Page 1: "What if I...?"** The user types the thing they fear or keep putting off. Then three columns, 10 to 20 rows suggested:
- **Define:** the worst things that could happen if they do it.
- **Prevent:** what they could do to prevent each one, or make it a bit less likely.
- **Repair:** if it happens anyway, what could fix the damage a little, or who could they ask for help.
- Prompt shown on this page: "Has anyone else in history, less smart or less driven, figured this out?"

**Page 2: Benefits of an attempt or partial success.** Confidence, skills, emotional or financial gains. What would a base hit get you? Suggest spending 10 to 15 minutes.

**Page 3: The cost of inaction.** If I avoid this and decisions like it, what does my life look like in **6 months, 12 months and 3 years**? Cover emotional, financial and physical costs. Mark this page "don't skip this one".

**Result:** two 1–10 sliders. One for the impact of the worst case (and how temporary or reversible it is), one for the impact of the upside. Show both side by side, like "risking 1–3 of temporary pain for an 8–10 of upside". Then one line: "What's the smallest first step, and when?"

## v1 scope
- Next.js (App Router) + Tailwind + shadcn/ui, TypeScript. Clean, calm, mobile-first, because Adam will use it on his phone.
- One run = the full exercise. Autosave as the user types.
- **Storage v1: localStorage only.** No accounts and no backend. Fear-setting content is deeply personal and must never leave the device in v1.
- History list of past runs (title, date, the two scores). Open a run to re-read or edit it.
- "Revisit in 3 months" date shown on each run.
- Export a run as Markdown (copy and download).
- Keyboard-friendly row entry: Enter adds a row. The Define, Prevent and Repair cells for each fear sit side by side on desktop and stack on mobile.
- Footer credit and link to the TED talk. No claim of affiliation with Tim Ferriss.

## Out of scope for v1
Accounts, sync, AI suggestions, sharing, analytics that capture any content. Later ideas are in IDEAS.md.

## Done means
- Deployed at fearset.vercel.app, and `npm run build` passes.
- On a phone-sized viewport, a full run can be done start to finish, and it's still there after refresh.
- Export produces readable Markdown with all three pages and the scores.
- No network requests carry user content (check in devtools).

## Notes for the builder
- Adam's style: minimal text, minimal clicks, no em dashes in UI copy.
- Don't add any private data about Adam to the repo.
