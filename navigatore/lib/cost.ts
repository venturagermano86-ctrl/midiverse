import type { Itinerary, Leg, Price } from "./types";
import { isRental, isTransit, isWalk, rentalKind } from "./types";
import { vehicleWord } from "./phrases";

const URBAN = new Set(["BUS", "COACH", "TRAM", "TROLLEYBUS", "SUBWAY", "METRO", "FUNICULAR", "CABLE_CAR", "AERIAL_LIFT", "MONORAIL"]);
const RAIL = new Set(["SUBURBAN", "REGIONAL_RAIL", "REGIONAL_FAST_RAIL", "RAIL"]);
const LONG = new Set(["HIGHSPEED_RAIL", "LONG_DISTANCE", "NIGHT_RAIL"]);

const URBAN_TICKET = 1.5;
const BIKE = { unlock: 1, perMin: 0.18 };
const SCOOTER = { unlock: 1, perMin: 0.28 };
const MOPED = { unlock: 1.2, perMin: 0.35 };
const CAR_SHARE = { unlock: 1.9, perMin: 0.29 };

function euro(n: number): number {
  return Math.round(n * 100) / 100;
}

function fmt(n: number): string {
  return n.toFixed(2).replace(".", ",") + " €";
}

function railFare(leg: Leg): number {
  const min = Math.max(1, Math.round(leg.duration / 60));
  const m = leg.mode.toUpperCase();
  if (LONG.has(m)) return min < 40 ? 12 : min < 90 ? 29 : 49;
  if (m === "SUBURBAN") return min < 20 ? 2.2 : min < 40 ? 3.3 : 4.6;
  if (min < 15) return 2.2;
  if (min < 30) return 3.6;
  if (min < 60) return 5.5;
  return 8.9;
}

function rentalRate(leg: Leg): { unlock: number; perMin: number; label: string } {
  const kind = rentalKind(leg);
  if (kind === "car") return { ...CAR_SHARE, label: "auto sharing" };
  if (kind === "scooter") return { ...SCOOTER, label: "monopattino" };
  if (kind === "moped") return { ...MOPED, label: "scooter" };
  return { ...BIKE, label: "bici" };
}

export function priceItinerary(it: Itinerary): Price {
  const parts: Price["parts"] = [];
  let urbanTickets = 0;
  let urbanWindow = 0;
  let bikeSession = false;
  let scooterSession = false;

  for (const leg of it.legs) {
    const m = leg.mode.toUpperCase();
    if (isWalk(m) || (m === "CAR" && !leg.rental)) continue;
    if (isTransit(m) && URBAN.has(m)) {
      const start = new Date(leg.startTime).getTime();
      if (!urbanTickets || start - urbanWindow > 100 * 60 * 1000) {
        urbanTickets += 1;
        urbanWindow = start;
        parts.push({ label: `ticket ${vehicleWord(m, leg.displayName || leg.routeShortName)}`, euro: URBAN_TICKET });
      }
      continue;
    }
    if (isTransit(m) && (RAIL.has(m) || LONG.has(m))) {
      const fare = railFare(leg);
      parts.push({ label: vehicleWord(m, leg.displayName || leg.routeShortName), euro: fare });
      continue;
    }
    if (isTransit(m)) {
      parts.push({ label: vehicleWord(m, leg.displayName || leg.routeShortName), euro: URBAN_TICKET });
      continue;
    }
    if (isRental(leg) || m === "RENTAL" || m === "BIKE") {
      const rate = rentalRate(leg);
      const mins = Math.max(1, Math.round(leg.duration / 60));
      const first = rate.label === "bici" ? !bikeSession : !scooterSession;
      if (rate.label === "bici") bikeSession = true;
      else scooterSession = true;
      const euroAmt = euro((first ? rate.unlock : 0) + rate.perMin * mins);
      parts.push({
        label: `${rate.label} ${mins} min${first ? " (sblocco)" : ""}`,
        euro: euroAmt,
      });
    }
  }

  const total = euro(parts.reduce((s, p) => s + p.euro, 0));
  return {
    total,
    parts,
    label: parts.length ? parts.map((p) => `${p.label} ${fmt(p.euro)}`).join(" + ") : "gratis",
    note:
      total === 0
        ? "A piedi, nessun costo."
        : "Stima: ticket urbani 1,50 € / 100 min; metro incluso nel ticket; trenini/treni a scaglioni; bici 1 € + 0,18 €/min; monopattino 1 € + 0,28 €/min; auto sharing 1,90 € + 0,29 €/min.",
  };
}

export function formatEuro(n: number): string {
  if (n === 0) return "0 €";
  return n.toFixed(2).replace(".", ",") + " €";
}

export function markBest(items: Itinerary[]): Itinerary[] {
  if (!items.length) return items;
  let cheapI = 0;
  let fastI = 0;
  items.forEach((it, i) => {
    const c = it.price?.total ?? 99;
    const bc = items[cheapI].price?.total ?? 99;
    if (c < bc - 0.01 || (Math.abs(c - bc) < 0.01 && it.duration < items[cheapI].duration)) cheapI = i;
    if (it.duration < items[fastI].duration) fastI = i;
  });
  return items.map((it, i) => ({
    ...it,
    badge: i === cheapI && i === fastI ? "best" : i === cheapI ? "cheap" : i === fastI ? "fast" : it.badge,
  }));
}
