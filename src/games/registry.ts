import type { GameDefinition } from './_engine/types';
import { lineGame } from './line';
import { shapesGame } from './shapes';
import { divideGame } from './divide';
import { symmetryGame } from './symmetry';
import { midpointGame } from './midpoint';

/** Every game the menu shows. Register a new game here to make it appear. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const games: GameDefinition<any>[] = [lineGame, shapesGame, divideGame, symmetryGame, midpointGame];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getGame(id: string): GameDefinition<any> | undefined {
  return games.find((g) => g.id === id);
}
