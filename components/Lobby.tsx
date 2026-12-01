"use client";

import { useState } from "react";
import { PLAYER_COLORS } from "@/lib/game";
import { UNIDADES } from "@/lib/questions";

interface Props {
  onStart: (names: string[], cpu: boolean[], units: number[]) => void;
}

export default function Lobby({ onStart }: Props) {
  const [mode, setMode] = useState<"cpu" | "multi">("cpu");
  const [count, setCount] = useState(2);
  const [names, setNames] = useState(["Jugador 1", "Jugador 2", "Jugador 3", "Jugador 4"]);
  const [units, setUnits] = useState<number[]>([1, 2, 3, 4]);

  const n = mode === "cpu" ? 2 : count;
  const toggle = (u: number) => setUnits((cur) => (cur.includes(u) ? cur.filter((x) => x !== u) : [...cur, u]));

  const start = () => {
    const finalNames = names.slice(0, n).map((x, i) => x.trim() || `Jugador ${i + 1}`);
    const cpu = finalNames.map((_, i) => mode === "cpu" && i === 1);
    if (mode === "cpu") finalNames[1] = "CPU";
    onStart(finalNames, cpu, units);
  };

  return (
    <div className="mx-auto max-w-xl space-y-5 rounded-2xl bg-slate-800 p-6">
      <h2 className="text-2xl font-bold text-white">Configurar partida</h2>

      <div>
        <p className="mb-2 text-sm text-slate-300">Modo de juego</p>
        <div className="grid grid-cols-2 gap-2">
          {(["cpu", "multi"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`rounded-lg px-3 py-2 font-semibold ${mode === m ? "bg-sky-500 text-white" : "bg-slate-700 text-slate-300"}`}
            >
              {m === "cpu" ? "1 vs CPU" : "Multijugador (turnos)"}
            </button>
          ))}
        </div>
      </div>

      {mode === "multi" && (
        <div>
          <p className="mb-2 text-sm text-slate-300">Cantidad de jugadores</p>
          <div className="flex gap-2">
            {[2, 3, 4].map((k) => (
              <button
                key={k}
                onClick={() => setCount(k)}
                className={`h-10 w-10 rounded-lg font-bold ${count === k ? "bg-sky-500 text-white" : "bg-slate-700 text-slate-300"}`}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <p className="mb-2 text-sm text-slate-300">Nombres de los equipos</p>
        <div className="space-y-2">
          {Array.from({ length: n }, (_, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="h-5 w-5 rounded-full" style={{ background: PLAYER_COLORS[i] }} />
              {mode === "cpu" && i === 1 ? (
                <span className="text-slate-300">CPU (automático)</span>
              ) : (
                <input
                  value={names[i]}
                  maxLength={18}
                  onChange={(e) => setNames((cur) => cur.map((x, k) => (k === i ? e.target.value : x)))}
                  className="w-full rounded bg-slate-700 px-3 py-2 text-white outline-none focus:ring-2 focus:ring-sky-400"
                />
              )}
            </div>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm text-slate-300">Unidades incluidas</p>
        <div className="space-y-1">
          {[1, 2, 3, 4].map((u) => (
            <label key={u} className="flex cursor-pointer items-center gap-2 text-slate-200">
              <input type="checkbox" checked={units.includes(u)} onChange={() => toggle(u)} className="h-4 w-4" />
              Unidad {u}: {UNIDADES[u]}
            </label>
          ))}
        </div>
      </div>

      <button
        disabled={units.length === 0}
        onClick={start}
        className="w-full rounded-xl bg-green-500 py-3 text-lg font-bold text-white hover:bg-green-400 disabled:opacity-40"
      >
        ¡Empezar a conquistar!
      </button>
    </div>
  );
}
