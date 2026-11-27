"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { fmt } from "@/lib/cliente";
import { IconChevronDown, IconChevronLeft, IconChevronRight, IconX } from "./icons";

// ---------------------------------------------------------------------------
// Modal accesible con pila (Esc solo cierra el modal superior)
// ---------------------------------------------------------------------------
const pila: symbol[] = [];

export function Modal({
  titulo,
  subtitulo,
  onClose,
  children,
  pie,
  nivel = 40,
}: {
  titulo: string;
  subtitulo?: string | null;
  onClose: () => void;
  children: ReactNode;
  pie: ReactNode;
  nivel?: 40 | 50;
}) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const cerrar = useRef(onClose);
  cerrar.current = onClose;

  useEffect(() => {
    const yo = Symbol("modal");
    pila.push(yo);
    const previo = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    panel.current?.focus();

    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape" && pila[pila.length - 1] === yo) cerrar.current();
    };
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("keydown", tecla);
      pila.splice(pila.indexOf(yo), 1);
      if (pila.length === 0) document.body.style.overflow = "";
      previo?.focus?.();
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 flex items-end justify-center bg-ink/40 p-0 sm:items-center sm:p-4 ${nivel === 50 ? "z-50" : "z-40"}`}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-t-2xl border border-neutral-200 bg-white shadow-2xl outline-none sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-ivory-dark px-5 pb-3 pt-4">
          <div className="min-w-0">
            <h2 id={id} className="text-base font-semibold leading-snug text-ink">
              {titulo}
            </h2>
            {subtitulo && <p className="mt-0.5 text-xs text-neutral-500">{subtitulo}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="-mr-1 shrink-0 rounded-md p-1 text-neutral-500 hover:bg-ivory hover:text-ink"
          >
            <IconX />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        <div className="flex flex-wrap justify-end gap-2 border-t border-neutral-200 px-5 py-3">{pie}</div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Autores: recorta por autor completo y añade "…" + "Ver más / Ver menos" por fila
// ---------------------------------------------------------------------------
function recortar(texto: string, max: number) {
  const partes = texto.split(/\s*;\s*/).filter(Boolean);
  let acc = "";
  let n = 0;
  for (const p of partes) {
    const sig = acc ? `${acc}; ${p}` : p;
    if (sig.length > max && n > 0) break;
    acc = sig;
    n++;
  }
  return { corto: acc, completo: partes.join("; "), truncado: n < partes.length };
}

export function Autores({ texto, limite = 90 }: { texto: string | null; limite?: number }) {
  const [abierto, setAbierto] = useState(false);
  if (!texto) return <span className="text-neutral-400">Sin registrar</span>;
  const { corto, completo, truncado } = recortar(texto, limite);
  return (
    <div>
      <p>{truncado && !abierto ? `${corto};…` : completo}</p>
      {truncado && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setAbierto((a) => !a);
          }}
          onKeyDown={(e) => e.stopPropagation()}
          className="mt-0.5 text-xs font-semibold text-brand hover:underline"
        >
          {abierto ? "Ver menos" : "Ver más"}
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Controles de filtros y paginación
// ---------------------------------------------------------------------------
export function Select({
  value,
  onChange,
  etiqueta,
  children,
}: {
  value: string;
  onChange: (v: string) => void;
  etiqueta: string;
  children: ReactNode;
}) {
  return (
    <div className="relative">
      <select
        aria-label={etiqueta}
        className="field w-auto max-w-[16rem] appearance-none pr-8"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {children}
      </select>
      <IconChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500" />
    </div>
  );
}

export function Paginacion({
  pagina,
  porPagina,
  total,
  mostrando,
  onPagina,
  cargando,
}: {
  pagina: number;
  porPagina: number;
  total: number;
  mostrando: number;
  onPagina: (p: number) => void;
  cargando: boolean;
}) {
  const ultima = Math.max(1, Math.ceil(total / porPagina));
  const boton = "flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-ink hover:bg-ivory disabled:cursor-not-allowed disabled:text-neutral-300 disabled:hover:bg-white";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 px-4 py-3 text-xs text-neutral-600">
      <p aria-live="polite">
        <strong className="text-ink">{fmt(mostrando)}</strong> de <strong className="text-ink">{fmt(total)}</strong> en
        esta búsqueda
      </p>
      <div className="flex items-center gap-3">
        <button className={boton} aria-label="Página anterior" disabled={pagina <= 1 || cargando} onClick={() => onPagina(pagina - 1)}>
          <IconChevronLeft />
        </button>
        <span>
          Página {fmt(pagina)} de {fmt(ultima)}
        </span>
        <button className={boton} aria-label="Página siguiente" disabled={pagina >= ultima || cargando} onClick={() => onPagina(pagina + 1)}>
          <IconChevronRight />
        </button>
      </div>
    </div>
  );
}

export function Estado({
  cargando,
  error,
  vacio,
  onReintentar,
}: {
  cargando: boolean;
  error: string | null;
  vacio: boolean;
  onReintentar: () => void;
}) {
  if (error)
    return (
      <div className="p-8 text-center" role="alert">
        <p className="text-sm text-brand">{error}</p>
        <button className="btn-ghost mt-3" onClick={onReintentar}>
          Reintentar
        </button>
      </div>
    );
  if (cargando && vacio) return <p className="p-8 text-center text-sm text-neutral-500">Cargando…</p>;
  if (!cargando && vacio)
    return <p className="p-8 text-center text-sm text-neutral-500">No hay resultados con estos filtros.</p>;
  return null;
}

export function Tarjeta({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white px-4 py-3">
      <dt className="text-[11px] uppercase tracking-wide text-neutral-500">{etiqueta}</dt>
      <dd className="mt-1 break-words text-sm text-ink">{children}</dd>
    </div>
  );
}
