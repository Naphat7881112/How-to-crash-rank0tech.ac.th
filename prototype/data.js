(function (root) {
  "use strict";

  var GAME_DATA = {
    schemaVersion: "2.0.0",
    gameMeta: {
      title: "How to crash example-uni.ac.th",
      subtitle: "เรียนเครือข่ายผ่านการพังและซ่อมระบบในห้องทดลองจำลอง",
      domain: "example-uni.ac.th",
      publicIp: "203.0.113.10",
      estimatedPlaytimeMinutes: {
        min: 30,
        max: 45
      },
      disclaimer: {
        title: "คำชี้แจงด้านจริยธรรมและความปลอดภัย",
        points: [
          "เว็บนี้ทำงานแบบจำลองในเบราว์เซอร์ทั้งหมด ไม่มีการส่งทราฟฟิกหรือคำสั่งออกไปยังเครือข่ายภายนอก",
          "โดเมน example-uni.ac.th และหมายเลข IP ทั้งหมดในเกมเป็นค่าสมมติ ไม่ใช่ระบบจริงของสถาบันใด",
          "เนื้อหามุ่งเน้นการเรียนรู้เชิงป้องกัน ห้ามนำแนวคิดไปทดลองกับระบบจริงของผู้อื่นโดยไม่ได้รับอนุญาต ซึ่งมีความผิดตาม พ.ร.บ.ว่าด้วยการกระทำความผิดเกี่ยวกับคอมพิวเตอร์"
        ],
        checkboxLabel: "ข้าพเจ้าเข้าใจว่านี่คือสภาพแวดล้อมจำลองเพื่อการเรียนรู้เชิงป้องกันเท่านั้น",
        classroomNotice: "หมายเหตุสำหรับผู้สอน: หากนำไปใช้ในชั้นเรียน ควรแจ้งฝ่าย IT ของสถาบันล่วงหน้า"
      }
    },
    preTest: {
      title: "แบบทดสอบก่อนเรียน (4 ข้อ)",
      description: "วัดพื้นฐาน 4 ข้อก่อนเริ่มปฏิบัติงาน (เลือกตอบได้ข้อละ 1 ครั้ง และสามารถข้ามไปด่าน 1 ได้)",
      optional: true,
      questions: [
        {
          id: "pre-1",
          question: "1. ก่อนเบราว์เซอร์จะเชื่อมต่อเว็บ example-uni.ac.th ระบบต้องใช้บริการใดเพื่อแปลงชื่อเว็บเป็น IP?",
          choices: [
            { id: "a", text: "Port 443", isCorrect: false, feedback: "Port 443 คือช่องทางบริการ HTTPS ไม่ใช่ตัวแปลงชื่อเว็บเป็น IP" },
            { id: "b", text: "DNS (Domain Name System)", isCorrect: true, feedback: "ถูกต้อง DNS ทำหน้าที่เหมือนสมุดโทรศัพท์ที่แปลงชื่อโดเมนเป็นหมายเลข IP" },
            { id: "c", text: "Browser Cache", isCorrect: false, feedback: "Cache ใช้เก็บสำเนาไฟล์เว็บ ไม่ใช่ตัวค้นหา IP จากชื่อเว็บ" }
          ]
        },
        {
          id: "pre-2",
          question: "2. เมื่อเปิดหน้าเว็บแล้วพบสถานะ HTTP 502 Bad Gateway มักหมายถึงสถานการณ์ใด?",
          choices: [
            { id: "a", text: "รหัสผ่านของนักศึกษาผิด", isCorrect: false, feedback: "รหัสผ่านผิดมักได้สถานะ 401 หรือ 403 ไม่ใช่ 502" },
            { id: "b", text: "ไม่พบหน้าเว็บที่พิมพ์ URL ผิด", isCorrect: false, feedback: "ไม่พบหน้าเว็บคือสถานะ 404 Not Found" },
            { id: "c", text: "ตัวกลางด่านหน้าติดต่อเซิร์ฟเวอร์หลังบ้านไม่สำเร็จ", isCorrect: true, feedback: "ถูกต้อง 502 เกิดเมื่อ Proxy/Gateway พยายามส่งต่อคำขอไปแล้วหลังบ้านไม่ตอบหรือพัง" }
          ]
        },
        {
          id: "pre-3",
          question: "3. ข้อใดกล่าวถึง Reverse Proxy ได้ถูกต้อง?",
          choices: [
            { id: "a", text: "ตั้งอยู่หน้าฝั่งเซิร์ฟเวอร์ เพื่อรับคำขอแทนและส่งต่อไปยังบริการหลังบ้านที่เหมาะสม", isCorrect: true, feedback: "ถูกต้อง Reverse Proxy ทำหน้าที่เหมือนพนักงานต้อนรับหน้าตึกของฝั่งเซิร์ฟเวอร์" },
            { id: "b", text: "ตั้งอยู่ฝั่งผู้ใช้งาน เพื่อซ่อนตัวตนของผู้ใช้จากเว็บไซต์ภายนอก", isCorrect: false, feedback: "นั่นคือบทบาทของ Forward Proxy ที่ทำหน้าที่เป็นผู้ช่วยฝั่งผู้ใช้" },
            { id: "c", text: "เป็นสายเคเบิลสำรองสำหรับเชื่อมต่อเราเตอร์กับสวิตช์", isCorrect: false, feedback: "Reverse Proxy เป็นตัวกลางระดับแอปพลิเคชัน ไม่ใช่สายเคเบิล" }
          ]
        },
        {
          id: "pre-4",
          question: "4. เหตุใดระบบที่มี Reverse Proxy เพียงตัวเดียวจึงมีความเสี่ยงสูง?",
          choices: [
            { id: "a", text: "รองรับผู้ใช้งานได้ไม่เกิน 10 คนพร้อมกัน", isCorrect: false, feedback: "Reverse Proxy รับทราฟฟิกได้จำนวนมาก ความเสี่ยงหลักคือการมีเพียงตัวเดียว" },
            { id: "b", text: "เป็นจุดตายเดียว (Single Point of Failure) พังแล้วทุกบริการเข้าไม่ได้พร้อมกัน", isCorrect: true, feedback: "ถูกต้อง หากประตูทางเข้าหลักมีจุดเดียวและล่มไป ทุกบริการหลังบ้านจะเข้าไม่ถึงทันที" },
            { id: "c", text: "ทำให้เครื่องหลังบ้านลบฐานข้อมูลอัตโนมัติ", isCorrect: false, feedback: "หลังบ้านยังทำงานปกติ เพียงแต่คนภายนอกเชื่อมต่อเข้ามาไม่ถึง" }
          ]
        }
      ]
    },
    postTest: {
      title: "แบบทดสอบหลังเรียน (4 ข้อ)",
      description: "วัดความรู้หลังจบเกมเพื่อเทียบพัฒนาการกับคะแนนก่อนเรียน (ตอบได้ข้อละ 1 ครั้ง)",
      optional: true,
      questions: [
        {
          id: "post-1",
          question: "1. หากเทียบระบบเครือข่ายกับอาคาร DNS, IP และ Port เปรียบได้กับสิ่งใดตามลำดับ?",
          choices: [
            { id: "a", text: "เลขห้อง -> สมุดโทรศัพท์ -> บ้านเลขที่", isCorrect: false, feedback: "ลำดับสลับกัน DNS คือสมุดโทรศัพท์ ส่วน Port คือเลขห้อง" },
            { id: "b", text: "บ้านเลขที่ -> เลขห้อง -> พนักงานส่งของ", isCorrect: false, feedback: "DNS ไม่ใช่บ้านเลขที่ แต่เป็นสมุดโทรศัพท์ที่ใช้ค้นหาบ้านเลขที่ (IP)" },
            { id: "c", text: "สมุดโทรศัพท์ -> บ้านเลขที่ -> เลขห้อง", isCorrect: true, feedback: "ถูกต้อง DNS ช่วยเปิดหาบ้านเลขที่ (IP) แล้วระบุเลขห้องบริการ (Port) ให้ถูกจุด" }
          ]
        },
        {
          id: "post-2",
          question: "2. เมื่อ Reverse Proxy รับคำขอปกติจากผู้ใช้ แต่บริการหลังบ้านปลายทางปิดเครื่องอยู่ Proxy จะตอบสถานะใด?",
          choices: [
            { id: "a", text: "502 Bad Gateway", isCorrect: true, feedback: "ถูกต้อง Proxy ทำงานปกติแต่คุยกับหลังบ้านปลายทางไม่ได้ จึงตอบ 502 Bad Gateway" },
            { id: "b", text: "404 Not Found", isCorrect: false, feedback: "404 เกิดเมื่อเชื่อมต่อได้แต่ไม่พบหน้าหรือเส้นทางที่ร้องขอ" },
            { id: "c", text: "200 OK", isCorrect: false, feedback: "200 OK ใช้เมื่อหลังบ้านตอบกลับมาสำเร็จเท่านั้น" }
          ]
        },
        {
          id: "post-3",
          question: "3. ตัวอย่างใดต่อไปนี้เป็นบทบาทของ Reverse Proxy ทั้งหมด?",
          choices: [
            { id: "a", text: "VPN ส่วนตัว และระบบกรองเว็บของโรงเรียนฝั่งผู้ใช้", isCorrect: false, feedback: "ทั้งสองอย่างอยู่ฝั่งผู้ใช้ จึงเป็น Forward Proxy" },
            { id: "b", text: "แยกเส้นทาง /library กับ /register ไปคนละบริการ และกระจายโหลดให้ Web Cluster", isCorrect: true, feedback: "ถูกต้อง นี่คือหน้าที่หลักของ Reverse Proxy ที่ตั้งอยู่หน้าฝั่งเซิร์ฟเวอร์" },
            { id: "c", text: "การแจก IP อัตโนมัติให้เครื่องคอมพิวเตอร์ในหอพัก", isCorrect: false, feedback: "การแจก IP ให้เครื่องผู้ใช้เป็นหน้าที่ของ DHCP ไม่ใช่ Reverse Proxy" }
          ]
        },
        {
          id: "post-4",
          question: "4. วิธีใดช่วยป้องกันไม่ให้ Reverse Proxy ตัวเดียวพังแล้วระบบทั้งหมดล่มตาม?",
          choices: [
            { id: "a", text: "ถอด Reverse Proxy ออกแล้วแจก IP ภายในให้ผู้ใช้เข้าตรงทุกฐานข้อมูล", isCorrect: false, feedback: "การเปิด IP ภายในตรง ๆ เสี่ยงด้านความปลอดภัยและจัดการโหลดยาก" },
            { id: "b", text: "ปิด Health Check บน Proxy เพื่อให้ส่งคำขอไปทุกเครื่องเท่า ๆ กัน", isCorrect: false, feedback: "การปิด Health Check ไม่ได้แก้ปัญหาตัว Proxy ล่ม" },
            { id: "c", text: "เพิ่ม Reverse Proxy ตัวสำรองแบบ Failover พร้อม Monitor และตรวจ config (nginx -t) ก่อน Reload", isCorrect: true, feedback: "ถูกต้อง การมีตัวสำรองคู่กับการเฝ้าระวังและตรวจ config ช่วยตัดปัญหา SPOF ได้" }
          ]
        }
      ]
    },
    capstone: {
      title: "คำถามสรุปท้ายเกม (Capstone)",
      prompt: "ถ้า Reverse Proxy ล่ม อะไรจะเกิดขึ้น และแก้อย่างไร?",
      impactPart: {
        id: "cap-impact",
        question: "ส่วนที่ 1 (ผลกระทบ): ถ้า Reverse Proxy ของ example-uni.ac.th ล่มตัวเดียว จะเกิดอะไรขึ้น?",
        choices: [
          { id: "ci-1", text: "ผู้ใช้จะข้าม Proxy ไปเชื่อมต่อไปยัง IP 10.0.1.11 หลังบ้านได้เอง", isCorrect: false, feedback: "ผู้ใช้ภายนอกรู้จักแค่ IP สาธารณะของ Proxy จาก DNS เท่านั้น" },
          { id: "ci-2", text: "ทุกบริการ (เว็บหลัก ห้องสมุด ลงทะเบียน) ล่มพร้อมกันสำหรับผู้ใช้ภายนอก ทั้งที่หลังบ้านทั้ง 3 ตัวยังเขียวปกติ", isCorrect: true, feedback: "ถูกต้อง เพราะ Proxy เป็นทางเข้าทางเดียวของระบบทั้งหมด" },
          { id: "ci-3", text: "ล่มเฉพาะหน้าแรก ส่วนระบบห้องสมุดกับลงทะเบียนยังใช้งานได้ปกติ", isCorrect: false, feedback: "ทุกบริการใช้ Proxy ตัวเดียวกันเป็นทางเข้า เมื่อ Proxy ดับ จึงเข้าไม่ได้พร้อมกันทั้งหมด" }
        ]
      },
      solutionPart: {
        id: "cap-solution",
        question: "ส่วนที่ 2 (วิธีแก้ไข): ควรออกแบบระบบอย่างไรเพื่อไม่ให้ล่มทั้งมหาวิทยาลัยซ้ำอีก?",
        choices: [
          { id: "cs-1", text: "เปลี่ยนไปใช้ Forward Proxy บนเครื่องนักศึกษาทุกคนแทน", isCorrect: false, feedback: "Forward Proxy อยู่ฝั่งผู้ใช้ ไม่ได้ช่วยทำ Failover ให้ฝั่งเซิร์ฟเวอร์" },
          { id: "cs-2", text: "เพิ่มพื้นที่ฮาร์ดดิสก์ให้เครื่องหลังบ้านทั้ง 3 เครื่อง", isCorrect: false, feedback: "ปัญหาอยู่ที่ทางเข้ากลางมีตัวเดียว ไม่ใช่ความจุดิสก์ของหลังบ้าน" },
          { id: "cs-3", text: "เพิ่ม Reverse Proxy ตัวที่ 2 แบบ Failover พร้อม Monitor และตรวจ config (nginx -t) ก่อน Reload", isCorrect: true, feedback: "สมบูรณ์แบบ การมีตัวสำรองและการเฝ้าระวังช่วยกำจัด Single Point of Failure" }
        ]
      },
      reflectionPrompt: "บันทึกข้อคิดสั้น ๆ จากการพังและซ่อมระบบ (ไม่บังคับ):",
      closingMotto: "ทางเข้าทางเดียว ถ้าพังคือพังหมด ต้องมีตัวสำรอง"
    },
    feedbackSurvey: {
      title: "แบบสอบถามสั้น ๆ หลังเล่นจบ",
      questions: [
        {
          id: "survey-difficulty",
          type: "rating",
          prompt: "ระดับความยากง่ายของเนื้อหาและด่านต่าง ๆ เหมาะสมแค่ไหน?",
          scaleMin: 1,
          scaleMax: 5,
          minLabel: "ยากเกินไป",
          maxLabel: "เข้าใจง่ายกำลังดี"
        },
        {
          id: "survey-fun",
          type: "rating",
          prompt: "ความสนุกและความเข้าใจที่ได้จากการพังและซ่อมระบบ",
          scaleMin: 1,
          scaleMax: 5,
          minLabel: "เฉย ๆ",
          maxLabel: "สนุกและเข้าใจขึ้นมาก"
        },
        {
          id: "survey-comment",
          type: "text",
          prompt: "ข้อเสนอแนะเพิ่มเติม (ไม่บังคับ)"
        }
      ]
    },
    stages: [
      {
        id: "stage-1",
        order: 1,
        slug: "ip-port-dns",
        shortName: "IP / DNS",
        badge: "ด่าน 1 · ปูพื้นฐาน",
        title: "ด่าน 1: IP, Port, DNS",
        subtitle: "ตามหาเลขที่บ้านของเว็บ example-uni.ac.th",
        topologyTitle: "ตามหาเลขที่บ้านของเว็บผ่าน DNS",
        estimatedMinutes: 5,
        skippable: true,
        coreIdea: "คอมพิวเตอร์คุยกันด้วยหมายเลข IP และ Port ส่วน DNS ช่วยแปลงชื่อเว็บที่มนุษย์จำง่ายให้เป็นหมายเลข IP",
        metaphors: [
          { term: "IP = บ้านเลขที่", desc: "ระบุตำแหน่งเครื่อง เช่น 203.0.113.10", icon: "home" },
          { term: "Port = เลขห้อง", desc: "ระบุบริการย่อยในเครื่อง เช่น :80 หรือ :443", icon: "door" },
          { term: "DNS = สมุดโทรศัพท์", desc: "แปลงชื่อเว็บเป็นหมายเลข IP", icon: "book" }
        ],
        vocab: [
          { term: "IP", def: "ที่อยู่เครื่องบนเครือข่าย", example: "203.0.113.10" },
          { term: "Port", def: "ช่องบริการย่อยในเครื่อง", example: "Port 80 (HTTP), Port 443 (HTTPS)" },
          { term: "DNS", def: "ตัวแปลงชื่อเว็บเป็น IP", example: "example-uni.ac.th -> 203.0.113.10" }
        ],
        learningTakeaway: "ทุกบริการของ example-uni.ac.th ชี้มายัง IP เดียวคือ 203.0.113.10 ซึ่งเป็นกล่องปริศนาด่านหน้า",
        objectives: [
          { id: "obj-1-nslookup", label: "พิมพ์หรือกดคำสั่ง nslookup example-uni.ac.th เพื่อดู IP" },
          { id: "obj-1-ping", label: "ทดสอบส่งสัญญาณด้วย ping example-uni.ac.th" }
        ],
        quickCommands: [
          { label: "nslookup example-uni.ac.th", cmd: "nslookup example-uni.ac.th" },
          { label: "ping example-uni.ac.th", cmd: "ping example-uni.ac.th" },
          { label: "help", cmd: "help" }
        ],
        subPages: [
          { id: "concept", label: "1. แนวคิด", showHint: false, hints: [] },
          {
            id: "terminal",
            label: "2. ทดลองในเทอร์มินัล",
            showHint: true,
            hints: [
              "ระดับ 1 (แนวคิด): เริ่มจากการถามสมุดโทรศัพท์ (DNS) ว่า example-uni.ac.th อยู่ที่ IP ใด",
              "ระดับ 2 (จุดสังเกต): ต้องรันทั้ง nslookup เพื่อดู IP และ ping เพื่อทดสอบการเชื่อมต่อ",
              "ระดับ 3 (เฉลย): คลิกชิป 'nslookup example-uni.ac.th' และ 'ping example-uni.ac.th' ใต้เทอร์มินัลได้เลย"
            ]
          },
          { id: "quiz", label: "3. Quiz", showHint: false, hints: [] }
        ],
        quiz: {
          id: "quiz-1",
          question: "ชื่อเว็บ (เช่น example-uni.ac.th) ถูกแปลงเป็นอะไรก่อนติดต่อเซิร์ฟเวอร์?",
          choices: [
            { id: "a", text: "ไฟล์ HTML โดยตรง", isCorrect: false, feedback: "ยังไม่ใช่ ต้องได้หมายเลข IP ก่อนจึงจะส่งคำขอ HTTP ได้" },
            { id: "b", text: "หมายเลข IP Address ผ่านระบบ DNS", isCorrect: true, feedback: "ถูกต้อง DNS แปลงชื่อเว็บเป็น IP 203.0.113.10 ซึ่งต่อมาเราจะรู้ว่าเป็นของ Proxy" },
            { id: "c", text: "หมายเลข Port ของเบราว์เซอร์", isCorrect: false, feedback: "Port ใช้ระบุช่องบริการ ไม่ใช่ผลลัพธ์จาก DNS" }
          ]
        }
      },
      {
        id: "stage-2",
        order: 2,
        slug: "http-https",
        shortName: "HTTP",
        badge: "ด่าน 2 · ปูพื้นฐาน",
        title: "ด่าน 2: HTTP / HTTPS",
        subtitle: "อ่านใบสั่งอาหาร (Host) และรหัสคำตอบ (200 / 404 / 502)",
        topologyTitle: "ส่งคำขอ HTTPS พร้อม Host Header ไปยังกล่องด่านหน้า",
        estimatedMinutes: 5,
        skippable: true,
        coreIdea: "การเปิดเว็บคือการส่ง Request พร้อมหัวข้อ Host แล้วรับ Status Code กลับมา (200, 404, 502) โดย HTTPS จะเข้ารหัสข้อมูล",
        metaphors: [
          { term: "Request & Host", desc: "เหมือนใบสั่งอาหารที่แนบชื่อร้าน Host: example-uni.ac.th", icon: "receipt" },
          { term: "Status Code", desc: "200 ได้ของครบ · 404 ไม่มีหน้านี้ · 502 ด่านหน้าต่อหลังบ้านไม่ได้", icon: "bell" }
        ],
        vocab: [
          { term: "HTTP / HTTPS", def: "โปรโตคอลคุยเว็บ (HTTPS เข้ารหัส)", example: "https://example-uni.ac.th (Port 443)" },
          { term: "Status Code", def: "รหัสผลลัพธ์ 200 / 404 / 502", example: "200 OK, 404 Not Found, 502 Bad Gateway" },
          { term: "Host header", def: "หัวข้อระบุชื่อเว็บปลายทาง", example: "Host: example-uni.ac.th" }
        ],
        learningTakeaway: "กล่องด่านหน้า 203.0.113.10 อ่าน Host header เพื่อระบุเว็บ และจะตอบ 502 เมื่อหลังบ้านพัง",
        objectives: [
          { id: "obj-2-200", label: "ทดสอบ curl หน้าแรกเพื่อดู 200 OK และ Host header" },
          { id: "obj-2-404", label: "ทดสอบ curl /secret-page เพื่อดู 404 Not Found" },
          { id: "obj-2-502", label: "ทดสอบ curl /old-service เพื่อดู 502 Bad Gateway" }
        ],
        quickCommands: [
          { label: "curl หน้าแรก (200)", cmd: "curl -i https://example-uni.ac.th" },
          { label: "curl /secret-page (404)", cmd: "curl -i https://example-uni.ac.th/secret-page" },
          { label: "curl /old-service (502)", cmd: "curl -i https://example-uni.ac.th/old-service" }
        ],
        subPages: [
          { id: "concept", label: "1. แนวคิด", showHint: false, hints: [] },
          {
            id: "terminal",
            label: "2. ทดลอง curl",
            showHint: true,
            hints: [
              "ระดับ 1 (แนวคิด): คำสั่ง curl -i ช่วยขอดูทั้ง HTTP Header (เช่น Host) และ Status Code ที่ตอบกลับมา",
              "ระดับ 2 (จุดสังเกต): ลองเรียกให้ครบ 3 เส้นทางคือ หน้าแรก, /secret-page และ /old-service",
              "ระดับ 3 (เฉลย): คลิกชิปคำสั่งลัดทั้ง 3 ปุ่มใต้เทอร์มินัลแล้วดูค่าในกล่อง Response Inspector"
            ]
          },
          { id: "quiz", label: "3. Quiz", showHint: false, hints: [] }
        ],
        quiz: {
          id: "quiz-2",
          question: "รหัสสถานะ 502 Bad Gateway หมายถึงอะไร?",
          choices: [
            { id: "a", text: "ไม่พบหน้าเว็บที่พิมพ์ URL ผิด", isCorrect: false, feedback: "ไม่พบหน้าเว็บคือสถานะ 404 Not Found" },
            { id: "b", text: "เบราว์เซอร์ไม่ได้เปิด HTTPS", isCorrect: false, feedback: "502 เป็นข้อผิดพลาดการคุยกันระหว่าง Proxy กับหลังบ้าน" },
            { id: "c", text: "ตัวกลางด่านหน้าติดต่อเซิร์ฟเวอร์หลังบ้านไม่สำเร็จ", isCorrect: true, feedback: "ถูกต้อง 502 แปลว่า Proxy ตอบเราได้ แต่หลังบ้านที่ส่งต่อไม่ตอบสนอง" }
          ]
        }
      },
      {
        id: "stage-3",
        order: 3,
        slug: "forward-vs-reverse-proxy",
        shortName: "Forward/Reverse",
        badge: "ด่าน 3 · แยกบทบาท",
        title: "ด่าน 3: Forward vs Reverse Proxy",
        subtitle: "วางตำแหน่งตัวกลางให้เห็นว่าใครถูกซ่อน และจับคู่ตัวอย่างจริง",
        topologyTitle: "สลับตำแหน่ง Proxy ระหว่างฝั่งผู้ใช้กับฝั่งเซิร์ฟเวอร์",
        estimatedMinutes: 5,
        skippable: false,
        coreIdea: "Forward Proxy อยู่ฝั่งผู้ใช้เพื่อปกป้องผู้ใช้ ส่วน Reverse Proxy อยู่หน้าเซิร์ฟเวอร์เพื่อปกป้องและจัดการแทนเซิร์ฟเวอร์",
        metaphors: [
          { term: "Forward = ผู้ช่วยส่วนตัว", desc: "ยืนฝั่งผู้ใช้ ซ่อน IP จริงของผู้ใช้", icon: "user-shield" },
          { term: "Reverse = พนักงานต้อนรับหน้าตึก", desc: "ยืนหน้าเซิร์ฟเวอร์ ซ่อนโครงสร้างหลังบ้าน", icon: "building-shield" }
        ],
        vocab: [
          { term: "Forward Proxy", def: "ตัวกลางฝั่งผู้ใช้ (ปกป้องผู้ใช้)", example: "VPN, ระบบกรองเว็บโรงเรียน" },
          { term: "Reverse Proxy", def: "ตัวกลางฝั่งเซิร์ฟเวอร์ (ปกป้องเซิร์ฟเวอร์)", example: "หน้าเว็บ example-uni.ac.th, CDN" }
        ],
        learningTakeaway: "จำง่าย ๆ: Forward ปกป้องผู้ใช้ / Reverse ปกป้องเซิร์ฟเวอร์",
        objectives: [
          { id: "obj-3-client", label: "วาง Proxy ฝั่งผู้ใช้ (Forward) และตอบว่าใครถูกซ่อน" },
          { id: "obj-3-server", label: "ย้าย Proxy มาฝั่งเซิร์ฟเวอร์ (Reverse) และตอบว่าใครถูกซ่อน" },
          { id: "obj-3-match", label: "จับคู่ตัวอย่างจริงทั้ง 4 รายการให้ถูกต้อง" }
        ],
        matchingCards: [
          { id: "vpn", label: "VPN ส่วนตัว", answer: "forward", hint: "ทำงานฝั่งผู้ใช้เพื่อซ่อน IP ของผู้ใช้" },
          { id: "school", label: "ระบบกรองเว็บของโรงเรียน", answer: "forward", hint: "อยู่ฝั่งผู้ใช้เพื่อคุมการออกเว็บของนักเรียน" },
          { id: "uni", label: "หน้าเว็บมหาวิทยาลัย example-uni.ac.th", answer: "reverse", hint: "รับแขกหน้าตึกแทนบริการหลังบ้าน" },
          { id: "cdn", label: "ระบบหน้าบ้านเว็บอีคอมเมิร์ซ / CDN", answer: "reverse", hint: "ช่วยบังหน้าและรับโหลดแทนเซิร์ฟเวอร์ร้านค้า" }
        ],
        subPages: [
          { id: "concept", label: "1. แนวคิด", showHint: false, hints: [] },
          {
            id: "placement",
            label: "2. วางตำแหน่ง Proxy",
            showHint: true,
            hints: [
              "ระดับ 1 (แนวคิด): สังเกตบนแผนผังว่าโล่สีฟ้าไปคลุมฝั่งไหน ฝั่งนั้นคือฝ่ายที่ถูกซ่อนตัวตน",
              "ระดับ 2 (จุดสังเกต): ต้องลองวางทั้งฝั่งผู้ใช้และฝั่งเซิร์ฟเวอร์ แล้วตอบคำถาม 'ใครถูกซ่อน' ให้ครบทั้ง 2 ฝั่ง",
              "ระดับ 3 (เฉลย): วางฝั่งผู้ใช้ -> ตอบ 'ฝั่งผู้ใช้ (Client)' และย้ายมาฝั่งเซิร์ฟเวอร์ -> ตอบ 'ฝั่งเซิร์ฟเวอร์ (Server)'"
            ]
          },
          {
            id: "matching",
            label: "3. จับคู่ตัวอย่าง",
            showHint: true,
            hints: [
              "ระดับ 1 (แนวคิด): ท่องกฎจำง่าย 'Forward ปกป้องผู้ใช้ / Reverse ปกป้องเซิร์ฟเวอร์'",
              "ระดับ 2 (จุดสังเกต): ถามตัวเองว่าตัวอย่างนั้นติดตั้งไว้เพื่อช่วยคนเปิดเว็บ หรือเพื่อช่วยเซิร์ฟเวอร์ที่ให้บริการ",
              "ระดับ 3 (เฉลย): VPN และกรองเว็บโรงเรียน = Forward ส่วนหน้าเว็บ example-uni.ac.th และ CDN = Reverse"
            ]
          },
          { id: "quiz", label: "4. Quiz", showHint: false, hints: [] }
        ],
        quiz: {
          id: "quiz-3",
          question: "กฎจำง่ายใดแยก Forward Proxy กับ Reverse Proxy ได้ตรงที่สุด?",
          choices: [
            { id: "a", text: "Forward ปกป้องผู้ใช้ / Reverse ปกป้องเซิร์ฟเวอร์", isCorrect: true, feedback: "ถูกต้อง จากด่านถัดไปเราจะโฟกัส Reverse Proxy ทั้งหมด" },
            { id: "b", text: "Forward ใช้กับ HTTPS / Reverse ใช้กับ HTTP", isCorrect: false, feedback: "ทั้งคู่รองรับ HTTP และ HTTPS ได้เหมือนกัน" },
            { id: "c", text: "ทั้งสองแบบตั้งอยู่ฝั่งเดียวกันแต่คนละชื่อ", isCorrect: false, feedback: "ตั้งอยู่คนละฝั่งของเครือข่ายและทำหน้าที่ปกป้องคนละฝ่าย" }
          ]
        }
      },
      {
        id: "stage-4",
        order: 4,
        slug: "reverse-proxy-basics",
        shortName: "Nginx Config",
        badge: "ด่าน 4 · ด่านเน้น",
        title: "ด่าน 4: Reverse Proxy พื้นฐาน",
        subtitle: "เปิดม่านกล่องปริศนา 203.0.113.10 แล้วตั้งค่า Nginx ส่งต่อให้ถูกบริการ",
        topologyTitle: "เปิดม่านดู 3 บริการหลังบ้านของ example-uni.ac.th",
        estimatedMinutes: 10,
        skippable: false,
        coreIdea: "Reverse Proxy อ่าน server_name และ location เพื่อส่งต่อ (proxy_pass) ไปยังบริการหลังบ้านที่ถูกต้อง พร้อมแนบ X-Forwarded-For",
        metaphors: [
          { term: "พนักงานต้อนรับหน้าตึก", desc: "อ่านโดเมน (server_name) และเส้นทาง (location) แล้วส่งต่อให้ถูกบริการ (proxy_pass)", icon: "signpost" }
        ],
        vocab: [
          { term: "server_name", def: "ชื่อโดเมนที่บล็อกนี้ดูแล", example: "server_name example-uni.ac.th;" },
          { term: "location", def: "เส้นทาง URL ที่ต้องการจับคู่", example: "location /library { ... }" },
          { term: "proxy_pass", def: "ปลายทางบริการหลังบ้าน", example: "proxy_pass http://library-svc:4000;" }
        ],
        learningTakeaway: "แค่ config ชี้ไปเครื่องที่ปิดอยู่ก็เกิด 502 ทันที และ X-Forwarded-For ช่วยให้หลังบ้านรู้ IP ผู้ใช้จริง",
        objectives: [
          { id: "obj-4-config", label: "เลือก proxy_pass สำหรับ /library และ /register แล้วกด Reload & Test จนเขียวครบ" },
          { id: "obj-4-xff", label: "ลองสลับสวิตช์ X-Forwarded-For เพื่อเทียบ Log หลังบ้าน" }
        ],
        subPages: [
          { id: "concept", label: "1. แนวคิด", showHint: false, hints: [] },
          {
            id: "nginx",
            label: "2. ตั้งค่า Nginx",
            showHint: true,
            hints: [
              "ระดับ 1 (แนวคิด): ดูชื่อบริการและพอร์ตบนแผนผังด้านซ้าย แล้วจับคู่ให้ตรงกับ location /library และ /register",
              "ระดับ 2 (จุดสังเกต): หลีกเลี่ยง offline-node:9999 เพราะเครื่องนั้นปิดทำงานอยู่และจะคืนค่า 502 Bad Gateway",
              "ระดับ 3 (เฉลย): เลือก /library -> library-svc:4000 และ /register -> register-svc:5000 แล้วกดปุ่ม Reload & Test Config"
            ]
          },
          { id: "xff", label: "3. X-Forwarded-For", showHint: false, hints: [] },
          { id: "quiz", label: "4. Quiz", showHint: false, hints: [] }
        ],
        quiz: {
          id: "quiz-4",
          question: "คำสั่งใดใน Nginx config ที่ระบุว่า 'ให้ส่งต่อคำขอไปยังเครื่องหลังบ้านใด'?",
          choices: [
            { id: "a", text: "server_name", isCorrect: false, feedback: "server_name ใช้ระบุชื่อโดเมน ไม่ใช่ปลายทางหลังบ้าน" },
            { id: "b", text: "proxy_pass", isCorrect: true, feedback: "ถูกต้อง proxy_pass ระบุที่อยู่ของบริการหลังบ้าน ส่วน location จับคู่ path" },
            { id: "c", text: "listen 443", isCorrect: false, feedback: "listen ระบุพอร์ตที่ Proxy เปิดรับคำขอภายนอก" }
          ]
        }
      },
      {
        id: "stage-5",
        order: 5,
        slug: "reverse-proxy-advanced",
        shortName: "LB & Health",
        badge: "ด่าน 5 · ขยับขึ้น",
        title: "ด่าน 5: Load Balancing & Health Check",
        subtitle: "กระจายงานไม่ให้ล้น และถอดเครื่องที่เสียออกอัตโนมัติ",
        topologyTitle: "Web Cluster (web-1, web-2, web-3 รับได้เครื่องละ 3 req/s)",
        estimatedMinutes: 8,
        skippable: false,
        coreIdea: "Reverse Proxy ทำหน้าที่กระจายงาน (Load Balancing) เช็กสุขภาพ (Health Check) รวมถึง SSL, Cache และ Rate Limit",
        metaphors: [
          { term: "Load Balancing", desc: "ผู้จัดการคิวกระจายคนเข้า 3 เคาน์เตอร์ไม่ให้ช่องเดียวล้น", icon: "scale" },
          { term: "Health Check", desc: "คอยเช็กทุก 2 วินาที ถ้าเครื่องไหนพังก็ถอดออกจากคิวอัตโนมัติ", icon: "heart-pulse" }
        ],
        vocab: [
          { term: "Load Balancing", def: "กระจายคำขอให้หลายเครื่อง", example: "Round Robin สลับ web-1 -> web-2 -> web-3" },
          { term: "Health Check", def: "ตรวจสุขภาพแล้วถอดเครื่องที่พังออก", example: "Probe ทุก 2s (max_fails: 2)" }
        ],
        learningTakeaway: "ยิ่ง Proxy ทำหลายหน้าที่เท่าไร มันยิ่งกลายเป็นจุดสำคัญที่ระบบทั้งหมดพึ่งพามากขึ้นเท่านั้น",
        objectives: [
          { id: "obj-5-lb", label: "5A: เปลี่ยนโหมดเป็น Round Robin และรักษา 0% drop ที่ 6 req/s นาน 8 วินาที" },
          { id: "obj-5-hc", label: "5B: จำลอง web-2 พัง เปิด Active Health Check จนถอดออกและรักษา 0% นาน 6 วินาที" },
          { id: "obj-5-cards", label: "เปิดอ่านการ์ดความรู้เสริมครบ 3 ใบ (SSL / Caching / Rate Limit)" }
        ],
        knowledgeCards: [
          {
            id: "ssl",
            title: "SSL Termination",
            icon: "lock",
            summary: "ถอดรหัส HTTPS ที่ Proxy เพียงจุดเดียว",
            detail: "Reverse Proxy จัดการใบรับรอง SSL/TLS และถอดรหัสที่ด่านหน้า แล้วส่งต่อภายในด้วยความเร็วสูง ลดภาระหลังบ้านทุกเครื่อง",
            realWorldExample: "อัปเดตใบรับรอง HTTPS ของ example-uni.ac.th ที่จุดเดียว ครอบคลุมทั้งเว็บหลัก ห้องสมุด และลงทะเบียน"
          },
          {
            id: "caching",
            title: "Caching",
            icon: "zap",
            summary: "จำคำตอบหน้าเว็บยอดนิยมไว้ตอบแทนทันที",
            detail: "ข้อมูลที่ไม่เปลี่ยนทุกวินาที เช่น หน้าประกาศหรือไฟล์โลโก้ Proxy สามารถเก็บสำเนาไว้ตอบทันทีโดยไม่ต้องกวนฐานข้อมูล",
            realWorldExample: "ช่วยรับมือช่วงเปิดเทอมที่มีนักศึกษาเข้าหน้าแรก example-uni.ac.th พร้อมกันจำนวนมาก"
          },
          {
            id: "rate",
            title: "Rate Limiting",
            icon: "shield",
            summary: "จำกัดจำนวนคำขอต่อวินาทีต่อ IP",
            detail: "ตั้งเพดานคำขอต่อผู้ใช้เพื่อกันบอทหรือสคริปต์ที่กดรัวผิดปกติไม่ให้ไปทำลายบริการหลังบ้าน",
            realWorldExample: "จำกัดรีเฟรชหน้าลงทะเบียนไม่เกิน 10 ครั้ง/วินาทีต่อ IP เพื่อกันระบบล่ม"
          }
        ],
        subPages: [
          { id: "concept", label: "1. แนวคิด", showHint: false, hints: [] },
          {
            id: "lb",
            label: "2. 5A กระจายงาน",
            showHint: true,
            hints: [
              "ระดับ 1 (แนวคิด): ทราฟฟิกจะไต่จาก 2 -> 4 -> 6 req/s แต่เครื่องเดียวรับได้แค่ 3 req/s จึงต้องแบ่งงาน",
              "ระดับ 2 (จุดสังเกต): เมื่อเปลี่ยนเป็น Round Robin ทั้ง 3 เครื่องจะรับเครื่องละ 2 req/s (67% load, 0% drop)",
              "ระดับ 3 (เฉลย): คลิกเลือก 'Round Robin (3 เครื่อง)' แล้วรอแถบเสถียรครบ 8 วินาที"
            ]
          },
          {
            id: "hc",
            label: "3. 5B เช็กสุขภาพ",
            showHint: true,
            hints: [
              "ระดับ 1 (แนวคิด): เมื่อ web-2 พัง หาก Proxy ยังส่งคนไปจะเกิด error ~33% ต้องเปิด Probe ตรวจสุขภาพ",
              "ระดับ 2 (จุดสังเกต): หลังเปิด Active Health Check ระบบจะส่ง Probe ทุก 2 วินาที ครบ 2 ครั้ง (4 วินาที) จึงถอด web-2 ออก",
              "ระดับ 3 (เฉลย): กด 'จำลอง web-2 พัง' จากนั้นกด 'เปิด Active Health Check' แล้วรอให้ครบ 6 วินาทีที่ error 0%"
            ]
          },
          { id: "cards", label: "4. ความสามารถเสริม", showHint: false, hints: [] },
          { id: "quiz", label: "5. Quiz", showHint: false, hints: [] }
        ],
        quiz: {
          id: "quiz-5",
          question: "ข้อใดอธิบายบทบาทของ Health Check บน Reverse Proxy ได้ถูกต้อง?",
          choices: [
            { id: "a", text: "ช่วยซ่อมฮาร์ดแวร์ของเซิร์ฟเวอร์ที่เสียให้เปิดติดเอง", isCorrect: false, feedback: "Health Check แค่แยกเครื่องเสียออกจากทราฟฟิก ทีมงานยังต้องซ่อมเครื่องจริงภายหลัง" },
            { id: "b", text: "ทำให้ไม่จำเป็นต้องใช้หมายเลข IP", isCorrect: false, feedback: "ระบบยังสื่อสารด้วย IP และ Port ตามปกติ" },
            { id: "c", text: "ตรวจจับเครื่องหลังบ้านที่เสียแล้วถอดออกจากคิวชั่วคราวไม่ให้ผู้ใช้เจอ 502", isCorrect: true, feedback: "ถูกต้อง ยิ่ง Proxy ทำหลายหน้าที่เท่าไร มันยิ่งสำคัญต่อทั้งระบบมากขึ้นเท่านั้น" }
          ]
        }
      },
      {
        id: "stage-6",
        order: 6,
        slug: "boss-proxy-down",
        shortName: "BOSS",
        badge: "ด่าน 6 · BOSS",
        title: "ด่าน 6: Boss \"Proxy ล่ม\"",
        subtitle: "บทพิสูจน์ Single Point of Failure และการแก้ด้วย Failover",
        topologyTitle: "วิกฤตทางเข้าทางเดียว (VIP 203.0.113.10 -> Proxy-1 / Proxy-2)",
        estimatedMinutes: 10,
        skippable: false,
        coreIdea: "เมื่อทุกบริการใช้ Reverse Proxy ตัวเดียวเป็นทางเข้า มันคือ Single Point of Failure (SPOF) ทางแก้คือเพิ่ม Proxy ตัวสำรองแบบ Failover",
        metaphors: [
          { term: "Single Point of Failure", desc: "ประตูหน้าตึกมีบานเดียวแล้วกุญแจพัง คนข้างในพร้อมบริการแต่ไม่มีใครเข้าตึกได้", icon: "alert-triangle" },
          { term: "Failover", desc: "มีประตูสำรอง (Proxy-2) รับช่วงต่อทันทีเมื่อบานแรกดับ", icon: "shield-check" }
        ],
        vocab: [
          { term: "Single Point of Failure", def: "จุดเดียวที่พังแล้วพังทั้งระบบ", example: "มี Reverse Proxy เพียงตัวเดียว" },
          { term: "Failover / Redundancy", def: "ตัวสำรองที่สลับรับช่วงต่อทันที", example: "VIP 203.0.113.10 สลับจาก Proxy-1 ไป Proxy-2" }
        ],
        learningTakeaway: "ทางเข้าทางเดียว ถ้าพังคือพังหมด ต้องมีตัวสำรอง — พร้อมทั้ง Monitor และตรวจ config ก่อน Reload เสมอ",
        objectives: [
          { id: "obj-6-baseline", label: "1. รัน curl ตอนปกติ (200 OK)" },
          { id: "obj-6-chaos", label: "2. กด Chaos ปิด Proxy-1 แล้วรัน curl ยืนยัน Connection refused ทั้งที่หลังบ้านยังเขียว" },
          { id: "obj-6-failover", label: "3. เพิ่ม Proxy-2 เปิด Failover แล้วกดทดสอบปิด Proxy-1 อีกครั้ง + รัน curl จนได้ 200 OK" },
          { id: "obj-6-postmortem", label: "4. เรียงลำดับห่วงโซ่เหตุการณ์ Post-Mortem ให้ถูกต้อง" }
        ],
        postmortemSteps: [
          { id: "pm-1", label: "Reverse Proxy-1 หยุดทำงาน" },
          { id: "pm-2", label: "DNS ชี้มาที่ทางเข้านี้ทางเดียวและไม่มีตัวสำรอง" },
          { id: "pm-3", label: "ผู้ใช้เห็น Connection refused ทุกบริการ ทั้งที่หลังบ้านทั้ง 3 ตัวยังเขียว" },
          { id: "pm-4", label: "เพิ่ม Proxy-2 และเปิด Failover ระบบจึงกลับมาให้บริการได้" }
        ],
        operationalTips: [
          { title: "Monitor ตัว Proxy อยู่เสมอ", detail: "ตั้งแจ้งเตือนสถานะกระบวนการ, CPU/RAM และอัตรา 5xx ของ Reverse Proxy ทันที" },
          { title: "ตรวจ Config ก่อน Reload", detail: "ใช้คำสั่งทดสอบเช่น nginx -t เสมอ เพราะไฟล์ config ผิดบรรทัดเดียวอาจทำให้ Proxy ดับทั้งระบบได้" }
        ],
        subPages: [
          { id: "concept", label: "1. แนวคิด", showHint: false, hints: [] },
          {
            id: "chaos",
            label: "2. พังระบบ (Chaos)",
            showHint: true,
            hints: [
              "ระดับ 1 (แนวคิด): ทดลองเช็กสถานะปกติด้วย curl ก่อน แล้วค่อยจำลองวิกฤตปิด Proxy-1",
              "ระดับ 2 (จุดสังเกต): หลังปิด Proxy-1 ให้สังเกตว่าแถบสถานะข้างบนแดงหมด แต่ 3 กล่องหลังบ้านยังเขียว แล้วรัน curl ซ้ำ",
              "ระดับ 3 (เฉลย): กดชิป 'curl https://example-uni.ac.th' -> กดปุ่มแดง 'CHAOS: ปิด Reverse Proxy-1' -> กดชิป 'curl' ซ้ำ"
            ]
          },
          {
            id: "failover",
            label: "3. กู้ระบบ (Failover)",
            showHint: true,
            hints: [
              "ระดับ 1 (แนวคิด): เราต้องมีตัวสำรอง (Proxy-2) และผูก Virtual IP 203.0.113.10 ให้สลับอัตโนมัติ",
              "ระดับ 2 (จุดสังเกต): หลังเปิด Failover ระบบจะคืนค่า Proxy-1 เพื่อรอให้คุณกด 'ทดสอบปิด Proxy-1 อีกครั้ง' แล้วค่อยรัน curl ยืนยัน",
              "ระดับ 3 (เฉลย): กด '+ เพิ่ม Proxy ตัวที่ 2' -> 'เปิดใช้ Active-Passive Failover' -> 'ทดสอบปิด Proxy-1 อีกครั้ง' -> กด 'curl'"
            ]
          },
          {
            id: "postmortem",
            label: "4. สรุปเหตุการณ์",
            showHint: true,
            hints: [
              "ระดับ 1 (แนวคิด): ไล่ตามเหตุและผลจากต้นตอ (อะไรพังก่อน) ไปสู่ผลกระทบ และจบด้วยวิธีแก้ไข",
              "ระดับ 2 (จุดสังเกต): Proxy-1 ดับ -> เพราะมีทางเข้าทางเดียว -> ผู้ใช้จึงเข้าไม่ได้แม้หลังบ้านเขียว -> แก้ด้วย Failover",
              "ระดับ 3 (เฉลย): เรียงลำดับเป็น 1) Proxy-1 หยุดทำงาน -> 2) DNS ชี้ทางเข้าเดียว -> 3) Connection refused ทั้งที่หลังบ้านเขียว -> 4) เพิ่ม Proxy-2 + Failover"
            ]
          },
          { id: "quiz", label: "5. Quiz", showHint: false, hints: [] }
        ],
        quiz: {
          id: "quiz-6",
          question: "เหตุใดทุกบริการถึงแดงพร้อมกันเมื่อปิด Proxy-1 ทั้งที่เครื่องหลังบ้านยังเขียว?",
          choices: [
            { id: "a", text: "เพราะเครื่องหลังบ้านปิดตัวตามอัตโนมัติ", isCorrect: false, feedback: "สังเกตบนแผนผังได้ว่า main-web, library-svc และ register-svc ยังสีเขียวปกติ" },
            { id: "b", text: "เพราะ Proxy-1 เป็นทางเข้าทางเดียว (Single Point of Failure) ของทุกบริการ", isCorrect: true, feedback: "ถูกต้อง ทางเข้าทางเดียว ถ้าพังคือพังหมด ต้องมีตัวสำรอง" },
            { id: "c", text: "เพราะ DNS ถูกลบชื่อเว็บออกไป", isCorrect: false, feedback: "DNS ยังแปลงชื่อได้ปกติ แต่การเชื่อมต่อที่ Proxy ถูกปฏิเสธ" }
          ]
        }
      }
    ]
  };

  root.GAME_DATA = GAME_DATA;
})(typeof window !== "undefined" ? window : globalThis);
