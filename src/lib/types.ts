// Tipos compartidos servidor/cliente. Ninguno contiene IDs, cédulas ni porcentajes.

export type Articulo = {
  /** Código opaco para pedir la ficha (no es un ID interno; no se exporta). */
  ref: string;
  titulo: string;
  anio: number | null;
  revista: string | null;
  autores: string | null;
  indexacion: string | null;
  alcance: string | null;
  participaciones: number;
  mayorCuartil: string | null;
  idioma: string | null;
  issn: string | null;
  doi: string | null;
};

export type Investigador = {
  ref: string;
  nombre: string;
  departamento: string | null;
  participaciones: number;
  participacionesQ1: number;
  comoEstudiante: number;
};

export type Pagina<T> = {
  items: T[];
  total: number;
  pagina: number;
  porPagina: number;
};

export type AutorVinculado = {
  nombre: string;
  cargo: string | null;
  departamento: string | null;
  esEstudiante: boolean | null;
};

export type ArticuloDeInvestigador = {
  titulo: string;
  anio: number | null;
  revista: string | null;
  cargo: string | null;
};

export type Detalle<T> = { disponible: boolean; items: T[] };

export type Filtros = {
  anios: number[];
  revistas: string[];
  indexaciones: string[];
  alcances: string[];
  cuartiles: string[];
  departamentos: string[];
};

export const POR_PAGINA = 25;

export const ORDEN_ARTICULOS = [
  { value: "reciente", label: "Año más reciente" },
  { value: "antiguo", label: "Año más antiguo" },
  { value: "titulo", label: "Título A-Z" },
  { value: "participaciones", label: "Más participaciones" },
] as const;

export const ORDEN_INVESTIGADORES = [
  { value: "nombre", label: "Nombre A-Z" },
  { value: "nombre_desc", label: "Nombre Z-A" },
  { value: "participaciones", label: "Más participaciones" },
  { value: "estudiante", label: "Más como estudiante" },
] as const;
