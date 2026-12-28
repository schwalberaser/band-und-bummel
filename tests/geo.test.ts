// tests/geo.test.ts
//
// Prüft Haversine-Distanz gegen einen bekannten Referenzwert sowie
// die daraus abgeleitete Routenberechnung. Ausschließlich generische
// TEST_HOUSE-IDs, keine realen Hausdaten.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  haversineDistanceMeters,
  calculateRoute,
  resolveFootRoute,
  HAVERSINE_FALLBACK_NOTICE,
} from "../src/geo.js";

test("haversineDistanceMeters: bekannte Referenzdistanz Berlin -> München (~504 km)", () => {
  const berlin = { lat: 52.5200, lng: 13.4050 };
  const munich = { lat: 48.1351, lng: 11.5820 };

  const distance = haversineDistanceMeters(berlin, munich);

  // Referenzwert ca. 504 km, Toleranz 5 km für die Kugel-Approximation
  assert.ok(
    Math.abs(distance - 504_000) < 5_000,
    `Erwartet ~504000 m, erhalten ${distance.toFixed(0)} m`
  );
});

test("calculateRoute: berechnet Teilstrecken und Gesamtzeit für 3 TEST_HOUSE-Punkte korrekt", () => {
  const route = [
    { id: "TEST_HOUSE_01", lat: 51.5347, lng: 9.9307 },
    { id: "TEST_HOUSE_02", lat: 51.5361, lng: 9.9389 },
    { id: "TEST_HOUSE_03", lat: 51.5302, lng: 9.9355 },
  ];

  const summary = calculateRoute(route, 1.3);

  assert.equal(summary.legs.length, 2);
  assert.equal(summary.legs[0].fromId, "TEST_HOUSE_01");
  assert.equal(summary.legs[0].toId, "TEST_HOUSE_02");
  assert.equal(summary.legs[1].fromId, "TEST_HOUSE_02");
  assert.equal(summary.legs[1].toId, "TEST_HOUSE_03");

  // Summe der Legs muss der Gesamtdistanz/-zeit entsprechen
  const legDistanceSum = summary.legs.reduce((s, l) => s + l.distanceMeters, 0);
  const legMinutesSum = summary.legs.reduce((s, l) => s + l.estimatedWalkMinutes, 0);
  assert.ok(Math.abs(legDistanceSum - summary.totalDistanceMeters) < 1e-6);
  assert.ok(Math.abs(legMinutesSum - summary.totalEstimatedMinutes) < 1e-6);

  // Plausibilität: innerstädtische Distanzen, keine Negativwerte
  assert.ok(summary.totalDistanceMeters > 0);
  assert.ok(summary.totalDistanceMeters < 2000, "Innerstädtische Route sollte < 2 km sein");
});

test("haversineDistanceMeters & calculateRoute: Randfälle (identische Punkte, <2 Punkte)", () => {
  const p = { id: "TEST_HOUSE_01", lat: 51.5347, lng: 9.9307 };
  assert.equal(haversineDistanceMeters(p, p), 0);

  assert.deepEqual(calculateRoute([]), {
    legs: [],
    totalDistanceMeters: 0,
    totalEstimatedMinutes: 0,
  });
  assert.deepEqual(calculateRoute([p]), {
    legs: [],
    totalDistanceMeters: 0,
    totalEstimatedMinutes: 0,
  });
});

test("resolveFootRoute: nutzt Provider-Fußweg und fällt bei Fehler sauber auf Haversine zurück", async () => {
  const route = [
    { id: "TEST_HOUSE_01", lat: 51.5347, lng: 9.9307 },
    { id: "TEST_HOUSE_02", lat: 51.5361, lng: 9.9389 },
    { id: "TEST_HOUSE_03", lat: 51.5302, lng: 9.9355 },
  ];

  // 1) Vollständiges Fußweg-Routing über Mock-Provider
  const streetResult = await resolveFootRoute(route, {
    walkSpeedMps: 1.5,
    provider: async (from, to) => ({
      distanceMeters: 900,
      geometry: [
        from,
        { lat: (from.lat + to.lat) / 2 + 0.0005, lng: (from.lng + to.lng) / 2 },
        to,
      ],
    }),
  });

  assert.equal(streetResult.routingMode, "osrm_foot");
  assert.equal(streetResult.fallbackNotice, null);
  assert.equal(streetResult.totalDistanceMeters, 1800);
  assert.equal(streetResult.totalEstimatedMinutes, 1800 / 1.5 / 60);
  assert.equal(streetResult.legs[0].geometry.length, 3);

  // 2) Teilweiser Fehler -> nur betroffene Teilstrecke fällt zurück
  let calls = 0;
  const partialResult = await resolveFootRoute(route, {
    provider: async (from, to) => {
      calls += 1;
      if (calls === 1) {
        return { distanceMeters: 750, geometry: [from, to] };
      }
      throw new Error("network down");
    },
  });

  assert.equal(partialResult.routingMode, "haversine_fallback");
  assert.equal(partialResult.fallbackNotice, HAVERSINE_FALLBACK_NOTICE);
  assert.equal(partialResult.legs[0].routingMode, "osrm_foot");
  assert.equal(partialResult.legs[0].fallbackNotice, null);
  assert.equal(partialResult.legs[1].routingMode, "haversine_fallback");
  assert.equal(partialResult.legs[1].fallbackNotice, HAVERSINE_FALLBACK_NOTICE);
  assert.equal(partialResult.legs[1].geometry.length, 2);

  // 3) < 2 Punkte
  const emptyResult = await resolveFootRoute([route[0]], {
    provider: async () => null,
  });
  assert.equal(emptyResult.legs.length, 0);
  assert.equal(emptyResult.fallbackNotice, null);
});
