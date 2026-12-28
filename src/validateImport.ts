// src/validateImport.ts
//
// Extrahiert aus einer Gesamt-JSON (mehrere Städte, gemischter
// Verifizierungsstatus) ausschließlich Einträge, die:
//   - zur gewünschten cityId gehören
//   - verified === true sind
//   - gültige lat/lng-Koordinaten besitzen
//   - eine id besitzen
// und meldet Duplikate sowie abgelehnte Einträge inkl. Grund.

import type { VerifiedHouse } from "./types.js";

export type RejectReason =
  | "not_verified"
  | "invalid_coordinates"
  | "missing_id"
  | "disallowed_source_type";

export interface RejectedEntry {
  entry: Partial<VerifiedHouse>;
  reason: RejectReason;
}

export interface DuplicateReport {
  id: string;
  count: number;
}

export interface ValidationResult {
  valid: VerifiedHouse[];
  rejected: RejectedEntry[];
  duplicates: DuplicateReport[];
}

function isValidCoordinate(lat: unknown, lng: unknown): lat is number {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/**
 * Filtert und validiert Hauseinträge für eine einzelne Stadt.
 * Einträge anderer Städte werden stillschweigend übersprungen
 * (kein Fehlerfall), alle anderen Ablehnungsgründe werden gemeldet.
 */
export function filterVerifiedCityHouses(
  rawEntries: Partial<VerifiedHouse>[],
  cityId: string
): ValidationResult {
  const rejected: RejectedEntry[] = [];
  const idOccurrences = new Map<string, number>();
  const firstSeen = new Map<string, VerifiedHouse>();

  for (const entry of rawEntries) {
    if (entry.cityId !== cityId) {
      continue;
    }

    if (!entry.id) {
      rejected.push({ entry, reason: "missing_id" });
      continue;
    }

    if (entry.verified !== true) {
      rejected.push({ entry, reason: "not_verified" });
      continue;
    }

    if (
      entry.sourceType !== undefined &&
      entry.sourceType !== "local_verified_dataset"
    ) {
      rejected.push({ entry, reason: "disallowed_source_type" });
      continue;
    }

    if (!isValidCoordinate(entry.lat, entry.lng)) {
      rejected.push({ entry, reason: "invalid_coordinates" });
      continue;
    }

    idOccurrences.set(entry.id, (idOccurrences.get(entry.id) ?? 0) + 1);

    if (!firstSeen.has(entry.id)) {
      firstSeen.set(entry.id, {
        id: entry.id,
        cityId: entry.cityId,
        name: entry.name ?? null,
        lat: entry.lat as number,
        lng: entry.lng as number,
        association: entry.association ?? null,
        guestPolicy: entry.guestPolicy ?? null,
        sourceRef: entry.sourceRef ?? null,
        sourceType: entry.sourceType ?? "local_verified_dataset",
        verified: true,
      });
    }
  }

  const duplicates: DuplicateReport[] = Array.from(idOccurrences.entries())
    .filter(([, count]) => count > 1)
    .map(([id, count]) => ({ id, count }));

  return {
    valid: Array.from(firstSeen.values()),
    rejected,
    duplicates,
  };
}
