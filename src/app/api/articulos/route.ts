import { NextResponse, type NextRequest } from "next/server";
import { listarArticulos } from "@/lib/queries";
import { cuartil, entero, errorApi, pagina, SIN_CACHE, texto } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  try {
    const datos = await listarArticulos({
      q: texto(sp, "q", 120),
      anio: entero(sp, "anio"),
      revista: texto(sp, "revista", 300),
      indexacion: texto(sp, "indexacion", 60),
      alcance: texto(sp, "alcance", 60),
      cuartil: cuartil(sp),
      orden: texto(sp, "orden", 20),
      pagina: pagina(sp),
    });
    return NextResponse.json(datos, { headers: SIN_CACHE });
  } catch (e) {
    return errorApi(e);
  }
}
