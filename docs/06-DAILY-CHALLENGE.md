# 06 — Daily Challenge (Phase 2)

The single biggest retention lever (`docs/05`). This doc decides **what a daily is**, **which
games deserve one** (not all do), and **how the plumbing lands** so that local play today and
server-owned dailies tomorrow are the same data with one seam swapped.

Nothing here breaks the Phase 1 contract. A daily is a *seeded, one-attempt* run of an
existing game — it reuses `score` / `Reference` / `Reveal` / `validate` untouched. All the new
surface is: an opt-in `daily` field on a game, a day-key module, an AsyncStorage repository,
pure streak maths, and a share seam with placeholder socials.

## Status — Stage A + B shipped (2026-08-29)

Built: AsyncStorage persistence (`GameResult` v2 with `mode`/`dayKey`/`clientId`/`pendingSync`
+ migration), the day-key/seed module (device-local), derived per-game streaks (1-day grace),
the `DailySpec` contract, the Divide daily (16 familiar shapes incl. bus/banana + a
guard-tested deck, weighted 70/20/10 familiar/regular/mystery), the Daily mode button +
locked read-only view, menu sort-to-top + Daily tag, and the share seam (copy/system share
work; X/Instagram/WhatsApp are placeholders). Pure logic is verified (streak, day-key, and the
clean-cut guard against the real splitter — 2000/2000 mystery shapes solvable, 0 retries).

**One step to run it:** `npx expo install @react-native-async-storage/async-storage` (added to
`package.json` as `^2.2.0`; expo-install pins the SDK-matched version), then `npm test` /
`npm run typecheck`. Not yet done from here — the local RN app can't be built in this session.

Not yet built (next): Symmetry's daily (Stage 4), and the rendered PNG share card (Phase 3).

---

## 1. What makes a daily worth playing

A daily earns a habit only if it clears five bars:

- **Surprise, with the occasional wink.** Every day is something you haven't seen, and *some*
  days it's a thing with a face — the bus, the banana, a leaf. Novelty keeps it fresh; the
  familiar object is the smile that makes you tell a friend.
- **One decisive act.** A daily result should be a single clean number, not an average of five
  things. The fewer moving parts, the more "I got 92 today" means. This is why several games
  want a *round-less* (one-shot) daily even though practice mode has five rounds.
- **Same for everyone, provably.** Seed the puzzle from the date so two people compare the same
  challenge. This is the precondition for streaks *and* for any future leaderboard.
- **Shareable as a picture, not just a score.** The reveal *is* the product. A daily that
  produces a little visual you'd post (your cut across the banana) beats one that produces only
  a digit.
- **A talking point.** "Did you get today's shape?" The subject itself is the conversation.
  Abstract targets (an angle, a point) don't have this; objects do.

The games that have a *subject with identity* and produce a *single shareable act* are the ones
that make good dailies. That's the filter — and it's why the answer is "some, not all."

---

## 2. Which games get a daily

| Game | Daily verdict | Why | Daily shape |
|------|---------------|-----|-------------|
| **Divide in Half** | **Flagship — build first** | Surprise shape is the entire pitch; one cut is inherently round-less and decisive; the drawn cut over the shape is a gorgeous share card; balance-only scoring is already one clean 0–100. | 1 shape, 1 cut |
| **Symmetry** | **Strong — build second** | A fresh half-shape + axis each day is a real visual puzzle; mirroring is one decisive stroke; your mirrored half overlaid shares well. Subject-driven novelty. | 1 half-shape, 1 stroke |
| **Shapes** | **Good, but heavier — later** | "Reproduce this object" carries the same surprise-object charm and is very daily-able (esp. a *trace-from-memory* variant, `docs/05`). But it's a multi-property score, so the day's single number is muddier, and a from-scratch redraw is a bigger ask. | 1 object; memory variant is the hook |
| **Line** | **Weak — rotate-in at best** | "Today: 63°" is clean and decisive, but an angle has no personality — no surprise, no talking point. Competent, forgettable. | 1 angle target |
| **Midpoint** | **Not a marquee daily** | A single tap in ~3 seconds; low drama, thin share (a dot near a centre). Its speed makes it a nice *warm-up / streak-keeper*, but it can't carry "today's challenge" on its own. | warm-up only |

**Decision:** ship a **Divide** daily now; add **Symmetry** second once the pattern proves out;
treat **Shapes** as the third (lead with the memory variant); keep **Line** and **Midpoint**
out of the marquee slot — Midpoint can later be an optional bonus/warm-up, not a daily in its
own right. Deliberately *not* giving every game a daily is the point: the daily should always
be one of the two or three games that are genuinely great at it.

**The daily is a per-game mode, not a global rotating puzzle.** Each daily-capable game has its
*own* daily for the day — so there's no "which game is today" rotation to decide. A player opens
Divide and plays Divide's daily; opens Symmetry and plays Symmetry's daily. Ship Divide's now,
add Symmetry's when it's ready, and the set of dailies simply grows.

---

## 3. The daily contract (opt-in, reuses everything)

A game opts into the daily by adding one optional field to its `GameDefinition`
(`src/games/_engine/types.ts`). Games without it simply never appear in the daily — which is
how "not all games" is enforced in code, not by convention.

```ts
// types.ts — additive, optional, no change to existing games
export interface DailySpec<TRound extends BaseRound = BaseRound> {
  /** How many rounds today's daily has. Almost always 1 (round-less). */
  rounds: number;
  /** Fixed difficulty the daily runs at (dailies aren't difficulty-pickable). */
  difficulty: DifficultyId;
  /** Deterministic from the day seed — same seed ⇒ same puzzle for everyone. */
  build(daySeed: number): TRound[];
}

export interface GameDefinition<TRound extends BaseRound = BaseRound> {
  // ...existing fields unchanged...
  /** Present ⇒ this game can be the daily. Absent ⇒ practice-only. */
  daily?: DailySpec<TRound>;
}
```

**A daily is just a seeded session of `rounds` rounds** (usually one). We do **not** write a new
session engine. `useGameSession` already takes a `seed` and already assembles a save-ready
`GameResult` with `seed?` set. The daily entry point calls it with:

- `def` = the chosen game
- `difficulty` = `def.daily.difficulty`
- `seed` = today's day seed
- rounds = `def.daily.build(daySeed)` (a `roundCount` of 1 for the round-less case)

The only session change is cosmetic: when `roundCount === 1`, hide `RoundPips` and label the
"next" action **"See result"** straight away. `GameShell` already computes `nextLabel` from the
round index, so this is a one-line guard, not a rewrite.

Divide's implementation is tiny because it reuses `scoreDivide` / `validateDivide` / `Reveal`
verbatim:

```ts
// games/divide/index.tsx
daily: {
  rounds: 1,
  difficulty: 'medium',
  build: (daySeed) => [buildDailyDivideRound(daySeed)],
},
```

`buildDailyDivideRound` picks one shape from a **curated daily deck** (§5) by the day seed and
returns a single `DivideRound`. That's the whole game-side surface.

---

## 4. The day-key seam (local now, server later)

Everything time-dependent goes through **one module** so the local→server switch is a single
file, mirroring the `HistoryRepository` seam the codebase already uses.

```ts
// src/lib/daily/schedule.ts
/** 'YYYY-MM-DD' from the device's LOCAL date. The one place "today" is defined. */
export function localDayKey(d = new Date()): string { /* local Y-M-D */ }

/** Stable 32-bit hash of the day key → the seed every daily is built from. */
export function daySeed(dayKey: string): number { /* xfnv1a(dayKey) */ }

/** The active day key. Today: local device date. Later: server-owned. */
export function currentDayKey(): string {
  return localDayKey();
  // Phase 2b: return serverDayKey ?? localDayKey()  — fetched once, cached.
}
```

Per your call: **local device time now.** When the server owns the daily, `currentDayKey`
starts returning the server's day (with the local value as offline fallback), and *nothing else
changes* — the seed, the shape pick, the streak maths all key off `currentDayKey()`. Note the
known trade-off to revisit at server time: a player who crosses midnight or changes timezone can
currently see a different "today" than the server would; that's acceptable while it's purely
local and comparisons aren't authoritative yet.

The seed is a hash of the *string* (`"2026-08-29"`), not the epoch, so it's readable in logs and
trivially reproducible on the server in any language.

---

## 5. The surprise-shape deck (Divide)

Today's shape pools (`src/lib/shapes/index.ts`) are `regularShapes`, `familiarShapes`
(star/heart/house/arrow/plus) and the seeded `generateRandomShape` (the "mystery shape"). The
daily needs a richer, curated **familiar-object library** so most days are a recognisable thing
and a minority are a mystery:

- **Expand `familiarShapes`** with authored silhouettes: bus, banana, leaf, fish, key, boot,
  cloud, apple, rocket, ice-cream, etc. Each is normalized `[0,1]` points exactly like the
  existing ones — no new machinery.
- **The daily picker** (`buildDailyDivideRound(daySeed)`) draws from a weighted deck: ~70%
  familiar object, ~20% regular polygon, ~10% seeded mystery. The day seed drives the pick, so
  the deck is the same for everyone and doesn't repeat a shape until the deck cycles (seeded,
  no-repeat, reusing the `pickNoRepeat` idea against a persisted "recently used" window later).

**Hard constraint — a clean 2-piece cut must exist.** Per the divide notes, `splitPolygonByPolyline`
returns `null` on anything other than exactly two boundary crossings, so a *deeply* concave
silhouette (a real banana crescent) would get a valid straight cut *rejected*, not scored. So:

- Author daily shapes convex or only *mildly* concave — the "banana" is a plump banana, the
  "boot" a rounded boot — so at least one straight 50/50 cut crosses the outline exactly twice.
- Add a tiny **build-time guard test** over the daily deck: for every shape, assert that a
  brute-forced set of candidate straight cuts finds one that both splits cleanly *and* can reach
  near-50/50. This keeps a cute-but-unsplittable shape from ever shipping as a daily. (Extending
  the splitter to handle multi-crossing cuts is a separate, later piece of work — don't block the
  daily on it.)

---

## 6. Persistence — AsyncStorage now, server-shaped from day one

Add `@react-native-async-storage/async-storage` (the exact swap `docs/02` names) and a new
adapter behind the **existing** `HistoryRepository` interface — so, as promised, **no game code
changes**:

```ts
// src/data/repository.ts
class AsyncStorageHistoryRepository implements HistoryRepository {
  // JSON-serialises GameResult[] under a versioned key: "mini-games/history/v1"
  // On web this is localStorage under the hood (RN Web shim); native uses the real store.
  // save() de-dupes daily records by (gameId, dayKey) — see below.
}
export const historyRepository = new AsyncStorageHistoryRepository();
```

The record is already the wire format. Two small, additive fields make the *same structure*
serve local and server:

```ts
interface GameResult {
  schemaVersion: 2;            // bump: adds the fields below
  // ...all existing fields...
  mode: 'practice' | 'daily';  // NEW — distinguishes a daily attempt
  dayKey?: string;             // NEW — 'YYYY-MM-DD' for daily records (streak key)
  clientId: string;            // NEW — stable per-install id, for later dedupe on upload
  pendingSync?: boolean;       // NEW — true until a server has accepted it
}
```

Why this is the same data local and server:

- **One attempt, then locked.** You play a game's daily *once*. The moment you submit, that
  `(gameId, dayKey)` is done — reopening Daily shows your recorded cut and score in a read-only
  view (§9), never another draw. There is no daily replay at all (practice mode is where you go
  to keep drawing the same kind of shape). `save()` enforces `(gameId, dayKey)` uniqueness
  locally; the server enforces the same `(user, gameId, dayKey)`. Same rule, both sides.
- **The locked view is free** because we already store the raw `stroke`, the round `spec`, and
  the `score` in the `GameResult`. Reopening a completed daily just re-renders the game's
  existing `Reveal` from that stored record — no re-scoring, no new machinery.
- **`clientId` + `dayKey`** give a natural idempotency key, so uploading a local record twice
  (or from two devices) can't create duplicates.
- **On sign-up/login**, migration is just "replay every `pendingSync` local record through the
  `SupabaseHistoryRepository.save()`" — because the shapes are identical, there is no
  transform. Clear `pendingSync` as each is accepted.

`schemaVersion` goes to 2; a one-line migration reads a v1 array and backfills
`mode: 'practice'`, a generated `clientId`, and drops in nothing else.

---

## 7. Streaks — derived, never a separate source of truth

A streak is a **pure reduction over daily records**, so local and server always agree without
syncing a counter:

```ts
// src/lib/daily/streak.ts  (pure, unit-tested)
export interface StreakSummary {
  current: number;   // consecutive days ending today (or yesterday within grace)
  longest: number;
  lastPlayedDayKey?: string;
  playedToday: boolean;
}
export function computeStreak(dailyResults: GameResult[], today: string): StreakSummary
```

- Source of truth = the set of `dayKey`s that have a completed daily. `current` counts back from
  `today` while consecutive days are present; a missed day breaks it (with a one-day grace so a
  late-night player isn't punished — decide grace precisely in review).
- Cache a small `StreakSummary` for instant display, but always recompute from records on load
  so a cache can never drift.
- Because it's derived from the same `GameResult[]`, the number is identical whether the records
  came from AsyncStorage or Supabase. No streak field to migrate, ever.

---

## 8. Share — build the seam now, sockets for socials

The share visual is the point (`docs/05` "shareable score-card image" is Phase 3). Now, build
the *seam* and the *preview*, with socials as visible placeholders:

```ts
// src/lib/share/types.ts
export interface SharePayload {
  gameId: string;
  dayKey: string;
  score: number;
  band: Band;
  subject?: string;      // "bus", "banana" — the shape's name, the talking point
  text: string;          // "Divide in Half · Aug 29 · 92 — I halved the 🚌 mini.games/d"
  // imageRef?: string;   // Phase 3: the rendered PNG card
}

export interface ShareTarget {
  id: 'copy' | 'native' | 'x' | 'instagram' | 'whatsapp';
  label: string;
  available: boolean;              // gates the button state
  share(payload: SharePayload): Promise<void>;
}
```

- **Works today:** `CopyTextTarget` (clipboard) and, where present, the OS `NativeShareTarget`
  (web share sheet / RN Share). So "share how I drew the cut" already does *something* real.
- **Placeholders today:** X / Instagram / WhatsApp targets are registered but
  `available: false` (or no-op with a "coming soon" toast). Wiring a real network later is
  dropping in one implementation — the exact pattern `AdSlot` and `HistoryRepository` already
  use. No screen changes when they turn on.
- **`ShareSheet` component**: renders a **preview** of the attempt by reusing Divide's `Reveal`
  SVG (the shape + your cut), the score, the subject, and the target buttons. The on-screen
  preview is real now; turning it into a downloadable PNG card is the Phase 3 follow-up and slots
  into `imageRef`.

---

## 9. Surface & routing

Daily lives **inside each game**, as a mode — not a separate hub.

- **Daily is a fourth button on the play screen.** `app/play/[gameId].tsx` today shows an
  Easy / Medium / Hard row. For a game with `def.daily`, add **Daily** alongside them as a
  distinct mode (visually set apart — it's not a difficulty, it's *the* challenge). Selecting a
  difficulty runs practice as now; selecting **Daily** runs the seeded one-attempt session.
  - If the daily is **not yet played today**, the button reads "Play today's challenge" and
    starts it (fixed difficulty per §3, `seed = daySeed(currentDayKey())`).
  - If it's **already played**, the button reads "Today — done · 92" and opens the **locked
    read-only view**: the game's `Reveal` re-rendered from the stored `GameResult`, plus Share
    (§8). No draw surface, no re-submit (§6).
- **Menu ordering + tag** (`app/index.tsx`): games that expose a daily **sort to the top** of the
  list, above the games that don't, and each daily-capable card shows a small **tag/icon** (a
  "Daily" chip — the existing `Chip` primitive fits) so the affordance is visible before you tap
  in. (The card can later reflect *done today* vs *play* state; for v1 the tag just marks "has a
  daily".) The sort is a stable partition — daily-capable first, original order within each group.
- Deep-linkable **`/play/<gameId>?mode=daily`** falls out of the existing route for free — no new
  screen file — which also covers `docs/02`'s "daily challenge URL" note without a dedicated hub.
- Practice mode is unchanged. Daily and practice are cleanly split (`docs/05` "Practice vs
  Daily"): unlimited practice under the difficulty buttons, one locked Daily for the streak.

---

## 10. Build order (within Phase 2)

1. **Foundations (no UI risk).** AsyncStorage repository + `schemaVersion: 2` fields
   (`mode`, `dayKey`, `clientId`, `pendingSync`) + v1→v2 migration. `src/lib/daily/schedule.ts`
   (local day key + seed). `src/lib/daily/streak.ts` + tests. Ship silently — practice mode now
   persists across reloads.
2. **Divide daily (the flagship).** `DailySpec` on `GameDefinition`; the expanded familiar-shape
   deck + `buildDailyDivideRound` + the "clean cut exists" guard test; the **Daily mode button**
   on the play screen; the **locked read-only view** re-rendering `Reveal` from the stored record;
   the menu **sort-to-top + Daily tag**; single-round `GameShell` polish. **This is the shippable
   milestone.**
3. **Share seam.** `ShareTarget` interface, `CopyText` + `NativeShare` working, social
   placeholders, `ShareSheet` preview reusing the Reveal SVG.
4. **Second game.** Add Symmetry's `daily` (which now auto-sorts it to the top with a tag and
   gives it its own Daily button — no rotation logic needed). Decide Shapes (memory variant) as
   the third. Re-confirm Midpoint stays a warm-up, not a marquee daily.

Steps 1–3 deliver a real, sticky Divide daily with streaks and sharing on local storage, with
the data already server-shaped. Step 4 is where "which games get a daily" becomes a running,
provable answer rather than a table.

---

## Decisions locked (your call)

- **Daily is a per-game mode**, surfaced as a fourth button on the play screen — not a global
  hub or a rotating single puzzle (§9).
- **Play once, then locked.** Reopening shows your cut + score read-only; no second attempt (§6).
- **Daily-capable games sort to the top of the menu with a Daily tag/icon** (§9).

## Decisions still to lock (quick calls before coding step 2)

- **Streak scope**: with per-game dailies, is the streak **per game** (keep your Divide streak by
  playing Divide) or **global** (played *any* daily today keeps one streak)? Recommend **per
  game** — it matches the per-game mode and rewards depth; a global "days active" number can sit
  alongside it later.
- **Streak grace window**: 0 days (strict) or 1 (forgive one late night)? Recommend 1, revisit at
  server time.
- **Daily difficulty per game**: Divide daily at `medium` (familiar pool) reads as the right
  default; confirm.
