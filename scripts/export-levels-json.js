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
      feedback: idx === q.correctIndex ? q.explanation : "ลองสังเกตอาการ Error และสถาปัตยกรรมอีกครั้ง"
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
  if (stage.id === "stage-1") {
    return {
      interactionType: "terminal",
      topology: {
        visibleNodes: ["client", "dns", "proxy-1"],
        visibleEdges: [
          { id: "e1-dns", from: "client", to: "dns", label: "ถามหา IP", protocol: "dns", style: "dashed" },
          { id: "e1-target", from: "client", to: "proxy-1", label: "เชื่อมต่อไป 203.0.113.10", protocol: "http", style: "solid" }
        ],
        initialNodeStates: {
          client: { label: "ผู้ใช้ (คุณ)", ip: "198.51.100.42", roleLabel: "Client", status: "online" },
          dns: { label: "DNS Resolver", ip: "198.51.100.53", port: "53", roleLabel: "แปลงโดเมนเป็น IP", status: "online" },
          "proxy-1": { label: "Proxy-1 (VIP)", ip: "203.0.113.10", port: "80 / 443", roleLabel: "ประตูหน้าบ้าน", status: "online" }
        },
        showServiceStatusBar: true,
        highlightNodes: ["dns", "proxy-1"]
      },
      interaction: {
        prompt: "lab:~$",
        welcomeMessage: "ลองชี้ DNS ไป 203.0.113.99 เพื่อดูเว็บล่ม แล้วสืบและกู้กลับเป็น 203.0.113.10",
        quickCommands: [
          { label: "ชี้ DNS ผิด", command: "dns 203.0.113.99" },
          { label: "ตรวจ DNS", command: "nslookup rank0tech.ac.th" },
          { label: "กู้ DNS", command: "dns 203.0.113.10" },
          { label: "ทดสอบ curl", command: "curl http://rank0tech.ac.th" }
        ],
        commands: [
          {
            id: "cmd-nslookup",
            matchPatterns: ["nslookup rank0tech.ac.th", "dig rank0tech.ac.th"],
            outputLines: ["Server: 198.51.100.53", "Name: rank0tech.ac.th", "Address: 203.0.113.10"],
            statusCode: 0,
            animation: { path: ["client", "dns", "client"], color: "sky", label: "DNS Query" },
            completesObjectiveId: "obj-1-nslookup"
          },
          {
            id: "cmd-curl-ok",
            matchPatterns: ["curl http://rank0tech.ac.th", "ping rank0tech.ac.th"],
            outputLines: ["HTTP/1.1 200 OK (via 203.0.113.10)"],
            statusCode: 200,
            animation: { path: ["client", "proxy-1", "client"], color: "green", label: "200 OK" },
            completesObjectiveId: "obj-1-fix"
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
          client: { label: "ผู้ใช้ (curl)", ip: "198.51.100.42", roleLabel: "Client", status: "online" },
          "proxy-1": { label: "Proxy-1", ip: "203.0.113.10", port: "443", roleLabel: "Edge Gateway", status: "online" },
          "main-web": { label: "main-web", ip: "10.0.1.11", port: "3000", roleLabel: "เว็บหลัก", status: "online" },
          "offline-node": { label: "old-service", ip: "10.0.1.99", port: "9999", roleLabel: "บริการปิด", status: "offline" }
        },
        showServiceStatusBar: true,
        highlightNodes: ["main-web", "offline-node"]
      },
      interaction: {
        prompt: "lab:~$",
        welcomeMessage: "ทดสอบคำขอ 200, 404 และ 502 ผ่านเทอร์มินัลหรือมินิเบราว์เซอร์",
        quickCommands: [
          { label: "curl /old-service", command: "curl http://rank0tech.ac.th/old-service" },
          { label: "curl /secret-page", command: "curl http://rank0tech.ac.th/secret-page" },
          { label: "curl /", command: "curl http://rank0tech.ac.th" }
        ],
        commands: [
          {
            id: "cmd-curl-200",
            matchPatterns: ["curl http://rank0tech.ac.th"],
            outputLines: ["< HTTP/1.1 200 OK"],
            statusCode: 200,
            animation: { path: ["client", "proxy-1", "client"], color: "green", label: "200 OK" },
            completesObjectiveId: "obj-2-200"
          },
          {
            id: "cmd-curl-404",
            matchPatterns: ["curl http://rank0tech.ac.th/secret-page"],
            outputLines: ["< HTTP/1.1 404 Not Found"],
            statusCode: 404,
            animation: { path: ["client", "proxy-1", "client"], color: "amber", label: "404 Not Found" },
            completesObjectiveId: "obj-2-404"
          },
          {
            id: "cmd-curl-502",
            matchPatterns: ["curl http://rank0tech.ac.th/old-service"],
            outputLines: ["< HTTP/1.1 502 Bad Gateway"],
            statusCode: 502,
            animation: { path: ["client", "proxy-1", "client"], color: "red", label: "502 Bad Gateway" },
            completesObjectiveId: "obj-2-502"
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
        visibleNodes: ["client", "proxy-1", "main-web", "library-svc", "register-svc"],
        visibleEdges: [
          { id: "e3-c-p", from: "client", to: "proxy-1", protocol: "https", style: "solid" },
          { id: "e3-p-main", from: "proxy-1", to: "main-web", protocol: "internal", style: "dashed" }
        ],
        initialNodeStates: {
          client: { label: "ผู้ใช้งาน", ip: "198.51.100.42", roleLabel: "Client Side", status: "online" },
          "proxy-1": { label: "ตัวกลาง Proxy", ip: "203.0.113.10", roleLabel: "ด่านหน้า", status: "online" },
          "main-web": { label: "main-web", ip: "10.0.1.11", port: "3000", roleLabel: "Server Cluster", status: "online" },
          "library-svc": { label: "library-svc", ip: "10.0.1.12", port: "4000", roleLabel: "Server Cluster", status: "online" },
          "register-svc": { label: "register-svc", ip: "10.0.1.13", port: "5000", roleLabel: "Server Cluster", status: "online" }
        },
        showServiceStatusBar: true,
        highlightNodes: ["proxy-1"]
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
          { id: "e4-p-reg", from: "proxy-1", to: "register-svc", label: "reg.*", protocol: "internal", style: "solid" },
          { id: "e4-p-off", from: "proxy-1", to: "offline-node", label: "ปิด", protocol: "internal", style: "dashed" }
        ],
        initialNodeStates: {
          client: { label: "ผู้ใช้", ip: "198.51.100.42", roleLabel: "Client", status: "online" },
          "proxy-1": { label: "Nginx Virtual Host", ip: "203.0.113.10", port: "443", roleLabel: "server_name + XFF", status: "online" },
          "main-web": { label: "main-web", ip: "10.0.1.11", port: "3000", roleLabel: "rank0tech.ac.th", status: "online" },
          "library-svc": { label: "library-svc", ip: "10.0.1.12", port: "4000", roleLabel: "library.rank0tech.ac.th", status: "online" },
          "register-svc": { label: "register-svc", ip: "10.0.1.13", port: "5000", roleLabel: "reg.rank0tech.ac.th", status: "online" },
          "offline-node": { label: "offline-node", ip: "10.0.1.99", port: "9999", roleLabel: "ปิด", status: "offline" }
        },
        showServiceStatusBar: true,
        highlightNodes: ["proxy-1", "library-svc", "register-svc"]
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
          { lineNumber: 10, text: "  server_name reg.rank0tech.ac.th;" },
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
            path: "reg.rank0tech.ac.th",
            label: "ปลายทางสำหรับ reg.rank0tech.ac.th",
            defaultValue: "offline-node:9999",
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
            path: "reg.rank0tech.ac.th",
            expectedTarget: "register-svc:5000",
            okResponse: { statusCode: 200, message: "reg.rank0tech.ac.th -> 200 OK" },
            wrongServiceResponse: { statusCode: 200, message: "reg.rank0tech.ac.th -> ผิดบริการ", hintText: "ตรวจ server_name reg.rank0tech.ac.th" },
            badGatewayTarget: "offline-node:9999",
            badGatewayResponse: { statusCode: 502, message: "reg.rank0tech.ac.th -> 502 Bad Gateway", hintText: "offline-node ปิดอยู่" }
          }
        ],
        xForwardedForCard: {
          title: "กับดัก Proxy Self-Ban 429 (Missing X-Forwarded-For)",
          explanation: "เมื่อ Proxy ไม่แนบ X-Forwarded-For หลังบ้านจะเห็นทุกคำขอเป็น 10.0.1.2 จนสั่งแบน Proxy เอง",
          headerSnippet: "proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;",
          logWithoutHeader: "remote_addr=10.0.1.2 (Proxy Self-Ban 429)",
          logWithHeader: "x_forwarded_for=198.51.100.42 (แยกบอทออกจากผู้ใช้ได้)",
          takeaway: "ต้องตั้งค่า X-Forwarded-For ทุกครั้งก่อนเปิด Rate Limiting"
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
        visibleNodes: ["client", "proxy-1", "web-1", "web-2", "web-3"],
        visibleEdges: [
          { id: "e5-c-p", from: "client", to: "proxy-1", protocol: "https", style: "solid" },
          { id: "e5-p-w1", from: "proxy-1", to: "web-1", protocol: "internal", style: "solid" },
          { id: "e5-p-w2", from: "proxy-1", to: "web-2", protocol: "internal", style: "solid" },
          { id: "e5-p-w3", from: "proxy-1", to: "web-3", protocol: "internal", style: "solid" }
        ],
        initialNodeStates: {
          client: { label: "ผู้ใช้", ip: "198.51.100.42", status: "online" },
          "proxy-1": { label: "Reverse Proxy", ip: "203.0.113.10", port: "443", status: "online" },
          "web-1": { label: "web-1", ip: "10.0.1.21", port: "8080", status: "online", loadPct: 100 },
          "web-2": { label: "web-2", ip: "10.0.1.22", port: "8080", status: "online", loadPct: 0 },
          "web-3": { label: "web-3", ip: "10.0.1.23", port: "8080", status: "online", loadPct: 0 }
        },
        showServiceStatusBar: true,
        highlightNodes: ["proxy-1", "web-1", "web-2", "web-3"]
      },
      interaction: {
        loadBalancing: {
          title: "5A: Load Balancing (8 วินาที)",
          description: "แก้คอขวด 6 req/s บน web-1 (จุ 4 req/s) ด้วย Round Robin ครบ 8 วินาที",
          nodes: ["web-1", "web-2", "web-3"],
          capacityPerNodeRps: 4,
          initialRps: 6,
          rampRpsSteps: [2, 4, 6],
          availableModes: [
            { id: "single", label: "Single Backend", description: "ส่งเข้า web-1 เครื่องเดียว" },
            { id: "round_robin", label: "Round Robin", description: "กระจายโหลดครบ 3 เครื่อง" }
          ],
          defaultMode: "single",
          winCondition: { maxDroppedPct: 0, holdSeconds: 8 },
          objectiveId: "obj-5-lb"
        },
        healthCheck: {
          title: "5B: Health Check (6 วินาที)",
          description: "คลิกปิด web-2 แล้วเปิด Health Check เพื่อประคองระบบครบ 6 วินาที",
          failedNodeId: "web-2",
          incomingRps: 6,
          probeIntervalSec: 2,
          maxFails: 2,
          winCondition: { maxDroppedPct: 0, holdSeconds: 6 },
          objectiveId: "obj-5-hc"
        },
        botFloodDefense: {
          botRps: 12,
          mitigations: ["Caching", "Rate Limiting", "SSL Termination"],
          objectiveId: "obj-5-defense"
        },
        knowledgeCards: [
          {
            id: "kc-cache",
            title: "Page / Response Caching",
            icon: "layers",
            summary: "เก็บหน้าเว็บยอดนิยมไว้ตอบซ้ำที่ Proxy",
            detail: "ช่วยลดทราฟฟิกที่ต้องวิ่งเข้าเครื่องหลังบ้านลงกว่าครึ่ง",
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
            realWorldExample: "Proxy-1 จัดการ TLS 1.3 แล้วส่งต่อภายในคลัสเตอร์"
          }
        ]
      }
    };
  }

  const pmSub = stage.subPages.find((sp) => sp.id === "postmortem");
  return {
    interactionType: "boss-chaos",
    topology: {
      visibleNodes: ["client", "vip", "proxy-1", "proxy-2", "web-1", "web-2", "web-3"],
      visibleEdges: [
        { id: "e6-c-vip", from: "client", to: "vip", label: "VIP :443", protocol: "https", style: "solid" },
        { id: "e6-vip-p1", from: "vip", to: "proxy-1", protocol: "internal", style: "solid" },
        { id: "e6-vip-p2", from: "vip", to: "proxy-2", label: "Failover", protocol: "failover", style: "dashed" },
        { id: "e6-p1-w1", from: "proxy-1", to: "web-1", protocol: "internal", style: "solid" },
        { id: "e6-p1-w2", from: "proxy-1", to: "web-2", protocol: "internal", style: "solid" },
        { id: "e6-p1-w3", from: "proxy-1", to: "web-3", protocol: "internal", style: "solid" }
      ],
      initialNodeStates: {
        client: { label: "ผู้ใช้", ip: "198.51.100.42", status: "online" },
        vip: { label: "VIP กลาง", ip: "203.0.113.10", port: "443", status: "online" },
        "proxy-1": { label: "Proxy-1", ip: "10.0.1.2", port: "443", status: "online" },
        "proxy-2": { label: "Proxy-2", ip: "10.0.1.3", port: "443", status: "standby" },
        "web-1": { label: "web-1", ip: "10.0.1.21", port: "8080", status: "online" },
        "web-2": { label: "web-2", ip: "10.0.1.22", port: "8080", status: "online" },
        "web-3": { label: "web-3", ip: "10.0.1.23", port: "8080", status: "online" }
      },
      showServiceStatusBar: true,
      highlightNodes: ["vip", "proxy-1", "proxy-2"]
    },
    interaction: {
      phases: [
        { id: "baseline", title: "1. ทดสอบ Baseline", instruction: "รัน curl ตรวจสถานะปกติ" },
        { id: "chaos_triggered", title: "2. คลิกหา SPOF", instruction: "คลิกปิดโหนดบนแผนผังเพื่อค้นพบ SPOF Blackout 100%" },
        { id: "proxy2_ready", title: "3. เปิด Proxy-2 + VIP", instruction: "เปิด Keepalived VIP และ Proxy-2" },
        { id: "failover_verified", title: "4. ทดสอบปิด Proxy-1 อีกครั้ง", instruction: "ซ้อมดับและยิง curl ยืนยัน Proxy-2 รับช่วงต่อ" },
        { id: "postmortem", title: "5. สรุป Post-Mortem", instruction: "เรียงลำดับเหตุการณ์ 4 ขั้นตอน" }
      ],
      chaosButton: {
        triggerLabel: "คลิกปิดโหนด Proxy-1",
        recoveryTestLabel: "ทดสอบปิด Proxy-1 อีกครั้ง",
        targetNodeId: "proxy-1",
        keepBackendsHealthy: true,
        serviceStatusNames: [
          { path: "/", label: "หน้าหลัก (/)" },
          { path: "/library", label: "หอสมุด (/library)" },
          { path: "/register", label: "ลงทะเบียน (/register)" }
        ]
      },
      failoverSteps: [
        {
          id: "add-proxy-2",
          stepOrder: 1,
          buttonLabel: "เตรียมเครื่อง Proxy-2 (10.0.1.3)",
          description: "เตรียมเครื่องสำรองในสถานะ Standby",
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
        welcomeMessage: "พิมพ์ curl http://rank0tech.ac.th เพื่อตรวจสถานะ",
        quickCommands: [{ label: "curl http://rank0tech.ac.th", command: "curl http://rank0tech.ac.th" }],
        commands: [
          {
            id: "boss-curl-ok",
            matchPatterns: ["curl http://rank0tech.ac.th"],
            whenState: { proxy1Online: true },
            outputLines: ["HTTP/1.1 200 OK (Proxy-1)"],
            statusCode: 200,
            animation: { path: ["client", "vip", "proxy-1"], color: "green" },
            completesObjectiveId: "obj-6-baseline"
          },
          {
            id: "boss-curl-failover",
            matchPatterns: ["curl http://rank0tech.ac.th"],
            whenState: { proxy1Online: false, failoverEnabled: true },
            outputLines: ["HTTP/1.1 200 OK (Proxy-2 VIP Failover)"],
            statusCode: 200,
            animation: { path: ["client", "vip", "proxy-2"], color: "green" },
            completesObjectiveId: "obj-6-failover"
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
        { title: "VIP Failover", detail: "ใช้ Keepalived VIP กับ Reverse Proxy คู่เสมอ" },
        { title: "ซ้อมดับจริง", detail: "ทดสอบ Failover เป็นประจำเพื่อยืนยันความพร้อม" }
      ]
    }
  };
}

function buildLevelsJson(data) {
  const slugs = ["dns-ip", "http-ports", "proxy-placement", "nginx-routing", "load-balancing", "boss-chaos"];

  const levels = data.stages.map((stage, idx) => {
    const spec = buildEngineSpecForStage(stage);
    const subPages = stage.subPages.map((sp) => ({
      id: sp.id,
      label: sp.label,
      showHint: Boolean(sp.showHint),
      hints: mapHints(sp.hints || [])
    }));
    const practiceHints = subPages
      .filter((sp) => sp.showHint && sp.hints.length > 0)
      .flatMap((sp) => sp.hints);

    const g1 = data.gameMeta.glossary[idx * 2] || data.gameMeta.glossary[0];
    const g2 = data.gameMeta.glossary[idx * 2 + 1] || data.gameMeta.glossary[1];

    const reflectPage = stage.subPages.find((sp) => sp.kind === "reflect");
    const coreIdea = (reflectPage && reflectPage.lead) || stage.subPages[0].lead || stage.subtitle;

    return {
      id: stage.id,
      order: stage.order,
      slug: slugs[idx] || stage.id,
      title: stage.title,
      subtitle: stage.subtitle,
      badge: stage.badge,
      estimatedMinutes: 4,
      skippable: stage.skippable,
      coreIdea,
      metaphor: [
        {
          term: stage.badge,
          metaphorLabel: stage.title,
          explanation: stage.metaphor,
          icon: "shield"
        }
      ],
      vocabulary: [
        { term: g1.term, shortDef: g1.desc, example: "rank0tech.ac.th" },
        { term: g2.term, shortDef: g2.desc, example: "203.0.113.10" }
      ],
      learningTakeaway: stage.subtitle,
      topology: spec.topology,
      objectives: stage.objectives.map((o) => ({
        id: o.id,
        label: o.label,
        required: true,
        act: o.act || "repair"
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
      estimatedPlaytimeMinutes: { min: 15, max: 25 },
      disclaimer: {
        title: "ขอบเขตการจำลอง (Offline Sandbox)",
        points: [
          data.gameMeta.disclaimer,
          data.gameMeta.ethicsWarning,
          "อนุญาตเฉพาะ rank0tech.ac.th และ 203.0.113.10 เท่านั้น"
        ],
        checkboxLabel: "ฉันเข้าใจและยอมรับเงื่อนไขพื้นที่จำลองเพื่อการศึกษา",
        classroomNotice: "เหมาะสำหรับฝึกปฏิบัติการเครือข่ายและสถาปัตยกรรมเว็บ"
      }
    },
    crashCatalog: data.crashCatalog,
    assessments: {
      preTest: {
        title: "แบบประเมินก่อนเรียน (Pre-Test)",
        description: "วัดความเข้าใจพื้นฐานก่อนเริ่มภารกิจ 4 ข้อ (ตอบได้ครั้งเดียวต่อข้อ)",
        optional: true,
        questions: data.preTest.map(mapQuizQuestion)
      },
      postTest: {
        title: "แบบประเมินหลังเรียน (Post-Test)",
        description: "วัดความรู้หลังจบทั้ง 6 ด่าน 4 ข้อ (ตอบได้ครั้งเดียวต่อข้อ)",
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
