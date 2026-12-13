import { osrmRoute } from "./osrm";
import type { EncodedPolyline, GeocodeHit, Itinerary, Leg, PlanResponse, TravelMode } from "./types";
import { isWalk } from "./types";

const BASE = "https://api.transitous.org/api";
const UA = "NavigatorePiedi/1.0 (personal navigator)";

async function motis(path: string): Promise<unknown> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "User-Agent": UA, Accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Transitous ${res.status}`);
  }
  return res.json();
}

export async function geocode(text: string, bias?: { lat: number; lon: number }): Promise<GeocodeHit[]> {
  const q = new URLSearchParams({
    text,
    language: "it",
    numResults: "8",
  });
  if (bias) {
    q.set("place", `${bias.lat},${bias.lon}`);
    q.set("placeBias", "1.4");
  }
  const rows = (await motis(`/v1/geocode?${q}`)) as Array<{
    name?: string;
    lat?: number;
    lon?: number;
    type?: string;
    id?: string;
    areas?: Array<{ name?: string; default?: boolean }>;
  }>;
  return (rows || []).map((r) => ({
    name: r.name || "",
    lat: Number(r.lat),
    lon: Number(r.lon),
    type: r.type,
    id: r.id,
    area: r.areas?.find((a) => a.default)?.name || r.areas?.[0]?.name,
  })).filter((h) => Number.isFinite(h.lat) && Number.isFinite(h.lon) && h.name);
}

function encodeLine(coords: [number, number][]): EncodedPolyline {
  let plat = 0;
  let plon = 0;
  let out = "";
  const factor = 1e6;
  for (const [lon, lat] of coords) {
    const ilat = Math.round(lat * factor);
    const ilon = Math.round(lon * factor);
    out += enc(ilat - plat) + enc(ilon - plon);
    plat = ilat;
    plon = ilon;
  }
  return { points: out, precision: 6, length: coords.length };
}

function enc(v: number): string {
  let n = v < 0 ? ~(v << 1) : v << 1;
  let s = "";
  while (n >= 32) {
    s += String.fromCharCode((32 | (n & 31)) + 63);
    n >>= 5;
  }
  s += String.fromCharCode(n + 63);
  return s;
}

async function enrichWalk(leg: Leg, profile: "walk" | "drive"): Promise<Leg> {
  const osrm = await osrmRoute(
    { lat: leg.from.lat, lon: leg.from.lon },
    { lat: leg.to.lat, lon: leg.to.lon },
    profile,
  );
  if (!osrm) return leg;
  const turns = osrm.steps.filter((s) => s.relativeDirection !== "CONTINUE").length;
  const motisTurns = (leg.steps || []).filter((s) => s.relativeDirection !== "CONTINUE").length;
  if (turns === 0 && motisTurns === 0) return { ...leg, distance: osrm.distance, duration: osrm.duration };
  return {
    ...leg,
    distance: osrm.distance,
    duration: osrm.duration,
    steps: osrm.steps,
    legGeometry: encodeLine(osrm.coords),
  };
}

export async function plan(
  from: { lat: number; lon: number },
  to: { lat: number; lon: number },
  mode: TravelMode,
): Promise<PlanResponse> {
  if (mode === "walk" || mode === "drive") {
    const osrm = await osrmRoute(from, to, mode);
    if (!osrm) return { itineraries: [], direct: [], error: "Nessun percorso trovato." };
    const streetMode = mode === "drive" ? "CAR" : "WALK";
    const it: Itinerary = {
      duration: osrm.duration,
      startTime: new Date().toISOString(),
      endTime: new Date(Date.now() + osrm.duration * 1000).toISOString(),
      transfers: 0,
      legs: [
        {
          mode: streetMode,
          from: { name: "START", lat: from.lat, lon: from.lon },
          to: { name: "END", lat: to.lat, lon: to.lon },
          duration: osrm.duration,
          startTime: new Date().toISOString(),
          endTime: new Date(Date.now() + osrm.duration * 1000).toISOString(),
          distance: osrm.distance,
          steps: osrm.steps,
          legGeometry: encodeLine(osrm.coords),
        },
      ],
    };
    return { itineraries: [it], direct: [it] };
  }

  const q = new URLSearchParams({
    fromPlace: `${from.lat},${from.lon}`,
    toPlace: `${to.lat},${to.lon}`,
    detailedLegs: "true",
    detailedTransfers: "true",
    pedestrianProfile: "FOOT",
    directModes: "WALK",
    transitModes: "TRANSIT",
    numItineraries: "5",
    maxItineraries: "8",
    maxTransfers: "4",
  });
  const data = (await motis(`/v6/plan?${q}`)) as {
    itineraries?: Itinerary[];
    direct?: Itinerary[];
  };
  const itineraries = await Promise.all(
    (data.itineraries || []).slice(0, 6).map(async (it) => ({
      ...it,
      legs: await Promise.all(
        (it.legs || []).map((leg) => (isWalk(leg.mode) ? enrichWalk(leg, "walk") : Promise.resolve(leg))),
      ),
    })),
  );
  const direct = await Promise.all(
    (data.direct || []).slice(0, 1).map(async (it) => ({
      ...it,
      legs: await Promise.all(
        (it.legs || []).map((leg) => (isWalk(leg.mode) ? enrichWalk(leg, "walk") : Promise.resolve(leg))),
      ),
    })),
  );
  return { itineraries, direct };
}
