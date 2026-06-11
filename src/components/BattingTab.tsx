import { useRef, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { toPng } from 'html-to-image';
import type { Player, InningLineup, PositionKey } from '../types';
import { POSITIONS } from '../constants';

interface Props {
  players: Player[];
  lineups: [InningLineup, InningLineup, InningLineup, InningLineup];
  battingOrder: string[];
  onSetBattingOrder: (order: string[]) => void;
  onUpdateStat: (id: string, field: 'avg' | 'ops', value: string) => void;
}

function getPrimaryPosition(
  playerId: string,
  lineups: [InningLineup, InningLineup, InningLineup, InningLineup],
): PositionKey | null {
  for (const lineup of lineups) {
    for (const pos of POSITIONS) {
      if (lineup[pos] === playerId) return pos;
    }
  }
  return null;
}

export default function BattingTab({ players, lineups, battingOrder, onSetBattingOrder, onUpdateStat }: Props) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [exportImg, setExportImg] = useState<string | null>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } }),
  );

  function getPlayer(id: string) {
    return players.find(p => p.id === id);
  }

  function handleDragStart({ active }: { active: { id: string | number } }) {
    setActiveId(String(active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = battingOrder.indexOf(String(active.id));
    const newIdx = battingOrder.indexOf(String(over.id));
    if (oldIdx !== -1 && newIdx !== -1) {
      onSetBattingOrder(arrayMove(battingOrder, oldIdx, newIdx));
    }
  }

  async function handleExport() {
    if (!exportRef.current) return;
    try {
      const url = await toPng(exportRef.current, { pixelRatio: 2, backgroundColor: '#0a1f0a' });
      setExportImg(url);
    } catch (e) {
      console.error('Export failed', e);
    }
  }

  const activePlayer = activeId ? getPlayer(activeId) : null;
  const orderedPlayers = battingOrder
    .map(id => getPlayer(id))
    .filter(Boolean) as Player[];
  const orderedWithPos = orderedPlayers.map(p => ({
    player: p,
    position: getPrimaryPosition(p.id, lineups),
  }));

  return (
    <>
      <div className="px-3 py-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold tracking-widest text-green-500 uppercase">
            Slagvolgorde ({orderedPlayers.length})
          </h2>
          {orderedPlayers.length > 0 && (
            <button
              onClick={handleExport}
              className="text-xs px-3 py-1.5 rounded border border-green-700 text-green-500 hover:bg-green-900 active:bg-green-800 transition-colors"
            >
              Export PNG
            </button>
          )}
        </div>

        {orderedPlayers.length === 0 && (
          <p className="text-center text-green-700 text-sm py-8">
            Markeer spelers als aanwezig om te beginnen.
          </p>
        )}

        <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
          <SortableContext items={battingOrder} strategy={verticalListSortingStrategy}>
            <ul className="space-y-1.5">
              {orderedWithPos.map(({ player, position }, idx) => (
                <SortableBatter
                  key={player.id}
                  player={player}
                  order={idx + 1}
                  position={position}
                  onUpdateStat={onUpdateStat}
                />
              ))}
            </ul>
          </SortableContext>

          <DragOverlay>
            {activePlayer && (
              <div className="flex items-center gap-3 bg-yellow-400 text-yellow-900 rounded-lg px-3 py-2.5 shadow-xl no-select text-sm font-bold">
                {activePlayer.name}
              </div>
            )}
          </DragOverlay>
        </DndContext>
      </div>

      {/* Export modal */}
      {exportImg && (
        <ExportModal imageUrl={exportImg} onClose={() => setExportImg(null)} />
      )}

      {/* Hidden export card */}
      <div className="fixed -left-[9999px] top-0 pointer-events-none" aria-hidden>
        <BattingExportCard ref={exportRef} rows={orderedWithPos} />
      </div>
    </>
  );
}

// ── Sortable batter row ───────────────────────────────────────────────────────

function SortableBatter({
  player,
  order,
  position,
  onUpdateStat,
}: {
  player: Player;
  order: number;
  position: PositionKey | null;
  onUpdateStat: (id: string, field: 'avg' | 'ops', value: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: player.id,
  });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-2 bg-field-mid rounded-lg px-2 py-2 no-select transition-opacity ${
        isDragging ? 'opacity-30' : 'opacity-100'
      }`}
    >
      {/* Order number */}
      <span className="w-6 text-center text-sm font-mono font-bold text-green-500 flex-shrink-0">
        {order}
      </span>

      {/* Drag handle */}
      <button
        {...listeners}
        {...attributes}
        className="text-green-700 hover:text-green-400 cursor-grab active:cursor-grabbing px-1 text-lg leading-none flex-shrink-0"
        style={{ touchAction: 'none' }}
      >
        ⠿
      </button>

      {/* Name */}
      <span className="flex-1 text-sm font-semibold text-green-100 truncate">{player.name}</span>

      {/* Primary position badge */}
      {position && (
        <span className="text-[11px] font-mono font-semibold text-green-600 bg-field-base border border-field-light rounded px-1.5 py-0.5 flex-shrink-0">
          {position}
        </span>
      )}

      {/* Stats */}
      <input
        value={player.avg}
        onChange={e => onUpdateStat(player.id, 'avg', e.target.value)}
        placeholder=".000"
        className="w-14 bg-field-base border border-field-light rounded px-1.5 py-0.5 text-xs text-center font-mono text-green-300 placeholder-green-800 focus:outline-none focus:border-green-500"
        onClick={e => e.stopPropagation()}
      />
      <input
        value={player.ops}
        onChange={e => onUpdateStat(player.id, 'ops', e.target.value)}
        placeholder=".000"
        className="w-14 bg-field-base border border-field-light rounded px-1.5 py-0.5 text-xs text-center font-mono text-green-300 placeholder-green-800 focus:outline-none focus:border-green-500"
        onClick={e => e.stopPropagation()}
      />
    </li>
  );
}

// ── Export modal ──────────────────────────────────────────────────────────────

function ExportModal({ imageUrl, onClose }: { imageUrl: string; onClose: () => void }) {
  function download() {
    const a = document.createElement('a');
    a.href = imageUrl;
    a.download = 'slagvolgorde.png';
    a.click();
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex flex-col items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="bg-field-darkest rounded-xl overflow-hidden max-w-xs w-full" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-3 py-2 border-b border-field-mid">
          <span className="text-sm font-bold text-green-300">Slagvolgorde</span>
          <div className="flex gap-2">
            <button onClick={download} className="text-xs px-3 py-1 bg-green-700 hover:bg-green-600 text-white rounded">
              Download
            </button>
            <button onClick={onClose} className="text-xs px-2 py-1 text-green-600 hover:text-green-400">✕</button>
          </div>
        </div>
        <img src={imageUrl} alt="Slagvolgorde" className="w-full" />
        <p className="text-center text-[10px] text-green-700 py-2">Houd ingedrukt om op te slaan (iOS)</p>
      </div>
    </div>
  );
}

// ── Batting export card ────────────────────────────────────────────────────────

import { forwardRef } from 'react';

const BattingExportCard = forwardRef<
  HTMLDivElement,
  { rows: { player: Player; position: PositionKey | null }[] }
>(function BattingExportCard({ rows }, ref) {
  return (
    <div
      ref={ref}
      style={{
        width: 390,
        background: '#0a1f0a',
        fontFamily: 'ui-monospace, monospace',
        padding: '20px 16px 24px',
      }}
    >
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 20, borderBottom: '1px solid #1e4a1e', paddingBottom: 12 }}>
        <div style={{ color: '#4ade80', fontSize: 11, letterSpacing: 4, fontWeight: 700, textTransform: 'uppercase' }}>
          ⚾ Lineup Maker
        </div>
        <div style={{ color: '#86efac', fontSize: 20, fontWeight: 900, letterSpacing: 2, marginTop: 2 }}>
          SLAGVOLGORDE
        </div>
      </div>

      {/* Batter list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {rows.map(({ player: p, position }, idx) => (
          <div
            key={p.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              background: idx % 2 === 0 ? '#122212' : '#163516',
              borderRadius: 6,
              padding: '8px 12px',
              border: '1px solid #1e4a1e',
            }}
          >
            <span style={{
              width: 26,
              height: 26,
              background: '#14532d',
              color: '#4ade80',
              fontSize: 13,
              fontWeight: 900,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}>
              {idx + 1}
            </span>
            <span style={{ flex: 1, color: '#f0fdf4', fontSize: 15, fontWeight: 700 }}>
              {p.name}
            </span>
            {position && (
              <span style={{
                fontSize: 11,
                fontWeight: 700,
                color: '#4b7a4b',
                background: '#0f2d0f',
                border: '1px solid #1e4a1e',
                borderRadius: 4,
                padding: '2px 6px',
                fontFamily: 'monospace',
                flexShrink: 0,
              }}>
                {position}
              </span>
            )}
            {(p.avg || p.ops) && (
              <span style={{ display: 'flex', gap: 8 }}>
                {p.avg && (
                  <span style={{ fontSize: 11, color: '#86efac', fontFamily: 'monospace' }}>
                    AVG {p.avg}
                  </span>
                )}
                {p.ops && (
                  <span style={{ fontSize: 11, color: '#6ee7b7', fontFamily: 'monospace' }}>
                    OPS {p.ops}
                  </span>
                )}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
});
