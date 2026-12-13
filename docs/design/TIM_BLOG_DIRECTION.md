# fearset: tim.blog design direction

Written 2026-11-21 by the shapeable.art session, at the Aether root session's request. This is direction only. No fearset code was changed.

## How this was measured

- **Live site:** `tim.blog` returned a "Confirm you are human" bot check to a headless browser. I did not try to get past it.
- **Computed styles:** measured with Playwright at 1440 x 900 and 390 x 844 on two Wayback Machine captures:
  - the 2026 capture of the homepage
  - the 2025 capture of `/2017/05/15/fear-setting/` (the article this app is built on)
- **Cross-check against live:** Firecrawl's branding read of the live homepage (page modified 2026-07-28) reports the same palette and font: DM Sans, #0071C0, #87CEFF, #F8C43B, #FBF9F9, #66737B. The archived captures are the current design.
- **Labels:** every value below is measured unless marked **derived**. OKLCH values and contrast ratios were computed from the measured hex.

## 1. tim.blog's measured tokens

### Font

- **Family:** DM Sans, the only text face. tim.blog self-hosts `DMSans-VariableFont_opsz,wght.woff2`.
- **Licence:** DM Sans is SIL Open Font License on Google Fonts, so no substitute is needed. Load it through `next/font/google`, not from tim.blog's file.
- **Weights:** body copy is **500**, not 400. This is the most distinctive thing about the type. Headings are 600 and uppercase labels are 700.

### Type scale

| Role | Desktop (1440) | Phone (390) | Weight | Tracking |
|---|---|---|---|---|
| Article h1 | 56 / 61.6px | 33.9 / 37.3px | 600 | -0.02em (-1.12px) |
| Section h2 | 56 or 42 / 1.1 | 25.4 to 33.9px | 600 | -0.02em |
| Card h3 | 32px | 21px | 600 | normal |
| Lead / promo | 22 / 30.8px | 18.3 / 25.6px | 600 | normal |
| Body | 18 / 28.8px (1.6) | 16.2 / 25.9px (1.6) | 500 | normal |
| Meta (date, comments) | 15 / 24px | 15 / 24px | 500 | normal |
| Byline label | 16 / 25.6px, uppercase | same | 700 | 0.1em (1.6px) |
| Small button | 13 / 20.8px | 13px | 500 | normal |
| Caption ("Listen on") | 12 / 12px | 12px | 500 | -0.03em |

Type is fluid between the two widths (body 18 to 16.16, h1 56 to 33.9).

### Colour

| Role | Hex | OKLCH | Contrast |
|---|---|---|---|
| Ink (text, headings) | #001523 | oklch(0.186 0.041 238.2) | 17.7 on paper |
| Paper (page) | #FBF9F9 | oklch(0.984 0.002 17.2) | |
| Card / input fill | #FFFFFF | oklch(1 0 0) | |
| Paper 2 (bands) | #F6F1F1 | oklch(0.962 0.005 17.3) | |
| Hairline (hr, dividers) | #EFE9E9 | oklch(0.939 0.006 17.3) | 1px |
| Blue (links, primary pill) | #0071C0 | oklch(0.538 0.149 249.2) | 4.86 on paper, 5.09 with white text |
| Sky (link underline, small pill) | #87CEFF | oklch(0.823 0.099 239.7) | 10.9 with ink text |
| Gold (marketing CTA) | #F8C43B | oklch(0.845 0.156 86.7) | 11.4 with ink text |
| Muted text | #66737B | oklch(0.547 0.020 234.8) | 4.65 on paper, 4.35 on paper 2 |
| Muted text, darker | #40505A | oklch(0.421 0.026 235.7) | 7.97 on paper |
| Byline "by" grey | #7E878E | oklch(0.618 0.015 241.1) | 3.49 on paper |
| Meta link underline | #D0D2D4 | oklch(0.863 0.004 247.9) | |

The palette is warm paper with cool navy ink: the neutrals lean pink-warm (hue 17), and the ink and greys lean blue (hue 235 to 240).

### Spacing, measure and radius

- **Layout widths:** article column `max-width: 800px` inside a 1200px container. The phone gutter is 24px (342px of content at 390).
- **Spacing:** base unit 4px.
- **Blockquote:** 48px left padding.
- **Dividers:** `hr` is 1px #EFE9E9.
- **Radius:**
  - every button is a full pill (9999px or 100px)
  - inputs are 24px on desktop and a full pill on phone
  - small UI and cards are 8px
  - there are no shadows anywhere

### Links

- Body links are blue #0071C0, with a 1px underline in sky #87CEFF at a 3px `text-underline-offset`.
- Meta links are #66737B, underlined in #D0D2D4.

### Buttons

- **Gold pill:** #F8C43B fill, ink text, 18px weight 600, padding 24 / 24 / 20, 62px tall on desktop and 60px on phone. It is the marketing CTA.
- **Blue pill:** #0071C0 fill, white text, 18px weight 500, padding 12 / 28.8 / 10, 48 to 51px tall.
- **Sky pill:** #87CEFF fill, ink text, 13px weight 500, 43px tall. It is the header newsletter button.
- The bottom padding is 2 to 4px less than the top on every button, which optically centres DM Sans caps.

### Inputs

- White fill, no border, sitting on paper.
- Text is #112337 at 18px weight 600.
- Padding is 24 / 24 / 20 on desktop and 12px on phone, with a pill radius and 64px height on phone.

## 2. Mapping onto fearset

### `src/app/layout.tsx`

```tsx
import { DM_Sans } from "next/font/google";

// Variable font: omit `weight` to get the full wght axis; opsz matches tim.blog's file.
const dmSans = DM_Sans({ variable: "--font-sans", subsets: ["latin"], axes: ["opsz"] });
```

- **Font class:** replace `geistSans.variable` with `dmSans.variable` on `<html>`.
- **Theme colour:** change `themeColor` from `#fafafa` to `#fbf9f9`.
- **Body weight:** add `font-medium` to `<body>`, so body text is weight 500 as on tim.blog.
- **Main column:** `max-w-3xl` is 768px and tim.blog's article column is 800px. Either works; the closer match is `max-w-[800px] px-6 py-8 sm:py-12`. The 24px phone gutter (`px-6`) is the measured one.

### `src/app/globals.css`, `:root`

Replace the `:root` block values with these. Variable names stay the same.

```css
:root {
  --background: oklch(0.984 0.002 17.2);          /* paper #FBF9F9 */
  --foreground: oklch(0.186 0.041 238.2);         /* ink #001523 */
  --card: oklch(1 0 0);                           /* white */
  --card-foreground: oklch(0.186 0.041 238.2);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.186 0.041 238.2);
  --primary: oklch(0.538 0.149 249.2);            /* blue #0071C0 */
  --primary-foreground: oklch(1 0 0);             /* white, 5.09:1 */
  --secondary: oklch(0.962 0.005 17.3);           /* paper 2 #F6F1F1 */
  --secondary-foreground: oklch(0.186 0.041 238.2);
  --muted: oklch(0.962 0.005 17.3);
  --muted-foreground: oklch(0.547 0.020 234.8);   /* #66737B, 4.65 on paper */
  --accent: oklch(0.962 0.005 17.3);
  --accent-foreground: oklch(0.186 0.041 238.2);
  --destructive: oklch(0.577 0.245 27.325);       /* keep shadcn's */
  --border: oklch(0.939 0.006 17.3);              /* hairline #EFE9E9 */
  --input: oklch(0.618 0.015 241.1);              /* #7E878E, 3.49 on paper: see section 3 */
  --ring: oklch(0.538 0.149 249.2);               /* blue */
  --radius: 0.5rem;                               /* 8px, tim.blog's small radius */
  /* chart-* and sidebar-*: unused by fearset. Point sidebar-* at the same values or leave them. */
}
```

- **Muted text:** `--muted-foreground` is 4.65:1 on paper and white, but only 4.35:1 on `--muted`. Never put muted text on a muted fill. Where small text must sit on paper 2, use `#40505A` (`oklch(0.421 0.026 235.7)`).
- **Dark mode:** tim.blog has no dark theme. If fearset keeps `.dark`, these are **derived** values that stay in the same family:
  - `--background` ink `oklch(0.186 0.041 238.2)`
  - `--foreground` paper `oklch(0.984 0.002 17.2)`
  - `--card` `oklch(0.235 0.040 238)`
  - `--primary` sky `oklch(0.823 0.099 239.7)`, with ink as `--primary-foreground` (10.9:1)
  - `--muted-foreground` `oklch(0.75 0.02 235)`
  - `--border` `oklch(1 0 0 / 10%)`
  - `--input` `oklch(1 0 0 / 35%)`
  - `--ring` sky

  Shipping light only is also faithful to the source.

### Type in the app

Use the **phone** column of the measured scale as the base and step up at `sm:`.

| fearset element | Classes |
|---|---|
| Page title (home, run) | `text-[34px] leading-[1.1] font-semibold tracking-[-0.02em] sm:text-[42px]` |
| Step heading (Fears, Benefits, ...) | `text-[21px] leading-tight font-semibold sm:text-2xl` |
| Body, help text | `text-base leading-[1.6] sm:text-lg` (weight 500 comes from body) |
| Field labels (Define / Prevent / Repair, 6mo / 12mo / 3yr) | `text-[13px] font-bold uppercase tracking-[0.1em]` in ink |
| Meta (run dates, past runs list) | `text-[15px] leading-6 text-muted-foreground` |
| Links | `text-primary underline decoration-[#87CEFF] underline-offset-[3px]` |

The footer link should get the same treatment as the body links.

### Radius trap

- **The problem:** shadcn's `@theme inline` redefines `--radius-3xl` as `calc(var(--radius) * 2.2)`. With `--radius: 0.5rem` that is 17.6px, not Tailwind's 24px.
- **The rule:** wherever 24px is meant, write `rounded-[24px]`. Use `rounded-full` for pills.

### `button.tsx`

- **Base string:**
  - Replace `rounded-lg` with `rounded-full`.
  - Replace `text-sm font-medium` with `text-base font-semibold`.
  - Replace the ring classes with `focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background`.
- **Sizes:**
  - `default`: `h-12 gap-2 px-6 pt-[13px] pb-[11px]` (48px, the measured blue pill; the 2px top/bottom difference is tim.blog's optical centring)
  - `lg`: `h-14 px-7 text-lg` (56px)
  - `sm`: `h-10 px-4 text-sm` (desktop only; under the 44px phone target)
  - `icon`: `size-11`
  - `xs` and `icon-xs`: do not use on phone
  - Remove the `rounded-[min(var(--radius-md),...)]` overrides from all of them so every button stays a pill.
- **Variants:**
  - `default`: `bg-primary text-primary-foreground hover:bg-[oklch(0.48_0.14_249)]` (**derived** darker blue; the current `/80` washes the blue out)
  - `secondary`: keep as is (paper 2 with ink)
  - `outline`: `border-input bg-card hover:bg-secondary`, for Copy Markdown and Download Markdown

### `input.tsx`

Replace these classes:

- `h-8` → `h-12`
- `rounded-lg` → `rounded-full`
- `bg-transparent` → `bg-card`
- `px-2.5 py-1` → `px-5`
- `md:text-sm` → `sm:text-lg`

Keep `text-base`: 16px stops iOS zooming into the field.

For focus, use `focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25`.

### `textarea.tsx`

Replace these classes:

- `min-h-16` → `min-h-28`
- `rounded-lg` → `rounded-[24px]`
- `bg-transparent` → `bg-card`
- `px-2.5 py-2` → `px-5 pt-4 pb-3.5`
- `md:text-sm` → `leading-[1.6] sm:text-lg`

Use the same focus classes as the input.

### `slider.tsx`

- **Track:** replace `bg-muted` and `data-horizontal:h-1` with `bg-[oklch(0.863_0.004_247.9)]` and `data-horizontal:h-2`. `bg-muted` is 1.07:1 on paper and cannot be seen.
- **Indicator:** keep `bg-primary` (blue).
- **Thumb:**
  - Replace `size-3 border border-ring bg-white` with `size-7 border-2 border-primary bg-card`.
  - Keep `after:-inset-2`, which brings the hit area to 44px.
  - Use `hover:ring-4 focus-visible:ring-4 ring-ring/25`.
- **Value label:** show the 1 to 10 value next to each slider at `text-[21px] font-semibold tabular-nums`, so the number reads like a tim.blog heading rather than a form control.

### Surfaces

- **Steps and cards:** each step sits on white (`bg-card`) at `rounded-lg` (8px) on the paper page. There is no shadow; use `border border-border` only where two white blocks touch.
- **Dividers:** separate the past runs list with `divide-y divide-border` (the hairline), not boxes.

## 3. What does not fit a phone-first form app, and what to do instead

1. **Marketing-scale type.** 56px headings and 22px/600 leads are for an editorial homepage. Use the measured phone sizes as the base and cap the title at 42px on desktop.
2. **Borderless inputs.** A white field on #FBF9F9 paper is 1.05:1, so the field edge is invisible. That works for a one-field email capture but not for a dozen answers. Give every field a 1px `--input` border at #7E878E (3.49:1, which meets the 3:1 non-text rule).
3. **Input text at weight 600.** Fine for one email address, heavy for paragraphs of fear-setting. Use 500, the body weight.
4. **Pill textareas.** A full pill radius breaks on multi-line text. Use pills for single-line inputs and 24px for textareas.
5. **The three-column fears table.** Define / Prevent / Repair side by side does not fit 342px.
   - **Below `sm`:** render each fear as a white card with three stacked, labelled textareas.
   - **From `sm` up:** use the table.
6. **Dark navy hero bands with white type and photography.** These are tim.blog's homepage furniture. fearset has no hero: paper, a title, one blue button.
7. **Small header controls.** 13px pills at 43px tall and 12px captions are under phone minimums. Keep 44px targets and 13px as the smallest text, and use that size only for uppercase labels.
8. **One button colour per screen.** tim.blog mixes gold, blue and sky pills on one page. A form needs one obvious next action: blue `default` for Next, New fear-setting and Save, and `outline` for everything else.
9. **No dark theme and no motion on the source.** Do not invent either to "match". Light only is faithful. If dark stays, use the derived set above.

## 4. The line between matching the style and looking like Tim's site

**Borrow freely.** These are generic craft choices that the measurements show:

- DM Sans at weight 500 body and 600 headings
- -0.02em tracking on large type and a 1.6 body line height
- warm paper with navy ink
- blue links underlined in sky
- pill buttons with optical padding
- hairline dividers
- uppercase tracked labels
- no shadows

**Do not use.** These are the signals that read as Tim's own property:

- His name, his logo or wordmark, "The Blog of Author Tim Ferriss", the favicon, or his photo, anywhere in the UI or metadata.
- The `TIM FERRISS` uppercase byline pattern, used for any name. Uppercase labels are fine for field names.
- The **gold #F8C43B pill**, especially paired with the sky pill. "Download Free Chapters" with "FREE NEWSLETTER" is the most recognisable piece of tim.blog chrome. Leave gold out of fearset entirely.
- The dark navy top bar with a text nav, the "Listen on" podcast badges, testimonial quote bands, and book-cover art.
- The title "Fear-Setting: The Most Valuable Exercise I Do Every Month", or any first-person "I" copy that reads as Tim's voice. fearset's copy is second person and plain.
- tim.blog's self-hosted font file. Load DM Sans from Google Fonts through `next/font`.

**Keep:**

- The fearset name in plain DM Sans 600 ink as the wordmark.
- The existing footer line: "Based on Tim Ferriss's fear-setting talk (TED, 2017). Not affiliated." It is the right amount of credit.

**The test:** crop the footer off a phone screenshot of fearset. If someone could take it for a page on tim.blog, it is too close, and the usual cause is gold, a navy header, or his name. If it reads as "a calm tool by someone who likes that blog", the line is right.

## Update 2026-12-12: live measurement, baked into the code

- **Live site:** `tim.blog/2017/05/15/fear-setting/` loaded in a normal browser with no bot check.
  Computed styles and the theme's own presets (`--wp--preset--*`, `--wp--custom--*`) were read directly.
- **Result:** the palette matches section 1 exactly, and the theme names four background shades
  (#FFFFFF, #FBF9F9, #F6F1F1, #EFE9E9), four ink shades (#001523, #1C2F3B, #40505A, #66737B),
  primary #0071C0, secondary #87CEFF and accent #F8C43B. Body copy is DM Sans 500 at the fluid
  "small" preset (16 to 18px), line height 1.6. Headings are 600 with -0.02em tracking.
- **Fluid scale:** the theme's type presets (small, medium, large, x-large, xx-large) and spacing
  presets are now tokens in `src/app/globals.css` (`text-body`, `text-lead`, `text-title`,
  `text-section`, `text-display`, `--space-*`), plus fixed UI sizes `text-caption` (13px) and
  `text-meta` (15/24px). Radii: 3, 8, 10, 20px and full pill. Line heights 1.1, 1.25, 1.4, 1.6, 2.
- **Class merging:** `src/lib/utils.ts` registers these token names with `cn`, so a token class
  always overrides a component default.
- **Still not copied:** his logo, name, nav bar, photos, favicon, podcast and book art. The favicon
  is our own ferris wheel (`src/app/icon.svg`, rendered by `scripts/make-icons.mjs`).
