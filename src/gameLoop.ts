// src/gameLoop.ts
//
// MVP-Loop:
//   1. Spieler wählt beliebig viele Häuser aus dem verifizierten Set der
//      Stadt (mindestens 1) und eine Beginn-Uhrzeit.
//   2. Route + Gehzeit wird über Fußweg-Routing oder Haversine-Fallback
//      berechnet.
//   3. Beim Erreichen jedes Hauses: Etikette-/Traditions-Event (falls
//      am Haus hinterlegt) auslösen, Ruf, Stimmung, Pegel sowie
//      Bummelbuch-Eintrag inkl. Feedback aktualisieren.

import type { VerifiedHouse, HouseGameplayOverlay } from "./types.js";
import {
  calculateRoute,
  DEFAULT_WALK_SPEED_MPS,
  type RouteSummary,
  type RoutePoint,
} from "./geo.js";

export type DayPhase = "abenddaemmerung" | "abend" | "nacht";

export const DEFAULT_VISIT_DURATION_MINUTES = 35;
export const DEFAULT_INITIAL_MOOD = 60;
export const DEFAULT_INITIAL_PEGEL = 0;
export const DEFAULT_START_MINUTE_OF_DAY = 19 * 60 + 30;

export interface EveningScheduleState {
  startMinuteOfDay: number;
  currentMinuteOfDay: number;
  elapsedMinutes: number;
  phase: DayPhase;
}

export interface PlayerEveningState {
  /** 0-100 */
  mood: number;
  /** 0-100 (abstrakter Pegel-Index) */
  pegel: number;
}

export interface EtiquetteEvent {
  id: string;
  houseId: string;
  title: string;
  description: string;
  /** Veränderung des Rufs bei Auslösung, z.B. -10 .. +10 */
  reputationDelta: number;
  /** Optionale Veränderung der Stimmung (0-100) */
  moodDelta?: number;
  /** Optionale Veränderung des Pegel-Index (0-100) */
  pegelDelta?: number;
  /** Optionale Aufenthaltsdauer in Minuten (Standard: 35 min) */
  durationMinutes?: number;
}

export interface VisitFeedback {
  reputationDelta: number;
  moodDelta: number;
  pegelDelta: number;
  reputationAfter: number;
  moodAfter: number;
  pegelAfter: number;
  summary: string;
}

export interface BummelbuchEntry {
  houseId: string;
  timestamp: string; // ISO-8601
  eventId: string | null;
  reputationAfter: number;
  moodAfter: number;
  pegelAfter: number;
  timeOfDay: string;
  travelMinutes: number;
  durationMinutes: number;
  feedback: VisitFeedback;
}

export interface GameSessionState {
  cityId: string;
  route: VerifiedHouse[];
  routeSummary: RouteSummary;
  overlays: Map<string, HouseGameplayOverlay>;
  bummelbuch: BummelbuchEntry[];
  schedule: EveningScheduleState;
  player: PlayerEveningState;
  defaultVisitDurationMinutes: number;
}

export interface StartEveningSessionOptions {
  walkSpeedMps?: number;
  routeSummary?: RouteSummary;
  /** Beginn des Abends als Minute des Tages (0–1439), Standard 19:30. */
  startMinuteOfDay?: number;
  initialMood?: number;
  initialPegel?: number;
  defaultVisitDurationMinutes?: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function signed(value: number): string {
  return value > 0 ? `+${value}` : `${value}`;
}

export function formatTimeOfDay(minuteOfDay: number): string {
  const normalized = ((Math.round(minuteOfDay) % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function getDayPhase(minuteOfDay: number): DayPhase {
  const normalized = ((minuteOfDay % 1440) + 1440) % 1440;
  if (normalized >= 17 * 60 && normalized < 20 * 60) {
    return "abenddaemmerung";
  }
  if (normalized >= 20 * 60 && normalized < 22 * 60) {
    return "abend";
  }
  return "nacht";
}

function buildVisitFeedback(
  reputationDelta: number,
  moodDelta: number,
  pegelDelta: number,
  reputationAfter: number,
  moodAfter: number,
  pegelAfter: number
): VisitFeedback {
  const parts: string[] = [
    `Ruf ${signed(reputationDelta)} (${reputationAfter})`,
    `Stimmung ${signed(moodDelta)} (${moodAfter})`,
    `Pegel ${signed(pegelDelta)} (${pegelAfter})`,
  ];

  if (pegelAfter >= 75) {
    parts.push("Hoher Pegel – ruhig etwas langsamer angehen.");
  } else if (moodAfter >= 80) {
    parts.push("Starke Stimmung für den weiteren Abend.");
  } else if (moodAfter <= 30) {
    parts.push("Die Stimmung ist gedrückt.");
  }

  return {
    reputationDelta,
    moodDelta,
    pegelDelta,
    reputationAfter,
    moodAfter,
    pegelAfter,
    summary: parts.join(" · "),
  };
}

/**
 * Wählt beliebig viele (mindestens 1) verifizierte Häuser der angegebenen
 * Stadt für die Abendroute aus. Wirft bei ungültiger Auswahl (leer,
 * Duplikate, fremde Stadt, fehlende/ungültige Koordinaten, nicht verifiziert).
 */
export function selectEveningRoute(
  availableHouses: VerifiedHouse[],
  chosenIds: string[],
  cityId: string
): VerifiedHouse[] {
  if (chosenIds.length < 1) {
    throw new Error("Eine Abendroute braucht mindestens 1 Haus.");
  }
  if (new Set(chosenIds).size !== chosenIds.length) {
    throw new Error("Doppelte Hausauswahl ist nicht erlaubt.");
  }

  return chosenIds.map((id) => {
    const house = availableHouses.find((h) => h.id === id);
    if (!house) {
      throw new Error(`Haus ${id} nicht im verifizierten Set gefunden.`);
    }
    if (house.cityId !== cityId) {
      throw new Error(`Haus ${id} gehört nicht zu Stadt ${cityId}.`);
    }
    if (!house.verified) {
      throw new Error(`Haus ${id} ist nicht verifiziert.`);
    }
    if (
      typeof house.lat !== "number" ||
      typeof house.lng !== "number" ||
      !Number.isFinite(house.lat) ||
      !Number.isFinite(house.lng) ||
      house.lat < -90 ||
      house.lat > 90 ||
      house.lng < -180 ||
      house.lng > 180
    ) {
      throw new Error(`Haus ${id} hat keine gültigen Koordinaten.`);
    }
    return house;
  });
}

export function startEveningSession(
  cityId: string,
  route: VerifiedHouse[],
  overlays: Map<string, HouseGameplayOverlay>,
  options: StartEveningSessionOptions = {}
): GameSessionState {
  const points: RoutePoint[] = route.map((h) => ({
    id: h.id,
    lat: h.lat as number,
    lng: h.lng as number,
  }));

  const requestedStart = options.startMinuteOfDay;
  const startMinuteOfDay = Number.isFinite(requestedStart)
    ? ((Math.round(requestedStart as number) % 1440) + 1440) % 1440
    : DEFAULT_START_MINUTE_OF_DAY;
  const routeSummary =
    options.routeSummary ??
    calculateRoute(points, options.walkSpeedMps ?? DEFAULT_WALK_SPEED_MPS);

  return {
    cityId,
    route,
    routeSummary,
    overlays,
    bummelbuch: [],
    schedule: {
      startMinuteOfDay,
      currentMinuteOfDay: startMinuteOfDay,
      elapsedMinutes: 0,
      phase: getDayPhase(startMinuteOfDay),
    },
    player: {
      mood: clamp(options.initialMood ?? DEFAULT_INITIAL_MOOD, 0, 100),
      pegel: clamp(options.initialPegel ?? DEFAULT_INITIAL_PEGEL, 0, 100),
    },
    defaultVisitDurationMinutes:
      options.defaultVisitDurationMinutes ?? DEFAULT_VISIT_DURATION_MINUTES,
  };
}

/**
 * Wird aufgerufen, wenn der Spieler ein Haus der Route erreicht.
 * Löst – sofern am Haus verfügbar – ein Etikette-/Traditions-Event
 * aus, aktualisiert Ruf, Stimmung, Pegel und Bummelbuch.
 * Lässt die übergebenen Input-Objekte unverändert.
 */
export interface EveningScoreBreakdown {
  score: number;
  reputationAvg: number;
  mood: number;
  pegel: number;
}

/**
 * Berechnet einen deterministischen Highscore (0-100) für einen
 * abgeschlossenen Abend:
 *   Ruf 50 %, Stimmung 35 %, Maßhalten (100 - Pegel) 15 %.
 */
export function calculateEveningScore(
  session: GameSessionState
): EveningScoreBreakdown {
  const visits = session.bummelbuch;
  const reputationAvg =
    visits.length > 0
      ? Math.round(
          visits.reduce((sum, entry) => sum + entry.reputationAfter, 0) /
            visits.length
        )
      : 0;
  const mood = Math.round(session.player.mood);
  const pegel = Math.round(session.player.pegel);
  const moderation = 100 - pegel;
  const score = Math.round(
    reputationAvg * 0.5 + mood * 0.35 + moderation * 0.15
  );

  return {
    score: Math.max(0, Math.min(100, score)),
    reputationAvg,
    mood,
    pegel,
  };
}

export function arriveAtHouse(
  session: GameSessionState,
  houseId: string,
  availableEvents: EtiquetteEvent[],
  now: () => string = () => new Date().toISOString()
): GameSessionState {
  const routeIndex = session.route.findIndex((h) => h.id === houseId);
  if (routeIndex === -1) {
    throw new Error(`Haus ${houseId} ist nicht Teil der aktuellen Route.`);
  }
  if (session.bummelbuch.some((entry) => entry.houseId === houseId)) {
    throw new Error(`Haus ${houseId} wurde in dieser Session bereits besucht.`);
  }

  const overlay = session.overlays.get(houseId);
  if (!overlay) {
    throw new Error(`Kein Gameplay-Overlay für Haus ${houseId} vorhanden.`);
  }

  const event = availableEvents.find(
    (e) => e.houseId === houseId && overlay.availableEvents.includes(e.id)
  );

  // Gehzeit vom vorherigen besuchten Haus addieren (sofern ein Leg existiert)
  let travelMinutes = 0;
  if (session.bummelbuch.length > 0) {
    const prevHouseId = session.bummelbuch[session.bummelbuch.length - 1].houseId;
    const directLeg = session.routeSummary.legs.find(
      (leg) => leg.fromId === prevHouseId && leg.toId === houseId
    );
    travelMinutes = directLeg?.estimatedWalkMinutes ?? 0;
  }

  const durationMinutes =
    event?.durationMinutes ?? session.defaultVisitDurationMinutes;

  const newElapsed = session.schedule.elapsedMinutes + travelMinutes + durationMinutes;
  const newCurrentMinute = session.schedule.startMinuteOfDay + newElapsed;

  const updatedSchedule: EveningScheduleState = {
    ...session.schedule,
    currentMinuteOfDay: newCurrentMinute,
    elapsedMinutes: newElapsed,
    phase: getDayPhase(newCurrentMinute),
  };

  const newReputation = clamp(
    overlay.reputation + (event?.reputationDelta ?? 0),
    0,
    100
  );
  const newMood = clamp(session.player.mood + (event?.moodDelta ?? 0), 0, 100);
  const newPegel = clamp(session.player.pegel + (event?.pegelDelta ?? 0), 0, 100);

  const feedback = buildVisitFeedback(
    newReputation - overlay.reputation,
    newMood - session.player.mood,
    newPegel - session.player.pegel,
    newReputation,
    newMood,
    newPegel
  );

  const updatedOverlay: HouseGameplayOverlay = {
    ...overlay,
    reputation: newReputation,
    visitedCount: overlay.visitedCount + 1,
  };

  const newOverlays = new Map(session.overlays);
  newOverlays.set(houseId, updatedOverlay);

  const entry: BummelbuchEntry = {
    houseId,
    timestamp: now(),
    eventId: event?.id ?? null,
    reputationAfter: newReputation,
    moodAfter: newMood,
    pegelAfter: newPegel,
    timeOfDay: formatTimeOfDay(newCurrentMinute),
    travelMinutes,
    durationMinutes,
    feedback,
  };

  return {
    ...session,
    overlays: newOverlays,
    bummelbuch: [...session.bummelbuch, entry],
    schedule: updatedSchedule,
    player: {
      mood: newMood,
      pegel: newPegel,
    },
  };
}
