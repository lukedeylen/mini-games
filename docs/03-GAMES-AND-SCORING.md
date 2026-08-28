# 03 — Games & Scoring

This doc defines the shared **game framework**, the two launch games (**Line**, **Shapes**),
exactly **how each is scored**, how we **show the maths** in the reveal, and the
**difficulty** system. The scoring maths here is the spec the pure functions in
`src/games/<id>/scoring.ts` implement.

---

## The shared loop (every game)

1. **Menu → How-to sheet → difficulty pick → Start.**
2. A game is **5 rounds**. Each round: a **prompt** + a **reference** drawn on the canvas.
3. Player draws **one stroke, one finger**. The pointer lifting **ends the round**.
4. The stroke is scored by a **pure function** → a `RoundScore` with per-metric sub-scores.
5. The **reveal** animates the measurement (the fun part), then the composite score.
6. After 5 rounds → **results screen** with total, per-round breakdown, best/avg, replay.

`GameShell` owns steps 2–6. A game only supplies: how to make rounds, how to draw the
reference, the pure `score()`, and the reveal overlay. This is the reusability contract from
`docs/02` and `docs/04`.

### Scoring primitives (shared, in `src/games/_engine/scoring.ts`)

We reuse the same building blocks so scores *feel* consistent across games:

- **Tolerance falloff** — turn an error into 0–100. We use a **linear falloff**:
  `score = 100 * (1 − error/tol)` (clamped to 0), where `tol` (the error at which the metric
  hits 0) comes from difficulty. This was a deliberate switch from a Gaussian curve: Gaussian
  is *flat at the top* (so being 1–2° off still scored ~100 — perfect wasn't earned) and then
  falls off a cliff with a *compressed tail* (so a decent-but-imperfect attempt was punished
  and clearly-different results scored almost the same). Linear has a real slope from the very
  top — so 100 demands a near-flawless stroke — and grades **evenly** through the middle, so a
  good attempt is rewarded and you can feel the gap between good, okay, and poor. Example
  (medium `tolAngleDeg` 20): 2° ≈ 92, 5° ≈ 81, 10° ≈ 63.
- **Weighted composite** — `total = Σ(metricᵢ × weightᵢ)`, weights sum to 1, defined per
  prompt. Every metric is 0–100 so the composite is too.
- **Bands** — `great ≥ 90`, `good 60–89`, `off < 60`. Drives the feedback colour + word.

All geometry helpers (`fitLine`, `fitCircle`, `detectCorners`, `polygonAngles`, …) live in
`src/lib/geometry` and are shared — a game's scoring file is mostly *composition* of these.

---

## Game 1 — Line

**Prompt examples:** *Draw a line **parallel** to this one* · *…**perpendicular**…* ·
(harder) *Draw a line at **45°*** · *Match this **angle*** · *Draw the **horizontal/vertical***.

**Reference:** one straight line segment at some angle, drawn in ink on a faint grid.

**Input:** one stroke. We reduce it to a best-fit straight line.

### How we measure

1. **Fit the player's line.** Run **linear least-squares** over the sampled points to get
   the best-fit line and its **angle θ_user**. (Use total-least-squares / PCA on the point
   cloud so vertical lines don't blow up the slope.)
2. **Compute the target angle θ_target** from the prompt:
   - *Parallel* → θ_target = θ_reference
   - *Perpendicular* → θ_target = θ_reference ± 90°
   - *Match angle* → θ_reference

   **Fixed-angle rounds work differently** (they need a defined vertex + up-direction, or
   "45°" is ambiguous — and screen-Y points *down*, which otherwise flips the intuitive
   sense). We show a horizontal **guide with a vertex dot** at its left end and ask for a ray
   opening *N° above the guide*. The player's ray direction is taken from the vertex to the
   stroke endpoint **farthest from it**, so scoring is independent of which way they dragged;
   we then compare the angle-above-the-guide to the target. This is the fix for the
   "only works drawn right-to-left" bug.
3. **Angular error** = the smallest difference between θ_user and θ_target, taken **mod
   180°** (a line has no direction — drawing it "backwards" is fine).

### Metrics → score

| Metric | What it measures | How | Weight (parallel/perp) |
| --- | --- | --- | --- |
| **Angle** | How close to the target angle | Linear falloff on angular error (tol from difficulty) | **0.75** |
| **Straightness** | How straight your drag was | Mean perpendicular distance of points from the fit line ÷ line length → falloff | **0.25** |

(For placement-sensitive prompts we'd add a **Position** metric — not needed for
parallel/perpendicular since a parallel line is correct anywhere.)

`total = 0.75·angle + 0.25·straightness`.

### The reveal — "show the maths"

- Draw the raw stroke (accent), then **snap it to its fitted line**; the gap between raw and
  fit becomes a faint **deviation ribbon** → that *is* the straightness score, made visible.
- Draw an **angle arc** from the reference direction to the player's line, with the degree
  reading counting up: **"3° off parallel."** A subtle **target wedge** shows the acceptable
  range for the current difficulty — the player sees whether they landed inside it.
- **MetricBars** fill (Angle, Straightness), then the **ScoreDial** counts up to the total.

---

## Game 2 — Shapes

**Prompt examples:** *Draw a **square*** · *Draw a **circle*** · (harder) *equilateral
**triangle***, *regular **pentagon***.

**Reference:** just the prompt + an empty framed canvas (you draw from scratch). Easy mode
may show a faint size guide; see difficulty.

**Input:** one continuous stroke. We **close** it (connect last point → first) and work
from the closed path + its **centroid**.

### Circle scoring

1. **Fit the best circle** to the points via **least-squares circle fit** (Kåsa /
   algebraic fit) → centre `(cx, cy)` and radius `R`.
2. Metrics:

| Metric | Measures | How | Weight |
| --- | --- | --- | --- |
| **Roundness** | Is it actually circular? | For each point, radial distance to centre; **CV = std(r)/mean(r)**. Lower = rounder → falloff. | 0.6 |
| **Closure** | Did the ends meet? | Gap(start,end) ÷ perimeter → falloff. | 0.2 |
| **Smoothness** | No wobbles/corners | Variance of turning angle along the stroke → falloff. | 0.2 |

- A neat single-number sanity check we can also surface: the **isoperimetric ratio**
  `4π·Area / Perimeter²` (= 1.0 for a perfect circle). Great as a "circularity" readout.

**Reveal:** overlay the **fitted ideal circle** (ghost). Fan **radius spokes** from the
centre; colour each by how far that point was from `R` (the deviation ramp) → you literally
see the wobble. Shade the **ribbon** between your stroke and the ideal. Then MetricBars + dial.

### Square scoring

1. **Find 4 corners.** Simplify the closed stroke (Ramer–Douglas–Peucker) to ~4 dominant
   vertices, *or* fit the **minimum-area bounding rectangle** and match points to it. Corners
   = the 4 vertices; edges = the 4 sides between them.
2. Metrics:

| Metric | Measures | How | Weight |
| --- | --- | --- | --- |
| **Right angles** | Corners ≈ 90° | Mean \|interiorAngleᵢ − 90°\| → falloff. | 0.35 |
| **Equal sides** | All sides same length | **CV of the 4 side lengths** (std/mean) → falloff. | 0.30 |
| **Straight edges** | Sides are straight, not bowed | Mean deviation of edge points from the straight corner-to-corner line → falloff. | 0.20 |
| **Closure** | Ends met | Gap ÷ perimeter → falloff. | 0.15 |

(Orientation is **not** scored for a plain square — a tilted square is still a square.
Hard mode can add an *Upright* metric if the prompt says "axis-aligned".)

**Reveal:** overlay the **ideal square** (the best-fit rotated square) as a ghost. Put
**angle markers** at each corner showing its degrees; **tick the side lengths** so unequal
sides are obvious. Colour edges by straightness (deviation ramp). MetricBars (Right angles ·
Equal sides · Straight edges · Closure) then the dial.

### Triangle (equilateral) — same pattern

Detect 3 corners; metrics = **60° angles**, **equal sides** (CV), **straight edges**,
**closure**. Reveal overlays the ideal equilateral triangle + angle/side markers. This shows
how the framework generalises: *N-gon scoring is one parameterised routine* (target interior
angle = `(N-2)·180/N`, expect `N` equal sides). Pentagon/hexagon come nearly free in Hard.

---

## Game 3 — Divide in Half

**Prompt:** *Cut this shape into two equal halves.* A filled shape is shown; the player
draws **one straight cut** (one stroke) that splits it as evenly as possible by **area**.

This is the star of the set: instantly understood, deceptively hard, and very shareable.
It's the inverse of the other games — the shape is *given*, and you judge a *cut* rather
than a drawing.

### How we measure

1. **Everything is a polygon.** Every shape — regular, familiar-object, or random — is
   represented as a normalized polygon (a circle is just a high-resolution one). This lets a
   single routine score every shape, convex or concave.
2. **Fit the cut line.** Reduce the stroke to its best-fit straight line (same total-least-
   squares fit as the Line game), then treat it as an **infinite line** dividing the plane
   into two half-planes.
3. **Split the area.** Clip the shape polygon to each half-plane (Sutherland–Hodgman) and
   take each piece's area (shoelace). Using half-planes (not "pieces") means concave shapes
   that a line crosses more than twice are still scored cleanly: it's simply *all area on one
   side* vs *the other*.
4. **Balance error** = `|A_left − A_right| / A_total` (0 = a perfect halving).

### Metrics → score

| Metric | Measures | How | Weight |
| --- | --- | --- | --- |
| **Balance** | Are the two halves equal? | Linear falloff on balance error (tol from difficulty). | **0.85** |
| **Straightness** | A clean, confident cut | Mean perpendicular distance of points from the fit line ÷ length → falloff. | **0.15** |

`total = 0.85·balance + 0.15·straightness`. Cut **orientation and position are free** — any
line that halves the area is perfect, which is exactly what makes symmetric shapes easy and
lopsided shapes brutal. (Straightness weight is deliberately small; it can drop to 0 if
playtests say the cut should be judged purely on the split.)

*Edge case:* a line that misses the shape puts all area on one side → balance ≈ 0 naturally,
no special handling. Copy can nudge gently: *"Your cut missed the shape."*

### The reveal — "show the maths"

- Snap the stroke to its fitted cut line and **extend it across the shape**.
- **Flood the two regions** in two tints and count up the split: **"53% / 47%."**
- Signature visual: a **balance beam** — the shape's two halves sit on a seesaw that tips
  toward the heavier side, then settles; how level it lands *is* the score. Perfectly on-
  theme for "divide in half," and it makes area-imbalance viscerally readable.
- **MetricBars** (Balance · Straightness) then the **ScoreDial**.

### Shape sources (drives difficulty)

All authored/generated as normalized polygons in `src/lib/shapes`:

- **Regular** — square, circle, triangle, regular pentagon/hexagon. Symmetric; easy to
  eyeball a bisector.
- **Familiar objects** — a hand-authored library of recognizable silhouettes (star, heart,
  house, tree, key, apple, arrow, cat…). Irregular, but recognition gives the player *some*
  intuition — a natural middle difficulty and a big source of charm.
- **Random** — a **seeded** generator (radial method: N angles, randomized radii, optional
  concavity) producing valid simple polygons with no intuitive symmetry. Seeding means a
  future Daily Challenge is reproducible for everyone.

New geometry helpers this game needs (all pure, in `src/lib/geometry`): `polygonArea`
(shoelace), `clipPolygonToHalfPlane` (Sutherland–Hodgman), `areaSplitByLine`. The familiar
library + random generator live in `src/lib/shapes`.

---

## Game 4 — Symmetry

**Prompt:** *Draw the mirror image across the line.* A **half-shape** is shown as an open
outline on one side of a centre **axis** (a dashed line down the middle, or across it); the
player draws the missing mirrored half in one stroke so the two halves complete a symmetric
shape.

**Reference:** the given half (an open polyline, in ink) + the dashed axis. The half's two
ends sit **on** the axis, so a correct mirror closes the shape where they meet.

**Input:** one stroke — the player's attempt at the mirrored half.

### How we measure

1. **Build the ideal mirror.** Reflect the given half across the axis (vertical → reflect x;
   horizontal → reflect y) to get the exact curve the player is chasing.
2. **Mirror match.** Resample both the player's stroke and the ideal mirror to a common point
   count and take the **symmetric chamfer distance** between them (mean nearest-distance each
   way), normalized by the whole shape's extent. This is "how well your half mirrors the
   given half," and it's direction-agnostic (drawing the curve either way round is fine).
3. **Axis anchors.** Compare the stroke's two **endpoints** to the ideal endpoints (the points
   on the axis where the shape closes), order-independent — rewarding a half that actually
   meets the axis where it should.

### Metrics → score

| Metric | Measures | How | Weight |
| --- | --- | --- | --- |
| **Mirror** | Does your curve match the true reflection? | Chamfer(player, ideal) ÷ shape extent → falloff. | **0.70** |
| **Axis anchors** | Did your ends meet the axis at the join points? | Mean endpoint gap ÷ shape extent → falloff. | **0.30** |

`total = 0.70·mirror + 0.30·anchors`.

**Reveal:** keep the player's stroke on screen, then overlay the **ideal mirror** (dashed,
band-coloured) beside the given half and the axis — the gap between the two curves *is* the
mirror score. A "Npx off the mirror" readout counts the deviation. MetricBars (Mirror · Axis
anchors) then the dial.

New geometry helpers (pure, in `src/lib/geometry/curve.ts`): `resampleOpen`,
`pointToPolylineDist`, `polylineChamfer`. Half-shape templates live in the game's scoring
file and are reused across both axes (a left-half template is transposed into a top-half for
horizontal-axis rounds).

---

## Game 5 — Midpoint

**Prompt:** *Tap the centre of the shape.* A filled shape is shown; the player **taps** where
they think the centre is. The fastest, simplest game in the set — pure distance-to-centre, and
the only game that isn't a drag.

**Reference:** the filled shape (same rendering as Divide).

**Input:** a single **tap** (a tiny stroke also works). This is the first game to use the
shell's `input: 'tap'` mode — `DrawingSurface` completes the round on a one-point tap instead
of requiring a ≥2-point drag, and shows a dot where the finger lands. The **mark** is the
centroid of the tap's point(s); the **true centre** is the shape's **area centroid** (centre
of mass). Scoring still receives a normal `Stroke` (a tap is a one-point stroke), so the pure
`score()` is unchanged and fully testable.

### How we measure

Distance from the mark to the true centre, normalized by the shape's **equivalent radius**
`R = √(area/π)` so the difficulty means the same thing at any shape size.

| Metric | Measures | How | Weight |
| --- | --- | --- | --- |
| **On centre** | How close to the true centre? | Linear falloff on (mark→centre distance ÷ R). | **1.0** |

The x/y offset is kept in `detail` to drive the reveal (which way you missed), but the score
itself is the single, honest distance.

**Reveal:** outline the shape, drop a **crosshair** on the true centre and an accent **dot**
on the player's mark, join them with a dashed line, and read out "Npx from centre." The dial
counts up. (For concave shapes the centroid can sit outside the outline — that's correct, and
part of what makes Hard hard.)

Reuses the Divide shape pools (`regular` / `familiar` / `random` in `src/lib/shapes`) and
`polygonCentroid` / `polygonArea` from `src/lib/geometry`.

---

## Difficulty modes

Difficulty is **data, not code branches** — a config object per game/level. Same scoring
code, different knobs. General shape:

```ts
interface Difficulty {
  id: 'easy' | 'medium' | 'hard';
  tol: Record<string, number>;     // linear-falloff tolerance per metric (smaller = stricter)
  prompts: string[];               // which prompts are in the pool
  showGuide?: boolean;             // faint helper outline / target zone
  targetSize?: 'any' | 'fixed';    // must you match a size?
  timeLimitMs?: number;            // optional per-stroke limit (hard only)
}
```

### Line

| | Easy | Medium | Hard |
| --- | --- | --- | --- |
| Prompts | parallel, horizontal, vertical | + perpendicular, match-angle | + fixed odd angles (30°/45°), rotated/short references |
| Angle σ | wide (very forgiving) | medium | tight |
| Extras | visible target wedge | — | no wedge; optional per-stroke time limit |

### Shapes

| | Easy | Medium | Hard |
| --- | --- | --- | --- |
| Shapes | square, circle | + triangle | + pentagon/hexagon, "axis-aligned" variants |
| Tolerances (σ) | wide | medium | tight |
| Extras | faint size guide + larger target | no guide | no guide; may require a target size/orientation |

### Divide in Half

| | Easy | Medium | Hard |
| --- | --- | --- | --- |
| Shapes | regular convex (square, circle, triangle, regular polygons) | familiar-object silhouettes (recognizable, some intuition) | seeded random irregular / concave polygons |
| Balance σ | wide | medium | tight |
| Extras | often symmetric → gentle | recognition helps | no symmetry to lean on |

### Symmetry

| | Easy | Medium | Hard |
| --- | --- | --- | --- |
| Templates | simple halves (triangle, leaf, arc) | + bell, bracket | + spike; concave halves |
| Axis | vertical only | vertical + horizontal | vertical + horizontal |
| Tolerances (σ) | wide | medium | tight |

### Midpoint

| | Easy | Medium | Hard |
| --- | --- | --- | --- |
| Shapes | regular convex (obvious centre) | familiar silhouettes | seeded random irregular / concave |
| Distance σ | wide | medium | tight |

**Design rule:** a metric's *weights* stay the same across difficulties (so the *meaning* of
a good square is constant); only the **`tol` tolerances** and the **prompt pool** change. This
keeps scores comparable and the game learnable.

---

## Scoring feel — deliberate choices (open to challenge)

- **Linear falloff over Gaussian:** perfect must be *earned* (a real slope from the top, no
  free plateau) and the mid-range grades evenly (no compressed tail crushing decent attempts).
  If playtests say a tier feels too generous, lower its `tol`; too punishing, raise it. Weights
  + `tol` are the tuning surface. (A Gaussian version remains in `_engine/scoring.ts` if we ever
  want a per-metric curve experiment.)
- **Composite of transparent sub-scores, not one opaque metric:** the breakdown *is* the
  entertainment and the coaching ("your sides were uneven"), and it future-proofs analytics.
- **Raw stroke stored:** lets us re-score after tuning without re-collecting play data, and
  powers replays/ghosts later.
- **Orientation/position generally unscored** unless the prompt demands it — we score the
  *concept* (a square, a parallel line), not incidental placement, which feels fairer.

Every weight and σ in this doc is a **starting proposal**, meant to be tuned against real
strokes. Put changes behind golden-fixture tests (perfect input ≈ 100, known-bad ≈ low) so
tuning never silently regresses.
