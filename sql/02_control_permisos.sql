-- BD de control (investigacion_cuc_control). La tabla reportes_consultores YA existe (no se recrea).
-- Columnas reales: nombre_declarado(150), correo_declarado(180), rol_declarado(80), tabla_o_seccion(80),
-- referencia_registro(150), descripcion_error, estado (default 'ABIERTO'), notas_revision, creado_en, actualizado_en.

-- Crear antes el rol: CREATE ROLE usuario_reportes LOGIN PASSWORD 'CAMBIAR';
GRANT INSERT ON reportes_consultores TO usuario_reportes;
GRANT USAGE ON SEQUENCE reportes_consultores_id_reporte_consultor_seq TO usuario_reportes;
-- Sin SELECT/UPDATE/DELETE: la web solo inserta (la API no usa RETURNING).
