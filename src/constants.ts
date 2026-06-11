import type { PositionKey, GameState } from './types';

export const POSITIONS: PositionKey[] = ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'];

export const NUM_INNINGS = 4;

export const POSITION_LABEL: Record<PositionKey, string> = {
  P: 'Pitcher',
  C: 'Catcher',
  '1B': '1st Base',
  '2B': '2nd Base',
  '3B': '3rd Base',
  SS: 'Shortstop',
  LF: 'Left Field',
  CF: 'Center Field',
  RF: 'Right Field',
};

// Field coords as [left%, top%] — bird's-eye view, home plate at bottom
export const POSITION_COORDS: Record<PositionKey, [number, number]> = {
  CF:  [50, 9],
  LF:  [11, 22],
  RF:  [89, 22],
  SS:  [34, 50],
  '2B': [61, 43],
  '3B': [22, 63],
  '1B': [78, 63],
  P:   [50, 60],
  C:   [50, 82],
};

// SVG diamond path: C -> 1B -> 2B -> 3B -> close (percentages mapped to viewBox 100x100)
export const DIAMOND_POINTS = '50,82 78,63 50,43 22,63';

export const INITIAL_STATE: GameState = {
  players: [],
  lineups: [{}, {}, {}, {}],
  battingOrder: [],
};
