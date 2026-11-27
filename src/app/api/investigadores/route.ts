import { NextResponse, type NextRequest } from "next/server";
import { listarInvestigadores } from "@/lib/queries";
import { cuartil, errorApi, pagina, SIN_CACHE, texto } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  try {
    const datos = await listarInvestigadores({
      q: texto(sp, "q", 120),
      departamento: texto(sp, "departamento", 300),
      cuartil: cuartil(sp),
      orden: texto(sp, "orden", 20),
      pagina: pagina(sp),
    });
    return NextResponse.json(datos, { headers: SIN_CACHE });
  } catch (e) {
    return errorApi(e);
  }
}
