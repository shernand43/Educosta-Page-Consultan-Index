/**
 * ÚNICO lugar donde se declaran los nombres de vistas y columnas de la BD operativa.
 * Coinciden con sql/01_vistas_consulta.sql. La app verifica este mapeo contra information_schema en la
 * primera consulta y falla con un mensaje claro si falta alguna columna.
 */

export const SCHEMA = "consulta";

// ---- consulta.articulos -------------------------------------------------------------
export const ARTICULOS_VISTA = "articulos";
export const ARTICULOS = {
  ref: "ref", // código opaco (HMAC) para pedir la ficha; NO es un ID interno
  titulo: "titulo",
  anio: "anio",
  revista: "revista",
  autores: "autores", // texto con autores separados por ";"
  indexacion: "indexacion",
  alcance: "alcance",
  participaciones: "participaciones",
  mayorCuartil: "mayor_cuartil",
  idioma: "idioma",
  issn: "issn",
  doi: "doi",
} as const;
/** Texto normalizado (minúsculas, sin tildes) usado SOLO para buscar; nunca se devuelve. */
export const ARTICULOS_BUSQUEDA = "busqueda";

// ---- consulta.investigadores --------------------------------------------------------
export const INVESTIGADORES_VISTA = "investigadores";
export const INVESTIGADORES = {
  ref: "ref",
  nombre: "nombre",
  departamento: "departamento",
  participaciones: "participaciones",
  participacionesQ1: "participaciones_q1",
  comoEstudiante: "participaciones_estudiante",
} as const;
export const INVESTIGADORES_BUSQUEDA = "busqueda";
/** text[] con los cuartiles en que participó (filtro "Todo cuartil"); nunca se devuelve. */
export const INVESTIGADORES_CUARTILES = "cuartiles";

// ---- Vistas de detalle ----------------------------------------------------------------
export const ARTICULO_AUTORES = {
  vista: "articulo_autores",
  articuloRef: "articulo_ref",
  nombre: "nombre",
  cargo: "cargo",
  departamento: "departamento",
  esEstudiante: "es_estudiante",
} as const;

export const INVESTIGADOR_ARTICULOS = {
  vista: "investigador_articulos",
  investigadorRef: "investigador_ref",
  titulo: "titulo",
  anio: "anio",
  revista: "revista",
  cargo: "cargo",
} as const;

// ---- Guardas de censura ----------------------------------------------------------------
const IDENT = /^[a-z_][a-z0-9_]*$/;
const PROHIBIDO = /(^id$|^id_|_id$|cedula|identificacion|porcentaje)/i;

/** Valida que un identificador SQL sea seguro y no corresponda a un dato censurado. */
export function ident(nombre: string): string {
  if (!IDENT.test(nombre)) throw new Error(`Identificador SQL inválido: ${nombre}`);
  if (PROHIBIDO.test(nombre)) throw new Error(`Columna censurada, no se puede usar: ${nombre}`);
  return `"${nombre}"`;
}

export function vista(nombre: string): string {
  if (!IDENT.test(nombre)) throw new Error(`Nombre de vista inválido: ${nombre}`);
  return `"${SCHEMA}"."${nombre}"`;
}

export function quote<T extends Record<string, string>>(mapa: T): { [K in keyof T]: string } {
  return Object.fromEntries(Object.entries(mapa).map(([k, v]) => [k, ident(v)])) as {
    [K in keyof T]: string;
  };
}

const sinVista = <T extends { vista: string }>(m: T): string[] =>
  Object.entries(m)
    .filter(([k]) => k !== "vista")
    .map(([, v]) => v as string);

/** Columnas requeridas por vista (verificación contra information_schema). */
export const REQUERIDAS: Record<string, string[]> = {
  [ARTICULOS_VISTA]: [...Object.values(ARTICULOS), ARTICULOS_BUSQUEDA],
  [INVESTIGADORES_VISTA]: [...Object.values(INVESTIGADORES), INVESTIGADORES_BUSQUEDA, INVESTIGADORES_CUARTILES],
  [ARTICULO_AUTORES.vista]: sinVista(ARTICULO_AUTORES),
  [INVESTIGADOR_ARTICULOS.vista]: sinVista(INVESTIGADOR_ARTICULOS),
};

// Falla temprano si alguien agrega un ID/cédula/porcentaje al mapeo.
for (const cols of Object.values(REQUERIDAS)) cols.forEach((c) => ident(c));
