import { NextResponse } from "next/server";
import { obtenerFiltros } from "@/lib/queries";
import { errorApi } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await obtenerFiltros(), {
      headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1200" },
    });
  } catch (e) {
    return errorApi(e);
  }
}
