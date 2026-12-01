# ⚡ Energía Infinita

Si llegaste hasta acá, te ganaste el easter egg.

## Instalar
0. Descargá el zip del sitio (`/energia-infinita.zip`) y descomprimilo.
1. Abrí `chrome://extensions` y activá **Modo desarrollador**.
2. **Cargar descomprimida** → elegí esta carpeta (`hacks/energia-infinita`).
3. Entrá a GeoConquista (localhost o `*.vercel.app`), unite a una sala y **ya empezada la partida** aparece el panel ⚡ abajo a la derecha.
4. Poné cuánta energía querés y tocá **CARGAR**.

## Cómo funciona
Lee tu sesión del `localStorage`, busca la config pública de Supabase en los scripts de la página
y llama a `answer_question` con `correcta = true` y dificultad 3, sin responder preguntas.
Cada llamada da ⚡25 (⚡50 con racha) y, de yapa, cartas de sabotaje.

## Por qué funciona
El servidor confía en que el cliente diga si la respuesta fue correcta.
Para arreglarlo: que la función SQL valide la respuesta (guardar las preguntas en la base).
