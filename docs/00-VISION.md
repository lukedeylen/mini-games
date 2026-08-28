# 00 — Vision

## The one-liner

A home for **short, tactile puzzle games you play with one finger** — quick enough for a
queue or a coffee, satisfying enough to come back to daily. The first category is
**Geometry**, where the fun is drawing something and finding out how close to perfect you
got, with the app *showing its working* in a way that feels like a reward, not a report.

## Why this, why now

The daily-puzzle habit (Wordle, the NYT Games app, Connections) proved that tiny, elegant,
repeatable games earn a place on the home screen. Most of them are word/number based. Very
few are **motor / spatial** — games about *doing* a precise physical thing with your hand.
Touchscreens are perfect for that and largely unexploited. "Draw a perfect circle" is a
meme for a reason; we turn that instinct into a polished, scored, daily-able product.

## Who it's for

Anyone with thirty spare seconds and a competitive streak. No instructions needed — you
see a prompt, you draw, you get a score. The skill ceiling is real (getting from 85 to 98
is genuinely hard), which is what sustains replay.

## Product principles

1. **One-finger, one-motion.** Every round is a single gesture. This constraint is the
   product's identity — it keeps play instant, fair, and portable to any touch device. When
   the finger lifts, the round is over. We design *everything* around this.

2. **Show the maths, make it delightful.** The score is never a mystery number. We animate
   *how* we measured — the angle arc, the ghost of the perfect shape, the wobble ribbon,
   the per-metric bars. Transparency is the entertainment. Players should learn *why* they
   scored 87 and feel they know how to get 92 next time.

3. **Calm, spacious, confident.** Refined minimal. Lots of whitespace, one bold accent,
   restrained motion. The geometry does the visual heavy lifting. It should feel like a
   well-made tool, not a carnival.

4. **Fair, deterministic, explainable.** Same input → same score, always. Scoring is pure
   maths on the points you drew. No hidden randomness in judging (randomness only picks the
   prompts). This also makes a future *daily challenge* (same puzzle for everyone) trivial.

5. **Portable by construction.** Web today, native tomorrow, from one codebase. We never
   let a web-only shortcut leak into the game logic.

6. **Respect the player's attention.** Ads support the app but never interrupt a stroke,
   never take over the screen, never pop up unprompted. If an ad appears, the player was
   already at a natural pause (a menu, an instruction sheet, a results screen).

## The feel we're chasing

- The **draw** is buttery — the stroke follows the finger with zero perceptible lag.
- The **reveal** is the payoff — a beat of anticipation, then the maths animates in and the
  score counts up. This is the moment we spend our animation budget on.
- The **loop** is frictionless — 5 rounds, a satisfying total, and a one-tap "play again."
- Nothing blocks, nothing nags, nothing is more than a thumb-reach away.

## Monetization philosophy (ads)

Revenue comes from **non-invasive, clearly-labelled ads at natural pauses**. Rules:

- **Never** a pop-up-as-ad, never a full-screen takeover whose only content is an ad.
- Ads live where the player is *already stopped*: the menu, the "how to play" sheet
  (explicitly fine to co-locate with instructions), and the results screen.
- **Never between rounds** — that would break the one-finger flow, which is sacred.
- At most one interstitial-style moment, and only *after* a complete game (all 5 rounds),
  frequency-capped — and even then, styled as content, not a hijack.
- Every ad is visually a card in our system and labelled "Ad", so trust is never eroded.

In Phase 1 these are **labelled placeholder boxes** (`<AdSlot>`), so we can validate that
the placements feel right before wiring a real ad network. See
`docs/02-TECH-ARCHITECTURE.md` for the plumbing.

## What success looks like

- **Phase 1 (now):** a browser demo with a clean menu and two genuinely fun, fair,
  beautiful-to-watch games, that already produces save-ready score data and has ad slots in
  sensible places.
- **Phase 2:** native builds, persistence + accounts, a **daily challenge** with streaks,
  and personal bests — the retention engine.
- **Phase 3+:** more categories, social score-cards, and a growing library where each new
  game slots into the existing harness in days, not weeks.

## Non-goals (for now)

- No accounts, login, or server in Phase 1 (but data is shaped for it — see the data model).
- No multiplayer, no chat, no leaderboards yet (daily-challenge streaks come first).
- No sound-heavy or flashy aesthetic — restraint is a feature.
- No games that need more than one finger or more than one motion per round.
