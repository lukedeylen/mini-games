import { useMemo, useState } from 'react';
import type { Stroke } from '@/lib/stroke';
import type { GameDefinition, BaseRound, DifficultyId, RoundScore, Size } from './types';
import { aggregate, makeId, type GameResult, type RoundResult, type GameMode } from '@/data/models';
import { getClientId } from '@/data/clientId';
import { historyRepository } from '@/data/repository';

export type Phase = 'draw' | 'reveal' | 'done';

/** How this session was launched — practice (difficulty) or the seeded daily. */
export interface SessionOptions {
  seed?: number;
  mode?: GameMode;
  /** 'YYYY-MM-DD' for a daily run — persisted on the record and used for the one-a-day lock. */
  dayKey?: string;
}

export interface Session<TRound extends BaseRound> {
  rounds: TRound[];
  index: number;
  round: TRound;
  phase: Phase;
  results: RoundResult[];
  lastScore?: RoundScore;
  lastStroke?: Stroke;
  /** The finalized, saved record — set the moment the last round is scored (daily done view). */
  lastResult?: GameResult;
  /** Set when the last stroke failed the game's validate() — the round was not consumed. */
  invalidHint?: string;
  total: number;
  submit: (stroke: Stroke, size: Size) => void;
  next: () => void;
}

/** Drives one playthrough of any game: rounds, scoring transition, aggregation, save. */
export function useGameSession<TRound extends BaseRound>(
  def: GameDefinition<TRound>,
  difficulty: DifficultyId,
  opts: SessionOptions = {},
): Session<TRound> {
  const { seed, mode = 'practice', dayKey } = opts;
  const rounds = useMemo(() => {
    // A daily builds its own (usually single) round from the day seed; practice uses the
    // normal difficulty rounds. A game without a `daily` spec can never enter daily mode.
    if (mode === 'daily' && def.daily) return def.daily.build(seed ?? 0);
    return def.createRounds(difficulty, seed);
  }, [def, difficulty, seed, mode]);
  const startedAt = useMemo(() => new Date().toISOString(), []);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('draw');
  const [results, setResults] = useState<RoundResult[]>([]);
  const [lastScore, setLastScore] = useState<RoundScore | undefined>();
  const [lastStroke, setLastStroke] = useState<Stroke | undefined>();
  const [lastResult, setLastResult] = useState<GameResult | undefined>();
  const [invalidHint, setInvalidHint] = useState<string | undefined>();

  const round = rounds[index];
  const total = aggregate(results.map((r) => r.score.total));

  const submit = (stroke: Stroke, size: Size) => {
    if (phase !== 'draw') return;
    // Optional validity gate: an invalid stroke does not consume the round — the player
    // sees a hint and redraws. Games without validate() score every stroke as before.
    if (def.validate) {
      const verdict = def.validate(stroke, round, size);
      if (!verdict.ok) {
        setInvalidHint(verdict.hint);
        return;
      }
    }
    setInvalidHint(undefined);
    const score = def.score(stroke, round, size);
    const result: RoundResult = { index, prompt: round.prompt, spec: round, stroke, score };
    const nextResults = [...results, result];
    setResults(nextResults);
    setLastScore(score);
    setLastStroke(stroke);
    setPhase('reveal');

    // Finished on the last round — assemble and persist the save-ready record. Built from
    // nextResults (not the async state) so a one-round daily saves its single result correctly.
    if (index >= rounds.length - 1) {
      const gameResult: GameResult = {
        schemaVersion: 2,
        id: makeId(),
        gameId: def.id,
        difficulty,
        mode,
        dayKey,
        seed,
        clientId: getClientId(),
        pendingSync: true,
        startedAt,
        finishedAt: new Date().toISOString(),
        rounds: nextResults,
        total: aggregate(nextResults.map((r) => r.score.total)),
      };
      setLastResult(gameResult);
      void historyRepository.save(gameResult);
    }
  };

  const next = () => {
    if (index < rounds.length - 1) {
      setIndex((i) => i + 1);
      setLastScore(undefined);
      setLastStroke(undefined);
      setInvalidHint(undefined);
      setPhase('draw');
      return;
    }
    setPhase('done');
  };

  return { rounds, index, round, phase, results, lastScore, lastStroke, lastResult, invalidHint, total, submit, next };
}
