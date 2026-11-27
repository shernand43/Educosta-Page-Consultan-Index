import { getOperativa } from "./db";
import {
  ARTICULOS,
  ARTICULOS_BUSQUEDA,
  ARTICULOS_VISTA,
  ARTICULO_AUTORES,
  INVESTIGADORES,
  INVESTIGADORES_BUSQUEDA,
  INVESTIGADORES_CUARTILES,
  INVESTIGADORES_VISTA,
  INVESTIGADOR_ARTICULOS,
  REQUERIDAS,
  SCHEMA,
  ident,
  quote,
  vista,
} from "./columns";
import {
  POR_PAGINA,
  type Articulo,
  type ArticuloDeInvestigador,
  type AutorVinculado,
  type Detalle,
  type Filtros,
  type Investigador,
  type Pagina,
} from "./types";

// Todas las consultas: parametrizadas, columnas explícitas (sin SELECT *), solo lectura.

export class EsquemaError extends Error {}

const A = quote(ARTICULOS);
const I = quote(INVESTIGADORES);
const A_BUSQ = ident(ARTICULOS_BUSQUEDA);
const I_BUSQ = ident(INVESTIGADORES_BUSQUEDA);
const I_CUART = ident(INVESTIGADORES_CUARTILES);
const TA = vista(ARTICULOS_VISTA);
const TI = vista(INVESTIGADORES_VISTA);

function seleccion(mapa: Record<string, string>): string {
  return Object.entries(mapa)
    .map(([alias, col]) => `${col} AS "${alias}"`)
    .join(", ");
}

const SEL_ARTICULO = seleccion(A);
const SEL_INVESTIGADOR = seleccion(I);

/** Minúsculas y sin tildes, igual que consulta_priv.sin_tildes() en la BD. */
function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
}

function like(texto: string): string {
  return `%${normalizar(texto).replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
}

const num = (v: unknown): number => (v === null || v === undefined ? 0 : Number(v));
const numOrNull = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));
const str = (v: unknown): string | null => (v === null || v === undefined || v === "" ? null : String(v));

// ---------------------------------------------------------------------------
// Verificación del mapeo contra information_schema (una vez por proceso)
// ---------------------------------------------------------------------------
let verificado: Promise<void> | null = null;

export function asegurarEsquema(): Promise<void> {
  verificado ??= (async () => {
    const tablas = Object.keys(REQUERIDAS);
    const { rows } = await getOperativa().query<{ table_name: string; column_name: string }>(
      `SELECT table_name, column_name
         FROM information_schema.columns
        WHERE table_schema = $1 AND table_name = ANY($2::text[])`,
      [SCHEMA, tablas],
    );
    const existentes = new Map<string, Set<string>>();
    rows.forEach((r) => {
      if (!existentes.has(r.table_name)) existentes.set(r.table_name, new Set());
      existentes.get(r.table_name)!.add(r.column_name);
    });
    const faltantes: string[] = [];
    for (const [tabla, columnas] of Object.entries(REQUERIDAS)) {
      const have = existentes.get(tabla);
      if (!have) {
        faltantes.push(`${SCHEMA}.${tabla} (vista no visible para app_publico)`);
        continue;
      }
      columnas.filter((c) => !have.has(c)).forEach((c) => faltantes.push(`${SCHEMA}.${tabla}.${c}`));
    }
    if (faltantes.length) {
      throw new EsquemaError(
        `El mapeo de src/lib/columns.ts no coincide con la BD. Faltan: ${faltantes.join(", ")}`,
      );
    }
  })().catch((e) => {
    verificado = null; // reintentar en la próxima petición
    throw e;
  });
  return verificado;
}

// ---------------------------------------------------------------------------
// Artículos
// ---------------------------------------------------------------------------
export type ParamsArticulos = {
  q: string;
  anio: string;
  revista: string;
  indexacion: string;
  alcance: string;
  cuartil: string;
  orden: string;
  pagina: number;
};

// `ref` al final como desempate para que la paginación sea estable.
const ORDEN_ARTICULOS: Record<string, string> = {
  reciente: `${A.anio} DESC NULLS LAST, ${A.titulo} ASC, ${A.ref} ASC`,
  antiguo: `${A.anio} ASC NULLS LAST, ${A.titulo} ASC, ${A.ref} ASC`,
  titulo: `${A.titulo} ASC, ${A.anio} DESC NULLS LAST, ${A.ref} ASC`,
  participaciones: `${A.participaciones} DESC NULLS LAST, ${A.titulo} ASC, ${A.ref} ASC`,
};

function mapArticulo(r: Record<string, unknown>): Articulo {
  return {
    ref: String(r.ref ?? ""),
    titulo: String(r.titulo ?? ""),
    anio: numOrNull(r.anio),
    revista: str(r.revista),
    autores: str(r.autores),
    indexacion: str(r.indexacion),
    alcance: str(r.alcance),
    participaciones: num(r.participaciones),
    mayorCuartil: str(r.mayorCuartil),
    idioma: str(r.idioma),
    issn: str(r.issn),
    doi: str(r.doi),
  };
}

export async function listarArticulos(f: ParamsArticulos): Promise<Pagina<Articulo>> {
  await asegurarEsquema();
  const params: unknown[] = [];
  const where: string[] = [];
  const add = (v: unknown) => {
    params.push(v);
    return `$${params.length}`;
  };

  if (f.q) where.push(`${A_BUSQ} LIKE ${add(like(f.q))}`);
  if (f.anio) where.push(`${A.anio} = ${add(f.anio)}`);
  if (f.revista) where.push(`${A.revista} = ${add(f.revista)}`);
  if (f.indexacion) where.push(`${A.indexacion} = ${add(f.indexacion)}`);
  if (f.alcance) where.push(`${A.alcance} = ${add(f.alcance)}`);
  if (f.cuartil) where.push(`${A.mayorCuartil} = ${add(f.cuartil)}`);

  const clausula = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const orden = ORDEN_ARTICULOS[f.orden] ?? ORDEN_ARTICULOS.reciente;
  const offset = (f.pagina - 1) * POR_PAGINA;
  const pool = getOperativa();

  const [filas, conteo] = await Promise.all([
    pool.query(
      `SELECT ${SEL_ARTICULO} FROM ${TA} ${clausula} ORDER BY ${orden}
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, POR_PAGINA, offset],
    ),
    pool.query(`SELECT COUNT(*) AS total FROM ${TA} ${clausula}`, params),
  ]);

  return {
    items: filas.rows.map(mapArticulo),
    total: num(conteo.rows[0]?.total),
    pagina: f.pagina,
    porPagina: POR_PAGINA,
  };
}

// ---------------------------------------------------------------------------
// Investigadores
// ---------------------------------------------------------------------------
export type ParamsInvestigadores = {
  q: string;
  departamento: string;
  cuartil: string;
  orden: string;
  pagina: number;
};

const ORDEN_INVESTIGADORES: Record<string, string> = {
  nombre: `${I.nombre} ASC, ${I.departamento} ASC, ${I.ref} ASC`,
  nombre_desc: `${I.nombre} DESC, ${I.departamento} ASC, ${I.ref} ASC`,
  participaciones: `${I.participaciones} DESC NULLS LAST, ${I.nombre} ASC, ${I.ref} ASC`,
  estudiante: `${I.comoEstudiante} DESC NULLS LAST, ${I.nombre} ASC, ${I.ref} ASC`,
};

function mapInvestigador(r: Record<string, unknown>): Investigador {
  return {
    ref: String(r.ref ?? ""),
    nombre: String(r.nombre ?? ""),
    departamento: str(r.departamento),
    participaciones: num(r.participaciones),
    participacionesQ1: num(r.participacionesQ1),
    comoEstudiante: num(r.comoEstudiante),
  };
}

export async function listarInvestigadores(f: ParamsInvestigadores): Promise<Pagina<Investigador>> {
  await asegurarEsquema();
  const params: unknown[] = [];
  const where: string[] = [];
  const add = (v: unknown) => {
    params.push(v);
    return `$${params.length}`;
  };

  if (f.q) where.push(`${I_BUSQ} LIKE ${add(like(f.q))}`);
  if (f.departamento) where.push(`${I.departamento} = ${add(f.departamento)}`);
  if (f.cuartil) where.push(`${add(f.cuartil)}::text = ANY(${I_CUART})`);

  const clausula = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const orden = ORDEN_INVESTIGADORES[f.orden] ?? ORDEN_INVESTIGADORES.nombre;
  const offset = (f.pagina - 1) * POR_PAGINA;
  const pool = getOperativa();

  const [filas, conteo] = await Promise.all([
    pool.query(
      `SELECT ${SEL_INVESTIGADOR} FROM ${TI} ${clausula} ORDER BY ${orden}
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, POR_PAGINA, offset],
    ),
    pool.query(`SELECT COUNT(*) AS total FROM ${TI} ${clausula}`, params),
  ]);

  return {
    items: filas.rows.map(mapInvestigador),
    total: num(conteo.rows[0]?.total),
    pagina: f.pagina,
    porPagina: POR_PAGINA,
  };
}

// ---------------------------------------------------------------------------
// Opciones de filtros (cache en memoria 10 min)
// ---------------------------------------------------------------------------
let cacheFiltros: { en: number; datos: Filtros } | null = null;

async function distintos(tabla: string, columna: string, desc = false): Promise<unknown[]> {
  const { rows } = await getOperativa().query(
    `SELECT DISTINCT ${columna} AS valor FROM ${tabla}
      WHERE ${columna} IS NOT NULL ORDER BY ${columna} ${desc ? "DESC" : "ASC"}`,
  );
  return rows.map((r) => r.valor);
}

export async function obtenerFiltros(): Promise<Filtros> {
  if (cacheFiltros && Date.now() - cacheFiltros.en < 10 * 60_000) return cacheFiltros.datos;
  await asegurarEsquema();
  const [anios, revistas, indexaciones, alcances, departamentos] = await Promise.all([
    distintos(TA, A.anio, true),
    distintos(TA, A.revista),
    distintos(TA, A.indexacion),
    distintos(TA, A.alcance),
    distintos(TI, I.departamento),
  ]);
  const datos: Filtros = {
    anios: anios.map(Number),
    revistas: revistas.map(String),
    indexaciones: indexaciones.map(String),
    alcances: alcances.map(String),
    cuartiles: ["Q1", "Q2", "Q3", "Q4"],
    departamentos: departamentos.map(String),
  };
  cacheFiltros = { en: Date.now(), datos };
  return datos;
}

// ---------------------------------------------------------------------------
// Detalles, por `ref` opaco (las vistas no exponen IDs)
// ---------------------------------------------------------------------------
export async function autoresDeArticulo(ref: string): Promise<Detalle<AutorVinculado>> {
  await asegurarEsquema();
  const T = ARTICULO_AUTORES;
  const { rows } = await getOperativa().query(
    `SELECT ${ident(T.nombre)} AS "nombre", ${ident(T.cargo)} AS "cargo",
            ${ident(T.departamento)} AS "departamento", ${ident(T.esEstudiante)} AS "esEstudiante"
       FROM ${vista(T.vista)}
      WHERE ${ident(T.articuloRef)} = $1
      ORDER BY ${ident(T.nombre)} ASC
      LIMIT 200`,
    [ref],
  );
  return {
    disponible: true,
    items: rows.map(
      (r): AutorVinculado => ({
        nombre: String(r.nombre ?? ""),
        cargo: str(r.cargo),
        departamento: str(r.departamento),
        esEstudiante: r.esEstudiante === null || r.esEstudiante === undefined ? null : Boolean(r.esEstudiante),
      }),
    ),
  };
}

export async function articulosDeInvestigador(ref: string): Promise<Detalle<ArticuloDeInvestigador>> {
  await asegurarEsquema();
  const T = INVESTIGADOR_ARTICULOS;
  const { rows } = await getOperativa().query(
    `SELECT ${ident(T.titulo)} AS "titulo", ${ident(T.anio)} AS "anio",
            ${ident(T.revista)} AS "revista", ${ident(T.cargo)} AS "cargo"
       FROM ${vista(T.vista)}
      WHERE ${ident(T.investigadorRef)} = $1
      ORDER BY ${ident(T.anio)} DESC NULLS LAST, ${ident(T.titulo)} ASC
      LIMIT 300`,
    [ref],
  );
  return {
    disponible: true,
    items: rows.map(
      (r): ArticuloDeInvestigador => ({
        titulo: String(r.titulo ?? ""),
        anio: numOrNull(r.anio),
        revista: str(r.revista),
        cargo: str(r.cargo),
      }),
    ),
  };
}
