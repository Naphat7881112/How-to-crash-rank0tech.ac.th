"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const rootDir = path.resolve(__dirname, "..");
const dataJsPath = path.join(rootDir, "js", "data.js");
const outJsonPath = path.join(rootDir, "docs", "levels-data.json");

function loadGameData() {
  const code = fs.readFileSync(dataJsPath, "utf8");
  const sandbox = { window: {}, globalThis: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.GAME_DATA || sandbox.globalThis.GAME_DATA;
}

function mapQuizQuestion(q) {
  return {
    id: q.id,
    question: q.question,
    singleAttempt: true,
    shuffleChoices: true,
    choices: q.choices.map((text, idx) => ({
      id: `${q.id}-c${idx}`,
      text,
      isCorrect: idx === q.correctIndex,
      feedback: idx === q.correctIndex ? q.explanation : `ยังไม่ตรงประเด็น: ${q.explanation}`
    }))
  };
}

function mapCapstonePart(part) {
  return {
    id: part.id,
    question: part.prompt,
    singleAttempt: true,
    shuffleChoices: true,
    choices: part.options.map((text, idx) => ({
      id: `${part.id}-c${idx}`,
      text,
      isCorrect: idx === part.correctIndex,
      feedback: idx === part.correctIndex ? "แนวทางนี้ป้องกัน SPOF และปกป้องหลังบ้านได้ครบถ้วน" : "ยังเสี่ยงทำให้ระบบล่มเมื่อทราฟฟิกสูงหรือประตูหลักดับ"
    }))
  };
}

function mapHints(rawHints) {
  return rawHints.map((text, idx) => ({
    tier: idx + 1,
    triggerAfterFails: idx === 0 ? 1 : idx === 1 ? 2 : 3,
    text
  }));
}

function buildEngineSpecForStage(stage) {
  if (stage.id === "stage-0") {
    return {
      interactionType: "terminal",
      topology: {
        visibleNodes: ["client", "dns", "proxy-1"],
        visibleEdges: [
          { id: "e0-dns", from: "client", to: "dns", label: "ถาม IP", protocol: "dns", style: "dashed" },
          { id: "e0-http", from: "client", to: "proxy-1", label: "ขอหน้าเว็บ -> 200 OK", protocol: "https", style: "solid" }
        ],
        initialNodeStates: {
          client: { label: "เบราว์เซอร์", ip: "198.51.100.42", roleLabel: "Client", status: "online" },
          dns: { label: "DNS Resolver", ip: "198.51.100.53", port: "53", roleLabel: "สมุดโทรศัพท์ของเว็บ", status: "online" },
          "proxy-1": { label: "เซิร์ฟเวอร์เว็บ", ip: "203.0.113.10", port: "443", roleLabel: "หน้าเว็บมหาลัย (แบบย่อ)", status: "online" }
        },
        showServiceStatusBar: false,
        highlightNodes: ["dns", "proxy-1"]
      },
      interaction: {
        prompt: "lab:~$",
        welcomeMessage: "ลองสั่ง nslookup rank0tech.ac.th และ ping rank0tech.ac.th เพื่อดูการแปลชื่อโดเมนและ ICMP Echo Reply",
        quickCommands: [
          { label: "ถาม DNS", command: "nslookup rank0tech.ac.th" },
          { label: "ตรวจ ICMP Ping", command: "ping rank0tech.ac.th" }
        ],
        commands: [
          {
            id: "cmd-0-nslookup",
            matchPatterns: ["nslookup rank0tech.ac.th", "dig rank0tech.ac.th"],
            outputLines: ["Server: 198.51.100.53", "Name: rank0tech.ac.th", "Address: 203.0.113.10"],
            statusCode: null,
            animation: { path: ["client", "dns", "client"], color: "sky", label: "DNS Query" },
            completesObjectiveId: "obj-0-nslookup"
          },
          {
            id: "cmd-0-ping",
            matchPatterns: ["ping rank0tech.ac.th"],
            outputLines: [
              "PING rank0tech.ac.th (203.0.113.10): 56 data bytes",
              "64 bytes from 203.0.113.10: icmp_seq=1 ttl=56 time=11.4 ms (ICMP Echo Reply)"
            ],
            statusCode: null,
            animation: { path: ["client", "proxy-1", "client"], color: "green", label: "ICMP Echo Reply" },
            completesObjectiveId: "obj-0-ping"
          }
        ]
      }
    };
  }

  if (stage.id === "stage-1") {
    return {
      interactionType: "terminal",
      topology: {
        visibleNodes: ["client", "dns", "proxy-1", "broken-ip"],
        visibleEdges: [
          { id: "e1-dns", from: "client", to: "dns", label: "ถาม DNS", protocol: "dns", style: "dashed" },
          { id: "e1-target", from: "client", to: "proxy-1", label: "HTTPS GET /", protocol: "https", style: "solid" },
          { id: "e1-broken", from: "client", to: "broken-ip", label: "Timeout -> .99", protocol: "https", style: "dashed" }
        ],
        initialNodeStates: {
          client: { label: "ผู้ใช้ (คุณ)", ip: "198.51.100.42", roleLabel: "Client", status: "online" },
          dns: { label: "DNS Resolver", ip: "198.51.100.53", port: "53", roleLabel: "แปลงโดเมนเป็น IP", status: "online" },
          "proxy-1": { label: "Proxy-1 (หน้าด่าน)", ip: "203.0.113.10", port: "443", roleLabel: "เซิร์ฟเวอร์จริง", status: "online" },
          "broken-ip": { label: "เครื่องที่ไม่ทำงาน", ip: "203.0.113.99", port: "443", roleLabel: "ปลายทาง Timeout", status: "offline" }
        },
        showServiceStatusBar: true,
        highlightNodes: ["dns", "broken-ip"]
      },
      interaction: {
        prompt: "lab:~$",
        welcomeMessage: "ตรวจค่า DNS ปัจจุบันด้วย nslookup หรือ ping แล้วแก้ Record @ ในแผง DNS Management ให้ชี้ผิดไป 203.0.113.99 เพื่อทำให้เว็บล่ม",
        quickCommands: [
          { label: "ตรวจ DNS", command: "nslookup rank0tech.ac.th" },
          { label: "ตรวจ ICMP Ping", command: "ping rank0tech.ac.th" }
        ],
        commands: [
          {
            id: "cmd-nslookup",
            matchPatterns: ["nslookup rank0tech.ac.th", "dig rank0tech.ac.th"],
            outputLines: ["Server: 198.51.100.53", "Name: rank0tech.ac.th", "Address: 203.0.113.10"],
            statusCode: null,
            animation: { path: ["client", "dns", "client"], color: "sky", label: "DNS Query" },
            completesObjectiveId: "obj-1-check"
          },
          {
            id: "cmd-ping-ok",
            matchPatterns: ["ping rank0tech.ac.th"],
            whenState: { dnsIp: "203.0.113.10" },
            outputLines: [
              "PING rank0tech.ac.th (203.0.113.10): 56 data bytes",
              "64 bytes from 203.0.113.10: icmp_seq=1 ttl=56 time=11.4 ms"
            ],
            statusCode: null,
            animation: { path: ["client", "proxy-1", "client"], color: "green", label: "ICMP Echo Reply" },
            completesObjectiveId: "obj-1-check"
          },
          {
            id: "cmd-ping-mispoint",
            matchPatterns: ["ping rank0tech.ac.th"],
            whenState: { dnsIp: "203.0.113.99" },
            outputLines: ["PING rank0tech.ac.th (203.0.113.99): 56 data bytes", "Request timeout for icmp_seq 1"],
            statusCode: null,
            animation: { path: ["client", "broken-ip"], color: "red", label: "ICMP Timeout" },
            completesObjectiveId: "obj-1-crash"
          }
        ]
      }
    };
  }

  if (stage.id === "stage-2") {
    return {
      interactionType: "terminal",
      topology: {
        visibleNodes: ["client", "proxy-1", "main-web", "offline-node"],
        visibleEdges: [
          { id: "e2-https", from: "client", to: "proxy-1", label: "HTTPS :443", protocol: "https", style: "solid" },
          { id: "e2-main", from: "proxy-1", to: "main-web", label: "/ -> :3000", protocol: "internal", style: "solid" },
          { id: "e2-off", from: "proxy-1", to: "offline-node", label: "/old-service -> 502", protocol: "internal", style: "dashed" }
        ],
        initialNodeStates: {
          client: { label: "ผู้ใช้ (คุณ)", ip: "198.51.100.42", roleLabel: "Client", status: "online" },
          "proxy-1": { label: "Proxy-1 (หน้าด่าน)", ip: "203.0.113.10", port: "443", roleLabel: "Reverse Proxy", status: "online" },
          "main-web": { label: "main-web", ip: "10.0.1.11", port: "3000", roleLabel: "เว็บหลัก (200 / 404)", status: "online" },
          "offline-node": { label: "old-service", ip: "10.0.1.99", port: "9999", roleLabel: "ปิดพอร์ต (502)", status: "offline" }
        },
        showServiceStatusBar: true,
        highlightNodes: ["main-web", "offline-node"]
      },
      interaction: {
        prompt: "lab:~$",
        welcomeMessage: "ทดสอบพาธ /old-service (502), /secret-page (404) และปิด main-web:3000 ในเว็บจำลอง แล้วเทียบผลกับคำสั่ง ping/nslookup",
        quickCommands: [
          { label: "ตรวจ DNS", command: "nslookup rank0tech.ac.th" },
          { label: "ตรวจ ICMP Ping", command: "ping rank0tech.ac.th" }
        ],
        commands: [
          {
            id: "cmd-open-old",
            matchPatterns: ["open https://rank0tech.ac.th/old-service"],
            outputLines: ["HTTP/1.1 502 Bad Gateway (upstream 10.0.1.99:9999 connection refused)"],
            statusCode: 502,
            animation: { path: ["client", "proxy-1", "offline-node"], color: "red", label: "502 Bad Gateway" },
            completesObjectiveId: "obj-2-old"
          },
          {
            id: "cmd-open-404",
            matchPatterns: ["open https://rank0tech.ac.th/secret-page"],
            whenState: { mainWebOnline: true },
            outputLines: ["HTTP/1.1 404 Not Found"],
            statusCode: 404,
            animation: { path: ["client", "proxy-1", "main-web", "proxy-1", "client"], color: "amber", label: "404 Not Found" },
            completesObjectiveId: "obj-2-404"
          },
          {
            id: "cmd-open-main-down",
            matchPatterns: ["open https://rank0tech.ac.th/"],
            whenState: { mainWebOnline: false },
            outputLines: ["HTTP/1.1 502 Bad Gateway (main-web 10.0.1.11:3000 offline)"],
            statusCode: 502,
            animation: { path: ["client", "proxy-1", "main-web"], color: "red", label: "main-web Down -> 502" },
            completesObjectiveId: "obj-2-crash"
          },
          {
            id: "cmd-ping-2",
            matchPatterns: ["ping rank0tech.ac.th"],
            outputLines: [
              "PING rank0tech.ac.th (203.0.113.10): 56 data bytes",
              "64 bytes from 203.0.113.10: icmp_seq=1 ttl=56 time=11.6 ms (Proxy ตอบ ICMP ได้ แม้แอปหลังบ้านดับ)"
            ],
            statusCode: null,
            animation: { path: ["client", "proxy-1", "client"], color: "green", label: "ICMP Echo Reply" }
          }
        ]
      }
    };
  }

  if (stage.id === "stage-3") {
    const matchPage = stage.subPages.find((sp) => sp.id === "matching");
    return {
      interactionType: "proxy-placement",
      topology: {
        visibleNodes: ["bot", "client", "fwd", "main-web"],
        visibleEdges: [
          { id: "e3-b-m", from: "bot", to: "main-web", label: "Direct Flood :3000", protocol: "http", style: "solid" },
          { id: "e3-c-m", from: "client", to: "main-web", label: "เข้าเว็บตรง :3000", protocol: "http", style: "solid" },
          { id: "e3-c-f", from: "client", to: "fwd", label: "ทางเลือก Forward", protocol: "http", style: "dashed" },
          { id: "e3-f-m", from: "fwd", to: "main-web", label: "ผ่าน Forward", protocol: "http", style: "dashed" }
        ],
        initialNodeStates: {
          bot: { label: "บอทโจมตี", ip: "198.51.100.99", roleLabel: "ยิงตรง Public IP", status: "degraded" },
          client: { label: "ผู้ใช้ปกติ", ip: "198.51.100.42", roleLabel: "Client Side", status: "online" },
          fwd: { label: "Forward Proxy", ip: "198.51.100.50", roleLabel: "ทางเลือกฝั่งผู้ใช้", status: "standby" },
          "main-web": { label: "Uni Origin (main-web)", ip: "203.0.113.11", port: "3000", roleLabel: "Public IP เปิดโล่ง (จำลองตัด Proxy-1)", status: "online" }
        },
        showServiceStatusBar: true,
        highlightNodes: ["bot", "main-web"]
      },
      interaction: {
        zones: [
          {
            id: "client-side",
            label: "ฝั่งผู้ใช้ (Forward Proxy)",
            roleTitle: "Forward Proxy",
            shieldText: "โล่ซ่อนตัวตนฝั่งผู้ใช้ (Forward)",
            hiddenTarget: "client"
          },
          {
            id: "server-side",
            label: "ฝั่งเซิร์ฟเวอร์ (Reverse Proxy)",
            roleTitle: "Reverse Proxy",
            shieldText: "โล่ซ่อนโครงสร้างเซิร์ฟเวอร์ (Reverse)",
            hiddenTarget: "server"
          }
        ],
        identityPrompt: "เมื่อ Proxy ยืนอยู่หน้าโซนนี้ ใครเป็นฝ่ายที่ถูกซ่อนตัวตน",
        identityAnswers: {
          "client-side": {
            id: "id-client",
            question: "วางฝั่งผู้ใช้แล้ว ใครถูกซ่อน IP จริง",
            singleAttempt: false,
            shuffleChoices: false,
            choices: [
              { id: "ic-a", text: "ฝั่งผู้ใช้ (Client)", isCorrect: true, feedback: "ถูกต้อง Forward Proxy ปกป้องและซ่อนฝั่งผู้ใช้" },
              { id: "ic-b", text: "ฝั่งเซิร์ฟเวอร์ (Server)", isCorrect: false, feedback: "ยังไม่ถูก" }
            ]
          },
          "server-side": {
            id: "id-server",
            question: "วางฝั่งเซิร์ฟเวอร์แล้ว ใครถูกซ่อนโครงสร้างภายใน",
            singleAttempt: false,
            shuffleChoices: false,
            choices: [
              { id: "is-a", text: "ฝั่งเซิร์ฟเวอร์ (Server)", isCorrect: true, feedback: "ถูกต้อง Reverse Proxy ปกป้องและบังหลังบ้าน" },
              { id: "is-b", text: "ฝั่งผู้ใช้ (Client)", isCorrect: false, feedback: "ยังไม่ถูก" }
            ]
          }
        },
        memoryRule: "Forward ปกป้องผู้ใช้ / Reverse ปกป้องเซิร์ฟเวอร์",
        matchingCards: (matchPage.cards || []).map((c) => ({
          id: c.id,
          title: c.title,
          description: c.title,
          correctType: c.expected,
          feedback: c.expected === "forward" ? "Forward Proxy (ฝั่งผู้ใช้)" : "Reverse Proxy (ฝั่งเซิร์ฟเวอร์)"
        }))
      }
    };
  }

  if (stage.id === "stage-4") {
    return {
      interactionType: "nginx-config",
      topology: {
        visibleNodes: ["client", "proxy-1", "main-web", "library-svc", "register-svc", "offline-node"],
        visibleEdges: [
          { id: "e4-c-p", from: "client", to: "proxy-1", label: "HTTPS :443", protocol: "https", style: "solid" },
          { id: "e4-p-main", from: "proxy-1", to: "main-web", label: "@ (main)", protocol: "internal", style: "solid" },
          { id: "e4-p-lib", from: "proxy-1", to: "library-svc", label: "library.*", protocol: "internal", style: "solid" },
          { id: "e4-p-reg", from: "proxy-1", to: "register-svc", label: "sinfo.*", protocol: "internal", style: "solid" },
          { id: "e4-p-off", from: "proxy-1", to: "offline-node", label: "ปิด", protocol: "internal", style: "dashed" }
        ],
        initialNodeStates: {
          client: { label: "ผู้ใช้ (คุณ)", ip: "198.51.100.42", roleLabel: "Client", status: "online" },
          "proxy-1": { label: "Proxy-1 (Nginx)", ip: "203.0.113.10", port: "443", roleLabel: "นอก 203.0.113.10 / ใน 10.0.1.2", status: "online" },
          "main-web": { label: "main-web", ip: "10.0.1.11", port: "3000", roleLabel: "rank0tech.ac.th", status: "online" },
          "library-svc": { label: "library-svc", ip: "10.0.1.12", port: "4000", roleLabel: "library.rank0tech.ac.th", status: "online" },
          "register-svc": { label: "register-svc", ip: "10.0.1.13", port: "5000", roleLabel: "sinfo.rank0tech.ac.th", status: "online" },
          "offline-node": { label: "offline-node", ip: "10.0.1.99", port: "9999", roleLabel: "ปิดพอร์ต", status: "offline" }
        },
        showServiceStatusBar: true,
        highlightNodes: ["proxy-1", "register-svc", "offline-node"]
      },
      interaction: {
        filename: "/etc/nginx/conf.d/rank0tech.conf",
        lines: [
          { lineNumber: 1, text: "server {" },
          { lineNumber: 2, text: "  server_name rank0tech.ac.th;" },
          { lineNumber: 3, text: "  location / { proxy_pass http://main-web:3000; }" },
          { lineNumber: 4, text: "}" },
          { lineNumber: 5, text: "server {" },
          { lineNumber: 6, text: "  server_name library.rank0tech.ac.th;" },
          { lineNumber: 7, text: "  location / { proxy_pass http://{{slot}}; }", slotId: "slot-library" },
          { lineNumber: 8, text: "}" },
          { lineNumber: 9, text: "server {" },
          { lineNumber: 10, text: "  server_name sinfo.rank0tech.ac.th;" },
          { lineNumber: 11, text: "  location / { proxy_pass http://{{slot}}; }", slotId: "slot-register" },
          { lineNumber: 12, text: "}" }
        ],
        slots: [
          {
            id: "slot-library",
            path: "library.rank0tech.ac.th",
            label: "ปลายทางสำหรับ library.rank0tech.ac.th",
            defaultValue: "library-svc:4000",
            expectedValue: "library-svc:4000",
            options: [
              { value: "main-web:3000", label: "main-web:3000", targetNodeId: "main-web" },
              { value: "library-svc:4000", label: "library-svc:4000", targetNodeId: "library-svc" },
              { value: "register-svc:5000", label: "register-svc:5000", targetNodeId: "register-svc" },
              { value: "offline-node:9999", label: "offline-node:9999", targetNodeId: "offline-node" }
            ]
          },
          {
            id: "slot-register",
            path: "sinfo.rank0tech.ac.th",
            label: "ปลายทางสำหรับ sinfo.rank0tech.ac.th",
            defaultValue: "register-svc:5000",
            expectedValue: "register-svc:5000",
            options: [
              { value: "main-web:3000", label: "main-web:3000", targetNodeId: "main-web" },
              { value: "library-svc:4000", label: "library-svc:4000", targetNodeId: "library-svc" },
              { value: "register-svc:5000", label: "register-svc:5000", targetNodeId: "register-svc" },
              { value: "offline-node:9999", label: "offline-node:9999", targetNodeId: "offline-node" }
            ]
          }
        ],
        reloadTestRoutes: [
          {
            path: "rank0tech.ac.th",
            expectedTarget: "main-web:3000",
            okResponse: { statusCode: 200, message: "rank0tech.ac.th -> 200 OK" },
            wrongServiceResponse: { statusCode: 200, message: "rank0tech.ac.th -> ผิดบริการ", hintText: "ควรชี้ไป main-web:3000" },
            badGatewayTarget: "offline-node:9999",
            badGatewayResponse: { statusCode: 502, message: "rank0tech.ac.th -> 502 Bad Gateway", hintText: "offline-node ปิดอยู่" }
          },
          {
            path: "library.rank0tech.ac.th",
            expectedTarget: "library-svc:4000",
            okResponse: { statusCode: 200, message: "library.rank0tech.ac.th -> 200 OK" },
            wrongServiceResponse: { statusCode: 200, message: "library.rank0tech.ac.th -> ผิดบริการ", hintText: "ตรวจ server_name library.rank0tech.ac.th" },
            badGatewayTarget: "offline-node:9999",
            badGatewayResponse: { statusCode: 502, message: "library.rank0tech.ac.th -> 502 Bad Gateway", hintText: "offline-node ปิดอยู่" }
          },
          {
            path: "sinfo.rank0tech.ac.th",
            expectedTarget: "register-svc:5000",
            okResponse: { statusCode: 200, message: "sinfo.rank0tech.ac.th -> 200 OK" },
            wrongServiceResponse: { statusCode: 200, message: "sinfo.rank0tech.ac.th -> ผิดบริการ", hintText: "ตรวจ server_name sinfo.rank0tech.ac.th" },
            badGatewayTarget: "offline-node:9999",
            badGatewayResponse: { statusCode: 502, message: "sinfo.rank0tech.ac.th -> 502 Bad Gateway", hintText: "offline-node ปิดอยู่" }
          }
        ],
        xForwardedForCard: {
          title: "กับดัก Proxy Self-Ban 429 (Missing X-Forwarded-For)",
          explanation: "เมื่อ Proxy ไม่แนบ X-Forwarded-For หลังบ้านจะเห็นทุกคำขอเป็น 10.0.1.2 จนสั่งแบน Proxy เอง",
          headerSnippet: "proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;",
          logWithoutHeader: "remote_addr=10.0.1.2 (Proxy Self-Ban 429)",
          logWithHeader: "x_forwarded_for=198.51.100.42 (แยกบอทออกจากผู้ใช้ได้)",
          takeaway: "ต้องตั้ง X-Forwarded-For และกำหนด trusted proxy / real_ip ฝั่งหลังบ้านเสมอ ห้ามเชื่อ Header จากไคลเอนต์ตรงเพราะปลอมแปลงได้"
        },
        xffRateLimitTest: {
          limitDesc: "เปิด Rate Limit 20 req/min ต่อ IP",
          selfBanCode: 429,
          fixHeader: "X-Forwarded-For"
        }
      }
    };
  }

  if (stage.id === "stage-5") {
    return {
      interactionType: "traffic-sim",
      topology: {
        visibleNodes: ["client", "bot", "proxy-1", "web-1", "web-2", "web-3"],
        visibleEdges: [
          { id: "e5-c-p", from: "client", to: "proxy-1", label: "6 req/s", protocol: "https", style: "solid" },
          { id: "e5-b-p", from: "bot", to: "proxy-1", label: "บอท +12 req/s", protocol: "https", style: "dashed" },
          { id: "e5-p-w1", from: "proxy-1", to: "web-1", protocol: "internal", style: "solid" },
          { id: "e5-p-w2", from: "proxy-1", to: "web-2", protocol: "internal", style: "solid" },
          { id: "e5-p-w3", from: "proxy-1", to: "web-3", protocol: "internal", style: "solid" }
        ],
        initialNodeStates: {
          client: { label: "ผู้ใช้ปกติ", ip: "198.51.100.42", roleLabel: "6 req/s", status: "online" },
          bot: { label: "บอทยิงถล่ม", ip: "198.51.100.99", roleLabel: "ทราฟฟิก Bot Flood +12 req/s", status: "standby" },
          "proxy-1": { label: "Proxy-1 (Reverse Proxy)", ip: "203.0.113.10", port: "443", roleLabel: "203.0.113.10:443 · Load Balancer", status: "online" },
          "web-1": { label: "web-1", ip: "10.0.1.21", port: "8080", status: "online", loadPct: 50 },
          "web-2": { label: "web-2", ip: "10.0.1.22", port: "8080", status: "online", loadPct: 50 },
          "web-3": { label: "web-3", ip: "10.0.1.23", port: "8080", status: "online", loadPct: 50 }
        },
        showServiceStatusBar: true,
        highlightNodes: ["bot", "proxy-1", "web-1", "web-2", "web-3"]
      },
      interaction: {
        loadBalancing: {
          title: "5A: Load Balancing Collapse (Crash)",
          description: "สลับมาใช้ Single Backend เข้า web-1 เพียงเครื่องเดียวหรือเร่งทราฟฟิกเกินความจุ 4 req/s/เครื่อง จนคลัสเตอร์ล่มเป็น 503",
          nodes: ["web-1", "web-2", "web-3"],
          capacityPerNodeRps: 4,
          initialRps: 6,
          rampRpsSteps: [2, 4, 6],
          availableModes: [
            { id: "single", label: "Single Backend", description: "ส่งเข้า web-1 เครื่องเดียว" },
            { id: "round_robin", label: "Round Robin", description: "กระจายโหลดครบ 3 เครื่อง" }
          ],
          defaultMode: "round_robin",
          winCondition: { maxDroppedPct: 0, holdSeconds: 0 },
          objectiveId: "obj-5-overload"
        },
        healthCheck: {
          title: "5B: Blind Failover 502 (Crash)",
          description: "ปิด Health Check แล้วดับ web-2 (1 ใน 3 เครื่อง) เพื่อสังเกตคำขอบางส่วนหลุดเข้าเครื่องที่ปิดจนเกิด 502",
          failedNodeId: "web-2",
          incomingRps: 6,
          probeIntervalSec: 2,
          maxFails: 2,
          winCondition: { maxDroppedPct: 0, holdSeconds: 0 },
          objectiveId: "obj-5-hc-crash"
        },
        botFloodDefense: {
          botRps: 12,
          mitigations: ["Caching", "Rate Limiting"],
          objectiveId: "obj-5-bot-crash"
        },
        knowledgeCards: [
          {
            id: "kc-cache",
            title: "Page / Response Caching",
            icon: "layers",
            summary: "เก็บหน้าเว็บยอดนิยมไว้ตอบซ้ำที่ Proxy",
            detail: "ช่วยลดทราฟฟิกที่ต้องวิ่งเข้าเครื่องหลังบ้านลงได้อย่างมากสำหรับเนื้อหาที่ไม่เปลี่ยนบ่อย",
            realWorldExample: "ช่วงประกาศผลสอบหรือข่าวประกาศหน้าแรกมหาลัย"
          },
          {
            id: "kc-rl",
            title: "Rate Limiting",
            icon: "shield",
            summary: "จำกัดจำนวนคำขอต่อไอพี",
            detail: "ตัดคำขอบอทที่ยิงถี่ผิดปกติที่หน้าด่านก่อนถึงคลัสเตอร์",
            realWorldExample: "จำกัดคำขอรีเฟรชอัตโนมัติช่วงเปิดลงทะเบียน"
          },
          {
            id: "kc-ssl",
            title: "SSL Termination",
            icon: "lock",
            summary: "ถอดรหัส HTTPS ที่ Reverse Proxy",
            detail: "รวมศูนย์ใบรับรอง TLS ที่ด่านหน้า ลดภาระ CPU ของแอปหลังบ้าน",
            realWorldExample: "Proxy-1 จัดการ TLS 1.2 และ TLS 1.3 แล้วส่งต่อภายในคลัสเตอร์"
          }
        ]
      }
    };
  }

  const pmSub = stage.subPages.find((sp) => sp.id === "postmortem");
  return {
    interactionType: "boss-chaos",
    topology: {
      visibleNodes: ["dns", "client", "vip", "proxy-1", "proxy-2", "web-1", "web-2", "web-3"],
      visibleEdges: [
        { id: "e6-c-dns", from: "client", to: "dns", label: "ถาม DNS", protocol: "dns", style: "dashed" },
        { id: "e6-c-vip", from: "client", to: "vip", label: "HTTPS :443", protocol: "https", style: "solid" },
        { id: "e6-vip-p1", from: "vip", to: "proxy-1", label: "Active", protocol: "internal", style: "solid" },
        { id: "e6-vip-p2", from: "vip", to: "proxy-2", label: "Standby / Failover", protocol: "failover", style: "dashed" },
        { id: "e6-p1-w1", from: "proxy-1", to: "web-1", protocol: "internal", style: "solid" },
        { id: "e6-p1-w2", from: "proxy-1", to: "web-2", protocol: "internal", style: "solid" },
        { id: "e6-p1-w3", from: "proxy-1", to: "web-3", protocol: "internal", style: "solid" },
        { id: "e6-p2-w1", from: "proxy-2", to: "web-1", protocol: "internal", style: "dashed" },
        { id: "e6-p2-w2", from: "proxy-2", to: "web-2", protocol: "internal", style: "dashed" },
        { id: "e6-p2-w3", from: "proxy-2", to: "web-3", protocol: "internal", style: "dashed" }
      ],
      initialNodeStates: {
        dns: { label: "DNS Resolver", ip: "198.51.100.53", port: "53", roleLabel: "ตอบ 203.0.113.10", status: "online" },
        client: { label: "ผู้ใช้ปกติ", ip: "198.51.100.42", status: "online" },
        vip: { label: "Public IP / VIP", ip: "203.0.113.10", port: "443", roleLabel: "NIC สาธารณะ / Keepalived VIP", status: "online" },
        "proxy-1": { label: "Proxy-1 (Active)", ip: "10.0.1.2", port: "443", status: "online" },
        "proxy-2": { label: "Proxy-2 (Standby)", ip: "10.0.1.3", port: "443", status: "standby" },
        "web-1": { label: "web-1", ip: "10.0.1.21", port: "8080", status: "online" },
        "web-2": { label: "web-2", ip: "10.0.1.22", port: "8080", status: "online" },
        "web-3": { label: "web-3", ip: "10.0.1.23", port: "8080", status: "online" }
      },
      showServiceStatusBar: true,
      highlightNodes: ["vip", "proxy-1", "proxy-2"]
    },
    interaction: {
      phases: [
        { id: "baseline", title: "1. ทดสอบ Baseline", instruction: "รีเฟรชหน้าเว็บหรือสั่ง ping เพื่อยืนยันว่าระบบยังเข้าถึงได้ก่อนทำลายจุดศูนย์กลาง" },
        { id: "chaos_triggered", title: "2. คลิกปิด Proxy-1 หา SPOF", instruction: "คลิกปิดโหนดบนแผนผังเพื่อทำให้เกิด SPOF Blackout 100%" },
        { id: "proxy2_ready", title: "3. เปรียบเทียบ Proxy-2 (อ้างอิง)", instruction: "ดูโครงสร้าง Keepalived VIP และ Proxy-2 เพื่อเทียบความต่างของจุดอ่อน" },
        { id: "failover_verified", title: "4. ทดสอบสลับทราฟฟิก (อ้างอิง)", instruction: "ซ้อมดับ Proxy-1 เมื่อเปิด VIP เพื่อเทียบผลลัพธ์" },
        { id: "postmortem", title: "5. สรุป Post-Mortem", instruction: "เรียงลำดับเหตุการณ์ 4 ขั้นตอน" }
      ],
      chaosButton: {
        triggerLabel: "คลิกปิดโหนด Proxy-1",
        recoveryTestLabel: "ทดสอบปิด Proxy-1 อีกครั้ง",
        targetNodeId: "proxy-1",
        keepBackendsHealthy: true,
        serviceStatusNames: [
          { path: "rank0tech.ac.th", label: "หน้าหลัก (rank0tech.ac.th)" },
          { path: "library.rank0tech.ac.th", label: "หอสมุด (library.rank0tech.ac.th)" },
          { path: "sinfo.rank0tech.ac.th", label: "ลงทะเบียน (sinfo.rank0tech.ac.th)" }
        ]
      },
      failoverSteps: [
        {
          id: "add-proxy-2",
          stepOrder: 1,
          buttonLabel: "เตรียมเครื่อง Proxy-2 (10.0.1.3)",
          description: "เตรียมเครื่องสำรองในสถานะ Standby สำหรับโหมดเทียบเคียง",
          updatesState: { proxy2Provisioned: true, proxy2Online: true }
        },
        {
          id: "enable-vip-failover",
          stepOrder: 2,
          buttonLabel: "เปิด Proxy-2 + Keepalived VIP",
          description: "ให้ VIP 203.0.113.10 ย้ายมาที่ Proxy-2 เมื่อ Proxy-1 ล่ม",
          updatesState: { failoverEnabled: true }
        }
      ],
      terminal: {
        prompt: "lab:~$",
        welcomeMessage: "พิมพ์ ping rank0tech.ac.th เพื่อตรวจสถานะการตอบสนอง ICMP ของปลายทาง",
        quickCommands: [{ label: "ping rank0tech.ac.th", command: "ping rank0tech.ac.th" }],
        commands: [
          {
            id: "boss-ping-ok",
            matchPatterns: ["ping rank0tech.ac.th"],
            whenState: { proxy1Online: true },
            outputLines: [
              "PING rank0tech.ac.th (203.0.113.10): 56 data bytes",
              "64 bytes from 203.0.113.10: icmp_seq=1 ttl=56 time=10.8 ms (Proxy-1 Online)"
            ],
            statusCode: null,
            animation: { path: ["client", "vip", "proxy-1", "vip", "client"], color: "green" }
          },
          {
            id: "boss-ping-down",
            matchPatterns: ["ping rank0tech.ac.th"],
            whenState: { proxy1Online: false, failoverEnabled: false },
            outputLines: [
              "PING rank0tech.ac.th (203.0.113.10): 56 data bytes",
              "Request timeout for icmp_seq 1 (SPOF Blackout)"
            ],
            statusCode: null,
            animation: { path: ["client", "vip", "proxy-1"], color: "red" }
          },
          {
            id: "boss-ping-failover",
            matchPatterns: ["ping rank0tech.ac.th"],
            whenState: { proxy1Online: false, failoverEnabled: true },
            outputLines: [
              "PING rank0tech.ac.th (203.0.113.10): 56 data bytes",
              "64 bytes from 203.0.113.10: icmp_seq=1 ttl=56 time=14.2 ms (Proxy-2 VIP Failover)"
            ],
            statusCode: null,
            animation: { path: ["client", "vip", "proxy-2", "vip", "client"], color: "green" }
          }
        ]
      },
      incidentChain: {
        prompt: "เรียงลำดับ Post-Mortem 4 ขั้นตอน",
        correctOrderIds: (pmSub && pmSub.correctOrder) || ["pm-1", "pm-2", "pm-3", "pm-4"],
        steps: ((pmSub && pmSub.items) || []).map((it) => ({
          id: it.id,
          label: it.text,
          detail: it.text
        }))
      },
      closingMotto: "ประตูหน้าบ้านต้องมีตัวสำรอง VIP และซ้อมดับจริงเสมอ",
      operationalTips: [
        { title: "VIP บน NIC สาธารณะ / 1:1 NAT", detail: "Keepalived VIP 203.0.113.10 ผูกฝั่งสาธารณะแล้วสลับให้ Proxy-1 (10.0.1.2) หรือ Proxy-2 (10.0.1.3) ภายใน 1-3 วินาที" },
        { title: "ซ้อมดับจริง", detail: "ทดสอบ Failover เป็นประจำเพื่อยืนยันความพร้อม" }
      ]
    }
  };
}

function buildLevelsJson(data) {
  const slugs = ["first-request", "dns-ip", "http-ports", "proxy-placement", "nginx-routing", "load-balancing", "boss-chaos"];
  const glossaryByPrefix = (prefix) =>
    data.gameMeta.glossary.find((g) => g.term.toLowerCase().startsWith(prefix.toLowerCase())) || data.gameMeta.glossary[0];

  const stageMetaById = {
    "stage-0": {
      estimatedMinutes: 2,
      metaphorTerm: "DNS (สมุดโทรศัพท์) & HTTP Request",
      coreIdea: "เบราว์เซอร์ถาม IP จาก DNS ก่อนจับมือ TCP/TLS และขอหน้าเว็บจากเซิร์ฟเวอร์",
      learningTakeaway: "รู้ลำดับ 4 ขั้นเมื่อเปิดเว็บและแยกบทบาท nslookup (DNS) ออกจาก ping (ICMP)",
      vocabulary: [
        { term: glossaryByPrefix("DNS").term, shortDef: glossaryByPrefix("DNS").desc, example: "rank0tech.ac.th -> 203.0.113.10" },
        { term: glossaryByPrefix("ping (ICMP)").term, shortDef: glossaryByPrefix("ping (ICMP)").desc, example: "ping rank0tech.ac.th" },
        { term: glossaryByPrefix("nslookup").term, shortDef: glossaryByPrefix("nslookup").desc, example: "nslookup rank0tech.ac.th" }
      ]
    },
    "stage-1": {
      estimatedMinutes: 3,
      metaphorTerm: "DNS A-Record",
      coreIdea: "ถ้า A-Record ชี้ผิดไอพี ระบบปลายทางจะติดต่อไม่ได้แม้เซิร์ฟเวอร์จริงยังเปิดอยู่",
      learningTakeaway: "แก้ DNS A-Record พลาดทำให้เบราว์เซอร์ค้างจน ERR_CONNECTION_TIMED_OUT ทั้งเว็บ",
      vocabulary: [
        { term: glossaryByPrefix("DNS").term, shortDef: glossaryByPrefix("DNS").desc, example: "A @ -> 203.0.113.99 (Timeout)" },
        { term: glossaryByPrefix("IP Address").term, shortDef: glossaryByPrefix("IP Address").desc, example: "203.0.113.10 (Public) / 10.0.1.11 (Private)" }
      ]
    },
    "stage-2": {
      estimatedMinutes: 3,
      metaphorTerm: "Port (ห้อง) & URL Path (แฟ้ม)",
      coreIdea: "404 คือติดต่อพอร์ตได้แต่ไม่พบพาธ ส่วน 502 คือพอร์ตหรือโพรเซสหลังบ้านหยุดทำงาน",
      learningTakeaway: "แยกความต่าง 404 Not Found, 502 Bad Gateway และการที่ ICMP ping ยังผ่านแม้แอปดับ",
      vocabulary: [
        { term: glossaryByPrefix("Port").term, shortDef: glossaryByPrefix("Port").desc, example: ":443 (Proxy) -> :3000 (main-web)" },
        { term: glossaryByPrefix("HTTP Status").term, shortDef: glossaryByPrefix("HTTP Status").desc, example: "404 Not Found / 502 Bad Gateway" }
      ]
    },
    "stage-3": {
      estimatedMinutes: 3,
      metaphorTerm: "Forward Proxy vs Reverse Proxy",
      coreIdea: "เปิด Origin ตรงสู่ภายนอกโดยไม่มี Reverse Proxy คั่นกลางทำให้โดนยิงพอร์ตตรงจนล่ม 503",
      learningTakeaway: "Reverse Proxy ยืนหน้า Origin เพื่อซ่อน IP ภายในและกรองทราฟฟิก ต่างจาก Forward Proxy ฝั่งผู้ใช้",
      vocabulary: [
        { term: glossaryByPrefix("Forward Proxy vs Reverse Proxy").term, shortDef: glossaryByPrefix("Forward Proxy vs Reverse Proxy").desc, example: "203.0.113.10:443 (Reverse) -> 10.0.1.11:3000" },
        { term: glossaryByPrefix("CDN").term, shortDef: glossaryByPrefix("CDN").desc, example: "Edge Node หน้า rank0tech.ac.th" }
      ]
    },
    "stage-4": {
      estimatedMinutes: 4,
      metaphorTerm: "Nginx Virtual Host & X-Forwarded-For",
      coreIdea: "server_name แยกความเสียหายรายซับโดเมน ส่วนการลืม X-Forwarded-For ทำให้โดน 429 ยกเว็บ",
      learningTakeaway: "แยกเส้นทาง library/sinfo ด้วย server_name และต้องส่ง XFF พร้อมตั้ง trusted proxy ฝั่งหลังบ้าน",
      vocabulary: [
        { term: glossaryByPrefix("Nginx proxy_pass").term, shortDef: glossaryByPrefix("Nginx proxy_pass").desc, example: "server_name sinfo.rank0tech.ac.th; proxy_pass http://register-svc:5000;" },
        { term: glossaryByPrefix("X-Forwarded-For").term, shortDef: glossaryByPrefix("X-Forwarded-For").desc, example: "proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;" }
      ]
    },
    "stage-5": {
      estimatedMinutes: 4,
      metaphorTerm: "Load Balancing, Health Check & Defense",
      coreIdea: "การส่งลงเครื่องเดียวเกิดคอขวด 503 ไร้ Health Check เกิด 502 และทราฟฟิกบอทเกิน 12 req/s ต้องใช้ Cache + Rate Limit",
      learningTakeaway: "ป้องกันระบบล่มจากโหลดและบอทด้วย Round Robin, Health Check, Caching และ Rate Limiting",
      vocabulary: [
        { term: glossaryByPrefix("Load Balancing").term, shortDef: glossaryByPrefix("Load Balancing").desc, example: "Round Robin กระจายโหลดไป web-1..3" },
        { term: glossaryByPrefix("Health Check").term, shortDef: glossaryByPrefix("Health Check").desc, example: "ตรวจทุก 2s พลาด 2 ครั้งตัด web-2 ออก" },
        { term: glossaryByPrefix("Caching & Rate Limiting").term, shortDef: glossaryByPrefix("Caching & Rate Limiting").desc, example: "ลดโหลด Bot Flood +12 req/s ที่ Proxy-1" }
      ]
    },
    "stage-6": {
      estimatedMinutes: 4,
      metaphorTerm: "Single Point of Failure (SPOF) & VIP Failover",
      coreIdea: "หลังบ้านมีหลายเครื่องก็ยังล่ม 100% หากมี Reverse Proxy ตัวเดียวเป็น SPOF",
      learningTakeaway: "กำจัด SPOF ด้วย Proxy คู่พร้อม Keepalived VIP และฝึกวิเคราะห์ Post-Mortem 4 ขั้น",
      vocabulary: [
        { term: glossaryByPrefix("SPOF & Failover").term, shortDef: glossaryByPrefix("SPOF & Failover").desc, example: "VIP 203.0.113.10 -> Proxy-1 (10.0.1.2) / Proxy-2 (10.0.1.3)" },
        { term: glossaryByPrefix("Health Check").term, shortDef: glossaryByPrefix("Health Check").desc, example: "เฝ้าระวัง Proxy-1 ก่อนสลับ VIP ไป Proxy-2" }
      ]
    }
  };

  const levels = data.stages.map((stage, idx) => {
    const spec = buildEngineSpecForStage(stage);
    const meta = stageMetaById[stage.id] || stageMetaById["stage-0"];
    const subPages = stage.subPages.map((sp) => ({
      id: sp.id,
      label: sp.label,
      showHint: Boolean(sp.showHint),
      hints: mapHints(sp.hints || [])
    }));
    const practiceHints = subPages
      .filter((sp) => sp.showHint && sp.hints.length > 0)
      .flatMap((sp) => sp.hints);

    return {
      id: stage.id,
      order: stage.order,
      slug: slugs[idx] || stage.id,
      title: stage.title,
      subtitle: stage.subtitle,
      badge: stage.badge,
      estimatedMinutes: meta.estimatedMinutes,
      skippable: stage.skippable,
      coreIdea: meta.coreIdea,
      metaphor: [
        {
          term: meta.metaphorTerm,
          metaphorLabel: stage.title,
          explanation: stage.metaphor,
          icon: "shield"
        }
      ],
      vocabulary: meta.vocabulary,
      learningTakeaway: meta.learningTakeaway,
      topology: spec.topology,
      objectives: stage.objectives.map((o) => ({
        id: o.id,
        label: o.label,
        required: true,
        act: o.act || "sabotage"
      })),
      subPages,
      interactionType: spec.interactionType,
      interaction: spec.interaction,
      hints: practiceHints,
      quiz: mapQuizQuestion(stage.quiz.questions[0])
    };
  });

  return {
    schemaVersion: data.schemaVersion,
    gameMeta: {
      title: data.gameMeta.title,
      subtitle: data.gameMeta.subtitle,
      domain: data.gameMeta.domain,
      publicIp: "203.0.113.10",
      estimatedPlaytimeMinutes: { min: 20, max: 35 },
      disclaimer: {
        title: "ขอบเขตการจำลอง (Offline Sandbox)",
        points: [
          data.gameMeta.disclaimer,
          "จำกัดการจำลองเฉพาะโดเมนสมมติ rank0tech.ac.th และไอพี RFC 5737/1918 (ไม่มีการเชื่อมต่อเครือข่ายจริง)",
          "ออกแบบเพื่อฝึกวิเคราะห์สถาปัตยกรรมเว็บและวิธีป้องกันระบบล่มเท่านั้น"
        ],
        checkboxLabel: "ฉันเข้าใจและยอมรับเงื่อนไขพื้นที่จำลองเพื่อการศึกษา",
        classroomNotice: "เหมาะสำหรับฝึกปฏิบัติการเครือข่ายและสถาปัตยกรรมเว็บ"
      }
    },
    crashCatalog: data.crashCatalog,
    incidents: data.incidents,
    assessments: {
      preTest: {
        title: "แบบประเมินก่อนเรียน (Pre-Test)",
        description: "วัดความเข้าใจพื้นฐานก่อนเริ่มภารกิจ 4 ข้อ (ตอบได้ครั้งเดียวต่อข้อ)",
        optional: true,
        questions: data.preTest.map(mapQuizQuestion)
      },
      postTest: {
        title: "แบบประเมินหลังเรียน (Post-Test)",
        description: "วัดความรู้หลังจบทั้ง 7 ด่าน (0-6) 4 ข้อ (ตอบได้ครั้งเดียวต่อข้อ)",
        optional: true,
        questions: data.postTest.map(mapQuizQuestion)
      },
      capstone: {
        title: "Capstone Design Challenge",
        prompt: "สรุปแนวทางออกแบบและตรวจสอบสาเหตุเว็บล่ม",
        impactPart: mapCapstonePart(data.capstone[0]),
        solutionPart: mapCapstonePart(data.capstone[1]),
        reflectionPrompt: "หลักป้องกันเว็บล่มที่คุณจะนำไปใช้จริง",
        closingMotto: "ประตูหน้าบ้านต้องไม่เป็น SPOF และอย่าเปิดหลังบ้านตรง"
      },
      feedbackSurvey: {
        title: "แบบสอบถามหลังเล่นจบ",
        questions: data.feedbackSurvey.map((f) => ({
          id: f.id,
          type: "rating",
          prompt: f.label,
          scaleMin: 1,
          scaleMax: 5,
          minLabel: "น้อย",
          maxLabel: "มาก"
        }))
      }
    },
    levels
  };
}

const gameData = loadGameData();
const output = buildLevelsJson(gameData);
fs.writeFileSync(outJsonPath, JSON.stringify(output, null, 2) + "\n", "utf8");
console.log(`Exported ${output.levels.length} levels (schemaVersion=${output.schemaVersion}) to ${outJsonPath}`);
