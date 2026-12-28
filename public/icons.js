// public/icons.js
//
// Kleiner, abhängigkeitsfreier Inline-SVG-Iconsatz für Handlungen und
// Tätigkeiten im Couleurbummel. Alle Icons nutzen currentColor und sind
// bewusst generisch (keine realen Wappen, Farben oder Hausdaten).

const BASE_ATTRS =
  'viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';

const ICON_BODIES = {
  greeting: `
    <rect x="7" y="7" width="16" height="34" rx="2" fill="currentColor" fill-opacity="0.12"/>
    <circle cx="19" cy="25" r="1.3" fill="currentColor" stroke="none"/>
    <path d="M30 20c2-3 5-4 8-2l4 2v11l-5 2c-3 1-5 0-7-2l-4-4"/>
    <path d="M30 14l-4-3M35 12V7M41 13l3-4"/>
  `,
  people: `
    <circle cx="17" cy="16" r="5" fill="currentColor" fill-opacity="0.12"/>
    <path d="M7 38c1-8 5-12 10-12s9 4 10 12"/>
    <circle cx="33" cy="19" r="4"/>
    <path d="M27 37c1-6 4-9 8-9 4 0 7 3 8 9"/>
  `,
  table: `
    <path d="M8 24h32M12 24v14M36 24v14"/>
    <rect x="19" y="10" width="9" height="12" rx="1.5" fill="currentColor" fill-opacity="0.12"/>
    <path d="M23.5 10v12M19 22h9"/>
    <path d="M6 34h8M34 34h8"/>
  `,
  toast: `
    <path d="M9 12l9 2-3 17-9-2z" fill="currentColor" fill-opacity="0.12"/>
    <path d="M39 12l-9 2 3 17 9-2z" fill="currentColor" fill-opacity="0.12"/>
    <path d="M15 31l-2 8M33 31l2 8"/>
    <path d="M22 16l2-2M26 20l2-2"/>
  `,
  ribbon: `
    <path d="M24 14c-5-8-14-6-14 2 0 5 6 7 14 8 8-1 14-3 14-8 0-8-9-10-14-2z" fill="currentColor" fill-opacity="0.12"/>
    <path d="M24 24v16M19 40l5-5 5 5"/>
    <circle cx="24" cy="24" r="2.5" fill="currentColor"/>
  `,
  book: `
    <path d="M24 14c-4-3-9-4-15-3v23c6-1 11 0 15 3 4-3 9-4 15-3V11c-6-1-11 0-15 3z" fill="currentColor" fill-opacity="0.12"/>
    <path d="M24 14v23M31 18l7-7 4 4-7 7-5 1z"/>
  `,
  banner: `
    <path d="M12 8v34M12 10h24l-4 7 4 7H12" fill="currentColor" fill-opacity="0.12"/>
    <path d="M8 42h8"/>
  `,
  speech: `
    <path d="M8 10h20a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H18l-6 5v-5h-4a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4z" fill="currentColor" fill-opacity="0.12"/>
    <path d="M20 15v5M20 23v.5"/>
    <path d="M30 22h10a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-3v4l-5-4h-2a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4z"/>
  `,
  relay: `
    <rect x="6" y="14" width="8" height="18" rx="1.5" fill="currentColor" fill-opacity="0.12"/>
    <rect x="20" y="14" width="8" height="18" rx="1.5" fill="currentColor" fill-opacity="0.12"/>
    <rect x="34" y="14" width="8" height="18" rx="1.5" fill="currentColor" fill-opacity="0.12"/>
    <path d="M10 32v4M24 32v4M38 32v4"/>
    <path d="M8 40h32M36 36l4 4-4 4"/>
  `,
  "three-glasses": `
    <rect x="20" y="6" width="8" height="14" rx="1.5" fill="currentColor" fill-opacity="0.12"/>
    <rect x="8" y="22" width="8" height="14" rx="1.5" fill="currentColor" fill-opacity="0.12"/>
    <rect x="32" y="22" width="8" height="14" rx="1.5" fill="currentColor" fill-opacity="0.12"/>
    <path d="M24 20v8M12 36v4M36 36v4M24 28l-12-6M24 28l12-6"/>
  `,
  ask: `
    <circle cx="24" cy="24" r="17" fill="currentColor" fill-opacity="0.12"/>
    <path d="M18 19a6 6 0 1 1 10 4c-2 1-4 2-4 5"/>
    <circle cx="24" cy="34" r="1.5" fill="currentColor" stroke="none"/>
  `,
  hurry: `
    <circle cx="24" cy="24" r="16" fill="currentColor" fill-opacity="0.12"/>
    <path d="M24 14v10l6 4"/>
    <path d="M6 18h8M4 24h8M6 30h8"/>
  `,
  talk: `
    <path d="M7 12h22a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H17l-6 5v-5H7a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4z" fill="currentColor" fill-opacity="0.12"/>
    <path d="M14 21h12M14 25h8"/>
    <path d="M30 20h9a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-2v4l-5-4h-2a4 4 0 0 1-4-4v-8a4 4 0 0 1 4-4z"/>
  `,
  group: `
    <circle cx="24" cy="15" r="5" fill="currentColor" fill-opacity="0.12"/>
    <path d="M14 38c1-7 5-11 10-11s9 4 10 11"/>
    <circle cx="10" cy="20" r="4"/>
    <path d="M3 36c1-5 3-8 7-8 2 0 4 1 5 2"/>
    <circle cx="38" cy="20" r="4"/>
    <path d="M45 36c-1-5-3-8-7-8-2 0-4 1-5 2"/>
  `,
  wait: `
    <path d="M14 8h20M14 40h20M17 8c0 8 7 10 7 16 0-6 7-8 7-16M17 40c0-8 7-10 7-16 0 6 7 8 7 16" fill="currentColor" fill-opacity="0.08"/>
  `,
  round: `
    <rect x="13" y="10" width="14" height="24" rx="2" fill="currentColor" fill-opacity="0.12"/>
    <path d="M27 16h4a4 4 0 0 1 0 8h-4"/>
    <path d="M17 14v4M23 14v4"/>
    <circle cx="35" cy="34" r="7" fill="currentColor" fill-opacity="0.12"/>
    <path d="M35 30v8M32 34h6"/>
  `,
  warning: `
    <path d="M24 7l18 32H6z" fill="currentColor" fill-opacity="0.12"/>
    <path d="M24 19v9"/>
    <circle cx="24" cy="33" r="1.5" fill="currentColor" stroke="none"/>
  `,
  handshake: `
    <path d="M8 22l8-6 8 4 6-2 10 6" fill="currentColor" fill-opacity="0.12"/>
    <path d="M12 30l8 6 5-3 5 3 10-8"/>
    <path d="M22 20l6 6M28 18l6 6"/>
  `,
  beer: `
    <path d="M13 14h18v24a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3z" fill="currentColor" fill-opacity="0.12"/>
    <path d="M31 20h4a4 4 0 0 1 0 8h-4"/>
    <path d="M13 14c0-4 4-6 8-4 2-3 8-2 8 2 2 0 3 1 2 2"/>
    <path d="M18 24v8M25 24v8"/>
  `,
  stamp: `
    <path d="M16 30h16v6H16z" fill="currentColor" fill-opacity="0.12"/>
    <path d="M19 30v-4c0-3 2-4 2-8 0-3 2-5 3-5s3 2 3 5c0 4 2 5 2 8v4"/>
    <path d="M12 40h24"/>
  `,
  calendar: `
    <rect x="8" y="10" width="32" height="30" rx="3" fill="currentColor" fill-opacity="0.12"/>
    <path d="M8 18h32M16 7v6M32 7v6"/>
    <path d="M16 28l5 5 11-11"/>
  `,
  clock: `
    <circle cx="24" cy="24" r="17" fill="currentColor" fill-opacity="0.12"/>
    <path d="M24 13v11l7 5"/>
  `,
  megaphone: `
    <path d="M8 22v6l8 2 16 8V10L16 20z" fill="currentColor" fill-opacity="0.12"/>
    <path d="M32 18c4 1 6 4 6 6s-2 5-6 6"/>
    <path d="M14 31l2 8h5l-1-8"/>
  `,
  water: `
    <path d="M24 5c2 3 4 5 4 7a4 4 0 0 1-8 0c0-2 2-4 4-7z" fill="currentColor" fill-opacity="0.12"/>
    <path d="M14 20h20l-2 20a3 3 0 0 1-3 2H19a3 3 0 0 1-3-2z" fill="currentColor" fill-opacity="0.08"/>
    <path d="M15 30c3-2 6 2 9 0s6 2 9 0"/>
  `,
  default: `
    <path d="M24 6l5 13 13 5-13 5-5 13-5-13-13-5 13-5z" fill="currentColor" fill-opacity="0.12"/>
  `,
};

// --- Bewegte 2D-Szenen -------------------------------------------------------
// Größere, animierte Inline-SVG-Vignetten für die Etikette-Karten. Die Bewegung
// kommt ausschließlich aus CSS-Keyframes in public/styles.css und respektiert
// prefers-reduced-motion.

const SCENE_ATTRS =
  'viewBox="0 0 240 96" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';

function sceneFrame(content) {
  return `
    <rect class="scene-bg" x="1" y="1" width="238" height="94" rx="14" fill="currentColor" fill-opacity="0.05"/>
    <path class="scene-ground" d="M22 82h196" stroke="currentColor" stroke-opacity="0.28"/>
    ${content}
  `;
}

function sceneSparkles() {
  return `
    <g fill="currentColor" stroke="none">
      <circle class="scene-spark scene-spark-1" cx="48" cy="26" r="2.6"/>
      <circle class="scene-spark scene-spark-2" cx="192" cy="34" r="2.2"/>
      <path class="scene-spark scene-spark-3" d="M190 18l2.2 5.8 5.8 2.2-5.8 2.2-2.2 5.8-2.2-5.8-5.8-2.2 5.8-2.2z"/>
    </g>
  `;
}

function sceneBubbles() {
  return `
    <g fill="currentColor" stroke="none">
      <circle class="scene-bubble scene-bubble-1" cx="60" cy="58" r="3" fill-opacity="0.35"/>
      <circle class="scene-bubble scene-bubble-2" cx="182" cy="52" r="2.4" fill-opacity="0.3"/>
      <circle class="scene-bubble scene-bubble-3" cx="74" cy="42" r="2" fill-opacity="0.28"/>
    </g>
  `;
}

function sceneWaves() {
  return `
    <g class="scene-waves">
      <path class="scene-wave scene-wave-left" d="M34 54c-7-4-9-11-5-17"/>
      <path class="scene-wave scene-wave-right" d="M206 54c7-4 9-11 5-17"/>
    </g>
  `;
}

function sceneIcon(iconName, { scale = 1.3, y = 14 } = {}) {
  const body = ICON_BODIES[iconName] ?? ICON_BODIES.default;
  const size = 48 * scale;
  const x = (240 - size) / 2;
  return `<g transform="translate(${x.toFixed(1)} ${y}) scale(${scale})"><g class="scene-icon-float">${body}</g></g>`;
}

function sceneBeerGlass(x, y, scale, className) {
  return `<g transform="translate(${x} ${y}) scale(${scale})"><g class="${className}">${ICON_BODIES.beer}</g></g>`;
}

function genericScene(iconName, extras = {}) {
  return sceneFrame(`
    ${extras.waves ? sceneWaves() : ""}
    ${sceneIcon(iconName, { scale: extras.scale ?? 1.3, y: extras.y ?? 14 })}
    ${extras.sparkles === false ? "" : sceneSparkles()}
    ${extras.bubbles ? sceneBubbles() : ""}
  `);
}

function threeGlassesScene() {
  return sceneFrame(`
    ${sceneBeerGlass(34, 20, 1.05, "scene-glass scene-glass-left")}
    ${sceneBeerGlass(96, 10, 1.25, "scene-glass scene-glass-center")}
    ${sceneBeerGlass(162, 20, 1.05, "scene-glass scene-glass-right")}
    ${sceneSparkles()}
  `);
}

function relayScene() {
  return sceneFrame(`
    ${sceneBeerGlass(32, 24, 0.95, "scene-glass scene-glass-left")}
    ${sceneBeerGlass(96, 24, 0.95, "scene-glass scene-glass-center")}
    ${sceneBeerGlass(160, 24, 0.95, "scene-glass scene-glass-right")}
    <path class="scene-arrow" d="M34 86h172" stroke="currentColor" stroke-opacity="0.5" stroke-dasharray="5 8"/>
    <circle class="scene-baton" cx="40" cy="86" r="3.5" fill="currentColor" stroke="none"/>
  `);
}

function bookScene() {
  return sceneFrame(`
    ${sceneIcon("book", { scale: 1.3, y: 14 })}
    <path class="scene-page scene-page-1" d="M84 34c8-5 18-5 26 0"/>
    <path class="scene-page scene-page-2" d="M130 34c8-5 18-5 26 0"/>
    ${sceneSparkles()}
  `);
}

const SCENE_BODIES = {
  greeting: genericScene("greeting", { waves: true }),
  people: genericScene("people"),
  table: genericScene("table", { bubbles: true }),
  toast: threeGlassesScene(),
  ribbon: genericScene("ribbon"),
  book: bookScene(),
  banner: genericScene("banner", { waves: true }),
  speech: genericScene("speech"),
  relay: relayScene(),
  "three-glasses": threeGlassesScene(),
  ask: genericScene("ask"),
  hurry: genericScene("hurry"),
  talk: genericScene("talk"),
  group: genericScene("group"),
  wait: genericScene("wait"),
  round: genericScene("round", { bubbles: true }),
  warning: genericScene("warning"),
  handshake: genericScene("handshake"),
  beer: genericScene("beer", { bubbles: true }),
  stamp: genericScene("stamp"),
  calendar: genericScene("calendar"),
  clock: genericScene("clock"),
  megaphone: genericScene("megaphone", { waves: true }),
  water: genericScene("water", { bubbles: true }),
  default: genericScene("default", { bubbles: true }),
};

export const ICON_NAMES = Object.keys(ICON_BODIES);
export const SCENE_NAMES = Object.keys(SCENE_BODIES);

export const EVENT_ICON_MAP = {
  ETQ_ANKUNFT: "greeting",
  ETQ_CHARGIERTE: "people",
  ETQ_KNEEPORDNUNG: "table",
  ETQ_TRINKRUNDE: "toast",
  ETQ_COULEUR: "ribbon",
  ETQ_BUMMELBUCH: "book",
  ETQ_KOMMERS: "banner",
  ETQ_MISSVERSTAENDNIS: "speech",
  ETQ_STAFETTE: "relay",
  ETQ_GOETTINGER_RUNDE: "three-glasses",
  ETQ_COULEUR_KLAU: "ribbon",
};

export const OPTION_ICON_MAP = {
  ETQ_ANKUNFT_ANMELDEN: "greeting",
  ETQ_ANKUNFT_ABLAUF: "ask",
  ETQ_ANKUNFT_DURCH: "hurry",
  ETQ_CHARGIERTE_ZUERST: "greeting",
  ETQ_CHARGIERTE_GESPRAECH: "talk",
  ETQ_CHARGIERTE_GAESTE: "group",
  ETQ_KNEEP_PLATZ: "wait",
  ETQ_KNEEP_RUNDE: "round",
  ETQ_KNEEP_KOPF: "warning",
  ETQ_TRINK_SALAMANDER: "toast",
  ETQ_TRINK_SCHMOLLIS: "handshake",
  ETQ_TRINK_BIERJUNGE: "beer",
  ETQ_COULEUR_RESPEKT: "ribbon",
  ETQ_COULEUR_FRAGEN: "ask",
  ETQ_COULEUR_ANLEGEN: "warning",
  ETQ_BUCH_EINTRAG: "book",
  ETQ_BUCH_SIGNATUR: "stamp",
  ETQ_BUCH_VERGESSEN: "hurry",
  ETQ_KOMMERS_ZUSAGE: "calendar",
  ETQ_KOMMERS_KURZ: "clock",
  ETQ_KOMMERS_ANSPRUCH: "megaphone",
  ETQ_MISS_ENTSCHULDIGEN: "handshake",
  ETQ_MISS_SCHMOLLIS: "toast",
  ETQ_MISS_IGNORIEREN: "warning",
  ETQ_STAFETTE_MITMACHEN: "relay",
  ETQ_STAFETTE_ANFEUERN: "megaphone",
  ETQ_STAFETTE_PRESSEN: "warning",
  ETQ_RUNDE_MITTRINKEN: "three-glasses",
  ETQ_RUNDE_ANFEUERN: "water",
  ETQ_RUNDE_UEBERZIEHEN: "warning",
  ETQ_KLAU_MIT_AUSLOESE: "ribbon",
  ETQ_KLAU_ZURUECKGEBEN: "handshake",
  ETQ_KLAU_HEIMLICH: "warning",
};

export function getEventIconName(eventId) {
  return EVENT_ICON_MAP[eventId] ?? "default";
}

export function getOptionIconName(optionId) {
  return OPTION_ICON_MAP[optionId] ?? "default";
}

export function getEventSceneName(eventId) {
  return getEventIconName(eventId);
}

export function renderIcon(name, className = "action-icon") {
  const resolved = ICON_BODIES[name] ? name : "default";
  const body = ICON_BODIES[resolved];
  return `<svg class="${className}" ${BASE_ATTRS} aria-hidden="true" focusable="false"><g class="icon-anim icon-anim-${resolved}">${body}</g></svg>`;
}

export function renderScene(name, className = "event-scene-svg") {
  const body = SCENE_BODIES[name] ?? SCENE_BODIES.default;
  return `<svg class="${className}" ${SCENE_ATTRS} aria-hidden="true" focusable="false">${body}</svg>`;
}
