// tests/candidatesData.test.ts
//
// Prüft die Konsistenz der Kandidatendateien (data/houses_candidates_*.json)
// gegen die jeweilige CityConfig und stellt sicher, dass das Filterskript
// per Strict-Grounding keinen Web-Recherche-Kandidaten durchlässt.

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { filterVerifiedCityHouses } from "../src/validateImport.js";
import type {
  CityConfig,
  CityRegistry,
  CityRegistryEntry,
  VerifiedHouse,
} from "../src/types.js";

const cityConfig: CityConfig = JSON.parse(
  fs.readFileSync(new URL("../../data/city_config.example.json", import.meta.url), "utf8")
);
const candidates: VerifiedHouse[] = JSON.parse(
  fs.readFileSync(
    new URL("../../data/houses_candidates_goettingen.json", import.meta.url),
    "utf8"
  )
);

test("houses_candidates_goettingen.json: Schema, eindeutige IDs und Bounds", () => {
  assert.equal(candidates.length, 33);

  const seenIds = new Set<string>();
  for (const h of candidates) {
    assert.ok(h.id && !seenIds.has(h.id), `Doppelte oder leere ID: ${h.id}`);
    seenIds.add(h.id);

    assert.equal(h.cityId, cityConfig.id);
    assert.equal(h.verified, false, `${h.id} darf nicht verified=true sein`);
    assert.equal(h.guestPolicy, null, `${h.id} darf keine erratene guestPolicy haben`);
    assert.equal(h.name, null, `${h.id}: name soll null bleiben`);
    assert.ok(
      h.sourceType === "web_research_cross_verified" ||
        h.sourceType === "web_research_single_source",
      `${h.id}: unerwarteter sourceType ${h.sourceType}`
    );
    assert.ok(typeof h.association === "string" && h.association.trim().length > 0);
    assert.ok(typeof h.sourceRef === "string" && h.sourceRef.trim().length > 0);

    assert.equal(typeof h.lat, "number");
    assert.equal(typeof h.lng, "number");
    assert.ok(Number.isFinite(h.lat) && Number.isFinite(h.lng));
    assert.ok(
      (h.lat as number) >= cityConfig.bounds.southWest.lat &&
        (h.lat as number) <= cityConfig.bounds.northEast.lat,
      `${h.id}: lat ${h.lat} außerhalb der Stadt-Bounds`
    );
    assert.ok(
      (h.lng as number) >= cityConfig.bounds.southWest.lng &&
        (h.lng as number) <= cityConfig.bounds.northEast.lng,
      `${h.id}: lng ${h.lng} außerhalb der Stadt-Bounds`
    );
  }
});

test("filterVerifiedCityHouses: lässt keinen Web-Kandidaten durch (auch nicht bei verified=true)", () => {
  const result = filterVerifiedCityHouses(candidates, cityConfig.id);
  assert.equal(result.valid.length, 0);
  assert.equal(result.duplicates.length, 0);
  assert.equal(result.rejected.length, candidates.length);
  assert.ok(result.rejected.every((r) => r.reason === "not_verified"));

  // Selbst wenn verified manuell auf true gesetzt wird, blockiert sourceType den Import
  const tampered = candidates.map((h) => ({ ...h, verified: true }));
  const tamperedResult = filterVerifiedCityHouses(tampered, cityConfig.id);
  assert.equal(tamperedResult.valid.length, 0);
  assert.equal(tamperedResult.rejected.length, candidates.length);
  assert.ok(tamperedResult.rejected.every((r) => r.reason === "disallowed_source_type"));
});

test("alle Städte: Kandidatendateien sind befüllt, konsistent und bleiben unverifiziert", () => {
  const dataDir = fileURLToPath(new URL("../../data/", import.meta.url));
  const registry: CityRegistry = JSON.parse(
    fs.readFileSync(path.join(dataDir, "cities", "index.json"), "utf8")
  );
  const seenGlobalIds = new Set<string>();

  for (const entry of registry.cities) {
    assert.ok(entry.candidates, `${entry.id}: candidates-Referenz fehlt`);
    const config: CityConfig = JSON.parse(
      fs.readFileSync(path.join(dataDir, entry.config), "utf8")
    );
    const houses: VerifiedHouse[] = JSON.parse(
      fs.readFileSync(path.join(dataDir, entry.candidates), "utf8")
    );

    assert.ok(
      Array.isArray(houses) && houses.length > 0,
      `${entry.id}: Kandidatendatei muss mindestens einen Eintrag enthalten`
    );

    for (const h of houses) {
      assert.ok(h.id && !seenGlobalIds.has(h.id), `${entry.id}: doppelte oder leere ID ${h.id}`);
      seenGlobalIds.add(h.id);

      assert.equal(h.cityId, entry.id, `${h.id}: cityId weicht ab`);
      assert.equal(h.verified, false, `${h.id} darf nicht verified=true sein`);
      assert.equal(h.name, null, `${h.id}: name soll null bleiben`);
      assert.equal(h.guestPolicy, null, `${h.id}: guestPolicy soll null bleiben`);
      assert.ok(
        h.sourceType === "web_research_cross_verified" ||
          h.sourceType === "web_research_single_source",
        `${h.id}: unerwarteter sourceType ${h.sourceType}`
      );
      assert.ok(typeof h.association === "string" && h.association.trim().length > 0);
      assert.equal(h.association, h.association.trim(), `${h.id}: association hat Leerraum`);
      assert.ok(typeof h.sourceRef === "string" && h.sourceRef.trim().length > 0);
      assert.equal(h.sourceRef, h.sourceRef.trim(), `${h.id}: sourceRef hat Leerraum`);
      // Jede Vorschau-Angabe muss auf eine nachvollziehbare Quelle verweisen
      // und darf keine Platzhalter oder offenen Recherche-Vermerke enthalten.
      assert.match(
        h.sourceRef,
        /https?:\/\/|Offizielle|Google-Places|Wikipedia|Website|Gebäudekatalog|Studierendenwerk|AStA|Homepage/i,
        `${h.id}: sourceRef enthält keine nachvollziehbare Quellenangabe`
      );
      assert.doesNotMatch(
        h.sourceRef,
        /TODO|FIXME|platzhalter|erfunden|example\.(com|org)|musterstraße/i,
        `${h.id}: sourceRef enthält einen Platzhalter oder Vermerk`
      );
      assert.doesNotMatch(h.association, /TEST_HOUSE|platzhalter/i);
      assert.equal(typeof h.lat, "number");
      assert.equal(typeof h.lng, "number");
      assert.ok(Number.isFinite(h.lat) && Number.isFinite(h.lng));
      assert.ok(
        (h.lat as number) >= config.bounds.southWest.lat &&
          (h.lat as number) <= config.bounds.northEast.lat,
        `${h.id}: lat ${h.lat} außerhalb der Stadt-Bounds`
      );
      assert.ok(
        (h.lng as number) >= config.bounds.southWest.lng &&
          (h.lng as number) <= config.bounds.northEast.lng,
        `${h.id}: lng ${h.lng} außerhalb der Stadt-Bounds`
      );
    }

    const result = filterVerifiedCityHouses(houses, entry.id);
    assert.equal(result.valid.length, 0, `${entry.id}: Kandidaten dürfen nicht als verifiziert durchgehen`);
    assert.equal(result.rejected.length, houses.length);
  }
});
