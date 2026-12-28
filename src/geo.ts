// src/geo.ts
//
// Haversine-Distanz als Basis für die Routenberechnung zwischen
// den verifizierten Häusern einer Abendroute.

import type { GeoPoint } from "./types.js";

const EARTH_RADIUS_M = 6_371_000;

/** gemütliches Couleurbummel-Tempo, ~4.7 km/h */
export const DEFAULT_WALK_SPEED_MPS = 1.3;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineDistanceMeters(a: GeoPoint, b: GeoPoint): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return EARTH_RADIUS_M * c;
}

export interface RouteLeg {
  fromId: string;
  toId: string;
  distanceMeters: number;
  estimatedWalkMinutes: number;
}

export interface RouteSummary {
  legs: RouteLeg[];
  totalDistanceMeters: number;
  totalEstimatedMinutes: number;
}

export interface RoutePoint extends GeoPoint {
  id: string;
}

export type RoutingMode = "osrm_foot" | "haversine_fallback";

export interface ResolvedRouteLeg extends RouteLeg {
  routingMode: RoutingMode;
  /** Wegpunkte entlang des Fußwegs (bei Fallback: [from, to] Luftlinie) */
  geometry: GeoPoint[];
  fallbackNotice: string | null;
}

export interface ResolvedRouteSummary extends RouteSummary {
  legs: ResolvedRouteLeg[];
  routingMode: RoutingMode;
  fallbackNotice: string | null;
}

export interface FootLegRouteResult {
  distanceMeters: number;
  geometry: GeoPoint[];
}

/**
 * Austauschbarer Routing-Provider (z.B. OSRM oder Mock in Tests).
 * Liefert null oder wirft einen Fehler, wenn kein Fußweg ermittelt werden kann.
 */
export type FootRoutingProvider = (
  from: GeoPoint,
  to: GeoPoint,
  timeoutMs: number
) => Promise<FootLegRouteResult | null>;

export interface ResolveFootRouteOptions {
  walkSpeedMps?: number;
  provider?: FootRoutingProvider;
  osrmBaseUrl?: string;
  timeoutMs?: number;
}

export const DEFAULT_OSRM_BASE_URL = "https://router.project-osrm.org";
export const HAVERSINE_FALLBACK_NOTICE =
  "Luftlinien-Schätzung (Haversine): kein Fußweg-Routing verfügbar – reale Fußwege sind meist länger.";

/**
 * Erzeugt einen OSRM-Fußweg-Provider (ohne externe Abhängigkeiten).
 */
export function createOsrmFootProvider(
  baseUrl: string = DEFAULT_OSRM_BASE_URL
): FootRoutingProvider {
  const normalizedBase = baseUrl.replace(/\/+$/, "");

  return async (from, to, timeoutMs) => {
    const coords = `${from.lng},${from.lat};${to.lng},${to.lat}`;
    const url = `${normalizedBase}/route/v1/foot/${coords}?overview=full&geometries=geojson`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) {
        return null;
      }
      const data = (await response.json()) as {
        code?: string;
        routes?: Array<{
          distance?: number;
          geometry?: { coordinates?: Array<[number, number]> };
        }>;
      };
      const route = data.routes?.[0];
      if (
        data.code !== "Ok" ||
        !route ||
        typeof route.distance !== "number" ||
        !Number.isFinite(route.distance) ||
        route.distance < 0
      ) {
        return null;
      }

      const rawCoords = route.geometry?.coordinates;
      const geometry: GeoPoint[] =
        Array.isArray(rawCoords) && rawCoords.length >= 2
          ? rawCoords
              .filter(
                (pair) =>
                  Array.isArray(pair) &&
                  typeof pair[0] === "number" &&
                  typeof pair[1] === "number" &&
                  Number.isFinite(pair[0]) &&
                  Number.isFinite(pair[1])
              )
              .map(([lng, lat]) => ({ lat, lng }))
          : [from, to];

      return {
        distanceMeters: route.distance,
        geometry: geometry.length >= 2 ? geometry : [from, to],
      };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  };
}

/**
 * Berechnet die Abendroute als Folge von Teilstrecken (Legs)
 * zwischen aufeinanderfolgenden Häusern, auf Basis der
 * Haversine-Distanz und einer konstanten Gehgeschwindigkeit.
 */
export function calculateRoute(
  housesInOrder: RoutePoint[],
  walkSpeedMps: number = DEFAULT_WALK_SPEED_MPS
): RouteSummary {
  if (housesInOrder.length < 2) {
    return { legs: [], totalDistanceMeters: 0, totalEstimatedMinutes: 0 };
  }

  const legs: RouteLeg[] = [];
  for (let i = 0; i < housesInOrder.length - 1; i++) {
    const from = housesInOrder[i];
    const to = housesInOrder[i + 1];
    const distanceMeters = haversineDistanceMeters(from, to);
    const estimatedWalkMinutes = distanceMeters / walkSpeedMps / 60;
    legs.push({ fromId: from.id, toId: to.id, distanceMeters, estimatedWalkMinutes });
  }

  const totalDistanceMeters = legs.reduce((sum, leg) => sum + leg.distanceMeters, 0);
  const totalEstimatedMinutes = legs.reduce(
    (sum, leg) => sum + leg.estimatedWalkMinutes,
    0
  );

  return { legs, totalDistanceMeters, totalEstimatedMinutes };
}

/**
 * Löst eine Abendroute über echtes Fußweg-Routing (Standard: OSRM foot) auf.
 * Schlägt der Routing-Dienst für eine Teilstrecke fehl, fällt nur diese
 * Teilstrecke sauber auf Haversine-Luftlinie zurück – inklusive Hinweis.
 */
export async function resolveFootRoute(
  housesInOrder: RoutePoint[],
  options: ResolveFootRouteOptions = {}
): Promise<ResolvedRouteSummary> {
  const walkSpeedMps = options.walkSpeedMps ?? DEFAULT_WALK_SPEED_MPS;
  const timeoutMs = options.timeoutMs ?? 4500;
  const provider =
    options.provider ?? createOsrmFootProvider(options.osrmBaseUrl);

  if (housesInOrder.length < 2) {
    return {
      legs: [],
      totalDistanceMeters: 0,
      totalEstimatedMinutes: 0,
      routingMode: "haversine_fallback",
      fallbackNotice: null,
    };
  }

  const legs: ResolvedRouteLeg[] = [];
  let usedFallback = false;

  for (let i = 0; i < housesInOrder.length - 1; i++) {
    const from = housesInOrder[i];
    const to = housesInOrder[i + 1];

    let resolved: FootLegRouteResult | null = null;
    try {
      resolved = await provider(from, to, timeoutMs);
    } catch {
      resolved = null;
    }

    if (
      resolved &&
      typeof resolved.distanceMeters === "number" &&
      Number.isFinite(resolved.distanceMeters) &&
      resolved.distanceMeters >= 0 &&
      resolved.geometry.length >= 2
    ) {
      legs.push({
        fromId: from.id,
        toId: to.id,
        distanceMeters: resolved.distanceMeters,
        estimatedWalkMinutes: resolved.distanceMeters / walkSpeedMps / 60,
        routingMode: "osrm_foot",
        geometry: resolved.geometry,
        fallbackNotice: null,
      });
    } else {
      usedFallback = true;
      const distanceMeters = haversineDistanceMeters(from, to);
      legs.push({
        fromId: from.id,
        toId: to.id,
        distanceMeters,
        estimatedWalkMinutes: distanceMeters / walkSpeedMps / 60,
        routingMode: "haversine_fallback",
        geometry: [
          { lat: from.lat, lng: from.lng },
          { lat: to.lat, lng: to.lng },
        ],
        fallbackNotice: HAVERSINE_FALLBACK_NOTICE,
      });
    }
  }

  const totalDistanceMeters = legs.reduce((sum, leg) => sum + leg.distanceMeters, 0);
  const totalEstimatedMinutes = legs.reduce(
    (sum, leg) => sum + leg.estimatedWalkMinutes,
    0
  );

  return {
    legs,
    totalDistanceMeters,
    totalEstimatedMinutes,
    routingMode: usedFallback ? "haversine_fallback" : "osrm_foot",
    fallbackNotice: usedFallback ? HAVERSINE_FALLBACK_NOTICE : null,
  };
}
