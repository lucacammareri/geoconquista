"use client";

import { COUNTRIES, NEIGHBORS, BY_ID } from "@/lib/countries";
import { LivePlayer, Room, Territory, canReach, costOf, ts } from "@/lib/live";

const R = 28;
const hex = (x: number, y: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    return `${(x + R * Math.cos(a)).toFixed(1)},${(y + R * Math.sin(a)).toFixed(1)}`;
  }).join(" ");

const EDGES: [string, string][] = [];
{
  const seen = new Set<string>();
  for (const a of Object.keys(NEIGHBORS))
    for (const b of NEIGHBORS[a]) {
      const k = [a, b].sort().join("-");
      if (!seen.has(k)) {
        seen.add(k);
        EDGES.push([a, b]);
      }
    }
}

interface Props {
  room: Room;
  players: LivePlayer[];
  terrs: Territory[];
  meId: string;
  now: number;
  selected: string | null;
  onSelect: (id: string) => void;
}

export default function LiveMap({ room, players, terrs, meId, now, selected, onSelect }: Props) {
  const byCountry = new Map(terrs.map((t) => [t.country_id, t]));
  const color = new Map(players.map((p) => [p.id, p.color]));

  return (
    <svg viewBox="60 20 880 500" className="h-auto w-full rounded-xl border border-cyan-400/20 bg-slate-950" role="img" aria-label="Mapa mundial en vivo">
      <defs>
        <pattern id="lock" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="8" height="8" fill="#0f172a" fillOpacity="0.7" />
          <line x1="0" y1="0" x2="0" y2="8" stroke="#64748b" strokeWidth="2" />
        </pattern>
      </defs>
      {EDGES.map(([a, b]) => (
        <line key={a + b} x1={BY_ID[a].x} y1={BY_ID[a].y} x2={BY_ID[b].x} y2={BY_ID[b].y} stroke="#1e293b" strokeWidth={1.5} />
      ))}
      {COUNTRIES.map((c) => {
        const t = byCountry.get(c.id);
        const owner = t?.owner_id ?? null;
        const cost = costOf(c.id, room, t, now);
        const weak = !!t && ts(t.weakened_until) > now;
        const reach = canReach(c.id, meId, room, terrs, now);
        const mine = owner === meId;
        const sel = selected === c.id;
        return (
          <g
            key={c.id}
            onClick={() => onSelect(c.id)}
            className="cursor-pointer"
            opacity={!mine && !reach && cost !== null ? 0.5 : 1}
            role="button"
            tabIndex={0}
            aria-label={`${c.nombre}`}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onSelect(c.id)}
          >
            <polygon
              points={hex(c.x, c.y)}
              fill={owner ? color.get(owner) ?? "#475569" : "#334155"}
              fillOpacity={owner ? 0.9 : 0.6}
              stroke={sel ? "#fff" : mine ? "#fde047" : "#020617"}
              strokeWidth={sel ? 4 : mine ? 3 : 2}
              style={sel ? { filter: "drop-shadow(0 0 6px #fff)" } : undefined}
            />
            {cost === null && <polygon points={hex(c.x, c.y)} fill="url(#lock)" />}
            <text x={c.x} y={c.y - 2} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={owner ? "#0b1220" : "#e2e8f0"} style={{ pointerEvents: "none" }}>
              {c.nombre.length > 11 ? c.nombre.slice(0, 10) + "." : c.nombre}
            </text>
            <text x={c.x} y={c.y + 12} textAnchor="middle" fontSize="10" fontWeight="700" fill={owner ? "#0b1220" : "#e2e8f0"} style={{ pointerEvents: "none" }}>
              {cost === null ? "⛰🔒" : `⚡${cost}`}
              {weak ? " 💥" : ""}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
