"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";
import { LivePlayer, Room, Sabotage, Territory, ts } from "./live";

export function useLiveRoom(code: string, playerId: string) {
  const [room, setRoom] = useState<Room | null>(null);
  const [players, setPlayers] = useState<LivePlayer[]>([]);
  const [terrs, setTerrs] = useState<Territory[]>([]);
  const [now, setNow] = useState(Date.now());
  const [missing, setMissing] = useState(false);
  const [lastSabotage, setLastSabotage] = useState<Sabotage | null>(null);
  const offset = useRef(0);
  const lastTick = useRef(0);
  const roomRef = useRef<Room | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const [r, p, t] = await Promise.all([
      supabase.from("rooms").select("*").eq("code", code).maybeSingle(),
      supabase.from("players").select("*").eq("room_code", code).order("joined_at"),
      supabase.from("territories").select("*").eq("room_code", code),
    ]);
    if (!r.error && !r.data) setMissing(true);
    if (r.data) {
      roomRef.current = r.data as Room;
      setRoom(r.data as Room);
    }
    if (p.data) setPlayers(p.data as LivePlayer[]);
    if (t.data) setTerrs(t.data as Territory[]);
  }, [code]);

  // Sincroniza el reloj con el del servidor
  useEffect(() => {
    if (!supabase) return;
    const t0 = Date.now();
    supabase.rpc("server_time").then(({ data }) => {
      if (data) offset.current = new Date(data as string).getTime() - (t0 + Date.now()) / 2;
    });
  }, []);

  useEffect(() => {
    if (!supabase) return;
    load();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const refresh = () => {
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        load();
      }, 120);
    };
    const f = (col: string) => ({ schema: "public", event: "*" as const, table: "", filter: `${col}=eq.${code}` });
    const ch = supabase
      .channel(`room-${code}-${playerId}`)
      .on("postgres_changes", { ...f("code"), table: "rooms" }, refresh)
      .on("postgres_changes", { ...f("room_code"), table: "players" }, refresh)
      .on("postgres_changes", { ...f("room_code"), table: "territories" }, refresh)
      .on("postgres_changes", { schema: "public", event: "INSERT", table: "sabotages", filter: `room_code=eq.${code}` }, (payload) => {
        setLastSabotage(payload.new as Sabotage);
        refresh();
      })
      .subscribe();
    const poll = setInterval(load, 4000); // red de seguridad
    return () => {
      if (timer) clearTimeout(timer);
      clearInterval(poll);
      supabase?.removeChannel(ch);
    };
  }, [code, playerId, load]);

  // Reloj + tick idempotente (eventos y fin de partida)
  useEffect(() => {
    const t = setInterval(() => {
      const n = Date.now() + offset.current;
      setNow(n);
      const r = roomRef.current;
      if (supabase && r && r.status === "playing" && n - lastTick.current > 1500) {
        if (n >= ts(r.ends_at) || (r.next_event_at && n >= ts(r.next_event_at))) {
          lastTick.current = n;
          supabase.rpc("tick_room", { p_code: code }).then(() => load());
        }
      }
    }, 250);
    return () => clearInterval(t);
  }, [code, load]);

  const me = players.find((p) => p.id === playerId) ?? null;
  return { room, players, terrs, now, me, missing, lastSabotage, reload: load };
}
