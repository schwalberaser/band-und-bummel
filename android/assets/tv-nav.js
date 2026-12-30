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
      "html.bb-tv * { scroll-margin: 96px; }";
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
    return rect.width > 1 && rect.height > 1 && rect.bottom > -4000 && rect.top < window.innerHeight + 4000;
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

  var lastFocused = null;

  function focusElement(el, scroll) {
    if (!el) return false;
    clearFocusClass();
    lastFocused = el;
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
    var dialogs = openDialog();
    if (dialogs) {
      var inDialog = candidateElements();
      return inDialog[0] || null;
    }
    var preferred = document.getElementById("btn-enter-map");
    if (preferred && isVisible(preferred)) return preferred;
    var list = candidateElements();
    return list[0] || null;
  }

  function moveFocus(direction) {
    var list = candidateElements();
    if (!list.length) return false;
    var current = document.activeElement;
    if (!current || current === document.body || current === document.documentElement || list.indexOf(current) === -1) {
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
    if (isTextControl(target) && (key.indexOf("Arrow") === 0 || code >= 37 && code <= 40)) {
      return;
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
      var first = null;
      for (var i = 0; i < list.length; i++) {
        if (dialog.contains(list[i])) {
          first = list[i];
          break;
        }
      }
      if (first) focusElement(first, false);
    }, 30);
  }

  function observeDialogs() {
    if (!window.MutationObserver) return;
    var observer = new MutationObserver(function (mutations) {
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
      attributeFilter: ["open"],
    });
  }

  installStyle();
  document.addEventListener("keydown", onKeyDown, true);
  observeDialogs();
  window.setTimeout(function () {
    var initial = initialCandidate();
    if (initial && (!document.activeElement || document.activeElement === document.body)) {
      focusElement(initial, false);
    }
  }, 350);
})();
