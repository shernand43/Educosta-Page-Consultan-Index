"use client";

import { useEffect, useState } from "react";
import type { Pagina } from "./types";

export const fmt = (n: number) => n.toLocaleString("es-CO");

export function etiquetaAlcance(v: string | null): string {
  if (!v) return "—";
  const u = v.toUpperCase();
  if (u === "INST") return "Institucional (INST)";
  if (u === "INT") return "Internacional (INT)";
  if (u === "NAC") return "Nacional (NAC)";
  return v;
}

export function useDebounced<T>(valor: T, ms = 300): T {
  const [v, setV] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setV(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return v;
}

export function useListado<T>(url: string) {
  const [estado, setEstado] = useState<{ data: Pagina<T> | null; cargando: boolean; error: string | null }>({
    data: null,
    cargando: true,
    error: null,
  });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const ac = new AbortController();
    setEstado((s) => ({ ...s, cargando: true, error: null }));
    fetch(url, { signal: ac.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        return (await r.json()) as Pagina<T>;
      })
      .then((data) => setEstado({ data, cargando: false, error: null }))
      .catch((e: unknown) => {
        if ((e as { name?: string }).name === "AbortError") return;
        setEstado((s) => ({ ...s, cargando: false, error: "No se pudo cargar la información." }));
      });
    return () => ac.abort();
  }, [url, intento]);

  return { ...estado, reintentar: () => setIntento((n) => n + 1) };
}

export function useDetalle<T>(url: string) {
  const [estado, setEstado] = useState<{
    cargando: boolean;
    error: boolean;
    data: { disponible: boolean; items: T[] } | null;
  }>({ cargando: true, error: false, data: null });

  useEffect(() => {
    const ac = new AbortController();
    setEstado({ cargando: true, error: false, data: null });
    fetch(url, { signal: ac.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        return (await r.json()) as { disponible: boolean; items: T[] };
      })
      .then((data) => setEstado({ cargando: false, error: false, data }))
      .catch((e: unknown) => {
        if ((e as { name?: string }).name === "AbortError") return;
        setEstado({ cargando: false, error: true, data: null });
      });
    return () => ac.abort();
  }, [url]);

  return estado;
}

// ---------------------------------------------------------------------------
// CSV (solo con las filas visibles que recibe; nunca consulta el servidor)
// ---------------------------------------------------------------------------
export type CeldaCsv = string | number | null | undefined;

function celda(v: CeldaCsv): string {
  let s = v === null || v === undefined ? "" : String(v);
  // Evita inyección de fórmulas al abrir en Excel/Sheets.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export function descargarCsv(prefijo: string, encabezados: string[], filas: CeldaCsv[][]) {
  const contenido = [encabezados, ...filas].map((f) => f.map(celda).join(";")).join("\r\n");
  const blob = new Blob(["﻿" + contenido], { type: "text/csv;charset=utf-8" });
  const d = new Date();
  const fecha = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `educosta-${prefijo}-${fecha}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
