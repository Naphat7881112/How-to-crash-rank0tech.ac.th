# Technical Specification: เว็บเกม "How to crash rank0tech.ac.th"

*เอกสารสเปกทางเทคนิคสำหรับการออกแบบและพัฒนาเว็บเกมจำลองเพื่อการเรียนรู้เครือข่ายและ Reverse Proxy*

---

## 1. ภาพรวมและสถาปัตยกรรมระบบ (System Architecture & Tech Stack)

### 1.1 ข้อกำหนดพื้นฐานของระบบ
- **ลักษณะการทำงาน:** Client-only Static Web Application (Vanilla HTML + CSS + JavaScript) เปิดเล่นได้ทันทีบนเบราว์เซอร์ทั้งแบบ `file://` (ดับเบิลคลิก `index.html`) และ Static Hosting (GitHub Pages / Netlify) โดยไม่ต้องติดตั้งหรือ build และไม่มีการส่ง Network Traffic ออกไปยังอินเทอร์เน็ตจริง
- **แหล่งข้อมูลเดียว (Single Source of Truth):** ข้อมูลเนื้อหาด่าน คำใบ้ (Hints) คำถาม (Quiz / Pre-Test / Post-Test / Capstone) และคำศัพท์ ถูกนิยามไว้ใน `prototype/data.js` (`window.GAME_DATA`) และมีสคริปต์ Node (`scripts/export-levels-json.js`) สำหรับส่งออกเป็น `docs/levels-data.json` ที่ผ่าน `docs/levels-schema.json` โดยอัตโนมัติ

### 1.2 การเลือก Tech Stack (Static Vanilla JS vs React + Vite)

| หัวข้อพิจารณา | สถาปัตยกรรมปัจจุบัน: Static Vanilla HTML + CSS + JS | ทางเลือกเฟสถัดไป: React + Vite + TypeScript |
| --- | --- | --- |
| **การใช้งานแบบ Offline (`file://`)** | เปิดไฟล์ `index.html` จากเครื่องได้ตรง ๆ ไม่มีปัญหา CORS (ไม่ใช้ `type="module"` และไม่ใช้ `fetch()`) | ต้อง build (`npm run build`) และมักต้องรันผ่าน HTTP server |
| **ความง่ายในการส่งมอบ/บำรุงรักษา** | ไฟล์น้อย อ่านตรงไปตรงมา ใช้ `window.GAME_DATA` แยกข้อมูลออกจาก `app.js` | เหมาะเมื่อระบบโตและมี Unit test หลายโมดูล |
| **การตรวจโครงสร้างข้อมูล** | ตรวจผ่าน Node exporter (`scripts/export-levels-json.js`) + `jsonschema` Draft 2020-12 | ตรวจผ่าน TypeScript + Vitest |

**สรุปการตัดสินใจ:** ใช้ **Static Vanilla HTML + CSS + JavaScript (No Build, No External Dependencies)** เป็นสถาปัตยกรรมหลักเพื่อให้ใช้งานได้ทั้งในห้องเรียนแบบออฟไลน์ (`file://`) และบน GitHub Pages/Netlify พร้อมแยกข้อมูลออกไปไว้ใน `data.js` เพื่อไม่ให้ปะปนกับโค้ดกลไกใน `app.js` (และคงทางเลือกการย้ายสู่ React + TypeScript ไว้สำหรับเฟส 2 หากขยายระบบ)

### 1.3 สถาปัตยกรรม 4 ชั้น (4-Layer Architecture)

```mermaid
flowchart TD
    D1["Data Layer: prototype/data.js -> scripts/export-levels-json.js -> docs/levels-data.json"] --> S1["State Store: localStorage how_to_crash_proto_v3 + In-Memory Fallback"]
    D1 --> E0["Simulation & Gating Logic in app.js"]
    S1 --> E0
    E0 --> E1["Topology Renderer: SVG 640x360 + Packet Z-Order"]
    E0 --> E2["Terminal Simulator: Host/Path Parser + ArrowUp/Down History"]
    E0 --> E3["Stage Gating & Hint/Quiz: objectivesDone + Single-Attempt Shuffle"]
    E0 --> E4["Interactive Modules: Stage 3 Placement, Stage 4 Nginx, Stage 5 250ms Tick, Stage 6 Chaos/Post-Mortem"]
    E1 --> U1["UI Shell: Multi-Page Stage Views + Glossary Drawer + Reset Modal"]
    E2 --> U1
    E3 --> U1
    E4 --> U1
    U1 --> S1
```

### 1.4 โครงสร้างโฟลเดอร์จริงของโปรเจกต์

```text
HowToCrash/
├── docs/
│   ├── technical-spec.md         # เอกสารสเปกทางเทคนิคฉบับนี้
│   ├── wireframes.md             # เอกสาร Wireframe และแนวทาง UI
│   ├── levels-schema.json        # JSON Schema Draft 2020-12
│   └── levels-data.json          # JSON ส่งออกอัตโนมัติจาก prototype/data.js
├── scripts/
│   └── export-levels-json.js     # สคริปต์ Node (vm + fs) แปลง data.js -> levels-data.json
└── prototype/
    ├── index.html                # โครงสร้างหน้าจอ, CSP, Reset Modal และ Glossary Drawer
    ├── styles.css                # Graphite Dark Design System (unslop) + Responsive + Modal/Drawer
    ├── data.js                   # window.GAME_DATA (ข้อมูล 6 ด่าน, Pre/Post-Test, Capstone, Survey)
    └── app.js                    # State Store, Gating, Renderers และ Simulation Loop
```

---

## 2. โมเดลข้อมูลสถานะและการบันทึกความคืบหน้า (State Model & Persistence)

### 2.1 TypeScript State Interfaces

```typescript
export type StageProgressStatus = "locked" | "available" | "in_progress" | "completed" | "skipped";

export type NodeId =
  | "client"
  | "dns"
  | "proxy-1"
  | "proxy-2"
  | "vip"
  | "main-web"
  | "library-svc"
  | "register-svc"
  | "offline-node"
  | "web-1"
  | "web-2"
  | "web-3";

export type NodeHealthStatus = "online" | "offline" | "degraded" | "mystery" | "standby";

export interface NodeRuntimeState {
  status: NodeHealthStatus;
  loadPct?: number;          // 0 - 100 (ใช้ในด่าน 5)
  activeConnections?: number;
  failedProbes?: number;
  ejected?: boolean;         // ถูกถอดออกจาก pool โดย health check
  hiddenByProxy?: boolean;   // แสดงโล่ซ่อนตัวตน (ด่าน 3)
}

export interface TopologyRuntimeState {
  nodes: Partial<Record<NodeId, NodeRuntimeState>>;
  proxyPlacementZone: "none" | "client-side" | "server-side";
  failoverEnabled: boolean;
  activeProxyId: "proxy-1" | "proxy-2" | "none";
}

export interface NginxSlotSelection {
  locationSlash: string;         // default: "main-web:3000"
  locationLibrary: string;       // selected target e.g. "library-svc:4000"
  locationRegister: string;      // selected target e.g. "register-svc:5000"
  xForwardedForEnabled: boolean; // toggle ใน X-Forwarded-For mini-card
  lastReloadResults: Array<{
    path: string;
    target: string;
    statusCode: number;
    outcome: "ok" | "wrong_service" | "bad_gateway";
    message: string;
  }>;
}

export interface LoadSimState {
  subGame: "lb" | "health_check" | "done";
  isRunning: boolean;
  incomingRps: number;           // 2 -> 6 req/s
  lbMode: "single" | "round_robin" | "least_conn";
  healthCheckEnabled: boolean;
  probeIntervalSec: number;      // default 2
  maxFails: number;              // default 2
  droppedPct: number;            // % ของ request ที่ได้ 502/503
  healthyHoldSeconds: number;    // นับวินาทีที่ 0% drop ต่อเนื่อง
  readKnowledgeCards: string[];  // ["ssl", "caching", "rate-limiting"]
}

export type BossPhase =
  | "baseline"
  | "chaos_triggered"
  | "diagnosed"
  | "proxy2_ready"
  | "failover_verified"
  | "postmortem";

export interface BossChaosState {
  phase: BossPhase;
  proxy1Online: boolean;
  proxy2Provisioned: boolean;
  proxy2Online: boolean;
  failoverEnabled: boolean;
  curlCountAfterChaos: number;
  curlCountAfterFailover: number;
  selectedIncidentOrder: string[];
}

export interface StageRuntimeProgress {
  status: StageProgressStatus;
  completedObjectives: string[];
  failCount: number;
  unlockedHintTier: 0 | 1 | 2 | 3;
  quizAnswered: boolean;
  quizCorrect: boolean;
  terminalHistory: string[];
}

export interface AssessmentState {
  disclaimerAccepted: boolean;
  preTestSkipped: boolean;
  preTestAnswers: Record<string, string>;
  preTestScore: number | null;
  postTestAnswers: Record<string, string>;
  postTestScore: number | null;
  capstonePassed: boolean;
  capstoneReflection: string;
  surveyResponses: {
    difficulty?: string;
    fun?: string;
    comment?: string;
  };
}

export interface GameState {
  schemaVersion: string;          // "1.0.0"
  currentScreen: "landing" | "pretest" | "stage" | "capstone" | "summary";
  currentStageId: string;         // "stage-1" .. "stage-6"
  stages: Record<string, StageRuntimeProgress>;
  topology: TopologyRuntimeState;
  nginxConfig: NginxSlotSelection;
  loadSim: LoadSimState;
  bossChaos: BossChaosState;
  assessment: AssessmentState;
  updatedAtIso: string;
}
```

### 2.2 StorageAdapter และ Persistence
- **Storage Key & Schema Version:** `how_to_crash_proto_v3` ใน `window.localStorage` พร้อมฟิลด์ `schemaVersion: "2.0.0"` และ `quizOrder` (ลำดับตัวเลือก Quiz ที่สุ่มไว้ต่อรอบการเล่น)
- **Schema Migration Guard:** เมื่อโหลดข้อมูลจาก `localStorage` จะตรวจ `parsed.schemaVersion === DATA.schemaVersion` พร้อมตรวจโครงสร้าง `stageProgress` และ `quizOrder` หากไม่ตรงหรือเสียหายจะรีเซ็ตเป็น `createInitialState()` อัตโนมัติ
- **In-Memory Fallback:** หุ้ม `localStorage.getItem` / `setItem` ด้วย `try...catch` เสมอ หากใช้งาน Storage ไม่ได้ จะตั้งค่า `storageFallbackActive = true` และแสดงป้าย `#storage-warning` ที่แถบบนสุดว่า *"บันทึกชั่วคราวในหน่วยความจำ"*
- **Reset Confirmation & Resume:** ปุ่ม "รีเซ็ต" และ "เริ่มทดลองใหม่ตั้งแต่ต้น" จะเปิด Modal ยืนยัน (`#reset-modal`) ก่อนล้างข้อมูลทั้งหมด และบนหน้า Landing หากผู้เล่นเคยยอมรับเงื่อนไขและมีความคืบหน้าอยู่แล้ว จะแสดงปุ่ม **"เล่นต่อ (ด่าน X)"** ให้กลับไปด่านเดิมได้ทันที
- **Classroom Summary Export:** ปุ่ม **"ส่งออกสรุปผล (.json)"** บนหน้า Summary สร้างไฟล์ `how-to-crash-summary.json` ด้วย `Blob` + `<a download>` (พร้อม fallback `data:application/json` ภายใต้ CSP `connect-src 'none'`) ประกอบด้วยคะแนน Pre-Test, Post-Test, `Δ` Score, ผล Quiz รายด่าน, Capstone และแบบสอบถาม

---

## 3. รายละเอียดกลไกหลัก 7 ส่วน (Core Engine Specifications)

### 3.1 Continuous SVG Topology Engine (`TopologyEngine`)

#### พิกัดและกรอบแสดงผล
- ใช้ `<svg id="topology-svg" viewBox="0 0 640 360">` เพียงผืนเดียวต่อเนื่องทั้ง 6 ด่าน โดยสลับการแสดงผล Node/Edge ด้วย State ตามด่านปัจจุบัน
- **ลำดับการวาดเลเยอร์ SVG (Z-Order):** วาด Shield overlay (ด่าน 3) -> เส้น Edge `<line>` -> `<g id="packet-layer">` (จุด Packet วิ่งอยู่ด้านหลังกล่องโหนด) -> ข้อความกำกับเส้น `<text>` -> กล่องโหนดทึบ (`#19191b`) ด้านบนสุด เพื่อไม่ให้จุดแอนิเมชั่นวิ่งทับข้อความในกล่อง
- **Reduced Motion:** `animatePacket()` ตรวจสอบ `prefers-reduced-motion: reduce` หากผู้ใช้เปิดโหมดลดการเคลื่อนไหว จะข้ามแอนิเมชั่นจุดวิ่งและอัปเดตเฉพาะ `#topology-caption` (`aria-live="polite"`) ทันที

#### หมายเหตุ UI/SVG ที่พบจาก Prototype (เก็บไว้แก้ตอนทำเวอร์ชันจริง)
1. **ข้อความบนเส้น Edge ทับกันเมื่อหลายเส้นชี้ไปปลายทางเดียวกัน (ด่าน 4 Nginx):** เมื่อตั้งค่า `location /library` และ `/register` ชี้ไปหลังบ้านตัวเดียวกัน (หรือชนกับ `/` ที่ชี้ไป `main-web`) ให้จัดกลุ่ม Edge ที่มี `(from, to)` ซ้ำกันแล้วสลับตำแหน่งแนวตั้งของข้อความกำกับเส้น (เช่น เส้นแรกอยู่ด้านบน `my - 8`, เส้นที่สองอยู่ด้านล่าง `my + 14`, เส้นที่สาม `my - 20` หรือรวมเป็นป้ายซ้อน) เพื่อไม่ให้ตัวอักษรทับกัน
2. **ข้อความยาวเกินกรอบโหนด SVG (Node Box Overflow):** ใน Prototype กรอบโหนดกว้างคงที่ `136px` ทำให้ข้อความยาว เช่น `Load Balancer (Round Robin)` ในด่าน 5 (รวมถึงข้อความรองอย่าง `203.0.113.10 (10.0.1.2)`, `กล่องปริศนา (HTTPS :443)`, `LB + Probe (Ejected web-2)`, `203.0.113.11 Standby`) ล้นออกนอกกรอบทางขวา — ตอนทำเวอร์ชันจริงให้ขยาย `viewBox` / คำนวณความกว้างกล่องโหนดตามความยาวข้อความ หรือย่อข้อความให้กระชับพร้อม `<clipPath>` / ตัดบรรทัด เพื่อไม่ให้ล้นขอบกล่อง

#### ทะเบียนโหนดมาตรฐาน (Canonical Node Registry)
> ทุกด่านและข้อมูล JSON ต้องอ้างอิงเฉพาะ Node ID, ชื่อโดเมนสมมติ `rank0tech.ac.th` และ IP ในช่วงเอกสาร RFC 5737 / IP ส่วนตัว RFC 1918 ตามตารางนี้เท่านั้น

| Node ID | Label ที่แสดง | IP / Port มาตรฐาน | บทบาทในระบบ | ด่านที่ปรากฏ |
| --- | --- | --- | --- | --- |
| `client` | นักศึกษา (Browser/CLI) | `198.51.100.42` | ต้นทางคำขอของผู้ใช้งาน | 1 - 6 |
| `dns` | DNS Resolver | `198.51.100.53:53` | แปลง `rank0tech.ac.th` เป็น IP | 1 - 2, 4, 6 |
| `vip` | Public Entry (VIP) | `203.0.113.10:80/443` | จุดรับทราฟฟิกหน้าด่าน / Virtual IP ในโหมด Failover | 6 |
| `proxy-1` | Server ปริศนา -> Proxy-1 | `203.0.113.10` (LAN `10.0.1.2`) | ด่าน 1-2 แสดงเป็นกล่องปริศนา; ด่าน 3-6 เป็น Reverse Proxy หลัก | 1 - 6 |
| `proxy-2` | Reverse Proxy-2 (Standby) | `203.0.113.11` (LAN `10.0.1.3`) | Proxy ตัวสำรองสำหรับ Active-Passive Failover | 6 |
| `main-web` | เว็บหลักมหาวิทยาลัย | `10.0.1.11:3000` (`/`) | บริการหน้าแรก `/` | 4, 6 |
| `library-svc` | ระบบห้องสมุด | `10.0.1.12:4000` (`/library`) | บริการยืม-คืน/สืบค้น `/library` | 4, 6 |
| `register-svc` | ระบบลงทะเบียนเรียน | `10.0.1.13:5000` (`/register`) | บริการลงทะเบียน `/register` | 4, 6 |
| `offline-node` | เซิร์ฟเวอร์ปิดปรับปรุง | `10.0.1.99:9999` | ตัวลวงใน Dropdown ด่าน 4 (ตอบ `502 Bad Gateway`) | 4 |
| `web-1` | Web Node 1 | `10.0.1.21:8080` | โหนดประมวลผลหลักใน Cluster (รับได้ `3 req/s`) | 5 |
| `web-2` | Web Node 2 | `10.0.1.22:8080` | โหนดที่ 2 ใน Cluster (จำลองการล่มในมินิเกม 5B) | 5 |
| `web-3` | Web Node 3 | `10.0.1.23:8080` | โหนดที่ 3 ใน Cluster (รับภาระต่อเมื่อ `web-2` ถูกถอดออก) | 5 |

#### สเปกการวิ่งของจุด Packet (Packet Animation Spec)
- จุด Packet เคลื่อนที่ตาม `<path>` ของ Edge ด้วย `requestAnimationFrame` หรือ CSS `offset-path` โดยใช้ความยาว ~650ms ต่อช่วง (Segment)
- **รหัสสีของ Packet ตามผลลัพธ์:**
  - **Sky Blue (`#38BDF8`):** DNS Lookup / Health Check Probe
  - **Green (`#22C55E`):** HTTP `200 OK` / ICMP Ping Reply สำเร็จ
  - **Amber (`#F59E0B`):** HTTP `404 Not Found` หรือ Wrong Service Warning
  - **Red (`#EF4444`):** `502 Bad Gateway`, `503 Service Unavailable`, หรือ `Connection Refused` (Packet ชนกำแพงกากบาทสีแดงแล้วเด้งกลับ)

#### ตารางวิวัฒนาการของแผนผังตลอด 6 ด่าน

| ด่าน | สิ่งที่แสดงบน SVG | ความเข้าใจที่ผู้เล่นได้เห็นบนแผนผัง |
| --- | --- | --- |
| **ด่าน 1: IP, Port, DNS** | `client` -> `dns` -> `proxy-1` (แสดงเป็น "กล่องปริศนา `203.0.113.10`") | ชื่อเว็บ `rank0tech.ac.th` ถูกสมุดโทรศัพท์ DNS แปลงเป็น IP เดียวคือ `203.0.113.10` |
| **ด่าน 2: HTTP/HTTPS** | `client` -> `proxy-1` (กล่องปริศนา `:80/:443`) แสดง Badge `🔒 HTTPS` และ `Host: rank0tech.ac.th` | คำขอ HTTP มี `Host` header ส่งไปที่กล่องปริศนาตัวนี้ และได้รหัส `200`, `404`, `502` กลับมา |
| **ด่าน 3: Forward vs Reverse** | `client` - [Drop Zone ซ้าย] - [Drop Zone ขวา] - `Server Cluster` | กล่อง Proxy สลับไปฝั่งผู้ใช้ (ซ่อนผู้ใช้) หรือฝั่งเซิร์ฟเวอร์ (ซ่อนเซิร์ฟเวอร์) ได้ |
| **ด่าน 4: Reverse Proxy พื้นฐาน** | เปิดม่านกล่องปริศนา! `proxy-1` (`203.0.113.10` / `10.0.1.2`) เชื่อมต่อไป 3 บริการหลังบ้าน (`main-web`, `library-svc`, `register-svc`) + `offline-node` | IP `203.0.113.10` ที่เห็นตั้งแต่ด่าน 1 แท้จริงคือ Reverse Proxy ที่แยกทางส่งต่อไปยัง 3 บริการหลังบ้าน |
| **ด่าน 5: Load Balance & Health** | `client` -> `proxy-1` -> 3 โหนด (`web-1`, `web-2`, `web-3`) พร้อมแถบ Load % และเส้น Probe ประสีฟ้า | Proxy กระจายภาระงานและถอดโหนดที่เสีย (`web-2`) ออกอัตโนมัติ |
| **ด่าน 6: Boss "Proxy ล่ม"** | แถบสถานะบริการภายนอก + `vip` (`203.0.113.10`) -> `proxy-1` & `proxy-2` -> 3 บริการหลังบ้าน | เมื่อ `proxy-1` ดับ บริการภายนอกแดงทั้งหมดทั้งที่ 3 บริการหลังบ้านยังเขียว จนกว่าจะมี `proxy-2` มารับช่วงต่อ |

---

### 3.2 Simulated Terminal Engine (`TerminalEngine`)

- **รูปแบบฟังก์ชัน:**
  ```typescript
  executeCommand(
    rawInput: string,
    stageId: string,
    topologyState: TopologyRuntimeState,
    bossState: BossChaosState,
    levelDef: LevelDefinition
  ): TerminalExecutionResult
  ```
- **ความปลอดภัยและการแยกตัวคำสั่ง (Safe Host & Path Parser):**
  - แยกคำสั่งด้วยช่องว่างและ normalize เป็นตัวพิมพ์เล็ก (ไม่ใช้ `eval`, `Function`, `fetch`, `WebSocket`)
  - ตรวจสอบ Host จาก Token สุดท้ายด้วย `parseTargetToken(tokens[tokens.length - 1])` เทียบตรงตัวกับ `ALLOWED_HOSTS = ["rank0tech.ac.th", "203.0.113.10"]` (หากไม่ตรง จะนับ `failCounts` และตอบคำเตือนจริยธรรม)
  - ตัด Path ออกจาก URL เดียวกันเพื่อแยกเส้นทางในด่าน 2 (`/`, `/secret-page`, `/old-service`) และด่าน 6 (`/`, `/library`, `/register`)
  - รองรับชุดคำสั่ง `nslookup`, `ping`, `curl`, `help`, `clear` (ตัด `traceroute` ออกตามขอบเขต P2 เพื่อความกระชับ)
- **Quick-Command Chips & A11y:** มีชิปคำสั่งสำเร็จรูป, รองรับ `ArrowUp`/`ArrowDown` เรียกประวัติคำสั่งเก่า, และตั้งค่า `aria-live="polite"` บนพื้นที่แสดงผลเทอร์มินัล

---

### 3.3 Proxy Placement & Matching Engine (`ProxyPlacementEngine` — ด่าน 3)

- **Dual Input Accessibility:** รองรับทั้งการลากวางด้วยเมาส์/สัมผัส (Pointer Drag-and-Drop) และปุ่มคลิกเลือกโซน (`[วางฝั่งผู้ใช้ (Forward)]` / `[วางฝั่งเซิร์ฟเวอร์ (Reverse)]`) เพื่อให้ใช้งานง่ายบนมือถือและผ่าน Keyboard (`Tab` + `Enter`)
- **กลไกการประเมินผล:**
  1. เมื่อผู้เล่นวางการ์ด Proxy ลงใน `client-side` แผนผังจะแสดงเกราะคลุมฝั่ง `client` และตอบคำถาม *"ใครถูกซ่อน?"* (`obj-3-client`)
  2. เมื่อย้าย Proxy ไปที่ `server-side` เกราะจะย้ายมาคลุมฝั่ง `Server Cluster` และตอบคำถาม (`obj-3-server`)
  3. เมื่อทำภารกิจวางตำแหน่งครบ จะเข้าสู่หน้าย่อยถัดไปเพื่อจับคู่ตัวอย่างจริง 4 ใบ (`obj-3-match`):
     - **VPN ส่วนตัว** -> `Forward Proxy`
     - **ระบบกรองเว็บของโรงเรียน** -> `Forward Proxy`
     - **หน้าเว็บมหาวิทยาลัย `rank0tech.ac.th`** -> `Reverse Proxy`
     - **ระบบหน้าบ้านของเว็บอีคอมเมิร์ซ / CDN** -> `Reverse Proxy`

---

### 3.4 Nginx Fill-in-the-Blank Config Engine (`ConfigEngine` — ด่าน 4)

- **โครงสร้างตัวแก้โค้ดจำลอง:** แสดงบล็อก `server { ... }` พร้อมช่อง `<select>` ฝังในบรรทัดของ `location /library` และ `location /register` (ส่วน `location /` ตั้งค่าเริ่มต้นถูกไว้เป็น `main-web:3000` เพื่อให้ผู้เล่นเห็นตัวอย่างก่อน)
- **ตัวเลือกใน Dropdown (เหมือนกันทั้ง 2 ช่องเพื่อให้คิดวิเคราะห์จริง):**
  - `-- เลือกเซิร์ฟเวอร์หลังบ้าน --` (ค่าว่าง)
  - `main-web:3000 (เว็บหลัก)`
  - `library-svc:4000 (ระบบห้องสมุด)`
  - `register-svc:5000 (ระบบลงทะเบียน)`
  - `offline-node:9999 (เซิร์ฟเวอร์ปิดปรับปรุง)`
- **พฤติกรรมเมื่อกดปุ่ม `[Reload & Test]` (ไม่ใช้ Parser จริง ใช้ Rule Table):**
  - ยิงคำขอจำลองเรียงตามลำดับ 3 เส้นทางบน SVG: `/` -> `/library` -> `/register`
  - **ถ้าเลือก `offline-node:9999`:** Packet ชนเส้นแดงคืนค่า `502 Bad Gateway` + แสดง Hint อธิบายว่า Proxy ติดต่อหลังบ้านปลายทางไม่ได้
  - **ถ้าสลับบริการผิด (เช่น `/library` ไปชี้ที่ `register-svc:5000`):** Packet สีเหลืองคืนค่า `200 OK (Wrong Service)` พร้อมแจ้งเตือน *"เข้า `/library` แต่ได้หน้าลงทะเบียนกลับมา!"*
  - **ถ้าเลือกถูกต้องทั้งคู่ (`/library -> library-svc:4000`, `/register -> register-svc:5000`):** ทุกเส้นทางได้ `200 OK` สีเขียว ปลดล็อกภารกิจหลักของด่าน
- **Interactive Mini-Card: `X-Forwarded-For`:**
  - แสดงตัวอย่างบรรทัด Log ของ `library-svc` แบบสลับ Toggle ได้:
    - **ปิด `X-Forwarded-For`:** `remote_addr=10.0.1.2 GET /library` (หลังบ้านนึกว่า Proxy เป็นคนเข้าเว็บ)
    - **เปิด `proxy_set_header X-Forwarded-For $remote_addr;`:** `remote_addr=10.0.1.2 x_forwarded_for=198.51.100.42 GET /library` (หลังบ้านรู้ IP จริงของนักศึกษา)

---

### 3.5 Traffic & Health Check Simulation Loop (ด่าน 5)

- **Simulation Tick (In-Place DOM Update):** ใช้ `setInterval` ที่ความถี่ `250ms` ตัวเดียวและหยุดอัตโนมัติเมื่อเปลี่ยนหน้าหรือ `document.hidden` โดย **ห้ามเรียก `renderStagePage()` ภายใน tick** เพื่อไม่ให้สร้าง DOM ใหม่จนปุ่มเสียโฟกัส ให้อัปเดตเฉพาะข้อความ/หลอดเวลาใน `[data-sim]` และแถบโหลด SVG `[data-node-*]`
- **มินิเกม 5A: กระจายงาน (`obj-5-lb`):**
  - ทราฟฟิกไต่ `2 -> 4 -> 6 req/s` ทุก `2 วินาที`; เครื่องหลังบ้านรับได้เครื่องละ `3 req/s`
  - โหมดที่มีให้เลือกคือ `single` และ `round_robin` (ตัด `least_conn` ตามขอบเขต P2)
  - เมื่อเปลี่ยนเป็น `round_robin` ที่ `6 req/s` อัตราคำขอตกเป็น `0%` ระบบจะนับหลอดเวลาเสถียรจนครบ **8 วินาที** จึงปลดภารกิจ `obj-5-lb`
- **มินิเกม 5B: เช็กสุขภาพ (`obj-5-hc`):**
  - กดจำลอง `web-2` พัง -> เกิด error `~33% (502)` ต่อเนื่อง
  - มีปุ่มสลับ **เปิด/ปิด Active Health Check** เพื่อเปรียบเทียบผลได้ทันที: เมื่อเปิด Probe ทุก `2 วินาที` ครบ `2 ครั้ง` (`4 วินาที`) จะถอด `web-2` (`Ejected`) และนับเวลาเสถียร `0%` error ต่อเนื่อง **6 วินาที** จึงปลด `obj-5-hc`
- **การ์ดความรู้เสริม (`obj-5-cards`):** คลิกอ่านครบ 3 แท็บ (`SSL Termination`, `Caching`, `Rate Limiting`)

---

### 3.6 Boss Chaos, Failover & Post-Mortem (ด่าน 6)

- **ภารกิจทั้ง 4 ส่วน (`obj-6-baseline`, `obj-6-chaos`, `obj-6-failover`, `obj-6-postmortem`):**
  1. **หน้า Chaos:** ทดสอบ `curl` ตอนปกติ (`obj-6-baseline`) -> กดปุ่มแดง `CHAOS: ปิด Reverse Proxy-1` -> สังเกตแถบ External Service Status Bar แดงทั้งหมดขณะที่ `main-web`, `library-svc`, `register-svc` บน SVG ยังคงสีเขียว -> รัน `curl` ยืนยัน `Connection refused` (`obj-6-chaos`)
  2. **หน้า Failover (`testedFailoverKill` Guard):** กดเพิ่ม Proxy-2 (`203.0.113.11`) -> กดเปิด Active-Passive Failover (ระบบแสดงคำอธิบายว่า IP `203.0.113.10` ย้ายมาเป็น Virtual IP ที่ชี้ไปยังตัวที่ยังมีชีวิต และคืนสถานะ `Proxy-1` เพื่อบังคับให้ทดสอบ) -> ผู้เล่นต้องกด **"ทดสอบปิด Proxy-1 อีกครั้ง"** (`testedFailoverKill = true`) แล้วรัน `curl` จนได้ `200 OK via Proxy-2` จึงจะผ่าน `obj-6-failover`
  3. **หน้า Post-Mortem:** สับลำดับเหตุการณ์ 4 ขั้นตอน (`pm-1`..`pm-4`) ด้วย `shuffleNonIdentity()` ให้ผู้เล่นกดปุ่มขึ้น/ลง (รองรับคีย์บอร์ดและมือถือ) เรียงลำดับจนถูกต้อง (`obj-6-postmortem`) พร้อมแสดงประโยคปิดท้ายและข้อคิด `Monitor` + `nginx -t`

---

### 3.7 Multi-Page Gating, Per-Subpage Hints & Single-Attempt Quizzes

- **การแบ่งหน้าย่อยและล็อกการข้ามภารกิจ/ข้ามด่าน:**
  - ทุกด่านแบ่งเป็นหน้าย่อย (`subPages`) เพื่อไม่ให้อ่านยาวเหมือนหนังสือในหน้าเดียว
  - ฟังก์ชันตรวจ 3 ชั้น: `objectivesDone(stage)`, `canEnterQuiz(stage)` (ล็อกปุ่ม/แท็บ Quiz จนกว่าจะทำภารกิจครบพร้อมข้อความ `ทำภารกิจให้ครบก่อน (x/y)`), และ `canOpenStage(idx)` / `allStagesDoneOrSkipped()` (ล็อก Stepper และหน้าสรุปจนกว่าด่านก่อนหน้าจะ `done` หรือ `skipped`) พร้อม Guard ดีดกลับใน `renderStagePage()`
- **ระบบ Hint แยกเฉพาะหน้าย่อย (3 Tiers + 2-Fail Nudge):**
  - `prog.hintIndex` เก็บแยกตาม `subPage.id` (หยุดที่ระดับ 3/3 ไม่วนกลับ) แสดงเฉพาะในหน้าที่ `showHint: true`
  - `prog.failCounts` นับความผิดพลาดต่อหน้าย่อย เมื่อผิดครบ **2 ครั้ง** จะไฮไลต์ปุ่ม Hint (`.is-nudge`) และแสดงข้อความเชิญชวน
- **ระบบ Quiz แบบตอบได้ 1 ครั้งและสุ่มลำดับตัวเลือก:**
  - ใช้ `renderSingleAttemptQuiz()` ร่วมกันทั้ง Pre-Test (4 ข้อ), Quiz ท้ายด่าน (6 ข้อ), Post-Test (4 ข้อ) และ Capstone (2 ข้อ)
  - ทุกข้อมี 3 ตัวเลือกที่สุ่มลำดับด้วย Fisher-Yates (`shuffleIds`) เก็บไว้ใน `state.quizOrder`
  - เมื่อเลือกแล้ว ปุ่มทั้งหมดจะถูก `disabled` ทันทีไม่ให้เปลี่ยนคำตอบ: ถ้าถูกติดป้าย `ตอบถูก`, ถ้าผิดติดป้าย `ที่เลือก (ผิด)` พร้อมไฮไลต์ `คำตอบที่ถูก` ให้เรียนรู้ และปลดล็อกให้ไปต่อได้โดยบันทึกคะแนนจริงบน Stepper (จุดเขียวเมื่อถูก, จุดอำพันเมื่อผิด) และหน้า Summary (`Pre-Test`, `Post-Test (Δ)`, `Quiz รายด่าน`, `Capstone`)
- **เครื่องมือเสริม & A11y:** Glossary Drawer รวมคำศัพท์ทุกด่านที่ Topbar, แบบสอบถาม 1–5 + ข้อเสนอแนะ, `aria-current="step"` บน Stepper/Substeps และ `aria-live="polite"` บนเทอร์มินัล/คำใบ้/ผล Quiz

---

## 4. จริยธรรม ความปลอดภัย และขอบเขต MVP (Ethics, Safety & Scope Guardrails)

### 4.1 มาตรการด้านจริยธรรมและความปลอดภัย
1. **Safety & Legal Gate หน้าแรก:** ผู้เล่นต้องอ่านและกดยอมรับคำชี้แจงว่าเป็นเกมจำลองเพื่อการศึกษาเท่านั้น ไม่มีการโจมตีระบบจริง และอ้างอิงข้อเตือนเรื่อง **พ.ร.บ.ว่าด้วยการกระทำความผิดเกี่ยวกับคอมพิวเตอร์** ก่อนเริ่มเกม
2. **Domain & IP Whitelist Enforcement:** ทั้งโค้ดและไฟล์ JSON อนุญาตให้ใช้เฉพาะ `rank0tech.ac.th` และ IP ในช่วง RFC 5737 (`198.51.100.x`, `203.0.113.x`) / RFC 1918 (`10.0.1.x`) ห้ามใช้ชื่อโดเมนสถาบันจริงโดยเด็ดขาด
3. **Zero Real Network Traffic:** แนะนำให้กำหนด HTTP Content Security Policy (CSP) ใน `index.html` เพื่อป้องกัน Request ออกนอกเบราว์เซอร์โดยไม่ตั้งใจ:
   ```html
   <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:;" />
   ```
   *(หมายเหตุ: หากใช้ Google Fonts จากภายนอก ให้จำกัด `style-src` / `font-src` เฉพาะฟอนต์ที่ต้องการหรือ Bundle ฟอนต์ไว้ใน `public/fonts/` เพื่อให้ `connect-src 'none'` สมบูรณ์ 100%)*
4. **Classroom Notice:** แสดงข้อความแนะนำสำหรับผู้สอนใน Modal "เกี่ยวกับโครงงาน" ว่าหากนำไปใช้ในรายวิชา ควรแจ้งฝ่าย IT ของมหาวิทยาลัยล่วงหน้าเพื่อความเข้าใจที่ตรงกัน

### 4.2 ตารางจัดลำดับความสำคัญของขอบเขต (Scope Priority — MVP Guardrails)

| ระดับความสำคัญ | ฟีเจอร์ / องค์ประกอบ | สถานะและแนวทางควบคุมขอบเขต |
| --- | --- | --- |
| **P0 (Must-Have)** | Disclaimer หน้าแรก, แผนผัง SVG เดียว 6 ด่าน, Terminal จำลอง (`nslookup`, `ping`, `curl`), ด่าน 3 Placement + 4 การ์ด, ด่าน 4 Nginx Dropdown + Reload, ด่าน 5 LB (`single`/`round_robin`) + Health Check (250ms), ด่าน 6 Boss Chaos/Failover/Post-Mortem, Gating + Per-subpage Hint + Single-Attempt Quiz | **พัฒนาครบในรุ่นปัจจุบัน** |
| **P1 (Should-Have)** | การ์ด `X-Forwarded-For` ด่าน 4, การ์ดความรู้ SSL/Caching/Rate Limit ด่าน 5, ปุ่มข้ามด่าน 1-2, `localStorage` persistence + memory fallback banner, Pre/Post-test (4 ข้อ) + Δ, Survey, Capstone, Glossary Drawer, Export `.json`, A11y | **พัฒนาครบในรุ่นปัจจุบัน** |
| **P2 (Cut in Current Scope)** | คำสั่ง `traceroute` ในด่าน 1, โหมด `least_conn` ในด่าน 5, Topology Builder ลากวางอิสระ, Config parser จริง | **ตัดออกในรุ่นปัจจุบันตามแนวทางลดความเสี่ยง** และคงไว้สำหรับเฟส 2 |

---

## 5. แผนการทดสอบและการตรวจสอบ (Verification & Testing Plan)

### 5.1 การตรวจสอบโค้ดและโครงสร้างข้อมูลอัตโนมัติ
- **`node --check`:** ตรวจ Syntax ของ `prototype/data.js`, `prototype/app.js`, และ `scripts/export-levels-json.js`
- **Single-Source Export & Schema Validation:** รัน `node scripts/export-levels-json.js` แล้วตรวจสอบ `docs/levels-data.json` กับ `docs/levels-schema.json` ด้วย Python `jsonschema` (Draft 2020-12)
- **DOM & Security Invariant Script:** ตรวจจับว่า DOM IDs ใน `app.js` ตรงกับ `index.html`, `<g id="packet-layer">` อยู่ก่อนโหนดทึบ, `setInterval` ไม่เรียก `renderStagePage()`, ไม่มี `fetch()` / `type="module"`, ไม่มี emoji, และไม่มีชื่อโดเมนสถาบันจริงหลุดปน

### 5.2 Manual Playthrough & Accessibility Checklist
- ทดสอบเปิด `prototype/index.html` แบบ `file://` โดยตรง: ยืนยันการล็อก Stepper / Quiz Pill จนกว่าจะทำภารกิจครบ, ทดสอบปุ่ม `ขึ้น/ลง` ในหน้า Post-Mortem ด่าน 6, และทดสอบ Glossary Drawer / Reset Confirmation Modal ด้วย `Tab`, `Enter`, `Escape`
- ทดสอบปุ่ม **ส่งออกสรุปผล (.json)** บนเบราว์เซอร์เป้าหมายภายใต้ CSP `connect-src 'none'`
- ทดสอบบนหน้าจอ Desktop (`1280x800`) และ Mobile (`390x844`) โดยแผนผัง SVG ต้องไม่ล้นจอและข้อความภาษาไทยอ่านชัดเจน
