"use client";

import { useEffect, useState } from "react";
import { IconBarChart, IconDownload } from "./icons";

type Modo = "web" | "powerbi";
type Disponibilidad = "cargando" | "si" | "no";

export default function MetricasTab() {
  const [modo, setModo] = useState<Modo>("web");
  const [powerbi, setPowerbi] = useState<Disponibilidad>("cargando");

    useEffect(() => {
    // Solo consulta la disponibilidad cuando el usuario abre la versión Power BI.
    if (modo !== "powerbi" || powerbi !== "cargando") return;
    const ac = new AbortController();
    fetch("/api/metricas/powerbi?estado=1", { signal: ac.signal })
      .then((r) => (r.ok ? (r.json() as Promise<{ disponible?: boolean }>) : null))
      .then((d) => setPowerbi(d?.disponible ? "si" : "no"))
      .catch((e: unknown) => {
        if ((e as { name?: string }).name !== "AbortError") setPowerbi("no");
      });
    return () => ac.abort();
  }, [modo, powerbi]);

  const modoBtn = (id: Modo, etiqueta: string) => (
    <button
      role="tab"
      id={`modo-${id}`}
      aria-selected={modo === id}
      aria-controls={`modo-panel-${id}`}
      onClick={() => setModo(id)}
      className={`-mb-px border-b-2 px-3 py-2 text-xs font-semibold transition ${
        modo === id ? "border-brand text-brand" : "border-transparent text-neutral-500 hover:text-ink"
      }`}
    >
      {etiqueta}
    </button>
  );

  return (
    <section aria-label="Métricas" className="p-4 sm:p-6">
      <div className="max-w-2xl">
        <h2 className="text-lg font-bold text-ink">Métricas</h2>
        <p className="mt-1 text-sm text-neutral-500">
          Consulta los indicadores de la producción científica dentro de la página o descarga el tablero en Power BI.
        </p>
      </div>

      <div role="tablist" aria-label="Versión de las métricas" className="mt-4 flex gap-2 border-b border-neutral-200">
        {modoBtn("web", "En la página")}
        {modoBtn("powerbi", "Descargable en Power BI")}
      </div>

      {/* Versión 1: dentro de la página (marcador; aquí irán los bloques de métricas) */}
      <div id="modo-panel-web" role="tabpanel" aria-labelledby="modo-web" hidden={modo !== "web"} className="mt-4">
        <div
          data-seccion="metricas-web"
          className="rounded-xl border border-dashed border-neutral-300 bg-ivory/60 px-6 py-14 text-center"
        >
          <IconBarChart width={28} height={28} className="mx-auto text-neutral-400" />
          <h3 className="mt-3 text-sm font-semibold text-ink">Métricas en la página</h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-neutral-500">
            Esta sección está en preparación. Pronto podrás ver aquí los indicadores del registro.
          </p>
        </div>
      </div>

      {/* Versión 2: descarga del archivo de Power BI */}
      <div id="modo-panel-powerbi" role="tabpanel" aria-labelledby="modo-powerbi" hidden={modo !== "powerbi"} className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-neutral-200 bg-white p-5 shadow-soft">
          <div className="max-w-xl">
            <h3 className="text-sm font-semibold text-ink">Tablero en Power BI</h3>
            <p className="mt-1 text-sm text-neutral-500">
              Descarga el archivo del tablero para explorarlo con Power BI Desktop. Las mismas restricciones de privacidad
              aplican: no incluye identificaciones, cédulas ni porcentajes de productividad.
            </p>
          </div>

          {powerbi === "si" ? (
            <a className="btn-primary" href="/api/metricas/powerbi" target="_blank" rel="noopener noreferrer">
              <IconDownload /> Descargar Power BI
            </a>
          ) : (
            <button className="btn-primary" disabled>
              <IconDownload /> {powerbi === "cargando" ? "Verificando…" : "Próximamente"}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}