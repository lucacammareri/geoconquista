"use client";

import { useEffect, useState } from "react";
import Board from "./Board";
import TriviaModal from "./TriviaModal";
import { BY_ID, COUNTRIES, defensa } from "@/lib/countries";
import {
  ATTACKS_PER_TURN,
  GameState,
  MAX_ROUNDS,
  TECH_RANGE_UNLOCK,
  blocksOf,
  cpuAnswers,
  cpuPlan,
  endTurn,
  ownedBy,
  resolveAttack,
  scoreOf,
  targetsFrom,
  techRangeUnlocked,
  timeFor,
} from "@/lib/game";
import { Pregunta, pickQuestion } from "@/lib/questions";

interface Trivia {
  from: string;
  to: string;
  q: Pregunta;
}

export default function Game({ state, setState, onExit }: { state: GameState; setState: (s: GameState) => void; onExit: () => void }) {
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [trivia, setTrivia] = useState<Trivia | null>(null);

  const player = state.players[state.current];
  const human = !player.cpu;
  const targets = from ? targetsFrom(state, from) : [];

  // Turno de la CPU
  useEffect(() => {
    if (!player.cpu || state.winner !== null) return;
    const t = setTimeout(() => {
      const plan = cpuPlan(state);
      if (!plan) return setState(endTurn(state));
      const q = pickQuestion(state.units, defensa(plan.to), state.usedQ);
      const ok = cpuAnswers(defensa(plan.to));
      setState(resolveAttack(state, plan.from, plan.to, ok, ok && Math.random() < 0.4, q.unidad, q.id));
    }, 1300);
    return () => clearTimeout(t);
  }, [state, player.cpu, setState]);

  const pick = (id: string) => {
    if (!human || state.winner !== null) return;
    if (state.owners[id] === player.id) {
      if (state.frozen[id]) return;
      setFrom(id);
      setTo(null);
    } else if (from && targets.includes(id)) {
      setTo(id);
    }
  };

  const attack = () => {
    if (!from || !to) return;
    setTrivia({ from, to, q: pickQuestion(state.units, defensa(to), state.usedQ) });
  };

  const finish = (correct: boolean, fast: boolean) => {
    if (!trivia) return;
    const next = resolveAttack(state, trivia.from, trivia.to, correct, fast, trivia.q.unidad, trivia.q.id);
    setTrivia(null);
    setFrom(null);
    setTo(null);
    setState(next);
  };

  const skip = () => {
    setFrom(null);
    setTo(null);
    setState(endTurn(state));
  };

  return (
    <div className="space-y-3">
      {/* Barra superior */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded-full" style={{ background: player.color }} />
          <span className="font-bold text-white">Turno: {player.name}</span>
          <span className="rounded bg-slate-700 px-2 py-0.5 text-xs">
            {player.degradado ? "🔥 Demagogia" : "🏛 Democracia"}
          </span>
        </div>
        <span className="text-sm text-slate-300">
          Ronda {Math.min(state.round, MAX_ROUNDS)}/{MAX_ROUNDS} · Ataques: {state.attacksLeft}/{ATTACKS_PER_TURN}
        </span>
        <div className="ml-auto flex gap-2">
          {human && (
            <>
              <button
                onClick={attack}
                disabled={!from || !to}
                className="rounded-lg bg-red-500 px-4 py-2 font-bold text-white hover:bg-red-400 disabled:opacity-30"
              >
                ⚔ Atacar / Responder
              </button>
              <button onClick={skip} className="rounded-lg bg-slate-600 px-3 py-2 text-sm text-white hover:bg-slate-500">
                Terminar turno
              </button>
            </>
          )}
          {!human && <span className="animate-pulse text-sm text-slate-300">La CPU está pensando…</span>}
        </div>
      </div>

      {state.evento && (
        <div className="rounded-xl border border-sky-500/50 bg-sky-950/60 px-4 py-2 text-sm text-sky-100">
          🌊 <b>{state.evento.titulo}:</b> {state.evento.texto}
        </div>
      )}

      <div className="grid gap-3 lg:grid-cols-[1fr_300px]">
        <div>
          <Board state={state} from={from} to={to} targets={targets} onPick={pick} />
          <p className="mt-2 text-xs text-slate-400">
            {human
              ? from
                ? to
                  ? `Atacás ${BY_ID[to].nombre} (🛡${defensa(to)}) desde ${BY_ID[from].nombre}. Tocá “Atacar”.`
                  : `Elegí un territorio enemigo resaltado en naranja.${techRangeUnlocked(player) ? " (Tecnología: alcance a distancia activo)" : ""}`
                : "Elegí uno de tus territorios para atacar."
              : "Mirá cómo juega la CPU."}
            {" · "}🛡 defensa · ▲ cordillera reciente (+1) · ❄ congelado por evento
            {" · "}Con {TECH_RANGE_UNLOCK} puntos de Tecnología podés atacar a distancia (Globalización).
          </p>
        </div>

        <aside className="space-y-3">
          {state.players.map((p) => {
            const n = ownedBy(state, p.id).length;
            const bl = blocksOf(state, p.id);
            return (
              <div
                key={p.id}
                className={`rounded-xl bg-slate-800 p-3 ${p.id === state.current ? "ring-2 ring-white" : ""}`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 font-bold text-white">
                    <span className="h-3 w-3 rounded-full" style={{ background: p.color }} />
                    {p.name}
                  </span>
                  <span className="text-sm text-slate-300">
                    {n}/{COUNTRIES.length} · ★{scoreOf(state, p.id)}
                  </span>
                </div>
                <div className="mt-1 grid grid-cols-3 gap-1 text-center text-xs">
                  <span className="rounded bg-purple-900/60 py-1">🏛 {p.politica}</span>
                  <span className="rounded bg-amber-900/60 py-1">💰 {p.economia}</span>
                  <span className="rounded bg-cyan-900/60 py-1">🔬 {p.tecnologia}</span>
                </div>
                {bl.length > 0 && <p className="mt-1 text-xs text-green-300">Bloques: {bl.map((b) => b.nombre).join(", ")}</p>}
                {p.id === state.current && (
                  <p className="mt-1 text-xs text-slate-400">Tiempo por pregunta: {timeFor(p)} s</p>
                )}
              </div>
            );
          })}
          <div className="max-h-52 space-y-1 overflow-y-auto rounded-xl bg-slate-800 p-3 text-xs text-slate-300">
            <p className="font-bold text-white">Registro</p>
            {state.log.slice(0, 20).map((l, i) => (
              <p key={i}>{l}</p>
            ))}
          </div>
          <p className="text-[11px] text-slate-500">🏛 Política (U1) · 💰 Economía (U2) · 🔬 Tecnología (U3/U4)</p>
        </aside>
      </div>

      {trivia && (
        <TriviaModal
          pregunta={trivia.q}
          seconds={timeFor(player)}
          atacante={player.name}
          defensor={state.players[state.owners[trivia.to]].name}
          territorio={BY_ID[trivia.to].nombre}
          degradado={player.degradado}
          onDone={finish}
        />
      )}

      {state.winner !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="pop w-full max-w-md rounded-2xl bg-slate-800 p-6 text-center">
            <p className="text-5xl">🏆</p>
            <h2 className="mt-2 text-3xl font-extrabold text-white">¡Ganó {state.players[state.winner].name}!</h2>
            <p className="mt-1 text-slate-300">{state.winReason}</p>
            <ul className="my-4 space-y-1 text-sm text-slate-300">
              {[...state.players]
                .sort((a, b) => scoreOf(state, b.id) - scoreOf(state, a.id))
                .map((p) => (
                  <li key={p.id}>
                    {p.name}: ★{scoreOf(state, p.id)} ({ownedBy(state, p.id).length} territorios)
                  </li>
                ))}
            </ul>
            <button onClick={onExit} className="rounded-lg bg-green-500 px-5 py-2 font-bold text-white hover:bg-green-400">
              Volver al lobby
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
