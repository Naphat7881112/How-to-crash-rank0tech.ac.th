(function (global) {
  "use strict";

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function resolveTarget(state) {
    var rawHost = String(state.browserHost || "rank0tech.ac.th").toLowerCase().trim() || "rank0tech.ac.th";
    var rawPath = state.browserPath || "/";
    var host = rawHost;
    var path = rawPath;

    if (rawHost === "rank0tech.ac.th") {
      if (rawPath === "/library") {
        host = "library.rank0tech.ac.th";
        path = "/";
      } else if (rawPath === "/register") {
        host = "sinfo.rank0tech.ac.th";
        path = "/";
      } else if (rawPath === "/api") {
        host = "api.rank0tech.ac.th";
        path = "/";
      }
    }

    var serviceKey =
      host === "library.rank0tech.ac.th"
        ? "library"
        : host === "sinfo.rank0tech.ac.th"
          ? "register"
          : host === "api.rank0tech.ac.th"
            ? "api"
            : "root";

    return {
      host: host,
      path: path,
      serviceKey: serviceKey,
      url: "https://" + host + (path === "/" ? "/" : path)
    };
  }

  function enrichResult(res, target, state, stageId) {
    var out = res || {};
    var inc =
      state.view === "incidents" && state.incidentStates
        ? state.incidentStates[state.activeIncidentId]
        : null;
    var sd = state.stageData || {};
    var s3 = sd.s3 || {};
    var s4 = sd.s4 || {};
    var sb = state.sandbox || {};
    var isPlainHttp = String(out.url || target.url || "").indexOf("http://") === 0 || (stageId === "stage-3" && s3.serverSlot !== "reverse");
    out.host = target.host;
    out.path = target.path;
    out.serviceKey = target.serviceKey;
    out.method = "GET";
    out.protocol = out.statusCode === 0 ? (out.outcome === "tls_expired" ? "TLS/ERR" : "TCP/ERR") : isPlainHttp ? "HTTP/1.1" : "HTTP/1.1 (TLS 1.3)";
    out.encoding = inc ? (inc.gzipEnabled ? "gzip" : "identity") : "gzip";
    out.wafStatus = inc ? (inc.wafEnabled ? "ON" : "OFF") : "PASS";
    out.xffStatus =
      state.view === "incidents" && inc
        ? inc.xffEnabled
          ? "ON"
          : "OFF"
        : state.view === "sandbox"
          ? sb.xffEnabled
            ? "ON"
            : "OFF"
          : stageId === "stage-4"
            ? s4.xffEnabled
              ? "ON"
              : "OFF"
            : "N/A";
    out.tlsStatus = isPlainHttp ? "None (Plain HTTP)" : inc ? (inc.tlsExpired ? "Expired (Handshake)" : "TLS 1.3") : "TLS 1.3";
    out.latencyMs =
      out.statusCode === 0 ? 0 : out.cacheStatus === "HIT" ? 4 : out.statusCode >= 500 ? 48 : 14;
    return out;
  }

  function evaluate(state) {
    var target = resolveTarget(state);
    var view = state.view || "stage";
    var stageIdx = typeof state.currentStageIndex === "number" ? state.currentStageIndex : 0;
    var stageList = (global.GAME_DATA && global.GAME_DATA.stages) || [];
    var stageId = stageList[stageIdx] ? stageList[stageIdx].id : "stage-" + (stageIdx + 1);
    var rawRes = evaluateInner(state, target, view, stageId);
    return enrichResult(rawRes, target, state, stageId);
  }

  function evaluateInner(state, target, view, stageId) {
    var path = target.path;
    var url = target.url;

    if (view === "sandbox") {
      return evaluateSandbox(state, target, url);
    }
    if (view === "incidents") {
      return evaluateIncident(state, target, url);
    }

    var sd = state.stageData || {};

    if (stageId === "stage-0") {
      return {
        statusCode: 200,
        statusLabel: "200 OK",
        url: url,
        uptimePct: 100,
        affectedStudents: 0,
        outcome: "ok",
        servedBy: "เซิร์ฟเวอร์มหาลัย (203.0.113.10)",
        cacheStatus: "MISS",
        failReason: "",
        logLine: "GET " + path + " -> DNS=203.0.113.10 -> 200 OK"
      };
    }

    if (stageId === "stage-1") {
      var s1 = sd.s1 || {};
      var dnsIp = s1.dnsIp || "203.0.113.99";
      if (dnsIp !== "203.0.113.10") {
        return {
          statusCode: 0,
          statusLabel: "ERR_CONNECTION_TIMED_OUT",
          url: url,
          uptimePct: 0,
          affectedStudents: 14200,
          outcome: "down",
          servedBy: dnsIp + " (ไม่มีเครื่องอยู่)",
          cacheStatus: "NONE",
          failReason: "DNS ของ rank0tech.ac.th ชี้ไปที่ " + dnsIp + " ซึ่งไม่มีเครื่องอยู่ เบราว์เซอร์จึงรอจนหมดเวลา (Timeout)",
          logLine: "GET " + path + " -> DNS=" + dnsIp + " -> TIMEOUT"
        };
      }
      return {
        statusCode: 200,
        statusLabel: "200 OK",
        url: url,
        uptimePct: 100,
        affectedStudents: 0,
        outcome: "ok",
        servedBy: "เซิร์ฟเวอร์มหาลัย (203.0.113.10)",
        cacheStatus: "MISS",
        failReason: "",
        logLine: "GET " + path + " -> DNS=203.0.113.10 -> 200 OK"
      };
    }

    if (stageId === "stage-2") {
      var s2 = sd.s2 || {};
      var mainUp = s2.mainWebOnline !== false;
      if (path === "/old-service" || !mainUp) {
        return {
          statusCode: 502,
          statusLabel: "502 Bad Gateway",
          url: url,
          uptimePct: path === "/old-service" && mainUp ? 84 : 0,
          affectedStudents: path === "/old-service" && mainUp ? 1900 : 14200,
          outcome: "bad_gateway",
          servedBy: path === "/old-service" ? "offline-node:9999 (ปิด)" : "main-web:3000 (ปิด)",
          cacheStatus: "NONE",
          failReason: "Proxy ติดต่อไปยังพอร์ตหลังบ้านไม่ได้เพราะโพรเซสปิดทำงาน",
          logLine: "GET " + path + " -> 502 Bad Gateway"
        };
      }
      if (path === "/secret-page") {
        return {
          statusCode: 404,
          statusLabel: "404 Not Found",
          url: url,
          uptimePct: mainUp ? 100 : 0,
          affectedStudents: mainUp ? 0 : 14200,
          outcome: "not_found",
          servedBy: "Proxy-1 -> main-web:3000",
          cacheStatus: "MISS",
          failReason: "ไม่พบเส้นทาง /secret-page บนเซิร์ฟเวอร์ (ระบบหลักยังปกติ)",
          logLine: "GET /secret-page -> 404 Not Found"
        };
      }
      return {
        statusCode: 200,
        statusLabel: "200 OK",
        url: url,
        uptimePct: 100,
        affectedStudents: 0,
        outcome: "ok",
        servedBy: "Proxy-1 -> main-web:3000",
        cacheStatus: "MISS",
        failReason: "",
        logLine: "GET " + path + " -> 200 OK"
      };
    }

    if (stageId === "stage-3") {
      var s3 = sd.s3 || {};
      var hasReverse = s3.serverSlot === "reverse";
      if (s3.directAttackExposed && !hasReverse) {
        return {
          statusCode: 503,
          statusLabel: "503 Origin Flooded",
          url: "http://203.0.113.11:3000" + path,
          uptimePct: 22,
          affectedStudents: 11100,
          outcome: "overload",
          servedBy: "203.0.113.11:3000 (เปิดโล่ง)",
          cacheStatus: "NONE",
          failReason: "บอทยิงตรงเข้าพอร์ต 3000 ของแอปหลังบ้านเพราะยังไม่มี Reverse Proxy กั้นหน้า",
          logLine: "DIRECT 203.0.113.11:3000 -> 503 Origin Flooded"
        };
      }
      if (!hasReverse) {
        return {
          statusCode: 200,
          statusLabel: "200 OK (หลังบ้านเปิดโล่ง)",
          url: "http://203.0.113.11:3000" + path,
          uptimePct: 76,
          affectedStudents: 2800,
          outcome: "warn_ok",
          servedBy: "203.0.113.11:3000 (ไม่มีด่านหน้า)",
          cacheStatus: "NONE",
          failReason: "IP สาธารณะของ Origin ถูกเปิดโล่งสู่ภายนอก เสี่ยงต่อการยิงตรงเข้าพอร์ต 3000",
          logLine: "GET " + path + " -> Direct Origin (Unprotected)"
        };
      }
      return {
        statusCode: 200,
        statusLabel: "200 OK (Protected)",
        url: url,
        uptimePct: 100,
        affectedStudents: 0,
        outcome: "ok",
        servedBy: "Reverse Proxy -> 10.0.1.11:3000 (ซ่อน IP จริง)",
        cacheStatus: "PASS",
        failReason: "",
        logLine: "GET " + path + " -> Reverse Proxy Shield -> 200 OK"
      };
    }

    if (stageId === "stage-4") {
      var s4 = sd.s4 || {};
      var routes = s4.appliedRoutes || { library: "library-svc:4000", register: "offline-node:9999" };
      if (s4.rateLimitEnabled && !s4.xffEnabled) {
        return {
          statusCode: 429,
          statusLabel: "429 Too Many Requests",
          url: url,
          uptimePct: 0,
          affectedStudents: 14200,
          outcome: "self_ban",
          servedBy: "10.0.1.2 (Proxy IP ถูกแบน)",
          cacheStatus: "BLOCKED",
          failReason: "เปิด Rate Limit โดยไม่ส่ง X-Forwarded-For ทำให้หลังบ้านแบนไอพีของ Reverse Proxy เอง",
          logLine: "GET " + target.host + " -> 429 Proxy Self-Ban (Missing XFF)"
        };
      }

      if (target.serviceKey === "library") {
        if (routes.library === "offline-node:9999") {
          return {
            statusCode: 502,
            statusLabel: "502 Bad Gateway",
            url: url,
            uptimePct: 60,
            affectedStudents: 5600,
            outcome: "bad_gateway",
            servedBy: "offline-node:9999",
            cacheStatus: "NONE",
            failReason: "Nginx ชี้ library.rank0tech.ac.th ไปยัง offline-node:9999 ที่ปิดอยู่",
            logLine: "GET library.rank0tech.ac.th -> 502 Bad Gateway (offline-node:9999)"
          };
        }
        if (routes.library !== "library-svc:4000") {
          return {
            statusCode: 200,
            statusLabel: "200 OK (ผิดบริการ)",
            url: url,
            uptimePct: 74,
            affectedStudents: 3200,
            outcome: "mismatch",
            servedBy: routes.library,
            cacheStatus: "PASS",
            failReason: "library.rank0tech.ac.th ถูกส่งไปที่ " + routes.library + " แทนที่จะเป็น library-svc:4000",
            logLine: "GET library.rank0tech.ac.th -> Misrouted to " + routes.library,
            mismatchTarget: routes.library
          };
        }
      }

      if (target.serviceKey === "register") {
        if (routes.register === "offline-node:9999") {
          return {
            statusCode: 502,
            statusLabel: "502 Bad Gateway",
            url: url,
            uptimePct: 58,
            affectedStudents: 6400,
            outcome: "bad_gateway",
            servedBy: "offline-node:9999",
            cacheStatus: "NONE",
            failReason: "Nginx ชี้ sinfo.rank0tech.ac.th ไปยัง offline-node:9999 จึงพ่น 502 เมื่อผู้ใช้เปิดหน้าลงทะเบียน",
            logLine: "GET sinfo.rank0tech.ac.th -> 502 Bad Gateway (offline-node:9999)"
          };
        }
        if (routes.register !== "register-svc:5000") {
          return {
            statusCode: 200,
            statusLabel: "200 OK (ผิดบริการ)",
            url: url,
            uptimePct: 74,
            affectedStudents: 3200,
            outcome: "mismatch",
            servedBy: routes.register,
            cacheStatus: "PASS",
            failReason: "sinfo.rank0tech.ac.th ถูกส่งไปที่ " + routes.register + " แทน register-svc:5000",
            logLine: "GET sinfo.rank0tech.ac.th -> Misrouted to " + routes.register,
            mismatchTarget: routes.register
          };
        }
      }

      var hasAnyBroken =
        routes.library !== "library-svc:4000" || routes.register !== "register-svc:5000";
      return {
        statusCode: 200,
        statusLabel: "200 OK",
        url: url,
        uptimePct: hasAnyBroken ? 65 : 100,
        affectedStudents: hasAnyBroken ? 4900 : 0,
        outcome: "ok",
        servedBy:
          target.serviceKey === "library"
            ? "library-svc:4000"
            : target.serviceKey === "register"
              ? "register-svc:5000"
              : "main-web:3000",
        cacheStatus: "PASS",
        failReason: "",
        logLine: "GET " + target.host + " -> 200 OK"
      };
    }

    if (stageId === "stage-5") {
      var s5 = sd.s5 || {};
      return evaluateCluster({
        url: url,
        path: path,
        lbMode: s5.lbMode || "single",
        healthCheck: !!s5.healthCheck,
        cacheEnabled: !!s5.cacheEnabled,
        rateLimitEnabled: !!s5.rateLimitEnabled,
        botFlood: !!s5.botFlood,
        baseRps: 6,
        webNodes: s5.webNodes || [true, true, true]
      });
    }

    if (stageId === "stage-6") {
      var s6 = sd.s6 || {};
      var p1 = s6.proxy1Online !== false;
      var p2 = !!s6.failoverEnabled;
      var nodes6 = s6.webNodes || [true, true, true];
      if (!p1 && !p2) {
        return {
          statusCode: 0,
          statusLabel: "ERR_CONNECTION_TIMED_OUT",
          url: url,
          uptimePct: 0,
          affectedStudents: 14200,
          outcome: "spof_down",
          servedBy: "VIP 203.0.113.10 (ไม่มี Proxy รับ)",
          cacheStatus: "NONE",
          failReason: "Proxy-1 ดับและไม่มี Proxy-2 + VIP มารับช่วงต่อ เกิด SPOF ล่มทั้งมหาลัย",
          logLine: "VIP 203.0.113.10 -> SPOF Blackout 100%"
        };
      }
      var upNodes = nodes6.filter(Boolean).length;
      if (upNodes === 0) {
        return {
          statusCode: 502,
          statusLabel: "502 Bad Gateway",
          url: url,
          uptimePct: 0,
          affectedStudents: 14200,
          outcome: "bad_gateway",
          servedBy: p1 ? "Proxy-1" : "Proxy-2",
          cacheStatus: "NONE",
          failReason: "คลัสเตอร์หลังบ้าน web-1..3 ดับทั้งหมด",
          logLine: "VIP -> All backends offline -> 502"
        };
      }
      var activeProxy = p1 ? "Proxy-1 (Active)" : "Proxy-2 (VIP Failover)";
      var degraded = upNodes < 3;
      return {
        statusCode: 200,
        statusLabel: degraded ? "200 OK (โหนดลดลง " + upNodes + "/3)" : "200 OK",
        url: url,
        uptimePct: 100,
        affectedStudents: 0,
        outcome: "ok",
        servedBy: activeProxy + " -> web คลัสเตอร์ (" + upNodes + "/3)",
        cacheStatus: "HIT",
        failReason: degraded ? "web บางตัวดับ แต่ Health Check พาผู้ใช้อ้อมไปเครื่องที่เหลือได้ เว็บจึงยังไม่ล่ม 100%" : "",
        logLine: "VIP 203.0.113.10 (" + activeProxy + ") -> 200 OK"
      };
    }

    return {
      statusCode: 200,
      statusLabel: "200 OK",
      url: url,
      uptimePct: 100,
      affectedStudents: 0,
      outcome: "ok",
      servedBy: "Proxy-1 (203.0.113.10)",
      cacheStatus: "PASS",
      failReason: "",
      logLine: "GET " + path + " -> 200 OK"
    };
  }

  function evaluateCluster(opts) {
    var nodes = opts.webNodes || [true, true, true];
    var upIndices = [];
    for (var i = 0; i < 3; i++) {
      if (nodes[i]) upIndices.push(i);
    }

    var botRps = opts.botFlood ? 12 : 0;
    var totalIn = opts.baseRps + botRps;
    var postRateLimit = opts.botFlood && opts.rateLimitEnabled ? opts.baseRps : totalIn;
    var originLoad = opts.cacheEnabled
      ? Math.max(1, Math.round(postRateLimit * 0.42 * 10) / 10)
      : postRateLimit;

    if (upIndices.length === 0) {
      return {
        statusCode: 502,
        statusLabel: "502 Bad Gateway",
        url: opts.url,
        uptimePct: 0,
        affectedStudents: 14200,
        outcome: "bad_gateway",
        servedBy: "ไม่มีโหนดหลังบ้านออนไลน์",
        cacheStatus: "NONE",
        failReason: "web-1, web-2, web-3 ออฟไลน์ทั้งหมด",
        logLine: "All origin servers down -> 502",
        loads: [0, 0, 0],
        originLoad: originLoad
      };
    }

    if (opts.lbMode === "single") {
      var w1Up = !!nodes[0];
      var load1 = w1Up ? originLoad : 0;
      if (!w1Up) {
        return {
          statusCode: 502,
          statusLabel: "502 Bad Gateway",
          url: opts.url,
          uptimePct: 0,
          affectedStudents: 14200,
          outcome: "bad_gateway",
          servedBy: "web-1 (ปิดทำงาน)",
          cacheStatus: opts.cacheEnabled ? "MISS" : "NONE",
          failReason: "โหมด Single Backend ชี้ไปที่ web-1 เพียงเครื่องเดียวและเครื่องนั้นดับอยู่",
          logLine: "Single Backend web-1 offline -> 502",
          loads: [0, 0, 0],
          originLoad: originLoad
        };
      }
      if (load1 > 4) {
        return {
          statusCode: 503,
          statusLabel: "503 Service Unavailable",
          url: opts.url,
          uptimePct: 20,
          affectedStudents: 11400,
          outcome: "overload",
          servedBy: "web-1 (" + load1 + "/4 req/s ล้น)",
          cacheStatus: opts.cacheEnabled ? "BYPASS" : "NONE",
          failReason: "โหลด " + load1 + " req/s เทลง web-1 เครื่องเดียวเกินกำลัง 4 req/s",
          logLine: "web-1 overloaded (" + load1 + "/4 req/s) -> 503",
          loads: [load1, 0, 0],
          originLoad: originLoad
        };
      }
      return {
        statusCode: 200,
        statusLabel: "200 OK",
        url: opts.url,
        uptimePct: 100,
        affectedStudents: 0,
        outcome: "ok",
        servedBy: "web-1 (" + load1 + "/4 req/s)",
        cacheStatus: opts.cacheEnabled ? "HIT" : "MISS",
        failReason: "",
        logLine: "web-1 served " + load1 + " req/s -> 200 OK",
        loads: [load1, 0, 0],
        originLoad: originLoad
      };
    }

    // Round Robin mode
    var routedPool = opts.healthCheck ? upIndices : [0, 1, 2];
    var perSlot = originLoad / routedPool.length;
    var loads = [0, 0, 0];
    var droppedToDead = 0;

    routedPool.forEach(function (idx) {
      if (nodes[idx]) {
        loads[idx] = Math.round(perSlot * 10) / 10;
      } else {
        droppedToDead += 1;
      }
    });

    var anyOverload = loads.some(function (l) {
      return l > 4;
    });

    if (anyOverload) {
      return {
        statusCode: 503,
        statusLabel: "503 Overload (Bot/Traffic Flood)",
        url: opts.url,
        uptimePct: 16,
        affectedStudents: 12100,
        outcome: "overload",
        servedBy: "Cluster (" + originLoad + " req/s > ความจุ)",
        cacheStatus: opts.cacheEnabled ? "PARTIAL" : "MISS",
        failReason: "ทราฟฟิกรวมเกินความจุคลัสเตอร์ที่รับได้ (" + (upIndices.length * 4) + " req/s) ต้องเปิด Caching + Rate Limiting",
        logLine: "Cluster overload (" + originLoad + " req/s) -> 503",
        loads: loads,
        originLoad: originLoad
      };
    }

    if (droppedToDead > 0) {
      var alivePct = Math.round(((routedPool.length - droppedToDead) / routedPool.length) * 100);
      return {
        statusCode: 502,
        statusLabel: "502 Intermittent (" + alivePct + "% ผ่าน)",
        url: opts.url,
        uptimePct: alivePct,
        affectedStudents: Math.round(14200 * (droppedToDead / routedPool.length)),
        outcome: "partial_502",
        servedBy: "Round Robin (ไม่เปิด Health Check)",
        cacheStatus: opts.cacheEnabled ? "HIT" : "MISS",
        failReason: "มีโหนดดับแต่ยังไม่เปิด Health Check ทำให้คำขอ " + Math.round((droppedToDead / routedPool.length) * 100) + "% โดน 502",
        logLine: "Round Robin hit offline node -> 502 (" + alivePct + "% up)",
        loads: loads,
        originLoad: originLoad
      };
    }

    return {
      statusCode: 200,
      statusLabel: "200 OK",
      url: opts.url,
      uptimePct: 100,
      affectedStudents: 0,
      outcome: "ok",
      servedBy: "Cluster Round Robin (" + upIndices.length + "/3 โหนด)",
      cacheStatus: opts.cacheEnabled ? "HIT" : "PASS",
      failReason: "",
      logLine: "Cluster healthy (" + originLoad + " req/s) -> 200 OK",
      loads: loads,
      originLoad: originLoad
    };
  }

  function evaluateSandbox(state, target, url) {
    var sb = state.sandbox || {};
    var path = target.path;
    if (sb.dnsIp !== "203.0.113.10") {
      return {
        statusCode: 0,
        statusLabel: "ERR_CONNECTION_TIMED_OUT",
        url: url,
        uptimePct: 0,
        affectedStudents: 14200,
        outcome: "down",
        servedBy: sb.dnsIp + " (DNS ชี้ผิด)",
        cacheStatus: "NONE",
        failReason: "DNS ชี้ไปที่ " + sb.dnsIp + " ไม่มีบริการตอบรับ",
        logLine: "Sandbox DNS=" + sb.dnsIp + " -> CONNECTION TIMED OUT",
        loads: [0, 0, 0]
      };
    }

    var p1 = sb.proxy1Online !== false;
    var p2 = !!sb.proxy2Online && !!sb.failoverEnabled;
    if (!p1 && !p2) {
      return {
        statusCode: 0,
        statusLabel: "ERR_CONNECTION_TIMED_OUT (SPOF)",
        url: url,
        uptimePct: 0,
        affectedStudents: 14200,
        outcome: "spof_down",
        servedBy: "ไม่มี Reverse Proxy ทำงาน",
        cacheStatus: "NONE",
        failReason: "Proxy-1 ดับและ Failover ไม่ทำงาน",
        logLine: "Sandbox SPOF Blackout 100%",
        loads: [0, 0, 0]
      };
    }

    if (sb.rateLimitEnabled && !sb.xffEnabled) {
      return {
        statusCode: 429,
        statusLabel: "429 Proxy Self-Ban",
        url: url,
        uptimePct: 0,
        affectedStudents: 14200,
        outcome: "self_ban",
        servedBy: "10.0.1.2 (Proxy โดนแบนตัวเอง)",
        cacheStatus: "BLOCKED",
        failReason: "เปิด Rate Limiting แต่ปิด X-Forwarded-For ทำให้ผู้ใช้ทุกคนติด 429",
        logLine: "Sandbox 429 Proxy Self-Ban",
        loads: [0, 0, 0]
      };
    }

    if (sb.nginxBroken && target.serviceKey === "register") {
      return {
        statusCode: 502,
        statusLabel: "502 Bad Gateway",
        url: url,
        uptimePct: 60,
        affectedStudents: 5600,
        outcome: "bad_gateway",
        servedBy: "offline-node:9999",
        cacheStatus: "NONE",
        failReason: "ซับโดเมน sinfo.rank0tech.ac.th ถูกชี้ไปที่ offline-node:9999",
        logLine: "Sandbox GET sinfo.rank0tech.ac.th -> 502",
        loads: [0, 0, 0]
      };
    }

    var res = evaluateCluster({
      url: url,
      path: path,
      lbMode: sb.lbMode || "round_robin",
      healthCheck: sb.healthCheck !== false,
      cacheEnabled: !!sb.cacheEnabled,
      rateLimitEnabled: !!sb.rateLimitEnabled,
      botFlood: !!sb.botFlood,
      baseRps: typeof sb.trafficRps === "number" ? sb.trafficRps : 4,
      webNodes: sb.webNodes || [true, true, true]
    });
    if (res.statusCode === 200) {
      res.servedBy = (p1 ? "Proxy-1" : "Proxy-2 (VIP Failover)") + " -> " + res.servedBy;
    }
    return res;
  }

  function evaluateIncident(state, target, url) {
    var path = target.path;
    var map = state.incidentStates || {};
    var inc = map[state.activeIncidentId];
    if (!inc) {
      return {
        statusCode: 200,
        statusLabel: "200 OK",
        url: url,
        uptimePct: 100,
        affectedStudents: 0,
        outcome: "ok",
        servedBy: "Proxy-1 -> Cluster (3/3)",
        cacheStatus: "HIT",
        failReason: "",
        logLine: "Incident monitor ready",
        loads: [2, 2, 2]
      };
    }

    if (inc.dnsIp !== "203.0.113.10") {
      return {
        statusCode: 0,
        statusLabel: "ERR_CONNECTION_TIMED_OUT",
        url: url,
        uptimePct: 0,
        affectedStudents: 14200,
        outcome: "down",
        servedBy: inc.dnsIp + " (ไม่มีเครื่องทำงานอยู่)",
        cacheStatus: "NONE",
        failReason: "DNS ของ rank0tech.ac.th ชี้ไปที่ " + inc.dnsIp + " ซึ่งไม่มีเครื่องทำงานอยู่ คำขอจึงรอจนหมดเวลา (Timeout)",
        logLine: "Incident DNS=" + inc.dnsIp + " -> CONNECTION TIMED OUT",
        loads: [0, 0, 0]
      };
    }

    var p1 = inc.proxy1Online !== false;
    var p2 = !!inc.failoverEnabled;
    if (!p1 && !p2) {
      return {
        statusCode: 0,
        statusLabel: "ERR_CONNECTION_TIMED_OUT (SPOF)",
        url: url,
        uptimePct: 0,
        affectedStudents: 14200,
        outcome: "spof_down",
        servedBy: "ไม่มี Reverse Proxy ทำงาน",
        cacheStatus: "NONE",
        failReason: "Proxy-1 หยุดทำงานและไม่มี Proxy-2 + VIP รับช่วงต่อ (SPOF)",
        logLine: "Incident SPOF Blackout 100%",
        loads: [0, 0, 0]
      };
    }

    var activeProxy = p1 ? "Proxy-1" : "Proxy-2 (VIP Failover)";

    if (inc.tlsExpired) {
      return {
        statusCode: 0,
        statusLabel: "ERR_CERT_DATE_INVALID",
        url: url,
        uptimePct: 0,
        affectedStudents: 14200,
        outcome: "tls_expired",
        servedBy: activeProxy + " (TLS หมดอายุ)",
        cacheStatus: "NONE",
        failReason: "ใบรับรอง HTTPS/TLS ที่ Reverse Proxy หมดอายุ เบราว์เซอร์ปฏิเสธตั้งแต่ TLS Handshake",
        logLine: "Incident TLS cert expired -> TLS Handshake Failed (ERR_CERT_DATE_INVALID)",
        loads: [0, 0, 0]
      };
    }

    if (inc.rateLimitEnabled && !inc.xffEnabled) {
      return {
        statusCode: 429,
        statusLabel: "429 Proxy Self-Ban",
        url: url,
        uptimePct: 0,
        affectedStudents: 14200,
        outcome: "self_ban",
        servedBy: "10.0.1.2 (Proxy โดนแบนตัวเอง)",
        cacheStatus: "BLOCKED",
        failReason: "เปิด Rate Limiting แต่ไม่ส่งต่อ X-Forwarded-For ทำให้ผู้ใช้ทุกคนติด 429",
        logLine: "Incident 429 Proxy Self-Ban",
        loads: [0, 0, 0]
      };
    }

    var routes = inc.routes || { library: "library-svc:4000", register: "register-svc:5000" };
    if (target.serviceKey === "register") {
      if (routes.register === "offline-node:9999") {
        return {
          statusCode: 502,
          statusLabel: "502 Bad Gateway",
          url: url,
          uptimePct: 58,
          affectedStudents: 6400,
          outcome: "bad_gateway",
          servedBy: "offline-node:9999",
          cacheStatus: "NONE",
          failReason: "Nginx ชี้ sinfo.rank0tech.ac.th ไปยัง offline-node:9999 จึงพ่น 502 Bad Gateway",
          logLine: "Incident GET sinfo.rank0tech.ac.th -> 502 Bad Gateway",
          loads: [0, 0, 0]
        };
      }
      if (routes.register !== "register-svc:5000") {
        return {
          statusCode: 200,
          statusLabel: "200 OK (ผิดบริการ)",
          url: url,
          uptimePct: 74,
          affectedStudents: 3200,
          outcome: "mismatch",
          servedBy: routes.register,
          cacheStatus: "PASS",
          failReason: "sinfo.rank0tech.ac.th ถูกส่งไปที่ " + routes.register + " แทน register-svc:5000",
          logLine: "Incident GET sinfo.rank0tech.ac.th -> Misrouted to " + routes.register,
          mismatchTarget: routes.register,
          loads: [2, 0, 0]
        };
      }
    }

    if (target.serviceKey === "library") {
      if (routes.library === "offline-node:9999") {
        return {
          statusCode: 502,
          statusLabel: "502 Bad Gateway",
          url: url,
          uptimePct: 60,
          affectedStudents: 5800,
          outcome: "bad_gateway",
          servedBy: "offline-node:9999",
          cacheStatus: "NONE",
          failReason: "Nginx ชี้ library.rank0tech.ac.th ไปยัง offline-node:9999 จึงพ่น 502 Bad Gateway",
          logLine: "Incident GET library.rank0tech.ac.th -> 502 Bad Gateway",
          loads: [0, 0, 0]
        };
      }
      if (routes.library !== "library-svc:4000") {
        return {
          statusCode: 200,
          statusLabel: "200 OK (ผิดบริการ)",
          url: url,
          uptimePct: 74,
          affectedStudents: 3200,
          outcome: "mismatch",
          servedBy: routes.library,
          cacheStatus: "PASS",
          failReason: "library.rank0tech.ac.th ถูกส่งไปที่ " + routes.library + " แทน library-svc:4000",
          logLine: "Incident GET library.rank0tech.ac.th -> Misrouted to " + routes.library,
          mismatchTarget: routes.library,
          loads: [2, 0, 0]
        };
      }
    }

    if (target.serviceKey === "api" && !inc.wafEnabled) {
      return {
        statusCode: 200,
        statusLabel: "200 OK (WAF ช่องโหว่)",
        url: url,
        uptimePct: 68,
        affectedStudents: 4100,
        outcome: "warn_waf",
        servedBy: activeProxy + " -> api-svc (ไร้ WAF)",
        cacheStatus: inc.cacheEnabled ? "HIT" : "MISS",
        failReason: "พบคำขอ SQL Injection ทะลุถึง api.rank0tech.ac.th เพราะยังไม่เปิด WAF (Layer 7)",
        logLine: "Incident GET api.rank0tech.ac.th -> SQLi bypassed without WAF",
        loads: [2, 2, 2]
      };
    }

    var res = evaluateCluster({
      url: url,
      path: path,
      lbMode: "round_robin",
      healthCheck: !!inc.healthCheck,
      cacheEnabled: !!inc.cacheEnabled,
      rateLimitEnabled: !!inc.rateLimitEnabled,
      botFlood: !!inc.botFlood,
      baseRps: 6,
      webNodes: inc.webNodes || [true, true, true]
    });

    if (res.statusCode === 200) {
      res.servedBy = activeProxy + " -> " + res.servedBy;
      if (!inc.wafEnabled) {
        res.uptimePct = 84;
        res.affectedStudents = 2100;
        res.failReason = "ระบบยังไม่เปิด WAF ป้องกันการโจมตี Layer 7 บน api.rank0tech.ac.th";
      } else if (!inc.gzipEnabled) {
        res.uptimePct = 88;
        res.affectedStudents = 1600;
        res.failReason = "ยังไม่เปิด Gzip Compression ทำให้ส่งไฟล์ขนาดใหญ่โดยไม่บีบอัด";
      } else if (state.activeIncidentId === "inc-4" && !inc.cacheEnabled) {
        res.uptimePct = 90;
        res.affectedStudents = 1200;
        res.failReason = "Cache ยัง MISS ทุกคำขอ โหลดจึงตกไปที่หลังบ้านทั้งหมด";
      }
    }
    return res;
  }

  function renderErrorBody(res) {
    var displayHost = res.host || "rank0tech.ac.th";
    if (res.outcome === "tls_expired") {
      return (
        '<div class="sim-err-page is-fatal">' +
        '<div class="sim-err-code">ERR_CERT_DATE_INVALID</div>' +
        "<h4>การเชื่อมต่อไม่ปลอดภัย (ใบรับรอง TLS หมดอายุ)</h4>" +
        "<p>ใบรับรอง HTTPS ของ <code>" + escapeHtml(displayHost) + "</code> หมดอายุที่ Reverse Proxy เบราว์เซอร์จึงตัดการเชื่อมต่อตั้งแต่ชั้น TLS Handshake (ไม่ได้รับรหัส HTTP) ต่ออายุด้วยคำสั่ง <code>certbot renew</code> หรือปุ่ม ACME ในแผงระบบ</p>" +
        '<div class="sim-err-cause">สาเหตุจำลอง: ' + escapeHtml(res.failReason) + "</div>" +
        "</div>"
      );
    }

    if (res.statusCode === 0) {
      return (
        '<div class="sim-err-page is-fatal">' +
        '<div class="sim-err-code">' + escapeHtml(res.statusLabel || "ERR_CONNECTION_TIMED_OUT") + "</div>" +
        '<h4>ไม่สามารถเข้าถึงเว็บไซต์นี้ได้</h4>' +
        "<p>เบราว์เซอร์ไม่สามารถเชื่อมต่อกับ <code>" + escapeHtml(displayHost) + "</code></p>" +
        '<div class="sim-err-cause">สาเหตุจำลอง: ' + escapeHtml(res.failReason) + "</div>" +
        "</div>"
      );
    }

    var heading =
      res.statusCode === 502
        ? "502 Bad Gateway"
        : res.statusCode === 503
          ? "503 Service Unavailable"
          : res.statusCode === 429
            ? "429 Too Many Requests"
            : "404 Not Found";

    var sub =
      res.statusCode === 502
        ? "ประตูหน้าบ้าน (Nginx Reverse Proxy) ไม่ได้รับคำตอบจากบริการหลังบ้าน"
        : res.statusCode === 503
          ? "คลัสเตอร์เซิร์ฟเวอร์รับโหลดไม่ไหว โปรดกระจายโหลดหรือเปิด Caching / Rate Limiting"
          : res.statusCode === 429
            ? "คำขอถูกระงับชั่วคราวเนื่องจาก Rate Limiting (ตรวจเช็ก X-Forwarded-For)"
            : "ไม่พบหน้าเว็บหรือไฟล์ตามพาธที่คุณระบุบนเซิร์ฟเวอร์";

    return (
      '<div class="sim-err-page">' +
      '<div class="sim-err-code">' + heading + "</div>" +
      "<p>" + escapeHtml(sub) + "</p>" +
      '<div class="sim-err-cause">' + escapeHtml(res.failReason) + "</div>" +
      '<div class="sim-err-sig">nginx/rank0tech-edge · ' + escapeHtml(res.servedBy) + "</div>" +
      "</div>"
    );
  }

  function renderPortalBody(target, res) {
    if (res.outcome === "mismatch") {
      return (
        '<div class="sim-mismatch-banner">' +
        "ส่งคำขอมาที่โดเมน <code>" + escapeHtml(target.host) + "</code> แต่ Nginx ดันส่งต่อไปที่ <code>" +
        escapeHtml(res.mismatchTarget) + "</code> จึงเปิดผิดระบบ" +
        "</div>" +
        renderPortalHome(false)
      );
    }

    if (target.serviceKey === "library") {
      return (
        '<div class="sim-subpage">' +
        '<div class="sim-subpage-head">' +
        '<span class="sim-orange-tag">library-svc:4000</span>' +
        "<h4>สำนักหอสมุด มหาวิทยาลัยเทคโนโลยีอันดับ 0 ของประเทศไทย</h4>" +
        "</div>" +
        '<div class="sim-lib-list">' +
        '<div class="sim-lib-item"><strong>Computer Networking: Top-Down</strong><span>ชั้น 4 · ว่าง 3 เล่ม</span></div>' +
        '<div class="sim-lib-item"><strong>High Performance Nginx & Proxy</strong><span>E-Book · ออนไลน์</span></div>' +
        '<div class="sim-lib-item"><strong>Site Reliability Engineering</strong><span>ชั้น 3 · ว่าง 1 เล่ม</span></div>' +
        "</div>" +
        "</div>"
      );
    }

    if (target.serviceKey === "register") {
      return (
        '<div class="sim-subpage">' +
        '<div class="sim-subpage-head">' +
        '<span class="sim-orange-tag">register-svc:5000</span>' +
        "<h4>ระบบลงทะเบียนเรียนออนไลน์ (sinfo.rank0tech.ac.th)</h4>" +
        "</div>" +
        '<table class="sim-reg-table">' +
        "<thead><tr><th>รหัสวิชา</th><th>รายวิชา</th><th>ที่นั่ง</th><th>สถานะ</th></tr></thead>" +
        "<tbody>" +
        "<tr><td>CPE 101</td><td>Computer Programming for Engineers</td><td>45/60</td><td><span class='sim-ok-dot'>เปิดรับ</span></td></tr>" +
        "<tr><td>CPE 102</td><td>Engineering Exploration</td><td>42/60</td><td><span class='sim-ok-dot'>เปิดรับ</span></td></tr>" +
        "<tr><td>CPE 111</td><td>Discrete Mathematics for Computer Engineers</td><td>54/60</td><td><span class='sim-warn-dot'>ใกล้เต็ม</span></td></tr>" +
        "<tr><td>MTH 10101</td><td>Limit, Continuity, and Derivatives</td><td>58/60</td><td><span class='sim-warn-dot'>ใกล้เต็ม</span></td></tr>" +
        "<tr><td>MTH 10102</td><td>Integrals</td><td>36/60</td><td><span class='sim-ok-dot'>เปิดรับ</span></td></tr>" +
        "</tbody>" +
        "</table>" +
        "</div>"
      );
    }

    if (target.serviceKey === "api") {
      var wafBadge =
        res.outcome === "warn_waf"
          ? '<div class="sim-warn-banner">WAF ALERT: พบคำขอ ?id=1 OR 1=1 ทะลุถึง api.rank0tech.ac.th เพราะยังไม่เปิด WAF</div>'
          : '<div class="sim-api-ok">WAF Layer 7: ป้องกัน SQLi/XSS บน api.rank0tech.ac.th เรียบร้อย</div>';
      return (
        wafBadge +
        '<div class="sim-subpage">' +
        '<div class="sim-subpage-head">' +
        '<span class="sim-orange-tag">api-svc:6000</span>' +
        "<h4>API Gateway Response</h4>" +
        "</div>" +
        '<div class="sim-api-box">{ "service": "rank0tech-api", "status": "online", "cache": "' +
        escapeHtml(res.cacheStatus) +
        '" }</div>' +
        "</div>"
      );
    }

    return renderPortalHome(res.outcome === "warn_ok");
  }

  function renderPortalHome(showExposedWarn) {
    var warnHtml = showExposedWarn
      ? '<div class="sim-warn-banner">คำเตือนโครงสร้าง: ขณะนี้พอร์ต 203.0.113.11:3000 เปิดโล่งสู่ภายนอก ยังไม่มี Reverse Proxy กั้นหน้า</div>'
      : "";

    return (
      warnHtml +
      '<div class="sim-uni-hero">' +
      '<div class="sim-uni-hero-text">' +
      '<div class="sim-uni-eyebrow">พอร์ทัลกลางมหาวิทยาลัย · ปีการศึกษาจำลอง</div>' +
      "<h4>มหาวิทยาลัยเทคโนโลยีอันดับ 0 ของประเทศไทย</h4>" +
      "<p>ศูนย์รวมระบบลงทะเบียน ห้องสมุด และประกาศวิชาการ ภายใต้สถาปัตยกรรม Subdomain &amp; Reverse Proxy</p>" +
      "</div>" +
      '<button type="button" class="sim-uni-cta" data-sim-host="sinfo.rank0tech.ac.th" data-sim-path="/">เปิดระบบลงทะเบียน</button>' +
      "</div>" +
      '<div class="sim-uni-tiles">' +
      '<button type="button" class="sim-uni-tile" data-sim-host="sinfo.rank0tech.ac.th" data-sim-path="/"><strong>ลงทะเบียนเรียน</strong><span>sinfo.rank0tech.ac.th</span></button>' +
      '<button type="button" class="sim-uni-tile" data-sim-host="library.rank0tech.ac.th" data-sim-path="/"><strong>สำนักหอสมุด</strong><span>library.rank0tech.ac.th</span></button>' +
      '<button type="button" class="sim-uni-tile" data-sim-host="rank0tech.ac.th" data-sim-path="/old-service"><strong>ระบบเก่าย้ายพอร์ต</strong><span>/old-service</span></button>' +
      '<button type="button" class="sim-uni-tile" data-sim-host="rank0tech.ac.th" data-sim-path="/secret-page"><strong>หน้าทดสอบ 404</strong><span>/secret-page</span></button>' +
      "</div>" +
      '<div class="sim-uni-news">' +
      '<div class="sim-news-card"><strong>ประกาศเปิดระบบลงทะเบียนรอบแรก</strong><span>คลัสเตอร์หลักพร้อมรับโหลดผ่าน Reverse Proxy</span></div>' +
      '<div class="sim-news-card"><strong>คู่มือเฝ้าระวังเว็บล่ม</strong><span>ตรวจ DNS, Virtual Host และ VIP Failover</span></div>' +
      "</div>"
    );
  }

  function compactServiceLabel(target) {
    if (target.serviceKey === "library") return "สำนักหอสมุด · library.rank0tech.ac.th";
    if (target.serviceKey === "register") return "ระบบลงทะเบียนเรียน · sinfo.rank0tech.ac.th";
    if (target.serviceKey === "api") return "API Gateway · api.rank0tech.ac.th";
    if (target.path === "/old-service") return "ระบบเก่า · " + target.host + "/old-service";
    if (target.path === "/secret-page") return "เส้นทางทดสอบ · " + target.host + "/secret-page";
    return "มหาวิทยาลัยเทคโนโลยีอันดับ 0 ของประเทศไทย";
  }

  function render(mountEl, state, evalResult, callbacks) {
    if (!mountEl) return;
    var target = resolveTarget(state);
    var res = evalResult || evaluate(state);
    callbacks = callbacks || {};

    var stageIdx = typeof state.currentStageIndex === "number" ? state.currentStageIndex : 0;
    var stageList = (global.GAME_DATA && global.GAME_DATA.stages) || [];
    var stageId = stageList[stageIdx] ? stageList[stageIdx].id : "";
    var expanded = !!state.browserExpanded || state.view === "sandbox";

    var pillClass =
      res.statusCode === 200
        ? res.outcome === "warn_ok" || res.outcome === "mismatch" || res.outcome === "warn_waf"
          ? "is-warn"
          : "is-ok"
        : res.statusCode === 404
          ? "is-warn"
          : "is-err";

    var showSubdomainTabs =
      expanded ||
      state.view === "incidents" ||
      state.view === "sandbox" ||
      stageId === "stage-4";

    var hostTabs = [
      { host: "rank0tech.ac.th", path: "/", label: "rank0tech.ac.th" },
      { host: "library.rank0tech.ac.th", path: "/", label: "library.rank0tech.ac.th" },
      { host: "sinfo.rank0tech.ac.th", path: "/", label: "sinfo.rank0tech.ac.th" }
    ];
    if (state.view === "incidents") {
      hostTabs.push({ host: "api.rank0tech.ac.th", path: "/", label: "api.rank0tech.ac.th" });
    }

    var pathTabsHtml = showSubdomainTabs
      ? '<div class="sim-path-tabs">' +
        hostTabs
          .map(function (t) {
            var active = target.host === t.host && target.path === "/" ? " is-active" : "";
            return (
              '<button type="button" class="sim-path-tab' +
              active +
              '" data-sim-host="' +
              escapeHtml(t.host) +
              '" data-sim-path="' +
              escapeHtml(t.path) +
              '">' +
              escapeHtml(t.label) +
              "</button>"
            );
          })
          .join("") +
        '<span class="sim-served-meta">' +
        escapeHtml(res.servedBy) +
        "</span>" +
        "</div>"
      : "";

    var isPortalOk = res.statusCode === 200;
    var compactSummary = "";
    if (!expanded) {
      var hasIssue = !isPortalOk || res.outcome === "warn_ok" || res.outcome === "mismatch" || res.outcome === "warn_waf";
      var issueCls = !isPortalOk || res.outcome === "mismatch" || res.outcome === "warn_waf" ? "is-err" : hasIssue ? "is-warn" : "is-ok";
      var compactMsg = hasIssue && res.failReason ? res.failReason : compactServiceLabel(target);
      compactSummary =
        '<div class="sim-compact-body ' +
        issueCls +
        '">' +
        '<div class="sim-compact-left">' +
        '<span class="sim-portal-mark">#0</span>' +
        '<span class="sim-compact-title">' +
        escapeHtml(compactMsg) +
        "</span>" +
        "</div>" +
        '<button type="button" class="sim-expand-inline" data-sim-expand="1">ดูหน้าเว็บเต็ม</button>' +
        "</div>";
    }

    var bodyContent = isPortalOk ? renderPortalBody(target, res) : renderErrorBody(res);

    mountEl.innerHTML =
      '<div class="sim-browser-chrome' +
      (expanded ? "" : " is-compact") +
      '">' +
      '<div class="sim-browser-bar">' +
      '<div class="sim-url-box" title="' +
      escapeHtml(res.url) +
      '">' +
      '<span class="sim-lock-dot ' +
      pillClass +
      '"></span>' +
      '<span class="sim-url-text">' +
      escapeHtml(res.url) +
      "</span>" +
      "</div>" +
      '<span class="sim-status-pill ' +
      pillClass +
      '">' +
      escapeHtml(res.statusLabel) +
      "</span>" +
      '<button type="button" class="sim-refresh-btn" data-sim-refresh="1" aria-label="รีเฟรชหน้าเว็บจำลอง">โหลดซ้ำ</button>' +
      "</div>" +
      pathTabsHtml +
      (expanded
        ? '<div class="sim-viewport">' +
          '<header class="sim-portal-header">' +
          '<div class="sim-portal-brand">' +
          '<span class="sim-portal-mark">#0</span>' +
          "<span>มหาวิทยาลัยเทคโนโลยีอันดับ 0 ของประเทศไทย</span>" +
          "</div>" +
          '<nav class="sim-portal-nav">' +
          '<button type="button" data-sim-host="rank0tech.ac.th" data-sim-path="/">หน้าหลัก</button>' +
          '<button type="button" data-sim-host="library.rank0tech.ac.th" data-sim-path="/">หอสมุด</button>' +
          '<button type="button" data-sim-host="sinfo.rank0tech.ac.th" data-sim-path="/">ลงทะเบียน</button>' +
          "</nav>" +
          "</header>" +
          '<div class="sim-portal-body">' +
          bodyContent +
          "</div>" +
          "</div>"
        : compactSummary) +
      "</div>";

    mountEl.querySelectorAll("[data-sim-host], [data-sim-path], [data-sim-nav]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var nextHost = btn.getAttribute("data-sim-host") || "rank0tech.ac.th";
        var nextPath = btn.getAttribute("data-sim-path") || btn.getAttribute("data-sim-nav") || "/";
        if (typeof callbacks.onNavigate === "function") {
          callbacks.onNavigate({ host: nextHost, path: nextPath });
        }
      });
    });

    var expBtn = mountEl.querySelector("[data-sim-expand]");
    if (expBtn) {
      expBtn.addEventListener("click", function () {
        if (typeof callbacks.onToggleExpand === "function") {
          callbacks.onToggleExpand();
        }
      });
    }

    var refBtn = mountEl.querySelector("[data-sim-refresh]");
    if (refBtn) {
      refBtn.addEventListener("click", function () {
        if (typeof callbacks.onRefresh === "function") {
          callbacks.onRefresh(target.path, target.host);
        }
      });
    }
  }

  function renderTrace(mountEl, traceList) {
    if (!mountEl) return;
    var rows = Array.isArray(traceList) ? traceList : [];
    if (rows.length === 0) {
      mountEl.innerHTML =
        '<div class="trace-empty">ยังไม่มีคำขอเครือข่าย ลองกดโหลดซ้ำหรือสั่งคำสั่งในเทอร์มินัลเพื่อดูสถานะและ Header</div>';
      return;
    }

    var bodyHtml = rows
      .slice(0, 10)
      .map(function (row) {
        var statusCls =
          row.badgeType === "dns"
            ? "is-dns"
            : row.statusCode === 200 && row.outcome !== "mismatch" && row.outcome !== "warn_waf"
              ? "is-ok"
              : row.statusCode === 404 || row.outcome === "warn_ok"
                ? "is-warn"
                : "is-err";
        var metaText =
          row.badgeType === "dns" || row.badgeType === "ping"
            ? row.servedBy || "-"
            : (row.servedBy || "-") +
              " · TLS:" +
              (row.tlsStatus || "TLS 1.3") +
              " · Cache:" +
              (row.cacheStatus || "NONE") +
              " · Gzip:" +
              (row.encoding === "gzip" ? "on" : "identity") +
              " · WAF:" +
              (row.wafStatus || "PASS") +
              " · XFF:" +
              (row.xffStatus || "N/A");
        return (
          "<tr>" +
          '<td class="trace-ts">' + escapeHtml(row.ts || "") + "</td>" +
          '<td class="trace-host">' + escapeHtml(row.target || "") + "</td>" +
          '<td><span class="trace-badge ' + statusCls + '">' + escapeHtml(row.statusText || "") + "</span></td>" +
          '<td class="trace-meta">' + escapeHtml(metaText) + "</td>" +
          "</tr>"
        );
      })
      .join("");

    mountEl.innerHTML =
      '<div class="trace-wrap">' +
      '<table class="trace-table">' +
      "<thead><tr><th>เวลา</th><th>ปลายทาง</th><th>ผลลัพธ์</th><th>Upstream &amp; Headers</th></tr></thead>" +
      "<tbody>" +
      bodyHtml +
      "</tbody></table></div>";
  }

  global.BrowserPreview = {
    evaluate: evaluate,
    render: render,
    renderTrace: renderTrace
  };
})(window);
