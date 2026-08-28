# 05 — Roadmap & Ideas

## Phased plan

### Phase 1 — Playable browser demo (now)
- Expo + RN Web project scaffolded per `docs/02`.
- Theme + tokens + primitives + feedback components in Storybook.
- `GameShell` + `DrawingSurface` loop working.
- Three games — **Line**, **Shapes**, and **Divide in Half** — 5 rounds, 3 difficulties,
  full scoring + reveal each.
- Shape assets in `src/lib/shapes`: regular polygons, a familiar-object silhouette library,
  and a **seeded** random irregular-polygon generator (powers Divide's difficulty + future
  Daily). Plus the `areaSplitByLine` geometry helpers.
- In-memory history → results screen shows total, per-round breakdown, best + average.
- Placeholder `AdSlot`s in the three sensible spots.
- Menu listing the Geometry category.

**Definition of done:** a stranger can open the URL on a phone, play both games without
instructions, and the score reveal makes them smile and want another go.

### Phase 2 — Retention engine
- Native builds (EAS), haptics on native.
- Persistence: AsyncStorage → Supabase + accounts (the `HistoryRepository` swap).
- **Daily Challenge**: one seeded set per day, same for everyone → **streaks** + a
  share-able result. This is the single biggest retention lever; prioritise it.
- Personal bests, per-metric progress over time.
- Real ad network + frequency capping behind the existing `AdSlot`.

### Phase 3+ — Breadth & social
- More games (below) and eventually more categories.
- Shareable score-card **image** (the NYT-emoji-grid equivalent, but a little geometry card).
- "Ghost of your best run" replay overlay (we already store raw strokes).
- Leaderboards (friends first), remote-config scoring weights (tune without a release).

---

## More Geometry games (backlog — all fit the one-stroke framework)

- **Angle** — "Draw a 60° angle." Two segments from one pivot in a single stroke; score the
  angle between them. (Reuses line-fit twice.)
- **Bisect** — a segment or angle is shown; draw the line that halves it. Scores position +
  angle. (New metric: Position — already anticipated in the framework.)
- ~~**Midpoint / Centre**~~ — **built.** Tap or a tiny stroke to mark the centre of a shown
  shape; pure distance-to-true-centre scoring, the fastest game in the set. See `docs/03`
  (Game 5).
- ~~**Symmetry**~~ — **built.** A half-shape is shown; draw its mirror across a shown axis,
  scored on how well the drawn half mirrors the given half. See `docs/03` (Game 4).
- **Scale** — "Draw this shape twice as big." Reuses shape scoring + a size-ratio metric.
- **Rotate** — "Draw this shape rotated 90°." Shape scoring + orientation metric.
- **Trace-from-memory** — a polygon flashes for 1s then hides; reproduce it. Adds a memory
  twist to shape scoring; very daily-able.
- **Longest straight line** — pure straightness + length; a satisfying "how steady is your
  hand" palate-cleanser.
- *(Divide in Half — promoted to Phase 1. See `docs/03-GAMES-AND-SCORING.md`.)*

Each of the above is: a `createRounds`, a pure `score` composed from existing geometry
helpers, a `Reference`, and a `Reveal`. That's the whole point of the harness.

## Beyond Geometry (future categories, same engine)
- **Estimation** — one-tap/one-drag guesses (length, angle, count, proportion) with the same
  reveal-the-truth animation.
- **Steadiness / motor** — trace a path without touching the edges; timing/precision.
- **Perception** — match a colour, bisect a gradient, align to true vertical.

These are noted only to show the framework scales; Geometry is the focus until it's great.

---

## Feature ideas worth flagging

- **Daily Challenge + streak** (Phase 2) — the proven habit mechanic; the whole data model
  already supports seeded, reproducible rounds. Highest-leverage single feature.
- **"How close were you" always-on** — the reveal is the product; keep investing there
  (better overlays, the metric coaching lines) before adding chrome.
- **Practice vs Daily** split — unlimited practice for skill-building, one Daily for the
  streak. Keeps ads/retention healthy without nagging.
- **Haptic feedback** on native at the score reveal beats — cheap delight.
- **Adaptive difficulty hint** — if a player consistently scores >95 on Medium, gently
  suggest Hard. (Data's already there.)
- **Accessibility as a feature** — the number+shape+word feedback (not colour alone) is
  genuinely better for everyone, not just a compliance checkbox.

## Open questions to revisit
- Aggregate score = **sum** or **average** of 5 rounds? (Average reads cleaner as "you drew
  at 87%"; lean average unless playtests prefer a bigger number.)
- Gaussian σ starting values — tune against real strokes in Phase 1 playtests.
- Restyle vs Tamagui — commit after building the first few primitives (`docs/02`).
- Do we want a shared **Daily** across all games or **per-game** dailies? (Start per-game.)
