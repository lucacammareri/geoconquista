"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface Profile {
  id: string;
  name: string | null;
  email: string | null;
  wins: number;
  rank: string;
}

const RANKS: Record<string, { label: string; emoji: string }> = {
  sin_rango: { label: "Sin rango", emoji: "⚪" },
  alumno: { label: "Alumno", emoji: "🎓" },
  auditor: { label: "Auditor", emoji: "👂" },
  guardian_de_piso: { label: "Guardián de Piso", emoji: "🛡️" },
};

export default function Auth() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    const sb = supabase;
    const init = async () => {
      const { data: { session } } = await sb.auth.getSession();
      setUser(session?.user ?? null);
      if (session?.user) {
        await loadProfile(session.user.id);
      }
      setLoading(false);
    };
    init();

    const { data: listener } = sb.auth.onAuthStateChange(async (event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        await loadProfile(session.user.id);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => listener?.subscription?.unsubscribe?.();
  }, []);

  const loadProfile = async (userId: string) => {
    if (!supabase) return;
    const { data } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
    if (data) setProfile(data as Profile);
  };

  const signInWithGoogle = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) alert(error.message);
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  };

  const rankLabel = profile ? (RANKS[profile.rank] || RANKS.sin_rango) : RANKS.sin_rango;
  const wins = profile?.wins ?? 0;

  if (loading) {
    return <p className="text-center text-slate-400">Conectando...</p>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-pink-500/40 bg-slate-900 p-8 text-center space-y-4">
        <h1 className="neon text-2xl font-black text-white">🌍 GeoConquista</h1>
        <p className="text-slate-300">Iniciá sesión con Google para guardar tus victorias y subir de rango.</p>
        <button
          onClick={signInWithGoogle}
          className="w-full rounded-xl bg-blue-500 py-3 text-xl font-bold text-white hover:bg-blue-400 shadow-[0_0_20px_rgba(59,130,246,0.4)]"
        >
          Iniciar sesión con Google
        </button>
        <p className="text-xs text-slate-500">Sin login podés jugar modo clásico sin guardado de rangos.</p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-3 p-4 bg-slate-800 rounded-lg border border-slate-700 mb-4">
      <div className="flex items-center gap-2">
        <span className="text-lg">{rankLabel.emoji}</span>
        <span className="font-bold text-white">{user.email}</span>
        <span className="px-2 py-0.5 rounded bg-slate-700 text-xs text-cyan-300 font-bold">
          {rankLabel.label} · {wins} victoria{wins === 1 ? "" : "s"}
        </span>
      </div>
      <button
        onClick={signOut}
        className="text-sm text-slate-400 underline hover:text-white hover:underline"
      >
        Cerrar sesión
      </button>
    </div>
  );
}