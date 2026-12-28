// tests/gameplayData.test.ts
//
// Prüft die allgemeinen Gameplay-Daten unter data/gameplay/:
// - glossary.json: 20–25 etablierte Begriffe mit vollständigem Schema
// - etiquette_events.json: 8–12 Etikette-Entscheidungen mit 2–3 Optionen,
//   taktischen Deltas und gültigen Verweisen auf das Glossar
// - strikte Trennung von Haus-Rohdaten (keine houseId/lat/lng/guestPolicy)

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import type { GlossaryTerm, EtiquetteDecision, CulturalSource } from "../src/types.js";

const glossary: GlossaryTerm[] = JSON.parse(
  fs.readFileSync(new URL("../../data/gameplay/glossary.json", import.meta.url), "utf8")
);
const etiquetteEvents: EtiquetteDecision[] = JSON.parse(
  fs.readFileSync(
    new URL("../../data/gameplay/etiquette_events.json", import.meta.url),
    "utf8"
  )
);
const sources: CulturalSource[] = JSON.parse(
  fs.readFileSync(new URL("../../data/gameplay/sources.json", import.meta.url), "utf8")
);

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EVENT_ID_PATTERN = /^ETQ_[A-Z0-9_]+$/;

test("glossary.json: 20–25 Begriffe mit eindeutigem, vollständigem Schema", () => {
  assert.ok(Array.isArray(glossary));
  assert.ok(
    glossary.length >= 20 && glossary.length <= 25,
    `Erwartet 20–25 Begriffe, gefunden ${glossary.length}`
  );

  const ids = new Set<string>();
  const terms = new Set<string>();
  const categories = new Set<string>();

  for (const entry of glossary) {
    assert.equal(typeof entry.id, "string");
    assert.match(entry.id, SLUG_PATTERN, `Ungültige Glossar-ID: ${entry.id}`);
    assert.ok(!ids.has(entry.id), `Doppelte Glossar-ID: ${entry.id}`);
    ids.add(entry.id);

    assert.ok(
      typeof entry.term === "string" && entry.term.trim().length > 0,
      `${entry.id}: term fehlt`
    );
    const normalizedTerm = entry.term.trim().toLowerCase();
    assert.ok(!terms.has(normalizedTerm), `Doppelter Begriff: ${entry.term}`);
    terms.add(normalizedTerm);

    assert.ok(
      typeof entry.category === "string" && entry.category.trim().length > 0,
      `${entry.id}: category fehlt`
    );
    categories.add(entry.category.trim());

    assert.ok(
      typeof entry.shortDefinition === "string" &&
        entry.shortDefinition.trim().length >= 20,
      `${entry.id}: shortDefinition zu kurz oder fehlt`
    );
    assert.ok(
      typeof entry.etiquetteTip === "string" && entry.etiquetteTip.trim().length >= 20,
      `${entry.id}: etiquetteTip zu kurz oder fehlt`
    );

    // Es dürfen keine Haus-Rohdaten im Glossar landen
    for (const forbiddenKey of ["houseId", "lat", "lng", "association", "guestPolicy"]) {
      assert.ok(
        !(forbiddenKey in entry),
        `${entry.id}: Rohdatenfeld ${forbiddenKey} ist im Glossar unzulässig`
      );
    }
  }

  // Die im Auftrag genannten Kernbegriffe müssen abgedeckt sein
  for (const requiredId of [
    "adh",
    "bursche",
    "fux",
    "alter-herr",
    "chargierte",
    "comment",
    "kneipe",
    "kommers",
    "couleurbummel",
    "bummelbuch",
    "bierjunge",
    "schmollis",
    "farben-tragen",
    "convent",
    "stafette",
    "pressen",
    "goettinger-runde",
    "farbenbruder",
    "bierehre",
    "bierherrlichkeit",
  ]) {
    assert.ok(ids.has(requiredId), `Kernbegriff ${requiredId} fehlt im Glossar`);
  }

  assert.ok(categories.size >= 4, "Zu wenige unterschiedliche Kategorien");
});

test("etiquette_events.json: 8–12 Entscheidungen mit 2–3 taktischen Optionen", () => {
  assert.ok(Array.isArray(etiquetteEvents));
  assert.ok(
    etiquetteEvents.length >= 8 && etiquetteEvents.length <= 12,
    `Erwartet 8–12 Entscheidungen, gefunden ${etiquetteEvents.length}`
  );

  const glossaryIds = new Set(glossary.map((entry) => entry.id));
  const eventIds = new Set<string>();
  const optionIds = new Set<string>();
  const referencedTermIds = new Set<string>();

  for (const event of etiquetteEvents) {
    assert.match(event.id, EVENT_ID_PATTERN, `Ungültige Event-ID: ${event.id}`);
    assert.ok(!eventIds.has(event.id), `Doppelte Event-ID: ${event.id}`);
    eventIds.add(event.id);

    assert.ok(typeof event.title === "string" && event.title.trim().length > 0);
    assert.ok(
      typeof event.description === "string" && event.description.trim().length >= 20,
      `${event.id}: description zu kurz`
    );

    assert.ok(
      Array.isArray(event.relatedTermIds) && event.relatedTermIds.length > 0,
      `${event.id}: relatedTermIds fehlt`
    );
    for (const termId of event.relatedTermIds) {
      assert.ok(
        glossaryIds.has(termId),
        `${event.id}: unbekannte relatedTermId ${termId}`
      );
      referencedTermIds.add(termId);
    }

    assert.ok(
      Array.isArray(event.options) && event.options.length >= 2 && event.options.length <= 3,
      `${event.id}: erwartet 2–3 Antwortoptionen`
    );

    const reputationDeltas = new Set<number>();

    for (const option of event.options) {
      assert.match(option.id, EVENT_ID_PATTERN, `Ungültige Options-ID: ${option.id}`);
      assert.ok(!optionIds.has(option.id), `Doppelte Options-ID: ${option.id}`);
      optionIds.add(option.id);

      assert.ok(typeof option.label === "string" && option.label.trim().length > 0);
      assert.ok(typeof option.hint === "string" && option.hint.trim().length > 0);
      assert.ok(typeof option.outcome === "string" && option.outcome.trim().length > 0);

      for (const field of ["reputationDelta", "timeCostMinutes", "moodDelta"] as const) {
        assert.equal(
          typeof option[field],
          "number",
          `${option.id}: ${field} muss eine Zahl sein`
        );
        assert.ok(Number.isFinite(option[field]), `${option.id}: ${field} ist nicht finit`);
      }
      assert.ok(
        option.timeCostMinutes > 0 && option.timeCostMinutes <= 90,
        `${option.id}: timeCostMinutes außerhalb 1–90`
      );
      assert.ok(
        option.reputationDelta >= -20 && option.reputationDelta <= 20,
        `${option.id}: reputationDelta unplausibel`
      );
      assert.ok(
        option.moodDelta >= -20 && option.moodDelta <= 20,
        `${option.id}: moodDelta unplausibel`
      );
      if (option.pegelDelta !== undefined) {
        assert.ok(
          typeof option.pegelDelta === "number" &&
            Number.isFinite(option.pegelDelta) &&
            option.pegelDelta >= -100 &&
            option.pegelDelta <= 100,
          `${option.id}: pegelDelta unplausibel`
        );
      }

      reputationDeltas.add(option.reputationDelta);

      assert.ok(
        Array.isArray(option.relatedTermIds) && option.relatedTermIds.length > 0,
        `${option.id}: relatedTermIds fehlt`
      );
      for (const termId of option.relatedTermIds) {
        assert.ok(
          glossaryIds.has(termId),
          `${option.id}: unbekannte relatedTermId ${termId}`
        );
        referencedTermIds.add(termId);
      }
    }

    assert.ok(
      reputationDeltas.size >= 2,
      `${event.id}: die Optionen sollten unterschiedliche Ruf-Auswirkungen haben`
    );
  }

  for (const requiredEventId of ["ETQ_STAFETTE", "ETQ_GOETTINGER_RUNDE"]) {
    assert.ok(
      eventIds.has(requiredEventId),
      `Etikette-Entscheidung ${requiredEventId} fehlt`
    );
  }

  // Jeder Glossarbegriff wird mindestens einmal in einer Entscheidung erklärt
  for (const termId of glossaryIds) {
    assert.ok(
      referencedTermIds.has(termId),
      `Glossarbegriff ${termId} wird in keiner Etikette-Entscheidung referenziert`
    );
  }
});

test("sources.json: kulturelle Hintergrundquellen sind vollständig und mit dem Glossar verknüpft", () => {
  assert.ok(Array.isArray(sources) && sources.length >= 1);
  const sourceIds = new Set<string>();
  for (const source of sources) {
    assert.match(source.id, SLUG_PATTERN, `Ungültige Quellen-ID: ${source.id}`);
    assert.ok(!sourceIds.has(source.id), `Doppelte Quellen-ID: ${source.id}`);
    sourceIds.add(source.id);

    assert.ok(
      typeof source.title === "string" && source.title.trim().length > 0,
      `${source.id}: title fehlt`
    );
    assert.ok(
      typeof source.note === "string" && source.note.trim().length >= 20,
      `${source.id}: note zu kurz oder fehlt`
    );
    if (source.url !== undefined) {
      assert.match(source.url, /^https:\/\//, `${source.id}: URL muss HTTPS sein`);
    }
    assert.ok(
      source.url !== undefined || source.file !== undefined,
      `${source.id}: weder URL noch Dateiverweis hinterlegt`
    );
  }

  // Nur die Gutenberg-Quelle zum Bier-Comment und der Couleur-Shop sind angebunden
  assert.ok(sourceIds.has("gerlach-biercomment"));
  assert.ok(sourceIds.has("couleurfetisch-shop"));
  assert.equal(sources.length, 2, "Erwartet: nur couleurfetisch.de und Allgemeiner deutscher Bier-Comment");

  let linkedTerms = 0;
  for (const entry of glossary) {
    if (entry.sourceIds === undefined) continue;
    assert.ok(Array.isArray(entry.sourceIds), `${entry.id}: sourceIds muss ein Array sein`);
    assert.ok(entry.sourceIds.length > 0, `${entry.id}: sourceIds darf nicht leer sein`);
    for (const sourceId of entry.sourceIds) {
      assert.ok(
        sourceIds.has(sourceId),
        `${entry.id}: unbekannte Quellen-ID ${sourceId}`
      );
    }
    linkedTerms += 1;
  }
  assert.ok(linkedTerms >= 1, "Mindestens ein Glossarbegriff sollte eine Quelle referenzieren");
});

test("data/gameplay bleibt strikt frei von Haus-Rohdaten", () => {
  const combined = JSON.stringify({ glossary, etiquetteEvents, sources });
  assert.doesNotMatch(combined, /TEST_HOUSE/);
  assert.doesNotMatch(combined, /"houseId"/);
  assert.doesNotMatch(combined, /"lat"|"lng"/);
  assert.doesNotMatch(combined, /"association"|"guestPolicy"/);
  assert.doesNotMatch(combined, /"sourceRef"|"sourceType"/);
  assert.doesNotMatch(combined, /"address"|"street"|"wappen"/i);
});
