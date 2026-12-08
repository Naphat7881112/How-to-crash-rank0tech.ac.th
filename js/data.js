(function (global) {
  "use strict";

  var GAME_DATA = {
    schemaVersion: "3.2.0",
    progression: {
      xpRewards: {
        objective: 30,
        crashUnlock: 45,
        quizCorrect: 20,
        stageClear: 60
      },
      ranks: [
        { minXp: 0, title: "Script Kiddie" },
        { minXp: 100, title: "Net Explorer" },
        { minXp: 240, title: "Packet Detective" },
        { minXp: 400, title: "Nginx Crafter" },
        { minXp: 580, title: "HA Architect" },
        { minXp: 760, title: "SRE Commander" }
      ]
    },
    gameMeta: {
      title: "How to crash rank0tech.ac.th",
      universityName: "มหาวิทยาลัยเทคโนโลยีอันดับ 0 ของประเทศไทย",
      domain: "rank0tech.ac.th",
      subtitle: "ลองทำให้เว็บมหาลัยจำลองล่ม แล้วฝึกกู้ระบบกลับคืน",
      disclaimer: "พื้นที่จำลองปิด (100% Offline Sandbox) ทุกโดเมน rank0tech.ac.th และไอพี RFC 5737/1918 เป็นข้อมูลสมมติเพื่อการเรียนรู้สถาปัตยกรรมเว็บเท่านั้น",
      ethicsWarning: "โดเมนหรือไอพีที่คุณระบุอยู่นอกขอบเขต sandbox ระบบอนุญาตเฉพาะ rank0tech.ac.th หรือ 203.0.113.10 เพื่อป้องกันการใช้งานกับระบบจริง",
      glossary: [
        {
          term: "DNS (Domain Name System)",
          desc: "ระบบแปลงชื่อโดเมนที่คนอ่านง่ายอย่าง rank0tech.ac.th ให้เป็นเลขไอพี เช่น 203.0.113.10 เพื่อให้เบราว์เซอร์เชื่อมต่อได้"
        },
        {
          term: "IP Address (RFC 5737 / RFC 1918)",
          desc: "เลขที่อยู่ของเครื่องบนเครือข่าย เช่น 203.0.113.x สำหรับไอพีสาธารณะจำลอง และ 10.0.1.x สำหรับเครือข่ายภายในมหาลัย"
        },
        {
          term: "HTTP Status (200 / 404 / 429 / 502 / 503)",
          desc: "รหัสตอบกลับมาตรฐาน: 200 สำเร็จ, 404 ไม่พบหน้า, 429 ส่งคำขอถี่เกินกำหนด, 502 Proxy ติดต่อเซิร์ฟเวอร์หลังบ้านไม่ได้, 503 หลังบ้านรับโหลดไม่ไหว"
        },
        {
          term: "Port (80 / 443 / 3000 / 4000 / 5000)",
          desc: "ช่องประตูของบริการบนเซิร์ฟเวอร์เครื่องหนึ่ง ทำให้หลายแอปทำงานพร้อมกันบนไอพีเดียวกันได้โดยไม่ชนกัน"
        },
                {
          term: "curl",
          desc: "คำสั่งขอหน้าเว็บด้วยการพิมพ์ ทำงานเหมือนเปิดเว็บในเบราว์เซอร์ ใช้เช็กว่าเว็บเปิดได้ไหม เช่น curl http://rank0tech.ac.th ถ้าได้ 200 OK แปลว่าเปิดได้"
        },
        {
          term: "nslookup",
          desc: "คำสั่งถาม DNS ว่าชื่อเว็บนี้อยู่ IP อะไร ใส่แค่ชื่อเว็บ ไม่ต้องมี http:// เช่น nslookup rank0tech.ac.th"
        },
        {
          term: "Forward Proxy vs Reverse Proxy",
          desc: "Forward Proxy อยู่ฝั่งผู้ใช้เพื่อกรองหรือซ่อนตัวตนขาออก ส่วน Reverse Proxy อยู่หน้าเซิร์ฟเวอร์เพื่อรับหน้าเสื่อและซ่อนโครงสร้างหลังบ้าน"
        },
        {
          term: "Nginx proxy_pass & Virtual Host (server_name)",
          desc: "คำสั่งใน Nginx สำหรับแยกส่งคำขอตามซับโดเมน (server_name เช่น library.rank0tech.ac.th และ reg.rank0tech.ac.th) ไปยังบริการหลังบ้านที่อยู่คนละพอร์ตหรือคนละเครื่อง"
        },
        {
          term: "X-Forwarded-For (XFF)",
          desc: "HTTP Header ที่ Reverse Proxy แนบไอพีจริงของผู้ใช้งานส่งต่อให้หลังบ้าน เพื่อไม่ให้ระบบป้องกันมองว่าทุกคำขอมาจากไอพีของ Proxy ตัวเดียว"
        },
        {
          term: "Load Balancing (Round Robin)",
          desc: "การสลับแจกคำขอไปยังเซิร์ฟเวอร์หลังบ้านหลายเครื่องอย่างทั่วถึง เพื่อลดคอขวดและรองรับทราฟฟิกช่วงลงทะเบียนเรียน"
        },
        {
          term: "Health Check",
          desc: "กลไกตรวจชีพจรเซิร์ฟเวอร์หลังบ้านเป็นระยะ หากเครื่องใดล่มจะตัดออกจากวงหมุนทันทีเพื่อลด Error 502"
        },
        {
          term: "Caching & Rate Limiting",
          desc: "Caching เก็บคำตอบหน้ายอดนิยมไว้จ่ายซ้ำโดยไม่กวนหลังบ้าน ส่วน Rate Limiting จำกัดจำนวนคำขอต่อไอพีเพื่อกันบอทยิงถล่ม"
        },
        {
          term: "SSL Termination",
          desc: "การให้ Reverse Proxy ถอดรหัส HTTPS/TLS ที่หน้าด่าน แล้วส่งต่อภายในเป็น HTTP เพื่อประหยัด CPU ของเซิร์ฟเวอร์หลังบ้าน"
        },
        {
          term: "SPOF & Failover (Keepalived VIP)",
          desc: "Single Point of Failure คือจุดเดียวที่ถ้าดับแล้วระบบล่มทั้งเว็บ แก้ด้วยโหนดสำรองที่ใช้ Virtual IP (VIP) สลับมารับช่วงต่ออัตโนมัติ"
        },
        {
          term: "CDN & Edge Server",
          desc: "เครือข่ายเซิร์ฟเวอร์กระจายตามภูมิภาคที่ทำหน้าที่เป็น Reverse Proxy คอยแคชไฟล์นิ่งไว้ใกล้ผู้ใช้ ลดความหน่วง (RTT) และลดแบนด์วิดท์ของ Origin"
        },
        {
          term: "GSLB (Global Server Load Balancing)",
          desc: "การกระจายโหลดระดับโลก โดยส่งคำขอของผู้ใช้ไปยังศูนย์ข้อมูลหรือเซิร์ฟเวอร์ที่อยู่ใกล้ทางภูมิศาสตร์มากที่สุด"
        },
        {
          term: "WAF (Web Application Firewall)",
          desc: "ไฟร์วอลล์ระดับ Layer 7 ที่ทำงานร่วมกับ Reverse Proxy เพื่อคัดกรองคำขออันตราย เช่น SQL Injection, XSS และ DDoS (Reverse Proxy เปล่า ๆ ไม่ได้แก้ช่องโหว่ในโค้ดแอปเอง)"
        },
        {
          term: "Compression (Gzip / Brotli)",
          desc: "การบีบอัดข้อมูล HTML, CSS, JavaScript ที่ชั้น Reverse Proxy ก่อนส่งให้เบราว์เซอร์เพื่อลดขนาดไฟล์และโหลดเร็วขึ้น (แลกกับการใช้ CPU ของ Proxy เพิ่มขึ้นเล็กน้อย)"
        },
        {
          term: "ACME / Auto TLS",
          desc: "กลไกขอและต่ออายุใบรับรอง HTTPS/TLS อัตโนมัติที่หน้าด่าน (เช่น Let's Encrypt) เพื่อลดความเสี่ยงเว็บล่มจากใบรับรองหมดอายุ"
        },
        {
          term: "Static vs Dynamic Config",
          desc: "Proxy แบบดั้งเดิมอย่าง Nginx ต้องแก้ไฟล์คอนฟิกและสั่ง Reload เอง ส่วนแบบ Cloud-Native อย่าง Traefik ค้นหาบริการจาก Docker/Kubernetes และอัปเดตเส้นทางได้ทันทีแบบไม่หยุดระบบ (Zero-Downtime)"
        }
      ]
    },

    crashCatalog: [
      {
        id: "crash-dns",
        code: "DNS_MISPOINT",
        title: "DNS ชี้ผิดเครื่อง (แก้ A-Record พลาด)",
        stageRef: "ด่าน 1",
        severity: "critical",
        symptom: "เปิด rank0tech.ac.th ไม่ขึ้น เบราว์เซอร์หมุนค้างจนขึ้น Timeout (รอนานจนหมดเวลา) ทั้งที่เซิร์ฟเวอร์จริงยังเปิดอยู่",
        cause: "A-Record ของ rank0tech.ac.th ชี้ไปไอพีร้าง 203.0.113.99 ที่ไม่มีเครื่องอยู่ แทนเซิร์ฟเวอร์จริงของมหาลัย (203.0.113.10)",
        prevention: "ใช้ระบบจัดการ DNS ที่มี Access Control และตรวจ DNS Resolution ด้วย nslookup หรือ dig หลังแก้ทุกครั้ง"
      },
      {
        id: "crash-http",
        code: "PORT_DOWN_502",
        title: "บริการดับหรือยิงเข้าพอร์ตที่ปิด",
        stageRef: "ด่าน 2",
        severity: "high",
        symptom: "หน้าเว็บหลักอาจยังเปิดได้บางส่วน แต่เส้นทางหรือพอร์ตเป้าหมายพ่น 502 Bad Gateway หรือ 404 Not Found",
        cause: "โพรเซสหลังบ้านหยุดทำงานบนพอร์ตเป้าหมาย หรือผู้ใช้/ลิงก์เรียกไปยัง endpoint ที่ไม่ได้ลงทะเบียนไว้",
        prevention: "ตรวจสถานะ Process และ Port ด้วย Health Check พร้อมจัดทำ Custom Error Page และตรวจสอบเส้นทางก่อนปล่อยขึ้นใช้งานจริง"
      },
      {
        id: "crash-exposed",
        code: "EXPOSED_ORIGIN",
        title: "เปิดหลังบ้านตรงให้บอทยิงข้ามด่าน",
        stageRef: "ด่าน 3",
        severity: "high",
        symptom: "แม้หน้าเว็บหลักจะดูเรียบร้อย แต่บอทหรือผู้ไม่หวังดีสามารถยิงตรงเข้า IP/Port ของแอป (เช่น 10.0.1.11:3000) จนระบบล่มได้",
        cause: "ไม่มี Reverse Proxy กั้นหน้า หรือตั้งไฟร์วอลล์ไม่รัดกุม ทำให้โครงสร้างและพอร์ตหลังบ้านถูกเปิดเผยสู่ภายนอก",
        prevention: "วาง Reverse Proxy เป็นประตูทางเข้าเดียว และปิดพอร์ตหลังบ้านไม่ให้เข้าถึงจากเครือข่ายสาธารณะโดยตรง"
      },
      {
        id: "crash-502",
        code: "BAD_PROXY_PASS",
        title: "ตั้งค่า Nginx proxy_pass ชี้โหนดตาย",
        stageRef: "ด่าน 4",
        severity: "critical",
        symptom: "เปิด library.rank0tech.ac.th หรือ reg.rank0tech.ac.th แล้วเจอหน้า Nginx 502 Bad Gateway ทันทีทั้งที่หน้าหลัก (rank0tech.ac.th) ยังเข้าได้",
        cause: "ค่า proxy_pass ในบล็อก server_name ชี้ไปยัง offline-node:9999 หรือผิดพอร์ตของ service หลังบ้าน",
        prevention: "ตรวจสอบ server_name, upstream hostname และ port ในไฟล์ Nginx ด้วย nginx -t และทดสอบทีละซับโดเมนหลัง Reload"
      },
      {
        id: "crash-xff-ban",
        code: "PROXY_SELF_BAN_429",
        title: "แบนไอพี Proxy ตัวเอง (Missing XFF)",
        stageRef: "ด่าน 4",
        severity: "critical",
        symptom: "เปิด Rate Limit เพื่อกันบอท แต่กลายเป็นว่าผู้ใช้ทั้งหมดโดน 429 Too Many Requests พร้อมกันหมด",
        cause: "หลังบ้านเห็น Remote IP ของทุกคำขอเป็นไอพีภายในของ Reverse Proxy (10.0.1.2) ตัวเดียว เมื่อบอทยิงเกินโควตา Proxy จึงถูกแบนทั้งก้อน",
        prevention: "ตั้งค่า proxy_set_header X-Forwarded-For บน Reverse Proxy และตั้งค่า Trusted Proxy ให้หลังบ้านอ่านไอพีจริงของผู้ใช้งาน"
      },
      {
        id: "crash-overload",
        code: "SINGLE_NODE_503",
        title: "คอขวดเซิร์ฟเวอร์เดียวรับโหลดไม่ไหว",
        stageRef: "ด่าน 5",
        severity: "high",
        symptom: "ช่วงลงทะเบียนเรียน web-1 โหลดพุ่งทะลุ 100% แล้วพ่น 503 Service Unavailable ทั้งที่ web-2 และ web-3 นั่งว่าง 0%",
        cause: "Reverse Proxy ส่งคำขอทั้งหมดไปยังเครื่องเดียว (Single Backend) แทนที่จะกระจายโหลดออกหลายโหนด",
        prevention: "เปิด Load Balancing แบบ Round Robin หรือ Least Connections และปรับขนาด worker ตามปริมาณคำขอจริง"
      },
      {
        id: "crash-bot-cascade",
        code: "BOT_FLOOD_CASCADE",
        title: "บอทถล่มจนหลังบ้านล่มเป็นลูกโซ่",
        stageRef: "ด่าน 5",
        severity: "critical",
        symptom: "ทราฟฟิกบอท 12 req/s ยิงคำขอซ้ำรัวๆ จนแม้มี 3 โหนดก็รับไม่ไหว ระบบตอบ 503 รัวทั้งคลัสเตอร์",
        cause: "ไม่มี Caching ช่วยรับหน้าอ่านซ้ำ และไม่มี Rate Limiting ตัดคำขอจากไอพีบอทที่หน้าด่าน",
        prevention: "ใช้ Page/Response Caching ควบคู่ Rate Limiting ที่ Reverse Proxy และทำ SSL Termination ที่หน้าด่าน"
      },
      {
        id: "crash-spof",
        code: "SPOF_BLACKOUT",
        title: "Reverse Proxy ตัวเดียวดับ ล่มทั้งมหาลัย",
        stageRef: "ด่าน 6",
        severity: "critical",
        symptom: "แม้ web-1, web-2, web-3 จะเขียวปกติ 100% แต่ทันทีที่ Proxy-1 ดับ เว็บมหาลัยเข้าไม่ได้ 0% Uptime ทันที",
        cause: "ระบบมี Reverse Proxy เพียงเครื่องเดียวเป็น Single Point of Failure (SPOF) ไม่มีโหนดสำรองและ Virtual IP",
        prevention: "วาง Reverse Proxy แบบ Active-Passive หรือ Active-Active ด้วย Keepalived VIP และซ้อมทดสอบ Failover จริง"
      }
    ],

    preTest: [
      {
        id: "pre-1",
        question: "เมื่อผู้ใช้พิมพ์ rank0tech.ac.th ในเบราว์เซอร์ ระบบใดทำหน้าที่แปลงชื่อโดเมนเป็นเลข IP Address ก่อนส่งคำขอออกไป",
        choices: [
          "Proxy Cache Server",
          "DNS (Domain Name System)",
          "Load Balancer",
          "Firewall Gateway"
        ],
        correctIndex: 1,
        explanation: "DNS ทำหน้าที่เป็นสมุดโทรศัพท์ของอินเทอร์เน็ต แปลงชื่อโดเมน rank0tech.ac.th เป็นเลขไอพีเพื่อให้เครื่องต้นทางเชื่อมต่อไปยังเซิร์ฟเวอร์ได้ถูกเครื่อง",
        singleAttempt: true,
        shuffleChoices: true
      },
      {
        id: "pre-2",
        question: "หากหน้าแรกของเว็บยังเข้าได้ปกติ แต่พอกดเข้าหน้า /register แล้วได้รหัส 502 Bad Gateway สาเหตุที่ตรงที่สุดคือข้อใด",
        choices: [
          "ไม่มีไฟล์ภาพในเครื่องผู้ใช้",
          "โดเมนของมหาลัยหมดอายุ",
          "Proxy ติดต่อบริการหลังบ้านของ /register ไม่ได้ หรือส่งไปพอร์ตที่ปิดอยู่",
          "รหัสผ่านอินเทอร์เน็ตหอพักหมดอายุ"
        ],
        correctIndex: 2,
        explanation: "502 Bad Gateway แปลว่าประตูหน้าบ้าน (Proxy) ยังทำงานอยู่ แต่ไม่สามารถรับคำตอบที่ถูกต้องจากเซิร์ฟเวอร์หลังบ้าน (Upstream) ได้",
        singleAttempt: true,
        shuffleChoices: true
      },
      {
        id: "pre-3",
        question: "สถาปัตยกรรมใดช่วยบัง IP จริงของเซิร์ฟเวอร์มหาลัยและกระจายทราฟฟิกให้ผู้ใช้งานหลายคน",
        choices: [
          "Reverse Proxy อยู่หน้ากลุ่มเซิร์ฟเวอร์",
          "Forward Proxy ติดตั้งเฉพาะในเบราว์เซอร์",
          "ปิดพอร์ต 80 และ 443 บนทุกเครื่อง",
          "แจกเลขไอพี 10.0.1.11 ให้ทุกคนเข้าตรง"
        ],
        correctIndex: 0,
        explanation: "Reverse Proxy ทำหน้าที่รับคำขอจากภายนอกแทนเซิร์ฟเวอร์จริง ช่วยซ่อนไอพีภายใน จัดเส้นทาง แคช และกระจายโหลดได้",
        singleAttempt: true,
        shuffleChoices: true
      },
      {
        id: "pre-4",
        question: "ถ้ามีเครื่อง web-1, web-2, web-3 อยู่ 3 เครื่อง แต่มี Reverse Proxy เพียงเครื่องเดียว เมื่อ Proxy นั้นดับ เว็บจะเป็นอย่างไร",
        choices: [
          "ลดความเร็วลง 33% แต่ยังเข้าได้ปกติ",
          "เบราว์เซอร์จะเดา IP ของ web-1 ได้เองอัตโนมัติ",
          "เปิดได้เฉพาะหน้า /library",
          "เว็บล่มทั้งหมด 100% เพราะเกิด Single Point of Failure"
        ],
        correctIndex: 3,
        explanation: "ต่อให้หลังบ้านมีหลายเครื่อง แต่หากประตูทางเข้าหลักมีเพียงตัวเดียว จุดนั้นจะกลายเป็น Single Point of Failure (SPOF) ทันที",
        singleAttempt: true,
        shuffleChoices: true
      }
    ],

    postTest: [
      {
        id: "post-1",
        question: "ทำไมในด่านที่ 4 เมื่อเปิด Rate Limiting โดยยังไม่ส่งต่อ Header X-Forwarded-For ถึงทำให้ผู้ใช้ทั้งหมดโดน 429 พร้อมกัน",
        choices: [
          "DNS ชี้ไป 203.0.113.99",
          "หลังบ้านเห็นไอพีของ Reverse Proxy เป็นคนยิงคนเดียว จึงแบนไอพี Proxy",
          "Nginx ปิดพอร์ต 443 อัตโนมัติ",
          "Health Check ตัด web-2 ออกจากระบบ"
        ],
        correctIndex: 1,
        explanation: "เมื่อ Proxy ไม่ส่ง X-Forwarded-For ไปด้วย หลังบ้านจะมองเห็น Remote IP เป็นของ Proxy เครื่องเดียว พอคำขอรวมเกินขีดจำกัดจึงสั่งแบนทั้งระบบ",
        singleAttempt: true,
        shuffleChoices: true
      },
      {
        id: "post-2",
        question: "ข้อใดจับคู่รหัส HTTP กับอาการระบบล่มได้ถูกต้องที่สุด",
        choices: [
          "404 = ไฟดับทั้งศูนย์ข้อมูล",
          "200 = บอทถูกบล็อกเรียบร้อย",
          "502 = Proxy คุยกับ Upstream ไม่สำเร็จ / 503 = เซิร์ฟเวอร์รับโหลดไม่ไหว",
          "429 = พอร์ต DNS ปิดทำงาน"
        ],
        correctIndex: 2,
        explanation: "502 Bad Gateway เกิดเมื่อ Proxy ติดต่อหลังบ้านไม่ได้ ส่วน 503 Service Unavailable เกิดเมื่อหลังบ้านรับทราฟฟิกเกินกำลัง",
        singleAttempt: true,
        shuffleChoices: true
      },
      {
        id: "post-3",
        question: "เมื่อเจอเหตุการณ์บอทยิงถล่มหน้าประกาศข่าวซ้ำๆ ที่ 12 req/s การจับคู่กลไกใดที่ Proxy ช่วยปกป้องหลังบ้านได้ตรงจุดที่สุด",
        choices: [
          "เปิดให้เข้าถึง 10.0.1.21:8080 โดยตรง",
          "Caching เก็บคำตอบหน้ายอดนิยม + Rate Limiting จำกัดคำขอต่อไอพี",
          "ลบ DNS Record ของ Proxy-2 ออก",
          "เปลี่ยน Load Balancing กลับเป็น Single Backend"
        ],
        correctIndex: 1,
        explanation: "Caching ลดภาระการประมวลผลซ้ำที่หลังบ้าน ส่วน Rate Limiting คัดกรองและตัดคำขอจากบอทที่ส่งถี่ผิดปกติที่หน้าด่าน",
        singleAttempt: true,
        shuffleChoices: true
      },
      {
        id: "post-4",
        question: "เหตุใดการใช้ Keepalived Virtual IP (VIP) ร่วมกับ Proxy-1 และ Proxy-2 จึงแก้ปัญหาเว็บล่มโดยไม่ต้องรอแก้ DNS",
        choices: [
          "เพราะ VIP (203.0.113.10) สามารถย้ายมาผูกกับ Proxy-2 ได้ทันทีเมื่อ Proxy-1 ดับ",
          "เพราะ VIP เปลี่ยน HTTP เป็น FTP อัตโนมัติ",
          "เพราะ Keepalived เพิ่มแรมให้เครื่อง web-1 ได้",
          "เพราะ VIP ปิดการใช้ Reverse Proxy ทั้งหมด"
        ],
        correctIndex: 0,
        explanation: "DNS ยังชี้มาที่ VIP เดิม (203.0.113.10) ตลอดเวลา เมื่อ Proxy-1 ล่ม VIP จะสลับไปที่ Proxy-2 ภายในเสี้ยววินาที จึงไม่ต้องรอ DNS Cache หมดอายุ",
        singleAttempt: true,
        shuffleChoices: true
      }
    ],

    capstone: [
      {
        id: "cap-1",
        prompt: "ส่วนที่ 1: เมื่อผู้ใช้เปิด https://reg.rank0tech.ac.th ต้องใช้กลไกใดจากหน้าด่านถึงหลังบ้านจึงจะไม่เปิดช่องโหว่ให้ล่มง่าย",
        options: [
          "ปล่อยให้ DNS ชี้ตรงเข้าพอร์ต 5000 ของเครื่อง register-svc โดยไม่ผ่าน Proxy",
          "ให้ DNS ชี้มายัง Virtual IP ของ Reverse Proxy คู่ แล้วใช้ Routing + Rate Limiting + Load Balancing ส่งต่อเข้าคลัสเตอร์ภายใน",
          "ใช้ Forward Proxy บนเครื่องผู้ใช้ทำ Load Balancing แทนเซิร์ฟเวอร์"
        ],
        correctIndex: 1,
        explanation: "DNS ชี้มาที่ VIP ของ Reverse Proxy คู่ช่วยซ่อนพอร์ตหลังบ้าน ป้องกัน SPOF และคัดกรองทราฟฟิกก่อนกระจายโหลดเข้าคลัสเตอร์ภายใน"
      },
      {
        id: "cap-2",
        prompt: "ส่วนที่ 2: หากเกิดเหตุเว็บช้าผิดปกติช่วงเปิดเทอมในระบบจริง ลำดับการไล่หาต้นตอ (Root Cause) แบบเป็นระบบควรเริ่มอย่างไร",
        options: [
          "สั่งรีสตาร์ทเครื่อง web-1..3 ทุกเครื่องพร้อมกันทันทีโดยไม่ดูสถานะ",
          "ตรวจ DNS Resolution -> สถานะ VIP/Reverse Proxy และ Error Code (502/503/429) -> ดู Log/XFF และโหลดของบริการหลังบ้านทีละชั้น",
          "ลบ Cache และปิด Rate Limiting ออกให้หมดเพื่อให้ทุกคนเข้าพร้อมกัน"
        ],
        correctIndex: 1,
        explanation: "การไล่ตรวจทีละชั้นตั้งแต่ DNS, VIP/Proxy, รหัส Error และ Log/XFF ช่วยระบุต้นตอได้ตรงจุดโดยไม่ทำให้ระบบล่มซ้ำจากการรีสตาร์ทพร้อมกัน"
      }
    ],

    feedbackSurvey: [
      {
        id: "fb-1",
        label: "หลังเล่นจบ คุณเข้าใจเรื่อง DNS, Reverse Proxy, Load Balancing และ SPOF มากน้อยแค่ไหน"
      },
      {
        id: "fb-2",
        label: "การได้ลองทำให้เว็บพังก่อนแล้วค่อยซ่อม ช่วยให้จำอาการ Error ได้ดีขึ้นแค่ไหน"
      },
      {
        id: "fb-3",
        label: "ความสนุกและความลื่นไหลของการคุมเทอร์มินัล แผนผัง และเว็บจำลองเป็นอย่างไร"
      }
    ],

    stages: [
      {
        id: "stage-0",
        order: 0,
        zoneTag: "Zone 00",
        zoneTitle: "ห้องฝึกก่อนเข้าเวร",
        crashIds: [],
        badge: "ด่าน 0 · ฝึกก่อนเริ่ม",
        title: "เปิดเว็บมหาลัยครั้งแรก",
        subtitle: "ดูว่าตอนเปิดเว็บ เบื้องหลังเกิดอะไรขึ้น แล้วลองพิมพ์คำสั่งแรกของคุณ",
        metaphor: "เปิดเว็บก็เหมือนไปหาเพื่อนที่บ้าน ชื่อเว็บคือชื่อเพื่อน DNS คือสมุดโทรศัพท์ที่บอกบ้านเลขที่ IP คือบ้านเลขที่ และเซิร์ฟเวอร์คือบ้านที่เราไปเคาะประตูขอของ",
        skippable: true,
        interactionType: "terminal",
        discoveries: [
          {
            triggerObjId: "obj-0-watch",
            title: "เปิดเว็บ 1 ครั้ง มีการเดินทาง 2 ช่วง",
            insight: "ช่วงแรกไปถาม DNS ว่าเว็บอยู่ที่ IP ไหน ช่วงที่สองถึงไปขอหน้าเว็บจากเซิร์ฟเวอร์ที่ IP นั้น"
          },
          {
            triggerObjId: "obj-0-curl",
            title: "curl คือการเปิดเว็บผ่านตัวหนังสือ",
            insight: "curl ทำแบบเดียวกับเบราว์เซอร์ คือขอหน้าเว็บจากเซิร์ฟเวอร์ ได้ 200 OK แปลว่าขอสำเร็จ"
          },
          {
            triggerObjId: "obj-0-nslookup",
            title: "nslookup คือการเปิดสมุดโทรศัพท์",
            insight: "nslookup ถาม DNS ตรง ๆ ว่าชื่อเว็บนี้อยู่ IP อะไร ตอนนี้ rank0tech.ac.th อยู่ที่ 203.0.113.10"
          }
        ],
        objectives: [
          { id: "obj-0-watch", subPageId: "intro", label: "กดปุ่ม 'ดูการเดินทางของคำขอ' แล้วดูจุดที่วิ่งบนแผนผัง", act: "learn" },
          { id: "obj-0-curl", subPageId: "terminal", label: "ขอหน้าเว็บด้วยคำสั่ง curl http://rank0tech.ac.th", act: "learn" },
          { id: "obj-0-nslookup", subPageId: "terminal", label: "ถาม DNS ว่าเว็บอยู่ IP อะไร ด้วยคำสั่ง nslookup rank0tech.ac.th", act: "learn" }
        ],
        subPages: [
          {
            id: "intro",
            label: "1. เปิดเว็บทำงานยังไง",
            kind: "stage-0-intro",
            showHint: true,
            hints: [
              "กดปุ่มสีฟ้า 'ดูการเดินทางของคำขอ' ในกล่องด้านล่างคำอธิบาย แล้วดูจุดที่วิ่งบนแผนผัง"
            ],
            lead: "ก่อนจะเริ่มทำให้ระบบพัง มาดูกันก่อนว่าตอนระบบปกติ การเปิดเว็บ 1 ครั้งมีอะไรเกิดขึ้นบ้าง ด่านนี้ไม่มีอะไรพัง ลองได้สบาย ๆ"
          },
          {
            id: "terminal",
            label: "2. ลองพิมพ์คำสั่งแรก",
            kind: "stage-0-terminal",
            showHint: true,
            hints: [
              "ไม่ต้องพิมพ์เองก็ได้ กดบล็อก curl แล้วกดบล็อก http://rank0tech.ac.th จากนั้นกดปุ่ม 'รัน'",
              "ข้อต่อไปทำแบบเดียวกัน กดบล็อก nslookup แล้วกดบล็อก rank0tech.ac.th จากนั้นกด 'รัน'",
              "เฉลย: พิมพ์ curl http://rank0tech.ac.th กด Enter แล้วพิมพ์ nslookup rank0tech.ac.th กด Enter"
            ],
            lead: "เทอร์มินัลคือช่องสำหรับพิมพ์คำสั่งสั่งงานคอมพิวเตอร์ ในเกมนี้คุณจะใช้มันทุกด่าน ลองพิมพ์ 2 คำสั่งนี้ทีละอัน (หรือกดบล็อกคำสั่งให้ประกอบให้ก็ได้) แล้วกด 'รัน'"
          },
          {
            id: "reflect",
            label: "3. สรุปสิ่งที่ได้",
            kind: "reflect",
            showHint: false,
            hints: [],
            lead: "คุณพร้อมเข้าเวรแล้ว นี่คือ 3 อย่างที่จะได้ใช้ตลอดเกม",
            cards: [
              {
                title: "IP = บ้านเลขที่ของเครื่อง",
                body: "คอมพิวเตอร์ทุกเครื่องบนเครือข่ายมีเลข IP เช่น 203.0.113.10 คอมพิวเตอร์คุยกันด้วยตัวเลข ไม่ได้คุยกันด้วยชื่อ"
              },
              {
                title: "DNS = สมุดโทรศัพท์",
                body: "คนจำชื่อเว็บได้ง่ายกว่าตัวเลข DNS จึงคอยแปลงชื่อ rank0tech.ac.th ให้เป็น IP ก่อนทุกครั้งที่เปิดเว็บ"
              },
              {
                title: "เซิร์ฟเวอร์ = เครื่องที่ส่งหน้าเว็บให้เรา",
                body: "เมื่อรู้ IP แล้ว เบราว์เซอร์จะไปขอหน้าเว็บจากเซิร์ฟเวอร์ ถ้าได้ 200 OK แปลว่าสำเร็จ ด่านต่อไปเราจะดูว่าถ้าสมุดโทรศัพท์จดเลขผิดจะเกิดอะไรขึ้น"
              }
            ]
          },
          {
            id: "quiz",
            label: "4. เช็กความเข้าใจ",
            kind: "quiz",
            showHint: false,
            hints: []
          }
        ],
        quiz: {
          questions: [
            {
              id: "q-0-1",
              question: "DNS ทำหน้าที่อะไรเมื่อเราเปิดเว็บ",
              choices: [
                "แปลงชื่อเว็บให้เป็นเลข IP",
                "เก็บรูปภาพและวิดีโอของเว็บ",
                "ทำให้อินเทอร์เน็ตเร็วขึ้น",
                "ตั้งรหัสผ่านให้เว็บไซต์"
              ],
              correctIndex: 0,
              explanation: "DNS เหมือนสมุดโทรศัพท์ เปลี่ยนชื่อที่คนจำง่าย (rank0tech.ac.th) ให้เป็นตัวเลขที่คอมพิวเตอร์ใช้ (203.0.113.10)",
              singleAttempt: true,
              shuffleChoices: true
            },
            {
              id: "q-0-2",
              question: "ถ้าพิมพ์ curl แล้วได้ผลลัพธ์ 200 OK แปลว่าอะไร",
              choices: [
                "เว็บพังไปแล้ว",
                "ขอหน้าเว็บสำเร็จ เซิร์ฟเวอร์ส่งหน้าเว็บกลับมาแล้ว",
                "มีคนเข้าเว็บอยู่ 200 คน",
                "ต้องรออีก 200 วินาที"
              ],
              correctIndex: 1,
              explanation: "200 OK คือรหัสที่เซิร์ฟเวอร์ตอบกลับมาว่าทำตามคำขอสำเร็จ เป็นอาการของเว็บที่ปกติดี",
              singleAttempt: true,
              shuffleChoices: true
            }
          ]
        }
      },

      {
        id: "stage-1",
        order: 1,
        zoneTag: "Zone 01",
        zoneTitle: "ด่านหน้า DNS Zone",
        crashIds: ["crash-dns"],
        badge: "ด่าน 1 · DNS & IP",
        title: "ชี้เป้าผิด เว็บก็หายทั้งมหาลัย",
        subtitle: "ลงมือพัง DNS ก่อนแล้วสืบหา IP จริงเพื่อกู้ระบบด้วยมือตัวเอง",
        metaphor: "DNS เปรียบเสมือนสมุดโทรศัพท์ของอินเทอร์เน็ต ถ้าในสมุดจดเบอร์ของมหาลัยผิด ทุกคนที่โทรหาก็ติดต่อไม่ได้ ทั้งที่มหาลัยยังเปิดอยู่ตามปกติ",
        skippable: true,
        interactionType: "terminal",
        discoveries: [
          {
            triggerObjId: "obj-1-crash",
            title: "DNS ชี้ผิด เว็บก็ดับแม้เครื่องจริงยังเปิด",
            insight: "เซิร์ฟเวอร์จริง (203.0.113.10) ยังเปิดอยู่ แต่เมื่อ DNS ตอบ 203.0.113.99 เบราว์เซอร์ก็วิ่งไปหาเครื่องที่ไม่มีอยู่ รอจนหมดเวลา (Timeout)"
          },
          {
            triggerObjId: "obj-1-nslookup",
            title: "เช็ก IP จาก DNS ก่อนลงมือแก้",
            insight: "คำสั่ง nslookup ที่ฝึกในด่าน 0 ช่วยเช็กได้ทันทีว่าตอนนี้ DNS ตอบ rank0tech.ac.th เป็น IP อะไร จึงรู้ว่าต้องแก้ตรงไหน"
          },
          {
            triggerObjId: "obj-1-fix",
            title: "แก้ A-Record กลับแล้วเว็บตอบ 200 OK",
            insight: "เมื่อแก้ DNS กลับเป็น 203.0.113.10 แล้วทดสอบด้วย curl ผู้ใช้ก็เข้าถึงเซิร์ฟเวอร์จริงได้ตามปกติ"
          }
        ],
        objectives: [
          { id: "obj-1-crash", subPageId: "sabotage", label: "แก้ DNS ให้ชี้ผิดไป 203.0.113.99 แล้วลองเปิดเว็บด้วย curl", act: "sabotage" },
          { id: "obj-1-nslookup", subPageId: "repair", label: "เช็กว่า DNS ตอบ IP อะไร ด้วยคำสั่ง nslookup rank0tech.ac.th", act: "repair" },
          { id: "obj-1-fix", subPageId: "repair", label: "กู้ DNS กลับเป็น 203.0.113.10 แล้วทดสอบด้วย curl", act: "repair" }
        ],
        subPages: [
          {
            id: "sabotage",
            label: "1. ลองทำให้พัง (DNS)",
            kind: "stage-1-sabotage",
            showHint: true,
            inquiryPrompt: "ลองชี้ DNS ไปเครื่องร้าง 203.0.113.99 แล้วดูผลบนแผนผังกับมินิเบราว์เซอร์",
            hints: [
              "ข้อมูลใน DNS ที่บอกว่าชื่อเว็บอยู่ IP ไหน เรียกว่า A-Record ในเกมนี้แก้ได้ด้วยคำสั่ง dns ตามด้วย IP",
              "หลังแก้ DNS แล้ว ดูกล่อง DNS บนแผนผัง จะเห็นว่าลูกศรวิ่งไปหาเครื่องร้างแทน",
              "เฉลย: พิมพ์ dns 203.0.113.99 กด Enter แล้วพิมพ์ curl http://rank0tech.ac.th กด Enter"
            ],
            lead: "สวมบทเจ้าหน้าที่ที่แก้สมุดโทรศัพท์ (DNS) พลาด: พิมพ์ dns 203.0.113.99 เพื่อให้ชื่อเว็บชี้ไปเครื่องร้างที่ไม่มีอยู่จริง แล้วพิมพ์ curl http://rank0tech.ac.th ดูว่าเปิดเว็บได้ไหม"
          },
          {
            id: "repair",
            label: "2. สืบและกู้ DNS",
            kind: "stage-1-repair",
            showHint: true,
            inquiryPrompt: "รัน nslookup ดูว่าตอนนี้โดเมนชี้ไปไอพีไหน แล้วเทียบผลก่อนและหลังแก้ DNS",
            hints: [
              "เริ่มจากสืบก่อน: ใช้ nslookup แบบที่ฝึกในด่าน 0 ดูว่าตอนนี้ DNS ตอบ IP อะไร",
              "เซิร์ฟเวอร์จริงของมหาลัยอยู่ที่ 203.0.113.10 ส่วน 203.0.113.99 คือเครื่องร้าง",
              "เฉลย: พิมพ์ nslookup rank0tech.ac.th แล้ว dns 203.0.113.10 แล้ว curl http://rank0tech.ac.th"
            ],
            lead: "ตอนนี้เว็บยังล่มอยู่ ทำ 3 ขั้น: (1) nslookup rank0tech.ac.th ดูว่า DNS ตอบ IP ผิดจริงไหม (2) dns 203.0.113.10 แก้กลับเป็นเซิร์ฟเวอร์จริง (3) curl http://rank0tech.ac.th ยืนยันว่าเว็บกลับมาแล้ว"
          },
          {
            id: "reflect",
            label: "3. สรุปจากสิ่งที่ลอง",
            kind: "reflect",
            showHint: false,
            hints: [],
            lead: "สรุปสิ่งที่คุณค้นพบจากการลงมือพังและกู้ DNS ด้วยตัวเอง",
            cards: [
              {
                title: "บทบาทของ DNS",
                body: "เมื่อผู้ใช้พิมพ์ rank0tech.ac.th เครื่องจะถาม DNS ก่อนเสมอว่าต้องไปที่ IP ไหน ถ้า DNS ตอบผิด ทุกขั้นหลังจากนั้นก็ผิดตาม"
              },
              {
                title: "ทำไมแก้ DNS ผิดถึงพังทั้งเว็บ",
                body: "หากผู้ดูแลแก้ A-Record ผิดไปชี้เครื่องร้าง 203.0.113.99 ซึ่งไม่มีเครื่องอยู่ เบราว์เซอร์จะรอจนหมดเวลา (Timeout) ทั้งที่เครื่องจริง 203.0.113.10 ยังทำงานปกติ 100%"
              }
            ]
          },
          {
            id: "quiz",
            label: "4. ทดสอบความเข้าใจ",
            kind: "quiz",
            showHint: false,
            hints: []
          }
        ],
        quiz: {
          questions: [
            {
              id: "q-1-1",
              question: "หากเซิร์ฟเวอร์ 203.0.113.10 เปิดทำงานปกติทุกอย่าง แต่ A-Record ของ rank0tech.ac.th ดันชี้ไป 203.0.113.99 ผู้ใช้จะเจออาการใด",
              choices: [
                "เชื่อมต่อไปยังเครื่องผิด/เครื่องร้าง ทำให้หน้าเว็บเปิดไม่ขึ้นหรือ Timeout",
                "หน้าเว็บเปลี่ยนสีอัตโนมัติเป็นธีมขาวดำ",
                "DNS จะสุ่มเลือกพอร์ต 8080 มาแก้เอง",
                "ส่งผลเฉพาะหน้า /library เท่านั้น หน้าแรกยังเข้าได้"
              ],
              correctIndex: 0,
              explanation: "เมื่อ DNS ตอบไอพีผิดตั้งแต่ด่านแรก เบราว์เซอร์จะส่งแพ็กเก็ตไปผิดเครื่อง ทำให้ติดต่อบริการจริงไม่ได้เลย",
              singleAttempt: true,
              shuffleChoices: true
            },
            {
              id: "q-1-2",
              question: "คำสั่งใดเหมาะกับการตรวจสอบว่าชื่อโดเมน rank0tech.ac.th ถูกแปลงเป็นไอพีใดอยู่",
              choices: [
                "curl http://rank0tech.ac.th",
                "dns 203.0.113.99",
                "nslookup rank0tech.ac.th",
                "ปิดแล้วเปิดเบราว์เซอร์ใหม่"
              ],
              correctIndex: 2,
              explanation: "nslookup ถาม DNS ตรง ๆ ว่าชื่อเว็บนี้ถูกแปลงเป็น IP อะไร ส่วน curl ใช้ขอหน้าเว็บ และ dns ในเกมใช้แก้ค่า DNS ไม่ได้ใช้ตรวจ",
              singleAttempt: true,
              shuffleChoices: true
            }
          ]
        }
      },

      {
        id: "stage-2",
        order: 2,
        zoneTag: "Zone 02",
        zoneTitle: "พอร์ตและรหัส HTTP",
        crashIds: ["crash-http"],
        badge: "ด่าน 2 · HTTP & Ports",
        title: "ยิงผิดพอร์ต ชนกำแพง 404 และ 502",
        subtitle: "ทดลองดับบริการหลังบ้านและยิงพาธผิด เพื่อแยกรหัส 200, 404 และ 502 จากประสบการณ์จริง",
        metaphor: "หากให้เว็บไซต์เป็นตึกแห่งหนึ่ง ห้องต่าง ๆ ก็เปรียบเสมือน Port หากโทรผิดห้องจะเจอ 404 แต่ถ้าห้องนั้นไม่มีคนอยู่รับสายจะเจอ 502",
        skippable: true,
        interactionType: "terminal",
        discoveries: [
          {
            triggerObjId: "obj-2-502",
            title: "อาการ 502 Bad Gateway จากบริการดับ",
            insight: "หน้า /old-service ส่งต่อไปที่ 10.0.1.99:9999 ที่ปิดอยู่ Proxy จึงตอบ 502 เพราะคุยกับหลังบ้านไม่ได้"
          },
          {
            triggerObjId: "obj-2-404",
            title: "อาการ 404 Not Found ต่างจาก 502",
            insight: "เมื่อเรียก /secret-page เซิร์ฟเวอร์ main-web:3000 ยังออนไลน์อยู่ แต่ตอบ 404 เพราะไม่พบหน้านั้น"
          },
          {
            triggerObjId: "obj-2-200",
            title: "200 OK เมื่อ Port และ Path ตรงกัน",
            insight: "เปิด main-web:3000 กลับมาและเรียกหน้าหลัก เว็บมหาลัยจึงกลับมาตอบ 200 OK ปกติ"
          }
        ],
        objectives: [
          { id: "obj-2-crash", subPageId: "sabotage", label: "ปิดบริการหลังบ้านหรือยิงคำขอใส่ /old-service เพื่อเก็บบันทึกเว็บล่ม", act: "sabotage" },
          { id: "obj-2-502", subPageId: "sabotage", label: "สังเกตอาการ 502 Bad Gateway บน /old-service", act: "sabotage" },
          { id: "obj-2-404", subPageId: "repair", label: "ทดสอบเส้นทางที่ไม่มีอยู่จริง (/secret-page) ให้ได้ 404 Not Found", act: "repair" },
          { id: "obj-2-200", subPageId: "repair", label: "กู้บริการหลักและยิงทดสอบหน้าหลักให้ได้ 200 OK", act: "repair" }
        ],
        subPages: [
          {
            id: "sabotage",
            label: "1. ดับพอร์ต & ชน 502",
            kind: "stage-2-sabotage",
            showHint: true,
            inquiryPrompt: "ลองปิด main-web (:3000) หรือยิง /old-service ดูรหัสตอบกลับที่หน้าจอมินิเบราว์เซอร์",
            hints: [
              "แนวคิด: ลองปิดบริการหลักหรือยิงคำขอไปยัง /old-service ที่ผูกไว้กับพอร์ตปิดตาย 9999",
              "จุดสังเกต: ดูแถบ Port ในแผนผังและรหัสสถานะสีแดงบนมินิเบราว์เซอร์",
              "เฉลย: พิมพ์ `curl http://rank0tech.ac.th/old-service` หรือกดปิด Main Web แล้วพิมพ์ `curl http://rank0tech.ac.th`"
            ],
            lead: "ลองทำให้พอร์ตหลังบ้านเงียบหายไป แล้วสังเกตความแตกต่างระหว่างบริการที่ดับ (502) บนแผนผัง"
          },
          {
            id: "repair",
            label: "2. แยก 200 กับ 404",
            kind: "stage-2-repair",
            showHint: true,
            inquiryPrompt: "เปิดพอร์ตหลักกลับมาแล้วลองยิง /secret-page เทียบกับหน้าแรก ดูว่ารหัส HTTP ต่างกันอย่างไร",
            hints: [
              "แนวคิด: เปิดพอร์ตหลักกลับมาให้ตอบ 200 OK แล้วลองเรียกพาธที่ไม่มีตัวตน (/secret-page) เพื่อเทียบกับ 502",
              "จุดสังเกต: ถ้า Main Web ถูกปิดไว้ ให้กดเปิดบริการก่อนยิงหน้าหลัก",
              "เฉลย: พิมพ์ `curl http://rank0tech.ac.th/secret-page` (404) และเปิด Main Web แล้วพิมพ์ `curl http://rank0tech.ac.th` (200)"
            ],
            lead: "เปิด main-web (:3000) กลับมา แล้วลองทดสอบทั้งหน้าปกติ (200) และพาธที่ไม่มีจริง (404)"
          },
          {
            id: "reflect",
            label: "3. สรุปจากสิ่งที่ลอง",
            kind: "reflect",
            showHint: false,
            hints: [],
            lead: "สรุปรูปแบบรหัส HTTP และบทบาทของพอร์ตจากผลทดสอบที่คุณเพิ่งเห็น",
            cards: [
              {
                title: "เลข Port แยกบริการในเครื่องเดียว",
                body: "พอร์ต 80/443 ใช้รับทราฟฟิกหน้าเว็บหลัก ส่วนหลังบ้านอาจรันอยู่ที่พอร์ต 3000, 4000, 5000 แยกตามระบบ"
              },
              {
                title: "404 vs 502 ต่างกันอย่างไร",
                body: "404 Not Found คือระบบทำงานปกติแต่ไม่มีไฟล์/พาธนั้น ส่วน 502 Bad Gateway คือ Proxy ส่งต่อไปพอร์ตหลังบ้านแล้วไม่ได้คำตอบเพราะบริการดับ"
              }
            ]
          },
          {
            id: "quiz",
            label: "4. ทดสอบความเข้าใจ",
            kind: "quiz",
            showHint: false,
            hints: []
          }
        ],
        quiz: {
          questions: [
            {
              id: "q-2-1",
              question: "รหัสสถานะ 502 Bad Gateway บอกเหตุการณ์ใด",
              choices: [
                "เบราว์เซอร์ของผู้ใช้พิมพ์ URL ผิดเอง",
                "รหัสผ่านของผู้ใช้หมดอายุ",
                "Reverse Proxy ติดต่อบริการหลังบ้านไม่ได้ เพราะหลังบ้านดับหรือชี้ผิดพอร์ต",
                "DNS Cache ในเครื่องเต็ม"
              ],
              correctIndex: 2,
              explanation: "502 เกิดระหว่างตัวกลาง (Proxy/Gateway) กับ Upstream Backend ที่ไม่ตอบสนองหรือตอบกลับไม่สมบูรณ์",
              singleAttempt: true,
              shuffleChoices: true
            },
            {
              id: "q-2-2",
              question: "หากผู้ใช้พิมพ์ URL เป็น rank0tech.ac.th/secret-page ที่ไม่มีไฟล์อยู่บนเว็บที่ยังเปิดปกติ จะได้สถานะใด",
              choices: [
                "200 OK",
                "404 Not Found",
                "503 Service Unavailable",
                "429 Too Many Requests"
              ],
              correctIndex: 1,
              explanation: "เว็บเซิร์ฟเวอร์ยังตอบสนองอยู่จึงแจ้ง 404 Not Found แปลว่าไม่พบทรัพยากรที่ระบุ",
              singleAttempt: true,
              shuffleChoices: true
            }
          ]
        }
      },

      {
        id: "stage-3",
        order: 3,
        zoneTag: "Zone 03",
        zoneTitle: "ด่านวาง Forward vs Reverse Proxy",
        crashIds: ["crash-exposed"],
        badge: "ด่าน 3 · Proxy Placement",
        title: "เปิดหลังบ้านตรง โดนบอทยิงร่วงทันที",
        subtitle: "ทดลองยิงหลังบ้านที่เปิดโล่งก่อน แล้ววาง Forward กับ Reverse Proxy ให้ถูกฝั่งด้วยตัวเอง",
        metaphor: "Forward Proxy จึงเหมือนกับเลขาส่วนตัวของผู้ใช้ ส่วน Reverse Proxy นั้นเหมือนพนักงานประชาสัมพันธ์หน้าตึกที่คอยอยู่รับหน้าและบังห้องทำงานหลังบ้าน",
        skippable: false,
        interactionType: "proxy-placement",
        discoveries: [
          {
            triggerObjId: "obj-3-client",
            title: "Forward Proxy ยืนปกป้องฝั่งผู้ใช้",
            insight: "วาง Forward Proxy หน้าเครื่องผู้ใช้เพื่อคุมและซ่อนไอพีขาออกของฝั่ง Client"
          },
          {
            triggerObjId: "obj-3-server",
            title: "Reverse Proxy บังพอร์ต 10.0.1.11:3000",
            insight: "กรอบป้องกันสีเขียวปรากฏขึ้นทันที บอทภายนอกจึงยิงตรงเข้า IP จริงหลังบ้านไม่ได้อีก"
          },
          {
            triggerObjId: "obj-3-match",
            title: "แยกบทบาทระบบจริง 4 เคสได้คล่อง",
            insight: "แยกออกแล้วว่า VPN/Proxy หอพักคือ Forward ส่วนหน้าเว็บมหาลัยและ CDN คือ Reverse"
          }
        ],
        objectives: [
          { id: "obj-3-client", subPageId: "placement", label: "วาง Forward Proxy ในฝั่งผู้ใช้ (Client)", act: "repair" },
          { id: "obj-3-server", subPageId: "placement", label: "วาง Reverse Proxy กั้นหน้ากลุ่มเซิร์ฟเวอร์มหาลัย", act: "repair" },
          { id: "obj-3-match", subPageId: "matching", label: "จำแนกสถานการณ์ใช้งาน Forward กับ Reverse Proxy ให้ครบ 4 ข้อ", act: "repair" }
        ],
        subPages: [
          {
            id: "placement",
            label: "1. ยิงหลังบ้าน & วาง Proxy",
            kind: "stage-3-placement",
            showHint: true,
            inquiryPrompt: "ลองยิงตรงเข้า 10.0.1.11:3000 ตอนยังไม่วาง Reverse Proxy แล้วเทียบผลหลังวางเสร็จ",
            hints: [
              "แนวคิด: ลองทดสอบยิงตรงเข้า IP หลังบ้านตอนยังไม่วาง Reverse Proxy เพื่อดูอันตราย จากนั้นค่อยวาง Proxy ให้ถูกฝั่ง",
              "จุดสังเกต: ผู้ใช้งานคือฝั่ง Client (Forward Proxy) ส่วนเซิร์ฟเวอร์มหาลัยคือฝั่ง Server (Reverse Proxy)",
              "เฉลย: กดปุ่มยิงตรงเข้า 10.0.1.11:3000 เพื่อดูระบบล่ม จากนั้นเลือก Forward Proxy ในช่องฝั่งผู้ใช้ และ Reverse Proxy ในช่องฝั่งเซิร์ฟเวอร์"
            ],
            lead: "ตอนนี้หลังบ้าน 10.0.1.11:3000 เปิดโล่งอยู่ ลองทดสอบโจมตีตรงแล้ววาง Reverse Proxy ขึ้นมาป้องกัน"
          },
          {
            id: "matching",
            label: "2. จำแนกบทบาท 4 เคส",
            kind: "stage-3-matching",
            showHint: true,
            inquiryPrompt: "ดูว่าระบบนั้นตั้งขึ้นมาเพื่อดูแลฝั่งคนเปิดเว็บหรือฝั่งเซิร์ฟเวอร์ผู้ให้บริการ",
            hints: [
              "แนวคิด: ถามตัวเองว่า Proxy นั้นตั้งขึ้นเพื่อ 'ปกป้อง/ซ่อนตัวคนใช้งาน' หรือ 'ปกป้อง/ช่วยรับหน้าแทนเซิร์ฟเวอร์'",
              "จุดสังเกต: VPN และ Proxy ของโรงเรียนช่วยดูแลคนใช้งานขาออก ส่วนหน้าเว็บมหาลัยและ CDN อยู่หน้าฝั่งเซิร์ฟเวอร์",
              "เฉลย: VPN = Forward, หอพัก/โรงเรียน = Forward, หน้าเว็บมหาลัย = Reverse, CDN = Reverse"
            ],
            lead: "เลือกประเภท Proxy ที่ถูกต้องให้กับระบบจริงทั้ง 4 สถานการณ์ (ทำครบทุกข้อเพื่อเปิดหน้าถัดไป)",
            cards: [
              { id: "vpn", title: "VPN ส่วนตัวสำหรับซ่อน IP เครื่องตัวเองเวลาใช้ Wi-Fi สาธารณะ", expected: "forward" },
              { id: "school", title: "Proxy ประจำองค์กรหรือหอพัก เพื่อกรองเว็บอันตรายให้ผู้ใช้ขาออก", expected: "forward" },
              { id: "uni", title: "ด่านหน้าเว็บ rank0tech.ac.th สำหรับกันบอทและแจกโหลดให้หลังบ้าน", expected: "reverse" },
              { id: "cdn", title: "CDN Edge Node ที่เก็บไฟล์ภาพ/CSS ไว้ใกล้ผู้ใช้แทนเครื่องต้นทาง", expected: "reverse" }
            ]
          },
          {
            id: "reflect",
            label: "3. สรุปจากสิ่งที่ลอง",
            kind: "reflect",
            showHint: false,
            hints: [],
            lead: "เทียบตำแหน่งและความรับผิดชอบของ Proxy ทั้งสองฝั่งจากการทดลองของคุณ",
            cards: [
              {
                title: "Forward Proxy (ฝั่งผู้ใช้)",
                body: "เป็นตัวแทนของผู้ใช้ในการออกอินเทอร์เน็ต ใช้ซ่อน IP เครื่องผู้ใช้ กรองเว็บ หรือแคชข้อมูลฝั่งองค์กร/หอพัก"
              },
              {
                title: "Reverse Proxy (ฝั่งมหาลัย)",
                body: "ตั้งเป็นด่านหน้าแทนเซิร์ฟเวอร์มหาลัย (10.0.1.11) เพื่อบังไม่ให้บอทภายนอกเห็น IP และ Port จริงของหลังบ้าน"
              },
              {
                title: "วงจรคำขอ 5 ขั้น & ซอฟต์แวร์จริง",
                body: "ผู้ใช้ -> Proxy รับและตรวจกฎ -> ส่งต่อหลังบ้าน -> หลังบ้านตอบ -> Proxy ส่งกลับเสมือนเป็นต้นทาง ตัวอย่างยอดนิยม ได้แก่ Nginx, HAProxy, Traefik และ Cloudflare"
              }
            ]
          },
          {
            id: "quiz",
            label: "4. ทดสอบความเข้าใจ",
            kind: "quiz",
            showHint: false,
            hints: []
          }
        ],
        quiz: {
          questions: [
            {
              id: "q-3-1",
              question: "ความต่างหลักระหว่าง Forward Proxy กับ Reverse Proxy คือข้อใด",
              choices: [
                "Forward Proxy ใช้ได้เฉพาะกับ Wi-Fi มือถือ",
                "Forward Proxy ทำหน้าที่แทนฝั่งผู้ใช้ (Client) ส่วน Reverse Proxy ทำหน้าที่รับหน้าแทนฝั่งเซิร์ฟเวอร์ (Origin)",
                "Reverse Proxy ไม่สามารถมองเห็น URL Path ได้",
                "ทั้งสองอย่างทำหน้าที่เหมือนกัน 100%"
              ],
              correctIndex: 1,
              explanation: "จุดยืนต่างกัน: Forward อยู่หน้าผู้ใช้เพื่อคุม/ซ่อนขาออก ส่วน Reverse อยู่หน้าเซิร์ฟเวอร์เพื่อบังและดูแลทราฟฟิกขาเข้า",
              singleAttempt: true,
              shuffleChoices: true
            },
            {
              id: "q-3-2",
              question: "เหตุใดมหาลัยไม่ควรแจก IP ภายใน (เช่น 10.0.1.11:3000) ให้ผู้ใช้งานเชื่อมต่อตรง",
              choices: [
                "เพราะเบราว์เซอร์ไม่รองรับเลข IP",
                "เพราะทำให้หลังบ้านถูกยิงโจมตีตรงๆ ไม่มีตัวกรอง แคช หรือกระจายโหลดคั่นกลาง",
                "เพราะเลข 10.0.1.11 อ่านออกเสียงยาก",
                "เพราะทำให้ DNS ทำงานเร็วเกินไป"
              ],
              correctIndex: 1,
              explanation: "การเปิด Origin ตรงเสี่ยงต่อการโดนยิงพอร์ตตรง ทำ Rate Limit รวมศูนย์ไม่ได้ และสลับเครื่องเมื่อพังลำบาก",
              singleAttempt: true,
              shuffleChoices: true
            },
            {
              id: "q-3-3",
              question: "เมื่อเปรียบเทียบทิศทางทราฟฟิก ข้อใดอธิบาย Forward Proxy กับ Reverse Proxy ได้ถูกต้องที่สุด",
              choices: [
                "ทั้งสองตัวจัดการเฉพาะทราฟฟิกขาเข้าสู่ฐานข้อมูล",
                "Forward Proxy อยู่หน้า Origin เพื่อแคชรูปภาพ ส่วน Reverse Proxy อยู่ในเบราว์เซอร์เพื่อข้ามบล็อก",
                "Forward Proxy คุมทราฟฟิกขาออก (Outbound) แทนฝั่งผู้ใช้ ส่วน Reverse Proxy คุมทราฟฟิกขาเข้า (Inbound) แทนฝั่งเซิร์ฟเวอร์",
                "Reverse Proxy ใช้กับเครือข่ายภายในองค์กรเท่านั้น ห้ามเชื่อมต่อจากอินเทอร์เน็ต"
              ],
              correctIndex: 2,
              explanation: "Forward Proxy จัดการคำขอขาออกของกลุ่มผู้ใช้ (เช่น VPN หรือ Proxy องค์กร) ส่วน Reverse Proxy ยืนหน้า Origin เพื่อรับคำขอขาเข้าจากผู้ใช้ทั่วอินเทอร์เน็ต",
              singleAttempt: true,
              shuffleChoices: true
            }
          ]
        }
      },

      {
        id: "stage-4",
        order: 4,
        zoneTag: "Zone 04",
        zoneTitle: "Nginx Routing & XFF",
        crashIds: ["crash-502", "crash-xff-ban"],
        badge: "ด่าน 4 · Nginx & XFF",
        title: "ชี้เส้นทางพัง 502 + แบน Proxy ตัวเอง 429",
        subtitle: "จับอาการ 502 บน reg.rank0tech.ac.th และทดสอบกับดัก 429 Self-Ban ก่อนแก้ด้วย server_name, proxy_pass และ X-Forwarded-For",
        metaphor: "Proxy ก็เหมือนคนกลางหน้าประตูที่คอยรับซองคำขอจากทุกคนแล้วส่งต่อในชื่อตัวเอง หากไม่แปะชื่อคนส่งจริงไว้ด้วย เวลามีคนป่วนระบบหลังบ้านก็จะเผลอแบน Proxy เสียเอง",
        skippable: false,
        interactionType: "nginx-config",
        discoveries: [
          {
            triggerObjId: "obj-4-crash",
            title: "ท่อชี้ผิดพอร์ต = 502 เฉพาะซับโดเมน",
            insight: "แม้หน้าหลัก rank0tech.ac.th จะเข้าได้ปกติ แต่เมื่อ reg.rank0tech.ac.th ชี้ไป offline-node:9999 ระบบลงทะเบียนจะพ่น 502 ทันที"
          },
          {
            triggerObjId: "obj-4-config",
            title: "Proxy เดียวแยกจ่ายหลายซับโดเมนด้วย server_name",
            insight: "Reverse Proxy 1 เครื่องสามารถใช้ server_name แยก library.rank0tech.ac.th ไปพอร์ต 4000 และ reg.rank0tech.ac.th ไปพอร์ต 5000 ได้ครบ 200 OK"
          },
          {
            triggerObjId: "obj-4-xff",
            title: "Header X-Forwarded-For ป้องกันแบนตัวเอง",
            insight: "ถ้า Proxy ไม่ส่งไอพีจริงของผู้ใช้ต่อ ระบบ Rate Limit จะเห็นทุกคำขอเป็น 10.0.1.2 แล้วสั่งแบน Proxy ยกมหาลัย"
          }
        ],
        objectives: [
          { id: "obj-4-crash", subPageId: "nginx", label: "ทดสอบซับโดเมนที่ชี้ผิดจน reg.rank0tech.ac.th พ่น 502 Bad Gateway", act: "sabotage" },
          { id: "obj-4-config", subPageId: "nginx", label: "แก้บล็อก library.rank0tech.ac.th -> library-svc:4000 และ reg.rank0tech.ac.th -> register-svc:5000 จนได้ 200 OK", act: "repair" },
          { id: "obj-4-xff", subPageId: "xff", label: "ทดลองเปิด Rate Limit จน Proxy โดนแบน 429 แล้วเปิด X-Forwarded-For เพื่อปลดแบน", act: "repair" }
        ],
        subPages: [
          {
            id: "nginx",
            label: "1. แก้ Nginx (502 -> 200)",
            kind: "stage-4-nginx",
            showHint: true,
            inquiryPrompt: "กด Reload ค่าเริ่มต้นเพื่อดูอาการ 502 ก่อน แล้วค่อยจับคู่ server_name library.rank0tech.ac.th กับ reg.rank0tech.ac.th ให้ตรงพอร์ต",
            hints: [
              "แนวคิด: กด Reload & ทดสอบดูอาการ 502 จากค่าเริ่มต้นก่อน แล้วแก้ไขบรรทัด proxy_pass ในบล็อกของ library.rank0tech.ac.th และ reg.rank0tech.ac.th ให้ตรงพอร์ต",
              "จุดสังเกต: ตรวจไฟล์ Config ให้แน่ใจว่ามี ; ปิดท้ายบรรทัด โดย library.rank0tech.ac.th คือ :4000 และ reg.rank0tech.ac.th คือ :5000",
              "เฉลย: กด 'Reload Nginx & ทดสอบ Routing' หนึ่งครั้งเพื่อดู 502 จากนั้นแก้ proxy_pass ในบล็อก `server_name reg.rank0tech.ac.th;` เป็น `proxy_pass http://register-svc:5000;` แล้วกด Reload อีกครั้ง"
            ],
            lead: "ค่า Nginx ตอนนี้มีบล็อกซับโดเมนที่ชี้ผิดไปยัง offline-node:9999 ลองกด Reload เพื่อจับอาการ 502 แล้วแก้ไขไฟล์ config ให้ถูกต้อง"
          },
          {
            id: "xff",
            label: "2. กับดัก XFF (429)",
            kind: "stage-4-xff",
            showHint: true,
            inquiryPrompt: "เปิด Rate Limit ตอนที่ XFF ยังปิดอยู่ ดูว่าทำไมผู้ใช้ทุกคนบนมินิเบราว์เซอร์ถึงติด 429 พร้อมกัน",
            hints: [
              "แนวคิด: ลองเปิดใช้งาน Rate Limit ขณะที่ X-Forwarded-For ยังปิดอยู่ เพื่อสังเกตว่าเกิดอะไรขึ้นเมื่อ Proxy ไม่ส่ง IP จริงต่อ",
              "จุดสังเกต: เมื่อบอทและผู้ใช้ทั่วไปถูกมองเป็น 10.0.1.2 ตัวเดียวกัน โควตาจะเต็มและขึ้น 429 สำหรับทุกคน",
              "เฉลย: กด 'เปิด Rate Limit + ยิงทดสอบ' เพื่อสังเกต 429 Proxy Self-Ban จากนั้นพิมพ์ `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` แล้วกด Reload Nginx"
            ],
            lead: "ลองเปิด Rate Limit เพื่อกันบอท ดูว่าถ้าลืมเขียนคำสั่ง X-Forwarded-For ผู้ใช้ทั้งหมดจะติด 429 พร้อมกันได้อย่างไร"
          },
          {
            id: "reflect",
            label: "3. สรุปจากสิ่งที่ลอง",
            kind: "reflect",
            showHint: false,
            hints: [],
            lead: "สรุปกลไก Routing และ Header X-Forwarded-For จากเหตุการณ์ 502 และ 429 ที่คุณทดสอบ",
            cards: [
              {
                title: "Virtual Host ด้วย server_name & proxy_pass",
                body: "Nginx แยกซับโดเมน `rank0tech.ac.th` ไปหน้าหลัก (:3000), `library.rank0tech.ac.th` ไปห้องสมุด (:4000), `reg.rank0tech.ac.th` ไปลงทะเบียน (:5000) ถ้าตั้งชี้ผิดหรือชี้โหนดตายจะพ่น 502 ทันที"
              },
              {
                title: "กับดัก 429 Proxy Self-Ban (ขาด XFF)",
                body: "ถ้า Proxy ส่งคำขอเข้าหลังบ้านโดยไม่แนบ `X-Forwarded-For` หลังบ้านจะเห็นทุกคำขอมาจากไอพี Proxy (10.0.1.2) ตัวเดียว พอติด Limit ผู้ใช้ทุกคนก็โดน 429 พร้อมกัน"
              },
              {
                title: "ท่อส่งคำขอ 4 ชั้น & การรวม Log",
                body: "Proxy สมัยใหม่แบ่งงานเป็น EntryPoints (พอร์ต 80/443) -> Routers (ตรวจ Host/Path) -> Middlewares (Header/Auth/บีบอัด/Rate Limit) -> Services (ปลายทาง) และรวม access.log/error.log ไว้จุดเดียว แต่ต้องเชื่อถือ X-Forwarded-For เฉพาะจาก Proxy ที่กำหนดเพื่อกันปลอม IP"
              }
            ]
          },
          {
            id: "quiz",
            label: "4. ทดสอบความเข้าใจ",
            kind: "quiz",
            showHint: false,
            hints: []
          }
        ],
        quiz: {
          questions: [
            {
              id: "q-4-1",
              question: "คำสั่งใดใน Nginx ที่ส่งต่อไอพีจริงของผู้ใช้ผ่าน Reverse Proxy ไปยังแอปหลังบ้าน",
              choices: [
                "proxy_pass offline-node:9999;",
                "listen 443 udp;",
                "proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;",
                "return 404;"
              ],
              correctIndex: 2,
              explanation: "Header X-Forwarded-For จะต่อท้ายไอพีต้นทางของไคลเอนต์เพื่อให้หลังบ้านแยกแยะผู้ใช้แต่ละคนออกจากไอพีของ Proxy ได้",
              singleAttempt: true,
              shuffleChoices: true
            },
            {
              id: "q-4-2",
              question: "ในแผนผัง Routing ของ Nginx ถ้าตั้ง server_name library.rank0tech.ac.th และ reg.rank0tech.ac.th ให้ชี้ไปที่ library-svc:4000 ทั้งคู่ จะเกิดผลลัพธ์ใด",
              choices: [
                "ผู้ใช้ที่เปิดหน้าลงทะเบียน (reg.rank0tech.ac.th) จะไปโผล่ที่บริการห้องสมุดแทน",
                "เบราว์เซอร์จะสร้างบริการลงทะเบียนขึ้นมาใหม่เอง",
                "ค่า X-Forwarded-For จะลบตัวเอง",
                "Reverse Proxy จะสลับเป็น Forward Proxy"
              ],
              correctIndex: 0,
              explanation: "Nginx ส่งคำขอตาม proxy_pass ที่ระบุในแต่ละ server_name ดังนั้นหากกำหนดปลายทางผิด ทราฟฟิกของ reg.rank0tech.ac.th ก็จะถูกส่งไปผิดบริการ",
              singleAttempt: true,
              shuffleChoices: true
            },
            {
              id: "q-4-3",
              question: "ความแตกต่างระหว่าง Reverse Proxy แบบ Static Config (เช่น Nginx ดั้งเดิม) กับแบบ Dynamic (เช่น Traefik) คือข้อใด",
              choices: [
                "แบบ Dynamic ไม่รองรับ HTTPS/TLS และต้องปิด Rate Limiting",
                "แบบ Static ต้องแก้ไฟล์คอนฟิกแล้วสั่ง Reload เอง ส่วนแบบ Dynamic ค้นหาบริการจาก Docker/Kubernetes และอัปเดตเส้นทางได้ทันที",
                "แบบ Static ใช้ได้กับเว็บไซต์หน้าเดียว ส่วนแบบ Dynamic ใช้ได้เฉพาะ DNS",
                "ทั้งสองแบบบังคับให้ต้องรีสตาร์ทเครื่องหลังบ้านทุกครั้งที่เพิ่มหน้าเว็บ"
              ],
              correctIndex: 1,
              explanation: "ระบบ Cloud-Native เช่น Traefik เชื่อมต่อกับ Service Discovery ทำให้เพิ่ม/ลดบริการได้โดยไม่ต้องแก้ไฟล์คอนฟิกและไม่ต้องหยุดรับทราฟฟิก",
              singleAttempt: true,
              shuffleChoices: true
            }
          ]
        }
      },

      {
        id: "stage-5",
        order: 5,
        zoneTag: "Zone 05",
        zoneTitle: "Load Balance & Edge Defense",
        crashIds: ["crash-overload", "crash-bot-cascade"],
        badge: "ด่าน 5 · LB, Health Check & Defense",
        title: "6 req/s ล่มเครื่องเดียว + บอทยิงถล่ม 12 req/s",
        subtitle: "ดูคอขวด 503 และบอทยิงถล่มบนแผนผังสด ก่อนตั้ง Round Robin, Health Check และ Edge Shield",
        metaphor: "ลองนึกถึงโต๊ะลงทะเบียนเรียน ถ้าเปิดแค่โต๊ะเดียวคนก็จะล้นจนรับไม่ไหว (503) พอเปิดเพิ่มเป็น 3 โต๊ะแล้วโต๊ะที่ 2 เสีย ก็ต้องกันคนไม่ให้ไปต่อแถว (Health Check) และมีคนช่วยคัดกรองหน้าประตูเวลาโดนบอทยิงถล่ม",
        skippable: false,
        interactionType: "traffic-sim",
        discoveries: [
          {
            triggerObjId: "obj-5-lb",
            title: "Round Robin คลายคอขวด 503",
            insight: "เมื่อกระจาย 6 req/s ออกทั้ง web-1..3 แต่ละเครื่องรับเพียง 2/4 req/s แถบโหลดจึงเป็นสีเขียวตลอด 8 วินาที"
          },
          {
            triggerObjId: "obj-5-hc",
            title: "Health Check ตัดโหนดตายออกจากวงหมุน",
            insight: "พอ web-2 ล่ม การเปิด Health Check ทำให้ Proxy ย้ายคำขอไป web-1 และ web-3 อัตโนมัติโดยไม่พ่น 502"
          },
          {
            triggerObjId: "obj-5-defense",
            title: "Caching + Rate Limiting + SSL Shield",
            insight: "ตัดบอท 12 req/s ที่หน้าด่าน ลดโหลดหลังบ้านด้วย Cache และถอดรหัส HTTPS ที่ Proxy"
          }
        ],
        objectives: [
          { id: "obj-5-lb", subPageId: "lb", label: "เปลี่ยนจาก Single Server เป็น Round Robin และประคองโหลดปกติครบ 8 วินาที", act: "repair" },
          { id: "obj-5-hc", subPageId: "hc", label: "ปิด web-2 (คลิกบนแผนผังหรือปุ่ม) โดยเปิด Health Check ครบ 6 วินาที", act: "repair" },
          { id: "obj-5-defense", subPageId: "defense", label: "รับมือ Bot Flood (12 req/s) ด้วย Caching + Rate Limiting และตรวจ SSL Termination", act: "repair" }
        ],
        subPages: [
          {
            id: "lb",
            label: "1. 5A: แก้คอขวด 503 (8s)",
            kind: "stage-5-lb",
            showHint: true,
            inquiryPrompt: "ดูแถบโหลดของ web-1 ในแผนผังเทียบกับ web-2 และ web-3 ที่นั่งว่างอยู่ ก่อนสลับเป็น Round Robin",
            hints: [
              "แนวคิด: สังเกต web-1 ที่กำลังรับ 6 req/s เกินขีดจำกัด (4 req/s) จนเกิด 503 จากนั้นแบ่งงานออกไปให้ครบทั้ง 3 เครื่อง",
              "จุดสังเกต: แถบโหลดของ web-1 แดงเกิน 100% ส่วน web-2 และ web-3 อยู่ที่ 0%",
              "เฉลย: สลับโหมดเป็น `Round Robin` แล้วรอระบบประคองโหลดสีเขียวครบ 8 วินาที"
            ],
            lead: "ทราฟฟิกผู้ใช้ 6 req/s กำลังกระจุกอยู่ที่ web-1 จนพ่น 503 เปิด Round Robin เพื่อกระจายงานให้ครบ 8 วินาที"
          },
          {
            id: "hc",
            label: "2. 5B: web-2 ดับ & HC (6s)",
            kind: "stage-5-hc",
            showHint: true,
            inquiryPrompt: "ลองคลิกดับ web-2 ตอน Health Check ปิดอยู่เทียบกับตอนเปิด ดูอัตรา Error 502 ที่มินิเบราว์เซอร์",
            hints: [
              "แนวคิด: ลองจำลองเหตุ web-2 ล่มเพื่อดูว่าจะเกิด 502 เมื่อไม่ตรวจชีพจร จากนั้นเปิด Health Check ให้ระบบโยกงานไป web-1 และ web-3",
              "จุดสังเกต: คุณสามารถคลิกที่กล่อง `web-2` บนแผนผัง SVG หรือกดปุ่มจำลองพังได้โดยตรง",
              "เฉลย: เปิดสวิตช์ `Health Check` และกดให้ `web-2` ล่ม แล้วปล่อยให้ web-1/web-3 รับช่วงต่อครบ 6 วินาที"
            ],
            lead: "คลิกปิด web-2 บนแผนผัง (หรือปุ่มด้านล่าง) เพื่อทดสอบ Health Check ให้ระบบตัดโหนดตายออกอัตโนมัติครบ 6 วินาที"
          },
          {
            id: "defense",
            label: "3. 5C: บอทถล่ม 12 req/s",
            kind: "stage-5-defense",
            showHint: true,
            inquiryPrompt: "ปล่อยบอทสีแดงเข้ามาก่อนเพื่อดูระบบล่ม 503 แล้วเปิด Caching กับ Rate Limit สะท้อนบอทที่หน้าด่าน",
            hints: [
              "แนวคิด: เริ่มโจมตีด้วย Bot Flood เพื่อเห็นผลกระทบต่อทั้ง 3 โหนด จากนั้นเปิดเกราะ Cache + Rate Limit และตรวจสอบการถอดรหัส SSL ที่ Proxy",
              "จุดสังเกต: ต้องเปิดทั้ง Bot Flood Simulation เพื่อให้เห็นอาการ จากนั้นเปิด Caching และ Rate Limiting พร้อมกดยืนยัน SSL Termination",
              "เฉลย: กด 'ปล่อย Bot Flood (12 req/s)' -> เปิด `Caching` + `Rate Limiting` -> กดยืนยัน `ตรวจ SSL Termination` แล้วรอป้องกันสำเร็จ"
            ],
            lead: "ลองปล่อย Bot Flood 12 req/s เข้าถล่มคลัสเตอร์ แล้วเปิด Caching, Rate Limiting และตรวจ SSL Termination เพื่อรับมือ"
          },
          {
            id: "reflect",
            label: "4. สรุปจากสิ่งที่ลอง",
            kind: "reflect",
            showHint: false,
            hints: [],
            lead: "สรุปกลไก 3 ชั้นในการรับโหลดสูงและป้องกันบอทจากซิมูเลชันที่คุณคุมเอง",
            cards: [
              {
                title: "Load Balancing & Health Check",
                body: "Round Robin สลับส่งคำขอให้ web-1, web-2, web-3 (รวมจุ 12 req/s) และ Health Check จะคอยตัดเครื่องที่ดับออกจากวงหมุน"
              },
              {
                title: "Bot Flood, Caching & SSL Termination",
                body: "บอท 12 req/s ทำให้ระบบ 503 ได้แม้มี 3 โหนด ต้องเปิด Caching ลดโหลดอ่านซ้ำ Rate Limiting ตัดบอท และวาง SSL Termination ที่ Proxy"
              },
              {
                title: "CDN, GSLB, WAF, Compression & A/B",
                body: "นอกจากกระจายโหลด Reverse Proxy ยังทำหน้าที่เป็น CDN Edge แคชไฟล์ใกล้ผู้ใช้, GSLB เลือกศูนย์ข้อมูลที่ใกล้ที่สุด, บีบอัด Gzip/Brotli ลดแบนด์วิดท์, กรองโจมตีด้วย WAF (Layer 7) และแบ่งทราฟฟิกทำ A/B Testing หรือ Canary Release ได้"
              }
            ]
          },
          {
            id: "quiz",
            label: "5. ทดสอบความเข้าใจ",
            kind: "quiz",
            showHint: false,
            hints: []
          }
        ],
        quiz: {
          questions: [
            {
              id: "q-5-1",
              question: "หากเปิด Round Robin ไว้ 3 เครื่อง แต่ไม่เปิด Health Check เมื่อ web-2 ดับลงจะเกิดอะไรขึ้น",
              choices: [
                "เว็บจะเร็วขึ้น 3 เท่า",
                "Proxy จะยังโยน 1 ใน 3 ของคำขอไปที่ web-2 ที่ดับอยู่ ทำให้ผู้ใช้บางส่วนเจอ Error 502",
                "DNS จะเปลี่ยนชื่อโดเมนเอง",
                "Reverse Proxy จะสลับเป็น 10.0.1.99"
              ],
              correctIndex: 1,
              explanation: "ถ้าไม่มี Health Check ตัว Load Balancer จะไม่รู้ว่า web-2 ตายไปแล้ว จึงยังวนส่งคำขอ 1 ใน 3 ไปที่เครื่องนั้น",
              singleAttempt: true,
              shuffleChoices: true
            },
            {
              id: "q-5-2",
              question: "การทำ SSL Termination ที่ Reverse Proxy มีประโยชน์หลักข้อใดต่อระบบคลัสเตอร์มหาลัย",
              choices: [
                "ทำให้ไม่ต้องซื้อโดเมน rank0tech.ac.th",
                "รวมศูนย์การจัดการใบรับรอง HTTPS และลดภาระ CPU การถอดรหัสซ้ำซ้อนบนเครื่องหลังบ้าน",
                "เปลี่ยนรหัส 503 ให้กลายเป็น 200 โดยอัตโนมัติ",
                "ยกเลิกการใช้ DNS ทั้งหมด"
              ],
              correctIndex: 1,
              explanation: "Proxy จะเป็นผู้จัดการ HTTPS/TLS ที่หน้าด่าน แล้วส่งต่อทราฟฟิกภายในอย่างคล่องตัว ลดภาระของแอปเซิร์ฟเวอร์หลังบ้าน",
              singleAttempt: true,
              shuffleChoices: true
            },
            {
              id: "q-5-3",
              question: "ข้อใดกล่าวถูกต้องเกี่ยวกับการทำงานของ WAF และ Compression บน Reverse Proxy",
              choices: [
                "วาง Reverse Proxy เปล่า ๆ ก็แก้บั๊กในโค้ดแอปได้อัตโนมัติโดยไม่ต้องมี WAF",
                "Compression บังคับใช้เฉพาะกับไฟล์ฐานข้อมูลเท่านั้น ไม่รองรับ HTML/CSS/JS",
                "WAF ทำหน้าที่แปลงชื่อโดเมนเป็น IP แทน DNS Server",
                "WAF ช่วยคัดกรองคำขอโจมตีระดับ Layer 7 (เช่น SQLi/XSS) ส่วน Gzip/Brotli บีบอัดข้อมูลลดขนาดส่ง โดยใช้ CPU ของ Proxy เพิ่มขึ้นเล็กน้อย"
              ],
              correctIndex: 3,
              explanation: "Reverse Proxy ที่เสริม WAF จะช่วยดักแพ็กเก็ตอันตรายก่อนถึงหลังบ้าน และการเปิด Gzip/Brotli ช่วยประหยัดแบนด์วิดท์แลกกับการประมวลผลบน Proxy",
              singleAttempt: true,
              shuffleChoices: true
            }
          ]
        }
      },

      {
        id: "stage-6",
        order: 6,
        zoneTag: "Zone 06",
        zoneTitle: "Boss Chaos & VIP Failover",
        crashIds: ["crash-spof"],
        badge: "ด่าน 6 · SPOF & Failover",
        title: "จุดเดียวดับ ล่ม 100% กับทางแก้ด้วย VIP Failover",
        subtitle: "ทดสอบปิดโหนดบนแผนผังเพื่อค้นหาจุด SPOF ด้วยตัวเอง แล้ววาง Proxy-2 VIP พร้อมซ้อมดับจริง",
        metaphor: "ต่อให้ข้างในมีห้องทำงานอยู่ 3 ห้อง แต่ถ้าประตูทางเข้าหลักมีแค่บานเดียว พอประตูนั้นปิดตายทุกคนก็เข้าไม่ได้อยู่ดี จึงต้องมีประตูสำรองพร้อม Virtual IP คอยสลับรับช่วงต่อ",
        skippable: false,
        interactionType: "boss-chaos",
        discoveries: [
          {
            triggerObjId: "obj-6-chaos",
            title: "ค้นพบจุด Single Point of Failure",
            insight: "ปิด web-1..3 บางเครื่องเว็บยังไม่ล่มทั้งหมด แต่ทันทีที่ Proxy-1 ดับทั้งมหาลัยเข้าไม่ได้ 0% Uptime"
          },
          {
            triggerObjId: "obj-6-failover",
            title: "ยืนยัน Virtual IP Failover ใช้งานได้จริง",
            insight: "หลังซ้อมปิด Proxy-1 อีกรอบ VIP 203.0.113.10 ย้ายมาที่ Proxy-2 และให้บริการต่อได้ครบ 200 OK"
          },
          {
            triggerObjId: "obj-6-postmortem",
            title: "สรุปห่วงโซ่ Post-Mortem ครบ 4 ขั้น",
            insight: "ตรวจพบ -> วินิจฉัย SPOF -> แก้ด้วย VIP Failover -> วางมอนิเตอร์และซ้อม Chaos Drill"
          }
        ],
        objectives: [
          { id: "obj-6-baseline", subPageId: "chaos", label: "ยิงเช็กระบบตอนปกติผ่าน Proxy-1 (203.0.113.10) ก่อนลงมือทดสอบ", act: "sabotage" },
          { id: "obj-6-chaos", subPageId: "chaos", label: "คลิกปิดโหนดบนแผนผังเพื่อค้นพบจุด Single Point of Failure ที่ล่ม 100%", act: "sabotage" },
          { id: "obj-6-failover", subPageId: "failover", label: "เปิด Proxy-2 + Keepalived VIP แล้วทดสอบปิด Proxy-1 อีกครั้งจนเข้าเว็บได้ 100%", act: "repair" },
          { id: "obj-6-postmortem", subPageId: "postmortem", label: "เรียงลำดับเหตุการณ์ Post-Mortem 4 ขั้นตอนให้ถูกต้อง", act: "repair" }
        ],
        subPages: [
          {
            id: "chaos",
            label: "1. คลิกหา SPOF",
            kind: "stage-6-chaos",
            showHint: true,
            inquiryPrompt: "ลองคลิกปิด web-2 เทียบกับคลิกปิด Proxy-1 บนแผนผังเพื่อดูว่าจุดไหนดับแล้วเว็บล่ม 100%",
            hints: [
              "แนวคิด: ลองยิงทดสอบ Baseline ก่อน จากนั้นลองคลิกปิดโหนดบนแผนผัง SVG เพื่อเทียบระหว่างปิด backend กับปิดประตูหน้า",
              "จุดสังเกต: การปิด web-1/2/3 แค่บางตัวจะแค่ลดกำลังหรือมีเครื่องอื่นรับแทน แต่มีโหนดหนึ่งที่ดับแล้วล่ม 0% Uptime ทันที",
              "เฉลย: พิมพ์ `curl http://rank0tech.ac.th` เพื่อเช็ก Baseline จากนั้นคลิกปิดโหนด `Proxy-1` บนแผนผังเพื่อพบ SPOF Blackout 100%"
            ],
            lead: "ยิงทดสอบตอนปกติก่อน แล้วลองคลิกปิดโหนดบนแผนผังเพื่อหาว่าจุดไหนดับแล้วเว็บล่ม 100%"
          },
          {
            id: "failover",
            label: "2. เปิด VIP & ซ้อมดับ",
            kind: "stage-6-failover",
            showHint: true,
            inquiryPrompt: "ดูแพ็กเก็ตวิ่งข้ามจาก VIP ไป Proxy-2 หลังซ้อมดับ Proxy-1 โดยที่ DNS ไม่ต้องแก้ IP",
            hints: [
              "แนวคิด: เปิดโหนดสำรอง Proxy-2 คู่กับ Keepalived VIP แล้วต้องซ้อมดับ Proxy-1 จริงเพื่อยืนยันว่า VIP ย้ายได้",
              "จุดสังเกต: ปุ่ม 'ทดสอบปิด Proxy-1 อีกครั้ง' คือหลักฐานยืนยันว่าระบบ Failover ทำงานจริง แล้วเช็กผลผ่านเทอร์มินัล",
              "เฉลย: กด `เปิด Proxy-2 + Keepalived VIP` -> กด `ทดสอบปิด Proxy-1 อีกครั้ง` -> พิมพ์ `curl http://rank0tech.ac.th` ในเทอร์มินัลเพื่อยืนยันผล 200 via Proxy-2"
            ],
            lead: "เปิดใช้งาน Proxy-2 และ Keepalived VIP 203.0.113.10 จากนั้นทดสอบปิด Proxy-1 อีกครั้งเพื่อให้แน่ใจว่าไม่ดับ"
          },
          {
            id: "postmortem",
            label: "3. Post-Mortem 4 ขั้น",
            kind: "stage-6-postmortem",
            showHint: true,
            inquiryPrompt: "เรียงลำดับเวลาการรับมือจริงตั้งแต่พบอาการ -> หาสาเหตุ -> แก้ไข -> ป้องกันซ้ำ",
            hints: [
              "แนวคิด: เรียงตามลำดับเหตุการณ์จริงทางวิศวกรรม: ตรวจพบ -> ค้นหาสาเหตุ -> ลงมือแก้ไข/บรรเทา -> ป้องกันระยะยาว",
              "จุดสังเกต: ขั้นแรกต้องเริ่มจากรายงานการตรวจพบอาการล่มก่อน และปิดท้ายด้วยการทำระบบสำรองถาวร",
              "เฉลย: 1) ตรวจพบเว็บล่ม 0% เมื่อ Proxy-1 ดับ -> 2) วิเคราะห์พบ SPOF ตรงชั้น Proxy -> 3) เปิด Failover Proxy-2 และย้าย VIP -> 4) ทดสอบซ้อมดับเป็นประจำและวางมอนิเตอร์"
            ],
            lead: "จัดเรียงเหตุการณ์สรุปบทเรียนหลังเกิดเหตุ (Blameless Post-Mortem) 4 ขั้นตอนให้ถูกต้องตามลำดับเวลา",
            items: [
              { id: "pm-4", text: "ตั้ง Alert ติดตามชีพจร Proxy คู่และวางแผนซ้อม Chaos Drill เป็นระยะ" },
              { id: "pm-2", text: "วินิจฉัยพบสาเหตุ: Proxy-1 เป็น Single Point of Failure ทำให้เข้าหลังบ้านไม่ได้เลย" },
              { id: "pm-1", text: "ตรวจพบเหตุฉุกเฉิน: มินิเบราว์เซอร์และมอนิเตอร์แจ้งเตือนเว็บล่ม 100% หลัง Proxy-1 หยุดตอบสนอง" },
              { id: "pm-3", text: "แก้ไขและกู้คืน: เปิด Proxy-2 พร้อม Keepalived VIP (203.0.113.10) และทดสอบ Failover จนกลับสู่ 200 OK" }
            ],
            correctOrder: ["pm-1", "pm-2", "pm-3", "pm-4"]
          },
          {
            id: "reflect",
            label: "4. สรุปจากสิ่งที่ลอง",
            kind: "reflect",
            showHint: false,
            hints: [],
            lead: "สรุปแนวคิดความทนทานระดับระบบจากเหตุ SPOF และการสลับ Virtual IP ที่คุณพิสูจน์แล้ว",
            cards: [
              {
                title: "ทำไมแก้ DNS ไม่ทันตอนเกิดเหตุ",
                body: "ถ้า Proxy-1 ดับแล้วค่อยเปลี่ยน DNS ไป Proxy-2 ผู้ใช้ทั่วประเทศจะติด DNS Cache (TTL) ค้างอยู่หลายนาทีถึงหลายชั่วโมง"
              },
              {
                title: "Keepalived VIP (Virtual IP)",
                body: "DNS ชี้มาที่ Virtual IP (203.0.113.10) เดิมตลอด เวลา Proxy-1 ดับ Proxy-2 จะย้าย VIP มารับงานต่อในไม่กี่มิลลิวินาที"
              },
              {
                title: "ข้อจำกัดของ Reverse Proxy ที่ต้องเผื่อแผน",
                body: "1) เสี่ยงเป็น SPOF หากมีเครื่องเดียว 2) เพิ่มระยะส่งต่ออีก 1 Hop (Latency เล็กน้อย) 3) ดีบักข้ามหลายชั้นซับซ้อนขึ้นต้องไล่ทั้ง Log หน้าด่านและหลังบ้าน 4) มีภาระดูแลคอนฟิก ใบรับรอง TLS และกฎ WAF"
              }
            ]
          },
          {
            id: "quiz",
            label: "5. ทดสอบปิดด่าน",
            kind: "quiz",
            showHint: false,
            hints: []
          }
        ],
        quiz: {
          questions: [
            {
              id: "q-6-1",
              question: "หากมี Proxy-1 เป็นตัวเดียวแล้ว Proxy-1 ดับ เหตุใด web-1, web-2, web-3 ที่ยังเปิดอยู่ถึงช่วยให้ผู้ใช้เข้าเว็บไม่ได้",
              choices: [
                "เพราะ DNS และช่องทางสาธารณะ 203.0.113.10 ผูกอยู่ที่ Proxy-1 จึงกลายเป็นคอขวดและ SPOF",
                "เพราะ web-1..3 ต้องใช้ Forward Proxy ในการเปิดเครื่อง",
                "เพราะ X-Forwarded-For ปิดพอร์ต 8080 ของหลังบ้าน",
                "เพราะ Caching ลบไฟล์ HTML ทิ้งทันที"
              ],
              correctIndex: 0,
              explanation: "ตราบใดที่จุดเข้าประตูหลักมีเพียงตัวเดียว การดับที่ประตูนั้นทำให้ผู้ใช้งานจากภายนอกข้ามไปหาหลังบ้านไม่ได้เลย",
              singleAttempt: true,
              shuffleChoices: true
            },
            {
              id: "q-6-2",
              question: "ข้อใดคือวิธีพิสูจน์ว่า Failover VIP ทำงานได้จริงตามหลัก Chaos Engineering",
              choices: [
                "ดูจากข้อความในไฟล์ Config เฉยๆ โดยไม่ต้องลองดับเครื่อง",
                "จำลองปิด Proxy-1 ขณะเปิด VIP แล้วทดสอบยิงคำขอเพื่อยืนยันว่า Proxy-2 รับงานต่อได้จริงโดยไม่หลุด",
                "สั่งล้าง localStorage ของผู้ใช้งานทั้งหมด",
                "เพิ่ม Timeout ในเบราว์เซอร์เป็น 60 นาที"
              ],
              correctIndex: 1,
              explanation: "Failover ที่ไม่เคยถูกซ้อมทดสอบพังจริง อาจมีปัญหาแฝงเมื่อเกิดเหตุจริง การซ้อมดับเครื่องหลักและตรวจสอบ 200 OK จึงจำเป็นที่สุด",
              singleAttempt: true,
              shuffleChoices: true
            },
            {
              id: "q-6-3",
              question: "ข้อใดคือข้อควรระวังหรือข้อจำกัดที่เกิดขึ้นเมื่อเพิ่มชั้น Reverse Proxy หน้ากลุ่มเซิร์ฟเวอร์",
              choices: [
                "ไม่สามารถรองรับ HTTP/2 หรือ HTTPS ได้",
                "เพิ่มระยะส่งต่ออีก 1 Network Hop, เสี่ยงเป็น SPOF หากมีเครื่องเดียว และต้องไล่ตรวจ Log ทั้งชั้น Proxy กับหลังบ้าน",
                "ทำให้เบราว์เซอร์เก็บ Cache รูปภาพไม่ได้อีกเลย",
                "บังคับให้ต้องใช้พอร์ต 9999 แทนพอร์ต 443"
              ],
              correctIndex: 1,
              explanation: "Reverse Proxy มีข้อดีเรื่องความปลอดภัยและการกระจายโหลด แต่ก็เพิ่มชั้นที่ต้องเฝ้าระวังเป็นพิเศษ ทั้งเรื่อง Failover, ความหน่วง และการตรวจ Log ข้ามชั้น",
              singleAttempt: true,
              shuffleChoices: true
            }
          ]
        }
      }
    ],

    incidents: [
      {
        id: "inc-1",
        code: "INC-01",
        difficulty: "easy",
        diffLabel: "ง่าย",
        title: "สายด่วนช่วงเช้า: เว็บหายทั้งระบบทั้งที่ Proxy ยังเปิดอยู่",
        ticketTime: "08:42 น.",
        ticketText: "ผู้ใช้แจ้งเข้าหน้าแรก rank0tech.ac.th ไม่ได้เลย ขึ้น Connection Refused ทั้งระบบ แต่ทีมดูแลยืนยันว่า Proxy-1 ยังเปิดทำงานปกติ",
        layout: "cluster",
        clues: [
          { id: "dns", label: "ตรวจ DNS" },
          { id: "http", label: "ทดสอบ HTTP" }
        ],
        initialState: {
          dnsIp: "203.0.113.99",
          proxy1Online: true,
          failoverEnabled: true,
          webNodes: [true, true, true],
          healthCheck: true,
          cacheEnabled: true,
          rateLimitEnabled: true,
          xffEnabled: true,
          gzipEnabled: true,
          tlsExpired: false,
          wafEnabled: true,
          botFlood: false,
          routes: { library: "library-svc:4000", register: "register-svc:5000" }
        },
        initialNginx: "server {\n  server_name rank0tech.ac.th;\n\n  location / {\n    proxy_pass http://main-web:3000;\n    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\n  }\n  gzip on;\n}",
        diagnosis: {
          id: "diag-inc-1",
          question: "จากหลักฐานที่สืบได้ ต้นตอของคดี INC-01 คือข้อใด",
          choices: [
            "โหนด web-1..3 หลังบ้านดับพร้อมกันหมด",
            "ใบรับรอง HTTPS/TLS ที่หน้าด่านหมดอายุ",
            "A-Record ของ rank0tech.ac.th ชี้ผิดไปเครื่องร้าง 203.0.113.99 แม้ Proxy-1 ยังเปิดอยู่",
            "Nginx เปิด Rate Limit โดยลืม X-Forwarded-For"
          ],
          correctIndex: 2,
          explanation: "คำสั่ง nslookup แสดงให้เห็นว่า DNS ตอบ 203.0.113.99 ซึ่งเป็นเครื่องร้าง ทำให้คำขอวิ่งไปไม่ถึง Proxy-1 (203.0.113.10)",
          singleAttempt: true,
          shuffleChoices: true
        },
        hints: [
          "แนวคิด: ลองเช็กตั้งแต่ชั้นแรกสุดก่อนส่ง HTTP ว่าชื่อโดเมน rank0tech.ac.th กำลังแปลงเป็นไอพีอะไร",
          "จุดสังเกต: ใช้ `nslookup rank0tech.ac.th` แล้วเทียบกับไอพีจริงของ Proxy-1 (203.0.113.10)",
          "เฉลย: พิมพ์ `dns 203.0.113.10` ในเทอร์มินัล เลือกสมมติฐานที่ 3 แล้วยืนยันก่อนกดตรวจปิดเคส"
        ],
        xpSolve: 80,
        xpDiag: 40
      },
      {
        id: "inc-2",
        code: "INC-02",
        difficulty: "easy",
        diffLabel: "ง่าย-กลาง",
        title: "หน้าหลักเข้าได้ แต่ reg.rank0tech.ac.th พ่น 502 และ library.rank0tech.ac.th ผิดหน้า",
        ticketTime: "09:15 น.",
        ticketText: "หน้าหลัก rank0tech.ac.th เข้าได้ปกติ แต่พอเปิด reg.rank0tech.ac.th เจอ 502 Bad Gateway ส่วน library.rank0tech.ac.th เปิดแล้วกลับได้เนื้อหาผิดระบบ",
        layout: "routing",
        clues: [
          { id: "http", label: "เช็ก reg.rank0tech.ac.th" },
          { id: "logs", label: "อ่าน error.log" }
        ],
        initialState: {
          dnsIp: "203.0.113.10",
          proxy1Online: true,
          failoverEnabled: true,
          webNodes: [true, true, true],
          healthCheck: true,
          cacheEnabled: true,
          rateLimitEnabled: true,
          xffEnabled: true,
          gzipEnabled: true,
          tlsExpired: false,
          wafEnabled: true,
          botFlood: false,
          routes: { library: "main-web:3000", register: "offline-node:9999" }
        },
        initialNginx: "server {\n  server_name rank0tech.ac.th;\n  location / { proxy_pass http://main-web:3000; }\n}\n\nserver {\n  server_name library.rank0tech.ac.th;\n  location / { proxy_pass http://main-web:3000; }\n}\n\nserver {\n  server_name reg.rank0tech.ac.th;\n  location / { proxy_pass http://offline-node:9999; }\n}",
        diagnosis: {
          id: "diag-inc-2",
          question: "สาเหตุที่ทำให้ reg.rank0tech.ac.th ขึ้น 502 และ library.rank0tech.ac.th แสดงผลผิดคืออะไร",
          choices: [
            "DNS ชี้ไปเครื่องร้าง 203.0.113.99",
            "บล็อก reg.rank0tech.ac.th ชี้ไป offline-node:9999 (502) ส่วน library.rank0tech.ac.th ชี้ผิดไป main-web:3000",
            "บอทกำลังยิง Bot Flood 12 req/s เข้าคลัสเตอร์",
            "ไม่ได้เปิด Gzip Compression บนเซิร์ฟเวอร์"
          ],
          correctIndex: 1,
          explanation: "เมื่อตรวจ error.log และแท็บ nginx.conf พบว่า server_name reg.rank0tech.ac.th ชี้ไปยังโหนดที่ปิด (502) และ library.rank0tech.ac.th ดันส่งต่อผิดบริการไป main-web:3000",
          singleAttempt: true,
          shuffleChoices: true
        },
        hints: [
          "แนวคิด: ลองยิง `curl http://reg.rank0tech.ac.th` หรืออ่าน `tail error.log` แล้วเปิดแท็บ nginx.conf เพื่อดู proxy_pass ของแต่ละ server_name",
          "จุดสังเกต: `library.rank0tech.ac.th` ต้องไปที่ `library-svc:4000` และ `reg.rank0tech.ac.th` ต้องไปที่ `register-svc:5000` (อย่าลืมเครื่องหมาย ;)",
          "เฉลย: แก้ในแท็บ nginx.conf ให้ทั้งสองซับโดเมนชี้ถูกบริการ กด Reload Nginx หรือรัน `nginx -s reload` แล้วยืนยันสมมติฐาน"
        ],
        xpSolve: 80,
        xpDiag: 40
      },
      {
        id: "inc-3",
        code: "INC-03",
        difficulty: "med",
        diffLabel: "กลาง",
        title: "เปิด Rate Limit แล้วโดนแบน 429 ยกเว็บ + ไฟล์โหลดอืด",
        ticketTime: "10:30 น.",
        ticketText: "หลังเปิด Rate Limiting กันบอท ผู้ใช้ปกติทุกคนกลับโดน 429 Too Many Requests พร้อมกันหมด และหน้าเว็บส่งไฟล์ขนาดใหญ่โดยไม่บีบอัด",
        layout: "cluster",
        clues: [
          { id: "logs", label: "อ่าน access.log" },
          { id: "headers", label: "ตรวจ curl -I" }
        ],
        initialState: {
          dnsIp: "203.0.113.10",
          proxy1Online: true,
          failoverEnabled: true,
          webNodes: [true, true, true],
          healthCheck: true,
          cacheEnabled: true,
          rateLimitEnabled: true,
          xffEnabled: false,
          gzipEnabled: false,
          tlsExpired: false,
          wafEnabled: true,
          botFlood: false,
          routes: { library: "library-svc:4000", register: "register-svc:5000" }
        },
        initialNginx: "server {\n  server_name rank0tech.ac.th;\n\n  gzip off;\n\n  location / {\n    proxy_pass http://main-web:3000;\n  }\n}",
        diagnosis: {
          id: "diag-inc-3",
          question: "เหตุการณ์ 429 ทั้งระบบและการไม่บีบอัดข้อมูลใน INC-03 เกิดจากข้อใด",
          choices: [
            "Proxy ไม่ส่ง Header X-Forwarded-For ทำให้ Rate Limit แบนไอพี Proxy 10.0.1.2 และยังไม่เปิด gzip บีบอัดข้อมูล",
            "Proxy-1 ดับและ Keepalived VIP ไม่ย้ายไป Proxy-2",
            "web-2 ดับโดยไม่มี Health Check",
            "ใบรับรอง HTTPS หมดอายุจึงตอบ 429"
          ],
          correctIndex: 0,
          explanation: "access.log ชี้ว่าหลังบ้านเห็นทุกคำขอเป็น 10.0.1.2 (Proxy) ตัวเดียว และ curl -I แสดง Content-Encoding: identity เพราะ gzip ยังเป็น off",
          singleAttempt: true,
          shuffleChoices: true
        },
        hints: [
          "แนวคิด: ใช้ `tail access.log` และ `curl -I http://rank0tech.ac.th` เพื่อดู IP ต้นทางที่หลังบ้านเห็นและ Header การบีบอัด",
          "จุดสังเกต: ในแท็บ nginx.conf ขาดทั้งคำสั่ง `proxy_set_header X-Forwarded-For ...;` และยังตั้ง `gzip off;` อยู่",
          "เฉลย: เพิ่ม `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` และแก้เป็น `gzip on;` ใน nginx.conf แล้วสั่ง `nginx -s reload` (โดยยังคง Rate Limit เปิดไว้)"
        ],
        xpSolve: 80,
        xpDiag: 40
      },
      {
        id: "inc-4",
        code: "INC-04",
        difficulty: "med",
        diffLabel: "กลาง-ยาก",
        title: "แจ้งเตือน HTTPS หมดอายุ + Payload โจมตี api.rank0tech.ac.th ทะลุถึงหลังบ้าน",
        ticketTime: "13:05 น.",
        ticketText: "เบราว์เซอร์แจ้งเตือนใบรับรอง HTTPS หมดอายุ พร้อมพบคำขอโจมตี api.rank0tech.ac.th (SQL Injection) ทะลุถึงหลังบ้านและ Cache MISS ทุกคำขอ",
        layout: "cluster",
        clues: [
          { id: "headers", label: "ตรวจ curl -I" },
          { id: "logs", label: "อ่าน error.log" }
        ],
        initialState: {
          dnsIp: "203.0.113.10",
          proxy1Online: true,
          failoverEnabled: true,
          webNodes: [true, true, true],
          healthCheck: true,
          cacheEnabled: false,
          rateLimitEnabled: true,
          xffEnabled: true,
          gzipEnabled: true,
          tlsExpired: true,
          wafEnabled: false,
          botFlood: false,
          routes: { library: "library-svc:4000", register: "register-svc:5000" }
        },
        initialNginx: "server {\n  server_name rank0tech.ac.th;\n\n  gzip on;\n\n  location / {\n    proxy_pass http://main-web:3000;\n    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\n  }\n}",
        diagnosis: {
          id: "diag-inc-4",
          question: "การแก้ไขคดี INC-04 ให้ครบทั้งความปลอดภัยและประสิทธิภาพต้องจัดการ 3 จุดใด",
          choices: [
            "ปิด Rate Limit และปิด Health Check ทั้งหมด",
            "แก้ DNS ไป 203.0.113.99 และปิด Proxy-1",
            "เปลี่ยนจาก Reverse Proxy เป็น Forward Proxy",
            "ต่ออายุใบรับรอง TLS (ACME) ที่หน้าด่าน, เปิด WAF กรอง Layer 7 และเปิด Edge Caching"
          ],
          correctIndex: 3,
          explanation: "SSL Termination และ ACME อยู่ที่ Proxy (แก้ด้วย ssl renew), WAF ช่วยกัน SQLi/XSS ที่ Layer 7 บน api.rank0tech.ac.th และ Caching ช่วยเปลี่ยน MISS เป็น HIT",
          singleAttempt: true,
          shuffleChoices: true
        },
        hints: [
          "แนวคิด: ตรวจ Header ด้วย `curl -I http://rank0tech.ac.th` และอ่าน `tail error.log` เพื่อเช็กสถานะ TLS, WAF และ X-Cache",
          "จุดสังเกต: รัน `ssl renew` ในเทอร์มินัลเพื่อต่ออายุใบรับรอง แล้วเปิด WAF (Layer 7) กับ Caching ในแท็บแผงระบบ & โหนด",
          "เฉลย: รัน `ssl renew` + เปิดสวิตช์ `WAF` และ `Caching` เลือกสมมติฐานที่ 4 แล้วยืนยันปิดเคส"
        ],
        xpSolve: 80,
        xpDiag: 40
      },
      {
        id: "inc-5",
        code: "INC-05",
        difficulty: "hard",
        diffLabel: "ยาก · Multi-Fault",
        title: "วิกฤตซ้ำซ้อน: ประตูหลักดับ + โหนดตาย + บอทยิงถล่ม 12 req/s",
        ticketTime: "16:20 น.",
        ticketText: "ช่วงคนเข้าใช้งานพุ่ง เว็บล่ม 0% Uptime ทันที มีรายงานทั้ง Proxy หลักดับ โหนด web-2 หยุดตอบสนอง และบอทยิงถล่ม 12 req/s พร้อมกัน",
        layout: "cluster",
        clues: [
          { id: "service", label: "เช็ก service" },
          { id: "logs", label: "อ่าน error.log" },
          { id: "http", label: "ทดสอบ curl" }
        ],
        initialState: {
          dnsIp: "203.0.113.10",
          proxy1Online: false,
          failoverEnabled: false,
          webNodes: [true, false, true],
          healthCheck: false,
          cacheEnabled: false,
          rateLimitEnabled: false,
          xffEnabled: true,
          gzipEnabled: true,
          tlsExpired: false,
          wafEnabled: true,
          botFlood: true,
          routes: { library: "library-svc:4000", register: "register-svc:5000" }
        },
        initialNginx: "server {\n  server_name rank0tech.ac.th;\n\n  gzip on;\n\n  location / {\n    proxy_pass http://cluster_web;\n    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\n  }\n}",
        diagnosis: {
          id: "diag-inc-5",
          question: "เหตุใดในคดี INC-05 แค่เปิด Proxy-1 กลับมาอย่างเดียวจึงยังไม่เพียงพอที่จะรอดวิกฤต",
          choices: [
            "เพราะ DNS ต้องชี้ไป 203.0.113.99 เท่านั้น",
            "เพราะต้องปิด main-web ที่พอร์ต 3000 ออก",
            "เพราะ Proxy-1 เดี่ยวเป็น SPOF ต้องมี VIP Failover และยังมี web-2 ดับ (ต้องเปิด Health Check) กับบอท 12 req/s (ต้องเปิด Cache + Rate Limit)",
            "เพราะต้องลบ Proxy-2 ออกจากคลัสเตอร์ก่อน"
          ],
          correctIndex: 2,
          explanation: "วิกฤตซ้อนเกิดจาก 3 ชั้น: ไม่มี Failover ที่ชั้นหน้าด่าน, ไม่มี Health Check ตัด web-2 ที่ตาย และไม่มี Cache + Rate Limit ป้องกัน Bot Flood 12 req/s",
          singleAttempt: true,
          shuffleChoices: true
        },
        hints: [
          "แนวคิด: ตรวจสถานะบริการด้วย `service proxy-1 status`, `tail error.log` และ `curl http://rank0tech.ac.th` เพื่อแยกปัญหาออกเป็น 3 ชั้น",
          "จุดสังเกต: ต้องแก้ครบทั้ง 1) เปิด `Keepalived VIP Failover` (พิมพ์ `service keepalived start` หรือเปิดในแผงระบบ) 2) เปิด `Health Check` 3) เปิด `Caching` และ `Rate Limiting`",
          "เฉลย: เปิด Failover VIP + Health Check + Caching + Rate Limiting จนเว็บตอบ 200 OK 100% แล้วเลือกสมมติฐานที่ 3"
        ],
        xpSolve: 80,
        xpDiag: 40
      }
    ]
  };

  global.GAME_DATA = GAME_DATA;
})(window);
