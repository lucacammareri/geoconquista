"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Pregunta, UNIDADES, shuffle } from "@/lib/questions";

const STYLES = [
  "bg-red-600 hover:bg-red-500",
  "bg-blue-600 hover:bg-blue-500",
  "bg-yellow-500 hover:bg-yellow-400 text-slate-900",
  "bg-green-600 hover:bg-green-500",
];
const SHAPES = ["▲", "◆", "●", "■"];

interface Props {
  pregunta: Pregunta;
  seconds: number;
  atacante: string;
  defensor: string;
  territorio: string;
  degradado: boolean;
  onDone: (correct: boolean, fast: boolean) => void;
}

export default function TriviaModal({ pregunta, seconds, atacante, defensor, territorio, degradado, onDone }: Props) {
  const opciones = useMemo(
    () => shuffle(pregunta.opciones.map((texto, i) => ({ texto, ok: i === pregunta.correcta }))),
    [pregunta]
  );
  const [left, setLeft] = useState(seconds);
  const [picked, setPicked] = useState<number | null>(null); // -1 = tiempo agotado
  const leftRef = useRef(seconds);
  const done = picked !== null;

  useEffect(() => {
    if (done) return;
    const t = setInterval(() => {
      leftRef.current = Math.max(0, leftRef.current - 0.1);
      setLeft(leftRef.current);
      if (leftRef.current <= 0) setPicked(-1);
    }, 100);
    return () => clearInterval(t);
  }, [done]);

  const correct = picked !== null && picked >= 0 && opciones[picked].ok;
  const fast = leftRef.current > seconds / 2;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="pop w-full max-w-2xl rounded-2xl bg-slate-800 p-5 shadow-2xl">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-300">
          <span>
            <b className="text-white">{atacante}</b> ataca {territorio} de <b className="text-white">{defensor}</b>
          </span>
          <span className="rounded bg-slate-700 px-2 py-0.5">
            Unidad {pregunta.unidad} · {UNIDADES[pregunta.unidad]}
          </span>
        </div>
        {degradado && (
          <p className="mb-2 rounded bg-red-900/60 px-2 py-1 text-xs text-red-200">
            Tu gobierno está en Demagogia: tenés menos tiempo.
          </p>
        )}
        <div className="mb-3 h-3 w-full overflow-hidden rounded-full bg-slate-700" aria-label="Tiempo restante">
          <div
            className={`h-full transition-all ${left / seconds > 0.5 ? "bg-green-500" : left / seconds > 0.25 ? "bg-yellow-400" : "bg-red-500"}`}
            style={{ width: `${(left / seconds) * 100}%` }}
          />
        </div>
        <h2 className="mb-4 text-xl font-bold text-white">{pregunta.pregunta}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {opciones.map((o, i) => {
            let cls = STYLES[i];
            if (done) {
              if (o.ok) cls = "bg-green-600 ring-4 ring-white";
              else if (picked === i) cls = "bg-red-800 opacity-80";
              else cls = "bg-slate-600 opacity-50";
            }
            return (
              <button
                key={i}
                disabled={done}
                onClick={() => setPicked(i)}
                className={`flex min-h-[64px] items-center gap-3 rounded-xl px-4 py-3 text-left text-base font-semibold text-white transition ${cls}`}
              >
                <span className="text-xl">{SHAPES[i]}</span>
                <span>{o.texto}</span>
              </button>
            );
          })}
        </div>
        {done && (
          <div className="mt-4 rounded-xl bg-slate-900 p-4">
            <p className={`mb-1 text-lg font-bold ${correct ? "text-green-400" : "text-red-400"}`}>
              {picked === -1 ? "⏱ ¡Se acabó el tiempo!" : correct ? (fast ? "✅ ¡Correcto y rápido! (+1 bonus)" : "✅ ¡Correcto!") : "❌ Incorrecto"}
            </p>
            <p className="text-sm text-slate-300">📘 {pregunta.explicacion}</p>
            <button
              onClick={() => onDone(correct, correct && fast)}
              className="mt-3 rounded-lg bg-white px-4 py-2 font-bold text-slate-900 hover:bg-slate-200"
            >
              Continuar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
