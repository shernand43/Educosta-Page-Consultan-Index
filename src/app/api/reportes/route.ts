import { NextResponse, type NextRequest } from "next/server";
import { getControl } from "@/lib/db";
import { excedeLimite } from "@/lib/limite";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const SECCIONES = ["ARTICULO", "INVESTIGADOR", "OTRO"] as const;
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function campo(body: Record<string, unknown>, k: string): string {
  const v = body[k];
  return typeof v === "string" ? v.trim() : "";
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    const json = await req.json();
    if (!json || typeof json !== "object" || Array.isArray(json)) throw new Error("formato");
    body = json as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  // Honeypot: los bots rellenan este campo oculto; respondemos "ok" sin guardar.
  if (campo(body, "sitio_web")) return NextResponse.json({ ok: true });

  const nombre = campo(body, "nombre");
  const correo = campo(body, "correo");
  const rol = campo(body, "rol");
  const seccion = campo(body, "entidad").toUpperCase();
  const referencia = campo(body, "referencia");
  const descripcion = campo(body, "descripcion");

  // Límites = columnas reales de reportes_consultores.
  const errores: Record<string, string> = {};
  if (!nombre) errores.nombre = "Escribe tu nombre completo.";
  else if (nombre.length > 150) errores.nombre = "Máximo 150 caracteres.";
  if (!correo) errores.correo = "Escribe tu correo de contacto.";
  else if (correo.length > 180 || !CORREO.test(correo)) errores.correo = "Correo no válido.";
  if (!rol) errores.rol = "Indica tu rol o dependencia.";
  else if (rol.length > 80) errores.rol = "Máximo 80 caracteres.";
  if (!(SECCIONES as readonly string[]).includes(seccion)) errores.entidad = "Selecciona el tipo de registro.";
  if (!referencia) errores.referencia = "Indica el registro o referencia consultada.";
  else if (referencia.length > 150) errores.referencia = "Máximo 150 caracteres.";
  if (descripcion.length < 10) errores.descripcion = "Describe el error con al menos 10 caracteres.";
  else if (descripcion.length > 5000) errores.descripcion = "Máximo 5000 caracteres.";

  if (Object.keys(errores).length) {
    return NextResponse.json({ error: "Revisa los campos marcados.", errores }, { status: 400 });
  }

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "desconocida";
  if (await excedeLimite(ip)) {
    return NextResponse.json(
      { error: "Has enviado varios reportes seguidos. Intenta de nuevo en unos minutos." },
      { status: 429 },
    );
  }

  try {
    // `estado` se omite: la BD aplica su valor por defecto ('ABIERTO').
    // Sin RETURNING: el rol de reportes solo necesita INSERT (no SELECT).
    await getControl().query(
      `INSERT INTO reportes_consultores
         (nombre_declarado, correo_declarado, rol_declarado, tabla_o_seccion,
          referencia_registro, descripcion_error)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [nombre, correo, rol, seccion, referencia, descripcion],
    );
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e) {
    console.error("[api/reportes]", e);
    return NextResponse.json(
      { error: "No pudimos guardar tu reporte. Tus datos siguen en el formulario; intenta de nuevo." },
      { status: 500 },
    );
  }
}
