(function (global) {
  "use strict";

  var DATA = global.GAME_DATA;
  var TOPO = global.TopologyRenderer;
  var BROWSER = global.BrowserPreview;
  var FEAT = global.GameFeatures || null;
  var I18N = global.I18N || {
    getLang: function () { return "th"; },
    isEn: function () { return false; },
    setLang: function (l) { return l === "en" ? "en" : "th"; },
    tr: function (s) { return s; },
    applyDom: function () {},
    startObserver: function () {}
  };
  var SOUND = global.SoundEngine || {
    setEnabled: function () {},
    isEnabled: function () { return false; },
    playClick: function () {},
    playPacket: function () {},
    playCrash: function () {},
    playBlock: function () {},
    playObjective: function () {},
    playBadge: function () {},
    playQuizRight: function () {},
    playQuizWrong: function () {},
    playStageClear: function () {},
    playCrisisAlert: function () {}
  };

  var STORAGE_KEY = "how_to_crash_uni_v31";
  var ALLOWED_HOSTS = [
    "rank0tech.ac.th",
    "library.rank0tech.ac.th",
    "sinfo.rank0tech.ac.th",
    "api.rank0tech.ac.th",
    "203.0.113.10"
  ];
  var CHECK_SVG =
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
    '<path d="M3.5 8.5L6.5 11.5L12.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
    "</svg>";
  var CLOUD_SVG =
    '<svg class="cf-cloud-svg" width="18" height="12" viewBox="0 0 24 16" fill="currentColor" aria-hidden="true">' +
    '<path d="M19.3 6.6A5.8 5.8 0 0 0 8.2 5.2 4.3 4.3 0 0 0 4.5 9.4 3.4 3.4 0 0 0 5.4 16h13.5a3.6 3.6 0 0 0 .4-9.4Z"/>' +
    "</svg>";
  var WARN_TRIANGLE_SVG =
    '<svg class="cf-warn-svg" width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
    '<path d="M8 1.8L14.8 13.8H1.2L8 1.8Z" fill="#f59e0b" stroke="#92400e" stroke-width="1.1" stroke-linejoin="round"/>' +
    '<path d="M8 6V9.6" stroke="#141414" stroke-width="1.5" stroke-linecap="round"/>' +
    '<circle cx="8" cy="11.7" r="0.85" fill="#141414"/>' +
    "</svg>";

  var dnsUiStateByPanel = {};
  var metricsHistory = [];
  var metricsTickSeed = 0;
  var metricsIntervalId = null;
  var xrayStepIdx = 0;
  var xrayAutoId = null;
  var crisisState = null;
  var crisisIntervalId = null;
  var crisisAlertTimerId = null;
  var crisisGuideOpen = false;
  var s0TourIdx = 0;
  var s0TourSpotlightOn = false;
  var S0_TOUR_HIGHLIGHT_IDS = [
    "stage-svg-frame",
    "tab-monitor-browser",
    "tab-monitor-trace",
    "tab-monitor-metrics",
    "tab-monitor-xray",
    "topbar-menu-wrap"
  ];
  var S0_TOOL_TOUR = [
    {
      shortLabel: "แผนผัง",
      title: "1. แผนผังเครือข่าย (Topology Diagram)",
      where: "มุมบนซ้ายของหน้าจอ",
      desc: "แสดงเส้นทางแพ็กเก็ต ลูกศรไป-กลับ และสถานะของแต่ละเครื่อง สีเขียวคือปกติ สีเหลืองคือเตือน ส่วนสีแดงคือล่มหรือถูกบล็อก",
      when: "ใช้มองภาพรวมทุกด่าน บางด่านคลิกที่เครื่องบนแผนผังเพื่อจำลองการดับหรือเปิดได้ด้วย",
      targetId: "stage-svg-frame",
      monitorTab: null
    },
    {
      shortLabel: "เว็บจำลอง",
      title: "2. มินิเบราว์เซอร์ (เว็บจำลอง)",
      where: "แท็บแรกใต้แผนผังฝั่งซ้าย",
      desc: "จำลองการเปิดหน้า rank0tech.ac.th, library หรือ sinfo พร้อมรหัสตอบกลับจริง เช่น 200 OK, 404, 502, 503 หรือ Timeout",
      when: "ใช้ทดสอบผลลัพธ์จากฝั่งผู้ใช้จริงหลังแก้ค่าหรือกดทำให้ระบบพัง พร้อมปุ่มขยายเว็บ",
      targetId: "tab-monitor-browser",
      monitorTab: "browser"
    },
    {
      shortLabel: "Trace/Feed",
      title: "3. Network Trace และ Live Feed",
      where: "แท็บที่ 2 และ 3 ใต้แผนผัง",
      desc: "Network Trace เก็บบันทึกทุกคำขอพร้อม Cache และ XFF ส่วน Live Feed แสดงเสียงตอบรับและแจ้งเตือนเหตุการณ์สด",
      when: "ใช้เช็กหลักฐานการยิงคำขอและดูผลกระทบต่อผู้ใช้ในระบบ",
      targetId: "tab-monitor-trace",
      monitorTab: "trace"
    },
    {
      shortLabel: "กราฟสด",
      title: "4. กราฟสด (Live Metrics)",
      where: "แท็บที่ 4 ใต้แผนผัง",
      desc: "แสดงกราฟเส้นย้อนหลังของปริมาณทราฟฟิก (RPS), อัตราความผิดพลาด (Error Rate %) และความหน่วง (Latency ms)",
      when: "ใช้จับจังหวะช่วงที่ทราฟฟิกพุ่งสูงหรือเว็บเริ่มค้างระหว่างการทดสอบ",
      targetId: "tab-monitor-metrics",
      monitorTab: "metrics"
    },
    {
      shortLabel: "X-Ray",
      title: "5. Packet X-Ray",
      where: "แท็บที่ 5 ใต้แผนผัง (หรือปุ่มบนหัวแผนผัง)",
      desc: "ผ่าดูแพ็กเก็ตทีละช่วง (Hop 1 ถึงปลายทาง) พร้อมไฮไลต์เส้นที่กำลังวิ่งบนแผนผัง และดู Header อย่าง Host กับ X-Forwarded-For",
      when: "ใช้ตอนสงสัยว่าแพ็กเก็ตหลงไปติดอยู่ช่วงไหนหรือโดน Proxy แปลงค่าอะไรระหว่างทาง",
      targetId: "tab-monitor-xray",
      monitorTab: "xray"
    },
    {
      shortLabel: "เมนูบน",
      title: "6. แถบด่านและเมนูบนขวา",
      where: "แถบด้านบนสุดของหน้าเว็บ",
      desc: "รวมเลขด่าน 0–6 หลอดระดับ XP (เอาเมาส์ชี้เพื่อดูรายละเอียด) และปุ่มเมนูสำหรับเข้าแผนที่ เคสปริศนา โหมด 90 วินาที บันทึกเว็บล่ม และคำศัพท์",
      when: "ใช้สลับโหมด เปิดทบทวนบันทึกเว็บล่ม หรือเช็กความหมายศัพท์เทคนิคได้ทุกเวลา",
      targetId: "topbar-menu-wrap",
      monitorTab: null
    }
  ];

  function clearStage0TourHighlight() {
    S0_TOUR_HIGHLIGHT_IDS.forEach(function (id) {
      var el = byId(id);
      if (el && el.classList) el.classList.remove("is-tour-highlight");
    });
  }

  function applyStage0TourHighlight(idx) {
    clearStage0TourHighlight();
    if (!s0TourSpotlightOn || state.view !== "stage") return;
    var item = S0_TOOL_TOUR[idx];
    if (!item) return;
    if (item.monitorTab) {
      state.monitorTab = item.monitorTab;
      renderMonitorTabs();
      renderXrayAndMetricsForCurrent(null, true);
    }
    var target = byId(item.targetId);
    if (target && target.classList) {
      target.classList.add("is-tour-highlight");
    }
  }

  var memoryFallback = false;
  var simIntervalId = null;
  var terminalHistory = [];
  var historyCursor = -1;
  var pendingQuizChoices = {};
  var pendingTerminalDrafts = {};

  function appendTerminalToken(currentValue, token, kind) {
    var base = String(currentValue || "").replace(/\s+$/, "");
    var tok = String(token || "");
    if (!tok) return base;
    if (kind === "semi" || tok === ";") {
      return base ? base.replace(/\s+$/, "") + ";" : ";";
    }
    if (kind === "path" || tok.charAt(0) === "/") {
      if (/(?:(?:library|sinfo|api)\.)?rank0tech\.ac\.th\/?$/i.test(base) || /203\.0\.113\.\d+\/?$/i.test(base)) {
        return base.replace(/\/$/, "") + tok;
      }
      return base ? base + " " + tok : tok;
    }
    return base ? base + " " + tok : tok;
  }

  function popLastTerminalToken(currentValue) {
    var trimmed = String(currentValue || "").trim();
    if (!trimmed) return "";
    var hostPathMatch = /^(.*(?:https?:\/\/)?(?:(?:library|sinfo|api)\.)?rank0tech\.ac\.th|.*(?:https?:\/\/)?203\.0\.113\.\d+)(\/[^\s]+)$/i.exec(trimmed);
    if (hostPathMatch) {
      return hostPathMatch[1];
    }
    if (trimmed.length > 1 && trimmed.charAt(trimmed.length - 1) === ";") {
      return trimmed.slice(0, -1).replace(/\s+$/, "");
    }
    var lastSpace = trimmed.lastIndexOf(" ");
    return lastSpace === -1 ? "" : trimmed.slice(0, lastSpace);
  }

  var VALID_NGINX_UPSTREAMS = ["main-web:3000", "library-svc:4000", "register-svc:5000", "offline-node:9999"];
  var LIVE_NGINX_UPSTREAMS = ["main-web:3000", "library-svc:4000", "register-svc:5000"];

  function normalizeKnownUpstream(target) {
    var val = String(target || "").trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "").toLowerCase();
    if (val === "10.0.1.11:3000") return "main-web:3000";
    if (val === "10.0.1.12:4000") return "library-svc:4000";
    if (val === "10.0.1.13:5000") return "register-svc:5000";
    return val;
  }

  function isLiveNginxUpstream(target) {
    return LIVE_NGINX_UPSTREAMS.indexOf(normalizeKnownUpstream(target)) !== -1;
  }

  function shortBrokenTarget(targetStr) {
    var s = String(targetStr || "offline-node:9999");
    return s.length > 20 ? s.slice(0, 17) + "..." : s;
  }

  function validateNginxUpstreamTarget(rawVal) {
    var cleaned = String(rawVal || "").trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "").toLowerCase();
    if (!cleaned || /\s/.test(cleaned)) {
      return { error: "รูปแบบปลายทางใน proxy_pass ไม่ถูกต้อง" };
    }
    var colonCount = (cleaned.match(/:/g) || []).length;
    if (colonCount > 1) {
      return { error: "รูปแบบโฮสต์หรือพอร์ต '" + cleaned + "' ไม่ถูกต้อง" };
    }
    var host = cleaned;
    var colonIdx = cleaned.lastIndexOf(":");
    if (colonIdx !== -1) {
      host = cleaned.slice(0, colonIdx);
      var portStr = cleaned.slice(colonIdx + 1);
      if (!/^\d{1,5}$/.test(portStr)) {
        return { error: "เลขพอร์ตใน proxy_pass ไม่ถูกต้อง ('" + portStr + "')" };
      }
      var portNum = parseInt(portStr, 10);
      if (portNum < 1 || portNum > 65535) {
        return { error: "เลขพอร์ตต้องอยู่ระหว่าง 1 ถึง 65535" };
      }
    }
    if (!host) {
      return { error: "ไม่พบชื่อโฮสต์หรือไอพีในคำสั่ง proxy_pass" };
    }
    if (/^[\d.]+$/.test(host)) {
      if (!isValidIpv4(host)) {
        return { error: "รูปแบบ IPv4 '" + host + "' ไม่ถูกต้อง (ต้องเป็นเลข 0-255 ครบ 4 ชุด)" };
      }
    } else if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*$/.test(host)) {
      return { error: "รูปแบบโฮสต์ '" + host + "' ไม่ถูกต้อง" };
    }
    return { upstream: normalizeKnownUpstream(cleaned) };
  }

  function buildSubdomainNginxConf(libUpstream, regUpstream, mainUpstream) {
    return [
      "server {",
      "  server_name rank0tech.ac.th;",
      "  location / { proxy_pass http://" + (mainUpstream || "main-web:3000") + "; }",
      "}",
      "",
      "server {",
      "  server_name library.rank0tech.ac.th;",
      "  location / { proxy_pass http://" + (libUpstream || "library-svc:4000") + "; }",
      "}",
      "",
      "server {",
      "  server_name sinfo.rank0tech.ac.th;",
      "  location / { proxy_pass http://" + (regUpstream || "offline-node:9999") + "; }",
      "}"
    ].join("\n");
  }

  function replaceProxyPassForHost(confText, hostName, newTarget) {
    var text = String(confText || "");
    var depth = 0;
    var captureStart = -1;
    var inComment = false;
    var hostEsc = String(hostName || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    var snRe = new RegExp("server_name\\s+[^;\\n}]*\\b" + hostEsc + "\\b[^;\\n}]*;", "i");

    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (ch === "\n") {
        inComment = false;
        continue;
      }
      if (inComment) continue;
      if (ch === "#") {
        inComment = true;
        continue;
      }
      if (ch === "{") {
        if (depth === 0) {
          var prefix = text.slice(Math.max(0, i - 24), i);
          if (/(?:^|[\s;}])server\s*$/i.test(prefix)) {
            captureStart = i + 1;
          }
        }
        depth += 1;
      } else if (ch === "}") {
        depth -= 1;
        if (depth === 0 && captureStart !== -1) {
          var body = text.slice(captureStart, i);
          if (snRe.test(body) && /(\bproxy_pass\s+)[^;\n}]+(\s*;)/i.test(body)) {
            var replacedBody = body.replace(/(\bproxy_pass\s+)[^;\n}]+(\s*;)/i, "$1http://" + newTarget + "$2");
            return text.slice(0, captureStart) + replacedBody + text.slice(i);
          }
          captureStart = -1;
        }
      }
    }

    var parsed = parseNginxConfig(text);
    var mainVal = !parsed.error ? parsed.main : "main-web:3000";
    var libVal = !parsed.error ? parsed.library : "library-svc:4000";
    var regVal = !parsed.error ? parsed.register : "register-svc:5000";
    if (hostName === "rank0tech.ac.th") mainVal = newTarget;
    else if (hostName === "library.rank0tech.ac.th") libVal = newTarget;
    else regVal = newTarget;
    return buildSubdomainNginxConf(libVal, regVal, mainVal);
  }

  var DEFAULT_NGINX_CONF = buildSubdomainNginxConf("library-svc:4000", "register-svc:5000");

  function createDefaultDnsRecords(rootIp, rootProxied) {
    return [
      { id: "rec-root", type: "A", name: "@", content: rootIp || "203.0.113.10", proxied: rootProxied !== false, ttl: "Auto" },
      { id: "rec-lib", type: "A", name: "library", content: "203.0.113.10", proxied: true, ttl: "Auto" },
      { id: "rec-reg", type: "A", name: "sinfo", content: "203.0.113.10", proxied: true, ttl: "Auto" },
      { id: "rec-api", type: "A", name: "api", content: "203.0.113.10", proxied: true, ttl: "Auto" }
    ];
  }

  function cloneDnsRecords(list, fallbackRootIp, fallbackProxied) {
    if (!Array.isArray(list) || list.length === 0) {
      return createDefaultDnsRecords(fallbackRootIp, fallbackProxied);
    }
    return list.map(function (r) {
      return {
        id: r.id || "rec-" + String(r.name || "host"),
        type: r.type || "A",
        name: r.name || "@",
        content: r.content || "203.0.113.10",
        proxied: r.proxied !== false,
        ttl: r.ttl || "Auto"
      };
    });
  }

  function isValidIpv4(ipStr) {
    var parts = String(ipStr || "").trim().split(".");
    if (parts.length !== 4) return false;
    return parts.every(function (p) {
      if (!/^\d{1,3}$/.test(p)) return false;
      var num = parseInt(p, 10);
      return num >= 0 && num <= 255;
    });
  }

  function buildDnsFqdn(rawName) {
    var nm = String(rawName || "").trim().toLowerCase();
    if (!nm || nm === "@") return "rank0tech.ac.th";
    if (/\.rank0tech\.ac\.th$/.test(nm)) return nm;
    return nm + ".rank0tech.ac.th";
  }

  function buildDnsPreviewText(nameVal, contentVal, proxied) {
    var fqdn = buildDnsFqdn(nameVal);
    var target = String(contentVal || "").trim() || "...";
    if (proxied) {
      return fqdn + " points to " + target + " and has its traffic proxied through Reverse Proxy.";
    }
    return fqdn + " points to " + target + " and is DNS only.";
  }

  function mountDnsPanel(container, opts) {
    if (!container || !opts) return;
    var panelId = opts.panelId || "default";
    var records = cloneDnsRecords(opts.records, opts.rootIp || "203.0.113.10", opts.rootProxied);
    var ui = dnsUiStateByPanel[panelId];
    if (!ui) {
      ui = { searchQuery: "", editingKey: null, draftType: "A", draftName: "@", draftContent: "203.0.113.10", draftProxied: true, errorMsg: "" };
      dnsUiStateByPanel[panelId] = ui;
    }

    var wrap = document.createElement("div");
    wrap.className = "cf-dns-panel";
    wrap.id = "cf-dns-panel-" + panelId;

    function filteredRows() {
      var q = String(ui.searchQuery || "").trim().toLowerCase();
      if (!q) return records;
      return records.filter(function (r) {
        return (
          String(r.type || "").toLowerCase().indexOf(q) !== -1 ||
          String(r.name || "").toLowerCase().indexOf(q) !== -1 ||
          String(r.content || "").toLowerCase().indexOf(q) !== -1
        );
      });
    }

    function rowsHtml() {
      var list = filteredRows();
      if (list.length === 0) {
        return '<tr><td colspan="6" class="cf-dns-empty">ไม่พบ DNS Record ที่ตรงกับคำค้นหา</td></tr>';
      }
      return list
        .map(function (r) {
          var isDnsOnly = r.proxied === false;
          return (
            '<tr data-dns-row="' +
            escapeHtml(r.id) +
            '">' +
            '<td class="cf-cell-type">' +
            (isDnsOnly ? '<span class="cf-warn-icon" title="DNS only: เปิดเผย IP ต้นทาง">' + WARN_TRIANGLE_SVG + "</span>" : "") +
            '<span class="mono">' +
            escapeHtml(r.type) +
            "</span></td>" +
            '<td class="mono">' +
            escapeHtml(r.name) +
            "</td>" +
            '<td class="mono">' +
            escapeHtml(r.content) +
            "</td>" +
            "<td>" +
            '<span class="cf-cloud-badge ' +
            (isDnsOnly ? "is-dns-only" : "is-proxied") +
            '">' +
            CLOUD_SVG +
            "<span>" +
            (isDnsOnly ? "DNS only" : "Proxied") +
            "</span></span></td>" +
            '<td class="mono">' +
            escapeHtml(r.ttl || "Auto") +
            "</td>" +
            '<td><button type="button" class="btn btn-link btn-xs" data-dns-edit="' +
            escapeHtml(r.id) +
            '">Edit</button></td>' +
            "</tr>"
          );
        })
        .join("");
    }

    var formHtml = ui.editingKey
      ? '<div class="cf-dns-form" id="cf-dns-form-' +
        escapeHtml(panelId) +
        '">' +
        '<div class="cf-dns-preview" id="cf-dns-preview-' +
        escapeHtml(panelId) +
        '">' +
        escapeHtml(buildDnsPreviewText(ui.draftName, ui.draftContent, ui.draftProxied)) +
        "</div>" +
        '<div class="cf-dns-grid">' +
        '<label class="cf-field"><span class="cf-field-label">Type</span>' +
        '<select id="cf-dns-type-' +
        escapeHtml(panelId) +
        '" class="select-ctrl">' +
        '<option value="A"' +
        (ui.draftType === "A" ? " selected" : "") +
        ">A</option>" +
        '<option value="CNAME"' +
        (ui.draftType === "CNAME" ? " selected" : "") +
        ">CNAME</option>" +
        "</select></label>" +
        '<label class="cf-field"><span class="cf-field-label">Name (required)</span>' +
        '<input type="text" id="cf-dns-name-' +
        escapeHtml(panelId) +
        '" class="cf-input mono" value="' +
        escapeHtml(ui.draftName) +
        '" autocomplete="off">' +
        '<span class="cf-field-help">Use @ for root</span></label>' +
        '<label class="cf-field"><span class="cf-field-label" id="cf-dns-content-lbl-' +
        escapeHtml(panelId) +
        '">' +
        (ui.draftType === "CNAME" ? "Target (required)" : "IPv4 address (required)") +
        "</span>" +
        '<input type="text" id="cf-dns-content-' +
        escapeHtml(panelId) +
        '" class="cf-input mono" value="' +
        escapeHtml(ui.draftContent) +
        '" autocomplete="off">' +
        '<span class="cf-field-help">203.0.113.10 = มหาลัย · 203.0.113.99 = ไม่ทำงาน</span></label>' +
        '<div class="cf-field"><span class="cf-field-label">Proxy status</span>' +
        '<button type="button" role="switch" aria-checked="' +
        (ui.draftProxied ? "true" : "false") +
        '" class="cf-proxy-toggle" id="cf-dns-proxy-' +
        escapeHtml(panelId) +
        '">' +
        '<span class="cf-proxy-track"><span class="cf-proxy-thumb"></span></span>' +
        '<span class="cf-cloud-badge ' +
        (ui.draftProxied ? "is-proxied" : "is-dns-only") +
        '" id="cf-dns-proxy-badge-' +
        escapeHtml(panelId) +
        '">' +
        CLOUD_SVG +
        "<span>" +
        (ui.draftProxied ? "Proxied" : "DNS only") +
        "</span></span></button></div>" +
        '<div class="cf-field"><span class="cf-field-label">TTL</span><span class="mono cf-ttl-val">Auto</span></div>' +
        "</div>" +
        (ui.errorMsg ? '<div class="notice-banner is-err">' + escapeHtml(ui.errorMsg) + "</div>" : "") +
        '<div class="cf-dns-form-actions">' +
        '<button type="button" class="btn btn-ghost btn-xs" id="cf-dns-cancel-' +
        escapeHtml(panelId) +
        '">Cancel</button>' +
        '<button type="button" class="btn btn-primary btn-xs" id="cf-dns-save-' +
        escapeHtml(panelId) +
        '">Save</button>' +
        "</div></div>"
      : "";

    wrap.innerHTML =
      '<div class="cf-dns-head">' +
      '<div><div class="cf-dns-title">DNS management for <strong>rank0tech.ac.th</strong></div>' +
      '<div class="cf-dns-sub">แก้ A-Record หรือ Proxy status แล้วกด Save (203.0.113.10 = เซิร์ฟเวอร์มหาลัย · 203.0.113.99 = เครื่องที่ไม่ทำงาน)</div></div>' +
      "</div>" +
      '<div class="cf-dns-toolbar">' +
      '<input type="text" class="cf-search-input" id="cf-dns-search-' +
      escapeHtml(panelId) +
      '" placeholder="Search DNS Records" value="' +
      escapeHtml(ui.searchQuery) +
      '" aria-label="ค้นหา DNS Records">' +
      '<button type="button" class="btn btn-primary btn-xs" id="cf-dns-add-' +
      escapeHtml(panelId) +
      '">+ Add record</button>' +
      "</div>" +
      formHtml +
      '<div class="cf-dns-table-wrap">' +
      '<table class="cf-dns-table">' +
      "<thead><tr><th>Type</th><th>Name</th><th>Content</th><th>Proxy status</th><th>TTL</th><th>Actions</th></tr></thead>" +
      '<tbody id="cf-dns-tbody-' +
      escapeHtml(panelId) +
      '">' +
      rowsHtml() +
      "</tbody></table></div>";

    container.appendChild(wrap);

    function openEdit(rec) {
      ui.editingKey = rec.id;
      ui.draftType = rec.type || "A";
      ui.draftName = rec.name || "@";
      ui.draftContent = rec.content || "";
      ui.draftProxied = rec.proxied !== false;
      ui.errorMsg = "";
      SOUND.playClick();
      if (typeof opts.onRerender === "function") opts.onRerender();
    }

    function bindRowEditButtons(scopeEl) {
      scopeEl.querySelectorAll("[data-dns-edit]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rid = btn.getAttribute("data-dns-edit");
          var found = records.filter(function (item) {
            return item.id === rid;
          })[0];
          if (found) openEdit(found);
        });
      });
    }

    bindRowEditButtons(wrap);

    var searchInp = wrap.querySelector("#cf-dns-search-" + panelId);
    if (searchInp) {
      searchInp.addEventListener("input", function () {
        ui.searchQuery = searchInp.value;
        var tbody = wrap.querySelector("#cf-dns-tbody-" + panelId);
        if (tbody) {
          tbody.innerHTML = rowsHtml();
          bindRowEditButtons(tbody);
        }
      });
    }

    var addBtn = wrap.querySelector("#cf-dns-add-" + panelId);
    if (addBtn) {
      addBtn.addEventListener("click", function () {
        ui.editingKey = "__new__";
        ui.draftType = "A";
        ui.draftName = "portal";
        ui.draftContent = "203.0.113.10";
        ui.draftProxied = true;
        ui.errorMsg = "";
        SOUND.playClick();
        if (typeof opts.onRerender === "function") opts.onRerender();
      });
    }

    if (ui.editingKey) {
      var typeSel = wrap.querySelector("#cf-dns-type-" + panelId);
      var nameInp = wrap.querySelector("#cf-dns-name-" + panelId);
      var contentInp = wrap.querySelector("#cf-dns-content-" + panelId);
      var contentLbl = wrap.querySelector("#cf-dns-content-lbl-" + panelId);
      var proxyBtn = wrap.querySelector("#cf-dns-proxy-" + panelId);
      var proxyBadge = wrap.querySelector("#cf-dns-proxy-badge-" + panelId);
      var previewEl = wrap.querySelector("#cf-dns-preview-" + panelId);

      function refreshPreview() {
        if (previewEl) {
          previewEl.textContent = buildDnsPreviewText(ui.draftName, ui.draftContent, ui.draftProxied);
        }
      }

      if (typeSel) {
        typeSel.addEventListener("change", function () {
          ui.draftType = typeSel.value;
          if (contentLbl) {
            contentLbl.textContent = ui.draftType === "CNAME" ? "Target (required)" : "IPv4 address (required)";
          }
          refreshPreview();
        });
      }
      if (nameInp) {
        nameInp.addEventListener("input", function () {
          ui.draftName = nameInp.value;
          refreshPreview();
        });
      }
      if (contentInp) {
        contentInp.addEventListener("input", function () {
          ui.draftContent = contentInp.value;
          refreshPreview();
        });
      }
      if (proxyBtn) {
        proxyBtn.addEventListener("click", function () {
          ui.draftProxied = !ui.draftProxied;
          proxyBtn.setAttribute("aria-checked", ui.draftProxied ? "true" : "false");
          if (proxyBadge) {
            proxyBadge.className = "cf-cloud-badge " + (ui.draftProxied ? "is-proxied" : "is-dns-only");
            proxyBadge.innerHTML = CLOUD_SVG + "<span>" + (ui.draftProxied ? "Proxied" : "DNS only") + "</span>";
          }
          SOUND.playClick();
          refreshPreview();
        });
      }

      var cancelBtn = wrap.querySelector("#cf-dns-cancel-" + panelId);
      if (cancelBtn) {
        cancelBtn.addEventListener("click", function () {
          ui.editingKey = null;
          ui.errorMsg = "";
          SOUND.playClick();
          if (typeof opts.onRerender === "function") opts.onRerender();
        });
      }

      var saveBtn = wrap.querySelector("#cf-dns-save-" + panelId);
      if (saveBtn) {
        saveBtn.addEventListener("click", function () {
          var cleanName = String(ui.draftName || "")
            .trim()
            .toLowerCase()
            .replace(/\.rank0tech\.ac\.th$/i, "");
          if (!cleanName) cleanName = "@";
          var cleanContent = String(ui.draftContent || "").trim();

          if (cleanName !== "@" && !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(cleanName)) {
            ui.errorMsg = "Name ไม่ถูกต้อง ระบุ @ สำหรับโดเมนหลัก หรือชื่อซับโดเมน เช่น library, sinfo, portal";
            SOUND.playQuizWrong();
            if (typeof opts.onRerender === "function") opts.onRerender();
            return;
          }
          if (ui.draftType === "A" && !isValidIpv4(cleanContent)) {
            ui.errorMsg = "IPv4 address ไม่ถูกต้อง ตัวอย่างที่ใช้งานได้: 203.0.113.10 หรือ 203.0.113.99";
            SOUND.playQuizWrong();
            if (typeof opts.onRerender === "function") opts.onRerender();
            return;
          }
          if (ui.draftType === "CNAME" && !/^[a-z0-9][a-z0-9.-]{1,120}$/i.test(cleanContent)) {
            ui.errorMsg = "Target ของ CNAME ไม่ถูกต้อง เช่น rank0tech.ac.th";
            SOUND.playQuizWrong();
            if (typeof opts.onRerender === "function") opts.onRerender();
            return;
          }

          var savedRecord = {
            id: ui.editingKey === "__new__" ? "rec-" + cleanName + "-" + (records.length + 1) : ui.editingKey,
            type: ui.draftType,
            name: cleanName,
            content: cleanContent,
            proxied: !!ui.draftProxied,
            ttl: "Auto"
          };
          if (ui.editingKey === "__new__") {
            records.push(savedRecord);
          } else {
            records = records.map(function (item) {
              return item.id === ui.editingKey ? savedRecord : item;
            });
          }
          ui.editingKey = null;
          ui.errorMsg = "";
          if (typeof opts.onChange === "function") {
            opts.onChange(records, savedRecord);
          }
        });
      }
    }
  }

  function extractNginxUpstream(rawText, locPath) {
    var escapedPath = locPath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    var blockRe = new RegExp("location\\s+" + escapedPath + "\\s*\\{([^}]*)\\}", "i");
    var match = blockRe.exec(rawText);
    if (!match) {
      return { error: "ไม่พบบล็อก location " + locPath + " { ... }" };
    }
    var inner = match[1];
    var semiCheck = /proxy_pass\s+([^;\n}]+)/i.exec(inner);
    if (!semiCheck) {
      return { error: "ไม่พบคำสั่ง proxy_pass ใน location " + locPath };
    }
    var withSemi = /proxy_pass\s+([^;\n}]+)\s*;/i.exec(inner);
    if (!withSemi) {
      return { error: "ลืมใส่เครื่องหมาย ; ปิดท้ายคำสั่ง proxy_pass ใน location " + locPath };
    }
    var checked = validateNginxUpstreamTarget(withSemi[1]);
    if (checked.error) {
      return { error: checked.error + " ใน location " + locPath };
    }
    return { upstream: checked.upstream };
  }

  function extractServerBlocks(rawText) {
    var text = String(rawText || "");
    var depth = 0;
    var blocks = [];
    var captureStart = -1;
    var inComment = false;

    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (ch === "\n") {
        inComment = false;
        continue;
      }
      if (inComment) continue;
      if (ch === "#") {
        inComment = true;
        continue;
      }
      if (ch === "{") {
        if (depth === 0) {
          var prefix = text.slice(Math.max(0, i - 24), i);
          if (/(?:^|[\s;}])server\s*$/i.test(prefix)) {
            captureStart = i + 1;
          }
        }
        depth += 1;
      } else if (ch === "}") {
        depth -= 1;
        if (depth < 0) {
          return { error: "วงเล็บปีกกา { } ในไฟล์ nginx.conf เปิด-ปิดไม่ครบ" };
        }
        if (depth === 0 && captureStart !== -1) {
          blocks.push(text.slice(captureStart, i));
          captureStart = -1;
        }
      }
    }

    if (depth !== 0) {
      return { error: "วงเล็บปีกกา { } ในไฟล์ nginx.conf เปิด-ปิดไม่ครบ" };
    }
    return { blocks: blocks };
  }

  function parseNginxConfig(rawText) {
    var text = String(rawText || "");
    var blockRes = extractServerBlocks(text);
    if (blockRes.error) return blockRes;

    var hostMap = {};
    for (var i = 0; i < blockRes.blocks.length; i++) {
      var body = blockRes.blocks[i];
      if (!/\bserver_name\b/i.test(body)) {
        return { error: "พบบล็อก server { ... } ที่ยังไม่มีคำสั่ง server_name" };
      }
      var snWithSemi = /server_name\s+([^;\n}]+)\s*;/i.exec(body);
      if (!snWithSemi) {
        return { error: "ลืมใส่เครื่องหมาย ; ปิดท้ายคำสั่ง server_name" };
      }
      var upRes = extractNginxUpstream(body, "/");
      if (upRes.error) {
        return { error: "ในบล็อก " + snWithSemi[1].trim() + ": " + upRes.error };
      }
      var names = snWithSemi[1].trim().toLowerCase().split(/\s+/);
      names.forEach(function (nm) {
        hostMap[nm] = upRes.upstream;
      });
    }

    var requiredHosts = ["rank0tech.ac.th", "library.rank0tech.ac.th", "sinfo.rank0tech.ac.th"];
    for (var h = 0; h < requiredHosts.length; h++) {
      var hostKey = requiredHosts[h];
      if (!hostMap[hostKey]) {
        return { error: "ไม่พบบล็อก server { server_name " + hostKey + "; ... }" };
      }
    }

    return {
      main: hostMap["rank0tech.ac.th"],
      library: hostMap["library.rank0tech.ac.th"],
      register: hostMap["sinfo.rank0tech.ac.th"]
    };
  }

  function parseXffDirective(rawLine) {
    var trimmed = String(rawLine || "").trim();
    if (!trimmed) {
      return { empty: true };
    }
    if (/^proxy_set_header\s+x-forwarded-for\s+(\$proxy_add_x_forwarded_for|\$remote_addr)\s*;$/i.test(trimmed)) {
      return { valid: true };
    }
    if (/^proxy_set_header\s+x-forwarded-for\s+(\$proxy_add_x_forwarded_for|\$remote_addr)\s*$/i.test(trimmed)) {
      return { error: "ลืมใส่เครื่องหมาย ; ปิดท้ายคำสั่ง Nginx" };
    }
    return {
      error: "คำสั่งยังไม่ตรงรูปแบบ ลองใช้: proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;"
    };
  }

  function parseIncidentNginxConfig(rawText) {
    var text = String(rawText || "");
    var out = { xffEnabled: false, hasGzip: false, gzipEnabled: false };
    var hasMultiHost =
      /server_name\s+(?:library|sinfo)\.rank0tech\.ac\.th\b/i.test(text) ||
      (text.match(/\bserver\s*\{/gi) || []).length >= 2;
    if (hasMultiHost) {
      var routeRes = parseNginxConfig(text);
      if (routeRes.error) return routeRes;
      out.routes = { main: routeRes.main, library: routeRes.library, register: routeRes.register };
    }
    if (/proxy_set_header\s+x-forwarded-for\b/i.test(text)) {
      if (/proxy_set_header\s+x-forwarded-for\s+(\$proxy_add_x_forwarded_for|\$remote_addr)\s*;/i.test(text)) {
        out.xffEnabled = true;
      } else if (/proxy_set_header\s+x-forwarded-for\s+(\$proxy_add_x_forwarded_for|\$remote_addr)\b/i.test(text)) {
        return { error: "ลืมใส่เครื่องหมาย ; ปิดท้ายคำสั่ง proxy_set_header X-Forwarded-For" };
      } else {
        return { error: "รูปแบบ X-Forwarded-For ไม่ถูกต้อง ลองใช้ $proxy_add_x_forwarded_for;" };
      }
    }
    if (/\bgzip\b/i.test(text)) {
      out.hasGzip = true;
      if (/\bgzip\s+on\s*;/i.test(text)) {
        out.gzipEnabled = true;
      } else if (/\bgzip\s+off\s*;/i.test(text)) {
        out.gzipEnabled = false;
      } else if (/\bgzip\s+(on|off)\b/i.test(text)) {
        return { error: "ลืมใส่เครื่องหมาย ; ปิดท้ายคำสั่ง gzip" };
      } else {
        return { error: "ระบุค่า gzip เป็น on; หรือ off;" };
      }
    }
    return out;
  }

  function createInitialIncidentState(incDef) {
    var init = (incDef && incDef.initialState) || {};
    var cloned = Object.assign({}, init);
    if (init.webNodes) cloned.webNodes = init.webNodes.slice();
    if (init.routes) cloned.routes = Object.assign({}, init.routes);
    cloned.dnsRecords = createDefaultDnsRecords(cloned.dnsIp || "203.0.113.10", incDef && incDef.id === "inc-4" ? false : true);
    cloned.configText = (incDef && incDef.initialNginx) || DEFAULT_NGINX_CONF;
    cloned.xffBuilderDraft = "";
    cloned.terminalLogs = [
      {
        text: "SRE console ready (" + (incDef ? incDef.code : "INC") + "). พิมพ์หรือประกอบคำสั่งเพื่อสืบหาสาเหตุ (พิมพ์ help เพื่อดูคำสั่ง)",
        kind: "info"
      }
    ];
    cloned.discovered = {};
    cloned.verifyMsg = "";
    cloned.verifyOk = false;
    cloned.lastConfigMsg = "";
    cloned.lastConfigErr = false;
    return cloned;
  }

  function createInitialIncidentStates() {
    var map = {};
    (DATA.incidents || []).forEach(function (inc) {
      map[inc.id] = createInitialIncidentState(inc);
    });
    return map;
  }

  function createInitialIncidentProgress() {
    var prog = {};
    (DATA.incidents || []).forEach(function (inc) {
      prog[inc.id] = {
        status: "open",
        diagnosisAnswer: undefined,
        hintCount: 0,
        failCount: 0
      };
    });
    return prog;
  }

  function stageDataKey(stageId) {
    return "s" + String(stageId || "").replace("stage-", "");
  }

  function createInitialStageDataFor(key) {
    if (key === "s0") {
      return {
        terminalLogs: [
          { text: "ยินดีต้อนรับสู่เทอร์มินัล พิมพ์คำสั่งแล้วกด Enter (หรือกดบล็อกคำสั่งด้านล่างให้ประกอบให้) พิมพ์ help เพื่อดูคำสั่งทั้งหมด", kind: "info" }
        ]
      };
    }
    if (key === "s1") {
      return {
        dnsIp: "203.0.113.10",
        dnsRecords: createDefaultDnsRecords("203.0.113.10", true),
        terminalLogs: [
          { text: "rank0tech-lab terminal ready. ตรวจ DNS ด้วย nslookup หรือ ping (แก้ A-Record ได้ในแผง DNS ด้านบน)", kind: "info" }
        ]
      };
    }
    if (key === "s2") {
      return {
        mainWebOnline: true,
        terminalLogs: [
          { text: "พอร์ตเปิดรับ: main-web :3000 | offline-node :9999 (ปิด)", kind: "info" }
        ]
      };
    }
    if (key === "s3") {
      return {
        directAttackExposed: false,
        matchingAnswers: {},
        matchingChecked: false
      };
    }
    if (key === "s4") {
      return {
        selectedHost: "sinfo.rank0tech.ac.th",
        lastInjectedIp: "",
        draftRoutes: { main: "main-web:3000", library: "library-svc:4000", register: "register-svc:5000" },
        appliedRoutes: { main: "main-web:3000", library: "library-svc:4000", register: "register-svc:5000" },
        configText: buildSubdomainNginxConf("library-svc:4000", "register-svc:5000", "main-web:3000"),
        rateLimitEnabled: false,
        xffEnabled: false,
        lastTestedSelfBan: false,
        lastReloadMsg: "",
        lastReloadError: false
      };
    }
    if (key === "s5") {
      return {
        lbMode: "round_robin",
        healthCheck: false,
        cacheEnabled: false,
        rateLimitEnabled: false,
        botFlood: false,
        webNodes: [true, true, true]
      };
    }
    return {
      proxy1Online: true,
      failoverEnabled: false,
      webNodes: [true, true, true],
      terminalLogs: [],
      postMortemOrder: ["pm-4", "pm-2", "pm-1", "pm-3"],
      postMortemSolved: false,
      postMortemMsg: ""
    };
  }

  function createInitialStageProgress() {
    var prog = {};
    DATA.stages.forEach(function (st) {
      prog[st.id] = {
        status: st.id === DATA.stages[0].id ? "in_progress" : "not_started",
        objectives: {},
        quizAnswers: {},
        hintIndex: {},
        failCount: 0
      };
    });
    return prog;
  }

  function createInitialState() {
    return {
      schemaVersion: DATA.schemaVersion,
      view: "landing",
      disclaimerAccepted: false,
      preTestStatus: "pending",
      summaryStep: "posttest",
      capstoneStatus: "pending",
      soundEnabled: true,
      xp: 0,
      lang: I18N.getLang(),
      awardedXpKeys: {},
      lastRankIndex: 0,
      crisisBest: null,
      currentStageIndex: 0,
      activeSubPage: 0,
      browserHost: "rank0tech.ac.th",
      browserPath: "/",
      browserExpanded: false,
      monitorTab: "browser",
      incMonitorTab: "browser",
      networkTrace: [],
      unlockedCrashes: [],
      campusFeed: [
        {
          author: "Admin (ศูนย์คอมพิวเตอร์)",
          text: "เปิดระบบห้องปฏิบัติการจำลอง rank0tech.ac.th เรียบร้อย เริ่มจากด่าน 0 (ฝึกก่อนเริ่ม) ได้เลย",
          level: "ok",
          ts: "08:00"
        }
      ],
      preTestAnswers: {},
      postTestAnswers: {},
      capstoneAnswers: {},
      capstoneMotto: "",
      surveyRatings: {},
      quizChoiceOrder: {},
      activeIncidentId: null,
      activeIncidentTab: "terminal",
      incidentProgress: createInitialIncidentProgress(),
      incidentStates: createInitialIncidentStates(),
      stageProgress: createInitialStageProgress(),
      stageData: {
        s0: createInitialStageDataFor("s0"),
        s1: createInitialStageDataFor("s1"),
        s2: createInitialStageDataFor("s2"),
        s3: createInitialStageDataFor("s3"),
        s4: createInitialStageDataFor("s4"),
        s5: createInitialStageDataFor("s5"),
        s6: createInitialStageDataFor("s6")
      },
      sandbox: {
        dnsIp: "203.0.113.10",
        dnsRecords: createDefaultDnsRecords("203.0.113.10", true),
        proxy1Online: true,
        proxy2Online: true,
        failoverEnabled: true,
        nginxBroken: false,
        lbMode: "round_robin",
        healthCheck: true,
        cacheEnabled: true,
        rateLimitEnabled: true,
        xffEnabled: true,
        botFlood: false,
        trafficRps: 5,
        webNodes: [true, true, true]
      }
    };
  }

  function applyIncidentNginxConfig(incId) {
    var incDef = (DATA.incidents || []).filter(function (c) {
      return c.id === incId;
    })[0];
    var inc = state.incidentStates && state.incidentStates[incId];
    if (!incDef || !inc) return { ok: false, error: "ไม่พบข้อมูลเคส" };

    var parsed = parseIncidentNginxConfig(inc.configText);
    if (parsed.error) {
      inc.lastConfigErr = true;
      inc.lastConfigMsg = parsed.error;
      if (state.incidentProgress[incId]) {
        state.incidentProgress[incId].failCount = (state.incidentProgress[incId].failCount || 0) + 1;
      }
      SOUND.playQuizWrong();
      saveState();
      return { ok: false, error: parsed.error };
    }

    inc.lastConfigErr = false;
    if (parsed.routes) {
      inc.routes = parsed.routes;
    }
    if (incDef.id !== "inc-2") {
      inc.xffEnabled = !!parsed.xffEnabled;
    }
    if (parsed.hasGzip) {
      inc.gzipEnabled = !!parsed.gzipEnabled;
    }
    inc.lastConfigMsg = "Reload Nginx สำเร็จ: นำค่าคอนฟิกใหม่ไปใช้งานแล้ว";
    SOUND.playShieldFx ? SOUND.playBlock() : SOUND.playObjective();
    saveState();
    return { ok: true, msg: inc.lastConfigMsg };
  }

  function verifyIncidentRecovery(incDef, incState) {
    if (!incDef || !incState) return { ok: false, missing: ["ไม่พบข้อมูลคดี"] };
    var missing = [];
    if (incDef.id === "inc-1") {
      if (incState.dnsIp !== "203.0.113.10") missing.push("แก้ DNS A-Record กลับเป็น 203.0.113.10");
    } else if (incDef.id === "inc-2") {
      var r2 = incState.routes || {};
      if (r2.main && r2.main !== "main-web:3000") missing.push("แก้ server_name rank0tech.ac.th ให้ชี้ main-web:3000");
      if (r2.library !== "library-svc:4000") missing.push("แก้ server_name library.rank0tech.ac.th ให้ชี้ library-svc:4000");
      if (r2.register !== "register-svc:5000") missing.push("แก้ server_name sinfo.rank0tech.ac.th ให้ชี้ register-svc:5000");
    } else if (incDef.id === "inc-3") {
      if (!incState.rateLimitEnabled) missing.push("คงการเปิด Rate Limiting เพื่อป้องกันบอท");
      if (!incState.xffEnabled) missing.push("เพิ่ม X-Forwarded-For ใน nginx.conf เพื่อปลดแบน 429");
      if (!incState.gzipEnabled) missing.push("เปิด gzip on; ใน nginx.conf เพื่อบีบอัดข้อมูล");
    } else if (incDef.id === "inc-4") {
      if (incState.tlsExpired) missing.push("ต่ออายุใบรับรอง TLS ด้วยคำสั่ง certbot renew หรือปุ่มในแผงระบบ");
      if (!incState.wafEnabled) missing.push("เปิด WAF (Layer 7) เพื่อกันคำขอโจมตี api.rank0tech.ac.th");
      if (!incState.cacheEnabled) missing.push("เปิด Edge Caching เพื่อลด Cache MISS");
    } else if (incDef.id === "inc-5") {
      var upNodes = (incState.webNodes || []).filter(Boolean).length;
      if (!incState.failoverEnabled) missing.push("เปิด Proxy-2 + Keepalived VIP Failover เพื่อกำจัด SPOF");
      if (!incState.healthCheck) missing.push("เปิด Health Check เพื่อตัดโหนดที่ดับออกจากวงหมุน");
      if (!incState.cacheEnabled) missing.push("เปิด Edge Caching");
      if (!incState.rateLimitEnabled) missing.push("เปิด Rate Limiting ต้าน Bot Flood 12 req/s");
      if (upNodes < 2) missing.push("เปิดโหนดหลังบ้านไว้อย่างน้อย 2 เครื่อง");
    }
    return { ok: missing.length === 0, missing: missing };
  }

  function loadState() {
    var fallback = createInitialState();
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.schemaVersion !== DATA.schemaVersion || !parsed.stageProgress) {
        return fallback;
      }
      var merged = Object.assign({}, fallback, parsed);
      merged.stageData = Object.assign({}, fallback.stageData);
      var parsedSd = parsed.stageData || {};
      ["s0", "s1", "s2", "s3", "s4", "s5", "s6"].forEach(function (k) {
        merged.stageData[k] = Object.assign(createInitialStageDataFor(k), parsedSd[k] || {});
      });
      if (merged.stageData.s4.xffEnabled && !merged.stageData.s4.xffDraft) {
        merged.stageData.s4.xffDraft = "proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;";
      }
      if (merged.stageData.s1 && (!Array.isArray(merged.stageData.s1.dnsRecords) || merged.stageData.s1.dnsRecords.length === 0)) {
        merged.stageData.s1.dnsRecords = createDefaultDnsRecords(merged.stageData.s1.dnsIp || "203.0.113.10", true);
      }
      if (/location\s+\/library\s*\{/i.test(merged.stageData.s4.configText || "") && !/server_name\s+library\.rank0tech\.ac\.th/i.test(merged.stageData.s4.configText || "")) {
        var r4Mig = merged.stageData.s4.appliedRoutes || merged.stageData.s4.draftRoutes || {};
        merged.stageData.s4.configText = buildSubdomainNginxConf(r4Mig.library || "library-svc:4000", r4Mig.register || "register-svc:5000");
      }

      var baseIncProg = createInitialIncidentProgress();
      merged.incidentProgress = Object.assign({}, baseIncProg, parsed.incidentProgress || {});
      var baseIncStates = createInitialIncidentStates();
      var parsedIncStates = parsed.incidentStates || {};
      merged.incidentStates = {};
      (DATA.incidents || []).forEach(function (inc) {
        var defState = baseIncStates[inc.id];
        var savedInc = parsedIncStates[inc.id] || {};
        var mergedInc = Object.assign({}, defState, savedInc);
        if (savedInc.webNodes) mergedInc.webNodes = savedInc.webNodes.slice();
        if (savedInc.routes) mergedInc.routes = Object.assign({}, defState.routes, savedInc.routes);
        if (!Array.isArray(mergedInc.dnsRecords) || mergedInc.dnsRecords.length === 0) {
          mergedInc.dnsRecords = createDefaultDnsRecords(mergedInc.dnsIp || "203.0.113.10", inc.id !== "inc-4");
        }
        if (inc.id === "inc-2" && /location\s+\/library\s*\{/i.test(mergedInc.configText || "") && !/server_name\s+library\.rank0tech\.ac\.th/i.test(mergedInc.configText || "")) {
          mergedInc.configText = buildSubdomainNginxConf((mergedInc.routes && mergedInc.routes.library) || "main-web:3000", (mergedInc.routes && mergedInc.routes.register) || "offline-node:9999");
        }
        if (!Array.isArray(mergedInc.terminalLogs)) mergedInc.terminalLogs = defState.terminalLogs.slice();
        mergedInc.discovered = Object.assign({}, defState.discovered, savedInc.discovered || {});
        merged.incidentStates[inc.id] = mergedInc;
      });
      merged.sandbox = Object.assign({}, fallback.sandbox, parsed.sandbox || {});

      if (!merged.browserHost) merged.browserHost = "rank0tech.ac.th";
      if (merged.browserPath === "/library") {
        merged.browserHost = "library.rank0tech.ac.th";
        merged.browserPath = "/";
      } else if (merged.browserPath === "/register") {
        merged.browserHost = "sinfo.rank0tech.ac.th";
        merged.browserPath = "/";
      } else if (merged.browserPath === "/api") {
        merged.browserHost = "api.rank0tech.ac.th";
        merged.browserPath = "/";
      }
      if (!Array.isArray(merged.networkTrace)) merged.networkTrace = [];

      if (!parsed.preTestStatus) {
        var preDone = DATA.preTest.every(function (q) {
          return typeof (merged.preTestAnswers || {})[q.id] === "number";
        });
        var preAny = Object.keys(merged.preTestAnswers || {}).length > 0;
        var anyProg =
          (merged.unlockedCrashes || []).length > 0 ||
          (merged.currentStageIndex || 0) > 0 ||
          DATA.stages.some(function (st) {
            var p = merged.stageProgress && merged.stageProgress[st.id];
            if (!p) return false;
            if (p.status === "done" || p.status === "skipped") return true;
            return Object.keys(p.objectives || {}).some(function (k) {
              return !!p.objectives[k];
            });
          });
        merged.preTestStatus = preDone ? "done" : preAny ? "active" : anyProg ? "skipped" : "pending";
      }

      if (!parsed.capstoneStatus) {
        var capDone = DATA.capstone.every(function (c) {
          return typeof (merged.capstoneAnswers || {})[c.id] === "number";
        });
        merged.capstoneStatus = capDone ? "done" : "pending";
      }

      if (!parsed.summaryStep) {
        var postDone = DATA.postTest.every(function (q) {
          return typeof (merged.postTestAnswers || {})[q.id] === "number";
        });
        merged.summaryStep = !postDone
          ? "posttest"
          : merged.capstoneStatus === "pending"
            ? "capstone-prompt"
            : "report";
      }

      merged.lastRankIndex = getRankInfo(merged.xp || 0).index;

      return merged;
    } catch (e) {
      memoryFallback = true;
      return fallback;
    }
  }

  var state = loadState();

  function saveState() {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      memoryFallback = true;
    }
    var warnEl = document.getElementById("storage-warning");
    if (warnEl) {
      warnEl.hidden = !memoryFallback;
    }
  }

  function byId(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function hostOf(token) {
    return String(token || "")
      .replace(/^https?:\/\//i, "")
      .split(/[/?#:]/)[0]
      .toLowerCase();
  }

  // nslookup / dig รับเฉพาะชื่อโดเมน (hostname) ไม่รับ URL ที่มี http:// หรือ path
  function lookupArgError(verb, token) {
    if (verb !== "nslookup" && verb !== "dig") return "";
    var t = String(token || "");
    if (/^[a-z]+:\/\//i.test(t) || t.indexOf("/") !== -1) {
      return (
        verb +
        ": รูปแบบไม่ถูกต้อง " +
        verb +
        " รับเฉพาะชื่อโดเมน ไม่รับ URL ลองพิมพ์ " +
        verb +
        " " +
        hostOf(t) +
        " (ไม่ต้องมี http:// ข้างหน้า)"
      );
    }
    return "";
  }

  function pathOfUrl(token) {
    var noProto = String(token || "").replace(/^https?:\/\//i, "");
    var slashIdx = noProto.indexOf("/");
    if (slashIdx === -1) return "/";
    var rawPath = noProto.slice(slashIdx).split(/[?#]/)[0];
    return rawPath || "/";
  }

  // Strict Progression & Gating Functions
  function objectivesDone(stage) {
    var prog = state.stageProgress[stage.id];
    var done = (prog && prog.objectives) || {};
    return stage.objectives.every(function (o) {
      return !!done[o.id];
    });
  }

  function countObjectivesDone(stage) {
    var prog = state.stageProgress[stage.id];
    var done = (prog && prog.objectives) || {};
    var count = 0;
    stage.objectives.forEach(function (o) {
      if (done[o.id]) count += 1;
    });
    return count;
  }

  function isStageDoneOrSkipped(stageId) {
    var prog = state.stageProgress[stageId];
    return !!prog && (prog.status === "done" || prog.status === "skipped");
  }

  function canEnterQuiz(stage) {
    var prog = state.stageProgress[stage.id];
    if (!prog) return false;
    return prog.status === "skipped" || objectivesDone(stage);
  }

  function canOpenStage(idx) {
    for (var i = 0; i < idx; i++) {
      if (!isStageDoneOrSkipped(DATA.stages[i].id)) return false;
    }
    return true;
  }

  function allStagesDoneOrSkipped() {
    return DATA.stages.every(function (st) {
      return isStageDoneOrSkipped(st.id);
    });
  }

  function scrollToTop() {
    if (typeof global.scrollTo === "function") {
      global.scrollTo(0, 0);
    }
  }

  function getSubPageObjectives(stage, subId) {
    return (stage.objectives || []).filter(function (o) {
      return o.subPageId === subId;
    });
  }

  function subPageObjectivesDone(stage, sub) {
    if (!sub) return true;
    var objs = getSubPageObjectives(stage, sub.id);
    if (objs.length === 0) return true;
    var prog = state.stageProgress[stage.id];
    var done = (prog && prog.objectives) || {};
    return objs.every(function (o) {
      return !!done[o.id];
    });
  }

  function canEnterSubPage(stage, targetIdx) {
    if (!stage || !stage.subPages || targetIdx < 0 || targetIdx >= stage.subPages.length) return false;
    var sp = stage.subPages[targetIdx];
    if (sp.kind === "quiz" && !canEnterQuiz(stage)) return false;
    var prog = state.stageProgress[stage.id];
    if (prog && (prog.status === "skipped" || prog.status === "done")) return true;
    for (var i = 0; i < targetIdx; i++) {
      if (!subPageObjectivesDone(stage, stage.subPages[i])) return false;
    }
    return true;
  }

  function clampActiveSubPage(stage) {
    if (!stage || !stage.subPages || stage.subPages.length === 0) {
      state.activeSubPage = 0;
      return;
    }
    if (state.activeSubPage >= stage.subPages.length || state.activeSubPage < 0) {
      state.activeSubPage = 0;
    }
    if (canEnterSubPage(stage, state.activeSubPage)) return;
    var best = 0;
    for (var i = stage.subPages.length - 1; i >= 0; i--) {
      if (canEnterSubPage(stage, i)) {
        best = i;
        break;
      }
    }
    state.activeSubPage = best;
    saveState();
  }

  function resetStageState(stageId) {
    var key = stageDataKey(stageId);
    if (!key) return;
    state.stageData[key] = createInitialStageDataFor(key);
    delete dnsUiStateByPanel[stageId];
    var stage = DATA.stages.filter(function (st) {
      return st.id === stageId;
    })[0];
    if (stage && stage.quiz && Array.isArray(stage.quiz.questions)) {
      stage.quiz.questions.forEach(function (q) {
        delete pendingQuizChoices[q.id];
      });
    }
    delete pendingTerminalDrafts[stageId];
    state.browserHost = "rank0tech.ac.th";
    state.browserPath = "/";
    pushFeed("Lab Reset", "รีเซ็ตสถานะอุปกรณ์และการตั้งค่าของด่าน " + (stage ? stage.order : "") + " แล้ว", "accent");
    saveState();
  }

  function resetIncidentState(incId) {
    var incDef = (DATA.incidents || []).filter(function (c) {
      return c.id === incId;
    })[0];
    if (!incDef) return;
    state.incidentStates[incId] = createInitialIncidentState(incDef);
    delete dnsUiStateByPanel[incId];
    delete pendingTerminalDrafts[incId];
    state.browserHost = "rank0tech.ac.th";
    state.browserPath = "/";
    saveState();
  }

  function allStageQuizAnswered(stage) {
    var prog = state.stageProgress[stage.id];
    var answers = (prog && prog.quizAnswers) || {};
    return stage.quiz.questions.every(function (q) {
      return typeof answers[q.id] === "number";
    });
  }

  function getRankInfo(xpVal) {
    var ranks = (DATA.progression && DATA.progression.ranks) || [
      { minXp: 0, title: "Web Beginner", note: "เพิ่งเริ่มทำความรู้จักการเปิดเว็บและ DNS" }
    ];
    var idx = 0;
    for (var i = 0; i < ranks.length; i++) {
      if (xpVal >= ranks[i].minXp) idx = i;
    }
    var curr = ranks[idx];
    var next = ranks[idx + 1] || null;
    var pct = 100;
    if (next && next.minXp > curr.minXp) {
      pct = Math.max(0, Math.min(100, Math.round(((xpVal - curr.minXp) / (next.minXp - curr.minXp)) * 100)));
    }
    return {
      index: idx,
      level: idx + 1,
      totalLevels: ranks.length,
      title: curr.title,
      note: curr.note || "",
      xp: xpVal,
      nextMinXp: next ? next.minXp : curr.minXp,
      nextTitle: next ? next.title : "",
      remainingXp: next ? Math.max(0, next.minXp - xpVal) : 0,
      isMax: !next,
      pct: pct
    };
  }

  function renderXpHud() {
    var info = getRankInfo(state.xp || 0);
    var pillEl = byId("hud-xp-pill");
    var rankEl = byId("hud-rank-label");
    var valEl = byId("hud-xp-value");
    var fillEl = byId("hud-xp-fill");
    var popLevelEl = byId("hud-xp-pop-level");
    var popPctEl = byId("hud-xp-pop-pct");
    var popNoteEl = byId("hud-xp-pop-note");
    var popFillEl = byId("hud-xp-pop-fill");
    var popMetaEl = byId("hud-xp-pop-meta");
    var metaText = info.isMax
      ? info.xp + " XP · ถึงระดับสูงสุดแล้ว (เต็มระบบ 2,280 XP)"
      : info.xp + " / " + info.nextMinXp + " XP · อีก " + info.remainingXp + " XP เลื่อนเป็น " + info.nextTitle;

    if (rankEl) rankEl.textContent = info.title;
    if (valEl) valEl.textContent = info.xp + " XP";
    if (fillEl) fillEl.style.width = info.pct + "%";
    if (popLevelEl) popLevelEl.textContent = "Lv." + info.level + " / " + info.totalLevels + " · " + info.title;
    if (popPctEl) popPctEl.textContent = info.isMax ? "MAX" : info.pct + "%";
    if (popNoteEl) popNoteEl.textContent = info.note;
    if (popFillEl) popFillEl.style.width = info.pct + "%";
    if (popMetaEl) popMetaEl.textContent = metaText;
    if (pillEl) {
      pillEl.title = "Lv." + info.level + "/" + info.totalLevels + " " + info.title + " (" + metaText + ")";
    }
  }

  function renderSoundToggle() {
    var btn = byId("btn-sound");
    var lbl = byId("sound-btn-label");
    var on = state.soundEnabled !== false;
    SOUND.setEnabled(on);
    if (btn) btn.setAttribute("aria-pressed", String(on));
    if (lbl) lbl.textContent = on ? "เสียง: เปิด" : "เสียง: ปิด";
  }

  function renderLangToggle() {
    var lang = I18N.getLang();
    var thBtn = byId("btn-lang-th");
    var enBtn = byId("btn-lang-en");
    if (thBtn) {
      thBtn.classList.toggle("is-active", lang === "th");
      thBtn.setAttribute("aria-pressed", String(lang === "th"));
    }
    if (enBtn) {
      enBtn.classList.toggle("is-active", lang === "en");
      enBtn.setAttribute("aria-pressed", String(lang === "en"));
    }
  }

  function switchLanguage(nextLang) {
    var active = I18N.setLang(nextLang);
    state.lang = active;
    saveState();
    renderLangToggle();
    renderStepper();
    renderXpHud();
    renderSoundToggle();
    updateTopbarLogbookCount();

    var glDrawer = byId("glossary-drawer");
    if (glDrawer && !glDrawer.hidden) renderGlossary();
    var lbDrawer = byId("logbook-drawer");
    if (lbDrawer && !lbDrawer.hidden) renderLogbook();

    if (state.view === "landing") renderLanding();
    else if (state.view === "map") renderCampaignMap();
    else if (state.view === "pretest") renderPreTest();
    else if (state.view === "stage") renderStageShell();
    else if (state.view === "summary") renderSummary();
    else if (state.view === "sandbox") renderSandbox();
    else if (state.view === "incidents") renderIncidentsView();
    else if (state.view === "crisis") renderCrisisView();

    if (global.document && global.document.body) {
      I18N.applyDom(global.document.body);
    }
  }

  function showToast(title, detail, tone) {
    var wrap = byId("toast-container");
    if (!wrap) return;
    while (wrap.children.length >= 3) {
      wrap.removeChild(wrap.firstChild);
    }
    var card = document.createElement("div");
    card.className = "toast-card" + (tone ? " is-" + tone : "");
    card.innerHTML =
      '<div class="toast-title">' +
      escapeHtml(title) +
      "</div>" +
      (detail ? '<div class="toast-detail">' + escapeHtml(detail) + "</div>" : "");
    wrap.appendChild(card);
    global.setTimeout(function () {
      if (card.parentNode) card.parentNode.removeChild(card);
    }, 3600);
  }

  function getActiveSvgTargets(modeOverride) {
    var mode = modeOverride === true ? "sandbox" : modeOverride === false ? "stage" : state.view;
    if (mode === "sandbox") {
      return {
        frameId: "sandbox-svg-frame",
        svgId: "sandbox-topology-svg",
        floatId: "sandbox-fx-float-layer"
      };
    }
    if (mode === "incidents") {
      return {
        frameId: "inc-svg-frame",
        svgId: "incident-topology-svg",
        floatId: "inc-fx-float-layer"
      };
    }
    return {
      frameId: "stage-svg-frame",
      svgId: "topology-svg",
      floatId: "fx-float-layer"
    };
  }

  function spawnFloatFx(text, tone, modeOverride) {
    var targets = getActiveSvgTargets(modeOverride);
    var host = byId(targets.floatId);
    if (!host) return;
    while (host.children.length >= 4) {
      host.removeChild(host.firstChild);
    }
    var chip = document.createElement("div");
    chip.className = "fx-float-chip" + (tone ? " is-" + tone : "");
    chip.textContent = text;
    host.appendChild(chip);
    global.setTimeout(function () {
      if (chip.parentNode) chip.parentNode.removeChild(chip);
    }, 1150);
  }

  function triggerImpactFx(label, nodeId) {
    SOUND.playCrash();
    var targets = getActiveSvgTargets();
    var frame = byId(targets.frameId);
    var svgEl = byId(targets.svgId);
    if (frame && frame.classList) {
      frame.classList.remove("is-shaking");
      frame.classList.add("is-shaking");
      global.setTimeout(function () {
        if (frame.classList) frame.classList.remove("is-shaking");
      }, 360);
    }
    if (nodeId) TOPO.triggerNodeRipple(svgEl, nodeId, "error");
    if (label) spawnFloatFx(label, "err");
  }

  function triggerShieldFx(nodeId, label) {
    SOUND.playBlock();
    var targets = getActiveSvgTargets();
    var frame = byId(targets.frameId);
    var svgEl = byId(targets.svgId);
    if (frame && frame.classList) {
      frame.classList.remove("is-shield-pop");
      frame.classList.add("is-shield-pop");
      global.setTimeout(function () {
        if (frame.classList) frame.classList.remove("is-shield-pop");
      }, 420);
    }
    if (nodeId) TOPO.triggerNodeRipple(svgEl, nodeId, "ok");
    if (label) spawnFloatFx(label, "ok");
  }

  function awardXp(key, amount, floatLabel, tone) {
    if (!key || !amount) return false;
    state.awardedXpKeys = state.awardedXpKeys || {};
    if (state.awardedXpKeys[key]) return false;
    state.awardedXpKeys[key] = true;
    state.xp = (state.xp || 0) + amount;

    var info = getRankInfo(state.xp);
    if (info.index > (state.lastRankIndex || 0)) {
      state.lastRankIndex = info.index;
      SOUND.playBadge();
      showToast("เลื่อนระดับใหม่", "คุณได้เลื่อนระดับเป็น Lv." + info.level + " · " + info.title, "ok");
    }

    renderXpHud();
    spawnFloatFx(floatLabel || "+" + amount + " XP", tone || "accent");
    saveState();
    return true;
  }

  function markObjective(stageId, objId) {
    var prog = state.stageProgress[stageId];
    if (!prog) return false;
    if (prog.objectives[objId]) return false;
    prog.objectives[objId] = true;
    if (prog.status === "not_started") prog.status = "in_progress";
    var xpAmt = (DATA.progression && DATA.progression.xpRewards && DATA.progression.xpRewards.objective) || 30;
    SOUND.playObjective();
    awardXp("obj:" + objId, xpAmt, "+" + xpAmt + " XP · ภารกิจสำเร็จ", "ok");
    saveState();
    return true;
  }

  function incrementFail(stageId) {
    var prog = state.stageProgress[stageId];
    if (!prog) return;
    prog.failCount = (prog.failCount || 0) + 1;
    saveState();
  }

  function timeLabel() {
    var d = new Date();
    var hh = String(d.getHours()).padStart(2, "0");
    var mm = String(d.getMinutes()).padStart(2, "0");
    var ss = String(d.getSeconds()).padStart(2, "0");
    return hh + ":" + mm + ":" + ss;
  }

  function pushFeed(author, text, level) {
    var list = state.campusFeed || [];
    if (list.length > 0 && list[0].text === text && list[0].author === author) {
      return;
    }
    list.unshift({
      author: author,
      text: text,
      level: level || "info",
      ts: timeLabel()
    });
    if (list.length > 18) list.length = 18;
    state.campusFeed = list;
  }

  function pushNetworkTrace(res, badgeType) {
    if (!res) return;
    var list = state.networkTrace || [];
    var hostTarget = (res.host || "rank0tech.ac.th") + (res.path && res.path !== "/" ? res.path : "");
    list.unshift({
      ts: timeLabel(),
      target: hostTarget,
      statusCode: res.statusCode,
      statusText: res.statusLabel || String(res.statusCode || "ERR"),
      outcome: res.outcome || "ok",
      servedBy: res.servedBy || "-",
      tlsStatus: res.tlsStatus || "TLS 1.3",
      cacheStatus: res.cacheStatus || "NONE",
      encoding: res.encoding || "gzip",
      wafStatus: res.wafStatus || "PASS",
      xffStatus: res.xffStatus || "N/A",
      badgeType: badgeType || ""
    });
    if (list.length > 12) list.length = 12;
    state.networkTrace = list;
  }

  function pushPingTrace(host, resolvedIp, ok) {
    var list = state.networkTrace || [];
    list.unshift({
      ts: timeLabel(),
      target: "ICMP " + (host || "rank0tech.ac.th"),
      statusCode: ok ? 200 : 0,
      statusText: ok ? "ICMP Reply" : "ICMP Timeout",
      outcome: ok ? "ok" : "down",
      servedBy: ok ? resolvedIp + " · time=11.4 ms ttl=56" : resolvedIp + " · 100% packet loss",
      cacheStatus: "ICMP",
      encoding: "-",
      xffStatus: "-",
      badgeType: "ping"
    });
    if (list.length > 12) list.length = 12;
    state.networkTrace = list;
  }

  function pushDnsTrace(host, dnsIp) {
    var list = state.networkTrace || [];
    list.unshift({
      ts: timeLabel(),
      target: "DNS " + (host || "rank0tech.ac.th"),
      statusCode: 200,
      statusText: "A -> " + dnsIp,
      outcome: "ok",
      servedBy: "198.51.100.53",
      cacheStatus: "DNS",
      encoding: "-",
      xffStatus: "-",
      badgeType: "dns"
    });
    if (list.length > 12) list.length = 12;
    state.networkTrace = list;
  }

  function unlockCrash(crashId, customFeedMsg) {
    if (!crashId) return false;
    var isNew = state.unlockedCrashes.indexOf(crashId) === -1;
    if (isNew) {
      state.unlockedCrashes.push(crashId);
      var item = DATA.crashCatalog.filter(function (c) {
        return c.id === crashId;
      })[0];
      pushFeed(
        "Crash Logbook (" + state.unlockedCrashes.length + "/8)",
        customFeedMsg || (item ? "บันทึกอาการใหม่: " + item.title : crashId),
        "err"
      );
      var crashXp = (DATA.progression && DATA.progression.xpRewards && DATA.progression.xpRewards.crashUnlock) || 45;
      SOUND.playBadge();
      triggerImpactFx("+" + crashXp + " XP · บันทึกเว็บล่ม", null);
      awardXp("crash:" + crashId, crashXp, "+" + crashXp + " XP · บันทึกเว็บล่ม", "err");
      showToast("บันทึกเว็บล่มใหม่", item ? item.code + ": " + item.title : crashId, "err");
      saveState();
      updateTopbarLogbookCount();
    }
    return isNew;
  }

  function updateTopbarLogbookCount() {
    var el = byId("logbook-count");
    if (el) {
      el.textContent = state.unlockedCrashes.length + "/" + DATA.crashCatalog.length;
    }
    var telCrashes = byId("telemetry-crashes");
    if (telCrashes) {
      telCrashes.textContent = state.unlockedCrashes.length + "/" + DATA.crashCatalog.length;
    }
  }

  function getShuffledOrder(qId, length) {
    var existing = state.quizChoiceOrder[qId];
    if (Array.isArray(existing) && existing.length === length) {
      return existing;
    }
    var arr = [];
    for (var i = 0; i < length; i++) arr.push(i);
    for (var j = arr.length - 1; j > 0; j--) {
      var k = Math.floor(Math.random() * (j + 1));
      var tmp = arr[j];
      arr[j] = arr[k];
      arr[k] = tmp;
    }
    state.quizChoiceOrder[qId] = arr;
    saveState();
    return arr;
  }

  // Topology Model Builder per Stage & Sandbox
  function buildTopologyModelForCurrent() {
    if (state.view === "sandbox") {
      return buildSandboxTopologyModel();
    }
    if (state.view === "incidents") {
      return buildIncidentTopologyModel();
    }
    var stage = DATA.stages[state.currentStageIndex] || DATA.stages[0];
    var sd = state.stageData;

    if (stage.id === "stage-0") {
      return {
        idPrefix: "s0",
        nodes: [
          { id: "client", x: 108, y: 192, label: "เบราว์เซอร์", sub: "rank0tech.ac.th", status: "ok" },
          { id: "dns", x: 375, y: 80, label: "DNS Resolver", sub: "198.51.100.53", status: "dns" },
          { id: "server", x: 642, y: 192, label: "เซิร์ฟเวอร์เว็บ", sub: "203.0.113.10:443", status: "accent" }
        ],
        edges: [
          {
            from: "client",
            to: "dns",
            label: "ถาม IP",
            reverseLabel: "203.0.113.10",
            stepNum: 1,
            reverseStepNum: 2,
            labelDy: -18,
            reverseLabelDy: 20,
            status: "dns",
            reverseStatus: "dns",
            bidirectional: true
          },
          {
            from: "client",
            to: "server",
            label: "ขอหน้าเว็บ",
            reverseLabel: "200 OK",
            stepNum: 3,
            reverseStepNum: 4,
            labelDy: -18,
            reverseLabelDy: 20,
            status: "accent",
            reverseStatus: "ok",
            bidirectional: true
          }
        ]
      };
    }

    if (stage.id === "stage-1") {
      var dnsOk = sd.s1.dnsIp === "203.0.113.10";
      return {
        idPrefix: "s1",
        nodes: [
          { id: "client", x: 104, y: 192, label: "ผู้ใช้ (คุณ)", sub: "198.51.100.42", status: "ok" },
          {
            id: "dns",
            x: 362,
            y: 74,
            label: "DNS Resolver",
            sub: dnsOk ? "198.51.100.53 -> .10" : "198.51.100.53 -> .99",
            status: dnsOk ? "dns" : "error"
          },
          {
            id: "proxy-1",
            x: 646,
            y: 136,
            label: "Proxy-1 (หน้าด่าน)",
            sub: "203.0.113.10:443 (เปิด)",
            status: dnsOk ? "accent" : "idle"
          },
          {
            id: "broken-ip",
            x: 646,
            y: 274,
            label: "เครื่องที่ไม่ทำงาน",
            sub: dnsOk ? "203.0.113.99 (ยังไม่ชี้มา)" : "203.0.113.99 (Timeout)",
            status: dnsOk ? "idle" : "error"
          }
        ],
        edges: [
          {
            from: "client",
            to: "dns",
            label: "ถาม DNS",
            reverseLabel: sd.s1.dnsIp,
            stepNum: 1,
            reverseStepNum: 2,
            labelDy: -18,
            reverseLabelDy: 20,
            status: dnsOk ? "dns" : "error",
            reverseStatus: dnsOk ? "dns" : "error",
            bidirectional: true
          },
          dnsOk
            ? {
                from: "client",
                to: "proxy-1",
                label: "HTTPS GET /",
                reverseLabel: "200 OK",
                stepNum: 3,
                reverseStepNum: 4,
                labelDy: -18,
                reverseLabelDy: 20,
                status: "accent",
                reverseStatus: "ok",
                bidirectional: true
              }
            : {
                from: "client",
                to: "broken-ip",
                label: "Timeout -> .99",
                stepNum: 3,
                status: "error",
                dashed: true
              }
        ]
      };
    }

    if (stage.id === "stage-2") {
      var mUp = sd.s2.mainWebOnline !== false;
      var is404 = mUp && state.browserPath === "/secret-page";
      var isOld = state.browserPath === "/old-service";
      return {
        idPrefix: "s2",
        nodes: [
          { id: "client", x: 102, y: 180, label: "ผู้ใช้ (คุณ)", sub: "198.51.100.42", status: "ok" },
          { id: "proxy-1", x: 368, y: 180, label: "Proxy-1 (หน้าด่าน)", sub: "203.0.113.10:443", status: "accent" },
          {
            id: "main-web",
            x: 648,
            y: 96,
            label: "main-web",
            sub: !mUp ? "10.0.1.11:3000 (ดับ)" : is404 ? "10.0.1.11:3000 (404 พาธ)" : "10.0.1.11:3000 (เปิด)",
            status: mUp ? "ok" : "error"
          },
          {
            id: "offline-node",
            x: 648,
            y: 264,
            label: "old-service",
            sub: "10.0.1.99:9999 (ปิดพอร์ต)",
            status: isOld ? "error" : "idle"
          }
        ],
        edges: [
          {
            from: "client",
            to: "proxy-1",
            label: "HTTPS :443",
            reverseLabel: !mUp || isOld ? "502" : is404 ? "404" : "200 OK",
            stepNum: 1,
            reverseStepNum: 2,
            status: "accent",
            reverseStatus: !mUp || isOld ? "error" : is404 ? "warn" : "ok",
            bidirectional: true
          },
          {
            from: "proxy-1",
            to: "main-web",
            label: !mUp ? ":3000 (ปิด)" : is404 ? "/secret-page" : "/ -> :3000",
            reverseLabel: !mUp ? "" : is404 ? "404" : "200 OK",
            status: !mUp ? "error" : is404 ? "warn" : "ok",
            reverseStatus: is404 ? "warn" : "ok",
            dashed: !mUp,
            bidirectional: mUp
          },
          {
            from: "proxy-1",
            to: "offline-node",
            label: isOld ? "/old-service -> 502" : "/old-service (ปิด)",
            status: isOld ? "error" : "idle",
            dashed: true
          }
        ]
      };
    }

    if (stage.id === "stage-3") {
      var s3 = sd.s3;
      var hasRev = s3.serverSlot === "reverse";
      var nodes3 = [
        { id: "bot", x: 108, y: 76, label: "บอทโจมตี", sub: "198.51.100.99", status: "warn", compact: true },
        { id: "client", x: 108, y: 184, label: "ผู้ใช้ปกติ", sub: "198.51.100.42", status: "ok", compact: true },
        { id: "fwd", x: 108, y: 294, label: "Forward Proxy", sub: "ทางเลือกฝั่งผู้ใช้", status: "idle", compact: true }
      ];
      var edges3;
      if (hasRev) {
        nodes3.push({
          id: "proxy-1",
          x: 376,
          y: 180,
          label: "Proxy-1 (Reverse Proxy)",
          sub: "203.0.113.10:443",
          status: "accent"
        });
        nodes3.push({
          id: "main-web",
          x: 644,
          y: 180,
          label: "Uni Origin (main-web)",
          sub: "ใน: 10.0.1.11:3000",
          status: "ok"
        });
        edges3 = [
          { from: "bot", to: "proxy-1", label: "Bot Flood", reverseLabel: "429 บล็อก", status: "warn", reverseStatus: "error", bidirectional: true },
          { from: "client", to: "proxy-1", label: "HTTPS :443", reverseLabel: "200 OK", status: "accent", reverseStatus: "ok", bidirectional: true },
          { from: "client", to: "fwd", status: "idle", dashed: true },
          { from: "fwd", to: "proxy-1", status: "idle", dashed: true },
          { from: "proxy-1", to: "main-web", label: "ใน :3000", reverseLabel: "200 OK", status: "ok", reverseStatus: "ok", bidirectional: true }
        ];
      } else {
        nodes3.push({
          id: "main-web",
          x: 612,
          y: 180,
          label: "Uni Origin (main-web)",
          sub: s3.directAttackExposed ? "203.0.113.11:3000 (503 ล่ม)" : "203.0.113.11:3000 (เปิดโล่ง)",
          status: s3.directAttackExposed ? "error" : "ok"
        });
        edges3 = [
          {
            from: "bot",
            to: "main-web",
            label: s3.directAttackExposed ? "Direct Flood :3000" : "สแกนพอร์ต :3000",
            reverseLabel: s3.directAttackExposed ? "503 Overload" : "",
            stepNum: 1,
            reverseStepNum: s3.directAttackExposed ? 2 : undefined,
            status: s3.directAttackExposed ? "error" : "warn",
            reverseStatus: "error",
            dashed: !s3.directAttackExposed,
            bidirectional: !!s3.directAttackExposed
          },
          {
            from: "client",
            to: "main-web",
            label: "เข้าเว็บตรง :3000",
            reverseLabel: s3.directAttackExposed ? "503" : "200 OK",
            status: "warn",
            reverseStatus: s3.directAttackExposed ? "error" : "ok",
            bidirectional: true
          },
          { from: "client", to: "fwd", status: "idle", dashed: true },
          { from: "fwd", to: "main-web", label: "ทางเลือก: ผ่าน Forward", status: "idle", dashed: true }
        ];
      }
      return {
        idPrefix: "s3",
        zoneBox: hasRev
          ? { x: 518, y: 66, w: 230, h: 228, protected: true, label: "เครือข่ายภายใน (ซ่อน IP จริง)" }
          : { x: 470, y: 48, w: 274, h: 268, protected: false, label: "จำลองตัด Proxy-1 ออก: Public IP โล่ง" },
        nodes: nodes3,
        edges: edges3
      };
    }

    if (stage.id === "stage-4") {
      var s4 = sd.s4;
      var routes = s4.appliedRoutes || { library: "library-svc:4000", register: "register-svc:5000" };
      var selfBanned = s4.rateLimitEnabled && !s4.xffEnabled;
      var activeSub4 = stage.subPages[state.activeSubPage];
      var isXffView = activeSub4 ? (activeSub4.id === "xff" || (activeSub4.id !== "nginx" && selfBanned)) : selfBanned;

      if (isXffView) {
        return {
          idPrefix: "s4x",
          nodes: [
            { id: "client", x: 102, y: 114, label: "ผู้ใช้ปกติ", sub: "198.51.100.42", status: "ok" },
            { id: "bot", x: 102, y: 250, label: "บอทส่งถี่", sub: "198.51.100.99", status: selfBanned ? "warn" : "idle" },
            {
              id: "proxy-1",
              x: 372,
              y: 180,
              label: "Proxy-1 (Nginx)",
              sub: selfBanned ? "ใน 10.0.1.2 (ถูกแบน)" : "ใน 10.0.1.2 · XFF: OFF",
              status: selfBanned ? "warn" : "accent"
            },
            {
              id: "main-web",
              x: 644,
              y: 180,
              label: "main-web (หลังบ้าน)",
              sub: selfBanned ? "10.0.1.11:3000 · แบน .1.2" : "10.0.1.11:3000 · ปกติ",
              status: selfBanned ? "error" : "ok"
            }
          ],
          edges: [
            {
              from: "client",
              to: "proxy-1",
              label: "HTTPS :443",
              reverseLabel: selfBanned ? "429 Blocked" : "200 OK",
              stepNum: 1,
              reverseStepNum: selfBanned ? 4 : undefined,
              status: "accent",
              reverseStatus: selfBanned ? "error" : "ok",
              bidirectional: true
            },
            {
              from: "bot",
              to: "proxy-1",
              label: selfBanned ? "ยิงคำขอถี่" : "รอทดสอบ",
              reverseLabel: selfBanned ? "429" : "",
              status: selfBanned ? "warn" : "idle",
              reverseStatus: "error",
              dashed: !selfBanned,
              bidirectional: selfBanned
            },
            {
              from: "proxy-1",
              to: "main-web",
              label: "src: 10.0.1.2 (ไร้ XFF)",
              reverseLabel: selfBanned ? "429 แบน 10.0.1.2" : "200 OK",
              stepNum: 2,
              reverseStepNum: selfBanned ? 3 : undefined,
              status: "warn",
              reverseStatus: selfBanned ? "error" : "ok",
              bidirectional: true
            }
          ]
        };
      }

      function targetIdFor(svcStr) {
        var norm = normalizeKnownUpstream(svcStr);
        if (norm === "main-web:3000") return "main-web";
        if (norm === "library-svc:4000") return "library-svc";
        if (norm === "register-svc:5000") return "register-svc";
        return "offline-node";
      }

      var mainVal = routes.main || "main-web:3000";
      var libVal = routes.library || "library-svc:4000";
      var regVal = routes.register || "register-svc:5000";
      var mainNode = targetIdFor(mainVal);
      var libNode = targetIdFor(libVal);
      var regNode = targetIdFor(regVal);
      var brokenTargets = [mainVal, libVal, regVal].filter(function (v) {
        return !isLiveNginxUpstream(v);
      });
      var hasCustomBroken = brokenTargets.some(function (v) {
        return normalizeKnownUpstream(v) !== "offline-node:9999";
      });
      var offLabel = hasCustomBroken ? "ปลายทางไม่ตอบ (502)" : "offline-node";
      var offSub = hasCustomBroken ? shortBrokenTarget(brokenTargets[0]) + " (502)" : "10.0.1.99:9999 (ปิดพอร์ต)";
      var hasAnyBroken4 = brokenTargets.length > 0;

      return {
        idPrefix: "s4",
        nodes: [
          { id: "client", x: 92, y: 180, label: "ผู้ใช้ (คุณ)", sub: "198.51.100.42", status: "ok" },
          {
            id: "proxy-1",
            x: 348,
            y: 180,
            label: "Proxy-1 (Nginx)",
            sub: "นอก .10 · ใน 10.0.1.2",
            status: hasAnyBroken4 ? "warn" : "accent"
          },
          {
            id: "main-web",
            x: 644,
            y: 56,
            label: "main-web",
            sub: mainNode === "main-web" ? "10.0.1.11:3000" : "10.0.1.11:3000 (ไม่มีทราฟฟิก)",
            status: mainNode === "main-web" ? "ok" : "idle"
          },
          {
            id: "library-svc",
            x: 644,
            y: 138,
            label: "library-svc",
            sub: libNode === "library-svc" ? "10.0.1.12:4000" : "10.0.1.12:4000 (ไม่มีทราฟฟิก)",
            status: libNode === "library-svc" ? "ok" : "idle"
          },
          {
            id: "register-svc",
            x: 644,
            y: 222,
            label: "register-svc",
            sub: regNode === "register-svc" ? "10.0.1.13:5000" : "10.0.1.13:5000 (ไม่มีทราฟฟิก)",
            status: regNode === "register-svc" ? "ok" : "idle"
          },
          {
            id: "offline-node",
            x: 644,
            y: 306,
            label: offLabel,
            sub: offSub,
            status: hasAnyBroken4 ? "error" : "idle"
          }
        ],
        edges: [
          {
            from: "client",
            to: "proxy-1",
            label: "HTTPS :443",
            reverseLabel: "Reply",
            stepNum: 1,
            status: "accent",
            reverseStatus: "ok",
            bidirectional: true
          },
          {
            from: "proxy-1",
            to: mainNode,
            label: "@ (main)",
            status: mainNode === "main-web" ? "ok" : mainNode === "offline-node" ? "error" : "warn",
            dashed: mainNode === "offline-node",
            bidirectional: mainNode !== "offline-node"
          },
          {
            from: "proxy-1",
            to: libNode,
            label: "library.*",
            status: libNode === "library-svc" ? "ok" : libNode === "offline-node" ? "error" : "warn",
            dashed: libNode === "offline-node",
            bidirectional: libNode !== "offline-node"
          },
          {
            from: "proxy-1",
            to: regNode,
            label: "sinfo.*",
            status: regNode === "register-svc" ? "ok" : regNode === "offline-node" ? "error" : "warn",
            dashed: regNode === "offline-node",
            bidirectional: regNode !== "offline-node"
          }
        ]
      };
    }

    if (stage.id === "stage-5") {
      var s5 = sd.s5;
      var sim = BROWSER.evaluate(state);
      var loads = sim.loads || [0, 0, 0];
      var nodes5 = s5.webNodes || [true, true, true];
      var lbSub =
        "203.0.113.10:443 · " +
        (s5.lbMode === "round_robin" ? "Round Robin" + (s5.healthCheck ? " + HC" : "") : "Single -> web-1");

      function statusFor5(idx) {
        if (!nodes5[idx]) return "error";
        if (loads[idx] > 4) return "error";
        if (loads[idx] > 3) return "warn";
        return "ok";
      }

      function isActiveBackend5(idx) {
        if (!nodes5[idx]) return false;
        if (s5.lbMode === "single" && idx > 0) return false;
        return true;
      }

      return {
        idPrefix: "s5",
        nodes: [
          {
            id: "client",
            x: 98,
            y: 114,
            label: "ผู้ใช้ปกติ",
            sub: "6 req/s",
            status: "ok"
          },
          {
            id: "bot",
            x: 98,
            y: 250,
            label: "บอทยิงถล่ม",
            sub: s5.botFlood ? (s5.rateLimitEnabled ? "12 req/s (ถูกตัด)" : "12 req/s (กำลังยิง)") : "0 req/s (รอทดสอบ)",
            status: s5.botFlood ? "warn" : "idle"
          },
          {
            id: "proxy-1",
            x: 372,
            y: 180,
            label: "Proxy-1 (Reverse Proxy)",
            sub: lbSub,
            status: sim.statusCode === 200 ? "accent" : "warn",
            w: 214
          },
          {
            id: "web-1",
            x: 656,
            y: 74,
            label: "web-1 (" + (nodes5[0] ? loads[0] + "/4 req/s" : "ปิด") + ")",
            sub: "10.0.1.21:8080",
            status: statusFor5(0),
            bar: nodes5[0] ? Math.min(1, loads[0] / 4) : 0
          },
          {
            id: "web-2",
            x: 656,
            y: 180,
            label: "web-2 (" + (nodes5[1] ? loads[1] + "/4 req/s" : "ปิด") + ")",
            sub: "10.0.1.22:8080",
            status: statusFor5(1),
            bar: nodes5[1] ? Math.min(1, loads[1] / 4) : 0,
            clickable: stage.id === "stage-5" && stage.subPages[state.activeSubPage].id === "cascade"
          },
          {
            id: "web-3",
            x: 656,
            y: 286,
            label: "web-3 (" + (nodes5[2] ? loads[2] + "/4 req/s" : "ปิด") + ")",
            sub: "10.0.1.23:8080",
            status: statusFor5(2),
            bar: nodes5[2] ? Math.min(1, loads[2] / 4) : 0
          }
        ],
        edges: [
          {
            from: "client",
            to: "proxy-1",
            label: "6 req/s",
            reverseLabel: String(sim.statusCode || "ERR"),
            status: "accent",
            reverseStatus: sim.statusCode === 200 ? "ok" : "error",
            bidirectional: true
          },
          {
            from: "bot",
            to: "proxy-1",
            label: s5.botFlood ? (s5.rateLimitEnabled ? "12 req/s (ตัด)" : "12 req/s (Bot)") : "บอท (ปิด)",
            status: s5.botFlood ? "warn" : "idle",
            dashed: !s5.botFlood
          },
          { from: "proxy-1", to: "web-1", status: statusFor5(0), bidirectional: isActiveBackend5(0) && loads[0] <= 4 },
          {
            from: "proxy-1",
            to: "web-2",
            status: s5.lbMode === "single" ? "idle" : statusFor5(1),
            dashed: !nodes5[1] || s5.lbMode === "single",
            bidirectional: isActiveBackend5(1) && loads[1] <= 4
          },
          {
            from: "proxy-1",
            to: "web-3",
            status: s5.lbMode === "single" ? "idle" : statusFor5(2),
            dashed: !nodes5[2] || s5.lbMode === "single",
            bidirectional: isActiveBackend5(2) && loads[2] <= 4
          }
        ]
      };
    }

    // Stage 6
    var s6 = sd.s6;
    var p1Up = s6.proxy1Online !== false;
    var failoverOn = !!s6.failoverEnabled;
    var wNodes6 = s6.webNodes || [true, true, true];
    var vipOnProxy1 = p1Up;
    var activeProxyId = vipOnProxy1 ? "proxy-1" : failoverOn ? "proxy-2" : "proxy-1";
    var inactiveProxyId = activeProxyId === "proxy-1" ? "proxy-2" : "proxy-1";
    var vipAlive = vipOnProxy1 || failoverOn;

    var edges6 = [
      {
        from: "client",
        to: "dns",
        label: "DNS",
        reverseLabel: ".10",
        stepNum: 1,
        status: "dns",
        reverseStatus: "dns",
        bidirectional: true
      },
      {
        from: "client",
        to: "vip",
        label: "HTTPS",
        reverseLabel: vipAlive ? "200" : "Timeout",
        stepNum: 2,
        status: "accent",
        reverseStatus: vipAlive ? "ok" : "error",
        bidirectional: true
      },
      {
        from: "vip",
        to: "proxy-1",
        label: vipOnProxy1 ? "Active" : "ดับ",
        stepNum: 3,
        status: vipOnProxy1 ? "ok" : "error",
        dashed: !vipOnProxy1,
        bidirectional: vipOnProxy1
      },
      {
        from: "vip",
        to: "proxy-2",
        label: !failoverOn ? "ไม่มีตัวสำรอง" : vipOnProxy1 ? "Standby" : "Failover",
        status: !failoverOn ? "idle" : !vipOnProxy1 ? "accent" : "idle",
        dashed: !failoverOn || vipOnProxy1,
        bidirectional: failoverOn && !vipOnProxy1
      }
    ];
    ["web-1", "web-2", "web-3"].forEach(function (wid, idx) {
      var aliveBackend = vipAlive && !!wNodes6[idx];
      edges6.push({
        from: activeProxyId,
        to: wid,
        status: !aliveBackend ? "error" : "ok",
        dashed: !aliveBackend,
        bidirectional: aliveBackend
      });
      edges6.push({
        from: inactiveProxyId,
        to: wid,
        status: "idle",
        dashed: true
      });
    });

    var nodes6 = [
      { id: "dns", x: 78, y: 72, compact: true, label: "DNS Resolver", sub: "198.51.100.53", status: "dns" },
      { id: "client", x: 78, y: 224, compact: true, label: "ผู้ใช้ปกติ", sub: "198.51.100.42", status: "ok" },
      {
        id: "vip",
        x: 266,
        y: 224,
        compact: true,
        label: failoverOn ? "Keepalived VIP" : "Public IP (เดี่ยว)",
        sub: "203.0.113.10:443",
        status: !vipAlive ? "error" : "accent"
      },
      {
        id: "proxy-1",
        x: 474,
        y: 114,
        compact: true,
        label: p1Up ? "Proxy-1 (Active)" : "Proxy-1 (ดับ)",
        sub: "ใน: 10.0.1.2",
        status: p1Up ? "accent" : "error",
        clickable: true
      },
      {
        id: "proxy-2",
        x: 474,
        y: 276,
        compact: true,
        label: !failoverOn ? "Proxy-2 (ปิดไว้)" : vipOnProxy1 ? "Proxy-2 (Standby)" : "Proxy-2 (Active)",
        sub: "ใน: 10.0.1.3",
        status: !failoverOn ? "idle" : vipOnProxy1 ? "ok" : "accent"
      },
      {
        id: "web-1",
        x: 676,
        y: 72,
        compact: true,
        label: wNodes6[0] ? "web-1 (เปิด)" : "web-1 (ดับ)",
        sub: "10.0.1.21:8080",
        status: wNodes6[0] ? "ok" : "error",
        clickable: true
      },
      {
        id: "web-2",
        x: 676,
        y: 180,
        compact: true,
        label: wNodes6[1] ? "web-2 (เปิด)" : "web-2 (ดับ)",
        sub: "10.0.1.22:8080",
        status: wNodes6[1] ? "ok" : "error",
        clickable: true
      },
      {
        id: "web-3",
        x: 676,
        y: 286,
        compact: true,
        label: wNodes6[2] ? "web-3 (เปิด)" : "web-3 (ดับ)",
        sub: "10.0.1.23:8080",
        status: wNodes6[2] ? "ok" : "error",
        clickable: true
      }
    ];

    return {
      idPrefix: "s6",
      nodes: nodes6,
      edges: edges6
    };
  }

  function buildSandboxTopologyModel() {
    var sb = state.sandbox;
    var dnsOk = sb.dnsIp === "203.0.113.10";
    var p1 = sb.proxy1Online !== false;
    var p2Ready = !!sb.proxy2Online && !!sb.failoverEnabled;
    var activeProxy = p1 ? "proxy-1" : p2Ready ? "proxy-2" : "proxy-1";
    var sim = BROWSER.evaluate(state);
    var loads = sim.loads || [0, 0, 0];
    var wNodes = sb.webNodes || [true, true, true];

    function wStatus(i) {
      if (!wNodes[i]) return "error";
      if (loads[i] > 4) return "error";
      if (loads[i] > 3) return "warn";
      return "ok";
    }

    var edges = [
      {
        from: "client",
        to: "dns",
        label: "ถาม DNS",
        reverseLabel: sb.dnsIp,
        status: dnsOk ? "dns" : "error",
        reverseStatus: dnsOk ? "dns" : "error",
        bidirectional: true
      },
      {
        from: "client",
        to: "proxy-1",
        label: !dnsOk ? "Bad .99" : !p1 ? "Offline" : sb.botFlood ? "Bot+User" : "VIP .10",
        reverseLabel: dnsOk && p1 ? (sim.statusCode === 200 ? "200" : String(sim.statusCode || "ERR")) : "",
        status: !dnsOk ? "idle" : (!p1 || sim.statusCode === 429 ? "error" : sb.botFlood && !sb.rateLimitEnabled ? "warn" : "ok"),
        reverseStatus: sim.statusCode === 200 ? "ok" : "error",
        dashed: !dnsOk || !p1,
        bidirectional: dnsOk && p1
      },
      {
        from: "client",
        to: "proxy-2",
        label: !dnsOk ? (sb.failoverEnabled ? "VIP Sync" : "Off") : !p1 && p2Ready ? "Failover .10" : sb.failoverEnabled ? "VIP Sync" : "Off",
        status: !p1 && p2Ready && dnsOk ? "accent" : "idle",
        dashed: p1 || !p2Ready || !dnsOk,
        bidirectional: !p1 && p2Ready && dnsOk
      }
    ];
    ["web-1", "web-2", "web-3"].forEach(function (wid, idx) {
      var wAlive = !!wNodes[idx] && sim.statusCode !== 0 && !(sb.lbMode === "single" && idx > 0);
      edges.push({
        from: activeProxy,
        to: wid,
        status: sim.statusCode === 0 ? "error" : wStatus(idx),
        dashed: !wNodes[idx] || sim.statusCode === 0,
        bidirectional: wAlive && loads[idx] <= 4
      });
    });

    return {
      idPrefix: "sb",
      nodes: [
        {
          id: "client",
          x: 104,
          y: 96,
          label: sb.botFlood ? "ผู้ใช้ + บอท" : "ผู้ใช้",
          sub: (sb.botFlood ? sb.trafficRps + 12 : sb.trafficRps) + " req/s",
          status: sb.botFlood && !sb.rateLimitEnabled ? "error" : "ok"
        },
        {
          id: "dns",
          x: 104,
          y: 264,
          label: "DNS Resolver",
          sub: dnsOk ? "198.51.100.53 -> .10" : "198.51.100.53 -> .99",
          status: dnsOk ? "dns" : "error"
        },
        {
          id: "proxy-1",
          x: 382,
          y: 100,
          label: p1 ? "Proxy-1 (เปิด)" : "Proxy-1 (ดับ)",
          sub: sb.xffEnabled ? "XFF: ON" : "XFF: OFF",
          status: p1 ? (sim.statusCode === 429 ? "error" : "accent") : "error",
          clickable: true
        },
        {
          id: "proxy-2",
          x: 382,
          y: 260,
          label: p2Ready ? (p1 ? "Proxy-2 (สำรอง)" : "Proxy-2 (VIP)") : "Proxy-2 (ปิด)",
          sub: "10.0.1.3 Keepalived",
          status: !p2Ready ? "idle" : p1 ? "ok" : "accent"
        },
        {
          id: "web-1",
          x: 656,
          y: 74,
          label: wNodes[0] ? "web-1 (" + loads[0] + "/4)" : "web-1 (ดับ)",
          sub: "10.0.1.21:8080",
          status: wStatus(0),
          bar: wNodes[0] ? Math.min(1, loads[0] / 4) : 0,
          clickable: true
        },
        {
          id: "web-2",
          x: 656,
          y: 180,
          label: wNodes[1] ? "web-2 (" + loads[1] + "/4)" : "web-2 (ดับ)",
          sub: "10.0.1.22:8080",
          status: wStatus(1),
          bar: wNodes[1] ? Math.min(1, loads[1] / 4) : 0,
          clickable: true
        },
        {
          id: "web-3",
          x: 656,
          y: 286,
          label: wNodes[2] ? "web-3 (" + loads[2] + "/4)" : "web-3 (ดับ)",
          sub: "10.0.1.23:8080",
          status: wStatus(2),
          bar: wNodes[2] ? Math.min(1, loads[2] / 4) : 0,
          clickable: true
        }
      ],
      edges: edges
    };
  }

  function getActiveIncidentDef() {
    return (DATA.incidents || []).filter(function (c) {
      return c.id === state.activeIncidentId;
    })[0] || (DATA.incidents && DATA.incidents[0]) || null;
  }

  function buildIncidentTopologyModel() {
    var incDef = getActiveIncidentDef();
    var inc = incDef && state.incidentStates ? state.incidentStates[incDef.id] : null;
    if (!incDef || !inc) {
      return buildSandboxTopologyModel();
    }
    var disc = inc.discovered || {};

    if (incDef.layout === "routing") {
      var revealed = !!(disc.http || disc.logs || inc.lastConfigMsg);
      var routes = inc.routes || { main: "main-web:3000", library: "library-svc:4000", register: "register-svc:5000" };
      function targetIdInc(svcStr) {
        var norm = normalizeKnownUpstream(svcStr);
        if (norm === "main-web:3000") return "main-web";
        if (norm === "library-svc:4000") return "library-svc";
        if (norm === "register-svc:5000") return "register-svc";
        return "offline-node";
      }
      var incMainVal = routes.main || "main-web:3000";
      var incLibVal = routes.library || "library-svc:4000";
      var incRegVal = routes.register || "register-svc:5000";
      var mainNodeInc = targetIdInc(incMainVal);
      var libNode = targetIdInc(incLibVal);
      var regNode = targetIdInc(incRegVal);
      var incBroken = [incMainVal, incLibVal, incRegVal].filter(function (v) {
        return !isLiveNginxUpstream(v);
      });
      var incCustomBroken = incBroken.some(function (v) {
        return normalizeKnownUpstream(v) !== "offline-node:9999";
      });
      var incOffLabel = incCustomBroken ? "ปลายทางไม่ตอบ (502)" : "offline-node";
      var incOffSub = incCustomBroken ? shortBrokenTarget(incBroken[0]) + " (502)" : "10.0.1.99:9999 (ปิด)";
      var hasIncBroken = incBroken.length > 0;
      return {
        idPrefix: "inc",
        nodes: [
          { id: "client", x: 92, y: 180, label: "ผู้ใช้", sub: "198.51.100.42", status: "ok" },
          {
            id: "proxy-1",
            x: 348,
            y: 180,
            label: "Nginx Virtual Host",
            sub: revealed ? "203.0.113.10 · server_name" : "ตรวจ Virtual Host",
            status: revealed && (mainNodeInc !== "main-web" || libNode !== "library-svc" || regNode !== "register-svc") ? "warn" : "accent"
          },
          {
            id: "main-web",
            x: 644,
            y: 56,
            label: "main-web",
            sub: "10.0.1.11:3000",
            status: revealed ? (mainNodeInc === "main-web" ? "ok" : "warn") : "ok"
          },
          {
            id: "library-svc",
            x: 644,
            y: 138,
            label: "library-svc",
            sub: "10.0.1.12:4000",
            status: revealed ? (libNode === "library-svc" ? "ok" : "warn") : "accent"
          },
          {
            id: "register-svc",
            x: 644,
            y: 222,
            label: "register-svc",
            sub: "10.0.1.13:5000",
            status: revealed ? (regNode === "register-svc" ? "ok" : "warn") : "accent"
          },
          {
            id: "offline-node",
            x: 644,
            y: 306,
            label: incOffLabel,
            sub: incOffSub,
            status: revealed && hasIncBroken ? "error" : "idle"
          }
        ],
        edges: [
          { from: "client", to: "proxy-1", label: "HTTPS", reverseLabel: "Reply", stepNum: 1, status: "accent", reverseStatus: "ok", bidirectional: true },
          {
            from: "proxy-1",
            to: mainNodeInc,
            label: "@ (main)",
            status: revealed ? (mainNodeInc === "main-web" ? "ok" : mainNodeInc === "offline-node" ? "error" : "warn") : "ok",
            dashed: mainNodeInc === "offline-node",
            bidirectional: mainNodeInc !== "offline-node"
          },
          {
            from: "proxy-1",
            to: libNode,
            label: "library.*",
            status: revealed ? (libNode === "library-svc" ? "ok" : libNode === "offline-node" ? "error" : "warn") : "accent",
            dashed: libNode === "offline-node",
            bidirectional: libNode !== "offline-node"
          },
          {
            from: "proxy-1",
            to: regNode,
            label: "sinfo.*",
            status: revealed ? (regNode === "register-svc" ? "ok" : regNode === "offline-node" ? "error" : "warn") : "accent",
            dashed: regNode === "offline-node",
            bidirectional: regNode !== "offline-node"
          }
        ]
      };
    }

    var dnsOk = inc.dnsIp === "203.0.113.10";
    var dnsKnown = dnsOk || !!disc.dns;
    var p1 = inc.proxy1Online !== false;
    var fo = !!inc.failoverEnabled;
    var p1Known = p1 || !!disc.service || !!disc.http || !!disc.logs;
    var activeProxy = p1 ? "proxy-1" : fo ? "proxy-2" : "proxy-1";
    var sim = BROWSER.evaluate(state);
    var loads = sim.loads || [0, 0, 0];
    var wNodes = inc.webNodes || [true, true, true];

    function wIncStatus(i) {
      if (!wNodes[i]) return disc.logs || disc.service || disc.http ? "error" : "warn";
      if (loads[i] > 4) return "error";
      if (loads[i] > 3) return "warn";
      return "ok";
    }

    var p1Sub = "Edge Proxy";
    if (disc.headers || disc.logs) {
      if (inc.tlsExpired) p1Sub = "TLS Expired";
      else if (!inc.wafEnabled) p1Sub = "WAF: OFF";
      else if (!inc.xffEnabled) p1Sub = "XFF: OFF";
      else if (inc.gzipEnabled === false) p1Sub = "Gzip: OFF";
      else p1Sub = "Edge Shield";
    }

    var edges = [
      {
        from: "client",
        to: "dns",
        label: "ถาม DNS",
        reverseLabel: dnsKnown ? inc.dnsIp : "",
        status: !dnsKnown ? "warn" : dnsOk ? "dns" : "error",
        reverseStatus: dnsOk ? "dns" : "error",
        bidirectional: true
      },
      {
        from: "client",
        to: "proxy-1",
        label: !dnsKnown ? "DNS Check" : !dnsOk ? "Bad .99" : !p1 ? "Offline" : inc.tlsExpired ? "TLS Exp" : inc.botFlood && !inc.rateLimitEnabled ? "Bot+User" : "VIP .10",
        reverseLabel: dnsOk && p1 && !inc.tlsExpired && !(inc.rateLimitEnabled && !inc.xffEnabled) ? "200" : "",
        status: !dnsKnown ? "warn" : !dnsOk ? "idle" : (!p1 || inc.tlsExpired || (inc.rateLimitEnabled && !inc.xffEnabled) ? "error" : inc.botFlood && !inc.rateLimitEnabled ? "warn" : "ok"),
        dashed: !dnsKnown || !dnsOk || !p1,
        bidirectional: dnsOk && p1 && !inc.tlsExpired
      },
      {
        from: "client",
        to: "proxy-2",
        label: !dnsKnown || !dnsOk ? (fo ? "VIP Sync" : "Off") : !p1 && fo ? (inc.tlsExpired ? "TLS Exp" : "Failover .10") : fo ? "VIP Sync" : "Off",
        status: !dnsKnown || !dnsOk || p1 || !fo ? "idle" : (inc.tlsExpired ? "error" : "accent"),
        dashed: !dnsKnown || !dnsOk || p1 || !fo,
        bidirectional: dnsOk && !p1 && fo && !inc.tlsExpired
      }
    ];
    ["web-1", "web-2", "web-3"].forEach(function (wid, idx) {
      var wUpOk = !!wNodes[idx] && sim.statusCode !== 0 && !inc.tlsExpired && loads[idx] <= 4;
      edges.push({
        from: activeProxy,
        to: wid,
        status: inc.tlsExpired ? "idle" : (sim.statusCode === 0 ? "error" : wIncStatus(idx)),
        dashed: !wNodes[idx] || sim.statusCode === 0 || !!inc.tlsExpired,
        bidirectional: wUpOk
      });
    });

    return {
      idPrefix: "inc",
      nodes: [
        {
          id: "client",
          x: 104,
          y: 96,
          label: inc.botFlood ? "ผู้ใช้ + บอท" : "ผู้ใช้",
          sub: (inc.botFlood && !inc.rateLimitEnabled ? 18 : 6) + " req/s",
          status: inc.botFlood && !inc.rateLimitEnabled ? "error" : "ok"
        },
        {
          id: "dns",
          x: 104,
          y: 264,
          label: "DNS Resolver",
          sub: dnsKnown ? (dnsOk ? "198.51.100.53 -> .10" : "198.51.100.53 -> .99") : "198.51.100.53 (ตรวจ)",
          status: !dnsKnown ? "warn" : dnsOk ? "dns" : "error"
        },
        {
          id: "proxy-1",
          x: 382,
          y: 100,
          label: p1 ? "Proxy-1 (เปิด)" : p1Known ? "Proxy-1 (ดับ)" : "Proxy-1 (?)",
          sub: p1Sub,
          status: p1 ? (sim.statusCode === 429 || inc.tlsExpired ? "error" : "accent") : "error",
          clickable: true
        },
        {
          id: "proxy-2",
          x: 382,
          y: 260,
          label: fo ? (p1 ? "Proxy-2 (สำรอง)" : "Proxy-2 (VIP)") : "Proxy-2 (ปิด)",
          sub: "10.0.1.3 Keepalived",
          status: !fo ? "idle" : p1 ? "ok" : "accent"
        },
        {
          id: "web-1",
          x: 656,
          y: 74,
          label: wNodes[0] ? "web-1 (" + loads[0] + "/4)" : "web-1 (ดับ)",
          sub: "10.0.1.21:8080",
          status: wIncStatus(0),
          bar: wNodes[0] ? Math.min(1, loads[0] / 4) : 0,
          clickable: true
        },
        {
          id: "web-2",
          x: 656,
          y: 180,
          label: wNodes[1] ? "web-2 (" + loads[1] + "/4)" : "web-2 (ดับ)",
          sub: "10.0.1.22:8080",
          status: wIncStatus(1),
          bar: wNodes[1] ? Math.min(1, loads[1] / 4) : 0,
          clickable: true
        },
        {
          id: "web-3",
          x: 656,
          y: 286,
          label: wNodes[2] ? "web-3 (" + loads[2] + "/4)" : "web-3 (ดับ)",
          sub: "10.0.1.23:8080",
          status: wIncStatus(2),
          bar: wNodes[2] ? Math.min(1, loads[2] / 4) : 0,
          clickable: true
        }
      ],
      edges: edges
    };
  }

  // Monitor + Telemetry Rendering
  function renderMonitorAndTelemetry(evalRes) {
    var res = evalRes || BROWSER.evaluate(state);
    var isSandbox = state.view === "sandbox";
    var isInc = state.view === "incidents";

    var uptimeEl = byId(isSandbox ? "sandbox-telemetry-uptime" : isInc ? "inc-telemetry-uptime" : "telemetry-uptime");
    var affEl = byId(isSandbox ? "sandbox-telemetry-affected" : isInc ? "inc-telemetry-affected" : "telemetry-affected");
    var svcBar = byId(isSandbox ? "sandbox-service-bar" : isInc ? "inc-service-bar" : "service-status-bar");
    var browserMount = byId(isSandbox ? "sandbox-browser-mount" : isInc ? "inc-browser-mount" : "mini-browser-mount");
    var traceMount = !isSandbox ? byId(isInc ? "inc-trace-mount" : "network-trace-mount") : null;
    var feedMount = byId(isSandbox ? "sandbox-feed-mount" : isInc ? null : "campus-feed-mount");
    var currStage = DATA.stages[state.currentStageIndex] || DATA.stages[0];
    var isStage0 = state.view === "stage" && currStage && currStage.order === 0;

    if (isInc) {
      var solvedEl = byId("inc-telemetry-solved");
      if (solvedEl) {
        var solvedCount = (DATA.incidents || []).filter(function (c) {
          return state.incidentProgress && state.incidentProgress[c.id] && state.incidentProgress[c.id].status === "solved";
        }).length;
        solvedEl.textContent = solvedCount + "/" + (DATA.incidents ? DATA.incidents.length : 5);
      }
    }

    if (uptimeEl) {
      uptimeEl.textContent = res.uptimePct + "%";
      uptimeEl.className =
        "telemetry-val tabular " + (res.uptimePct >= 99 ? "is-ok" : res.uptimePct >= 50 ? "is-warn" : "is-err");
    }
    if (affEl) {
      affEl.textContent = res.affectedStudents.toLocaleString() + " คน";
      affEl.className =
        "telemetry-val tabular " + (res.affectedStudents === 0 ? "is-ok" : res.affectedStudents < 6000 ? "is-warn" : "is-err");
    }

    if (svcBar) {
      var dnsFailed = res.statusCode === 0 && res.failReason.indexOf("DNS") !== -1;
      var chips = isStage0
        ? [
            { name: dnsFailed ? "DNS ผิด" : "DNS ปกติ", cls: dnsFailed ? "is-err" : "is-ok" },
            {
              name: res.statusCode === 200 ? "เว็บตอบ 200" : "เว็บตอบ " + (res.statusCode || "ERR"),
              cls: res.statusCode === 200 ? "is-ok" : res.statusCode === 404 ? "is-warn" : "is-err"
            }
          ]
        : [
            { name: dnsFailed ? "DNS ผิด" : "DNS ปกติ", cls: dnsFailed ? "is-err" : "is-ok" },
            {
              name: res.outcome === "tls_expired" ? "TLS:ERR" : "HTTP:" + (res.statusCode || "ERR"),
              cls: res.statusCode === 200 ? "is-ok" : res.statusCode === 404 ? "is-warn" : "is-err"
            },
            { name: "Cache:" + res.cacheStatus, cls: res.cacheStatus === "HIT" ? "is-ok" : "is-warn" }
          ];
      svcBar.innerHTML = chips
        .map(function (c) {
          return '<span class="svc-chip ' + c.cls + '"><span class="svc-dot"></span>' + escapeHtml(c.name) + "</span>";
        })
        .join("");
    }

    var expandBtn = byId("btn-browser-expand");
    if (expandBtn) {
      var exp = !!state.browserExpanded;
      expandBtn.textContent = exp ? "ย่อเว็บ" : "ขยายเว็บ";
      expandBtn.setAttribute("aria-expanded", String(exp));
    }
    var incExpandBtn = byId("btn-inc-browser-expand");
    if (incExpandBtn) {
      var incExp = !!state.browserExpanded;
      incExpandBtn.textContent = incExp ? "ย่อเว็บ" : "ขยายเว็บ";
      incExpandBtn.setAttribute("aria-expanded", String(incExp));
    }
    if (isInc) {
      renderIncMonitorTabs();
    }
    syncShellWorkspaceClasses();

    if (browserMount) {
      BROWSER.render(browserMount, state, res, {
        onNavigate: function (navTarget) {
          if (typeof navTarget === "string") {
            state.browserPath = navTarget;
          } else if (navTarget) {
            state.browserHost = navTarget.host || "rank0tech.ac.th";
            state.browserPath = navTarget.path || "/";
          }
          var freshNav = BROWSER.evaluate(state);
          pushNetworkTrace(freshNav, "nav");
          if (isInc && state.activeIncidentId && state.incidentStates[state.activeIncidentId]) {
            state.incidentStates[state.activeIncidentId].discovered.http = true;
            renderIncidentWorkspace();
          }
          saveState();
          refreshVisualMonitors();
        },
        onToggleExpand: function () {
          SOUND.playClick();
          state.browserExpanded = !state.browserExpanded;
          saveState();
          refreshVisualMonitors();
        },
        onRefresh: function (path) {
          var fresh = BROWSER.evaluate(state);
          pushNetworkTrace(fresh, "refresh");
          pushFeed("Browser Check", fresh.logLine, fresh.statusCode === 200 ? "ok" : "err");
          if (state.view === "stage") {
            handleStageBrowserRefresh(path, fresh);
          } else if (isInc && state.activeIncidentId && state.incidentStates[state.activeIncidentId]) {
            state.incidentStates[state.activeIncidentId].discovered.http = true;
            renderIncidentWorkspace();
          }
          saveState();
          refreshVisualMonitors();
        }
      });
    }

    if (traceMount && typeof BROWSER.renderTrace === "function") {
      var rowsToShow = state.networkTrace || [];
      if (isInc && res) {
        var incSnap = {
          ts: timeLabel(),
          target: (res.host || "rank0tech.ac.th") + (res.path && res.path !== "/" ? res.path : ""),
          statusCode: res.statusCode,
          statusText: res.statusLabel || String(res.statusCode || "ERR"),
          outcome: res.outcome || "ok",
          servedBy: res.servedBy || "-",
          tlsStatus: res.tlsStatus || "TLS 1.3",
          cacheStatus: res.cacheStatus || "NONE",
          encoding: res.encoding || "gzip",
          wafStatus: res.wafStatus || "PASS",
          xffStatus: res.xffStatus || "N/A",
          badgeType: "live"
        };
        rowsToShow = [incSnap].concat(rowsToShow.slice(0, 9));
      }
      BROWSER.renderTrace(traceMount, rowsToShow);
    }

    if (feedMount) {
      feedMount.innerHTML =
        '<div class="feed-list">' +
        (state.campusFeed || [])
          .map(function (item) {
            var cls = item.level === "err" ? "is-err" : item.level === "ok" ? "is-ok" : item.level === "warn" ? "is-warn" : "";
            return (
              '<div class="feed-item ' + cls + '">' +
              '<div class="feed-meta"><span class="feed-author">' +
              escapeHtml(item.author) +
              "</span><span>" +
              escapeHtml(item.ts) +
              "</span></div>" +
              "<div>" +
              escapeHtml(item.text) +
              "</div></div>"
            );
          })
          .join("") +
        "</div>";
    }
    renderXrayAndMetricsForCurrent(res, false);
    updateTopbarLogbookCount();
  }

  function handleStageBrowserRefresh(path, res) {
    var stage = DATA.stages[state.currentStageIndex];
    if (!stage) return;
    if (stage.id === "stage-1" && res.statusCode === 0) {
      unlockCrash("crash-dns", "ผู้ใช้เปิด rank0tech.ac.th ไม่ขึ้นเพราะ DNS ชี้ไป 203.0.113.99");
      if (markObjective("stage-1", "obj-1-crash")) {
        renderStagePage();
      }
    }
    if (stage.id === "stage-2") {
      if (path === "/old-service") {
        unlockCrash("crash-http", "เปิดเส้นทาง /old-service ที่พอร์ตปิดแล้วเจอ 502 Bad Gateway");
        if (markObjective("stage-2", "obj-2-old")) renderStagePage();
      } else if (res.statusCode === 502 && !state.stageData.s2.mainWebOnline) {
        unlockCrash("crash-http", "ปิดพอร์ต main-web:3000 แล้วเกิด 502 Bad Gateway");
        if (markObjective("stage-2", "obj-2-crash")) renderStagePage();
      } else if (res.statusCode === 404 && path === "/secret-page") {
        if (markObjective("stage-2", "obj-2-404")) renderStagePage();
      }
    }
  }

  function buildAmbientFlowForCurrent(evalRes) {
    var sd = state.stageData;
    if (state.view === "sandbox") {
      var sb = state.sandbox;
      var dnsOk = sb.dnsIp === "203.0.113.10";
      if (!dnsOk) {
        return [{ path: ["client", "dns"], color: "error", rateMs: 900, bounceAtEnd: true }];
      }
      var p1 = sb.proxy1Online !== false;
      var p2Ready = !!sb.proxy2Online && !!sb.failoverEnabled;
      var activeProxy = p1 ? "proxy-1" : p2Ready ? "proxy-2" : "proxy-1";
      var sbStreams = [{ path: ["client", "dns"], color: "accent", rateMs: 2500 }];
      if (!p1 && !p2Ready) {
        sbStreams.push({ path: ["client", "proxy-1"], color: "error", rateMs: 740, bounceAtEnd: true });
        return sbStreams;
      }
      if (sb.rateLimitEnabled && !sb.xffEnabled) {
        sbStreams.push({ path: ["client", activeProxy], color: "error", rateMs: 700, bounceAtEnd: true });
        return sbStreams;
      }
      var wNodes = sb.webNodes || [true, true, true];
      var rate = Math.max(460, Math.round(2800 / Math.max(2, sb.trafficRps || 5)));
      if (sb.lbMode === "single") {
        sbStreams.push({
          path: ["client", activeProxy, "web-1"],
          color: evalRes && evalRes.statusCode === 503 ? "warn" : "ok",
          rateMs: Math.max(380, Math.round(rate * 0.7)),
          bounceAtEnd: evalRes && evalRes.statusCode !== 200
        });
      } else {
        var pool = sb.healthCheck
          ? [0, 1, 2].filter(function (i) { return wNodes[i]; })
          : [0, 1, 2];
        pool.forEach(function (idx, k) {
          var dead = !wNodes[idx];
          sbStreams.push({
            path: ["client", activeProxy, "web-" + (idx + 1)],
            color: dead ? "error" : "ok",
            rateMs: rate + k * 140,
            bounceAtEnd: dead
          });
        });
      }
      if (sb.botFlood) {
        if (sb.rateLimitEnabled) {
          sbStreams.push({ path: ["client", activeProxy], color: "error", rateMs: 420, speedMs: 240, bounceAtEnd: true });
        } else {
          sbStreams.push({ path: ["client", activeProxy, "web-1"], color: "error", rateMs: 420, speedMs: 240, bounceAtEnd: true });
          sbStreams.push({ path: ["client", activeProxy, "web-2"], color: "error", rateMs: 480, speedMs: 240, bounceAtEnd: true });
        }
      }
      return sbStreams;
    }

    if (state.view === "incidents") {
      var incDef = getActiveIncidentDef();
      var inc = incDef && state.incidentStates ? state.incidentStates[incDef.id] : null;
      if (!incDef || !inc) return [{ path: ["client", "dns"], color: "accent", rateMs: 2200 }, { path: ["client", "proxy-1"], color: "ok", rateMs: 900 }];
      if (incDef.layout === "routing") {
        var rInc = inc.routes || { main: "main-web:3000", library: "library-svc:4000", register: "register-svc:5000" };
        var toIdInc = function (v) {
          var nv = normalizeKnownUpstream(v);
          return nv === "main-web:3000" ? "main-web" : nv === "library-svc:4000" ? "library-svc" : nv === "register-svc:5000" ? "register-svc" : "offline-node";
        };
        var mDest = toIdInc(rInc.main || "main-web:3000");
        var lDest = toIdInc(rInc.library);
        var gDest = toIdInc(rInc.register);
        return [
          { path: ["client", "proxy-1", mDest], color: mDest === "main-web" ? "ok" : mDest === "offline-node" ? "error" : "warn", rateMs: 1100, bounceAtEnd: mDest === "offline-node" },
          { path: ["client", "proxy-1", lDest], color: lDest === "library-svc" ? "ok" : lDest === "offline-node" ? "error" : "warn", rateMs: 1320, bounceAtEnd: lDest === "offline-node" },
          { path: ["client", "proxy-1", gDest], color: gDest === "register-svc" ? "ok" : gDest === "offline-node" ? "error" : "warn", rateMs: 1180, bounceAtEnd: gDest === "offline-node" }
        ];
      }
      if (inc.dnsIp !== "203.0.113.10") {
        return [{ path: ["client", "dns"], color: "error", rateMs: 900, bounceAtEnd: true }];
      }
      var ip1 = inc.proxy1Online !== false;
      var ifo = !!inc.failoverEnabled;
      var iActiveProxy = ip1 ? "proxy-1" : ifo ? "proxy-2" : "proxy-1";
      var iStreams = [{ path: ["client", "dns"], color: "accent", rateMs: 2500 }];
      if (!ip1 && !ifo) {
        iStreams.push({ path: ["client", "proxy-1"], color: "error", rateMs: 720, bounceAtEnd: true });
        return iStreams;
      }
      if (inc.tlsExpired || (inc.rateLimitEnabled && !inc.xffEnabled)) {
        iStreams.push({ path: ["client", iActiveProxy], color: "error", rateMs: 680, bounceAtEnd: true });
        return iStreams;
      }
      var iwNodes = inc.webNodes || [true, true, true];
      var iPool = inc.healthCheck ? [0, 1, 2].filter(function (i) { return iwNodes[i]; }) : [0, 1, 2];
      iPool.forEach(function (idx, k) {
        var dead = !iwNodes[idx];
        iStreams.push({
          path: ["client", iActiveProxy, "web-" + (idx + 1)],
          color: dead ? "error" : "ok",
          rateMs: 760 + k * 140,
          bounceAtEnd: dead
        });
      });
      if (inc.botFlood) {
        if (inc.rateLimitEnabled) {
          iStreams.push({ path: ["client", iActiveProxy], color: "error", rateMs: 420, speedMs: 240, bounceAtEnd: true });
        } else {
          iStreams.push({ path: ["client", iActiveProxy, "web-1"], color: "error", rateMs: 420, speedMs: 240, bounceAtEnd: true });
          iStreams.push({ path: ["client", iActiveProxy, "web-3"], color: "error", rateMs: 490, speedMs: 240, bounceAtEnd: true });
        }
      }
      return iStreams;
    }

    var stage = DATA.stages[state.currentStageIndex] || DATA.stages[0];
    if (stage.id === "stage-0") {
      return [
        { path: ["client", "dns"], color: "accent", rateMs: 2600 },
        { path: ["client", "server"], color: "ok", rateMs: 1400 }
      ];
    }
    if (stage.id === "stage-1") {
      var s1Ok = sd.s1.dnsIp === "203.0.113.10";
      return s1Ok
        ? [
            { path: ["client", "dns"], color: "accent", rateMs: 2100 },
            { path: ["client", "proxy-1"], color: "ok", rateMs: 820 }
          ]
        : [
            { path: ["client", "dns"], color: "accent", rateMs: 1650 },
            { path: ["client", "broken-ip"], color: "error", rateMs: 920, bounceAtEnd: true }
          ];
    }

    if (stage.id === "stage-2") {
      var mUp = sd.s2.mainWebOnline !== false;
      var s2Streams = [
        { path: ["client", "proxy-1", "main-web"], color: mUp ? "ok" : "error", rateMs: 840, bounceAtEnd: !mUp }
      ];
      if (state.browserPath === "/old-service") {
        s2Streams.push({ path: ["client", "proxy-1", "offline-node"], color: "error", rateMs: 1450, bounceAtEnd: true });
      }
      return s2Streams;
    }

    if (stage.id === "stage-3") {
      var hasRev = sd.s3.serverSlot === "reverse";
      if (hasRev) {
        return [
          { path: ["client", "proxy-1", "main-web"], color: "ok", rateMs: 920 },
          { path: ["bot", "proxy-1"], color: "error", rateMs: 1050, speedMs: 260, bounceAtEnd: true }
        ];
      }
      return sd.s3.directAttackExposed
        ? [
            { path: ["bot", "main-web"], color: "error", rateMs: 680, speedMs: 250, bounceAtEnd: true },
            { path: ["client", "main-web"], color: "warn", rateMs: 1040, bounceAtEnd: true }
          ]
        : [
            { path: ["client", "main-web"], color: "warn", rateMs: 960 },
            { path: ["bot", "main-web"], color: "error", rateMs: 1280, speedMs: 260 }
          ];
    }

    if (stage.id === "stage-4") {
      var s4 = sd.s4;
      var s4SelfBan = s4.rateLimitEnabled && !s4.xffEnabled;
      var s4Sub = stage.subPages[state.activeSubPage];
      var s4XffView = s4Sub ? (s4Sub.id === "xff" || (s4Sub.id !== "nginx" && s4SelfBan)) : s4SelfBan;
      if (s4XffView) {
        return s4SelfBan
          ? [
              { path: ["client", "proxy-1", "main-web"], color: "error", rateMs: 760, bounceAtEnd: true },
              { path: ["bot", "proxy-1", "main-web"], color: "warn", rateMs: 920, bounceAtEnd: true }
            ]
          : [
              { path: ["client", "proxy-1", "main-web"], color: "ok", rateMs: 1050 },
              { path: ["bot", "proxy-1"], color: "warn", rateMs: 1450, bounceAtEnd: true }
            ];
      }
      var routes = s4.appliedRoutes || { main: "main-web:3000", library: "library-svc:4000", register: "offline-node:9999" };
      var toId = function (v) {
        var nv = normalizeKnownUpstream(v);
        return nv === "main-web:3000" ? "main-web" : nv === "library-svc:4000" ? "library-svc" : nv === "register-svc:5000" ? "register-svc" : "offline-node";
      };
      var mainDest = toId(routes.main || "main-web:3000");
      var libDest = toId(routes.library);
      var regDest = toId(routes.register);
      return [
        { path: ["client", "proxy-1", mainDest], color: mainDest === "main-web" ? "ok" : mainDest === "offline-node" ? "error" : "warn", rateMs: 1150, bounceAtEnd: mainDest === "offline-node" },
        { path: ["client", "proxy-1", libDest], color: libDest === "library-svc" ? "ok" : libDest === "offline-node" ? "error" : "warn", rateMs: 1350, bounceAtEnd: libDest === "offline-node" },
        { path: ["client", "proxy-1", regDest], color: regDest === "register-svc" ? "ok" : regDest === "offline-node" ? "error" : "warn", rateMs: 1200, bounceAtEnd: regDest === "offline-node" }
      ];
    }

    if (stage.id === "stage-5") {
      var s5 = sd.s5;
      var s5Streams = [];
      var w5 = s5.webNodes || [true, true, true];
      if (s5.lbMode === "single") {
        s5Streams.push({
          path: ["client", "proxy-1", "web-1"],
          color: evalRes && evalRes.statusCode === 503 ? "error" : "warn",
          rateMs: 460,
          bounceAtEnd: evalRes && evalRes.statusCode === 503
        });
      } else {
        var targets = s5.healthCheck
          ? [0, 1, 2].filter(function (i) { return w5[i]; })
          : [0, 1, 2];
        targets.forEach(function (idx, k) {
          var dead = !w5[idx];
          s5Streams.push({
            path: ["client", "proxy-1", "web-" + (idx + 1)],
            color: dead ? "error" : "ok",
            rateMs: 680 + k * 140,
            bounceAtEnd: dead
          });
        });
      }
      if (s5.botFlood) {
        if (s5.rateLimitEnabled) {
          s5Streams.push({ path: ["bot", "proxy-1"], color: "error", rateMs: 390, speedMs: 240, bounceAtEnd: true });
        } else {
          s5Streams.push({ path: ["bot", "proxy-1", "web-1"], color: "error", rateMs: 410, speedMs: 240, bounceAtEnd: true });
          s5Streams.push({ path: ["bot", "proxy-1", "web-2"], color: "error", rateMs: 470, speedMs: 240, bounceAtEnd: true });
          s5Streams.push({ path: ["bot", "proxy-1", "web-3"], color: "error", rateMs: 520, speedMs: 240, bounceAtEnd: true });
        }
      }
      return s5Streams;
    }

    // Stage 6
    var s6 = sd.s6;
    var p1Up = s6.proxy1Online !== false;
    var foOn = !!s6.failoverEnabled;
    if (!p1Up && !foOn) {
      return [
        { path: ["client", "dns"], color: "accent", rateMs: 2100 },
        { path: ["client", "vip", "proxy-1"], color: "error", rateMs: 620, bounceAtEnd: true }
      ];
    }
    var pId = p1Up ? "proxy-1" : "proxy-2";
    var w6 = s6.webNodes || [true, true, true];
    var s6Streams = [{ path: ["client", "dns"], color: "accent", rateMs: 2200 }];
    w6.forEach(function (up, i) {
      if (up) {
        s6Streams.push({
          path: ["client", "vip", pId, "web-" + (i + 1)],
          color: p1Up ? "ok" : "accent",
          rateMs: 740 + i * 160
        });
      }
    });
    if (s6Streams.length === 1) {
      s6Streams.push({ path: ["client", "vip", pId, "web-1"], color: "error", rateMs: 780, bounceAtEnd: true });
    }
    return s6Streams;
  }

  function stopXrayAuto() {
    if (xrayAutoId !== null) {
      global.clearInterval(xrayAutoId);
      xrayAutoId = null;
    }
  }

  function stopMetricsLoop() {
    if (metricsIntervalId !== null) {
      global.clearInterval(metricsIntervalId);
      metricsIntervalId = null;
    }
  }

  function ensureMetricsLoop() {
    stopMetricsLoop();
    if (state.view !== "stage" && state.view !== "incidents") return;
    metricsIntervalId = global.setInterval(function () {
      if (document.hidden) return;
      if (state.view !== "stage" && state.view !== "incidents") {
        stopMetricsLoop();
        return;
      }
      var res = BROWSER.evaluate(state);
      renderXrayAndMetricsForCurrent(res, false);
    }, 2000);
  }

  function renderXrayAndMetricsForCurrent(evalRes, skipSample) {
    if (!FEAT) return;
    var isSandbox = state.view === "sandbox";
    var isInc = state.view === "incidents";
    if (isSandbox) return;
    var res = evalRes || BROWSER.evaluate(state);

    if (!skipSample) {
      metricsTickSeed += 1;
      var smp = FEAT.sampleLiveMetrics(state, res, metricsTickSeed);
      metricsHistory = FEAT.pushMetricSample(metricsHistory, smp, 24);
    }

    var metricsMount = byId(isInc ? "inc-metrics-mount" : "metrics-chart-mount");
    if (metricsMount) {
      FEAT.renderMetricsPanel(metricsMount, metricsHistory, {
        title: isInc ? "ค่าสถานะคลัสเตอร์แบบเรียลไทม์ (เคสปัจจุบัน)" : "ค่าสถานะระบบแบบเรียลไทม์"
      });
    }

    var xrayMount = byId(isInc ? "inc-xray-mount" : "packet-xray-mount");
    var steps = FEAT.buildPacketXraySteps(state, res, isInc ? "incident" : "stage");
    if (!steps.length) {
      xrayStepIdx = 0;
    } else if (xrayStepIdx >= steps.length) {
      xrayStepIdx = steps.length - 1;
    } else if (xrayStepIdx < 0) {
      xrayStepIdx = 0;
    }

    if (xrayMount) {
      FEAT.renderPacketXray(xrayMount, steps, xrayStepIdx, { autoPlaying: xrayAutoId !== null });
      xrayMount.querySelectorAll("[data-xray-step]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          SOUND.playClick();
          stopXrayAuto();
          xrayStepIdx = parseInt(btn.getAttribute("data-xray-step"), 10) || 0;
          renderXrayAndMetricsForCurrent(res, true);
        });
      });
      xrayMount.querySelectorAll("[data-xray-action]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var act = btn.getAttribute("data-xray-action");
          SOUND.playClick();
          if (act === "prev") {
            stopXrayAuto();
            xrayStepIdx = Math.max(0, xrayStepIdx - 1);
            renderXrayAndMetricsForCurrent(res, true);
          } else if (act === "next") {
            stopXrayAuto();
            xrayStepIdx = Math.min(Math.max(0, steps.length - 1), xrayStepIdx + 1);
            renderXrayAndMetricsForCurrent(res, true);
          } else if (act === "auto") {
            if (xrayAutoId !== null) {
              stopXrayAuto();
              renderXrayAndMetricsForCurrent(res, true);
            } else {
              xrayAutoId = global.setInterval(function () {
                if (document.hidden) return;
                var curRes = BROWSER.evaluate(state);
                var curSteps = FEAT.buildPacketXraySteps(state, curRes, state.view === "incidents" ? "incident" : "stage");
                if (!curSteps.length) {
                  stopXrayAuto();
                  return;
                }
                xrayStepIdx = (xrayStepIdx + 1) % curSteps.length;
                renderXrayAndMetricsForCurrent(curRes, true);
              }, 1500);
              renderXrayAndMetricsForCurrent(res, true);
            }
          }
        });
      });
    }

    var svgEl = byId(isInc ? "incident-topology-svg" : "topology-svg");
    var isXrayTab = isInc ? state.incMonitorTab === "xray" : state.monitorTab === "xray";
    if (svgEl) {
      if (isXrayTab && steps[xrayStepIdx] && TOPO.highlightHop) {
        TOPO.highlightHop(svgEl, steps[xrayStepIdx].from, steps[xrayStepIdx].to);
      } else if (TOPO.clearHighlight) {
        TOPO.clearHighlight(svgEl);
      }
    }
  }

  function refreshVisualMonitors() {
    var res = BROWSER.evaluate(state);
    var isSandbox = state.view === "sandbox";
    var isInc = state.view === "incidents";
    var svgEl = byId(isSandbox ? "sandbox-topology-svg" : isInc ? "incident-topology-svg" : "topology-svg");
    var capEl = byId(isSandbox ? "sandbox-topology-caption" : isInc ? "incident-topology-caption" : "topology-caption");
    var model = buildTopologyModelForCurrent();

    TOPO.render(svgEl, model, {
      onNodeClick: handleTopologyNodeClick
    });
    TOPO.setAmbientFlow(svgEl, buildAmbientFlowForCurrent(res));
    if (capEl) {
      capEl.textContent = res.failReason || "สถานะปกติ: " + res.servedBy;
    }
    renderMonitorAndTelemetry(res);
  }

  function handleTopologyNodeClick(nodeId) {
    SOUND.playClick();
    if (state.view === "incidents") {
      var incDef = getActiveIncidentDef();
      var inc = incDef && state.incidentStates ? state.incidentStates[incDef.id] : null;
      if (!incDef || !inc || incDef.layout !== "cluster") return;
      if (nodeId === "proxy-1") {
        inc.proxy1Online = !inc.proxy1Online;
        inc.discovered.service = true;
      } else if (nodeId.indexOf("web-") === 0) {
        var wi = parseInt(nodeId.split("-")[1], 10) - 1;
        inc.webNodes[wi] = !inc.webNodes[wi];
        inc.discovered.service = true;
      } else {
        return;
      }
      saveState();
      renderIncidentWorkspace();
      refreshVisualMonitors();
      return;
    }
    if (state.view === "sandbox") {
      if (nodeId === "proxy-1") {
        state.sandbox.proxy1Online = !state.sandbox.proxy1Online;
        pushFeed(
          "Sandbox",
          state.sandbox.proxy1Online ? "เปิด Proxy-1 กลับมาทำงาน" : "ปิด Proxy-1 (ดูผล VIP Failover)",
          state.sandbox.proxy1Online ? "ok" : "warn"
        );
      } else if (nodeId.indexOf("web-") === 0) {
        var sIdx = parseInt(nodeId.split("-")[1], 10) - 1;
        state.sandbox.webNodes[sIdx] = !state.sandbox.webNodes[sIdx];
        pushFeed("Sandbox", "สลับสถานะ " + nodeId, state.sandbox.webNodes[sIdx] ? "ok" : "warn");
      }
      saveState();
      renderSandboxControls();
      refreshVisualMonitors();
      return;
    }

    var stage = DATA.stages[state.currentStageIndex];
    if (!stage) return;

    if (stage.id === "stage-5" && nodeId === "web-2") {
      var s5Sub = stage.subPages[state.activeSubPage];
      if (!s5Sub || s5Sub.id !== "cascade") {
        showToast("ขั้นตอนถัดไป", "คลิกสลับปิด web-2 ได้ในหน้า 2 (ดับโหนด & บอทถล่ม)", "warn");
        return;
      }
      state.stageData.s5.lbMode = "round_robin";
      state.stageData.s5.webNodes[0] = true;
      state.stageData.s5.webNodes[2] = true;
      state.stageData.s5.webNodes[1] = !state.stageData.s5.webNodes[1];
      if (!state.stageData.s5.webNodes[1] && !state.stageData.s5.healthCheck) {
        markObjective("stage-5", "obj-5-hc-crash");
        pushFeed("Alert (web-2)", "web-2 หยุดทำงาน แต่ยังไม่เปิด Health Check จึงมีคำขอโดน 502", "err");
        triggerImpactFx("web-2 ดับ -> 502", "web-2");
      } else {
        pushFeed("Cluster", "เปิด web-2 กลับมาออนไลน์แล้ว", "ok");
      }
      saveState();
      renderStagePage();
      refreshVisualMonitors();
      return;
    }

    if (stage.id === "stage-6") {
      var s6 = state.stageData.s6;
      if (nodeId === "proxy-1") {
        s6.proxy1Online = !s6.proxy1Online;
        if (!s6.proxy1Online && !s6.failoverEnabled) {
          unlockCrash("crash-spof", "ค้นพบ SPOF: ปิด Proxy-1 เพียงจุดเดียว เว็บล่ม 100%");
          markObjective("stage-6", "obj-6-spof");
          pushFeed("ผู้ใช้ (Live)", "เว็บ rank0tech.ac.th เข้าไม่ได้ทั้งระบบ (SPOF Blackout)", "err");
          triggerImpactFx("SPOF Blackout", "proxy-1");
        }
      } else if (nodeId.indexOf("web-") === 0) {
        var idx = parseInt(nodeId.split("-")[1], 10) - 1;
        s6.webNodes[idx] = !s6.webNodes[idx];
        var alive = s6.webNodes.filter(Boolean).length;
        if (alive > 0 && alive < 3) {
          markObjective("stage-6", "obj-6-web");
          triggerShieldFx(nodeId, "ยัง 200 OK (" + alive + "/3)");
        }
        pushFeed(
          "Chaos Test (" + nodeId + ")",
          alive > 0
            ? "ปิด " + nodeId + " แล้วเว็บยังไม่ล่ม 100% เพราะ Health Check โยกงานไปเครื่องอื่นได้ (ยังไม่ใช่ SPOF)"
            : "ปิดคลัสเตอร์หลังบ้านหมดทุกเครื่อง",
          alive > 0 ? "warn" : "err"
        );
      }
      saveState();
      renderStagePage();
      refreshVisualMonitors();
    }
  }

  // Stepper & View Switcher
  function countMainStages() {
    return DATA.stages.filter(function (st) {
      return st.order > 0;
    }).length;
  }

  function stageProgressLabel(stage) {
    if (!stage) return "";
    if (stage.order === 0) return "ด่านฝึก";
    return "ด่าน " + stage.order + "/" + countMainStages();
  }

  function actTagHtml(act) {
    if (act === "sabotage") return '<span class="obj-act-tag is-sabotage">พัง</span>';
    if (act === "learn") return '<span class="obj-act-tag is-learn">ลอง</span>';
    if (act === "verify") return '<span class="obj-act-tag is-repair">ตรวจ</span>';
    return '<span class="obj-act-tag is-repair">แก้</span>';
  }

  function renderStepper() {
    var nav = byId("stage-stepper");
    var mapTopBtn = byId("btn-map");
    var menuIncBtn = byId("btn-menu-incidents");
    var menuCrisisBtn = byId("btn-menu-crisis");
    var canNavigate = state.disclaimerAccepted && state.preTestStatus !== "pending";
    if (mapTopBtn) {
      mapTopBtn.disabled = !canNavigate;
      mapTopBtn.classList.toggle("is-active", state.view === "map");
    }
    if (menuIncBtn) {
      menuIncBtn.disabled = !canNavigate;
      menuIncBtn.classList.toggle("is-active", state.view === "incidents");
    }
    if (menuCrisisBtn) {
      menuCrisisBtn.disabled = !canNavigate;
      menuCrisisBtn.classList.toggle("is-active", state.view === "crisis");
    }
    if (!nav) return;

    var total = DATA.stages.length;
    var lastIdx = total - 1;
    var maxUnlocked = 0;
    for (var m = 0; m < total; m++) {
      if (canOpenStage(m)) maxUnlocked = m;
    }
    var compactTrailing =
      lastIdx > 3 &&
      maxUnlocked <= 3 &&
      (state.view !== "stage" || (state.currentStageIndex || 0) <= 3);

    var parts = [];
    DATA.stages.forEach(function (st, idx) {
      if (compactTrailing && idx > 3) return;
      var prog = state.stageProgress[st.id];
      var active = state.view === "stage" && state.currentStageIndex === idx;
      var unlocked = canNavigate && canOpenStage(idx);
      var cls = "step-dot";
      if (active) cls += " is-active";
      else if (prog.status === "done") cls += " is-done";
      else if (prog.status === "skipped") cls += " is-skipped";

      parts.push(
        '<button type="button" class="' +
          cls +
          '" data-step-idx="' +
          idx +
          '" title="' +
          escapeHtml("ด่าน " + st.order + ": " + st.title) +
          '" ' +
          (unlocked ? "" : "disabled") +
          ">" +
          st.order +
          "</button>"
      );
    });

    if (compactTrailing) {
      parts.push('<span class="step-ellipsis" aria-hidden="true">...' + DATA.stages[lastIdx].order + "</span>");
    }

    nav.innerHTML = parts.join("");
    nav.querySelectorAll("[data-step-idx]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = parseInt(btn.getAttribute("data-step-idx"), 10);
        if (!canNavigate || !canOpenStage(idx)) return;
        SOUND.playClick();
        openStage(idx, 0);
      });
    });
  }

  function stopSimulationLoop() {
    if (simIntervalId !== null) {
      global.clearInterval(simIntervalId);
      simIntervalId = null;
    }
  }

  function ensureSimulationLoop() {
    stopSimulationLoop();
    if (state.view !== "stage") return;
    var stage = DATA.stages[state.currentStageIndex];
    if (!stage || stage.id !== "stage-5") return;

    simIntervalId = global.setInterval(function () {
      if (document.hidden || state.view !== "stage") return;
      var curr = DATA.stages[state.currentStageIndex];
      if (!curr || curr.id !== "stage-5") {
        stopSimulationLoop();
        return;
      }
      tickStage5();
    }, 250);
  }

  function tickStage5() {
    var s5 = state.stageData.s5;
    var evalRes = BROWSER.evaluate(state);
    var svgEl = byId("topology-svg");
    var needsStagePageRefresh = false;

    if (s5.lbMode === "single" && evalRes.statusCode === 503) {
      if (markObjective("stage-5", "obj-5-overload")) needsStagePageRefresh = true;
      if (unlockCrash("crash-overload", "web-1 รับโหลดเกิน 4 req/s จนพ่น 503 ทั้งที่ web-2/3 ว่างอยู่")) {
        needsStagePageRefresh = true;
      }
    }

    if (!s5.webNodes[1] && !s5.healthCheck && evalRes.statusCode === 502) {
      if (markObjective("stage-5", "obj-5-hc-crash")) needsStagePageRefresh = true;
    }

    if (s5.botFlood && !s5.cacheEnabled && !s5.rateLimitEnabled && evalRes.statusCode === 503) {
      if (markObjective("stage-5", "obj-5-bot-crash")) needsStagePageRefresh = true;
      if (unlockCrash("crash-bot-cascade", "บอท 12 req/s ถล่มคลัสเตอร์จนล่ม 503 เป็นลูกโซ่")) {
        needsStagePageRefresh = true;
      }
    }

    // In-place DOM patching ONLY (zero full re-renders during tick)
    var loads = evalRes.loads || [0, 0, 0];
    var patchMap = {};
    [0, 1, 2].forEach(function (idx) {
      var up = s5.webNodes[idx];
      var l = loads[idx] || 0;
      patchMap["web-" + (idx + 1)] = {
        label: "web-" + (idx + 1) + " (" + (up ? l + "/4" : "ปิด") + ")",
        status: !up ? "error" : l > 4 ? "error" : l > 3 ? "warn" : "ok",
        bar: up ? Math.min(1, l / 4) : 0
      };
    });
    TOPO.updateInPlace(svgEl, patchMap);

    var uptimeEl = byId("telemetry-uptime");
    var affEl = byId("telemetry-affected");
    if (uptimeEl) {
      uptimeEl.textContent = evalRes.uptimePct + "%";
      uptimeEl.className = "telemetry-val tabular " + (evalRes.uptimePct >= 99 ? "is-ok" : evalRes.uptimePct >= 50 ? "is-warn" : "is-err");
    }
    if (affEl) {
      affEl.textContent = evalRes.affectedStudents.toLocaleString() + " คน";
    }

    if (needsStagePageRefresh) {
      saveState();
      renderStagePage();
      refreshVisualMonitors();
    }
  }

  function setTopbarMenuOpen(open) {
    var pop = byId("topbar-menu-popover");
    var trig = byId("btn-topbar-menu");
    if (pop) pop.hidden = !open;
    if (trig) trig.setAttribute("aria-expanded", String(!!open));
  }

  function syncShellWorkspaceClasses() {
    var shell = document.querySelector(".app-shell");
    if (!shell || !shell.classList) return;
    var isWs = state.view === "stage" || state.view === "sandbox" || state.view === "incidents";
    shell.classList.toggle("is-workspace-mode", isWs);
    shell.classList.toggle("is-browser-expanded", isWs && (!!state.browserExpanded || state.view === "sandbox"));
  }

  function setView(nextView) {
    state.view = nextView;
    saveState();
    setTopbarMenuOpen(false);
    ["landing", "map", "pretest", "stage", "summary", "sandbox", "incidents", "crisis"].forEach(function (v) {
      var sec = byId("view-" + v);
      if (sec) sec.hidden = v !== nextView;
    });
    syncShellWorkspaceClasses();
    var stageSec = byId("view-stage");
    if (stageSec && stageSec.classList && nextView !== "stage") {
      stageSec.classList.remove("is-diagram-focus");
    }
    var focusBtn = byId("btn-focus-diagram");
    if (focusBtn && nextView !== "stage") {
      focusBtn.textContent = "ขยายแผนผัง";
      focusBtn.setAttribute("aria-pressed", "false");
    }
    stopSimulationLoop();
    stopMetricsLoop();
    stopXrayAuto();
    stopCrisisLoop();
    setCrisisGuideOpen(nextView === "crisis");
    s0TourSpotlightOn = false;
    clearStage0TourHighlight();
    metricsHistory = [];
    xrayStepIdx = 0;
    TOPO.stopAmbientFlow(byId("topology-svg"));
    TOPO.stopAmbientFlow(byId("sandbox-topology-svg"));
    TOPO.stopAmbientFlow(byId("incident-topology-svg"));
    TOPO.stopAmbientFlow(byId("crisis-topology-svg"));
    renderStepper();
    renderXpHud();
    renderSoundToggle();
    scrollToTop();

    if (nextView === "landing") renderLanding();
    else if (nextView === "map") renderCampaignMap();
    else if (nextView === "pretest") renderPreTest();
    else if (nextView === "stage") {
      renderStageShell();
      ensureSimulationLoop();
      ensureMetricsLoop();
    } else if (nextView === "summary") renderSummary();
    else if (nextView === "sandbox") renderSandbox();
    else if (nextView === "incidents") {
      renderIncidentsView();
      ensureMetricsLoop();
    } else if (nextView === "crisis") {
      renderCrisisView();
    }
  }

  function renderCampaignMap() {
    var banner = byId("map-hud-banner");
    var grid = byId("campaign-map-grid");
    var rank = getRankInfo(state.xp || 0);
    var doneCount = DATA.stages.filter(function (st) {
      return state.stageProgress[st.id].status === "done";
    }).length;
    var incList = DATA.incidents || [];
    var incSolvedCount = incList.filter(function (c) {
      return state.incidentProgress && state.incidentProgress[c.id] && state.incidentProgress[c.id].status === "solved";
    }).length;
    var allDone = allStagesDoneOrSkipped();

    if (banner) {
      banner.innerHTML =
        '<div>' +
        '<div class="hero-eyebrow">แผนที่ภารกิจพังระบบ · rank0tech.ac.th</div>' +
        '<h2 class="map-banner-title">7 ด่านทดลอง (0–6) · ระดับปัจจุบัน: Lv.' +
        rank.level +
        " · " +
        escapeHtml(rank.title) +
        " (" +
        rank.xp +
        " XP)</h2>" +
        '<p class="muted-text map-banner-sub">ผ่านแล้ว ' +
        doneCount +
        " / " +
        DATA.stages.length +
        " ด่าน · บันทึกเว็บล่มที่พบ " +
        state.unlockedCrashes.length +
        " / " +
        DATA.crashCatalog.length +
        "</p></div>" +
        '<div class="choice-group">' +
        '<button type="button" class="btn btn-secondary btn-sm" id="map-btn-incidents">เคสปริศนา (' +
        incSolvedCount +
        "/" +
        incList.length +
        ")</button>" +
        '<button type="button" class="btn btn-secondary btn-sm" id="map-btn-crisis">วันลงทะเบียน 90 วิ</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" id="map-btn-summary" ' +
        (allDone ? "" : "disabled") +
        ">สรุปผล &amp; Post-Test</button>" +
        '<button type="button" class="btn btn-primary btn-sm" id="map-btn-sandbox" ' +
        (allDone ? "" : "disabled") +
        ">Chaos Sandbox อิสระ</button>" +
        "</div>";

      var incBtn = banner.querySelector("#map-btn-incidents");
      var crisisMapBtn = banner.querySelector("#map-btn-crisis");
      var sumBtn = banner.querySelector("#map-btn-summary");
      var sbBtn = banner.querySelector("#map-btn-sandbox");
      if (incBtn) {
        incBtn.addEventListener("click", function () {
          SOUND.playClick();
          state.activeIncidentId = null;
          setView("incidents");
        });
      }
      if (crisisMapBtn) {
        crisisMapBtn.addEventListener("click", function () {
          SOUND.playClick();
          setView("crisis");
        });
      }
      if (sumBtn) {
        sumBtn.addEventListener("click", function () {
          SOUND.playClick();
          setView("summary");
        });
      }
      if (sbBtn) {
        sbBtn.addEventListener("click", function () {
          SOUND.playClick();
          setView("sandbox");
        });
      }
    }

    if (grid && grid.parentNode) {
      var callout = byId("map-incident-callout");
      if (!callout) {
        callout = document.createElement("div");
        callout.id = "map-incident-callout";
        callout.className = "map-incident-banner";
        grid.parentNode.appendChild(callout);
      }
      callout.innerHTML =
        '<div>' +
        '<strong>โหมดแก้ระบบจริง: เคสปริศนา On-Call (' +
        incSolvedCount +
        " / " +
        incList.length +
        " คดี)</strong>" +
        '<p class="muted-text">' +
        (allDone
          ? "พังระบบครบทุกด่านแล้ว มารับบท SRE สืบหาสาเหตุและแก้ 5 คดีปริศนาให้กลับมาใช้งานได้ 100%"
          : "แคมเปญหลักคือพังระบบ ส่วนโหมดนี้คือแก้ระบบจริงจาก Log, DNS Panel, Network Trace และ nginx.conf (เข้าเล่นได้ทันที)") +
        "</p></div>" +
        '<button type="button" class="btn btn-primary btn-sm" id="map-callout-inc-btn">เข้าสู่โหมดแก้ระบบ (เคสปริศนา)</button>';
      callout.querySelector("#map-callout-inc-btn").addEventListener("click", function () {
        SOUND.playClick();
        state.activeIncidentId = null;
        setView("incidents");
      });
    }

    if (!grid) return;
    grid.innerHTML = DATA.stages
      .map(function (st, idx) {
        var prog = state.stageProgress[st.id];
        var allowed = canOpenStage(idx);
        var isDone = prog.status === "done";
        var isSkipped = prog.status === "skipped";
        var cls = "zone-card";
        var statusTxt = "ล็อกอยู่";
        if (isDone) {
          cls += " is-done";
          statusTxt = "เคลียร์แล้ว";
        } else if (isSkipped) {
          cls += " is-done";
          statusTxt = "ข้ามพื้นฐาน";
        } else if (allowed) {
          cls += " is-active";
          statusTxt = "เปิดให้เล่น";
        } else {
          cls += " is-locked";
        }

        var doneObj = countObjectivesDone(st);
        var crashesHit = (st.crashIds || []).filter(function (cid) {
          return state.unlockedCrashes.indexOf(cid) !== -1;
        }).length;

        return (
          '<div class="' +
          cls +
          '">' +
          '<div>' +
          '<div class="zone-card-head">' +
          '<span class="zone-index-num">' +
          ("0" + st.order) +
          "</span>" +
          '<span class="zone-tag">' +
          escapeHtml(st.zoneTag || "Zone " + st.order) +
          "</span>" +
          '<span class="zone-status-pill">' +
          statusTxt +
          "</span></div>" +
          "<h3>" +
          escapeHtml(st.zoneTitle || st.title) +
          "</h3>" +
          '<p class="muted-text">' +
          escapeHtml(st.title) +
          "</p></div>" +
          '<div>' +
          '<div class="zone-meta">' +
          "<span>ภารกิจ " +
          doneObj +
          "/" +
          st.objectives.length +
          "</span>" +
          (st.crashIds && st.crashIds.length === 0
            ? "<span>ด่านฝึก ไม่มีระบบพัง</span>"
            : "<span>บันทึก " + crashesHit + "/" + (st.crashIds ? st.crashIds.length : 1) + "</span>") +
          "</div>" +
          '<button type="button" class="btn ' +
          (allowed ? (isDone ? "btn-secondary" : "btn-primary") : "btn-ghost") +
          ' btn-sm" data-map-stage="' +
          idx +
          '" ' +
          (allowed ? "" : "disabled") +
          ">" +
          (isDone ? "เข้าไปทบทวน / ซ้อมเพิ่ม" : allowed ? "เข้าโซนนี้" : "ผ่านโซนก่อนหน้าก่อน") +
          "</button></div></div>"
        );
      })
      .join("");

    grid.querySelectorAll("[data-map-stage]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = parseInt(btn.getAttribute("data-map-stage"), 10);
        if (!canOpenStage(idx)) return;
        SOUND.playClick();
        openStage(idx, 0);
      });
    });
  }

  function openStage(stageIdx, subPageIdx) {
    if (!canOpenStage(stageIdx)) return;
    state.currentStageIndex = stageIdx;
    state.activeSubPage = typeof subPageIdx === "number" ? subPageIdx : 0;
    state.browserHost = "rank0tech.ac.th";
    state.browserPath = "/";
    var stage = DATA.stages[stageIdx];
    if (state.stageProgress[stage.id].status === "not_started") {
      state.stageProgress[stage.id].status = "in_progress";
    }
    setView("stage");
  }

  // Landing & Pretest
  function renderLanding() {
    var chk = byId("chk-disclaimer");
    var preBtn = byId("btn-start-pretest");
    var mapBtn = byId("btn-open-map");
    var resBtn = byId("btn-resume-game");

    if (chk) chk.checked = !!state.disclaimerAccepted;

    var isPrePending = state.preTestStatus === "pending";
    if (preBtn) {
      preBtn.hidden = !isPrePending;
      preBtn.disabled = !state.disclaimerAccepted;
    }
    if (mapBtn) {
      mapBtn.hidden = isPrePending;
      mapBtn.disabled = !state.disclaimerAccepted;
    }

    var hasProgress =
      state.unlockedCrashes.length > 0 ||
      state.currentStageIndex > 0 ||
      countObjectivesDone(DATA.stages[0]) > 0 ||
      DATA.stages.some(function (st) {
        return state.stageProgress[st.id].status === "done";
      });
    if (resBtn) {
      resBtn.hidden = isPrePending || !hasProgress || !state.disclaimerAccepted;
    }
  }

  function renderQuizCard(q, answerStore, onAnswerCallback) {
    var order = getShuffledOrder(q.id, q.choices.length);
    var pickedOrig = answerStore[q.id];
    var isAnswered = typeof pickedOrig === "number";
    var draftOrig = !isAnswered ? pendingQuizChoices[q.id] : undefined;
    var hasDraft = !isAnswered && typeof draftOrig === "number";
    var draftDisplayNum = hasDraft ? order.indexOf(draftOrig) + 1 : 0;

    var optsHtml = order
      .map(function (origIdx, displayIdx) {
        var cls = "quiz-opt";
        var isSelected = !isAnswered && draftOrig === origIdx;
        if (isAnswered) {
          if (origIdx === q.correctIndex) cls += " is-correct";
          else if (origIdx === pickedOrig) cls += " is-wrong";
        } else if (isSelected) {
          cls += " is-selected";
        }
        return (
          '<button type="button" class="' +
          cls +
          '" data-orig-idx="' +
          origIdx +
          '" data-display-num="' +
          (displayIdx + 1) +
          '" ' +
          (isAnswered ? "disabled" : 'aria-pressed="' + (isSelected ? "true" : "false") + '"') +
          ">" +
          (displayIdx + 1) +
          ". " +
          escapeHtml(q.choices[origIdx]) +
          "</button>"
        );
      })
      .join("");

    var confirmHtml = !isAnswered
      ? '<div class="quiz-confirm-row">' +
        '<span class="quiz-draft-hint">' +
        (hasDraft && draftDisplayNum > 0
          ? "เลือกข้อ " + draftDisplayNum + " แล้ว · ตอบได้ครั้งเดียวเมื่อยืนยัน"
          : "ยังไม่ได้เลือกคำตอบ") +
        "</span>" +
        '<button type="button" class="btn btn-primary btn-sm quiz-confirm-btn"' +
        (hasDraft ? "" : " disabled") +
        ">ยืนยันคำตอบ</button>" +
        "</div>"
      : "";

    var expHtml =
      isAnswered && q.explanation
        ? '<div class="quiz-exp">' +
          (pickedOrig === q.correctIndex ? "ถูกต้อง: " : "คำอธิบาย: ") +
          escapeHtml(q.explanation) +
          "</div>"
        : "";

    var wrap = document.createElement("div");
    wrap.className = "quiz-card";
    wrap.innerHTML =
      '<div class="quiz-q">' +
      escapeHtml(q.question) +
      '</div><div class="quiz-options">' +
      optsHtml +
      "</div>" +
      confirmHtml +
      expHtml;

    if (!isAnswered) {
      wrap.querySelectorAll(".quiz-opt").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var chosen = parseInt(btn.getAttribute("data-orig-idx"), 10);
          var dispNum = btn.getAttribute("data-display-num");
          pendingQuizChoices[q.id] = chosen;
          SOUND.playClick();
          wrap.querySelectorAll(".quiz-opt").forEach(function (other) {
            var sel = other === btn;
            other.classList.toggle("is-selected", sel);
            other.setAttribute("aria-pressed", sel ? "true" : "false");
          });
          var hintEl = wrap.querySelector(".quiz-draft-hint");
          if (hintEl) {
            hintEl.textContent = "เลือกข้อ " + dispNum + " แล้ว · ตอบได้ครั้งเดียวเมื่อยืนยัน";
          }
          var cBtn = wrap.querySelector(".quiz-confirm-btn");
          if (cBtn) cBtn.disabled = false;
        });
      });

      var confirmBtn = wrap.querySelector(".quiz-confirm-btn");
      if (confirmBtn) {
        confirmBtn.addEventListener("click", function () {
          var chosen = pendingQuizChoices[q.id];
          if (typeof chosen !== "number") return;
          delete pendingQuizChoices[q.id];
          onAnswerCallback(q.id, chosen);
        });
      }
    }
    return wrap;
  }

  function renderPreTest() {
    var promptEl = byId("pretest-prompt");
    var bodyEl = byId("pretest-body");
    var mount = byId("pretest-questions");
    var resEl = byId("pretest-result");
    var skipBtn = byId("btn-pretest-skip");
    var contBtn = byId("btn-pretest-continue");

    var isPrompt = state.preTestStatus === "pending";
    if (promptEl) promptEl.hidden = !isPrompt;
    if (bodyEl) bodyEl.hidden = isPrompt;
    if (isPrompt || !mount) return;

    mount.innerHTML = "";
    DATA.preTest.forEach(function (q) {
      mount.appendChild(
        renderQuizCard(q, state.preTestAnswers, function (qId, chosen) {
          if (typeof state.preTestAnswers[qId] === "number") return;
          state.preTestAnswers[qId] = chosen;
          if (chosen === q.correctIndex) {
            SOUND.playQuizRight();
          } else {
            SOUND.playQuizWrong();
          }
          saveState();
          renderPreTest();
        })
      );
    });

    var doneAll = DATA.preTest.every(function (q) {
      return typeof state.preTestAnswers[q.id] === "number";
    });
    if (doneAll && state.preTestStatus !== "done") {
      state.preTestStatus = "done";
      saveState();
      renderStepper();
    }
    if (resEl && contBtn) {
      if (doneAll) {
        var score = DATA.preTest.filter(function (q) {
          return state.preTestAnswers[q.id] === q.correctIndex;
        }).length;
        resEl.hidden = false;
        resEl.textContent = "ผลคะแนนก่อนเรียน: " + score + " / " + DATA.preTest.length + " ข้อ · ไปเลือกด่านที่แผนที่ภารกิจได้เลย";
        if (skipBtn) skipBtn.hidden = true;
        contBtn.hidden = false;
      } else {
        resEl.hidden = true;
        if (skipBtn) skipBtn.hidden = false;
        contBtn.hidden = true;
      }
    }
  }

  // Stage Rendering
  function renderStageShell() {
    var stage = DATA.stages[state.currentStageIndex] || DATA.stages[0];
    clampActiveSubPage(stage);

    var lblEl = byId("topology-stage-label");
    if (lblEl) lblEl.textContent = stageProgressLabel(stage);
    var badgeEl = byId("stage-badge");
    if (badgeEl) {
      badgeEl.textContent = stage.badge || stageProgressLabel(stage);
    }
    var titleEl = byId("stage-title");
    if (titleEl) titleEl.textContent = stage.title;

    // Progressive disclosure: keep Stage 0 free of distracting chaos metrics
    var isStage0 = stage.order === 0;
    var telStrip = byId("stage-telemetry-strip");
    var telTeaser = byId("stage-telemetry-teaser");
    if (telStrip) telStrip.hidden = isStage0;
    if (telTeaser) telTeaser.hidden = !isStage0;

    var skipBtn = byId("btn-skip-stage");
    if (skipBtn) {
      skipBtn.hidden = !stage.skippable || state.stageProgress[stage.id].status === "done";
    }

    renderMonitorTabs();
    renderStagePage();
    refreshVisualMonitors();
  }

  function renderMonitorTabs() {
    var tabB = byId("tab-monitor-browser");
    var tabT = byId("tab-monitor-trace");
    var tabF = byId("tab-monitor-feed");
    var tabM = byId("tab-monitor-metrics");
    var tabX = byId("tab-monitor-xray");
    var mB = byId("mini-browser-mount");
    var mT = byId("network-trace-mount");
    var mF = byId("campus-feed-mount");
    var mM = byId("metrics-chart-mount");
    var mX = byId("packet-xray-mount");
    var expandBtn = byId("btn-browser-expand");
    var xrayHeaderBtn = byId("btn-xray-stage");
    var activeTab = state.monitorTab || "browser";
    if (activeTab !== "browser" && activeTab !== "trace" && activeTab !== "feed" && activeTab !== "metrics" && activeTab !== "xray") {
      activeTab = "browser";
    }
    if (tabB) {
      tabB.classList.toggle("is-active", activeTab === "browser");
      tabB.setAttribute("aria-selected", String(activeTab === "browser"));
    }
    if (tabT) {
      tabT.classList.toggle("is-active", activeTab === "trace");
      tabT.setAttribute("aria-selected", String(activeTab === "trace"));
    }
    if (tabF) {
      tabF.classList.toggle("is-active", activeTab === "feed");
      tabF.setAttribute("aria-selected", String(activeTab === "feed"));
    }
    if (tabM) {
      tabM.classList.toggle("is-active", activeTab === "metrics");
      tabM.setAttribute("aria-selected", String(activeTab === "metrics"));
    }
    if (tabX) {
      tabX.classList.toggle("is-active", activeTab === "xray");
      tabX.setAttribute("aria-selected", String(activeTab === "xray"));
    }
    if (xrayHeaderBtn) {
      xrayHeaderBtn.setAttribute("aria-pressed", String(activeTab === "xray"));
      xrayHeaderBtn.textContent = activeTab === "xray" ? "ปิด X-Ray" : "Packet X-Ray";
    }
    if (mB) mB.hidden = activeTab !== "browser";
    if (mT) mT.hidden = activeTab !== "trace";
    if (mF) mF.hidden = activeTab !== "feed";
    if (mM) mM.hidden = activeTab !== "metrics";
    if (mX) mX.hidden = activeTab !== "xray";
    if (expandBtn) expandBtn.hidden = activeTab !== "browser";
    if (activeTab !== "xray") stopXrayAuto();
  }

  function renderIncMonitorTabs() {
    var tabB = byId("tab-inc-monitor-browser");
    var tabT = byId("tab-inc-monitor-trace");
    var tabM = byId("tab-inc-monitor-metrics");
    var tabX = byId("tab-inc-monitor-xray");
    var mB = byId("inc-browser-mount");
    var mT = byId("inc-trace-mount");
    var mM = byId("inc-metrics-mount");
    var mX = byId("inc-xray-mount");
    var expandBtn = byId("btn-inc-browser-expand");
    var xrayHeaderBtn = byId("btn-xray-inc");
    var activeTab = state.incMonitorTab || "browser";
    if (activeTab !== "browser" && activeTab !== "trace" && activeTab !== "metrics" && activeTab !== "xray") {
      activeTab = "browser";
    }
    if (tabB) {
      tabB.classList.toggle("is-active", activeTab === "browser");
      tabB.setAttribute("aria-selected", String(activeTab === "browser"));
    }
    if (tabT) {
      tabT.classList.toggle("is-active", activeTab === "trace");
      tabT.setAttribute("aria-selected", String(activeTab === "trace"));
    }
    if (tabM) {
      tabM.classList.toggle("is-active", activeTab === "metrics");
      tabM.setAttribute("aria-selected", String(activeTab === "metrics"));
    }
    if (tabX) {
      tabX.classList.toggle("is-active", activeTab === "xray");
      tabX.setAttribute("aria-selected", String(activeTab === "xray"));
    }
    if (xrayHeaderBtn) {
      xrayHeaderBtn.setAttribute("aria-pressed", String(activeTab === "xray"));
      xrayHeaderBtn.textContent = activeTab === "xray" ? "ปิด X-Ray" : "Packet X-Ray";
    }
    if (mB) mB.hidden = activeTab !== "browser";
    if (mT) mT.hidden = activeTab !== "trace";
    if (mM) mM.hidden = activeTab !== "metrics";
    if (mX) mX.hidden = activeTab !== "xray";
    if (expandBtn) expandBtn.hidden = activeTab !== "browser";
    if (activeTab !== "xray") stopXrayAuto();
  }

  function renderSubstepPills(stage) {
    var mount = byId("stage-substeps");
    if (!mount) return;

    mount.innerHTML = stage.subPages
      .map(function (sp, idx) {
        var active = state.activeSubPage === idx;
        var allowed = canEnterSubPage(stage, idx);
        var objs = getSubPageObjectives(stage, sp.id);
        var doneStep = objs.length > 0 && subPageObjectivesDone(stage, sp);
        var cls = "substep-pill";
        if (active) cls += " is-active";
        else if (doneStep) cls += " is-done";

        var titleAttr = !allowed
          ? sp.kind === "quiz"
            ? 'title="ทำภารกิจให้ครบก่อน" '
            : 'title="ทำภารกิจขั้นตอนก่อนหน้าให้ครบก่อน" '
          : "";

        return (
          '<button type="button" class="' +
          cls +
          '" data-sub-idx="' +
          idx +
          '" ' +
          (allowed ? "" : "disabled " + titleAttr) +
          ">" +
          escapeHtml(sp.label) +
          "</button>"
        );
      })
      .join("");

    mount.querySelectorAll("[data-sub-idx]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = parseInt(btn.getAttribute("data-sub-idx"), 10);
        if (!canEnterSubPage(stage, idx)) return;
        state.activeSubPage = idx;
        saveState();
        scrollToTop();
        renderStagePage();
        refreshVisualMonitors();
      });
    });
  }

  function renderObjectivesHtml(stage) {
    var done = (state.stageProgress[stage.id] && state.stageProgress[stage.id].objectives) || {};
    return (
      '<div class="obj-list">' +
      stage.objectives
        .map(function (o) {
          var ok = !!done[o.id];
          var tag = actTagHtml(o.act);
          return (
            '<div class="obj-item' +
            (ok ? " is-done" : "") +
            '">' +
            '<span class="obj-check-box">' +
            (ok ? CHECK_SVG : "") +
            "</span>" +
            tag +
            "<span>" +
            escapeHtml(o.label) +
            "</span></div>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function renderCurrentMissionHtml(stage, sub) {
    var objs = getSubPageObjectives(stage, sub.id);
    var done = (state.stageProgress[stage.id] && state.stageProgress[stage.id].objectives) || {};
    var doneCount = objs.filter(function (o) {
      return !!done[o.id];
    }).length;
    var allDone = objs.length > 0 && doneCount === objs.length;
    var hasSabotage = objs.some(function (o) {
      return o.act === "sabotage";
    });
    var modeCls = allDone ? "is-done" : hasSabotage ? "is-sabotage" : "is-learn";
    var modeTitle = allDone ? "ภารกิจสำเร็จแล้ว" : hasSabotage ? "เป้าหมาย: ทำให้เว็บล่ม" : "เป้าหมาย: สำรวจและทดลอง";
    var modeIcon = allDone
      ? CHECK_SVG
      : '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="5.5" stroke="currentColor" stroke-width="1.8"/><circle cx="8" cy="8" r="2" fill="currentColor"/></svg>';

    var itemsHtml = objs
      .map(function (o) {
        var ok = !!done[o.id];
        var tag = actTagHtml(o.act);
        return (
          '<div class="obj-item' +
          (ok ? " is-done" : "") +
          '">' +
          '<span class="obj-check-box">' +
          (ok ? CHECK_SVG : "") +
          "</span>" +
          tag +
          "<span>" +
          escapeHtml(o.label) +
          "</span></div>"
        );
      })
      .join("");

    var listBlock =
      objs.length > 0
        ? '<div class="obj-list">' +
          itemsHtml +
          "</div>" +
          (allDone
            ? '<div class="mission-done-note">ผ่านภารกิจหน้านี้แล้ว กดปุ่มถัดไปด้านล่างเพื่อไปต่อ</div>'
            : "")
        : "";

    return (
      '<div class="mission-box ' +
      modeCls +
      '">' +
      '<div class="mission-banner-bar">' +
      '<span class="mission-banner-title">' +
      modeIcon +
      "<span>" +
      modeTitle +
      "</span></span>" +
      (objs.length > 0
        ? '<span class="mission-counter-pill mono">' + doneCount + " / " + objs.length + "</span>"
        : "") +
      "</div>" +
      '<div class="mission-body">' +
      '<div class="mission-lead">' +
      escapeHtml(sub.lead || "") +
      "</div>" +
      listBlock +
      "</div></div>"
    );
  }

  function renderPreviousObjectivesHtml(stage, activeIdx) {
    var prevObjs = [];
    for (var i = 0; i < activeIdx; i++) {
      getSubPageObjectives(stage, stage.subPages[i].id).forEach(function (o) {
        prevObjs.push(o);
      });
    }
    if (prevObjs.length === 0) return "";
    var done = (state.stageProgress[stage.id] && state.stageProgress[stage.id].objectives) || {};
    var doneCount = prevObjs.filter(function (o) {
      return !!done[o.id];
    }).length;
    var allDone = doneCount === prevObjs.length;
    var rows = prevObjs
      .map(function (o) {
        var ok = !!done[o.id];
        var tag = actTagHtml(o.act);
        return (
          '<div class="obj-item' +
          (ok ? " is-done" : "") +
          '">' +
          '<span class="obj-check-box">' +
          (ok ? CHECK_SVG : "") +
          "</span>" +
          tag +
          "<span>" +
          escapeHtml(o.label) +
          "</span></div>"
        );
      })
      .join("");

    return (
      '<details class="prev-obj-details"' +
      (allDone ? "" : " open") +
      ">" +
      "<summary>ภารกิจที่ผ่านมา: ผ่านแล้ว " +
      doneCount +
      "/" +
      prevObjs.length +
      "</summary>" +
      '<div class="obj-list">' +
      rows +
      "</div></details>"
    );
  }

  function renderHintArea(stage, sub) {
    var row = byId("hint-row");
    var btn = byId("btn-hint");
    var nudge = byId("hint-nudge");
    var box = byId("hint-box");
    if (!row || !btn || !box) return;

    if (!sub.showHint || !sub.hints || sub.hints.length === 0) {
      row.hidden = true;
      return;
    }

    row.hidden = false;
    var prog = state.stageProgress[stage.id];
    var hKey = stage.id + ":" + sub.id;
    var shown = Math.min(sub.hints.length, (prog.hintIndex && prog.hintIndex[hKey]) || 0);
    btn.textContent = "ขอคำใบ้ (" + shown + "/" + sub.hints.length + ")";
    btn.disabled = shown >= sub.hints.length;

    var shouldNudge = (prog.failCount || 0) >= 2 && shown < sub.hints.length;
    btn.classList.toggle("is-nudge", shouldNudge);
    if (nudge) nudge.hidden = !shouldNudge;

    if (shown > 0) {
      box.hidden = false;
      box.innerHTML = sub.hints
        .slice(0, shown)
        .map(function (h) {
          return "<div>" + escapeHtml(h) + "</div>";
        })
        .join("");
    } else {
      box.hidden = true;
      box.innerHTML = "";
    }
  }

  function renderFooterNav(stage) {
    var prevBtn = byId("btn-sub-prev");
    var nextBtn = byId("btn-sub-next");
    var ctr = byId("substep-counter");
    var total = stage.subPages.length;
    var curr = state.activeSubPage;

    if (ctr) ctr.textContent = curr + 1 + " / " + total;
    if (prevBtn) {
      prevBtn.disabled = curr === 0;
      prevBtn.hidden = curr === 0;
    }

    if (!nextBtn) return;
    var currSub = stage.subPages[curr];
    var nextSub = stage.subPages[curr + 1];

    if (nextSub) {
      if (!canEnterSubPage(stage, curr + 1)) {
        if (nextSub.kind === "quiz") {
          nextBtn.textContent =
            "ทำภารกิจให้ครบก่อน (" + countObjectivesDone(stage) + "/" + stage.objectives.length + ")";
        } else {
          var currObjs = getSubPageObjectives(stage, currSub.id);
          var doneMap = (state.stageProgress[stage.id] && state.stageProgress[stage.id].objectives) || {};
          var currDone = currObjs.filter(function (o) {
            return !!doneMap[o.id];
          }).length;
          nextBtn.textContent = "ทำภารกิจหน้านี้ให้ครบก่อน (" + currDone + "/" + currObjs.length + ")";
        }
        nextBtn.disabled = true;
      } else {
        var cleanLabel = String(nextSub.label || "").replace(/^\d+\.\s*/, "");
        nextBtn.textContent = "ถัดไป: " + cleanLabel + " ->";
        nextBtn.disabled = false;
      }
      return;
    }

    // Last page (Quiz)
    var prog = state.stageProgress[stage.id];
    var ready = prog.status === "skipped" || (objectivesDone(stage) && allStageQuizAnswered(stage));
    if (currSub.kind === "quiz") {
      nextBtn.textContent = state.currentStageIndex === DATA.stages.length - 1 ? "ไปหน้าสรุปผล ->" : "ไปด่านถัดไป ->";
      nextBtn.disabled = !ready;
    }
  }

  function renderReflectBody(stage, sub, body) {
    var prog = state.stageProgress[stage.id] || { objectives: {} };
    var discoveries = stage.discoveries || [];

    var discHtml = discoveries
      .map(function (d) {
        var unlocked = !!prog.objectives[d.triggerObjId];
        return (
          '<div class="discovery-card ' +
          (unlocked ? "is-unlocked" : "is-locked") +
          '">' +
          '<div class="discovery-title">' +
          escapeHtml(unlocked ? d.title : "บันทึกการทดลอง (รอปลดล็อก)") +
          "</div>" +
          '<div class="muted-text">' +
          escapeHtml(unlocked ? d.insight : "ทำภารกิจก่อนหน้าให้ครบเพื่อปลดล็อกข้อสรุปจากการลงมือทำ") +
          "</div></div>"
        );
      })
      .join("");

    body.innerHTML =
      '<div class="lead-box">' +
      escapeHtml(sub.lead) +
      "</div>" +
      '<div class="discovery-list">' +
      discHtml +
      "</div>" +
      '<div class="concept-cards">' +
      (sub.cards || [])
        .map(function (c) {
          return '<div class="concept-card"><h4>' + escapeHtml(c.title) + "</h4><p>" + escapeHtml(c.body) + "</p></div>";
        })
        .join("") +
      "</div>" +
      '<div class="metaphor-card">' +
      escapeHtml(stage.metaphor) +
      "</div>" +
      renderObjectivesHtml(stage);
  }

  function appendInquiryAndScaffold(stage, sub, body) {
    var reflectSub = (stage.subPages || []).filter(function (sp) {
      return sp.kind === "reflect";
    })[0];
    if (reflectSub && Array.isArray(reflectSub.cards) && reflectSub.cards.length > 0) {
      var det = document.createElement("details");
      det.className = "scaffold-details";
      det.innerHTML =
        "<summary>คลังความรู้เสริม (เปิดดูเมื่ออยากทบทวนระหว่างลอง)</summary>" +
        '<div class="concept-cards">' +
        reflectSub.cards
          .map(function (c) {
            return '<div class="concept-card"><h4>' + escapeHtml(c.title) + "</h4><p>" + escapeHtml(c.body) + "</p></div>";
          })
          .join("") +
        "</div>";
      body.appendChild(det);
    }
  }

  function renderStagePage() {
    var stage = DATA.stages[state.currentStageIndex] || DATA.stages[0];
    clampActiveSubPage(stage);

    renderStepper();
    renderSubstepPills(stage);

    var sub = stage.subPages[state.activeSubPage];
    if (stage.id !== "stage-0" || !sub || sub.id !== "intro") {
      s0TourSpotlightOn = false;
      clearStage0TourHighlight();
    }
    var body = byId("stage-page-content");
    if (!body) return;
    body.innerHTML = "";

    if (sub.kind === "reflect" || sub.kind === "concept") {
      renderReflectBody(stage, sub, body);
    } else if (sub.kind === "quiz") {
      renderStageQuiz(stage, body);
    } else {
      body.innerHTML = renderCurrentMissionHtml(stage, sub);
      if (stage.id === "stage-0") renderStage0Body(stage, sub, body);
      else if (stage.id === "stage-1") renderStage1Body(stage, sub, body);
      else if (stage.id === "stage-2") renderStage2Body(stage, sub, body);
      else if (stage.id === "stage-3") renderStage3Body(stage, sub, body);
      else if (stage.id === "stage-4") renderStage4Body(stage, sub, body);
      else if (stage.id === "stage-5") renderStage5Body(stage, sub, body);
      else if (stage.id === "stage-6") renderStage6Body(stage, sub, body);

      var prevHtml = renderPreviousObjectivesHtml(stage, state.activeSubPage);
      if (prevHtml) {
        var prevWrap = document.createElement("div");
        prevWrap.innerHTML = prevHtml;
        body.appendChild(prevWrap);
      }
      appendInquiryAndScaffold(stage, sub, body);
    }

    renderHintArea(stage, sub);
    renderFooterNav(stage);
  }

  function renderStageQuiz(stage, body) {
    var list = document.createElement("div");
    list.className = "quiz-list";
    var prog = state.stageProgress[stage.id];

    stage.quiz.questions.forEach(function (q) {
      list.appendChild(
        renderQuizCard(q, prog.quizAnswers, function (qId, chosen) {
          if (typeof prog.quizAnswers[qId] === "number") return;
          prog.quizAnswers[qId] = chosen;
          if (chosen === q.correctIndex) {
            var qXp = (DATA.progression && DATA.progression.xpRewards && DATA.progression.xpRewards.quizCorrect) || 20;
            SOUND.playQuizRight();
            awardXp("quiz:" + qId, qXp, "+" + qXp + " XP · ตอบถูก", "ok");
          } else {
            SOUND.playQuizWrong();
          }
          if (objectivesDone(stage) && allStageQuizAnswered(stage)) {
            if (prog.status !== "done") {
              prog.status = "done";
              var clearXp = (DATA.progression && DATA.progression.xpRewards && DATA.progression.xpRewards.stageClear) || 60;
              SOUND.playStageClear();
              awardXp("clear:" + stage.id, clearXp, "+" + clearXp + " XP · ผ่านด่าน " + stage.order, "accent");
              showToast("ผ่านด่านที่ " + stage.order + " สมบูรณ์", stage.title, "ok");
            }
          }
          saveState();
          renderStagePage();
        })
      );
    });
    body.appendChild(list);
  }

  // Reusable Terminal Renderer with Duolingo-style Composable Token Builder
  function mountTerminal(container, stageId, logsArray, tokenConfig, onRunCommand) {
    var box = document.createElement("div");
    box.className = "terminal-box";

    var outHtml = logsArray
      .slice(-12)
      .map(function (entry) {
        var cls = "term-line";
        if (entry.kind === "cmd") cls += " is-cmd";
        else if (entry.kind === "err") cls += " is-err";
        else if (entry.kind === "ok") cls += " is-ok";
        else if (entry.kind === "warn") cls += " is-warn";
        return '<div class="' + cls + '">' + escapeHtml(entry.text) + "</div>";
      })
      .join("");

    var groups =
      tokenConfig && Array.isArray(tokenConfig.groups)
        ? tokenConfig.groups
        : [{ label: "คำสั่ง", kind: "cmd", tokens: Array.isArray(tokenConfig) ? tokenConfig : [] }];
    var isCompact = !!(tokenConfig && tokenConfig.compact);

    var groupsHtml = groups
      .map(function (g) {
        var btns = (g.tokens || [])
          .map(function (tok) {
            return (
              '<button type="button" class="cmd-token-btn is-' +
              escapeHtml(g.kind || "cmd") +
              '" data-token="' +
              escapeHtml(tok) +
              '" data-token-kind="' +
              escapeHtml(g.kind || "cmd") +
              '">' +
              escapeHtml(tok) +
              "</button>"
            );
          })
          .join("");
        return (
          '<div class="cmd-token-group">' +
          '<span class="cmd-group-label">' +
          escapeHtml(g.label || "") +
          ":</span>" +
          btns +
          "</div>"
        );
      })
      .join("");

    var builder = document.createElement("div");
    builder.className = "cmd-builder" + (isCompact ? " is-compact" : "");
    builder.innerHTML =
      '<div class="cmd-builder-head">' +
      "<span>ประกอบคำสั่ง (กดเลือกทีละชิ้น หรือพิมพ์เองด้านล่าง)</span>" +
      '<div class="cmd-builder-actions">' +
      '<button type="button" class="btn btn-ghost btn-xs cmd-undo-btn">ลบชิ้นล่าสุด</button>' +
      '<button type="button" class="btn btn-ghost btn-xs cmd-clear-btn">ล้างช่อง</button>' +
      "</div></div>" +
      groupsHtml;

    box.innerHTML =
      '<div class="terminal-output" id="term-out-' +
      stageId +
      '">' +
      outHtml +
      "</div>" +
      '<div class="terminal-input-row">' +
      '<span class="term-prompt">$</span>' +
      '<input type="text" class="term-input" id="term-input-' +
      stageId +
      '" placeholder="กดเลือกชิ้นคำสั่งด้านบน หรือพิมพ์เอง แล้วกด Enter" autocomplete="off">' +
      '<button type="button" class="btn btn-primary btn-xs" id="term-run-' +
      stageId +
      '">รัน</button>' +
      "</div>";

    container.appendChild(builder);
    container.appendChild(box);

    var outEl = box.querySelector("#term-out-" + stageId);
    if (outEl) outEl.scrollTop = outEl.scrollHeight;

    var inp = box.querySelector("#term-input-" + stageId);
    var runBtn = box.querySelector("#term-run-" + stageId);
    var inputRow = box.querySelector(".terminal-input-row");

    function syncDraftState() {
      pendingTerminalDrafts[stageId] = inp.value;
      if (inputRow && inputRow.classList) {
        inputRow.classList.toggle("has-draft", !!inp.value.trim());
      }
    }

    if (pendingTerminalDrafts[stageId]) {
      inp.value = pendingTerminalDrafts[stageId];
      syncDraftState();
    }

    inp.addEventListener("input", syncDraftState);

    function submit() {
      var val = inp.value.trim();
      if (!val) return;
      terminalHistory.unshift(val);
      historyCursor = -1;
      inp.value = "";
      pendingTerminalDrafts[stageId] = "";
      syncDraftState();
      onRunCommand(val);
    }

    runBtn.addEventListener("click", submit);
    inp.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        submit();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (historyCursor + 1 < terminalHistory.length) {
          historyCursor += 1;
          inp.value = terminalHistory[historyCursor];
          syncDraftState();
        }
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (historyCursor > 0) {
          historyCursor -= 1;
          inp.value = terminalHistory[historyCursor];
        } else {
          historyCursor = -1;
          inp.value = "";
        }
        syncDraftState();
      }
    });

    builder.querySelectorAll(".cmd-token-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var tok = btn.getAttribute("data-token") || "";
        var kind = btn.getAttribute("data-token-kind") || "cmd";
        inp.value = appendTerminalToken(inp.value, tok, kind);
        syncDraftState();
        SOUND.playClick();
        if (typeof inp.focus === "function") inp.focus();
      });
    });

    var undoBtn = builder.querySelector(".cmd-undo-btn");
    if (undoBtn) {
      undoBtn.addEventListener("click", function () {
        inp.value = popLastTerminalToken(inp.value);
        syncDraftState();
        SOUND.playClick();
        if (typeof inp.focus === "function") inp.focus();
      });
    }

    var clearBtn = builder.querySelector(".cmd-clear-btn");
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        inp.value = "";
        syncDraftState();
        SOUND.playClick();
        if (typeof inp.focus === "function") inp.focus();
      });
    }
  }

  function handleTerminalCommand(stageId, rawCmd) {
    var trimmed = rawCmd.trim();
    var lower = trimmed.toLowerCase();
    var tokens = trimmed.split(/\s+/);
    var verb = (tokens[0] || "").toLowerCase();
    var logs =
      stageId === "stage-0"
        ? state.stageData.s0.terminalLogs
        : stageId === "stage-1"
        ? state.stageData.s1.terminalLogs
        : stageId === "stage-2"
          ? state.stageData.s2.terminalLogs
          : state.stageData.s6.terminalLogs;

    logs.push({ text: "$ " + trimmed, kind: "cmd" });

    if (verb === "clear") {
      logs.length = 0;
      saveState();
      renderStagePage();
      return;
    }

    if (verb === "help") {
      var helpText =
        stageId === "stage-0"
          ? "คำสั่งที่ใช้ได้: nslookup rank0tech.ac.th (ถาม IP จาก DNS), ping rank0tech.ac.th (ทดสอบการตอบกลับระดับเครือข่าย ICMP), clear (ล้างหน้าจอ)"
          : stageId === "stage-1"
            ? "คำสั่งที่ใช้ได้: nslookup rank0tech.ac.th (ตรวจ IP ที่ DNS ชี้อยู่), ping rank0tech.ac.th (ตรวจ Timeout/Reply), clear (ส่วนการแก้ระเบียนทำที่แผง DNS management ด้านบน)"
            : "คำสั่งที่ใช้ได้: nslookup rank0tech.ac.th, ping rank0tech.ac.th, clear";
      logs.push({
        text: helpText,
        kind: "info"
      });
      saveState();
      renderStagePage();
      return;
    }

    if (verb === "dns") {
      logs.push({
        text: "การแก้ระเบียน DNS ทำผ่านแผง Cloudflare DNS management ด้านบน (กด Edit ที่แถว A | @ แล้วกด Save แทนการพิมพ์คำสั่งในเทอร์มินัล)",
        kind: "info"
      });
      saveState();
      renderStagePage();
      return;
    }

    if (verb === "curl") {
      logs.push({
        text: "ระบบตัดคำสั่ง curl เพื่อไม่ให้ซ้ำกับ ping และเว็บจำลอง: ใช้ 'ping <domain>' เพื่อเช็กการตอบกลับระดับเครือข่าย (ICMP) หรือดูรหัส HTTP ใน 'เว็บจำลอง / Network Trace'",
        kind: "info"
      });
      saveState();
      renderStagePage();
      return;
    }

    if (["nslookup", "dig", "ping"].indexOf(verb) === -1) {
      logs.push({
        text:
          stageId === "stage-0"
            ? "ไม่รู้จักคำสั่ง '" + verb + "' ลองพิมพ์ nslookup rank0tech.ac.th หรือ ping rank0tech.ac.th (หรือกดบล็อกคำสั่งด้านล่าง)"
            : "ไม่รู้จักคำสั่ง '" + verb + "' พิมพ์ help เพื่อดูรายการคำสั่ง",
        kind: "err"
      });
      incrementFail(stageId);
      saveState();
      renderStagePage();
      return;
    }

    if (tokens.length < 2) {
      logs.push({ text: "กรุณาระบุโดเมน เช่น " + verb + " rank0tech.ac.th", kind: "err" });
      incrementFail(stageId);
      saveState();
      renderStagePage();
      return;
    }

    var lastToken = tokens[tokens.length - 1];
    var lookupErr = lookupArgError(verb, lastToken);
    if (lookupErr) {
      logs.push({ text: lookupErr, kind: "err" });
      incrementFail(stageId);
      saveState();
      renderStagePage();
      return;
    }
    var host = hostOf(lastToken);
    if (ALLOWED_HOSTS.indexOf(host) === -1) {
      logs.push({ text: DATA.gameMeta.ethicsWarning, kind: "err" });
      SOUND.playQuizWrong();
      incrementFail(stageId);
      saveState();
      renderStagePage();
      return;
    }

    var svgEl = byId("topology-svg");
    var capEl = byId("topology-caption");
    var model = buildTopologyModelForCurrent();

    if (stageId === "stage-0") {
      if (verb === "nslookup" || verb === "dig") {
        logs.push({ text: "ถาม DNS: " + host + " อยู่ที่ IP อะไร", kind: "info" });
        logs.push({ text: "DNS ตอบ: " + host + " -> Address: 203.0.113.10", kind: "ok" });
        pushDnsTrace(host, "203.0.113.10");
        SOUND.playPacket();
        markObjective("stage-0", "obj-0-nslookup");
        TOPO.animatePacket(svgEl, model, ["client", "dns", "client"], "dns", capEl, "กำลังเปิดสมุดโทรศัพท์ (DNS) หา IP ของ " + host);
      } else {
        pushPingTrace(host, "203.0.113.10", true);
        logs.push({ text: "PING " + host + " (203.0.113.10): 56 data bytes", kind: "info" });
        logs.push({ text: "64 bytes from 203.0.113.10: icmp_seq=1 ttl=56 time=11.4 ms", kind: "ok" });
        logs.push({ text: "64 bytes from 203.0.113.10: icmp_seq=2 ttl=56 time=12.1 ms", kind: "ok" });
        logs.push({ text: "2 packets transmitted, 2 received, 0% packet loss", kind: "ok" });
        SOUND.playPacket();
        markObjective("stage-0", "obj-0-ping");
        TOPO.animatePacket(svgEl, model, ["client", "server", "client"], "ok", capEl, "ICMP Ping ไปยัง 203.0.113.10 ตอบกลับสำเร็จใน 11.4 ms");
      }
      saveState();
      renderStagePage();
      refreshVisualMonitors();
      return;
    }

    if (stageId === "stage-1") {
      var dnsIp = state.stageData.s1.dnsIp;
      if (verb === "nslookup" || verb === "dig") {
        logs.push({
          text: "Server: 198.51.100.53 | Name: " + host + " -> Address: " + dnsIp,
          kind: dnsIp === "203.0.113.10" ? "ok" : "warn"
        });
        pushDnsTrace(host, dnsIp);
        SOUND.playPacket();
        if (dnsIp === "203.0.113.10") {
          markObjective("stage-1", "obj-1-check");
        }
        TOPO.animatePacket(svgEl, model, ["client", "dns", "client"], "dns", capEl, "กำลังถาม DNS Server: " + host + " -> " + dnsIp);
      } else {
        // ping (ICMP)
        if (dnsIp !== "203.0.113.10") {
          logs.push({ text: "PING " + host + " (" + dnsIp + "): 56 data bytes", kind: "info" });
          logs.push({ text: "Request timeout for icmp_seq 1", kind: "err" });
          logs.push({ text: "Request timeout for icmp_seq 2", kind: "err" });
          logs.push({ text: "2 packets transmitted, 0 received, 100% packet loss", kind: "err" });
          pushPingTrace(host, dnsIp, false);
          unlockCrash("crash-dns", "ยิง ping ไปที่ " + dnsIp + " แล้ว Timeout 100% loss (DNS ชี้ผิดเครื่อง)");
          markObjective("stage-1", "obj-1-crash");
          triggerImpactFx("ICMP Timeout", "broken-ip");
          TOPO.animatePacket(svgEl, model, ["client", "broken-ip"], "error", capEl, "ส่งแพ็กเก็ตไปเครื่องที่ไม่ทำงาน 203.0.113.99 จึง Timeout");
        } else {
          logs.push({ text: "PING " + host + " (203.0.113.10): 56 data bytes", kind: "info" });
          logs.push({ text: "64 bytes from 203.0.113.10: icmp_seq=1 ttl=56 time=11.4 ms", kind: "ok" });
          logs.push({ text: "64 bytes from 203.0.113.10: icmp_seq=2 ttl=56 time=12.1 ms", kind: "ok" });
          logs.push({ text: "2 packets transmitted, 2 received, 0% packet loss", kind: "ok" });
          pushPingTrace(host, "203.0.113.10", true);
          SOUND.playPacket();
          markObjective("stage-1", "obj-1-check");
          logs.push({ text: "ตอนนี้ DNS ปกติ (203.0.113.10) กด Edit ที่แถว A | @ ในแผง DNS ด้านบนแล้วเปลี่ยนเป็น 203.0.113.99 เพื่อทำให้ล่ม", kind: "info" });
          triggerShieldFx("proxy-1", "ICMP 11.4 ms");
          TOPO.animatePacket(svgEl, model, ["client", "proxy-1", "client"], "ok", capEl, "เชื่อมต่อ 203.0.113.10 ตอบกลับ ICMP ปกติ");
        }
      }
      saveState();
      renderStagePage();
      refreshVisualMonitors();
      return;
    }

    if (stageId === "stage-2") {
      var mainUp = state.stageData.s2.mainWebOnline !== false;
      if (verb === "nslookup" || verb === "dig") {
        logs.push({ text: "Server: 198.51.100.53 | Name: " + host + " -> Address: 203.0.113.10", kind: "ok" });
        pushDnsTrace(host, "203.0.113.10");
        SOUND.playPacket();
      } else {
        logs.push({ text: "PING " + host + " (203.0.113.10): 56 data bytes", kind: "info" });
        logs.push({ text: "64 bytes from 203.0.113.10: icmp_seq=1 ttl=56 time=11.6 ms", kind: "ok" });
        logs.push({ text: "2 packets transmitted, 2 received, 0% packet loss", kind: "ok" });
        if (!mainUp) {
          logs.push({ text: "ข้อสังเกต: ping ผ่านเพราะเครื่อง 203.0.113.10 ยังเปิด (ICMP) แต่บริการพอร์ต :3000 ปิดจึงขึ้น 502 ในเว็บจำลอง", kind: "warn" });
        }
        pushPingTrace(host, "203.0.113.10", true);
        SOUND.playPacket();
        TOPO.animatePacket(svgEl, model, ["client", "proxy-1", "client"], "ok", capEl, "ICMP Ping ถึง 203.0.113.10 (ตรวจพอร์ต :3000 และ 502/404 ต่อในเว็บจำลอง)");
      }
      saveState();
      renderStagePage();
      refreshVisualMonitors();
      return;
    }

    if (stageId === "stage-6") {
      var s6 = state.stageData.s6;
      var p1Alive = s6.proxy1Online !== false || !!s6.failoverEnabled;
      if (verb === "nslookup" || verb === "dig") {
        logs.push({ text: "Server: 198.51.100.53 | Name: " + host + " -> Address: 203.0.113.10", kind: "ok" });
        pushDnsTrace(host, "203.0.113.10");
        SOUND.playPacket();
      } else if (p1Alive) {
        logs.push({ text: "PING " + host + " (203.0.113.10): 56 data bytes", kind: "info" });
        logs.push({ text: "64 bytes from 203.0.113.10: icmp_seq=1 ttl=56 time=11.8 ms", kind: "ok" });
        logs.push({ text: "2 packets transmitted, 2 received, 0% packet loss", kind: "ok" });
        pushPingTrace(host, "203.0.113.10", true);
        SOUND.playPacket();
        TOPO.animatePacket(svgEl, model, ["client", "vip", "proxy-1", "vip", "client"], "ok", capEl, "ICMP ถึง Proxy-1 (203.0.113.10) ปกติ");
      } else {
        logs.push({ text: "PING " + host + " (203.0.113.10): 56 data bytes", kind: "info" });
        logs.push({ text: "Request timeout for icmp_seq 1 (Proxy-1 หยุดทำงาน ไม่มี Failover)", kind: "err" });
        logs.push({ text: "2 packets transmitted, 0 received, 100% packet loss", kind: "err" });
        pushPingTrace(host, "203.0.113.10", false);
        triggerImpactFx("SPOF Blackout", "proxy-1");
        TOPO.animatePacket(svgEl, model, ["client", "vip", "proxy-1"], "error", capEl, "Proxy-1 ดับและไม่มี Failover");
      }
      saveState();
      renderStagePage();
      refreshVisualMonitors();
    }
  }

  // Stage 1 Body
  function renderStage0Body(stage, sub, body) {
    var done0 = (state.stageProgress[stage.id] && state.stageProgress[stage.id].objectives) || {};

    if (sub.id === "intro") {
      var steps = [
        ["1", "คุณพิมพ์ชื่อเว็บ", "พิมพ์ rank0tech.ac.th ในเบราว์เซอร์"],
        ["2", "ถาม DNS", "DNS คือสมุดโทรศัพท์ บอกว่าชื่อเว็บนี้อยู่ IP อะไร"],
        ["3", "ได้ IP กลับมา", "IP คือบ้านเลขที่ของเครื่อง ได้คำตอบว่า 203.0.113.10"],
        ["4", "ขอหน้าเว็บจากเซิร์ฟเวอร์", "เซิร์ฟเวอร์ที่ IP นั้นส่งหน้าเว็บกลับมา พร้อมรหัส 200 OK (สำเร็จ)"]
      ];
      var flow = document.createElement("div");
      flow.className = "ctrl-card";
      flow.innerHTML =
        '<div class="mission-head"><span>เปิดเว็บ 1 ครั้ง มี 4 ขั้น</span></div>' +
        '<ol class="intro-steps">' +
        steps
          .map(function (st) {
            return "<li><strong>" + escapeHtml(st[1]) + "</strong><span class=\"muted-text\"> : " + escapeHtml(st[2]) + "</span></li>";
          })
          .join("") +
        "</ol>" +
        '<div class="notice-banner">เบื้องหลังระหว่างขั้นที่ 3 และ 4: เบราว์เซอร์จะทำ TCP Handshake และ TLS 1.3 Handshake (สำหรับ HTTPS) ก่อนส่งคำขอ HTTP GET</div>' +
        '<button type="button" class="btn btn-primary btn-sm" id="btn-s0-watch">ดูการเดินทางของคำขอ</button>';
      body.appendChild(flow);

      var tour = document.createElement("div");
      tour.id = "s0-tool-tour";
      tour.className = "ctrl-card s0-tour-card";

      function renderTourCard() {
        var idx = Math.max(0, Math.min(S0_TOOL_TOUR.length - 1, s0TourIdx));
        s0TourIdx = idx;
        var item = S0_TOOL_TOUR[idx];
        var pillsHtml = S0_TOOL_TOUR.map(function (t, ti) {
          var cls = "s0-tour-pill" + (ti === idx ? " is-active" : "");
          return '<button type="button" class="' + cls + '" data-s0-tour-idx="' + ti + '">' + escapeHtml(t.shortLabel) + "</button>";
        }).join("");
        var spotLabel = s0TourSpotlightOn ? "ปิดกรอบไฮไลต์" : "ชี้ตำแหน่งบนจอ";

        tour.innerHTML =
          '<div class="s0-tour-head">' +
            '<div class="mission-head"><span>คู่มือรู้จักเครื่องมือบนหน้าจอ</span></div>' +
            '<span class="crisis-sec-hint">' + (idx + 1) + " / " + S0_TOOL_TOUR.length + "</span>" +
          "</div>" +
          '<div class="s0-tour-pills">' + pillsHtml + "</div>" +
          '<div class="s0-tour-panel">' +
            '<span class="s0-tour-meta">ตำแหน่ง: ' + escapeHtml(item.where) + "</span>" +
            "<strong>" + escapeHtml(item.title) + "</strong>" +
            "<span>" + escapeHtml(item.desc) + "</span>" +
            '<p class="s0-tour-when"><strong>ใช้เมื่อไร:</strong> ' + escapeHtml(item.when) + "</p>" +
          "</div>" +
          '<div class="s0-tour-nav">' +
            '<button type="button" class="btn btn-ghost btn-xs" data-s0-tour-act="toggle">' + spotLabel + "</button>" +
            '<div class="s0-tour-btns">' +
              '<button type="button" class="btn btn-ghost btn-xs" data-s0-tour-act="prev"' + (idx <= 0 ? " disabled" : "") + ">ก่อนหน้า</button>" +
              '<button type="button" class="btn btn-secondary btn-xs" data-s0-tour-act="next"' + (idx >= S0_TOOL_TOUR.length - 1 ? " disabled" : "") + ">ถัดไป</button>" +
            "</div>" +
          "</div>" +
          '<p class="s0-tour-footnote">หมายเหตุ: เครื่องมือเฉพาะทางอย่างแผง DNS (ด่าน 1) และตัวแก้ Nginx (ด่าน 4) จะโผล่พร้อมคำอธิบายเมื่อถึงด่านนั้น</p>';

        tour.querySelectorAll("[data-s0-tour-idx]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            SOUND.playClick();
            s0TourIdx = parseInt(btn.getAttribute("data-s0-tour-idx"), 10) || 0;
            s0TourSpotlightOn = true;
            renderTourCard();
            applyStage0TourHighlight(s0TourIdx);
          });
        });

        tour.querySelectorAll("[data-s0-tour-act]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var act = btn.getAttribute("data-s0-tour-act");
            SOUND.playClick();
            if (act === "prev") {
              s0TourIdx = Math.max(0, s0TourIdx - 1);
              s0TourSpotlightOn = true;
            } else if (act === "next") {
              s0TourIdx = Math.min(S0_TOOL_TOUR.length - 1, s0TourIdx + 1);
              s0TourSpotlightOn = true;
            } else if (act === "toggle") {
              s0TourSpotlightOn = !s0TourSpotlightOn;
            }
            renderTourCard();
            applyStage0TourHighlight(s0TourIdx);
          });
        });
      }

      renderTourCard();
      body.appendChild(tour);
      applyStage0TourHighlight(s0TourIdx);

      var watchBtn = flow.querySelector("#btn-s0-watch");
      if (watchBtn) {
        watchBtn.addEventListener("click", function () {
          SOUND.playPacket();
          var svgEl = byId("topology-svg");
          var capEl = byId("topology-caption");
          var model = buildTopologyModelForCurrent();
          TOPO.animatePacket(svgEl, model, ["client", "dns", "client"], "dns", capEl, "ขั้น 1-3: ถาม DNS แล้วรับ IP 203.0.113.10 กลับมา");
          global.setTimeout(function () {
            TOPO.animatePacket(svgEl, model, ["client", "server", "client"], "ok", capEl, "ขั้น 4: จับมือ TCP/TLS แล้วขอหน้าเว็บจาก 203.0.113.10 ได้ 200 OK");
          }, 1300);
          if (markObjective("stage-0", "obj-0-watch")) {
            global.setTimeout(renderStagePage, 2600);
          }
        });
      }
      return;
    }

    if (sub.id === "terminal") {
      var termGuide = document.createElement("div");
      termGuide.id = "s0-terminal-guide";
      termGuide.className = "ctrl-card";
      termGuide.innerHTML =
        '<div class="mission-head"><span>วิธีใช้เทอร์มินัลและปุ่มช่วย</span></div>' +
        '<p class="muted-text">1. กดบล็อกคำสั่งด้านล่างเพื่อประกอบคำสั่งแบบไม่ต้องจำ หรือพิมพ์เองแล้วกด Enter / ปุ่ม รัน ได้เลย<br>2. หากติดขัดกดปุ่ม ขอคำใบ้ ได้ไม่เสียคะแนน และกด รีเซ็ตด่าน ด้านล่างได้ตลอดหากอยากลองใหม่</p>';
      body.appendChild(termGuide);

      var nextTip = !done0["obj-0-nslookup"]
        ? "ลองคำสั่งแรก: กดบล็อก nslookup แล้วกดบล็อก rank0tech.ac.th จากนั้นกดปุ่ม 'รัน'"
        : !done0["obj-0-ping"]
          ? "ได้ IP 203.0.113.10 แล้ว ต่อไปลอง: กดบล็อก ping แล้วกดบล็อก rank0tech.ac.th จากนั้นกด 'รัน'"
          : "";
      if (nextTip) {
        var tip = document.createElement("div");
        tip.className = "notice-banner";
        tip.textContent = nextTip;
        body.appendChild(tip);
      }
      var tokenCfg0 = {
        groups: [
          { label: "คำสั่ง", kind: "cmd", tokens: ["nslookup", "ping", "help"] },
          { label: "โดเมนที่จะลอง", kind: "arg", tokens: ["rank0tech.ac.th"] }
        ]
      };
      mountTerminal(body, "stage-0", state.stageData.s0.terminalLogs, tokenCfg0, function (cmd) {
        handleTerminalCommand("stage-0", cmd);
      });
    }
  }

  function renderStage1Body(stage, sub, body) {
    var s1 = state.stageData.s1;
    if (!Array.isArray(s1.dnsRecords) || s1.dnsRecords.length === 0) {
      s1.dnsRecords = createDefaultDnsRecords(s1.dnsIp || "203.0.113.10", true);
    }
    var isBroken = s1.dnsIp === "203.0.113.99";
    var done1 = (state.stageProgress[stage.id] && state.stageProgress[stage.id].objectives) || {};

    mountDnsPanel(body, {
      panelId: "stage-1",
      records: s1.dnsRecords,
      rootIp: s1.dnsIp,
      onRerender: function () {
        renderStagePage();
      },
      onChange: function (updatedRecords, savedRec) {
        s1.dnsRecords = updatedRecords;
        if (savedRec && savedRec.type === "A" && savedRec.name === "@") {
          s1.dnsIp = savedRec.content;
          pushDnsTrace("rank0tech.ac.th", s1.dnsIp);
          if (s1.dnsIp === "203.0.113.99") {
            pushFeed("DNS Management", "แก้ A-Record ของ @ เป็น 203.0.113.99 (เครื่องที่ไม่ทำงาน) แล้ว", "warn");
          } else {
            pushFeed("DNS Management", "ตั้ง A-Record ของ @ เป็น " + s1.dnsIp + " แล้ว", "ok");
          }
        }
        SOUND.playClick();
        saveState();
        renderStagePage();
        refreshVisualMonitors();
      }
    });

    if (sub.id === "sabotage" && isBroken && !done1["obj-1-crash"]) {
      var note1 = document.createElement("div");
      note1.className = "notice-banner is-warn";
      note1.textContent = "แก้ A-Record ของ @ เป็น 203.0.113.99 แล้ว ลองรัน ping rank0tech.ac.th ด้านล่าง หรือกดโหลดซ้ำที่มินิเบราว์เซอร์เพื่อบันทึกอาการ Timeout";
      body.appendChild(note1);
    }

    var tokenCfg1 = {
      groups: [
        { label: "คำสั่ง", kind: "cmd", tokens: ["nslookup", "ping", "help", "clear"] },
        { label: "โดเมน", kind: "arg", tokens: ["rank0tech.ac.th", "library.rank0tech.ac.th", "sinfo.rank0tech.ac.th"] }
      ]
    };

    mountTerminal(body, "stage-1", s1.terminalLogs, tokenCfg1, function (cmd) {
      handleTerminalCommand("stage-1", cmd);
    });
  }

  // Stage 2 Body
  function renderStage2Body(stage, sub, body) {
    var mUp = state.stageData.s2.mainWebOnline !== false;
    var done2 = (state.stageProgress[stage.id] && state.stageProgress[stage.id].objectives) || {};
    var ctrl = document.createElement("div");
    ctrl.className = "ctrl-card";
    ctrl.innerHTML =
      '<div class="ctrl-row">' +
      '<span class="ctrl-label">1. ทดสอบเส้นทางในเว็บจำลอง (เทียบ 502 เฉพาะจุด กับ 404):</span>' +
      '<div class="choice-group">' +
      '<button type="button" class="btn btn-xs btn-secondary" data-s2-path="/">/ (หน้าหลัก)</button>' +
      '<button type="button" class="btn btn-xs btn-danger" data-s2-path="/old-service">/old-service (502)</button>' +
      '<button type="button" class="btn btn-xs btn-ghost" data-s2-path="/secret-page">/secret-page (404)</button>' +
      "</div></div>" +
      '<div class="ctrl-row">' +
      '<span class="ctrl-label">2. สถานะบริการ main-web (10.0.1.11:3000): <strong>' +
      (mUp ? "เปิดทำงาน" : "ปิดทำงาน") +
      "</strong></span>" +
      '<button type="button" class="btn btn-sm ' +
      (mUp ? "btn-danger" : "btn-primary") +
      '" id="s2-toggle-main">' +
      (mUp ? "ปิด main-web (:3000) ชั่วคราว" : "เปิด main-web (:3000) กลับมา") +
      "</button></div>";
    body.appendChild(ctrl);

    ctrl.querySelectorAll("[data-s2-path]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var nextPath = btn.getAttribute("data-s2-path") || "/";
        state.browserHost = "rank0tech.ac.th";
        state.browserPath = nextPath;
        var res2 = BROWSER.evaluate(state);
        pushNetworkTrace(res2, "nav");
        handleStageBrowserRefresh(nextPath, res2);
        SOUND.playClick();
        saveState();
        renderStagePage();
        refreshVisualMonitors();
      });
    });

    ctrl.querySelector("#s2-toggle-main").addEventListener("click", function () {
      state.stageData.s2.mainWebOnline = !mUp;
      pushFeed("Port Control", state.stageData.s2.mainWebOnline ? "เปิด main-web (:3000) แล้ว" : "ปิด main-web (:3000) พอร์ตหยุดตอบสนอง", state.stageData.s2.mainWebOnline ? "ok" : "warn");
      saveState();
      renderStagePage();
      refreshVisualMonitors();
    });

    if (sub.id === "sabotage" && !mUp && !done2["obj-2-crash"]) {
      var note2 = document.createElement("div");
      note2.className = "notice-banner is-warn";
      note2.textContent = "ปิดพอร์ต main-web แล้ว กดปุ่ม / (หน้าหลัก) ด้านบนหรือกดโหลดซ้ำที่มินิเบราว์เซอร์เพื่อบันทึกอาการ 502 (และลอง ping rank0tech.ac.th เพื่อดูความต่างระหว่าง ICMP กับ HTTP)";
      body.appendChild(note2);
    }

    var tokenCfg2 = {
      groups: [
        { label: "คำสั่ง", kind: "cmd", tokens: ["ping", "nslookup", "help", "clear"] },
        { label: "โดเมน", kind: "arg", tokens: ["rank0tech.ac.th"] }
      ]
    };

    mountTerminal(body, "stage-2", state.stageData.s2.terminalLogs, tokenCfg2, function (cmd) {
      handleTerminalCommand("stage-2", cmd);
    });
  }

  // Stage 3 Body
  function renderStage3Body(stage, sub, body) {
    var s3 = state.stageData.s3;
    var done3 = (state.stageProgress[stage.id] && state.stageProgress[stage.id].objectives) || {};

    if (sub.id === "sabotage") {
      var card = document.createElement("div");
      card.className = "ctrl-card";
      card.innerHTML =
        '<div class="ctrl-row">' +
        '<span class="ctrl-label">สถานะปัจจุบัน: <code>203.0.113.11:3000</code> เปิดโล่ง (DNS only / จำลองตัด Proxy-1 ออก)</span>' +
        '<button type="button" class="btn btn-sm btn-danger" id="s3-direct-attack">' +
        (done3["obj-3-expose"] ? "ยิงตรงเข้า Public IP อีกครั้ง" : "ยิงตรงเข้า IP เป้าหมาย (203.0.113.11:3000)") +
        "</button>" +
        "</div>";
      body.appendChild(card);

      card.querySelector("#s3-direct-attack").addEventListener("click", function () {
        s3.directAttackExposed = true;
        unlockCrash("crash-exposed", "บอทยิงตรงเข้า 203.0.113.11:3000 เพราะยังไม่มี Reverse Proxy กั้น");
        markObjective("stage-3", "obj-3-expose");
        triggerImpactFx("503 Origin โดนยิงตรง", "main-web");
        saveState();
        renderStagePage();
        refreshVisualMonitors();
      });

      if (s3.directAttackExposed) {
        var note3 = document.createElement("div");
        note3.className = "notice-banner is-ok";
        note3.textContent = "บันทึกอาการ EXPOSED_ORIGIN (503) เรียบร้อย กด 'ถัดไป: จำแนกบทบาท 4 เคส' ด้านล่างเพื่อฝึกแยกบทบาท Forward กับ Reverse Proxy";
        body.appendChild(note3);
      }
    } else if (sub.id === "matching") {
      var list = document.createElement("div");
      list.className = "matching-grid";
      var cards = sub.cards || [];
      var checked = !!s3.matchingChecked;
      cards.forEach(function (item) {
        var chosen = s3.matchingAnswers[item.id];
        var isOk = checked && chosen === item.expected;
        var isWrong = checked && typeof chosen === "string" && chosen !== item.expected;
        var row = document.createElement("div");
        row.className = "match-card" + (isOk ? " is-correct" : isWrong ? " is-wrong" : "");
        row.innerHTML =
          "<span>" +
          escapeHtml(item.title) +
          "</span>" +
          '<div class="choice-group">' +
          '<button type="button" class="btn btn-xs ' +
          (chosen === "forward" ? (checked ? (isOk ? "btn-primary" : "btn-danger") : "btn-primary is-selected") : "btn-ghost") +
          '" data-pick="forward">Forward</button>' +
          '<button type="button" class="btn btn-xs ' +
          (chosen === "reverse" ? (checked ? (isOk ? "btn-primary" : "btn-danger") : "btn-primary is-selected") : "btn-ghost") +
          '" data-pick="reverse">Reverse</button>' +
          "</div>";

        row.querySelectorAll("[data-pick]").forEach(function (b) {
          b.addEventListener("click", function () {
            var pick = b.getAttribute("data-pick");
            s3.matchingAnswers[item.id] = pick;
            s3.matchingChecked = false;
            SOUND.playClick();
            saveState();
            renderStagePage();
          });
        });
        list.appendChild(row);
      });
      body.appendChild(list);

      var pickedCount = cards.filter(function (c) {
        return typeof s3.matchingAnswers[c.id] === "string";
      }).length;
      var allPicked = cards.length > 0 && pickedCount === cards.length;
      var checkWrap = document.createElement("div");
      checkWrap.className = "quiz-confirm-row";
      checkWrap.innerHTML =
        '<span class="quiz-draft-hint">เลือกแล้ว ' +
        pickedCount +
        " / " +
        cards.length +
        " ข้อ</span>" +
        '<button type="button" class="btn btn-primary btn-sm" id="s3-check-match"' +
        (allPicked ? "" : " disabled") +
        ">" +
        (done3["obj-3-match"] ? "ผ่านครบทั้ง " + cards.length + " ข้อแล้ว" : "ตรวจคำตอบ") +
        "</button>";
      body.appendChild(checkWrap);

      checkWrap.querySelector("#s3-check-match").addEventListener("click", function () {
        if (!allPicked) return;
        s3.matchingChecked = true;
        var allGood = cards.every(function (c) {
          return s3.matchingAnswers[c.id] === c.expected;
        });
        if (allGood) {
          markObjective("stage-3", "obj-3-match");
          pushFeed("Proxy Match", "จำแนกบทบาท Forward และ Reverse Proxy ครบทั้ง 4 สถานการณ์แล้ว", "ok");
        } else {
          incrementFail("stage-3");
          SOUND.playQuizWrong();
        }
        saveState();
        renderStagePage();
      });

      if (checked) {
        var wrongCount = cards.filter(function (c) {
          return s3.matchingAnswers[c.id] !== c.expected;
        }).length;
        var matchBanner = document.createElement("div");
        matchBanner.className = "notice-banner " + (wrongCount === 0 ? "is-ok" : "is-err");
        matchBanner.textContent =
          wrongCount === 0
            ? "ถูกต้องครบทั้ง " + cards.length + " ข้อแล้ว ไปหน้าถัดไปได้เลย"
            : "ยังมีข้อที่ไม่ตรงอีก " + wrongCount + " ข้อ ลองเลือกใหม่แล้วกดตรวจคำตอบอีกครั้ง";
        body.appendChild(matchBanner);
      }
    }
  }

  // Stage 4 Body
  function renderStage4Body(stage, sub, body) {
    var s4 = state.stageData.s4;
    var done4 = (state.stageProgress[stage.id] && state.stageProgress[stage.id].objectives) || {};

    if (sub.id === "nginx") {
      var routes4 = s4.appliedRoutes || { main: "main-web:3000", library: "library-svc:4000", register: "register-svc:5000" };
      var selectedHost = s4.selectedHost || "sinfo.rank0tech.ac.th";
      var probeDefs = [
        { host: "rank0tech.ac.th", routeVal: routes4.main || "main-web:3000", expected: "main-web:3000" },
        { host: "library.rank0tech.ac.th", routeVal: routes4.library || "library-svc:4000", expected: "library-svc:4000" },
        { host: "sinfo.rank0tech.ac.th", routeVal: routes4.register || "register-svc:5000", expected: "register-svc:5000" }
      ];
      var probeHtml = probeDefs
        .map(function (p) {
          var live = isLiveNginxUpstream(p.routeVal);
          var stateCls = !live ? "is-err" : p.routeVal !== p.expected ? "is-warn" : "is-ok";
          var statusText = !live ? "502" : p.routeVal !== p.expected ? "ผิดหน้า" : "200 OK";
          var selCls = selectedHost === p.host ? " is-selected" : "";
          return (
            '<button type="button" class="s4-probe-btn ' + stateCls + selCls + '" data-s4-probe="' + escapeHtml(p.host) + '">' +
            '<span class="s4-probe-host">' + escapeHtml(p.host) + "</span>" +
            '<span class="s4-probe-target">-&gt; ' + escapeHtml(p.routeVal) + "</span>" +
            '<span class="s4-probe-badge">' + escapeHtml(statusText) + "</span>" +
            "</button>"
          );
        })
        .join("");

      var curConfText = typeof s4.configText === "string"
        ? s4.configText
        : buildSubdomainNginxConf("library-svc:4000", "register-svc:5000", "main-web:3000");

      var card = document.createElement("div");
      card.className = "ctrl-card";
      card.innerHTML =
        '<div class="ctrl-row"><span class="ctrl-label">เลือกซับโดเมนเพื่อยิงทดสอบหรือแก้ปลายทาง:</span></div>' +
        '<div class="s4-probe-grid">' + probeHtml + "</div>" +
        '<div class="s4-quick-bar">' +
        '<span class="s4-quick-label">ใส่ปลายทางพังด่วนเข้า <code>' + escapeHtml(selectedHost) + "</code>:</span>" +
        '<div class="s4-quick-chips">' +
        '<button type="button" class="btn btn-xs btn-danger" data-s4-inject="random-ip">สุ่ม IP พัง (10.10.10.x)</button>' +
        '<button type="button" class="btn btn-xs btn-danger" data-s4-inject="offline-node">offline-node:9999</button>' +
        '<button type="button" class="btn btn-xs btn-secondary" data-s4-inject="wrong-port">ผิดพอร์ต (:9999)</button>' +
        '<button type="button" class="btn btn-xs btn-ghost" data-s4-inject="swap-svc">สลับบริการผิดหน้า</button>' +
        "</div></div>" +
        '<div class="s4-syntax-bar">' +
        '<label class="ctrl-label" for="s4-nginx-editor">แก้ไขไฟล์ <code>/etc/nginx/conf.d/rank0tech.conf</code>:</label>' +
        '<span id="s4-syntax-pill" class="s4-syntax-pill is-ok">nginx -t: syntax ok</span>' +
        "</div>" +
        '<textarea id="s4-nginx-editor" class="code-editor" rows="16" spellcheck="false" aria-label="แก้ไขไฟล์ nginx.conf"></textarea>' +
        '<div class="ctrl-row">' +
        '<button type="button" class="btn btn-primary btn-sm" id="s4-reload">Reload Nginx &amp; ยิงทดสอบ</button>' +
        '<button type="button" class="btn btn-secondary btn-xs" id="s4-test-conf">ตรวจ Syntax (nginx -t)</button>' +
        '<button type="button" class="btn btn-ghost btn-xs" id="s4-reset-ok">คืนค่าปกติ (200 OK)</button>' +
        "</div>";
      body.appendChild(card);

      var editorEl = card.querySelector("#s4-nginx-editor");
      var syntaxPill = card.querySelector("#s4-syntax-pill");
      editorEl.value = curConfText;

      function updateSyntaxBadge(rawVal) {
        if (!syntaxPill) return;
        var res = parseNginxConfig(rawVal);
        if (res.error) {
          syntaxPill.className = "s4-syntax-pill is-err";
          syntaxPill.textContent = "nginx -t: " + res.error;
        } else {
          syntaxPill.className = "s4-syntax-pill is-ok";
          syntaxPill.textContent = "nginx -t: syntax ok";
        }
      }

      updateSyntaxBadge(editorEl.value);

      editorEl.addEventListener("input", function () {
        s4.configText = editorEl.value;
        s4.lastReloadError = false;
        updateSyntaxBadge(s4.configText);
        saveState();
      });

      card.querySelectorAll("[data-s4-probe]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var hostPicked = btn.getAttribute("data-s4-probe") || "sinfo.rank0tech.ac.th";
          s4.selectedHost = hostPicked;
          state.browserHost = hostPicked;
          state.browserPath = "/";
          var probeEval = BROWSER.evaluate(state);
          pushNetworkTrace(probeEval, "probe");
          if (probeEval.statusCode === 200 && probeEval.outcome !== "mismatch") {
            SOUND.playPacket();
          } else {
            SOUND.playCrash();
          }
          saveState();
          renderStagePage();
          refreshVisualMonitors();
          var destMap = hostPicked === "library.rank0tech.ac.th" ? routes4.library : hostPicked === "sinfo.rank0tech.ac.th" ? routes4.register : (routes4.main || "main-web:3000");
          var normDest = normalizeKnownUpstream(destMap);
          var destId = normDest === "main-web:3000" ? "main-web" : normDest === "library-svc:4000" ? "library-svc" : normDest === "register-svc:5000" ? "register-svc" : "offline-node";
          TOPO.animatePacket(
            byId("topology-svg"),
            buildTopologyModelForCurrent(),
            ["client", "proxy-1", destId],
            destId === "offline-node" ? "error" : probeEval.outcome === "mismatch" ? "warn" : "ok",
            byId("topology-caption"),
            "GET " + hostPicked + " -> " + destMap
          );
        });
      });

      card.querySelectorAll("[data-s4-inject]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var kind = btn.getAttribute("data-s4-inject");
          var targetHost = s4.selectedHost || "sinfo.rank0tech.ac.th";
          var injected = "offline-node:9999";
          if (kind === "random-ip") {
            var oct = 2 + Math.floor(Math.random() * 254);
            var candidate = "10.10.10." + oct;
            if (candidate === s4.lastInjectedIp) {
              candidate = "10.10.10." + (oct >= 255 ? 2 : oct + 1);
            }
            s4.lastInjectedIp = candidate;
            injected = candidate;
          } else if (kind === "wrong-port") {
            injected = targetHost === "library.rank0tech.ac.th" ? "library-svc:9999" : targetHost === "rank0tech.ac.th" ? "main-web:9999" : "register-svc:9999";
          } else if (kind === "swap-svc") {
            injected = targetHost === "library.rank0tech.ac.th" ? "register-svc:5000" : "library-svc:4000";
          }
          s4.configText = replaceProxyPassForHost(s4.configText, targetHost, injected);
          s4.lastReloadError = false;
          s4.lastReloadMsg = "แทรก proxy_pass http://" + injected + "; ในบล็อก " + targetHost + " แล้ว กด 'Reload Nginx & ยิงทดสอบ' เพื่อจำลองผล";
          SOUND.playClick();
          saveState();
          renderStagePage();
        });
      });

      card.querySelector("#s4-test-conf").addEventListener("click", function () {
        var checkRes = parseNginxConfig(s4.configText);
        if (checkRes.error) {
          s4.lastReloadError = true;
          s4.lastReloadMsg = "nginx -t พบข้อผิดพลาด: " + checkRes.error;
          SOUND.playQuizWrong();
        } else {
          s4.lastReloadError = false;
          s4.lastReloadMsg = "nginx -t: syntax ok พร้อมกด Reload Nginx & ยิงทดสอบ";
          SOUND.playClick();
        }
        saveState();
        renderStagePage();
      });

      card.querySelector("#s4-reset-ok").addEventListener("click", function () {
        s4.configText = buildSubdomainNginxConf("library-svc:4000", "register-svc:5000", "main-web:3000");
        s4.draftRoutes = { main: "main-web:3000", library: "library-svc:4000", register: "register-svc:5000" };
        s4.appliedRoutes = Object.assign({}, s4.draftRoutes);
        s4.lastReloadError = false;
        state.browserHost = "rank0tech.ac.th";
        state.browserPath = "/";
        s4.lastReloadMsg = "คืนค่า 200 OK แล้ว ลองแก้ proxy_pass เป็น IP ที่ไม่มีจริง (เช่น http://10.10.10.2;) หรือกดปุ่มลัดแล้ว Reload";
        pushNetworkTrace(BROWSER.evaluate(state), "reload");
        SOUND.playClick();
        saveState();
        renderStagePage();
        refreshVisualMonitors();
      });

      card.querySelector("#s4-reload").addEventListener("click", function () {
        var parsed = parseNginxConfig(s4.configText);
        if (parsed.error) {
          incrementFail("stage-4");
          SOUND.playQuizWrong();
          s4.lastReloadError = true;
          s4.lastReloadMsg = parsed.error;
          saveState();
          renderStagePage();
          return;
        }

        s4.lastReloadError = false;
        s4.draftRoutes = { main: parsed.main, library: parsed.library, register: parsed.register };
        s4.appliedRoutes = Object.assign({}, s4.draftRoutes);

        var orderedChecks = [
          { host: "sinfo.rank0tech.ac.th", target: parsed.register, expected: "register-svc:5000" },
          { host: "library.rank0tech.ac.th", target: parsed.library, expected: "library-svc:4000" },
          { host: "rank0tech.ac.th", target: parsed.main, expected: "main-web:3000" }
        ];
        var selEntry = orderedChecks.filter(function (c) { return c.host === s4.selectedHost; })[0];
        var brokenEntry = selEntry && !isLiveNginxUpstream(selEntry.target)
          ? selEntry
          : orderedChecks.filter(function (c) { return !isLiveNginxUpstream(c.target); })[0];

        if (brokenEntry) {
          state.browserHost = brokenEntry.host;
          state.browserPath = "/";
          s4.selectedHost = brokenEntry.host;
          unlockCrash("crash-502", "Reload Nginx แล้วเจอ 502 Bad Gateway เพราะ " + brokenEntry.host + " ชี้ไป " + brokenEntry.target);
          markObjective("stage-4", "obj-4-crash");
          triggerImpactFx("502 Bad Gateway", "offline-node");
          s4.lastReloadMsg = "สำเร็จ (502 Bad Gateway): " + brokenEntry.host + " ชี้ไป " + brokenEntry.target + " แล้วพ่น 502";
        } else {
          var mismatchEntry = selEntry && selEntry.target !== selEntry.expected
            ? selEntry
            : orderedChecks.filter(function (c) { return c.target !== c.expected; })[0];
          if (!mismatchEntry) {
            state.browserHost = "sinfo.rank0tech.ac.th";
            state.browserPath = "/";
            pushFeed("Nginx", "เส้นทางทั้ง 3 ซับโดเมนทำงานปกติ (200 OK)", "ok");
            SOUND.playPacket();
            s4.lastReloadMsg = "ตอนนี้เส้นทางปกติ 200 OK อยู่ ลองแก้ปลายทางเป็น IP/พอร์ตที่ไม่มีจริง (เช่น 10.10.10.2) แล้วกด Reload";
          } else {
            state.browserHost = mismatchEntry.host;
            state.browserPath = "/";
            s4.selectedHost = mismatchEntry.host;
            SOUND.playQuizWrong();
            s4.lastReloadMsg = "ส่งซับโดเมนผิดบริการ (200 OK ผิดหน้า) ลองชี้ไป IP/พอร์ตที่ปิดอยู่เพื่อดูอาการ 502 Bad Gateway";
          }
        }
        pushNetworkTrace(BROWSER.evaluate(state), "reload");
        saveState();
        renderStagePage();
        refreshVisualMonitors();
      });

      if (s4.lastReloadMsg) {
        var banner = document.createElement("div");
        banner.className =
          "notice-banner " +
          (s4.lastReloadError
            ? "is-err"
            : done4["obj-4-crash"]
              ? "is-ok"
              : "is-warn");
        banner.textContent = s4.lastReloadMsg;
        body.appendChild(banner);
      }
    } else if (sub.id === "xff") {
      var xffCard = document.createElement("div");
      xffCard.className = "ctrl-card";
      xffCard.innerHTML =
        '<div class="ctrl-row"><span class="ctrl-label">สถานะ X-Forwarded-For ในคอนฟิก:</span>' +
        '<span class="mono">Missing XFF (เห็นทุกคำขอเป็น 10.0.1.2)</span></div>' +
        '<div class="code-snippet-box">' +
        '<div class="code-line">server {</div>' +
        '<div class="code-line code-indent">server_name rank0tech.ac.th;</div>' +
        '<div class="code-line code-indent">location / {</div>' +
        '<div class="code-line code-indent">  proxy_pass http://main-web:3000;</div>' +
        '<div class="code-line code-indent">  # (ยังไม่ได้ใส่ proxy_set_header X-Forwarded-For ...)</div>' +
        '<div class="code-line code-indent">}</div>' +
        '<div class="code-line">}</div>' +
        "</div>" +
        '<div class="ctrl-row">' +
        '<span class="ctrl-label">กดเปิด Rate Limiting เพื่อสังเกตอาการ 429 Proxy Self-Ban:</span>' +
        '<button type="button" class="btn btn-sm ' +
        (s4.rateLimitEnabled ? "btn-danger" : "btn-primary") +
        '" id="s4-toggle-rl">' +
        (s4.rateLimitEnabled ? "Rate Limit: เปิดอยู่ (ปิดกลับ)" : "เปิด Rate Limit + ยิงทดสอบ") +
        "</button></div>";
      body.appendChild(xffCard);

      xffCard.querySelector("#s4-toggle-rl").addEventListener("click", function () {
        s4.rateLimitEnabled = !s4.rateLimitEnabled;
        if (s4.rateLimitEnabled) {
          s4.lastTestedSelfBan = true;
          unlockCrash("crash-xff-ban", "ผู้ใช้ทั้งหมดติด 429 เพราะหลังบ้านแบนไอพี Proxy (10.0.1.2)");
          markObjective("stage-4", "obj-4-xff-crash");
          triggerImpactFx("429 Self-Ban", "proxy-1");
        }
        saveState();
        renderStagePage();
        refreshVisualMonitors();
      });

      var xffNote = document.createElement("div");
      xffNote.className = "notice-banner " + (s4.rateLimitEnabled ? "is-err" : "is-warn");
      xffNote.textContent = s4.rateLimitEnabled
        ? "429 Proxy Self-Ban: หลังบ้านเห็นทุกคำขอเป็น 10.0.1.2 ตัวเดียวจึงแบนผู้ใช้ทุกคนพร้อมกัน (วิธีประกอบคำสั่ง XFF แก้กลับจะได้ทำในเคส INC-03)"
        : "กด 'เปิด Rate Limit + ยิงทดสอบ' ด้านบนเพื่อดูว่าเมื่อลืม X-Forwarded-For จะเกิด 429 ทั้งระบบได้อย่างไร";
      body.appendChild(xffNote);
    }
  }

  // Stage 5 Body
  function renderStage5Body(stage, sub, body) {
    var s5 = state.stageData.s5;
    var done5 = (state.stageProgress[stage.id] && state.stageProgress[stage.id].objectives) || {};

    if (sub.id === "overload") {
      var cardA = document.createElement("div");
      cardA.className = "ctrl-card";
      cardA.innerHTML =
        '<div class="ctrl-row"><span class="ctrl-label">โหมด Load Balancing (ทราฟฟิกเข้า 6 req/s, รับได้เครื่องละ 4 req/s):</span>' +
        '<div class="choice-group">' +
        '<button type="button" class="btn btn-sm ' +
        (s5.lbMode === "round_robin" ? "btn-primary" : "btn-ghost") +
        '" id="s5-mode-rr">Round Robin (3 เครื่อง : 2 req/s)</button>' +
        '<button type="button" class="btn btn-sm ' +
        (s5.lbMode === "single" ? "btn-danger" : "btn-secondary") +
        '" id="s5-mode-single">Single Backend (1 เครื่อง : คอขวด 503)</button>' +
        "</div></div>";
      body.appendChild(cardA);

      var note5a = document.createElement("div");
      note5a.className = "notice-banner " + (done5["obj-5-overload"] ? "is-ok" : "is-warn");
      note5a.textContent = done5["obj-5-overload"]
        ? "เห็นคอขวด 503 บน web-1 (6/4 req/s) แล้ว กด 'ถัดไป: ดับโหนด & บอทถล่ม' ด้านล่างได้เลย"
        : "ตอนนี้ Round Robin กระจายงาน 2/4 req/s อยู่ กดปุ่ม 'Single Backend' เพื่อรวมโหลดเข้า web-1 เครื่องเดียวจนล้น 503";
      body.appendChild(note5a);

      cardA.querySelector("#s5-mode-single").addEventListener("click", function () {
        s5.lbMode = "single";
        s5.botFlood = false;
        s5.webNodes = [true, true, true];
        unlockCrash("crash-overload", "web-1 รับโหลดเกิน 4 req/s จนพ่น 503 ทั้งที่ web-2/3 ว่างอยู่");
        markObjective("stage-5", "obj-5-overload");
        triggerImpactFx("503 web-1 ล้น", "web-1");
        saveState();
        renderStagePage();
        refreshVisualMonitors();
      });
      cardA.querySelector("#s5-mode-rr").addEventListener("click", function () {
        s5.lbMode = "round_robin";
        s5.botFlood = false;
        s5.webNodes = [true, true, true];
        saveState();
        renderStagePage();
        refreshVisualMonitors();
      });
    } else if (sub.id === "cascade") {
      var w2Up = s5.webNodes[1];
      var cardB = document.createElement("div");
      cardB.className = "ctrl-card";
      cardB.innerHTML =
        '<div class="ctrl-row"><span class="ctrl-label">1. ปิด web-2 ขณะปิด Health Check (เกิด 502 สลับเข้าได้):</span>' +
        '<button type="button" class="btn btn-sm ' +
        (!w2Up ? "btn-danger" : "btn-secondary") +
        '" id="s5-kill-w2">' +
        (w2Up ? "ปิด web-2 ชั่วคราว" : "เปิด web-2 กลับมา") +
        "</button></div>" +
        '<div class="ctrl-row"><span class="ctrl-label">2. ปล่อย Bot Flood (+12 req/s) ชนหน้าด่านที่ไร้ Cache/Rate Limit:</span>' +
        '<div class="choice-group">' +
        '<button type="button" class="btn btn-sm ' +
        (s5.botFlood ? "btn-danger" : "btn-primary") +
        '" id="s5-bot-btn">' +
        (s5.botFlood ? "Bot Flood: กำลังยิง (+12 req/s)" : "ปล่อย Bot Flood (+12 req/s)") +
        "</button>" +
        '<button type="button" class="btn btn-xs btn-ghost" id="s5-reset-cluster">รีเซ็ตโหลดปกติ</button>' +
        "</div></div>";
      body.appendChild(cardB);

      var note5b = document.createElement("div");
      note5b.className =
        "notice-banner " +
        (done5["obj-5-hc-crash"] && done5["obj-5-bot-crash"] ? "is-ok" : "is-warn");
      note5b.textContent =
        done5["obj-5-hc-crash"] && done5["obj-5-bot-crash"]
          ? "เก็บครบทั้ง 502 (ไร้ Health Check) และ 503 Bot Flood Cascade แล้ว กด 'ถัดไป' เพื่อดูสรุป"
          : "กดทดสอบทั้ง 'ปิด web-2 ชั่วคราว' (หรือคลิก web-2 บนแผนผัง SVG) และ 'ปล่อย Bot Flood (+12 req/s)' ให้ครบทั้ง 2 อย่าง";
      body.appendChild(note5b);

      cardB.querySelector("#s5-kill-w2").addEventListener("click", function () {
        s5.lbMode = "round_robin";
        s5.healthCheck = false;
        s5.webNodes[0] = true;
        s5.webNodes[2] = true;
        s5.webNodes[1] = !s5.webNodes[1];
        if (!s5.webNodes[1]) {
          markObjective("stage-5", "obj-5-hc-crash");
          pushFeed("Alert (web-2)", "web-2 หยุดทำงานขณะไม่มี Health Check จึงพ่น 502 สลับเข้าได้", "err");
          triggerImpactFx("502 ไร้ Health Check", "web-2");
        }
        saveState();
        renderStagePage();
        refreshVisualMonitors();
      });
      cardB.querySelector("#s5-bot-btn").addEventListener("click", function () {
        s5.lbMode = "round_robin";
        s5.cacheEnabled = false;
        s5.rateLimitEnabled = false;
        s5.botFlood = !s5.botFlood;
        if (s5.botFlood) {
          unlockCrash("crash-bot-cascade", "บอท 12 req/s ถล่มคลัสเตอร์จนล่ม 503 เป็นลูกโซ่");
          markObjective("stage-5", "obj-5-bot-crash");
          triggerImpactFx("503 Bot Cascade", "proxy-1");
        }
        saveState();
        renderStagePage();
        refreshVisualMonitors();
      });
      cardB.querySelector("#s5-reset-cluster").addEventListener("click", function () {
        s5.lbMode = "round_robin";
        s5.botFlood = false;
        s5.webNodes = [true, true, true];
        saveState();
        renderStagePage();
        refreshVisualMonitors();
      });
    }
  }

  // Stage 6 Body
  function renderStage6Body(stage, sub, body) {
    var s6 = state.stageData.s6;
    var done6 = (state.stageProgress[stage.id] && state.stageProgress[stage.id].objectives) || {};

    if (sub.id === "chaos") {
      var cardC = document.createElement("div");
      cardC.className = "ctrl-card";
      cardC.innerHTML =
        '<div class="ctrl-row"><span class="ctrl-label">1. ทดสอบปิดโหนดหลังบ้าน (web-1..3) บนแผนผัง SVG หรือปุ่ม:</span>' +
        '<div class="choice-group">' +
        '<button type="button" class="btn btn-xs ' +
        (!s6.webNodes[1] ? "btn-danger" : "btn-secondary") +
        '" id="s6-toggle-w2">' +
        (s6.webNodes[1] ? "ปิด web-2" : "เปิด web-2 กลับ") +
        "</button>" +
        '<button type="button" class="btn btn-xs btn-ghost" id="s6-reset-nodes">คืนค่าทุกโหนดออนไลน์</button>' +
        "</div></div>" +
        '<div class="ctrl-row"><span class="ctrl-label">2. คลิกปิด <code>Proxy-1</code> บนแผนผัง SVG (หรือกดปุ่มด้านขวา) เพื่อพิสูจน์จุด SPOF:</span>' +
        '<button type="button" class="btn btn-sm ' +
        (s6.proxy1Online ? "btn-danger" : "btn-primary") +
        '" id="s6-toggle-p1">' +
        (s6.proxy1Online ? "ปิด Proxy-1 (พิสูจน์ SPOF 0%)" : "เปิด Proxy-1 กลับมา") +
        "</button></div>";
      body.appendChild(cardC);

      cardC.querySelector("#s6-toggle-w2").addEventListener("click", function () {
        s6.webNodes[1] = !s6.webNodes[1];
        var alive = s6.webNodes.filter(Boolean).length;
        if (alive > 0 && alive < 3) {
          markObjective("stage-6", "obj-6-web");
          triggerShieldFx("web-2", "ยัง 200 OK (" + alive + "/3)");
        }
        saveState();
        renderStagePage();
        refreshVisualMonitors();
      });

      cardC.querySelector("#s6-toggle-p1").addEventListener("click", function () {
        s6.proxy1Online = !s6.proxy1Online;
        if (!s6.proxy1Online) {
          unlockCrash("crash-spof", "ค้นพบ SPOF: ปิด Proxy-1 เพียงจุดเดียว เว็บล่ม 100%");
          markObjective("stage-6", "obj-6-spof");
          triggerImpactFx("SPOF Blackout 0%", "proxy-1");
        }
        saveState();
        renderStagePage();
        refreshVisualMonitors();
      });

      cardC.querySelector("#s6-reset-nodes").addEventListener("click", function () {
        s6.proxy1Online = true;
        s6.webNodes = [true, true, true];
        saveState();
        renderStagePage();
        refreshVisualMonitors();
      });

      if (done6["obj-6-web"] && done6["obj-6-spof"]) {
        var note6 = document.createElement("div");
        note6.className = "notice-banner is-ok";
        note6.textContent = "พิสูจน์ความต่างระหว่างคลัสเตอร์หลังบ้านกับ SPOF หน้าด่านเรียบร้อย กด 'ถัดไป: Post-Mortem 4 ขั้น' ได้เลย";
        body.appendChild(note6);
      }

      var tokenCfg6 = {
        groups: [
          { label: "คำสั่ง", kind: "cmd", tokens: ["ping", "nslookup", "help", "clear"] },
          { label: "โดเมน", kind: "arg", tokens: ["rank0tech.ac.th"] }
        ]
      };

      mountTerminal(
        body,
        "stage-6",
        s6.terminalLogs,
        tokenCfg6,
        function (cmd) {
          handleTerminalCommand("stage-6", cmd);
        }
      );
    } else if (sub.id === "postmortem") {
      var pmMap = {};
      (sub.items || []).forEach(function (it) {
        pmMap[it.id] = it.text;
      });
      var cardP = document.createElement("div");
      cardP.className = "ctrl-card";

      s6.postMortemOrder.forEach(function (pmId, idx) {
        var row = document.createElement("div");
        row.className = "pm-row";
        row.innerHTML =
          "<span><strong>" +
          (idx + 1) +
          ".</strong> " +
          escapeHtml(pmMap[pmId] || pmId) +
          "</span>" +
          '<div class="pm-btns">' +
          '<button type="button" class="btn btn-ghost btn-xs" data-pm-dir="-1" ' +
          (idx === 0 ? "disabled" : "") +
          ">ขึ้น</button>" +
          '<button type="button" class="btn btn-ghost btn-xs" data-pm-dir="1" ' +
          (idx === s6.postMortemOrder.length - 1 ? "disabled" : "") +
          ">ลง</button></div>";

        row.querySelectorAll("[data-pm-dir]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var dir = parseInt(btn.getAttribute("data-pm-dir"), 10);
            var target = idx + dir;
            if (target < 0 || target >= s6.postMortemOrder.length) return;
            var arr = s6.postMortemOrder.slice();
            var tmp = arr[idx];
            arr[idx] = arr[target];
            arr[target] = tmp;
            s6.postMortemOrder = arr;
            s6.postMortemMsg = "";
            saveState();
            renderStagePage();
          });
        });
        cardP.appendChild(row);
      });

      var submitBtn = document.createElement("button");
      submitBtn.type = "button";
      submitBtn.className = "btn btn-primary btn-sm";
      submitBtn.textContent = s6.postMortemSolved ? "เรียง Post-Mortem ถูกต้องแล้ว" : "ตรวจลำดับ Post-Mortem";
      submitBtn.addEventListener("click", function () {
        var expected = sub.correctOrder || ["pm-1", "pm-2", "pm-3", "pm-4"];
        var ok = expected.every(function (id, i) {
          return s6.postMortemOrder[i] === id;
        });
        if (ok) {
          s6.postMortemSolved = true;
          s6.postMortemMsg = "เรียงลำดับเหตุการณ์ Post-Mortem ถูกต้องครบ 4 ขั้นแล้ว";
          markObjective("stage-6", "obj-6-postmortem");
          pushFeed("Post-Mortem", "สรุปบทเรียนเหตุการณ์ SPOF เสร็จสมบูรณ์", "ok");
        } else {
          s6.postMortemMsg = "ลำดับเหตุการณ์ยังไม่ตรงตามเวลา ลองตรวจตั้งแต่ ตรวจพบ -> สาเหตุ -> แก้ไข -> ป้องกัน";
          incrementFail("stage-6");
          SOUND.playQuizWrong();
          pushFeed("Post-Mortem", s6.postMortemMsg, "warn");
        }
        saveState();
        renderStagePage();
      });
      cardP.appendChild(submitBtn);

      if (s6.postMortemMsg) {
        var pmBanner = document.createElement("div");
        pmBanner.className = "notice-banner " + (s6.postMortemSolved ? "is-ok" : "is-err");
        pmBanner.textContent = s6.postMortemMsg;
        cardP.appendChild(pmBanner);
      }
      body.appendChild(cardP);
    }
  }

  // Summary View
  function renderSummary() {
    var stepsEl = byId("summary-steps");
    var postCard = byId("summary-step-posttest");
    var capPromptCard = byId("summary-step-capstone-prompt");
    var capCard = byId("summary-step-capstone");
    var reportWrap = byId("summary-step-report");

    var postEl = byId("posttest-questions");
    var postResEl = byId("posttest-result");
    var postProgEl = byId("posttest-progress");
    var postNextBtn = byId("btn-posttest-next");
    var capPromptScoreEl = byId("capstone-prompt-score");
    var capEl = byId("capstone-form");
    var mottoEl = byId("capstone-motto");
    var capResEl = byId("capstone-result");
    var capSkipBtn = byId("btn-capstone-skip");
    var capFinishBtn = byId("btn-capstone-finish");
    var statsEl = byId("summary-stats");
    var capNoteEl = byId("summary-capstone-note");
    var doCapBtn = byId("btn-do-capstone");
    var surveyEl = byId("survey-form");

    var preAnsweredCount = DATA.preTest.filter(function (q) {
      return typeof state.preTestAnswers[q.id] === "number";
    }).length;
    var preScore = DATA.preTest.filter(function (q) {
      return state.preTestAnswers[q.id] === q.correctIndex;
    }).length;
    var postAnsweredCount = DATA.postTest.filter(function (q) {
      return typeof state.postTestAnswers[q.id] === "number";
    }).length;
    var postScore = DATA.postTest.filter(function (q) {
      return state.postTestAnswers[q.id] === q.correctIndex;
    }).length;
    var allPostDone = postAnsweredCount === DATA.postTest.length;
    var capAnsweredCount = DATA.capstone.filter(function (c) {
      return typeof state.capstoneAnswers[c.id] === "number";
    }).length;
    var capScore = DATA.capstone.filter(function (c) {
      return state.capstoneAnswers[c.id] === c.correctIndex;
    }).length;
    var allCapDone = capAnsweredCount === DATA.capstone.length;
    var doneStages = DATA.stages.filter(function (st) {
      return state.stageProgress[st.id].status === "done";
    }).length;

    if (!allPostDone && state.summaryStep !== "posttest") {
      state.summaryStep = "posttest";
      saveState();
    }
    var step = state.summaryStep || "posttest";

    if (stepsEl) {
      var capTarget = state.capstoneStatus === "done" || allCapDone ? "capstone" : "capstone-prompt";
      var chips = [
        { id: "posttest", label: "1. Post-Test", active: step === "posttest", done: allPostDone, enabled: true },
        {
          id: capTarget,
          label: "2. Capstone",
          active: step === "capstone-prompt" || step === "capstone",
          done: state.capstoneStatus === "done" || state.capstoneStatus === "skipped",
          enabled: allPostDone
        },
        { id: "report", label: "3. สรุปผล", active: step === "report", done: step === "report", enabled: allPostDone }
      ];
      stepsEl.innerHTML = chips
        .map(function (ch) {
          var cls = "summary-step-chip";
          if (ch.active) cls += " is-active";
          else if (ch.done) cls += " is-done";
          return (
            '<button type="button" class="' +
            cls +
            '" data-sum-step="' +
            ch.id +
            '" ' +
            (ch.enabled ? "" : "disabled ") +
            ">" +
            escapeHtml(ch.label) +
            "</button>"
          );
        })
        .join("");

      stepsEl.querySelectorAll("[data-sum-step]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var nextStep = btn.getAttribute("data-sum-step");
          if (!allPostDone && nextStep !== "posttest") return;
          state.summaryStep = nextStep;
          SOUND.playClick();
          saveState();
          scrollToTop();
          renderSummary();
        });
      });
    }

    if (postCard) postCard.hidden = step !== "posttest";
    if (capPromptCard) capPromptCard.hidden = step !== "capstone-prompt";
    if (capCard) capCard.hidden = step !== "capstone";
    if (reportWrap) reportWrap.hidden = step !== "report";

    if (step === "posttest" && postEl) {
      postEl.innerHTML = "";
      DATA.postTest.forEach(function (q) {
        postEl.appendChild(
          renderQuizCard(q, state.postTestAnswers, function (qId, chosen) {
            if (typeof state.postTestAnswers[qId] === "number") return;
            state.postTestAnswers[qId] = chosen;
            if (chosen === q.correctIndex) {
              SOUND.playQuizRight();
            } else {
              SOUND.playQuizWrong();
            }
            saveState();
            renderSummary();
          })
        );
      });
      if (postProgEl) {
        postProgEl.textContent = "ตอบแล้ว " + postAnsweredCount + " / " + DATA.postTest.length + " ข้อ";
      }
      if (postResEl && postNextBtn) {
        if (allPostDone) {
          postResEl.hidden = false;
          postResEl.textContent =
            preAnsweredCount > 0
              ? "ผลคะแนนหลังเรียน: " + postScore + " / " + DATA.postTest.length + " ข้อ (เทียบก่อนเรียน " + preScore + " -> " + postScore + ")"
              : "ผลคะแนนหลังเรียน: " + postScore + " / " + DATA.postTest.length + " ข้อ";
          postNextBtn.disabled = false;
          postNextBtn.textContent = state.capstoneStatus !== "pending" ? "กลับหน้าสรุปผล" : "ไปขั้นตอนถัดไป";
        } else {
          postResEl.hidden = true;
          postNextBtn.disabled = true;
          postNextBtn.textContent = "ตอบให้ครบเพื่อไปต่อ (" + postAnsweredCount + "/" + DATA.postTest.length + ")";
        }
      }
    }

    if (step === "capstone-prompt" && capPromptScoreEl) {
      capPromptScoreEl.textContent = "คะแนน Post-Test ของคุณ: " + postScore + " / " + DATA.postTest.length + " ข้อ";
    }

    if (step === "capstone") {
      if (capEl) {
        capEl.innerHTML = "";
        DATA.capstone.forEach(function (item) {
          var qObj = {
            id: item.id,
            question: item.prompt,
            choices: item.options,
            correctIndex: item.correctIndex,
            explanation: item.explanation || ""
          };
          capEl.appendChild(
            renderQuizCard(qObj, state.capstoneAnswers, function (cId, chosen) {
              if (typeof state.capstoneAnswers[cId] === "number") return;
              state.capstoneAnswers[cId] = chosen;
              if (chosen === item.correctIndex) {
                SOUND.playQuizRight();
              } else {
                SOUND.playQuizWrong();
              }
              if (
                DATA.capstone.every(function (c) {
                  return typeof state.capstoneAnswers[c.id] === "number";
                })
              ) {
                state.capstoneStatus = "done";
              }
              saveState();
              renderSummary();
            })
          );
        });
      }
      if (mottoEl) {
        mottoEl.value = state.capstoneMotto || "";
        mottoEl.oninput = function () {
          state.capstoneMotto = mottoEl.value;
          saveState();
        };
      }
      if (capResEl && capFinishBtn) {
        if (allCapDone) {
          capResEl.hidden = false;
          capResEl.textContent = "ทำ Capstone ครบแล้ว: " + capScore + " / " + DATA.capstone.length + " ข้อ";
          if (capSkipBtn) capSkipBtn.hidden = true;
          capFinishBtn.disabled = false;
        } else {
          capResEl.hidden = true;
          if (capSkipBtn) capSkipBtn.hidden = false;
          capFinishBtn.disabled = true;
        }
      }
    }

    if (step === "report") {
      if (statsEl) {
        statsEl.innerHTML =
          '<div class="hero-stat-box"><span class="stat-label">ด่านที่ทำครบ</span><span class="stat-value">' +
          doneStages +
          " / " +
          DATA.stages.length +
          "</span></div>" +
          '<div class="hero-stat-box"><span class="stat-label">Crash Logbook</span><span class="stat-value">' +
          state.unlockedCrashes.length +
          " / " +
          DATA.crashCatalog.length +
          "</span></div>" +
          '<div class="hero-stat-box"><span class="stat-label">Pre-Test</span><span class="stat-value">' +
          (preAnsweredCount === 0 ? "ข้าม" : preScore + " / " + DATA.preTest.length) +
          "</span></div>" +
          '<div class="hero-stat-box"><span class="stat-label">Post-Test</span><span class="stat-value">' +
          postScore +
          " / " +
          DATA.postTest.length +
          "</span></div>";
      }

      if (capNoteEl) {
        if (allCapDone) {
          capNoteEl.hidden = false;
          capNoteEl.className = "notice-banner is-ok";
          capNoteEl.textContent =
            "Capstone Design Challenge: " +
            capScore +
            " / " +
            DATA.capstone.length +
            " ข้อ" +
            (state.capstoneMotto ? " · หลักป้องกันของคุณ: " + state.capstoneMotto : "");
        } else if (state.capstoneStatus === "skipped") {
          capNoteEl.hidden = false;
          capNoteEl.className = "notice-banner";
          capNoteEl.textContent = "Capstone Design Challenge: ข้ามไว้ (กดปุ่มทำ Capstone เพิ่มเติมด้านล่างได้ตลอด)";
        } else {
          capNoteEl.hidden = true;
        }
      }

      if (doCapBtn) {
        doCapBtn.textContent = allCapDone ? "ดูคำตอบ Capstone" : "ทำ Capstone เพิ่มเติม";
      }

      if (surveyEl) {
        surveyEl.innerHTML = "";
        DATA.feedbackSurvey.forEach(function (item) {
          var row = document.createElement("div");
          row.className = "survey-row";
          var current = state.surveyRatings[item.id] || 0;
          var btns = [1, 2, 3, 4, 5]
            .map(function (score) {
              return (
                '<button type="button" class="btn btn-xs ' +
                (current === score ? "btn-primary" : "btn-ghost") +
                '" data-rate="' +
                score +
                '">' +
                score +
                "</button>"
              );
            })
            .join("");
          row.innerHTML = "<span>" + escapeHtml(item.label) + '</span><div class="rating-btns">' + btns + "</div>";
          row.querySelectorAll("[data-rate]").forEach(function (b) {
            b.addEventListener("click", function () {
              state.surveyRatings[item.id] = parseInt(b.getAttribute("data-rate"), 10);
              saveState();
              renderSummary();
            });
          });
          surveyEl.appendChild(row);
        });
      }
    }
  }

  // Sandbox View
  function renderSandbox() {
    renderSandboxControls();
    refreshVisualMonitors();
  }

  function renderSandboxControls() {
    var mount = byId("sandbox-controls");
    if (!mount) return;
    var sb = state.sandbox;

    mount.innerHTML =
      '<div class="ctrl-card">' +
      '<div class="ctrl-row"><span class="ctrl-label">พรีเซ็ตสถานการณ์จำลอง:</span>' +
      '<div class="choice-group">' +
      '<button type="button" class="btn btn-xs btn-secondary" id="sb-preset-ok">1. ปกติสุข 100%</button>' +
      '<button type="button" class="btn btn-xs btn-danger" id="sb-preset-xff">2. บอท + ลืม XFF (Self-Ban)</button>' +
      '<button type="button" class="btn btn-xs btn-danger" id="sb-preset-spof">3. ดับ Proxy-1 ไร้ Failover</button>' +
      "</div></div>" +
      '<div class="ctrl-row"><span class="ctrl-label">DNS Target:</span>' +
      '<div class="choice-group">' +
      '<button type="button" class="btn btn-xs ' +
      (sb.dnsIp === "203.0.113.10" ? "btn-primary" : "btn-ghost") +
      '" id="sb-dns-ok">203.0.113.10 (VIP)</button>' +
      '<button type="button" class="btn btn-xs ' +
      (sb.dnsIp === "203.0.113.99" ? "btn-danger" : "btn-ghost") +
      '" id="sb-dns-bad">203.0.113.99 (ผิด)</button>' +
      "</div></div>" +
      '<div class="ctrl-row"><span class="ctrl-label">Reverse Proxy &amp; Failover:</span>' +
      '<div class="choice-group">' +
      '<button type="button" class="btn btn-xs ' +
      (sb.proxy1Online ? "btn-primary" : "btn-danger") +
      '" id="sb-p1">Proxy-1: ' +
      (sb.proxy1Online ? "เปิด" : "ดับ") +
      "</button>" +
      '<button type="button" class="btn btn-xs ' +
      (sb.failoverEnabled ? "btn-primary" : "btn-ghost") +
      '" id="sb-fo">Failover VIP: ' +
      (sb.failoverEnabled ? "เปิด" : "ปิด") +
      "</button>" +
      '<button type="button" class="btn btn-xs ' +
      (sb.nginxBroken ? "btn-danger" : "btn-primary") +
      '" id="sb-nginx">sinfo.rank0tech.ac.th: ' +
      (sb.nginxBroken ? "ชี้ offline (502)" : "ปกติ (5000)") +
      "</button></div></div>" +
      '<div class="ctrl-row"><span class="ctrl-label">Load Balancing &amp; Defense:</span>' +
      '<div class="choice-group">' +
      '<button type="button" class="btn btn-xs ' +
      (sb.lbMode === "round_robin" ? "btn-primary" : "btn-danger") +
      '" id="sb-lb">' +
      (sb.lbMode === "round_robin" ? "Round Robin" : "Single web-1") +
      "</button>" +
      '<button type="button" class="btn btn-xs ' +
      (sb.healthCheck ? "btn-primary" : "btn-ghost") +
      '" id="sb-hc">Health Check: ' +
      (sb.healthCheck ? "เปิด" : "ปิด") +
      "</button>" +
      '<button type="button" class="btn btn-xs ' +
      (sb.cacheEnabled ? "btn-primary" : "btn-ghost") +
      '" id="sb-cache">Cache: ' +
      (sb.cacheEnabled ? "เปิด" : "ปิด") +
      "</button>" +
      '<button type="button" class="btn btn-xs ' +
      (sb.rateLimitEnabled ? "btn-primary" : "btn-ghost") +
      '" id="sb-rl">Rate Limit: ' +
      (sb.rateLimitEnabled ? "เปิด" : "ปิด") +
      "</button>" +
      '<button type="button" class="btn btn-xs ' +
      (sb.xffEnabled ? "btn-primary" : "btn-ghost") +
      '" id="sb-xff">XFF: ' +
      (sb.xffEnabled ? "เปิด" : "ปิด") +
      "</button></div></div>" +
      '<div class="ctrl-row"><label class="ctrl-label" for="sb-rps">ทราฟฟิกผู้ใช้: <strong class="mono">' +
      sb.trafficRps +
      " req/s</strong></label>" +
      '<button type="button" class="btn btn-xs ' +
      (sb.botFlood ? "btn-danger" : "btn-secondary") +
      '" id="sb-bot">' +
      (sb.botFlood ? "Bot Flood (+12 req/s): เปิด" : "ปล่อย Bot Flood (+12 req/s)") +
      "</button></div>" +
      '<div class="range-row"><input type="range" id="sb-rps" min="2" max="12" step="1" value="' +
      sb.trafficRps +
      '"></div>' +
      '<div class="ctrl-row"><span class="ctrl-label">โหนดหลังบ้าน (คลิกบน SVG ได้):</span>' +
      '<div class="choice-group">' +
      [0, 1, 2]
        .map(function (i) {
          var on = sb.webNodes[i];
          return (
            '<button type="button" class="btn btn-xs ' +
            (on ? "btn-primary" : "btn-danger") +
            '" data-sb-web="' +
            i +
            '">web-' +
            (i + 1) +
            ": " +
            (on ? "เปิด" : "ดับ") +
            "</button>"
          );
        })
        .join("") +
      "</div></div></div>";

    mount.querySelector("#sb-preset-ok").addEventListener("click", function () {
      state.sandbox = createInitialState().sandbox;
      saveState();
      renderSandbox();
    });
    mount.querySelector("#sb-preset-xff").addEventListener("click", function () {
      Object.assign(sb, { dnsIp: "203.0.113.10", proxy1Online: true, botFlood: true, rateLimitEnabled: true, xffEnabled: false });
      saveState();
      renderSandbox();
    });
    mount.querySelector("#sb-preset-spof").addEventListener("click", function () {
      Object.assign(sb, { dnsIp: "203.0.113.10", proxy1Online: false, failoverEnabled: false });
      saveState();
      renderSandbox();
    });

    mount.querySelector("#sb-dns-ok").addEventListener("click", function () {
      sb.dnsIp = "203.0.113.10";
      saveState();
      renderSandbox();
    });
    mount.querySelector("#sb-dns-bad").addEventListener("click", function () {
      sb.dnsIp = "203.0.113.99";
      saveState();
      renderSandbox();
    });
    mount.querySelector("#sb-p1").addEventListener("click", function () {
      sb.proxy1Online = !sb.proxy1Online;
      saveState();
      renderSandbox();
    });
    mount.querySelector("#sb-fo").addEventListener("click", function () {
      sb.failoverEnabled = !sb.failoverEnabled;
      sb.proxy2Online = true;
      saveState();
      renderSandbox();
    });
    mount.querySelector("#sb-nginx").addEventListener("click", function () {
      sb.nginxBroken = !sb.nginxBroken;
      if (sb.nginxBroken) {
        state.browserHost = "sinfo.rank0tech.ac.th";
        state.browserPath = "/";
      }
      saveState();
      renderSandbox();
    });
    mount.querySelector("#sb-lb").addEventListener("click", function () {
      sb.lbMode = sb.lbMode === "round_robin" ? "single" : "round_robin";
      saveState();
      renderSandbox();
    });
    mount.querySelector("#sb-hc").addEventListener("click", function () {
      sb.healthCheck = !sb.healthCheck;
      saveState();
      renderSandbox();
    });
    mount.querySelector("#sb-cache").addEventListener("click", function () {
      sb.cacheEnabled = !sb.cacheEnabled;
      saveState();
      renderSandbox();
    });
    mount.querySelector("#sb-rl").addEventListener("click", function () {
      sb.rateLimitEnabled = !sb.rateLimitEnabled;
      saveState();
      renderSandbox();
    });
    mount.querySelector("#sb-xff").addEventListener("click", function () {
      sb.xffEnabled = !sb.xffEnabled;
      saveState();
      renderSandbox();
    });
    mount.querySelector("#sb-bot").addEventListener("click", function () {
      sb.botFlood = !sb.botFlood;
      saveState();
      renderSandbox();
    });

    var slider = mount.querySelector("#sb-rps");
    slider.addEventListener("input", function () {
      sb.trafficRps = parseInt(slider.value, 10);
      saveState();
      renderSandbox();
    });

    mount.querySelectorAll("[data-sb-web]").forEach(function (b) {
      b.addEventListener("click", function () {
        var idx = parseInt(b.getAttribute("data-sb-web"), 10);
        sb.webNodes[idx] = !sb.webNodes[idx];
        saveState();
        renderSandbox();
      });
    });
  }

  // Mystery Incident Detective Mode
  function handleIncidentTerminalCommand(incId, rawCmd) {
    var trimmed = rawCmd.trim();
    var tokens = trimmed.split(/\s+/);
    var verb = (tokens[0] || "").toLowerCase();
    var incDef = (DATA.incidents || []).filter(function (c) {
      return c.id === incId;
    })[0];
    var inc = state.incidentStates && state.incidentStates[incId];
    var prog = state.incidentProgress && state.incidentProgress[incId];
    if (!incDef || !inc || !prog) return;
    var logs = inc.terminalLogs;

    logs.push({ text: "$ " + trimmed, kind: "cmd" });

    if (verb === "clear") {
      logs.length = 0;
      saveState();
      renderIncidentWorkspace();
      return;
    }

    if (verb === "help") {
      logs.push({
        text: "คำสั่ง: nslookup <domain>, ping <domain>, tail access.log|error.log, service <name> <status|start|stop>, certbot renew, nginx -t, nginx -s reload, clear",
        kind: "info"
      });
      saveState();
      renderIncidentWorkspace();
      return;
    }

    if (verb === "dns") {
      logs.push({
        text: "การแก้ DNS ให้เปิดแท็บ 'DNS' ด้านบน (Cloudflare DNS management) แล้วกด Edit ที่แถว A | @ จากนั้นกด Save",
        kind: "info"
      });
      saveState();
      renderIncidentWorkspace();
      return;
    }

    if (verb === "curl") {
      logs.push({
        text: "ระบบใช้ 'ping <domain>' เช็กการตอบกลับระดับเครือข่าย (ICMP) ส่วน Header (Gzip/TLS/WAF/XFF) และรหัส HTTP ให้ดูที่แท็บ 'Network Trace' หรือ 'เว็บจำลอง' ฝั่งซ้าย",
        kind: "info"
      });
      saveState();
      renderIncidentWorkspace();
      return;
    }

    if (verb === "certbot" && (tokens[1] || "").toLowerCase() === "renew") {
      inc.tlsExpired = false;
      inc.discovered.headers = true;
      logs.push({ text: "Successfully received certificate (TLS 1.3) for rank0tech.ac.th (Valid 90 days)", kind: "ok" });
      triggerShieldFx("proxy-1", "ต่ออายุ TLS 1.3 สำเร็จ");
      saveState();
      renderIncidentWorkspace();
      refreshVisualMonitors();
      return;
    }

    if ((verb === "ssl" || verb === "acme") && (tokens[1] || "").toLowerCase() === "renew") {
      logs.push({
        text: "ใช้คำสั่ง 'certbot renew' สำหรับต่ออายุใบรับรอง ACME หรือกดปุ่มต่ออายุ TLS ในแท็บ 'แผงระบบ & โหนด'",
        kind: "info"
      });
      saveState();
      renderIncidentWorkspace();
      return;
    }

    if (verb === "nginx") {
      var arg1 = (tokens[1] || "").toLowerCase();
      if (arg1 === "-t") {
        var checkRes = parseIncidentNginxConfig(inc.configText);
        if (checkRes.error) {
          logs.push({ text: "nginx: [emerg] " + checkRes.error, kind: "err" });
          prog.failCount = (prog.failCount || 0) + 1;
        } else {
          logs.push({ text: "nginx: configuration file /etc/nginx/conf.d/rank0tech.conf test is successful", kind: "ok" });
        }
      } else if ((arg1 === "-s" && (tokens[2] || "").toLowerCase() === "reload") || arg1 === "reload") {
        var applyRes = applyIncidentNginxConfig(incId);
        if (applyRes.ok) {
          logs.push({ text: "nginx: configuration reloaded successfully", kind: "ok" });
          triggerShieldFx("proxy-1", "Nginx Reloaded");
        } else {
          logs.push({ text: "nginx: reload failed: " + applyRes.error, kind: "err" });
        }
      } else {
        logs.push({ text: "ใช้คำสั่ง nginx -t หรือ nginx -s reload", kind: "info" });
      }
      saveState();
      renderIncidentWorkspace();
      refreshVisualMonitors();
      return;
    }

    if (verb === "tail") {
      var logFile = (tokens[tokens.length - 1] || "").toLowerCase();
      if (logFile === "access.log") {
        inc.discovered.logs = true;
        if (inc.dnsIp !== "203.0.113.10") {
          logs.push({ text: "08:40 [edge] no inbound packets reaching Proxy-1 (DNS A-Record -> " + inc.dnsIp + ")", kind: "warn" });
        } else if (inc.rateLimitEnabled && !inc.xffEnabled) {
          logs.push({ text: '10:28 [access] remote_addr=10.0.1.2 -> 429 Too Many Requests (XFF header missing)', kind: "err" });
          logs.push({ text: '10:29 [access] remote_addr=10.0.1.2 (all users masked as proxy IP) -> 429', kind: "err" });
        } else {
          logs.push({
            text:
              '10:29 [access] client=198.51.100.42 GET / -> 200 Cache:' +
              (inc.cacheEnabled ? "HIT" : "MISS") +
              " Encoding:" +
              (inc.gzipEnabled ? "gzip" : "identity"),
            kind: inc.gzipEnabled && inc.cacheEnabled ? "ok" : "warn"
          });
          if (inc.botFlood) {
            logs.push({
              text:
                "16:19 [access] bot=203.0.113.77 burst 12 req/s -> " +
                (inc.rateLimitEnabled ? "429 Blocked" : "Passed to Origin"),
              kind: inc.rateLimitEnabled ? "ok" : "err"
            });
          }
        }
      } else if (logFile === "error.log") {
        inc.discovered.logs = true;
        var errFound = false;
        if (inc.tlsExpired) {
          logs.push({ text: "[error] TLS handshake failed: X509 certificate expired on rank0tech.ac.th", kind: "err" });
          errFound = true;
        }
        if (!inc.wafEnabled) {
          logs.push({ text: "[warn] api.rank0tech.ac.th?id=1 OR 1=1 bypassed edge (WAF disabled)", kind: "err" });
          errFound = true;
        }
        if (inc.routes && inc.routes.register === "offline-node:9999") {
          logs.push({ text: "[error] upstream connect() failed (111: Connection refused) for sinfo.rank0tech.ac.th -> offline-node:9999", kind: "err" });
          errFound = true;
        }
        if (inc.routes && inc.routes.library !== "library-svc:4000") {
          logs.push({ text: "[warn] server_name library.rank0tech.ac.th routed to " + inc.routes.library + " instead of library-svc:4000", kind: "warn" });
          errFound = true;
        }
        if (!inc.proxy1Online) {
          logs.push({
            text: "[crit] proxy-1 offline" + (inc.failoverEnabled ? " (VIP handled by proxy-2)" : " (no Keepalived VIP backup: SPOF)"),
            kind: inc.failoverEnabled ? "warn" : "err"
          });
          errFound = true;
        }
        if (inc.webNodes && !inc.webNodes[1]) {
          logs.push({
            text: "[error] web-2 10.0.1.22:8080 down" + (inc.healthCheck ? " (excluded by Health Check)" : " (causing 502 responses)"),
            kind: inc.healthCheck ? "warn" : "err"
          });
          errFound = true;
        }
        if (!errFound) {
          logs.push({ text: "[info] error.log clean: no critical upstream or edge faults", kind: "ok" });
        }
      } else {
        logs.push({ text: "ระบุไฟล์ log เป็น access.log หรือ error.log (เช่น tail error.log)", kind: "err" });
        prog.failCount = (prog.failCount || 0) + 1;
      }
      saveState();
      renderIncidentWorkspace();
      refreshVisualMonitors();
      return;
    }

    if (verb === "service") {
      var svcName = (tokens[1] || "").toLowerCase();
      var svcAct = (tokens[2] || "status").toLowerCase();
      if (["proxy-1", "keepalived", "web-2", "main-web"].indexOf(svcName) === -1) {
        logs.push({ text: "ระบุชื่อบริการ: proxy-1, keepalived, web-2 หรือ main-web", kind: "err" });
        prog.failCount = (prog.failCount || 0) + 1;
      } else {
        inc.discovered.service = true;
        if (svcName === "proxy-1") {
          if (svcAct === "start") inc.proxy1Online = true;
          else if (svcAct === "stop") inc.proxy1Online = false;
          logs.push({
            text: "proxy-1.service -> " + (inc.proxy1Online ? "active (running)" : "inactive (dead)"),
            kind: inc.proxy1Online ? "ok" : "err"
          });
        } else if (svcName === "keepalived") {
          if (svcAct === "start") inc.failoverEnabled = true;
          else if (svcAct === "stop") inc.failoverEnabled = false;
          logs.push({
            text: "keepalived.service -> " + (inc.failoverEnabled ? "active (VIP Failover -> proxy-2 ready)" : "inactive (no standby VIP)"),
            kind: inc.failoverEnabled ? "ok" : "err"
          });
          if (inc.failoverEnabled && svcAct === "start") triggerShieldFx("proxy-2", "Keepalived Active");
        } else {
          if (svcAct === "start") inc.webNodes[1] = true;
          else if (svcAct === "stop") inc.webNodes[1] = false;
          logs.push({
            text: svcName + ".service -> " + (inc.webNodes[1] ? "active (:8080 listening)" : "inactive (connection refused)"),
            kind: inc.webNodes[1] ? "ok" : "err"
          });
        }
      }
      saveState();
      renderIncidentWorkspace();
      refreshVisualMonitors();
      return;
    }

    if (["nslookup", "dig", "ping"].indexOf(verb) === -1) {
      logs.push({ text: "ไม่รู้จักคำสั่ง '" + verb + "' พิมพ์ help เพื่อดูรายการคำสั่ง", kind: "err" });
      prog.failCount = (prog.failCount || 0) + 1;
      saveState();
      renderIncidentWorkspace();
      return;
    }

    var lastTok = tokens[tokens.length - 1] || "";
    if (tokens.length < 2 || lastTok.charAt(0) === "-") {
      logs.push({ text: "กรุณาระบุโดเมน เช่น " + verb + " rank0tech.ac.th", kind: "err" });
      prog.failCount = (prog.failCount || 0) + 1;
      saveState();
      renderIncidentWorkspace();
      return;
    }

    var incLookupErr = lookupArgError(verb, lastTok);
    if (incLookupErr) {
      logs.push({ text: incLookupErr, kind: "err" });
      prog.failCount = (prog.failCount || 0) + 1;
      saveState();
      renderIncidentWorkspace();
      return;
    }

    var host = hostOf(lastTok);
    if (ALLOWED_HOSTS.indexOf(host) === -1) {
      logs.push({ text: DATA.gameMeta.ethicsWarning, kind: "err" });
      SOUND.playQuizWrong();
      prog.failCount = (prog.failCount || 0) + 1;
      saveState();
      renderIncidentWorkspace();
      return;
    }

    if (verb === "nslookup" || verb === "dig") {
      inc.discovered.dns = true;
      pushDnsTrace(host, inc.dnsIp);
      logs.push({
        text: "Server: 198.51.100.53 | Name: " + host + " -> Address: " + inc.dnsIp,
        kind: inc.dnsIp === "203.0.113.10" ? "ok" : "warn"
      });
      SOUND.playPacket();
      saveState();
      renderIncidentWorkspace();
      refreshVisualMonitors();
      return;
    }

    // ping (ICMP)
    var icmpReachable = inc.dnsIp === "203.0.113.10" && (inc.proxy1Online !== false || !!inc.failoverEnabled);
    inc.discovered.http = true;
    pushPingTrace(host, inc.dnsIp, icmpReachable);
    logs.push({ text: "PING " + host + " (" + inc.dnsIp + "): 56 data bytes", kind: "info" });
    if (icmpReachable) {
      logs.push({ text: "64 bytes from " + inc.dnsIp + ": icmp_seq=1 ttl=56 time=11.5 ms", kind: "ok" });
      logs.push({ text: "2 packets transmitted, 2 received, 0% packet loss", kind: "ok" });
      SOUND.playPacket();
    } else {
      logs.push({
        text: "Request timeout for icmp_seq 1 (" + (inc.dnsIp !== "203.0.113.10" ? "ไม่มีเครื่องตอบกลับที่ " + inc.dnsIp : "Proxy-1 ดับและไม่มี Failover") + ")",
        kind: "err"
      });
      logs.push({ text: "2 packets transmitted, 0 received, 100% packet loss", kind: "err" });
      triggerImpactFx("ICMP Timeout", inc.dnsIp !== "203.0.113.10" ? "dns" : "proxy-1");
    }

    saveState();
    renderIncidentWorkspace();
    refreshVisualMonitors();
  }

  function renderIncidentsView() {
    var lobbyEl = byId("incident-lobby");
    var wsEl = byId("incident-workspace");
    var showWs = !!state.activeIncidentId;
    if (lobbyEl) lobbyEl.hidden = showWs;
    if (wsEl) wsEl.hidden = !showWs;
    if (showWs) renderIncidentWorkspace();
    else renderIncidentLobby();
  }

  function renderIncidentLobby() {
    var banner = byId("incident-lobby-banner");
    var grid = byId("incident-lobby-grid");
    var list = DATA.incidents || [];
    var solvedCount = list.filter(function (c) {
      return state.incidentProgress && state.incidentProgress[c.id] && state.incidentProgress[c.id].status === "solved";
    }).length;

    if (banner) {
      banner.innerHTML =
        '<div>' +
        '<div class="hero-eyebrow">On-Call Incident Mode · rank0tech.ac.th</div>' +
        '<h2 class="map-banner-title">โหมดเคสปริศนา SRE (ปิดคดีแล้ว ' +
        solvedCount +
        " / " +
        list.length +
        " คดี)</h2>" +
        '<p class="muted-text map-banner-sub">ใช้เทอร์มินัล ไฟล์ nginx.conf และแผงควบคุมระบบสืบหาสาเหตุจากอาการจริงโดยไม่บอกจุดพังล่วงหน้า</p></div>' +
        '<div class="choice-group">' +
        '<button type="button" class="btn btn-secondary btn-sm" id="inc-lobby-back-map">กลับแผนที่ภารกิจ</button>' +
        "</div>";
      banner.querySelector("#inc-lobby-back-map").addEventListener("click", function () {
        SOUND.playClick();
        setView("map");
      });
    }

    if (!grid) return;
    grid.innerHTML = list
      .map(function (inc, idx) {
        var prog = (state.incidentProgress && state.incidentProgress[inc.id]) || { status: "open" };
        var solved = prog.status === "solved";
        return (
          '<div class="incident-card' +
          (solved ? " is-solved" : "") +
          '">' +
          '<div class="zone-card-head">' +
          '<span class="zone-index-num">' +
          escapeHtml(inc.code) +
          "</span>" +
          '<span class="diff-badge is-' +
          escapeHtml(inc.difficulty) +
          '">' +
          escapeHtml(inc.diffLabel) +
          "</span>" +
          '<span class="zone-status-pill">' +
          (solved ? "ปิดเคสแล้ว" : "รอสืบสวน") +
          "</span></div>" +
          "<h3>" +
          escapeHtml(inc.title) +
          "</h3>" +
          '<p class="muted-text">' +
          escapeHtml(inc.ticketText) +
          "</p>" +
          '<div class="zone-meta"><span>รางวัล +' +
          (inc.xpSolve + inc.xpDiag) +
          " XP</span><span>แจ้งเหตุ " +
          escapeHtml(inc.ticketTime) +
          "</span></div>" +
          '<button type="button" class="btn ' +
          (solved ? "btn-secondary" : "btn-primary") +
          ' btn-sm" data-open-inc="' +
          escapeHtml(inc.id) +
          '">' +
          (solved ? "เปิดทบทวนคดี #" + (idx + 1) : "รับเคสนี้") +
          "</button></div>"
        );
      })
      .join("");

    grid.querySelectorAll("[data-open-inc]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.activeIncidentId = btn.getAttribute("data-open-inc");
        state.activeIncidentTab = "terminal";
        state.browserHost = "rank0tech.ac.th";
        state.browserPath = "/";
        SOUND.playClick();
        saveState();
        renderIncidentsView();
        refreshVisualMonitors();
      });
    });
  }

  function renderIncidentWorkspace() {
    var incDef = getActiveIncidentDef();
    if (!incDef) return;
    var inc = state.incidentStates[incDef.id];
    var prog = state.incidentProgress[incDef.id];

    var topoTitle = byId("incident-topo-title");
    var badgeEl = byId("inc-badge");
    var diffEl = byId("inc-diff-badge");
    var titleEl = byId("inc-title");
    var ticketEl = byId("inc-ticket");
    var clueEl = byId("inc-clue-strip");
    var bodyEl = byId("incident-tab-body");
    var diagEl = byId("inc-diagnosis-mount");
    var verifyFb = byId("inc-verify-feedback");
    var nextBtn = byId("btn-inc-next");
    var hintBtn = byId("btn-inc-hint");
    var hintBox = byId("inc-hint-box");

    if (topoTitle) topoTitle.textContent = "Incident Architecture · " + incDef.code;
    if (badgeEl) badgeEl.textContent = incDef.code;
    if (diffEl) {
      diffEl.textContent = incDef.diffLabel;
      diffEl.className = "diff-badge is-" + incDef.difficulty;
    }
    if (titleEl) titleEl.textContent = incDef.title;
    if (ticketEl) {
      ticketEl.innerHTML =
        '<div class="ticket-head">แจ้งเหตุเมื่อ ' +
        escapeHtml(incDef.ticketTime) +
        "</div><div>" +
        escapeHtml(incDef.ticketText) +
        "</div>";
    }

    if (clueEl) {
      clueEl.innerHTML = (incDef.clues || [])
        .map(function (cl) {
          var found = !!(inc.discovered && inc.discovered[cl.id]);
          return (
            '<span class="clue-chip' +
            (found ? " is-found" : "") +
            '">' +
            (found ? CHECK_SVG : "<span>·</span>") +
            escapeHtml(cl.label) +
            "</span>"
          );
        })
        .join("");
    }

    var activeTab = state.activeIncidentTab || "terminal";
    ["terminal", "dns", "config", "controls"].forEach(function (tId) {
      var tb = byId("tab-inc-" + tId);
      if (tb) {
        tb.classList.toggle("is-active", activeTab === tId);
        tb.setAttribute("aria-selected", String(activeTab === tId));
      }
    });

    if (bodyEl) {
      bodyEl.innerHTML = "";
      if (activeTab === "terminal") {
        var incTokens = {
          groups: [
            { label: "คำสั่ง", kind: "cmd", tokens: ["nslookup", "ping", "tail", "service", "certbot", "nginx"] },
            { label: "ตัวเลือก", kind: "flag", tokens: ["renew", "status", "start", "-t", "-s", "reload"] },
            {
              label: "โดเมน / Log / บริการ",
              kind: "arg",
              tokens: ["rank0tech.ac.th", "library.rank0tech.ac.th", "sinfo.rank0tech.ac.th", "api.rank0tech.ac.th", "access.log", "error.log", "keepalived", "proxy-1", "web-2"]
            }
          ]
        };
        mountTerminal(bodyEl, incDef.id, inc.terminalLogs, incTokens, function (cmd) {
          handleIncidentTerminalCommand(incDef.id, cmd);
        });
      } else if (activeTab === "dns") {
        if (!Array.isArray(inc.dnsRecords) || inc.dnsRecords.length === 0) {
          inc.dnsRecords = createDefaultDnsRecords(inc.dnsIp || "203.0.113.10", incDef.id !== "inc-4");
        }
        mountDnsPanel(bodyEl, {
          panelId: incDef.id,
          records: inc.dnsRecords,
          rootIp: inc.dnsIp,
          onRerender: function () {
            renderIncidentWorkspace();
          },
          onChange: function (updatedRecords, savedRec) {
            inc.dnsRecords = updatedRecords;
            inc.discovered.dns = true;
            if (savedRec && savedRec.type === "A" && savedRec.name === "@") {
              inc.dnsIp = savedRec.content;
              pushDnsTrace("rank0tech.ac.th", inc.dnsIp);
              if (inc.dnsIp === "203.0.113.10") {
                triggerShieldFx("proxy-1", "DNS กู้คืน .10");
              } else {
                triggerImpactFx("DNS ชี้ผิด", "dns");
              }
            }
            SOUND.playClick();
            saveState();
            renderIncidentWorkspace();
            refreshVisualMonitors();
          }
        });
      } else if (activeTab === "config") {
        var xffBuilderCard = document.createElement("div");
        xffBuilderCard.className = "cmd-builder is-compact";
        xffBuilderCard.innerHTML =
          '<div class="cmd-builder-head"><span>ตัวประกอบคำสั่ง Header &amp; Compression (สำหรับ location / หรือ server)</span>' +
          '<div class="cmd-builder-actions">' +
          '<button type="button" class="btn btn-ghost btn-xs" id="inc-xff-undo">ลบชิ้นล่าสุด</button>' +
          '<button type="button" class="btn btn-ghost btn-xs" id="inc-xff-clear">ล้างช่อง</button>' +
          "</div></div>" +
          '<div class="cmd-token-group"><span class="cmd-group-label">คำสั่ง:</span>' +
          '<button type="button" class="cmd-token-btn is-cmd" data-inc-tok="proxy_set_header" data-inc-kind="cmd">proxy_set_header</button>' +
          '<button type="button" class="cmd-token-btn is-cmd" data-inc-tok="gzip" data-inc-kind="cmd">gzip</button>' +
          "</div>" +
          '<div class="cmd-token-group"><span class="cmd-group-label">Header / ค่า:</span>' +
          '<button type="button" class="cmd-token-btn is-flag" data-inc-tok="X-Forwarded-For" data-inc-kind="flag">X-Forwarded-For</button>' +
          '<button type="button" class="cmd-token-btn is-arg" data-inc-tok="$proxy_add_x_forwarded_for" data-inc-kind="arg">$proxy_add_x_forwarded_for</button>' +
          '<button type="button" class="cmd-token-btn is-arg" data-inc-tok="$remote_addr" data-inc-kind="arg">$remote_addr</button>' +
          '<button type="button" class="cmd-token-btn is-arg" data-inc-tok="on" data-inc-kind="arg">on</button>' +
          '<button type="button" class="cmd-token-btn is-semi" data-inc-tok=";" data-inc-kind="semi">;</button>' +
          "</div>" +
          '<div class="ctrl-row">' +
          '<input type="text" id="inc-xff-draft" class="code-input mono" placeholder="กดเลือกชิ้นคำสั่งด้านบน หรือพิมพ์บรรทัด Nginx แล้วกดแทรก" autocomplete="off">' +
          '<button type="button" class="btn btn-secondary btn-xs" id="inc-xff-insert">แทรกลง nginx.conf</button>' +
          "</div>";
        bodyEl.appendChild(xffBuilderCard);

        var cfgCard = document.createElement("div");
        cfgCard.className = "ctrl-card";
        cfgCard.innerHTML =
          '<div class="ctrl-row"><span class="ctrl-label">จับคู่ Virtual Host (<code>server_name</code>): <code>main-web:3000</code> · <code>library-svc:4000</code> · <code>register-svc:5000</code> · <code>offline-node:9999</code></span></div>' +
          '<label class="ctrl-label" for="inc-nginx-editor">แก้ไขไฟล์ <code>/etc/nginx/conf.d/rank0tech.conf</code>:</label>' +
          '<textarea id="inc-nginx-editor" class="code-editor" rows="15" spellcheck="false" aria-label="แก้ไขไฟล์ nginx.conf ของเคส"></textarea>' +
          '<div class="ctrl-row"><div class="choice-group">' +
          '<button type="button" class="btn btn-secondary btn-sm" id="inc-nginx-test">ทดสอบไวยากรณ์ (nginx -t)</button>' +
          '<button type="button" class="btn btn-primary btn-sm" id="inc-nginx-reload">Reload Nginx (-s reload)</button>' +
          "</div></div>";
        bodyEl.appendChild(cfgCard);

        var ed = cfgCard.querySelector("#inc-nginx-editor");
        ed.value = inc.configText || "";
        ed.addEventListener("input", function () {
          inc.configText = ed.value;
          inc.lastConfigErr = false;
          saveState();
        });

        var xffDraftInp = xffBuilderCard.querySelector("#inc-xff-draft");
        xffDraftInp.value = inc.xffBuilderDraft || "";
        xffDraftInp.addEventListener("input", function () {
          inc.xffBuilderDraft = xffDraftInp.value;
          saveState();
        });
        xffBuilderCard.querySelectorAll("[data-inc-tok]").forEach(function (tBtn) {
          tBtn.addEventListener("click", function () {
            var tok = tBtn.getAttribute("data-inc-tok") || "";
            var kind = tBtn.getAttribute("data-inc-kind") || "cmd";
            xffDraftInp.value = appendTerminalToken(xffDraftInp.value, tok, kind);
            inc.xffBuilderDraft = xffDraftInp.value;
            SOUND.playClick();
            saveState();
          });
        });
        xffBuilderCard.querySelector("#inc-xff-undo").addEventListener("click", function () {
          xffDraftInp.value = popLastTerminalToken(xffDraftInp.value);
          inc.xffBuilderDraft = xffDraftInp.value;
          SOUND.playClick();
          saveState();
        });
        xffBuilderCard.querySelector("#inc-xff-clear").addEventListener("click", function () {
          xffDraftInp.value = "";
          inc.xffBuilderDraft = "";
          SOUND.playClick();
          saveState();
        });
        xffBuilderCard.querySelector("#inc-xff-insert").addEventListener("click", function () {
          var snippet = String(xffDraftInp.value || "").trim();
          if (!snippet) return;
          if (/;\s*$/.test(snippet) === false) snippet += ";";
          var txt = ed.value || "";
          if (/^gzip\s+/i.test(snippet)) {
            if (/\bgzip\s+(?:on|off)\s*;/i.test(txt)) {
              txt = txt.replace(/\bgzip\s+(?:on|off)\s*;/i, snippet);
            } else {
              txt = txt.replace(/(server\s*\{[^\n]*\n)/i, "$1  " + snippet + "\n");
            }
          } else if (/(location\s+\/\s*\{[\s\S]*?)(\n\s*\})/i.test(txt)) {
            txt = txt.replace(/(location\s+\/\s*\{[\s\S]*?)(\n\s*\})/i, "$1\n    " + snippet + "$2");
          } else {
            txt += "\n" + snippet;
          }
          ed.value = txt;
          inc.configText = txt;
          xffDraftInp.value = "";
          inc.xffBuilderDraft = "";
          SOUND.playClick();
          saveState();
        });
        cfgCard.querySelector("#inc-nginx-test").addEventListener("click", function () {
          var resT = parseIncidentNginxConfig(inc.configText);
          if (resT.error) {
            inc.lastConfigErr = true;
            inc.lastConfigMsg = resT.error;
            SOUND.playQuizWrong();
          } else {
            inc.lastConfigErr = false;
            inc.lastConfigMsg = "nginx -t: syntax is ok (กด Reload Nginx เพื่อนำค่าไปใช้)";
            SOUND.playClick();
          }
          saveState();
          renderIncidentWorkspace();
        });
        cfgCard.querySelector("#inc-nginx-reload").addEventListener("click", function () {
          applyIncidentNginxConfig(incDef.id);
          renderIncidentWorkspace();
          refreshVisualMonitors();
        });

        if (inc.lastConfigMsg) {
          var cfgBanner = document.createElement("div");
          cfgBanner.className = "notice-banner " + (inc.lastConfigErr ? "is-err" : "is-ok");
          cfgBanner.textContent = inc.lastConfigMsg;
          bodyEl.appendChild(cfgBanner);
        }
      } else {
        var cCard = document.createElement("div");
        cCard.className = "ctrl-card";
        cCard.innerHTML =
          '<div class="ctrl-row"><span class="ctrl-label">ประตูหน้า &amp; Failover:</span>' +
          '<div class="choice-group">' +
          '<button type="button" class="btn btn-xs ' +
          (inc.proxy1Online ? "btn-primary" : "btn-danger") +
          '" id="inc-ctl-p1">Proxy-1: ' +
          (inc.proxy1Online ? "เปิด" : "ดับ") +
          "</button>" +
          '<button type="button" class="btn btn-xs ' +
          (inc.failoverEnabled ? "btn-primary" : "btn-ghost") +
          '" id="inc-ctl-fo">Keepalived VIP: ' +
          (inc.failoverEnabled ? "เปิด" : "ปิด") +
          "</button>" +
          '<button type="button" class="btn btn-xs ' +
          (!inc.tlsExpired ? "btn-primary" : "btn-danger") +
          '" id="inc-ctl-tls">' +
          (!inc.tlsExpired ? "TLS Cert: ปกติ" : "TLS หมดอายุ (กดต่ออายุ ACME)") +
          "</button></div></div>" +
          '<div class="ctrl-row"><span class="ctrl-label">ฟีเจอร์ป้องกัน &amp; ประสิทธิภาพ:</span>' +
          '<div class="choice-group">' +
          '<button type="button" class="btn btn-xs ' +
          (inc.healthCheck ? "btn-primary" : "btn-ghost") +
          '" id="inc-ctl-hc">Health Check: ' +
          (inc.healthCheck ? "เปิด" : "ปิด") +
          "</button>" +
          '<button type="button" class="btn btn-xs ' +
          (inc.cacheEnabled ? "btn-primary" : "btn-ghost") +
          '" id="inc-ctl-cache">Caching: ' +
          (inc.cacheEnabled ? "เปิด" : "ปิด") +
          "</button>" +
          '<button type="button" class="btn btn-xs ' +
          (inc.rateLimitEnabled ? "btn-primary" : "btn-ghost") +
          '" id="inc-ctl-rl">Rate Limit: ' +
          (inc.rateLimitEnabled ? "เปิด" : "ปิด") +
          "</button>" +
          '<button type="button" class="btn btn-xs ' +
          (inc.wafEnabled ? "btn-primary" : "btn-ghost") +
          '" id="inc-ctl-waf">WAF (Layer 7): ' +
          (inc.wafEnabled ? "เปิด" : "ปิด") +
          "</button>" +
          '<button type="button" class="btn btn-xs ' +
          (inc.gzipEnabled ? "btn-primary" : "btn-ghost") +
          '" id="inc-ctl-gzip">Gzip: ' +
          (inc.gzipEnabled ? "on" : "off") +
          "</button></div></div>" +
          '<div class="ctrl-row"><span class="ctrl-label">โหนดหลังบ้าน:</span>' +
          '<div class="choice-group">' +
          [0, 1, 2]
            .map(function (i) {
              var on = inc.webNodes && inc.webNodes[i];
              return (
                '<button type="button" class="btn btn-xs ' +
                (on ? "btn-primary" : "btn-danger") +
                '" data-inc-web="' +
                i +
                '">web-' +
                (i + 1) +
                ": " +
                (on ? "เปิด" : "ดับ") +
                "</button>"
              );
            })
            .join("") +
          "</div></div>";
        bodyEl.appendChild(cCard);

        function bindIncToggle(sel, fn) {
          var b = cCard.querySelector(sel);
          if (b) {
            b.addEventListener("click", function () {
              SOUND.playClick();
              fn();
              saveState();
              renderIncidentWorkspace();
              refreshVisualMonitors();
            });
          }
        }

        bindIncToggle("#inc-ctl-p1", function () {
          inc.proxy1Online = !inc.proxy1Online;
          inc.discovered.service = true;
        });
        bindIncToggle("#inc-ctl-fo", function () {
          inc.failoverEnabled = !inc.failoverEnabled;
          inc.discovered.service = true;
        });
        bindIncToggle("#inc-ctl-tls", function () {
          inc.tlsExpired = false;
          inc.discovered.headers = true;
        });
        bindIncToggle("#inc-ctl-hc", function () {
          inc.healthCheck = !inc.healthCheck;
        });
        bindIncToggle("#inc-ctl-cache", function () {
          inc.cacheEnabled = !inc.cacheEnabled;
        });
        bindIncToggle("#inc-ctl-rl", function () {
          inc.rateLimitEnabled = !inc.rateLimitEnabled;
        });
        bindIncToggle("#inc-ctl-waf", function () {
          inc.wafEnabled = !inc.wafEnabled;
        });
        bindIncToggle("#inc-ctl-gzip", function () {
          inc.gzipEnabled = !inc.gzipEnabled;
        });
        cCard.querySelectorAll("[data-inc-web]").forEach(function (wb) {
          wb.addEventListener("click", function () {
            var idx = parseInt(wb.getAttribute("data-inc-web"), 10);
            inc.webNodes[idx] = !inc.webNodes[idx];
            inc.discovered.service = true;
            SOUND.playClick();
            saveState();
            renderIncidentWorkspace();
            refreshVisualMonitors();
          });
        });
      }
    }

    if (diagEl && incDef.diagnosis) {
      diagEl.innerHTML = "";
      var diagStore = {};
      if (typeof prog.diagnosisAnswer === "number") {
        diagStore[incDef.diagnosis.id] = prog.diagnosisAnswer;
      }
      diagEl.appendChild(
        renderQuizCard(incDef.diagnosis, diagStore, function (_qId, chosen) {
          if (typeof prog.diagnosisAnswer === "number") return;
          prog.diagnosisAnswer = chosen;
          if (chosen === incDef.diagnosis.correctIndex) {
            SOUND.playQuizRight();
            awardXp("inc-diag:" + incDef.id, incDef.xpDiag || 40, "+" + (incDef.xpDiag || 40) + " XP · วินิจฉัยถูก", "ok");
          } else {
            SOUND.playQuizWrong();
          }
          saveState();
          renderIncidentWorkspace();
        })
      );
    }

    if (verifyFb) {
      if (inc.verifyMsg) {
        verifyFb.hidden = false;
        verifyFb.className = "notice-banner " + (inc.verifyOk ? "is-ok" : "is-warn");
        verifyFb.textContent = inc.verifyMsg;
      } else {
        verifyFb.hidden = true;
      }
    }

    if (nextBtn) {
      var listAll = DATA.incidents || [];
      var idxCurr = listAll.indexOf(incDef);
      nextBtn.hidden = prog.status !== "solved";
      nextBtn.textContent = idxCurr >= listAll.length - 1 ? "กลับรายการเคส" : "เคสถัดไป";
    }

    if (hintBtn && hintBox) {
      var hints = incDef.hints || [];
      var shown = Math.min(hints.length, prog.hintCount || 0);
      hintBtn.textContent = "ขอคำใบ้ (" + shown + "/" + hints.length + ")";
      hintBtn.disabled = shown >= hints.length;
      if (shown > 0) {
        hintBox.hidden = false;
        hintBox.innerHTML = hints
          .slice(0, shown)
          .map(function (h) {
            return "<div>" + escapeHtml(h) + "</div>";
          })
          .join("");
      } else {
        hintBox.hidden = true;
      }
    }
  }

  // Drawers & Modals
  function renderGlossary() {
    var body = byId("glossary-body");
    if (!body) return;
    body.innerHTML = DATA.gameMeta.glossary
      .map(function (g) {
        return '<div class="glossary-item"><strong>' + escapeHtml(g.term) + '</strong><p class="muted-text">' + escapeHtml(g.desc) + "</p></div>";
      })
      .join("");
  }

  function renderLogbook() {
    var body = byId("logbook-body");
    if (!body) return;
    body.innerHTML = DATA.crashCatalog
      .map(function (item) {
        var unlocked = state.unlockedCrashes.indexOf(item.id) !== -1;
        return (
          '<div class="logbook-card' +
          (unlocked ? "" : " is-locked") +
          '">' +
          '<div class="logbook-head">' +
          '<span class="logbook-code">' +
          escapeHtml(item.code) +
          " · " +
          escapeHtml(item.stageRef) +
          "</span>" +
          '<span class="severity-tag is-' +
          escapeHtml(item.severity) +
          '">' +
          (unlocked ? "ปลดล็อกแล้ว" : "ยังไม่พบอาการ") +
          "</span></div>" +
          "<strong>" +
          escapeHtml(unlocked ? item.title : "อาการเว็บล่มปริศนา (" + item.stageRef + ")") +
          "</strong>" +
          (unlocked
            ? '<p class="muted-text"><strong>อาการ:</strong> ' +
              escapeHtml(item.symptom) +
              "</p>" +
              '<p class="muted-text"><strong>สาเหตุ:</strong> ' +
              escapeHtml(item.cause) +
              "</p>" +
              '<p class="muted-text"><strong>ทางแก้:</strong> ' +
              escapeHtml(item.prevention) +
              "</p>"
            : '<p class="muted-text">ทดลองทำผิดพลาดหรือกดโจมตีใน ' + escapeHtml(item.stageRef) + " เพื่อเก็บข้อมูล</p>") +
          "</div>"
        );
      })
      .join("");
  }

  function exportSummaryJson() {
    var payload = {
      exportedAt: new Date().toISOString(),
      schemaVersion: DATA.schemaVersion,
      unlockedCrashes: state.unlockedCrashes,
      preTestAnswers: state.preTestAnswers,
      postTestAnswers: state.postTestAnswers,
      capstoneAnswers: state.capstoneAnswers,
      capstoneMotto: state.capstoneMotto,
      surveyRatings: state.surveyRatings,
      stageProgress: state.stageProgress,
      incidentProgress: state.incidentProgress
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "how-to-crash-summary.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    var fb = byId("export-feedback");
    if (fb) fb.textContent = "ดาวน์โหลดไฟล์ how-to-crash-summary.json เรียบร้อย";
  }

  // Global Event Binding
  function bindGlobalEvents() {
    var chk = byId("chk-disclaimer");
    if (chk) {
      chk.addEventListener("change", function () {
        state.disclaimerAccepted = chk.checked;
        saveState();
        renderLanding();
        renderStepper();
      });
    }

    var mapHeroBtn = byId("btn-open-map");
    if (mapHeroBtn) {
      mapHeroBtn.addEventListener("click", function () {
        if (!state.disclaimerAccepted) return;
        SOUND.playClick();
        setView("map");
      });
    }

    var mapTopBtn = byId("btn-map");
    if (mapTopBtn) {
      mapTopBtn.addEventListener("click", function () {
        if (!state.disclaimerAccepted || state.preTestStatus === "pending") return;
        SOUND.playClick();
        setView("map");
      });
    }

    var menuTrigger = byId("btn-topbar-menu");
    var menuPop = byId("topbar-menu-popover");
    var menuWrap = byId("topbar-menu-wrap");
    if (menuTrigger && menuPop) {
      menuTrigger.addEventListener("click", function (e) {
        e.stopPropagation();
        SOUND.playClick();
        setTopbarMenuOpen(menuPop.hidden);
      });
      document.addEventListener("click", function (e) {
        if (menuWrap && !menuPop.hidden && !menuWrap.contains(e.target)) {
          setTopbarMenuOpen(false);
        }
      });
    }

    var menuIncBtn = byId("btn-menu-incidents");
    if (menuIncBtn) {
      menuIncBtn.addEventListener("click", function () {
        if (!state.disclaimerAccepted || state.preTestStatus === "pending") return;
        SOUND.playClick();
        state.activeIncidentId = null;
        setView("incidents");
      });
    }

    var menuCrisisBtn = byId("btn-menu-crisis");
    if (menuCrisisBtn) {
      menuCrisisBtn.addEventListener("click", function () {
        if (!state.disclaimerAccepted || state.preTestStatus === "pending") return;
        SOUND.playClick();
        setView("crisis");
      });
    }

    var xrayStageBtn = byId("btn-xray-stage");
    if (xrayStageBtn) {
      xrayStageBtn.addEventListener("click", function () {
        SOUND.playClick();
        state.monitorTab = state.monitorTab === "xray" ? "browser" : "xray";
        saveState();
        renderMonitorTabs();
        renderXrayAndMetricsForCurrent(null, true);
      });
    }

    var xrayIncBtn = byId("btn-xray-inc");
    if (xrayIncBtn) {
      xrayIncBtn.addEventListener("click", function () {
        SOUND.playClick();
        state.incMonitorTab = state.incMonitorTab === "xray" ? "browser" : "xray";
        saveState();
        renderIncMonitorTabs();
        renderXrayAndMetricsForCurrent(null, true);
      });
    }

    var focusDiagBtn = byId("btn-focus-diagram");
    if (focusDiagBtn) {
      focusDiagBtn.addEventListener("click", function () {
        var stageSec = byId("view-stage");
        if (!stageSec || !stageSec.classList) return;
        SOUND.playClick();
        var focused = stageSec.classList.toggle("is-diagram-focus");
        focusDiagBtn.textContent = focused ? "แสดง 2 คอลัมน์" : "ขยายแผนผัง";
        focusDiagBtn.setAttribute("aria-pressed", String(focused));
      });
    }

    var expBrowserBtn = byId("btn-browser-expand");
    if (expBrowserBtn) {
      expBrowserBtn.addEventListener("click", function () {
        SOUND.playClick();
        state.browserExpanded = !state.browserExpanded;
        saveState();
        refreshVisualMonitors();
      });
    }

    var langThBtn = byId("btn-lang-th");
    var langEnBtn = byId("btn-lang-en");
    if (langThBtn) {
      langThBtn.addEventListener("click", function () {
        SOUND.playClick();
        switchLanguage("th");
      });
    }
    if (langEnBtn) {
      langEnBtn.addEventListener("click", function () {
        SOUND.playClick();
        switchLanguage("en");
      });
    }

    var soundBtn = byId("btn-sound");
    if (soundBtn) {
      soundBtn.addEventListener("click", function () {
        state.soundEnabled = state.soundEnabled === false;
        renderSoundToggle();
        saveState();
        if (state.soundEnabled) SOUND.playClick();
      });
    }

    var resumeBtn = byId("btn-resume-game");
    if (resumeBtn) {
      resumeBtn.addEventListener("click", function () {
        if (!state.disclaimerAccepted) return;
        SOUND.playClick();
        openStage(state.currentStageIndex || 0, state.activeSubPage || 0);
      });
    }

    var preBtn = byId("btn-start-pretest");
    if (preBtn) {
      preBtn.addEventListener("click", function () {
        if (!state.disclaimerAccepted) return;
        SOUND.playClick();
        setView("pretest");
      });
    }

    var preAccept = byId("btn-pretest-accept");
    if (preAccept) {
      preAccept.addEventListener("click", function () {
        SOUND.playClick();
        state.preTestStatus = "active";
        saveState();
        renderPreTest();
        renderStepper();
      });
    }

    var preDecline = byId("btn-pretest-decline");
    if (preDecline) {
      preDecline.addEventListener("click", function () {
        SOUND.playClick();
        state.preTestStatus = "skipped";
        saveState();
        setView("map");
      });
    }

    var preSkip = byId("btn-pretest-skip");
    if (preSkip) {
      preSkip.addEventListener("click", function () {
        SOUND.playClick();
        state.preTestStatus = "skipped";
        saveState();
        setView("map");
      });
    }

    var preCont = byId("btn-pretest-continue");
    if (preCont) {
      preCont.addEventListener("click", function () {
        SOUND.playClick();
        state.preTestStatus = "done";
        saveState();
        setView("map");
      });
    }

    var skipStageBtn = byId("btn-skip-stage");
    if (skipStageBtn) {
      skipStageBtn.addEventListener("click", function () {
        var stage = DATA.stages[state.currentStageIndex];
        if (!stage || !stage.skippable) return;
        state.stageProgress[stage.id].status = "skipped";
        saveState();
        if (state.currentStageIndex + 1 < DATA.stages.length) {
          openStage(state.currentStageIndex + 1, 0);
        } else {
          setView("summary");
        }
      });
    }

    var subPrev = byId("btn-sub-prev");
    if (subPrev) {
      subPrev.addEventListener("click", function () {
        if (state.activeSubPage > 0) {
          SOUND.playClick();
          state.activeSubPage -= 1;
          saveState();
          scrollToTop();
          renderStagePage();
          refreshVisualMonitors();
        }
      });
    }

    var subNext = byId("btn-sub-next");
    if (subNext) {
      subNext.addEventListener("click", function () {
        var stage = DATA.stages[state.currentStageIndex];
        var nextIdx = state.activeSubPage + 1;
        if (nextIdx < stage.subPages.length) {
          if (!canEnterSubPage(stage, nextIdx)) return;
          SOUND.playClick();
          state.activeSubPage = nextIdx;
          saveState();
          scrollToTop();
          renderStagePage();
          refreshVisualMonitors();
        } else {
          var prog = state.stageProgress[stage.id];
          var ready = prog.status === "skipped" || (objectivesDone(stage) && allStageQuizAnswered(stage));
          if (!ready) return;
          if (objectivesDone(stage) && allStageQuizAnswered(stage)) prog.status = "done";
          SOUND.playStageClear();
          saveState();
          if (state.currentStageIndex + 1 < DATA.stages.length) {
            openStage(state.currentStageIndex + 1, 0);
          } else {
            var postAllDone = DATA.postTest.every(function (q) {
              return typeof state.postTestAnswers[q.id] === "number";
            });
            if (!postAllDone) state.summaryStep = "posttest";
            saveState();
            setView("summary");
          }
        }
      });
    }

    var hintBtn = byId("btn-hint");
    if (hintBtn) {
      hintBtn.addEventListener("click", function () {
        var stage = DATA.stages[state.currentStageIndex];
        var sub = stage.subPages[state.activeSubPage];
        if (!sub || !sub.hints) return;
        var prog = state.stageProgress[stage.id];
        var key = stage.id + ":" + sub.id;
        var curr = (prog.hintIndex && prog.hintIndex[key]) || 0;
        if (curr < sub.hints.length) {
          prog.hintIndex[key] = curr + 1;
          saveState();
          renderHintArea(stage, sub);
        }
      });
    }

    var tabB = byId("tab-monitor-browser");
    var tabT = byId("tab-monitor-trace");
    var tabF = byId("tab-monitor-feed");
    var tabM = byId("tab-monitor-metrics");
    var tabX = byId("tab-monitor-xray");
    if (tabB) {
      tabB.addEventListener("click", function () {
        state.monitorTab = "browser";
        saveState();
        renderMonitorTabs();
        renderXrayAndMetricsForCurrent(null, true);
      });
    }
    if (tabT) {
      tabT.addEventListener("click", function () {
        state.monitorTab = "trace";
        saveState();
        renderMonitorTabs();
        renderXrayAndMetricsForCurrent(null, true);
      });
    }
    if (tabF) {
      tabF.addEventListener("click", function () {
        state.monitorTab = "feed";
        saveState();
        renderMonitorTabs();
        renderXrayAndMetricsForCurrent(null, true);
      });
    }
    if (tabM) {
      tabM.addEventListener("click", function () {
        state.monitorTab = "metrics";
        saveState();
        renderMonitorTabs();
        renderXrayAndMetricsForCurrent(null, true);
      });
    }
    if (tabX) {
      tabX.addEventListener("click", function () {
        state.monitorTab = "xray";
        saveState();
        renderMonitorTabs();
        renderXrayAndMetricsForCurrent(null, true);
      });
    }

    // Drawers & Modals
    var glDrawer = byId("glossary-drawer");
    var lbDrawer = byId("logbook-drawer");
    var rsModal = byId("reset-modal");
    var rsStageModal = byId("reset-stage-modal");

    byId("btn-glossary").addEventListener("click", function () {
      setTopbarMenuOpen(false);
      renderGlossary();
      glDrawer.hidden = false;
    });
    byId("btn-glossary-close").addEventListener("click", function () {
      glDrawer.hidden = true;
    });
    glDrawer.addEventListener("click", function (e) {
      if (e.target === glDrawer) glDrawer.hidden = true;
    });

    byId("btn-logbook").addEventListener("click", function () {
      setTopbarMenuOpen(false);
      renderLogbook();
      lbDrawer.hidden = false;
    });
    byId("btn-logbook-close").addEventListener("click", function () {
      lbDrawer.hidden = true;
    });
    lbDrawer.addEventListener("click", function (e) {
      if (e.target === lbDrawer) lbDrawer.hidden = true;
    });

    function openResetConfirm() {
      setTopbarMenuOpen(false);
      rsModal.hidden = false;
    }

    byId("btn-reset").addEventListener("click", openResetConfirm);
    byId("btn-summary-restart").addEventListener("click", openResetConfirm);
    byId("btn-reset-cancel").addEventListener("click", function () {
      rsModal.hidden = true;
    });
    rsModal.addEventListener("click", function (e) {
      if (e.target === rsModal) rsModal.hidden = true;
    });
    byId("btn-reset-confirm").addEventListener("click", function () {
      rsModal.hidden = true;
      stopSimulationLoop();
      pendingQuizChoices = {};
      pendingTerminalDrafts = {};
      var keepLang = state.lang || I18N.getLang();
      state = createInitialState();
      state.lang = keepLang;
      saveState();
      setView("landing");
    });

    var rsStageBtn = byId("btn-reset-stage");
    if (rsStageBtn && rsStageModal) {
      rsStageBtn.addEventListener("click", function () {
        SOUND.playClick();
        var st = DATA.stages[state.currentStageIndex];
        var desc = byId("reset-stage-modal-desc");
        if (desc && st) {
          desc.textContent =
            "คืนค่าอุปกรณ์ โหนด และการตั้งค่าในด่านที่ " +
            st.order +
            " กลับเป็นค่าเริ่มต้น (ภารกิจที่ผ่านแล้ว, XP, บันทึกเว็บล่ม และคำตอบ Quiz ที่ยืนยันแล้วจะไม่หาย)";
        }
        rsStageModal.hidden = false;
      });
    }
    var rsStageCancel = byId("btn-reset-stage-cancel");
    if (rsStageCancel && rsStageModal) {
      rsStageCancel.addEventListener("click", function () {
        rsStageModal.hidden = true;
      });
    }
    if (rsStageModal) {
      rsStageModal.addEventListener("click", function (e) {
        if (e.target === rsStageModal) rsStageModal.hidden = true;
      });
    }
    var rsStageConfirm = byId("btn-reset-stage-confirm");
    if (rsStageConfirm && rsStageModal) {
      rsStageConfirm.addEventListener("click", function () {
        rsStageModal.hidden = true;
        var st = DATA.stages[state.currentStageIndex];
        if (!st) return;
        SOUND.playClick();
        resetStageState(st.id);
        renderStagePage();
        refreshVisualMonitors();
        showToast("รีเซ็ตด่านที่ " + st.order + " แล้ว", "คืนค่าอุปกรณ์กลับเป็นค่าเริ่มต้นพร้อมทดลองใหม่", "accent");
      });
    }

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        setTopbarMenuOpen(false);
        glDrawer.hidden = true;
        lbDrawer.hidden = true;
        rsModal.hidden = true;
        if (rsStageModal) rsStageModal.hidden = true;
        setCrisisGuideOpen(false);
      }
    });

    // Summary Stepper Events
    var postNextBtn = byId("btn-posttest-next");
    if (postNextBtn) {
      postNextBtn.addEventListener("click", function () {
        var postOk = DATA.postTest.every(function (q) {
          return typeof state.postTestAnswers[q.id] === "number";
        });
        if (!postOk) return;
        SOUND.playClick();
        state.summaryStep = state.capstoneStatus !== "pending" ? "report" : "capstone-prompt";
        saveState();
        scrollToTop();
        renderSummary();
      });
    }

    var capAcceptBtn = byId("btn-capstone-accept");
    if (capAcceptBtn) {
      capAcceptBtn.addEventListener("click", function () {
        SOUND.playClick();
        state.capstoneStatus = "active";
        state.summaryStep = "capstone";
        saveState();
        scrollToTop();
        renderSummary();
      });
    }

    function skipCapstoneToReport() {
      SOUND.playClick();
      state.capstoneStatus = "skipped";
      state.summaryStep = "report";
      saveState();
      scrollToTop();
      renderSummary();
    }

    var capDeclineBtn = byId("btn-capstone-decline");
    if (capDeclineBtn) capDeclineBtn.addEventListener("click", skipCapstoneToReport);

    var capSkipBtn = byId("btn-capstone-skip");
    if (capSkipBtn) capSkipBtn.addEventListener("click", skipCapstoneToReport);

    var capFinishBtn = byId("btn-capstone-finish");
    if (capFinishBtn) {
      capFinishBtn.addEventListener("click", function () {
        var capOk = DATA.capstone.every(function (c) {
          return typeof state.capstoneAnswers[c.id] === "number";
        });
        if (!capOk) return;
        SOUND.playClick();
        state.capstoneStatus = "done";
        state.summaryStep = "report";
        saveState();
        scrollToTop();
        renderSummary();
      });
    }

    var reviewPostBtn = byId("btn-review-posttest");
    if (reviewPostBtn) {
      reviewPostBtn.addEventListener("click", function () {
        SOUND.playClick();
        state.summaryStep = "posttest";
        saveState();
        scrollToTop();
        renderSummary();
      });
    }

    var doCapBtn = byId("btn-do-capstone");
    if (doCapBtn) {
      doCapBtn.addEventListener("click", function () {
        SOUND.playClick();
        state.summaryStep = "capstone";
        saveState();
        scrollToTop();
        renderSummary();
      });
    }

    byId("btn-open-sandbox").addEventListener("click", function () {
      if (!allStagesDoneOrSkipped()) return;
      setView("sandbox");
    });
    var openIncBtn = byId("btn-open-incidents");
    if (openIncBtn) {
      openIncBtn.addEventListener("click", function () {
        SOUND.playClick();
        state.activeIncidentId = null;
        setView("incidents");
      });
    }
    byId("btn-sandbox-back").addEventListener("click", function () {
      state.summaryStep = "report";
      saveState();
      setView("summary");
    });
    byId("btn-export-json").addEventListener("click", exportSummaryJson);

    // Mystery Incident View Events
    var incBackBtn = byId("btn-inc-back-lobby");
    if (incBackBtn) {
      incBackBtn.addEventListener("click", function () {
        SOUND.playClick();
        state.activeIncidentId = null;
        saveState();
        renderIncidentsView();
      });
    }
    var incResetBtn = byId("btn-inc-reset");
    if (incResetBtn) {
      incResetBtn.addEventListener("click", function () {
        if (!state.activeIncidentId) return;
        SOUND.playClick();
        resetIncidentState(state.activeIncidentId);
        renderIncidentWorkspace();
        refreshVisualMonitors();
      });
    }
    ["terminal", "dns", "config", "controls"].forEach(function (tId) {
      var tb = byId("tab-inc-" + tId);
      if (tb) {
        tb.addEventListener("click", function () {
          SOUND.playClick();
          state.activeIncidentTab = tId;
          saveState();
          renderIncidentWorkspace();
        });
      }
    });
    var incMonB = byId("tab-inc-monitor-browser");
    var incMonT = byId("tab-inc-monitor-trace");
    var incMonM = byId("tab-inc-monitor-metrics");
    var incMonX = byId("tab-inc-monitor-xray");
    var incMonExp = byId("btn-inc-browser-expand");
    if (incMonB) {
      incMonB.addEventListener("click", function () {
        SOUND.playClick();
        state.incMonitorTab = "browser";
        saveState();
        renderIncMonitorTabs();
        renderXrayAndMetricsForCurrent(null, true);
      });
    }
    if (incMonT) {
      incMonT.addEventListener("click", function () {
        SOUND.playClick();
        state.incMonitorTab = "trace";
        var inc = state.activeIncidentId && state.incidentStates ? state.incidentStates[state.activeIncidentId] : null;
        if (inc && inc.discovered) {
          inc.discovered.headers = true;
          renderIncidentWorkspace();
        }
        saveState();
        renderIncMonitorTabs();
        refreshVisualMonitors();
      });
    }
    if (incMonM) {
      incMonM.addEventListener("click", function () {
        SOUND.playClick();
        state.incMonitorTab = "metrics";
        saveState();
        renderIncMonitorTabs();
        renderXrayAndMetricsForCurrent(null, true);
      });
    }
    if (incMonX) {
      incMonX.addEventListener("click", function () {
        SOUND.playClick();
        state.incMonitorTab = "xray";
        saveState();
        renderIncMonitorTabs();
        renderXrayAndMetricsForCurrent(null, true);
      });
    }
    if (incMonExp) {
      incMonExp.addEventListener("click", function () {
        SOUND.playClick();
        state.browserExpanded = !state.browserExpanded;
        saveState();
        refreshVisualMonitors();
      });
    }
    var incHintBtn = byId("btn-inc-hint");
    if (incHintBtn) {
      incHintBtn.addEventListener("click", function () {
        var incDef = getActiveIncidentDef();
        var prog = incDef && state.incidentProgress && state.incidentProgress[incDef.id];
        if (!incDef || !prog) return;
        var total = (incDef.hints || []).length;
        if ((prog.hintCount || 0) < total) {
          prog.hintCount = (prog.hintCount || 0) + 1;
          saveState();
          renderIncidentWorkspace();
        }
      });
    }
    var incVerifyBtn = byId("btn-inc-verify");
    if (incVerifyBtn) {
      incVerifyBtn.addEventListener("click", function () {
        var incDef = getActiveIncidentDef();
        var inc = incDef && state.incidentStates && state.incidentStates[incDef.id];
        var prog = incDef && state.incidentProgress && state.incidentProgress[incDef.id];
        if (!incDef || !inc || !prog) return;
        var resCheck = verifyIncidentRecovery(incDef, inc);
        if (!resCheck.ok) {
          prog.failCount = (prog.failCount || 0) + 1;
          SOUND.playQuizWrong();
          inc.verifyOk = false;
          inc.verifyMsg = "ยังแก้ไม่ครบ: " + resCheck.missing.join(" / ");
        } else if (typeof prog.diagnosisAnswer !== "number") {
          SOUND.playClick();
          inc.verifyOk = false;
          inc.verifyMsg = "กู้ระบบกลับมาปกติแล้ว กรุณายืนยันคำตอบสมมติฐานสาเหตุหลักด้านบนเพื่อปิดเคส";
        } else {
          prog.status = "solved";
          inc.verifyOk = true;
          inc.verifyMsg = "ปิดเคส " + incDef.code + " สำเร็จ ระบบกลับมาเสถียร 100%";
          SOUND.playStageClear();
          awardXp("inc:" + incDef.id, incDef.xpSolve || 80, "+" + (incDef.xpSolve || 80) + " XP · ปิดเคส " + incDef.code, "ok");
          showToast("ปิดเคส " + incDef.code + " สำเร็จ", incDef.title, "ok");
        }
        saveState();
        renderIncidentWorkspace();
        refreshVisualMonitors();
      });
    }
    var incNextBtn = byId("btn-inc-next");
    if (incNextBtn) {
      incNextBtn.addEventListener("click", function () {
        var listAll = DATA.incidents || [];
        var curr = listAll.indexOf(getActiveIncidentDef());
        SOUND.playClick();
        if (curr >= 0 && curr + 1 < listAll.length) {
          state.activeIncidentId = listAll[curr + 1].id;
          state.activeIncidentTab = "terminal";
          state.browserHost = "rank0tech.ac.th";
          state.browserPath = "/";
          saveState();
          scrollToTop();
          renderIncidentsView();
          refreshVisualMonitors();
        } else {
          state.activeIncidentId = null;
          saveState();
          scrollToTop();
          renderIncidentsView();
        }
      });
    }

    var crisisGuideBtn = byId("btn-crisis-guide");
    var crisisGuideCloseBtn = byId("btn-crisis-guide-close");
    var crisisGuideOkBtn = byId("btn-crisis-guide-ok");
    var crisisGuideBackdrop = byId("crisis-guide-card");
    var crisisStartBtn = byId("btn-crisis-start");
    var crisisPauseBtn = byId("btn-crisis-pause");
    var crisisResetBtn = byId("btn-crisis-reset");
    var crisisBackBtn = byId("btn-crisis-back-map");
    if (crisisGuideBtn) {
      crisisGuideBtn.addEventListener("click", function () {
        SOUND.playClick();
        setCrisisGuideOpen(true);
      });
    }
    if (crisisGuideCloseBtn) {
      crisisGuideCloseBtn.addEventListener("click", function () {
        SOUND.playClick();
        setCrisisGuideOpen(false);
      });
    }
    if (crisisGuideOkBtn) {
      crisisGuideOkBtn.addEventListener("click", function () {
        SOUND.playClick();
        setCrisisGuideOpen(false);
      });
    }
    if (crisisGuideBackdrop) {
      crisisGuideBackdrop.addEventListener("click", function (e) {
        if (e.target === crisisGuideBackdrop) {
          SOUND.playClick();
          setCrisisGuideOpen(false);
        }
      });
    }
    if (crisisStartBtn) {
      crisisStartBtn.addEventListener("click", function () {
        if (!FEAT) return;
        SOUND.playClick();
        setCrisisGuideOpen(false);
        hideCrisisAlertPopup();
        if (!crisisState || crisisState.finished) {
          crisisState = FEAT.createCrisisState();
        }
        crisisState.running = true;
        crisisState.paused = false;
        ensureCrisisLoop();
        renderCrisisView();
      });
    }
    if (crisisPauseBtn) {
      crisisPauseBtn.addEventListener("click", function () {
        if (!crisisState || !crisisState.running || crisisState.finished) return;
        SOUND.playClick();
        crisisState.paused = !crisisState.paused;
        renderCrisisView();
      });
    }
    if (crisisResetBtn) {
      crisisResetBtn.addEventListener("click", function () {
        if (!FEAT) return;
        SOUND.playClick();
        stopCrisisLoop();
        hideCrisisAlertPopup();
        crisisState = FEAT.createCrisisState();
        renderCrisisView();
      });
    }
    if (crisisBackBtn) {
      crisisBackBtn.addEventListener("click", function () {
        SOUND.playClick();
        stopCrisisLoop();
        hideCrisisAlertPopup();
        setView("map");
      });
    }
    var crisisAlertCloseBtn = byId("btn-crisis-alert-close");
    if (crisisAlertCloseBtn) {
      crisisAlertCloseBtn.addEventListener("click", function () {
        SOUND.playClick();
        hideCrisisAlertPopup();
      });
    }
  }

  function hideCrisisAlertPopup() {
    if (crisisAlertTimerId !== null) {
      global.clearTimeout(crisisAlertTimerId);
      crisisAlertTimerId = null;
    }
    var popup = byId("crisis-alert-popup");
    if (popup) popup.hidden = true;
  }

  function showCrisisAlertPopup(alertItem) {
    if (!alertItem) return;
    var popup = byId("crisis-alert-popup");
    if (!popup) return;
    var badgeEl = byId("crisis-alert-badge");
    var timeEl = byId("crisis-alert-time");
    var titleEl = byId("crisis-alert-title");
    var detailEl = byId("crisis-alert-detail");
    var sev = alertItem.severity || "err";
    if (badgeEl) badgeEl.textContent = sev === "warn" ? "คำเตือนระบบ" : "แจ้งเตือนเหตุฉุกเฉิน";
    if (timeEl) timeEl.textContent = alertItem.time || "";
    if (titleEl) titleEl.textContent = alertItem.title || "";
    if (detailEl) detailEl.textContent = alertItem.detail || "";
    popup.className = "crisis-alert-popup" + (sev === "warn" ? " is-warn" : sev === "critical" ? " is-critical" : "");
    popup.hidden = false;
    if (I18N && typeof I18N.isEn === "function" && I18N.isEn()) {
      I18N.applyDom(popup);
    }
    if (crisisAlertTimerId !== null) {
      global.clearTimeout(crisisAlertTimerId);
    }
    crisisAlertTimerId = global.setTimeout(function () {
      hideCrisisAlertPopup();
    }, 4200);
  }

  function setCrisisGuideOpen(open) {
    crisisGuideOpen = !!open && state.view === "crisis";
    var card = byId("crisis-guide-card");
    var btn = byId("btn-crisis-guide");
    if (card) card.hidden = !crisisGuideOpen;
    if (btn) btn.setAttribute("aria-expanded", String(crisisGuideOpen));
  }

  function stopCrisisLoop() {
    if (crisisIntervalId !== null) {
      global.clearInterval(crisisIntervalId);
      crisisIntervalId = null;
    }
    hideCrisisAlertPopup();
  }

  function ensureCrisisLoop() {
    stopCrisisLoop();
    if (!crisisState || !crisisState.running || crisisState.finished) return;
    crisisIntervalId = global.setInterval(function () {
      if (document.hidden || state.view !== "crisis" || !crisisState || !FEAT) return;
      if (crisisState.paused || crisisState.finished) return;
      var wasFinished = crisisState.finished;
      FEAT.tickCrisis(crisisState, 1);
      var alerts = crisisState.pendingAlerts ? crisisState.pendingAlerts.splice(0) : [];
      if (alerts.length > 0) {
        var latest = alerts[alerts.length - 1];
        showCrisisAlertPopup(latest);
        SOUND.playCrisisAlert(latest.severity);
      }
      if (!wasFinished && crisisState.finished) {
        stopCrisisLoop();
        recordCrisisBest(crisisState.gradeResult);
        SOUND.playStageClear();
      }
      renderCrisisView();
    }, 1000);
  }

  function recordCrisisBest(gradeRes) {
    if (!gradeRes) return;
    var rankOrder = { C: 1, B: 2, A: 3, S: 4 };
    var prev = state.crisisBest;
    var runs = prev && prev.runs ? prev.runs + 1 : 1;
    var betterGrade =
      !prev ||
      (rankOrder[gradeRes.grade] || 0) > (rankOrder[prev.grade] || 0) ||
      gradeRes.avgUptime > (prev.avgUptime || 0);
    state.crisisBest = {
      grade: betterGrade ? gradeRes.grade : prev.grade,
      avgUptime: betterGrade ? gradeRes.avgUptime : prev.avgUptime,
      registered: Math.max(prev ? prev.registered || 0 : 0, gradeRes.registered || 0),
      runs: runs
    };
    saveState();
  }

  function renderCrisisView() {
    if (!FEAT) return;
    if (!crisisState) {
      crisisState = FEAT.createCrisisState();
    }
    var c = crisisState;
    var sim = FEAT.evaluateCrisis(c);
    var avgUp = c.uptimeTicks > 0 ? Math.round(c.uptimeSum / c.uptimeTicks) : sim.uptimePct;

    var clockEl = byId("crisis-clock");
    var timerEl = byId("crisis-timer-left");
    var creditsEl = byId("crisis-credits");
    var uptimeEl = byId("crisis-uptime");
    var codeEl = byId("crisis-status-code");
    var regEl = byId("crisis-registered");
    var bestEl = byId("crisis-best-badge");
    if (clockEl) clockEl.textContent = FEAT.formatCrisisClock(c.elapsed);
    if (timerEl) timerEl.textContent = "เหลือ " + Math.max(0, FEAT.CRISIS_DURATION - Math.floor(c.elapsed)) + " วินาที";
    if (creditsEl) creditsEl.textContent = String(c.credits);
    if (uptimeEl) uptimeEl.textContent = avgUp + "%";
    if (codeEl) codeEl.textContent = c.tlsExpired ? "TLS Error" : sim.statusCode === 0 ? "0 Timeout" : "HTTP " + sim.statusCode;
    if (regEl) regEl.textContent = c.registeredCount + " คน";
    if (bestEl) {
      bestEl.textContent = state.crisisBest
        ? "สถิติสูงสุด: เกรด " + state.crisisBest.grade + " (" + state.crisisBest.avgUptime + "%)"
        : "ยังไม่เคยจบภารกิจ (0 XP)";
    }

    var startBtn = byId("btn-crisis-start");
    var pauseBtn = byId("btn-crisis-pause");
    if (startBtn) {
      startBtn.disabled = c.running && !c.finished;
      startBtn.textContent = c.finished ? "เล่นรอบใหม่ 90 วินาที" : c.running ? "กำลังจำลอง..." : "เริ่มจำลอง 90 วินาที";
    }
    if (pauseBtn) {
      pauseBtn.hidden = !c.running || c.finished;
      pauseBtn.textContent = c.paused ? "เล่นต่อ" : "พักเวลา";
    }

    setCrisisGuideOpen(crisisGuideOpen);

    var resBanner = byId("crisis-result-banner");
    if (resBanner) {
      if (c.finished && c.gradeResult) {
        resBanner.hidden = false;
        resBanner.className = "notice-banner crisis-result-banner " + (c.gradeResult.grade === "S" || c.gradeResult.grade === "A" ? "is-ok" : "is-warn");
        resBanner.innerHTML =
          "<strong>จบภารกิจ 90 วินาที: ได้เกรด " +
          escapeHtml(c.gradeResult.grade) +
          "</strong> · Uptime เฉลี่ย " +
          c.gradeResult.avgUptime +
          "% · ผู้ลงทะเบียนสำเร็จ " +
          c.gradeResult.registered +
          " คน (โหมดท้าทายอิสระ ไม่กระทบ XP หลัก)";
      } else {
        resBanner.hidden = true;
      }
    }

    var svgFrame = byId("crisis-svg-frame");
    if (svgFrame) {
      svgFrame.className = "svg-frame" + (c.running && !c.finished && (sim.statusCode !== 200 || sim.uptimePct < 100) ? " is-crisis-down" : "");
    }

    var svgEl = byId("crisis-topology-svg");
    if (svgEl) {
      TOPO.render(svgEl, FEAT.buildCrisisTopology(c), {
        onNodeClick: function (nodeId) {
          if (c.finished || c.paused) {
            SOUND.playQuizWrong();
            return;
          }
          if (nodeId === "proxy-1") {
            if (!c.proxy1Online) {
              var p1Res = FEAT.runCrisisAction(c, "restart-proxy1");
              if (p1Res.ok) SOUND.playObjective();
              else SOUND.playQuizWrong();
            } else {
              SOUND.playClick();
              c.proxy1Online = false;
            }
          } else if (nodeId.indexOf("web-") === 0) {
            var wi = parseInt(nodeId.split("-")[1], 10) - 1;
            if (wi >= 0 && wi < 4) {
              if (!c.webNodes[wi]) {
                var wRes = FEAT.runCrisisAction(c, "restart-web");
                if (wRes.ok) SOUND.playObjective();
                else SOUND.playQuizWrong();
              } else {
                SOUND.playClick();
                c.webNodes[wi] = false;
              }
            }
          }
          renderCrisisView();
        }
      });
      TOPO.setAmbientFlow(svgEl, FEAT.buildCrisisAmbientFlow(c));
    }

    var capEl = byId("crisis-topology-caption");
    if (capEl) {
      capEl.textContent = c.paused
        ? "กำลังพักเวลา · กดเล่นต่อเพื่อปรับระบบหรือซ่อม"
        : (sim.failReason || "คลัสเตอร์รองรับทราฟฟิกได้สมบูรณ์ (" + sim.effectiveIn + " req/s)");
    }

    var statusBanner = byId("crisis-status-banner");
    if (statusBanner) {
      statusBanner.className = "crisis-status-note " + (!c.paused && sim.statusCode === 200 && sim.uptimePct === 100 ? "is-ok" : "is-error");
      statusBanner.textContent = c.paused
        ? "กำลังพักเวลา · กดเล่นต่อเพื่อปรับระบบหรือซ่อม"
        : (sim.statusLabel + (sim.failReason ? " · " + sim.failReason : ""));
    }

    var strip = byId("crisis-telemetry-strip");
    if (strip) {
      strip.innerHTML =
        '<div class="telemetry-cell"><span class="telemetry-label">ทราฟฟิกรวม</span><span class="telemetry-val tabular">' +
        ((c.baseRps || 8) + (sim.botRps || 0)) +
        " req/s</span></div>" +
        '<div class="telemetry-cell"><span class="telemetry-label">โหลดหลังบ้าน</span><span class="telemetry-val tabular">' +
        sim.originLoad +
        " req/s</span></div>" +
        '<div class="telemetry-cell"><span class="telemetry-label">Proxy ที่ใช้งาน</span><span class="telemetry-val">' +
        escapeHtml(sim.activeProxy) +
        "</span></div>" +
        '<div class="telemetry-cell"><span class="telemetry-label">Cache</span><span class="telemetry-val">' +
        escapeHtml(sim.cacheStatus) +
        "</span></div>";
    }

    var metricsMount = byId("crisis-metrics-mount");
    if (metricsMount) {
      FEAT.renderMetricsPanel(metricsMount, c.metricHistory, {
        title: "กราฟสถานะคลัสเตอร์ระหว่างวันลงทะเบียน"
      });
    }

    var upgMount = byId("crisis-upgrades-mount");
    if (upgMount) {
      upgMount.innerHTML = FEAT.CRISIS_UPGRADES.map(function (u) {
        var bought = !!c.bought[u.id];
        var active = !!c.upgrades[u.id];
        var rec = u.id === "roundRobin" && !bought;
        var cls = "crisis-upgrade-btn" + (active ? " is-active" : "") + (bought ? " is-bought" : "") + (rec ? " is-recommended" : "");
        var statusTxt = !bought
          ? u.cost + " เครดิต" + (rec && c.elapsed === 0 ? " · แนะนำ" : "")
          : (active ? "เปิดใช้งานอยู่" : "ปิดอยู่ (คลิกเปิด)");
        return (
          '<button type="button" class="' + cls + '" data-crisis-upg="' + u.id + '" title="' + escapeHtml(u.desc) + '"' +
          ((!bought && c.credits < u.cost) || c.paused || c.finished ? " disabled" : "") + ">" +
            '<span class="crisis-upgrade-top"><span>' + escapeHtml(u.label) + "</span>" +
            '<span class="crisis-upgrade-cost">' + escapeHtml(statusTxt) + "</span></span>" +
            '<span class="crisis-upgrade-desc">' + escapeHtml(u.desc) + "</span>" +
          "</button>"
        );
      }).join("");
      upgMount.querySelectorAll("[data-crisis-upg]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-crisis-upg");
          var resUpg = FEAT.buyOrToggleCrisisUpgrade(c, id);
          if (resUpg.ok) SOUND.playObjective();
          else SOUND.playQuizWrong();
          renderCrisisView();
        });
      });
    }

    var actMount = byId("crisis-actions-mount");
    if (actMount) {
      var anyWebDown = !c.webNodes[0] || !c.webNodes[1] || !c.webNodes[2] || (c.upgrades.web4 && !c.webNodes[3]);
      var needed = {
        "restart-web": anyWebDown,
        "restart-proxy1": !c.proxy1Online,
        "renew-tls": !!c.tlsExpired,
        "fix-dns": !!c.dnsHijacked,
        "rollback-nginx": !!c.nginxBroken,
        "tighten-rl": !!(c.botFlood && c.botMutated)
      };
      actMount.innerHTML = (FEAT.CRISIS_ACTIONS || []).map(function (act) {
        var isNeed = !!needed[act.id];
        var cd = Math.ceil((c.cooldowns && c.cooldowns[act.id]) || 0);
        var canPay = c.credits >= act.cost;
        var disabled = !isNeed || cd > 0 || !canPay || c.paused || c.finished;
        var cls = "btn btn-xs crisis-act-btn " + (isNeed && !c.finished ? (cd > 0 ? "btn-secondary is-cooldown" : "is-urgent") : "btn-secondary");
        var lbl = act.label + (cd > 0 ? " (รอ " + cd + " วิ)" : " (-" + act.cost + ")");
        return (
          '<button type="button" class="' + cls + '" data-crisis-act="' + act.id + '"' +
          (disabled ? " disabled" : "") + ">" + escapeHtml(lbl) + "</button>"
        );
      }).join("");
      actMount.querySelectorAll("[data-crisis-act]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var actId = btn.getAttribute("data-crisis-act");
          var actRes = FEAT.runCrisisAction(c, actId);
          if (actRes.ok) SOUND.playObjective();
          else SOUND.playQuizWrong();
          renderCrisisView();
        });
      });
    }

    var coursesMount = byId("crisis-courses-mount");
    if (coursesMount) {
      coursesMount.innerHTML =
        '<div class="crisis-course-list">' +
        (c.courses || []).map(function (course) {
          return (
            '<div class="crisis-course-row">' +
              '<div class="crisis-course-meta">' +
                '<span class="crisis-course-name">' + escapeHtml(course.code + " " + course.title) + "</span>" +
                '<span class="crisis-course-seats">รับแล้ว ' + course.enrolled + " / เหลือ " + course.seatsLeft + " ที่นั่ง</span>" +
              "</div>" +
              '<progress class="crisis-course-progress" max="' + course.seatsTotal + '" value="' + course.enrolled + '"></progress>' +
            "</div>"
          );
        }).join("") +
        "</div>";
    }

    var logCountEl = byId("crisis-log-count");
    if (logCountEl) {
      logCountEl.textContent = (c.logs ? c.logs.length : 0) + " รายการ";
    }

    var logMount = byId("crisis-log-mount");
    if (logMount) {
      logMount.innerHTML = (c.logs || []).map(function (entry) {
        var lvlCls = entry.level === "err" ? "is-err" : entry.level === "warn" ? "is-warn" : entry.level === "ok" ? "is-ok" : "";
        return (
          '<div class="crisis-log-item ' + lvlCls + '">' +
            '<span class="crisis-log-time">' + escapeHtml(entry.time) + "</span>" +
            "<span>" + escapeHtml(entry.msg) + "</span>" +
          "</div>"
        );
      }).join("");
    }
  }

  function init() {
    I18N.setLang(state.lang === "en" ? "en" : "th");
    state.lang = I18N.getLang();
    bindGlobalEvents();
    renderLangToggle();
    renderSoundToggle();
    renderXpHud();
    updateTopbarLogbookCount();
    saveState();

    // Respect initial view restoration cleanly
    if (!state.disclaimerAccepted) {
      setView("landing");
    } else if (state.view === "pretest") {
      setView("pretest");
    } else if (state.view === "incidents" && state.preTestStatus !== "pending") {
      setView("incidents");
    } else if (state.view === "crisis" && state.preTestStatus !== "pending") {
      setView("crisis");
    } else if (state.view === "map" && state.preTestStatus !== "pending") {
      setView("map");
    } else if (state.view === "sandbox" && allStagesDoneOrSkipped()) {
      setView("sandbox");
    } else if (state.view === "summary" && allStagesDoneOrSkipped()) {
      setView("summary");
    } else if (state.view === "stage" && canOpenStage(state.currentStageIndex || 0)) {
      setView("stage");
    } else {
      setView("landing");
    }

    if (global.document && global.document.body) {
      I18N.applyDom(global.document.body);
      I18N.startObserver();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
