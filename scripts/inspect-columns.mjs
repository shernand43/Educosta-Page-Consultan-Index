// Lista las columnas REALES de las vistas/tablas, para ajustar src/lib/columns.ts.
// Uso:  npm run inspect      (lee .env.local)
import pg from "pg";

async function volcar(variable, esquema, tablas) {
  const cs = process.env[variable];
  if (!cs) return console.log(`(sin ${variable}, se omite)`);
  const pool = new pg.Pool({ connectionString: cs, max: 1 });
  try {
    const { rows } = await pool.query(
      `SELECT table_schema, table_name, column_name, data_type
         FROM information_schema.columns
        WHERE table_schema = $1 AND ($2::text[] IS NULL OR table_name = ANY($2::text[]))
        ORDER BY table_name, ordinal_position`,
      [esquema, tablas],
    );
    console.log(`\n== ${variable} · esquema ${esquema} ==`);
    if (!rows.length) console.log("(sin columnas visibles: revisa GRANT USAGE/SELECT)");
    let actual = "";
    for (const r of rows) {
      if (r.table_name !== actual) console.log(`\n${r.table_schema}.${(actual = r.table_name)}`);
      const alerta = /(^id$|^id_|_id$|cedula|porcentaje)/i.test(r.column_name) ? "   ⚠️ CENSURADA: no usar" : "";
      console.log(`  - ${r.column_name} (${r.data_type})${alerta}`);
    }
  } finally {
    await pool.end();
  }
}

await volcar("DATABASE_URL_OPERATIVA", "consulta", null);
await volcar("DATABASE_URL_CONTROL", "public", ["reportes_consultores"]);
