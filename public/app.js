// public/app.js
//
// Browser-Prototyp für Band & Bummel – Tradition, Route & Comment.
// Nutzt direkt den kompilierten TypeScript-Kern aus /dist/src/.
//
// Strict Grounding:
// - data/houses_candidates_goettingen.json bleibt unverändert (verified: false,
//   guestPolicy: null).
// - Für den Vorschaumodus der 33 Kandidaten wird ausschließlich im Arbeitsspeicher
//   eine temporäre Session-Projektion erzeugt; in der UI ist jeder Kandidat klar
//   als "verified: false" gekennzeichnet.
// - Alle Event-Texte sind ausdrücklich generische MVP-Platzhalter ohne erfundene
//   Aussagen über reale Verbindungen.

import {
  calculateRoute,
  resolveFootRoute,
} from "/dist/src/geo.js";
import { filterVerifiedCityHouses } from "/dist/src/validateImport.js";
import {
  calculateEveningScore,
  formatTimeOfDay,
  selectEveningRoute,
  startEveningSession,
  arriveAtHouse,
} from "/dist/src/gameLoop.js";
import {
  getEventIconName,
  getOptionIconName,
  getEventSceneName,
  renderIcon,
  renderScene,
} from "/icons.js";

const STORAGE_KEY_PREFIX = "goe-mvp-overlay-v2:";
const PLAYER_STORAGE_KEY = "goe-mvp-player-v1";
const HIGHSCORE_STORAGE_KEY = "goe-mvp-highscores-v1";
const HIGHSCORE_MAX_ENTRIES = 10;
const BIERSPITZ_MAX_LENGTH = 32;
const BUND_MAX_LENGTH = 48;
const ACCOUNT_PASSWORD_MIN_LENGTH = 8;
const ACCOUNT_PASSWORD_MAX_LENGTH = 128;
const DEFAULT_START_TIME = "19:30";
const DEFAULT_BIERSPITZ = "Bummelbruder";
const SIDEBAR_STORAGE_KEY = "goe-mvp-sidebar-width-v1";
const SIDEBAR_DEFAULT_WIDTH = 410;
const SIDEBAR_MIN_WIDTH = 320;
const SIDEBAR_MAX_WIDTH = 1200;
const SIDEBAR_MIN_MAP_WIDTH = 360;
const SIDEBAR_RESIZER_WIDTH = 6;
const BIERSPITZ_PREFIXES = [
  "Hopfen",
  "Malz",
  "Gersten",
  "Keller",
  "Krug",
  "Zapf",
  "Schaum",
  "Heber",
  "Brau",
  "Bier",
];
const BIERSPITZ_SUFFIXES = [
  "könig",
  "ritter",
  "fuchs",
  "bruder",
  "meister",
  "bär",
  "graf",
  "wicht",
  "hans",
  "sänger",
];

const PHASE_LABELS = {
  abenddaemmerung: "Abenddämmerung",
  abend: "Abend",
  nacht: "Nacht",
};


const state = {
  cityRegistry: null,
  cityData: new Map(),
  cityConfig: null,
  rawCandidates: [],
  rawVerifiedExample: [],
  mode: "candidates", // "candidates" | "verified_example"
  houses: [],
  overlays: new Map(),
  bookLog: [],
  glossary: [],
  etiquetteEvents: [],
  sources: [],
  highscores: [],
  account: null, // { bierspitz, bund, savedBund } bei angemeldetem Online-Konto
  accountBackendAvailable: false,
  accountBusy: false,
  glossarySearch: "",
  eventOffset: 0,
  selectedIds: [],
  search: "",
  walkSpeed: 1.3,
  startTime: DEFAULT_START_TIME,
  playerBierspitz: "",
  playerBund: "",
  sidebarWidth: SIDEBAR_DEFAULT_WIDTH,
  mobileMapCollapsed: false,
  activeTab: "route",
  // Routing-State
  resolvedRoute: null,
  routingLoading: false,
  routingRequestId: 0,
  // Aktive Session
  session: null,
  currentStopIndex: 0,
  isWalking: false,
  arrivalResolved: false,
  lastOutcome: null,
  sessionRecorded: false,
  sessionHighscoreId: null,
  sessionHighscoreError: false,
  // Map
  map: null,
  usingSvgFallback: false,
  markersLayer: null,
  routeLayer: null,
  walkerMarker: null,
  walkFrameId: null,
  toastTimer: null,
};

const NO_HOUSES_HINT =
  "Noch keine verifizierten Hausdaten hinterlegt – importiere sie über VerifiedHouse[].";

function noHousesHintHtml() {
  return escapeHtml(NO_HOUSES_HINT).replace(
    "VerifiedHouse[]",
    "<code>VerifiedHouse[]</code>"
  );
}

function getCityEntry(cityId) {
  return state.cityRegistry?.cities.find((city) => city.id === cityId) ?? null;
}

function getActiveCityName() {
  return state.cityConfig?.name ?? "Göttingen";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function displayHouseName(house) {
  return house.association || house.name || house.id;
}

function formatDistance(meters) {
  if (!Number.isFinite(meters)) return "–";
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(2).replace(".", ",")} km`;
  }
  return `${Math.round(meters)} m`;
}

function formatMinutes(minutes) {
  if (!Number.isFinite(minutes)) return "–";
  return `${minutes.toFixed(1).replace(".", ",")} min`;
}

function signedNumber(value) {
  return value > 0 ? `+${value}` : `${value}`;
}

function getGlossaryTerm(id) {
  return state.glossary.find((term) => term.id === id) ?? null;
}

function uniqueTermIds(...lists) {
  return [
    ...new Set(
      lists
        .flat()
        .filter((id) => typeof id === "string" && id.trim().length > 0)
    ),
  ];
}

function glossaryChip(termId) {
  const term = getGlossaryTerm(termId);
  if (!term) return "";
  const tooltip = `${term.shortDefinition} Etikette: ${term.etiquetteTip}`;
  return `<span class="glossary-chip" title="${escapeHtml(tooltip)}">${escapeHtml(term.term)}</span>`;
}

function renderGlossaryInfo(termIds, title = "Begriffe an dieser Station") {
  const terms = uniqueTermIds(termIds)
    .map((id) => getGlossaryTerm(id))
    .filter(Boolean);
  if (terms.length === 0) return "";

  return `
    <div class="glossary-info">
      <span class="glossary-info-title">${escapeHtml(title)}</span>
      <div class="glossary-info-list">
        ${terms
          .map(
            (term) => `
          <div class="glossary-info-item">
            <span class="glossary-term" title="${escapeHtml(term.shortDefinition)}">${escapeHtml(term.term)}</span>
            <span class="glossary-def">${escapeHtml(term.shortDefinition)}</span>
          </div>`
          )
          .join("")}
      </div>
    </div>
  `;
}

function getEtiquetteEventForStop(stopIndex) {
  if (state.etiquetteEvents.length === 0) return null;

  const finalStopIndex = state.session ? state.session.route.length - 1 : -1;
  if (stopIndex === finalStopIndex) {
    const closingEvent = state.etiquetteEvents.find(
      (event) => event.id === "ETQ_GOETTINGER_RUNDE"
    );
    if (closingEvent) return closingEvent;
  }

  const pool = state.etiquetteEvents.filter(
    (event) => event.id !== "ETQ_GOETTINGER_RUNDE"
  );
  if (pool.length === 0) return state.etiquetteEvents[0];
  return pool[(state.eventOffset + stopIndex) % pool.length];
}

function showToast(message) {
  const el = document.getElementById("toast");
  el.textContent = message;
  el.classList.remove("hidden");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    el.classList.add("hidden");
  }, 2600);
}

function storageKey() {
  return `${STORAGE_KEY_PREFIX}${state.cityConfig?.id ?? "goettingen"}:${state.mode}`;
}

function normalizeBierspitz(value) {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, BIERSPITZ_MAX_LENGTH);
}

function suggestBierspitz() {
  const prefix =
    BIERSPITZ_PREFIXES[Math.floor(Math.random() * BIERSPITZ_PREFIXES.length)];
  const suffix =
    BIERSPITZ_SUFFIXES[Math.floor(Math.random() * BIERSPITZ_SUFFIXES.length)];
  return `${prefix}${suffix}`;
}

function getBierspitz() {
  if (state.account) return state.account.bierspitz;
  return normalizeBierspitz(state.playerBierspitz) || DEFAULT_BIERSPITZ;
}

function normalizeBund(value) {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, BUND_MAX_LENGTH);
}

function getBund() {
  if (state.account) return normalizeBund(state.account.bund);
  return normalizeBund(state.playerBund);
}

function persistPlayerProfile() {
  if (state.account) return;
  try {
    localStorage.setItem(
      PLAYER_STORAGE_KEY,
      JSON.stringify({
        bierspitz: state.playerBierspitz,
        bund: state.playerBund,
      })
    );
  } catch {
    // localStorage ggf. nicht verfügbar
  }
}

function loadPlayerProfile() {
  let saved = "";
  let savedBund = "";
  try {
    const raw = localStorage.getItem(PLAYER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      saved = normalizeBierspitz(parsed?.bierspitz);
      savedBund = normalizeBund(parsed?.bund);
    }
  } catch {
    // Defekter localStorage-Eintrag wird ignoriert
  }
  state.playerBierspitz = saved || suggestBierspitz();
  state.playerBund = savedBund;
  if (!saved) persistPlayerProfile();
}

function updatePlayerDisplay() {
  const topEl = document.getElementById("top-player-bierspitz");
  if (topEl) topEl.textContent = getBierspitz();
  const bund = getBund();
  const bundEl = document.getElementById("top-player-bund");
  const bundPill = document.getElementById("top-bund-pill");
  if (bundEl) bundEl.textContent = bund || "–";
  if (bundPill) bundPill.classList.toggle("hidden", !bund);
  const accountState = document.getElementById("top-account-state");
  const accountBtn = document.getElementById("btn-open-account");
  if (accountState) accountState.textContent = state.account ? "Online" : "Gast";
  if (accountBtn) {
    accountBtn.classList.toggle("account-online", Boolean(state.account));
    accountBtn.title = state.account
      ? `Angemeldet als ${state.account.bierspitz}`
      : "Spielerkonto öffnen";
  }
}

function normalizeStartTime(value) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(value ?? "").trim());
  return match ? `${match[1]}:${match[2]}` : DEFAULT_START_TIME;
}

function parseStartTime(value) {
  const [hours, minutes] = normalizeStartTime(value).split(":").map(Number);
  return hours * 60 + minutes;
}

function getSourceById(id) {
  return state.sources.find((source) => source.id === id) ?? null;
}

function sortHighscores() {
  state.highscores.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return String(a.finishedAt).localeCompare(String(b.finishedAt));
  });
}

function normalizeHighscoreEntry(entry) {
  const cityId = typeof entry.cityId === "string" ? entry.cityId : "goettingen";
  return {
    id:
      typeof entry.id === "string"
        ? entry.id
        : `HS_${Math.random().toString(36).slice(2)}`,
    bierspitz: normalizeBierspitz(entry.bierspitz) || DEFAULT_BIERSPITZ,
    bund: normalizeBund(entry.bund),
    cityId,
    cityName:
      typeof entry.cityName === "string"
        ? entry.cityName
        : getCityEntry(cityId)?.name ?? cityId,
    stops: Number.isFinite(entry.stops) ? Math.max(0, Math.round(entry.stops)) : 0,
    startTime:
      typeof entry.startTime === "string"
        ? normalizeStartTime(entry.startTime)
        : "",
    score: Math.max(0, Math.min(100, Math.round(entry.score))),
    reputationAvg: Number.isFinite(entry.reputationAvg)
      ? Math.round(entry.reputationAvg)
      : 0,
    mood: Number.isFinite(entry.mood) ? Math.round(entry.mood) : 0,
    pegel: Number.isFinite(entry.pegel) ? Math.round(entry.pegel) : 0,
    finishedAt:
      typeof entry.finishedAt === "string"
        ? entry.finishedAt
        : new Date().toISOString(),
    mode:
      entry.mode === "verified_example" ? "verified_example" : "candidates",
  };
}

function mapHighscores(entries) {
  if (!Array.isArray(entries)) return [];
  const mapped = entries
    .filter(
      (entry) =>
        entry &&
        typeof entry.bierspitz === "string" &&
        Number.isFinite(entry.score)
    )
    .map(normalizeHighscoreEntry);
  mapped.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return String(a.finishedAt).localeCompare(String(b.finishedAt));
  });
  return mapped.slice(0, HIGHSCORE_MAX_ENTRIES);
}

function loadHighscores() {
  try {
    const raw = localStorage.getItem(HIGHSCORE_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    state.highscores = mapHighscores(parsed);
  } catch {
    state.highscores = [];
  }
}

function persistHighscores() {
  if (state.account) return;
  try {
    localStorage.setItem(HIGHSCORE_STORAGE_KEY, JSON.stringify(state.highscores));
  } catch {
    // localStorage ggf. nicht verfügbar
  }
}

function maybeRecordHighscore(session) {
  if (!session || state.sessionRecorded) return null;
  if (
    session.route.length === 0 ||
    session.bummelbuch.length < session.route.length
  ) {
    return null;
  }
  const breakdown = calculateEveningScore(session);
  const entry = {
    id: `HS_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    bierspitz: getBierspitz(),
    bund: getBund(),
    cityId: session.cityId,
    cityName: getCityEntry(session.cityId)?.name ?? session.cityId,
    stops: session.route.length,
    startTime: formatTimeOfDay(session.schedule.startMinuteOfDay),
    score: breakdown.score,
    reputationAvg: breakdown.reputationAvg,
    mood: breakdown.mood,
    pegel: breakdown.pegel,
    finishedAt: new Date().toISOString(),
    mode: state.mode,
  };
  state.sessionRecorded = true;
  state.sessionHighscoreId = entry.id;
  state.sessionHighscoreError = false;
  state.highscores.push(entry);
  sortHighscores();
  state.highscores = state.highscores.slice(0, HIGHSCORE_MAX_ENTRIES);

  if (state.account) {
    void submitAccountHighscore(entry);
  } else {
    persistHighscores();
  }
  return entry;
}

async function submitAccountHighscore(entry) {
  try {
    const data = await apiRequest("/api/highscores", {
      method: "POST",
      body: {
        cityId: entry.cityId,
        cityName: entry.cityName,
        stops: entry.stops,
        startTime: entry.startTime,
        reputationAvg: entry.reputationAvg,
        mood: entry.mood,
        pegel: entry.pegel,
        mode: entry.mode,
      },
    });
    state.highscores = mapHighscores(data.highscores);
    state.sessionHighscoreId = data.entry?.id ?? null;
    state.sessionHighscoreError = false;
    renderHighscorePanel();
    if (
      state.session &&
      state.session.bummelbuch.length >= state.session.route.length
    ) {
      renderSessionPanel();
    }
  } catch (error) {
    state.highscores = state.highscores.filter((item) => item.id !== entry.id);
    state.sessionHighscoreId = null;
    state.sessionHighscoreError = true;
    renderHighscorePanel();
    if (
      state.session &&
      state.session.bummelbuch.length >= state.session.route.length
    ) {
      renderSessionPanel();
    }
    showToast(`Highscore konnte nicht online gespeichert werden: ${error.message}`);
  }
}

async function apiRequest(path, { method = "GET", body } = {}) {
  const options = {
    method,
    credentials: "same-origin",
    headers: { Accept: "application/json" },
  };
  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  let response;
  try {
    response = await fetch(path, options);
  } catch {
    const error = new Error("Server nicht erreichbar. Bitte Verbindung prüfen.");
    error.network = true;
    throw error;
  }
  const contentType = response.headers.get("content-type") || "";
  let data = {};
  if (contentType.includes("application/json")) {
    try {
      data = await response.json();
    } catch {
      data = {};
    }
  }
  if (!response.ok) {
    const error = new Error(
      typeof data.error === "string" && data.error
        ? data.error
        : `Anfrage fehlgeschlagen (${response.status}).`
    );
    error.status = response.status;
    throw error;
  }
  return data;
}

function applyAccountSession(user, highscores) {
  if (!user || typeof user.bierspitz !== "string") return;
  const bund = normalizeBund(user.bund);
  state.account = {
    bierspitz: normalizeBierspitz(user.bierspitz) || DEFAULT_BIERSPITZ,
    bund,
    savedBund: bund,
  };
  state.playerBierspitz = state.account.bierspitz;
  state.playerBund = bund;
  state.highscores = mapHighscores(highscores);
  updatePlayerDisplay();
  renderAccountUI();
  syncStartMenuAccountFields();
  renderHighscorePanel();
}

function clearAccountSession() {
  state.account = null;
  state.accountBusy = false;
  loadPlayerProfile();
  loadHighscores();
  for (const id of ["account-bierspitz", "start-account-bierspitz"]) {
    const input = document.getElementById(id);
    if (input) input.value = getBierspitz();
  }
  for (const id of ["account-bund", "start-player-bund"]) {
    const input = document.getElementById(id);
    if (input) input.value = getBund();
  }
  updatePlayerDisplay();
  renderAccountUI();
  syncStartMenuAccountFields();
  renderHighscorePanel();
}

async function initVisitorCounter() {
  const counters = [...document.querySelectorAll("[data-visitor-counter]")];
  if (counters.length === 0) return;
  let alreadyCounted = false;
  try {
    alreadyCounted = sessionStorage.getItem("bb_visit_counted") === "1";
  } catch {
    // sessionStorage kann in privaten Modi gesperrt sein; dann zählt jeder Aufruf.
  }
  try {
    const data = alreadyCounted
      ? await apiRequest("/api/visits")
      : await apiRequest("/api/visits", { method: "POST" });
    const count = Number(data?.count);
    if (!Number.isFinite(count) || count < 0) return;
    const label = Math.floor(count).toLocaleString("de-DE");
    for (const counter of counters) {
      for (const valueEl of counter.querySelectorAll("[data-visitor-count]")) {
        valueEl.textContent = label;
      }
      counter.classList.remove("hidden");
    }
    if (!alreadyCounted) {
      try {
        sessionStorage.setItem("bb_visit_counted", "1");
      } catch {
        // Optionaler Merker; der Zähler funktioniert auch ohne.
      }
    }
  } catch {
    // Besucherzähler ist optional (z. B. offline oder lokale Vorschau).
  }
}

async function initAccount() {
  try {
    const response = await fetch("/api/auth/me", {
      credentials: "same-origin",
      headers: { Accept: "application/json" },
    });
    const contentType = response.headers.get("content-type") || "";
    if (!response.ok || !contentType.includes("application/json")) {
      state.accountBackendAvailable = false;
      return;
    }
    const data = await response.json();
    // Statische Vorschau (scripts/serve.mjs) liefert backend: false,
    // Cloudflare Pages Functions liefern dieses Feld nicht.
    state.accountBackendAvailable = data?.backend !== false;
    if (
      state.accountBackendAvailable &&
      data &&
      data.user &&
      typeof data.user.bierspitz === "string"
    ) {
      applyAccountSession(data.user, data.highscores);
    }
  } catch {
    state.accountBackendAvailable = false;
  }
}

const ACCOUNT_FORMS = {
  start: {
    bierspitz: "start-account-bierspitz",
    password: "start-account-password",
    guestView: "start-account-guest-view",
    userView: "start-account-user-view",
    name: "start-account-name",
    bundLabel: "start-account-bund-label",
    hint: "start-account-hint",
    message: "start-account-message",
    loginBtn: "start-btn-account-login",
    registerBtn: "start-btn-account-register",
    logoutBtn: "start-btn-account-logout",
  },
  tab: {
    bierspitz: "account-bierspitz",
    password: "account-password",
    guestView: "account-guest-view",
    userView: "account-user-view",
    name: "account-name",
    bundLabel: "account-bund-label",
    hint: "account-hint",
    message: "account-message",
    loginBtn: "btn-account-login",
    registerBtn: "btn-account-register",
    logoutBtn: "btn-account-logout",
  },
};

const ACCOUNT_OFFLINE_HINT =
  "Online-Konten sind in dieser Ansicht nicht erreichbar (z. B. in der rein lokalen Vorschau). In der veröffentlichten Version auf Cloudflare Pages kannst du hier ein Konto anlegen oder dich anmelden.";
const ACCOUNT_ONLINE_HINT =
  "Mit einem Konto werden Bierspitz, Bund und Highscores online gespeichert. Ohne Konto spielst du als Gast lokal.";

function syncStartMenuAccountFields() {
  const bierspitzInput = document.getElementById("start-player-bierspitz");
  const bundInput = document.getElementById("start-player-bund");
  const diceBtn = document.getElementById("btn-random-bierspitz");
  if (bierspitzInput) {
    bierspitzInput.value = getBierspitz();
    bierspitzInput.readOnly = Boolean(state.account);
  }
  if (bundInput) bundInput.value = getBund();
  if (diceBtn) {
    diceBtn.disabled = Boolean(state.account);
    diceBtn.classList.toggle("hidden", Boolean(state.account));
  }
}

function setAccountMessage(text, kind = "error", source = "tab") {
  const cfg = ACCOUNT_FORMS[source] ?? ACCOUNT_FORMS.tab;
  const el = document.getElementById(cfg.message);
  if (!el) return;
  if (!text) {
    el.textContent = "";
    el.className = "start-account-message hidden";
    return;
  }
  el.textContent = text;
  el.className = `start-account-message${kind === "success" ? " success" : ""}`;
}

function clearAccountMessages() {
  setAccountMessage("", "error", "start");
  setAccountMessage("", "error", "tab");
}

function setAccountBusy(busy) {
  state.accountBusy = busy;
  const buttons = [
    "btn-account-login",
    "btn-account-register",
    "btn-account-logout",
    "btn-account-delete",
    "start-btn-account-login",
    "start-btn-account-register",
    "start-btn-account-logout",
  ];
  for (const id of buttons) {
    const btn = document.getElementById(id);
    if (btn) btn.disabled = busy;
  }
}

function renderAccountForm(source, offline) {
  const cfg = ACCOUNT_FORMS[source];
  const guestView = document.getElementById(cfg.guestView);
  const userView = document.getElementById(cfg.userView);
  const bierspitzInput = document.getElementById(cfg.bierspitz);
  const passwordInput = document.getElementById(cfg.password);
  const loginBtn = document.getElementById(cfg.loginBtn);
  const registerBtn = document.getElementById(cfg.registerBtn);
  const logoutBtn = document.getElementById(cfg.logoutBtn);
  const hint = document.getElementById(cfg.hint);

  if (state.account) {
    guestView?.classList.add("hidden");
    userView?.classList.remove("hidden");
    const nameEl = document.getElementById(cfg.name);
    if (nameEl) nameEl.textContent = state.account.bierspitz;
    const bundLabel = document.getElementById(cfg.bundLabel);
    if (bundLabel) {
      bundLabel.textContent = state.account.bund ? ` · Bund: ${state.account.bund}` : "";
    }
    if (passwordInput) passwordInput.value = "";
    if (logoutBtn) logoutBtn.disabled = state.accountBusy;
    return;
  }

  guestView?.classList.remove("hidden");
  userView?.classList.add("hidden");
  if (bierspitzInput) {
    bierspitzInput.disabled = offline || state.accountBusy;
    if (!bierspitzInput.value.trim()) bierspitzInput.value = getBierspitz();
  }
  if (passwordInput) {
    passwordInput.disabled = offline || state.accountBusy;
    passwordInput.value = "";
  }
  if (loginBtn) loginBtn.disabled = offline || state.accountBusy;
  if (registerBtn) registerBtn.disabled = offline || state.accountBusy;
  if (logoutBtn) logoutBtn.disabled = false;
  if (hint) {
    hint.classList.toggle("account-offline", offline);
    hint.textContent = offline ? ACCOUNT_OFFLINE_HINT : ACCOUNT_ONLINE_HINT;
  }
}

function renderAccountUI() {
  const offline = !state.accountBackendAvailable && !state.account;
  const tabLabel = document.getElementById("tab-account-label");
  if (tabLabel) tabLabel.textContent = state.account ? "Konto" : "Login";

  renderAccountForm("start", offline);
  renderAccountForm("tab", offline);

  const bundInput = document.getElementById("account-bund");
  if (bundInput) {
    bundInput.disabled = offline || state.accountBusy;
    if (!bundInput.value.trim()) bundInput.value = getBund();
  }

  const profileBund = document.getElementById("account-profile-bund");
  if (profileBund) {
    if (state.account) profileBund.value = state.account.bund || "";
    profileBund.disabled = state.account ? state.accountBusy : true;
  }

  const deleteBox = document.getElementById("account-delete-box");
  const deleteToggle = document.getElementById("btn-account-delete-toggle");
  if (deleteBox) deleteBox.classList.add("hidden");
  if (deleteToggle) deleteToggle.disabled = Boolean(state.account) && state.accountBusy;
}

function openAccountTab() {
  setActiveTab("account");
  renderAccountUI();
  const target = state.account
    ? document.getElementById("account-profile-bund")
    : state.accountBackendAvailable
      ? document.getElementById("account-bierspitz")
      : document.getElementById("account-hint");
  if (!target) return;
  target.scrollIntoView?.({ block: "nearest" });
  if (typeof target.focus === "function") target.focus({ preventScroll: true });
}

function readAccountBierspitz(source) {
  const ids =
    source === "start"
      ? ["start-account-bierspitz", "start-player-bierspitz"]
      : ["account-bierspitz", "start-player-bierspitz"];
  for (const id of ids) {
    const value = document.getElementById(id)?.value;
    if (value && value.trim()) return normalizeBierspitz(value);
  }
  return normalizeBierspitz(state.account?.bierspitz || state.playerBierspitz);
}

function readAccountPassword(source) {
  const cfg = ACCOUNT_FORMS[source] ?? ACCOUNT_FORMS.tab;
  return document.getElementById(cfg.password)?.value ?? "";
}

function readAccountBundForRegister(source) {
  const accountBund = document.getElementById("account-bund")?.value;
  if (source === "tab" && accountBund && accountBund.trim()) {
    return normalizeBund(accountBund);
  }
  const startBund = document.getElementById("start-player-bund")?.value;
  if (startBund !== undefined && startBund !== null && startBund.trim()) {
    return normalizeBund(startBund);
  }
  return normalizeBund(state.account?.bund || state.playerBund);
}

function clearAccountPasswordInputs() {
  for (const id of [
    "account-password",
    "start-account-password",
    "account-delete-password",
  ]) {
    const input = document.getElementById(id);
    if (input) input.value = "";
  }
}

async function handleAccountLogin(source = "tab") {
  if (state.accountBusy) return;
  if (!state.accountBackendAvailable) {
    setAccountMessage("Online-Konten sind derzeit nicht erreichbar.", "error", source);
    return;
  }
  const bierspitz = readAccountBierspitz(source);
  const password = readAccountPassword(source);
  if (!bierspitz) {
    setAccountMessage("Bitte zuerst einen Bierspitz eintragen.", "error", source);
    return;
  }
  if (!password) {
    setAccountMessage("Bitte das Passwort eingeben.", "error", source);
    return;
  }
  clearAccountMessages();
  setAccountBusy(true);
  try {
    const data = await apiRequest("/api/auth/login", {
      method: "POST",
      body: { bierspitz, password },
    });
    applyAccountSession(data.user, data.highscores);
    clearAccountPasswordInputs();
    showToast(`Als ${data.user.bierspitz} angemeldet.`);
  } catch (error) {
    setAccountMessage(error.message, "error", source);
  } finally {
    setAccountBusy(false);
    renderAccountUI();
  }
}

async function handleAccountRegister(source = "tab") {
  if (state.accountBusy) return;
  if (!state.accountBackendAvailable) {
    setAccountMessage("Online-Konten sind derzeit nicht erreichbar.", "error", source);
    return;
  }
  const bierspitz = readAccountBierspitz(source);
  const bund = readAccountBundForRegister(source);
  const password = readAccountPassword(source);
  if (bierspitz.length < 2) {
    setAccountMessage("Der Bierspitz muss mindestens 2 Zeichen lang sein.", "error", source);
    return;
  }
  if (password.length < ACCOUNT_PASSWORD_MIN_LENGTH) {
    setAccountMessage(
      `Das Passwort muss mindestens ${ACCOUNT_PASSWORD_MIN_LENGTH} Zeichen lang sein.`,
      "error",
      source
    );
    return;
  }
  if (password.length > ACCOUNT_PASSWORD_MAX_LENGTH) {
    setAccountMessage(
      `Das Passwort darf höchstens ${ACCOUNT_PASSWORD_MAX_LENGTH} Zeichen lang sein.`,
      "error",
      source
    );
    return;
  }
  clearAccountMessages();
  setAccountBusy(true);
  try {
    const data = await apiRequest("/api/auth/register", {
      method: "POST",
      body: { bierspitz, bund, password },
    });
    applyAccountSession(data.user, data.highscores);
    clearAccountPasswordInputs();
    showToast(`Konto für ${data.user.bierspitz} erstellt.`);
  } catch (error) {
    setAccountMessage(error.message, "error", source);
  } finally {
    setAccountBusy(false);
    renderAccountUI();
  }
}

async function handleAccountLogout(source = "tab") {
  if (state.accountBusy) return;
  clearAccountMessages();
  setAccountBusy(true);
  try {
    await apiRequest("/api/auth/logout", { method: "POST" });
    clearAccountPasswordInputs();
    clearAccountSession();
    showToast("Abgemeldet.");
  } catch (error) {
    setAccountMessage(error.message, "error", source);
  } finally {
    setAccountBusy(false);
    renderAccountUI();
  }
}

async function saveAccountBund(value, showConfirmation = true) {
  if (!state.account) return true;
  const bund = normalizeBund(value ?? state.account.bund);
  state.account.bund = bund;
  state.playerBund = bund;
  const startBund = document.getElementById("start-player-bund");
  const profileBund = document.getElementById("account-profile-bund");
  const accountBund = document.getElementById("account-bund");
  if (startBund) startBund.value = bund;
  if (profileBund) profileBund.value = bund;
  if (accountBund) accountBund.value = bund;
  updatePlayerDisplay();
  if (bund === state.account.savedBund) {
    renderAccountUI();
    return true;
  }
  try {
    const data = await apiRequest("/api/auth/profile", {
      method: "PATCH",
      body: { bund },
    });
    const saved = normalizeBund(data.user?.bund);
    state.account.bund = saved;
    state.account.savedBund = saved;
    state.playerBund = saved;
    state.highscores = state.highscores.map((entry) => ({
      ...entry,
      bund: saved,
    }));
    updatePlayerDisplay();
    syncStartMenuAccountFields();
    renderAccountUI();
    renderHighscorePanel();
    if (showConfirmation) showToast("Bundeszugehörigkeit gespeichert.");
    return true;
  } catch (error) {
    state.account.bund = state.account.savedBund;
    state.playerBund = state.account.savedBund;
    syncStartMenuAccountFields();
    renderAccountUI();
    setAccountMessage(error.message, "error", "tab");
    return false;
  }
}

async function handleAccountDelete() {
  if (state.accountBusy || !state.account) return;
  const password = document.getElementById("account-delete-password")?.value ?? "";
  if (!password) {
    setAccountMessage("Bitte das Passwort zur Bestätigung eingeben.", "error", "tab");
    return;
  }
  clearAccountMessages();
  setAccountBusy(true);
  try {
    await apiRequest("/api/auth/account", {
      method: "DELETE",
      body: { password },
    });
    clearAccountPasswordInputs();
    clearAccountSession();
    showToast("Konto und Online-Highscores gelöscht.");
  } catch (error) {
    setAccountMessage(error.message, "error", "tab");
  } finally {
    setAccountBusy(false);
    renderAccountUI();
  }
}

function initAccountControls() {
  document
    .getElementById("btn-account-login")
    ?.addEventListener("click", () => void handleAccountLogin("tab"));
  document
    .getElementById("btn-account-register")
    ?.addEventListener("click", () => void handleAccountRegister("tab"));
  document
    .getElementById("btn-account-logout")
    ?.addEventListener("click", () => void handleAccountLogout("tab"));
  document
    .getElementById("start-btn-account-login")
    ?.addEventListener("click", () => void handleAccountLogin("start"));
  document
    .getElementById("start-btn-account-register")
    ?.addEventListener("click", () => void handleAccountRegister("start"));
  document
    .getElementById("start-btn-account-logout")
    ?.addEventListener("click", () => void handleAccountLogout("start"));
  document
    .getElementById("start-btn-account-manage")
    ?.addEventListener("click", () => {
      const startMenu = document.getElementById("start-menu");
      const appShell = document.getElementById("app-shell");
      startMenu?.classList.add("hidden");
      appShell?.removeAttribute("inert");
      appShell?.removeAttribute("aria-hidden");
      openAccountTab();
    });
  document
    .getElementById("btn-account-delete-toggle")
    ?.addEventListener("click", () => {
      document.getElementById("account-delete-box")?.classList.toggle("hidden");
      document.getElementById("account-delete-password")?.focus();
    });
  document
    .getElementById("btn-account-delete-cancel")
    ?.addEventListener("click", () => {
      const box = document.getElementById("account-delete-box");
      if (box) box.classList.add("hidden");
      const input = document.getElementById("account-delete-password");
      if (input) input.value = "";
      setAccountMessage("", "error", "tab");
    });
  document
    .getElementById("btn-account-delete")
    ?.addEventListener("click", () => void handleAccountDelete());

  for (const id of ["account-bierspitz", "account-password", "account-bund"]) {
    document.getElementById(id)?.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        void handleAccountLogin("tab");
      }
    });
  }
  for (const id of ["start-account-bierspitz", "start-account-password"]) {
    document.getElementById(id)?.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        void handleAccountLogin("start");
      }
    });
  }
  document
    .getElementById("account-delete-password")
    ?.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        void handleAccountDelete();
      }
    });

  const profileBundInput = document.getElementById("account-profile-bund");
  profileBundInput?.addEventListener("input", () => {
    if (!state.account) return;
    state.account.bund = normalizeBund(profileBundInput.value);
    state.playerBund = state.account.bund;
    const startBund = document.getElementById("start-player-bund");
    if (startBund) startBund.value = state.account.bund;
    updatePlayerDisplay();
  });
  profileBundInput?.addEventListener("change", () => {
    if (!state.account) return;
    const value = normalizeBund(profileBundInput.value);
    profileBundInput.value = value;
    void saveAccountBund(value);
  });

  document
    .getElementById("btn-open-account")
    ?.addEventListener("click", openAccountTab);

  renderAccountUI();
}

function formatFinishedAt(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function createDefaultOverlay(houseId) {
  return {
    houseId,
    reputation: 50,
    visitedCount: 0,
    availableEvents: state.etiquetteEvents.flatMap((event) =>
      event.options.map((option) => option.id)
    ),
    notes: null,
  };
}

function loadPersistedState() {
  const overlays = new Map();
  let bookLog = [];

  try {
    const raw = localStorage.getItem(storageKey());
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.overlays)) {
        for (const ov of parsed.overlays) {
          if (ov && typeof ov.houseId === "string") {
            overlays.set(ov.houseId, {
              ...createDefaultOverlay(ov.houseId),
              reputation: Number.isFinite(ov.reputation) ? ov.reputation : 50,
              visitedCount: Number.isFinite(ov.visitedCount) ? ov.visitedCount : 0,
              notes: ov.notes ?? null,
            });
          }
        }
      }
      if (Array.isArray(parsed.bookLog)) {
        bookLog = parsed.bookLog;
      }
    }
  } catch {
    // Defekter localStorage-Eintrag wird ignoriert
  }

  for (const h of state.houses) {
    if (!overlays.has(h.id)) {
      overlays.set(h.id, createDefaultOverlay(h.id));
    }
  }

  state.overlays = overlays;
  state.bookLog = bookLog;
}

function persistState() {
  try {
    const payload = {
      overlays: Array.from(state.overlays.values()).map((ov) => ({
        houseId: ov.houseId,
        reputation: ov.reputation,
        visitedCount: ov.visitedCount,
        notes: ov.notes,
      })),
      bookLog: state.bookLog.slice(-150),
    };
    localStorage.setItem(storageKey(), JSON.stringify(payload));
  } catch {
    // localStorage ggf. nicht verfügbar
  }
}

function activateMode(mode) {
  cancelWalkAnimation();
  state.mode = mode === "verified_example" ? "verified_example" : "candidates";
  state.selectedIds = [];
  state.resolvedRoute = null;
  state.routingLoading = false;
  state.session = null;
  state.currentStopIndex = 0;
  state.isWalking = false;
  state.arrivalResolved = false;
  state.lastOutcome = null;
  state.sessionRecorded = false;
  state.sessionHighscoreId = null;
  state.sessionHighscoreError = false;

  if (state.mode === "candidates") {
    state.houses = state.rawCandidates;
  } else {
    const filtered = filterVerifiedCityHouses(
      state.rawVerifiedExample,
      state.cityConfig.id
    );
    state.houses = filtered.valid;
  }

  loadPersistedState();
  updateHeader();
  renderAll();
  fitMapToHouses();
}

function activateCity(cityId) {
  const data = state.cityData.get(cityId);
  if (!data) return;

  cancelWalkAnimation();
  state.cityConfig = data.config;
  state.rawCandidates = data.candidates;
  state.rawVerifiedExample = data.verified;
  state.selectedIds = [];
  state.session = null;
  state.currentStopIndex = 0;
  state.isWalking = false;
  state.arrivalResolved = false;
  state.lastOutcome = null;
  state.sessionRecorded = false;
  state.sessionHighscoreId = null;
  state.sessionHighscoreError = false;

  const verifiedCount = filterVerifiedCityHouses(
    data.verified,
    cityId
  ).valid.length;
  let nextMode = state.mode;
  if (
    state.mode === "candidates" &&
    data.candidates.length === 0 &&
    verifiedCount > 0
  ) {
    nextMode = "verified_example";
  } else if (
    state.mode === "verified_example" &&
    verifiedCount === 0 &&
    data.candidates.length > 0
  ) {
    nextMode = "candidates";
  }

  activateMode(nextMode);

  const citySelect = document.getElementById("city-select");
  if (citySelect) citySelect.value = cityId;
  const startCitySelect = document.getElementById("start-city-select");
  if (startCitySelect) startCitySelect.value = cityId;
}

function getHouseById(id) {
  return state.houses.find((h) => h.id === id) ?? null;
}

function getCurrentRouteSummary() {
  const points = state.selectedIds
    .map((id) => getHouseById(id))
    .filter(Boolean)
    .map((h) => ({ id: h.id, lat: h.lat, lng: h.lng }));

  if (points.length < 2) {
    return {
      legs: [],
      totalDistanceMeters: 0,
      totalEstimatedMinutes: 0,
      routingMode: "haversine_fallback",
      fallbackNotice: null,
    };
  }

  if (state.resolvedRoute) {
    const idsMatch =
      state.resolvedRoute.legs.length === points.length - 1 &&
      state.resolvedRoute.legs.every(
        (leg, i) => leg.fromId === points[i].id && leg.toId === points[i + 1].id
      );
    if (idsMatch) {
      // Gehzeit dynamisch an aktuelles Slider-Tempo anpassen
      const legs = state.resolvedRoute.legs.map((leg) => ({
        ...leg,
        estimatedWalkMinutes: leg.distanceMeters / state.walkSpeed / 60,
      }));
      return {
        ...state.resolvedRoute,
        legs,
        totalEstimatedMinutes: legs.reduce(
          (sum, leg) => sum + leg.estimatedWalkMinutes,
          0
        ),
      };
    }
  }

  const base = calculateRoute(points, state.walkSpeed);
  return {
    ...base,
    legs: base.legs.map((leg, i) => ({
      ...leg,
      routingMode: "haversine_fallback",
      geometry: [
        { lat: points[i].lat, lng: points[i].lng },
        { lat: points[i + 1].lat, lng: points[i + 1].lng },
      ],
      fallbackNotice: null,
    })),
    routingMode: "haversine_fallback",
    fallbackNotice: null,
  };
}

async function refreshResolvedRoute() {
  const points = state.selectedIds
    .map((id) => getHouseById(id))
    .filter(Boolean)
    .map((h) => ({ id: h.id, lat: h.lat, lng: h.lng }));

  if (points.length < 2) {
    state.resolvedRoute = null;
    state.routingLoading = false;
    renderSelectedStops();
    renderMap();
    return;
  }

  const reqId = ++state.routingRequestId;
  state.routingLoading = true;
  renderSelectedStops();

  const resolved = await resolveFootRoute(points, {
    walkSpeedMps: state.walkSpeed,
    timeoutMs: 4500,
  });

  if (reqId !== state.routingRequestId) return;
  state.resolvedRoute = resolved;
  state.routingLoading = false;
  renderSelectedStops();
  renderMap();
}

function toggleHouseSelection(id) {
  if (state.session) {
    showToast("Während einer aktiven Route ist die Auswahl gesperrt.");
    return;
  }
  const idx = state.selectedIds.indexOf(id);
  const wasSelected = idx >= 0;
  if (wasSelected) {
    state.selectedIds.splice(idx, 1);
  } else {
    state.selectedIds.push(id);
  }
  state.resolvedRoute = null;
  renderAll();
  refreshResolvedRoute();
  if (!wasSelected && state.selectedIds.length === 1) {
    focusRoutePanelOnMobile();
  }
}

function focusRoutePanelOnMobile() {
  if (!isMobileViewport() || state.activeTab !== "route") return;
  setMobileMapCollapsed(true);
  requestAnimationFrame(() => {
    document.getElementById("selected-stops")?.scrollIntoView({
      block: "start",
      behavior: "smooth",
    });
  });
}

function moveStop(index, delta) {
  const target = index + delta;
  if (target < 0 || target >= state.selectedIds.length) return;
  const copy = [...state.selectedIds];
  [copy[index], copy[target]] = [copy[target], copy[index]];
  state.selectedIds = copy;
  state.resolvedRoute = null;
  renderAll();
  refreshResolvedRoute();
}

function pickRandomRoute() {
  if (state.session) {
    showToast("Beende zuerst die aktuelle Abendroute.");
    return;
  }
  if (state.houses.length === 0) {
    showToast("Für diese Stadt sind noch keine Häuser hinterlegt.");
    return;
  }
  const pool = [...state.houses];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const minCount = Math.min(pool.length, 3);
  const maxCount = Math.min(pool.length, 5);
  const count = minCount + Math.floor(Math.random() * (maxCount - minCount + 1));
  state.selectedIds = pool.slice(0, count).map((h) => h.id);
  state.resolvedRoute = null;
  renderAll();
  fitMapToSelected();
  refreshResolvedRoute();
  focusRoutePanelOnMobile();
  showToast(
    `Zufällige Route mit ${count} ${count === 1 ? "Haus" : "Häusern"} gewählt.`
  );
}

function startEvening() {
  if (state.selectedIds.length < 1) return;

  const routePool =
    state.mode === "candidates"
      ? state.houses.map((h) => ({ ...h, verified: true }))
      : state.houses;

  try {
    const route = selectEveningRoute(
      routePool,
      state.selectedIds,
      state.cityConfig.id
    );
    const routeSummary = getCurrentRouteSummary();
    const session = startEveningSession(
      state.cityConfig.id,
      route,
      new Map(state.overlays),
      {
        walkSpeedMps: state.walkSpeed,
        routeSummary,
        startMinuteOfDay: parseStartTime(state.startTime),
      }
    );

    state.session = session;
    state.currentStopIndex = 0;
    state.arrivalResolved = false;
    state.lastOutcome = null;
    state.isWalking = false;
    state.sessionRecorded = false;
    state.sessionHighscoreId = null;
    state.sessionHighscoreError = false;
    state.eventOffset = state.etiquetteEvents.length
      ? Math.floor(Math.random() * state.etiquetteEvents.length)
      : 0;

    setActiveTab("session");
    renderAll();
    focusMapOnHouse(route[0]);
  } catch (err) {
    showToast(err.message);
  }
}

function resolveEventChoice(eventDef, option) {
  if (!state.session || state.arrivalResolved) return;
  const stop = state.session.route[state.currentStopIndex];
  if (!stop) return;

  const eventObj = {
    id: option.id,
    houseId: stop.id,
    title: `${eventDef.title} – ${option.label}`,
    description: eventDef.description,
    reputationDelta: option.reputationDelta,
    moodDelta: option.moodDelta,
    pegelDelta: option.pegelDelta ?? 0,
    durationMinutes: option.timeCostMinutes,
  };

  const nextSession = arriveAtHouse(state.session, stop.id, [eventObj]);
  const latestEntry = nextSession.bummelbuch[nextSession.bummelbuch.length - 1];
  const relatedTermIds = uniqueTermIds(
    eventDef.relatedTermIds ?? [],
    option.relatedTermIds ?? []
  );

  state.session = nextSession;
  state.overlays = new Map(nextSession.overlays);
  state.arrivalResolved = true;
  state.lastOutcome = {
    houseId: stop.id,
    eventId: eventDef.id,
    eventTitle: eventDef.title,
    choiceLabel: option.label,
    outcome: option.outcome ?? "",
    relatedTermIds,
    entry: latestEntry,
    feedback: latestEntry.feedback,
  };

  const origHouse = getHouseById(stop.id) ?? stop;
  state.bookLog.unshift({
    ...latestEntry,
    houseLabel: displayHouseName(origHouse),
    choiceLabel: option.label,
    delta: latestEntry.feedback.reputationDelta,
    previewMode: state.mode === "candidates",
  });

  persistState();
  updateHeader();
  renderAll();
}

function interpolateAlongPolyline(points, progress) {
  if (!points || points.length === 0) return null;
  if (points.length === 1 || progress <= 0) return points[0];
  if (progress >= 1) return points[points.length - 1];

  const segLengths = [];
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const dx = points[i + 1].lat - points[i].lat;
    const dy = points[i + 1].lng - points[i].lng;
    const len = Math.hypot(dx, dy);
    segLengths.push(len);
    total += len;
  }
  if (total === 0) return points[0];

  const target = total * progress;
  let acc = 0;
  for (let i = 0; i < segLengths.length; i++) {
    if (acc + segLengths[i] >= target) {
      const localT = segLengths[i] === 0 ? 0 : (target - acc) / segLengths[i];
      return {
        lat: points[i].lat + (points[i + 1].lat - points[i].lat) * localT,
        lng: points[i].lng + (points[i + 1].lng - points[i].lng) * localT,
      };
    }
    acc += segLengths[i];
  }
  return points[points.length - 1];
}

function walkToNextHouse() {
  if (!state.session || state.isWalking) return;
  const nextIndex = state.currentStopIndex + 1;
  if (nextIndex >= state.session.route.length) return;

  const from = state.session.route[state.currentStopIndex];
  const to = state.session.route[nextIndex];
  const leg = state.session.routeSummary.legs[state.currentStopIndex];
  const pathPoints =
    leg?.geometry && leg.geometry.length >= 2
      ? leg.geometry
      : [
          { lat: from.lat, lng: from.lng },
          { lat: to.lat, lng: to.lng },
        ];

  state.isWalking = true;
  state.arrivalResolved = false;
  state.lastOutcome = null;
  renderSessionPanel();

  if (
    state.usingSvgFallback ||
    !state.map ||
    typeof L === "undefined" ||
    (state.mobileMapCollapsed && canCollapseMap())
  ) {
    setTimeout(() => {
      state.isWalking = false;
      state.currentStopIndex = nextIndex;
      renderAll();
    }, 350);
    return;
  }

  const durationMs = 1400;
  const startTime = performance.now();

  if (state.walkerMarker) {
    state.walkerMarker.remove();
  }
  state.walkerMarker = L.marker([pathPoints[0].lat, pathPoints[0].lng], {
    interactive: false,
    icon: L.divIcon({
      className: "",
      html: `<div class="walker-pin"></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    }),
  }).addTo(state.map);

  const legBounds = L.latLngBounds(pathPoints.map((p) => [p.lat, p.lng]));
  state.map.fitBounds(legBounds.pad(0.45), { maxZoom: 16, animate: true });

  const step = (now) => {
    const t = Math.min(1, (now - startTime) / durationMs);
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const pos = interpolateAlongPolyline(pathPoints, eased);
    if (pos) {
      state.walkerMarker?.setLatLng([pos.lat, pos.lng]);
    }

    if (t < 1) {
      state.walkFrameId = requestAnimationFrame(step);
    } else {
      state.walkFrameId = null;
      state.isWalking = false;
      state.currentStopIndex = nextIndex;
      if (state.walkerMarker) {
        state.walkerMarker.remove();
        state.walkerMarker = null;
      }
      renderAll();
    }
  };

  state.walkFrameId = requestAnimationFrame(step);
}

function cancelWalkAnimation() {
  if (state.walkFrameId !== null) {
    cancelAnimationFrame(state.walkFrameId);
    state.walkFrameId = null;
  }
  if (state.walkerMarker) {
    state.walkerMarker.remove();
    state.walkerMarker = null;
  }
}

function finishEveningToPlanner() {
  cancelWalkAnimation();
  state.session = null;
  state.selectedIds = [];
  state.resolvedRoute = null;
  state.currentStopIndex = 0;
  state.arrivalResolved = false;
  state.lastOutcome = null;
  state.isWalking = false;
  state.sessionRecorded = false;
  state.sessionHighscoreId = null;
  state.sessionHighscoreError = false;
  setActiveTab("route");
  renderAll();
  fitMapToHouses();
}

function isMobileViewport() {
  // Im Querformat (z. B. Smartphone) liegen Karte und Spielecke nebeneinander.
  return window.matchMedia("(max-width: 920px) and (orientation: portrait)").matches;
}

function isCompactLandscape() {
  return window.matchMedia("(orientation: landscape) and (max-height: 540px)").matches;
}

function canCollapseMap() {
  return isMobileViewport() || isCompactLandscape();
}

function setMobileMapCollapsed(collapsed) {
  const shouldCollapse = Boolean(collapsed);
  state.mobileMapCollapsed = shouldCollapse;

  const workspace = document.querySelector(".workspace");
  const isCollapsedOnScreen = canCollapseMap() && shouldCollapse;
  workspace?.classList.toggle("mobile-map-collapsed", isCollapsedOnScreen);

  const btn = document.getElementById("btn-toggle-mobile-map");
  const label = document.getElementById("mobile-map-toggle-label");
  const icon = document.getElementById("mobile-map-toggle-icon");
  if (btn) {
    btn.setAttribute("aria-expanded", String(!shouldCollapse));
  }
  if (label) {
    label.textContent = shouldCollapse ? "Karte einblenden" : "Karte ausblenden";
  }
  if (icon) {
    icon.textContent = shouldCollapse ? "▼" : "▲";
  }

  if (!isCollapsedOnScreen) {
    requestAnimationFrame(() => {
      state.map?.invalidateSize?.();
    });
  }
}

function setActiveTab(tabName) {
  state.activeTab = tabName;
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    const active = btn.dataset.tab === tabName;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", active ? "true" : "false");
    btn.setAttribute("tabindex", active ? "0" : "-1");
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `panel-${tabName}`);
  });

  if (isMobileViewport()) {
    setMobileMapCollapsed(tabName !== "route");
  }
  const panelBody = document.querySelector(".panel-body");
  if (panelBody) panelBody.scrollTop = 0;
}

function updateCityContext() {
  const city = state.cityConfig;
  if (!city) return;

  const nameEl = document.getElementById("city-context-name");
  const textEl = document.getElementById("city-context-text");
  const statusEl = document.getElementById("city-context-status");
  const noticeEl = document.getElementById("city-empty-notice");
  const emptyNameEl = document.getElementById("city-empty-name");
  const subtitleEl = document.getElementById("route-subtitle");
  const mapPane = document.querySelector(".map-pane");

  if (nameEl) nameEl.textContent = city.name;
  if (textEl) textEl.textContent = city.context ?? "";
  if (subtitleEl) {
    const stopCount = state.selectedIds.length;
    subtitleEl.textContent = `${
      stopCount > 0
        ? `${stopCount} ${stopCount === 1 ? "Haus" : "Häuser"} · `
        : ""
    }Couleurbummel in ${city.name}`;
  }
  if (mapPane) {
    mapPane.setAttribute("aria-label", `Interaktive Karte von ${city.name}`);
  }
  if (statusEl) {
    if (state.houses.length === 0) {
      statusEl.textContent = "Keine Hausdaten";
    } else if (state.mode === "candidates") {
      statusEl.textContent = `${state.houses.length} Kandidaten (Vorschau)`;
    } else {
      statusEl.textContent = `${state.houses.length} verifiziert`;
    }
  }
  if (noticeEl) noticeEl.classList.toggle("hidden", state.houses.length > 0);
  if (emptyNameEl) emptyNameEl.textContent = city.name;
}

function setTabBadge(id, count) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = String(count);
  el.classList.toggle("tab-badge-empty", count === 0);
}

function updateHeader() {
  const modeLabel = document.getElementById("data-mode-label");
  const badge = document.getElementById("grounding-badge");
  const topVisits = document.getElementById("top-visits");
  const topRep = document.getElementById("top-rep");
  const citySelect = document.getElementById("city-select");

  if (citySelect && state.cityConfig) citySelect.value = state.cityConfig.id;

  if (state.houses.length === 0) {
    modeLabel.textContent = "Keine Hausdaten";
    badge.innerHTML = `Keine Häuser · <code>VerifiedHouse[]</code>`;
    badge.classList.remove("verified-mode");
  } else if (state.mode === "candidates") {
    modeLabel.textContent = `${state.houses.length} Kandidaten (Vorschau)`;
    badge.innerHTML = `Vorschau · <code>verified: false</code>`;
    badge.classList.remove("verified-mode");
  } else {
    modeLabel.textContent = `${state.houses.length} verifizierte Häuser`;
    badge.innerHTML = `Verifiziert · <code>verified: true</code>`;
    badge.classList.add("verified-mode");
  }

  topVisits.textContent = String(state.bookLog.length);
  setTabBadge("tab-book-count", state.bookLog.length);

  if (state.houses.length > 0) {
    const sum = state.houses.reduce(
      (acc, h) => acc + (state.overlays.get(h.id)?.reputation ?? 50),
      0
    );
    topRep.textContent = String(Math.round(sum / state.houses.length));
  } else {
    topRep.textContent = "–";
  }

  updatePlayerDisplay();
  updateCityContext();
}

function renderSelectedStops() {
  const container = document.getElementById("selected-stops");
  setTabBadge("tab-route-count", state.selectedIds.length);
  document.getElementById("btn-start-session").disabled =
    state.selectedIds.length < 1 || Boolean(state.session);

  if (state.selectedIds.length === 0) {
    container.innerHTML =
      state.houses.length === 0
        ? `<div class="empty-hint">Für <strong>${escapeHtml(getActiveCityName())}</strong> sind noch keine Häuser hinterlegt. ${noHousesHintHtml()}</div>`
        : `<div class="empty-hint">Klicke beliebig viele Häuser (mindestens 1) auf der Karte oder in der Liste unten an.</div>`;
  } else {
    container.innerHTML = state.selectedIds
      .map((id, idx) => {
        const h = getHouseById(id);
        if (!h) return "";
        return `
          <div class="stop-row">
            <span class="stop-num">${idx + 1}</span>
            <span class="stop-title" title="${escapeHtml(displayHouseName(h))}">${escapeHtml(displayHouseName(h))}</span>
            <div class="stop-actions">
              <button type="button" class="icon-btn" data-action="up" data-idx="${idx}" title="Nach oben" ${idx === 0 || state.session ? "disabled" : ""}>↑</button>
              <button type="button" class="icon-btn" data-action="down" data-idx="${idx}" title="Nach unten" ${idx === state.selectedIds.length - 1 || state.session ? "disabled" : ""}>↓</button>
              <button type="button" class="icon-btn" data-action="remove" data-id="${escapeHtml(id)}" title="Entfernen" ${state.session ? "disabled" : ""}>×</button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  const summary = getCurrentRouteSummary();
  document.getElementById("metric-distance").textContent =
    state.selectedIds.length >= 2 ? formatDistance(summary.totalDistanceMeters) : "–";
  document.getElementById("metric-time").textContent =
    state.selectedIds.length >= 2 ? formatMinutes(summary.totalEstimatedMinutes) : "–";

  const routingEl = document.getElementById("metric-routing");
  const noticeEl = document.getElementById("routing-notice");
  if (state.selectedIds.length < 2) {
    routingEl.textContent = "–";
    noticeEl.classList.add("hidden");
  } else if (state.routingLoading) {
    routingEl.textContent = "Lädt…";
    noticeEl.classList.add("hidden");
  } else if (summary.routingMode === "osrm_foot") {
    routingEl.textContent = "Fußweg";
    noticeEl.classList.add("hidden");
  } else {
    routingEl.textContent = "Luftlinie";
    if (summary.fallbackNotice) {
      noticeEl.textContent = summary.fallbackNotice;
      noticeEl.classList.remove("hidden");
    } else {
      noticeEl.classList.add("hidden");
    }
  }

  document.getElementById("metric-speed").textContent = `${state.walkSpeed
    .toFixed(1)
    .replace(".", ",")} m/s`;
}

function renderHouseList() {
  const query = state.search.trim().toLowerCase();
  const filtered = state.houses.filter((h) => {
    if (!query) return true;
    return (
      displayHouseName(h).toLowerCase().includes(query) ||
      h.id.toLowerCase().includes(query)
    );
  });

  document.getElementById("house-list-count").textContent = String(filtered.length);
  const container = document.getElementById("house-list");
  if (state.houses.length === 0) {
    container.innerHTML = `<div class="empty-hint">${noHousesHintHtml()}</div>`;
    return;
  }
  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-hint">Kein Haus gefunden.</div>`;
    return;
  }

  container.innerHTML = filtered
    .map((h) => {
      const selIdx = state.selectedIds.indexOf(h.id);
      const ov = state.overlays.get(h.id);
      const tag = selIdx >= 0 ? `#${selIdx + 1}` : `Ruf ${ov?.reputation ?? 50}`;
      return `
        <button type="button" class="house-item ${selIdx >= 0 ? "selected" : ""}" data-select-house="${escapeHtml(h.id)}">
          <div class="house-item-main">
            <span class="house-item-name">${escapeHtml(displayHouseName(h))}</span>
            <span class="house-item-meta">${escapeHtml(h.id)} · Besuche: ${ov?.visitedCount ?? 0}</span>
          </div>
          <span class="house-item-tag">${escapeHtml(tag)}</span>
        </button>
      `;
    })
    .join("");
}

function renderSessionMeters(reputation, mood, pegel) {
  return `
    <div class="status-meters">
      <div class="meter-box">
        <div class="meter-top"><span>Ruf</span><strong>${reputation}</strong></div>
        <div class="meter-bar"><div class="meter-bar-fill meter-rep" style="width:${reputation}%"></div></div>
      </div>
      <div class="meter-box">
        <div class="meter-top"><span>Stimmung</span><strong>${mood}</strong></div>
        <div class="meter-bar"><div class="meter-bar-fill meter-mood" style="width:${mood}%"></div></div>
      </div>
      <div class="meter-box">
        <div class="meter-top"><span>Pegel</span><strong>${pegel}</strong></div>
        <div class="meter-bar"><div class="meter-bar-fill meter-pegel ${pegel >= 75 ? "high" : ""}" style="width:${pegel}%"></div></div>
      </div>
    </div>
  `;
}

function renderSessionPanel() {
  const container = document.getElementById("session-content");
  if (!state.session) {
    const noHouses = state.houses.length === 0;
    container.innerHTML = noHouses
      ? `
      <div class="card">
        <h2>Noch keine Häuser in ${escapeHtml(getActiveCityName())}</h2>
        <p class="muted small">${noHousesHintHtml()}</p>
      </div>
    `
      : `
      <div class="card">
        <h2>Noch kein Abend gestartet</h2>
        <p class="muted small">
          Spieler: <strong>${escapeHtml(getBierspitz())}</strong>${getBund() ? ` · Bund: <strong>${escapeHtml(getBund())}</strong>` : ""}<br />
          Beginn: <strong>${escapeHtml(normalizeStartTime(state.startTime))} Uhr</strong>.<br />
          Wähle im Tab <strong>Route</strong> beliebig viele Häuser (mindestens 1) aus
          (oder nutze <em>Zufall</em>) und starte deinen Couleurbummel.
        </p>
        <button type="button" class="btn-primary" id="btn-go-route">Zur Routenwahl</button>
      </div>
    `;
    document.getElementById("btn-go-route")?.addEventListener("click", () => {
      setActiveTab("route");
    });
    return;
  }

  const session = state.session;
  const sched = session.schedule;
  const visitedCount = session.bummelbuch.length;
  const totalStops = session.route.length;
  const progressPct = Math.round((visitedCount / totalStops) * 100);
  const allDone = visitedCount === totalStops;
  const timeText = formatTimeOfDay(sched.currentMinuteOfDay);
  const elapsedText = `${Math.round(sched.elapsedMinutes)} min seit Beginn`;

  if (allDone) {
    maybeRecordHighscore(session);
    const breakdown = calculateEveningScore(session);
    const recorded = state.highscores.find(
      (entry) => entry.id === state.sessionHighscoreId
    );
    const rank = recorded
      ? state.highscores.findIndex((entry) => entry.id === recorded.id) + 1
      : null;
    const highscoreLine = state.sessionHighscoreError
      ? `Bierspitz <strong>${escapeHtml(getBierspitz())}</strong> erreicht <strong>${breakdown.score} Punkte</strong> – der Online-Highscore konnte nicht gespeichert werden. Bitte Verbindung prüfen.`
      : rank
        ? `Bierspitz <strong>${escapeHtml(getBierspitz())}</strong> steht mit <strong>${breakdown.score} Punkten</strong> auf Platz <strong>${rank}</strong> der Highscore-Liste.`
        : `Bierspitz <strong>${escapeHtml(getBierspitz())}</strong> erreicht <strong>${breakdown.score} Punkte</strong> – für die Top ${HIGHSCORE_MAX_ENTRIES} hat es diesmal nicht gereicht.`;
    const rows = session.bummelbuch
      .map((entry, i) => {
        const orig = getHouseById(entry.houseId);
        return `
          <div class="book-entry">
            <div class="book-entry-top">
              <span>${i + 1}. ${escapeHtml(orig ? displayHouseName(orig) : entry.houseId)}</span>
              <span>${escapeHtml(entry.timeOfDay)} Uhr</span>
            </div>
            <div class="book-entry-sub">${escapeHtml(entry.feedback.summary)}</div>
          </div>
        `;
      })
      .join("");

    container.innerHTML = `
      <div class="card">
        <figure class="gameplay-banner">
          <img src="/scenes/summary.jpg" alt="Stimmungsvolle Illustration eines offenen Bummelbuchs im Laternenlicht" loading="lazy" decoding="async" />
        </figure>
        <div class="card-header">
          <h2>Abend abgeschlossen</h2>
          <span class="phase-badge">${escapeHtml(timeText)} Uhr · ${escapeHtml(elapsedText)}</span>
        </div>
        <p class="muted small">${highscoreLine}</p>
        <div class="progress-track"><div class="progress-fill" style="width:100%"></div></div>
        <div class="route-metrics">
          <div class="metric"><span>Distanz</span><strong>${formatDistance(session.routeSummary.totalDistanceMeters)}</strong></div>
          <div class="metric"><span>Gehzeit</span><strong>${formatMinutes(session.routeSummary.totalEstimatedMinutes)}</strong></div>
          <div class="metric"><span>Routing</span><strong>${session.routeSummary.routingMode === "osrm_foot" ? "Fußweg" : "Luftlinie"}</strong></div>
        </div>
        ${renderSessionMeters(
          Math.round(
            session.bummelbuch.reduce((s, e) => s + e.reputationAfter, 0) /
              session.bummelbuch.length
          ),
          session.player.mood,
          session.player.pegel
        )}
        <div class="book-list">${rows}</div>
        <button type="button" class="btn-primary" id="btn-new-evening">Neuen Abend planen</button>
      </div>
    `;
    document.getElementById("btn-new-evening")?.addEventListener("click", finishEveningToPlanner);
    renderHighscorePanel();
    return;
  }

  const currentStop = session.route[state.currentStopIndex];
  const origHouse = getHouseById(currentStop.id) ?? currentStop;
  const overlay = session.overlays.get(currentStop.id);
  const eventDef = getEtiquetteEventForStop(state.currentStopIndex);
  const hasNextLeg = state.currentStopIndex < session.route.length - 1;
  const nextLeg = session.routeSummary.legs[state.currentStopIndex];

  let actionBlock = "";
  if (state.isWalking) {
    actionBlock = `
      <div class="card">
        <figure class="gameplay-banner">
          <img src="/scenes/walk.jpg" alt="Stimmungsvolle Illustration einer abendlichen Kopfsteinpflasterstraße mit Laternen" loading="eager" decoding="async" />
        </figure>
        <h2>Unterwegs…</h2>
        <p class="muted small">
          Fußweg zu <strong>${escapeHtml(displayHouseName(origHouse))}</strong> wird auf der Karte animiert.
        </p>
      </div>
    `;
  } else if (!state.arrivalResolved) {
    if (!eventDef) {
      actionBlock = `
        <div class="card">
          <h2>Keine Etikette-Daten geladen</h2>
          <p class="muted small">Bitte <code>data/gameplay/etiquette_events.json</code> prüfen.</p>
        </div>
      `;
    } else {
      actionBlock = `
        <div class="card">
          <div class="event-scene">${renderScene(getEventSceneName(eventDef.id))}</div>
          <div class="event-heading">
            <span class="event-icon">${renderIcon(getEventIconName(eventDef.id), "event-icon-svg")}</span>
            <h2>${escapeHtml(eventDef.title)}</h2>
          </div>
          <p class="muted small">${escapeHtml(eventDef.description)}</p>
          ${renderGlossaryInfo(eventDef.relatedTermIds ?? [], "Begriffe an dieser Station")}
          <div class="choice-list">
            ${eventDef.options
              .map(
                (option, idx) => `
                <button type="button" class="choice-btn" data-choice-idx="${idx}">
                  <span class="choice-icon">${renderIcon(getOptionIconName(option.id), "choice-icon-svg")}</span>
                  <span class="choice-content">
                    <strong>${escapeHtml(option.label)}</strong>
                    <span class="choice-hint">${escapeHtml(option.hint)}</span>
                    <span class="choice-meta">≈ ${option.timeCostMinutes} min · Ruf ${signedNumber(option.reputationDelta)} · Stimmung ${signedNumber(option.moodDelta)}${option.pegelDelta ? ` · Pegel ${signedNumber(option.pegelDelta)}` : ""}</span>
                    <span class="choice-terms">${uniqueTermIds(option.relatedTermIds ?? []).map(glossaryChip).join(" ")}</span>
                  </span>
                </button>
              `
              )
              .join("")}
          </div>
        </div>
      `;
    }
  } else {
    const out = state.lastOutcome;
    actionBlock = `
      <div class="card">
        <div class="event-scene">${renderScene(getEventSceneName(out.eventId))}</div>
        <div class="event-heading">
          <span class="event-icon">${renderIcon(getEventIconName(out.eventId), "event-icon-svg")}</span>
          <h2>Besuch eingetragen (${escapeHtml(out.entry.timeOfDay)} Uhr)</h2>
        </div>
        <p class="small">Entscheidung: <strong>${escapeHtml(out.choiceLabel)}</strong></p>
        ${out.outcome ? `<p class="muted small">${escapeHtml(out.outcome)}</p>` : ""}
        <p class="feedback-line">${escapeHtml(out.feedback.summary)}</p>
        ${renderGlossaryInfo(out.relatedTermIds ?? [], "Begriffe zur Entscheidung")}
        ${
          hasNextLeg
            ? `<button type="button" class="btn-primary" id="btn-walk-next">Weiter (${formatDistance(nextLeg.distanceMeters)} · ${formatMinutes(nextLeg.estimatedWalkMinutes)})</button>`
            : ""
        }
      </div>
    `;
  }

  container.innerHTML = `
    <div class="card">
      <figure class="gameplay-banner">
        <img src="/scenes/arrival.jpg" alt="Stimmungsvolle Illustration einer abendlichen Haustür im Laternenlicht" loading="eager" decoding="async" />
      </figure>
      <div class="card-header">
        <h2>Station ${state.currentStopIndex + 1} von ${totalStops}</h2>
        <button type="button" class="btn-link danger-link" id="btn-abort-session">Abbrechen</button>
      </div>
      <div class="card-header">
        <span class="phase-badge">${escapeHtml(timeText)} Uhr · ${escapeHtml(PHASE_LABELS[sched.phase] ?? sched.phase)}</span>
        <span class="phase-badge">${escapeHtml(elapsedText)}</span>
      </div>
      <div class="progress-track"><div class="progress-fill" style="width:${progressPct}%"></div></div>
      <div>
        <strong style="font-size:1rem">${escapeHtml(displayHouseName(origHouse))}</strong>
        <p class="muted small"><code>${escapeHtml(origHouse.id)}</code></p>
      </div>
      ${renderSessionMeters(overlay?.reputation ?? 50, session.player.mood, session.player.pegel)}
      <div class="meta-grid">
        <div class="meta-box"><span>verified (Rohdaten)</span><strong>${origHouse.verified ? "true" : "false"}</strong></div>
        <div class="meta-box"><span>guestPolicy</span><strong>${escapeHtml(origHouse.guestPolicy ?? "null (unbekannt)")}</strong></div>
      </div>
      ${
        origHouse.sourceRef
          ? `<details class="source-details">
              <summary>Quelle anzeigen (${escapeHtml(origHouse.sourceType ?? "unbekannt")})</summary>
              <p>${escapeHtml(origHouse.sourceRef)}</p>
            </details>`
          : ""
      }
    </div>
    ${actionBlock}
  `;

  document.getElementById("btn-abort-session")?.addEventListener("click", finishEveningToPlanner);
  document.getElementById("btn-walk-next")?.addEventListener("click", walkToNextHouse);
  container.querySelectorAll("[data-choice-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!eventDef) return;
      const option = eventDef.options[Number(btn.dataset.choiceIdx)];
      if (!option) return;
      resolveEventChoice(eventDef, option);
    });
  });
}

function renderBookPanel() {
  const container = document.getElementById("book-list");
  if (state.bookLog.length === 0) {
    container.innerHTML = `<div class="empty-hint">Noch keine Einträge im Bummelbuch. Starte eine Abendroute!</div>`;
    return;
  }

  container.innerHTML = state.bookLog
    .map((entry) => {
      const deltaClass =
        entry.delta > 0 ? "delta-pos" : entry.delta < 0 ? "delta-neg" : "delta-zero";
      const deltaSign = entry.delta > 0 ? "+" : "";
      const summaryLine = entry.feedback?.summary
        ? entry.feedback.summary
        : `Ruf ${deltaSign}${entry.delta} → ${entry.reputationAfter}`;
      return `
        <div class="book-entry">
          <div class="book-entry-top">
            <span>${escapeHtml(entry.houseLabel ?? entry.houseId)}</span>
            <span class="${deltaClass}">${escapeHtml(entry.timeOfDay ?? "")} · ${deltaSign}${entry.delta}</span>
          </div>
          <div class="book-entry-sub">${escapeHtml(summaryLine)}</div>
          <div class="book-entry-sub">
            ${escapeHtml(entry.choiceLabel ?? entry.eventId ?? "Besuch")}${entry.previewMode ? " · Vorschau" : ""}
          </div>
        </div>
      `;
    })
    .join("");
}

function sourceLinkHtml(source) {
  return `<a class="source-link" href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.provider || source.title)}</a>`;
}

function renderSourceList() {
  const container = document.getElementById("source-list");
  if (!container) return;
  const badge = document.getElementById("source-count");
  if (badge) badge.textContent = String(state.sources.length);
  if (state.sources.length === 0) {
    container.innerHTML = "";
    return;
  }
  container.innerHTML = state.sources
    .map(
      (source) => `
        <details class="source-entry" open>
          <summary><strong>${escapeHtml(source.title)}</strong>${source.author ? ` · ${escapeHtml(source.author)}` : ""}</summary>
          <p class="source-meta">
            ${escapeHtml([source.publisher, source.edition].filter(Boolean).join(" · "))}
            ${source.url ? ` · ${sourceLinkHtml(source)}` : ""}
          </p>
          ${source.note ? `<p class="glossary-tip">${escapeHtml(source.note)}</p>` : ""}
        </details>
      `
    )
    .join("");
}

function renderGlossaryPanel() {
  const container = document.getElementById("glossary-list");
  if (!container) return;

  const query = state.glossarySearch.trim().toLowerCase();
  const filtered = state.glossary.filter((term) => {
    if (!query) return true;
    const sourceText = (term.sourceIds ?? [])
      .map((id) => getSourceById(id))
      .filter(Boolean)
      .map((source) => `${source.title} ${source.author ?? ""}`)
      .join(" ");
    return [term.term, term.category, term.shortDefinition, term.etiquetteTip, sourceText]
      .join(" ")
      .toLowerCase()
      .includes(query);
  });

  const countEl = document.getElementById("glossary-count");
  if (countEl) {
    countEl.textContent =
      filtered.length === state.glossary.length
        ? `${state.glossary.length} Begriffe`
        : `${filtered.length} von ${state.glossary.length} Begriffen`;
  }
  setTabBadge("tab-glossary-count", state.glossary.length);

  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-hint">Kein Begriff gefunden.</div>`;
    return;
  }

  container.innerHTML = filtered
    .map((term) => {
      const sourceLines = (term.sourceIds ?? [])
        .map((id) => getSourceById(id))
        .filter(Boolean)
        .map(
          (source) =>
            `<p class="glossary-source">Quelle: <strong>${escapeHtml(source.title)}</strong>${source.author ? ` (${escapeHtml(source.author)})` : ""}${source.url ? ` · ${sourceLinkHtml(source)}` : ""}</p>`
        )
        .join("");
      return `
        <article class="glossary-item">
          <div class="glossary-item-top">
            <strong class="glossary-term" title="${escapeHtml(term.shortDefinition)}">${escapeHtml(term.term)}</strong>
            <span class="glossary-category">${escapeHtml(term.category)}</span>
          </div>
          <p class="glossary-def">${escapeHtml(term.shortDefinition)}</p>
          <p class="glossary-tip"><span>Etikette:</span> ${escapeHtml(term.etiquetteTip)}</p>
          ${sourceLines}
        </article>
      `;
    })
    .join("");
}

function renderHighscorePanel() {
  const container = document.getElementById("highscore-list");
  if (!container) return;

  setTabBadge("tab-highscore-count", state.highscores.length);

  const note = document.getElementById("highscore-storage-note");
  if (note) {
    note.textContent = state.account
      ? "Abgeschlossene Abende mit deinem Bierspitz – online in deinem Spielerkonto gespeichert. Bewertung: Ruf 50 %, Stimmung 35 %, Maßhalten 15 %."
      : "Abgeschlossene Abende mit deinem Bierspitz – lokal in deinem Browser gespeichert. Bewertung: Ruf 50 %, Stimmung 35 %, Maßhalten 15 %.";
  }

  if (state.highscores.length === 0) {
    container.innerHTML = state.account
      ? `<div class="empty-hint">Noch keine abgeschlossenen Abende in deinem Online-Konto. Beende eine Route mit mindestens einem Haus, um deinen Bierspitz in die Highscore-Liste einzutragen.</div>`
      : `<div class="empty-hint">Noch keine abgeschlossenen Abende. Beende eine Route mit mindestens einem Haus, um mit deinem Bierspitz in die Highscore-Liste einzuziehen.</div>`;
    return;
  }

  const currentBierspitz = getBierspitz();
  container.innerHTML = state.highscores
    .map(
      (entry, index) => `
        <div class="book-entry highscore-entry ${entry.bierspitz === currentBierspitz ? "highscore-current" : ""}">
          <div class="book-entry-top">
            <span>#${index + 1} · <strong>${escapeHtml(entry.bierspitz)}</strong>${entry.bund ? ` <span class="highscore-bund">(${escapeHtml(entry.bund)})</span>` : ""}</span>
            <span class="highscore-score">${entry.score} Punkte</span>
          </div>
          <div class="book-entry-sub">
            ${entry.stops > 0 ? `${entry.stops} ${entry.stops === 1 ? "Haus" : "Häuser"} · ` : ""}${escapeHtml(entry.cityName)} · Ruf ${entry.reputationAvg} · Stimmung ${entry.mood} · Pegel ${entry.pegel}
          </div>
          <div class="book-entry-sub">
            ${entry.startTime ? `Beginn ${escapeHtml(entry.startTime)} Uhr · ` : ""}${escapeHtml(formatFinishedAt(entry.finishedAt))}
          </div>
        </div>
      `
    )
    .join("");
}

function initMap() {
  const center = state.cityConfig.center;
  if (typeof L === "undefined") {
    state.usingSvgFallback = true;
    document.getElementById("map").classList.add("hidden");
    document.getElementById("svg-fallback").classList.remove("hidden");
    document.getElementById("map-note").textContent =
      "Offline-SVG-Kartenmodus (Leaflet nicht verfügbar)";
    return;
  }

  state.map = L.map("map", {
    center: [center.lat, center.lng],
    zoom: 14,
    zoomControl: true,
  });

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap-Mitwirkende",
  }).addTo(state.map);

  state.routeLayer = L.layerGroup().addTo(state.map);
  state.markersLayer = L.layerGroup().addTo(state.map);
  exposeMapActions();
}

function fitMapToCity() {
  if (state.usingSvgFallback || !state.map || !state.cityConfig) return;
  const { bounds, center } = state.cityConfig;
  const cityBounds = L.latLngBounds(
    [bounds.southWest.lat, bounds.southWest.lng],
    [bounds.northEast.lat, bounds.northEast.lng]
  );
  state.map.fitBounds(cityBounds, { padding: [16, 16] });
  state.map.setView([center.lat, center.lng], state.map.getZoom(), {
    animate: false,
  });
}

function fitMapToHouses() {
  if (state.usingSvgFallback || !state.map) return;
  if (state.houses.length === 0) {
    fitMapToCity();
    return;
  }
  const latLngs = state.houses.map((h) => [h.lat, h.lng]);
  state.map.fitBounds(L.latLngBounds(latLngs).pad(0.18), { maxZoom: 15 });
}

function fitMapToSelected() {
  if (state.usingSvgFallback || !state.map || state.selectedIds.length === 0) return;
  const latLngs = state.selectedIds
    .map((id) => getHouseById(id))
    .filter(Boolean)
    .map((h) => [h.lat, h.lng]);
  if (latLngs.length >= 2) {
    state.map.fitBounds(L.latLngBounds(latLngs).pad(0.32), { maxZoom: 16 });
  }
}

function focusMapOnHouse(house) {
  if (state.usingSvgFallback || !state.map || !house) return;
  state.map.setView([house.lat, house.lng], Math.max(state.map.getZoom(), 15), {
    animate: true,
  });
}

// Fernbedienungs-/TV-Steuerung: wird vom Android-TV-Wrapper (android/assets/tv-nav.js) genutzt.
function exposeMapActions() {
  const panStep = 140;
  window.__bbMapActions = {
    zoomIn: () => state.map?.zoomIn(),
    zoomOut: () => state.map?.zoomOut(),
    panUp: () => state.map?.panBy([0, -panStep], { animate: true }),
    panDown: () => state.map?.panBy([0, panStep], { animate: true }),
    panLeft: () => state.map?.panBy([-panStep, 0], { animate: true }),
    panRight: () => state.map?.panBy([panStep, 0], { animate: true }),
    fit: () => fitMapToHouses(),
  };
}

function renderSvgFallback() {
  const container = document.getElementById("svg-fallback");
  if (state.houses.length === 0) {
    container.innerHTML = `<div class="empty-hint" style="margin:24px">${escapeHtml(
      getActiveCityName()
    )}: ${noHousesHintHtml()}</div>`;
    return;
  }
  const lats = state.houses.map((h) => h.lat);
  const lngs = state.houses.map((h) => h.lng);
  const minLat = Math.min(...lats) - 0.003;
  const maxLat = Math.max(...lats) + 0.003;
  const minLng = Math.min(...lngs) - 0.004;
  const maxLng = Math.max(...lngs) + 0.004;
  const w = 800;
  const h = 600;
  const project = (pt) => ({
    x: ((pt.lng - minLng) / (maxLng - minLng)) * w,
    y: h - ((pt.lat - minLat) / (maxLat - minLat)) * h,
  });

  const visitedSet = new Set(state.session?.bummelbuch.map((e) => e.houseId) ?? []);
  const summary = getCurrentRouteSummary();
  const polylines = summary.legs
    .map((leg) => {
      const pts = leg.geometry
        .map((pt) => {
          const p = project(pt);
          return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        })
        .join(" ");
      const dash = leg.routingMode === "osrm_foot" ? "" : 'stroke-dasharray="8 6"';
      return `<polyline points="${pts}" fill="none" stroke="#d4a259" stroke-width="3" ${dash} />`;
    })
    .join("");

  const circles = state.houses
    .map((house) => {
      const p = project(house);
      const selIdx = state.selectedIds.indexOf(house.id);
      const visited = visitedSet.has(house.id);
      const fill = visited ? "#45b384" : selIdx >= 0 ? "#d4a259" : "#f3ede0";
      const r = selIdx >= 0 || visited ? 12 : 7;
      return `
        <g style="cursor:pointer" data-svg-house="${escapeHtml(house.id)}">
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r}" fill="${fill}" stroke="#0b1119" stroke-width="2" />
          ${selIdx >= 0 ? `<text x="${p.x.toFixed(1)}" y="${(p.y + 4).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#111824">${visited ? "✓" : selIdx + 1}</text>` : ""}
          <title>${escapeHtml(displayHouseName(house))}</title>
        </g>
      `;
    })
    .join("");

  container.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" style="background:#141c27">
      ${polylines}
      ${circles}
    </svg>
  `;
  container.querySelectorAll("[data-svg-house]").forEach((el) => {
    el.addEventListener("click", () => toggleHouseSelection(el.getAttribute("data-svg-house")));
  });
}

function renderMap() {
  if (state.usingSvgFallback) {
    renderSvgFallback();
    return;
  }
  if (!state.map) return;

  state.markersLayer.clearLayers();
  state.routeLayer.clearLayers();

  const visitedSet = new Set(state.session?.bummelbuch.map((e) => e.houseId) ?? []);
  const summary = getCurrentRouteSummary();

  summary.legs.forEach((leg) => {
    const coords = leg.geometry.map((p) => [p.lat, p.lng]);
    const isStreet = leg.routingMode === "osrm_foot";
    L.polyline(coords, {
      color: "#d4a259",
      weight: isStreet ? 4.5 : 3.5,
      opacity: isStreet ? 0.94 : 0.78,
      dashArray: isStreet ? null : "8 8",
    }).addTo(state.routeLayer);

    const midPoint = interpolateAlongPolyline(leg.geometry, 0.5);
    if (midPoint) {
      L.marker([midPoint.lat, midPoint.lng], {
        interactive: false,
        icon: L.divIcon({
          className: "",
          html: `<div class="leg-label">${formatDistance(leg.distanceMeters)} · ${formatMinutes(leg.estimatedWalkMinutes)}</div>`,
          iconSize: [110, 22],
          iconAnchor: [55, 11],
        }),
      }).addTo(state.routeLayer);
    }
  });

  for (const house of state.houses) {
    const selIdx = state.selectedIds.indexOf(house.id);
    const visited = visitedSet.has(house.id);
    let pinHtml = `<div class="house-pin house-pin-default"></div>`;
    let size = 16;
    if (visited) {
      pinHtml = `<div class="house-pin house-pin-visited">✓</div>`;
      size = 24;
    } else if (selIdx >= 0) {
      pinHtml = `<div class="house-pin house-pin-selected">${selIdx + 1}</div>`;
      size = 28;
    }

    const marker = L.marker([house.lat, house.lng], {
      icon: L.divIcon({
        className: "",
        html: pinHtml,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      }),
      zIndexOffset: selIdx >= 0 || visited ? 500 : 100,
    });

    const ov = state.overlays.get(house.id);
    const tooltipText = `${displayHouseName(house)} · Ruf ${ov?.reputation ?? 50}${
      house.verified ? "" : " · Vorschau"
    }`;
    marker.bindTooltip(tooltipText, { direction: "top", offset: [0, -10] });
    marker.on("click", () => toggleHouseSelection(house.id));
    marker.addTo(state.markersLayer);
  }
}

function renderAll() {
  renderSelectedStops();
  renderHouseList();
  renderSessionPanel();
  renderBookPanel();
  renderSourceList();
  renderGlossaryPanel();
  renderHighscorePanel();
  renderMap();
  updateCityContext();
}

function bindEvents() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => setActiveTab(btn.dataset.tab));
  });

  document.getElementById("btn-toggle-mobile-map")?.addEventListener("click", () => {
    setMobileMapCollapsed(!state.mobileMapCollapsed);
  });

  const mobileQuery = window.matchMedia("(max-width: 920px) and (orientation: portrait)");
  mobileQuery.addEventListener?.("change", () => {
    setMobileMapCollapsed(mobileQuery.matches && state.activeTab !== "route");
  });

  document.getElementById("city-select")?.addEventListener("change", (e) => {
    const cityId = e.target.value;
    const entry = getCityEntry(cityId);
    activateCity(cityId);
    if (entry) showToast(`Stadt gewechselt: ${entry.name}`);
  });

  document.getElementById("btn-random-route").addEventListener("click", pickRandomRoute);
  document.getElementById("btn-clear-route").addEventListener("click", () => {
    if (state.session) {
      showToast("Beende zuerst die aktuelle Abendroute.");
      return;
    }
    state.selectedIds = [];
    state.resolvedRoute = null;
    renderAll();
    if (isMobileViewport()) setMobileMapCollapsed(false);
  });
  document.getElementById("btn-start-session").addEventListener("click", startEvening);

  const syncStartTimeInputs = (value) => {
    const normalized = normalizeStartTime(value);
    state.startTime = normalized;
    const routeTime = document.getElementById("time-select");
    const startTime = document.getElementById("start-time-select");
    if (routeTime) routeTime.value = normalized;
    if (startTime) startTime.value = normalized;
  };

  document.getElementById("time-select")?.addEventListener("change", (e) => {
    syncStartTimeInputs(e.target.value);
    renderSessionPanel();
  });

  document.getElementById("start-time-select")?.addEventListener("change", (e) => {
    syncStartTimeInputs(e.target.value);
    renderSessionPanel();
  });

  document.getElementById("walk-speed").addEventListener("input", (e) => {
    state.walkSpeed = Number(e.target.value);
    renderSelectedStops();
    renderMap();
  });

  document.getElementById("house-search").addEventListener("input", (e) => {
    state.search = e.target.value;
    renderHouseList();
  });

  document.getElementById("glossary-search")?.addEventListener("input", (e) => {
    state.glossarySearch = e.target.value;
    renderGlossaryPanel();
  });

  document.getElementById("selected-stops").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === "up") moveStop(Number(btn.dataset.idx), -1);
    if (action === "down") moveStop(Number(btn.dataset.idx), 1);
    if (action === "remove") toggleHouseSelection(btn.dataset.id);
  });

  document.getElementById("house-list").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-select-house]");
    if (!btn) return;
    toggleHouseSelection(btn.dataset.selectHouse);
  });

  document.getElementById("btn-reset-storage").addEventListener("click", () => {
    localStorage.removeItem(storageKey());
    loadPersistedState();
    updateHeader();
    renderAll();
    showToast("Lokales Bummelbuch zurückgesetzt.");
  });

  document.getElementById("btn-reset-highscores")?.addEventListener("click", async () => {
    if (state.account) {
      try {
        const data = await apiRequest("/api/highscores", { method: "DELETE" });
        state.highscores = mapHighscores(data.highscores);
        renderHighscorePanel();
        showToast("Online-Highscores zurückgesetzt.");
      } catch (error) {
        showToast(error.message);
      }
      return;
    }
    state.highscores = [];
    persistHighscores();
    renderHighscorePanel();
    showToast("Highscore-Liste zurückgesetzt.");
  });

  document.getElementById("btn-footer-sources")?.addEventListener("click", () => {
    setActiveTab("lexikon");
    const archive = document.querySelector(".source-archive");
    if (archive) {
      archive.open = true;
      const summary = archive.querySelector("summary");
      summary?.focus({ preventScroll: true });
      archive.scrollIntoView({ block: "start", behavior: "smooth" });
    }
  });

  // Tastaturbedienung der Tab-Leiste (Pfeiltasten, Pos1, Ende)
  const tabList = document.querySelector(".panel-tabs");
  tabList?.addEventListener("keydown", (event) => {
    const tabs = [...tabList.querySelectorAll(".tab-btn")];
    const current = tabs.indexOf(document.activeElement);
    if (current === -1) return;
    let next = -1;
    if (event.key === "ArrowRight") next = (current + 1) % tabs.length;
    if (event.key === "ArrowLeft") next = (current - 1 + tabs.length) % tabs.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = tabs.length - 1;
    if (next === -1) return;
    event.preventDefault();
    tabs[next].focus();
    setActiveTab(tabs[next].dataset.tab);
  });
}

function initSidebarResizer() {
  const workspace = document.querySelector(".workspace");
  const resizer = document.getElementById("pane-resizer");
  if (!workspace || !resizer) return;

  const isDesktop = () => window.matchMedia("(min-width: 921px)").matches;
  const getMaxWidth = () =>
    Math.max(
      SIDEBAR_MIN_WIDTH,
      Math.min(
        SIDEBAR_MAX_WIDTH,
        window.innerWidth - SIDEBAR_MIN_MAP_WIDTH - SIDEBAR_RESIZER_WIDTH
      )
    );
  const clampWidth = (width) =>
    Math.min(getMaxWidth(), Math.max(SIDEBAR_MIN_WIDTH, Math.round(width)));

  let invalidateFrame = null;
  const invalidateMapSoon = () => {
    if (invalidateFrame !== null) return;
    invalidateFrame = requestAnimationFrame(() => {
      invalidateFrame = null;
      state.map?.invalidateSize?.();
    });
  };

  const applyWidth = (width, { persist = false } = {}) => {
    const clamped = clampWidth(Number.isFinite(width) ? width : SIDEBAR_DEFAULT_WIDTH);
    state.sidebarWidth = clamped;
    workspace.style.setProperty("--side-width", `${clamped}px`);
    resizer.setAttribute("aria-valuenow", String(clamped));
    resizer.setAttribute("aria-valuemax", String(getMaxWidth()));
    if (persist) {
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(clamped));
      } catch {
        // localStorage ggf. nicht verfügbar
      }
    }
    return clamped;
  };

  let storedWidth = SIDEBAR_DEFAULT_WIDTH;
  try {
    const raw = Number(localStorage.getItem(SIDEBAR_STORAGE_KEY));
    if (Number.isFinite(raw) && raw > 0) storedWidth = raw;
  } catch {
    // localStorage ggf. nicht verfügbar
  }
  applyWidth(storedWidth);

  let drag = null;

  const endDrag = (event) => {
    if (!drag) return;
    if (event?.pointerId !== undefined && event.pointerId !== drag.pointerId) return;
    drag = null;
    document.body.classList.remove("pane-resizing");
    applyWidth(state.sidebarWidth, { persist: true });
    state.map?.invalidateSize?.();
  };

  resizer.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !isDesktop()) return;
    drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startWidth: state.sidebarWidth,
    };
    resizer.setPointerCapture?.(event.pointerId);
    document.body.classList.add("pane-resizing");
    resizer.focus({ preventScroll: true });
    event.preventDefault();
  });

  resizer.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const nextWidth = drag.startWidth + (drag.startX - event.clientX);
    applyWidth(nextWidth);
    invalidateMapSoon();
  });

  resizer.addEventListener("pointerup", endDrag);
  resizer.addEventListener("pointercancel", endDrag);
  resizer.addEventListener("lostpointercapture", endDrag);

  resizer.addEventListener("keydown", (event) => {
    if (!isDesktop()) return;
    const step = event.shiftKey ? 60 : 20;
    let nextWidth = state.sidebarWidth;
    if (event.key === "ArrowLeft") nextWidth += step;
    else if (event.key === "ArrowRight") nextWidth -= step;
    else if (event.key === "Home") nextWidth = SIDEBAR_MIN_WIDTH;
    else if (event.key === "End") nextWidth = getMaxWidth();
    else return;
    event.preventDefault();
    applyWidth(nextWidth, { persist: true });
    invalidateMapSoon();
  });

  resizer.addEventListener("dblclick", () => {
    if (!isDesktop()) return;
    applyWidth(SIDEBAR_DEFAULT_WIDTH, { persist: true });
    state.map?.invalidateSize?.();
  });

  window.addEventListener("resize", () => {
    if (!isDesktop()) return;
    applyWidth(state.sidebarWidth);
    invalidateMapSoon();
  });
}

function initLegalDialog() {
  const dialog = document.getElementById("legal-dialog");
  if (!dialog) return;

  const openDialog = () => {
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
    document.getElementById("btn-close-legal")?.focus();
  };

  const closeDialog = () => {
    if (typeof dialog.close === "function" && dialog.open) {
      dialog.close();
    } else {
      dialog.removeAttribute("open");
    }
  };

  document.querySelectorAll("[data-open-legal]").forEach((btn) => {
    btn.addEventListener("click", openDialog);
  });
  document.querySelectorAll("[data-close-legal]").forEach((btn) => {
    btn.addEventListener("click", closeDialog);
  });
  document.getElementById("btn-close-legal")?.addEventListener("click", closeDialog);

  // Klick auf den abgedunkelten Bereich außerhalb des Dialoginhalts schließt ihn.
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog();
  });
}

function buildSuggestIssueUrl(values) {
  const title = `[Haus/Bund] ${values.name} (${values.city})`;
  const body = [
    "### Stadt",
    values.city,
    "",
    "### Art",
    values.kind,
    "",
    "### Name",
    values.name,
    "",
    "### Anschrift / Ort",
    values.address || "_nicht angegeben_",
    "",
    "### Öffentliche Quelle(n)",
    values.source,
    "",
    "### Kurzbeschreibung / Hinweise",
    values.notes || "_keine_",
    "",
    "### Bestätigung",
    "- [x] Die genannten Angaben und Quellen sind öffentlich und enthalten keine privaten personenbezogenen Daten.",
  ].join("\n");
  return (
    "https://github.com/schwalberaser/band-und-bummel/issues/new" +
    `?labels=data&title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`
  );
}

function initInstallDialog() {
  const dialog = document.getElementById("install-dialog");
  if (!dialog) return;
  const installBtn = document.getElementById("btn-install-now");
  const message = document.getElementById("install-message");

  const setMessage = (text) => {
    if (message) message.textContent = text;
  };
  const updateInstallButton = () => {
    if (!installBtn) return;
    installBtn.classList.toggle("hidden", !deferredInstallPrompt);
    installBtn.disabled = !deferredInstallPrompt;
  };

  const openDialog = () => {
    for (const id of ["legal-dialog", "suggest-dialog"]) {
      const other = document.getElementById(id);
      if (other?.open) other.close();
    }
    updateInstallButton();
    const standalone =
      window.matchMedia?.("(display-mode: standalone)")?.matches ||
      window.navigator.standalone === true;
    if (standalone) {
      setMessage("Band & Bummel läuft bereits als installierte App.");
    } else if (/iPad|iPhone|iPod/.test(navigator.userAgent)) {
      setMessage(
        "Auf iPhone/iPad: In Safari auf „Teilen“ → „Zum Home-Bildschirm“ → „Hinzufügen“."
      );
    } else if (/Firefox\//.test(navigator.userAgent)) {
      setMessage(
        "In Firefox gibt es keinen Ein-Klick-Installationsbutton: Windows → „Tab an Taskleiste anheften“ in der Adressleiste, Android → Menü „Installieren“, macOS/Linux → Chrome/Edge oder Lesezeichen nutzen."
      );
    } else if (
      /Macintosh/.test(navigator.userAgent) &&
      /Safari\//.test(navigator.userAgent) &&
      !/Chrome|Chromium|Edg|OPR|Firefox/.test(navigator.userAgent)
    ) {
      setMessage(
        "Auf dem Mac: In Safari ab macOS Sonoma über „Datei“ → „Zum Dock hinzufügen“ installieren; auf iPhone/iPad über „Teilen“ → „Zum Home-Bildschirm“ → „Hinzufügen“."
      );
    } else {
      setMessage("Wähle die passende Anleitung für dein Gerät.");
    }
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
  };

  const closeDialog = () => {
    if (typeof dialog.close === "function" && dialog.open) {
      dialog.close();
    } else {
      dialog.removeAttribute("open");
    }
  };

  document.querySelectorAll("[data-open-install]").forEach((btn) => {
    btn.addEventListener("click", openDialog);
  });
  document.querySelectorAll("[data-close-install]").forEach((btn) => {
    btn.addEventListener("click", closeDialog);
  });
  document.getElementById("btn-close-install")?.addEventListener("click", closeDialog);
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog();
  });

  installBtn?.addEventListener("click", async () => {
    if (!deferredInstallPrompt) {
      setMessage("Die automatische Installation wird von diesem Browser nicht angeboten – nutze die Anleitung oben.");
      return;
    }
    const promptEvent = deferredInstallPrompt;
    deferredInstallPrompt = null;
    updateInstallButton();
    promptEvent.prompt();
    try {
      const choice = await promptEvent.userChoice;
      setMessage(
        choice?.outcome === "accepted"
          ? "Installation gestartet – Band & Bummel erscheint auf deinem Startbildschirm bzw. in deiner App-Liste."
          : "Installation abgebrochen. Du kannst sie jederzeit erneut starten."
      );
    } catch {
      setMessage("Installation konnte nicht abgeschlossen werden.");
    }
  });
}

function openInstallFromQuery() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("install") !== "1" && window.location.hash !== "#install") return;
  params.delete("install");
  const query = params.toString();
  const nextUrl = `${window.location.pathname}${query ? `?${query}` : ""}`;
  window.history.replaceState(null, "", `${nextUrl}${window.location.hash === "#install" ? "" : window.location.hash}`);
  document.querySelector("[data-open-install]")?.click();
}

function initSuggestDialog() {
  const dialog = document.getElementById("suggest-dialog");
  if (!dialog) return;
  const form = document.getElementById("suggest-form");
  const cityInput = document.getElementById("suggest-city");
  const kindInput = document.getElementById("suggest-kind");
  const nameInput = document.getElementById("suggest-name");
  const addressInput = document.getElementById("suggest-address");
  const sourceInput = document.getElementById("suggest-source");
  const notesInput = document.getElementById("suggest-notes");
  const confirmInput = document.getElementById("suggest-confirm");
  const message = document.getElementById("suggest-message");
  const cityList = document.getElementById("suggest-city-list");

  if (cityList && !cityList.children.length) {
    const names = (state.cityRegistry?.cities ?? [])
      .map((city) => city.name)
      .sort((a, b) => a.localeCompare(b, "de"));
    if (names.length === 0) names.push("Göttingen");
    cityList.innerHTML = names
      .map((name) => `<option value="${escapeHtml(name)}"></option>`)
      .join("");
  }

  const setMessage = (text, isError = false) => {
    if (!message) return;
    message.textContent = text;
    message.classList.toggle("error", isError);
  };

  const openDialog = () => {
    const legal = document.getElementById("legal-dialog");
    if (legal?.open) legal.close();
    if (cityInput && !cityInput.value.trim()) {
      cityInput.value = getActiveCityName();
    }
    setMessage("");
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
    cityInput?.focus();
  };

  const closeDialog = () => {
    if (typeof dialog.close === "function" && dialog.open) {
      dialog.close();
    } else {
      dialog.removeAttribute("open");
    }
  };

  document.querySelectorAll("[data-open-suggest]").forEach((btn) => {
    btn.addEventListener("click", openDialog);
  });
  document.querySelectorAll("[data-close-suggest]").forEach((btn) => {
    btn.addEventListener("click", closeDialog);
  });
  document.getElementById("btn-close-suggest")?.addEventListener("click", closeDialog);
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog();
  });

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const values = {
      city: cityInput?.value.trim() ?? "",
      kind: kindInput?.value ?? "Haus",
      name: nameInput?.value.trim() ?? "",
      address: addressInput?.value.trim() ?? "",
      source: sourceInput?.value.trim() ?? "",
      notes: notesInput?.value.trim() ?? "",
    };
    if (!values.city || !values.name || !values.source) {
      setMessage("Bitte fülle Stadt, Name und öffentliche Quelle(n) aus.", true);
      if (!values.city) cityInput?.focus();
      else if (!values.name) nameInput?.focus();
      else sourceInput?.focus();
      return;
    }
    if (!confirmInput?.checked) {
      setMessage(
        "Bitte bestätige, dass die Angaben und Quellen öffentlich sind und keine privaten personenbezogenen Daten enthalten.",
        true
      );
      confirmInput?.focus();
      return;
    }
    const url = buildSuggestIssueUrl(values);
    setMessage("GitHub wird in einem neuen Fenster bzw. Tab geöffnet …");
    // In der Android-App öffnet der externe Link den Systembrowser.
    if (/BandUndBummelAndroid/i.test(navigator.userAgent)) {
      window.location.href = url;
      return;
    }
    const opened = window.open(url, "_blank");
    if (opened) {
      try {
        opened.opener = null;
      } catch {
        // ignorieren
      }
    } else {
      window.location.href = url;
    }
  });
}

function populateCitySelectors() {
  // Städte in der Auswahl alphabetisch sortieren (deutsche Sortierung, z. B. Ö/Ü korrekt).
  const cities = [...(state.cityRegistry?.cities ?? [])].sort((a, b) =>
    a.name.localeCompare(b.name, "de")
  );
  for (const selectId of ["city-select", "start-city-select"]) {
    const select = document.getElementById(selectId);
    if (!select) continue;
    select.innerHTML = cities
      .map(
        (city) =>
          `<option value="${escapeHtml(city.id)}">${escapeHtml(city.name)}</option>`
      )
      .join("");
    if (state.cityConfig) select.value = state.cityConfig.id;
  }
}

function updateStartMenuCitySummary(cityId) {
  const data = state.cityData.get(cityId);
  const city = data?.config ?? getCityEntry(cityId);
  const cityNameEl = document.getElementById("start-menu-city-name");
  const modeSelect = document.getElementById("start-mode-select");
  const note = document.getElementById("start-menu-note");

  if (cityNameEl && city) cityNameEl.textContent = city.name;
  if (!data) return;

  if (modeSelect) {
    const verifiedCount = filterVerifiedCityHouses(
      data.verified,
      data.config.id
    ).valid.length;
    const candOption = modeSelect.querySelector('option[value="candidates"]');
    const verOption = modeSelect.querySelector('option[value="verified_example"]');
    if (candOption) {
      candOption.textContent = `${data.candidates.length} Kandidaten (Vorschau)`;
    }
    if (verOption) {
      verOption.textContent =
        verifiedCount > 0
          ? `${verifiedCount} Test-Häuser (validiert)`
          : "0 verifiziert";
    }
  }

  if (note) {
    const verifiedCount = filterVerifiedCityHouses(
      data.verified,
      data.config.id
    ).valid.length;
    if (data.candidates.length === 0 && verifiedCount === 0) {
      note.innerHTML = noHousesHintHtml();
    } else if (data.candidates.length > 0) {
      note.innerHTML = `Die ${data.candidates.length} Kandidaten sind Vorschau-Kandidaten (<code>verified: false</code>) – es werden keine Hausdaten erfunden.`;
    } else {
      note.textContent = `${verifiedCount} verifizierte Hausdaten hinterlegt.`;
    }
  }
}

function initStartMenu() {
  const startMenu = document.getElementById("start-menu");
  const appShell = document.getElementById("app-shell");
  const enterBtn = document.getElementById("btn-enter-map");
  const openBtn = document.getElementById("btn-open-start-menu");
  const modeSelect = document.getElementById("start-mode-select");
  const timeSelect = document.getElementById("start-time-select");
  const citySelect = document.getElementById("start-city-select");
  const bierspitzInput = document.getElementById("start-player-bierspitz");
  const bierspitzDice = document.getElementById("btn-random-bierspitz");
  const bundInput = document.getElementById("start-player-bund");
  if (!startMenu || !appShell) return;

  const syncStartMenu = () => {
    if (modeSelect) modeSelect.value = state.mode;
    if (timeSelect) timeSelect.value = normalizeStartTime(state.startTime);
    if (citySelect && state.cityConfig) citySelect.value = state.cityConfig.id;
    syncStartMenuAccountFields();
    renderAccountUI();
    updateStartMenuCitySummary(citySelect?.value ?? state.cityConfig?.id);
  };

  bierspitzInput?.addEventListener("input", () => {
    if (state.account) return;
    state.playerBierspitz = normalizeBierspitz(bierspitzInput.value);
    updatePlayerDisplay();
  });

  bierspitzInput?.addEventListener("change", () => {
    if (state.account) return;
    state.playerBierspitz =
      normalizeBierspitz(bierspitzInput.value) || suggestBierspitz();
    bierspitzInput.value = state.playerBierspitz;
    persistPlayerProfile();
    updatePlayerDisplay();
  });

  bierspitzDice?.addEventListener("click", () => {
    if (state.account) return;
    state.playerBierspitz = suggestBierspitz();
    if (bierspitzInput) {
      bierspitzInput.value = state.playerBierspitz;
      bierspitzInput.focus();
    }
    persistPlayerProfile();
    updatePlayerDisplay();
  });

  bundInput?.addEventListener("input", () => {
    if (state.account) {
      state.account.bund = normalizeBund(bundInput.value);
    } else {
      state.playerBund = normalizeBund(bundInput.value);
    }
    updatePlayerDisplay();
  });

  bundInput?.addEventListener("change", () => {
    if (state.account) {
      state.account.bund = normalizeBund(bundInput.value);
      bundInput.value = state.account.bund;
      updatePlayerDisplay();
      void saveAccountBund(state.account.bund);
      return;
    }
    state.playerBund = normalizeBund(bundInput.value);
    bundInput.value = state.playerBund;
    persistPlayerProfile();
    updatePlayerDisplay();
  });

  citySelect?.addEventListener("change", () => {
    const cityId = citySelect.value;
    const data = state.cityData.get(cityId);
    if (data && modeSelect) {
      if (
        modeSelect.value === "candidates" &&
        data.candidates.length === 0 &&
        data.verified.length > 0
      ) {
        modeSelect.value = "verified_example";
      } else if (
        modeSelect.value === "verified_example" &&
        data.verified.length === 0 &&
        data.candidates.length > 0
      ) {
        modeSelect.value = "candidates";
      }
    }
    updateStartMenuCitySummary(cityId);
  });

  const openStartMenu = () => {
    syncStartMenu();
    startMenu.classList.remove("hidden");
    startMenu.scrollTop = 0;
    appShell.setAttribute("inert", "");
    appShell.setAttribute("aria-hidden", "true");
    enterBtn?.focus({ preventScroll: true });
  };

  const enterMap = () => {
    const chosenCity = citySelect?.value ?? state.cityConfig?.id;
    const chosenMode = modeSelect?.value ?? state.mode;
    const chosenTime = normalizeStartTime(timeSelect?.value ?? state.startTime);

    if (state.account) {
      const chosenBund = normalizeBund(bundInput?.value ?? state.account.bund);
      state.account.bund = chosenBund;
      state.playerBund = chosenBund;
      updatePlayerDisplay();
      if (bierspitzInput) bierspitzInput.value = state.account.bierspitz;
      if (bundInput) bundInput.value = chosenBund;
      if (chosenBund !== state.account.savedBund) void saveAccountBund(chosenBund, false);
    } else {
      const chosenBierspitz =
        normalizeBierspitz(bierspitzInput?.value) || suggestBierspitz();
      state.playerBierspitz = chosenBierspitz;
      state.playerBund = normalizeBund(bundInput?.value ?? state.playerBund);
      persistPlayerProfile();
      updatePlayerDisplay();
      if (bierspitzInput) bierspitzInput.value = chosenBierspitz;
      if (bundInput) bundInput.value = state.playerBund;
    }
    state.startTime = chosenTime;
    const mainTimeSelect = document.getElementById("time-select");
    if (mainTimeSelect) mainTimeSelect.value = chosenTime;
    if (timeSelect) timeSelect.value = chosenTime;

    startMenu.classList.add("hidden");
    appShell.removeAttribute("inert");
    appShell.removeAttribute("aria-hidden");

    const cityChanged = Boolean(chosenCity && chosenCity !== state.cityConfig?.id);
    if (cityChanged) {
      activateCity(chosenCity);
    }
    if (cityChanged || chosenMode !== state.mode) {
      activateMode(chosenMode);
    } else {
      updateHeader();
      renderSessionPanel();
    }
    setTimeout(() => {
      state.map?.invalidateSize?.();
      fitMapToHouses();
      document.getElementById("main-content")?.focus({ preventScroll: true });
    }, 0);
  };

  enterBtn?.addEventListener("click", enterMap);
  openBtn?.addEventListener("click", openStartMenu);
  document.getElementById("brand-home")?.addEventListener("click", (event) => {
    event.preventDefault();
    openStartMenu();
  });

  // Beim Laden bleibt die Karte hinter dem Startmenü gesperrt, bis „Karte öffnen“ geklickt wird.
  appShell.setAttribute("inert", "");
  appShell.setAttribute("aria-hidden", "true");
  syncStartMenu();
  startMenu.scrollTop = 0;
  enterBtn?.focus({ preventScroll: true });
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${url}: HTTP ${response.status}`);
  }
  return response.json();
}

async function bootstrap() {
  try {
    const cityRegistry = await fetchJson("/data/cities/index.json");
    const cityData = new Map();

    await Promise.all(
      cityRegistry.cities.map(async (entry) => {
        const [config, candidates, verified] = await Promise.all([
          fetchJson(`/data/${entry.config}`),
          entry.candidates
            ? fetchJson(`/data/${entry.candidates}`)
            : Promise.resolve([]),
          entry.verifiedHouses
            ? fetchJson(`/data/${entry.verifiedHouses}`)
            : Promise.resolve([]),
        ]);
        cityData.set(entry.id, {
          config,
          candidates: Array.isArray(candidates) ? candidates : [],
          verified: Array.isArray(verified) ? verified : [],
        });
      })
    );

    const defaultCityId = cityData.has(cityRegistry.defaultCityId)
      ? cityRegistry.defaultCityId
      : cityRegistry.cities[0]?.id;
    const defaultCity = cityData.get(defaultCityId);
    if (!defaultCity) {
      throw new Error("Keine gültige Stadt in data/cities/index.json gefunden.");
    }

    const [glossary, etiquetteEvents, sources] = await Promise.all([
      fetchJson("/data/gameplay/glossary.json"),
      fetchJson("/data/gameplay/etiquette_events.json"),
      fetchJson("/data/gameplay/sources.json"),
    ]);

    state.cityRegistry = cityRegistry;
    state.cityData = cityData;
    state.cityConfig = defaultCity.config;
    state.rawCandidates = defaultCity.candidates;
    state.rawVerifiedExample = defaultCity.verified;
    state.glossary = glossary;
    state.etiquetteEvents = etiquetteEvents;
    state.sources = Array.isArray(sources) ? sources : [];

    populateCitySelectors();
    bindEvents();
    initLegalDialog();
    initInstallDialog();
    openInstallFromQuery();
    initSuggestDialog();
    initSidebarResizer();
    loadHighscores();
    loadPlayerProfile();
    initVisitorCounter();
    await initAccount();
    initAccountControls();
    initMap();
    initStartMenu();
    activateMode("candidates");
  } catch (err) {
    document.body.innerHTML = `<div style="padding:2rem;color:#f3ede0;font-family:sans-serif">
      <h2>Fehler beim Laden des Prototyps</h2>
      <pre>${escapeHtml(err.message)}</pre>
      <p>Starte den Server über <code>npm.cmd start</code>.</p>
    </div>`;
  }
}

let deferredInstallPrompt = null;
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  const installBtn = document.getElementById("btn-install-now");
  if (installBtn) {
    installBtn.classList.remove("hidden");
    installBtn.disabled = false;
  }
});
window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  const installBtn = document.getElementById("btn-install-now");
  if (installBtn) {
    installBtn.classList.add("hidden");
    installBtn.disabled = true;
  }
});

function showUpdateNotice() {
  if (document.getElementById("update-notice")) return;
  const notice = document.createElement("div");
  notice.id = "update-notice";
  notice.className = "update-notice";
  notice.setAttribute("role", "status");
  notice.setAttribute("aria-live", "polite");
  const text = document.createElement("span");
  text.textContent = "Neue Version verfügbar.";
  const button = document.createElement("button");
  button.type = "button";
  button.id = "btn-reload-update";
  button.className = "btn-primary update-notice-btn";
  button.textContent = "Jetzt neu laden";
  button.addEventListener("click", () => {
    window.location.reload();
  });
  notice.append(text, button);
  document.body.appendChild(notice);
}

if ("serviceWorker" in navigator && window.isSecureContext) {
  window.addEventListener("load", () => {
    const hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      // Nur bei einem echten Update melden, nicht bei der ersten Installation.
      if (hadController) showUpdateNotice();
    });
    navigator.serviceWorker.register("/sw.js")
      .then((registration) => {
        registration.addEventListener("updatefound", () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener("statechange", () => {
            if (
              installing.state === "installed" &&
              navigator.serviceWorker.controller
            ) {
              showUpdateNotice();
            }
          });
        });
        window.setInterval(() => {
          registration.update().catch(() => {});
        }, 60 * 60 * 1000);
      })
      .catch(() => {
        // PWA-Offline-Cache ist optional; das Spiel funktioniert auch ohne Service Worker.
      });
  });
}

bootstrap();
