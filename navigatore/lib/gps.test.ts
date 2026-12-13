import assert from "node:assert/strict";
import test from "node:test";
import { filterFix } from "./gps";

function coords(lat: number, lon: number, accuracy: number, heading: number | null = null): GeolocationCoordinates {
  return {
    latitude: lat,
    longitude: lon,
    accuracy,
    altitude: null,
    altitudeAccuracy: null,
    heading,
    speed: null,
    toJSON() {
      return this;
    },
  } as GeolocationCoordinates;
}

test("first GPS fix is accepted", () => {
  const f = filterFix(null, coords(41.9, 12.5, 8));
  assert.ok(f);
  assert.equal(f.lat, 41.9);
});

test("very inaccurate jump does not teleport", () => {
  const a = filterFix(null, coords(41.9, 12.5, 6), 0)!;
  const b = filterFix(a, coords(42.2, 12.8, 80), 400)!;
  assert.ok(Math.abs(b.lat - 41.9) < 0.05);
});

test("smooth walk stays close to path", () => {
  let f = filterFix(null, coords(41.9, 12.5, 5), 0)!;
  f = filterFix(f, coords(41.9001, 12.5001, 6), 1000)!;
  assert.ok(Math.abs(f.lat - 41.9001) < 0.0002);
});
