// Conecta la página con la API de Cloudflare: PIN, actualización cada 4 segundos y respaldo.
{
  const CADA = 4000, LLAVE = "kjaras-pin";
  let pin = "", crear = false, S = {}, listo = false, fallando = false, escribiendo = 0, vuelta = 0, leyendo = false, reloj;
  try { pin = localStorage.getItem(LLAVE) || ""; } catch {}
  const $ = (i) => document.getElementById(i);
  const oyentes = new Set(), avisar = () => oyentes.forEach((f) => f());

  async function pedir(ruta, method = "GET", datos) {
    let r;
    try {
      r = await fetch("/api/" + ruta, { method, headers: { "X-Pin": pin, ...(datos && { "Content-Type": "application/json" }) }, body: datos && JSON.stringify(datos), signal: AbortSignal.timeout(10000) });
    } catch { throw { code: "unavailable" }; }
    if (r.ok) return r.json();
    const { error } = await r.json().catch(() => ({}));
    if (error === "pin") pedirPin(pin ? "Ese PIN no es correcto." : "");
    if (error === "bloqueado") pedirPin("Demasiados intentos. Espera 15 minutos.");
    if (error === "sin_pin") pedirPin("", true);
    throw { code: r.status === 404 ? "invalid_argument" : "unavailable", acceso: [401, 409, 429].includes(r.status) };
  }

  async function leer() {
    if (leyendo || dlg.open) return;
    leyendo = true;
    clearTimeout(reloj);
    const v = vuelta;
    try {
      const n = await pedir("datos");
      if (v === vuelta && !escribiendo) { // Si alguien guardó mientras tanto, esta lectura ya es vieja
        const cambio = !listo || fallando || JSON.stringify(n) !== JSON.stringify(S);
        S = n; listo = true; fallando = false;
        if (cambio) avisar();
      }
    } catch (e) { if (listo && !fallando && !e.acceso) { fallando = true; avisar(); } }
    leyendo = false;
    if (!document.hidden) reloj = setTimeout(leer, CADA);
  }
  document.addEventListener("visibilitychange", () => document.hidden ? clearTimeout(reloj) : leer());
  addEventListener("online", leer);

  async function escribir(ruta, method, datos) {
    escribiendo++;
    try {
      const r = await pedir("doc/" + ruta, method, datos);
      S = { ...S };
      if (method === "DELETE") delete S[ruta]; else S[ruta] = r;
      avisar();
    } finally { escribiendo--; vuelta++; }
  }
  const meta = () => ({ fromCache: fallando, hasPendingWrites: false });
  const oir = (f) => { const g = () => listo && f(); oyentes.add(g); g(); return () => oyentes.delete(g); };
  const db = {
    doc: (ruta) => ({
      set: (d) => escribir(ruta, "PUT", d), update: (d) => escribir(ruta, "PATCH", d), delete: () => escribir(ruta, "DELETE"),
      onSnapshot: (f) => oir(() => f({ exists: ruta in S, data: () => S[ruta], metadata: meta() })),
    }),
    collection: (c) => ({ onSnapshot: (f) => oir(() => f({ docs: Object.keys(S).filter((k) => k.startsWith(c + "/")).map((k) => ({ id: k.slice(c.length + 1), data: () => S[k] })), metadata: meta() })) }),
  };

  const dlg = document.createElement("dialog");
  dlg.id = "entrar";
  dlg.innerHTML = `<form style="display:grid;gap:16px;padding:24px"><h2 id="tpin"></h2><label for="pin"><span id="lpin"></span><input id="pin" type="text" inputmode="numeric" autocomplete="off" pattern="[0-9]{4,8}" maxlength="8" title="De 4 a 8 números" required style="font-size:24px;letter-spacing:.2em"></label><p id="epin" class="ojo" role="alert"></p><button class="go" id="bpin"></button></form>`;
  const estilo = document.createElement("style");
  estilo.textContent = "#entrar{margin:auto;width:min(92%,380px);height:fit-content;border-radius:6px}";
  document.head.append(estilo);
  document.body.append(dlg);
  dlg.addEventListener("cancel", (e) => e.preventDefault());
  const pedirPin = (t, nuevo = false) => {
    crear = nuevo;
    $("tpin").textContent = nuevo ? "Crear el PIN" : "Entrar a la lista";
    $("lpin").textContent = nuevo ? "Elige de 4 a 8 números para el equipo" : "PIN del equipo";
    $("bpin").textContent = nuevo ? "Guardar PIN" : "Entrar";
    $("epin").textContent = t;
    if (!dlg.open) { $("pin").value = ""; dlg.showModal(); }
  };
  dlg.querySelector("form").addEventListener("submit", async (e) => {
    e.preventDefault();
    pin = $("pin").value.trim();
    if (crear) {
      try { await pedir("pin", "POST", { pin }); }
      catch (x) { if (!x.acceso) $("epin").textContent = "No se guardó. Intenta otra vez."; return; }
    }
    try { localStorage.setItem(LLAVE, pin); } catch {}
    dlg.close();
    leer();
  });

  // Respaldo
  const caja = document.createElement("details");
  caja.innerHTML = `<summary>Respaldo</summary><p class="soft" style="margin-bottom:12px">Guarda una copia de todos los pedidos, o carga una copia guardada.</p><div style="display:flex;flex-wrap:wrap;gap:10px"><button type="button" id="bajar">Descargar copia</button><button type="button" id="subir">Cargar copia</button></div><input id="copia" type="file" accept=".json" hidden><p id="mcopia" class="soft" role="status" style="margin-top:10px"></p>`;
  document.getElementById("conteo").append(caja);
  const di = (t) => ($("mcopia").textContent = t);
  $("bajar").onclick = () => {
    if (!listo) return di("Espera a que cargue la lista.");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: "application/json" }));
    a.download = "kjaras-respaldo.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $("subir").onclick = () => listo ? $("copia").click() : di("Espera a que cargue la lista.");
  $("copia").onchange = async () => {
    const f = $("copia").files[0];
    $("copia").value = "";
    if (!f) return;
    let l;
    try { l = Object.entries(JSON.parse(await f.text())).filter(([k, v]) => /^(pedidos\/[\w-]{1,60}|config\/platos)$/.test(k) && v && typeof v === "object"); } catch {}
    if (!l?.length) return di("Ese archivo no es una copia de los pedidos.");
    const ya = l.filter(([k]) => k.startsWith("pedidos/") && k in S).length;
    if (ya && !confirm(`${ya} pedidos de la copia ya están en la lista y se van a reemplazar. ¿Continuar?`)) return;
    $("subir").disabled = true;
    let n = 0;
    try { for (const [k, v] of l) { await escribir(k, "PUT", v); di(`Cargando ${++n} de ${l.length}…`); } di("Copia cargada."); }
    catch { di(`Se cortó después de ${n} de ${l.length}. Carga la copia otra vez.`); }
    $("subir").disabled = false;
  };

  window.claude = { use: async (n) => (n === "db" ? db : null) };
  leer();
}
