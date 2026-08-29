import { useMemo, useState } from 'react';
import type { Stroke } from '@/lib/stroke';
import type { GameDefinition, BaseRound, DifficultyId, RoundScore, Size } from './types';
import { aggregate, makeId, type GameResult, type RoundResult } from '@/data/models';
import { historyRepository } from '@/data/repository';

export type Phase = 'draw' | 'reveal' | 'done';

export interface Session<TRound extends BaseRound> {
  rounds: TRound[];
  index: number;
  round: TRound;
  phase: Phase;
  results: RoundResult[];
  lastScore?: RoundScore;
  lastStroke?: Stroke;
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
  seed?: number,
): Session<TRound> {
  const rounds = useMemo(() => def.createRounds(difficulty, seed), [def, difficulty, seed]);
  const startedAt = useMemo(() => new Date().toISOString(), []);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('draw');
  const [results, setResults] = useState<RoundResult[]>([]);
  const [lastScore, setLastScore] = useState<RoundScore | undefined>();
  const [lastStroke, setLastStroke] = useState<Stroke | undefined>();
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
    setResults((prev) => [...prev, result]);
    setLastScore(score);
    setLastStroke(stroke);
    setPhase('reveal');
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
    // Finished — assemble and persist the save-ready record.
    setPhase('done');
    const gameResult: GameResult = {
      schemaVersion: 1,
      id: makeId(),
      gameId: def.id,
      difficulty,
      seed,
      startedAt,
      finishedAt: new Date().toISOString(),
      rounds: results,
      total: aggregate(results.map((r) => r.score.total)),
    };
    void historyRepository.save(gameResult);
  };

  return { rounds, index, round, phase, results, lastScore, lastStroke, invalidHint, total, submit, next };
}
