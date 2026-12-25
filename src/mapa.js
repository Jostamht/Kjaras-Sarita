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

export async function resolver(link, pedir = fetch) {
  for (let i = 0; i < 6 && esDeMaps(link); i++) {
    const corto = /goo\.gl$/.test(new URL(link).hostname);
    if (!corto) {
      const r = leerLink(link);
      if (r.punto || r.lugar) return r;
    }
    const r = await pedir(link, { redirect: "manual", headers: { "User-Agent": "curl/8.0" }, signal: AbortSignal.timeout(6000) });
    const sigue = r.headers.get("Location");
    await r.body?.cancel();
    if (!sigue) break;
    link = new URL(sigue, link).href;
  }
  return { punto: "", lugar: "" };
}
