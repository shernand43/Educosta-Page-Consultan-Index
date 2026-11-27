// Límite de envíos por IP. En Vercel (serverless) la memoria NO se comparte entre instancias, por eso
// se usa Upstash Redis (REST) si hay credenciales; sin ellas, cae a memoria (válido en local / 1 instancia).

const memoria = new Map<string, number[]>();

export async function excedeLimite(clave: string, max = 5, ventanaSeg = 600): Promise<boolean> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (url && token) {
    try {
      const k = `reporte:${clave}`;
      const r = await fetch(`${url}/pipeline`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify([
          ["INCR", k],
          ["EXPIRE", k, ventanaSeg, "NX"],
        ]),
        signal: AbortSignal.timeout(2000),
      });
      if (r.ok) {
        const j = (await r.json()) as { result?: number }[];
        return Number(j[0]?.result) > max;
      }
    } catch (e) {
      console.error("[limite] Upstash no disponible, se usa memoria:", (e as Error).message);
    }
  }

  const ahora = Date.now();
  const recientes = (memoria.get(clave) ?? []).filter((t) => ahora - t < ventanaSeg * 1000);
  if (recientes.length >= max) {
    memoria.set(clave, recientes);
    return true;
  }
  recientes.push(ahora);
  memoria.set(clave, recientes);
  if (memoria.size > 5_000) memoria.clear();
  return false;
}
