/* Capy 客户端中文语言包（运行时文本翻译层）
 * 不修改应用逻辑，只翻译界面上的英文文案。
 */
(function () {
  if (window.__capyZhL10n) return;
  window.__capyZhL10n = true;

  var DICT_URL = "/capy-zh-dict.json";
  var dict = null;
  var rules = [];
  var cache = new Map();

  var ATTRS = ["placeholder", "title", "aria-label", "aria-description", "aria-placeholder", "alt"];
  var SKIP_SELECTOR = [
    "script", "style", "noscript", "code", "pre", "kbd", "samp", "var", "textarea",
    "[contenteditable]", "[contenteditable='']", "[contenteditable='true']",
    ".cm-editor", ".monaco-editor", ".xterm", ".ProseMirror",
    "[data-markdown-block]", "[data-markdown-editor]", "[data-capy-l10n-skip]"
  ].join(",");

  function normKey(s) {
    return s.replace(/\s+/g, " ").trim();
  }

  function translate(str) {
    if (!str) return null;
    if (!/[A-Za-z]/.test(str)) return null;
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(str);
    var lead = m[1], core = m[2], tail = m[3];
    if (!core) return null;
    var key = normKey(core);
    if (cache.has(key)) {
      var c = cache.get(key);
      if (c === null) return null;
      return lead + c + tail;
    }
    var out = null;
    if (Object.prototype.hasOwnProperty.call(dict, key)) {
      out = dict[key];
    } else if (Object.prototype.hasOwnProperty.call(dict, core)) {
      out = dict[core];
    } else if (rules.length) {
      for (var i = 0; i < rules.length; i++) {
        var r = rules[i];
        if (r.re.test(key)) {
          out = key.replace(r.re, r.repl);
          break;
        }
      }
    }
    if (out == null || out === core) {
      cache.set(key, null);
      return null;
    }
    cache.set(key, out);
    return lead + out + tail;
  }

  function shouldSkip(el) {
    if (!el || el.nodeType !== 1) return false;
    try {
      return !!el.closest(SKIP_SELECTOR);
    } catch (e) {
      return false;
    }
  }

  function processTextNode(node, force) {
    if (!node || node.nodeType !== 3) return;
    var parent = node.parentElement;
    if (parent && shouldSkip(parent)) return;
    var v = node.nodeValue;
    if (!v || v.length > 4000) return;
    var t = translate(v);
    if (t !== null && t !== v) {
      node.nodeValue = t;
    }
  }

  function processElement(el) {
    if (!el || el.nodeType !== 1) return;
    if (shouldSkip(el)) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i];
      var v = el.getAttribute && el.getAttribute(a);
      if (v && v.length <= 2000) {
        var t = translate(v);
        if (t !== null && t !== v) {
          try { el.setAttribute(a, t); } catch (e) {}
        }
      }
    }
  }

  function processTree(root) {
    if (!root) return;
    if (root.nodeType === 3) { processTextNode(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 11) return;
    if (root.nodeType === 1) {
      processElement(root);
      if (root.classList && root.classList.contains("leaflet")) return;
    }
    var walker = document.createTreeWalker(root, 1 | 4, null, false);
    var n;
    while ((n = walker.nextNode())) {
      if (n.nodeType === 3) {
        processTextNode(n);
      } else if (n.nodeType === 1) {
        processElement(n);
      }
    }
  }

  var scheduled = false;
  var pendingRoots = [];
  function schedule(root) {
    if (root) pendingRoots.push(root);
    if (scheduled) return;
    scheduled = true;
    var run = function () {
      scheduled = false;
      var roots = pendingRoots;
      pendingRoots = [];
      for (var i = 0; i < roots.length; i++) {
        processTree(roots[i]);
      }
    };
    if (typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(run);
    } else {
      setTimeout(run, 16);
    }
  }

  function startObserver() {
    var mo = new MutationObserver(function (mutations) {
      for (var i = 0; i < mutations.length; i++) {
        var m = mutations[i];
        if (m.type === "childList") {
          for (var j = 0; j < m.addedNodes.length; j++) {
            var a = m.addedNodes[j];
            if (a.nodeType === 1 || a.nodeType === 3) schedule(a);
          }
        } else if (m.type === "characterData") {
          processTextNode(m.target);
        } else if (m.type === "attributes") {
          processElement(m.target);
        }
      }
    });
    mo.observe(document.documentElement || document, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRS
    });
  }

  function ready() {
    if (document.documentElement) {
      document.documentElement.setAttribute("lang", "zh-CN");
    }
    processTree(document.body || document.documentElement);
    startObserver();
  }

  function boot(payload) {
    dict = (payload && payload.dict) || {};
    rules = [];
    var raw = (payload && payload.rules) || [];
    for (var i = 0; i < raw.length; i++) {
      try {
        rules.push({ re: new RegExp("^" + raw[i].p + "$"), repl: raw[i].r });
      } catch (e) {}
    }
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", ready, { once: true });
    } else {
      ready();
    }
  }

  try {
    var xhr = new XMLHttpRequest();
    xhr.open("GET", DICT_URL, true);
    xhr.onload = function () {
      if (xhr.status >= 200 && xhr.status < 300) {
        try { boot(JSON.parse(xhr.responseText)); } catch (e) { console.warn("[capy-zh] bad dict", e); }
      }
    };
    xhr.send();
  } catch (e) {}
})();
