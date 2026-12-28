// src/types.ts
//
// Strikte Trennung der drei Datenebenen:
// 1) Rohdaten (VerifiedHouse)      -> houses_verified.json
// 2) Stadt-Konfiguration (CityConfig) -> city_config.json
// 3) Spiel-Overlay (HouseGameplayOverlay) -> gameplay_state.json
//
// Wichtig: Felder, die nicht aus dem verifizierten lokalen Datensatz
// (Basis: muffix/couleurbummel) stammen, sind null oder tragen das
// Flag verified: false. Es werden an keiner Stelle reale Namen,
// Adressen, Farben oder Wappen erfunden.

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface CityConfig {
  /** stabile, slug-artige ID, z.B. "goettingen" */
  id: string;
  /** Anzeigename der Stadt */
  name: string;
  /** kurzer, neutraler Kultur-/Stadtraum-Hinweis (keine Hausdaten) */
  context: string;
  bounds: {
    northEast: GeoPoint;
    southWest: GeoPoint;
  };
  center: GeoPoint;
  /**
   * ID des Hauses, mit dem ein neues Spiel in dieser Stadt startet.
   * null, solange kein verifiziertes Starthaus feststeht.
   */
  startHouseId: string | null;
  /** Referenz/Pfad auf das Kartenmaterial-Asset dieser Stadt */
  mapAssetRef: string;
}

/**
 * Eintrag der zentralen Stadt-Registry (data/cities/index.json).
 * Pfade sind relativ zum data/-Verzeichnis; null bedeutet: keine Datei
 * vorhanden (z.B. noch keine verifizierten Hausdaten importiert).
 */
export interface CityRegistryEntry {
  id: string;
  name: string;
  config: string;
  verifiedHouses: string | null;
  candidates: string | null;
}

export interface CityRegistry {
  defaultCityId: string;
  cities: CityRegistryEntry[];
}

export type GuestPolicy = "open" | "closed" | "by_invitation";

/**
 * Herkunft eines Eintrags. Nur "local_verified_dataset" darf jemals zu
 * verified: true führen (d.h. dein eigener, geprüfter muffix/couleurbummel-
 * Export). Alles andere ist Kandidatenmaterial, das vor Nutzung im echten
 * Spielbetrieb manuell gegengeprüft und bewusst umgestuft werden muss.
 */
export type SourceType =
  | "local_verified_dataset"
  | "web_research_cross_verified"
  | "web_research_single_source"
  | "test_fixture";

export interface VerifiedHouse {
  /** stabile ID, z.B. "GOE_0001" oder in Tests "TEST_HOUSE_01" */
  id: string;
  /** Fremdschlüssel auf CityConfig.id */
  cityId: string;
  /** null, falls (noch) nicht verifiziert */
  name: string | null;
  lat: number | null;
  lng: number | null;
  /** Name der Verbindung, ausschließlich falls verifiziert, sonst null */
  association: string | null;
  guestPolicy: GuestPolicy | null;
  /** Referenz auf die Quelle im lokalen Datensatz (z.B. Datensatz-ID/Zeile) */
  sourceRef: string | null;
  /** Herkunftsklasse, siehe SourceType */
  sourceType: SourceType;
  /** true ausschließlich, wenn aus local_verified_dataset bestätigt */
  verified: boolean;
}

export interface HouseGameplayOverlay {
  /** Fremdschlüssel auf VerifiedHouse.id */
  houseId: string;
  /** 0-100 */
  reputation: number;
  visitedCount: number;
  /** IDs von Etikette-/Traditions-Events, die an diesem Haus auslösbar sind */
  availableEvents: string[];
  notes: string | null;
}

/**
 * Allgemeiner Glossarbegriff aus dem Verbindungsleben.
 * Bewusst unabhängig von konkreten Häusern/Verbindungen: nur etablierte
 * Begriffe und allgemeine Etikette-Hinweise, keine erfundenen Rohdaten.
 */
export interface GlossaryTerm {
  id: string;
  term: string;
  category: string;
  shortDefinition: string;
  etiquetteTip: string;
  /** IDs aus data/gameplay/sources.json, die diesen Begriff stützen. */
  sourceIds?: string[];
}

/** Hintergrundquelle für Glossar- und Kommentarbegriffe (keine Hausdaten). */
export interface CulturalSource {
  id: string;
  title: string;
  author?: string;
  publisher?: string;
  edition?: string;
  url?: string;
  provider?: string;
  file?: string;
  note: string;
}

/**
 * Eine taktische Antwort auf eine allgemeine Etikette-Entscheidung.
 * timeCostMinutes beeinflusst das Zeitbudget des Abends.
 */
export interface EtiquetteOption {
  id: string;
  label: string;
  hint: string;
  reputationDelta: number;
  timeCostMinutes: number;
  moodDelta: number;
  pegelDelta?: number;
  outcome: string;
  relatedTermIds: string[];
}

/**
 * Allgemeine Etikette-Entscheidung für einen Haus-Stopp.
 * relatedTermIds verweisen ausschließlich auf data/gameplay/glossary.json.
 */
export interface EtiquetteDecision {
  id: string;
  title: string;
  description: string;
  relatedTermIds: string[];
  options: EtiquetteOption[];
}
