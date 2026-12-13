import assert from "node:assert/strict";
import test from "node:test";
import { priceItinerary } from "./cost";
import { expandOptions } from "./variants";
import { vehicleWord } from "./phrases";
import type { Itinerary } from "./types";

const base: Itinerary = {
  duration: 1200,
  startTime: new Date().toISOString(),
  endTime: new Date(Date.now() + 1200000).toISOString(),
  transfers: 0,
  legs: [
    {
      mode: "WALK",
      from: { name: "Casa", lat: 41.89, lon: 12.49 },
      to: { name: "Fermata", lat: 41.892, lon: 12.491 },
      duration: 480,
      startTime: new Date().toISOString(),
      endTime: new Date(Date.now() + 480000).toISOString(),
      distance: 600,
    },
    {
      mode: "BUS",
      from: { name: "Fermata", lat: 41.892, lon: 12.491 },
      to: { name: "Termini", lat: 41.9, lon: 12.5 },
      duration: 600,
      startTime: new Date(Date.now() + 480000).toISOString(),
      endTime: new Date(Date.now() + 1080000).toISOString(),
      displayName: "64",
    },
  ],
};

test("urban bus is one 1.50 ticket", () => {
  const p = priceItinerary(base);
  assert.equal(p.total, 1.5);
  assert.match(p.label, /1,50/);
});

test("suburban is labeled trenino", () => {
  assert.match(vehicleWord("SUBURBAN", "FM1"), /trenino/);
  assert.match(vehicleWord("REGIONAL_RAIL", "R"), /regionale/);
});

test("bike plus bus costs unlock + minutes + ticket", () => {
  const opts = expandOptions([base], true);
  const combo = opts.find((o) => o.tag === "bici+mezzi");
  assert.ok(combo);
  assert.ok((combo.price?.total ?? 0) > 1.5);
  assert.ok((combo.price?.total ?? 0) < 8);
  const onlyBike = opts.find((o) => o.tag === "solo bici");
  assert.ok(onlyBike);
});

test("sharing includes metro label, scooters and car", () => {
  const metro: Itinerary = {
    ...base,
    legs: [
      base.legs[0],
      { ...base.legs[1], mode: "SUBWAY", displayName: "A" },
    ],
  };
  const opts = expandOptions([metro], true);
  assert.ok(opts.some((o) => o.tag === "metro"));
  assert.ok(opts.some((o) => o.tag === "solo monopattino"));
  assert.ok(opts.some((o) => o.tag === "auto in sharing"));
  assert.match(vehicleWord("RENTAL", "Enjoy", "CAR"), /auto/);
});

test("walk only is free", () => {
  const walk: Itinerary = {
    ...base,
    transfers: 0,
    legs: [base.legs[0]],
  };
  assert.equal(priceItinerary(walk).total, 0);
});
