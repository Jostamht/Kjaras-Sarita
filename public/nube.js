// Conecta la página con la API de Cloudflare: PIN, actualización cada 4 segundos y respaldo.
{
  const CADA = 4000, LLAVE = "kjaras-pin", VENTA = "lomitos/";
  let pin = "", S = {}, listo = false, fallando = false, escribiendo = 0, vuelta = 0, leyendo = false, reloj;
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
    if (error === "sin_pin") pedirPin("Falta poner el PIN en la base de datos.");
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
    doc: (corta, ruta = VENTA + corta) => ({
      set: (d) => escribir(ruta, "PUT", d), update: (d) => escribir(ruta, "PATCH", d), delete: () => escribir(ruta, "DELETE"),
      onSnapshot: (f) => oir(() => f({ exists: ruta in S, data: () => S[ruta], metadata: meta() })),
    }),
    collection: (corta, c = VENTA + corta) => ({ onSnapshot: (f) => oir(() => f({ docs: Object.keys(S).filter((k) => k.startsWith(c + "/")).map((k) => ({ id: k.slice(c.length + 1), data: () => S[k] })), metadata: meta() })) }),
  };

  const dlg = document.createElement("dialog");
  dlg.id = "entrar";
  dlg.setAttribute("aria-labelledby", "marca");
  dlg.innerHTML = `<div class="foto"></div><form><p id="marca">LOMITOS</p><label for="pin">PIN<input id="pin" type="password" inputmode="numeric" autocomplete="current-password" pattern="[0-9]{4,8}" maxlength="8" title="De 4 a 8 números" required></label><p id="epin" class="ojo" role="alert"></p><button class="go">Entrar</button></form>`;
  const estilo = document.createElement("style");
  estilo.textContent = `#entrar{margin:0;width:100%;max-width:none;height:100%}#entrar[open]{display:flex;flex-direction:column}
#entrar .foto{flex:0 0 32%;background:#3C4F22 url(lomito.svg) 50% 55%/auto 78% no-repeat;border-bottom:6px solid var(--yel)}
#entrar form{display:grid;gap:16px;width:min(100%,360px);margin:0 auto;padding:32px 20px}
#marca{font-size:46px;font-weight:900;line-height:1;letter-spacing:-.02em;text-align:center}
#pin{min-height:56px;font-size:26px;font-weight:700;letter-spacing:.3em;text-align:center}
#entrar .go{min-height:52px}#epin{text-align:center}#epin:empty{display:none}`;
  document.head.append(estilo);
  document.body.append(dlg);
  dlg.addEventListener("cancel", (e) => e.preventDefault());
  const pedirPin = (t) => {
    $("epin").textContent = t;
    if (!dlg.open) { $("pin").value = ""; dlg.showModal(); }
  };
  if (!pin) pedirPin("");
  dlg.querySelector("form").addEventListener("submit", (e) => {
    e.preventDefault();
    pin = $("pin").value.trim();
    try { localStorage.setItem(LLAVE, pin); } catch {}
    dlg.close();
    leer();
  });

  // Respaldo
  const caja = document.createElement("details");
  caja.innerHTML = `<summary>Respaldo</summary><p class="soft" style="margin-bottom:12px">Guarda una copia de todos los pedidos y gastos, o carga una copia guardada.</p><div style="display:flex;flex-wrap:wrap;gap:10px"><button type="button" id="bajar">Descargar copia</button><button type="button" id="subir">Cargar copia</button></div><input id="copia" type="file" accept=".json" hidden><p id="mcopia" class="soft" role="status" style="margin-top:10px"></p>`;
  document.getElementById("conteo").append(caja);
  const di = (t) => ($("mcopia").textContent = t);
  $("bajar").onclick = () => {
    if (!listo) return di("Espera a que cargue la lista.");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: "application/json" }));
    a.download = "lomitos-respaldo.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $("subir").onclick = () => listo ? $("copia").click() : di("Espera a que cargue la lista.");
  $("copia").onchange = async () => {
    const f = $("copia").files[0];
    $("copia").value = "";
    if (!f) return;
    let l;
    try { l = Object.entries(JSON.parse(await f.text())).filter(([k, v]) => /^lomitos\/((?:pedidos|gastos)\/[\w-]{1,60}|config\/platos)$/.test(k) && v && typeof v === "object"); } catch {}
    if (!l?.length) return di("Ese archivo no es una copia de los lomitos.");
    const ya = l.filter(([k]) => /^lomitos\/(pedidos|gastos)\//.test(k) && k in S).length;
    if (ya && !confirm(`${ya} pedidos o gastos de la copia ya están en la lista y se van a reemplazar. ¿Continuar?`)) return;
    $("subir").disabled = true;
    let n = 0;
    try { for (const [k, v] of l) { await escribir(k, "PUT", v); di(`Cargando ${++n} de ${l.length}…`); } di("Copia cargada."); }
    catch { di(`Se cortó después de ${n} de ${l.length}. Carga la copia otra vez.`); }
    $("subir").disabled = false;
  };

  window.leerArchivo = () => pedir("archivo");
  window.buscarPunto = (link) => pedir("punto", "POST", { link });
  window.claude = { use: async (n) => (n === "db" ? db : null) };
  leer();
}
