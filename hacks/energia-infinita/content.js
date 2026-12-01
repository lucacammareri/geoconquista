// GeoConquista · Energía Infinita (easter egg)
// Usa tu propia sesión (código de sala + id de jugador) y llama a la función
// answer_question marcando "correcta" y dificultad 3, sin responder ninguna pregunta.
(() => {
  if (!document.title.includes("GeoConquista")) return;
  if (document.getElementById("geo-hack")) return;

  const KEY = "geoconquista-session";
  let cfg = null;

  async function findSupabase() {
    if (cfg) return cfg;
    const srcs = [...document.scripts].map((s) => s.src).filter(Boolean);
    for (const src of srcs) {
      try {
        const txt = await (await fetch(src)).text();
        const url = txt.match(/https:\/\/[a-z0-9]+\.supabase\.co/);
        const key = txt.match(/sb_publishable_[A-Za-z0-9_-]+|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/);
        if (url && key) return (cfg = { url: url[0], key: key[0] });
      } catch {}
    }
    return null;
  }

  async function rpc(c, fn, body) {
    const r = await fetch(`${c.url}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: c.key, Authorization: `Bearer ${c.key}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || r.status);
    return r.json();
  }

  async function cargar(target, setMsg) {
    let session;
    try {
      session = JSON.parse(localStorage.getItem(KEY));
    } catch {}
    if (!session?.playerId) return setMsg("Entrá primero a una sala en la pestaña En vivo.");
    const c = await findSupabase();
    if (!c) return setMsg("No encontré la config de Supabase en la página.");
    setMsg("Cargando…");
    let total = 0;
    try {
      while (total < target) {
        const batch = await Promise.all(
          Array.from({ length: 5 }, () => rpc(c, "answer_question", { p_player: session.playerId, p_correct: true, p_difficulty: 3 }))
        );
        total += batch.reduce((s, r) => s + (r.gain || 0), 0);
        setMsg(`+${total} ⚡`);
      }
      setMsg(`Listo: +${total} ⚡ (se actualiza solo en pantalla)`);
    } catch (e) {
      setMsg(`Se cortó en +${total} ⚡: ${e.message}`);
    }
  }

  const box = document.createElement("div");
  box.id = "geo-hack";
  box.style.cssText =
    "position:fixed;right:12px;bottom:12px;z-index:99999;background:#0b1220;color:#e2e8f0;border:1px solid #22d3ee;border-radius:12px;padding:10px;font:13px system-ui;box-shadow:0 0 18px rgba(34,211,238,.35);width:200px";
  box.innerHTML = `
    <div style="font-weight:800;color:#22d3ee;margin-bottom:6px">⚡ Energía Infinita</div>
    <input id="geo-hack-n" type="number" value="1000" min="50" step="50" style="width:100%;box-sizing:border-box;padding:6px;border-radius:6px;border:0;background:#1e293b;color:#fff">
    <button id="geo-hack-go" style="width:100%;margin-top:6px;padding:8px;border:0;border-radius:6px;background:#ec4899;color:#fff;font-weight:800;cursor:pointer">CARGAR</button>
    <div id="geo-hack-msg" style="margin-top:6px;font-size:12px;color:#94a3b8"></div>`;
  document.body.appendChild(box);

  const msg = box.querySelector("#geo-hack-msg");
  const btn = box.querySelector("#geo-hack-go");
  btn.onclick = async () => {
    btn.disabled = true;
    const n = Math.max(50, Math.min(100000, Number(box.querySelector("#geo-hack-n").value) || 1000));
    await cargar(n, (t) => (msg.textContent = t));
    btn.disabled = false;
  };
})();
