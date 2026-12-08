(function () {
  "use strict";

  var DATA = window.GAME_DATA;
  var STORAGE_KEY = "how_to_crash_proto_v3";
  var SCHEMA_VERSION = DATA.schemaVersion;
  var ALLOWED_HOSTS = ["example-uni.ac.th", "203.0.113.10"];

  var PRETEST_QUESTIONS = DATA.preTest.questions;
  var POSTTEST_QUESTIONS = DATA.postTest.questions;
  var CAPSTONE_QUESTIONS = [DATA.capstone.impactPart, DATA.capstone.solutionPart];
  var SURVEY_QUESTIONS = DATA.feedbackSurvey.questions;
  var STAGES = DATA.stages;

  var memoryFallback = null;
  var storageFallbackActive = false;
  var packetAnimFrame = null;
  var simTimerId = null;

  function shuffleIds(items) {
    var ids = [];
    for (var i = 0; i < items.length; i++) {
      ids.push(items[i].id);
    }
    for (var j = ids.length - 1; j > 0; j--) {
      var k = Math.floor(Math.random() * (j + 1));
      var tmp = ids[j];
      ids[j] = ids[k];
      ids[k] = tmp;
    }
    return ids;
  }

  function shuffleNonIdentity(items) {
    var ids = shuffleIds(items);
    var isIdentity = true;
    for (var i = 0; i < items.length; i++) {
      if (ids[i] !== items[i].id) {
        isIdentity = false;
        break;
      }
    }
    if (isIdentity && ids.length >= 2) {
      var tmp = ids[0];
      ids[0] = ids[1];
      ids[1] = tmp;
    }
    return ids;
  }

  function buildInitialQuizOrder() {
    var order = {};
    var i;
    for (i = 0; i < PRETEST_QUESTIONS.length; i++) {
      order[PRETEST_QUESTIONS[i].id] = shuffleIds(PRETEST_QUESTIONS[i].choices);
    }
    for (i = 0; i < POSTTEST_QUESTIONS.length; i++) {
      order[POSTTEST_QUESTIONS[i].id] = shuffleIds(POSTTEST_QUESTIONS[i].choices);
    }
    for (i = 0; i < STAGES.length; i++) {
      order[STAGES[i].quiz.id] = shuffleIds(STAGES[i].quiz.choices);
    }
    for (i = 0; i < CAPSTONE_QUESTIONS.length; i++) {
      order[CAPSTONE_QUESTIONS[i].id] = shuffleIds(CAPSTONE_QUESTIONS[i].choices);
    }
    return order;
  }

  function getOrderedChoices(q) {
    if (!state.quizOrder) state.quizOrder = {};
    if (!state.quizOrder[q.id]) {
      state.quizOrder[q.id] = shuffleIds(q.choices);
    }
    var ids = state.quizOrder[q.id];
    var map = {};
    for (var i = 0; i < q.choices.length; i++) {
      map[q.choices[i].id] = q.choices[i];
    }
    var out = [];
    for (var j = 0; j < ids.length; j++) {
      if (map[ids[j]]) out.push(map[ids[j]]);
    }
    return out.length === q.choices.length ? out : q.choices;
  }

  function createInitialState() {
    var stageProgress = {};
    for (var i = 0; i < STAGES.length; i++) {
      stageProgress[STAGES[i].id] = {
        status: "pending",
        subStepIndex: 0,
        objectives: {},
        hintIndex: {},
        failCounts: {},
        quizChoiceId: null,
        quizAnswered: false,
        quizCorrect: false
      };
    }

    var stage6 = STAGES[5];
    return {
      schemaVersion: SCHEMA_VERSION,
      view: "landing",
      disclaimerAccepted: false,
      currentStageIndex: 0,
      quizOrder: buildInitialQuizOrder(),
      pretestAnswers: {},
      posttestAnswers: {},
      stageProgress: stageProgress,
      terminals: {
        "stage-1": {
          lines: [{ cls: "", text: "พิมพ์ help หรือคลิกชิปคำสั่งด้านล่างเพื่อเริ่มต้น" }],
          history: [],
          historyCursor: 0
        },
        "stage-2": {
          lines: [{ cls: "", text: "ลองเรียก curl -i ดู Header และรหัสสถานะ 200 / 404 / 502" }],
          inspector: null,
          history: [],
          historyCursor: 0
        },
        "stage-6": {
          lines: [{ cls: "", text: "กด curl https://example-uni.ac.th เพื่อเช็กสถานะบริการ" }],
          history: [],
          historyCursor: 0
        }
      },
      stage3: {
        zone: "none",
        answeredClient: false,
        answeredServer: false,
        matches: { vpn: null, school: null, uni: null, cdn: null }
      },
      stage4: {
        libraryTarget: "offline-node:9999",
        registerTarget: "",
        reloadResults: null,
        xffEnabled: false
      },
      stage5: {
        lbMode: "single",
        lbTickCount: 0,
        lbRps: 2,
        lbHoldSec: 0,
        web2Crashed: false,
        hcEnabled: false,
        hcProbeTicks: 0,
        hcFailCount: 0,
        web2Ejected: false,
        hcHoldSec: 0,
        activeCard: "ssl",
        readCards: { ssl: true, caching: false, rate: false }
      },
      stage6: {
        proxy1Online: true,
        proxy2Provisioned: false,
        failoverEnabled: false,
        testedFailoverKill: false,
        postmortemOrder: shuffleNonIdentity(stage6.postmortemSteps),
        postmortemChecked: false,
        postmortemCorrect: false,
        postmortemMessage: ""
      },
      capstoneAnswers: {},
      survey: {
        difficulty: null,
        fun: null,
        comment: ""
      }
    };
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.schemaVersion !== SCHEMA_VERSION || !parsed.stageProgress || !parsed.quizOrder) {
        return createInitialState();
      }
      return parsed;
    } catch (e) {
      storageFallbackActive = true;
      return memoryFallback || createInitialState();
    }
  }

  var state = loadState();

  function saveState() {
    memoryFallback = state;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      storageFallbackActive = true;
    }
    var warnEl = el("storage-warning");
    if (warnEl) warnEl.hidden = !storageFallbackActive;
  }

  function el(id) {
    return document.getElementById(id);
  }

  function currentStage() {
    return STAGES[state.currentStageIndex] || STAGES[0];
  }

  function isStageDoneOrSkipped(stageId) {
    var st = state.stageProgress[stageId].status;
    return st === "done" || st === "skipped";
  }

  // Strict Gating Functions (1.1)
  function objectivesDone(stage) {
    var done = state.stageProgress[stage.id].objectives;
    return stage.objectives.every(function (o) {
      return Boolean(done[o.id]);
    });
  }

  function countCompletedObjectives(stage) {
    var done = state.stageProgress[stage.id].objectives;
    var count = 0;
    for (var i = 0; i < stage.objectives.length; i++) {
      if (done[stage.objectives[i].id]) count++;
    }
    return count;
  }

  function canEnterQuiz(stage) {
    return state.stageProgress[stage.id].status === "skipped" || objectivesDone(stage);
  }

  function canOpenStage(idx) {
    for (var i = 0; i < idx; i++) {
      if (!isStageDoneOrSkipped(STAGES[i].id)) return false;
    }
    return true;
  }

  function allStagesDoneOrSkipped() {
    for (var i = 0; i < STAGES.length; i++) {
      if (!isStageDoneOrSkipped(STAGES[i].id)) return false;
    }
    return true;
  }

  function hasResumeProgress() {
    if (!state.disclaimerAccepted) return false;
    if (state.currentStageIndex > 0) return true;
    for (var i = 0; i < STAGES.length; i++) {
      var p = state.stageProgress[STAGES[i].id];
      if (p.status !== "pending" || p.subStepIndex > 0 || Object.keys(p.objectives).length > 0) {
        return true;
      }
    }
    return Object.keys(state.pretestAnswers).length > 0;
  }

  function completeObjective(stageId, objId) {
    state.stageProgress[stageId].objectives[objId] = true;
    saveState();
  }

  function recordSubpageFail(stageId, pageId) {
    var prog = state.stageProgress[stageId];
    if (!prog.failCounts) prog.failCounts = {};
    prog.failCounts[pageId] = (prog.failCounts[pageId] || 0) + 1;
    saveState();
  }

  // Host & Path Parser (1.2)
  function parseTargetToken(token) {
    var stripped = (token || "").replace(/^https?:\/\//i, "");
    var slashIdx = stripped.indexOf("/");
    var hostPart = slashIdx === -1 ? stripped : stripped.slice(0, slashIdx);
    var pathPart = slashIdx === -1 ? "/" : stripped.slice(slashIdx);
    var host = hostPart.split(/[?#:]/)[0].toLowerCase();
    var path = pathPart.split(/[?#]/)[0].toLowerCase() || "/";
    return { host: host, path: path };
  }

  // Simulation Timer Control (2.1)
  function stopSimTimer() {
    if (simTimerId !== null) {
      window.clearInterval(simTimerId);
      simTimerId = null;
    }
  }

  function checkMarkSvg() {
    return "<svg width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><polyline points='20 6 9 17 4 12'></polyline></svg>";
  }

  // Shared Single-Attempt Quiz Renderer
  function renderSingleAttemptQuiz(container, question, pickedId, onPick) {
    var qHead = document.createElement("div");
    qHead.className = "section-label";
    qHead.textContent = question.question;
    container.appendChild(qHead);

    var note = document.createElement("div");
    note.className = "quiz-note";
    note.textContent = pickedId
      ? "บันทึกคำตอบแล้ว (ตอบได้ 1 ครั้ง)"
      : "เลือกตอบได้ 1 ครั้ง (ไม่สามารถเปลี่ยนคำตอบได้หลังเลือก)";
    container.appendChild(note);

    var orderedChoices = getOrderedChoices(question);
    var opts = document.createElement("div");
    opts.className = "quiz-options";
    var pickedChoice = null;
    var i;

    for (i = 0; i < orderedChoices.length; i++) {
      if (orderedChoices[i].id === pickedId) {
        pickedChoice = orderedChoices[i];
      }
    }

    for (i = 0; i < orderedChoices.length; i++) {
      (function (c) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "quiz-opt";

        var txt = document.createElement("span");
        txt.textContent = c.text;
        b.appendChild(txt);

        if (pickedId) {
          b.disabled = true;
          var tag = document.createElement("span");
          tag.className = "choice-tag";

          if (pickedId === c.id) {
            if (c.isCorrect) {
              b.classList.add("is-correct");
              tag.textContent = "ตอบถูก";
            } else {
              b.classList.add("is-wrong");
              tag.textContent = "ที่เลือก (ผิด)";
            }
            b.appendChild(tag);
          } else if (c.isCorrect && !pickedChoice.isCorrect) {
            b.classList.add("is-reveal-correct");
            tag.textContent = "คำตอบที่ถูก";
            b.appendChild(tag);
          } else {
            b.classList.add("is-muted-after");
          }
        } else {
          b.addEventListener("click", function () {
            onPick(c);
          });
        }

        opts.appendChild(b);
      })(orderedChoices[i]);
    }
    container.appendChild(opts);

    if (pickedChoice) {
      var fb = document.createElement("div");
      fb.className = "quiz-feedback " + (pickedChoice.isCorrect ? "is-ok" : "is-err");
      fb.setAttribute("aria-live", "polite");
      fb.textContent = pickedChoice.feedback;
      container.appendChild(fb);
    }
  }

  function renderStepper() {
    var stepper = el("stage-stepper");
    stepper.innerHTML = "";
    for (var i = 0; i < STAGES.length; i++) {
      (function (idx) {
        var s = STAGES[idx];
        var prog = state.stageProgress[s.id];
        var unlocked = state.disclaimerAccepted && canOpenStage(idx);
        var isActive = state.view === "stage" && state.currentStageIndex === idx;

        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "step-btn";
        if (isActive) {
          btn.classList.add("is-active");
          btn.setAttribute("aria-current", "step");
        }
        if (prog.status === "done") {
          btn.classList.add(prog.quizCorrect ? "is-done" : "is-done-wrong");
        }
        if (prog.status === "skipped") btn.classList.add("is-skipped");
        btn.disabled = !unlocked;

        var dot = document.createElement("span");
        dot.className = "step-dot";
        dot.setAttribute("aria-hidden", "true");
        var label = document.createElement("span");
        label.textContent = s.order + " " + s.shortName;

        btn.appendChild(dot);
        btn.appendChild(label);
        btn.addEventListener("click", function () {
          if (!state.disclaimerAccepted || !canOpenStage(idx)) return;
          state.view = "stage";
          state.currentStageIndex = idx;
          saveState();
          renderApp();
        });
        stepper.appendChild(btn);
      })(i);
    }

    var canSummary = state.disclaimerAccepted && allStagesDoneOrSkipped();
    var sumBtn = document.createElement("button");
    sumBtn.type = "button";
    sumBtn.className = "step-btn" + (state.view === "summary" ? " is-active" : "");
    if (state.view === "summary") sumBtn.setAttribute("aria-current", "step");
    sumBtn.disabled = !canSummary;

    var sDot = document.createElement("span");
    sDot.className = "step-dot";
    sDot.setAttribute("aria-hidden", "true");
    var sLbl = document.createElement("span");
    sLbl.textContent = "สรุป";
    sumBtn.appendChild(sDot);
    sumBtn.appendChild(sLbl);
    sumBtn.addEventListener("click", function () {
      if (!canSummary) return;
      state.view = "summary";
      saveState();
      renderApp();
    });
    stepper.appendChild(sumBtn);
  }

  function renderViews() {
    el("view-landing").hidden = state.view !== "landing";
    el("view-pretest").hidden = state.view !== "pretest";
    el("view-stage").hidden = state.view !== "stage";
    el("view-summary").hidden = state.view !== "summary";
  }

  function renderLanding() {
    var chk = el("chk-disclaimer");
    chk.checked = state.disclaimerAccepted;
    el("btn-start-game").disabled = !state.disclaimerAccepted;
    el("btn-start-pretest").disabled = !state.disclaimerAccepted;

    var resumeBtn = el("btn-resume-game");
    if (hasResumeProgress()) {
      resumeBtn.hidden = false;
      resumeBtn.querySelector("span").textContent = "เล่นต่อ (ด่าน " + (state.currentStageIndex + 1) + ")";
    } else {
      resumeBtn.hidden = true;
    }
  }

  function renderQuestionGroup(container, questions, answersMap, onSave) {
    container.innerHTML = "";
    var score = 0;
    var answeredCount = 0;

    for (var i = 0; i < questions.length; i++) {
      (function (q) {
        var card = document.createElement("div");
        card.className = "card";
        var pickedId = answersMap[q.id] || null;
        if (pickedId) {
          answeredCount++;
          for (var j = 0; j < q.choices.length; j++) {
            if (q.choices[j].id === pickedId && q.choices[j].isCorrect) score++;
          }
        }
        renderSingleAttemptQuiz(card, q, pickedId, function (c) {
          if (answersMap[q.id]) return;
          answersMap[q.id] = c.id;
          onSave();
        });
        container.appendChild(card);
      })(questions[i]);
    }
    return { score: score, answeredCount: answeredCount, total: questions.length };
  }

  function renderPretest() {
    var summary = renderQuestionGroup(el("pretest-questions"), PRETEST_QUESTIONS, state.pretestAnswers, function () {
      saveState();
      renderPretest();
    });

    var resBox = el("pretest-result");
    if (summary.answeredCount === summary.total) {
      resBox.hidden = false;
      resBox.textContent = "คะแนน Pre-Test ของคุณ: " + summary.score + " / " + summary.total + " (พร้อมเริ่มด่าน 1 แล้ว)";
    } else {
      resBox.hidden = true;
    }
  }

  // SVG Topology Helpers
  function svgEl(tag, attrs) {
    var node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (var k in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, k)) {
        node.setAttribute(k, String(attrs[k]));
      }
    }
    return node;
  }

  function computeStage5NodeMetrics() {
    var s5 = state.stage5;
    if (!s5.web2Crashed) {
      if (s5.lbMode === "single") {
        var w1SinglePct = Math.min(100, Math.round((s5.lbRps / 3) * 100));
        return {
          clientSub: s5.lbRps + " req/s",
          proxySub: "Load Balancer (Single)",
          w1: { load: w1SinglePct, status: s5.lbRps > 3 ? "err" : "ok", sub: "10.0.1.21:8080" },
          w2: { load: 0, status: "ok", sub: "10.0.1.22:8080" },
          w3: { load: 0, status: "ok", sub: "10.0.1.23:8080" }
        };
      }
      var eachPct = Math.min(100, Math.round(((s5.lbRps / 3) / 3) * 100));
      return {
        clientSub: s5.lbRps + " req/s",
        proxySub: "Load Balancer (Round Robin)",
        w1: { load: eachPct, status: "ok", sub: "10.0.1.21:8080" },
        w2: { load: eachPct, status: "ok", sub: "10.0.1.22:8080" },
        w3: { load: eachPct, status: "ok", sub: "10.0.1.23:8080" }
      };
    }

    if (s5.hcEnabled && s5.web2Ejected) {
      return {
        clientSub: "4 req/s",
        proxySub: "LB + Probe (Ejected web-2)",
        w1: { load: 67, status: "ok", sub: "10.0.1.21:8080" },
        w2: { load: 0, status: "err", sub: "Ejected (Health Fail)" },
        w3: { load: 67, status: "ok", sub: "10.0.1.23:8080" }
      };
    }

    return {
      clientSub: "4 req/s",
      proxySub: s5.hcEnabled ? "Probe กำลังตรวจ (" + s5.hcFailCount + "/2)" : "ไม่มี Health Check",
      w1: { load: 45, status: "ok", sub: "10.0.1.21:8080" },
      w2: { load: 0, status: "err", sub: "10.0.1.22 (พัง)" },
      w3: { load: 45, status: "ok", sub: "10.0.1.23:8080" }
    };
  }

  function getStageTopologyModel(stageId) {
    var nodes = {};
    var edges = [];
    var shield = null;

    if (stageId === "stage-1") {
      nodes = {
        client: { x: 110, y: 180, title: "นักศึกษา (คุณ)", sub: "198.51.100.42", status: "ok" },
        dns: { x: 320, y: 90, title: "สมุดโทรศัพท์ DNS", sub: "198.51.100.53:53", status: "accent" },
        "proxy-1": { x: 520, y: 180, title: "กล่องปริศนา", sub: "203.0.113.10", status: "warn" }
      };
      edges = [
        { from: "client", to: "dns", dashed: true, label: "ถามหา IP" },
        { from: "client", to: "proxy-1", dashed: false, label: "เชื่อมต่อไป 203.0.113.10" }
      ];
    } else if (stageId === "stage-2") {
      nodes = {
        client: { x: 120, y: 180, title: "นักศึกษา (curl)", sub: "198.51.100.42", status: "ok" },
        "proxy-1": { x: 510, y: 180, title: "กล่องปริศนา (HTTPS :443)", sub: "203.0.113.10", status: "warn" }
      };
      edges = [
        { from: "client", to: "proxy-1", dashed: false, label: "Host: example-uni.ac.th" }
      ];
    } else if (stageId === "stage-3") {
      var px = state.stage3.zone === "client-side" ? 235 : state.stage3.zone === "server-side" ? 405 : 320;
      var py = state.stage3.zone === "none" ? 80 : 180;
      var pTitle = state.stage3.zone === "client-side" ? "Forward Proxy" : state.stage3.zone === "server-side" ? "Reverse Proxy" : "ตัวกลาง Proxy";
      nodes = {
        client: { x: 95, y: 180, title: "ผู้ใช้งาน", sub: "198.51.100.42", status: "ok" },
        "proxy-1": { x: px, y: py, title: pTitle, sub: "203.0.113.10", status: "accent" },
        "main-web": { x: 540, y: 110, title: "เว็บหลัก", sub: "10.0.1.11:3000", status: "ok" },
        "library-svc": { x: 540, y: 180, title: "ห้องสมุด", sub: "10.0.1.12:4000", status: "ok" },
        "register-svc": { x: 540, y: 250, title: "ลงทะเบียน", sub: "10.0.1.13:5000", status: "ok" }
      };
      edges = [
        { from: "client", to: "proxy-1", dashed: false, label: "" },
        { from: "proxy-1", to: "library-svc", dashed: true, label: "" }
      ];
      if (state.stage3.zone === "client-side") {
        shield = { x: 22, y: 120, w: 280, h: 120, text: "โล่ซ่อนตัวตนฝั่งผู้ใช้ (Forward)" };
      } else if (state.stage3.zone === "server-side") {
        shield = { x: 332, y: 62, w: 286, h: 236, text: "โล่ซ่อนโครงสร้างเซิร์ฟเวอร์ (Reverse)" };
      }
    } else if (stageId === "stage-4") {
      var libNode = state.stage4.libraryTarget ? state.stage4.libraryTarget.split(":")[0] : "";
      var regNode = state.stage4.registerTarget ? state.stage4.registerTarget.split(":")[0] : "";
      nodes = {
        client: { x: 90, y: 180, title: "นักศึกษา", sub: "198.51.100.42", status: "ok" },
        "proxy-1": { x: 295, y: 180, title: "Reverse Proxy (Nginx)", sub: "203.0.113.10 (10.0.1.2)", status: "accent" },
        "main-web": { x: 535, y: 70, title: "main-web", sub: "10.0.1.11:3000", status: "ok" },
        "library-svc": { x: 535, y: 145, title: "library-svc", sub: "10.0.1.12:4000", status: "ok" },
        "register-svc": { x: 535, y: 220, title: "register-svc", sub: "10.0.1.13:5000", status: "ok" },
        "offline-node": { x: 535, y: 295, title: "offline-node", sub: "10.0.1.99:9999 (ปิด)", status: "err" }
      };
      edges = [
        { from: "client", to: "proxy-1", dashed: false, label: "HTTPS :443" },
        { from: "proxy-1", to: "main-web", dashed: false, label: "/ -> :3000" }
      ];
      if (nodes[libNode]) edges.push({ from: "proxy-1", to: libNode, dashed: libNode === "offline-node", label: "/library" });
      if (nodes[regNode]) edges.push({ from: "proxy-1", to: regNode, dashed: regNode === "offline-node", label: "/register" });
    } else if (stageId === "stage-5") {
      var s5 = state.stage5;
      var m = computeStage5NodeMetrics();
      nodes = {
        client: { x: 95, y: 180, title: "นักศึกษา (ทราฟฟิก)", sub: m.clientSub, status: "ok" },
        "proxy-1": { x: 295, y: 180, title: "Reverse Proxy", sub: m.proxySub, status: "accent" },
        "web-1": { x: 530, y: 90, title: "web-1 (3 req/s)", sub: m.w1.sub, status: m.w1.status, loadPct: m.w1.load },
        "web-2": { x: 530, y: 180, title: "web-2 (3 req/s)", sub: m.w2.sub, status: m.w2.status, loadPct: m.w2.load },
        "web-3": { x: 530, y: 270, title: "web-3 (3 req/s)", sub: m.w3.sub, status: m.w3.status, loadPct: m.w3.load }
      };
      edges = [
        { from: "client", to: "proxy-1", dashed: false, label: "" },
        { from: "proxy-1", to: "web-1", dashed: false, label: "" },
        { from: "proxy-1", to: "web-2", dashed: s5.hcEnabled && s5.web2Crashed, label: s5.hcEnabled ? "Probe" : "" },
        { from: "proxy-1", to: "web-3", dashed: false, label: "" }
      ];
    } else if (stageId === "stage-6") {
      var s6 = state.stage6;
      var vipOnline = s6.proxy1Online || (s6.failoverEnabled && s6.proxy2Provisioned);
      nodes = {
        client: { x: 85, y: 180, title: "นักศึกษา", sub: "198.51.100.42", status: "ok" },
        vip: { x: 220, y: 180, title: "VIP กลาง", sub: "203.0.113.10", status: vipOnline ? "accent" : "err" },
        "proxy-1": { x: 375, y: 110, title: "Proxy-1", sub: s6.proxy1Online ? "Active" : "OFFLINE", status: s6.proxy1Online ? "ok" : "err" },
        "proxy-2": {
          x: 375,
          y: 250,
          title: "Proxy-2",
          sub: !s6.proxy2Provisioned ? "ยังไม่ติดตั้ง" : !s6.proxy1Online && s6.failoverEnabled ? "ACTIVE (Failover)" : "203.0.113.11 Standby",
          status: !s6.proxy2Provisioned ? "muted" : !s6.proxy1Online && s6.failoverEnabled ? "ok" : "warn"
        },
        "main-web": { x: 545, y: 90, title: "main-web", sub: "10.0.1.11 (เขียว)", status: "ok" },
        "library-svc": { x: 545, y: 180, title: "library-svc", sub: "10.0.1.12 (เขียว)", status: "ok" },
        "register-svc": { x: 545, y: 270, title: "register-svc", sub: "10.0.1.13 (เขียว)", status: "ok" }
      };
      edges = [
        { from: "client", to: "vip", dashed: false, label: ":443" },
        { from: "vip", to: "proxy-1", dashed: !s6.proxy1Online, label: "" },
        { from: "vip", to: "proxy-2", dashed: !(s6.failoverEnabled && !s6.proxy1Online), label: s6.failoverEnabled ? "Failover" : "" },
        { from: "proxy-1", to: "main-web", dashed: !s6.proxy1Online, label: "" },
        { from: "proxy-1", to: "library-svc", dashed: !s6.proxy1Online, label: "" },
        { from: "proxy-1", to: "register-svc", dashed: !s6.proxy1Online, label: "" }
      ];
      if (s6.proxy2Provisioned) {
        edges.push({ from: "proxy-2", to: "main-web", dashed: !(!s6.proxy1Online && s6.failoverEnabled), label: "" });
        edges.push({ from: "proxy-2", to: "library-svc", dashed: !(!s6.proxy1Online && s6.failoverEnabled), label: "" });
        edges.push({ from: "proxy-2", to: "register-svc", dashed: !(!s6.proxy1Online && s6.failoverEnabled), label: "" });
      }
    }

    return { nodes: nodes, edges: edges, shield: shield };
  }

  function statusColor(status) {
    if (status === "ok") return "#4cc38a";
    if (status === "warn") return "#e5a84b";
    if (status === "err") return "#e5484d";
    if (status === "accent") return "#38bdf8";
    return "#85858b";
  }

  function renderTopology() {
    var stage = currentStage();
    el("topology-stage-label").textContent = stage.topologyTitle;
    var svg = el("topology-svg");
    svg.innerHTML = "";

    var model = getStageTopologyModel(stage.id);

    var bar = el("service-status-bar");
    if (stage.id === "stage-6") {
      bar.hidden = false;
      bar.innerHTML = "";
      var s6 = state.stage6;
      var externalUp = s6.proxy1Online || (s6.proxy2Provisioned && s6.failoverEnabled);
      var services = [
        { name: "เว็บหลัก (/)" },
        { name: "ห้องสมุด (/library)" },
        { name: "ลงทะเบียน (/register)" }
      ];
      for (var i = 0; i < services.length; i++) {
        var pill = document.createElement("div");
        pill.className = "service-pill " + (externalUp ? "is-up" : "is-down");
        var t = document.createElement("span");
        t.className = "service-pill-title";
        t.textContent = services[i].name;
        var st = document.createElement("span");
        st.className = "service-pill-status";
        st.textContent = externalUp ? "200 OK (เข้าใช้งานได้)" : "Connection refused (ล่ม)";
        pill.appendChild(t);
        pill.appendChild(st);
        bar.appendChild(pill);
      }
    } else {
      bar.hidden = true;
    }

    // 1. Shield overlay for Stage 3
    if (model.shield) {
      svg.appendChild(svgEl("rect", {
        x: model.shield.x,
        y: model.shield.y,
        width: model.shield.w,
        height: model.shield.h,
        rx: 12,
        fill: "rgba(56, 189, 248, 0.06)",
        stroke: "rgba(56, 189, 248, 0.45)",
        "stroke-dasharray": "6 4"
      }));
      var stxt = svgEl("text", {
        x: model.shield.x + 12,
        y: model.shield.y + 20,
        fill: "#38bdf8",
        "font-size": 11,
        "font-family": "var(--font-sans)"
      });
      stxt.textContent = model.shield.text;
      svg.appendChild(stxt);
    }

    // 2. Draw Edge lines first (behind packets and node boxes)
    var eIdx;
    for (eIdx = 0; eIdx < model.edges.length; eIdx++) {
      var edge = model.edges[eIdx];
      var fromNode = model.nodes[edge.from];
      var toNode = model.nodes[edge.to];
      if (!fromNode || !toNode) continue;

      svg.appendChild(svgEl("line", {
        x1: fromNode.x,
        y1: fromNode.y,
        x2: toNode.x,
        y2: toNode.y,
        stroke: "rgba(237, 237, 237, 0.22)",
        "stroke-width": 1.5,
        "stroke-dasharray": edge.dashed ? "5 4" : "none"
      }));
    }

    // 3. Packet layer sits above lines and BEHIND edge labels and node boxes
    svg.appendChild(svgEl("g", { id: "packet-layer" }));

    // 4. Draw Edge labels
    for (eIdx = 0; eIdx < model.edges.length; eIdx++) {
      var lblEdge = model.edges[eIdx];
      var fn = model.nodes[lblEdge.from];
      var tn = model.nodes[lblEdge.to];
      if (!fn || !tn || !lblEdge.label) continue;

      var mx = (fn.x + tn.x) / 2;
      var my = (fn.y + tn.y) / 2 - 8;
      var lbl = svgEl("text", {
        x: mx,
        y: my,
        "text-anchor": "middle",
        fill: "#a1a1a6",
        "font-size": 10,
        "font-family": "var(--font-mono)"
      });
      lbl.textContent = lblEdge.label;
      svg.appendChild(lbl);
    }

    // 5. Draw Nodes on top
    var boxW = 136;
    var boxH = 54;
    for (var key in model.nodes) {
      if (!Object.prototype.hasOwnProperty.call(model.nodes, key)) continue;
      var n = model.nodes[key];
      var col = statusColor(n.status);
      var g = svgEl("g", {});
      var rx = n.x - boxW / 2;
      var ry = n.y - boxH / 2;

      g.appendChild(svgEl("rect", {
        x: rx,
        y: ry,
        width: boxW,
        height: boxH,
        rx: 10,
        fill: "#19191b",
        stroke: n.status === "err" ? "#e5484d" : n.status === "accent" ? "#38bdf8" : "rgba(237,237,237,0.16)",
        "stroke-width": n.status === "err" || n.status === "accent" ? 1.5 : 1,
        "data-node-rect": key
      }));

      g.appendChild(svgEl("circle", {
        cx: rx + 12,
        cy: ry + 16,
        r: 4,
        fill: col,
        "data-node-dot": key
      }));

      var tTitle = svgEl("text", {
        x: rx + 22,
        y: ry + 20,
        fill: "#ededed",
        "font-size": 11,
        "font-weight": 500,
        "font-family": "var(--font-sans)"
      });
      tTitle.textContent = n.title;
      g.appendChild(tTitle);

      var tSub = svgEl("text", {
        x: rx + 12,
        y: ry + 36,
        fill: "#a1a1a6",
        "font-size": 10,
        "font-family": "var(--font-mono)",
        "data-node-sub": key
      });
      tSub.textContent = n.sub;
      g.appendChild(tSub);

      if (typeof n.loadPct === "number") {
        g.appendChild(svgEl("rect", {
          x: rx + 12,
          y: ry + 42,
          width: boxW - 24,
          height: 5,
          rx: 2.5,
          fill: "#232325"
        }));
        var fillW = Math.max(0, Math.min(100, n.loadPct)) * (boxW - 24) / 100;
        g.appendChild(svgEl("rect", {
          x: rx + 12,
          y: ry + 42,
          width: fillW,
          height: 5,
          rx: 2.5,
          fill: col,
          "data-node-bar": key
        }));
      }

      svg.appendChild(g);
    }
  }

  function updateStage5SvgInPlace() {
    var m = computeStage5NodeMetrics();
    var svg = el("topology-svg");
    if (!svg) return;

    function patchNode(id, subText, status, loadPct) {
      var col = statusColor(status);
      var subEl = svg.querySelector("[data-node-sub='" + id + "']");
      if (subEl) subEl.textContent = subText;
      var dotEl = svg.querySelector("[data-node-dot='" + id + "']");
      if (dotEl) dotEl.setAttribute("fill", col);
      var rectEl = svg.querySelector("[data-node-rect='" + id + "']");
      if (rectEl) {
        rectEl.setAttribute("stroke", status === "err" ? "#e5484d" : status === "accent" ? "#38bdf8" : "rgba(237,237,237,0.16)");
      }
      if (typeof loadPct === "number") {
        var barEl = svg.querySelector("[data-node-bar='" + id + "']");
        if (barEl) {
          barEl.setAttribute("width", String(Math.max(0, Math.min(100, loadPct)) * 112 / 100));
          barEl.setAttribute("fill", col);
        }
      }
    }

    patchNode("client", m.clientSub, "ok");
    patchNode("proxy-1", m.proxySub, "accent");
    patchNode("web-1", m.w1.sub, m.w1.status, m.w1.load);
    patchNode("web-2", m.w2.sub, m.w2.status, m.w2.load);
    patchNode("web-3", m.w3.sub, m.w3.status, m.w3.load);
  }

  function animatePacket(nodePath, colorKey, captionText) {
    var stage = currentStage();
    var model = getStageTopologyModel(stage.id);
    if (captionText) {
      el("topology-caption").textContent = captionText;
    }

    // Respect prefers-reduced-motion: reduce (2.4)
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    var points = [];
    for (var i = 0; i < nodePath.length; i++) {
      var n = model.nodes[nodePath[i]];
      if (n) points.push({ x: n.x, y: n.y });
    }
    if (points.length < 2) return;

    if (packetAnimFrame) {
      window.cancelAnimationFrame(packetAnimFrame);
      packetAnimFrame = null;
    }

    var layer = document.getElementById("packet-layer");
    if (!layer) return;
    layer.innerHTML = "";

    var dot = svgEl("circle", {
      cx: points[0].x,
      cy: points[0].y,
      r: 6,
      fill: statusColor(colorKey)
    });
    layer.appendChild(dot);

    var segIndex = 0;
    var segStart = null;
    var segDuration = 380;

    function step(ts) {
      if (segStart === null) segStart = ts;
      var t = Math.min(1, (ts - segStart) / segDuration);
      var p1 = points[segIndex];
      var p2 = points[segIndex + 1];
      dot.setAttribute("cx", String(p1.x + (p2.x - p1.x) * t));
      dot.setAttribute("cy", String(p1.y + (p2.y - p1.y) * t));

      if (t >= 1) {
        segIndex++;
        if (segIndex >= points.length - 1) {
          packetAnimFrame = null;
          return;
        }
        segStart = ts;
      }
      packetAnimFrame = window.requestAnimationFrame(step);
    }

    packetAnimFrame = window.requestAnimationFrame(step);
  }

  // Simulated Terminal (1.2 + 2.4 History)
  function runTerminalCommand(stageId, pageId, rawCmd, refocusInput) {
    var cmd = (rawCmd || "").trim().replace(/\s+/g, " ");
    if (!cmd) return;
    var lower = cmd.toLowerCase();
    var term = state.terminals[stageId];
    if (!term.history) term.history = [];
    if (term.history[term.history.length - 1] !== cmd) {
      term.history.push(cmd);
    }
    term.historyCursor = term.history.length;
    term.lines.push({ cls: "term-line-cmd", text: "$ " + cmd });

    if (lower === "clear") {
      term.lines = [];
      saveState();
      renderStagePage(refocusInput);
      return;
    }

    if (lower === "help") {
      var list = stageId === "stage-1"
        ? "คำสั่งที่ใช้ได้: nslookup example-uni.ac.th, ping example-uni.ac.th, clear"
        : stageId === "stage-2"
        ? "คำสั่งที่ใช้ได้: curl -i https://example-uni.ac.th, .../secret-page, .../old-service, clear"
        : "คำสั่งที่ใช้ได้: curl https://example-uni.ac.th, .../library, .../register, clear";
      term.lines.push({ cls: "", text: list });
      saveState();
      renderStagePage(refocusInput);
      return;
    }

    var tokens = lower.split(" ");
    var verb = tokens[0];
    var isNetCmd = verb === "nslookup" || verb === "ping" || verb === "curl";

    if (!isNetCmd) {
      recordSubpageFail(stageId, pageId);
      term.lines.push({ cls: "term-line-warn", text: "ไม่พบคำสั่งนี้ พิมพ์ help หรือคลิกชิปคำสั่งด้านล่าง" });
      saveState();
      renderStagePage(refocusInput);
      return;
    }

    var target = parseTargetToken(tokens[tokens.length - 1]);
    if (tokens.length < 2 || ALLOWED_HOSTS.indexOf(target.host) === -1) {
      recordSubpageFail(stageId, pageId);
      term.lines.push({
        cls: "term-line-warn",
        text: "เกมนี้อนุญาตให้ทดสอบเฉพาะโดเมนจำลอง example-uni.ac.th (203.0.113.10) เท่านั้น"
      });
      saveState();
      renderStagePage(refocusInput);
      return;
    }

    if (stageId === "stage-1") {
      if (verb === "nslookup") {
        term.lines.push({ cls: "", text: "Server:  198.51.100.53\nName:    example-uni.ac.th\nAddress: 203.0.113.10" });
        term.lines.push({ cls: "term-line-ok", text: "สังเกต: ชื่อเว็บทั้งหมดชี้มาที่ IP เดียวคือ 203.0.113.10" });
        completeObjective("stage-1", "obj-1-nslookup");
        animatePacket(["client", "dns", "client"], "accent", "DNS Query -> 203.0.113.10");
      } else if (verb === "ping") {
        term.lines.push({ cls: "", text: "PING example-uni.ac.th (203.0.113.10): 56 data bytes\n64 bytes from 203.0.113.10: icmp_seq=1 time=11.4 ms\n3 packets transmitted, 3 received, 0% loss" });
        completeObjective("stage-1", "obj-1-ping");
        animatePacket(["client", "proxy-1", "client"], "ok", "ICMP Ping Reply 11.4 ms");
      } else {
        recordSubpageFail(stageId, pageId);
        term.lines.push({ cls: "term-line-warn", text: "ด่าน 1 รองรับคำสั่ง nslookup และ ping" });
      }
    } else if (stageId === "stage-2") {
      if (verb !== "curl") {
        recordSubpageFail(stageId, pageId);
        term.lines.push({ cls: "term-line-warn", text: "ด่าน 2 ใช้คำสั่ง curl เพื่อดู HTTP Header และ Status Code" });
      } else if (target.path === "/secret-page") {
        term.lines.push({ cls: "term-line-warn", text: "> GET /secret-page HTTP/2\n> Host: example-uni.ac.th\n< HTTP/2 404 Not Found" });
        term.inspector = { proto: "HTTPS :443", host: "example-uni.ac.th", status: "404 Not Found" };
        completeObjective("stage-2", "obj-2-404");
        animatePacket(["client", "proxy-1", "client"], "warn", "HTTP 404 Not Found");
      } else if (target.path === "/old-service") {
        term.lines.push({ cls: "term-line-err", text: "> GET /old-service HTTP/2\n> Host: example-uni.ac.th\n< HTTP/2 502 Bad Gateway (หลังบ้านไม่ตอบสนอง)" });
        term.inspector = { proto: "HTTPS :443", host: "example-uni.ac.th", status: "502 Bad Gateway" };
        completeObjective("stage-2", "obj-2-502");
        animatePacket(["client", "proxy-1", "client"], "err", "HTTP 502 Bad Gateway");
      } else if (target.path === "/") {
        term.lines.push({ cls: "term-line-ok", text: "> GET / HTTP/2\n> Host: example-uni.ac.th\n< HTTP/2 200 OK" });
        term.inspector = { proto: "HTTPS :443", host: "example-uni.ac.th", status: "200 OK" };
        completeObjective("stage-2", "obj-2-200");
        animatePacket(["client", "proxy-1", "client"], "ok", "HTTPS 200 OK (Host: example-uni.ac.th)");
      } else {
        term.lines.push({ cls: "term-line-warn", text: "> GET " + target.path + " HTTP/2\n< HTTP/2 404 Not Found (ลองเรียก /, /secret-page หรือ /old-service)" });
        term.inspector = { proto: "HTTPS :443", host: "example-uni.ac.th", status: "404 Not Found" };
      }
    } else if (stageId === "stage-6") {
      if (verb !== "curl") {
        recordSubpageFail(stageId, pageId);
        term.lines.push({ cls: "term-line-warn", text: "ด่าน 6 ใช้คำสั่ง curl เพื่อทดสอบสถานะบริการ" });
      } else {
        var s6 = state.stage6;
        var backendId = target.path === "/library" ? "library-svc" : target.path === "/register" ? "register-svc" : "main-web";
        if (s6.proxy1Online) {
          term.lines.push({ cls: "term-line-ok", text: "< HTTP/2 200 OK\n< x-served-by: proxy-1 (203.0.113.10)\nบริการหลังบ้าน (" + backendId + ") ตอบปกติ" });
          completeObjective("stage-6", "obj-6-baseline");
          animatePacket(["client", "vip", "proxy-1", backendId, "proxy-1", "vip", "client"], "ok", "200 OK via Proxy-1");
        } else if (!s6.failoverEnabled || !s6.proxy2Provisioned) {
          term.lines.push({ cls: "term-line-err", text: "curl: (7) Failed to connect to example-uni.ac.th port 443: Connection refused\n(สังเกตบนแผนผัง: main-web, library-svc, register-svc หลังบ้านยังเป็นสีเขียว)" });
          completeObjective("stage-6", "obj-6-chaos");
          animatePacket(["client", "vip", "proxy-1", "vip", "client"], "err", "Connection refused ที่ Proxy-1");
        } else if (s6.testedFailoverKill) {
          term.lines.push({ cls: "term-line-ok", text: "< HTTP/2 200 OK\n< x-served-by: proxy-2 (203.0.113.11) [Failover Active]\nแม้ Proxy-1 ล่ม แต่ Proxy-2 รับช่วงต่อทันที" });
          completeObjective("stage-6", "obj-6-failover");
          animatePacket(["client", "vip", "proxy-2", backendId, "proxy-2", "vip", "client"], "ok", "200 OK via Proxy-2 (Failover)");
        } else {
          term.lines.push({ cls: "term-line-warn", text: "เปิด Failover แล้ว กดปุ่ม 'ทดสอบปิด Proxy-1 อีกครั้ง' เพื่อทดสอบการสลับตัวสำรอง" });
        }
      }
    }

    saveState();
    renderStagePage(refocusInput);
  }

  function buildTerminalWidget(stageId, pageId, quickCmds, refocusInput) {
    var wrap = document.createElement("div");
    wrap.className = "stack-16";

    var shell = document.createElement("div");
    shell.className = "terminal-shell";

    var bar = document.createElement("div");
    bar.className = "terminal-bar";
    bar.innerHTML = "<span>เทอร์มินัลจำลอง (Offline Sandbox)</span><span class='mono'>example-uni.ac.th</span>";
    shell.appendChild(bar);

    var out = document.createElement("div");
    out.className = "terminal-output";
    out.setAttribute("aria-live", "polite");
    var term = state.terminals[stageId];
    for (var i = 0; i < term.lines.length; i++) {
      var div = document.createElement("div");
      if (term.lines[i].cls) div.className = term.lines[i].cls;
      div.textContent = term.lines[i].text;
      out.appendChild(div);
    }
    shell.appendChild(out);

    var form = document.createElement("form");
    form.className = "terminal-form";
    var promptSpan = document.createElement("span");
    promptSpan.className = "terminal-prompt";
    promptSpan.textContent = "lab:~$";

    var input = document.createElement("input");
    input.type = "text";
    input.className = "terminal-input";
    input.placeholder = "พิมพ์คำสั่ง (ลูกศรขึ้น/ลง ดูประวัติ) หรือกดชิปด้านล่าง...";
    input.setAttribute("aria-label", "ช่องพิมพ์คำสั่งเทอร์มินัลจำลอง");
    input.addEventListener("keydown", function (ev) {
      if (!term.history || term.history.length === 0) return;
      if (ev.key === "ArrowUp") {
        ev.preventDefault();
        term.historyCursor = Math.max(0, term.historyCursor - 1);
        input.value = term.history[term.historyCursor] || "";
      } else if (ev.key === "ArrowDown") {
        ev.preventDefault();
        term.historyCursor = Math.min(term.history.length, term.historyCursor + 1);
        input.value = term.historyCursor < term.history.length ? term.history[term.historyCursor] : "";
      }
    });

    var runBtn = document.createElement("button");
    runBtn.type = "submit";
    runBtn.className = "btn btn-secondary btn-sm";
    runBtn.textContent = "รัน";

    form.appendChild(promptSpan);
    form.appendChild(input);
    form.appendChild(runBtn);
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      runTerminalCommand(stageId, pageId, input.value, true);
    });
    shell.appendChild(form);
    wrap.appendChild(shell);

    var chips = document.createElement("div");
    chips.className = "quick-chips";
    for (var j = 0; j < quickCmds.length; j++) {
      (function (qc) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "chip-btn";
        b.textContent = qc.label;
        b.addEventListener("click", function () {
          runTerminalCommand(stageId, pageId, qc.cmd, false);
        });
        chips.appendChild(b);
      })(quickCmds[j]);
    }
    wrap.appendChild(chips);

    if (stageId === "stage-2" && state.terminals["stage-2"].inspector) {
      var insp = state.terminals["stage-2"].inspector;
      var grid = document.createElement("div");
      grid.className = "inspector-grid";
      var cells = [
        { k: "Protocol", v: insp.proto },
        { k: "Host Header", v: insp.host },
        { k: "Status Code", v: insp.status }
      ];
      for (var c = 0; c < cells.length; c++) {
        var cell = document.createElement("div");
        cell.className = "inspector-cell";
        cell.innerHTML = "<div class='inspector-key'>" + cells[c].k + "</div><div class='inspector-val'>" + cells[c].v + "</div>";
        grid.appendChild(cell);
      }
      wrap.appendChild(grid);
    }

    setTimeout(function () {
      out.scrollTop = out.scrollHeight;
      if (refocusInput) input.focus();
    }, 0);

    return wrap;
  }

  function buildObjectivesCard(stage, filterIds) {
    var prog = state.stageProgress[stage.id];
    var card = document.createElement("div");
    card.className = "card";
    var title = document.createElement("h2");
    title.className = "section-label";
    title.textContent = "ภารกิจในหน้านี้";
    card.appendChild(title);

    var list = document.createElement("ul");
    list.className = "objectives-list";
    for (var i = 0; i < stage.objectives.length; i++) {
      var o = stage.objectives[i];
      if (filterIds && filterIds.indexOf(o.id) === -1) continue;
      var done = Boolean(prog.objectives[o.id]);
      var li = document.createElement("li");
      li.className = "obj-item" + (done ? " is-done" : "");
      li.setAttribute("data-obj-id", o.id);
      var mark = document.createElement("span");
      mark.className = "obj-mark";
      mark.setAttribute("aria-hidden", "true");
      if (done) mark.innerHTML = checkMarkSvg();
      var txt = document.createElement("span");
      txt.textContent = o.label;
      li.appendChild(mark);
      li.appendChild(txt);
      list.appendChild(li);
    }
    card.appendChild(list);
    return card;
  }

  function renderConceptSubPage(mount, stage) {
    var metaBox = document.createElement("div");
    metaBox.className = "card metaphor-card";
    var mHead = document.createElement("h2");
    mHead.className = "section-label";
    mHead.textContent = "อุปมาเข้าใจง่าย";
    metaBox.appendChild(mHead);

    for (var i = 0; i < stage.metaphors.length; i++) {
      var item = document.createElement("div");
      item.className = "metaphor-item";
      item.innerHTML =
        "<div class='metaphor-head'>" + stage.metaphors[i].term + "</div>" +
        "<div class='metaphor-desc'>" + stage.metaphors[i].desc + "</div>";
      metaBox.appendChild(item);
    }
    mount.appendChild(metaBox);

    var vocabBox = document.createElement("div");
    vocabBox.className = "vocab-strip";
    for (var j = 0; j < stage.vocab.length; j++) {
      var chip = document.createElement("div");
      chip.className = "vocab-chip";
      chip.innerHTML = "<strong>" + stage.vocab[j].term + "</strong>: " + stage.vocab[j].def;
      vocabBox.appendChild(chip);
    }
    mount.appendChild(vocabBox);
  }

  function renderStage3PlacementPage(mount, stage) {
    var s3 = state.stage3;
    mount.appendChild(buildObjectivesCard(stage, ["obj-3-client", "obj-3-server"]));

    var dragPill = document.createElement("div");
    dragPill.className = "draggable-pill";
    dragPill.draggable = true;
    dragPill.textContent = "การ์ด Proxy (ลากไปวางบนโซน หรือกดปุ่มด้านล่าง)";
    dragPill.addEventListener("dragstart", function (ev) {
      if (ev.dataTransfer) ev.dataTransfer.setData("text/plain", "proxy");
    });
    mount.appendChild(dragPill);

    var zoneGrid = document.createElement("div");
    zoneGrid.className = "zone-grid";
    var zones = [
      { id: "client-side", title: "ฝั่งผู้ใช้ (Forward Proxy)", btnLabel: "วางฝั่งผู้ใช้ (Forward)" },
      { id: "server-side", title: "ฝั่งเซิร์ฟเวอร์ (Reverse Proxy)", btnLabel: "วางฝั่งเซิร์ฟเวอร์ (Reverse)" }
    ];

    for (var i = 0; i < zones.length; i++) {
      (function (z) {
        var card = document.createElement("div");
        card.className = "zone-card" + (s3.zone === z.id ? " is-selected" : "");
        card.addEventListener("dragover", function (ev) {
          ev.preventDefault();
          card.classList.add("is-dragover");
        });
        card.addEventListener("dragleave", function () {
          card.classList.remove("is-dragover");
        });
        card.addEventListener("drop", function (ev) {
          ev.preventDefault();
          card.classList.remove("is-dragover");
          s3.zone = z.id;
          saveState();
          renderTopology();
          renderStagePage();
        });

        var h = document.createElement("div");
        h.className = "section-label";
        h.textContent = z.title;
        var b = document.createElement("button");
        b.type = "button";
        b.className = "btn btn-secondary btn-sm";
        b.textContent = z.btnLabel;
        b.addEventListener("click", function () {
          s3.zone = z.id;
          saveState();
          renderTopology();
          renderStagePage();
        });
        card.appendChild(h);
        card.appendChild(b);
        zoneGrid.appendChild(card);
      })(zones[i]);
    }
    mount.appendChild(zoneGrid);

    if (s3.zone !== "none") {
      var qBox = document.createElement("div");
      qBox.className = "card";
      var isClient = s3.zone === "client-side";
      var qText = document.createElement("div");
      qText.className = "section-label";
      qText.textContent = isClient
        ? "วางฝั่งผู้ใช้แล้ว ใครถูกซ่อนตัวตนจากอีกฝั่ง?"
        : "วางฝั่งเซิร์ฟเวอร์แล้ว ใครถูกซ่อนโครงสร้างภายใน?";
      qBox.appendChild(qText);

      var ansRow = document.createElement("div");
      ansRow.className = "action-row";
      var btnUser = document.createElement("button");
      btnUser.type = "button";
      btnUser.className = "btn btn-secondary btn-sm";
      btnUser.textContent = "ฝั่งผู้ใช้ (Client)";
      var btnSrv = document.createElement("button");
      btnSrv.type = "button";
      btnSrv.className = "btn btn-secondary btn-sm";
      btnSrv.textContent = "ฝั่งเซิร์ฟเวอร์ (Server)";

      var fb = document.createElement("div");
      fb.className = "quiz-feedback";
      fb.setAttribute("aria-live", "polite");

      btnUser.addEventListener("click", function () {
        if (isClient) {
          s3.answeredClient = true;
          completeObjective("stage-3", "obj-3-client");
          renderStagePage();
        } else {
          recordSubpageFail("stage-3", "placement");
          renderStagePage();
          fb.className = "quiz-feedback is-err";
          fb.textContent = "ยังไม่ถูก Reverse Proxy อยู่หน้าเซิร์ฟเวอร์ จึงช่วยซ่อนเซิร์ฟเวอร์หลังบ้าน";
        }
      });
      btnSrv.addEventListener("click", function () {
        if (!isClient) {
          s3.answeredServer = true;
          completeObjective("stage-3", "obj-3-server");
          renderStagePage();
        } else {
          recordSubpageFail("stage-3", "placement");
          renderStagePage();
          fb.className = "quiz-feedback is-err";
          fb.textContent = "ยังไม่ถูก Forward Proxy อยู่ฝั่งผู้ใช้ จึงซ่อน IP จริงของผู้ใช้";
        }
      });

      if (isClient && s3.answeredClient) {
        fb.className = "quiz-feedback is-ok";
        fb.textContent = "ถูกต้อง ผู้ใช้ถูกซ่อน IP จริง (Forward ปกป้องผู้ใช้)";
      } else if (!isClient && s3.answeredServer) {
        fb.className = "quiz-feedback is-ok";
        fb.textContent = "ถูกต้อง เซิร์ฟเวอร์หลังบ้านถูกซ่อนจากคนนอก (Reverse ปกป้องเซิร์ฟเวอร์)";
      }

      ansRow.appendChild(btnUser);
      ansRow.appendChild(btnSrv);
      qBox.appendChild(ansRow);
      qBox.appendChild(fb);
      mount.appendChild(qBox);
    }
  }

  function renderStage3MatchingPage(mount, stage) {
    var s3 = state.stage3;
    mount.appendChild(buildObjectivesCard(stage, ["obj-3-match"]));

    var mBox = document.createElement("div");
    mBox.className = "card";
    var mTitle = document.createElement("div");
    mTitle.className = "section-label";
    mTitle.textContent = "จับคู่ตัวอย่างจริงทั้ง 4 รายการ (Forward ปกป้องผู้ใช้ / Reverse ปกป้องเซิร์ฟเวอร์)";
    mBox.appendChild(mTitle);

    var mList = document.createElement("div");
    mList.className = "match-list";
    var cards = stage.matchingCards;

    var allCorrect = true;
    for (var c = 0; c < cards.length; c++) {
      (function (item) {
        var row = document.createElement("div");
        row.className = "match-row";
        var lbl = document.createElement("span");
        lbl.textContent = item.label;

        var seg = document.createElement("div");
        seg.className = "segmented";

        ["forward", "reverse"].forEach(function (opt) {
          var sb = document.createElement("button");
          sb.type = "button";
          sb.className = "seg-btn" + (s3.matches[item.id] === opt ? " is-active" : "");
          sb.textContent = opt === "forward" ? "Forward" : "Reverse";
          sb.addEventListener("click", function () {
            s3.matches[item.id] = opt;
            if (opt !== item.answer) {
              recordSubpageFail("stage-3", "matching");
            }
            var solved = cards.every(function (k) {
              return s3.matches[k.id] === k.answer;
            });
            if (solved) {
              completeObjective("stage-3", "obj-3-match");
            }
            saveState();
            renderStagePage();
          });
          seg.appendChild(sb);
        });

        row.appendChild(lbl);
        row.appendChild(seg);
        if (s3.matches[item.id] && s3.matches[item.id] !== item.answer) {
          var warn = document.createElement("span");
          warn.className = "quiz-feedback is-err";
          warn.textContent = "ลองเช็กว่าตัวอย่างนี้ปกป้องผู้ใช้หรือเซิร์ฟเวอร์";
          row.appendChild(warn);
        }
        if (s3.matches[item.id] !== item.answer) allCorrect = false;
        mList.appendChild(row);
      })(cards[c]);
    }
    if (allCorrect) {
      var okMsg = document.createElement("div");
      okMsg.className = "quiz-feedback is-ok";
      okMsg.setAttribute("aria-live", "polite");
      okMsg.textContent = "จับคู่ครบถูกต้องทั้ง 4 รายการแล้ว";
      mList.appendChild(okMsg);
    }
    mBox.appendChild(mList);
    mount.appendChild(mBox);
  }

  function renderStage4NginxPage(mount, stage) {
    var s4 = state.stage4;
    mount.appendChild(buildObjectivesCard(stage, ["obj-4-config"]));

    var editor = document.createElement("div");
    editor.className = "code-editor";

    var options = [
      { v: "", l: "-- เลือกปลายทาง --" },
      { v: "main-web:3000", l: "main-web:3000" },
      { v: "library-svc:4000", l: "library-svc:4000" },
      { v: "register-svc:5000", l: "register-svc:5000" },
      { v: "offline-node:9999", l: "offline-node:9999" }
    ];

    function makeSelect(val, ariaLabel, onChange) {
      var sel = document.createElement("select");
      sel.className = "inline-select";
      sel.setAttribute("aria-label", ariaLabel);
      for (var i = 0; i < options.length; i++) {
        var opt = document.createElement("option");
        opt.value = options[i].v;
        opt.textContent = options[i].l;
        if (options[i].v === val) opt.selected = true;
        sel.appendChild(opt);
      }
      sel.addEventListener("change", function () {
        onChange(sel.value);
      });
      return sel;
    }

    var staticLines = [
      "server {",
      "  server_name example-uni.ac.th;",
      "  location /         { proxy_pass http://main-web:3000; }"
    ];
    for (var i = 0; i < staticLines.length; i++) {
      var ln = document.createElement("div");
      ln.className = "code-line";
      ln.innerHTML = "<span class='line-num'>" + (i + 1) + "</span><span>" + staticLines[i] + "</span>";
      editor.appendChild(ln);
    }

    var l4 = document.createElement("div");
    l4.className = "code-line";
    l4.innerHTML = "<span class='line-num'>4</span><span>  location /library  { proxy_pass http://</span>";
    l4.appendChild(makeSelect(s4.libraryTarget, "เลือกปลายทางสำหรับ /library", function (v) {
      s4.libraryTarget = v;
      saveState();
      renderTopology();
    }));
    var s4Close = document.createElement("span");
    s4Close.textContent = "; }";
    l4.appendChild(s4Close);
    editor.appendChild(l4);

    var l5 = document.createElement("div");
    l5.className = "code-line";
    l5.innerHTML = "<span class='line-num'>5</span><span>  location /register { proxy_pass http://</span>";
    l5.appendChild(makeSelect(s4.registerTarget, "เลือกปลายทางสำหรับ /register", function (v) {
      s4.registerTarget = v;
      saveState();
      renderTopology();
    }));
    var s5Close = document.createElement("span");
    s5Close.textContent = "; }";
    l5.appendChild(s5Close);
    editor.appendChild(l5);

    var l6 = document.createElement("div");
    l6.className = "code-line";
    l6.innerHTML = "<span class='line-num'>6</span><span>}</span>";
    editor.appendChild(l6);
    mount.appendChild(editor);

    var btnRow = document.createElement("div");
    btnRow.className = "action-row";
    var reloadBtn = document.createElement("button");
    reloadBtn.type = "button";
    reloadBtn.className = "btn btn-accent";
    reloadBtn.textContent = "Reload & Test Config";
    reloadBtn.addEventListener("click", function () {
      var res = [];
      res.push({ path: "/", cls: "is-ok", msg: "/ -> 200 OK (main-web:3000)" });

      function evalRoute(path, target, expected) {
        if (!target) return { path: path, cls: "is-err", msg: path + " -> ยังไม่ได้เลือกปลายทาง (502 Bad Gateway)" };
        if (target === "offline-node:9999") return { path: path, cls: "is-err", msg: path + " -> 502 Bad Gateway (offline-node:9999 ปิดทำงานอยู่)" };
        if (target !== expected) return { path: path, cls: "is-warn", msg: path + " -> ผิดบริการ (กำลังชี้ไป " + target + ")" };
        return { path: path, cls: "is-ok", msg: path + " -> 200 OK (" + target + ")" };
      }

      var rLib = evalRoute("/library", s4.libraryTarget, "library-svc:4000");
      var rReg = evalRoute("/register", s4.registerTarget, "register-svc:5000");
      res.push(rLib);
      res.push(rReg);
      s4.reloadResults = res;

      if (rLib.cls === "is-ok" && rReg.cls === "is-ok") {
        completeObjective("stage-4", "obj-4-config");
        animatePacket(["client", "proxy-1", "library-svc", "proxy-1", "client"], "ok", "Reload สำเร็จ: ทั้ง 3 เส้นทางตอบ 200 OK");
      } else {
        recordSubpageFail("stage-4", "nginx");
        var badTarget = rLib.cls === "is-err" ? s4.libraryTarget : rReg.cls === "is-err" ? s4.registerTarget : "library-svc:4000";
        var badNode = badTarget ? badTarget.split(":")[0] : "proxy-1";
        animatePacket(["client", "proxy-1", badNode === "offline-node" ? "offline-node" : "proxy-1"], "err", "Reload พบข้อผิดพลาดใน Config");
      }

      saveState();
      renderStagePage();
    });
    btnRow.appendChild(reloadBtn);
    mount.appendChild(btnRow);

    if (s4.reloadResults) {
      var rr = document.createElement("div");
      rr.className = "route-results";
      rr.setAttribute("aria-live", "polite");
      for (var r = 0; r < s4.reloadResults.length; r++) {
        var item = document.createElement("div");
        item.className = "route-item " + s4.reloadResults[r].cls;
        item.textContent = s4.reloadResults[r].msg;
        rr.appendChild(item);
      }
      mount.appendChild(rr);
    }
  }

  function renderStage4XffPage(mount, stage) {
    var s4 = state.stage4;
    mount.appendChild(buildObjectivesCard(stage, ["obj-4-xff"]));

    var xffCard = document.createElement("div");
    xffCard.className = "card stack-16";
    var xHead = document.createElement("div");
    xHead.className = "panel-header-row";
    var xTitle = document.createElement("div");
    xTitle.className = "section-label";
    xTitle.textContent = "มินิประเด็น: หลังบ้านเห็น IP ใคร (X-Forwarded-For)";
    var xBtn = document.createElement("button");
    xBtn.type = "button";
    xBtn.className = "btn btn-secondary btn-sm";
    xBtn.textContent = s4.xffEnabled ? "ปิด X-Forwarded-For" : "เติม X-Forwarded-For";
    xBtn.addEventListener("click", function () {
      s4.xffEnabled = !s4.xffEnabled;
      completeObjective("stage-4", "obj-4-xff");
      saveState();
      renderStagePage();
    });
    xHead.appendChild(xTitle);
    xHead.appendChild(xBtn);
    xffCard.appendChild(xHead);

    var desc = document.createElement("div");
    desc.className = "metaphor-desc";
    desc.textContent = "เพราะ Proxy เปิดการเชื่อมต่อใหม่ไปหาหลังบ้าน หากไม่แนบ Header เพิ่ม หลังบ้านจะบันทึกแต่ IP ภายในของ Proxy";
    xffCard.appendChild(desc);

    var logBox = document.createElement("div");
    logBox.className = "log-box";
    logBox.setAttribute("aria-live", "polite");
    logBox.textContent = s4.xffEnabled
      ? "[library-svc log] remote_addr=10.0.1.2  x_forwarded_for=198.51.100.42 (เห็น IP นักศึกษาจริง)"
      : "[library-svc log] remote_addr=10.0.1.2 (หลังบ้านเห็นแต่ IP ของ Proxy)";
    xffCard.appendChild(logBox);
    mount.appendChild(xffCard);
  }

  // Stage 5 Simulation Sub-pages + Targeted In-Place 250ms Tick (2.1)
  function updateObjectiveCheckInPlace(objId) {
    var li = document.querySelector("[data-obj-id='" + objId + "']");
    if (li && !li.classList.contains("is-done")) {
      li.classList.add("is-done");
      var mark = li.querySelector(".obj-mark");
      if (mark) mark.innerHTML = checkMarkSvg();
    }
    var stage = currentStage();
    var prog = state.stageProgress[stage.id];
    var quizPill = document.querySelector("[data-substep-id='quiz']");
    if (quizPill) quizPill.disabled = !canEnterQuiz(stage);
    var nextBtn = el("btn-sub-next");
    var isLast = prog.subStepIndex === stage.subPages.length - 1;
    if (nextBtn && !isLast) {
      var nextPage = stage.subPages[prog.subStepIndex + 1];
      if (nextPage.id === "quiz") {
        var ready = canEnterQuiz(stage);
        nextBtn.disabled = !ready;
        nextBtn.querySelector("span").textContent = ready
          ? "ไปทำ Quiz"
          : "ทำภารกิจให้ครบก่อน (" + countCompletedObjectives(stage) + "/" + stage.objectives.length + ")";
      }
    }
  }

  function updateStage5DomInPlace(pageId) {
    var s5 = state.stage5;
    if (pageId === "lb") {
      var activeCap = s5.lbMode === "single" ? 3 : 9;
      var dropped = Math.round(Math.max(0, s5.lbRps - activeCap) / s5.lbRps * 100);
      var maxLoad = s5.lbMode === "single"
        ? Math.min(100, Math.round((s5.lbRps / 3) * 100))
        : Math.min(100, Math.round(((s5.lbRps / 3) / 3) * 100));

      var rpsEl = document.querySelector("[data-sim='lb-rps']");
      var loadEl = document.querySelector("[data-sim='lb-load']");
      var dropEl = document.querySelector("[data-sim='lb-drop']");
      var holdTxt = document.querySelector("[data-sim='lb-hold-text']");
      var holdFill = document.querySelector("[data-sim='lb-hold-fill']");

      if (rpsEl) rpsEl.textContent = s5.lbRps + " req/s";
      if (loadEl) {
        loadEl.textContent = maxLoad + "%";
        loadEl.className = "metric-val " + (s5.lbMode === "single" && s5.lbRps > 3 ? "is-err" : "is-ok");
      }
      if (dropEl) {
        dropEl.textContent = dropped > 0 ? dropped + "% (503)" : "0%";
        dropEl.className = "metric-val " + (dropped > 0 ? "is-err" : "is-ok");
      }
      if (holdTxt) {
        holdTxt.textContent = s5.lbHoldSec >= 8
          ? "ผ่านเกณฑ์เสถียร 8.0 / 8 วินาทีแล้ว"
          : s5.lbRps < 6
          ? "กำลังไต่ทราฟฟิก... (" + s5.lbRps + " -> 6 req/s)"
          : dropped > 0
          ? "คำขอยังตกอยู่ เปลี่ยนเป็น Round Robin เพื่อลดภาระ"
          : "กำลังจับเวลาเสถียร " + s5.lbHoldSec.toFixed(1) + " / 8.0 วินาที";
      }
      if (holdFill) {
        var pct = Math.min(100, Math.round((s5.lbHoldSec / 8) * 100));
        holdFill.style.width = pct + "%";
        holdFill.className = "hold-fill" + (s5.lbHoldSec >= 8 ? " is-ok" : "");
      }
    } else if (pageId === "hc") {
      var errEl = document.querySelector("[data-sim='hc-err']");
      var probeEl = document.querySelector("[data-sim='hc-probe']");
      var hcStatus = document.querySelector("[data-sim='hc-status']");
      var hcHoldTxt = document.querySelector("[data-sim='hc-hold-text']");
      var hcHoldFill = document.querySelector("[data-sim='hc-hold-fill']");

      var errPct = !s5.web2Crashed ? 0 : s5.hcEnabled && s5.web2Ejected ? 0 : 33;
      if (errEl) {
        errEl.textContent = errPct > 0 ? "~33% (502)" : "0%";
        errEl.className = "metric-val " + (errPct > 0 ? "is-err" : "is-ok");
      }
      if (probeEl) {
        probeEl.textContent = !s5.hcEnabled
          ? "ปิดอยู่"
          : s5.web2Ejected
          ? "Ejected (ถอด web-2 แล้ว)"
          : "ตรวจรอบ " + s5.hcFailCount + " / 2";
      }
      if (hcStatus) {
        hcStatus.className = "quiz-feedback " + (errPct > 0 ? "is-err" : s5.web2Ejected ? "is-ok" : "");
        hcStatus.textContent = !s5.web2Crashed
          ? "กด 'จำลอง web-2 พัง' เพื่อดูผลก่อนและหลังเปิด Health Check"
          : !s5.hcEnabled
          ? "web-2 พังแล้ว แต่ Proxy ยังส่ง 1 ใน 3 ของคำขอไปหา (error ~33%)"
          : !s5.web2Ejected
          ? "Active Probe กำลังส่งคำขอเช็กทุก 2 วินาที (" + s5.hcFailCount + "/2 ครั้ง)"
          : "Active Probe ถอด web-2 ออกจาก Pool แล้ว คำขอทั้งหมดไปที่ web-1 และ web-3 (error 0%)";
      }
      if (hcHoldTxt) {
        hcHoldTxt.textContent = s5.hcHoldSec >= 6
          ? "ผ่านเกณฑ์เสถียร 6.0 / 6 วินาทีแล้ว"
          : "เวลาเสถียรหลังถอด web-2: " + s5.hcHoldSec.toFixed(1) + " / 6.0 วินาที";
      }
      if (hcHoldFill) {
        var hPct = Math.min(100, Math.round((s5.hcHoldSec / 6) * 100));
        hcHoldFill.style.width = hPct + "%";
        hcHoldFill.className = "hold-fill" + (s5.hcHoldSec >= 6 ? " is-ok" : "");
      }
    }
    updateStage5SvgInPlace();
  }

  function startStage5SimTimer(pageId) {
    stopSimTimer();
    simTimerId = window.setInterval(function () {
      if (document.hidden) return;
      var s5 = state.stage5;
      if (pageId === "lb") {
        s5.lbTickCount++;
        if (s5.lbTickCount < 8) s5.lbRps = 2;
        else if (s5.lbTickCount < 16) s5.lbRps = 4;
        else s5.lbRps = 6;

        var activeCap = s5.lbMode === "single" ? 3 : 9;
        var dropped = Math.max(0, s5.lbRps - activeCap);
        if (dropped === 0 && s5.lbRps === 6) {
          s5.lbHoldSec = Math.min(8, s5.lbHoldSec + 0.25);
          if (s5.lbHoldSec >= 8 && !state.stageProgress["stage-5"].objectives["obj-5-lb"]) {
            completeObjective("stage-5", "obj-5-lb");
            updateObjectiveCheckInPlace("obj-5-lb");
          }
        } else if (dropped > 0) {
          s5.lbHoldSec = 0;
        }
        updateStage5DomInPlace("lb");
      } else if (pageId === "hc") {
        if (s5.web2Crashed && s5.hcEnabled) {
          if (!s5.web2Ejected) {
            s5.hcProbeTicks++;
            if (s5.hcProbeTicks % 8 === 0) {
              s5.hcFailCount++;
              if (s5.hcFailCount >= 2) {
                s5.web2Ejected = true;
                el("topology-caption").textContent = "Probe ครบ 2 ครั้ง -> ถอด web-2 ออกจาก Pool แล้ว";
              }
            }
          } else {
            s5.hcHoldSec = Math.min(6, s5.hcHoldSec + 0.25);
            if (s5.hcHoldSec >= 6 && !state.stageProgress["stage-5"].objectives["obj-5-hc"]) {
              completeObjective("stage-5", "obj-5-hc");
              updateObjectiveCheckInPlace("obj-5-hc");
            }
          }
        }
        updateStage5DomInPlace("hc");
      }
    }, 250);
  }

  function renderStage5LbPage(mount, stage) {
    var s5 = state.stage5;
    s5.web2Crashed = false;
    mount.appendChild(buildObjectivesCard(stage, ["obj-5-lb"]));

    var lbCard = document.createElement("div");
    lbCard.className = "card stack-16";
    lbCard.innerHTML = "<div class='section-label'>มินิเกม 5A: กระจายงาน (ไต่ 2 -> 4 -> 6 req/s, รับได้เครื่องละ 3 req/s)</div>";

    var seg = document.createElement("div");
    seg.className = "segmented";
    [
      { id: "single", label: "เครื่องเดียว (web-1)" },
      { id: "round_robin", label: "Round Robin (3 เครื่อง)" }
    ].forEach(function (m) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "seg-btn" + (s5.lbMode === m.id ? " is-active" : "");
      b.textContent = m.label;
      b.addEventListener("click", function () {
        s5.lbMode = m.id;
        s5.lbHoldSec = 0;
        if (m.id === "round_robin") {
          animatePacket(["client", "proxy-1", "web-2", "proxy-1", "client"], "ok", "Round Robin: แบ่งโหลดให้ครบ 3 เครื่อง");
        } else {
          animatePacket(["client", "proxy-1", "web-1"], "err", "Single mode: โหลดรวมที่ web-1 เครื่องเดียว");
        }
        saveState();
        renderStagePage();
      });
      seg.appendChild(b);
    });
    lbCard.appendChild(seg);

    var metrics = document.createElement("div");
    metrics.className = "metric-grid";
    metrics.innerHTML =
      "<div class='metric-card'><div class='muted-caption'>Incoming</div><div class='metric-val' data-sim='lb-rps'>2 req/s</div></div>" +
      "<div class='metric-card'><div class='muted-caption'>Load สูงสุด</div><div class='metric-val' data-sim='lb-load'>67%</div></div>" +
      "<div class='metric-card'><div class='muted-caption'>คำขอตก</div><div class='metric-val' data-sim='lb-drop'>0%</div></div>";
    lbCard.appendChild(metrics);

    var holdRow = document.createElement("div");
    holdRow.className = "hold-row";
    holdRow.innerHTML =
      "<div class='hold-meta'><span data-sim='lb-hold-text'>กำลังไต่ทราฟฟิก...</span><span class='mono'>เป้าหมาย: 8 วินาที</span></div>" +
      "<div class='hold-bar'><div class='hold-fill' data-sim='lb-hold-fill'></div></div>";
    lbCard.appendChild(holdRow);

    mount.appendChild(lbCard);
    updateStage5DomInPlace("lb");
    startStage5SimTimer("lb");
  }

  function renderStage5HcPage(mount, stage) {
    var s5 = state.stage5;
    mount.appendChild(buildObjectivesCard(stage, ["obj-5-hc"]));

    var hcCard = document.createElement("div");
    hcCard.className = "card stack-16";
    hcCard.innerHTML = "<div class='section-label'>มินิเกม 5B: เช็กสุขภาพ (Probe ทุก 2 วินาที, max_fails: 2)</div>";

    var hcBtns = document.createElement("div");
    hcBtns.className = "action-row";

    var crashBtn = document.createElement("button");
    crashBtn.type = "button";
    crashBtn.className = "btn btn-secondary btn-sm";
    crashBtn.textContent = s5.web2Crashed ? "web-2 หยุดทำงานอยู่" : "จำลอง web-2 พัง";
    crashBtn.disabled = s5.web2Crashed;
    crashBtn.addEventListener("click", function () {
      s5.web2Crashed = true;
      s5.hcEnabled = false;
      s5.hcProbeTicks = 0;
      s5.hcFailCount = 0;
      s5.web2Ejected = false;
      s5.hcHoldSec = 0;
      animatePacket(["client", "proxy-1", "web-2"], "err", "web-2 ดับ: ~33% ของคำขอเจอ 502");
      saveState();
      renderTopology();
      renderStagePage();
    });

    var hcToggle = document.createElement("button");
    hcToggle.type = "button";
    hcToggle.className = "btn btn-accent btn-sm";
    hcToggle.disabled = !s5.web2Crashed;
    hcToggle.textContent = s5.hcEnabled ? "ปิด Health Check เพื่อเทียบผล" : "เปิด Active Health Check";
    hcToggle.addEventListener("click", function () {
      s5.hcEnabled = !s5.hcEnabled;
      s5.hcProbeTicks = 0;
      s5.hcFailCount = 0;
      s5.web2Ejected = false;
      if (!s5.hcEnabled) {
        s5.hcHoldSec = 0;
        animatePacket(["client", "proxy-1", "web-2"], "err", "ปิด Health Check: Proxy กลับมาส่งคำขอเข้า web-2 ที่พัง");
      } else {
        animatePacket(["proxy-1", "web-2"], "accent", "เปิด Active Probe: กำลังส่งสัญญาณตรวจทุก 2 วินาที");
      }
      saveState();
      renderTopology();
      renderStagePage();
    });

    hcBtns.appendChild(crashBtn);
    hcBtns.appendChild(hcToggle);
    hcCard.appendChild(hcBtns);

    var metrics = document.createElement("div");
    metrics.className = "metric-grid";
    metrics.innerHTML =
      "<div class='metric-card'><div class='muted-caption'>Incoming</div><div class='metric-val'>4 req/s</div></div>" +
      "<div class='metric-card'><div class='muted-caption'>อัตรา 502</div><div class='metric-val' data-sim='hc-err'>0%</div></div>" +
      "<div class='metric-card'><div class='muted-caption'>สถานะ Probe</div><div class='metric-val' data-sim='hc-probe' style='font-size:14px;'>ปิดอยู่</div></div>";
    hcCard.appendChild(metrics);

    var hcMsg = document.createElement("div");
    hcMsg.className = "quiz-feedback";
    hcMsg.setAttribute("data-sim", "hc-status");
    hcMsg.setAttribute("aria-live", "polite");
    hcCard.appendChild(hcMsg);

    var holdRow = document.createElement("div");
    holdRow.className = "hold-row";
    holdRow.innerHTML =
      "<div class='hold-meta'><span data-sim='hc-hold-text'>เวลาเสถียรหลังถอด web-2: 0.0 / 6.0 วินาที</span><span class='mono'>เป้าหมาย: 6 วินาที</span></div>" +
      "<div class='hold-bar'><div class='hold-fill' data-sim='hc-hold-fill'></div></div>";
    hcCard.appendChild(holdRow);

    mount.appendChild(hcCard);
    updateStage5DomInPlace("hc");
    startStage5SimTimer("hc");
  }

  function renderStage5CardsPage(mount, stage) {
    var s5 = state.stage5;
    mount.appendChild(buildObjectivesCard(stage, ["obj-5-cards"]));

    var kCard = document.createElement("div");
    kCard.className = "card stack-16";
    kCard.innerHTML = "<div class='section-label'>ความสามารถเสริมของ Reverse Proxy (คลิกอ่านครบ 3 ใบ)</div>";
    var cardsMap = {};
    for (var i = 0; i < stage.knowledgeCards.length; i++) {
      cardsMap[stage.knowledgeCards[i].id] = stage.knowledgeCards[i];
    }

    var tabs = document.createElement("div");
    tabs.className = "tabs-row";
    stage.knowledgeCards.forEach(function (item) {
      var tb = document.createElement("button");
      tb.type = "button";
      tb.className = "tab-btn" + (s5.activeCard === item.id ? " is-active" : "") + (s5.readCards[item.id] ? " is-read" : "");
      tb.textContent = item.title;
      tb.addEventListener("click", function () {
        s5.activeCard = item.id;
        s5.readCards[item.id] = true;
        if (s5.readCards.ssl && s5.readCards.caching && s5.readCards.rate) {
          completeObjective("stage-5", "obj-5-cards");
        }
        saveState();
        renderStagePage();
      });
      tabs.appendChild(tb);
    });

    var active = cardsMap[s5.activeCard] || stage.knowledgeCards[0];
    var kBody = document.createElement("div");
    kBody.className = "stack-16";
    kBody.innerHTML =
      "<div class='metaphor-head'>" + active.summary + "</div>" +
      "<div class='metaphor-desc'>" + active.detail + "</div>" +
      "<div class='log-box'>ตัวอย่าง: " + active.realWorldExample + "</div>";
    kCard.appendChild(tabs);
    kCard.appendChild(kBody);
    mount.appendChild(kCard);
  }

  function renderStage6ChaosPage(mount, stage) {
    var s6 = state.stage6;
    mount.appendChild(buildObjectivesCard(stage, ["obj-6-baseline", "obj-6-chaos"]));

    var ctrlCard = document.createElement("div");
    ctrlCard.className = "card stack-16";
    ctrlCard.innerHTML = "<div class='section-label'>ขั้นที่ 1: ทดสอบปกติ แล้วกด Chaos ปิด Reverse Proxy-1</div>";

    var row1 = document.createElement("div");
    row1.className = "action-row";
    var chaosBtn = document.createElement("button");
    chaosBtn.type = "button";
    chaosBtn.className = "btn btn-danger";
    chaosBtn.textContent = s6.proxy1Online ? "CHAOS: ปิด Reverse Proxy-1" : "Proxy-1 ปิดทำงานอยู่ (ดูแถบสถานะ)";
    chaosBtn.disabled = !s6.proxy1Online;
    chaosBtn.addEventListener("click", function () {
      s6.proxy1Online = false;
      animatePacket(["client", "vip", "proxy-1"], "err", "Proxy-1 ดับ ทุกบริการภายนอกแดงหมด (หลังบ้านยังเขียว)");
      saveState();
      renderTopology();
      renderStagePage();
    });
    row1.appendChild(chaosBtn);
    ctrlCard.appendChild(row1);
    mount.appendChild(ctrlCard);

    mount.appendChild(buildTerminalWidget("stage-6", "chaos", [
      { label: "curl https://example-uni.ac.th", cmd: "curl https://example-uni.ac.th" },
      { label: "curl .../library", cmd: "curl https://example-uni.ac.th/library" }
    ], false));
  }

  function renderStage6FailoverPage(mount, stage) {
    var s6 = state.stage6;
    mount.appendChild(buildObjectivesCard(stage, ["obj-6-failover"]));

    var ctrlCard = document.createElement("div");
    ctrlCard.className = "card stack-16";
    ctrlCard.innerHTML = "<div class='section-label'>ขั้นที่ 2: กู้ระบบด้วยตัวสำรองและทดสอบการสลับ Failover</div>";

    var row = document.createElement("div");
    row.className = "action-row";

    var addP2 = document.createElement("button");
    addP2.type = "button";
    addP2.className = "btn btn-secondary btn-sm";
    addP2.disabled = s6.proxy2Provisioned;
    addP2.textContent = s6.proxy2Provisioned ? "ติดตั้ง Proxy-2 แล้ว (203.0.113.11)" : "+ เพิ่ม Proxy ตัวที่ 2 (203.0.113.11)";
    addP2.addEventListener("click", function () {
      s6.proxy2Provisioned = true;
      saveState();
      renderTopology();
      renderStagePage();
    });

    var enFailover = document.createElement("button");
    enFailover.type = "button";
    enFailover.className = "btn btn-accent btn-sm";
    enFailover.disabled = !s6.proxy2Provisioned || s6.failoverEnabled;
    enFailover.textContent = s6.failoverEnabled ? "Failover Active แล้ว" : "เปิดใช้ Active-Passive Failover";
    enFailover.addEventListener("click", function () {
      s6.failoverEnabled = true;
      // Restore Proxy-1 so user explicitly verifies failover by clicking Test Kill Proxy-1 (1.4)
      s6.proxy1Online = true;
      s6.testedFailoverKill = false;
      animatePacket(["client", "vip", "proxy-1", "main-web"], "ok", "เปิด Failover แล้ว: กดทดสอบปิด Proxy-1 อีกครั้งเพื่อพิสูจน์การสลับ");
      saveState();
      renderTopology();
      renderStagePage();
    });

    row.appendChild(addP2);
    row.appendChild(enFailover);

    if (s6.failoverEnabled && s6.proxy1Online) {
      var killAgain = document.createElement("button");
      killAgain.type = "button";
      killAgain.className = "btn btn-danger btn-sm";
      killAgain.textContent = "ทดสอบปิด Proxy-1 อีกครั้ง";
      killAgain.addEventListener("click", function () {
        s6.proxy1Online = false;
        s6.testedFailoverKill = true;
        animatePacket(["client", "vip", "proxy-2", "main-web"], "ok", "Proxy-1 ดับ แต่ VIP สลับมา Proxy-2 ทันที — ลองรัน curl ด้านล่าง");
        saveState();
        renderTopology();
        renderStagePage();
      });
      row.appendChild(killAgain);
    }

    ctrlCard.appendChild(row);

    if (s6.failoverEnabled) {
      var vipNote = document.createElement("div");
      vipNote.className = "vip-note";
      vipNote.textContent = "หมายเหตุ: IP 203.0.113.10 ย้ายมาเป็น Virtual IP (VIP) ที่ชี้ไปหา Proxy ตัวที่ยังมีชีวิตอยู่โดยอัตโนมัติ";
      ctrlCard.appendChild(vipNote);
    }

    mount.appendChild(ctrlCard);

    mount.appendChild(buildTerminalWidget("stage-6", "failover", [
      { label: "curl https://example-uni.ac.th", cmd: "curl https://example-uni.ac.th" },
      { label: "curl .../register", cmd: "curl https://example-uni.ac.th/register" }
    ], false));
  }

  function renderStage6PostmortemPage(mount, stage) {
    var s6 = state.stage6;
    mount.appendChild(buildObjectivesCard(stage, ["obj-6-postmortem"]));

    var pmCard = document.createElement("div");
    pmCard.className = "card stack-16";
    pmCard.innerHTML = "<div class='section-label'>เรียงลำดับห่วงโซ่เหตุการณ์ (1 -> 4) ว่าอะไรพังก่อนและทำไมทุกอย่างพังตาม</div>";

    var stepMap = {};
    for (var i = 0; i < stage.postmortemSteps.length; i++) {
      stepMap[stage.postmortemSteps[i].id] = stage.postmortemSteps[i];
    }

    var list = document.createElement("div");
    list.className = "order-list";

    for (var idx = 0; idx < s6.postmortemOrder.length; idx++) {
      (function (pos) {
        var stepId = s6.postmortemOrder[pos];
        var item = stepMap[stepId];
        var row = document.createElement("div");
        row.className = "order-row" + (s6.postmortemCorrect ? " is-ok" : "");

        var lbl = document.createElement("span");
        lbl.className = "order-label";
        lbl.textContent = (pos + 1) + ". " + item.label;

        var ctrls = document.createElement("div");
        ctrls.className = "order-controls";

        var upBtn = document.createElement("button");
        upBtn.type = "button";
        upBtn.className = "icon-btn";
        upBtn.disabled = pos === 0 || s6.postmortemCorrect;
        upBtn.setAttribute("aria-label", "เลื่อนข้อ " + (pos + 1) + " ขึ้น");
        upBtn.innerHTML = "<svg width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='m18 15-6-6-6 6'/></svg>";
        upBtn.addEventListener("click", function () {
          var tmp = s6.postmortemOrder[pos - 1];
          s6.postmortemOrder[pos - 1] = s6.postmortemOrder[pos];
          s6.postmortemOrder[pos] = tmp;
          s6.postmortemChecked = false;
          s6.postmortemMessage = "";
          saveState();
          renderStagePage();
        });

        var downBtn = document.createElement("button");
        downBtn.type = "button";
        downBtn.className = "icon-btn";
        downBtn.disabled = pos === s6.postmortemOrder.length - 1 || s6.postmortemCorrect;
        downBtn.setAttribute("aria-label", "เลื่อนข้อ " + (pos + 1) + " ลง");
        downBtn.innerHTML = "<svg width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='m6 9 6 6 6-6'/></svg>";
        downBtn.addEventListener("click", function () {
          var tmp = s6.postmortemOrder[pos + 1];
          s6.postmortemOrder[pos + 1] = s6.postmortemOrder[pos];
          s6.postmortemOrder[pos] = tmp;
          s6.postmortemChecked = false;
          s6.postmortemMessage = "";
          saveState();
          renderStagePage();
        });

        ctrls.appendChild(upBtn);
        ctrls.appendChild(downBtn);
        row.appendChild(lbl);
        row.appendChild(ctrls);
        list.appendChild(row);
      })(idx);
    }
    pmCard.appendChild(list);

    var checkRow = document.createElement("div");
    checkRow.className = "action-row";
    var verifyBtn = document.createElement("button");
    verifyBtn.type = "button";
    verifyBtn.className = "btn btn-accent btn-sm";
    verifyBtn.disabled = s6.postmortemCorrect;
    verifyBtn.textContent = s6.postmortemCorrect ? "เรียงลำดับถูกต้องแล้ว" : "ตรวจลำดับเหตุการณ์";
    verifyBtn.addEventListener("click", function () {
      var expected = ["pm-1", "pm-2", "pm-3", "pm-4"];
      var matches = 0;
      for (var k = 0; k < expected.length; k++) {
        if (s6.postmortemOrder[k] === expected[k]) matches++;
      }
      s6.postmortemChecked = true;
      if (matches === expected.length) {
        s6.postmortemCorrect = true;
        s6.postmortemMessage = "ถูกต้องครบทั้ง 4 ขั้นตอน ทางเข้าทางเดียว ถ้าพังคือพังหมด ต้องมีตัวสำรอง";
        completeObjective("stage-6", "obj-6-postmortem");
      } else {
        s6.postmortemCorrect = false;
        s6.postmortemMessage = "ถูกตำแหน่งแล้ว " + matches + " / 4 ข้อ ลองไล่ลำดับจากต้นตอไปสู่ผลกระทบและวิธีแก้";
        recordSubpageFail("stage-6", "postmortem");
      }
      saveState();
      renderStagePage();
    });
    checkRow.appendChild(verifyBtn);
    pmCard.appendChild(checkRow);

    if (s6.postmortemMessage) {
      var pmFb = document.createElement("div");
      pmFb.className = "quiz-feedback " + (s6.postmortemCorrect ? "is-ok" : "is-err");
      pmFb.setAttribute("aria-live", "polite");
      pmFb.textContent = s6.postmortemMessage;
      pmCard.appendChild(pmFb);
    }

    if (s6.postmortemCorrect) {
      var tipsCard = document.createElement("div");
      tipsCard.className = "log-box";
      tipsCard.innerHTML =
        "<strong>ข้อคิดท้ายด่าน:</strong> " +
        stage.operationalTips[0].title + " · " + stage.operationalTips[1].title + " (" + stage.operationalTips[1].detail + ")";
      pmCard.appendChild(tipsCard);
    }

    mount.appendChild(pmCard);
  }

  function renderSubStepsBar(stage, prog) {
    var bar = el("stage-substeps");
    bar.innerHTML = "";
    var quizAllowed = canEnterQuiz(stage);

    for (var i = 0; i < stage.subPages.length; i++) {
      (function (idx) {
        var sp = stage.subPages[idx];
        var locked = sp.id === "quiz" && !quizAllowed;
        var b = document.createElement("button");
        b.type = "button";
        b.className = "substep-pill";
        b.setAttribute("data-substep-id", sp.id);
        if (prog.subStepIndex === idx) {
          b.classList.add("is-active");
          b.setAttribute("aria-current", "step");
        }
        if (sp.id === "quiz" && prog.quizAnswered) b.classList.add("is-done");
        b.disabled = locked;
        b.textContent = sp.label;
        b.addEventListener("click", function () {
          if (sp.id === "quiz" && !canEnterQuiz(stage)) return;
          prog.subStepIndex = idx;
          saveState();
          renderStagePage();
        });
        bar.appendChild(b);
      })(i);
    }
  }

  function renderStagePage(refocusTerminalInput) {
    stopSimTimer();

    var stage = currentStage();
    var prog = state.stageProgress[stage.id];
    if (prog.subStepIndex >= stage.subPages.length) {
      prog.subStepIndex = 0;
    }

    // Direct Quiz guard (1.1)
    if (stage.subPages[prog.subStepIndex].id === "quiz" && !canEnterQuiz(stage)) {
      prog.subStepIndex = Math.max(0, stage.subPages.length - 2);
      saveState();
    }

    renderSubStepsBar(stage, prog);

    var activePage = stage.subPages[prog.subStepIndex];
    var mount = el("stage-page-content");
    mount.innerHTML = "";

    if (activePage.id === "concept") {
      renderConceptSubPage(mount, stage);
    } else if (activePage.id === "terminal") {
      mount.appendChild(buildObjectivesCard(stage, null));
      mount.appendChild(buildTerminalWidget(stage.id, activePage.id, stage.quickCommands, refocusTerminalInput));
    } else if (activePage.id === "placement") {
      renderStage3PlacementPage(mount, stage);
    } else if (activePage.id === "matching") {
      renderStage3MatchingPage(mount, stage);
    } else if (activePage.id === "nginx") {
      renderStage4NginxPage(mount, stage);
    } else if (activePage.id === "xff") {
      renderStage4XffPage(mount, stage);
    } else if (activePage.id === "lb") {
      renderStage5LbPage(mount, stage);
    } else if (activePage.id === "hc") {
      renderStage5HcPage(mount, stage);
    } else if (activePage.id === "cards") {
      renderStage5CardsPage(mount, stage);
    } else if (activePage.id === "chaos") {
      renderStage6ChaosPage(mount, stage);
    } else if (activePage.id === "failover") {
      renderStage6FailoverPage(mount, stage);
    } else if (activePage.id === "postmortem") {
      renderStage6PostmortemPage(mount, stage);
    } else if (activePage.id === "quiz") {
      var qCard = document.createElement("div");
      qCard.className = "card";
      renderSingleAttemptQuiz(qCard, stage.quiz, prog.quizChoiceId, function (c) {
        if (prog.quizAnswered) return;
        prog.quizChoiceId = c.id;
        prog.quizAnswered = true;
        prog.quizCorrect = c.isCorrect;
        prog.status = "done";
        saveState();
        renderStepper();
        renderStagePage();
      });
      mount.appendChild(qCard);
    }

    // Per-subpage 3-Tier Hint + 2-Fail Nudge (1.3)
    var hintRow = el("hint-row");
    var hintBtn = el("btn-hint");
    var hintNudge = el("hint-nudge");
    var hintBox = el("hint-box");
    hintRow.hidden = !activePage.showHint;

    if (activePage.showHint) {
      var hints = activePage.hints || [];
      var maxTier = hints.length;
      var curTier = (prog.hintIndex && prog.hintIndex[activePage.id]) || 0;
      var fails = (prog.failCounts && prog.failCounts[activePage.id]) || 0;

      hintBtn.disabled = curTier >= maxTier;
      hintBtn.querySelector("span").textContent = curTier >= maxTier
        ? "คำใบ้ครบแล้ว (" + curTier + "/" + maxTier + ")"
        : "ขอคำใบ้ (" + curTier + "/" + maxTier + ")";

      var showNudge = fails >= 2 && curTier < maxTier;
      hintBtn.classList.toggle("is-nudge", showNudge);
      hintNudge.hidden = !showNudge;

      if (curTier > 0) {
        hintBox.hidden = false;
        hintBox.innerHTML = "";
        var hList = document.createElement("ol");
        hList.className = "hint-list";
        for (var h = 0; h < Math.min(curTier, maxTier); h++) {
          var hLi = document.createElement("li");
          hLi.textContent = hints[h];
          hList.appendChild(hLi);
        }
        hintBox.appendChild(hList);
      } else {
        hintBox.hidden = true;
      }
    } else {
      hintBtn.classList.remove("is-nudge");
      hintNudge.hidden = true;
      hintBox.hidden = true;
    }

    // Footer sub-navigation & Quiz gating
    var isFirstSub = prog.subStepIndex === 0;
    var isLastSub = prog.subStepIndex === stage.subPages.length - 1;
    el("btn-sub-prev").disabled = isFirstSub;
    el("substep-counter").textContent = "หน้า " + (prog.subStepIndex + 1) + " / " + stage.subPages.length;

    var nextBtn = el("btn-sub-next");
    var nextLabel = nextBtn.querySelector("span");
    if (!isLastSub) {
      var nextPage = stage.subPages[prog.subStepIndex + 1];
      if (nextPage.id === "quiz" && !canEnterQuiz(stage)) {
        nextBtn.disabled = true;
        nextLabel.textContent = "ทำภารกิจให้ครบก่อน (" + countCompletedObjectives(stage) + "/" + stage.objectives.length + ")";
      } else {
        nextBtn.disabled = false;
        nextLabel.textContent = nextPage.id === "quiz" ? "ไปทำ Quiz" : "ถัดไป";
      }
    } else {
      nextBtn.disabled = !isStageDoneOrSkipped(stage.id);
      nextLabel.textContent = state.currentStageIndex === STAGES.length - 1 ? "ไปหน้าสรุปท้ายเกม" : "ไปด่านถัดไป";
    }
  }

  function renderStage() {
    var stage = currentStage();
    el("stage-badge").textContent = stage.badge;
    el("stage-title").textContent = stage.title;
    el("btn-skip-stage").hidden = !stage.skippable;

    renderTopology();
    renderStagePage();
  }

  function countScore(questions, answersMap) {
    var score = 0;
    var answered = 0;
    for (var i = 0; i < questions.length; i++) {
      var q = questions[i];
      var ans = answersMap[q.id];
      if (ans) {
        answered++;
        for (var j = 0; j < q.choices.length; j++) {
          if (q.choices[j].id === ans && q.choices[j].isCorrect) score++;
        }
      }
    }
    return { score: score, answered: answered, total: questions.length };
  }

  function renderSurvey() {
    var container = el("survey-form");
    container.innerHTML = "";
    var s = state.survey;

    for (var i = 0; i < SURVEY_QUESTIONS.length; i++) {
      (function (sq) {
        var block = document.createElement("div");
        block.className = "stack-16";
        var lbl = document.createElement("div");
        lbl.className = "metaphor-head";
        lbl.textContent = sq.prompt;
        block.appendChild(lbl);

        if (sq.type === "rating") {
          var key = sq.id === "survey-difficulty" ? "difficulty" : "fun";
          var row = document.createElement("div");
          row.className = "rating-row";

          var minSpan = document.createElement("span");
          minSpan.className = "muted-caption";
          minSpan.textContent = sq.minLabel;
          row.appendChild(minSpan);

          for (var n = sq.scaleMin; n <= sq.scaleMax; n++) {
            (function (val) {
              var b = document.createElement("button");
              b.type = "button";
              b.className = "rating-btn" + (s[key] === val ? " is-active" : "");
              b.textContent = String(val);
              b.setAttribute("aria-pressed", s[key] === val ? "true" : "false");
              b.addEventListener("click", function () {
                s[key] = val;
                saveState();
                renderSurvey();
              });
              row.appendChild(b);
            })(n);
          }

          var maxSpan = document.createElement("span");
          maxSpan.className = "muted-caption";
          maxSpan.textContent = sq.maxLabel;
          row.appendChild(maxSpan);
          block.appendChild(row);
        } else {
          var ta = document.createElement("textarea");
          ta.className = "survey-textarea";
          ta.placeholder = "พิมพ์ข้อเสนอแนะของคุณที่นี่...";
          ta.value = s.comment || "";
          ta.setAttribute("aria-label", sq.prompt);
          ta.addEventListener("input", function () {
            s.comment = ta.value;
            saveState();
          });
          block.appendChild(ta);
        }

        container.appendChild(block);
      })(SURVEY_QUESTIONS[i]);
    }
  }

  function renderSummary() {
    var quizScore = 0;
    var skippedCount = 0;
    for (var i = 0; i < STAGES.length; i++) {
      var prog = state.stageProgress[STAGES[i].id];
      if (prog.status === "skipped") skippedCount++;
      if (prog.quizAnswered && prog.quizCorrect) quizScore++;
    }

    var pre = countScore(PRETEST_QUESTIONS, state.pretestAnswers);
    var post = countScore(POSTTEST_QUESTIONS, state.posttestAnswers);
    var cap = countScore(CAPSTONE_QUESTIONS, state.capstoneAnswers);

    var preComplete = pre.answered === pre.total;
    var postComplete = post.answered === post.total;
    var deltaStr = "";
    if (preComplete && postComplete) {
      var diff = post.score - pre.score;
      deltaStr = " (Δ " + (diff >= 0 ? "+" + diff : String(diff)) + ")";
    }

    el("summary-stats").innerHTML =
      "<div class='metric-card'><div class='muted-caption'>Pre-Test</div><div class='metric-val'>" + (pre.answered ? pre.score + " / 4" : "ข้าม") + "</div></div>" +
      "<div class='metric-card'><div class='muted-caption'>Post-Test</div><div class='metric-val " + (postComplete && post.score >= 3 ? "is-ok" : "") + "'>" + (postComplete ? post.score + " / 4" + deltaStr : post.answered + " / 4") + "</div></div>" +
      "<div class='metric-card'><div class='muted-caption'>Quiz รายด่าน</div><div class='metric-val " + (quizScore >= 4 ? "is-ok" : "") + "'>" + quizScore + " / 6 (ข้าม " + skippedCount + ")</div></div>" +
      "<div class='metric-card'><div class='muted-caption'>Capstone</div><div class='metric-val " + (cap.answered === 2 && cap.score === 2 ? "is-ok" : "") + "'>" + (cap.answered === 2 ? cap.score + " / 2" : "รอตอบ") + "</div></div>";

    renderQuestionGroup(el("posttest-questions"), POSTTEST_QUESTIONS, state.posttestAnswers, function () {
      saveState();
      renderSummary();
    });

    renderQuestionGroup(el("capstone-form"), CAPSTONE_QUESTIONS, state.capstoneAnswers, function () {
      saveState();
      renderSummary();
    });

    el("capstone-motto").hidden = cap.answered < CAPSTONE_QUESTIONS.length;
    renderSurvey();
  }

  function exportSummaryJson() {
    var pre = countScore(PRETEST_QUESTIONS, state.pretestAnswers);
    var post = countScore(POSTTEST_QUESTIONS, state.posttestAnswers);
    var cap = countScore(CAPSTONE_QUESTIONS, state.capstoneAnswers);
    var stagesOut = {};
    for (var i = 0; i < STAGES.length; i++) {
      var s = STAGES[i];
      var p = state.stageProgress[s.id];
      stagesOut[s.id] = {
        status: p.status,
        quizAnswered: p.quizAnswered,
        quizCorrect: p.quizCorrect,
        objectivesCompleted: countCompletedObjectives(s),
        objectivesTotal: s.objectives.length
      };
    }
    var payload = {
      exportedAt: new Date().toISOString(),
      schemaVersion: SCHEMA_VERSION,
      domain: DATA.gameMeta.domain,
      preTest: pre,
      postTest: post,
      deltaScore: pre.answered === pre.total && post.answered === post.total ? post.score - pre.score : null,
      capstone: cap,
      stages: stagesOut,
      survey: state.survey
    };

    var jsonText = JSON.stringify(payload, null, 2);
    var link = document.createElement("a");
    link.download = "how-to-crash-summary.json";

    var usedBlob = false;
    try {
      var blob = new Blob([jsonText], { type: "application/json" });
      link.href = URL.createObjectURL(blob);
      usedBlob = true;
    } catch (e) {
      link.href = "data:application/json;charset=utf-8," + encodeURIComponent(jsonText);
    }

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    if (usedBlob) {
      setTimeout(function () {
        URL.revokeObjectURL(link.href);
      }, 1000);
    }

    el("export-feedback").textContent = "ส่งออกไฟล์ how-to-crash-summary.json เรียบร้อยแล้ว";
  }

  function renderGlossary() {
    var body = el("glossary-body");
    body.innerHTML = "";
    for (var i = 0; i < STAGES.length; i++) {
      var s = STAGES[i];
      var group = document.createElement("div");
      group.className = "glossary-stage-group";
      var h = document.createElement("div");
      h.className = "section-label";
      h.textContent = s.title;
      group.appendChild(h);

      for (var j = 0; j < s.vocab.length; j++) {
        var v = s.vocab[j];
        var card = document.createElement("div");
        card.className = "glossary-item";
        card.innerHTML =
          "<div class='glossary-term'>" + v.term + "</div>" +
          "<div class='metaphor-desc'>" + v.def + "</div>" +
          "<div class='glossary-example'>" + v.example + "</div>";
        group.appendChild(card);
      }
      body.appendChild(group);
    }
  }

  function openResetModal() {
    el("reset-modal").hidden = false;
    el("btn-reset-cancel").focus();
  }

  function closeResetModal() {
    el("reset-modal").hidden = true;
  }

  function openGlossaryDrawer() {
    renderGlossary();
    el("glossary-drawer").hidden = false;
    el("btn-glossary-close").focus();
  }

  function closeGlossaryDrawer() {
    el("glossary-drawer").hidden = true;
  }

  function renderApp() {
    stopSimTimer();
    el("storage-warning").hidden = !storageFallbackActive;
    renderStepper();
    renderViews();
    if (state.view === "landing") renderLanding();
    else if (state.view === "pretest") renderPretest();
    else if (state.view === "stage") renderStage();
    else if (state.view === "summary") renderSummary();
  }

  function bindGlobalEvents() {
    el("chk-disclaimer").addEventListener("change", function (ev) {
      state.disclaimerAccepted = Boolean(ev.target.checked);
      saveState();
      renderStepper();
      renderLanding();
    });

    el("btn-resume-game").addEventListener("click", function () {
      if (!state.disclaimerAccepted) return;
      state.view = allStagesDoneOrSkipped() ? "summary" : "stage";
      saveState();
      renderApp();
    });

    el("btn-start-game").addEventListener("click", function () {
      state.view = "stage";
      state.currentStageIndex = 0;
      saveState();
      renderApp();
    });

    el("btn-start-pretest").addEventListener("click", function () {
      state.view = "pretest";
      saveState();
      renderApp();
    });

    el("btn-pretest-skip").addEventListener("click", function () {
      state.view = "stage";
      state.currentStageIndex = 0;
      saveState();
      renderApp();
    });

    el("btn-pretest-continue").addEventListener("click", function () {
      state.view = "stage";
      state.currentStageIndex = 0;
      saveState();
      renderApp();
    });

    el("btn-skip-stage").addEventListener("click", function () {
      var stage = currentStage();
      if (!stage.skippable) return;
      state.stageProgress[stage.id].status = "skipped";
      if (state.currentStageIndex < STAGES.length - 1) {
        state.currentStageIndex++;
      } else {
        state.view = "summary";
      }
      saveState();
      renderApp();
    });

    el("btn-hint").addEventListener("click", function () {
      var stage = currentStage();
      var prog = state.stageProgress[stage.id];
      var activePage = stage.subPages[prog.subStepIndex];
      var maxTier = (activePage.hints || []).length;
      if (!prog.hintIndex) prog.hintIndex = {};
      var cur = prog.hintIndex[activePage.id] || 0;
      if (cur < maxTier) {
        prog.hintIndex[activePage.id] = cur + 1;
        saveState();
        renderStagePage();
      }
    });

    el("btn-sub-prev").addEventListener("click", function () {
      var stage = currentStage();
      var prog = state.stageProgress[stage.id];
      if (prog.subStepIndex > 0) {
        prog.subStepIndex--;
        saveState();
        renderStagePage();
      }
    });

    el("btn-sub-next").addEventListener("click", function () {
      var stage = currentStage();
      var prog = state.stageProgress[stage.id];
      if (prog.subStepIndex < stage.subPages.length - 1) {
        var nextPage = stage.subPages[prog.subStepIndex + 1];
        if (nextPage.id === "quiz" && !canEnterQuiz(stage)) return;
        prog.subStepIndex++;
        saveState();
        renderStagePage();
      } else if (isStageDoneOrSkipped(stage.id)) {
        if (state.currentStageIndex < STAGES.length - 1) {
          state.currentStageIndex++;
        } else {
          state.view = "summary";
        }
        saveState();
        renderApp();
      }
    });

    function performReset() {
      stopSimTimer();
      state = createInitialState();
      saveState();
      closeResetModal();
      renderApp();
    }

    el("btn-reset").addEventListener("click", openResetModal);
    el("btn-summary-restart").addEventListener("click", openResetModal);
    el("btn-reset-cancel").addEventListener("click", closeResetModal);
    el("btn-reset-confirm").addEventListener("click", performReset);
    el("reset-modal").addEventListener("click", function (ev) {
      if (ev.target === el("reset-modal")) closeResetModal();
    });

    el("btn-glossary").addEventListener("click", openGlossaryDrawer);
    el("btn-glossary-close").addEventListener("click", closeGlossaryDrawer);
    el("glossary-drawer").addEventListener("click", function (ev) {
      if (ev.target === el("glossary-drawer")) closeGlossaryDrawer();
    });

    el("btn-export-json").addEventListener("click", exportSummaryJson);

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        if (!el("reset-modal").hidden) closeResetModal();
        if (!el("glossary-drawer").hidden) closeGlossaryDrawer();
      }
    });
  }

  bindGlobalEvents();
  renderApp();
})();
