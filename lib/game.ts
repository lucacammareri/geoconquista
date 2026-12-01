import { BLOQUES, BY_ID, COUNTRIES, Region, defensa, inRange, isNeighbor } from "./countries";
import { shuffle } from "./questions";

export const PLAYER_COLORS = ["#ef4444", "#3b82f6", "#22c55e", "#eab308"];
export const MAX_ROUNDS = 15;
export const WIN_RATIO = 0.6;
export const ATTACKS_PER_TURN = 3;
export const TECH_RANGE_UNLOCK = 6;

export interface Player {
  id: number;
  name: string;
  color: string;
  cpu: boolean;
  politica: number;
  economia: number;
  tecnologia: number;
  streak: number; // respuestas incorrectas seguidas
  degradado: boolean; // Democracia -> Demagogia
}

export interface GameEvent {
  clave: "humboldt" | "sotavento" | "golfo";
  titulo: string;
  texto: string;
}

export interface GameState {
  players: Player[];
  owners: Record<string, number>;
  current: number;
  round: number;
  attacksLeft: number;
  frozen: Record<string, number>;
  evento: GameEvent | null;
  log: string[];
  winner: number | null;
  winReason: string;
  units: number[];
  usedQ: number[];
}

export function createGame(names: string[], cpuFlags: boolean[], units: number[]): GameState {
  const players: Player[] = names.map((name, i) => ({
    id: i,
    name,
    color: PLAYER_COLORS[i],
    cpu: cpuFlags[i],
    politica: 0,
    economia: 0,
    tecnologia: 0,
    streak: 0,
    degradado: false,
  }));
  const ids = shuffle(COUNTRIES.map((c) => c.id));
  const owners: Record<string, number> = {};
  ids.forEach((id, i) => (owners[id] = i % players.length));
  const s: GameState = {
    players,
    owners,
    current: 0,
    round: 1,
    attacksLeft: ATTACKS_PER_TURN,
    frozen: {},
    evento: null,
    log: ["¡Comienza la partida! Ronda 1."],
    winner: null,
    winReason: "",
    units,
    usedQ: [],
  };
  return applyBlockBonus(s);
}

export function ownedBy(s: GameState, pid: number): string[] {
  return Object.keys(s.owners).filter((id) => s.owners[id] === pid);
}

export function timeFor(p: Player) {
  return p.degradado ? 12 : 20;
}

export function techRangeUnlocked(p: Player) {
  return p.tecnologia >= TECH_RANGE_UNLOCK;
}

export function canAttack(s: GameState, from: string, to: string): boolean {
  const p = s.players[s.current];
  if (s.owners[from] !== p.id || s.owners[to] === p.id) return false;
  if (s.frozen[from] || s.frozen[to]) return false;
  if (isNeighbor(from, to)) return true;
  return techRangeUnlocked(p) && inRange(from, to);
}

export function targetsFrom(s: GameState, from: string): string[] {
  return COUNTRIES.filter((c) => canAttack(s, from, c.id)).map((c) => c.id);
}

export function blocksOf(s: GameState, pid: number): { region: Region; nombre: string }[] {
  const out: { region: Region; nombre: string }[] = [];
  (Object.keys(BLOQUES) as Region[]).forEach((region) => {
    const b = BLOQUES[region];
    if (!b) return;
    const n = ownedBy(s, pid).filter((id) => BY_ID[id].region === region).length;
    if (n >= b.minimo) out.push({ region, nombre: b.nombre });
  });
  return out;
}

function applyBlockBonus(s: GameState): GameState {
  const p = s.players[s.current];
  const blocks = blocksOf(s, p.id);
  if (blocks.length) {
    p.economia += blocks.length * 2;
    s.log.unshift(`${p.name} activa ${blocks.map((b) => b.nombre).join(", ")}: +${blocks.length * 2} Economía.`);
  }
  return s;
}

export function scoreOf(s: GameState, pid: number) {
  const p = s.players[pid];
  return ownedBy(s, pid).length * 2 + p.politica + p.economia + p.tecnologia;
}

function checkWinner(s: GameState) {
  const total = COUNTRIES.length;
  const alive = s.players.filter((p) => ownedBy(s, p.id).length > 0);
  if (alive.length === 1) {
    s.winner = alive[0].id;
    s.winReason = "Conquistó todos los territorios.";
    return;
  }
  for (const p of s.players) {
    if (ownedBy(s, p.id).length / total >= WIN_RATIO) {
      s.winner = p.id;
      s.winReason = `Controla el ${Math.round(WIN_RATIO * 100)}% del mapa.`;
      return;
    }
  }
  if (s.round > MAX_ROUNDS) {
    const best = [...s.players].sort((a, b) => scoreOf(s, b.id) - scoreOf(s, a.id))[0];
    s.winner = best.id;
    s.winReason = `Mayor puntaje tras ${MAX_ROUNDS} rondas.`;
  }
}

const EVENTOS: GameEvent[] = [
  {
    clave: "humboldt",
    titulo: "Corriente de Humboldt",
    texto: "La corriente fría cubre de niebla la costa del Pacífico: Chile y Perú quedan congelados esta ronda.",
  },
  {
    clave: "sotavento",
    titulo: "Efecto Sotavento",
    texto: "Aire seco tras la cordillera: Argentina y Bolivia no pueden atacar ni ser atacados esta ronda.",
  },
  {
    clave: "golfo",
    titulo: "Corriente del Golfo",
    texto: "Clima templado en Europa occidental: quien tenga Reino Unido, Francia o España gana +1 Economía por país.",
  },
];

function rollEvent(s: GameState) {
  s.evento = null;
  if (Math.random() > 0.4) return;
  const e = EVENTOS[Math.floor(Math.random() * EVENTOS.length)];
  s.evento = e;
  if (e.clave === "humboldt") ["CHL", "PER"].forEach((id) => (s.frozen[id] = 1));
  if (e.clave === "sotavento") ["ARG", "BOL"].forEach((id) => (s.frozen[id] = 1));
  if (e.clave === "golfo") {
    ["GBR", "FRA", "ESP"].forEach((id) => {
      const o = s.owners[id];
      s.players[o].economia += 1;
    });
  }
  s.log.unshift(`Evento: ${e.titulo}.`);
}

export function endTurn(prev: GameState): GameState {
  const s: GameState = structuredClone(prev);
  checkWinner(s);
  if (s.winner !== null) return s;
  let guard = 0;
  do {
    const next = (s.current + 1) % s.players.length;
    if (next <= s.current) {
      s.round += 1;
      Object.keys(s.frozen).forEach((id) => {
        s.frozen[id] -= 1;
        if (s.frozen[id] <= 0) delete s.frozen[id];
      });
      checkWinner(s);
      if (s.winner !== null) return s;
      rollEvent(s);
      s.log.unshift(`— Ronda ${s.round} —`);
    }
    s.current = next;
    guard++;
  } while (ownedBy(s, s.current).length === 0 && guard < 10);
  s.attacksLeft = ATTACKS_PER_TURN;
  return applyBlockBonus(s);
}

const UNIT_AXIS: Record<number, "politica" | "economia" | "tecnologia"> = {
  1: "politica",
  2: "economia",
  3: "tecnologia",
  4: "tecnologia",
};

export function resolveAttack(
  prev: GameState,
  from: string,
  to: string,
  correct: boolean,
  fast: boolean,
  unit: number,
  qid: number
): GameState {
  const s: GameState = structuredClone(prev);
  const p = s.players[s.current];
  s.usedQ.push(qid);
  const defensor = s.owners[to];
  if (correct) {
    const base = BY_ID[to].categoria === "central" ? 3 : BY_ID[to].categoria === "emergente" ? 2 : 1;
    const pts = base + (fast ? 1 : 0);
    p[UNIT_AXIS[unit]] += pts;
    p.streak = 0;
    if (p.degradado) {
      p.degradado = false;
      s.log.unshift(`${p.name} recupera la Democracia.`);
    }
    s.owners[to] = p.id;
    s.attacksLeft -= 1;
    s.log.unshift(
      `${p.name} conquista ${BY_ID[to].nombre} (de ${s.players[defensor].name}) desde ${BY_ID[from].nombre}. +${pts} ${UNIT_AXIS[unit]}.`
    );
    checkWinner(s);
    if (s.winner !== null) return s;
    if (s.attacksLeft <= 0) return endTurn(s);
    return s;
  }
  p.streak += 1;
  s.log.unshift(`${p.name} falla el ataque a ${BY_ID[to].nombre} y pierde el turno.`);
  if (p.streak >= 3 && !p.degradado) {
    p.degradado = true;
    s.log.unshift(`${p.name}: su gobierno degenera en Demagogia (menos tiempo para responder).`);
  }
  return endTurn(s);
}

/** IA sencilla: elige el ataque con menor defensa objetivo */
export function cpuPlan(s: GameState): { from: string; to: string } | null {
  const p = s.players[s.current];
  const options: { from: string; to: string; score: number }[] = [];
  for (const from of ownedBy(s, p.id)) {
    for (const to of targetsFrom(s, from)) {
      options.push({ from, to, score: defensa(to) + Math.random() });
    }
  }
  if (!options.length) return null;
  options.sort((a, b) => a.score - b.score);
  return options[0];
}

export function cpuAnswers(defensaTerritorio: number) {
  const prob = defensaTerritorio <= 1 ? 0.8 : defensaTerritorio === 2 ? 0.62 : 0.45;
  return Math.random() < prob;
}
