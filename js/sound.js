(function (global) {
  "use strict";

  var audioCtx = null;
  var enabled = true;

  function ensureContext() {
    if (!enabled) return null;
    if (audioCtx) {
      if (audioCtx.state === "suspended" && typeof audioCtx.resume === "function") {
        try {
          audioCtx.resume();
        } catch (e) {
          // Ignore resume block before gesture
        }
      }
      return audioCtx;
    }
    var Ctx = global.AudioContext || global.webkitAudioContext;
    if (!Ctx) return null;
    try {
      audioCtx = new Ctx();
      return audioCtx;
    } catch (e) {
      return null;
    }
  }

  function playTone(opts) {
    var ctx = ensureContext();
    if (!ctx) return;
    try {
      var now = ctx.currentTime + (opts.delay || 0);
      var dur = Math.max(0.025, opts.duration || 0.08);
      var gainVal = Math.min(0.14, Math.max(0.005, opts.gain || 0.06));
      var osc = ctx.createOscillator();
      var g = ctx.createGain();

      osc.type = opts.type || "sine";
      osc.frequency.setValueAtTime(opts.freq || 440, now);
      if (opts.endFreq && opts.endFreq > 0) {
        osc.frequency.exponentialRampToValueAtTime(opts.endFreq, now + dur);
      }

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gainVal, now + Math.min(0.012, dur * 0.35));
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.015);
    } catch (e) {
      // Safe no-op in headless or restricted contexts
    }
  }

  function setEnabled(flag) {
    enabled = Boolean(flag);
  }

  function isEnabled() {
    return enabled;
  }

  function playClick() {
    playTone({ type: "sine", freq: 540, endFreq: 360, duration: 0.038, gain: 0.045 });
  }

  function playPacket() {
    playTone({ type: "sine", freq: 740, endFreq: 920, duration: 0.055, gain: 0.04 });
  }

  function playCrash() {
    playTone({ type: "triangle", freq: 210, endFreq: 115, duration: 0.14, gain: 0.1 });
    playTone({ type: "triangle", freq: 155, endFreq: 88, duration: 0.16, gain: 0.085, delay: 0.07 });
  }

  function playBlock() {
    playTone({ type: "sine", freq: 580, endFreq: 820, duration: 0.075, gain: 0.055 });
  }

  function playObjective() {
    playTone({ type: "sine", freq: 523.25, duration: 0.085, gain: 0.065 });
    playTone({ type: "sine", freq: 659.25, duration: 0.13, gain: 0.07, delay: 0.075 });
  }

  function playBadge() {
    var notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach(function (n, idx) {
      playTone({ type: "sine", freq: n, duration: 0.11, gain: 0.06, delay: idx * 0.065 });
    });
  }

  function playQuizRight() {
    playTone({ type: "sine", freq: 587.33, duration: 0.08, gain: 0.065 });
    playTone({ type: "sine", freq: 880, duration: 0.13, gain: 0.07, delay: 0.07 });
  }

  function playQuizWrong() {
    playTone({ type: "triangle", freq: 310, endFreq: 240, duration: 0.12, gain: 0.065 });
  }

  function playStageClear() {
    var chord = [523.25, 659.25, 783.99, 987.77];
    chord.forEach(function (n, idx) {
      playTone({ type: "triangle", freq: n, duration: 0.24, gain: 0.045, delay: idx * 0.045 });
    });
  }

  function playCrisisAlert(severity) {
    if (severity === "warn") {
      playTone({ type: "triangle", freq: 660, duration: 0.09, gain: 0.075 });
      playTone({ type: "triangle", freq: 520, duration: 0.12, gain: 0.075, delay: 0.11 });
      return;
    }
    if (severity === "critical") {
      playTone({ type: "sawtooth", freq: 780, endFreq: 600, duration: 0.11, gain: 0.095 });
      playTone({ type: "sawtooth", freq: 920, endFreq: 680, duration: 0.11, gain: 0.095, delay: 0.13 });
      playTone({ type: "triangle", freq: 980, endFreq: 700, duration: 0.11, gain: 0.095, delay: 0.26 });
      return;
    }
    playTone({ type: "sawtooth", freq: 760, endFreq: 580, duration: 0.11, gain: 0.085 });
    playTone({ type: "sawtooth", freq: 880, endFreq: 640, duration: 0.13, gain: 0.09, delay: 0.12 });
  }

  global.SoundEngine = {
    setEnabled: setEnabled,
    isEnabled: isEnabled,
    playClick: playClick,
    playPacket: playPacket,
    playCrash: playCrash,
    playBlock: playBlock,
    playObjective: playObjective,
    playBadge: playBadge,
    playQuizRight: playQuizRight,
    playQuizWrong: playQuizWrong,
    playStageClear: playStageClear,
    playCrisisAlert: playCrisisAlert
  };
})(window);
