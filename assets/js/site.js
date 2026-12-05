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
    var mathAreas = ".prose, .post-title, .post-lede, .post-item-title, .post-item-text";
    Array.prototype.forEach.call(document.querySelectorAll(mathAreas), function (el) {
      window.renderMathInElement(el, {
        delimiters: [
          { left: "\\[", right: "\\]", display: true },
          { left: "\\(", right: "\\)", display: false },
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false }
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

  // Blog: filter posts by topic. The address keeps the topic (#topic-probability),
  // so a filtered list can be shared and the Back button works.
  var filter = document.querySelector("[data-topic-filter]");
  if (filter) {
    var chips = filter.querySelectorAll("[data-topic]");
    var posts = document.querySelectorAll("[data-post-topics]");
    var status = document.querySelector("[data-filter-status]");
    var applyFilter = function () {
      var match = /^#topic-(.+)$/.exec(window.location.hash);
      var slug = match ? decodeURIComponent(match[1]) : "";
      var known = false;
      Array.prototype.forEach.call(chips, function (chip) {
        if (chip.getAttribute("data-topic") === slug) known = true;
      });
      if (!known) slug = "";
      var shown = 0;
      Array.prototype.forEach.call(posts, function (post) {
        var topics = (post.getAttribute("data-post-topics") || "").split(" ");
        var visible = !slug || topics.indexOf(slug) !== -1;
        post.hidden = !visible;
        if (visible) shown++;
      });
      var name = "";
      Array.prototype.forEach.call(chips, function (chip) {
        var active = chip.getAttribute("data-topic") === slug;
        if (active) chip.setAttribute("aria-current", "true"); else chip.removeAttribute("aria-current");
        if (active && slug) name = chip.querySelector(".topic-name").textContent;
      });
      if (status) status.textContent = slug ? shown + (shown === 1 ? " post on " : " posts on ") + name + "." : "";
    };
    window.addEventListener("hashchange", applyFilter);
    applyFilter();
  }
})();
