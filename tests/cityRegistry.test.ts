// tests/cityRegistry.test.ts
//
// Prüft die zentrale Stadt-Registry (data/cities/index.json) und alle
// referenzierten CityConfig-Dateien. Städte ohne importierte Rohdaten
// dürfen keine Hausdateien referenzieren; es werden keine Dummy-Häuser erwartet.

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type {
  CityConfig,
  CityRegistry,
  CityRegistryEntry,
  VerifiedHouse,
} from "../src/types.js";

const dataDir = path.resolve(
  fileURLToPath(new URL("../../data/", import.meta.url))
);
const registryPath = path.join(dataDir, "cities", "index.json");

const registry: CityRegistry = JSON.parse(fs.readFileSync(registryPath, "utf8"));

const expectedCityIds = [
  "goettingen",
  "tuebingen",
  "heidelberg",
  "marburg",
  "bonn",
  "jena",
  "erlangen",
  "freiburg",
  "wuerzburg",
];

function readCityConfig(entry: CityRegistryEntry): CityConfig {
  const configPath = path.resolve(dataDir, entry.config);
  assert.ok(
    configPath.startsWith(dataDir + path.sep),
    `${entry.id}: config-Pfad verlässt das data/-Verzeichnis`
  );
  assert.ok(fs.existsSync(configPath), `${entry.id}: ${entry.config} existiert nicht`);
  return JSON.parse(fs.readFileSync(configPath, "utf8")) as CityConfig;
}

function assertValidPoint(
  point: { lat: number; lng: number } | undefined,
  label: string
): void {
  assert.ok(point, `${label}: Punkt fehlt`);
  assert.equal(typeof point.lat, "number", `${label}: lat ist keine Zahl`);
  assert.equal(typeof point.lng, "number", `${label}: lng ist keine Zahl`);
  assert.ok(Number.isFinite(point.lat), `${label}: lat ist nicht endlich`);
  assert.ok(Number.isFinite(point.lng), `${label}: lng ist nicht endlich`);
  assert.ok(point.lat >= -90 && point.lat <= 90, `${label}: lat außerhalb -90..90`);
  assert.ok(
    point.lng >= -180 && point.lng <= 180,
    `${label}: lng außerhalb -180..180`
  );
}

test("Stadt-Registry: defaultCityId, 9 eindeutige Städte und erwartete IDs", () => {
  assert.ok(registry.defaultCityId, "defaultCityId fehlt");
  assert.ok(Array.isArray(registry.cities), "cities muss ein Array sein");
  assert.equal(registry.cities.length, 9);

  const ids = registry.cities.map((entry) => entry.id);
  assert.equal(new Set(ids).size, ids.length, "Stadt-IDs müssen eindeutig sein");
  assert.deepEqual([...ids].sort(), [...expectedCityIds].sort());
  assert.ok(
    ids.includes(registry.defaultCityId),
    "defaultCityId muss auf eine registrierte Stadt verweisen"
  );

  for (const entry of registry.cities) {
    assert.ok(entry.id.trim().length > 0);
    assert.ok(entry.name.trim().length > 0);
    assert.ok(entry.config.trim().length > 0);
    assert.equal(entry.id, path.basename(entry.config, ".json"));
  }
});

test("CityConfig: alle 9 Einträge haben gültige Koordinaten, Bounds und Kontext", () => {
  const seenNames = new Set<string>();

  for (const entry of registry.cities) {
    const config = readCityConfig(entry);

    assert.equal(config.id, entry.id, `${entry.id}: config.id weicht ab`);
    assert.equal(config.name, entry.name, `${entry.id}: config.name weicht ab`);
    assert.ok(
      !seenNames.has(config.name),
      `${entry.id}: doppelter Anzeigename ${config.name}`
    );
    seenNames.add(config.name);

    assert.equal(typeof config.context, "string", `${entry.id}: context fehlt`);
    assert.ok(
      config.context.trim().length > 0,
      `${entry.id}: context darf nicht leer sein`
    );

    assertValidPoint(config.center, `${entry.id}.center`);
    assert.ok(config.bounds, `${entry.id}: bounds fehlen`);
    assertValidPoint(config.bounds.northEast, `${entry.id}.bounds.northEast`);
    assertValidPoint(config.bounds.southWest, `${entry.id}.bounds.southWest`);

    assert.ok(
      config.bounds.northEast.lat > config.bounds.southWest.lat,
      `${entry.id}: northEast.lat muss größer als southWest.lat sein`
    );
    assert.ok(
      config.bounds.northEast.lng > config.bounds.southWest.lng,
      `${entry.id}: northEast.lng muss größer als southWest.lng sein`
    );

    assert.ok(
      config.center.lat >= config.bounds.southWest.lat &&
        config.center.lat <= config.bounds.northEast.lat,
      `${entry.id}: center.lat liegt außerhalb der Bounds`
    );
    assert.ok(
      config.center.lng >= config.bounds.southWest.lng &&
        config.center.lng <= config.bounds.northEast.lng,
      `${entry.id}: center.lng liegt außerhalb der Bounds`
    );

    assert.equal(config.startHouseId, null, `${entry.id}: startHouseId muss null sein`);
    assert.ok(
      typeof config.mapAssetRef === "string" &&
        config.mapAssetRef.startsWith(`maps/${entry.id}/`),
      `${entry.id}: mapAssetRef muss auf maps/${entry.id}/ verweisen`
    );

    // CityConfig bleibt frei von Hausdaten.
    assert.equal("houses" in config, false, `${entry.id}: CityConfig enthält Häuser`);
    assert.equal("verifiedHouses" in config, false, `${entry.id}: CityConfig enthält Häuser`);
  }
});

test("Stadt-Registry: Hausdaten-Referenzen sind gültig oder bewusst null", () => {
  for (const entry of registry.cities) {
    for (const [field, ref] of [
      ["verifiedHouses", entry.verifiedHouses],
      ["candidates", entry.candidates],
    ] as const) {
      if (ref === null) continue;

      assert.ok(
        typeof ref === "string" && ref.trim().length > 0,
        `${entry.id}.${field}: Referenz muss String oder null sein`
      );
      const filePath = path.resolve(dataDir, ref);
      assert.ok(
        filePath.startsWith(dataDir + path.sep),
        `${entry.id}.${field}: Pfad verlässt das data/-Verzeichnis`
      );
      assert.ok(fs.existsSync(filePath), `${entry.id}.${field}: ${ref} existiert nicht`);

      const houses = JSON.parse(
        fs.readFileSync(filePath, "utf8")
      ) as VerifiedHouse[];
      assert.ok(Array.isArray(houses), `${entry.id}.${field}: Datei muss ein Array sein`);
    }
  }

  // Nur Göttingen hat verifizierte Rohdaten (Test-Häuser); alle acht
  // weiteren Städte haben ausschließlich Web-Recherche-Kandidaten.
  const withVerified = registry.cities.filter(
    (entry) => entry.verifiedHouses !== null
  );
  assert.deepEqual(
    withVerified.map((entry) => entry.id),
    ["goettingen"]
  );

  for (const entry of registry.cities) {
    assert.equal(
      entry.candidates,
      `houses_candidates_${entry.id}.json`,
      `${entry.id}: candidates muss auf die städtische Kandidatendatei verweisen`
    );
    if (entry.id === "goettingen") continue;
    assert.equal(entry.verifiedHouses, null, `${entry.id}: verifiedHouses muss null sein`);
  }

  // Göttingen-Config entspricht weiterhin der Beispiel-Konfiguration.
  const exampleConfig: CityConfig = JSON.parse(
    fs.readFileSync(path.join(dataDir, "city_config.example.json"), "utf8")
  );
  const goettingenEntry = registry.cities.find((entry) => entry.id === "goettingen");
  assert.ok(goettingenEntry);
  assert.deepEqual(readCityConfig(goettingenEntry), exampleConfig);
});
