"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { ALL_COUNTRY_IDS, errorText } from "@/lib/live";
import { useLiveRoom } from "@/lib/useLiveRoom";
import LiveGame from "./LiveGame";
import Podium from "./Podium";

export default function RoomView({ code, playerId, onLeave }: { code: string; playerId: string; onLeave: () => void }) {
  const live = useLiveRoom(code, playerId);
  const { room, players, me, missing } = live;
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const handleLeave = async () => {
    setBusy(true);
    try {
      if (supabase) {
        await supabase.rpc("leave_room", { p_code: code, p_player: playerId });
      }
    } catch (e) {
      console.error("Error al salir de la sala:", e);
    } finally {
      setBusy(false);
      onLeave();
    }
  };

  const handleEndGame = async () => {
    setBusy(true);
    try {
      if (supabase) {
        const { error } = await supabase.rpc("end_room", { p_code: code, p_player: playerId });
        if (error) setErr(errorText(error));
      }
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  if (missing) {
    return (
      <div className="mx-auto max-w-md rounded-2xl bg-slate-900 p-6 text-center">
        <p className="mb-3 text-slate-200">Esa sala ya no existe.</p>
        <button onClick={onLeave} className="rounded-lg bg-cyan-400 px-4 py-2 font-bold text-slate-900">
          Volver
        </button>
      </div>
    );
  }
  if (!room || !me) return <p className="text-center text-slate-400">Conectando…</p>;

  if (room.status === "finished") return <Podium live={live} onLeave={onLeave} />;
  if (room.status === "playing") return <LiveGame live={live} playerId={playerId} />;

  const isHost = room.host_id === playerId;
  const start = async () => {
    setErr("");
    const { error } = await supabase!.rpc("start_room", { p_code: code, p_player: playerId, p_countries: ALL_COUNTRY_IDS });
    if (error) setErr(errorText(error));
  };

  return (
    <div className="mx-auto max-w-lg space-y-4 rounded-2xl border border-pink-500/40 bg-slate-900 p-6 text-center">
      <p className="text-sm text-slate-400">Código de la sala — compartilo con tus compañeros</p>
      <p className="neon text-6xl font-black tracking-widest text-pink-400">{code}</p>
      <p className="text-slate-300">
        Partida de {room.duration_sec / 60} min · {players.length} jugador{players.length === 1 ? "" : "es"}
      </p>
      <ul className="grid grid-cols-2 gap-2">
        {players.map((p) => (
          <li key={p.id} className="flex items-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-left">
            <span className="h-4 w-4 shrink-0 rounded-full" style={{ background: p.color }} />
            <span className="truncate font-semibold text-white">{p.name}</span>
            {p.id === room.host_id && <span className="ml-auto text-xs text-yellow-300">👑</span>}
          </li>
        ))}
      </ul>
      {err && <p className="rounded bg-red-900/60 px-3 py-2 text-sm text-red-200">{err}</p>}
      {isHost ? (
        <>
          <button
            onClick={start}
            disabled={busy}
            className="w-full rounded-xl bg-green-400 py-3 text-xl font-black text-slate-900 hover:bg-green-300 disabled:opacity-50"
          >
            ¡INICIAR PARTIDA!
          </button>
          <button
            onClick={handleEndGame}
            disabled={busy}
            className="mt-2 w-full rounded-xl bg-red-500 py-3 text-xl font-bold text-white hover:bg-red-400 disabled:opacity-50"
          >
            🛑 FINALIZAR PARTIDA
          </button>
        </>
      ) : (
        <p className="animate-pulse text-slate-300">Esperando que el anfitrión inicie…</p>
      )}
      <button onClick={handleLeave} disabled={busy} className="text-sm text-slate-500 underline disabled:opacity-40">
        Salir de la sala
      </button>
    </div>
  );
}
