"use client";

import { BY_ID, COUNTRIES, NEIGHBORS, defensa } from "@/lib/countries";
import type { GameState } from "@/lib/game";

const R = 28;
const hex = (x: number, y: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    return `${(x + R * Math.cos(a)).toFixed(1)},${(y + R * Math.sin(a)).toFixed(1)}`;
  }).join(" ");

interface Props {
  state: GameState;
  from: string | null;
  to: string | null;
  targets: string[];
  onPick: (id: string) => void;
}

export default function Board({ state, from, to, targets, onPick }: Props) {
  const edges: [string, string][] = [];
  const seen = new Set<string>();
  for (const a of Object.keys(NEIGHBORS)) {
    for (const b of NEIGHBORS[a]) {
      const k = [a, b].sort().join("-");
      if (!seen.has(k)) {
        seen.add(k);
        edges.push([a, b]);
      }
    }
  }
  const current = state.players[state.current];

  return (
    <svg viewBox="60 20 880 500" className="h-auto w-full rounded-xl bg-slate-900/80" role="img" aria-label="Tablero mundial">
      <defs>
        <pattern id="ice" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="8" height="8" fill="#bae6fd" fillOpacity="0.35" />
          <line x1="0" y1="0" x2="0" y2="8" stroke="#7dd3fc" strokeWidth="2" />
        </pattern>
      </defs>
      {edges.map(([a, b]) => (
        <line
          key={a + b}
          x1={BY_ID[a].x}
          y1={BY_ID[a].y}
          x2={BY_ID[b].x}
          y2={BY_ID[b].y}
          stroke="#334155"
          strokeWidth={1.5}
        />
      ))}
      {COUNTRIES.map((c) => {
        const owner = state.players[state.owners[c.id]];
        const isFrom = from === c.id;
        const isTo = to === c.id;
        const isTarget = targets.includes(c.id);
        const mine = owner.id === current.id;
        const dim = from && !isFrom && !isTarget;
        const frozen = !!state.frozen[c.id];
        return (
          <g
            key={c.id}
            onClick={() => onPick(c.id)}
            className="cursor-pointer"
            opacity={dim ? 0.45 : 1}
            tabIndex={0}
            role="button"
            aria-label={`${c.nombre}, defensa ${defensa(c.id)}, dueño ${owner.name}`}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onPick(c.id)}
          >
            <polygon
              points={hex(c.x, c.y)}
              fill={owner.color}
              fillOpacity={mine ? 0.95 : 0.75}
              stroke={isTo ? "#fff" : isFrom ? "#fde047" : isTarget ? "#f97316" : "#0f172a"}
              strokeWidth={isTo || isFrom || isTarget ? 4 : 2}
            />
            {frozen && <polygon points={hex(c.x, c.y)} fill="url(#ice)" />}
            <text x={c.x} y={c.y - 2} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#fff" style={{ pointerEvents: "none" }}>
              {c.nombre.length > 11 ? c.nombre.slice(0, 10) + "." : c.nombre}
            </text>
            <text x={c.x} y={c.y + 12} textAnchor="middle" fontSize="10" fill="#fff" style={{ pointerEvents: "none" }}>
              🛡{defensa(c.id)}
              {c.montana ? " ▲" : ""}
              {frozen ? " ❄" : ""}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
