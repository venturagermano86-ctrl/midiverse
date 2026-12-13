import { priceItinerary } from "./cost";
import type { Itinerary, Leg, RentalKind } from "./types";
import { isWalk } from "./types";

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

const FACTOR: Record<RentalKind, number> = { scooter: 0.28, moped: 0.32, bike: 0.36, car: 0.18 };
const FORM: Record<RentalKind, string> = {
  scooter: "SCOOTER_STANDING",
  moped: "MOPED",
  bike: "BICYCLE",
  car: "CAR",
};
const NAME: Record<RentalKind, string> = {
  scooter: "Monopattino in sharing",
  moped: "Scooter in sharing",
  bike: "Bici in sharing",
  car: "Auto in sharing",
};

function asRental(leg: Leg, kind: RentalKind): Leg {
  const duration = Math.max(45, Math.round(leg.duration * FACTOR[kind]));
  return {
    ...leg,
    mode: "RENTAL",
    duration,
    rental: { formFactor: FORM[kind], systemName: NAME[kind] },
  };
}

function retimed(it: Itinerary): Itinerary {
  const duration = it.legs.reduce((s, l) => s + (l.duration || 0), 0);
  const start = new Date(it.startTime).getTime() || Date.now();
  return {
    ...it,
    duration,
    endTime: new Date(start + duration * 1000).toISOString(),
  };
}

function withPrice(it: Itinerary, tag: string): Itinerary {
  const priced = retimed(it);
  return { ...priced, tag, price: priceItinerary(priced) };
}

function swapWalks(it: Itinerary, kind: RentalKind, minWalkSec: number): Itinerary | null {
  const next = clone(it);
  let changed = false;
  next.legs = next.legs.map((leg) => {
    if (!isWalk(leg.mode) || (leg.duration || 0) < minWalkSec) return leg;
    changed = true;
    return asRental(leg, kind);
  });
  if (!changed) return null;
  return next;
}

function onlyRental(it: Itinerary, kind: RentalKind): Itinerary | null {
  const walks = it.legs.filter((l) => isWalk(l.mode));
  if (it.legs.length === 1 && isWalk(it.legs[0].mode)) {
    return { ...clone(it), legs: [asRental(it.legs[0], kind)] };
  }
  if (!walks.length) return null;
  const merged: Leg = asRental(
    {
      ...walks[0],
      to: it.legs[it.legs.length - 1].to,
      duration: it.legs.reduce((s, l) => s + (isWalk(l.mode) ? l.duration : l.duration * 0.5), 0),
      distance: it.legs.reduce((s, l) => s + (l.distance || 0), 0),
    },
    kind,
  );
  const direct: Itinerary = {
    ...it,
    transfers: 0,
    legs: [merged],
  };
  return direct;
}

export function expandOptions(base: Itinerary[], includeRentals: boolean): Itinerary[] {
  const out: Itinerary[] = [];
  const seen = new Set<string>();
  const push = (it: Itinerary | null, tag: string) => {
    if (!it?.legs?.length) return;
    const priced = withPrice(it, tag);
    const key = priced.legs.map((l) => `${l.mode}-${rentalKindKey(l)}-${l.from.name}-${l.to.name}`).join("|") + priced.price?.total;
    if (seen.has(key)) return;
    seen.add(key);
    out.push(priced);
  };

  for (const it of base) {
    push(clone(it), tagMezzi(it));
    if (!includeRentals) continue;
    push(swapWalks(it, "bike", 240), "bici+mezzi");
    push(swapWalks(it, "scooter", 180), "mono+mezzi");
    push(swapWalks(it, "moped", 200), "scooter+mezzi");
    push(swapWalks(it, "car", 420), "auto sharing+mezzi");
    const bikeOnly = onlyRental(it, "bike");
    const scootOnly = onlyRental(it, "scooter");
    const mopedOnly = onlyRental(it, "moped");
    const carOnly = onlyRental(it, "car");
    if (bikeOnly && (bikeOnly.duration || 0) < 45 * 60) push(bikeOnly, "solo bici");
    if (scootOnly && (scootOnly.duration || 0) < 35 * 60) push(scootOnly, "solo monopattino");
    if (mopedOnly && (mopedOnly.duration || 0) < 40 * 60) push(mopedOnly, "solo scooter");
    if (carOnly && (carOnly.duration || 0) < 50 * 60) push(carOnly, "auto in sharing");
  }

  out.sort((a, b) => {
    const pa = a.price?.total ?? 99;
    const pb = b.price?.total ?? 99;
    const scoreA = pa * 80 + a.duration / 60;
    const scoreB = pb * 80 + b.duration / 60;
    return scoreA - scoreB;
  });
  return out.slice(0, 12);
}

function tagMezzi(it: Itinerary): string {
  const modes = it.legs.map((l) => l.mode.toUpperCase());
  if (modes.some((m) => m === "SUBWAY" || m === "METRO")) return "metro";
  if (modes.some((m) => m === "SUBURBAN")) return "trenino";
  if (modes.some((m) => m.includes("RAIL"))) return "treno";
  if (modes.some((m) => m === "TRAM")) return "tram";
  if (modes.some((m) => m === "BUS" || m === "COACH" || m === "TROLLEYBUS")) return "bus";
  return "mezzi";
}

function rentalKindKey(leg: Leg): string {
  return (leg.rental?.formFactor || "") + (leg.mode || "");
}
