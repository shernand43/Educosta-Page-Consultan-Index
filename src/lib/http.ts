import { NextResponse } from "next/server";
import { EsquemaError } from "./queries";

export function texto(sp: URLSearchParams, clave: string, max = 200): string {
  return (sp.get(clave) ?? "").trim().slice(0, max);
}

export function pagina(sp: URLSearchParams): number {
  const n = Number.parseInt(sp.get("pagina") ?? "1", 10);
  return Number.isFinite(n) && n >= 1 ? Math.min(n, 100_000) : 1;
}

export function cuartil(sp: URLSearchParams): string {
  const v = texto(sp, "cuartil", 4).toUpperCase();
  return /^Q[1-4]$/.test(v) ? v : "";
}

export function entero(sp: URLSearchParams, clave: string): string {
  const v = texto(sp, clave, 6);
  return /^\d{1,6}$/.test(v) ? v : "";
}

/** `ref` opaco: 24 caracteres hexadecimales (HMAC truncado). */
export function refValida(sp: URLSearchParams): string | null {
  const v = (sp.get("ref") ?? "").trim().toLowerCase();
  return /^[0-9a-f]{24}$/.test(v) ? v : null;
}

export function errorApi(e: unknown) {
  console.error("[api]", e);
  const detalle = e instanceof EsquemaError && process.env.NODE_ENV !== "production" ? e.message : undefined;
  return NextResponse.json(
    { error: "No se pudo completar la consulta. Intenta de nuevo en un momento.", detalle },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  );
}

export const SIN_CACHE = { "Cache-Control": "no-store" } as const;
