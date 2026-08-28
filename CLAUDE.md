# CLAUDE.md — Working agreement

This file gives an AI agent (or a new human contributor) the context to build in this repo
**cohesively**. Read it before writing code. It is deliberately opinionated: the goal is
that the tenth game feels like it was made by the same hand as the first.

## What this project is

A mobile-first mini-games platform. Iteration 1 = a **menu** of games plus three Geometry
games (**Line**, **Shapes**, **Divide in Half**). Web-first via Expo + React Native Web,
engineered to port to native. See `docs/00-VISION.md` for the why and
`docs/02-TECH-ARCHITECTURE.md` for the how.

## Golden rules

1. **Never break one-finger, one-motion.** A round is exactly one gesture. When the pointer
   lifts, the round ends and scoring begins. No multi-touch, no undo mid-stroke, no buttons
   during the draw.
2. **Scoring functions are pure and platform-agnostic.** They take sampled points + a round
   spec and return a `RoundScore`. No React, no Skia, no timers inside them. They live in
   `src/games/<game>/scoring.ts` and are unit-tested exhaustively. If you can't test it
   headlessly, it's in the wrong layer.
3. **Everything visual reads from tokens.** Import from `src/theme`. No hard-coded hex,
   font sizes, spacing numbers, or durations in components. If a value is missing, add a
   token — don't inline it.
4. **Reuse the shell.** New games implement a `GameDefinition` and plug into `GameShell`.
   Do not re-implement round counting, prompt display, stroke capture, scoring transitions,
   or the results screen per game. If the shell can't express your game, extend the shell.
5. **Shape data for the future DB now.** Even though nothing persists yet, produce complete
   `GameResult` records (see the data model in `docs/02-TECH-ARCHITECTURE.md`) and write
   them through the `HistoryRepository` interface, not directly to a store.
6. **Ads are components behind an interface, never inline.** Use `<AdSlot placement="…" />`.
   Never a pop-up or takeover. Placements are enumerated; adding one is a deliberate change.
7. **Design for touch first.** Hit targets ≥ 44pt, thumb-reachable primary actions, no
   hover-only affordances. Desktop/mouse must work but is not the design target.

## How to add a new game (the happy path)

1. Create `src/games/<id>/` with: `config.ts`, `rounds.ts`, `scoring.ts`,
   `Illustration.tsx` (reference + overlay drawing), and `index.ts` exporting a
   `GameDefinition`.
2. Implement `scoring.ts` as pure functions returning per-metric sub-scores + a composite.
   Add a `<game>.scoring.test.ts` with hand-checked fixtures (perfect input → ~100,
   deliberately bad input → low, plus edge cases).
3. Register the game in `src/games/registry.ts` so it appears on the menu.
4. Add difficulty configs (`easy`/`medium`/`hard`) as data, not code branches.
5. Provide the score-reveal overlay via the definition — reuse `ScoreDial`, `MetricBars`,
   `GhostOverlay`, `DeviationRibbon` from the component library before inventing new visuals.

No changes to the menu, navigation, or scoring transition should be needed. If they are,
that's a signal to improve the shared layer, not to fork it.

## Layering (imports flow downward only)

```
app/ (routes)  →  src/components  →  src/games  →  src/games/_engine + src/lib + src/theme
```

- `src/lib` (geometry maths, stroke utils) and `src/theme` depend on nothing app-specific.
- `src/games/_engine` (types, GameShell, session logic) depends on lib + theme + components.
- Individual games depend on the engine. Games never import each other.
- `app/` only wires routes to game definitions and the menu.

## Conventions

- **Language:** TypeScript, `strict`. No `any` in scoring or geometry code.
- **State:** Zustand stores in `src/state`. Session state (current game) is separate from
  history. Stores expose actions; components don't mutate state directly.
- **Styling:** token-driven styled primitives (see `docs/04-COMPONENT-LIBRARY.md`). Prefer
  `<Box>`/`<Text>` primitives with token props over ad-hoc `StyleSheet`.
- **Geometry maths:** pure functions in `src/lib/geometry` (angle-of-best-fit-line,
  least-squares circle fit, polygon corner detection, etc.). Shared across games.
- **Naming:** games have a stable `id` (`line`, `shapes`) used in routes, registry, and
  future DB rows — never rename an id once shipped.
- **Testing:** scoring + geometry are unit-tested; components get light render tests;
  add a golden-fixture test whenever you tune a scoring weight.

## Don'ts

- Don't add a dependency that isn't in `docs/02-TECH-ARCHITECTURE.md` without recording why.
- Don't put game-specific logic in the shell or the shell's logic in a game.
- Don't use `localStorage`/browser-only APIs directly — go through the repository/adapter
  layer so native still works.
- Don't introduce a second accent colour or font family without updating the style guide.
- Don't animate on the JS thread when Reanimated can run it on the UI thread.

## When in doubt

Optimise for: (1) the player's feel, (2) cohesion across games, (3) portability,
(4) future save/accounts. In that order. Ask before adding surface area (new screens,
new dependencies, new tokens categories).

## Phase 1 implementation notes (where the code intentionally differs from the plan)

The harness docs describe the target architecture. A few pragmatic choices were made for the
first working, web-verified build. None change the contracts; all are isolated behind the
swap-points the docs call out.

- **Rendering + input:** `DrawingSurface` v1 draws with `react-native-svg` and captures the
  stroke with React Native's touch responder (portable, zero extra deps). `@shopify/react-
  native-skia`, `react-native-gesture-handler`, and `react-native-reanimated` are installed
  for the richer future version — swap them in *inside* `DrawingSurface`/the reveal only.
  Game logic never imports any renderer (still true).
- **Reveal animation:** driven by a small RAF-based `useProgress` hook rather than Reanimated
  for now — reliable on web + native, honours reduced-motion by design. Reanimated can take
  over later without touching scoring.
- **Tests:** run via `ts-jest` in a node environment (`npm test`) because the pure
  scoring/geometry code needs no RN runtime, and it sidesteps a jest-30 vs jest-expo mocker
  version clash. Component render tests can adopt `jest-expo` later once versions align.
- **Polygon scoring:** Right angles + Equal sides + **Straight edges** + Closure. The
  straight-edges metric (mean distance of the stroke from the straight corner-to-corner
  outline) is what stops a bowed shape with good corners from over-scoring. Hard mode also
  includes pentagon + hexagon (the N-gon scoring generalises via `POLY` in
  `games/shapes/scoring.ts`).
- **Canvas:** no background grid — it was removed from every game because it helped players
  judge angles and straight edges too much. The drawing surface is a plain card.
- **Divide reveal:** shows the two-tint area split + live percentages. The balance-beam
  seesaw from docs/03 is the next polish step.
- **Install:** use `npm install --legacy-peer-deps` (jest toolchain peer ranges).
