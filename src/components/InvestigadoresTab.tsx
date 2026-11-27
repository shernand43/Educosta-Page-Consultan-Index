"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Estado, Paginacion, Select } from "./ui";
import InvestigadorModal from "./InvestigadorModal";
import { IconSearch } from "./icons";
import { fmt, useDebounced, useListado } from "@/lib/cliente";
import { ORDEN_INVESTIGADORES, type Filtros, type Investigador } from "@/lib/types";
import type { ReporteInicial } from "./ReporteModal";
import type { DatosExportables } from "./ArticulosTab";

const INICIAL = { q: "", departamento: "", cuartil: "", orden: "nombre", pagina: 1 };

export default function InvestigadoresTab({
  filtros,
  onExportable,
  onReportar,
}: {
  filtros: Filtros | null;
  onExportable: (d: DatosExportables | null) => void;
  onReportar: (r: ReporteInicial) => void;
}) {
  const [f, setF] = useState(INICIAL);
  const [abierto, setAbierto] = useState<Investigador | null>(null);
  const q = useDebounced(f.q, 300);

  const url = useMemo(() => {
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (f.departamento) p.set("departamento", f.departamento);
    if (f.cuartil) p.set("cuartil", f.cuartil);
    p.set("orden", f.orden);
    p.set("pagina", String(f.pagina));
    return `/api/investigadores?${p}`;
  }, [q, f.departamento, f.cuartil, f.orden, f.pagina]);

  const { data, cargando, error, reintentar } = useListado<Investigador>(url);
  const items = data?.items ?? [];

  const publicar = useRef(onExportable);
  publicar.current = onExportable;
  useEffect(() => {
    publicar.current(
      data && !error
        ? {
            prefijo: "investigadores",
            encabezados: ["Investigador", "Departamento", "Participaciones", "En Q1", "Como estudiante"],
            filas: data.items.map((i) => [i.nombre, i.departamento, i.participaciones, i.participacionesQ1, i.comoEstudiante]),
          }
        : null,
    );
  }, [data, error]);

  const cambiar = <K extends keyof typeof INICIAL>(k: K, v: (typeof INICIAL)[K]) =>
    setF((s) => ({ ...s, [k]: v, pagina: k === "pagina" ? (v as number) : 1 }));

  const th = "px-4 py-3 text-[13px] font-normal text-neutral-500";

  return (
    <section aria-label="Investigadores">
      <div className="flex flex-wrap items-center gap-2 p-4">
        <div className="relative w-full max-w-[16rem]">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input
            className="field pl-9"
            type="search"
            placeholder="Nombre del investigador"
            aria-label="Buscar por nombre del investigador"
            value={f.q}
            onChange={(e) => cambiar("q", e.target.value)}
          />
        </div>
        <Select etiqueta="Departamento" value={f.departamento} onChange={(v) => cambiar("departamento", v)}>
          <option value="">Todos los departamentos</option>
          {filtros?.departamentos.map((d) => <option key={d} value={d}>{d}</option>)}
        </Select>
        <Select etiqueta="Cuartil" value={f.cuartil} onChange={(v) => cambiar("cuartil", v)}>
          <option value="">Todo cuartil</option>
          {filtros?.cuartiles.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
        <Select etiqueta="Ordenar por" value={f.orden} onChange={(v) => cambiar("orden", v)}>
          {ORDEN_INVESTIGADORES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      </div>

      <Estado cargando={cargando} error={error} vacio={items.length === 0} onReintentar={reintentar} />

      {items.length > 0 && (
        <div className={cargando ? "opacity-60 transition-opacity" : "transition-opacity"} aria-busy={cargando}>
          <table className="hidden w-full text-left text-sm md:table">
            <thead className="border-y border-neutral-200 bg-ivory/60">
              <tr>
                <th className={th}>Investigador</th>
                <th className={th}>Departamento</th>
                <th className={`${th} text-right`}>Participaciones</th>
                <th className={`${th} text-right`}>Como estudiante</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {items.map((i) => (
                <tr
                  key={i.ref}
                  tabIndex={0}
                  onClick={() => setAbierto(i)}
                  onKeyDown={(e) => e.key === "Enter" && setAbierto(i)}
                  className="cursor-pointer hover:bg-ivory focus:bg-ivory focus:outline-none"
                >
                  <td className="px-4 py-3.5 font-semibold text-ink">{i.nombre}</td>
                  <td className="px-4 py-3.5 text-neutral-500">{i.departamento ?? "—"}</td>
                  <td className="px-4 py-3.5 text-right tabular-nums">{fmt(i.participaciones)}</td>
                  <td className="px-4 py-3.5 text-right tabular-nums text-neutral-600">{fmt(i.comoEstudiante)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="divide-y divide-neutral-200 border-t border-neutral-200 md:hidden">
            {items.map((i) => (
              <li
                key={i.ref}
                tabIndex={0}
                onClick={() => setAbierto(i)}
                onKeyDown={(e) => e.key === "Enter" && setAbierto(i)}
                className="cursor-pointer space-y-1 px-4 py-3 text-sm active:bg-ivory"
              >
                <p className="font-semibold text-ink">{i.nombre}</p>
                <p className="text-neutral-500">{i.departamento ?? "—"}</p>
                <p className="text-xs text-neutral-500">
                  {fmt(i.participaciones)} participaciones · {fmt(i.comoEstudiante)} como estudiante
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
        <InvestigadorModal
          investigador={abierto}
          onClose={() => setAbierto(null)}
          onReportar={() => onReportar({ entidad: "INVESTIGADOR", referencia: abierto.nombre })}
        />
      )}
    </section>
  );
}
