// API de la lista. Los archivos de public/ los sirve Cloudflare directamente.
import { esDeMaps, resolver } from "./mapa.js";

// Cada venta guarda sus datos aparte. Solo se puede escribir en la venta actual;
// la de kjaras (diciembre de 2026) quedó en pedidos/, gastos/ y config/, y solo se lee.
const RUTA = /^\/api\/doc\/(lomitos\/(?:(?:pedidos|gastos)\/[\w-]{1,60}|config\/platos))$/;
const MAX_FALLOS = 10, BLOQUEO = 15 * 60 * 1000;
let tablas;

const json = (datos, status = 200) => Response.json(datos, { status, headers: { "Cache-Control": "no-store" } });
const crearTablas = (db) => (tablas ??= db.batch([
  db.prepare("CREATE TABLE IF NOT EXISTS docs (ruta TEXT PRIMARY KEY, datos TEXT NOT NULL)"),
  db.prepare("CREATE TABLE IF NOT EXISTS fallos (ip TEXT PRIMARY KEY, n INTEGER NOT NULL, hasta INTEGER NOT NULL)"),
  db.prepare("CREATE TABLE IF NOT EXISTS ajustes (nombre TEXT PRIMARY KEY, valor TEXT NOT NULL)"),
]).catch((e) => { tablas = undefined; throw e; }));

async function igual(a, b) {
  const h = (t) => crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  const [x, y] = (await Promise.all([h(a), h(b)])).map((v) => new Uint8Array(v));
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

// Devuelve una respuesta de error, o null si el PIN es correcto
async function revisarPin(req, env, guardado) {
  const ip = req.headers.get("CF-Connecting-IP") || "local", ahora = Date.now();
  const f = await env.DB.prepare("SELECT n, hasta FROM fallos WHERE ip = ?").bind(ip).first();
  const vigente = f && f.hasta > ahora;
  if (vigente && f.n >= MAX_FALLOS) return json({ error: "bloqueado" }, 429);
  const pin = req.headers.get("X-Pin") || "";
  if (await igual(pin, guardado)) return null;
  if (pin) await env.DB.prepare("INSERT INTO fallos (ip, n, hasta) VALUES (?1, 1, ?2) ON CONFLICT (ip) DO UPDATE SET n = CASE WHEN hasta > ?3 THEN n + 1 ELSE 1 END, hasta = ?2").bind(ip, ahora + BLOQUEO, ahora).run();
  return json({ error: "pin" }, 401);
}

export default {
  async fetch(req, env) {
    const { pathname, origin } = new URL(req.url);
    if (pathname === "/") { // WhatsApp necesita la dirección completa de la imagen de vista previa
      return new HTMLRewriter()
        .on('meta[property="og:image"]', { element: (e) => { e.setAttribute("content", origin + "/vista.jpg"); } })
        .transform(await env.ASSETS.fetch(req));
    }
    if (!pathname.startsWith("/api/")) return new Response("No existe", { status: 404 });
    try {
      await crearTablas(env.DB);
      const guardado = (await env.DB.prepare("SELECT valor FROM ajustes WHERE nombre = 'pin'").first())?.valor;
      if (!guardado) return json({ error: "sin_pin" }, 409); // El PIN se pone desde la consola de D1
      const error = await revisarPin(req, env, guardado);
      if (error) return error;
      if (pathname === "/api/datos" && req.method === "GET") {
        const { results } = await env.DB.prepare("SELECT ruta, datos FROM docs WHERE ruta >= 'lomitos/' AND ruta < 'lomitos0'").all();
        return json(Object.fromEntries(results.map((r) => [r.ruta, JSON.parse(r.datos)])));
      }
      if (pathname === "/api/archivo" && req.method === "GET") {
        const { results } = await env.DB.prepare("SELECT ruta, datos FROM docs WHERE (ruta >= 'pedidos/' AND ruta < 'pedidos0') OR (ruta >= 'gastos/' AND ruta < 'gastos0') OR ruta = 'config/platos'").all();
        return json(Object.fromEntries(results.map((r) => [r.ruta, JSON.parse(r.datos)])));
      }
      if (pathname === "/api/punto" && req.method === "POST") {
        const { link } = await req.json().catch(() => ({}));
        if (typeof link !== "string" || link.length > 3000 || !esDeMaps(link)) return json({ error: "datos" }, 400);
        return json(await resolver(link).catch(() => ({ punto: "", lugar: "" })));
      }
      const ruta = pathname.match(RUTA)?.[1];
      if (!ruta) return json({ error: "ruta" }, 404);
      if (req.method === "DELETE") {
        await env.DB.prepare("DELETE FROM docs WHERE ruta = ?").bind(ruta).run();
        return json({ ok: true });
      }
      if (req.method !== "PUT" && req.method !== "PATCH") return json({ error: "metodo" }, 405);
      const texto = await req.text();
      let datos;
      try { datos = JSON.parse(texto); } catch {}
      if (!datos || typeof datos !== "object" || Array.isArray(datos) || texto.length > 5000) return json({ error: "datos" }, 400);
      if (req.method === "PUT") {
        await env.DB.prepare("INSERT INTO docs (ruta, datos) VALUES (?1, ?2) ON CONFLICT (ruta) DO UPDATE SET datos = ?2").bind(ruta, JSON.stringify(datos)).run();
        return json(datos);
      }
      // json_patch cambia solo los campos enviados: dos personas pueden editar el mismo pedido a la vez
      const fila = await env.DB.prepare("UPDATE docs SET datos = json_patch(datos, ?2) WHERE ruta = ?1 RETURNING datos").bind(ruta, JSON.stringify(datos)).first();
      return fila ? json(JSON.parse(fila.datos)) : json({ error: "no_existe" }, 404);
    } catch (e) {
      console.error(e);
      return json({ error: "servidor" }, 500);
    }
  },
};
