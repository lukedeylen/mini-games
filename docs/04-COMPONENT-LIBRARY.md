# 04 — Component Library

The component library is what keeps every game and screen feeling like one product, and
what makes "add a game" a days-long job instead of a weeks-long one. It's a small, layered,
token-driven set — built in **Storybook** so it doubles as a living style guide.

## Principles

- **Tokens in, no magic out.** Every component reads `src/theme`; none contain raw hex,
  sizes, or durations. Restyle-style typed props (`<Box padding="lg" bg="surface">`).
- **Layered, one-directional.** Primitives know nothing about games; game components compose
  primitives; screens compose game components. Never the reverse.
- **Composition over configuration.** Prefer small components that compose over one
  component with 20 props. A `Card` + `Text` + `Chip` beats a `GameTileWithScoreAndBadge`.
- **Headless logic, presentational shell.** Hooks (`useGameSession`, `useStrokeCapture`)
  hold behaviour; components render. This is what lets the same shell drive every game and
  keeps things testable.
- **Portable.** Nothing DOM-specific. If it can't run on native, it doesn't belong here.

## The four layers

### 1. Primitives — `src/components/primitives`
The alphabet. No product knowledge.

`Box` (token-prop layout view) · `Text` (variant + colour tokens) · `Button` (primary /
ghost / subtle, pill) · `IconButton` · `Chip` (difficulty, "best" tag) · `Card` (surface +
radius + e1) · `Icon` (SVG set) · `Divider`.

### 2. Layout — `src/components/layout`
`Screen` (safe area + canvas bg + standard padding) · `Header` (title + optional back/close)
· `Section` (titled block with spacing) · `Sheet` (bottom modal for how-to / results).

### 3. Feedback — `src/components/feedback`
The reveal system — reused by *every* game so scoring always feels the same:

- **`ScoreDial`** — the animated 0–100 dial/ring with a spring needle and count-up numeral
  (Space Grotesk). Colours by band.
- **`MetricBars`** — a stack of labelled 0–100 bars that fill in a stagger (Angle,
  Roundness, Equal sides…). The "show the maths" breakdown.
- **`ResultReveal`** — orchestrates the reveal choreography (see style guide §Motion):
  raw→ideal morph, overlays, bars, dial. Games hand it their overlay; it handles timing +
  reduced-motion fallback.
- **`RingPulse`** — the restrained great-score flourish.
- **`ScoreCard`** — per-round + total summary used on the results screen (and later the
  shareable image).

### 4. Game — `src/components/game`
The engine's UI, generic across games:

- **`GameShell`** — runs a `GameDefinition`: round state, prompt, reference, stroke capture,
  scoring transition, aggregation, results. New games plug in here (see `docs/03`).
- **`DrawingSurface`** — the interface wrapping Skia + gesture-handler: shows a reference,
  captures exactly one stroke, emits sampled points, ends on lift. **This is the swap-point**
  if we ever need a non-Skia web renderer (see `docs/02` caveat) — game logic never imports
  Skia directly, only this.
- **`PromptBanner`** — the prompt line, calm and prominent.
- **`RoundPips`** — the 1-of-5 progress indicator.
- **`GameTile`** — menu card: vector tile + title + difficulty chip + best-score slot.

### Cross-cutting — `src/components/ads`
- **`AdSlot`** — `placement`-driven; labelled placeholder now, network adapter later
  (`docs/02` §Ads). The only way an ad ever enters a screen.

## Reuse in action: what a new game reuses vs writes

| Reused from the library | Written per game |
| --- | --- |
| GameShell, DrawingSurface, PromptBanner, RoundPips | `createRounds()` + difficulty configs |
| ScoreDial, MetricBars, ResultReveal, ScoreCard, RingPulse | pure `score()` using shared geometry helpers |
| Screen, Header, Sheet, Card, Button, Chip, AdSlot | `Reference` + `Reveal` drawing (its overlay) |
| geometry + stroke utils in `src/lib` | a `GameTile` illustration |

If a "new game" needs a new primitive or feedback component, add it to the library (with a
Story), don't bury it inside the game — the next game will want it too.

## Build approach

1. **Tokens first** (`tokens.ts`) → theme provider + `useTheme`.
2. **Primitives + layout** with Stories — lock the visual language before any game.
3. **Feedback set** (ScoreDial, MetricBars, ResultReveal) with Stories driven by mock
   scores — this is where the product's delight is proven, in isolation, early.
4. **DrawingSurface + GameShell** against a trivial throwaway game to prove the loop.
5. Then build **Line**, then **Shapes** — each should mostly be config + scoring + overlay.
6. Storybook stays the QA + documentation surface; every reusable component ships a Story.

## Testing the library

- Primitives/feedback: light render + interaction tests; visual review via Storybook.
- `useGameSession` / `useStrokeCapture`: hook tests (state transitions, single-stroke
  guarantee, lift-ends-round).
- Scoring/geometry: exhaustive pure unit tests with golden fixtures (they live with the
  games / in `src/lib`, but they're what makes the feedback components trustworthy).
