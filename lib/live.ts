import { BLOQUES, BY_ID, COUNTRIES, Categoria, NEIGHBORS, Region } from "./countries";

export interface Room {
  code: string;
  status: "lobby" | "playing" | "finished";
  host_id: string | null;
  duration_sec: number;
  started_at: string | null;
  ends_at: string | null;
  event_key: "eurozona" | "orografica" | "globalizacion" | null;
  event_until: string | null;
  next_event_at: string | null;
}

export interface LivePlayer {
  id: string;
  room_code: string;
  name: string;
  color: string;
  energy: number;
  streak: number;
  correct_count: number;
  frozen_until: string | null;
  scramble_until: string | null;
  cards: string[];
}

export interface Territory {
  room_code: string;
  country_id: string;
  owner_id: string | null;
  weakened_until: string | null;
}

export interface Sabotage {
  id: number;
  room_code: string;
  from_player: string;
  to_player: string;
  kind: string;
  target_country: string | null;
}

export const EMPIRE_COLORS = [
  "#ff3b6b", "#22d3ee", "#a3e635", "#facc15", "#c084fc", "#fb923c",
  "#34d399", "#60a5fa", "#f472b6", "#e2e8f0",
  "#14b8a6", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4",
  "#84cc16", "#f97316", "#db2777", "#6366f1", "#0ea5e9",
  "#10b981", "#fbbf24", "#e11d48", "#a855f7", "#be185d",
  "#0891b2", "#15803d", "#d97706", "#c2410c", "#9d174d",
  "#4f46e5", "#0284c7", "#166534", "#b45309", "#be123c",
  "#4338ca", "#0369a1", "#14532d", "#92400e", "#881337",
];

export const COSTO: Record<Categoria, number> = { periferico: 20, emergente: 40, central: 70 };
export const PUNTOS: Record<Categoria, number> = { periferico: 1, emergente: 3, central: 5 };
export const BONO_BLOQUE = 4;

export const CARTAS: Record<string, { nombre: string; icono: string; texto: string }> = {
  offshoring: { nombre: "Offshoring", icono: "💸", texto: "Robá el 25% de la Energía de un rival" },
  aduanas: { nombre: "Cierre de Aduanas", icono: "🛑", texto: "Congelá a un rival 10 s (no puede atacar)" },
  demagogia: { nombre: "Demagogia", icono: "🌀", texto: "Mezclá los botones de un rival 15 s" },
  subduccion: { nombre: "Subducción", icono: "🌋", texto: "Bajá a la mitad la defensa de un país enemigo" },
};

export const EVENTOS: Record<string, { nombre: string; icono: string; texto: string }> = {
  eurozona: { nombre: "Crisis de la Eurozona", icono: "📉", texto: "Los países de Europa cuestan la mitad" },
  orografica: { nombre: "Lluvia Orográfica (Barlovento)", icono: "🌧", texto: "Las zonas montañosas están bloqueadas" },
  globalizacion: { nombre: "Globalización Extrema", icono: "🌐", texto: "Sin límites: atacá cualquier país" },
};

export const ts = (v: string | null) => (v ? new Date(v).getTime() : 0);

export function activeEvent(room: Room, now: number) {
  return room.event_key && ts(room.event_until) > now ? room.event_key : null;
}

/** Costo de conquistar; null si está bloqueado */
export function costOf(countryId: string, room: Room, terr: Territory | undefined, now: number): number | null {
  const c = BY_ID[countryId];
  const ev = activeEvent(room, now);
  if (ev === "orografica" && c.montana) return null;
  let cost = COSTO[c.categoria];
  if (ev === "eurozona" && c.region === "Europa") cost = Math.ceil(cost / 2);
  if (terr && ts(terr.weakened_until) > now) cost = Math.ceil(cost / 2);
  return Math.max(5, cost);
}

export function canReach(countryId: string, playerId: string, room: Room, terrs: Territory[], now: number) {
  if (activeEvent(room, now) === "globalizacion") return true;
  const mine = terrs.filter((t) => t.owner_id === playerId).map((t) => t.country_id);
  if (mine.length === 0) return true; // primer desembarco
  return NEIGHBORS[countryId].some((n) => mine.includes(n));
}

export function activeBlocks(playerId: string, terrs: Territory[]) {
  const out: string[] = [];
  (Object.keys(BLOQUES) as Region[]).forEach((region) => {
    const b = BLOQUES[region];
    if (!b) return;
    const n = terrs.filter((t) => t.owner_id === playerId && BY_ID[t.country_id].region === region).length;
    if (n >= b.minimo) out.push(b.nombre);
  });
  return out;
}

export function scoreOf(playerId: string, terrs: Territory[]) {
  const base = terrs
    .filter((t) => t.owner_id === playerId)
    .reduce((s, t) => s + PUNTOS[BY_ID[t.country_id].categoria], 0);
  return base + activeBlocks(playerId, terrs).length * BONO_BLOQUE;
}

export const ALL_COUNTRY_IDS = COUNTRIES.map((c) => c.id);

const ERRORES: Record<string, string> = {
  room_not_found: "No existe esa sala.",
  room_finished: "Esa partida ya terminó.",
  room_full: "La sala está llena.",
  color_taken: "Ese color de imperio ya está en uso.",
  name_required: "Poné un nombre.",
  not_host: "Solo el anfitrión puede iniciar.",
  frozen: "¡Estás congelado por Cierre de Aduanas!",
  not_enough_energy: "No te alcanza la Energía.",
  room_not_playing: "La partida no está en juego.",
};
export const errorText = (e: unknown) => {
  const m = (e as { message?: string })?.message ?? "";
  return ERRORES[m] ?? (m || "Error de conexión");
};
