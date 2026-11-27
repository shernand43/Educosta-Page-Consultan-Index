"use client";

import { Modal } from "./ui";
import { IconFlag } from "./icons";
import { fmt, useDetalle } from "@/lib/cliente";
import type { ArticuloDeInvestigador, Investigador } from "@/lib/types";

export default function InvestigadorModal({
  investigador: inv,
  onClose,
  onReportar,
}: {
  investigador: Investigador;
  onClose: () => void;
  onReportar: () => void;
}) {
  const url = `/api/investigadores/detalle?${new URLSearchParams({ ref: inv.ref })}`;
  const det = useDetalle<ArticuloDeInvestigador>(url);
  const items = det.data?.items ?? [];

  return (
    <Modal
      titulo={inv.nombre}
      subtitulo={inv.departamento ?? "Departamento sin registrar"}
      onClose={onClose}
      pie={
        <>
          <button className="btn-ghost" onClick={onReportar}>
            <IconFlag /> Reportar un error
          </button>
          <button className="btn-primary" onClick={onClose}>
            Cerrar
          </button>
        </>
      }
    >
      <dl className="grid grid-cols-3 divide-x divide-neutral-200 rounded-xl border border-neutral-200">
        {(
          [
            ["Participaciones", inv.participaciones],
            ["En Q1", inv.participacionesQ1],
            ["Como estudiante", inv.comoEstudiante],
          ] as const
        ).map(([etiqueta, valor]) => (
          <div key={etiqueta} className="px-3 py-3 text-center">
            <dt className="text-[11px] uppercase tracking-wide text-neutral-500">{etiqueta}</dt>
            <dd className="mt-1 text-xl font-semibold text-ink">{fmt(valor)}</dd>
          </div>
        ))}
      </dl>

      <h3 className="mb-2 mt-5 text-sm font-semibold text-ink">Artículos en los que ha trabajado</h3>

      {det.cargando && <p className="text-sm text-neutral-500">Cargando artículos…</p>}
      {det.error && <p className="text-sm text-brand">No se pudo cargar el listado de artículos.</p>}
      {!det.cargando && !det.error && det.data && !det.data.disponible && (
        <p className="text-sm text-neutral-500">El detalle de artículos no está disponible en esta consulta.</p>
      )}
      {!det.cargando && det.data?.disponible && items.length === 0 && (
        <p className="text-sm text-neutral-500">No hay artículos asociados en el registro.</p>
      )}

      {items.length > 0 && (
        <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200">
          {items.map((it, i) => (
            <li key={`${it.titulo}-${i}`} className="px-3 py-2.5 text-sm">
              <p className="font-semibold leading-snug text-ink">{it.titulo}</p>
              <p className="mt-0.5 text-xs text-neutral-500">
                {[it.anio, it.revista, it.cargo].filter(Boolean).join(" · ") || "Sin datos adicionales"}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
