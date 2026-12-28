// tests/validateImport.test.ts
//
// Verwendet ausschließlich generische TEST_HOUSE-IDs, keine realen
// Verbindungsnamen. node:test / node:assert, keine externen Deps.

import { test } from "node:test";
import assert from "node:assert/strict";
import { filterVerifiedCityHouses } from "../src/validateImport.js";
import type { VerifiedHouse } from "../src/types.js";

const rawFixture: Partial<VerifiedHouse>[] = [
  {
    id: "TEST_HOUSE_01",
    cityId: "goettingen",
    name: null,
    lat: 51.5347,
    lng: 9.9307,
    association: null,
    guestPolicy: null,
    sourceRef: "test-fixture",
    verified: true,
  },
  {
    id: "TEST_HOUSE_02",
    cityId: "goettingen",
    name: null,
    lat: 51.5361,
    lng: 9.9389,
    association: null,
    guestPolicy: null,
    sourceRef: "test-fixture",
    verified: true,
  },
  // Duplikat derselben id, verifiziert -> muss gemeldet werden
  {
    id: "TEST_HOUSE_02",
    cityId: "goettingen",
    name: null,
    lat: 51.5361,
    lng: 9.9389,
    association: null,
    guestPolicy: null,
    sourceRef: "test-fixture-duplicate",
    verified: true,
  },
  // Nicht verifiziert -> muss abgelehnt werden
  {
    id: "TEST_HOUSE_03_UNVERIFIED",
    cityId: "goettingen",
    name: null,
    lat: 51.53,
    lng: 9.93,
    association: null,
    guestPolicy: null,
    sourceRef: "unverifiziert",
    verified: false,
  },
  // Ungültige Koordinaten -> muss abgelehnt werden
  {
    id: "TEST_HOUSE_04_BAD_COORDS",
    cityId: "goettingen",
    name: null,
    lat: null,
    lng: null,
    association: null,
    guestPolicy: null,
    sourceRef: "unverifiziert",
    verified: true,
  },
  // Fehlende ID -> muss abgelehnt werden
  {
    id: "",
    cityId: "goettingen",
    name: null,
    lat: 51.53,
    lng: 9.93,
    association: null,
    guestPolicy: null,
    sourceRef: "test-fixture",
    verified: true,
  },
  // Unerlaubter sourceType trotz verified: true -> muss abgelehnt werden
  {
    id: "TEST_HOUSE_05_WEB_SOURCE",
    cityId: "goettingen",
    name: null,
    lat: 51.53,
    lng: 9.93,
    association: null,
    guestPolicy: null,
    sourceRef: "web-test",
    sourceType: "web_research_cross_verified",
    verified: true,
  },
  // Koordinate außerhalb ±90/±180 -> muss abgelehnt werden
  {
    id: "TEST_HOUSE_06_OUT_OF_RANGE",
    cityId: "goettingen",
    name: null,
    lat: 91,
    lng: 9.93,
    association: null,
    guestPolicy: null,
    sourceRef: "test-fixture",
    verified: true,
  },
  // Andere Stadt -> wird stillschweigend übersprungen
  {
    id: "TEST_HOUSE_OTHER_CITY",
    cityId: "hannover",
    name: null,
    lat: 52.37,
    lng: 9.73,
    association: null,
    guestPolicy: null,
    sourceRef: "test-fixture",
    verified: true,
  },
];

test("filterVerifiedCityHouses: extrahiert nur verifizierte Göttingen-Einträge mit gültigen Koordinaten", () => {
  const result = filterVerifiedCityHouses(rawFixture, "goettingen");

  const validIds = result.valid.map((h) => h.id).sort();
  assert.deepEqual(validIds, ["TEST_HOUSE_01", "TEST_HOUSE_02"]);

  // Jeder valide Eintrag muss tatsächlich zur Zielstadt gehören und verifiziert sein
  for (const house of result.valid) {
    assert.equal(house.cityId, "goettingen");
    assert.equal(house.verified, true);
    assert.equal(house.sourceType, "local_verified_dataset");
    assert.equal(typeof house.lat, "number");
    assert.equal(typeof house.lng, "number");
  }
});

test("filterVerifiedCityHouses: meldet Duplikate und Ablehnungsgründe korrekt", () => {
  const result = filterVerifiedCityHouses(rawFixture, "goettingen");

  assert.deepEqual(result.duplicates, [{ id: "TEST_HOUSE_02", count: 2 }]);

  const reasons = result.rejected.map((r) => r.reason).sort();
  assert.deepEqual(reasons, [
    "disallowed_source_type",
    "invalid_coordinates",
    "invalid_coordinates",
    "missing_id",
    "not_verified",
  ]);
});
