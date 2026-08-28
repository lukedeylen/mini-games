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

  const round = rounds[index];
  const total = aggregate(results.map((r) => r.score.total));

  const submit = (stroke: Stroke, size: Size) => {
    if (phase !== 'draw') return;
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

  return { rounds, index, round, phase, results, lastScore, lastStroke, total, submit, next };
}
