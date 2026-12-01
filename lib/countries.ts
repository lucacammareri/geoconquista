export type Categoria = "central" | "emergente" | "periferico";
export type Region = "Norteamérica" | "Sudamérica" | "Europa" | "África" | "Asia" | "Oceanía";

export interface Country {
  id: string;
  nombre: string;
  region: Region;
  categoria: Categoria;
  x: number;
  y: number;
  montana?: "Andes" | "Alpes" | "Himalaya"; // +1 defensa (plegamiento reciente)
}

export const COUNTRIES: Country[] = [
  // Norteamérica
  { id: "CAN", nombre: "Canadá", region: "Norteamérica", categoria: "central", x: 150, y: 60 },
  { id: "USA", nombre: "EE.UU.", region: "Norteamérica", categoria: "central", x: 150, y: 130 },
  { id: "MEX", nombre: "México", region: "Norteamérica", categoria: "emergente", x: 140, y: 200 },
  // Sudamérica
  { id: "COL", nombre: "Colombia", region: "Sudamérica", categoria: "emergente", x: 230, y: 270, montana: "Andes" },
  { id: "VEN", nombre: "Venezuela", region: "Sudamérica", categoria: "periferico", x: 300, y: 255 },
  { id: "PER", nombre: "Perú", region: "Sudamérica", categoria: "periferico", x: 220, y: 340, montana: "Andes" },
  { id: "BRA", nombre: "Brasil", region: "Sudamérica", categoria: "emergente", x: 300, y: 325 },
  { id: "BOL", nombre: "Bolivia", region: "Sudamérica", categoria: "periferico", x: 270, y: 395, montana: "Andes" },
  { id: "PAR", nombre: "Paraguay", region: "Sudamérica", categoria: "periferico", x: 340, y: 395 },
  { id: "CHL", nombre: "Chile", region: "Sudamérica", categoria: "emergente", x: 200, y: 420, montana: "Andes" },
  { id: "ARG", nombre: "Argentina", region: "Sudamérica", categoria: "emergente", x: 265, y: 465, montana: "Andes" },
  { id: "URY", nombre: "Uruguay", region: "Sudamérica", categoria: "periferico", x: 335, y: 465 },
  // Europa
  { id: "GBR", nombre: "Reino Unido", region: "Europa", categoria: "central", x: 470, y: 90 },
  { id: "FRA", nombre: "Francia", region: "Europa", categoria: "central", x: 480, y: 160, montana: "Alpes" },
  { id: "DEU", nombre: "Alemania", region: "Europa", categoria: "central", x: 545, y: 130 },
  { id: "POL", nombre: "Polonia", region: "Europa", categoria: "emergente", x: 615, y: 120 },
  { id: "ITA", nombre: "Italia", region: "Europa", categoria: "emergente", x: 550, y: 200, montana: "Alpes" },
  { id: "GRC", nombre: "Grecia", region: "Europa", categoria: "periferico", x: 620, y: 215 },
  { id: "ESP", nombre: "España", region: "Europa", categoria: "emergente", x: 440, y: 225 },
  { id: "PRT", nombre: "Portugal", region: "Europa", categoria: "periferico", x: 380, y: 215 },
  // África
  { id: "MAR", nombre: "Marruecos", region: "África", categoria: "periferico", x: 440, y: 300 },
  { id: "EGY", nombre: "Egipto", region: "África", categoria: "periferico", x: 585, y: 305 },
  { id: "NGA", nombre: "Nigeria", region: "África", categoria: "periferico", x: 510, y: 360 },
  { id: "ETH", nombre: "Etiopía", region: "África", categoria: "periferico", x: 600, y: 375 },
  { id: "ZAF", nombre: "Sudáfrica", region: "África", categoria: "emergente", x: 555, y: 455 },
  // Asia
  { id: "RUS", nombre: "Rusia", region: "Asia", categoria: "emergente", x: 700, y: 90 },
  { id: "KAZ", nombre: "Kazajistán", region: "Asia", categoria: "periferico", x: 720, y: 160 },
  { id: "CHN", nombre: "China", region: "Asia", categoria: "central", x: 780, y: 190, montana: "Himalaya" },
  { id: "JPN", nombre: "Japón", region: "Asia", categoria: "central", x: 860, y: 160 },
  { id: "SAU", nombre: "Arabia Saudita", region: "Asia", categoria: "emergente", x: 680, y: 285 },
  { id: "IND", nombre: "India", region: "Asia", categoria: "emergente", x: 765, y: 285, montana: "Himalaya" },
  { id: "IDN", nombre: "Indonesia", region: "Asia", categoria: "emergente", x: 810, y: 350 },
  // Oceanía
  { id: "AUS", nombre: "Australia", region: "Oceanía", categoria: "central", x: 860, y: 425 },
];

export const BY_ID: Record<string, Country> = Object.fromEntries(COUNTRIES.map((c) => [c.id, c]));

// Conexiones marítimas / extras que la distancia no cubre
const EXTRA_LINKS: [string, string][] = [
  ["MEX", "COL"],
  ["ARG", "PAR"],
  ["COL", "BRA"],
  ["BRA", "NGA"],
  ["USA", "GBR"],
  ["ESP", "MAR"],
  ["EGY", "GRC"],
  ["NGA", "ZAF"],
  ["IND", "IDN"],
];

function dist(a: Country, b: Country) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

const adj: Record<string, Set<string>> = {};
COUNTRIES.forEach((c) => (adj[c.id] = new Set()));
for (const a of COUNTRIES) {
  for (const b of COUNTRIES) {
    if (a.id !== b.id && dist(a, b) <= 100) adj[a.id].add(b.id);
  }
}
for (const [a, b] of EXTRA_LINKS) {
  adj[a].add(b);
  adj[b].add(a);
}

export const NEIGHBORS: Record<string, string[]> = Object.fromEntries(
  Object.entries(adj).map(([k, v]) => [k, Array.from(v)])
);

export function isNeighbor(a: string, b: string) {
  return adj[a]?.has(b) ?? false;
}

/** Países a distancia (desbloqueado con Tecnología / Globalización) */
export function inRange(a: string, b: string, range = 190) {
  return dist(BY_ID[a], BY_ID[b]) <= range;
}

export const BLOQUES: Record<Region, { nombre: string; minimo: number } | null> = {
  Norteamérica: { nombre: "T-MEC", minimo: 3 },
  Sudamérica: { nombre: "MERCOSUR", minimo: 3 },
  Europa: { nombre: "Unión Europea", minimo: 3 },
  África: { nombre: "Unión Africana", minimo: 3 },
  Asia: { nombre: "BRICS", minimo: 3 },
  Oceanía: null,
};

export const DEFENSA_BASE: Record<Categoria, number> = { central: 3, emergente: 2, periferico: 1 };

export function defensa(id: string): number {
  const c = BY_ID[id];
  return DEFENSA_BASE[c.categoria] + (c.montana ? 1 : 0);
}
