import { useState, useCallback } from 'react';
import { useLocalStorage } from './hooks/useLocalStorage';
import { INITIAL_STATE, POSITIONS } from './constants';
import type { GameState, Player, InningLineup, TabId, PositionKey } from './types';
import RosterTab from './components/RosterTab';
import LineupTab from './components/LineupTab';
import BattingTab from './components/BattingTab';

function generateId() {
  return Math.random().toString(36).slice(2, 10);
}

export default function App() {
  const [state, setState] = useLocalStorage<GameState>('lineup-maker-v1', INITIAL_STATE);
  const [tab, setTab] = useState<TabId>('roster');

  // ── Roster actions ────────────────────────────────────────────────────────

  const addPlayer = useCallback((name: string) => {
    const player: Player = { id: generateId(), name: name.trim(), present: true, avg: '', ops: '' };
    setState(s => ({ ...s, players: [...s.players, player] }));
  }, [setState]);

  const removePlayer = useCallback((id: string) => {
    setState(s => ({
      ...s,
      players: s.players.filter(p => p.id !== id),
      lineups: s.lineups.map(lineup => {
        const next = { ...lineup };
        for (const pos of POSITIONS) {
          if (next[pos] === id) delete next[pos];
        }
        return next;
      }) as GameState['lineups'],
      battingOrder: s.battingOrder.filter(pid => pid !== id),
    }));
  }, [setState]);

  const togglePresent = useCallback((id: string) => {
    setState(s => {
      const player = s.players.find(p => p.id === id);
      const nowAbsent = player?.present;
      return {
        ...s,
        players: s.players.map(p => p.id === id ? { ...p, present: !p.present } : p),
        // Remove absent players from lineups
        lineups: nowAbsent
          ? s.lineups.map(lineup => {
              const next = { ...lineup };
              for (const pos of POSITIONS) {
                if (next[pos] === id) delete next[pos];
              }
              return next;
            }) as GameState['lineups']
          : s.lineups,
        // Remove absent players from batting order; add present players back
        battingOrder: nowAbsent
          ? s.battingOrder.filter(pid => pid !== id)
          : s.battingOrder.includes(id) ? s.battingOrder : [...s.battingOrder, id],
      };
    });
  }, [setState]);

  const updatePlayerStat = useCallback((id: string, field: 'avg' | 'ops', value: string) => {
    setState(s => ({
      ...s,
      players: s.players.map(p => p.id === id ? { ...p, [field]: value } : p),
    }));
  }, [setState]);

  // ── Lineup actions ────────────────────────────────────────────────────────

  const updateInningLineup = useCallback((inningIdx: number, lineup: InningLineup) => {
    setState(s => {
      const lineups = [...s.lineups] as GameState['lineups'];
      lineups[inningIdx] = lineup;
      return { ...s, lineups };
    });
  }, [setState]);

  const assignPosition = useCallback((inningIdx: number, position: PositionKey, playerId: string | null) => {
    setState(s => {
      const lineup = { ...s.lineups[inningIdx] };
      // Remove player from any other position in this inning
      if (playerId) {
        for (const pos of POSITIONS) {
          if (lineup[pos] === playerId) delete lineup[pos];
        }
        lineup[position] = playerId;
      } else {
        delete lineup[position];
      }
      const lineups = [...s.lineups] as GameState['lineups'];
      lineups[inningIdx] = lineup;
      return { ...s, lineups };
    });
  }, [setState]);

  // ── Batting order actions ─────────────────────────────────────────────────

  const setBattingOrder = useCallback((order: string[]) => {
    setState(s => ({ ...s, battingOrder: order }));
  }, [setState]);

  // ── New game ──────────────────────────────────────────────────────────────

  const newGame = useCallback(() => {
    setState(s => ({
      ...s,
      lineups: [{}, {}, {}, {}],
      battingOrder: s.players.filter(p => p.present).map(p => p.id),
    }));
  }, [setState]);

  // ── Playing time map ──────────────────────────────────────────────────────

  const playingTime: Record<string, number> = {};
  for (const p of state.players) {
    if (p.present) playingTime[p.id] = 0;
  }
  for (const lineup of state.lineups) {
    for (const pid of Object.values(lineup)) {
      if (pid && pid in playingTime) playingTime[pid]++;
    }
  }

  const presentPlayers = state.players.filter(p => p.present);

  // Keep batting order in sync: only present players, add new ones at end
  const syncedBattingOrder = [
    ...state.battingOrder.filter(id => presentPlayers.some(p => p.id === id)),
    ...presentPlayers.filter(p => !state.battingOrder.includes(p.id)).map(p => p.id),
  ];

  return (
    <div className="flex flex-col h-full max-w-lg mx-auto bg-field-dark">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 bg-field-darkest border-b border-field-mid">
        <h1 className="text-lg font-bold tracking-widest text-green-300 uppercase">⚾ Lineup Maker</h1>
        <button
          onClick={() => {
            if (confirm('Start fresh game? Lineups and batting order will reset.')) newGame();
          }}
          className="text-xs px-3 py-1.5 rounded border border-green-700 text-green-400 hover:bg-green-900 active:bg-green-800 transition-colors"
        >
          New Game
        </button>
      </header>

      {/* Tab content */}
      <main className="flex-1 overflow-y-auto">
        {tab === 'roster' && (
          <RosterTab
            players={state.players}
            playingTime={playingTime}
            onAdd={addPlayer}
            onRemove={removePlayer}
            onTogglePresent={togglePresent}
          />
        )}
        {tab === 'lineup' && (
          <LineupTab
            players={state.players}
            lineups={state.lineups}
            playingTime={playingTime}
            onUpdateLineup={updateInningLineup}
            onAssignPosition={assignPosition}
          />
        )}
        {tab === 'batting' && (
          <BattingTab
            players={state.players}
            lineups={state.lineups}
            battingOrder={syncedBattingOrder}
            onSetBattingOrder={setBattingOrder}
            onUpdateStat={updatePlayerStat}
          />
        )}
      </main>

      {/* Bottom nav */}
      <nav className="flex bg-field-darkest border-t border-field-mid">
        {([
          ['roster', '👥', 'Roster'],
          ['lineup', '⚾', 'Opstelling'],
          ['batting', '🏏', 'Slagvolgorde'],
        ] as [TabId, string, string][]).map(([id, icon, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex-1 flex flex-col items-center py-2.5 text-xs font-medium transition-colors ${
              tab === id
                ? 'text-green-300 border-t-2 border-green-400 -mt-px'
                : 'text-green-700 hover:text-green-500'
            }`}
          >
            <span className="text-base leading-none mb-0.5">{icon}</span>
            <span className="tracking-wide">{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
