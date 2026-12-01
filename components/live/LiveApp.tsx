"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { EMPIRE_COLORS, errorText } from "@/lib/live";
import RoomView from "./RoomView";

interface Session {
  code: string;
  playerId: string;
}
const KEY = "geoconquista-session";

export default function LiveApp() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<"crear" | "unirse">("unirse");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [color, setColor] = useState(EMPIRE_COLORS[0]);
  const [duration, setDuration] = useState(240);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      const s = localStorage.getItem(KEY);
      if (s) setSession(JSON.parse(s));
    } catch {}
    setReady(true);
  }, []);

  const save = (s: Session | null) => {
    setSession(s);
    try {
      if (s) localStorage.setItem(KEY, JSON.stringify(s));
      else localStorage.removeItem(KEY);
    } catch {}
  };

  if (!supabase) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-yellow-500/50 bg-yellow-950/40 p-6 text-yellow-100">
        <h2 className="mb-2 text-xl font-bold">Falta configurar Supabase</h2>
        <p className="text-sm">
          Creá un proyecto en Supabase, pegá <code>supabase/schema.sql</code> en el SQL Editor y completá{" "}
          <code>NEXT_PUBLIC_SUPABASE_URL</code> y <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> en <code>.env.local</code> (ver README).
          Mientras tanto podés usar el Modo clásico.
        </p>
      </div>
    );
  }
  if (!ready) return null;
  if (session) return <RoomView code={session.code} playerId={session.playerId} onLeave={() => save(null)} />;

  const submit = async () => {
    if (!supabase) return;
    setErr("");
    setBusy(true);
    const res =
      mode === "crear"
        ? await supabase.rpc("create_room", { p_name: name, p_color: color, p_duration: duration })
        : await supabase.rpc("join_room", { p_code: code, p_name: name, p_color: color });
    setBusy(false);
    if (res.error) return setErr(errorText(res.error));
    const d = res.data as { code: string; player_id: string };
    save({ code: d.code, playerId: d.player_id });
  };

  return (
    <div className="mx-auto max-w-md space-y-4 rounded-2xl border border-cyan-400/40 bg-slate-900 p-6 shadow-[0_0_30px_rgba(34,211,238,0.15)]">
      <h2 className="neon text-2xl font-black text-cyan-300">SALA DE GUERRA</h2>
      <div className="grid grid-cols-2 gap-2">
        {(["unirse", "crear"] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`rounded-lg py-2 font-bold ${mode === m ? "bg-cyan-400 text-slate-900" : "bg-slate-800 text-slate-300"}`}
          >
            {m === "unirse" ? "Unirme con código" : "Crear sala"}
          </button>
        ))}
      </div>
      {mode === "unirse" && (
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="GEO-42"
          maxLength={8}
          className="w-full rounded bg-slate-800 px-3 py-3 text-center text-2xl font-black tracking-widest text-white outline-none focus:ring-2 focus:ring-cyan-400"
        />
      )}
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Tu nombre"
        maxLength={16}
        className="w-full rounded bg-slate-800 px-3 py-3 text-white outline-none focus:ring-2 focus:ring-cyan-400"
      />
      <div>
        <p className="mb-2 text-sm text-slate-400">Color de tu imperio</p>
        <div className="flex flex-wrap gap-2">
          {EMPIRE_COLORS.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              aria-label={`Color ${c}`}
              className={`h-9 w-9 rounded-full ${color === c ? "ring-4 ring-white" : ""}`}
              style={{ background: c }}
            />
          ))}
        </div>
      </div>
      {mode === "crear" && (
        <div>
          <p className="mb-2 text-sm text-slate-400">Duración de la partida</p>
          <div className="flex gap-2">
            {[180, 240, 300].map((d) => (
              <button
                key={d}
                onClick={() => setDuration(d)}
                className={`rounded-lg px-3 py-2 font-bold ${duration === d ? "bg-pink-500 text-white" : "bg-slate-800 text-slate-300"}`}
              >
                {d / 60} min
              </button>
            ))}
          </div>
        </div>
      )}
      {err && <p className="rounded bg-red-900/60 px-3 py-2 text-sm text-red-200">{err}</p>}
      <button
        disabled={busy || !name.trim() || (mode === "unirse" && code.length < 5)}
        onClick={submit}
        className="w-full rounded-xl bg-pink-500 py-3 text-lg font-black text-white hover:bg-pink-400 disabled:opacity-40"
      >
        {mode === "crear" ? "CREAR SALA" : "ENTRAR"}
      </button>
    </div>
  );
}
