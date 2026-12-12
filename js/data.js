(function (global) {
  "use strict";

  var GAME_DATA = {
    schemaVersion: "3.3.0",
    progression: {
      xpRewards: {
        objective: 30,
        crashUnlock: 45,
        quizCorrect: 20,
        stageClear: 60
      },
      ranks: [
        { minXp: 0, title: "Web Beginner", note: "เพิ่งเริ่มทำความรู้จักการเปิดเว็บและ DNS" },
        { minXp: 200, title: "DNS Explorer", note: "เข้าใจ DNS และการแปลงชื่อเว็บเป็นเลข IP" },
        { minXp: 450, title: "Port Tracker", note: "แยกพอร์ตและรหัส HTTP 200/404/502 ออกแล้ว" },
        { minXp: 750, title: "Proxy Learner", note: "แยกบทบาท Forward กับ Reverse Proxy ได้ชัด" },
        { minXp: 1050, title: "Nginx Tinkerer", note: "เข้าใจเส้นทาง Virtual Host และกับดัก XFF" },
        { minXp: 1350, title: "Traffic Balancer", note: "เข้าใจการกระจายโหลด, Health Check และ SPOF" },
        { minXp: 1650, title: "Outage Fixer", note: "เริ่มไล่สืบและกู้ระบบจริงในโหมดเคสปริศนา" },
        { minXp: 2000, title: "Junior Sysadmin", note: "เข้าใจทั้งสาเหตุเว็บล่มและวิธีกู้ระบบครบทุกชั้น" }
      ]
    },
    gameMeta: {
      title: "How to crash rank0tech.ac.th",
      universityName: "มหาวิทยาลัยเทคโนโลยีอันดับ 0 ของประเทศไทย",
      domain: "rank0tech.ac.th",
      subtitle: "แคมเปญหลัก: พังระบบให้เข้าใจจุดอ่อน · โหมดเคสปริศนา: แก้เหตุการณ์จำลอง 5 คดี",
      disclaimer: "พื้นที่จำลองปิด (100% Offline Sandbox) ทุกโดเมน rank0tech.ac.th และไอพี RFC 5737/1918 เป็นข้อมูลสมมติเพื่อการเรียนรู้สถาปัตยกรรมเว็บเท่านั้น",
      ethicsWarning: "โดเมนหรือไอพีที่คุณระบุอยู่นอกขอบเขต sandbox ระบบอนุญาตเฉพาะ rank0tech.ac.th หรือ 203.0.113.10 เพื่อป้องกันการใช้งานกับระบบจริง",
      glossary: [
        {
          term: "DNS (Domain Name System)",
          desc: "ระบบแปลงชื่อโดเมนที่คนอ่านง่ายอย่าง rank0tech.ac.th ให้เป็นเลขไอพี เช่น 203.0.113.10 เพื่อให้เบราว์เซอร์เชื่อมต่อได้"
        },
        {
          term: "IP Address (RFC 5737 / RFC 1918)",
          desc: "เลขที่อยู่ของเครื่องบนเครือข่าย เช่น 203.0.113.x และ 198.51.100.x สำหรับไอพีสาธารณะจำลอง (ฝั่งผู้ใช้ 198.51.100.42 คือ Public IP หลังเราเตอร์ NAT) และ 10.0.1.x สำหรับเครือข่ายภายในมหาลัย"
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
          term: "ping (ICMP)",
          desc: "คำสั่งทดสอบการเข้าถึงปลายทางในระดับเครือข่ายด้วย ICMP Echo Request/Reply เพื่อเช็กว่าไอพีเป้าหมายตอบกลับหรือไม่ (ไม่ได้ใช้อ่านรหัสสถานะ HTTP อย่าง 404 หรือ 502)"
        },
        {
          term: "nslookup / dig",
          desc: "คำสั่งถาม DNS โดยตรงว่าชื่อโดเมนนี้แปลงเป็นเลข IP อะไร ใส่เฉพาะชื่อโดเมนไม่ต้องมี http:// เช่น nslookup rank0tech.ac.th"
        },
        {
          term: "Forward Proxy vs Reverse Proxy",
          desc: "Forward Proxy อยู่ฝั่งผู้ใช้เพื่อกรองหรือส่งคำขอขาออก (ส่วน VPN ทำงานระดับ Network/Tunnel Layer แต่คั่นฝั่งผู้ใช้เหมือนกัน) ขณะที่ Reverse Proxy อยู่หน้าเซิร์ฟเวอร์เพื่อรับหน้าแทนและซ่อนโครงสร้างหลังบ้าน"
        },
        {
          term: "Nginx proxy_pass & Virtual Host (server_name)",
          desc: "คำสั่งใน Nginx สำหรับแยกส่งคำขอตามซับโดเมน (server_name เช่น library.rank0tech.ac.th และ sinfo.rank0tech.ac.th) ไปยังบริการหลังบ้านที่อยู่คนละพอร์ตหรือคนละเครื่อง"
        },
        {
          term: "X-Forwarded-For (XFF)",
          desc: "HTTP Header ที่ Reverse Proxy แนบไอพีจริงของผู้ใช้งานส่งต่อให้หลังบ้าน เพื่อไม่ให้ระบบป้องกันมองว่าทุกคำขอมาจากไอพีของ Proxy ตัวเดียว (ฝั่งแอปต้องตั้ง trusted proxy / real_ip ให้ถูกต้อง และห้ามเชื่อค่า XFF จากไคลเอนต์ตรงเพราะปลอมแปลงได้)"
        },
        {
          term: "Load Balancing (Round Robin)",
          desc: "การสลับแจกคำขอไปยังเซิร์ฟเวอร์หลังบ้านหลายเครื่องอย่างทั่วถึง เพื่อลดคอขวดและรองรับทราฟฟิกช่วงลงทะเบียนเรียน"
        },
        {
          term: "Health Check",
          desc: "กลไกตรวจชีพจรเซิร์ฟเวอร์หลังบ้านเป็นระยะ หากเครื่องใดไม่ตอบตามเกณฑ์ (เช่น ตรวจทุก 2 วินาที พลาดติดกัน 2 ครั้ง) จะตัดออกจากวงหมุนอัตโนมัติเพื่อลด Error 502"
        },
        {
          term: "Caching & Rate Limiting",
          desc: "Caching เก็บคำตอบหน้ายอดนิยมไว้จ่ายซ้ำโดยไม่กวนหลังบ้าน ส่วน Rate Limiting จำกัดจำนวนคำขอต่อไอพีเพื่อกันบอทยิงถล่ม"
        },
        {
          term: "SSL/TLS Termination (TLS 1.3)",
          desc: "การให้ Reverse Proxy ถอดรหัส HTTPS (มาตรฐานที่นิยมใช้งานปัจจุบันคือ TLS 1.2 และ TLS 1.3 ส่วน SSL 2.0/3.0 และ TLS 1.0/1.1 ถูกเลิกใช้แล้ว) โดยเลือกได้ 3 แบบคือ Offload (ถอดรหัสที่ Proxy แล้วส่ง HTTP ภายในพร้อม X-Forwarded-Proto: https เพื่อลดภาระหลังบ้าน), Re-encrypt (ถอดอ่านแล้วเข้ารหัสใหม่เข้าหลังบ้าน) หรือ Pass-through (ส่งผ่าน TLS ตาม SNI)"
        },
        {
          term: "SPOF & Failover (Keepalived VIP)",
          desc: "Single Point of Failure คือจุดเดียวที่ถ้าดับแล้วระบบล่มทั้งเว็บ แก้ด้วยโหนดสำรองที่ใช้ Virtual IP (VIP 203.0.113.10 ผูกบนฝั่งสาธารณะหรือผ่าน 1:1 NAT) เพื่อสลับรับช่วงต่อแทนเครื่องภายใน 10.0.1.2 / 10.0.1.3 อัตโนมัติ"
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
          term: "ACME / Auto TLS (certbot renew)",
          desc: "กลไกขอและต่ออายุใบรับรอง HTTPS/TLS อัตโนมัติที่หน้าด่าน เพื่อลดความเสี่ยงเว็บล่มจากใบรับรองหมดอายุ (หากใบรับรองหน้า Proxy หมดอายุ เบราว์เซอร์จะตัดตั้งแต่ชั้น TLS Handshake ด้วย ERR_CERT_DATE_INVALID โดยไม่ได้รับรหัส HTTP ต่างจาก Cloudflare 526 ที่เกิดเมื่อใบรับรองฝั่ง Origin หลังบ้านไม่ถูกต้อง)"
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
        cause: "A-Record ของ rank0tech.ac.th ชี้ไปที่ 203.0.113.99 ซึ่งเป็นเครื่องที่ไม่ทำงาน แทนเซิร์ฟเวอร์จริงของมหาลัย (203.0.113.10)",
        prevention: "ตรวจสอบสิทธิ์แก้ DNS และเช็กผลด้วย nslookup หรือ ping หลังปรับระเบียนทุกครั้ง"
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
        symptom: "แม้หน้าเว็บหลักจะดูเรียบร้อย แต่บอทหรือผู้ไม่หวังดีสามารถยิงตรงเข้า IP สาธารณะ/Port ของแอป (เช่น 203.0.113.11:3000) จนระบบล่มได้",
        cause: "ไม่มี Reverse Proxy กั้นหน้า หรือตั้งไฟร์วอลล์ไม่รัดกุม ทำให้โครงสร้างและพอร์ตหลังบ้านถูกเปิดเผยสู่ภายนอก",
        prevention: "วาง Reverse Proxy เป็นประตูทางเข้าเดียว และปิดพอร์ตหลังบ้านไม่ให้เข้าถึงจากเครือข่ายสาธารณะโดยตรง"
      },
      {
        id: "crash-502",
        code: "BAD_PROXY_PASS",
        title: "ตั้งค่า Nginx proxy_pass ชี้โหนดที่หยุดทำงาน",
        stageRef: "ด่าน 4",
        severity: "critical",
        symptom: "เปิด library.rank0tech.ac.th หรือ sinfo.rank0tech.ac.th แล้วเจอหน้า Nginx 502 Bad Gateway ทันทีทั้งที่หน้าหลัก (rank0tech.ac.th) ยังเข้าได้",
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
        symptom: "ทราฟฟิกบอท 12 req/s รวมกับผู้ใช้จริง 6 req/s (เป็น 18 req/s) เกินความจุรวม 12 req/s ของ 3 โหนด จนระบบตอบ 503 รัวทั้งคลัสเตอร์",
        cause: "ไม่มี Caching ช่วยรับหน้าอ่านซ้ำ และไม่มี Rate Limiting ตัดคำขอจากไอพีบอทที่หน้าด่าน",
        prevention: "ใช้ Page/Response Caching ควบคู่ Rate Limiting ที่ Reverse Proxy เพื่อตัดคำขอส่วนเกินที่หน้าด่าน"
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
          "Reverse Proxy Cache Server",
          "DNS (Domain Name System)",
          "Round Robin Load Balancer",
          "Layer 7 Firewall Gateway"
        ],
        correctIndex: 1,
        explanation: "DNS ทำหน้าที่เป็นสมุดโทรศัพท์ของอินเทอร์เน็ต แปลงชื่อโดเมน rank0tech.ac.th เป็นเลขไอพีเพื่อให้เครื่องต้นทางเชื่อมต่อไปยังเซิร์ฟเวอร์ได้ถูกเครื่อง",
        singleAttempt: true,
        shuffleChoices: true
      },
      {
        id: "pre-2",
        question: "หากหน้าแรกของเว็บยังเข้าได้ปกติ แต่พอกดเข้าหน้า sinfo.rank0tech.ac.th แล้วได้รหัส 502 Bad Gateway สาเหตุที่ตรงที่สุดคือข้อใด",
        choices: [
          "DNS Resolver แปลงชื่อซับโดเมน sinfo.rank0tech.ac.th เป็นไอพีผิดเครื่อง",
          "แอปของ sinfo.rank0tech.ac.th ยังเปิดอยู่ แต่ไม่มีไฟล์หน้าแรกที่เรียกหา",
          "Proxy ติดต่อบริการหลังบ้านของ sinfo.rank0tech.ac.th ไม่ได้หรือพอร์ตปิด",
          "ระบบ Rate Limit สั่งบล็อกไอพีผู้ใช้ชั่วคราวเพราะรีเฟรชหน้าเว็บถี่เกินไป"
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
          "วาง Reverse Proxy หน้ากลุ่มเซิร์ฟเวอร์เพื่อรับหน้าและแจกงาน",
          "ตั้ง Forward Proxy ฝั่งเครื่องผู้ใช้เพื่อซ่อนไอพีเวลาออกเน็ต",
          "เพิ่มระเบียน DNS A-Record หลายชุดโดยเปิดพอร์ต 3000 ตรงสู่ภายนอก",
          "เปิด Public IP ของแอป (203.0.113.11:3000) ให้เบราว์เซอร์เข้าถึงตรง"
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
          "เว็บยังเข้าได้ปกติแต่ความจุรวมของระบบจะลดลงเหลือ 2 ใน 3",
          "เบราว์เซอร์จะข้ามประตูหน้าไปเชื่อมต่อไปยัง web-1..3 โดยตรง",
          "DNS จะย้ายทราฟฟิกทั้งหมดไปหาพอร์ต 8080 ของเครื่องหลังบ้านเอง",
          "เว็บล่มทั้งหมด 100% เพราะประตูหน้าคือ Single Point of Failure"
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
        question: "หากเปิด Rate Limiting แล้วพบว่าผู้ใช้ทั้งหมดโดน 429 พร้อมกัน โดยหลังบ้านมองเห็นทุกคำขอเป็นไอพีของ Reverse Proxy (10.0.1.2) ตัวเดียว ปัญหานี้เกิดจากการไม่ส่งต่อ HTTP Header ใด",
        choices: [
          "Content-Type",
          "X-Forwarded-For",
          "Cache-Control",
          "Accept-Language"
        ],
        correctIndex: 1,
        explanation: "เมื่อ Proxy ไม่ส่ง X-Forwarded-For ไปด้วย หลังบ้านจะมองเห็น Remote IP เป็นของ Proxy เครื่องเดียว พอคำขอรวมเกินขีดจำกัดจึงสั่งแบนทั้งระบบ (พร้อมต้องตั้งค่า trusted proxy / real_ip ฝั่งหลังบ้านด้วย เพราะ XFF จากไคลเอนต์ตรงปลอมได้)",
        singleAttempt: true,
        shuffleChoices: true
      },
      {
        id: "post-2",
        question: "ข้อใดจับคู่รหัส HTTP กับอาการระบบล่มได้ถูกต้องที่สุด",
        choices: [
          "404 = ใบรับรอง TLS หมดอายุ / 502 = หน้าเว็บโหลดไฟล์ครบสมบูรณ์",
          "200 = บอทถูกบล็อกที่หน้าด่าน / 429 = ไม่พบเส้นทางไฟล์บนเซิร์ฟเวอร์",
          "502 = Proxy คุยกับหลังบ้านไม่ได้ / 503 = เซิร์ฟเวอร์รับโหลดไม่ไหว",
          "429 = DNS ชี้ไปเครื่องที่ไม่ทำงาน / 503 = พิมพ์ชื่อซับโดเมนผิดพลาด"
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
          "ปิด Reverse Proxy ชั่วคราว + เปิดพอร์ต :8080 ให้ผู้ใช้เข้าตรง",
          "เปิด Caching พักหน้าอ่านซ้ำ + เปิด Rate Limiting จำกัดคำขอต่อไอพี",
          "ลบระเบียน DNS ของ Proxy-2 ออก + เปลี่ยน TTL ให้สั้นลงเหลือ 1 วิ",
          "สลับโหลดเป็น Single Backend + ปิด Health Check เพื่อลดการตรวจเช็ก"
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
          "VIP 203.0.113.10 ย้ายไปผูก Proxy-2 ได้ในไม่กี่วินาทีโดย DNS ยังชี้เลขเดิม",
          "Keepalived สั่งล้าง DNS Cache ของผู้ให้บริการอินเทอร์เน็ตทั่วประเทศทันที",
          "Proxy-2 จะแปลงคำขอ HTTPS ไปเป็นพอร์ต 8080 และข้ามขั้นตอนถาม DNS ทั้งหมด",
          "เบราว์เซอร์จะสลับไปถาม IP สำรองจากไฟล์คอนฟิกของ web-1..3 โดยอัตโนมัติ"
        ],
        correctIndex: 0,
        explanation: "DNS ยังชี้มาที่ VIP เดิม (203.0.113.10) ตลอดเวลา เมื่อ Proxy-1 ล่ม Keepalived VIP จะสลับไปที่ Proxy-2 ภายในราว 1-3 วินาที จึงไม่ต้องรอ DNS Cache หมดอายุ",
        singleAttempt: true,
        shuffleChoices: true
      }
    ],

    capstone: [
      {
        id: "cap-1",
        prompt: "ส่วนที่ 1: เมื่อผู้ใช้เปิด https://sinfo.rank0tech.ac.th ต้องใช้กลไกใดจากหน้าด่านถึงหลังบ้านจึงจะไม่เปิดช่องโหว่ให้ล่มง่าย",
        options: [
          "ให้ DNS ชี้ตรงเข้า Public IP พอร์ต 5000 ของเครื่อง register-svc แล้วค่อยทำ Rate Limit และแคชภายในตัวแอปเองโดยไม่วาง Proxy",
          "ให้ DNS ชี้ไป VIP ของ Reverse Proxy คู่ แล้วใช้ Routing + Rate Limiting + Load Balancing ส่งต่อเข้าคลัสเตอร์ภายใน",
          "ตั้ง Forward Proxy บนเครื่องผู้ใช้ทุกเครื่องให้ทำ Load Balancing และกรองบอทแทนเซิร์ฟเวอร์ก่อนส่งคำขอเข้าเครื่องหลังบ้านตรง"
        ],
        correctIndex: 1,
        explanation: "DNS ชี้มาที่ VIP ของ Reverse Proxy คู่ช่วยซ่อนพอร์ตหลังบ้าน ป้องกัน SPOF และคัดกรองทราฟฟิกก่อนกระจายโหลดเข้าคลัสเตอร์ภายใน"
      },
      {
        id: "cap-2",
        prompt: "ส่วนที่ 2: หากเกิดเหตุเว็บช้าผิดปกติช่วงเปิดเทอมในระบบจริง ลำดับการไล่หาต้นตอ (Root Cause) แบบเป็นระบบควรเริ่มอย่างไร",
        options: [
          "สั่งรีสตาร์ทเครื่อง web-1..3 และ Reverse Proxy ทุกเครื่องพร้อมกันทันที เพื่อให้ระบบล้างหน่วยความจำก่อนค่อยเปิดดู Log ย้อนหลัง",
          "ตรวจ DNS -> เช็กสถานะ VIP/Reverse Proxy และ Error Code (502/503/429) -> ดู Log/XFF และโหลดของบริการหลังบ้านทีละชั้น",
          "ปิด Edge Cache และปิด Rate Limiting ชั่วคราวทั้งหมด พร้อมเปิดพอร์ตหลังบ้านตรงเพื่อให้ผู้ใช้เข้าถึงเซิร์ฟเวอร์ได้เร็วที่สุด"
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
        label: "การได้ลองทำให้เว็บพังในแคมเปญหลัก แล้วไปไล่แก้ในโหมดเคสปริศนา ช่วยให้จำอาการและสาเหตุได้ดีขึ้นแค่ไหน"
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
            title: "เปิดเว็บ 1 ครั้ง มีการเดินทางไป-กลับหลายชั้น",
            insight: "ช่วงแรกไปถาม DNS แล้วรับเลข IP กลับมา จากนั้นเชื่อมต่อ TCP/TLS และขอหน้าเว็บจากเซิร์ฟเวอร์จนได้ 200 OK"
          },
          {
            triggerObjId: "obj-0-nslookup",
            title: "nslookup คือการเปิดสมุดโทรศัพท์",
            insight: "nslookup ถาม DNS ตรง ๆ ว่าชื่อเว็บนี้อยู่ IP อะไร ตอนนี้ rank0tech.ac.th อยู่ที่ 203.0.113.10"
          },
          {
            triggerObjId: "obj-0-ping",
            title: "ping ใช้เช็กว่าเครื่องตอบกลับไหม (ระดับ ICMP)",
            insight: "ping ส่งแพ็กเก็ต ICMP Echo ไปทดสอบว่าปลายทางเปิดอยู่และไปถึงได้จริง ส่วนรหัสหน้าเว็บอย่าง 200/404/502 ดูได้จากเว็บจำลองหรือ Network Trace"
          }
        ],
        objectives: [
          { id: "obj-0-watch", subPageId: "intro", label: "กดปุ่ม 'ดูการเดินทางของคำขอ' แล้วดูลูกศรไป-กลับบนแผนผัง", act: "learn" },
          { id: "obj-0-nslookup", subPageId: "terminal", label: "ถาม DNS ว่าเว็บอยู่ IP อะไร ด้วยคำสั่ง nslookup rank0tech.ac.th", act: "learn" },
          { id: "obj-0-ping", subPageId: "terminal", label: "ทดสอบว่าเครื่องเซิร์ฟเวอร์ตอบกลับไหม ด้วยคำสั่ง ping rank0tech.ac.th", act: "learn" }
        ],
        subPages: [
          {
            id: "intro",
            label: "1. เปิดเว็บทำงานยังไง",
            kind: "stage-0-intro",
            showHint: true,
            hints: [
              "กดปุ่มสีฟ้า 'ดูการเดินทางของคำขอ' ในกล่องด้านล่างคำอธิบาย แล้วดูจุดที่วิ่งไป-กลับบนแผนผัง"
            ],
            lead: "ก่อนจะเริ่มทำให้ระบบพัง มาดูกันก่อนว่าตอนระบบปกติ การเปิดเว็บ 1 ครั้งมีอะไรเกิดขึ้นบ้าง ด่านนี้ไม่มีอะไรพัง ลองได้สบาย ๆ"
          },
          {
            id: "terminal",
            label: "2. ลองพิมพ์คำสั่งแรก",
            kind: "stage-0-terminal",
            showHint: true,
            hints: [
              "ไม่ต้องพิมพ์เองก็ได้ กดบล็อก nslookup แล้วกดบล็อก rank0tech.ac.th จากนั้นกดปุ่ม 'รัน'",
              "ข้อต่อไปทำแบบเดียวกัน กดบล็อก ping แล้วกดบล็อก rank0tech.ac.th จากนั้นกด 'รัน'",
              "เฉลย: พิมพ์ nslookup rank0tech.ac.th กด Enter แล้วพิมพ์ ping rank0tech.ac.th กด Enter"
            ],
            lead: "เทอร์มินัลคือช่องสำหรับพิมพ์คำสั่งตรวจสอบเครือข่าย ลองใช้ 2 คำสั่งมาตรฐานทีละอัน (หรือกดบล็อกคำสั่งด้านล่างให้ประกอบให้)"
          },
          {
            id: "reflect",
            label: "3. สรุปสิ่งที่ได้",
            kind: "reflect",
            showHint: false,
            hints: [],
            lead: "คุณพร้อมเข้าเวรแล้ว นี่คือ 3 กลไกพื้นฐานที่จะได้ใช้ตลอดเกม",
            cards: [
              {
                title: "IP = บ้านเลขที่ของเครื่อง",
                body: "คอมพิวเตอร์ทุกเครื่องบนเครือข่ายมีเลข IP เช่น 203.0.113.10 (ฝั่งเซิร์ฟเวอร์) และ 198.51.100.42 (Public IP ของผู้ใช้หลังเราเตอร์ NAT) คอมพิวเตอร์คุยกันด้วยตัวเลข ไม่ได้คุยกันด้วยชื่อ"
              },
              {
                title: "DNS + TCP/TLS Handshake ก่อนส่ง HTTP",
                body: "เบราว์เซอร์ถาม IP จาก DNS ก่อน แล้วค่อยจับมือสร้างท่อ TCP และเข้ารหัส TLS 1.3 (สำหรับ HTTPS) ก่อนส่งคำขอ HTTP GET ไปยังเซิร์ฟเวอร์"
              },
              {
                title: "ping เช็กชั้นเครือข่าย ส่วนเว็บจำลองเช็กชั้น HTTP (แผนผังแบบย่อ)",
                body: "ping ตอบด้วย ICMP ให้รู้ว่าเครื่องปลายทางเปิดอยู่และเชื่อมต่อถึง ส่วนรหัส 200 OK หรือ Error หน้าเว็บให้ดูจากเว็บจำลองและ Network Trace (ในด่าน 0 นี้ย่อหน้าด่านและเว็บเป็นกล่อง 'เซิร์ฟเวอร์เว็บ' เดียวก่อนแยก Proxy กับหลังบ้านในด่านถัดไป)"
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
                "แปลงชื่อโดเมนให้เป็นเลข IP ของเซิร์ฟเวอร์",
                "เข้ารหัสข้อมูลคำขอด้วยใบรับรอง HTTPS/TLS",
                "เก็บสำเนาไฟล์รูปและหน้าเว็บไว้ใกล้ผู้ใช้",
                "กระจายคำขอผู้ใช้ไปยังเซิร์ฟเวอร์หลายเครื่อง"
              ],
              correctIndex: 0,
              explanation: "DNS เหมือนสมุดโทรศัพท์ เปลี่ยนชื่อที่คนจำง่าย (rank0tech.ac.th) ให้เป็นตัวเลขที่คอมพิวเตอร์ใช้ (203.0.113.10)",
              singleAttempt: true,
              shuffleChoices: true
            },
            {
              id: "q-0-2",
              question: "ถ้าสั่ง ping rank0tech.ac.th แล้วได้รับคำตอบว่า 64 bytes from 203.0.113.10: icmp_seq=1 ttl=56 time=11.4 ms แปลว่าอะไร",
              choices: [
                "แอปหน้าเว็บตอบกลับด้วย HTTP 200 OK และโหลดไฟล์ HTML ครบทุกส่วนแล้ว",
                "เครื่องปลายทาง 203.0.113.10 เปิดอยู่และตอบกลับได้ในระดับ ICMP",
                "เซิร์ฟเวอร์กำลังรองรับผู้ใช้งานพร้อมกัน 64 คนที่ความเร็ว 11.4 req/s",
                "พอร์ต 443 ของเว็บเซิร์ฟเวอร์กำลังส่งรหัส 404 Not Found กลับมายังเครื่อง"
              ],
              correctIndex: 1,
              explanation: "ping ทำงานบนโปรโตคอล ICMP เพื่อทดสอบว่าไปถึงเครื่องปลายทางไหมและหน่วงกี่มิลลิวินาที (ไม่ใช่วัดรหัส HTTP 200 หรือ 404)",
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
        subtitle: "ทดลองชี้ระเบียน A-Record ในแผง DNS ให้พัง แล้วสังเกตอาการ Timeout",
        metaphor: "DNS เปรียบเสมือนสมุดโทรศัพท์ของอินเทอร์เน็ต ถ้าในสมุดจดเบอร์ของมหาลัยผิด ทุกคนที่โทรหาก็ติดต่อไม่ได้ ทั้งที่มหาลัยยังเปิดอยู่ตามปกติ",
        skippable: true,
        interactionType: "terminal",
        discoveries: [
          {
            triggerObjId: "obj-1-check",
            title: "เช็กค่าตั้งต้นจาก DNS ก่อนปรับระเบียน",
            insight: "ตอนปกติ nslookup และ ping เห็น rank0tech.ac.th ชี้มาที่ 203.0.113.10 อย่างถูกต้อง"
          },
          {
            triggerObjId: "obj-1-crash",
            title: "DNS ชี้ผิด เว็บก็ดับแม้เครื่องจริงยังเปิด",
            insight: "เมื่อแก้ A-Record ของ @ เป็น 203.0.113.99 ซึ่งเป็นเครื่องที่ไม่ทำงาน เบราว์เซอร์และ ping จะรอจน Timeout ทันที (และในโหมดเคสปริศนา INC-01 คุณจะได้เป็นผู้แก้ปัญหานี้กลับมา)"
          }
        ],
        objectives: [
          { id: "obj-1-check", subPageId: "sabotage", label: "ตรวจสถานะปกติด้วย nslookup rank0tech.ac.th หรือ ping rank0tech.ac.th", act: "learn" },
          { id: "obj-1-crash", subPageId: "sabotage", label: "กด Edit ระเบียน @ ในแผง DNS Management แก้เป็น 203.0.113.99 แล้ว Save จากนั้นทดสอบด้วย ping หรือรีโหลดเว็บจำลอง", act: "sabotage" }
        ],
        subPages: [
          {
            id: "sabotage",
            label: "1. ชี้ DNS ให้พัง",
            kind: "stage-1-sabotage",
            showHint: true,
            inquiryPrompt: "ลองใช้แผง DNS Management ชี้ระเบียน A ของ @ ไปยัง 203.0.113.99 แล้วดูผลบนแผนผังและมินิเบราว์เซอร์",
            hints: [
              "เริ่มจากพิมพ์ `nslookup rank0tech.ac.th` หรือ `ping rank0tech.ac.th` ในเทอร์มินัลเพื่อเช็กค่าก่อนพัง",
              "ในกล่อง DNS management ด้านบน กดปุ่ม Edit ที่แถว `A | @` เปลี่ยน IPv4 address เป็น `203.0.113.99` แล้วกด Save",
              "หลัง Save แล้ว กด `โหลดซ้ำ` ที่มินิเบราว์เซอร์ หรือรัน `ping rank0tech.ac.th` เพื่อจับอาการ Timeout เข้า Crash Logbook"
            ],
            lead: "ในโลกจริงเราแก้ DNS บนหน้าแดชบอร์ดอย่าง Cloudflare ไม่ใช่พิมพ์คำสั่งในเทอร์มินัล ลองเช็กค่าตั้งต้นด้วย nslookup/ping แล้วแก้ A-Record ของ @ ให้ชี้ผิดไป 203.0.113.99 เพื่อดูอาการเว็บล่ม"
          },
          {
            id: "reflect",
            label: "2. สรุปจากสิ่งที่ลอง",
            kind: "reflect",
            showHint: false,
            hints: [],
            lead: "สรุปสิ่งที่คุณค้นพบจากการทำ DNS ชี้ผิดเครื่อง",
            cards: [
              {
                title: "บทบาทของ DNS",
                body: "เมื่อผู้ใช้พิมพ์ rank0tech.ac.th เครื่องจะถาม DNS ก่อนเสมอว่าต้องไปที่ IP ไหน ถ้า DNS ตอบผิด ทุกขั้นหลังจากนั้นก็พังตาม"
              },
              {
                title: "ทำไมแก้ DNS ผิดถึงพังทั้งเว็บ",
                body: "หากผู้ดูแลแก้ A-Record ผิดไปชี้ 203.0.113.99 ซึ่งไม่มีเครื่องทำงานอยู่ เบราว์เซอร์จะรอจนหมดเวลา (ERR_CONNECTION_TIMED_OUT) ทั้งที่เครื่องจริง 203.0.113.10 ยังเปิดปกติ ส่วนวิธีแก้จะได้ลงมือจริงในเคส INC-01"
              }
            ]
          },
          {
            id: "quiz",
            label: "3. ทดสอบความเข้าใจ",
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
                "คำขอวิ่งไปเครื่องที่ไม่ทำงาน ทำให้เปิดเว็บไม่ขึ้นและ Timeout",
                "เบราว์เซอร์จะเชื่อมต่อสำเร็จแต่ขึ้น 404 Not Found บนหน้าแรกแทน",
                "DNS Resolver จะสลับกลับมาใช้ 203.0.113.10 เองภายในหนึ่งวินาที",
                "กระทบเฉพาะซับโดเมน library.rank0tech.ac.th ส่วนหน้าแรกยังเปิดได้"
              ],
              correctIndex: 0,
              explanation: "เมื่อ DNS ตอบไอพีผิดตั้งแต่ด่านแรก เบราว์เซอร์จะส่งคำขอไปผิดเครื่อง ทำให้ติดต่อบริการจริงไม่ได้เลย",
              singleAttempt: true,
              shuffleChoices: true
            },
            {
              id: "q-1-2",
              question: "เครื่องมือใดใช้ตรวจสอบว่าชื่อโดเมน rank0tech.ac.th กำลังถูกแปลงเป็นเลขไอพีใด",
              choices: [
                "ปุ่มรีโหลดหน้าเว็บเพื่อดูรหัสสถานะ HTTP",
                "ตรวจค่า X-Forwarded-For ใน Network Trace",
                "คำสั่ง nslookup rank0tech.ac.th หรือ dig",
                "เปิดดูไฟล์ nginx.conf ในส่วน proxy_pass"
              ],
              correctIndex: 2,
              explanation: "nslookup และ dig ใช้ถาม DNS โดยตรงว่าชื่อโดเมนนี้แปลงเป็นเลข IP ใดอยู่ ส่วนการแก้ระเบียนทำผ่าน DNS Management Panel",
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
        title: "พาธไม่พบ 404 กับพอร์ตปิด 502",
        subtitle: "ทดลองดับบริการหลังบ้านและเปิดพาธที่พัง เพื่อแยกรหัส 404 และ 502 ด้วยตาตัวเอง",
        metaphor: "หากให้เซิร์ฟเวอร์เป็นตึก ห้องต่าง ๆ คือ Port และแฟ้มเอกสารในห้องคือ Path ถ้าเข้าไปในห้องที่เปิดอยู่แต่หาแฟ้มไม่เจอจะได้ 404 แต่ถ้าห้องนั้นปิดประตูไม่มีคนรับสายจะได้ 502",
        skippable: true,
        interactionType: "terminal",
        discoveries: [
          {
            triggerObjId: "obj-2-old",
            title: "อาการ 502 Bad Gateway จากพอร์ตที่ปิด",
            insight: "หน้า /old-service ส่งต่อไปที่ 10.0.1.99:9999 ที่ปิดอยู่ Proxy จึงตอบ 502 เพราะคุยกับหลังบ้านไม่ได้"
          },
          {
            triggerObjId: "obj-2-404",
            title: "อาการ 404 Not Found ต่างจาก 502",
            insight: "เมื่อเรียก /secret-page เซิร์ฟเวอร์ main-web:3000 ยังออนไลน์อยู่ แต่ตอบ 404 เพราะไม่พบหน้านั้น"
          },
          {
            triggerObjId: "obj-2-crash",
            title: "ดับ main-web (:3000) เว็บล่มทั้งหน้าหลัก (502)",
            insight: "แม้เครื่องโฮสต์ยังตอบ ping (ICMP) อยู่ แต่พอปิดโพรเซสพอร์ต :3000 Proxy จะพ่น 502 Bad Gateway ทันที"
          }
        ],
        objectives: [
          { id: "obj-2-old", subPageId: "sabotage", label: "เปิด /old-service ในเว็บจำลองเพื่อจับอาการ 502 Bad Gateway", act: "sabotage" },
          { id: "obj-2-404", subPageId: "sabotage", label: "เปิด /secret-page ในเว็บจำลองเพื่อเทียบอาการ 404 Not Found", act: "sabotage" },
          { id: "obj-2-crash", subPageId: "sabotage", label: "กดปิด main-web (:3000) แล้วกดโหลดซ้ำหน้าหลักในเว็บจำลองให้ขึ้น 502", act: "sabotage" }
        ],
        subPages: [
          {
            id: "sabotage",
            label: "1. ชน 404 และดับพอร์ต 502",
            kind: "stage-2-sabotage",
            showHint: true,
            inquiryPrompt: "ลองสลับพาธ /old-service, /secret-page และลองปิด main-web (:3000) เพื่อเทียบผลบนเว็บจำลองกับ ping",
            hints: [
              "กดปุ่มทางลัดพาธ `/old-service` (ดู 502 เฉพาะจุด) และ `/secret-page` (ดู 404) แล้วสังเกตมินิเบราว์เซอร์",
              "กดปุ่ม 'ปิด main-web (:3000) ชั่วคราว' แล้วลองกด `โหลดซ้ำ` ที่มินิเบราว์เซอร์ (และลองรัน `ping rank0tech.ac.th` ดูความต่าง)",
              "เฉลย: ทดสอบ `/old-service`, `/secret-page` แล้วปิด `main-web (:3000)` จากนั้นกดโหลดซ้ำที่หน้า `/` ในมินิเบราว์เซอร์"
            ],
            lead: "ทดลองให้ครบทั้ง 2 อาการ: (1) เปิดพาธที่ปิดพอร์ตหรือไม่มีไฟล์บนมินิเบราว์เซอร์ (2) ปิดบริการ main-web (:3000) แล้วรีโหลดเพื่อดู 502 ทั้งหน้าหลัก"
          },
          {
            id: "reflect",
            label: "2. สรุปจากสิ่งที่ลอง",
            kind: "reflect",
            showHint: false,
            hints: [],
            lead: "สรุปรูปแบบรหัส HTTP และความต่างระหว่าง Network (ICMP) กับ Port (HTTP)",
            cards: [
              {
                title: "เลข Port แยกบริการในเครื่องเดียว",
                body: "พอร์ต 80/443 ใช้รับทราฟฟิกหน้าเว็บหลัก ส่วนหลังบ้านอาจรันอยู่ที่พอร์ต 3000, 4000, 5000 แยกตามระบบ"
              },
              {
                title: "404 vs 502 และทำไม ping ยังผ่านตอนเกิด 502",
                body: "404 คือระบบยังคุยกันได้แต่ไม่มีพาธนั้น ส่วน 502 คือพอร์ตหลังบ้านปิด (แม้เครื่องปลายทางยังตอบ ping บน ICMP อยู่ก็ตาม)"
              }
            ]
          },
          {
            id: "quiz",
            label: "3. ทดสอบความเข้าใจ",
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
                "ผู้ใช้พิมพ์ชื่อพาธ URL ที่ไม่มีไฟล์อยู่บนเซิร์ฟเวอร์หลัก",
                "คำขอเข้ามาเกินขีดจำกัด Rate Limit ของระบบป้องกันหน้าด่าน",
                "Proxy ติดต่อหลังบ้านไม่ได้เพราะบริการดับหรือชี้ผิดพอร์ต",
                "ใบรับรอง HTTPS/TLS ที่หน้าด่านหมดอายุจนจับมือไม่สำเร็จ"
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
        subtitle: "ทดลองยิงตรงเข้าหลังบ้านที่เปิดโล่ง (DNS only / ไร้ Reverse Proxy) แล้วจำแนกบทบาท Proxy",
        metaphor: "Forward Proxy จึงเหมือนกับเลขาส่วนตัวของผู้ใช้ ส่วน Reverse Proxy นั้นเหมือนพนักงานประชาสัมพันธ์หน้าตึกที่คอยอยู่รับหน้าและบังห้องทำงานหลังบ้าน",
        skippable: false,
        interactionType: "proxy-placement",
        discoveries: [
          {
            triggerObjId: "obj-3-expose",
            title: "ไม่มี Reverse Proxy = Origin 203.0.113.11:3000 เปิดโล่ง",
            insight: "เมื่อยิงตรงเข้า IP เป้าหมายโดยไม่มี Reverse Proxy คั่นกลาง บอทจะถล่มพอร์ต :3000 จนล่ม 503 ทันที"
          },
          {
            triggerObjId: "obj-3-match",
            title: "แยกบทบาทระบบจริง 4 เคสได้คล่อง",
            insight: "แยกออกแล้วว่าเครื่องมือฝั่งผู้ใช้คือ Forward/Client Side ส่วนหน้าเว็บมหาลัยและ CDN คือ Reverse Proxy"
          }
        ],
        objectives: [
          { id: "obj-3-expose", subPageId: "sabotage", label: "ยิงตรงเข้า Public IP ของ Origin (203.0.113.11:3000) ขณะยังไม่วาง Reverse Proxy จนเกิด 503", act: "sabotage" },
          { id: "obj-3-match", subPageId: "matching", label: "จำแนกสถานการณ์ใช้งาน Forward กับ Reverse Proxy ให้ครบ 4 ข้อ", act: "learn" }
        ],
        subPages: [
          {
            id: "sabotage",
            label: "1. ยิงหลังบ้านเปิดโล่ง",
            kind: "stage-3-sabotage",
            showHint: true,
            inquiryPrompt: "สังเกตแถบสีแดงบนแผนผังเมื่อจำลองตัด Proxy-1 ออกให้เข้าถึง 203.0.113.11:3000 ได้ตรง แล้วกดปุ่มยิงโจมตี",
            hints: [
              "ด่านนี้จำลองสถานการณ์ที่ตัด Reverse Proxy ออก (เหมือนโหมด DNS only / เปิด Public IP 203.0.113.11:3000 ตรงสู่ภายนอก)",
              "กดปุ่ม 'ยิงตรงเข้า IP เป้าหมาย (203.0.113.11:3000)' เพื่อดูอาการ 503 Origin Flooded"
            ],
            lead: "ด่านนี้จำลองเหตุการณ์ที่ยังไม่มี Reverse Proxy กั้นหน้า ทำให้ Public IP 203.0.113.11:3000 (หรือ port-forward เข้า Origin) เปิดโล่งสู่ภายนอก ลองยิงโจมตีตรงเพื่อดูผลลัพธ์"
          },
          {
            id: "matching",
            label: "2. จำแนกบทบาท 4 เคส",
            kind: "stage-3-matching",
            showHint: true,
            inquiryPrompt: "ดูว่าระบบนั้นตั้งขึ้นมาเพื่อดูแลฝั่งคนเปิดเว็บหรือฝั่งเซิร์ฟเวอร์ผู้ให้บริการ",
            hints: [
              "แนวคิด: ถามตัวเองว่ากลไกนั้นตั้งขึ้นเพื่อ 'ปกป้อง/ซ่อนตัวคนใช้งาน' หรือ 'ปกป้อง/รับหน้าแทนเซิร์ฟเวอร์'",
              "จุดสังเกต: เครื่องมือฝั่งผู้ใช้/หอพักดูแลคนใช้งานขาออก ส่วนหน้าเว็บมหาลัยและ CDN อยู่หน้าฝั่งเซิร์ฟเวอร์",
              "เฉลย: Proxy ในเบราว์เซอร์ = Forward, หอพัก/องค์กร = Forward, หน้าเว็บมหาลัย = Reverse, CDN = Reverse"
            ],
            lead: "เลือกประเภท Proxy ที่ถูกต้องให้กับระบบจริงทั้ง 4 สถานการณ์ (ทำครบทุกข้อเพื่อเปิดหน้าถัดไป)",
            cards: [
              { id: "vpn", title: "Proxy ในเบราว์เซอร์ (HTTP/SOCKS) สำหรับซ่อน IP เครื่องตัวเองเวลาใช้ Wi-Fi สาธารณะ", expected: "forward" },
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
                title: "Forward Proxy (HTTP / SOCKS5 และหมายเหตุเรื่อง VPN)",
                body: "Forward Proxy ฝั่งผู้ใช้มีทั้ง HTTP Proxy (Layer 7 ใช้คำสั่ง CONNECT สร้างท่อสำหรับ HTTPS) และ SOCKS5 (Layer 5 Session ส่งผ่าน TCP/UDP ได้ทุกโปรโตคอล) ส่วน VPN ทำงานระดับ Network/Tunnel Layer ครอบทราฟฟิกทั้งเครื่อง"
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
                "Forward Proxy ใช้กรองเฉพาะ Wi-Fi มือถือ ส่วน Reverse Proxy ใช้เฉพาะเครือข่ายแลน",
                "Forward Proxy ยืนแทนฝั่งผู้ใช้ ส่วน Reverse Proxy รับหน้าแทนฝั่งเซิร์ฟเวอร์",
                "Forward Proxy ทำหน้าที่แจกโหลดเว็บหลังบ้าน ส่วน Reverse Proxy ทำหน้าที่แปลงชื่อ DNS",
                "Forward Proxy รองรับเฉพาะ HTTP เปลือย ส่วน Reverse Proxy รองรับเฉพาะโปรโตคอล ICMP"
              ],
              correctIndex: 1,
              explanation: "จุดยืนต่างกัน: Forward อยู่หน้าผู้ใช้เพื่อคุม/ซ่อนขาออก ส่วน Reverse อยู่หน้าเซิร์ฟเวอร์เพื่อบังและดูแลทราฟฟิกขาเข้า",
              singleAttempt: true,
              shuffleChoices: true
            },
            {
              id: "q-3-2",
              question: "เหตุใดมหาลัยไม่ควรเปิดให้ผู้ใช้งานเชื่อมต่อเข้า Public IP/Port ของแอปโดยตรง (เช่น 203.0.113.11:3000)",
              choices: [
                "เพราะเบราว์เซอร์สมัยใหม่ไม่อนุญาตให้เชื่อมต่อด้วยเลข IP และพอร์ตโดยตรง",
                "เพราะหลังบ้านถูกยิงตรงได้โดยไม่มีตัวกรอง แคช หรือกระจายโหลดคั่นหน้า",
                "เพราะเลข IP 203.0.113.11:3000 ไม่สามารถส่งคำขอผ่าน DNS Resolver ได้",
                "เพราะพอร์ต 3000 ของแอปพลิเคชันรองรับเฉพาะการส่งแพ็กเก็ต ping เท่านั้น"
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
                "ทั้ง Forward และ Reverse Proxy คุมเฉพาะทราฟฟิกขาเข้าสู่ฐานข้อมูลภายในองค์กรโดยไม่ผ่านเครือข่ายภายนอก",
                "Forward Proxy อยู่หน้า Origin เพื่อแคชรูปภาพขาเข้า ส่วน Reverse Proxy อยู่ในเบราว์เซอร์เพื่อคุมขาออก",
                "Forward Proxy คุมทราฟฟิกขาออกแทนฝั่งผู้ใช้ ส่วน Reverse Proxy คุมทราฟฟิกขาเข้าแทนฝั่งเซิร์ฟเวอร์",
                "Forward Proxy ทำหน้าที่สร้างใบรับรอง TLS ฝั่งเว็บ ส่วน Reverse Proxy ใช้เฉพาะเครือข่ายปิดภายในหอพัก"
              ],
              correctIndex: 2,
              explanation: "Forward Proxy จัดการคำขอขาออกของกลุ่มผู้ใช้ (เช่น Proxy องค์กรหรือหอพัก ส่วน VPN อยู่ฝั่งผู้ใช้เหมือนกันแต่ทำงานระดับ Network/Tunnel Layer) ส่วน Reverse Proxy ยืนหน้า Origin เพื่อรับคำขอขาเข้าจากผู้ใช้ทั่วอินเทอร์เน็ต",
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
        subtitle: "ตั้งค่า Nginx proxy_pass พลาดให้ซับโดเมนพ่น 502 และทดสอบกับดัก 429 Self-Ban เมื่อลืม X-Forwarded-For",
        metaphor: "Proxy ก็เหมือนคนกลางหน้าประตูที่คอยรับซองคำขอจากทุกคนแล้วส่งต่อในชื่อตัวเอง หากไม่แปะชื่อคนส่งจริงไว้ด้วย เวลามีคนป่วนระบบหลังบ้านก็จะเผลอแบน Proxy เสียเอง",
        skippable: false,
        interactionType: "nginx-config",
        discoveries: [
          {
            triggerObjId: "obj-4-crash",
            title: "ท่อชี้ผิดพอร์ต = 502 เฉพาะซับโดเมน",
            insight: "แม้หน้าหลัก rank0tech.ac.th ยังตอบ 200 OK แต่พอชี้ sinfo.rank0tech.ac.th ไป offline-node:9999 ระบบลงทะเบียนจะพ่น 502 ทันที (และใน INC-02 คุณจะได้แก้กลับ)"
          },
          {
            triggerObjId: "obj-4-xff-crash",
            title: "ลืม X-Forwarded-For = แบน Proxy ตัวเอง 429",
            insight: "ถ้า Proxy ไม่ส่งไอพีจริงของผู้ใช้ต่อ ระบบ Rate Limit จะเห็นทุกคำขอเป็น 10.0.1.2 แล้วสั่งแบน Proxy ยกมหาลัย (และใน INC-03 คุณจะได้ใช้ตัวประกอบคำสั่ง XFF แก้กลับ)"
          }
        ],
        objectives: [
          { id: "obj-4-crash", subPageId: "nginx", label: "แก้ proxy_pass ในบล็อกซับโดเมน (เช่น sinfo) ให้ชี้ไป IP/พอร์ตที่ไม่มีบริการตอบรับ (เช่น offline-node:9999 หรือ 10.10.10.2) แล้ว Reload จนได้ 502 Bad Gateway", act: "sabotage" },
          { id: "obj-4-xff-crash", subPageId: "xff", label: "เปิด Rate Limit ขณะที่ X-Forwarded-For ยังไม่ตั้งค่า เพื่อให้ระบบติด 429 Proxy Self-Ban", act: "sabotage" }
        ],
        subPages: [
          {
            id: "nginx",
            label: "1. ทำซับโดเมนพัง 502",
            kind: "stage-4-nginx",
            showHint: true,
            inquiryPrompt: "คลิกเลือกซับโดเมนเพื่อยิงทดสอบ 200 OK จากนั้นแก้ proxy_pass ให้ชี้ไป IP หรือพอร์ตที่ไม่มีเครื่องตอบรับ (เช่น 10.10.10.2–255, register-svc:9999 หรือ offline-node:9999)",
            hints: [
              "ตอนนี้ทั้ง 3 server_name ชี้ถูกบริการอยู่แล้ว (200 OK) ลองคลิกเลือกซับโดเมนด้านบน หรือแก้ไขในไฟล์ nginx.conf ด้านล่างได้เลย",
              "แก้ proxy_pass ของบล็อก sinfo.rank0tech.ac.th (หรือบล็อกอื่น) เป็น IP/พอร์ตที่ไม่มีบริการ เช่น `proxy_pass http://10.10.10.5;` หรือ `proxy_pass http://offline-node:9999;` (อย่าลืมเครื่องหมาย ;)",
              "หรือกดปุ่ม 'สุ่ม IP พัง (10.10.10.x)' เพื่อแทรก IP ที่ไม่มีจริงลงในบล็อก แล้วกด 'Reload Nginx & ยิงทดสอบ' เพื่อดูอาการ 502 เฉพาะซับโดเมน"
            ],
            lead: "ระบบ Virtual Host ตอนนี้ปกติดีทั้ง 3 ซับโดเมน ลองคลิกยิงทดสอบแต่ละซับโดเมน แล้วแก้ proxy_pass ให้ชี้ไป IP หรือพอร์ตที่ไม่มีบริการ (เช่น http://10.10.10.2; ถึง .255, :9999 หรือ offline-node:9999) เพื่อทำให้พัง 502"
          },
          {
            id: "xff",
            label: "2. กับดัก 429 Self-Ban",
            kind: "stage-4-xff",
            showHint: true,
            inquiryPrompt: "ดูไฟล์คอนฟิกที่ขาด X-Forwarded-For แล้วกดเปิด Rate Limit เพื่อสังเกตอาการ 429 พร้อมกันทั้งเว็บ",
            hints: [
              "สังเกตในกรอบ location / ด้านล่าง ยังไม่มีคำสั่ง `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`",
              "กดปุ่ม 'เปิด Rate Limit + ยิงทดสอบ' เพื่อดูว่าพอหลังบ้านเห็นทุกคำขอเป็น IP ของ Proxy (10.0.1.2) จะเกิด 429 อย่างไร (วิธีประกอบคำสั่งแก้จะได้ลองในคดี INC-03)"
            ],
            lead: "ลองเปิด Rate Limit เพื่อกันบอทในขณะที่ Nginx ยังลืมใส่ Header X-Forwarded-For แล้วดูผลบนมินิเบราว์เซอร์"
          },
          {
            id: "reflect",
            label: "3. สรุปจากสิ่งที่ลอง",
            kind: "reflect",
            showHint: false,
            hints: [],
            lead: "สรุปกลไก Routing และ Header X-Forwarded-For จากเหตุการณ์ 502 และ 429 ที่คุณทำพัง",
            cards: [
              {
                title: "Virtual Host ด้วย server_name & proxy_pass",
                body: "Nginx แยกซับโดเมน `rank0tech.ac.th` ไปหน้าหลัก (:3000), `library.rank0tech.ac.th` ไปห้องสมุด (:4000), `sinfo.rank0tech.ac.th` ไปลงทะเบียน (:5000) ถ้าตั้งชี้ผิดหรือชี้โหนดที่หยุดทำงานจะพ่น 502 ทันที"
              },
              {
                title: "กับดัก 429 Proxy Self-Ban (ขาด XFF และ trusted proxy)",
                body: "ถ้า Proxy (IP ฝั่งใน 10.0.1.2) ส่งคำขอเข้าหลังบ้านโดยไม่แนบ `X-Forwarded-For` หลังบ้านจะเห็นทุกคำขอมาจาก 10.0.1.2 ตัวเดียวจนแบนพร้อมกัน (พร้อมควรแนบ `X-Forwarded-Proto: https` เมื่อทำ TLS Offload และตั้ง `trusted proxy` / `real_ip` เฉพาะไอพี Proxy เพราะ Header XFF จากภายนอกปลอมได้)"
              },
              {
                title: "ท่อส่งคำขอ 4 ชั้น & การแก้จริงในโหมดเคสปริศนา",
                body: "Proxy สมัยใหม่แบ่งงานเป็น EntryPoints (พอร์ต 80/443) -> Routers (ตรวจ Host/Path) -> Middlewares (Header/Auth/บีบอัด/Rate Limit) -> Services และคุณจะได้ฝึกแก้ `server_name` กับ `X-Forwarded-For` จริงในเคส INC-02 และ INC-03"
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
              question: "ในด่านที่ 4 เมื่อเปิด Rate Limit ทั้งที่ Nginx ยังขาด Header X-Forwarded-For เหตุใดผู้ใช้ปกติทุกคนจึงโดน 429 พร้อมกันทั้งเว็บ",
              choices: [
                "หลังบ้านเห็นทุกคำขอมาจากไอพี Proxy (10.0.1.2) ตัวเดียว พอเกินโควตาจึงแบนพร้อมกัน",
                "DNS เปลี่ยน A-Record ของ rank0tech.ac.th ไปชี้ 203.0.113.99 จนทุกคนโดนบล็อกพร้อมกัน",
                "Nginx เปิด Rate Limit แล้วปิดพอร์ต main-web:3000 ทำให้คำขอทุกเส้นทางตีกลับเป็น 429",
                "เบราว์เซอร์ของผู้ใช้สลับไปใช้ Forward Proxy เดียวกันเองเมื่อตรวจพบว่าไม่มี Header XFF"
              ],
              correctIndex: 0,
              explanation: "เมื่อ Reverse Proxy ไม่ส่งต่อ Header X-Forwarded-For หลังบ้านจะเห็นทุกคำขอเป็นไอพีฝั่งในของ Proxy (10.0.1.2) ตัวเดียว ทำให้สั่งแบนผู้ใช้ทุกคนพร้อมกัน (และต้องตั้ง trusted proxy / real_ip ฝั่งหลังบ้านด้วย วิธีใส่คำสั่งแก้จะได้ลงมือในเคส INC-03)",
              singleAttempt: true,
              shuffleChoices: true
            },
            {
              id: "q-4-2",
              question: "ในแผนผัง Routing ของ Nginx ถ้าตั้ง server_name library.rank0tech.ac.th และ sinfo.rank0tech.ac.th ให้ชี้ไปที่ library-svc:4000 ทั้งคู่ จะเกิดผลลัพธ์ใด",
              choices: [
                "ผู้ใช้ที่เปิด sinfo.rank0tech.ac.th จะถูกส่งไปแสดงผลบริการห้องสมุดแทน",
                "Nginx จะปฏิเสธการ Reload คอนฟิกและคืนรหัส 502 ให้ทุกซับโดเมนพร้อมกัน",
                "พอร์ต 4000 จะแยกคำขอลงทะเบียนส่งต่อไปยัง register-svc:5000 ให้อัตโนมัติ",
                "DNS Resolver จะเปลี่ยนไอพีของ sinfo.rank0tech.ac.th ให้ตรงกับพอร์ต 5000"
              ],
              correctIndex: 0,
              explanation: "Nginx ส่งคำขอตาม proxy_pass ที่ระบุในแต่ละ server_name ดังนั้นหากกำหนดปลายทางผิด ทราฟฟิกของ sinfo.rank0tech.ac.th ก็จะถูกส่งไปผิดบริการ",
              singleAttempt: true,
              shuffleChoices: true
            },
            {
              id: "q-4-3",
              question: "จากที่คุณแก้ proxy_pass ของบล็อก sinfo.rank0tech.ac.th ให้ชี้ไป offline-node:9999 แล้ว Reload เหตุใดจึงขึ้น 502 เฉพาะหน้าลงทะเบียน ขณะที่ rank0tech.ac.th ยังเปิดได้ 200 OK",
              choices: [
                "แต่ละบล็อก server_name ส่งต่อไปยังบริการหลังบ้านแยกกัน หน้าหลักจึงยังวิ่งไป main-web:3000 ปกติ",
                "หน้าหลัก rank0tech.ac.th ถูกเก็บแคชไว้ใน DNS A-Record จึงเปิดได้โดยไม่ต้องวิ่งผ่าน Nginx Proxy",
                "Nginx ใช้บล็อก main-web:3000 เป็นค่าสำรองให้อัตโนมัติเฉพาะโดเมนหลักที่ไม่มีชื่อซับโดเมนนำหน้า",
                "โดเมนหลัก rank0tech.ac.th เชื่อมต่อตรงเข้าเบราว์เซอร์โดยไม่ต้องอาศัยพอร์ตของแอปพลิเคชันหลังบ้าน"
              ],
              correctIndex: 0,
              explanation: "Virtual Host ของ Nginx แยกเส้นทางตาม server_name ทำให้เมื่อ proxy_pass ของ sinfo.rank0tech.ac.th ชี้ไปโหนดที่หยุดทำงาน ความเสียหายแบบ 502 จึงเกิดเฉพาะซับโดเมนนั้น",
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
        title: "คอขวด 6 req/s และบอทถล่ม 12 req/s",
        subtitle: "ยิงโหลด 6 req/s ชนคอขวดเครื่องเดียว ปิดโหนดตอนไร้ Health Check และปล่อยบอทถล่มจนคลัสเตอร์ล่มเป็นลูกโซ่",
        metaphor: "ลองนึกถึงโต๊ะลงทะเบียนเรียน ถ้าเปิดแค่โต๊ะเดียวคนก็จะล้นจนรับไม่ไหว (503) พอเปิดเพิ่มเป็น 3 โต๊ะแล้วโต๊ะที่ 2 เสีย ก็ต้องกันคนไม่ให้ไปต่อแถว (Health Check) และมีคนช่วยคัดกรองหน้าประตูเวลาโดนบอทยิงถล่ม",
        skippable: false,
        interactionType: "traffic-sim",
        discoveries: [
          {
            triggerObjId: "obj-5-overload",
            title: "Single Backend เกิดคอขวด 503",
            insight: "เมื่อเท 6 req/s ลง web-1 เครื่องเดียว (รับไหว 4 req/s) แถบโหลดจะพุ่งแดงและตอบ 503 ทั้งที่ web-2 และ web-3 ว่าง 0%"
          },
          {
            triggerObjId: "obj-5-hc-crash",
            title: "ไม่มี Health Check = ส่งคำขอเข้าโหนดที่หยุดทำงาน (502)",
            insight: "พอ web-2 หยุดทำงานโดยไม่มี Health Check โหลด 1 ใน 3 ยังถูกส่งไปเครื่องที่ดับ ทำให้เกิด 502 Intermittent"
          },
          {
            triggerObjId: "obj-5-bot-crash",
            title: "บอทถล่ม 12 req/s ล่มยกคลัสเตอร์ (503)",
            insight: "แม้มีครบ 3 เครื่อง แต่ถ้าไม่มี Caching และ Rate Limiting ที่หน้าด่าน บอท +12 req/s จะลากทั้งคลัสเตอร์ชน 503"
          }
        ],
        objectives: [
          { id: "obj-5-overload", subPageId: "overload", label: "สลับโหมดจาก Round Robin เป็น Single Backend เพื่อจำลองคอขวด web-1 ล้น 503", act: "sabotage" },
          { id: "obj-5-hc-crash", subPageId: "cascade", label: "ขณะปิด Health Check ให้ปิด web-2 (คลิกบน SVG หรือปุ่ม) เพื่อดู Error 502 สลับเข้าได้", act: "sabotage" },
          { id: "obj-5-bot-crash", subPageId: "cascade", label: "กดปล่อย Bot Flood (+12 req/s) ตอนปิด Cache และ Rate Limit จนคลัสเตอร์ล่ม 503", act: "sabotage" }
        ],
        subPages: [
          {
            id: "overload",
            label: "1. ทำคอขวด 503",
            kind: "stage-5-overload",
            showHint: true,
            inquiryPrompt: "ดูโหลด 2/4 req/s บนทั้ง 3 เครื่องในโหมด Round Robin แล้วลองสลับเป็น Single Backend เพื่อสร้างคอขวด",
            hints: [
              "ตอนนี้ระบบกำลังกระจายโหลด 6 req/s ออก 3 เครื่อง (เครื่องละ 2/4 req/s สีเขียว)",
              "กดปุ่ม 'Single Backend (1 เครื่อง : คอขวด 503)' เพื่อรวมโหลดทั้งหมดไปที่ web-1 จนเกินเพดาน 4 req/s"
            ],
            lead: "ระบบตอนนี้กระจายโหลดด้วย Round Robin อย่างสมดุล ลองสลับกลับเป็น Single Backend เพื่อดูว่าแค่ทราฟฟิกปกติ 6 req/s ก็ล่มได้ถ้าไม่กระจายโหลด"
          },
          {
            id: "cascade",
            label: "2. ดับโหนด & บอทถล่ม",
            kind: "stage-5-cascade",
            showHint: true,
            inquiryPrompt: "ลองปิด web-2 ตอนไม่มี Health Check จากนั้นปล่อย Bot Flood (+12 req/s) ชนคลัสเตอร์ที่ไร้เกราะ",
            hints: [
              "1) กด 'ปิด web-2' (หรือคลิกที่กล่อง web-2 บน SVG) เพื่อดูอาการ 502 เพราะไม่มี Health Check ตัดออก",
              "2) กด 'ปล่อย Bot Flood (+12 req/s)' เพื่ออัดทราฟฟิกรวม 18 req/s ทะลุเพดาน 12 req/s ของทั้ง 3 เครื่องจนเกิด 503"
            ],
            lead: "ลองจำลองจุดพัง 2 แบบที่มักเกิดช่วงเปิดเทอม: ปิด web-2 ตอนไม่มี Health Check และปล่อย Bot Flood ชนหน้าด่านที่ยังไร้ Cache/Rate Limit"
          },
          {
            id: "reflect",
            label: "3. สรุปจากสิ่งที่ลอง",
            kind: "reflect",
            showHint: false,
            hints: [],
            lead: "สรุปกลไกป้องกันคอขวดและบอทที่ต้องใช้ในโลกจริง (จะได้กู้จริงในเคส INC-04 และ INC-05)",
            cards: [
              {
                title: "Load Balancing & Health Check",
                body: "Round Robin สลับส่งคำขอให้ web-1..3 (รวมจุ 12 req/s) และ Health Check จะตัดโหนดที่หยุดทำงานออกจากวงหมุนเพื่อลด 502"
              },
              {
                title: "Bot Flood, Caching & TLS 1.3 Termination",
                body: "Caching + Rate Limiting ช่วยรับหน้าอ่านซ้ำและตัดบอทที่หน้าด่าน ส่วน SSL/TLS Termination ที่ใช้มาตรฐาน TLS 1.2 และ TLS 1.3 (เลิกใช้ SSL 2.0/3.0 และ TLS 1.0/1.1 แล้ว) ช่วยประหยัด CPU หลังบ้าน"
              },
              {
                title: "CDN, GSLB, WAF & Compression",
                body: "Reverse Proxy สมัยใหม่ยังทำ CDN Edge แคชไฟล์ใกล้ผู้ใช้, GSLB เลือกศูนย์ข้อมูลที่ใกล้ที่สุด, บีบอัด Gzip/Brotli ลดแบนด์วิดท์ และกรอง SQLi/XSS ด้วย WAF (Layer 7)"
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
              id: "q-5-1",
              question: "หากเปิด Round Robin ไว้ 3 เครื่อง แต่ไม่เปิด Health Check เมื่อ web-2 ดับลงจะเกิดอะไรขึ้น",
              choices: [
                "คลัสเตอร์จะย้ายโหลดทั้งหมดไป web-1 และ web-3 อัตโนมัติโดยไม่มีใครเจอ 502",
                "Proxy ยังวนส่ง 1 ใน 3 ของคำขอไปที่ web-2 ที่ดับอยู่ จนบางคำขอได้ 502",
                "DNS จะถอด IP ของ web-2 ออกจากระเบียน A-Record เพื่อกันคำขอวิ่งเข้าเครื่องดับ",
                "Reverse Proxy จะปิดตัวเองตามไปด้วยเพื่อป้องกันการส่งคำขอไปยังพอร์ตที่ปิด"
              ],
              correctIndex: 1,
              explanation: "ถ้าไม่มี Health Check ตัว Load Balancer จะไม่รู้ว่า web-2 หยุดทำงาน จึงยังวนส่งคำขอ 1 ใน 3 ไปที่เครื่องนั้น",
              singleAttempt: true,
              shuffleChoices: true
            },
            {
              id: "q-5-2",
              question: "ในด่านที่ 5 เมื่อทราฟฟิกเข้าอยู่ที่ 6 req/s และเครื่อง web-1, web-2, web-3 รับได้เครื่องละ 4 req/s เหตุใดตอนสลับเป็น Single Backend เว็บจึงล่ม 503 ทั้งที่ความจุรวมของคลัสเตอร์คือ 12 req/s",
              choices: [
                "โหมด Single Backend ปิดการทำงานของ DNS และ Health Check ทำให้คำขอทั้งหมดถูกปฏิเสธ",
                "Proxy ส่งโหลดทั้งหมด 6 req/s ไปกองที่ web-1 เครื่องเดียวเกินเพดาน 4 req/s",
                "โหมด Single Backend จำกัดขนาดคำตอบไม่เกิน 4 KB ต่อวินาทีจนไฟล์หน้าเว็บส่งไม่ครบ",
                "หลังบ้านเห็นไอพีผู้ใช้เป็น 203.0.113.99 เหมือนกันหมดจึงตอบ 503 เพื่อกันโอเวอร์โหลด"
              ],
              correctIndex: 1,
              explanation: "แม้คลัสเตอร์จะมี 3 เครื่อง (รับรวม 12 req/s) แต่หากไม่กระจายโหลดด้วย Load Balancing อย่าง Round Robin โหลดทั้งหมดจะไปคอขวดที่ web-1 เครื่องเดียวจนเกิด 503",
              singleAttempt: true,
              shuffleChoices: true
            },
            {
              id: "q-5-3",
              question: "เหตุใดเมื่อปล่อย Bot Flood (+12 req/s) เพิ่มจากทราฟฟิกปกติ 6 req/s แม้จะเปิด Round Robin ครบ 3 เครื่อง (รวมรับได้ 12 req/s) คลัสเตอร์จึงยังล่ม 503 และต้องใช้กลไกใดช่วยที่หน้าด่าน",
              choices: [
                "โหลดรวม 18 req/s เกินความจุ 12 req/s ต้องใช้ Caching และ Rate Limiting ที่ Proxy",
                "Round Robin แจกโหลดไม่สมดุลบนเครื่องจำนวนคี่ ต้องลดคลัสเตอร์เหลือ web-1 เครื่องเดียว",
                "บอททำให้ DNS A-Record หมดอายุพร้อมกัน ต้องเพิ่มโหนด DNS Resolver เพื่อขยายความจุ",
                "Health Check ตัด web-1..3 ออกพร้อมกันทั้ง 3 เครื่อง ต้องปิด Health Check ที่ Proxy"
              ],
              correctIndex: 0,
              explanation: "การกระจายโหลดอย่างเดียวช่วยได้ถึงเพดานความจุรวม (12 req/s) เมื่อเจอ Bot Flood จนทะลุเพดาน ต้องอาศัย Caching และ Rate Limiting ที่หน้าด่านช่วยลดภาระก่อนถึงหลังบ้าน",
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
        title: "จุดเดียวดับ ล่ม 100% (Single Point of Failure)",
        subtitle: "ทดลองปิดโหนดบนแผนผังเพื่อเทียบระหว่างปิด web หลังบ้านกับปิด Proxy-1 แล้วสรุป Post-Mortem",
        metaphor: "ต่อให้ข้างในมีห้องทำงานอยู่ 3 ห้อง แต่ถ้าประตูทางเข้าหลักมีแค่บานเดียว พอประตูนั้นปิดตายทุกคนก็เข้าไม่ได้อยู่ดี ส่วนวิธีแก้ด้วยประตูสำรอง Keepalived VIP จะได้ลงมือจริงใน INC-05",
        skippable: false,
        interactionType: "boss-chaos",
        discoveries: [
          {
            triggerObjId: "obj-6-web",
            title: "ปิด web 1 เครื่อง เว็บยังรอดเพราะคลัสเตอร์",
            insight: "เมื่อปิด web-1..3 เพียงบางเครื่อง คลัสเตอร์ที่เหลือยังรับโหลดต่อและตอบ 200 OK ได้"
          },
          {
            triggerObjId: "obj-6-spof",
            title: "ค้นพบจุด Single Point of Failure",
            insight: "ทันทีที่ Proxy-1 ดับ ทั้งมหาลัยเข้าไม่ได้ 0% Uptime ทันทีแม้หลังบ้านทั้ง 3 เครื่องจะยังเปิดครบ (และใน INC-05 คุณจะได้วาง Keepalived VIP มาแก้)"
          },
          {
            triggerObjId: "obj-6-postmortem",
            title: "สรุปห่วงโซ่ Post-Mortem ครบ 4 ขั้น",
            insight: "ตรวจพบ -> วินิจฉัย SPOF -> แก้ด้วย VIP Failover -> วางมอนิเตอร์และซ้อม Chaos Drill"
          }
        ],
        objectives: [
          { id: "obj-6-web", subPageId: "chaos", label: "คลิกปิด web-1, web-2 หรือ web-3 อย่างน้อย 1 เครื่อง แล้วสังเกตว่าเว็บยังตอบ 200 OK อยู่", act: "sabotage" },
          { id: "obj-6-spof", subPageId: "chaos", label: "คลิกปิด Proxy-1 เพื่อพิสูจน์จุด Single Point of Failure ทำให้ล่ม 0% Uptime", act: "sabotage" },
          { id: "obj-6-postmortem", subPageId: "postmortem", label: "เรียงลำดับเหตุการณ์ Post-Mortem 4 ขั้นตอนให้ถูกต้อง", act: "learn" }
        ],
        subPages: [
          {
            id: "chaos",
            label: "1. คลิกหา SPOF",
            kind: "stage-6-chaos",
            showHint: true,
            inquiryPrompt: "ลองคลิกปิด web-2 เทียบกับคลิกปิด Proxy-1 บนแผนผังเพื่อดูว่าจุดไหนดับแล้วเว็บล่ม 100%",
            hints: [
              "เริ่มจากคลิกปิดกล่อง `web-2` (หรือปุ่มด้านล่าง) จะเห็นว่าเว็บยังขึ้น 200 OK เพราะอีก 2 เครื่องยังรับงานแทนได้",
              "จากนั้นคลิกปิดกล่อง `Proxy-1` บนแผนผัง SVG เพื่อสังเกต SPOF Blackout 0% Uptime ทั้งที่ web-1..3 ยังเปิดครบ"
            ],
            lead: "ลองปิดโหนดทีละจุดบนแผนผังเพื่อเปรียบเทียบว่า จุดไหนดับแล้วเว็บแค่ช้าลง กับจุดไหนที่ดับแล้วล่ม 100% ทั้งมหาลัย"
          },
          {
            id: "postmortem",
            label: "2. Post-Mortem 4 ขั้น",
            kind: "stage-6-postmortem",
            showHint: true,
            inquiryPrompt: "เรียงลำดับเวลาการรับมือจริงตั้งแต่พบอาการ -> หาสาเหตุ -> แนวทางแก้ไข -> ป้องกันซ้ำ",
            hints: [
              "เรียงตามลำดับเหตุการณ์จริงทางวิศวกรรม: ตรวจพบ -> ค้นหาสาเหตุ -> แนวทางแก้ไข -> ป้องกันระยะยาว",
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
            label: "3. สรุปจากสิ่งที่ลอง",
            kind: "reflect",
            showHint: false,
            hints: [],
            lead: "สรุปแนวคิดความทนทานระดับระบบและสิ่งที่จะไปทำต่อในโหมดเคสปริศนา (INC-05)",
            cards: [
              {
                title: "ทำไมแก้ DNS ไม่ทันตอนเกิดเหตุ",
                body: "ถ้า Proxy-1 ดับแล้วค่อยเปลี่ยน DNS ไป Proxy-2 ผู้ใช้ทั่วประเทศจะติด DNS Cache (TTL) ค้างอยู่หลายนาทีถึงหลายชั่วโมง"
              },
              {
                title: "Keepalived VIP (Virtual IP)",
                body: "DNS ชี้มาที่ Virtual IP (203.0.113.10 ผูกบน NIC ฝั่งสาธารณะหรือผ่าน 1:1 NAT ไปหา Proxy-1 10.0.1.2 / Proxy-2 10.0.1.3) ตลอดเวลา เมื่อ Proxy-1 ดับ Keepalived VIP จะย้ายมารับงานต่อในราว 1-3 วินาที (ลงมือแก้จริงได้ใน INC-05 และ Chaos Sandbox)"
              },
              {
                title: "ข้อจำกัดของ Reverse Proxy ที่ต้องเผื่อแผน",
                body: "1) เสี่ยงเป็น SPOF หากมีเครื่องเดียว 2) เพิ่มระยะส่งต่ออีก 1 Hop (Latency เล็กน้อย) 3) ดีบักข้ามหลายชั้นซับซ้อนขึ้นต้องไล่ทั้ง Log หน้าด่านและหลังบ้าน 4) มีภาระดูแลคอนฟิก ใบรับรอง TLS และกฎ WAF"
              }
            ]
          },
          {
            id: "quiz",
            label: "4. ทดสอบปิดด่าน",
            kind: "quiz",
            showHint: false,
            hints: []
          }
        ],
        quiz: {
          questions: [
            {
              id: "q-6-1",
              question: "หากมี Proxy-1 เพียงตัวเดียวแล้วดับลง เหตุใดผู้ใช้จึงยังเข้าเว็บไม่ได้แม้ web-1, web-2 และ web-3 จะยังเปิดอยู่",
              choices: [
                "ช่องทางสาธารณะ 203.0.113.10 ผูกอยู่กับ Proxy-1 ตัวเดียว จึงเกิด SPOF",
                "เครื่อง web-1..3 ต้องอาศัย Forward Proxy ในการเปิดพอร์ต 8080 ภายในวงใน",
                "เมื่อ Proxy-1 ดับ ค่า X-Forwarded-For จะสั่งปิดบริการ web-1..3 ตามไปด้วย",
                "Edge Cache จะลบไฟล์หน้าเว็บต้นฉบับบน web-1..3 ออกทันทีที่ขาดการเชื่อมต่อ"
              ],
              correctIndex: 0,
              explanation: "ตราบใดที่จุดเข้าประตูหลักมีเพียงตัวเดียว การดับที่ประตูนั้นทำให้ผู้ใช้งานจากภายนอกข้ามไปหาหลังบ้านไม่ได้เลย",
              singleAttempt: true,
              shuffleChoices: true
            },
            {
              id: "q-6-2",
              question: "ตามลำดับ Blameless Post-Mortem 4 ขั้นตอนที่เรียงในด่านที่ 6 หลังเกิดเหตุ Proxy-1 ดับจนเว็บล่ม 100% ลำดับใดถูกต้อง",
              choices: [
                "ซ้อม Chaos Drill -> รอผู้ใช้แจ้งอาการ -> เปลี่ยนคอนฟิก Nginx -> ตรวจหาสาเหตุ SPOF",
                "ตรวจพบอาการ -> หาสาเหตุ (SPOF) -> กู้คืนด้วย VIP Failover -> ตั้ง Alert และซ้อม",
                "สุ่มแก้คอนฟิกหน้าด่าน -> ลบ Log ย้อนหลัง -> ตรวจพบอาการล่ม -> ปิดระบบแจ้งเตือน",
                "ตั้ง Alert มอนิเตอร์ -> ชี้ DNS ไป 203.0.113.99 -> ปิด web-1..3 -> ตรวจพบอาการ"
              ],
              correctIndex: 1,
              explanation: "Post-Mortem ที่ดีไล่ตามลำดับเหตุการณ์จริงทางวิศวกรรม: ตรวจพบเหตุ -> หาต้นตอ (SPOF ที่ Proxy-1) -> วางทางแก้และกู้คืน (VIP Failover) -> วางมาตรการป้องกันระยะยาว",
              singleAttempt: true,
              shuffleChoices: true
            },
            {
              id: "q-6-3",
              question: "ข้อใดคือข้อควรระวังหรือข้อจำกัดที่เกิดขึ้นเมื่อเพิ่มชั้น Reverse Proxy หน้ากลุ่มเซิร์ฟเวอร์",
              choices: [
                "ไม่สามารถรองรับการเข้ารหัส HTTPS (TLS 1.3) หรือโปรโตคอล HTTP/2 ได้พร้อมกัน",
                "เพิ่ม 1 Network Hop, เสี่ยงเป็น SPOF หากมีตัวเดียว และต้องตรวจ Log ข้ามชั้น",
                "ทำให้เบราว์เซอร์ของผู้ใช้ไม่สามารถเก็บ Cache ไฟล์ภาพและ CSS ไว้ในเครื่องได้",
                "บังคับให้บริการหลังบ้านทุกตัวต้องเปลี่ยนมาเปิดพอร์ต 9999 แทนพอร์ต 80/443"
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
        ticketText: "ผู้ใช้แจ้งเข้าหน้าแรก rank0tech.ac.th ไม่ได้เลย ขึ้น ERR_CONNECTION_TIMED_OUT ทั้งระบบ แต่ทีมดูแลยืนยันว่า Proxy-1 ยังเปิดทำงานปกติ",
        layout: "cluster",
        clues: [
          { id: "dns", label: "ตรวจ DNS" },
          { id: "http", label: "ทดสอบเว็บจำลอง" }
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
        initialNginx: "server {\n  server_name rank0tech.ac.th;\n\n  location / {\n    proxy_pass http://cluster_web;\n    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\n  }\n  gzip on;\n}",
        diagnosis: {
          id: "diag-inc-1",
          question: "จากหลักฐานที่สืบได้ ต้นตอของคดี INC-01 คือข้อใด",
          choices: [
            "โหนดหลังบ้าน web-1..3 หยุดทำงานพร้อมกันทั้งหมดจน Proxy ตอบ 502",
            "ใบรับรอง HTTPS/TLS ที่ Reverse Proxy หมดอายุจนจับมือไม่สำเร็จ",
            "A-Record ชี้ผิดไป 203.0.113.99 แม้เครื่อง Proxy-1 ยังเปิดอยู่",
            "Nginx เปิด Rate Limit โดยไม่ส่ง X-Forwarded-For จนแบน 10.0.1.2"
          ],
          correctIndex: 2,
          explanation: "คำสั่ง nslookup และ ping แสดงให้เห็นว่า DNS ตอบ 203.0.113.99 ซึ่งเป็นเครื่องที่ไม่ทำงาน ทำให้รอจน Timeout และไปไม่ถึง Proxy-1 (203.0.113.10)",
          singleAttempt: true,
          shuffleChoices: true
        },
        hints: [
          "แนวคิด: ลองเช็กตั้งแต่ชั้นแรกสุดด้วย `nslookup rank0tech.ac.th` และ `ping rank0tech.ac.th` ว่าชื่อโดเมนชี้ไปไอพีใด",
          "จุดสังเกต: เปิดแท็บ `DNS` ด้านบนเพื่อดูตาราง DNS management ของ rank0tech.ac.th แล้วเทียบกับไอพีจริงของ Proxy-1 (203.0.113.10)",
          "เฉลย: ในแท็บ `DNS` กด Edit ที่แถว `A | @` แก้ IPv4 address เป็น `203.0.113.10` แล้วกด Save จากนั้นเลือกสมมติฐานที่ 3 แล้วยืนยันปิดเคส"
        ],
        xpSolve: 80,
        xpDiag: 40
      },
      {
        id: "inc-2",
        code: "INC-02",
        difficulty: "easy",
        diffLabel: "ง่าย-กลาง",
        title: "หน้าหลักเข้าได้ แต่ sinfo.rank0tech.ac.th พ่น 502 และ library.rank0tech.ac.th ผิดหน้า",
        ticketTime: "09:15 น.",
        ticketText: "หน้าหลัก rank0tech.ac.th เข้าได้ปกติ แต่พอเปิด sinfo.rank0tech.ac.th เจอ 502 Bad Gateway ส่วน library.rank0tech.ac.th เปิดแล้วกลับได้เนื้อหาผิดระบบ",
        layout: "routing",
        clues: [
          { id: "http", label: "เช็ก sinfo.rank0tech.ac.th" },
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
        initialNginx: "server {\n  server_name rank0tech.ac.th;\n  location / { proxy_pass http://main-web:3000; }\n}\n\nserver {\n  server_name library.rank0tech.ac.th;\n  location / { proxy_pass http://main-web:3000; }\n}\n\nserver {\n  server_name sinfo.rank0tech.ac.th;\n  location / { proxy_pass http://offline-node:9999; }\n}",
        diagnosis: {
          id: "diag-inc-2",
          question: "สาเหตุที่ทำให้ sinfo.rank0tech.ac.th ขึ้น 502 และ library.rank0tech.ac.th แสดงผลผิดคืออะไร",
          choices: [
            "DNS A-Record ของ sinfo ชี้ไป 203.0.113.99 ส่วน library ชี้ไปไอพีภายใน 10.0.1.2",
            "sinfo ชี้ไป offline-node:9999 (502) ส่วน library ชี้ผิดไป main-web:3000",
            "บอทกำลังยิง Bot Flood 12 req/s เข้าคลัสเตอร์จนพอร์ตลงทะเบียนและห้องสมุดล่ม",
            "ไม่ได้เปิด Gzip Compression และไม่ได้แนบ X-Forwarded-For ในบล็อกซับโดเมน"
          ],
          correctIndex: 1,
          explanation: "เมื่อตรวจ error.log และแท็บ nginx.conf พบว่า server_name sinfo.rank0tech.ac.th ชี้ไปยังโหนดที่ปิด (502) และ library.rank0tech.ac.th ดันส่งต่อผิดบริการไป main-web:3000",
          singleAttempt: true,
          shuffleChoices: true
        },
        hints: [
          "แนวคิด: กดสลับซับโดเมน sinfo.rank0tech.ac.th / library.rank0tech.ac.th บนมินิเบราว์เซอร์ หรืออ่าน `tail error.log` แล้วเปิดแท็บ nginx.conf",
          "จุดสังเกต: `library.rank0tech.ac.th` ต้องไปที่ `library-svc:4000` และ `sinfo.rank0tech.ac.th` ต้องไปที่ `register-svc:5000` (อย่าลืมเครื่องหมาย ;)",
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
          { id: "headers", label: "ดู Network Trace" }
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
        initialNginx: "server {\n  server_name rank0tech.ac.th;\n\n  gzip off;\n\n  location / {\n    proxy_pass http://cluster_web;\n  }\n}",
        diagnosis: {
          id: "diag-inc-3",
          question: "เหตุการณ์ 429 ทั้งระบบและการไม่บีบอัดข้อมูลใน INC-03 เกิดจากข้อใด",
          choices: [
            "Proxy ไม่ส่ง X-Forwarded-For จนแบน 10.0.1.2 และตั้ง gzip off ไว้",
            "Proxy-1 ดับโดยไม่เปิด Keepalived VIP และไม่ได้เปิด Edge Caching ไว้",
            "โหนด web-2 ดับโดยไม่เปิด Health Check และปิดการบีบอัดที่ฐานข้อมูล",
            "ใบรับรอง HTTPS/TLS หมดอายุและตั้งพอร์ต proxy_pass ของหน้าหลักผิด"
          ],
          correctIndex: 0,
          explanation: "access.log ชี้ว่าหลังบ้านเห็นทุกคำขอเป็น 10.0.1.2 (Proxy) ตัวเดียว และ Network Trace แสดง Content-Encoding: identity เพราะ gzip ยังเป็น off",
          singleAttempt: true,
          shuffleChoices: true
        },
        hints: [
          "แนวคิด: ใช้ `tail access.log` และสลับไปดูแท็บ `Network Trace` ใต้มอนิเตอร์ฝั่งซ้ายเพื่อเช็กค่า Gzip และ XFF",
          "จุดสังเกต: ในแท็บ nginx.conf มีตัวประกอบคำสั่ง XFF ให้คลิกประกอบ `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` และแก้ `gzip off;` เป็น `gzip on;`",
          "เฉลย: แทรกคำสั่ง XFF + แก้เป็น `gzip on;` ใน nginx.conf แล้วกด Reload Nginx (โดยคง Rate Limit เปิดไว้)"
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
          { id: "headers", label: "ดู Network Trace" },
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
        initialNginx: "server {\n  server_name rank0tech.ac.th;\n\n  gzip on;\n\n  location / {\n    proxy_pass http://cluster_web;\n    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\n  }\n}",
        diagnosis: {
          id: "diag-inc-4",
          question: "การแก้ไขคดี INC-04 ให้ครบทั้งความปลอดภัยและประสิทธิภาพต้องจัดการ 3 จุดใด",
          choices: [
            "ปิด Rate Limit ที่หน้าด่าน, ปิด Health Check คลัสเตอร์ และชี้ DNS ไป .99",
            "ย้าย DNS ไปชี้ web-1 ตรง, เปิดพอร์ต :8080 สาธารณะ และปิด gzip ใน Nginx",
            "เปลี่ยน Reverse Proxy เป็น Forward Proxy, ลบ Proxy-2 และปิด Keepalived",
            "ต่ออายุ TLS (certbot), เปิด WAF กรอง Layer 7 และเปิด Edge Caching"
          ],
          correctIndex: 3,
          explanation: "SSL/TLS Termination (TLS 1.3) และ ACME อยู่ที่ Proxy (แก้ด้วย certbot renew; เมื่อใบรับรองหน้า Proxy หมดอายุ เบราว์เซอร์จะหยุดตั้งแต่ TLS Handshake ด้วย ERR_CERT_DATE_INVALID ต่างจาก Cloudflare 526 ซึ่งเป็นกรณีใบรับรอง Origin ไม่ถูกต้อง), WAF กัน SQLi/XSS บน api.rank0tech.ac.th และ Caching เปลี่ยน MISS เป็น HIT",
          singleAttempt: true,
          shuffleChoices: true
        },
        hints: [
          "แนวคิด: สลับไปดูแท็บ `Network Trace` และอ่าน `tail error.log` เพื่อเช็กสถานะ TLS, WAF และ X-Cache",
          "จุดสังเกต: รัน `certbot renew` ในเทอร์มินัล (หรือกดปุ่มต่ออายุ TLS) แล้วเปิด `WAF` กับ `Caching` ในแท็บแผงระบบ & โหนด",
          "เฉลย: รัน `certbot renew` + เปิดสวิตช์ `WAF` และ `Caching` เลือกสมมติฐานที่ 4 แล้วยืนยันปิดเคส"
        ],
        xpSolve: 80,
        xpDiag: 40
      },
      {
        id: "inc-5",
        code: "INC-05",
        difficulty: "hard",
        diffLabel: "ยาก · Multi-Fault",
        title: "วิกฤตซ้ำซ้อน: ประตูหลักดับ + โหนดหยุดทำงาน + บอทยิงถล่ม 12 req/s",
        ticketTime: "16:20 น.",
        ticketText: "ช่วงคนเข้าใช้งานพุ่ง เว็บล่ม 0% Uptime ทันที มีรายงานทั้ง Proxy หลักดับ โหนด web-2 หยุดตอบสนอง และบอทยิงถล่ม 12 req/s พร้อมกัน",
        layout: "cluster",
        clues: [
          { id: "service", label: "เช็ก service" },
          { id: "logs", label: "อ่าน error.log" },
          { id: "http", label: "ตรวจเว็บจำลอง/ping" }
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
            "เพราะ DNS ยังชี้ไป 203.0.113.99 ต้องแก้ A-Record และเปลี่ยนพอร์ต main-web เป็น 8080",
            "เพราะต้องปิด web-1 และ web-3 ออกก่อน แล้วสลับโหลดเป็น Single Backend พร้อมปิด Gzip",
            "เพราะยังขาด VIP กัน SPOF, ขาด Health Check ตัด web-2 และขาด Cache+RL กันบอท",
            "เพราะต้องลบ Proxy-2 ออกจากคลัสเตอร์ และต่ออายุใบรับรอง TLS คู่กับเปิด WAF เพิ่ม"
          ],
          correctIndex: 2,
          explanation: "วิกฤตซ้อนเกิดจาก 3 ชั้น: ไม่มี Failover ที่ชั้นหน้าด่าน, ไม่มี Health Check ตัด web-2 ที่หยุดทำงาน และไม่มี Cache + Rate Limit ป้องกัน Bot Flood 12 req/s",
          singleAttempt: true,
          shuffleChoices: true
        },
        hints: [
          "แนวคิด: ตรวจสถานะบริการด้วย `service proxy-1 status`, `tail error.log` และ `ping rank0tech.ac.th` เพื่อแยกปัญหาออกเป็น 3 ชั้น",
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
