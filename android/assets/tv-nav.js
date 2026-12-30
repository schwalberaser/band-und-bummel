(function () {
  if (window.__bbTvNav) return;
  window.__bbTvNav = true;

  var FOCUS_CLASS = "bb-tv-focus";
  var SELECTOR = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled]):not([type='hidden'])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    "summary",
    "[tabindex]:not([tabindex='-1'])",
    "[role='button']:not([aria-disabled='true'])",
  ].join(",");

  function installStyle() {
    if (document.getElementById("bb-tv-style")) return;
    var style = document.createElement("style");
    style.id = "bb-tv-style";
    style.textContent =
      "html.bb-tv { font-size: 112.5%; }" +
      "html.bb-tv .bb-tv-focus, html.bb-tv :focus { outline: 4px solid #f0d99e !important; outline-offset: 4px !important; box-shadow: 0 0 0 7px rgba(240, 217, 158, .22) !important; border-radius: 8px; }" +
      "html.bb-tv * { scroll-margin: 96px; }" +
      "html.bb-tv .leaflet-control-zoom { display: none !important; }" +
      "html.bb-tv .bb-tv-map-controls { position: absolute; top: 12px; right: 12px; z-index: 1200; display: grid; grid-template-columns: repeat(3, 3.1rem); grid-template-rows: repeat(3, 3.1rem); gap: 6px; padding: 8px; border-radius: 14px; background: rgba(11, 17, 25, .9); border: 1px solid rgba(230, 201, 130, .55); box-shadow: 0 10px 28px rgba(0, 0, 0, .45); }" +
      "html.bb-tv .bb-tv-map-controls button { display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; padding: 0; border: 1px solid rgba(230, 201, 130, .4); border-radius: 10px; background: #172536; color: #f5f0df; font: inherit; font-size: 1.55rem; font-weight: 800; line-height: 1; cursor: pointer; }" +
      "html.bb-tv .bb-tv-map-controls button.bb-tv-map-fit { font-size: 1.35rem; }" +
      "html.bb-tv .bb-tv-map-controls .bb-tv-map-pan-up { grid-column: 2; grid-row: 1; }" +
      "html.bb-tv .bb-tv-map-controls .bb-tv-map-pan-left { grid-column: 1; grid-row: 2; }" +
      "html.bb-tv .bb-tv-map-controls .bb-tv-map-fit { grid-column: 2; grid-row: 2; }" +
      "html.bb-tv .bb-tv-map-controls .bb-tv-map-pan-right { grid-column: 3; grid-row: 2; }" +
      "html.bb-tv .bb-tv-map-controls .bb-tv-map-pan-down { grid-column: 2; grid-row: 3; }" +
      "html.bb-tv .bb-tv-map-controls .bb-tv-map-out { grid-column: 1; grid-row: 1; }" +
      "html.bb-tv .bb-tv-map-controls .bb-tv-map-in { grid-column: 3; grid-row: 1; }";
    document.head.appendChild(style);
    document.documentElement.classList.add("bb-tv");
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    if (el.closest("[inert], [hidden], [aria-hidden='true']")) return false;
    var style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) {
      return false;
    }
    var rect = el.getBoundingClientRect();
    return (
      rect.width > 1 &&
      rect.height > 1 &&
      rect.right > 0 &&
      rect.bottom > 0 &&
      rect.bottom > -4000 &&
      rect.top < window.innerHeight + 4000
    );
  }

  function openDialog() {
    var dialogs = document.querySelectorAll("dialog[open]");
    for (var i = dialogs.length - 1; i >= 0; i--) return dialogs[i];
    return null;
  }

  function candidateElements() {
    var scope = openDialog() || document;
    var nodes = scope.querySelectorAll(SELECTOR);
    var list = [];
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (isVisible(el)) list.push(el);
    }
    return list;
  }

  function isTextControl(el) {
    if (!el) return false;
    var tag = (el.tagName || "").toLowerCase();
    if (tag === "textarea" || tag === "select") return true;
    if (tag === "input") {
      var type = (el.getAttribute("type") || "text").toLowerCase();
      return ["button", "submit", "reset", "checkbox", "radio", "range"].indexOf(type) === -1;
    }
    return false;
  }

  function clearFocusClass() {
    var prev = document.querySelectorAll("." + FOCUS_CLASS);
    for (var i = 0; i < prev.length; i++) prev[i].classList.remove(FOCUS_CLASS);
  }

  function focusElement(el, scroll) {
    if (!el) return false;
    clearFocusClass();
    try {
      el.focus({ preventScroll: true });
    } catch (err) {
      try {
        el.focus();
      } catch (ignored) {
        return false;
      }
    }
    el.classList.add(FOCUS_CLASS);
    if (scroll !== false) {
      try {
        el.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
      } catch (ignored) {
        el.scrollIntoView();
      }
    }
    return true;
  }

  function initialCandidate() {
    var dialog = openDialog();
    if (dialog) {
      var inDialog = candidateElements();
      for (var i = 0; i < inDialog.length; i++) {
        if (dialog.contains(inDialog[i])) return inDialog[i];
      }
      return inDialog[0] || null;
    }
    var preferred = document.getElementById("btn-enter-map");
    if (preferred && isVisible(preferred)) return preferred;
    var mapOut = document.getElementById("bb-tv-map-out");
    var appShell = document.getElementById("app-shell");
    if (mapOut && appShell && !appShell.hasAttribute("inert") && isVisible(mapOut)) {
      return mapOut;
    }
    var list = candidateElements();
    return list[0] || null;
  }

  function moveFocus(direction) {
    var list = candidateElements();
    if (!list.length) return false;
    var current = document.activeElement;
    if (
      !current ||
      current === document.body ||
      current === document.documentElement ||
      list.indexOf(current) === -1
    ) {
      return focusElement(initialCandidate());
    }
    var base = current.getBoundingClientRect();
    var cx = base.left + base.width / 2;
    var cy = base.top + base.height / 2;
    var best = null;
    var bestScore = Infinity;
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el === current) continue;
      var r = el.getBoundingClientRect();
      var ex = r.left + r.width / 2;
      var ey = r.top + r.height / 2;
      var dx = ex - cx;
      var dy = ey - cy;
      var primary = 0;
      var cross = 0;
      if (direction === "left") {
        if (dx >= -4) continue;
        primary = -dx;
        cross = Math.abs(dy);
      } else if (direction === "right") {
        if (dx <= 4) continue;
        primary = dx;
        cross = Math.abs(dy);
      } else if (direction === "up") {
        if (dy >= -4) continue;
        primary = -dy;
        cross = Math.abs(dx);
      } else {
        if (dy <= 4) continue;
        primary = dy;
        cross = Math.abs(dx);
      }
      var score = primary + cross * 2.4;
      if (score < bestScore) {
        bestScore = score;
        best = el;
      }
    }
    if (!best) return false;
    return focusElement(best);
  }

  function runMapAction(action) {
    var api = window.__bbMapActions;
    if (api && typeof api[action] === "function") {
      api[action]();
      return true;
    }
    if (action === "zoomIn" || action === "zoomOut") {
      var control = document.querySelector(
        action === "zoomIn" ? ".leaflet-control-zoom-in" : ".leaflet-control-zoom-out"
      );
      if (control) {
        control.click();
        return true;
      }
    }
    return false;
  }

  function ensureMapControls() {
    if (document.getElementById("bb-tv-map-controls")) return;
    var pane = document.getElementById("map-pane");
    if (!pane) return;
    var wrap = document.createElement("div");
    wrap.id = "bb-tv-map-controls";
    wrap.className = "bb-tv-map-controls";
    wrap.setAttribute("role", "group");
    wrap.setAttribute("aria-label", "Kartensteuerung für die Fernbedienung");

    var buttons = [
      { id: "bb-tv-map-out", cls: "bb-tv-map-out", label: "−", aria: "Karte verkleinern", action: "zoomOut" },
      { id: "bb-tv-map-in", cls: "bb-tv-map-in", label: "+", aria: "Karte vergrößern", action: "zoomIn" },
      { id: "bb-tv-map-up", cls: "bb-tv-map-pan-up", label: "↑", aria: "Karte nach oben verschieben", action: "panUp" },
      { id: "bb-tv-map-left", cls: "bb-tv-map-pan-left", label: "←", aria: "Karte nach links verschieben", action: "panLeft" },
      { id: "bb-tv-map-fit", cls: "bb-tv-map-fit", label: "⤢", aria: "Kartenausschnitt anpassen", action: "fit" },
      { id: "bb-tv-map-right", cls: "bb-tv-map-pan-right", label: "→", aria: "Karte nach rechts verschieben", action: "panRight" },
      { id: "bb-tv-map-down", cls: "bb-tv-map-pan-down", label: "↓", aria: "Karte nach unten verschieben", action: "panDown" },
    ];

    for (var i = 0; i < buttons.length; i++) {
      (function (def) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.id = def.id;
        btn.className = def.cls;
        btn.textContent = def.label;
        btn.setAttribute("aria-label", def.aria);
        btn.title = def.aria;
        btn.addEventListener("click", function (event) {
          event.preventDefault();
          event.stopPropagation();
          runMapAction(def.action);
        });
        wrap.appendChild(btn);
      })(buttons[i]);
    }
    pane.appendChild(wrap);
  }

  function activateCurrent() {
    var current = document.activeElement;
    if (!current || current === document.body || current === document.documentElement) {
      var initial = initialCandidate();
      if (!initial) return false;
      focusElement(initial, false);
      return true;
    }
    if (isTextControl(current)) return false;
    var tag = (current.tagName || "").toLowerCase();
    if (tag === "button" || tag === "a" || tag === "summary" || current.getAttribute("role") === "button") {
      current.click();
      return true;
    }
    return false;
  }

  function onKeyDown(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    var key = event.key || "";
    var code = event.keyCode || event.which || 0;
    var target = event.target;

    if (isTextControl(target)) {
      if (key.indexOf("Arrow") === 0 || (code >= 37 && code <= 40)) return;
    } else {
      // TV-/Tastatur-Kürzel für die Karte (z. B. Bluetooth-Tastatur oder Sondertasten).
      var zoomInKeys = key === "+" || key === "=" || key === "PageUp" || code === 33 || code === 166;
      var zoomOutKeys = key === "-" || key === "_" || key === "PageDown" || code === 34 || code === 167;
      var fitKeys = key === "0" || code === 48 || code === 96;
      if (zoomInKeys && runMapAction("zoomIn")) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (zoomOutKeys && runMapAction("zoomOut")) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (fitKeys && runMapAction("fit")) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
    }

    var direction = null;
    if (key === "ArrowLeft" || code === 37 || code === 21) direction = "left";
    else if (key === "ArrowRight" || code === 39 || code === 22) direction = "right";
    else if (key === "ArrowUp" || code === 38 || code === 19) direction = "up";
    else if (key === "ArrowDown" || code === 40 || code === 20) direction = "down";

    if (direction) {
      if (moveFocus(direction)) {
        event.preventDefault();
        event.stopPropagation();
      }
      return;
    }

    var isEnter = key === "Enter" || code === 13 || code === 23 || code === 66;
    if (isEnter) {
      if (activateCurrent()) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
  }

  function focusNewDialog(dialog) {
    window.setTimeout(function () {
      var list = candidateElements();
      for (var i = 0; i < list.length; i++) {
        if (dialog.contains(list[i])) {
          focusElement(list[i], false);
          return;
        }
      }
    }, 30);
  }

  function observeDom() {
    if (!window.MutationObserver) return;
    var observer = new MutationObserver(function (mutations) {
      ensureMapControls();
      for (var i = 0; i < mutations.length; i++) {
        var m = mutations[i];
        var el = m.target;
        if (el && el.tagName === "DIALOG" && el.hasAttribute("open")) {
          focusNewDialog(el);
        } else if (m.type === "childList" && openDialog()) {
          focusNewDialog(openDialog());
        }
      }
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["open", "inert"],
    });
  }

  installStyle();
  document.addEventListener("keydown", onKeyDown, true);
  ensureMapControls();
  observeDom();
  window.setTimeout(function () {
    var initial = initialCandidate();
    if (initial && (!document.activeElement || document.activeElement === document.body)) {
      focusElement(initial, false);
    }
  }, 350);
})();
