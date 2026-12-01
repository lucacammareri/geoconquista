"use client";

import { useEffect, useRef, useState } from "react";
import { BY_ID } from "@/lib/countries";
import { supabase } from "@/lib/supabase";
import { CARTAS, EVENTOS, activeBlocks, activeEvent, canReach, costOf, errorText, scoreOf, ts } from "@/lib/live";
import type { useLiveRoom } from "@/lib/useLiveRoom";
import QuizPanel from "./QuizPanel";
import LiveMap from "./LiveMap";

type Tab = "quiz" | "mapa" | "ranking";

export default function LiveGame({ live, playerId }: { live: ReturnType<typeof useLiveRoom>; playerId: string }) {
  const { room, players, terrs, now, me, lastSabotage } = live;
  const [tab, setTab] = useState<Tab>("quiz");
  const [selected, setSelected] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [notice, setNotice] = useState("");
  const [shake, setShake] = useState(false);
  const [cardKind, setCardKind] = useState<string | null>(null);
  const [ending, setEnding] = useState(false);
  const lastEvent = useRef<string | null>(null);

  const say = (msg: string, ms = 2200) => {
    setToast(msg);
    setTimeout(() => setToast((t) => (t === msg ? "" : t)), ms);
  };
  const doShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 700);
  };

  // Avisos de sabotaje para toda la sala + temblor si es contra mí
  useEffect(() => {
    if (!lastSabotage) return;
    const from = players.find((p) => p.id === lastSabotage.from_player)?.name ?? "Alguien";
    const to = players.find((p) => p.id === lastSabotage.to_player)?.name ?? "alguien";
    const c = CARTAS[lastSabotage.kind];
    setNotice(`${c?.icono ?? "⚠"} ${from} usó ${c?.nombre ?? lastSabotage.kind} contra ${to}`);
    const t = setTimeout(() => setNotice(""), 4000);
    if (lastSabotage.to_player === playerId) doShake();
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastSabotage]);

  const ev = room ? activeEvent(room, now) : null;
  useEffect(() => {
    if (ev && ev !== lastEvent.current) doShake();
    lastEvent.current = ev;
  }, [ev]);

  if (!room || !me) return null;

  const left = Math.max(0, (ts(room.ends_at) - now) / 1000);
  const total = room.duration_sec;
  const urgent = left <= 10;
  const frozen = ts(me.frozen_until) > now;
  const scrambled = ts(me.scramble_until) > now;
  const blocks = activeBlocks(playerId, terrs);
  const mm = String(Math.floor(left / 60)).padStart(1, "0");
  const ss = String(Math.floor(left % 60)).padStart(2, "0");

  const selTerr = selected ? terrs.find((t) => t.country_id === selected) : undefined;
  const selCost = selected ? costOf(selected, room, selTerr, now) : null;
  const selMine = selTerr?.owner_id === playerId;
  const selReach = selected ? canReach(selected, playerId, room, terrs, now) : false;

  const isHost = room.host_id === playerId;

  const handleEndGame = async () => {
    setEnding(true);
    try {
      if (supabase) {
        const { error } = await supabase.rpc("end_room", { p_code: room.code, p_player: playerId });
        if (error) say(errorText(error));
      }
    } catch (e) {
      say(errorText(e));
    } finally {
      setEnding(false);
    }
  };

  const conquer = async () => {
    if (!selected || selCost === null) return;
    const { error } = await supabase!.rpc("conquer", { p_player: playerId, p_country: selected, p_cost: selCost });
    if (error) return say(errorText(error));
    say(`🏴 ¡Conquistaste ${BY_ID[selected].nombre}!`);
    setSelected(null);
    live.reload();
  };

  const useCard = async (targetPlayer: string | null, country: string | null) => {
    if (!cardKind) return;
    const { error } = await supabase!.rpc("use_card", {
      p_player: playerId,
      p_kind: cardKind,
      p_target: targetPlayer,
      p_country: country,
    });
    setCardKind(null);
    if (error) say(errorText(error));
    live.reload();
  };

  const rivals = players.filter((p) => p.id !== playerId);
  const enemyTerrs = terrs.filter((t) => t.owner_id && t.owner_id !== playerId);
  const ranked = [...players].map((p) => ({ p, s: scoreOf(p.id, terrs), n: terrs.filter((t) => t.owner_id === p.id).length })).sort((a, b) => b.s - a.s);

  const mapEl = (
    <div className="space-y-2">
      <LiveMap room={room} players={players} terrs={terrs} meId={playerId} now={now} selected={selected} onSelect={setSelected} />
      <div className="rounded-xl bg-slate-900 p-3 text-sm">
        {selected ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-bold text-white">
              {BY_ID[selected].nombre} <span className="text-xs text-slate-400">({BY_ID[selected].categoria})</span>
            </span>
            {selMine ? (
              <span className="text-yellow-300">Es tuyo</span>
            ) : selCost === null ? (
              <span className="text-slate-400">🔒 Bloqueado por Lluvia Orográfica</span>
            ) : !selReach ? (
              <span className="text-slate-400">Solo podés atacar países vecinos a los tuyos</span>
            ) : (
              <button
                onClick={conquer}
                disabled={frozen || me.energy < selCost}
                className="ml-auto rounded-lg bg-pink-500 px-4 py-2 font-black text-white hover:bg-pink-400 disabled:opacity-40"
              >
                {frozen ? "🛑 Congelado" : `⚔ CONQUISTAR ⚡${selCost}`}
              </button>
            )}
          </div>
        ) : (
          <span className="text-slate-400">Tocá un país. Periférico ⚡20 (1★) · Emergente ⚡40 (3★) · Central ⚡70 (5★)</span>
        )}
      </div>
    </div>
  );

  const rankEl = (
    <ul className="space-y-1 rounded-xl bg-slate-900 p-3">
      {ranked.map((r, i) => (
        <li key={r.p.id} className={`flex items-center gap-2 rounded px-2 py-1 text-sm ${r.p.id === playerId ? "bg-slate-800" : ""}`}>
          <span className="w-5 text-slate-500">{i + 1}</span>
          <span className="h-3 w-3 rounded-full" style={{ background: r.p.color }} />
          <span className="truncate font-semibold text-white">{r.p.name}</span>
          {activeBlocks(r.p.id, terrs).length > 0 && <span title={activeBlocks(r.p.id, terrs).join(", ")}>🤝</span>}
          <span className="ml-auto whitespace-nowrap text-slate-400">
            {r.n}🏴 ⚡{r.p.energy} <b className="text-yellow-300">★{r.s}</b>
          </span>
        </li>
      ))}
    </ul>
  );

  return (
    <div className={`space-y-3 ${shake ? "shake" : ""}`}>
      {/* Reloj global */}
      <div className="rounded-xl bg-slate-900 p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className={`text-3xl font-black tabular-nums ${urgent ? "alarm text-red-400" : "text-cyan-300"}`}>
            ⏱ {mm}:{ss}
          </span>
          <div className="text-right">
            <p className="text-2xl font-black text-yellow-300">⚡ {me.energy}</p>
            <p className="text-xs text-slate-400">
              {me.name} · ★{scoreOf(playerId, terrs)}
              {blocks.length ? ` · 🤝 ${blocks.join(", ")}` : ""}
            </p>
          </div>
        </div>
        {isHost && (
          <button
            onClick={handleEndGame}
            disabled={ending}
            className="w-full rounded-xl bg-red-500 py-3 text-sm font-bold text-white hover:bg-red-400 disabled:opacity-50"
          >
            🛑 FINALIZAR PARTIDA
          </button>
        )}
        <div className="h-3 overflow-hidden rounded-full bg-slate-700">
          <div className={`h-full transition-all ${urgent ? "bg-red-500" : "bg-cyan-400"}`} style={{ width: `${(left / total) * 100}%` }} />
        </div>
      </div>

      {ev && (
        <div className="alarm rounded-xl border border-red-500 bg-red-950/70 px-4 py-2 text-center font-bold text-red-100">
          🚨 {EVENTOS[ev].icono} {EVENTOS[ev].nombre}: {EVENTOS[ev].texto} ({Math.max(0, Math.ceil((ts(room.event_until) - now) / 1000))}s)
        </div>
      )}
      {frozen && <div className="rounded-xl bg-sky-900/70 px-4 py-2 text-center font-bold text-sky-100">🛑 Cierre de Aduanas: no podés atacar ({Math.ceil((ts(me.frozen_until) - now) / 1000)}s)</div>}
      {notice && <div className="rounded-xl bg-fuchsia-900/70 px-4 py-2 text-center text-sm font-bold text-fuchsia-100">{notice}</div>}

      {/* Cartas */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-400">Cartas de sabotaje:</span>
        {me.cards.length === 0 && <span className="text-xs text-slate-500">hacé rachas de 3 o respondé difíciles para ganar una</span>}
        {me.cards.map((k, i) => (
          <button
            key={k + i}
            onClick={() => setCardKind(k)}
            title={CARTAS[k].texto}
            className="rounded-lg border border-fuchsia-400/60 bg-fuchsia-950 px-3 py-1 text-sm font-bold text-fuchsia-100 hover:bg-fuchsia-900"
          >
            {CARTAS[k].icono} {CARTAS[k].nombre}
          </button>
        ))}
      </div>

      {/* Tabs (móvil) */}
      <div className="grid grid-cols-3 gap-2 lg:hidden">
        {(["quiz", "mapa", "ranking"] as Tab[]).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-lg py-2 text-sm font-bold ${tab === t ? "bg-cyan-400 text-slate-900" : "bg-slate-800 text-slate-300"}`}>
            {t === "quiz" ? "❓ Preguntas" : t === "mapa" ? "🗺 Mapa" : "🏅 Ranking"}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className={`${tab === "quiz" ? "block" : "hidden"} space-y-3 lg:block`}>
          <div className="rounded-xl bg-slate-900 p-4">
            <QuizPanel
              playerId={playerId}
              scrambled={scrambled}
              streak={me.streak}
              onResult={(info) => {
                if (!info) return say("❌ ¡Racha perdida!");
                say(`+${info.gain}⚡${info.multiplier > 1 ? " REVOLUCIÓN x2 🔥" : ""}${info.card ? ` · ¡Carta: ${CARTAS[info.card].nombre}!` : ""}`);
              }}
            />
          </div>
          <div className="hidden lg:block">{rankEl}</div>
        </div>
        <div className={`${tab === "mapa" ? "block" : "hidden"} lg:block`}>{mapEl}</div>
        <div className={`${tab === "ranking" ? "block" : "hidden"} lg:hidden`}>{rankEl}</div>
      </div>

      {toast && (
        <div className="pop pointer-events-none fixed bottom-6 left-1/2 z-40 -translate-x-1/2 rounded-full bg-white px-5 py-2 font-black text-slate-900 shadow-xl">
          {toast}
        </div>
      )}

      {cardKind && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setCardKind(null)}>
          <div className="pop max-h-[80vh] w-full max-w-sm overflow-y-auto rounded-2xl bg-slate-800 p-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="mb-1 text-lg font-black text-fuchsia-200">
              {CARTAS[cardKind].icono} {CARTAS[cardKind].nombre}
            </h3>
            <p className="mb-3 text-sm text-slate-300">{CARTAS[cardKind].texto}</p>
            {cardKind === "subduccion" ? (
              enemyTerrs.length ? (
                <div className="grid grid-cols-2 gap-2">
                  {enemyTerrs.map((t) => (
                    <button key={t.country_id} onClick={() => useCard(t.owner_id, t.country_id)} className="rounded bg-slate-700 px-2 py-2 text-left text-sm text-white hover:bg-slate-600">
                      {BY_ID[t.country_id].nombre}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-slate-400">Nadie tiene países todavía.</p>
              )
            ) : rivals.length ? (
              <div className="space-y-2">
                {rivals.map((p) => (
                  <button key={p.id} onClick={() => useCard(p.id, null)} className="flex w-full items-center gap-2 rounded bg-slate-700 px-3 py-2 text-white hover:bg-slate-600">
                    <span className="h-3 w-3 rounded-full" style={{ background: p.color }} />
                    {p.name}
                    <span className="ml-auto text-xs text-slate-300">⚡{p.energy}</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-slate-400">No hay rivales en la sala.</p>
            )}
            <button onClick={() => setCardKind(null)} className="mt-3 w-full rounded bg-slate-600 py-2 text-sm text-white">
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
