"use client";

import { useCallback, useEffect, useState } from "react";
import ArticulosTab, { type DatosExportables } from "./ArticulosTab";
import InvestigadoresTab from "./InvestigadoresTab";
import MetricasTab from "./MetricasTab";
import ReporteModal, { type ReporteInicial } from "./ReporteModal";
import { IconDownload, IconFlag } from "./icons";
import { descargarCsv } from "@/lib/cliente";
import type { Filtros } from "@/lib/types";

type Pestana = "articulos" | "investigadores" | "metricas";
type PestanaExportable = Exclude<Pestana, "metricas">;

export default function ConsultaApp() {
  const [pestana, setPestana] = useState<Pestana>("articulos");
  const [filtros, setFiltros] = useState<Filtros | null>(null);
  const [exportables, setExportables] = useState<Record<PestanaExportable, DatosExportables | null>>({
    articulos: null,
    investigadores: null,
  });
  const [reporte, setReporte] = useState<ReporteInicial | null>(null);

  useEffect(() => {
    const ac = new AbortController();
    fetch("/api/filtros", { signal: ac.signal })
      .then((r) => (r.ok ? (r.json() as Promise<Filtros>) : null))
      .then((d) => d && setFiltros(d))
      .catch(() => undefined); // los listados siguen funcionando sin las opciones
    return () => ac.abort();
  }, []);

  const exportarArticulos = useCallback((d: DatosExportables | null) => setExportables((s) => ({ ...s, articulos: d })), []);
  const exportarInvestigadores = useCallback((d: DatosExportables | null) => setExportables((s) => ({ ...s, investigadores: d })), []);
  const reportar = useCallback((r: ReporteInicial) => setReporte(r), []);

  // Métricas no exporta CSV.
  const actual = pestana === "metricas" ? null : exportables[pestana];

  const tab = (id: Pestana, etiqueta: string) => (
    <button
      role="tab"
      id={`tab-${id}`}
      aria-selected={pestana === id}
      aria-controls={`panel-${id}`}
      onClick={() => setPestana(id)}
      className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition ${
        pestana === id ? "bg-brand text-white shadow-soft" : "text-neutral-500 hover:bg-ivory hover:text-ink"
      }`}
    >
      {etiqueta}
    </button>
  );

  return (
    <main className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-4">
        <div className="flex flex-wrap items-center gap-4">
          <img
            src="/images/logo_educosta_2.webp"
            alt="EDUCOSTA — Editorial Universitaria de la Costa"
            className="h-11 w-auto shrink-0 object-contain sm:h-12"
          />
          <div className="border-l border-neutral-200 pl-4">
            <h1 className="text-2xl font-bold tracking-tight text-ink">Consulta</h1>
            <p className="text-xs text-neutral-500">Consulta de la producción científica</p>
            <p className="mt-1 text-sm text-neutral-600">
              Busca artículos y autores con los filtros del registro, revisa quién trabajó en cada artículo y descarga lo que necesites en CSV.
            </p>
          </div>
        </div>

        {pestana !== "metricas" && (
          <button
            className="btn-ghost"
            disabled={!actual || actual.filas.length === 0}
            onClick={() => actual && descargarCsv(actual.prefijo, actual.encabezados, actual.filas)}
          >
            <IconDownload /> Exportar CSV
          </button>
        )}
      </header>

      <p className="mt-4 rounded-xl border border-gold/30 bg-gold/10 px-3 py-2 text-xs text-ink">
        Esta consulta no muestra identificaciones, cédulas ni porcentajes de productividad. Si algo no cuadra, puedes
        reportarlo y el equipo del registro lo revisa.
      </p>

      <div role="tablist" aria-label="Vistas" className="mt-4 flex gap-1 rounded-xl border border-neutral-200 bg-white p-1">
        {tab("articulos", "Artículos")}
        {tab("investigadores", "Investigadores")}
        {tab("metricas", "Métricas")}
      </div>

      {/* Todas las pestañas permanecen montadas para conservar filtros y página al alternar. */}
      <div className="mt-4 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-soft">
        <div id="panel-articulos" role="tabpanel" aria-labelledby="tab-articulos" hidden={pestana !== "articulos"}>
          <ArticulosTab filtros={filtros} onExportable={exportarArticulos} onReportar={reportar} />
        </div>
        <div id="panel-investigadores" role="tabpanel" aria-labelledby="tab-investigadores" hidden={pestana !== "investigadores"}>
          <InvestigadoresTab filtros={filtros} onExportable={exportarInvestigadores} onReportar={reportar} />
        </div>
        <div id="panel-metricas" role="tabpanel" aria-labelledby="tab-metricas" hidden={pestana !== "metricas"}>
          <MetricasTab />
        </div>
      </div>

      <div className="mt-4 flex justify-end">
        <button
          className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 hover:text-brand"
          onClick={() => reportar({ entidad: "OTRO", referencia: "" })}
        >
          <IconFlag width={14} height={14} /> ¿Algo no cuadra? Reportar un error
        </button>
      </div>

      {reporte && <ReporteModal inicial={reporte} onClose={() => setReporte(null)} />}
    </main>
  );
}
