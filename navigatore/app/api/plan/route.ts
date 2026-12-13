import { plan } from "@/lib/motis";
import type { TravelMode } from "@/lib/types";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function coord(v: string | null): number | null {
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  return n;
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const fromLat = coord(q.get("fromLat"));
  const fromLon = coord(q.get("fromLon"));
  const toLat = coord(q.get("toLat"));
  const toLon = coord(q.get("toLon"));
  const mode = (q.get("mode") || "all") as TravelMode;
  if (
    fromLat === null ||
    fromLon === null ||
    toLat === null ||
    toLon === null ||
    Math.abs(fromLat) > 90 ||
    Math.abs(toLat) > 90 ||
    Math.abs(fromLon) > 180 ||
    Math.abs(toLon) > 180
  ) {
    return NextResponse.json({ error: "Coordinate non valide." }, { status: 400 });
  }
  if (!["all", "mixed", "transit", "walk", "drive"].includes(mode)) {
    return NextResponse.json({ error: "Modo non valido." }, { status: 400 });
  }
  try {
    const result = await plan({ lat: fromLat, lon: fromLon }, { lat: toLat, lon: toLon }, mode);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ itineraries: [], direct: [], error: "Percorso non disponibile." }, { status: 502 });
  }
}
