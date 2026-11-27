-- =====================================================================================
-- BD operativa (Educosta_Article_DB_2). Ejecutar como propietario (neondb_owner).
-- Crea el esquema `consulta` con vistas CENSURADAS y da SELECT solo a app_publico.
--
-- Censura: ninguna vista expone id_*, cedula, porcentaje_aritmetico ni porcentaje_productividad.
-- Para enlazar lista -> ficha se usa `ref`: un código opaco e irreversible (HMAC-SHA256 del ID con un
-- secreto guardado en consulta_priv, al que app_publico NO tiene acceso). El ID nunca sale de la BD.
-- Las vistas se ejecutan con los privilegios de su dueño, por eso app_publico no necesita leer public.*.
--
-- Supuestos a confirmar (marcados con [SUPUESTO]):
--   * participaciones      = filas de detalles_articulo_autor_cuc (investigador CUC por artículo)
--   * participaciones_q1   = filas con detalles_articulo_autor_cuc.cuartil = 'Q1'
--   * como estudiante      = filas con estudiante = true
-- =====================================================================================

CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE SCHEMA IF NOT EXISTS consulta;
CREATE SCHEMA IF NOT EXISTS consulta_priv;
REVOKE ALL ON SCHEMA consulta_priv FROM PUBLIC;

-- ---- Secreto para generar `ref` (se crea una sola vez; NO lo cambies o se invalidan los enlaces) ----
CREATE TABLE IF NOT EXISTS consulta_priv.secreto (
    id    boolean PRIMARY KEY DEFAULT true CHECK (id),
    valor bytea NOT NULL
);
INSERT INTO consulta_priv.secreto (valor) VALUES (gen_random_bytes(32)) ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION consulta_priv.ref(tipo text, id_registro integer)
RETURNS text LANGUAGE sql STABLE AS $$
    SELECT left(encode(public.hmac(tipo || ':' || id_registro::text,
                                   (SELECT valor FROM consulta_priv.secreto), 'sha256'), 'hex'), 24)
$$;

-- minúsculas + sin tildes (la app normaliza igual el texto buscado)
CREATE OR REPLACE FUNCTION consulta_priv.sin_tildes(texto text)
RETURNS text LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
    SELECT lower(public.unaccent('public.unaccent'::regdictionary, coalesce(texto, '')))
$$;

-- ---- consulta.articulos ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW consulta.articulos AS
SELECT
    consulta_priv.ref('art', a.id_art)                         AS ref,
    a.nombre_articulo                                          AS titulo,
    a."año"                                                    AS anio,
    r.nombre_revista                                           AS revista,
    a.autores                                                  AS autores,
    a.indexiacion                                              AS indexacion,
    a.alcance_coautoria                                        AS alcance,
    COALESCE(p.n, 0)::int                                      AS participaciones,
    a.mayor_cuartil                                            AS mayor_cuartil,
    a.idioma                                                   AS idioma,
    r.issn                                                     AS issn,
    a.doi                                                      AS doi,
    consulta_priv.sin_tildes(concat_ws(' ', a.nombre_articulo, a.autores, r.nombre_revista)) AS busqueda
FROM public.articulo a
LEFT JOIN public.revistas r ON r.id_revistas = a.id_revistas
LEFT JOIN (
    SELECT id_art, count(*) AS n
      FROM public.detalles_articulo_autor_cuc
     GROUP BY id_art
) p ON p.id_art = a.id_art;

-- ---- consulta.investigadores ------------------------------------------------------------------------
CREATE OR REPLACE VIEW consulta.investigadores AS
SELECT
    consulta_priv.ref('inv', i.id_investigador_cuc)            AS ref,
    i.nombre_investigador                                      AS nombre,
    dep.nombre_departamento                                    AS departamento,
    COALESCE(s.total, 0)::int                                  AS participaciones,
    COALESCE(s.q1, 0)::int                                     AS participaciones_q1,       -- [SUPUESTO]
    COALESCE(s.estudiante, 0)::int                             AS participaciones_estudiante,
    COALESCE(s.cuartiles, ARRAY[]::text[])                     AS cuartiles,                -- para el filtro "Todo cuartil"
    consulta_priv.sin_tildes(i.nombre_investigador)            AS busqueda
FROM public.investigador_cuc i
LEFT JOIN public.departamento dep ON dep.id_departamento = i.id_departamento
LEFT JOIN (
    SELECT d.id_investigador_cuc,
           count(*)                                                        AS total,
           count(*) FILTER (WHERE upper(btrim(d.cuartil)) = 'Q1')          AS q1,
           count(*) FILTER (WHERE d.estudiante IS TRUE)                    AS estudiante,
           array_agg(DISTINCT upper(btrim(d.cuartil)))
               FILTER (WHERE NULLIF(btrim(d.cuartil), '') IS NOT NULL)     AS cuartiles
      FROM public.detalles_articulo_autor_cuc d
     GROUP BY d.id_investigador_cuc
) s ON s.id_investigador_cuc = i.id_investigador_cuc;

-- ---- consulta.articulo_autores (ficha del artículo) --------------------------------------------------
CREATE OR REPLACE VIEW consulta.articulo_autores AS
SELECT
    consulta_priv.ref('art', d.id_art)                         AS articulo_ref,
    i.nombre_investigador                                      AS nombre,
    d.cargo                                                    AS cargo,
    COALESCE(dd.nombre_departamento, di.nombre_departamento)   AS departamento,
    COALESCE(d.estudiante, false)                              AS es_estudiante
FROM public.detalles_articulo_autor_cuc d
JOIN public.investigador_cuc i       ON i.id_investigador_cuc = d.id_investigador_cuc
LEFT JOIN public.departamento dd     ON dd.id_departamento = d.id_departamento
LEFT JOIN public.departamento di     ON di.id_departamento = i.id_departamento;

-- ---- consulta.investigador_articulos (ficha del investigador) ----------------------------------------
CREATE OR REPLACE VIEW consulta.investigador_articulos AS
SELECT
    consulta_priv.ref('inv', d.id_investigador_cuc)            AS investigador_ref,
    a.nombre_articulo                                          AS titulo,
    a."año"                                                    AS anio,
    r.nombre_revista                                           AS revista,
    d.cargo                                                    AS cargo
FROM public.detalles_articulo_autor_cuc d
JOIN public.articulo a               ON a.id_art = d.id_art
LEFT JOIN public.revistas r          ON r.id_revistas = a.id_revistas;

-- ---- Rol de la web: crear primero en Neon (consola o CREATE ROLE ... LOGIN PASSWORD '...') ----------
-- CREATE ROLE app_publico LOGIN PASSWORD 'CAMBIAR';
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM app_publico;
GRANT USAGE ON SCHEMA consulta TO app_publico;
GRANT SELECT ON consulta.articulos, consulta.investigadores,
                consulta.articulo_autores, consulta.investigador_articulos TO app_publico;
