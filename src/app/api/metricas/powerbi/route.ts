import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";

/** URL del archivo en SharePoint (variable de entorno del servidor). Solo se acepta https. */
function urlConfigurada(): string | null {
  const raw = process.env.POWERBI_DESCARGA_URL?.trim();
  if (!raw) return null;
  try {
    const u = new URL(raw);
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const destino = urlConfigurada();

  // ?estado → la interfaz pregunta si el archivo está disponible (no revela la URL).
    if (req.nextUrl.searchParams.get("estado") === "1") {
    return NextResponse.json({ disponible: destino !== null }, { headers: { "Cache-Control": "no-store" } });
  }

  if (!destino) {
    return NextResponse.json({ error: "El archivo de Power BI aún no está disponible." }, { status: 404 });
  }
  return NextResponse.redirect(destino, 302);
}