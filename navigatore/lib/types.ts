export type TravelMode = "all" | "mixed" | "transit" | "walk" | "drive";

export type RentalKind = "bike" | "scooter" | "moped" | "car";

export type PricePart = { label: string; euro: number };

export type Price = {
  total: number;
  parts: PricePart[];
  label: string;
  note: string;
};

export type LatLng = { lat: number; lon: number };

export type Direction =
  | "DEPART"
  | "HARD_LEFT"
  | "LEFT"
  | "SLIGHTLY_LEFT"
  | "CONTINUE"
  | "SLIGHTLY_RIGHT"
  | "RIGHT"
  | "HARD_RIGHT"
  | "CIRCLE_CLOCKWISE"
  | "CIRCLE_COUNTERCLOCKWISE"
  | "STAIRS"
  | "ELEVATOR"
  | "UTURN_LEFT"
  | "UTURN_RIGHT";

export type EncodedPolyline = {
  points: string;
  precision: number;
  length: number;
};

export type Place = {
  name: string;
  lat: number;
  lon: number;
  stopId?: string;
  arrival?: string;
  departure?: string;
};

export type StepInstruction = {
  relativeDirection: Direction;
  distance: number;
  streetName: string;
  polyline?: EncodedPolyline;
};

export type Leg = {
  mode: string;
  from: Place;
  to: Place;
  duration: number;
  startTime: string;
  endTime: string;
  distance?: number;
  headsign?: string | null;
  routeShortName?: string | null;
  displayName?: string | null;
  routeColor?: string | null;
  intermediateStops?: Place[] | null;
  legGeometry?: EncodedPolyline;
  steps?: StepInstruction[] | null;
  rental?: {
    formFactor?: string | null;
    systemName?: string | null;
    fromStationName?: string | null;
    toStationName?: string | null;
    rentalUriIOS?: string | null;
  } | null;
};

export type Itinerary = {
  duration: number;
  startTime: string;
  endTime: string;
  transfers: number;
  legs: Leg[];
  price?: Price;
  badge?: "best" | "cheap" | "fast";
  tag?: string;
};

export type PlanResponse = {
  itineraries: Itinerary[];
  direct: Itinerary[];
  error?: string;
};

export type GeocodeHit = {
  name: string;
  lat: number;
  lon: number;
  type?: string;
  id?: string;
  area?: string;
};

export const TRANSIT_MODES = new Set([
  "BUS",
  "COACH",
  "TRAM",
  "SUBWAY",
  "METRO",
  "SUBURBAN",
  "FERRY",
  "AIRPLANE",
  "HIGHSPEED_RAIL",
  "LONG_DISTANCE",
  "NIGHT_RAIL",
  "REGIONAL_RAIL",
  "REGIONAL_FAST_RAIL",
  "CABLE_CAR",
  "FUNICULAR",
  "AERIAL_LIFT",
  "TROLLEYBUS",
  "MONORAIL",
  "RAIL",
  "TRANSIT",
]);

export const ALL_TRANSIT = "TRANSIT";

export function isTransit(mode: string): boolean {
  return TRANSIT_MODES.has(mode.toUpperCase());
}

export function isWalk(mode: string): boolean {
  const m = mode.toUpperCase();
  return m === "WALK" || m === "FOOT";
}

export function isRental(leg: { mode: string; rental?: unknown }): boolean {
  const m = leg.mode.toUpperCase();
  return m === "RENTAL" || m === "BIKE" || Boolean(leg.rental);
}

export function rentalKind(leg: { mode: string; rental?: { formFactor?: string | null } | null }): RentalKind {
  const f = (leg.rental?.formFactor || "").toUpperCase();
  if (f.includes("CAR") || f.includes("AUTO")) return "car";
  if (f.includes("SCOOTER")) return "scooter";
  if (f.includes("MOPED")) return "moped";
  if (leg.mode.toUpperCase() === "BIKE") return "bike";
  return "bike";
}
