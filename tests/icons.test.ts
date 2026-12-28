// tests/icons.test.ts
//
// Prüft den abhängigkeitsfreien Inline-SVG-Iconsatz unter public/icons.js:
// - jede Etikette-Entscheidung und jede Antwortoption hat ein eigenes Icon
// - die Icons sind gültige, generische SVGs ohne externe Abhängigkeiten
// - unbekannte IDs fallen sauber auf das Default-Icon zurück

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import type { EtiquetteDecision } from "../src/types.js";

const etiquetteEvents: EtiquetteDecision[] = JSON.parse(
  fs.readFileSync(
    new URL("../../data/gameplay/etiquette_events.json", import.meta.url),
    "utf8"
  )
);

const icons = await import(
  new URL("../../public/icons.js", import.meta.url).href
);

test("icons.js: jede Entscheidung und Option hat ein eigenes SVG-Icon", () => {
  const iconNames: string[] = icons.ICON_NAMES;
  assert.ok(Array.isArray(iconNames) && iconNames.length > 0);
  assert.ok(iconNames.includes("default"));

  for (const event of etiquetteEvents) {
    const eventIcon = icons.getEventIconName(event.id);
    assert.notEqual(eventIcon, "default", `${event.id}: kein eigenes Event-Icon`);
    assert.ok(iconNames.includes(eventIcon), `${event.id}: unbekanntes Icon ${eventIcon}`);

    const eventSvg = icons.renderIcon(eventIcon, "event-icon-svg");
    assert.match(eventSvg, /^<svg /, `${event.id}: Event-Icon ist kein SVG`);
    assert.match(eventSvg, /viewBox="0 0 48 48"/);
    assert.match(eventSvg, /class="icon-anim icon-anim-/, `${event.id}: Icon ist nicht animiert`);
    assert.doesNotMatch(eventSvg, /undefined/);

    for (const option of event.options) {
      const optionIcon = icons.getOptionIconName(option.id);
      assert.notEqual(optionIcon, "default", `${option.id}: kein eigenes Options-Icon`);
      assert.ok(
        iconNames.includes(optionIcon),
        `${option.id}: unbekanntes Icon ${optionIcon}`
      );

      const optionSvg = icons.renderIcon(optionIcon, "choice-icon-svg");
      assert.match(optionSvg, /^<svg /, `${option.id}: Options-Icon ist kein SVG`);
      assert.match(optionSvg, /viewBox="0 0 48 48"/);
      assert.doesNotMatch(optionSvg, /undefined/);
    }
  }
});

test("icons.js: bewegte 2D-Szenen für alle Entscheidungen", () => {
  const sceneNames: string[] = icons.SCENE_NAMES;
  assert.ok(Array.isArray(sceneNames) && sceneNames.length > 0);
  assert.ok(sceneNames.includes("default"));

  for (const event of etiquetteEvents) {
    const sceneName = icons.getEventSceneName(event.id);
    assert.notEqual(sceneName, "default", `${event.id}: keine eigene Szene`);
    assert.ok(sceneNames.includes(sceneName), `${event.id}: unbekannte Szene ${sceneName}`);

    const sceneSvg = icons.renderScene(sceneName);
    assert.match(sceneSvg, /^<svg /, `${event.id}: Szene ist kein SVG`);
    assert.match(sceneSvg, /viewBox="0 0 240 96"/);
    assert.match(sceneSvg, /class="scene-/, `${event.id}: Szene enthält keine animierten Elemente`);
    assert.doesNotMatch(sceneSvg, /undefined/);
  }
});

test("icons.js: unbekannte IDs fallen auf das Default-Icon zurück", () => {
  assert.equal(icons.getEventIconName("ETQ_UNBEKANNT"), "default");
  assert.equal(icons.getOptionIconName("ETQ_UNBEKANNT_OPTION"), "default");
  assert.equal(icons.getEventSceneName("ETQ_UNBEKANNT"), "default");
  assert.match(icons.renderIcon("nicht-vorhanden"), /^<svg /);
  assert.match(icons.renderScene("nicht-vorhanden"), /^<svg /);
});
