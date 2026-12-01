"use client";

import { LivePlayer, scoreOf } from "@/lib/live";
import type { useLiveRoom } from "@/lib/useLiveRoom";

export default function Podium({ live, onLeave }: { live: ReturnType<typeof useLiveRoom>; onLeave: () => void }) {
  const ranked = [...live.players]
    .map((p) => ({ p, score: scoreOf(p.id, live.terrs), n: live.terrs.filter((t) => t.owner_id === p.id).length }))
    .sort((a, b) => b.score - a.score || b.p.energy - a.p.energy);
  const top = ranked.slice(0, 3);
  // orden visual: 2º, 1º, 3º (cada uno conserva su puesto real)
  const order = [1, 0, 2].filter((rank) => top[rank]).map((rank) => ({ ...top[rank], rank }));
  const heights = ["h-48", "h-32", "h-24"]; // por puesto: 1º, 2º, 3º
  const medal = ["🥇", "🥈", "🥉"];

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
