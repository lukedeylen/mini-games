# 02 — Technical Architecture

## Guiding decision

Build **once** on **Expo + React Native + React Native Web**. Iteration 1 ships as a web
app; native iOS/Android come later from the same codebase. The trade for this portability
is that we accept RN's paradigms on web (no raw DOM/CSS), which is a good discipline anyway.

---

## Stack

| Concern | Choice | Why |
| --- | --- | --- |
| App framework | **Expo (managed) + React Native Web** | One codebase, web now + native later, batteries-included (fonts, assets, updates). |
| Routing | **expo-router** | File-based routes that work identically on web and native; deep-linkable (great for a future daily challenge URL). |
| Language | **TypeScript (strict)** | Pure scoring/geometry code demands types. |
| Drawing + reveal canvas | **@shopify/react-native-skia** | GPU 2D canvas that runs on native *and* web (CanvasKit/WASM). Same drawing + animation code everywhere. |
| Gestures | **react-native-gesture-handler** | One `Pan` gesture captures the single stroke; `onEnd` ends the round. Consistent touch across platforms. |
| Animation | **react-native-reanimated** | UI-thread animations for the score reveal; pairs with Skia + gesture-handler. |
| Vector art / icons | **react-native-svg** | All illustration + iconography, web + native. |
| State | **Zustand** | Tiny, portable, no boilerplate. Separate session vs history stores. |
| Styling | **token-driven primitives** (Restyle *or* Tamagui) | Theme-as-source-of-truth; typed style props. See §Styling below and docs/04. |
| Data (future) | **Supabase** | Postgres + auth + row-level security; the `HistoryRepository` interface swaps in cleanly. |
| Testing | **Jest + React Native Testing Library**; **Maestro** (later, E2E) | Scoring/geometry are pure → heavy unit tests; components get render tests. |
| Component workshop | **Storybook** (RN + web) | Develop/QA components in isolation; doubles as living style-guide. |

### The one honest caveat: Skia on web

`react-native-skia` on web ships a **CanvasKit WASM** bundle (~a few hundred KB gzip) that
loads before the canvas is interactive. For a drawing app this is worth it — we get one
drawing/animation codebase across platforms and GPU-quality rendering. **Mitigations:**
lazy-load Skia only on game screens (the menu doesn't need it), show a light skeleton while
CanvasKit warms up, and keep the drawing layer behind a thin `DrawingSurface` interface so
that *if* WASM weight ever hurts web specifically, we can drop in an SVG/Canvas web
implementation without touching game logic. This is why scoring never imports Skia.

### Styling engine: Restyle vs Tamagui

Both are token-first and RN+web. **Restyle** (Shopify) is minimal, purely typed style props
over a theme object — closest to a classic design-system token model, easiest to reason
about. **Tamagui** is more powerful (optimising compiler, better web output, built-in
animations) but heavier and more opinionated. **Recommendation: start with Restyle** for
clarity; revisit Tamagui only if we need its web performance wins. Either way, `tokens.ts`
stays the source of truth and the theme is generated from it.

---

## Folder structure

```
mini-games/
├── app/                          # expo-router routes = screens (thin)
│   ├── _layout.tsx               # theme provider, fonts, nav container
│   ├── index.tsx                 # Home / menu
│   └── play/
│       └── [gameId].tsx          # generic play route → resolves a GameDefinition
│
├── src/
│   ├── theme/                    # tokens.ts (SoT) + theme provider + hooks
│   │   ├── tokens.ts
│   │   ├── ThemeProvider.tsx
│   │   └── useTheme.ts
│   │
│   ├── components/               # the design-system / reusable UI
│   │   ├── primitives/           # Box, Text, Button, Chip, Card, IconButton
│   │   ├── layout/               # Screen, Header, Section, SafeArea
│   │   ├── feedback/             # ScoreDial, MetricBars, ResultReveal, RingPulse
│   │   ├── game/                 # GameShell, DrawingSurface, PromptBanner, RoundPips
│   │   └── ads/                  # AdSlot (placeholder now, adapter later)
│   │
│   ├── games/
│   │   ├── _engine/              # the reusable game framework (see docs/03, docs/04)
│   │   │   ├── types.ts          # GameDefinition, Round, RoundScore, Stroke, ...
│   │   │   ├── GameShell.tsx     # runs any game: rounds, capture, scoring transition
│   │   │   ├── useGameSession.ts # session state machine
│   │   │   └── scoring.ts        # shared scoring helpers (banding, weighting, falloff)
│   │   ├── registry.ts           # id → GameDefinition (menu reads this)
│   │   ├── line/                 # config, rounds, scoring, Illustration, index
│   │   ├── shapes/               # config, rounds, scoring, Illustration, index
│   │   └── divide/               # config, rounds, scoring, Illustration, index
│   │
│   ├── lib/
│   │   ├── geometry/             # PURE maths: line/circle fit, angle, corners, area, areaSplitByLine
│   │   ├── shapes/               # normalized polygons: regular, familiar-object library, seeded random gen
│   │   ├── stroke/               # sampling, resampling, smoothing, closure utils
│   │   └── format/               # score/label formatting
│   │
│   ├── state/
│   │   ├── sessionStore.ts       # current game in progress
│   │   └── historyStore.ts       # results (in-memory now) behind repository
│   │
│   ├── data/
│   │   ├── models.ts             # GameResult, RoundResult, ScoreRecord (save-ready)
│   │   └── repository.ts         # HistoryRepository interface + InMemory impl
│   │
│   └── assets/                   # svg illustrations, fonts (or /assets at root per Expo)
│
├── docs/                         # this harness
├── .storybook/                   # component workshop
├── CLAUDE.md
├── app.json / package.json / tsconfig.json
```

**Import direction** (enforced by convention, optionally by eslint boundaries):
`app → components → games → (_engine, lib, theme, data)`. `lib` and `theme` depend on
nothing app-specific. Games never import each other.

---

## The game framework (contract)

Every game is data + pure functions behind one interface. `GameShell` does the rest. Full
detail in `docs/03-GAMES-AND-SCORING.md`; the shape:

```ts
export interface GameDefinition<TRound extends Round = Round> {
  id: string;                    // stable, e.g. 'line' — also the DB key
  title: string;
  category: 'geometry';
  tile: React.FC;                // vector art for the menu
  difficulties: Difficulty[];    // 'easy' | 'medium' | 'hard'
  roundCount: number;            // 5

  createRounds(difficulty: Difficulty, seed?: number): TRound[];
  Prompt: React.FC<{ round: TRound }>;
  Reference: React.FC<{ round: TRound }>;                 // the shown line/shape (Skia/SVG)
  score(stroke: Stroke, round: TRound): RoundScore;       // PURE — no React/Skia/time
  Reveal: React.FC<{ stroke: Stroke; round: TRound; score: RoundScore }>; // the "show the maths" overlay
}
```

`RoundScore` carries per-metric sub-scores so the reveal and the future DB both have the
breakdown, not just a total:

```ts
interface RoundScore {
  total: number;                 // 0–100 composite
  metrics: { key: string; label: string; value: number; weight: number }[];
  detail: Record<string, number>; // raw measured values (e.g. angleErrorDeg) for the viz
}
```

---

## Data model (save-ready now, persisted later)

We store nothing in Phase 1, but every game produces a **complete, versioned record** and
writes it through a repository interface. Turning on persistence later = adding one adapter.

```ts
// src/data/models.ts
type Point = { x: number; y: number; t: number };      // t = ms since stroke start
type Stroke = { points: Point[] };

interface RoundResult {
  index: number;
  prompt: string;                 // human-readable, for history display
  spec: unknown;                  // the round's target params (typed per game)
  stroke: Stroke;                 // raw input — enables replays + re-scoring
  score: RoundScore;
}

interface GameResult {
  schemaVersion: 1;               // migrate-friendly
  id: string;                     // uuid
  gameId: string;                 // 'line' | 'shapes'
  difficulty: Difficulty;
  seed?: number;                  // set for daily challenges → reproducible
  startedAt: string;              // ISO
  finishedAt: string;
  rounds: RoundResult[];
  total: number;                  // aggregate (avg or sum of round totals)
}
```

```ts
// src/data/repository.ts
interface HistoryRepository {
  save(result: GameResult): Promise<void>;
  list(gameId?: string): Promise<GameResult[]>;
  best(gameId: string, difficulty: Difficulty): Promise<GameResult | null>;
}
```

- **Phase 1:** `InMemoryHistoryRepository` (a Zustand store). Lets us build the results
  screen, "best score" chips, and averages *today* with real data plumbing.
- **Phase 2:** `AsyncStorageHistoryRepository` (device-local persistence) then
  `SupabaseHistoryRepository` (accounts + cross-device + leaderboards). No game code changes.

Keeping the **raw stroke** in the record is deliberate: it enables replays, "ghost of your
best run", and re-scoring if we tune the algorithm — all without re-collecting data.

---

## Ads architecture

Ads are **components behind an interface**, never inline markup, so we can validate
placements now and wire a network later without touching screens.

```ts
type AdPlacement = 'menu-inline' | 'howto-footer' | 'results-banner' | 'post-game-interstitial';
```

- Phase 1: `<AdSlot placement="…" />` renders a **labelled placeholder card** ("Ad") in our
  visual system. See `docs/00-VISION.md` for the placement rules (natural pauses only,
  never between rounds, never a takeover).
- Phase 2: an `AdProvider` swaps placeholders for a real network
  (`react-native-google-mobile-ads` on native, a web ad slot on web), with **frequency
  capping** config (e.g. interstitial at most once per N completed games) living in one
  place. Screens keep using the same `<AdSlot>` — only the provider changes.

---

## Phase plan (tech lens)

- **Phase 1 (now):** Expo app; menu + Line + Shapes + Divide in Half; Skia drawing + reveal;
  pure scoring with unit tests; shape library (regular + familiar + seeded random);
  in-memory history; placeholder AdSlots; Storybook for components.
- **Phase 2:** native builds via EAS; persistence (AsyncStorage → Supabase) + auth; **daily
  challenge** (seeded rounds, shared per day) + streaks; real ads + capping; haptics on native.
- **Phase 3+:** new categories, shareable score-card images, personal-best ghosts,
  leaderboards, remote config for tuning scoring weights without a release.
