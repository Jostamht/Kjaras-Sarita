// Saca el punto exacto (o el nombre del lugar) de un link de Google Maps.
const HOSTS = /^(maps\.app\.goo\.gl|goo\.gl|(www\.|maps\.)?google\.(com|com\.bo|bo))$/;
const N = "(-?\\d{1,3}\\.\\d+)";
const punto = (m) => (m && Math.abs(m[1]) <= 90 && Math.abs(m[2]) <= 180 ? `${m[1]},${m[2]}` : "");

export function esDeMaps(link) {
  try {
    const u = new URL(link);
    return u.protocol === "https:" && !u.port && !u.username && HOSTS.test(u.hostname) && (u.hostname !== "goo.gl" || u.pathname.startsWith("/maps"));
  } catch { return false; }
}

export function leerLink(link) {
  const u = new URL(link);
  let t = u.pathname + u.search;
  try { t = decodeURIComponent(t); } catch {}
  t = t.replace(/\+/g, " ");
  const marcador = [...t.matchAll(new RegExp(`!3d${N}!4d${N}`, "g"))].pop();
  const q = ["q", "query", "destination", "daddr", "ll"].map((k) => u.searchParams.get(k)).find(Boolean) || "";
  const exacto = punto(marcador) || punto(q.match(new RegExp(`^(?:loc:)?\\s*${N}\\s*,\\s*${N}`))) || punto(t.match(new RegExp(`/maps/(?:search|place|dir/)/?\\s*${N}\\s*,\\s*${N}`)));
  if (exacto) return { punto: exacto, lugar: "" };
  // Con nombre pero sin marcador, "@" es solo el centro de la pantalla: no se usa como punto exacto
  const lugar = (t.match(/\/maps\/(?:place|search)\/([^/@?]+)/)?.[1] || q).trim().slice(0, 200);
  if (lugar) return { punto: "", lugar };
  return { punto: punto(t.match(new RegExp(`@${N},${N}`))), lugar: "" };
}

// Algunos links solo traen el nombre. La página de Google sí trae el marcador del lugar.
// Solo se aceptan marcadores: el centro del mapa puede ser otro sitio.
export function leerPagina(html) {
  const t = html.replace(/%2C/gi, ",").replace(/%7C/gi, "|").replace(/\\u003d/g, "=").replace(/\\u0026|&amp;/g, "&");
  const marca = punto(t.match(new RegExp(`[?&]markers=(?:[^&"'\\\\,]*\\|)?${N},${N}`)));
  if (marca) return marca;
  const varios = new Set([...t.matchAll(new RegExp(`!3d${N}!4d${N}`, "g"))].map(punto).filter(Boolean));
  return varios.size === 1 ? [...varios][0] : "";
}

async function leerHasta(r, max) {
  const lector = r.body?.getReader(), d = new TextDecoder();
  let t = "";
  while (lector && t.length < max) {
    const { done, value } = await lector.read();
    if (done) break;
    t += d.decode(value, { stream: true });
  }
  await lector?.cancel().catch(() => {});
  return t;
}

export async function resolver(link, pedir = fetch) {
  let lugar = "";
  for (let i = 0; i < 6 && esDeMaps(link); i++) {
    const corto = /goo\.gl$/.test(new URL(link).hostname);
    if (!corto) {
      const r = leerLink(link);
      if (r.punto) return r;
      lugar = r.lugar || lugar;
    }
    const agente = corto ? "curl/8.0" : "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36";
    const r = await pedir(link, { redirect: "manual", headers: { "User-Agent": agente, "Accept-Language": "es" }, signal: AbortSignal.timeout(8000) }).catch(() => null);
    if (!r) break;
    const sigue = r.headers.get("Location");
    if (!sigue) return { punto: r.ok && !corto ? leerPagina(await leerHasta(r, 3e6)) : "", lugar };
    await r.body?.cancel();
    link = new URL(sigue, link).href;
  }
  return { punto: "", lugar };
}
