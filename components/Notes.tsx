const UNITS = [
  {
    n: 1,
    t: "Estado, Nación y Espacio Geográfico",
    items: [
      "El espacio geográfico es una construcción social: lo físico, lo cognitivo (percepción) y la práctica social. La Tríada de la sociedad: Política, Economía y Tecnología.",
      "Estado: territorio, población, soberanía y Constitución. Nación: identidad cultural compartida, sin territorio obligatorio (ej. pueblo gitano). Soberanía: autodeterminación + reconocimiento externo.",
      "Límite: demarcación política o física (línea). Frontera: área difusa de intercambio cultural y económico.",
      "Formas de gobierno — puras / impuras: Monarquía / Tiranía, Aristocracia / Oligarquía, Democracia / Demagogia.",
      "Modelos económicos: Capitalismo (propiedad privada y mercado), Comunismo (intervención plena del Estado), Neoliberalismo (el Estado reduce el gasto pero garantiza las reglas del mercado). Orden mundial: países Centrales, Periféricos y Emergentes.",
      "Teorías del desarrollo: Evolutiva (etapas por las que todos pasan) vs. de la Dependencia (el subdesarrollo surge de la relación con los centros).",
    ],
  },
  {
    n: 2,
    t: "Economía Global y Bloques Regionales",
    items: [
      "Globalización: interconexión mundial impulsada por la revolución tecnológica. Neocolonialismo: dominación económica y cultural sin ocupación formal. Offshoring: deslocalizar la producción hacia países de menores costos.",
      "Bloques económicos: países (sobre todo periféricos y emergentes) se unen para ganar peso en el mercado mundial.",
      "Niveles de integración: tratado económico → mercado común (ej. MERCOSUR) → unión económica (ej. Unión Europea).",
      "Unión Europea: creada para evitar nuevos conflictos y fortalecer la integración. Tratado de Maastricht: requisitos de convergencia (déficit ≤ 3 % y deuda ≤ 60 % del PIB).",
      "Crisis 2008-2012: golpeó a España, Grecia y Portugal; Alemania, principal economía y acreedora, impulsó la austeridad.",
    ],
  },
  {
    n: 3,
    t: "Elementos y Factores Climáticos",
    items: [
      "Clima: promedio de las condiciones atmosféricas durante unos 30 años (tiempo = estado momentáneo).",
      "Elementos (mensurables): temperatura, precipitación, humedad, presión atmosférica, viento y heliofanía.",
      "Factores (modificadores): latitud, altitud, relieve, continentalidad y corrientes marinas.",
      "Temperatura y presión se relacionan de forma inversa. Altitud: la temperatura baja 1 °C cada 180 m.",
      "Lluvias orográficas: ladera de barlovento húmeda; ladera de sotavento seca. Continentalidad: mayor amplitud térmica lejos del mar.",
      "Corrientes marinas: cálida del Golfo (suaviza Europa occidental) y fría de Humboldt (aridez en la costa del Pacífico sudamericano).",
    ],
  },
  {
    n: 4,
    t: "Relieve y Dinámica Terrestre",
    items: [
      "Procesos endógenos (internos): tectónica de placas, vulcanismo y sismos. La astenósfera es la capa maleable del manto; las corrientes convectivas del magma mueven las placas.",
      "Bordes divergentes: las placas se separan (dorsales oceánicas). Convergentes: subducción (Plegamiento Andino, placa de Nazca bajo la Sudamericana) o colisión continental (Plegamiento Alpino-Himalayo).",
      "Procesos exógenos (externos): meteorización (desgaste in situ, ej. termoclastia en desiertos) y erosión (desgaste con transporte y acumulación).",
      "Agentes de erosión: viento (dunas, loess), ríos (valles en V) y glaciares (valles en U).",
      "Salinas: se forman por erosión pluvial (el agua arrastra sales) y posterior evaporación.",
    ],
  },
];

export default function Notes() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h2 className="text-2xl font-bold text-white">📚 Apuntes del Curso</h2>
      {UNITS.map((u) => (
        <section key={u.n} className="rounded-xl bg-slate-800 p-5">
          <h3 className="mb-3 text-lg font-bold text-sky-300">
            Unidad {u.n} · {u.t}
          </h3>
          <ul className="list-disc space-y-2 pl-5 text-slate-200">
            {u.items.map((i, k) => (
              <li key={k}>{i}</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
