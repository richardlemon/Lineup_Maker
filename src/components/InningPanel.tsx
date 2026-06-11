import { useRef } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  useDroppable,
  useDraggable,
  type DragEndEvent,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { toPng } from 'html-to-image';
import { POSITIONS, POSITION_COORDS, POSITION_LABEL, DIAMOND_POINTS } from '../constants';
import type { Player, InningLineup, PositionKey } from '../types';
import { useState } from 'react';

interface Props {
  inningIdx: number;
  lineup: InningLineup;
  players: Player[];
  playingTime: Record<string, number>;
  onUpdateLineup: (inningIdx: number, lineup: InningLineup) => void;
}

export default function InningPanel({ inningIdx, lineup, players, playingTime, onUpdateLineup }: Props) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [exportImg, setExportImg] = useState<string | null>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  const presentPlayers = players.filter(p => p.present);
  const fieldedIds = new Set(Object.values(lineup).filter(Boolean) as string[]);
  const benchPlayers = presentPlayers.filter(p => !fieldedIds.has(p.id));

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 8, tolerance: 5 } }),
  );

  function getPlayerById(id: string) {
    return players.find(p => p.id === id);
  }

  function handleDragStart({ active }: { active: { id: string | number } }) {
    setActiveId(String(active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;

    const playerId = String(active.id);
    const targetId = String(over.id);

    const next = { ...lineup };

    // Remove dragged player from their current position (if on field)
    for (const pos of POSITIONS) {
      if (next[pos] === playerId) {
        delete next[pos];
        break;
      }
    }

    if (targetId === `bench-${inningIdx}`) {
      // Dropped on bench → just remove from field (done above)
    } else {
      const targetPos = targetId as PositionKey;
      if (POSITIONS.includes(targetPos)) {
        // If target already had a player, they stay deleted (go to bench)
        next[targetPos] = playerId;
      }
    }

    onUpdateLineup(inningIdx, next);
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

  const activePlayer = activeId ? getPlayerById(activeId) : null;

  return (
    <>
      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="bg-field-base rounded-xl overflow-hidden border border-field-mid">
          {/* Inning header */}
          <div className="flex items-center justify-between px-3 py-2 bg-field-darkest">
            <h3 className="text-sm font-bold tracking-widest text-green-300 uppercase">
              Inning {inningIdx + 1}
            </h3>
            <button
              onClick={handleExport}
              className="text-xs px-2 py-1 rounded border border-green-700 text-green-500 hover:bg-green-900 active:bg-green-800 transition-colors"
            >
              Export PNG
            </button>
          </div>

          {/* Field grid */}
          <div className="grid grid-cols-3 gap-px bg-field-darkest p-px">
            {/* Row 1: Outfield */}
            <PositionSlot pos="LF" lineup={lineup} players={players} inningIdx={inningIdx} />
            <PositionSlot pos="CF" lineup={lineup} players={players} inningIdx={inningIdx} />
            <PositionSlot pos="RF" lineup={lineup} players={players} inningIdx={inningIdx} />
            {/* Row 2: Infield corners + P */}
            <PositionSlot pos="3B" lineup={lineup} players={players} inningIdx={inningIdx} />
            <PositionSlot pos="P"  lineup={lineup} players={players} inningIdx={inningIdx} />
            <PositionSlot pos="1B" lineup={lineup} players={players} inningIdx={inningIdx} />
            {/* Row 3: SS, 2B, C */}
            <PositionSlot pos="SS" lineup={lineup} players={players} inningIdx={inningIdx} />
            <PositionSlot pos="2B" lineup={lineup} players={players} inningIdx={inningIdx} />
            <PositionSlot pos="C"  lineup={lineup} players={players} inningIdx={inningIdx} />
          </div>

          {/* Bench */}
          <Bench inningIdx={inningIdx} players={benchPlayers} playingTime={playingTime} />
        </div>

        {/* Drag ghost */}
        <DragOverlay>
          {activePlayer && (
            <div className="bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-1 rounded shadow-xl no-select">
              {activePlayer.name}
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {/* Export modal */}
      {exportImg && (
        <ExportModal
          inningNum={inningIdx + 1}
          imageUrl={exportImg}
          onClose={() => setExportImg(null)}
        />
      )}

      {/* Hidden export card */}
      <div className="fixed -left-[9999px] top-0 pointer-events-none" aria-hidden>
        <FieldExportCard ref={exportRef} inningNum={inningIdx + 1} lineup={lineup} players={players} />
      </div>
    </>
  );
}

// ── Position slot ─────────────────────────────────────────────────────────────

function PositionSlot({
  pos,
  lineup,
  players,
  inningIdx,
}: {
  pos: PositionKey;
  lineup: InningLineup;
  players: Player[];
  inningIdx: number;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: pos });
  const occupantId = lineup[pos];
  const occupant = occupantId ? players.find(p => p.id === occupantId) : null;

  return (
    <div
      ref={setNodeRef}
      style={{ touchAction: 'none' }}
      className={`relative min-h-[58px] flex flex-col items-center justify-center p-1 transition-colors ${
        isOver ? 'bg-green-700' : 'bg-field-mid hover:bg-field-light'
      }`}
    >
      <span className="text-[10px] font-bold text-green-500 tracking-wider mb-0.5">{pos}</span>
      {occupant ? (
        <DraggablePlayer id={occupant.id} name={occupant.name} />
      ) : (
        <span className="text-[11px] text-green-800">—</span>
      )}
    </div>
  );
}

// ── Draggable player pill ─────────────────────────────────────────────────────

function DraggablePlayer({ id, name }: { id: string; name: string }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      style={{ transform: CSS.Translate.toString(transform), touchAction: 'none' }}
      className={`text-[11px] font-semibold text-green-100 bg-green-800 hover:bg-green-700 active:bg-green-600 rounded px-1.5 py-0.5 cursor-grab active:cursor-grabbing text-center max-w-full truncate no-select transition-opacity ${
        isDragging ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {name}
    </div>
  );
}

// ── Bench ─────────────────────────────────────────────────────────────────────

function Bench({
  inningIdx,
  players,
  playingTime,
}: {
  inningIdx: number;
  players: Player[];
  playingTime: Record<string, number>;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `bench-${inningIdx}` });

  return (
    <div
      ref={setNodeRef}
      style={{ touchAction: 'none' }}
      className={`px-3 py-2 border-t border-field-darkest transition-colors min-h-[44px] ${
        isOver ? 'bg-green-900' : 'bg-field-base'
      }`}
    >
      <p className="text-[10px] font-bold text-green-700 uppercase tracking-widest mb-1.5">
        Bank ({players.length})
      </p>
      <div className="flex flex-wrap gap-1.5">
        {players.map(p => (
          <div key={p.id} className="relative">
            <DraggablePlayer id={p.id} name={p.name} />
            {playingTime[p.id] === 0 && (
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full" title="0 innings" />
            )}
          </div>
        ))}
        {players.length === 0 && (
          <span className="text-xs text-green-800 italic">Alle spelers in het veld</span>
        )}
      </div>
    </div>
  );
}

// ── Export modal ──────────────────────────────────────────────────────────────

function ExportModal({
  inningNum,
  imageUrl,
  onClose,
}: {
  inningNum: number;
  imageUrl: string;
  onClose: () => void;
}) {
  function download() {
    const a = document.createElement('a');
    a.href = imageUrl;
    a.download = `inning-${inningNum}.png`;
    a.click();
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex flex-col items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="bg-field-darkest rounded-xl overflow-hidden max-w-xs w-full" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-3 py-2 border-b border-field-mid">
          <span className="text-sm font-bold text-green-300">Inning {inningNum}</span>
          <div className="flex gap-2">
            <button onClick={download} className="text-xs px-3 py-1 bg-green-700 hover:bg-green-600 text-white rounded">
              Download
            </button>
            <button onClick={onClose} className="text-xs px-2 py-1 text-green-600 hover:text-green-400">✕</button>
          </div>
        </div>
        <img src={imageUrl} alt={`Inning ${inningNum}`} className="w-full" />
        <p className="text-center text-[10px] text-green-700 py-2">Houd ingedrukt om op te slaan (iOS)</p>
      </div>
    </div>
  );
}

// ── Field export card (hidden, for png capture) ────────────────────────────────

import { forwardRef } from 'react';

const FieldExportCard = forwardRef<HTMLDivElement, {
  inningNum: number;
  lineup: InningLineup;
  players: Player[];
}>(function FieldExportCard({ inningNum, lineup, players }, ref) {
  function playerName(pos: PositionKey) {
    const id = lineup[pos];
    return id ? (players.find(p => p.id === id)?.name ?? '—') : '—';
  }

  return (
    <div
      ref={ref}
      style={{
        width: 390,
        background: '#0a1f0a',
        fontFamily: 'ui-monospace, monospace',
        padding: '16px 12px 20px',
      }}
    >
      {/* Title */}
      <div style={{ textAlign: 'center', marginBottom: 14 }}>
        <div style={{ color: '#4ade80', fontSize: 11, letterSpacing: 4, fontWeight: 700, textTransform: 'uppercase' }}>
          ⚾ Lineup Maker
        </div>
        <div style={{ color: '#86efac', fontSize: 20, fontWeight: 900, letterSpacing: 2, marginTop: 2 }}>
          INNING {inningNum}
        </div>
      </div>

      {/* Field */}
      <div style={{ position: 'relative', width: '100%', paddingTop: '95%', background: '#122212', borderRadius: 12, overflow: 'hidden', border: '1px solid #1e4a1e' }}>
        <svg
          viewBox="0 0 100 95"
          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
        >
          {/* Grass gradient tones */}
          <defs>
            <radialGradient id="grass" cx="50%" cy="75%" r="60%">
              <stop offset="0%" stopColor="#1c5c10" />
              <stop offset="100%" stopColor="#0f2d0f" />
            </radialGradient>
          </defs>
          <rect width="100" height="95" fill="url(#grass)" />

          {/* Infield dirt circle */}
          <ellipse cx="50" cy="65" rx="28" ry="22" fill="#3d2408" opacity="0.5" />

          {/* Diamond */}
          <polygon
            points={DIAMOND_POINTS}
            fill="rgba(255,255,255,0.06)"
            stroke="rgba(255,255,255,0.7)"
            strokeWidth="0.6"
          />

          {/* Base paths */}
          <line x1="50" y1="82" x2="78" y2="63" stroke="rgba(255,255,255,0.3)" strokeWidth="0.3" />
          <line x1="50" y1="82" x2="22" y2="63" stroke="rgba(255,255,255,0.3)" strokeWidth="0.3" />
          <line x1="78" y1="63" x2="50" y2="43" stroke="rgba(255,255,255,0.3)" strokeWidth="0.3" />
          <line x1="22" y1="63" x2="50" y2="43" stroke="rgba(255,255,255,0.3)" strokeWidth="0.3" />

          {/* Pitcher mound */}
          <circle cx="50" cy="62" r="3" fill="#5a3a1a" opacity="0.8" />
          <circle cx="50" cy="62" r="1.2" fill="#8B5E3C" />

          {/* Bases */}
          {([
            [50, 82], // home
            [78, 63], // 1B
            [50, 43], // 2B
            [22, 63], // 3B
          ] as [number, number][]).map(([x, y], i) => (
            <rect key={i} x={x - 2} y={y - 2} width="4" height="4" fill="white" opacity="0.9" transform={`rotate(45 ${x} ${y})`} />
          ))}

          {/* Position blocks */}
          {POSITIONS.map(pos => {
            const [lPct, tPct] = POSITION_COORDS[pos];
            const cx = lPct;
            const cy = tPct;
            const name = playerName(pos);
            const hasPlayer = name !== '—';
            return (
              <g key={pos}>
                <rect
                  x={cx - 12}
                  y={cy - 5.5}
                  width="24"
                  height="11"
                  rx="2"
                  fill={hasPlayer ? 'rgba(20, 83, 45, 0.92)' : 'rgba(0,0,0,0.3)'}
                  stroke={hasPlayer ? '#4ade80' : '#374151'}
                  strokeWidth="0.4"
                />
                <text
                  x={cx}
                  y={cy - 1}
                  textAnchor="middle"
                  fill={hasPlayer ? '#86efac' : '#4b5563'}
                  fontSize="2.8"
                  fontWeight="700"
                  fontFamily="ui-monospace, monospace"
                  letterSpacing="0.5"
                >
                  {pos}
                </text>
                <text
                  x={cx}
                  y={cy + 3.5}
                  textAnchor="middle"
                  fill={hasPlayer ? '#ffffff' : '#6b7280'}
                  fontSize="3.2"
                  fontWeight="600"
                  fontFamily="ui-monospace, monospace"
                >
                  {name.length > 10 ? name.slice(0, 9) + '…' : name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Bench list */}
      <div style={{ marginTop: 14 }}>
        <div style={{ color: '#4b5563', fontSize: 9, letterSpacing: 3, fontWeight: 700, textTransform: 'uppercase', marginBottom: 6 }}>
          Bank
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {players
            .filter(p => p.present && !Object.values(lineup).includes(p.id))
            .map(p => (
              <span key={p.id} style={{
                background: '#1a3a1a',
                color: '#86efac',
                fontSize: 10,
                fontWeight: 600,
                padding: '2px 7px',
                borderRadius: 4,
                border: '1px solid #2a5a2a',
              }}>
                {p.name}
              </span>
            ))}
        </div>
      </div>
    </div>
  );
});
