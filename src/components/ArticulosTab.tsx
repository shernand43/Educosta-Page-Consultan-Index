"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Autores, Estado, Paginacion, Select } from "./ui";
import ArticuloModal from "./ArticuloModal";
import { IconChevronDown, IconSearch, IconX } from "./icons";
import { etiquetaAlcance, fmt, useDebounced, useListado, type CeldaCsv } from "@/lib/cliente";
import { ORDEN_ARTICULOS, type Articulo, type Filtros } from "@/lib/types";
import type { ReporteInicial } from "./ReporteModal";

export type DatosExportables = { prefijo: string; encabezados: string[]; filas: CeldaCsv[][] };

const INICIAL = { q: "", anio: "", revista: "", indexacion: "", alcance: "", cuartil: "", orden: "reciente", pagina: 1 };

function normalizarTexto(v: string): string {
  return v.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function ComboboxRevista({
  value,
  revistas,
  onChange,
}: {
  value: string;
  revistas: string[];
  onChange: (v: string) => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const contenedorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const manejarClickFuera = (e: MouseEvent) => {
      if (contenedorRef.current && !contenedorRef.current.contains(e.target as Node)) {
        setAbierto(false);
        setBusqueda("");
      }
    };
    const manejarTecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAbierto(false);
        setBusqueda("");
      }
    };
    document.addEventListener("mousedown", manejarClickFuera);
    document.addEventListener("keydown", manejarTecla);
    return () => {
      document.removeEventListener("mousedown", manejarClickFuera);
      document.removeEventListener("keydown", manejarTecla);
    };
  }, [abierto]);

  const filtradas = useMemo(() => {
    const q = normalizarTexto(busqueda.trim());
    if (!q) return revistas;
    return revistas.filter((r) => normalizarTexto(r).includes(q));
  }, [revistas, busqueda]);

  const seleccionar = (r: string) => {
    onChange(r);
    setAbierto(false);
    setBusqueda("");
  };

  return (
    <div ref={contenedorRef} className="relative">
      <div className="flex items-center">
        <button
          type="button"
          aria-label="Revista"
          aria-expanded={abierto}
          onClick={() => setAbierto((o) => !o)}
          className="field flex w-auto max-w-[16rem] items-center justify-between gap-2 pr-8 text-left"
        >
          <span className={`truncate ${value ? "text-ink" : "text-neutral-600"}`}>
            {value || "Todas las revistas"}
          </span>
        </button>
        {value ? (
          <button
            type="button"
            aria-label="Limpiar revista"
            onClick={() => seleccionar("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-neutral-500 hover:bg-ivory hover:text-ink"
          >
            <IconX width={14} height={14} />
          </button>
        ) : (
          <IconChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500" />
        )}
      </div>

      {abierto && (
        <div
          role="listbox"
          aria-label="Seleccionar revista"
          className="absolute left-0 z-30 mt-1.5 w-[24rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl"
        >
          <div className="border-b border-neutral-200 p-2">
            <input
              type="search"
              autoFocus
              placeholder="Filtrar revista o congreso…"
              aria-label="Filtrar revista"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="field py-1.5 text-xs"
            />
          </div>
          <ul className="max-h-64 overflow-y-auto divide-y divide-neutral-100 text-xs">
            <li>
              <button
                type="button"
                onClick={() => seleccionar("")}
                className={`w-full px-3 py-2 text-left hover:bg-ivory ${
                  value === "" ? "bg-ivory font-semibold text-brand" : "text-ink"
                }`}
              >
                Todas las revistas
              </button>
            </li>
            {filtradas.length === 0 ? (
              <li className="px-3 py-4 text-center text-neutral-500">Sin coincidencias</li>
            ) : (
              filtradas.map((r) => (
                <li key={r} title={r}>
                  <button
                    type="button"
                    onClick={() => seleccionar(r)}
                    className={`line-clamp-2 w-full px-3 py-2 text-left leading-snug hover:bg-ivory ${
                      value === r ? "bg-ivory font-semibold text-brand" : "text-ink"
                    }`}
                  >
                    {r}
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function ArticulosTab({
  filtros,
  onExportable,
  onReportar,
}: {
  filtros: Filtros | null;
  onExportable: (d: DatosExportables | null) => void;
  onReportar: (r: ReporteInicial) => void;
}) {
  const [f, setF] = useState(INICIAL);
  const [abierto, setAbierto] = useState<Articulo | null>(null);
  const q = useDebounced(f.q, 300);

  const url = useMemo(() => {
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    (["anio", "revista", "indexacion", "alcance", "cuartil"] as const).forEach((k) => f[k] && p.set(k, f[k]));
    p.set("orden", f.orden);
    p.set("pagina", String(f.pagina));
    return `/api/articulos?${p}`;
  }, [q, f.anio, f.revista, f.indexacion, f.alcance, f.cuartil, f.orden, f.pagina]);

  const { data, cargando, error, reintentar } = useListado<Articulo>(url);
  const items = data?.items ?? [];

  // Publica las filas visibles para "Exportar CSV".
  const publicar = useRef(onExportable);
  publicar.current = onExportable;
  useEffect(() => {
    publicar.current(
      data && !error
        ? {
            prefijo: "articulos",
            encabezados: ["Título", "Año", "Revista", "Autores", "Indexación", "Alcance", "Mayor cuartil", "Idioma", "ISSN", "DOI", "Participaciones"],
            filas: data.items.map((a) => [a.titulo, a.anio, a.revista, a.autores, a.indexacion, etiquetaAlcance(a.alcance), a.mayorCuartil, a.idioma, a.issn, a.doi, a.participaciones]),
          }
        : null,
    );
  }, [data, error]);

  const cambiar = <K extends keyof typeof INICIAL>(k: K, v: (typeof INICIAL)[K]) =>
    setF((s) => ({ ...s, [k]: v, pagina: k === "pagina" ? (v as number) : 1 }));

  const th = "px-4 py-3 text-[13px] font-normal text-neutral-500";

  return (
    <section aria-label="Artículos">
      <div className="space-y-2.5 p-4">
        <div className="relative max-w-xs">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input
            className="field pl-9"
            type="search"
            placeholder="Título, autores o revista"
            aria-label="Buscar por título, autores o revista"
            value={f.q}
            onChange={(e) => cambiar("q", e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select etiqueta="Año" value={f.anio} onChange={(v) => cambiar("anio", v)}>
            <option value="">Todos los años</option>
            {filtros?.anios.map((a) => <option key={a} value={a}>{a}</option>)}
          </Select>
          <ComboboxRevista
            value={f.revista}
            revistas={filtros?.revistas ?? []}
            onChange={(v) => cambiar("revista", v)}
          />
          <Select etiqueta="Indexación" value={f.indexacion} onChange={(v) => cambiar("indexacion", v)}>
            <option value="">Todas las indexaciónes</option>
            {filtros?.indexaciones.map((r) => <option key={r} value={r}>{r}</option>)}
          </Select>
          <Select etiqueta="Alcance" value={f.alcance} onChange={(v) => cambiar("alcance", v)}>
            <option value=""> todas las coautorías</option>
            {filtros?.alcances.map((r) => <option key={r} value={r}>{etiquetaAlcance(r)}</option>)}
          </Select>
          <Select etiqueta="Cuartil" value={f.cuartil} onChange={(v) => cambiar("cuartil", v)}>
            <option value="">Todos los cuartiles</option>
            {filtros?.cuartiles.map((r) => <option key={r} value={r}>{r}</option>)}
          </Select>
          <Select etiqueta="Ordenar por" value={f.orden} onChange={(v) => cambiar("orden", v)}>
            {ORDEN_ARTICULOS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>
        </div>
      </div>

      <Estado cargando={cargando} error={error} vacio={items.length === 0} onReintentar={reintentar} />

      {items.length > 0 && (
        <div className={cargando ? "opacity-60 transition-opacity" : "transition-opacity"} aria-busy={cargando}>
          {/* Tabla (escritorio) */}
          <table className="hidden w-full text-left text-sm md:table">
            <thead className="border-y border-neutral-200 bg-ivory/60">
              <tr>
                <th className={th}>Artículo</th>
                <th className={th}>Revista</th>
                <th className={th}>Autores</th>
                <th className={th}>Indexación</th>
                <th className={th}>Coautoria</th>
                <th className={`${th} text-right`}>Participaciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {items.map((a) => (
                <tr
                  key={a.ref}
                  tabIndex={0}
                  onClick={() => setAbierto(a)}
                  onKeyDown={(e) => e.key === "Enter" && setAbierto(a)}
                  className="cursor-pointer align-middle hover:bg-ivory focus:bg-ivory focus:outline-none"
                >
                  <td className="max-w-md px-4 py-4">
                    <p className="font-semibold leading-snug text-ink">{a.titulo}</p>
                    <p className="mt-0.5 text-xs text-neutral-500">{a.anio ?? "Sin año"}</p>
                  </td>
                  <td className="max-w-[12rem] px-4 py-4 text-neutral-500">{a.revista ?? "—"}</td>
                  <td className="max-w-xs px-4 py-4 text-neutral-600"><Autores texto={a.autores} /></td>
                  <td className="px-4 py-4 text-[13px]">{a.indexacion ?? "—"}</td>
                  <td className="whitespace-nowrap px-4 py-4 text-xs text-neutral-500">{etiquetaAlcance(a.alcance)}</td>
                  <td className="px-4 py-4 text-right tabular-nums">{fmt(a.participaciones)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Tarjetas (móvil) */}
          <ul className="divide-y divide-neutral-200 border-t border-neutral-200 md:hidden">
            {items.map((a) => (
              <li
                key={a.ref}
                tabIndex={0}
                onClick={() => setAbierto(a)}
                onKeyDown={(e) => e.key === "Enter" && setAbierto(a)}
                className="cursor-pointer space-y-1.5 px-4 py-3 text-sm active:bg-ivory"
              >
                <p className="font-semibold text-ink">{a.titulo}</p>
                <p className="text-xs text-neutral-500">{[a.anio, a.revista].filter(Boolean).join(" · ")}</p>
                <div className="text-neutral-600"><Autores texto={a.autores} limite={80} /></div>
                <p className="text-xs text-neutral-500">
                  {[a.indexacion, etiquetaAlcance(a.alcance)].filter((x) => x && x !== "—").join(" · ")} · {fmt(a.participaciones)} participaciones
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {data && data.total > 0 && (
        <Paginacion
          pagina={data.pagina}
          porPagina={data.porPagina}
          total={data.total}
          mostrando={items.length}
          cargando={cargando}
          onPagina={(p) => cambiar("pagina", p)}
        />
      )}

      {abierto && (
        <ArticuloModal
          articulo={abierto}
          onClose={() => setAbierto(null)}
          onReportar={() =>
            onReportar({
              entidad: "ARTICULO",
              // referencia ≤ 150 caracteres (columna real): se recorta el título y se conserva el año
              referencia: `${abierto.titulo.slice(0, abierto.anio ? 135 : 150)}${abierto.anio ? ` (${abierto.anio})` : ""}`,
            })
          }
        />
      )}
    </section>
  );
}
