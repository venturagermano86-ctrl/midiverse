import type { Direction, StepInstruction } from "./types";

const UA = "NavigatorePiedi/1.0 (personal navigator)";

const PROFILE: Record<"walk" | "drive", string> = {
  walk: "https://routing.openstreetmap.de/routed-foot/route/v1/foot/",
  drive: "https://routing.openstreetmap.de/routed-car/route/v1/driving/",
};

type OsrmManeuver = {
  type?: string;
  modifier?: string;
  location?: [number, number];
};

type OsrmStep = {
  name?: string;
  distance?: number;
  duration?: number;
  maneuver?: OsrmManeuver;
  geometry?: { coordinates?: [number, number][] };
};

export async function osrmRoute(
  from: { lat: number; lon: number },
  to: { lat: number; lon: number },
  profile: "walk" | "drive",
): Promise<{
  distance: number;
  duration: number;
  coords: [number, number][];
  steps: StepInstruction[];
} | null> {
  const path = `${from.lon},${from.lat};${to.lon},${to.lat}`;
  const url = `${PROFILE[profile]}${path}?overview=full&geometries=geojson&steps=true`;
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    code?: string;
    routes?: Array<{
      distance: number;
      duration: number;
      geometry?: { coordinates?: [number, number][] };
      legs?: Array<{ steps?: OsrmStep[] }>;
    }>;
  };
  if (data.code !== "Ok" || !data.routes?.[0]) return null;
  const route = data.routes[0];
  const coords = route.geometry?.coordinates || [];
  const raw = route.legs?.[0]?.steps || [];
  const steps: StepInstruction[] = raw.map((s) => ({
    relativeDirection: osrmDirection(s.maneuver),
    distance: s.distance || 0,
    streetName: s.name || "",
    polyline: encodeCoords(s.geometry?.coordinates || []),
  }));
  return { distance: route.distance, duration: route.duration, coords, steps };
}

function osrmDirection(m?: OsrmManeuver): Direction {
  const type = (m?.type || "").toLowerCase();
  const mod = (m?.modifier || "").toLowerCase();
  if (type === "depart") return "DEPART";
  if (type === "arrive") return "CONTINUE";
  if (type.includes("roundabout")) {
    return type.includes("counter") ? "CIRCLE_COUNTERCLOCKWISE" : "CIRCLE_CLOCKWISE";
  }
  if (mod.includes("uturn") || type.includes("uturn")) return "UTURN_LEFT";
  if (mod === "sharp left") return "HARD_LEFT";
  if (mod === "sharp right") return "HARD_RIGHT";
  if (mod === "slight left") return "SLIGHTLY_LEFT";
  if (mod === "slight right") return "SLIGHTLY_RIGHT";
  if (mod === "left") return "LEFT";
  if (mod === "right") return "RIGHT";
  if (type === "end of road" && mod === "left") return "LEFT";
  if (type === "end of road" && mod === "right") return "RIGHT";
  return "CONTINUE";
}

function encodeCoords(coords: [number, number][]): { points: string; precision: number; length: number } {
  let plat = 0;
  let plon = 0;
  let out = "";
  const factor = 1e6;
  for (const [lon, lat] of coords) {
    const ilat = Math.round(lat * factor);
    const ilon = Math.round(lon * factor);
    out += encodeSigned(ilat - plat) + encodeSigned(ilon - plon);
    plat = ilat;
    plon = ilon;
  }
  return { points: out, precision: 6, length: coords.length };
}

function encodeSigned(v: number): string {
  let n = v < 0 ? ~(v << 1) : v << 1;
  let s = "";
  while (n >= 32) {
    s += String.fromCharCode((32 | (n & 31)) + 63);
    n >>= 5;
  }
  s += String.fromCharCode(n + 63);
  return s;
}
