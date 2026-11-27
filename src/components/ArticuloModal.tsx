"use client";

import { Modal, Tarjeta } from "./ui";
import { IconFlag } from "./icons";
import { etiquetaAlcance, useDetalle } from "@/lib/cliente";
import type { Articulo, AutorVinculado } from "@/lib/types";

const SIN = "Sin registrar";

export default function ArticuloModal({
  articulo: a,
  onClose,
  onReportar,
}: {
  articulo: Articulo;
  onClose: () => void;
  onReportar: () => void;
}) {
  const url = `/api/articulos/detalle?${new URLSearchParams({ ref: a.ref })}`;
  const det = useDetalle<AutorVinculado>(url);
  const vinculados = det.data?.items ?? [];
  const autoresArchivo = a.autores ? a.autores.replace(/\s*;\s*/g, "; ") : SIN;

  return (
    <Modal
      titulo={a.titulo}
      subtitulo="Ficha del artículo en el registro"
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
      <dl className="grid gap-2.5 sm:grid-cols-2">
        <Tarjeta etiqueta="Año">{a.anio ?? SIN}</Tarjeta>
        <Tarjeta etiqueta="Revista">{a.revista ?? SIN}</Tarjeta>
        <Tarjeta etiqueta="Indexación">{a.indexacion ?? SIN}</Tarjeta>
        <Tarjeta etiqueta="Mayor cuartil">{a.mayorCuartil ?? SIN}</Tarjeta>
        <Tarjeta etiqueta="Alcance">{etiquetaAlcance(a.alcance)}</Tarjeta>
        <Tarjeta etiqueta="Idioma">{a.idioma ?? SIN}</Tarjeta>
        <Tarjeta etiqueta="ISSN">{a.issn ?? SIN}</Tarjeta>
        <Tarjeta etiqueta="DOI">
          {a.doi ? (
            <a
              className="text-brand underline"
              href={a.doi.startsWith("http") ? a.doi : `https://doi.org/${a.doi}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {a.doi}
            </a>
          ) : (
            SIN
          )}
        </Tarjeta>
      </dl>

      <h3 className="mb-1.5 mt-5 text-sm font-semibold text-ink">Autores registrados</h3>

      {vinculados.length > 0 && (
        <ul className="mb-3 divide-y divide-neutral-200 rounded-xl border border-neutral-200">
          {vinculados.map((v, i) => (
            <li key={`${v.nombre}-${i}`} className="px-3 py-2 text-sm">
              <p className="font-semibold text-ink">{v.nombre}</p>
              <p className="text-xs text-neutral-500">
                {[v.cargo, v.departamento, v.esEstudiante ? "Estudiante" : null].filter(Boolean).join(" · ") ||
                  "Sin datos de cargo o departamento"}
              </p>
            </li>
          ))}
        </ul>
      )}

      <p className="border-b border-ivory-dark pb-3 text-xs text-neutral-600">
        {det.cargando
          ? "Cargando autores… "
          : det.data?.disponible
            ? `${vinculados.length} ${vinculados.length === 1 ? "autor vinculado" : "autores vinculados"} a este artículo; `
            : ""}
        en el archivo figuran como: {autoresArchivo}.
      </p>
    </Modal>
  );
}
