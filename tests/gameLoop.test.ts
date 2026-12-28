// tests/gameLoop.test.ts
//
// Testet den gesamten MVP-Loop (Routenwahl, Session-Start, Ankunft,
// Events, Ruf-Clamping, Immutability, Fehlerfälle). Ausschließlich
// generische TEST_HOUSE-IDs, keine realen Verbindungsnamen.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calculateEveningScore,
  formatTimeOfDay,
  getDayPhase,
  selectEveningRoute,
  startEveningSession,
  arriveAtHouse,
  type EtiquetteEvent,
} from "../src/gameLoop.js";
import type { VerifiedHouse, HouseGameplayOverlay } from "../src/types.js";

function makeHouse(overrides: Partial<VerifiedHouse> = {}): VerifiedHouse {
  return {
    id: "TEST_HOUSE_01",
    cityId: "goettingen",
    name: null,
    lat: 51.5347,
    lng: 9.9307,
    association: null,
    guestPolicy: null,
    sourceRef: "test-fixture",
    sourceType: "local_verified_dataset",
    verified: true,
    ...overrides,
  };
}

function makeFixtureHouses(): VerifiedHouse[] {
  return [
    makeHouse({ id: "TEST_HOUSE_01", lat: 51.5347, lng: 9.9307 }),
    makeHouse({ id: "TEST_HOUSE_02", lat: 51.5361, lng: 9.9389 }),
    makeHouse({ id: "TEST_HOUSE_03", lat: 51.5302, lng: 9.9355 }),
    makeHouse({ id: "TEST_HOUSE_04_UNVERIFIED", lat: 51.531, lng: 9.928, verified: false }),
    makeHouse({ id: "TEST_HOUSE_05_BAD_COORDS", lat: null, lng: null }),
    makeHouse({ id: "TEST_HOUSE_06_NAN", lat: Number.NaN, lng: 9.93 }),
    makeHouse({ id: "TEST_HOUSE_OTHER_CITY", cityId: "hannover", lat: 52.37, lng: 9.73 }),
  ];
}

function makeOverlays(): Map<string, HouseGameplayOverlay> {
  return new Map([
    [
      "TEST_HOUSE_01",
      {
        houseId: "TEST_HOUSE_01",
        reputation: 50,
        visitedCount: 0,
        availableEvents: ["EVT_POS"],
        notes: null,
      },
    ],
    [
      "TEST_HOUSE_02",
      {
        houseId: "TEST_HOUSE_02",
        reputation: 95,
        visitedCount: 1,
        availableEvents: ["EVT_CLAMP_HIGH"],
        notes: null,
      },
    ],
    [
      "TEST_HOUSE_03",
      {
        houseId: "TEST_HOUSE_03",
        reputation: 5,
        visitedCount: 0,
        availableEvents: [],
        notes: null,
      },
    ],
  ]);
}

const sampleEvents: EtiquetteEvent[] = [
  {
    id: "EVT_POS",
    houseId: "TEST_HOUSE_01",
    title: "Test-Begrüßung",
    description: "Generisches Test-Event",
    reputationDelta: 10,
    moodDelta: 12,
    pegelDelta: 20,
    durationMinutes: 40,
  },
  {
    id: "EVT_CLAMP_HIGH",
    houseId: "TEST_HOUSE_02",
    title: "Test-Clamping",
    description: "Überschreitet 100",
    reputationDelta: 20,
    moodDelta: 50,
    pegelDelta: 90,
    durationMinutes: 130,
  },
  {
    id: "EVT_WRONG_HOUSE",
    houseId: "TEST_HOUSE_03",
    title: "Nicht freigeschaltet",
    description: "Sollte nicht ausgelöst werden",
    reputationDelta: -10,
    moodDelta: -90,
    pegelDelta: -20,
  },
];

test("selectEveningRoute: wählt beliebig viele gültige, verifizierte Häuser in Reihenfolge", () => {
  const houses = makeFixtureHouses();
  const route = selectEveningRoute(
    houses,
    ["TEST_HOUSE_01", "TEST_HOUSE_03", "TEST_HOUSE_02"],
    "goettingen"
  );

  assert.deepEqual(
    route.map((h) => h.id),
    ["TEST_HOUSE_01", "TEST_HOUSE_03", "TEST_HOUSE_02"]
  );

  const single = selectEveningRoute(houses, ["TEST_HOUSE_02"], "goettingen");
  assert.deepEqual(
    single.map((h) => h.id),
    ["TEST_HOUSE_02"]
  );
});

test("selectEveningRoute: lehnt ungültige Auswahlen sauber ab", () => {
  const houses = makeFixtureHouses();

  assert.throws(
    () => selectEveningRoute(houses, [], "goettingen"),
    /mindestens 1/
  );
  assert.throws(
    () =>
      selectEveningRoute(
        houses,
        ["TEST_HOUSE_01", "TEST_HOUSE_01", "TEST_HOUSE_02"],
        "goettingen"
      ),
    /Doppelte/
  );
  assert.throws(
    () =>
      selectEveningRoute(
        houses,
        ["TEST_HOUSE_01", "TEST_HOUSE_02", "TEST_UNKNOWN"],
        "goettingen"
      ),
    /nicht im verifizierten Set/
  );
  assert.throws(
    () =>
      selectEveningRoute(
        houses,
        ["TEST_HOUSE_01", "TEST_HOUSE_02", "TEST_HOUSE_OTHER_CITY"],
        "goettingen"
      ),
    /gehört nicht zu Stadt/
  );
  assert.throws(
    () =>
      selectEveningRoute(
        houses,
        ["TEST_HOUSE_01", "TEST_HOUSE_02", "TEST_HOUSE_04_UNVERIFIED"],
        "goettingen"
      ),
    /nicht verifiziert/
  );
  assert.throws(
    () =>
      selectEveningRoute(
        houses,
        ["TEST_HOUSE_01", "TEST_HOUSE_02", "TEST_HOUSE_05_BAD_COORDS"],
        "goettingen"
      ),
    /keine gültigen Koordinaten/
  );
  assert.throws(
    () =>
      selectEveningRoute(
        houses,
        ["TEST_HOUSE_01", "TEST_HOUSE_02", "TEST_HOUSE_06_NAN"],
        "goettingen"
      ),
    /keine gültigen Koordinaten/
  );
});

test("formatTimeOfDay & getDayPhase: Tagesphasen und Mitternachtsumbruch", () => {
  assert.equal(formatTimeOfDay(18 * 60), "18:00");
  assert.equal(formatTimeOfDay(24 * 60 + 15), "00:15");
  assert.equal(getDayPhase(18 * 60 + 30), "abenddaemmerung");
  assert.equal(getDayPhase(20 * 60 + 15), "abend");
  assert.equal(getDayPhase(22 * 60), "nacht");
});

test("startEveningSession & arriveAtHouse: Event, Beginn, Stimmung, Pegel, Feedback und Immutability", () => {
  const houses = makeFixtureHouses();
  const route = selectEveningRoute(
    houses,
    ["TEST_HOUSE_01", "TEST_HOUSE_02", "TEST_HOUSE_03"],
    "goettingen"
  );
  const overlays = makeOverlays();
  const session0 = startEveningSession("goettingen", route, overlays, {
    startMinuteOfDay: 18 * 60,
    initialMood: 60,
    initialPegel: 5,
  });

  assert.equal(session0.routeSummary.legs.length, 2);
  assert.equal(session0.bummelbuch.length, 0);
  assert.equal(session0.schedule.startMinuteOfDay, 18 * 60);
  assert.equal(session0.schedule.currentMinuteOfDay, 18 * 60);
  assert.equal(session0.schedule.elapsedMinutes, 0);
  assert.equal(session0.schedule.phase, "abenddaemmerung");

  const session1 = arriveAtHouse(
    session0,
    "TEST_HOUSE_01",
    sampleEvents,
    () => "2026-12-20T20:00:00.000Z"
  );

  // Immutability: ursprüngliche Session/Overlays/Schedule/Player bleiben unverändert
  assert.equal(session0.bummelbuch.length, 0);
  assert.equal(session0.overlays.get("TEST_HOUSE_01")?.reputation, 50);
  assert.equal(session0.overlays.get("TEST_HOUSE_01")?.visitedCount, 0);
  assert.equal(session0.player.mood, 60);
  assert.equal(session0.player.pegel, 5);
  assert.equal(session0.schedule.elapsedMinutes, 0);

  assert.equal(session1.overlays.get("TEST_HOUSE_01")?.reputation, 60);
  assert.equal(session1.overlays.get("TEST_HOUSE_01")?.visitedCount, 1);
  assert.equal(session1.player.mood, 72);
  assert.equal(session1.player.pegel, 25);
  assert.equal(session1.schedule.elapsedMinutes, 40);
  assert.equal(session1.schedule.currentMinuteOfDay, 18 * 60 + 40);
  assert.equal(session1.bummelbuch[0].houseId, "TEST_HOUSE_01");
  assert.equal(session1.bummelbuch[0].timestamp, "2026-12-20T20:00:00.000Z");
  assert.equal(session1.bummelbuch[0].eventId, "EVT_POS");
  assert.equal(session1.bummelbuch[0].reputationAfter, 60);
  assert.equal(session1.bummelbuch[0].moodAfter, 72);
  assert.equal(session1.bummelbuch[0].pegelAfter, 25);
  assert.equal(session1.bummelbuch[0].timeOfDay, "18:40");
  assert.equal(session1.bummelbuch[0].travelMinutes, 0);
  assert.equal(session1.bummelbuch[0].durationMinutes, 40);
  assert.match(session1.bummelbuch[0].feedback.summary, /Ruf \+10 \(60\)/);
  assert.match(session1.bummelbuch[0].feedback.summary, /Stimmung \+12 \(72\)/);
  assert.match(session1.bummelbuch[0].feedback.summary, /Pegel \+20 \(25\)/);

  // Stopp 2: Gehzeit des ersten Legs + 130 min Aufenthalt -> Clamping & Pegel-Hinweis
  const leg1Minutes = session1.routeSummary.legs[0].estimatedWalkMinutes;
  const session2 = arriveAtHouse(
    session1,
    "TEST_HOUSE_02",
    sampleEvents,
    () => "2026-12-20T20:20:00.000Z"
  );
  assert.equal(session2.overlays.get("TEST_HOUSE_02")?.reputation, 100);
  assert.equal(session2.overlays.get("TEST_HOUSE_02")?.visitedCount, 2);
  assert.equal(session2.player.mood, 100);
  assert.equal(session2.player.pegel, 100);
  assert.ok(Math.abs(session2.bummelbuch[1].travelMinutes - leg1Minutes) < 1e-6);
  assert.ok(
    Math.abs(
      session2.schedule.elapsedMinutes - (40 + leg1Minutes + 130)
    ) < 1e-6
  );
  assert.match(session2.bummelbuch[1].feedback.summary, /Hoher Pegel/);

  // Stopp 3 ohne freigeschaltetes Event: eventId null, Standarddauer (35 min)
  const session3 = arriveAtHouse(
    session2,
    "TEST_HOUSE_03",
    sampleEvents,
    () => "2026-12-20T20:40:00.000Z"
  );
  assert.equal(session3.overlays.get("TEST_HOUSE_03")?.reputation, 5);
  assert.equal(session3.bummelbuch[2].eventId, null);
  assert.equal(session3.bummelbuch[2].durationMinutes, 35);
  assert.ok(session3.schedule.elapsedMinutes > session2.schedule.elapsedMinutes);
  assert.ok(!("overtime" in session3.bummelbuch[2].feedback));
});

test("calculateEveningScore: gewichtet Ruf, Stimmung und Maßhalten", () => {
  const route = selectEveningRoute(
    makeFixtureHouses(),
    ["TEST_HOUSE_01", "TEST_HOUSE_02", "TEST_HOUSE_03"],
    "goettingen"
  );
  const overlays = makeOverlays();
  const session = startEveningSession("goettingen", route, overlays, {
    startMinuteOfDay: 19 * 60 + 30,
    initialMood: 60,
    initialPegel: 0,
  });

  // Ohne Besuche: Ruf 0, Stimmung 60, Maßhalten 100 -> 36 Punkte.
  const emptyScore = calculateEveningScore(session);
  assert.equal(emptyScore.reputationAvg, 0);
  assert.equal(emptyScore.score, 36);

  const visited = arriveAtHouse(
    session,
    "TEST_HOUSE_01",
    sampleEvents,
    () => "2026-12-20T20:00:00.000Z"
  );
  const breakdown = calculateEveningScore(visited);
  assert.equal(breakdown.reputationAvg, 60);
  assert.equal(breakdown.mood, 72);
  assert.equal(breakdown.pegel, 20);
  // 60 * 0.5 + 72 * 0.35 + (100 - 20) * 0.15 = 30 + 25.2 + 12 = 67.2 -> 67
  assert.equal(breakdown.score, 67);
  assert.ok(breakdown.score >= 0 && breakdown.score <= 100);
});

test("arriveAtHouse: klemmt Ruf, Stimmung und Pegel nach unten bei 0", () => {
  const route = selectEveningRoute(
    makeFixtureHouses(),
    ["TEST_HOUSE_01", "TEST_HOUSE_02", "TEST_HOUSE_03"],
    "goettingen"
  );
  const overlays = makeOverlays();
  overlays.set("TEST_HOUSE_03", {
    houseId: "TEST_HOUSE_03",
    reputation: 5,
    visitedCount: 0,
    availableEvents: ["EVT_WRONG_HOUSE"],
    notes: null,
  });

  const session = startEveningSession("goettingen", route, overlays, {
    initialMood: 20,
    initialPegel: 10,
  });
  const after = arriveAtHouse(session, "TEST_HOUSE_03", sampleEvents);
  assert.equal(after.overlays.get("TEST_HOUSE_03")?.reputation, 0);
  assert.equal(after.player.mood, 0);
  assert.equal(after.player.pegel, 0);
  assert.match(after.bummelbuch[0].feedback.summary, /Stimmung ist gedrückt/);
});

test("arriveAtHouse: lehnt fremdes Haus, Doppelbesuch und fehlendes Overlay ab", () => {
  const route = selectEveningRoute(
    makeFixtureHouses(),
    ["TEST_HOUSE_01", "TEST_HOUSE_02", "TEST_HOUSE_03"],
    "goettingen"
  );
  const overlays = makeOverlays();
  const session = startEveningSession("goettingen", route, overlays);

  // Haus nicht in Route
  assert.throws(
    () => arriveAtHouse(session, "TEST_HOUSE_99", sampleEvents),
    /nicht Teil der aktuellen Route/
  );

  // Doppelbesuch innerhalb derselben Session
  const afterFirst = arriveAtHouse(session, "TEST_HOUSE_01", sampleEvents);
  assert.throws(
    () => arriveAtHouse(afterFirst, "TEST_HOUSE_01", sampleEvents),
    /bereits besucht/
  );

  // Fehlendes Overlay für Haus in Route
  const incompleteOverlays = makeOverlays();
  incompleteOverlays.delete("TEST_HOUSE_03");
  const sessionNoOverlay = startEveningSession("goettingen", route, incompleteOverlays);
  assert.throws(
    () => arriveAtHouse(sessionNoOverlay, "TEST_HOUSE_03", sampleEvents),
    /Kein Gameplay-Overlay/
  );
});
