import { useState } from 'react';
import type { Player } from '../types';

interface Props {
  players: Player[];
  playingTime: Record<string, number>;
  onAdd: (name: string) => void;
  onRemove: (id: string) => void;
  onTogglePresent: (id: string) => void;
}

export default function RosterTab({ players, playingTime, onAdd, onRemove, onTogglePresent }: Props) {
  const [inputVal, setInputVal] = useState('');

  function handleAdd() {
    const name = inputVal.trim();
    if (!name) return;
    onAdd(name);
    setInputVal('');
  }

  const present = players.filter(p => p.present);
  const absent = players.filter(p => !p.present);

  return (
    <div className="px-4 py-4 space-y-5">
      {/* Add player */}
      <div className="flex gap-2">
        <input
          value={inputVal}
          onChange={e => setInputVal(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleAdd()}
          placeholder="Speler toevoegen…"
          className="flex-1 bg-field-base border border-field-light rounded-lg px-3 py-2.5 text-sm text-green-100 placeholder-green-700 focus:outline-none focus:border-green-400"
        />
        <button
          onClick={handleAdd}
          disabled={!inputVal.trim()}
          className="px-4 py-2.5 bg-green-700 hover:bg-green-600 active:bg-green-800 disabled:opacity-40 rounded-lg text-sm font-bold text-white transition-colors"
        >
          +
        </button>
      </div>

      {players.length === 0 && (
        <p className="text-center text-green-700 text-sm py-8">Voeg spelers toe om te beginnen.</p>
      )}

      {/* Present players */}
      {present.length > 0 && (
        <section>
          <h2 className="text-xs font-bold tracking-widest text-green-500 uppercase mb-2">
            Aanwezig ({present.length})
          </h2>
          <ul className="space-y-1.5">
            {present.map(p => (
              <PlayerRow
                key={p.id}
                player={p}
                innings={playingTime[p.id] ?? 0}
                onToggle={() => onTogglePresent(p.id)}
                onRemove={() => onRemove(p.id)}
              />
            ))}
          </ul>
        </section>
      )}

      {/* Absent players */}
      {absent.length > 0 && (
        <section>
          <h2 className="text-xs font-bold tracking-widest text-green-800 uppercase mb-2">
            Afwezig ({absent.length})
          </h2>
          <ul className="space-y-1.5">
            {absent.map(p => (
              <PlayerRow
                key={p.id}
                player={p}
                innings={0}
                onToggle={() => onTogglePresent(p.id)}
                onRemove={() => onRemove(p.id)}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function PlayerRow({
  player,
  innings,
  onToggle,
  onRemove,
}: {
  player: Player;
  innings: number;
  onToggle: () => void;
  onRemove: () => void;
}) {
  return (
    <li className={`flex items-center gap-2 rounded-lg px-3 py-2 ${
      player.present ? 'bg-field-mid' : 'bg-field-base opacity-60'
    }`}>
      {/* Present toggle */}
      <button
        onClick={onToggle}
        className={`w-5 h-5 rounded-full border-2 flex-shrink-0 transition-colors ${
          player.present
            ? 'bg-green-400 border-green-400'
            : 'bg-transparent border-green-700'
        }`}
        title={player.present ? 'Mark absent' : 'Mark present'}
      />

      {/* Name */}
      <span className={`flex-1 text-sm font-medium ${player.present ? 'text-green-100' : 'text-green-700'}`}>
        {player.name}
      </span>

      {/* Innings played indicator */}
      {player.present && (
        <span className={`text-xs px-1.5 py-0.5 rounded font-mono ${
          innings === 0
            ? 'bg-red-900 text-red-300 font-bold'
            : 'bg-field-light text-green-400'
        }`}>
          {innings}inn
        </span>
      )}

      {/* Remove */}
      <button
        onClick={onRemove}
        className="w-6 h-6 flex items-center justify-center text-green-700 hover:text-red-400 rounded transition-colors text-xs"
        title="Verwijder speler"
      >
        ✕
      </button>
    </li>
  );
}
