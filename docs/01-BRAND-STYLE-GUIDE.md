# 01 — Brand & Style Guide

**Direction:** *Refined & minimal.* Spacious, calm, confident. One bold accent doing the
emphasis; everything else neutral. The geometry itself is the decoration. Restraint is the
brand. Machine-readable values live in [`src/theme/tokens.ts`](../src/theme/tokens.ts) —
this doc is the human explanation of the *why*.

---

## 1. Personality

| We are | We are not |
| --- | --- |
| Precise, quiet, self-assured | Loud, gamified, badge-spammy |
| Spacious and uncluttered | Dense, busy, skeuomorphic |
| Playful in *motion*, calm at *rest* | Bouncy and cartoonish all the time |
| Transparent (we show the maths) | A black box that just spits a number |

A good gut-check: it should feel like a beautifully made instrument, and the *delight*
should arrive in the score reveal — not from decoration sprinkled everywhere.

---

## 2. Colour

Two-colour brand: **Ink** (near-black) + **Accent** (cobalt), on a **warm paper** canvas,
with a neutral grey ramp for structure. A separate, restrained **feedback ramp**
(great / good / off) is used *only* for scoring — it is functional, not brand colour. This
keeps us to "bold but few colours."

### Brand + neutrals (light)

| Token | Hex | Use |
| --- | --- | --- |
| `canvas` | `#F7F6F2` | App background (warm paper). |
| `surface` | `#FFFFFF` | Cards, sheets, the drawing area. |
| `ink` | `#17181C` | Primary text, drawn strokes. |
| `inkMuted` | `#5B5E66` | Secondary text, captions. |
| `hairline` | `#E4E3DE` | Borders, dividers, the reference-line grid. |
| `accent` | `#2E44FF` | The one bold colour: primary actions, the player's line, highlights. |
| `accentPressed` | `#1E2FCC` | Pressed/active accent. |
| `accentWash` | `#EAECFF` | Tinted backgrounds, selected chips, target zones. |

### Feedback ramp (scoring only)

| Token | Hex | Meaning |
| --- | --- | --- |
| `great` | `#16A46B` | ~90–100. On target. |
| `good` | `#E0A100` | ~60–89. Close. |
| `off` | `#E5484D` | <60. Wide of the mark. |

Deviation overlays interpolate across this ramp (green → amber → red) to paint *where* the
player drifted. Because colour alone shouldn't carry meaning, the reveal always pairs
colour with a number and a shape (arc, ribbon, bar) — see accessibility below.

### Dark mode

Full dark palette is defined in tokens (`canvas #0E0F12`, `surface #17181C`, `ink #F4F4F2`,
accent brightened to `#5A6BFF` for contrast). Design in light first; verify both.

**Rule:** no raw hex in components — ever. Add or use a semantic token.

---

## 3. Typography

Two families, both free (Google Fonts), both load via `expo-font`:

- **Space Grotesk** — *display & numerals.* Geometric, a little characterful. Used for big
  scores, round numbers, the wordmark. Tabular figures for anything that counts up.
- **Inter** — *UI text.* Everything else: prompts, labels, body, buttons.

### Scale (mobile baseline)

| Token | Size / line | Family / weight | Use |
| --- | --- | --- | --- |
| `display` | 48 / 52 | Grotesk 700 | The score number on reveal. |
| `h1` | 32 / 38 | Grotesk 700 | Screen titles. |
| `h2` | 24 / 30 | Inter 600 | Section headers. |
| `title` | 20 / 26 | Inter 600 | Card titles, the prompt. |
| `body` | 16 / 24 | Inter 400 | Default text. |
| `label` | 14 / 20 | Inter 500 | Chips, metric labels, buttons. |
| `caption` | 12 / 16 | Inter 500 | Ad label, fine print, hints. |

Only these steps. Need something between? Adjust weight/colour, don't invent a size.

---

## 4. Spacing, radius, elevation

- **Spacing** is a 4pt scale: `xs 4 · sm 8 · md 16 · lg 24 · xl 32 · 2xl 48 · 3xl 64`.
  Screens use generous outer padding (`lg`+). White space is a feature — when unsure, more.
- **Radius:** `sm 8 · md 12 · lg 20 · pill 999`. Cards use `lg`; buttons `pill` or `md`;
  the drawing surface `lg`. Soft, not bubbly.
- **Elevation:** almost flat. `e1` = a soft, low-contrast shadow for cards; `e2` = sheets /
  the score card on reveal. Prefer hairline borders over shadows for structure.

---

## 5. Motion

Motion is where the personality lives — but it's *earned*, mostly spent on the score reveal.

- **Durations:** `fast 120ms` (taps, chips) · `base 220ms` (transitions) · `slow 420ms`
  (reveal beats).
- **Springs:** a gentle spring for the score dial needle and shape morphs (slightly
  under-damped so it settles with one small overshoot — confident, not silly).
- **Choreography of the reveal** (the signature moment):
  1. Raw stroke draws in (0ms).
  2. It snaps/morphs to its fitted ideal (base) — the gap becomes the deviation ribbon.
  3. Measurement graphics animate in (the angle arc, radius spokes, corner markers).
  4. Metric bars fill (staggered), then the composite score counts up on the dial (slow).
  5. A restrained flourish on a great score (a soft ring pulse — never confetti storms).
- Run animations on the UI thread (Reanimated). Always honour **reduced-motion**: fall back
  to instant states with a quick fade; the score and overlays still show, just without the
  choreography.

---

## 6. Iconography & illustration

- **All imagery is vector** (`react-native-svg`). No raster art.
- **Icons:** 24pt grid, ~1.75pt stroke, rounded joins, single-colour (ink or accent).
  Geometric and consistent — a matched set, not mixed styles.
- **Game tiles / spot illustration:** simple geometric compositions built from the same
  primitives the games use (lines, arcs, polygons) in ink + accent + one wash. A game's
  tile should hint at what you'll draw.
- **The wordmark:** set in Space Grotesk; can incorporate a geometric mark (e.g. a line and
  an arc). Keep it monochrome + accent.

---

## 7. Voice & tone

Calm, precise, quietly encouraging. Never hype, never condescending.

- Prompts are plain imperatives: *"Draw a line parallel to this one."* / *"Draw a square."*
- Feedback states what happened, kindly: *"3° off parallel"*, *"Sides were a bit uneven"*,
  *"Nearly a perfect circle."*
- Encourage without inflating: *"So close"* at 88, *"Dead on"* at 99, *"Room to grow"* at 40.
- No exclamation-mark spam. One, occasionally, for a genuinely great score.
- Ad labelling is honest and unadorned: just **"Ad"**.

---

## 8. Accessibility

- Hit targets ≥ 44pt; primary actions in the thumb zone (lower third).
- Contrast: text meets WCAG AA on its background; accent-on-white passes for large text.
- **Never colour-only:** every scoring signal has a number + a shape + (optionally) a word.
  The deviation ramp is decoration on top of already-legible geometry.
- Respect reduced-motion and larger text settings.
- The drawing interaction is the game, so it can't be keyboard-only — but menus, sheets, and
  results are fully operable by keyboard/switch and screen-reader labelled.
