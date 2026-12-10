(function (global) {
  "use strict";

  var STORAGE_KEY = "how_to_crash_lang_v1";
  var THAI_RE = /[\u0E00-\u0E7F]/;
  var ATTRS = ["title", "placeholder", "aria-label"];

  var DATA_EN = global.I18N_DATA_EN || {};
  var UI_EN = global.I18N_UI_EN || {};
  var UI_EXACT = UI_EN.exact || {};
  var UI_PATTERNS = UI_EN.patterns || [];

  function deepClone(val) {
    if (val == null || typeof val !== "object") return val;
    try {
      return JSON.parse(JSON.stringify(val));
    } catch (_e) {
      return val;
    }
  }

  function copyInPlace(target, source) {
    if (!target || typeof target !== "object" || !source || typeof source !== "object") return;
    if (Array.isArray(target) && Array.isArray(source)) {
      target.length = 0;
      for (var i = 0; i < source.length; i += 1) {
        target.push(deepClone(source[i]));
      }
      return;
    }
    var keys = Object.keys(target);
    for (var k = 0; k < keys.length; k += 1) {
      if (!Object.prototype.hasOwnProperty.call(source, keys[k])) {
        delete target[keys[k]];
      }
    }
    var srcKeys = Object.keys(source);
    for (var j = 0; j < srcKeys.length; j += 1) {
      var prop = srcKeys[j];
      var srcVal = source[prop];
      var tgtVal = target[prop];
      if (
        srcVal &&
        typeof srcVal === "object" &&
        tgtVal &&
        typeof tgtVal === "object" &&
        Array.isArray(srcVal) === Array.isArray(tgtVal)
      ) {
        copyInPlace(tgtVal, srcVal);
      } else {
        target[prop] = deepClone(srcVal);
      }
    }
  }

  function loadStoredLang() {
    try {
      var saved = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      return saved === "en" ? "en" : "th";
    } catch (_e) {
      return "th";
    }
  }

  var currentLang = loadStoredLang();
  var TH_DATA_SNAPSHOT = global.GAME_DATA ? deepClone(global.GAME_DATA) : null;

  function lookupExact(core) {
    if (Object.prototype.hasOwnProperty.call(DATA_EN, core)) return DATA_EN[core];
    if (Object.prototype.hasOwnProperty.call(UI_EXACT, core)) return UI_EXACT[core];
    var norm = core.replace(/\s+/g, " ");
    if (Object.prototype.hasOwnProperty.call(DATA_EN, norm)) return DATA_EN[norm];
    if (Object.prototype.hasOwnProperty.call(UI_EXACT, norm)) return UI_EXACT[norm];
    return null;
  }

  function trInternal(input, depth) {
    if (typeof input !== "string" || currentLang !== "en" || !THAI_RE.test(input)) {
      return input;
    }
    var d = depth || 0;
    var m = input.match(/^(\s*)([\s\S]*?)(\s*)$/);
    var lead = m ? m[1] : "";
    var core = m ? m[2] : input;
    var trail = m ? m[3] : "";
    if (!core || !THAI_RE.test(core)) return input;

    var exactHit = lookupExact(core);
    if (typeof exactHit === "string") {
      return lead + exactHit + trail;
    }

    var trSub = function (s) {
      return trInternal(s, d + 1);
    };

    var out = core;
    for (var i = 0; i < UI_PATTERNS.length; i += 1) {
      var pair = UI_PATTERNS[i];
      var rx = pair[0];
      var repl = pair[1];
      if (rx.test(out)) {
        out = out.replace(
          rx,
          typeof repl === "function"
            ? function () {
                var args = Array.prototype.slice.call(arguments, 0, Math.max(1, arguments.length - 2));
                args.push(trSub);
                return repl.apply(null, args);
              }
            : repl
        );
        if (!THAI_RE.test(out)) break;
      }
    }

    if (THAI_RE.test(out) && d < 3) {
      if (out.indexOf(" · ") !== -1) {
        out = out.split(" · ").map(trSub).join(" · ");
      } else if (out.indexOf(" | ") !== -1) {
        out = out.split(" | ").map(trSub).join(" | ");
      }
    }

    return lead + out + trail;
  }

  function tr(input) {
    return trInternal(input, 0);
  }

  function translateTreeInPlace(val) {
    if (typeof val === "string") {
      return THAI_RE.test(val) ? trInternal(val, 0) : val;
    }
    if (Array.isArray(val)) {
      for (var i = 0; i < val.length; i += 1) {
        val[i] = translateTreeInPlace(val[i]);
      }
      return val;
    }
    if (val && typeof val === "object") {
      var keys = Object.keys(val);
      for (var k = 0; k < keys.length; k += 1) {
        val[keys[k]] = translateTreeInPlace(val[keys[k]]);
      }
      return val;
    }
    return val;
  }

  function syncGameData() {
    if (!global.GAME_DATA || !TH_DATA_SNAPSHOT) return;
    var next = deepClone(TH_DATA_SNAPSHOT);
    if (currentLang === "en") {
      translateTreeInPlace(next);
    }
    copyInPlace(global.GAME_DATA, next);
  }

  var textRecords = typeof global.WeakMap === "function" ? new global.WeakMap() : null;
  var attrRecords = typeof global.WeakMap === "function" ? new global.WeakMap() : null;
  var isApplying = false;
  var domObserver = null;

  function translateTextNode(node) {
    if (!textRecords || !node || node.nodeType !== 3) return;
    var cur = node.nodeValue || "";
    var rec = textRecords.get(node);
    if (currentLang === "en") {
      if (THAI_RE.test(cur)) {
        var rendered = trInternal(cur, 0);
        textRecords.set(node, { orig: cur, rendered: rendered });
        if (rendered !== cur) node.nodeValue = rendered;
      } else if (rec && cur !== rec.rendered) {
        textRecords.delete(node);
      }
    } else if (rec && cur === rec.rendered) {
      node.nodeValue = rec.orig;
    }
  }

  function translateElementAttrs(el) {
    if (!attrRecords || !el || el.nodeType !== 1 || typeof el.getAttribute !== "function") return;
    var map = attrRecords.get(el) || null;
    for (var i = 0; i < ATTRS.length; i += 1) {
      var attr = ATTRS[i];
      var cur = el.getAttribute(attr);
      if (cur == null) continue;
      var rec = map && map[attr];
      if (currentLang === "en") {
        if (THAI_RE.test(cur)) {
          if (!map) {
            map = {};
            attrRecords.set(el, map);
          }
          var rendered = trInternal(cur, 0);
          map[attr] = { orig: cur, rendered: rendered };
          if (rendered !== cur) el.setAttribute(attr, rendered);
        } else if (rec && cur !== rec.rendered) {
          delete map[attr];
        }
      } else if (rec && cur === rec.rendered) {
        el.setAttribute(attr, rec.orig);
      }
    }
  }

  function walkAndTranslate(node) {
    if (!node) return;
    if (node.nodeType === 3) {
      translateTextNode(node);
      return;
    }
    if (node.nodeType !== 1) return;
    var tag = node.tagName ? String(node.tagName).toUpperCase() : "";
    if (tag === "SCRIPT" || tag === "STYLE") return;
    if (node.id === "lang-switch") return;

    translateElementAttrs(node);
    var kids = node.childNodes;
    if (kids && kids.length) {
      for (var i = 0; i < kids.length; i += 1) {
        walkAndTranslate(kids[i]);
      }
    }
  }

  function syncHtmlLang() {
    var doc = global.document;
    if (doc && doc.documentElement && typeof doc.documentElement.setAttribute === "function") {
      doc.documentElement.setAttribute("lang", currentLang);
    }
  }

  function applyDom(root) {
    syncHtmlLang();
    if (!root || typeof global.WeakMap !== "function") return;
    isApplying = true;
    try {
      walkAndTranslate(root);
    } finally {
      isApplying = false;
    }
  }

  function startObserver() {
    var doc = global.document;
    if (domObserver || typeof global.MutationObserver !== "function" || !doc || !doc.body) return;
    domObserver = new global.MutationObserver(function (mutations) {
      if (isApplying || currentLang !== "en") return;
      isApplying = true;
      try {
        for (var i = 0; i < mutations.length; i += 1) {
          var m = mutations[i];
          if (m.type === "characterData") {
            translateTextNode(m.target);
          } else if (m.type === "attributes") {
            translateElementAttrs(m.target);
          } else if (m.type === "childList" && m.addedNodes) {
            for (var j = 0; j < m.addedNodes.length; j += 1) {
              walkAndTranslate(m.addedNodes[j]);
            }
          }
        }
      } finally {
        isApplying = false;
      }
    });
    domObserver.observe(doc.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRS
    });
  }

  function stopObserver() {
    if (domObserver) {
      domObserver.disconnect();
      domObserver = null;
    }
  }

  function setLang(nextLang) {
    var normalized = nextLang === "en" ? "en" : "th";
    currentLang = normalized;
    try {
      if (global.localStorage && typeof global.localStorage.setItem === "function") {
        global.localStorage.setItem(STORAGE_KEY, normalized);
      }
    } catch (_e) {
      // ignore storage errors in restricted environments
    }
    syncGameData();
    syncHtmlLang();
    if (global.document && global.document.body) {
      applyDom(global.document.body);
    }
    return currentLang;
  }

  function getLang() {
    return currentLang;
  }

  function isEn() {
    return currentLang === "en";
  }

  syncGameData();

  global.I18N = {
    getLang: getLang,
    isEn: isEn,
    setLang: setLang,
    tr: tr,
    syncGameData: syncGameData,
    applyDom: applyDom,
    startObserver: startObserver,
    stopObserver: stopObserver
  };
})(window);
