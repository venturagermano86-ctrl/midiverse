import { geocode } from "@/lib/motis";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const text = (req.nextUrl.searchParams.get("q") || "").trim().slice(0, 120);
  if (text.length < 2) {
    return NextResponse.json({ hits: [] });
  }
  const lat = Number(req.nextUrl.searchParams.get("lat"));
  const lon = Number(req.nextUrl.searchParams.get("lon"));
  const bias =
    Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180
      ? { lat, lon }
      : undefined;
  try {
    const hits = await geocode(text, bias);
    return NextResponse.json({ hits });
  } catch {
    return NextResponse.json({ hits: [], error: "Ricerca non disponibile." }, { status: 502 });
  }
}
