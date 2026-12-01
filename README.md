# GeoConquista

Trivia + TEG de Geografía (Next.js, Tailwind, Supabase Realtime).

- **⚡ En vivo:** salas con código (`GEO-42`), todos responden a la vez para ganar Energía y conquistan un mapa compartido. Cartas de sabotaje, eventos mundiales, rachas y podio.
- **Modo clásico:** por turnos, local, sin servidor (1 vs CPU o 2–4 jugadores).
- **Apuntes:** resumen de las 4 unidades.

## Correr local

```bash
npm install
cp .env.example .env.local   # completar con las claves de Supabase
npm run dev
```

El modo clásico funciona sin Supabase.

## Configurar Supabase (modo en vivo)

1. Crear un proyecto en supabase.com.
2. SQL Editor → pegar todo `supabase/schema.sql` → Run (crea tablas, RLS, Realtime y funciones).
3. Project Settings → API → copiar **Project URL** y **anon public key** a `.env.local`.

El cliente solo puede leer las tablas; todas las acciones pasan por funciones SQL (`create_room`, `join_room`, `start_room`, `answer_question`, `conquer`, `use_card`, `tick_room`).
Limitación asumida (juego de clase): el cliente informa si la respuesta fue correcta y el costo de conquista.

## Deploy en Vercel

Subir a GitHub, importar en Vercel y cargar las dos variables `NEXT_PUBLIC_SUPABASE_*` en Settings → Environment Variables.

## Reglas del modo en vivo

- Energía por respuesta correcta: ⚡10 / 15 / 25 según dificultad. 3 aciertos seguidos = Revolución Tecnológica (x2).
- Conquista: periférico ⚡20 (1★), emergente ⚡40 (3★), central ⚡70 (5★). Solo países vecinos a los tuyos.
- Bloque económico (3 países de una región, ej. MERCOSUR, UE, BRICS): +4★.
- Cartas (racha de 3 o pregunta difícil): Offshoring (roba 25 %), Cierre de Aduanas (congela 10 s), Demagogia (mezcla botones 15 s), Subducción (defensa a la mitad 30 s).
- Eventos cada 60–90 s, duran 20 s: Crisis de la Eurozona, Lluvia Orográfica, Globalización Extrema.
