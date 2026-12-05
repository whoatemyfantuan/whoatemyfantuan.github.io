/* Theme toggle, print button, math rendering and the header rule. */
(function () {
  "use strict";
  var root = document.documentElement;
  var toggle = document.querySelector("[data-theme-toggle]");

  function current() {
    return root.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function updateLabel() {
    if (toggle) {
      toggle.setAttribute("aria-label", current() === "dark" ? "Switch to light theme" : "Switch to dark theme");
    }
  }

  function setTheme(theme, remember) {
    root.setAttribute("data-theme", theme);
    if (remember) {
      try { localStorage.setItem("theme", theme); } catch (e) {}
    }
    updateLabel();
    var event;
    try { event = new CustomEvent("themechange", { detail: theme }); }
    catch (e) { event = document.createEvent("CustomEvent"); event.initCustomEvent("themechange", false, false, theme); }
    document.dispatchEvent(event);
  }

  updateLabel();
  if (toggle) {
    toggle.addEventListener("click", function () {
      setTheme(current() === "dark" ? "light" : "dark", true);
    });
  }

  // Follow the system setting until the visitor picks a theme.
  if (window.matchMedia) {
    var query = window.matchMedia("(prefers-color-scheme: dark)");
    var onSystemChange = function (e) {
      var saved = null;
      try { saved = localStorage.getItem("theme"); } catch (err) {}
      if (!saved) setTheme(e.matches ? "dark" : "light", false);
    };
    if (query.addEventListener) query.addEventListener("change", onSystemChange);
    else if (query.addListener) query.addListener(onSystemChange);
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-print]"), function (button) {
    button.addEventListener("click", function () { window.print(); });
  });

  // Math in posts with `math: true` (Markdown's $$...$$ becomes \(...\) and \[...\]).
  if (window.renderMathInElement) {
    Array.prototype.forEach.call(document.querySelectorAll(".prose"), function (el) {
      window.renderMathInElement(el, {
        delimiters: [
          { left: "\\[", right: "\\]", display: true },
          { left: "\\(", right: "\\)", display: false },
          { left: "$$", right: "$$", display: true }
        ],
        throwOnError: false
      });
      // Keep punctuation right after inline math on the same line as the math.
      Array.prototype.forEach.call(el.querySelectorAll(".katex"), function (math) {
        if (math.closest && math.closest(".katex-display")) return;
        // KaTeX's auto-render puts each formula in a plain <span>; use that wrapper.
        var host = math;
        var parent = math.parentNode;
        if (parent && parent.tagName === "SPAN" && !parent.className && parent.childNodes.length === 1) host = parent;
        var next = host.nextSibling;
        var match = next && next.nodeType === 3 && /^[.,;:!?)\]]+/.exec(next.nodeValue);
        if (!match) return;
        var group = document.createElement("span");
        group.style.whiteSpace = "nowrap";
        host.parentNode.insertBefore(group, host);
        group.appendChild(host);
        group.appendChild(document.createTextNode(match[0]));
        next.nodeValue = next.nodeValue.slice(match[0].length);
      });
    });
  }

  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }
})();
