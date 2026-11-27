import { NextResponse, type NextRequest } from "next/server";
import { articulosDeInvestigador } from "@/lib/queries";
import { errorApi, refValida, SIN_CACHE } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const ref = refValida(req.nextUrl.searchParams);
  if (!ref) return NextResponse.json({ error: "Referencia no válida." }, { status: 400 });
  try {
    return NextResponse.json(await articulosDeInvestigador(ref), { headers: SIN_CACHE });
  } catch (e) {
    return errorApi(e);
  }
}
