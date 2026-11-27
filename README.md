# Educosta · Consulta de la Producción Científica

Next.js 15 (App Router) + TypeScript + Tailwind + PostgreSQL (Neon). Solo lectura sobre `consulta.*`; único INSERT: `reportes_consultores`.

## Puesta en marcha
1. En Neon crea los roles `app_publico` y `usuario_reportes` (con contraseña).
2. BD operativa: ejecuta `sql/01_vistas_consulta.sql` (extensiones `unaccent` y `pgcrypto`, esquema `consulta`, vistas censuradas, permisos).
3. BD de control: ejecuta `sql/02_control_permisos.sql` (la tabla `reportes_consultores` ya existe; solo se da INSERT).
4. `cp .env.example .env.local` y completa las URLs (usa el host *-pooler* de Neon). En Vercel añade las mismas variables, más `UPSTASH_REDIS_REST_URL/TOKEN` para el límite de reportes.
5. `npm install` → `npm run inspect` (comprueba columnas reales) → `npm run dev`. También `npm run typecheck` y `npm run build`.

## Cómo se enlaza lista → ficha sin exponer IDs
Las vistas calculan `ref` = HMAC-SHA256 truncado del ID con un secreto que vive en `consulta_priv` (app_publico no puede leerlo). El navegador solo ve `ref`; el ID nunca sale de la BD. **No regeneres ni borres `consulta_priv.secreto`** o los enlaces dejan de coincidir (las fichas se piden siempre al momento, así que no se rompe nada guardado).

## Supuestos a confirmar (marcados en el SQL)
- Participaciones = filas de `detalles_articulo_autor_cuc`; En Q1 = filas con `cuartil = 'Q1'`; Como estudiante = `estudiante = true`.
- `alcance` es `articulo.alcance_coautoria` tal cual (la UI traduce `INT`/`NAC` a "Internacional (INT)"/"Nacional (NAC)").
- La tabla real `reportes_consultores` usa `tabla_o_seccion` y `estado` ('ABIERTO' por defecto), no `entidad_consultada`/`estado_revision`/'PENDIENTE' del documento inicial. La API inserta con las columnas reales.

## Censura
`ident()` rechaza en tiempo de carga cualquier columna `id*`, `*_id`, `cedula`, `identificacion` o `porcentaje*`. Las consultas nombran columnas explícitamente, son parametrizadas y los identificadores SQL salen solo de constantes.

## CSV
Se genera en el navegador con las filas de la página visible (pestaña + filtros activos), separador `;` y BOM UTF-8 (abre bien en Excel en español); neutraliza fórmulas (`=`, `+`, `-`, `@`).

## Reportes
`POST /api/reportes`: valida campos, honeypot, límite 5/10 min por IP (Upstash Redis si está configurado; si no, memoria) e inserta en `reportes_consultores` dejando el `estado` por defecto de la BD ('ABIERTO').
