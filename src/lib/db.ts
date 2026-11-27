import { Pool } from "pg";

declare global {
  // eslint-disable-next-line no-var
  var __educostaPools: { operativa?: Pool; control?: Pool } | undefined;
}

const pools = (globalThis.__educostaPools ??= {});

function crear(variable: string, max: number): Pool {
  const connectionString = process.env[variable];
  if (!connectionString) throw new Error(`Falta la variable de entorno ${variable}`);
  const pool = new Pool({
    connectionString,
    max,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 8_000,
    statement_timeout: 10_000,
  });
  pool.on("error", (e) => console.error(`[pg:${variable}]`, e.message));
  return pool;
}

/** BD operativa con rol app_publico (solo SELECT sobre consulta.*). */
export const getOperativa = (): Pool => (pools.operativa ??= crear("DATABASE_URL_OPERATIVA", 10));

/** BD de control: solo INSERT en reportes_consultores. */
export const getControl = (): Pool => (pools.control ??= crear("DATABASE_URL_CONTROL", 3));
