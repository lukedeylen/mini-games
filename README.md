# Mini Games

A mobile-first platform for short, satisfying puzzle games — think *NYT Games*, but the
first category is **Geometry**: draw a line, draw a shape, split a shape in half — and get
scored on how accurate you were, with playful math-driven feedback.

Iteration 1 runs in the **browser** but is built on **Expo + React Native Web** so it
ports to native iOS/Android with minimal rewrite.

## Status

**Phase 1 — Playable.** The Expo app is scaffolded and the three launch games are built and
working. Verified in CI-style checks: `tsc` is clean, all scoring/geometry unit tests pass,
and the web production build succeeds. The docs below remain the source of truth for how the
platform fits together.

## Running it

```bash
npm install --legacy-peer-deps   # the flag keeps the jest/ts-jest dev tooling happy
npm run web                      # open the app in a browser (best tested with device emulation / a phone)
npm test                         # scoring + geometry unit tests
npm run typecheck                # tsc --noEmit
```

Tip: try it in your browser's device toolbar (or on your phone) — it's a touch-first app, so
a mouse works but the feel is designed for a finger.

## Where to start

Read these in order:

| Doc | What it covers |
| --- | --- |
| [`docs/00-VISION.md`](docs/00-VISION.md) | Why this exists, product principles, the feel we're chasing, how ads fit. |
| [`docs/01-BRAND-STYLE-GUIDE.md`](docs/01-BRAND-STYLE-GUIDE.md) | Colour, type, spacing, motion, iconography, voice. The look-and-feel contract. |
| [`docs/02-TECH-ARCHITECTURE.md`](docs/02-TECH-ARCHITECTURE.md) | Stack, libraries, folder structure, data model, ads plumbing, phase 1 vs future. |
| [`docs/03-GAMES-AND-SCORING.md`](docs/03-GAMES-AND-SCORING.md) | The game framework, the Line + Shapes games, scoring rubrics + math, score visuals, difficulty. |
| [`docs/04-COMPONENT-LIBRARY.md`](docs/04-COMPONENT-LIBRARY.md) | The component system, layering, and how we keep things reusable. |
| [`docs/05-ROADMAP.md`](docs/05-ROADMAP.md) | Phased plan, backlog of new games, feature ideas. |
| [`CLAUDE.md`](CLAUDE.md) | Agent working agreement — read first if you're an AI or new contributor building here. |

The concrete design tokens live in [`src/theme/tokens.ts`](src/theme/tokens.ts) — that file
is the machine-readable half of the style guide.

## The three launch games

- **Line** — you're shown a line and a prompt (*parallel*, *perpendicular*, …). Draw your
  line in one stroke; we score the angle and how straight you drew. 5 rounds.
- **Shapes** — you're asked for a shape (*square*, *circle*, …). Draw it in one stroke; we
  score right angles / equal sides / roundness / closure. 5 rounds.
- **Divide in Half** — a shape is shown; draw one straight cut that splits it into two equal
  areas. Easy = regular shapes, hard = irregular/familiar-object shapes. 5 rounds.

One finger, one motion per round. When the finger lifts, the round is scored with an
animated breakdown that *shows its working*.

## Principles in one line each

- **One-finger, one-motion.** Every round is a single gesture. Lifting the finger ends it.
- **Show the maths.** Scores are never a black box — we animate *how* we measured you.
- **Portable by construction.** Game logic is pure and platform-agnostic; only the shell is RN.
- **Save-ready, not saving yet.** No accounts today, but every result is shaped for the DB we'll add.
- **Calm and spacious.** Refined minimal: whitespace, one bold accent, restrained motion.
