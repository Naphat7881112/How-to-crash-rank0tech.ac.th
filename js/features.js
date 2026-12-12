(function (global) {
  "use strict";

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function resolveStage4Target(host, routes) {
    var h = host || "rank0tech.ac.th";
    var r = routes || { main: "main-web:3000", library: "library-svc:4000", register: "register-svc:5000" };
    var targetStr = r.main || "main-web:3000";
    if (h.indexOf("library.") === 0) targetStr = r.library || "library-svc:4000";
    else if (h.indexOf("sinfo.") === 0) targetStr = r.register || "register-svc:5000";

    var nodeId = "offline-node";
    if (targetStr === "main-web:3000" || targetStr === "10.0.1.11:3000") nodeId = "main-web";
    else if (targetStr === "library-svc:4000" || targetStr === "10.0.1.12:4000") nodeId = "library-svc";
    else if (targetStr === "register-svc:5000" || targetStr === "10.0.1.13:5000") nodeId = "register-svc";

    var dstIp = "10.0.1.99:9999";
    if (nodeId === "main-web") dstIp = "10.0.1.11:3000";
    else if (nodeId === "library-svc") dstIp = "10.0.1.12:4000";
    else if (nodeId === "register-svc") dstIp = "10.0.1.13:5000";
    else if (targetStr && targetStr !== "offline-node:9999") {
      dstIp = targetStr.indexOf(":") === -1 ? targetStr + ":80" : targetStr;
    }

    return { nodeId: nodeId, targetStr: targetStr, dstIp: dstIp };
  }

  function firstHealthyWeb(nodes) {
    var arr = nodes || [true, true, true];
    for (var i = 0; i < arr.length; i += 1) {
      if (arr[i]) return i;
    }
    return 0;
  }

  function makeHop(step, title, from, to, packetType, statusBadge, summary, fields) {
    return {
      step: step,
      title: title,
      from: from,
      to: to,
      packetType: packetType,
      statusBadge: statusBadge,
      summary: summary,
      fields: fields
    };
  }

  function buildPacketXraySteps(state, evalRes, mode) {
    var s = state || {};
    var res = evalRes || {};
    var statusStr = String(res.statusCode || 200) + (res.statusCode === 0 ? " (Timeout)" : "");
    var host = s.browserHost || "rank0tech.ac.th";
    var path = s.browserPath || "/";
    var clientIp = "198.51.100.42";
    var proxyPub = "203.0.113.10";
    var proxyPriv = "10.0.1.2";

    if (mode === "incident") {
      var data = global.GAME_DATA || {};
      var incDef = (data.incidents || []).filter(function (c) {
        return c.id === s.activeIncidentId;
      })[0];
      var inc = incDef && s.incidentStates ? s.incidentStates[incDef.id] : null;
      if (incDef && inc) {
        if (incDef.layout === "routing") {
          var tInc = resolveStage4Target(host, inc.routes);
          var okRoute = tInc.nodeId !== "offline-node";
          return [
            makeHop(1, "คำขอเข้า Nginx Virtual Host", "client", "proxy-1", "HTTPS Request", "accent",
              "ไคลเอนต์ส่งคำขอ HTTPS มายัง Nginx โดยแนบ Header Host เพื่อแยกบริการปลายทาง",
              {
                "Src IP": clientIp + ":51402",
                "Dst IP:Port": proxyPub + ":443",
                "Protocol": "HTTP/1.1 (TLS 1.3 GET " + path + ")",
                "Host": host,
                "X-Forwarded-For": "-",
                "X-Cache": "BYPASS",
                "TLS": "TLS 1.3 Valid",
                "Status Code": "รอส่งต่อภายใน"
              }),
            makeHop(2, "ส่งต่อตาม server_name ไปยัง " + tInc.targetStr, "proxy-1", tInc.nodeId, "Proxy Pass", okRoute ? "ok" : "error",
              okRoute ? "Nginx จับคู่ Host " + host + " และส่งต่อไปยังพอร์ตภายในพร้อม XFF" : "Nginx ชี้เส้นทางไปยังพอร์ตที่ปิดอยู่",
              {
                "Src IP": proxyPriv,
                "Dst IP:Port": tInc.dstIp,
                "Protocol": "HTTP/1.1 Internal",
                "Host": host,
                "X-Forwarded-For": clientIp,
                "X-Forwarded-Proto": "https",
                "X-Cache": "PASS",
                "TLS": "Terminated at Proxy",
                "Status Code": okRoute ? "เชื่อมสำเร็จ" : "ECONNREFUSED"
              }),
            makeHop(3, okRoute ? "ผลลัพธ์จากหลังบ้านกลับมาที่ Proxy" : "พอร์ตปิด ตอบ TCP RST กลับ Proxy", tInc.nodeId, "proxy-1",
              okRoute ? "Upstream Reply" : "TCP RST / Refused", okRoute ? "ok" : "error",
              okRoute ? "แอปหลังบ้านประมวลผลและคืนคำตอบ 200 OK" : "พอร์ตหลังบ้านปิดอยู่ จึงตอบ TCP RST ระดับชั้นขนส่ง แล้ว Proxy-1 จึงสร้าง HTTP 502 ส่งกลับผู้ใช้",
              {
                "Src IP": tInc.dstIp,
                "Dst IP:Port": proxyPriv,
                "Protocol": okRoute ? "HTTP/1.1" : "TCP (Connection Refused)",
                "Host": host,
                "X-Forwarded-For": "-",
                "X-Cache": okRoute ? "MISS" : "NONE",
                "TLS": "Plaintext Private LAN",
                "Status Code": okRoute ? String(res.statusCode || 200) : "TCP RST (พอร์ตปิด)"
              }),
            makeHop(4, "ตอบกลับถึงเบราว์เซอร์ผู้ใช้", "proxy-1", "client", "HTTPS Response", res.statusCode === 200 ? "ok" : "error",
              "ผู้ใช้เห็นผลลัพธ์ปลายทางบนหน้าเว็บจำลอง",
              {
                "Src IP": proxyPub + ":443",
                "Dst IP:Port": clientIp + ":51402",
                "Protocol": "HTTP/1.1 (TLS 1.3)",
                "Host": host,
                "X-Forwarded-For": "-",
                "X-Cache": res.cacheStatus || "PASS",
                "TLS": "TLS 1.3 Valid",
                "Status Code": statusStr
              })
          ];
        }

        var dnsOkInc = inc.dnsIp === "203.0.113.10";
        var p1Inc = inc.proxy1Online !== false;
        var activeProxyInc = p1Inc ? "proxy-1" : (inc.failoverEnabled ? "proxy-2" : "proxy-1");
        var webIdxInc = firstHealthyWeb(inc.webNodes);
        var webIdInc = "web-" + (webIdxInc + 1);
        var incOk = res.statusCode === 200;
        var incBadge = incOk ? "ok" : "error";

        var incSteps = [
          makeHop(1, "DNS Lookup จากเครื่องผู้ใช้", "client", "dns", "DNS Query", "dns",
            "สอบถาม DNS Resolver ว่า rank0tech.ac.th อยู่ที่ IP ใด",
            {
              "Src IP": clientIp + ":53011",
              "Dst IP:Port": "198.51.100.53:53",
              "Protocol": "DNS (UDP/53)",
              "Host": host,
              "X-Forwarded-For": "-",
              "X-Cache": "-",
              "TLS": "None",
              "Status Code": "Query A Record"
            }),
          makeHop(2, "DNS ตอบกลับ IP " + inc.dnsIp, "dns", "client", "DNS Reply", dnsOkInc ? "dns" : "error",
            dnsOkInc ? "DNS ตอบ IP ของ Reverse Proxy ถูกต้อง" : "DNS ตอบ IP ผิด (" + inc.dnsIp + ") ทำให้ไคลเอนต์เชื่อมต่อไปไม่ถึง Proxy-1 จน Timeout",
            {
              "Src IP": "198.51.100.53:53",
              "Dst IP:Port": clientIp + ":53011",
              "Protocol": "DNS (UDP/53)",
              "Host": host,
              "X-Forwarded-For": "-",
              "X-Cache": "TTL 60s",
              "TLS": "None",
              "Status Code": dnsOkInc ? "NOERROR (" + inc.dnsIp + ")" : "Misconfigured (" + inc.dnsIp + ")"
            })
        ];
        if (!dnsOkInc) {
          return incSteps;
        }
        var edgeFailInc = inc.tlsExpired || (!p1Inc && !inc.failoverEnabled);
        incSteps.push(
          makeHop(3, "เชื่อมต่อ Proxy ที่ Active", "client", activeProxyInc, inc.tlsExpired ? "TLS Handshake" : "HTTPS Request",
            edgeFailInc ? "error" : "accent",
            inc.tlsExpired
              ? "ใบรับรอง TLS หมดอายุ เบราว์เซอร์ตัดตั้งแต่ชั้น TLS Handshake (ไม่ส่งคำขอต่อเข้าหลังบ้าน)"
              : (!p1Inc && !inc.failoverEnabled ? "Proxy-1 หยุดทำงานและไม่มี Proxy-2 รับช่วง VIP จึง Timeout" : (!p1Inc && inc.failoverEnabled ? "Proxy-1 ดับ ระบบสลับ VIP ไปยัง Proxy-2 สำรอง" : "คำขอเข้าถึง Edge Proxy")),
            {
              "Src IP": clientIp,
              "Dst IP:Port": inc.dnsIp + ":443",
              "Protocol": inc.tlsExpired ? "TLS 1.3 Handshake" : "HTTP/1.1 (TLS 1.3)",
              "Host": host,
              "X-Forwarded-For": "-",
              "X-Cache": inc.cacheEnabled ? "CHECK" : "OFF",
              "TLS": inc.tlsExpired ? "EXPIRED (ERR_CERT_DATE_INVALID)" : "TLS 1.3 Valid",
              "Status Code": inc.tlsExpired ? "TLS Abort (No HTTP)" : (!p1Inc && !inc.failoverEnabled ? "0 Timeout" : "กำลังส่งต่อ")
            })
        );
        if (edgeFailInc) {
          return incSteps;
        }
        incSteps.push(
          makeHop(4, "ส่งต่อคำขอเข้าคลัสเตอร์ " + webIdInc, activeProxyInc, webIdInc, "Upstream Pass", incBadge,
            inc.botFlood && !inc.rateLimitEnabled
              ? "บอททะลุผ่านเข้าหลังบ้านเพราะยังไม่มี Rate Limiting"
              : "ส่งต่อเฉพาะคำขอที่ผ่านการคัดกรองไปยังโหนดที่พร้อมใช้งาน",
            {
              "Src IP": activeProxyInc === "proxy-2" ? "10.0.1.3" : proxyPriv,
              "Dst IP:Port": "10.0.1." + (21 + webIdxInc) + ":8080",
              "Protocol": "HTTP/1.1" + (inc.gzipEnabled === false ? "" : " + gzip"),
              "Host": host,
              "X-Forwarded-For": inc.xffEnabled ? clientIp : "(ไม่มี Header)",
              "X-Forwarded-Proto": "https",
              "X-Cache": inc.cacheEnabled ? "HIT / REVALIDATE" : "MISS",
              "TLS": "Terminated at Edge",
              "Status Code": String(res.statusCode || 200)
            }),
          makeHop(5, "คำตอบสุดท้ายกลับถึงผู้ใช้", activeProxyInc, "client", "HTTPS Response", incBadge,
            res.failReason || "บริการตอบกลับ 200 OK ได้อย่างเสถียร",
            {
              "Src IP": inc.dnsIp + ":443",
              "Dst IP:Port": clientIp,
              "Protocol": "HTTP/1.1 (TLS 1.3)",
              "Host": host,
              "X-Forwarded-For": "-",
              "X-Cache": res.cacheStatus || "PASS",
              "TLS": "TLS 1.3 Valid",
              "Status Code": statusStr
            })
        );
        return incSteps;
      }
    }

    if (mode === "sandbox") {
      var sb = s.sandbox || {};
      var sbDnsOk = sb.dnsIp === "203.0.113.10";
      var sbP1 = sb.proxy1Online !== false;
      var sbProxy = sbP1 ? "proxy-1" : (sb.failoverEnabled ? "proxy-2" : "proxy-1");
      var sbWebIdx = firstHealthyWeb(sb.webNodes);
      var sbWebId = "web-" + (sbWebIdx + 1);
      var sbOk = res.statusCode === 200;
      var sbSteps = [
        makeHop(1, "สอบถาม DNS ของ Sandbox", "client", "dns", "DNS Query", "dns",
          "เช็ก A Record ของ " + host,
          {
            "Src IP": clientIp,
            "Dst IP:Port": "198.51.100.53:53",
            "Protocol": "DNS (UDP/53)",
            "Host": host,
            "X-Forwarded-For": "-",
            "X-Cache": "-",
            "TLS": "None",
            "Status Code": "Query A Record"
          }),
        makeHop(2, "DNS ตอบ IP " + sb.dnsIp, "dns", "client", "DNS Reply", sbDnsOk ? "dns" : "error",
          sbDnsOk ? "ได้ IP ของ VIP ถูกต้อง (203.0.113.10)" : "DNS ชี้ไป IP ที่ไม่มีเครื่องตอบรับ (" + sb.dnsIp + ")",
          {
            "Src IP": "198.51.100.53:53",
            "Dst IP:Port": clientIp,
            "Protocol": "DNS (UDP/53)",
            "Host": host,
            "X-Forwarded-For": "-",
            "X-Cache": "TTL 60s",
            "TLS": "None",
            "Status Code": sb.dnsIp
          })
      ];
      if (!sbDnsOk) {
        return sbSteps;
      }
      sbSteps.push(
        makeHop(3, "วิ่งเข้า " + sbProxy, "client", sbProxy, "HTTPS Request", sbOk ? "accent" : "error",
          sbP1 ? "ทราฟฟิกผ่าน Proxy-1 (VIP)" : (sb.failoverEnabled ? "VIP Failover ไปที่ Proxy-2" : "Proxy-1 ดับและยังไม่มีตัวสำรอง"),
          {
            "Src IP": clientIp,
            "Dst IP:Port": sb.dnsIp + ":443",
            "Protocol": "HTTP/1.1 (TLS 1.3)",
            "Host": host,
            "X-Forwarded-For": "-",
            "X-Cache": sb.cacheEnabled ? "HIT" : "BYPASS",
            "TLS": "TLS 1.3 Valid",
            "Status Code": statusStr
          })
      );
      if (!sbP1 && !sb.failoverEnabled) {
        return sbSteps;
      }
      sbSteps.push(
        makeHop(4, "กระจายโหลดไปยัง " + sbWebId, sbProxy, sbWebId, "Proxy Pass", sbOk ? "ok" : "error",
          "ส่งคำขอเข้าเครื่องหลังบ้านที่เปิดอยู่",
          {
            "Src IP": sbP1 ? proxyPriv : "10.0.1.3",
            "Dst IP:Port": "10.0.1." + (21 + sbWebIdx) + ":8080",
            "Protocol": "HTTP/1.1",
            "Host": host,
            "X-Forwarded-For": sb.xffEnabled ? clientIp : "(ไม่มี Header)",
            "X-Forwarded-Proto": "https",
            "X-Cache": sb.cacheEnabled ? "HIT (~42% load)" : "MISS",
            "TLS": "Terminated at Proxy",
            "Status Code": statusStr
          })
      );
      return sbSteps;
    }

    var sd = s.stageData || {};
    var s1 = sd.s1 || {};
    var s2 = sd.s2 || {};
    var s3 = sd.s3 || {};
    var s4 = sd.s4 || {};
    var s5 = sd.s5 || {};
    var s6 = sd.s6 || {};
    var idx = typeof s.currentStageIndex === "number" ? s.currentStageIndex : 0;

    if (idx === 0) {
      return [
        makeHop(1, "ถามสมุดโทรศัพท์ DNS", "client", "dns", "DNS Query", "dns",
          "เบราว์เซอร์ถาม DNS Resolver ว่า rank0tech.ac.th อยู่ที่ IP ไหน",
          {
            "Src IP": clientIp + ":52104",
            "Dst IP:Port": "198.51.100.53:53",
            "Protocol": "DNS (UDP/53)",
            "Host": "rank0tech.ac.th",
            "X-Forwarded-For": "-",
            "X-Cache": "-",
            "TLS": "None",
            "Status Code": "Query A Record"
          }),
        makeHop(2, "DNS ตอบ IP ปลายทางกลับมา", "dns", "client", "DNS Reply", "dns",
          "DNS ตอบกลับว่า rank0tech.ac.th คือ 203.0.113.10",
          {
            "Src IP": "198.51.100.53:53",
            "Dst IP:Port": clientIp + ":52104",
            "Protocol": "DNS (UDP/53)",
            "Host": "rank0tech.ac.th",
            "X-Forwarded-For": "-",
            "X-Cache": "TTL 300s",
            "TLS": "None",
            "Status Code": "NOERROR (203.0.113.10)"
          }),
        makeHop(3, "ส่งคำขอ HTTPS ไปยังเซิร์ฟเวอร์", "client", "server", "HTTPS Request", "accent",
          "เบราว์เซอร์เปิดการเชื่อมต่อไปที่ 203.0.113.10:443 แล้วขอหน้าเว็บ",
          {
            "Src IP": clientIp + ":52105",
            "Dst IP:Port": proxyPub + ":443",
            "Protocol": "HTTPS (GET /)",
            "Host": "rank0tech.ac.th",
            "X-Forwarded-For": "-",
            "X-Cache": "PASS",
            "TLS": "TLS 1.3 Valid",
            "Status Code": "Waiting"
          }),
        makeHop(4, "เซิร์ฟเวอร์ตอบ 200 OK", "server", "client", "HTTPS Response", "ok",
          "หน้าเว็บ rank0tech.ac.th แสดงผลสมบูรณ์",
          {
            "Src IP": proxyPub + ":443",
            "Dst IP:Port": clientIp + ":52105",
            "Protocol": "HTTPS",
            "Host": "rank0tech.ac.th",
            "X-Forwarded-For": "-",
            "X-Cache": "PASS",
            "TLS": "TLS 1.3 Valid",
            "Status Code": "200 OK"
          })
      ];
    }

    if (idx === 1) {
      var dnsIp1 = s1.dnsIp || "203.0.113.10";
      var ok1 = dnsIp1 === "203.0.113.10";
      var steps1 = [
        makeHop(1, "ถาม DNS ขอ IP ของ rank0tech.ac.th", "client", "dns", "DNS Query", "dns",
          "เบราว์เซอร์ส่ง DNS Query ไปยัง Resolver 198.51.100.53",
          {
            "Src IP": clientIp,
            "Dst IP:Port": "198.51.100.53:53",
            "Protocol": "DNS (UDP/53)",
            "Host": host,
            "X-Forwarded-For": "-",
            "X-Cache": "-",
            "TLS": "None",
            "Status Code": "Query A Record"
          }),
        makeHop(2, "DNS ชี้ไปที่ IP " + dnsIp1, "dns", "client", "DNS Reply", ok1 ? "dns" : "warn",
          ok1 ? "ได้ IP ถูกต้องของ Proxy-1" : "DNS ถูกแก้ให้ชี้ไป IP เครื่องที่ไม่ทำงาน",
          {
            "Src IP": "198.51.100.53:53",
            "Dst IP:Port": clientIp,
            "Protocol": "DNS (UDP/53)",
            "Host": host,
            "X-Forwarded-For": "-",
            "X-Cache": "TTL 60s",
            "TLS": "None",
            "Status Code": ok1 ? "203.0.113.10" : dnsIp1
          })
      ];
      if (ok1) {
        steps1.push(makeHop(3, "เข้า Proxy-1 ที่ 203.0.113.10", "client", "proxy-1", "HTTPS Request", "accent",
          "คำขอเดินทางเข้าสู่ Proxy-1 ตามปกติ",
          {
            "Src IP": clientIp,
            "Dst IP:Port": "203.0.113.10:443",
            "Protocol": "HTTP/1.1 (TLS 1.3 GET " + path + ")",
            "Host": host,
            "X-Forwarded-For": "-",
            "X-Cache": "PASS",
            "TLS": "TLS 1.3 Valid",
            "Status Code": "Connecting"
          }));
        steps1.push(makeHop(4, "Proxy-1 ตอบ 200 OK", "proxy-1", "client", "HTTPS Response", "ok",
          "โหลดหน้าเว็บสำเร็จ",
          {
            "Src IP": "203.0.113.10:443",
            "Dst IP:Port": clientIp,
            "Protocol": "HTTP/1.1 (TLS 1.3)",
            "Host": host,
            "X-Forwarded-For": "-",
            "X-Cache": "PASS",
            "TLS": "TLS 1.3 Valid",
            "Status Code": "200 OK"
          }));
      } else {
        steps1.push(makeHop(3, "แพ็กเก็ตหลงไปเครื่องที่ไม่ทำงาน " + dnsIp1, "client", "broken-ip", "TCP SYN Drop", "error",
          "ไม่มีเครื่องตอบรับ SYN Packet จึงเกิด Timeout ทั้งที่ Proxy-1 ยังเปิดอยู่",
          {
            "Src IP": clientIp,
            "Dst IP:Port": dnsIp1 + ":443",
            "Protocol": "TCP SYN",
            "Host": host,
            "X-Forwarded-For": "-",
            "X-Cache": "NONE",
            "TLS": "Not Started (TCP Timeout)",
            "Status Code": "0 (Timeout)"
          }));
      }
      return steps1;
    }

    if (idx === 2) {
      var mUp2 = s2.mainWebOnline !== false;
      var toOffline = path === "/old-service";
      var targetNode2 = toOffline ? "offline-node" : "main-web";
      var targetIp2 = toOffline ? "10.0.1.99:9999" : "10.0.1.11:3000";
      var st2 = res.statusCode || 200;
      return [
        makeHop(1, "คำขอเข้า Proxy-1 พร้อมพาธ " + path, "client", "proxy-1", "HTTPS Request", "accent",
          "เบราว์เซอร์ส่งคำขอไปยัง Proxy-1 ที่พอร์ต 443",
          {
            "Src IP": clientIp,
            "Dst IP:Port": "203.0.113.10:443",
            "Protocol": "HTTP/1.1 (TLS 1.3 GET " + path + ")",
            "Host": host,
            "X-Forwarded-For": "-",
            "X-Cache": "PASS",
            "TLS": "TLS 1.3 Valid",
            "Status Code": "Routing"
          }),
        makeHop(2, "Proxy-1 ส่งต่อไปที่ " + targetNode2, "proxy-1", targetNode2, "Proxy Pass", st2 === 200 ? "ok" : "error",
          toOffline ? "พาธ /old-service ชี้ไปพอร์ตหลังบ้านที่ดับ (9999)" : (!mUp2 ? "main-web พอร์ต 3000 ปิดอยู่" : "Proxy-1 ส่งคำขอไปที่ main-web พอร์ต 3000"),
          {
            "Src IP": proxyPriv,
            "Dst IP:Port": targetIp2,
            "Protocol": "HTTP/1.1",
            "Host": host,
            "X-Forwarded-For": clientIp,
            "X-Forwarded-Proto": "https",
            "X-Cache": "PASS",
            "TLS": "Terminated at Proxy",
            "Status Code": toOffline || !mUp2 ? "Connection Refused" : String(st2)
          }),
        makeHop(3, st2 === 502 ? "พอร์ตปิด ตอบ TCP RST กลับ Proxy-1" : "ผลลัพธ์จากหลังบ้าน (" + st2 + ")", targetNode2, "proxy-1",
          st2 === 502 ? "TCP RST / Refused" : "Upstream Reply", st2 === 200 ? "ok" : "error",
          st2 === 502 ? "พอร์ตหลังบ้านปิดอยู่ จึงตอบ TCP RST ระดับชั้นขนส่ง จากนั้น Proxy-1 สร้าง 502 Bad Gateway ส่งกลับผู้ใช้" : (st2 === 404 ? "แอปยังทำงานอยู่แต่ไม่พบพาธนี้จึงตอบ 404" : "แอปตอบ 200 OK"),
          {
            "Src IP": targetIp2,
            "Dst IP:Port": proxyPriv,
            "Protocol": st2 === 502 ? "TCP (Connection Refused)" : "HTTP/1.1",
            "Host": host,
            "X-Forwarded-For": "-",
            "X-Cache": "NONE",
            "TLS": "Internal",
            "Status Code": st2 === 502 ? "TCP RST (พอร์ตปิด)" : String(st2)
          }),
        makeHop(4, "Proxy-1 ส่งคำตอบถึงผู้ใช้", "proxy-1", "client", "HTTPS Response", st2 === 200 ? "ok" : "error",
          "เบราว์เซอร์ได้รับรหัสสถานะ " + st2,
          {
            "Src IP": "203.0.113.10:443",
            "Dst IP:Port": clientIp,
            "Protocol": "HTTP/1.1 (TLS 1.3)",
            "Host": host,
            "X-Forwarded-For": "-",
            "X-Cache": res.cacheStatus || "PASS",
            "TLS": "TLS 1.3 Valid",
            "Status Code": statusStr
          })
      ];
    }

    if (idx === 3) {
      var hasRev3 = s3.serverSlot === "reverse";
      var directAtk3 = !!s3.directAttackExposed;
      var attacker3 = directAtk3 ? "bot" : "client";
      if (!hasRev3) {
        return [
          makeHop(1, directAtk3 ? "บอทยิงตรง Origin :3000" : "เข้าถึง Origin :3000 โดยตรง", attacker3, "main-web",
            directAtk3 ? "Direct Flood" : "HTTP Request", directAtk3 ? "error" : "warn",
            "ยังไม่มี Reverse Proxy กั้นหน้า Origin IP 203.0.113.11:3000 จึงเปิดโล่ง",
            {
              "Src IP": directAtk3 ? "198.51.100.99 (Bot)" : clientIp,
              "Dst IP:Port": "203.0.113.11:3000",
              "Protocol": "HTTP (No Edge Shield)",
              "Host": host,
              "X-Forwarded-For": "-",
              "X-Cache": "NONE",
              "TLS": "Exposed Origin",
              "Status Code": directAtk3 ? "Overload" : "Direct Hit"
            }),
          makeHop(2, "Origin ตอบกลับ " + (directAtk3 ? "503" : "200"), "main-web", attacker3,
            "HTTP Response", directAtk3 ? "error" : "warn",
            directAtk3 ? "แอปหลังบ้านรับไม่ไหวจนล่ม 503" : "ตอบ 200 ได้แต่ Origin ถูกเปิดเผยเต็มตัว",
            {
              "Src IP": "203.0.113.11:3000",
              "Dst IP:Port": directAtk3 ? "198.51.100.99" : clientIp,
              "Protocol": "HTTP",
              "Host": host,
              "X-Forwarded-For": "-",
              "X-Cache": "NONE",
              "TLS": "Exposed Origin",
              "Status Code": statusStr
            })
        ];
      }
      if (directAtk3) {
        return [
          makeHop(1, "ทราฟฟิกบอทชน Reverse Proxy", "bot", "proxy-1", "HTTPS Request", "warn",
            "Reverse Proxy รับหน้าแทนและตรวจจับคำขอจากบอทที่หน้าด่าน (ไม่ส่งต่อเข้า Origin)",
            {
              "Src IP": "198.51.100.99",
              "Dst IP:Port": "203.0.113.10:443",
              "Protocol": "HTTP/1.1 (TLS 1.3)",
              "Host": host,
              "X-Forwarded-For": "-",
              "X-Cache": "EDGE SHIELD",
              "TLS": "TLS 1.3 Valid",
              "Status Code": "Blocked at Edge"
            }),
          makeHop(2, "Reverse Proxy บล็อกบอทที่ Edge", "proxy-1", "bot", "HTTPS Response", "error",
            "บอทถูกสกัดด้วย 429 ก่อนถึงเซิร์ฟเวอร์ภายใน (Origin ยังปลอดภัย 100%)",
            {
              "Src IP": "203.0.113.10:443",
              "Dst IP:Port": "198.51.100.99",
              "Protocol": "HTTP/1.1 (TLS 1.3)",
              "Host": host,
              "X-Forwarded-For": "-",
              "X-Cache": "EDGE",
              "TLS": "TLS 1.3 Valid",
              "Status Code": "429 Blocked at Edge"
            })
        ];
      }
      return [
        makeHop(1, "ผู้ใช้เข้า Reverse Proxy", "client", "proxy-1",
          "HTTPS Request", "accent",
          "Reverse Proxy รับหน้าแทนทั้งหมดและซ่อน Origin IP ไว้ในวงใน 10.0.1.11",
          {
            "Src IP": clientIp,
            "Dst IP:Port": "203.0.113.10:443",
            "Protocol": "HTTP/1.1 (TLS 1.3)",
            "Host": host,
            "X-Forwarded-For": "-",
            "X-Cache": "EDGE SHIELD",
            "TLS": "TLS 1.3 Valid",
            "Status Code": "Passing Clean"
          }),
        makeHop(2, "ส่งต่อเฉพาะคำขอที่ผ่านเข้า Origin 10.0.1.11", "proxy-1", "main-web", "Internal Pass",
          "ok",
          "สื่อสารผ่าน Private IP 10.0.1.11:3000 ภายนอกมองไม่เห็น",
          {
            "Src IP": proxyPriv,
            "Dst IP:Port": "10.0.1.11:3000",
            "Protocol": "HTTP/1.1 Internal",
            "Host": host,
            "X-Forwarded-For": clientIp,
            "X-Forwarded-Proto": "https",
            "X-Cache": "PASS",
            "TLS": "Terminated at Proxy",
            "Status Code": "200 OK"
          }),
        makeHop(3, "ผลลัพธ์จาก Reverse Proxy", "proxy-1", "client", "HTTPS Response",
          res.statusCode === 200 ? "ok" : "error",
          res.statusCode === 200 ? "เว็บยังให้บริการปกติแม้อยู่ระหว่างรับมือทราฟฟิก" : "บริการหยุดชะงัก",
          {
            "Src IP": "203.0.113.10:443",
            "Dst IP:Port": clientIp,
            "Protocol": "HTTP/1.1 (TLS 1.3)",
            "Host": host,
            "X-Forwarded-For": "-",
            "X-Cache": "EDGE",
            "TLS": "TLS 1.3 Valid",
            "Status Code": statusStr
          })
      ];
    }

    if (idx === 4) {
      var st4Def = (global.GAME_DATA && global.GAME_DATA.stages && global.GAME_DATA.stages[4]) || {};
      var sub4 = st4Def.subPages && st4Def.subPages[s.activeSubPage || 0];
      var selfBanned4 = !!(s4.rateLimitEnabled && !s4.xffEnabled);
      var isXff4 = !!(sub4 && (sub4.id === "xff" || (sub4.id !== "nginx" && selfBanned4)));
      if (isXff4) {
        var hasXff4 = !!s4.xffEnabled;
        var senderIp4 = selfBanned4 ? "198.51.100.99" : clientIp;
        return [
          makeHop(1, "ไคลเอนต์ส่งคำขอเข้า Nginx", selfBanned4 ? "bot" : "client", "proxy-1", "HTTPS Request", "accent",
            "ไคลเอนต์เชื่อมต่อเข้ามาที่ Proxy (ยังไม่แนบ XFF)",
            {
              "Src IP": senderIp4,
              "Dst IP:Port": "203.0.113.10:443",
              "Protocol": "HTTP/1.1 (TLS 1.3)",
              "Host": host,
              "X-Forwarded-For": "-",
              "X-Cache": "PASS",
              "TLS": "TLS 1.3 Valid",
              "Status Code": "Forwarding"
            }),
          makeHop(2, hasXff4 ? "Nginx แนบ X-Forwarded-For ส่งต่อ" : "Nginx ส่งต่อโดยไม่แนบ XFF", "proxy-1", "main-web",
            "Proxy Pass", hasXff4 ? "ok" : "warn",
            hasXff4
              ? "หลังบ้านมองเห็น IP จริงจาก Header X-Forwarded-For"
              : "หลังบ้านเห็น Src IP เป็น 10.0.1.2 (IP Proxy) ทั้งหมด จึงเสี่ยงแบนผิดตัว",
            {
              "Src IP": proxyPriv + " (Nginx)",
              "Dst IP:Port": "10.0.1.11:3000",
              "Protocol": "HTTP/1.1",
              "Host": host,
              "X-Forwarded-For": hasXff4 ? senderIp4 : "(ไม่มี Header)",
              "X-Forwarded-Proto": "https",
              "X-Cache": "PASS",
              "TLS": "Terminated at Proxy",
              "Status Code": selfBanned4 ? "429 Self-Ban" : "200 OK"
            }),
          makeHop(3, "คำตอบจาก main-web ถึง Proxy", "main-web", "proxy-1", "Upstream Reply", selfBanned4 ? "error" : "ok",
            selfBanned4 ? "หลังบ้านสั่งแบน 10.0.1.2 ทุกคำขอจึงติด 429" : "หลังบ้านตอบ 200 OK",
            {
              "Src IP": "10.0.1.11:3000",
              "Dst IP:Port": proxyPriv,
              "Protocol": "HTTP/1.1",
              "Host": host,
              "X-Forwarded-For": "-",
              "X-Cache": "NONE",
              "TLS": "Internal",
              "Status Code": String(res.statusCode || 200)
            }),
          makeHop(4, "ส่งผลลัพธ์กลับผู้ใช้", "proxy-1", selfBanned4 ? "bot" : "client", "HTTPS Response", res.statusCode === 200 ? "ok" : "error",
            selfBanned4 ? "ผู้ใช้ทั่วไปก็โดนหางเลขขึ้น 429 ไปด้วย" : "ให้บริการปกติ",
            {
              "Src IP": "203.0.113.10:443",
              "Dst IP:Port": senderIp4,
              "Protocol": "HTTP/1.1 (TLS 1.3)",
              "Host": host,
              "X-Forwarded-For": "-",
              "X-Cache": "PASS",
              "TLS": "TLS 1.3 Valid",
              "Status Code": statusStr
            })
        ];
      }
      var t4 = resolveStage4Target(host, s4.appliedRoutes);
      var ok4 = t4.nodeId !== "offline-node" && res.statusCode === 200;
      return [
        makeHop(1, "คำขอแนบ Host: " + host, "client", "proxy-1", "HTTPS Request", "accent",
          "Nginx อ่านค่า Host Header เพื่อตัดสินใจว่าจะส่งเข้า Virtual Host ไหน",
          {
            "Src IP": clientIp,
            "Dst IP:Port": "203.0.113.10:443",
            "Protocol": "HTTP/1.1 (TLS 1.3 GET " + path + ")",
            "Host": host,
            "X-Forwarded-For": "-",
            "X-Cache": "PASS",
            "TLS": "TLS 1.3 Valid",
            "Status Code": "Matching Virtual Host"
          }),
        makeHop(2, "proxy_pass ไปยัง " + t4.targetStr, "proxy-1", t4.nodeId, "Proxy Pass", ok4 ? "ok" : "error",
          "ชี้ปลายทางตามค่าที่ตั้งในเมนู Nginx -> " + t4.dstIp,
          {
            "Src IP": proxyPriv,
            "Dst IP:Port": t4.dstIp,
            "Protocol": "HTTP/1.1",
            "Host": host,
            "X-Forwarded-For": clientIp,
            "X-Forwarded-Proto": "https",
            "X-Cache": "PASS",
            "TLS": "Terminated at Proxy",
            "Status Code": t4.nodeId === "offline-node" ? "ECONNREFUSED" : "200 OK"
          }),
        makeHop(3, t4.nodeId === "offline-node" ? "พอร์ตปิด ตอบ TCP RST กลับ Proxy-1" : "ผลลัพธ์จากหลังบ้าน", t4.nodeId, "proxy-1",
          t4.nodeId === "offline-node" ? "TCP RST / Refused" : "Upstream Reply", ok4 ? "ok" : "error",
          ok4 ? "บริการหลังบ้านตอบกลับสมบูรณ์" : "พอร์ตหลังบ้านปิดอยู่ จึงตอบ TCP RST ระดับชั้นขนส่ง จากนั้น Nginx สร้าง 502 ส่งกลับผู้ใช้",
          {
            "Src IP": t4.dstIp,
            "Dst IP:Port": proxyPriv,
            "Protocol": t4.nodeId === "offline-node" ? "TCP (Connection Refused)" : "HTTP/1.1",
            "Host": host,
            "X-Forwarded-For": "-",
            "X-Cache": "NONE",
            "TLS": "Internal",
            "Status Code": t4.nodeId === "offline-node" ? "TCP RST (พอร์ตปิด)" : statusStr
          }),
        makeHop(4, "ตอบกลับถึงเบราว์เซอร์", "proxy-1", "client", "HTTPS Response", res.statusCode === 200 ? "ok" : "error",
          "แสดงผลลัพธ์บนหน้าเว็บจำลอง",
          {
            "Src IP": "203.0.113.10:443",
            "Dst IP:Port": clientIp,
            "Protocol": "HTTP/1.1 (TLS 1.3)",
            "Host": host,
            "X-Forwarded-For": "-",
            "X-Cache": res.cacheStatus || "PASS",
            "TLS": "TLS 1.3 Valid",
            "Status Code": statusStr
          })
      ];
    }

    if (idx === 5) {
      var bot5 = !!s5.botFlood;
      var rl5 = !!s5.rateLimitEnabled;
      var rr5 = s5.lbMode !== "single";
      var cache5 = !!s5.cacheEnabled;
      var wNodes5 = s5.webNodes || [true, true, true];
      var wIdx5 = rr5 ? firstHealthyWeb(wNodes5) : 0;
      var webId5 = "web-" + (wIdx5 + 1);
      var ok5 = res.statusCode === 200;
      var senderIp5 = bot5 ? "198.51.100.99" : clientIp;
      if (bot5 && rl5) {
        return [
          makeHop(1, "บอท+ผู้ใช้ยิงเข้า Load Balancer", "bot", "proxy-1",
            "HTTPS Request", "accent",
            "Rate Limiting ตรวจจับคำขอบอท +12 req/s ที่หน้าด่าน Proxy",
            {
              "Src IP": senderIp5,
              "Dst IP:Port": "203.0.113.10:443",
              "Protocol": "HTTP/1.1 (TLS 1.3)",
              "Host": host,
              "X-Forwarded-For": "-",
              "X-Cache": cache5 ? "HIT (~58%)" : "BYPASS",
              "TLS": "TLS 1.3 Valid",
              "Status Code": "Rate Checking"
            }),
          makeHop(2, "Proxy-1 สกัดบอทที่หน้าด่าน (429)", "proxy-1", "bot",
            "HTTPS Response", "warn",
            "ตัดคำขอบอทด้วย 429 ตั้งแต่หน้า Proxy ไม่ให้ทะลุถึง web-1..3",
            {
              "Src IP": "203.0.113.10:443",
              "Dst IP:Port": senderIp5,
              "Protocol": "HTTP/1.1 (TLS 1.3)",
              "Host": host,
              "X-Forwarded-For": "-",
              "X-Cache": "EDGE SHIELD",
              "TLS": "TLS 1.3 Valid",
              "Status Code": "429 Rate Limited at Edge"
            })
        ];
      }
      return [
        makeHop(1, bot5 ? "บอท+ผู้ใช้ยิงเข้า Load Balancer" : "ผู้ใช้เข้า Load Balancer", bot5 ? "bot" : "client", "proxy-1",
          "HTTPS Request", bot5 ? "error" : "accent",
          bot5 ? "ทราฟฟิกรวมพุ่ง 18 req/s เข้า Proxy" : "โหลดปกติเข้าสู่ Proxy-1",
          {
            "Src IP": senderIp5,
            "Dst IP:Port": "203.0.113.10:443",
            "Protocol": "HTTP/1.1 (TLS 1.3)",
            "Host": host,
            "X-Forwarded-For": "-",
            "X-Cache": cache5 ? "HIT (~58%)" : "BYPASS",
            "TLS": "TLS 1.3 Valid",
            "Status Code": "Distributing"
          }),
        makeHop(2, "กระจายงานไปยัง " + webId5, "proxy-1", webId5, "Load Balance", ok5 ? "ok" : "error",
          rr5 ? "แจกงานแบบ Round Robin ไปโหนดที่สุขภาพดี" : "ส่งทราฟฟิกทั้งหมดไปที่ web-1 เพียงเครื่องเดียว",
          {
            "Src IP": proxyPriv,
            "Dst IP:Port": "10.0.1." + (21 + wIdx5) + ":8080",
            "Protocol": "HTTP/1.1",
            "Host": host,
            "X-Forwarded-For": senderIp5,
            "X-Forwarded-Proto": "https",
            "X-Cache": cache5 ? "CACHE SHIELD" : "MISS",
            "TLS": "Terminated at Proxy",
            "Status Code": String(res.statusCode || 200)
          }),
        makeHop(3, "ผลลัพธ์จาก " + webId5 + " กลับสู่ Proxy", webId5, "proxy-1", "Upstream Reply", ok5 ? "ok" : "error",
          ok5 ? "โหลดไม่เกิน 4 req/s ต่อเครื่อง ตอบ 200 OK" : "โหลดทะลุความจุหรือโหนดดับทั้งหมด",
          {
            "Src IP": "10.0.1." + (21 + wIdx5) + ":8080",
            "Dst IP:Port": proxyPriv,
            "Protocol": "HTTP/1.1",
            "Host": host,
            "X-Forwarded-For": "-",
            "X-Cache": cache5 ? "HIT" : "MISS",
            "TLS": "Internal",
            "Status Code": statusStr
          }),
        makeHop(4, "ตอบกลับถึงเบราว์เซอร์", "proxy-1", bot5 ? "bot" : "client", "HTTPS Response", ok5 ? "ok" : "error",
          "ผลลัพธ์ของรอบการจำลองปัจจุบัน",
          {
            "Src IP": "203.0.113.10:443",
            "Dst IP:Port": senderIp5,
            "Protocol": "HTTP/1.1 (TLS 1.3)",
            "Host": host,
            "X-Forwarded-For": "-",
            "X-Cache": res.cacheStatus || "PASS",
            "TLS": "TLS 1.3 Valid",
            "Status Code": statusStr
          })
      ];
    }

    // Stage 6
    var p1Up6 = s6.proxy1Online !== false;
    var fo6 = !!s6.failoverEnabled;
    var activeProxy6 = p1Up6 ? "proxy-1" : (fo6 ? "proxy-2" : "proxy-1");
    var wIdx6 = firstHealthyWeb(s6.webNodes);
    var webId6 = "web-" + (wIdx6 + 1);
    var ok6 = res.statusCode === 200;
    var steps6 = [
      makeHop(1, "ถาม DNS ชี้ไปยัง Public VIP", "client", "dns", "DNS Query", "dns",
        "ผู้ใช้ได้ IP 203.0.113.10 ซึ่งเป็น Floating VIP",
        {
          "Src IP": clientIp,
          "Dst IP:Port": "198.51.100.53:53",
          "Protocol": "DNS (UDP/53)",
          "Host": host,
          "X-Forwarded-For": "-",
          "X-Cache": "-",
          "TLS": "None",
          "Status Code": "203.0.113.10"
        }),
      makeHop(2, "เข้าถึง Floating VIP 203.0.113.10", "client", "vip", "HTTPS Request", p1Up6 || fo6 ? "accent" : "error",
        p1Up6 ? "Proxy-1 ถือ VIP อยู่" : (fo6 ? "Keepalived ย้าย VIP มาให้ Proxy-2 อัตโนมัติ" : "Proxy-1 ดับและไม่มี Proxy-2 รับช่วง VIP"),
        {
          "Src IP": clientIp,
          "Dst IP:Port": "203.0.113.10:443",
          "Protocol": "HTTP/1.1 (TLS 1.3)",
          "Host": host,
          "X-Forwarded-For": "-",
          "X-Cache": "PASS",
          "TLS": "TLS 1.3 Valid",
          "Status Code": p1Up6 || fo6 ? "VIP Active" : "0 (Timeout)"
        }),
      makeHop(3, "VIP ผูกเข้า " + activeProxy6, "vip", activeProxy6, "VIP Binding", p1Up6 || fo6 ? "ok" : "error",
        p1Up6 ? "แพ็กเก็ตเข้า Proxy-1 ที่ถือ VIP อยู่ (10.0.1.2)" : (fo6 ? "Keepalived สลับเจ้าของ VIP ไป Proxy-2 (10.0.1.3) ใน 1-3 วินาที" : "ส่งไม่ผ่านเพราะ Proxy-1 ดับ"),
        {
          "Src IP": clientIp,
          "Dst IP:Port": "203.0.113.10:443 -> " + (activeProxy6 === "proxy-2" ? "10.0.1.3" : "10.0.1.2"),
          "Protocol": "Active NIC / 1:1 NAT (VRRP Control)",
          "Host": host,
          "X-Forwarded-For": "-",
          "X-Cache": "EDGE",
          "TLS": "TLS 1.3 Valid",
          "Status Code": p1Up6 || fo6 ? "Active" : "Down"
        })
    ];
    if (p1Up6 || fo6) {
      steps6.push(
        makeHop(4, "กระจายงานเข้าคลัสเตอร์ " + webId6, activeProxy6, webId6, "Upstream Pass", ok6 ? "ok" : "error",
          ok6 ? "ส่งต่อเข้าเว็บหลังบ้านพร้อมใช้งาน" : "ไม่พบโหนดที่ตอบสนองได้ครบวงจร",
          {
            "Src IP": activeProxy6 === "proxy-2" ? "10.0.1.3" : "10.0.1.2",
            "Dst IP:Port": "10.0.1." + (21 + wIdx6) + ":8080",
            "Protocol": "HTTP/1.1",
            "Host": host,
            "X-Forwarded-For": clientIp,
            "X-Forwarded-Proto": "https",
            "X-Cache": "HIT",
            "TLS": "Terminated at Proxy",
            "Status Code": statusStr
          }),
        makeHop(5, "ส่งผลลัพธ์กลับผ่าน VIP", activeProxy6, "vip", "HTTPS Response", ok6 ? "ok" : "error",
          ok6 ? "ระบบรอดพ้น Single Point of Failure ด้วยรหัส 200 OK" : "เว็บล่มสำหรับผู้ใช้ทุกฝ่าย",
          {
            "Src IP": "203.0.113.10:443",
            "Dst IP:Port": clientIp,
            "Protocol": "HTTP/1.1 (TLS 1.3)",
            "Host": host,
            "X-Forwarded-For": "-",
            "X-Cache": res.cacheStatus || "HIT",
            "TLS": "TLS 1.3 Valid",
            "Status Code": statusStr
          })
      );
    }
    return steps6;
  }

  function renderPacketXray(container, steps, activeIdx, opts) {
    if (!container) return;
    var list = steps || [];
    var options = opts || {};
    var idx = Math.max(0, Math.min(list.length - 1, activeIdx || 0));
    var current = list[idx];
    if (!current) {
      container.innerHTML = "<div class=\"xray-empty\">ไม่มีข้อมูลแพ็กเก็ตสำหรับหน้านี้</div>";
      return;
    }

    var dotsHtml = list.map(function (hop, i) {
      var cls = "xray-hop-pill" + (i === idx ? " is-active" : "");
      return "<button type=\"button\" class=\"" + cls + "\" data-xray-step=\"" + i + "\">" +
        "Hop " + hop.step + "</button>";
    }).join("");

    var rowsHtml = Object.keys(current.fields || {}).map(function (k) {
      var val = current.fields[k];
      return "<div class=\"xray-field-row\">" +
        "<span class=\"xray-field-key\">" + escapeHtml(k) + "</span>" +
        "<code class=\"xray-field-val\">" + escapeHtml(val) + "</code>" +
        "</div>";
    }).join("");

    var autoLabel = options.autoPlaying ? "หยุดเล่น" : "เล่นอัตโนมัติ";
    var badgeCls = "xray-badge is-" + (current.statusBadge || "accent");

    container.innerHTML =
      "<div class=\"xray-box\">" +
        "<div class=\"xray-toolbar\">" +
          "<div class=\"xray-step-pills\">" + dotsHtml + "</div>" +
          "<div class=\"xray-nav-btns\">" +
            "<button type=\"button\" class=\"btn btn-ghost btn-xs\" data-xray-action=\"prev\"" + (idx <= 0 ? " disabled" : "") + ">ก่อนหน้า</button>" +
            "<button type=\"button\" class=\"btn btn-ghost btn-xs\" data-xray-action=\"auto\">" + autoLabel + "</button>" +
            "<button type=\"button\" class=\"btn btn-ghost btn-xs\" data-xray-action=\"next\"" + (idx >= list.length - 1 ? " disabled" : "") + ">ถัดไป</button>" +
          "</div>" +
        "</div>" +
        "<div class=\"xray-hop-head\">" +
          "<div class=\"xray-hop-title\">" +
            "<span class=\"" + badgeCls + "\">" + escapeHtml(current.packetType) + "</span>" +
            "<strong>Hop " + current.step + "/" + list.length + ": " + escapeHtml(current.title) + "</strong>" +
          "</div>" +
          "<p class=\"xray-hop-summary\">" + escapeHtml(current.summary) + "</p>" +
        "</div>" +
        "<div class=\"xray-fields-grid\">" + rowsHtml + "</div>" +
      "</div>";
  }

  function sampleLiveMetrics(state, evalRes, tickSeed) {
    var s = state || {};
    var res = evalRes || {};
    var seed = tickSeed || 0;
    var code = res.statusCode != null ? res.statusCode : 200;
    var up = res.uptimePct != null ? res.uptimePct : (code === 200 ? 100 : 0);

    var rps = 4;
    if (s.view === "incidents" && s.incidentStates) {
      var inc = s.incidentStates[s.activeIncidentId];
      if (inc) {
        rps = inc.botFlood && !inc.rateLimitEnabled ? 18 : 6;
      }
    } else if (s.view === "sandbox" && s.sandbox) {
      rps = s.sandbox.botFlood ? (s.sandbox.trafficRps || 6) + 12 : (s.sandbox.trafficRps || 6);
    } else {
      var sd = s.stageData || {};
      var stageIdx = s.currentStageIndex || 0;
      if (stageIdx === 3) rps = (sd.s3 && sd.s3.directAttackExposed) ? 18 : 5;
      else if (stageIdx === 5) rps = 6 + (sd.s5 && sd.s5.botFlood ? 12 : 0);
      else if (stageIdx === 6) rps = 8;
      else rps = 4;
    }

    var jitter = ((seed % 3) - 1) * 0.4;
    var rpsVal = Math.max(0, Math.round((rps + jitter) * 10) / 10);
    var errRate = code === 200 ? Math.max(0, Math.round((100 - up) * 0.5)) : 100;
    var latency = 0;
    if (code === 0) {
      latency = 0;
    } else if (code !== 200) {
      latency = 240 + (seed % 4) * 15;
    } else if (res.cacheStatus && res.cacheStatus.indexOf("HIT") === 0) {
      latency = 18 + (seed % 5) * 2;
    } else if (rps >= 12) {
      latency = 135 + (seed % 5) * 9;
    } else {
      latency = 42 + (seed % 4) * 4;
    }

    return {
      rps: rpsVal,
      errorRate: errRate,
      latencyMs: latency,
      statusCode: code,
      uptimePct: up
    };
  }

  function pushMetricSample(history, sample, maxLen) {
    var arr = Array.isArray(history) ? history.slice() : [];
    arr.push(sample);
    var cap = maxLen || 24;
    while (arr.length > cap) {
      arr.shift();
    }
    return arr;
  }

  function buildSparklineSvg(values, minBound, maxBound, variantClass) {
    var vals = values && values.length ? values : [0, 0];
    if (vals.length === 1) vals = [vals[0], vals[0]];
    var w = 180;
    var h = 44;
    var pad = 4;
    var hi = maxBound;
    var i;
    for (i = 0; i < vals.length; i += 1) {
      if (vals[i] > hi) hi = vals[i];
    }
    var lo = minBound != null ? minBound : 0;
    var span = Math.max(1, hi - lo);
    var pts = [];
    for (i = 0; i < vals.length; i += 1) {
      var x = pad + (i / (vals.length - 1)) * (w - pad * 2);
      var norm = Math.max(0, Math.min(1, (vals[i] - lo) / span));
      var y = h - pad - norm * (h - pad * 2);
      pts.push(x.toFixed(1) + "," + y.toFixed(1));
    }
    var lastPt = pts[pts.length - 1].split(",");
    var areaPath = "M" + pts[0] + " L" + pts.join(" L") + " L" + lastPt[0] + "," + (h - pad) + " L" + pad + "," + (h - pad) + " Z";
    return "<svg class=\"metric-spark-svg " + (variantClass || "") + "\" viewBox=\"0 0 180 44\" preserveAspectRatio=\"none\" aria-hidden=\"true\">" +
      "<path class=\"metric-spark-area\" d=\"" + areaPath + "\"></path>" +
      "<polyline class=\"metric-spark-line\" points=\"" + pts.join(" ") + "\"></polyline>" +
      "<circle class=\"metric-spark-dot\" cx=\"" + lastPt[0] + "\" cy=\"" + lastPt[1] + "\" r=\"2.6\"></circle>" +
      "</svg>";
  }

  function renderMetricsPanel(container, history, opts) {
    if (!container) return;
    var list = Array.isArray(history) ? history : [];
    if (!list.length) {
      container.innerHTML = "<div class=\"metrics-empty\">กำลังเก็บตัวอย่างทราฟฟิก...</div>";
      return;
    }
    var latest = list[list.length - 1];
    var rpsSeries = list.map(function (d) { return d.rps; });
    var errSeries = list.map(function (d) { return d.errorRate; });
    var latSeries = list.map(function (d) { return d.latencyMs; });

    var rpsTone = latest.rps > 14 ? "is-warn" : "is-accent";
    var errTone = latest.errorRate > 0 ? "is-err" : "is-ok";
    var latTone = latest.statusCode === 0 ? "is-err" : (latest.latencyMs > 120 ? "is-warn" : "is-ok");
    var latText = latest.statusCode === 0 ? "Timeout" : (latest.latencyMs + " ms");

    var caption = (opts && opts.title) ? "<div class=\"metrics-caption\">" + escapeHtml(opts.title) + "</div>" : "";

    container.innerHTML =
      "<div class=\"metrics-box\">" +
        caption +
        "<div class=\"metrics-grid\">" +
          "<div class=\"metric-card\">" +
            "<div class=\"metric-head\">" +
              "<span class=\"metric-label\">ทราฟฟิก (RPS)</span>" +
              "<strong class=\"metric-val " + rpsTone + "\">" + latest.rps + " req/s</strong>" +
            "</div>" +
            buildSparklineSvg(rpsSeries, 0, 20, rpsTone) +
          "</div>" +
          "<div class=\"metric-card\">" +
            "<div class=\"metric-head\">" +
              "<span class=\"metric-label\">Error Rate</span>" +
              "<strong class=\"metric-val " + errTone + "\">" + latest.errorRate + "%</strong>" +
            "</div>" +
            buildSparklineSvg(errSeries, 0, 100, errTone) +
          "</div>" +
          "<div class=\"metric-card\">" +
            "<div class=\"metric-head\">" +
              "<span class=\"metric-label\">Latency</span>" +
              "<strong class=\"metric-val " + latTone + "\">" + latText + "</strong>" +
            "</div>" +
            buildSparklineSvg(latSeries, 0, 300, latTone) +
          "</div>" +
        "</div>" +
        "<div class=\"metrics-foot\">" +
          "<span>HTTP: <strong>" + (latest.statusCode === 0 ? "0 Timeout" : latest.statusCode) + "</strong></span>" +
          "<span>Uptime: <strong>" + latest.uptimePct + "%</strong></span>" +
          "<span>ช่วงตัวอย่าง: " + list.length + " จุดล่าสุด</span>" +
        "</div>" +
      "</div>";
  }

  // =========================================================================
  // Registration Day Crisis Mode (90s Survival on sinfo.rank0tech.ac.th)
  // =========================================================================

  var CRISIS_DURATION = 90;

  var CRISIS_COURSES = [
    { code: "CPE 101", title: "Computer Programming for Engineers", seatsTotal: 120 },
    { code: "CPE 102", title: "Engineering Exploration", seatsTotal: 120 },
    { code: "CPE 111", title: "Discrete Mathematics for Computer Engineers", seatsTotal: 90 },
    { code: "MTH 10101", title: "Limit, Continuity, and Derivatives", seatsTotal: 180 },
    { code: "MTH 10102", title: "Integrals", seatsTotal: 150 }
  ];

  var CRISIS_UPGRADES = [
    {
      id: "roundRobin",
      label: "Round Robin",
      cost: 25,
      desc: "กระจายทราฟฟิกจาก web-1 ไปยัง web-1..web-3 (และ web-4 ถ้าเปิดใช้)"
    },
    {
      id: "healthCheck",
      label: "Health Check",
      cost: 30,
      desc: "ตัดโหนดที่ค้างออกจากพูลอัตโนมัติ ไม่ส่งคำขอเข้าเครื่องที่ดับ"
    },
    {
      id: "cache",
      label: "Edge Caching",
      cost: 30,
      desc: "พักหน้าอ่านข้อมูลที่ Edge ลดโหลดหลังบ้านลง 50% จำเป็นมากช่วงพีค"
    },
    {
      id: "xff",
      label: "X-Forwarded-For",
      cost: 20,
      desc: "ส่ง IP จริงของผู้ใช้ต่อให้ระบบตรวจจับ แยกบอทออกจากผู้ใช้จริง"
    },
    {
      id: "rateLimit",
      label: "Rate Limiting",
      cost: 25,
      desc: "จำกัดบอทที่บุกเข้ามา (ต้องมี XFF คู่กัน มิฉะนั้นจะเกิด 429 Self-Ban)"
    },
    {
      id: "failover",
      label: "Proxy-2 + Keepalived VIP",
      cost: 35,
      desc: "เปิด Proxy-2 สำรองรับ VIP อัตโนมัติเมื่อ Proxy-1 ดับ (กัน SPOF)"
    },
    {
      id: "web4",
      label: "เพิ่มโหนด web-4",
      cost: 30,
      desc: "เพิ่มเซิร์ฟเวอร์สำรองเครื่องที่ 4 (+4 req/s) รับมือช่วงพีค 26 req/s"
    }
  ];

  var CRISIS_ACTIONS = [
    { id: "restart-web", label: "รีสตาร์ท web-*", cost: 6, cooldownSec: 4 },
    { id: "restart-proxy1", label: "รีสตาร์ท Proxy-1", cost: 8, cooldownSec: 5 },
    { id: "renew-tls", label: "certbot renew (TLS)", cost: 4, cooldownSec: 4 },
    { id: "fix-dns", label: "แก้ DNS -> .10", cost: 5, cooldownSec: 4 },
    { id: "rollback-nginx", label: "Rollback nginx (502)", cost: 5, cooldownSec: 4 },
    { id: "tighten-rl", label: "อัปเดตกฎบอท", cost: 6, cooldownSec: 5 }
  ];

  function createCrisisState(opts) {
    var rng = opts && typeof opts.random === "function" ? opts.random : Math.random;
    var courses = CRISIS_COURSES.map(function (c) {
      return {
        code: c.code,
        title: c.title,
        seatsTotal: c.seatsTotal,
        seatsLeft: c.seatsTotal,
        enrolled: 0
      };
    });
    var base = {
      running: false,
      paused: false,
      finished: false,
      elapsed: 0,
      credits: 55,
      baseRps: 8,
      botFlood: false,
      botRps: 0,
      botMutated: false,
      dnsHijacked: false,
      nginxBroken: false,
      tlsExpired: false,
      proxy1Online: true,
      webNodes: [true, true, true, false],
      cooldowns: {
        "restart-web": 0,
        "restart-proxy1": 0,
        "renew-tls": 0,
        "fix-dns": 0,
        "rollback-nginx": 0,
        "tighten-rl": 0
      },
      chaosSchedule: {
        surpriseSec: 48 + Math.floor(rng() * 4),
        surpriseWebIdx: Math.floor(rng() * 3),
        aftershockSec: 81 + Math.floor(rng() * 4),
        aftershockWebIdx: Math.floor(rng() * 3)
      },
      bought: {
        roundRobin: false,
        healthCheck: false,
        cache: false,
        xff: false,
        rateLimit: false,
        failover: false,
        web4: false
      },
      upgrades: {
        roundRobin: false,
        healthCheck: false,
        cache: false,
        xff: false,
        rateLimit: false,
        failover: false,
        web4: false
      },
      firedEvents: {},
      pendingAlerts: [],
      logs: [
        { time: "08:59:00", level: "warn", msg: "เริ่มด้วย 55 เครดิตบน web-1 เครื่องเดียว เลือกเปิด Round Robin แล้วเตรียมรับ 8 ระลอกฉุกเฉิน" }
      ],
      uptimeSum: 0,
      uptimeTicks: 0,
      registeredCount: 0,
      courses: courses,
      metricHistory: [],
      gradeResult: null
    };
    base.metricHistory = [sampleCrisisMetric(base, evaluateCrisis(base))];
    return base;
  }

  function formatCrisisClock(elapsedSec) {
    var s = Math.max(0, Math.floor(elapsedSec));
    var totalSec = 59 * 60 + s;
    var hh = 8 + Math.floor(totalSec / 3600);
    var mm = Math.floor((totalSec % 3600) / 60);
    var ss = totalSec % 60;
    return String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0") + ":" + String(ss).padStart(2, "0");
  }

  function appendCrisisLog(c, level, msg) {
    c.logs.unshift({
      time: formatCrisisClock(c.elapsed),
      level: level || "info",
      msg: msg
    });
    if (c.logs.length > 24) c.logs.pop();
  }

  function pushCrisisAlert(c, severity, title, detail) {
    if (!c.pendingAlerts) c.pendingAlerts = [];
    c.pendingAlerts.push({
      time: formatCrisisClock(c.elapsed),
      severity: severity || "err",
      title: title,
      detail: detail || ""
    });
  }

  function evaluateCrisis(c) {
    var upg = c.upgrades || {};
    var nodeCount = upg.web4 ? 4 : 3;
    var wNodes = c.webNodes || [true, true, true, false];
    var loads = [0, 0, 0, 0];
    var botRps = c.botFlood ? (c.botRps || 18) : 0;

    var selfBanned = c.botFlood && upg.rateLimit && !upg.xff;
    var rateLimitActive = c.botFlood && upg.rateLimit && upg.xff;
    var leakedBots = rateLimitActive ? (c.botMutated ? 10 : 0) : botRps;
    var effectiveIn = (c.baseRps || 8) + leakedBots;
    var originLoad = upg.cache ? Math.max(1, Math.round(effectiveIn * 0.5 * 10) / 10) : effectiveIn;
    var activeProxy = c.proxy1Online ? "proxy-1" : "proxy-2";

    if (c.dnsHijacked) {
      return {
        statusCode: 0,
        statusLabel: "Connection Timeout (DNS ชี้ .99)",
        uptimePct: 0,
        effectiveIn: effectiveIn,
        originLoad: originLoad,
        botRps: botRps,
        leakedBots: leakedBots,
        loads: loads,
        activeProxy: activeProxy,
        failReason: "DNS A-Record ถูกแก้ชี้ไปที่ 203.0.113.99 กดแก้ DNS กลับ .10 ทันที",
        cacheStatus: "NONE"
      };
    }

    if (!c.proxy1Online && !upg.failover) {
      return {
        statusCode: 0,
        statusLabel: "Connection Timeout (Proxy-1 ล่ม)",
        uptimePct: 0,
        effectiveIn: effectiveIn,
        originLoad: originLoad,
        botRps: botRps,
        leakedBots: leakedBots,
        loads: loads,
        activeProxy: "proxy-1",
        failReason: "Proxy-1 หยุดทำงานและยังไม่ได้เปิด Proxy-2 + Keepalived VIP",
        cacheStatus: "NONE"
      };
    }

    if (c.tlsExpired) {
      return {
        statusCode: 0,
        statusLabel: "TLS Handshake Failed (ERR_CERT_DATE_INVALID)",
        uptimePct: 0,
        effectiveIn: effectiveIn,
        originLoad: originLoad,
        botRps: botRps,
        leakedBots: leakedBots,
        loads: loads,
        activeProxy: activeProxy,
        failReason: "ใบรับรอง TLS หมดอายุที่หน้าด่าน เบราว์เซอร์ตัดตั้งแต่ TLS Handshake กด certbot renew ทันที",
        cacheStatus: "ERROR"
      };
    }

    if (c.nginxBroken) {
      return {
        statusCode: 502,
        statusLabel: "502 Bad Gateway (nginx.conf พัง)",
        uptimePct: 0,
        effectiveIn: effectiveIn,
        originLoad: originLoad,
        botRps: botRps,
        leakedBots: leakedBots,
        loads: loads,
        activeProxy: activeProxy,
        failReason: "มีการปล่อย nginx.conf ที่ชี้ไป offline-node:9999 กด Rollback ทันที",
        cacheStatus: "ERROR"
      };
    }

    if (selfBanned) {
      return {
        statusCode: 429,
        statusLabel: "429 Self-Ban (Missing XFF)",
        uptimePct: 0,
        effectiveIn: effectiveIn,
        originLoad: originLoad,
        botRps: botRps,
        leakedBots: leakedBots,
        loads: loads,
        activeProxy: activeProxy,
        failReason: "เปิด Rate Limiting โดยไม่มี X-Forwarded-For หลังบ้านเลยแบน IP Proxy แทน",
        cacheStatus: "BYPASS"
      };
    }

    var activeTargets = [];
    if (upg.roundRobin) {
      for (var i = 0; i < nodeCount; i += 1) {
        if (!upg.healthCheck || wNodes[i]) activeTargets.push(i);
      }
    } else {
      activeTargets.push(0);
    }

    if (!activeTargets.length) {
      return {
        statusCode: 502,
        statusLabel: "502 Bad Gateway (ไม่มีโหนดทำงาน)",
        uptimePct: 0,
        effectiveIn: effectiveIn,
        originLoad: originLoad,
        botRps: botRps,
        leakedBots: leakedBots,
        loads: loads,
        activeProxy: activeProxy,
        failReason: "โหนดหลังบ้านดับทั้งหมด รีสตาร์ทโหนดทันที",
        cacheStatus: "NONE"
      };
    }

    var perTarget = Math.round((originLoad / activeTargets.length) * 10) / 10;
    var okUsers = 0;
    var droppedDead = false;
    var overloaded = false;

    for (var j = 0; j < activeTargets.length; j += 1) {
      var idx = activeTargets[j];
      loads[idx] = perTarget;
      if (!wNodes[idx]) {
        droppedDead = true;
      } else if (perTarget > 4) {
        overloaded = true;
      } else {
        okUsers += 1;
      }
    }

    var mutHint = c.botMutated && rateLimitActive ? " (บอทกลายพันธุ์หลุด +10 req/s กดอัปเดตกฎบอท)" : "";
    var uptimePct = Math.round((okUsers / activeTargets.length) * 100);
    if (okUsers === 0) {
      return {
        statusCode: droppedDead && !overloaded ? 502 : 503,
        statusLabel: droppedDead && !overloaded ? "502 Bad Gateway" : "503 Service Unavailable",
        uptimePct: 0,
        effectiveIn: effectiveIn,
        originLoad: originLoad,
        botRps: botRps,
        leakedBots: leakedBots,
        loads: loads,
        activeProxy: activeProxy,
        failReason: droppedDead && !overloaded
          ? "ส่งคำขอเข้าเครื่องที่ดับอยู่ (web-1/web-2) เพราะยังไม่มี Health Check"
          : "โหลดเฉลี่ย " + perTarget + " req/s เกินความจุ 4 req/s ต่อเครื่อง" + mutHint,
        cacheStatus: upg.cache ? "HIT" : "MISS"
      };
    }

    if (uptimePct < 100) {
      return {
        statusCode: 200,
        statusLabel: "200 OK (รวนบางส่วน " + uptimePct + "%)",
        uptimePct: uptimePct,
        effectiveIn: effectiveIn,
        originLoad: originLoad,
        botRps: botRps,
        leakedBots: leakedBots,
        loads: loads,
        activeProxy: activeProxy,
        failReason: droppedDead
          ? "มีคำขอบางส่วนหลุดไปโหนดที่ดับเพราะยังไม่เปิด Health Check"
          : "มีโหนดรับโหลดเกิน 4 req/s บางส่วน" + mutHint,
        cacheStatus: upg.cache ? "HIT" : "MISS"
      };
    }

    return {
      statusCode: 200,
      statusLabel: "200 OK (Healthy)",
      uptimePct: 100,
      effectiveIn: effectiveIn,
      originLoad: originLoad,
      botRps: botRps,
      leakedBots: leakedBots,
      loads: loads,
      activeProxy: activeProxy,
      failReason: "",
      cacheStatus: upg.cache ? "HIT" : "PASS"
    };
  }

  function sampleCrisisMetric(c, res) {
    var totalIn = (c.baseRps || 8) + (res.botRps || 0);
    var err = res.statusCode === 200 ? Math.max(0, 100 - res.uptimePct) : 100;
    var lat = res.statusCode === 0 ? 0 : (res.statusCode !== 200 ? 260 : (c.upgrades.cache ? 20 : 65));
    return {
      rps: totalIn,
      errorRate: err,
      latencyMs: lat,
      statusCode: res.statusCode,
      uptimePct: res.uptimePct
    };
  }

  function buyOrToggleCrisisUpgrade(c, upgradeId) {
    var def = CRISIS_UPGRADES.filter(function (u) { return u.id === upgradeId; })[0];
    if (!def || c.finished) return { ok: false, reason: "ไม่พบอัปเกรดนี้" };
    if (c.paused) return { ok: false, reason: "ต้องกดเล่นต่อก่อนจึงจะปรับระบบได้" };

    if (!c.bought[upgradeId]) {
      if (c.credits < def.cost) {
        return { ok: false, reason: "เครดิตไม่พอ (ต้องการ " + def.cost + ")" };
      }
      c.credits -= def.cost;
      c.bought[upgradeId] = true;
      c.upgrades[upgradeId] = true;
      if (upgradeId === "web4") {
        c.webNodes[3] = true;
      }
      appendCrisisLog(c, "ok", "ติดตั้ง " + def.label + " (-" + def.cost + " เครดิต)");
      return { ok: true, boughtNow: true, active: true, def: def };
    }

    c.upgrades[upgradeId] = !c.upgrades[upgradeId];
    if (upgradeId === "web4") {
      c.webNodes[3] = !!c.upgrades[upgradeId];
    }
    appendCrisisLog(c, "info", (c.upgrades[upgradeId] ? "เปิดใช้ " : "ปิด ") + def.label);
    return { ok: true, boughtNow: false, active: !!c.upgrades[upgradeId], def: def };
  }

  function runCrisisAction(c, actionId) {
    if (c.finished) return { ok: false, msg: "จบภารกิจแล้ว" };
    if (c.paused) return { ok: false, msg: "ต้องกดเล่นต่อก่อนจึงจะซ่อมระบบได้" };
    var def = CRISIS_ACTIONS.filter(function (a) { return a.id === actionId; })[0];
    if (!def) return { ok: false, msg: "ไม่รู้จักคำสั่งซ่อม" };

    var upg = c.upgrades || {};
    var needsFix = false;
    if (actionId === "restart-web") {
      needsFix = !c.webNodes[0] || !c.webNodes[1] || !c.webNodes[2] || (upg.web4 && !c.webNodes[3]);
    } else if (actionId === "restart-proxy1") {
      needsFix = !c.proxy1Online;
    } else if (actionId === "renew-tls") {
      needsFix = !!c.tlsExpired;
    } else if (actionId === "fix-dns") {
      needsFix = !!c.dnsHijacked;
    } else if (actionId === "rollback-nginx") {
      needsFix = !!c.nginxBroken;
    } else if (actionId === "tighten-rl") {
      needsFix = !!(c.botFlood && c.botMutated);
    }

    if (!needsFix) return { ok: false, msg: "ส่วนนี้ทำงานปกติอยู่แล้ว" };

    var cd = c.cooldowns && c.cooldowns[actionId] ? c.cooldowns[actionId] : 0;
    if (cd > 0) {
      return { ok: false, msg: "กำลังคูลดาวน์ รอ " + Math.ceil(cd) + " วินาที" };
    }
    if (c.credits < def.cost) {
      return { ok: false, msg: "เครดิตไม่พอ (ต้องการ " + def.cost + ")" };
    }

    c.credits -= def.cost;
    c.cooldowns = c.cooldowns || {};
    c.cooldowns[actionId] = def.cooldownSec;

    if (actionId === "restart-web") {
      c.webNodes[0] = true;
      c.webNodes[1] = true;
      c.webNodes[2] = true;
      if (upg.web4) c.webNodes[3] = true;
      appendCrisisLog(c, "ok", "รีสตาร์ทโหนดหลังบ้านทุกตัวกลับมาออนไลน์ (-" + def.cost + ")");
      return { ok: true, msg: "รีสตาร์ทคลัสเตอร์ web-* เรียบร้อย" };
    }
    if (actionId === "restart-proxy1") {
      c.proxy1Online = true;
      appendCrisisLog(c, "ok", "รีสตาร์ท Proxy-1 กลับมาออนไลน์ (-" + def.cost + ")");
      return { ok: true, msg: "Proxy-1 กลับมาทำงานแล้ว" };
    }
    if (actionId === "renew-tls") {
      c.tlsExpired = false;
      appendCrisisLog(c, "ok", "รัน certbot renew ต่ออายุใบรับรอง TLS สำเร็จ (-" + def.cost + ")");
      return { ok: true, msg: "ต่ออายุ TLS สำเร็จ (200 OK)" };
    }
    if (actionId === "fix-dns") {
      c.dnsHijacked = false;
      appendCrisisLog(c, "ok", "แก้ DNS A-Record กลับเป็น 203.0.113.10 แล้ว (-" + def.cost + ")");
      return { ok: true, msg: "แก้ DNS กลับ .10 เรียบร้อย" };
    }
    if (actionId === "rollback-nginx") {
      c.nginxBroken = false;
      appendCrisisLog(c, "ok", "Rollback nginx.conf สำเร็จ (-" + def.cost + ")");
      return { ok: true, msg: "Rollback nginx.conf เรียบร้อย" };
    }
    c.botMutated = false;
    appendCrisisLog(c, "ok", "อัปเดตกฎ Rate Limit สกัดบอทกลายพันธุ์แล้ว (-" + def.cost + ")");
    return { ok: true, msg: "อัปเดตกฎป้องกันบอทแล้ว" };
  }

  function gradeCrisis(avgUptime) {
    if (avgUptime >= 88) return "S";
    if (avgUptime >= 75) return "A";
    if (avgUptime >= 60) return "B";
    return "C";
  }

  function tickCrisis(c, dtSeconds) {
    if (!c || c.finished || c.paused) return evaluateCrisis(c);
    var dt = Math.max(0.5, dtSeconds || 1);
    var prevSec = Math.floor(c.elapsed);
    c.elapsed = Math.min(CRISIS_DURATION, c.elapsed + dt);
    var curSec = Math.floor(c.elapsed);

    if (c.cooldowns) {
      Object.keys(c.cooldowns).forEach(function (k) {
        c.cooldowns[k] = Math.max(0, (c.cooldowns[k] || 0) - dt);
      });
    }

    function pickOnlineWeb(startIdx) {
      for (var k = 0; k < 3; k += 1) {
        var idx = (startIdx + k) % 3;
        if (c.webNodes[idx]) return idx;
      }
      return startIdx % 3;
    }

    if (curSec >= 10 && !c.firedEvents.web2Crash) {
      c.firedEvents.web2Crash = true;
      c.webNodes[1] = false;
      appendCrisisLog(c, "err", "ระลอก 1: web-2 ค้างหยุดตอบสนอง");
      pushCrisisAlert(c, "err", "web-2 ค้างหยุดตอบสนอง", "เปิด Health Check หรือกดรีสตาร์ท web-*");
    }
    if (curSec >= 18 && !c.firedEvents.dnsDrift) {
      c.firedEvents.dnsDrift = true;
      c.dnsHijacked = true;
      c.baseRps = 11;
      appendCrisisLog(c, "err", "ระลอก 2: DNS A-Record หลุดไป .99 พร้อมทราฟฟิกเพิ่มเป็น 11 req/s");
      pushCrisisAlert(c, "err", "DNS หลุดชี้ไป .99", "ทราฟฟิกเพิ่มเป็น 11 req/s กดแก้ DNS -> .10");
    }
    if (curSec >= 26 && !c.firedEvents.botFlood) {
      c.firedEvents.botFlood = true;
      c.botFlood = true;
      c.botRps = 18;
      c.botMutated = false;
      appendCrisisLog(c, "err", "ระลอก 3: บอทลงทะเบียนระลอกแรกบุก +18 req/s");
      pushCrisisAlert(c, "err", "บอทลงทะเบียนบุก +18 req/s", "ต้องเปิด XFF คู่ Rate Limiting (ไม่งั้นติด 429)");
    }
    if (curSec >= 35 && !c.firedEvents.doubleWebCrash) {
      c.firedEvents.doubleWebCrash = true;
      c.webNodes[0] = false;
      c.webNodes[2] = false;
      appendCrisisLog(c, "err", "ระลอก 4: web-1 และ web-3 ดับพร้อมกัน");
      pushCrisisAlert(c, "err", "web-1 และ web-3 ดับพร้อมกัน", "กดรีสตาร์ท web-* ด่วน");
    }
    if (curSec >= 44 && !c.firedEvents.tlsAndNginx) {
      c.firedEvents.tlsAndNginx = true;
      c.tlsExpired = true;
      c.nginxBroken = true;
      appendCrisisLog(c, "err", "ระลอก 5: ใบรับรอง TLS หมดอายุ (ERR_CERT) และ nginx.conf พัง (502) พร้อมกัน");
      pushCrisisAlert(c, "err", "TLS หมดอายุ + nginx.conf 502 ซ้อน", "กดทั้ง certbot renew และ Rollback nginx");
    }
    if (curSec >= 54 && !c.firedEvents.proxyAndMutatedBots) {
      c.firedEvents.proxyAndMutatedBots = true;
      c.proxy1Online = false;
      c.botFlood = true;
      c.botRps = 26;
      c.botMutated = true;
      appendCrisisLog(c, c.upgrades.failover ? "warn" : "err",
        "ระลอก 6: Proxy-1 ล่มพร้อมบอทกลายพันธุ์ +26 req/s (หลุดกฎเดิม +10)");
      pushCrisisAlert(
        c,
        c.upgrades.failover ? "warn" : "err",
        "Proxy-1 ล่ม + บอทกลายพันธุ์ +26 req/s",
        c.upgrades.failover
          ? "Proxy-2 รับช่วงต่อแล้ว กดอัปเดตกฎบอท (+10 หลุด)"
          : "รีสตาร์ท Proxy-1 หรือเปิด VIP และอัปเดตกฎบอท"
      );
    }
    if (curSec >= 64 && !c.firedEvents.surgeAndNginx) {
      c.firedEvents.surgeAndNginx = true;
      c.baseRps = 16;
      c.webNodes[1] = false;
      c.nginxBroken = true;
      appendCrisisLog(c, "err", "ระลอก 7: พายุรีเฟรช 16 req/s พร้อม web-2 ดับและ nginx.conf พัง");
      pushCrisisAlert(c, "err", "พายุรีเฟรช 16 req/s + web-2 + 502", "Rollback nginx, รีสตาร์ท web-* และควรมี Cache");
    }
    if (curSec >= 74 && !c.firedEvents.finalMeltdown) {
      c.firedEvents.finalMeltdown = true;
      c.baseRps = 26;
      c.dnsHijacked = true;
      c.tlsExpired = true;
      c.proxy1Online = false;
      c.botFlood = true;
      c.botRps = 30;
      c.botMutated = true;
      c.webNodes[0] = false;
      c.webNodes[2] = false;
      appendCrisisLog(c, "err", "ระลอก 8: ศึกชี้ชะตา 09:00 (26 req/s) ระบบล่มพร้อมกันหลายชั้น");
      pushCrisisAlert(c, "critical", "ศึกชี้ชะตา 09:00 (26 req/s)", "DNS, TLS, Proxy-1, บอท และ web-* พังพร้อมกันทุกชั้น");
    }

    var cs = c.chaosSchedule || {};
    if (cs.surpriseSec && curSec >= cs.surpriseSec && !c.firedEvents.surpriseOom) {
      c.firedEvents.surpriseOom = true;
      var sIdx = pickOnlineWeb(cs.surpriseWebIdx || 0);
      c.webNodes[sIdx] = false;
      appendCrisisLog(c, "err", "[เหตุสุ่ม] web-" + (sIdx + 1) + " ค้างจาก OOM Killed กะทันหัน");
      pushCrisisAlert(c, "err", "[เหตุสุ่ม] web-" + (sIdx + 1) + " OOM Killed", "โหนดดับกะทันหัน ตรวจโหลดและกดรีสตาร์ท web-*");
    }
    if (cs.aftershockSec && curSec >= cs.aftershockSec && !c.firedEvents.aftershock) {
      c.firedEvents.aftershock = true;
      var aIdx = pickOnlineWeb(cs.aftershockWebIdx || 0);
      c.webNodes[aIdx] = false;
      c.nginxBroken = true;
      appendCrisisLog(c, "err", "[อาฟเตอร์ช็อก] web-" + (aIdx + 1) + " ดับซ้ำพร้อม nginx.conf พัง (502)");
      pushCrisisAlert(c, "err", "[อาฟเตอร์ช็อก] web-" + (aIdx + 1) + " ดับ + nginx 502", "กด Rollback nginx และรีสตาร์ท web-*");
    }

    var res = evaluateCrisis(c);
    c.uptimeSum += res.uptimePct;
    c.uptimeTicks += 1;

    if (res.statusCode === 200 && res.uptimePct > 0) {
      var enrollGain = Math.max(1, Math.round((res.uptimePct / 100) * 6));
      var coursePick = c.courses[c.uptimeTicks % c.courses.length];
      var actualGain = Math.min(coursePick.seatsLeft, enrollGain);
      coursePick.seatsLeft -= actualGain;
      coursePick.enrolled += actualGain;
      c.registeredCount += actualGain;
    }

    if (Math.floor(curSec / 3) > Math.floor(prevSec / 3)) {
      if (res.uptimePct === 100) {
        c.credits += 10;
      } else if (res.uptimePct >= 50) {
        c.credits += 6;
      } else if (c.credits < 12) {
        c.credits += 4;
      }
    }

    c.metricHistory = pushMetricSample(c.metricHistory, sampleCrisisMetric(c, res), 24);

    if (c.elapsed >= CRISIS_DURATION) {
      c.finished = true;
      c.running = false;
      var avgUp = c.uptimeTicks > 0 ? Math.round(c.uptimeSum / c.uptimeTicks) : 0;
      c.gradeResult = {
        grade: gradeCrisis(avgUp),
        avgUptime: avgUp,
        registered: c.registeredCount,
        creditsLeft: c.credits
      };
      appendCrisisLog(c, "ok", "จบภารกิจ 90 วินาที: Uptime เฉลี่ย " + avgUp + "% (เกรด " + c.gradeResult.grade + ")");
    }

    return res;
  }

  function buildCrisisTopology(c) {
    var sim = evaluateCrisis(c);
    var upg = c.upgrades || {};
    var p1 = c.proxy1Online !== false;
    var fo = !!upg.failover;
    var hasWeb4 = !!upg.web4;
    var wNodes = c.webNodes || [true, true, true, false];
    var loads = sim.loads || [0, 0, 0, 0];
    var botRps = c.botFlood ? (c.botRps || 18) : 0;
    var totalIn = (c.baseRps || 8) + botRps;
    var dnsOk = !c.dnsHijacked;
    var edgeBlocked = c.dnsHijacked || c.tlsExpired || c.nginxBroken;

    var ys = hasWeb4 ? [52, 136, 220, 304] : [74, 180, 286];
    var count = hasWeb4 ? 4 : 3;

    function webStatus(i) {
      if (!wNodes[i]) return "error";
      if (loads[i] > 4) return "error";
      if (loads[i] > 3) return "warn";
      return "ok";
    }

    var dnsLabel = c.dnsHijacked ? "DNS .99" : "ถาม DNS";
    var trafficLabel = c.botFlood && !(upg.rateLimit && upg.xff)
      ? "Bot+" + totalIn + " rps"
      : c.botFlood && c.botMutated && upg.rateLimit && upg.xff
        ? "Mut+" + totalIn + " rps"
        : totalIn + " req/s";

    var p1Label = !dnsOk ? "Bypassed" : !p1 ? "Offline" : c.tlsExpired ? "TLS Exp" : c.nginxBroken ? "502 Nginx" : sim.statusCode === 429 ? "429 Ban" : trafficLabel;
    var p1Bi = dnsOk && p1 && !c.tlsExpired && !c.nginxBroken;
    var p2Label = !dnsOk ? (fo ? "VIP Sync" : "Off") : !p1 && fo ? (c.tlsExpired ? "TLS Exp" : c.nginxBroken ? "502 Nginx" : "Failover .10") : (fo ? "VIP Sync" : "Off");
    var p2Bi = dnsOk && !p1 && fo && !c.tlsExpired && !c.nginxBroken;

    var edges = [
      {
        from: "client",
        to: "dns",
        label: dnsLabel,
        reverseLabel: c.dnsHijacked ? "203.0.113.99" : "203.0.113.10",
        status: c.dnsHijacked ? "error" : "dns",
        reverseStatus: c.dnsHijacked ? "error" : "dns",
        bidirectional: true
      },
      {
        from: "client",
        to: "proxy-1",
        label: p1Label,
        reverseLabel: p1Bi && sim.statusCode === 200 ? "200" : "",
        status: !dnsOk ? "idle" : (!p1 || c.tlsExpired || c.nginxBroken || sim.statusCode === 429 ? "error" : (c.botFlood && (!(upg.rateLimit && upg.xff) || c.botMutated)) ? "warn" : "ok"),
        reverseStatus: sim.statusCode === 200 ? "ok" : "error",
        dashed: !dnsOk || !p1,
        bidirectional: p1Bi
      },
      {
        from: "client",
        to: "proxy-2",
        label: p2Label,
        status: !dnsOk || p1 || !fo ? "idle" : (c.tlsExpired || c.nginxBroken ? "error" : "accent"),
        dashed: !dnsOk || p1 || !fo,
        bidirectional: p2Bi
      }
    ];

    var webNodes = [];
    for (var i = 0; i < count; i += 1) {
      var wid = "web-" + (i + 1);
      var upOk = !edgeBlocked && !!wNodes[i] && loads[i] <= 4 && sim.statusCode === 200;
      var targeted = upg.roundRobin || i === 0;
      edges.push({
        from: sim.activeProxy,
        to: wid,
        status: c.dnsHijacked ? "idle" : (c.nginxBroken && targeted ? "error" : (!targeted || sim.statusCode === 0 || c.tlsExpired ? "idle" : webStatus(i))),
        dashed: !targeted || !wNodes[i] || sim.statusCode === 0 || edgeBlocked,
        bidirectional: targeted && upOk
      });
      webNodes.push({
        id: wid,
        x: 646,
        y: ys[i],
        compact: hasWeb4,
        label: wNodes[i] ? wid + " (" + loads[i] + "/4)" : wid + " (ดับ)",
        sub: "10.0.1." + (21 + i) + ":8080",
        status: webStatus(i),
        bar: wNodes[i] ? Math.min(1, loads[i] / 4) : 0,
        clickable: true
      });
    }

    var p1Sub = c.tlsExpired
      ? "TLS Expired (ERR_CERT)"
      : c.nginxBroken
        ? "502 Bad proxy_pass"
        : (upg.xff ? "XFF: ON" : "XFF: OFF") + (upg.rateLimit ? (c.botMutated ? " · RL!" : " · RL") : "");

    return {
      idPrefix: "crisis",
      nodes: [
        {
          id: "client",
          x: 98,
          y: 92,
          label: c.botFlood ? "ผู้ใช้ + บอท" : "ผู้ใช้ลงทะเบียน",
          sub: totalIn + " req/s",
          status: c.botFlood && (!(upg.rateLimit && upg.xff) || c.botMutated) ? "error" : "ok"
        },
        {
          id: "dns",
          x: 98,
          y: 266,
          label: "DNS Resolver",
          sub: c.dnsHijacked ? "198.51.100.53 -> .99" : "198.51.100.53 -> .10",
          status: c.dnsHijacked ? "error" : "dns"
        },
        {
          id: "proxy-1",
          x: 368,
          y: 96,
          label: p1 ? "Proxy-1 (เปิด)" : "Proxy-1 (ดับ)",
          sub: p1Sub,
          status: p1 ? (sim.statusCode === 429 || c.tlsExpired || sim.statusCode === 502 ? "error" : "accent") : "error",
          clickable: true
        },
        {
          id: "proxy-2",
          x: 368,
          y: 262,
          label: fo ? (p1 ? "Proxy-2 (สำรอง)" : "Proxy-2 (VIP)") : "Proxy-2 (ปิด)",
          sub: "10.0.1.3 Keepalived",
          status: !fo ? "idle" : (p1 ? "ok" : (c.tlsExpired || c.nginxBroken ? "error" : "accent"))
        }
      ].concat(webNodes),
      edges: edges
    };
  }

  function buildCrisisAmbientFlow(c) {
    var sim = evaluateCrisis(c);
    var upg = c.upgrades || {};
    var nodeCount = upg.web4 ? 4 : 3;
    if (c.dnsHijacked) {
      return [{ path: ["client", "dns"], color: "error", rateMs: 650, bounceAtEnd: true }];
    }
    var streams = [{ path: ["client", "dns"], color: "accent", rateMs: 2600 }];
    if (sim.statusCode === 0 && !c.tlsExpired) {
      streams.push({ path: ["client", "proxy-1"], color: "error", rateMs: 740, bounceAtEnd: true });
      return streams;
    }
    if (c.tlsExpired || c.nginxBroken || sim.statusCode === 429) {
      streams.push({ path: ["client", sim.activeProxy], color: "error", rateMs: 680, bounceAtEnd: true });
      return streams;
    }
    var targets = upg.roundRobin ? nodeCount : 1;
    var activeFound = false;
    for (var i = 0; i < targets; i += 1) {
      var up = !!(c.webNodes || [])[i];
      if (!upg.roundRobin || !upg.healthCheck || up) {
        activeFound = true;
        var ok = up && sim.loads[i] <= 4;
        streams.push({
          path: ["client", sim.activeProxy, "web-" + (i + 1)],
          color: ok ? "ok" : "error",
          rateMs: 560 + i * 110,
          bounceAtEnd: !ok
        });
      }
    }
    if (!activeFound) {
      streams.push({ path: ["client", sim.activeProxy], color: "error", rateMs: 720, bounceAtEnd: true });
    }
    if (c.botFlood) {
      if (upg.rateLimit && upg.xff && c.botMutated) {
        streams.push({ path: ["client", sim.activeProxy, "web-1"], color: "error", rateMs: 420, speedMs: 240, bounceAtEnd: true });
      } else if (upg.rateLimit && upg.xff) {
        streams.push({ path: ["client", sim.activeProxy], color: "warn", rateMs: 440, speedMs: 240, bounceAtEnd: true });
      } else if (!upg.rateLimit) {
        streams.push({ path: ["client", sim.activeProxy, "web-1"], color: "error", rateMs: 420, speedMs: 240, bounceAtEnd: true });
      }
    }
    return streams;
  }

  global.GameFeatures = {
    buildPacketXraySteps: buildPacketXraySteps,
    renderPacketXray: renderPacketXray,
    sampleLiveMetrics: sampleLiveMetrics,
    pushMetricSample: pushMetricSample,
    renderMetricsPanel: renderMetricsPanel,
    CRISIS_DURATION: CRISIS_DURATION,
    CRISIS_COURSES: CRISIS_COURSES,
    CRISIS_UPGRADES: CRISIS_UPGRADES,
    CRISIS_ACTIONS: CRISIS_ACTIONS,
    createCrisisState: createCrisisState,
    formatCrisisClock: formatCrisisClock,
    evaluateCrisis: evaluateCrisis,
    buyOrToggleCrisisUpgrade: buyOrToggleCrisisUpgrade,
    runCrisisAction: runCrisisAction,
    tickCrisis: tickCrisis,
    gradeCrisis: gradeCrisis,
    buildCrisisTopology: buildCrisisTopology,
    buildCrisisAmbientFlow: buildCrisisAmbientFlow
  };
})(window);
