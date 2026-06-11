import { POSITIONS } from '../constants';
import type { Player, InningLineup, PositionKey, GameState } from '../types';
import InningPanel from './InningPanel';

interface Props {
  players: Player[];
  lineups: GameState['lineups'];
  playingTime: Record<string, number>;
  onUpdateLineup: (inningIdx: number, lineup: InningLineup) => void;
  onAssignPosition: (inningIdx: number, position: PositionKey, playerId: string | null) => void;
}

export default function LineupTab({ players, lineups, playingTime, onUpdateLineup }: Props) {
  const present = players.filter(p => p.present);

  return (
    <div className="px-3 py-4 space-y-4">
      {/* Playing time summary */}
      <div className="bg-field-base rounded-xl p-3 border border-field-mid">
        <h2 className="text-[10px] font-bold tracking-widest text-green-600 uppercase mb-2">
          Speeltijd (innings)
        </h2>
        <div className="flex flex-wrap gap-1.5">
          {present.length === 0 && (
            <span className="text-xs text-green-800">Geen spelers aanwezig.</span>
          )}
          {present.map(p => {
            const count = playingTime[p.id] ?? 0;
            return (
              <div
                key={p.id}
                className={`flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold ${
                  count === 0 ? 'bg-red-900 text-red-300' : 'bg-field-mid text-green-300'
                }`}
              >
                <span>{p.name}</span>
                <span className={`font-mono ${count === 0 ? 'text-red-400' : 'text-green-500'}`}>
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Inning panels */}
      {lineups.map((lineup, idx) => (
        <InningPanel
          key={idx}
          inningIdx={idx}
          lineup={lineup}
          players={players}
          playingTime={playingTime}
          onUpdateLineup={onUpdateLineup}
        />
      ))}

      {present.length === 0 && (
        <p className="text-center text-green-700 text-sm py-4">
          Markeer spelers als aanwezig in Roster.
        </p>
      )}
    </div>
  );
}
