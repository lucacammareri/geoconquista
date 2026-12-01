"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { PREGUNTAS, Pregunta, shuffle } from "@/lib/questions";
import { supabase } from "@/lib/supabase";

const STYLES = [
  "bg-red-600 hover:bg-red-500",
  "bg-blue-600 hover:bg-blue-500",
  "bg-yellow-500 hover:bg-yellow-400 text-slate-900",
  "bg-green-600 hover:bg-green-500",
];
const SHAPES = ["▲", "◆", "●", "■"];

function nextQuestion(used: Set<number>): Pregunta {
  let pool = PREGUNTAS.filter((q) => !used.has(q.id));
  if (!pool.length) {
    used.clear();
    pool = PREGUNTAS;
  }
  const q = pool[Math.floor(Math.random() * pool.length)];
  used.add(q.id);
  return q;
}

interface Props {
  playerId: string;
  scrambled: boolean;
  streak: number;
  onResult: (info: { gain: number; card: string | null; multiplier: number } | null) => void;
}

export default function QuizPanel({ playerId, scrambled, streak, onResult }: Props) {
  const used = useRef(new Set<number>());
  const [q, setQ] = useState<Pregunta>(() => nextQuestion(used.current));
  const [order, setOrder] = useState(() => shuffle([0, 1, 2, 3]));
  const [picked, setPicked] = useState<number | null>(null);
  const [explain, setExplain] = useState(false);

  const opts = useMemo(() => order.map((i) => ({ i, texto: q.opciones[i], ok: i === q.correcta })), [order, q]);

  // Demagogia: los botones se mezclan mientras no respondés
  useEffect(() => {
    if (!scrambled || picked !== null) return;
    const t = setInterval(() => setOrder((o) => shuffle(o)), 1100);
    return () => clearInterval(t);
  }, [scrambled, picked]);

  const answer = async (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    const ok = i === q.correcta;
    const { data } = await supabase!.rpc("answer_question", {
      p_player: playerId,
      p_correct: ok,
      p_difficulty: q.dificultad,
    });
    onResult(ok && data ? (data as { gain: number; card: string | null; multiplier: number }) : null);
    setExplain(!ok);
    setTimeout(
      () => {
        setQ(nextQuestion(used.current));
        setOrder(shuffle([0, 1, 2, 3]));
        setPicked(null);
        setExplain(false);
      },
      ok ? 650 : 2400
    );
  };

  return (
    <div className={`space-y-3 ${scrambled ? "demagogia" : ""}`}>
      {scrambled && <p className="rounded bg-fuchsia-900/70 px-3 py-1 text-center text-sm font-bold text-fuchsia-200">🌀 ¡DEMAGOGIA! Los botones se mezclan</p>}
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>
          {"★".repeat(q.dificultad)} · Unidad {q.unidad}
        </span>
        <span className={streak >= 3 ? "font-black text-yellow-300" : ""}>
          🔥 Racha {streak}
          {streak >= 3 ? " · REVOLUCIÓN x2" : ""}
        </span>
      </div>
      <h3 className="text-lg font-bold leading-snug text-white sm:text-xl">{q.pregunta}</h3>
      <div className="grid gap-2 sm:grid-cols-2">
        {opts.map((o, k) => {
          let cls = STYLES[k];
          if (picked !== null) {
            if (o.ok) cls = "bg-green-600 ring-4 ring-white";
            else if (picked === o.i) cls = "bg-red-900";
            else cls = "bg-slate-700 opacity-40";
          }
          return (
            <button
              key={o.i}
              disabled={picked !== null}
              onClick={() => answer(o.i)}
              className={`flex min-h-[60px] items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold text-white transition sm:text-base ${cls}`}
            >
              <span className="text-lg">{SHAPES[k]}</span>
              <span>{o.texto}</span>
            </button>
          );
        })}
      </div>
      {explain && <p className="rounded-lg bg-slate-800 p-3 text-sm text-slate-200">📘 {q.explicacion}</p>}
    </div>
  );
}
