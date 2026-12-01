"use client";

import { useState } from "react";
import Lobby from "@/components/Lobby";
import Game from "@/components/Game";
import Notes from "@/components/Notes";
import LiveApp from "@/components/live/LiveApp";
import Auth from "@/components/Auth";
import { GameState, createGame } from "@/lib/game";

type Tab = "vivo" | "clasico" | "apuntes";
const TABS: { id: Tab; label: string }[] = [
  { id: "vivo", label: "⚡ En vivo" },
  { id: "clasico", label: "Modo clásico" },
  { id: "apuntes", label: "Apuntes" },
];

export default function Home() {
  const [tab, setTab] = useState<Tab>("vivo");
  const [game, setGame] = useState<GameState | null>(null);

  return (
    <main className="mx-auto max-w-7xl p-4">
      <Auth />

      <header className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="neon text-2xl font-black text-white">🌍 GeoConquista</h1>
        <nav className="ml-auto flex gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-3 py-2 text-sm font-semibold sm:px-4 ${tab === t.id ? "bg-sky-500 text-white" : "bg-slate-800 text-slate-300"}`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      {tab === "vivo" && <LiveApp />}
      {tab === "apuntes" && <Notes />}
      {tab === "clasico" &&
        (game ? (
          <Game state={game} setState={setGame} onExit={() => setGame(null)} />
        ) : (
          <Lobby onStart={(names, cpu, units) => setGame(createGame(names, cpu, units))} />
        ))}
    </main>
  );
}
