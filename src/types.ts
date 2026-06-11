export interface Player {
  id: string;
  name: string;
  present: boolean;
  avg: string;
  ops: string;
}

export type PositionKey = 'P' | 'C' | '1B' | '2B' | '3B' | 'SS' | 'LF' | 'CF' | 'RF';

export type InningLineup = Partial<Record<PositionKey, string>>;

export interface GameState {
  players: Player[];
  lineups: [InningLineup, InningLineup, InningLineup, InningLineup];
  battingOrder: string[];
}

export type TabId = 'roster' | 'lineup' | 'batting';
