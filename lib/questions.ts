import data from "@/data/preguntas.json";

export interface Pregunta {
  id: number;
  unidad: 1 | 2 | 3 | 4;
  dificultad: 1 | 2 | 3;
  pregunta: string;
  opciones: string[];
  correcta: number;
  explicacion: string;
}

export const PREGUNTAS = data as Pregunta[];

export const UNIDADES: Record<number, string> = {
  1: "Estado, Nación y Espacio Geográfico",
  2: "Economía Global y Bloques Regionales",
  3: "Elementos y Factores Climáticos",
  4: "Relieve y Dinámica Terrestre",
};

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Elige una pregunta no usada, ajustando dificultad a la defensa del territorio */
export function pickQuestion(units: number[], defensaTerritorio: number, used: number[]): Pregunta {
  const objetivo = defensaTerritorio <= 1 ? 1 : defensaTerritorio === 2 ? 2 : 3;
  let pool = PREGUNTAS.filter((q) => units.includes(q.unidad) && !used.includes(q.id));
  if (pool.length === 0) pool = PREGUNTAS.filter((q) => units.includes(q.unidad));
  const exact = pool.filter((q) => q.dificultad === objetivo);
  const near = pool.filter((q) => Math.abs(q.dificultad - objetivo) <= 1);
  const chosen = exact.length ? exact : near.length ? near : pool;
  return chosen[Math.floor(Math.random() * chosen.length)];
}
