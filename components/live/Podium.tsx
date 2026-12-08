"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { LivePlayer, scoreOf } from "@/lib/live";
import type { useLiveRoom } from "@/lib/useLiveRoom";

const RANKS: Record<string, { label: string; emoji: string }> = {
  sin_rango: { label: "Sin rango", emoji: "⚪" },
  alumno: { label: "Alumno", emoji: "🎓" },
  auditor: { label: "Auditor", emoji: "👂" },
  guardian_de_piso: { label: "Guardián de Piso", emoji: "🛡️" },
};

export default function Podium({ live, onLeave }: { live: ReturnType<typeof useLiveRoom>; onLeave: () => void }) {
  const ranked = [...live.players]
    .map((p) => ({ p, score: scoreOf(p.id, live.terrs), n: live.terrs.filter((t) => t.owner_id === p.id).length }))
    .sort((a, b) => b.score - a.score || b.p.energy - a.p.energy);
  const top = ranked.slice(0, 3);
  // orden visual: 2º, 1º, 3º (cada uno conserva su puesto real)
  const order = [1, 0, 2].filter((rank) => top[rank]).map((rank) => ({ ...top[rank], rank }));
  const heights = ["h-48", "h-32", "h-24"]; // por puesto: 1º, 2º, 3º
  const medal = ["🥇", "🥈", "🥉"];

  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [registered, setRegistered] = useState(false);
  const [registering, setRegistering] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    const sb = supabase;
    const init = async () => {
      const { data: { session } } = await sb.auth.getSession();
      setUser(session?.user ?? null);
      if (session?.user) {
        const { data } = await sb.from("profiles").select("*").eq("id", session.user.id).maybeSingle();
        setProfile(data ?? null);
      }
    };
    init();

    const { data: listener } = sb.auth.onAuthStateChange(async (event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        const { data } = await sb.from("profiles").select("*").eq("id", session.user.id).maybeSingle();
        setProfile(data ?? null);
      } else {
        setProfile(null);
      }
    });

    return () => listener?.subscription?.unsubscribe?.();
  }, []);

  const rankLabel = profile ? (RANKS[profile.rank] || RANKS.sin_rango) : RANKS.sin_rango;
  const wins = profile?.wins ?? 0;

  const registerWin = async () => {
    if (!user || !supabase) return;
    setRegistering(true);
    try {
      const { error } = await supabase.rpc("record_win", { p_user_id: user.id });
      if (error) throw error;
      setRegistered(true);
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      setProfile(data ?? null);
    } catch (e) {
      alert("No se pudo registrar la victoria: " + (e as Error).message);
    } finally {
      setRegistering(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 text-center">
      <h2 className="neon text-4xl font-black text-yellow-300">🏆 ¡FIN DE LA PARTIDA!</h2>
      <div className="flex items-end justify-center gap-3">
        {order.map((r) => {
          const slot = r.rank;
          return (
            <div key={r.p.id} className="flex w-28 flex-col items-center sm:w-36">
              <span className="text-3xl">{medal[slot]}</span>
              <span className="mb-1 max-w-full truncate font-bold text-white">{r.p.name}</span>
              <div
                className={`podium-bar flex w-full items-start justify-center rounded-t-xl pt-2 text-2xl font-black text-slate-900 ${heights[slot]}`}
                style={{ background: r.p.color, animationDelay: `${(2 - slot) * 0.4}s` }}
              >
                {r.score}
              </div>
            </div>
          );
        })}
      </div>

      {user && (
        <div className="rounded-xl bg-slate-800 p-4 border border-slate-700">
          <p className="text-slate-300 text-sm mb-2">
            {rankLabel.emoji} <span className="font-bold text-white">{rankLabel.label}</span> ·{" "}
            <span className="text-cyan-300">{wins} victoria{wins === 1 ? "" : "s"}</span>
          </p>
          {!registered && (
            <button
              onClick={registerWin}
              disabled={registering}
              className="w-full rounded-xl bg-pink-500 py-3 text-sm font-bold text-white hover:bg-pink-400 disabled:opacity-50"
            >
              {registering ? "Registrando…" : "🏆 Registrar mi victoria"}
            </button>
          )}
          {registered && (
            <p className="text-xs text-green-400 font-bold mt-2">¡Victoria registrada!</p>
          )}
        </div>
      )}

      <ul className="space-y-1 rounded-xl bg-slate-900 p-4 text-left text-sm">
        {ranked.map((r, i) => (
          <li key={r.p.id} className="flex items-center gap-2 text-slate-200">
            <span className="w-6 text-slate-500">{i + 1}.</span>
            <span className="h-3 w-3 rounded-full" style={{ background: r.p.color }} />
            <span className="font-semibold">{r.p.name}</span>
            <span className="ml-auto text-slate-400">
              {r.n} países · ✓{(r.p as LivePlayer).correct_count} · ★{r.score}
            </span>
          </li>
        ))}
      </ul>
      <button onClick={onLeave} className="rounded-xl bg-cyan-400 px-6 py-3 font-black text-slate-900 hover:bg-cyan-300">
        Volver al inicio
      </button>
    </div>
  );
}
