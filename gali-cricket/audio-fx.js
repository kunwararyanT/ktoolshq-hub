/**
 * Gali Cricket: Night Turf — Procedural Web Audio & Web Speech Engine
 * Zero external audio assets, zero copyrighted melodies, mobile-safe dynamics.
 */

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

function safeNum(v, fallback) {
  return Number.isFinite(v) ? v : fallback;
}

function createNoiseBuffer(ac, seconds, kind = 'white') {
  const sr = ac.sampleRate || 44100;
  const len = Math.max(1, Math.floor(sr * seconds));
  const buf = ac.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);

  if (kind === 'pink') {
    // Paul Kellet pink-noise approximation for warm crowd, air, and wood tones.
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      d[i] = clamp((b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11, -1, 1);
      b6 = white * 0.115926;
    }
  } else if (kind === 'crackle') {
    // Sparse sharp bursts for firework ember crackles.
    for (let i = 0; i < len; i++) {
      const r = Math.random();
      if (r > 0.991) {
        d[i] = (Math.random() * 2 - 1) * (0.65 + Math.random() * 0.35);
      } else if (r > 0.965) {
        d[i] = (Math.random() * 2 - 1) * 0.18;
      } else {
        d[i] = (Math.random() * 2 - 1) * 0.015;
      }
    }
  } else {
    for (let i = 0; i < len; i++) {
      d[i] = Math.random() * 2 - 1;
    }
  }
  return buf;
}

function getAudioCtor() {
  if (typeof window === 'undefined') return null;
  return window.AudioContext || window.webkitAudioContext || null;
}

function getSpeechSynth() {
  if (typeof window === 'undefined') return null;
  try {
    return 'speechSynthesis' in window && window.speechSynthesis ? window.speechSynthesis : null;
  } catch (_) {
    return null;
  }
}

export function createAudioEngine() {
  let ac = null;
  let masterGain = null;
  let masterFilter = null;
  let compressor = null;
  let sfxBus = null;
  let ambienceBus = null;

  let whiteBuf = null;
  let pinkBuf = null;
  let crackleBuf = null;

  // Persistent ambience bed nodes.
  let ambAirSrc = null;
  let ambAirFilter = null;
  let ambAirGain = null;
  let ambAirLfo = null;
  let ambAirLfoGain = null;
  let ambMurmurSrc = null;
  let ambMurmurFilter = null;
  let ambMurmurGain = null;
  let cricketTimer = null;
  let ambienceRunning = false;

  // Settings / runtime state.
  let muted = false;
  let voiceOn = true;
  let ambienceOn = true;
  let reducedIntensity = false;
  let disposed = false;
  let desiredAmbActive = false;
  let desiredAmbExciting = false;

  // Micro-throttles to avoid duplicate frame stacking.
  let lastBatAt = 0;
  let lastBounceAt = 0;
  let lastUiTickAt = 0;
  let lastClangAt = 0;

  // Web Speech state.
  let cachedVoice = null;
  let activeUtterance = null;
  let activeOnState = null;
  let speechResetTimer = null;
  let lastSpokenText = '';
  let lastSpokenAt = 0;
  let voiceListenerAttached = false;

  function pickVoice() {
    const synth = getSpeechSynth();
    if (!synth) return null;
    try {
      const list = synth.getVoices ? synth.getVoices() || [] : [];
      cachedVoice =
        list.find((v) => /hi-IN/i.test(v.lang)) ||
        list.find((v) => /en-IN/i.test(v.lang)) ||
        list.find((v) => /^en/i.test(v.lang)) ||
        null;
    } catch (_) {
      cachedVoice = null;
    }
    return cachedVoice;
  }

  function handleVoicesChanged() {
    if (!disposed) pickVoice();
  }

  const initSynth = getSpeechSynth();
  if (initSynth) {
    pickVoice();
    try {
      if (typeof initSynth.addEventListener === 'function') {
        initSynth.addEventListener('voiceschanged', handleVoicesChanged);
        voiceListenerAttached = true;
      } else {
        const prev = initSynth.onvoiceschanged;
        initSynth.onvoiceschanged = (ev) => {
          if (typeof prev === 'function') prev(ev);
          handleVoicesChanged();
        };
      }
    } catch (_) {}
  }

  function rampParam(param, target, timeConst = 0.06) {
    if (!param || !ac) return;
    const now = ac.currentTime;
    try {
      param.cancelScheduledValues(now);
      if (typeof param.setTargetAtTime === 'function') {
        param.setTargetAtTime(target, now, timeConst);
      } else {
        param.value = target;
      }
    } catch (_) {
      try { param.value = target; } catch (__) {}
    }
  }

  function applyMasterCurve() {
    if (!ac || !masterGain || !masterFilter) return;
    const targetGain = muted ? 0.0001 : (reducedIntensity ? 0.56 : 0.90);
    const targetCut = reducedIntensity ? 6800 : 16500;
    rampParam(masterGain.gain, targetGain, 0.045);
    rampParam(masterFilter.frequency, targetCut, 0.08);
  }

  function disconnectSoon(nodeList, endTime) {
    const first = nodeList[0];
    if (!first) return;
    if ('onended' in first) {
      first.onended = () => {
        for (const n of nodeList) {
          try { n.disconnect(); } catch (_) {}
        }
      };
    } else if (ac) {
      const waitMs = Math.max(40, Math.ceil((endTime - ac.currentTime + 0.1) * 1000));
      setTimeout(() => {
        for (const n of nodeList) {
          try { n.disconnect(); } catch (_) {}
        }
      }, waitMs);
    }
  }

  function buildGraph(ctx) {
    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0.0001 : (reducedIntensity ? 0.56 : 0.90);

    masterFilter = ctx.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.value = reducedIntensity ? 6800 : 16500;
    masterFilter.Q.value = 0.7;

    if (typeof ctx.createDynamicsCompressor === 'function') {
      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.14;
    } else {
      compressor = ctx.createGain();
      compressor.gain.value = 0.85;
    }

    sfxBus = ctx.createGain();
    sfxBus.gain.value = 1.0;

    ambienceBus = ctx.createGain();
    ambienceBus.gain.value = 0.0001;

    sfxBus.connect(masterFilter);
    ambienceBus.connect(masterFilter);
    masterFilter.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    whiteBuf = createNoiseBuffer(ctx, 2.0, 'white');
    pinkBuf = createNoiseBuffer(ctx, 3.0, 'pink');
    crackleBuf = createNoiseBuffer(ctx, 1.1, 'crackle');
  }

  function ensureAudio() {
    if (disposed || muted) return null;
    try {
      if (!ac) {
        const AC = getAudioCtor();
        if (!AC) return null;
        ac = new AC();
        buildGraph(ac);
      }
      if (ac.state === 'suspended' || ac.state === 'interrupted') {
        ac.resume().catch(() => {});
      }
      applyMasterCurve();
      if (desiredAmbActive && ambienceOn && !muted) {
        syncAmbience();
      }
      return ac;
    } catch (_) {
      return null;
    }
  }

  function getReadyCtx() {
    const ctx = ensureAudio();
    if (!ctx || !sfxBus || disposed || muted) return null;
    return ctx;
  }

  // ---------- Low-level Synthesis Helpers ----------

  function tone({
    freq = 440,
    endFreq = null,
    midFreq = null,
    midRatio = 0.35,
    dur = 0.14,
    vol = 0.14,
    type = 'triangle',
    delay = 0,
    attack = 0.008,
    filterType = null,
    filterFreq = 2400,
    filterEndFreq = null,
    filterQ = 1.0,
    detune = 0,
    bus = null,
  }) {
    const ctx = bus ? ac : getReadyCtx();
    if (!ctx || disposed || muted) return;
    const outBus = bus || sfxBus;
    if (!outBus) return;
    try {
      const t = ctx.currentTime + Math.max(0, delay);
      const d = Math.max(0.015, safeNum(dur, 0.12));
      const a = clamp(attack, 0.002, d * 0.45);
      const peak = clamp(vol, 0.0005, 0.95);

      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, safeNum(freq, 220)), t);
      if (detune) osc.detune.value = detune;

      if (midFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(20, safeNum(midFreq, freq)),
          t + d * clamp(midRatio, 0.1, 0.85)
        );
      }
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(20, safeNum(endFreq, freq)),
          t + d
        );
      }

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);

      const nodes = [osc];
      if (filterType) {
        const f = ctx.createBiquadFilter();
        f.type = filterType;
        f.frequency.setValueAtTime(Math.max(40, filterFreq), t);
        if (filterEndFreq !== null) {
          f.frequency.exponentialRampToValueAtTime(Math.max(40, filterEndFreq), t + d);
        }
        f.Q.value = Math.max(0.2, filterQ);
        osc.connect(f);
        f.connect(g);
        nodes.push(f);
      } else {
        osc.connect(g);
      }
      g.connect(outBus);
      nodes.push(g);

      osc.start(t);
      osc.stop(t + d + 0.025);
      disconnectSoon(nodes, t + d + 0.03);
    } catch (_) {}
  }

  function noiseBurst({
    buf = 'pink',
    dur = 0.12,
    vol = 0.16,
    freq = 1200,
    endFreq = null,
    midFreq = null,
    midRatio = 0.4,
    q = 1.2,
    type = 'bandpass',
    delay = 0,
    attack = 0.004,
    hold = 0,
    offset = null,
    bus = null,
  }) {
    const ctx = bus ? ac : getReadyCtx();
    if (!ctx || disposed || muted) return;
    const outBus = bus || sfxBus;
    const srcBuf = buf === 'white' ? whiteBuf : (buf === 'crackle' ? crackleBuf : pinkBuf);
    if (!outBus || !srcBuf) return;

    try {
      const t = ctx.currentTime + Math.max(0, delay);
      const d = Math.max(0.015, safeNum(dur, 0.1));
      const a = clamp(attack, 0.001, d * 0.6);
      const h = clamp(hold, 0, Math.max(0, d - a - 0.01));
      const peak = clamp(vol, 0.0005, 0.95);

      const src = ctx.createBufferSource();
      src.buffer = srcBuf;
      src.loop = d > srcBuf.duration * 0.85;
      const startOffset = offset !== null ? offset : Math.random() * Math.max(0.01, srcBuf.duration - Math.min(d, srcBuf.duration * 0.8));

      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.setValueAtTime(Math.max(40, safeNum(freq, 1000)), t);
      if (midFreq !== null) {
        f.frequency.exponentialRampToValueAtTime(
          Math.max(40, safeNum(midFreq, freq)),
          t + d * clamp(midRatio, 0.1, 0.85)
        );
      }
      if (endFreq !== null) {
        f.frequency.exponentialRampToValueAtTime(Math.max(40, safeNum(endFreq, freq)), t + d);
      }
      f.Q.value = Math.max(0.25, q);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + a);
      if (h > 0) {
        g.gain.setValueAtTime(peak * 0.92, t + a + h);
      }
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);

      src.connect(f);
      f.connect(g);
      g.connect(outBus);

      src.start(t, startOffset);
      src.stop(t + d + 0.03);
      disconnectSoon([src, f, g], t + d + 0.04);
    } catch (_) {}
  }

  function clap(delay = 0, vol = 0.08) {
    // 3 micro-staggered bursts evoke real outdoor handclaps.
    noiseBurst({ buf: 'white', dur: 0.045, vol: vol * 0.62, freq: 1180, q: 1.5, delay, attack: 0.002 });
    noiseBurst({ buf: 'white', dur: 0.055, vol: vol * 0.78, freq: 1320, q: 1.3, delay: delay + 0.011, attack: 0.002 });
    noiseBurst({ buf: 'pink', dur: 0.09, vol: vol * 0.55, freq: 980, q: 1.0, delay: delay + 0.022, attack: 0.003 });
  }

  function dholBass(delay = 0, vol = 0.28, open = true) {
    // Bayaan left bass membrane with signature pitch bend.
    tone({
      freq: open ? 152 : 128,
      midFreq: open ? 74 : 62,
      midRatio: 0.28,
      endFreq: open ? 50 : 45,
      dur: open ? 0.23 : 0.13,
      vol,
      type: 'sine',
      delay,
      attack: 0.004,
    });
    tone({
      freq: open ? 235 : 195,
      endFreq: open ? 96 : 82,
      dur: open ? 0.12 : 0.08,
      vol: vol * 0.34,
      type: 'triangle',
      delay,
      attack: 0.003,
      filterType: 'lowpass',
      filterFreq: 720,
    });
    noiseBurst({
      buf: 'pink',
      dur: 0.042,
      vol: vol * 0.45,
      freq: 290,
      q: 1.3,
      delay,
      attack: 0.002,
    });
  }

  function dholTreble(delay = 0, vol = 0.18, bright = true) {
    // Daayaan right head struck by curved bamboo stick.
    tone({
      freq: bright ? 410 : 345,
      endFreq: bright ? 178 : 150,
      dur: 0.082,
      vol: vol * 0.85,
      type: 'triangle',
      delay,
      attack: 0.002,
      filterType: 'bandpass',
      filterFreq: bright ? 620 : 510,
      filterQ: 1.1,
    });
    noiseBurst({
      buf: 'white',
      dur: 0.036,
      vol: vol * 0.95,
      freq: bright ? 2550 : 1950,
      q: 1.9,
      delay,
      attack: 0.001,
    });
  }

  function ghungroo(delay = 0, vol = 0.045) {
    noiseBurst({
      buf: 'white',
      dur: 0.055,
      vol,
      freq: 6400,
      type: 'highpass',
      q: 0.9,
      delay,
      attack: 0.003,
    });
    tone({ freq: 5280, endFreq: 4980, dur: 0.04, vol: vol * 0.25, type: 'sine', delay: delay + 0.004, attack: 0.002 });
  }

  function brassStab(freq, endFreq, dur, vol, delay = 0, bright = 1400) {
    // Detuned dual-saw brass voice through responsive lowpass envelope.
    tone({
      freq,
      endFreq,
      dur,
      vol: vol * 0.56,
      type: 'sawtooth',
      delay,
      attack: 0.015,
      filterType: 'lowpass',
      filterFreq: bright,
      filterEndFreq: Math.max(240, bright * 0.36),
      filterQ: 1.8,
      detune: -6,
    });
    tone({
      freq,
      endFreq,
      dur,
      vol: vol * 0.52,
      type: 'sawtooth',
      delay,
      attack: 0.018,
      filterType: 'lowpass',
      filterFreq: bright * 0.88,
      filterEndFreq: Math.max(220, bright * 0.32),
      filterQ: 1.6,
      detune: 6,
    });
    tone({
      freq: freq * 0.5,
      endFreq: endFreq ? endFreq * 0.5 : null,
      dur,
      vol: vol * 0.38,
      type: 'triangle',
      delay,
      attack: 0.014,
    });
  }

  function algozaNote(freq, dur, vol, delay = 0, slideFrom = null) {
    // Original festive Punjabi twin-flute/algoza-style breathy celebratory voice.
    const startF = slideFrom || freq * 0.97;
    tone({
      freq: startF,
      midFreq: freq,
      midRatio: 0.16,
      endFreq: freq * 1.005,
      dur,
      vol: vol * 0.72,
      type: 'triangle',
      delay,
      attack: 0.018,
      filterType: 'bandpass',
      filterFreq: freq * 1.9,
      filterQ: 0.9,
    });
    // Slight unison chorus twin-pipe shimmer.
    tone({
      freq: startF * 1.006,
      midFreq: freq * 1.004,
      midRatio: 0.18,
      endFreq: freq,
      dur,
      vol: vol * 0.34,
      type: 'sine',
      delay: delay + 0.004,
      attack: 0.022,
    });
    // Soft breath air chiff at note onset.
    noiseBurst({
      buf: 'pink',
      dur: Math.min(0.08, dur * 0.55),
      vol: vol * 0.28,
      freq: freq * 2.2,
      q: 1.8,
      delay,
      attack: 0.008,
    });
  }

  // ---------- Ambience Bed Management ----------

  function stopCricketTimer() {
    if (cricketTimer) {
      clearTimeout(cricketTimer);
      cricketTimer = null;
    }
  }

  function scheduleNextCricket() {
    stopCricketTimer();
    if (disposed || muted || !ambienceOn || !desiredAmbActive) return;
    const baseGap = desiredAmbExciting ? 2400 : 1450;
    const jitter = Math.random() * (desiredAmbExciting ? 1900 : 1500);
    cricketTimer = setTimeout(() => {
      cricketTimer = null;
      if (disposed || muted || !ambienceOn || !desiredAmbActive || !ac || !ambienceBus) return;
      if (ac.state !== 'running') {
        scheduleNextCricket();
        return;
      }
      const f = 4250 + Math.random() * 680;
      const pulses = 3 + (Math.random() > 0.45 ? 1 : 0);
      const vol = desiredAmbExciting ? 0.014 : 0.024;
      for (let i = 0; i < pulses; i++) {
        tone({
          freq: f,
          endFreq: f - 65,
          dur: 0.024,
          vol,
          type: 'sine',
          delay: i * 0.044,
          attack: 0.004,
          bus: ambienceBus,
        });
      }
      scheduleNextCricket();
    }, baseGap + jitter);
  }

  function startAmbienceNodes() {
    if (ambienceRunning || !ac || !ambienceBus || !pinkBuf || disposed) return;
    try {
      // Distant city warm air hum.
      ambAirSrc = ac.createBufferSource();
      ambAirSrc.buffer = pinkBuf;
      ambAirSrc.loop = true;

      ambAirFilter = ac.createBiquadFilter();
      ambAirFilter.type = 'lowpass';
      ambAirFilter.frequency.value = 310;
      ambAirFilter.Q.value = 0.65;

      ambAirGain = ac.createGain();
      ambAirGain.gain.value = 0.055;

      ambAirLfo = ac.createOscillator();
      ambAirLfo.type = 'sine';
      ambAirLfo.frequency.value = 0.09;
      ambAirLfoGain = ac.createGain();
      ambAirLfoGain.gain.value = 55;
      ambAirLfo.connect(ambAirLfoGain);
      ambAirLfoGain.connect(ambAirFilter.frequency);

      ambAirSrc.connect(ambAirFilter);
      ambAirFilter.connect(ambAirGain);
      ambAirGain.connect(ambienceBus);

      // Subtle rooftop neighborhood / turf murmur.
      ambMurmurSrc = ac.createBufferSource();
      ambMurmurSrc.buffer = pinkBuf;
      ambMurmurSrc.loop = true;

      ambMurmurFilter = ac.createBiquadFilter();
      ambMurmurFilter.type = 'bandpass';
      ambMurmurFilter.frequency.value = 690;
      ambMurmurFilter.Q.value = 0.9;

      ambMurmurGain = ac.createGain();
      ambMurmurGain.gain.value = 0.018;

      ambMurmurSrc.connect(ambMurmurFilter);
      ambMurmurFilter.connect(ambMurmurGain);
      ambMurmurGain.connect(ambienceBus);

      ambAirSrc.start(0, Math.random() * 1.2);
      ambMurmurSrc.start(0, Math.random() * 1.4 + 0.8);
      ambAirLfo.start();
      ambienceRunning = true;
    } catch (_) {
      ambienceRunning = false;
    }
  }

  function stopAmbienceNodes() {
    stopCricketTimer();
    const stopAndDisconnect = (node) => {
      if (!node) return;
      try { if (typeof node.stop === 'function') node.stop(); } catch (_) {}
      try { node.disconnect(); } catch (_) {}
    };
    stopAndDisconnect(ambAirSrc);
    stopAndDisconnect(ambAirLfo);
    stopAndDisconnect(ambMurmurSrc);
    try { ambAirFilter?.disconnect(); } catch (_) {}
    try { ambAirGain?.disconnect(); } catch (_) {}
    try { ambAirLfoGain?.disconnect(); } catch (_) {}
    try { ambMurmurFilter?.disconnect(); } catch (_) {}
    try { ambMurmurGain?.disconnect(); } catch (_) {}
    ambAirSrc = ambAirFilter = ambAirGain = ambAirLfo = ambAirLfoGain = null;
    ambMurmurSrc = ambMurmurFilter = ambMurmurGain = null;
    ambienceRunning = false;
  }

  function syncAmbience() {
    if (!ac || !ambienceBus || disposed) return;
    const shouldPlay = desiredAmbActive && ambienceOn && !muted;
    if (shouldPlay) {
      startAmbienceNodes();
      const busTarget = desiredAmbExciting ? 1.0 : 0.72;
      const murmurTarget = desiredAmbExciting ? 0.068 : 0.020;
      const murmurFreq = desiredAmbExciting ? 960 : 690;
      rampParam(ambienceBus.gain, busTarget, 0.45);
      rampParam(ambMurmurGain?.gain, murmurTarget, 0.55);
      rampParam(ambMurmurFilter?.frequency, murmurFreq, 0.65);
      if (!cricketTimer) scheduleNextCricket();
    } else {
      stopCricketTimer();
      rampParam(ambienceBus.gain, 0.0001, 0.35);
    }
  }

  // ---------- Public SFX Methods ----------

  function playBat(power = 1) {
    const ctx = getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - lastBatAt < 0.025) return;
    lastBatAt = now;

    const p = clamp(safeNum(power, 1), 0.25, 1.5);
    // 1. Resonant willow body thump.
    tone({
      freq: 205 + p * 68,
      endFreq: 76,
      dur: 0.092 + p * 0.015,
      vol: 0.20 + p * 0.11,
      type: 'triangle',
      filterType: 'lowpass',
      filterFreq: 1450,
    });
    // 2. Woody cavity ping.
    noiseBurst({
      buf: 'pink',
      dur: 0.062,
      vol: 0.24 + p * 0.12,
      freq: 860 + p * 420,
      endFreq: 540,
      q: 2.3,
      attack: 0.002,
    });
    // 3. Crisp sweet-spot contact crack.
    noiseBurst({
      buf: 'white',
      dur: 0.036,
      vol: 0.18 + p * 0.14,
      freq: 2150 + p * 1150,
      q: 1.25,
      attack: 0.001,
    });
    // 4. Subtle bright willow sweet-spot ring on strong timing.
    if (p >= 0.85) {
      tone({
        freq: 1380 + (p - 0.85) * 340,
        endFreq: 980,
        dur: 0.052,
        vol: 0.055 * clamp((p - 0.75) * 1.4, 0.3, 1),
        type: 'sine',
        delay: 0.003,
        attack: 0.002,
      });
    }
  }

  function playBounce(hard = false) {
    const ctx = getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - lastBounceAt < 0.04) return;
    lastBounceAt = now;

    // Rooftop synthetic turf over concrete slap thud.
    tone({
      freq: hard ? 172 : 140,
      endFreq: hard ? 52 : 46,
      dur: hard ? 0.088 : 0.072,
      vol: hard ? 0.16 : 0.10,
      type: 'sine',
      attack: 0.003,
    });
    noiseBurst({
      buf: 'pink',
      dur: hard ? 0.068 : 0.05,
      vol: hard ? 0.11 : 0.065,
      freq: hard ? 860 : 520,
      q: 1.2,
      attack: 0.002,
    });
  }

  function playDot() {
    if (!getReadyCtx()) return;
    // Soft miss air whoosh + muted keeper glove pop.
    noiseBurst({
      buf: 'pink',
      dur: 0.115,
      vol: 0.11,
      freq: 920,
      endFreq: 310,
      q: 1.6,
      attack: 0.015,
    });
    noiseBurst({
      buf: 'pink',
      dur: 0.048,
      vol: 0.085,
      freq: 290,
      type: 'lowpass',
      q: 1.0,
      delay: 0.065,
      attack: 0.004,
    });
  }

  function playNetClang() {
    const ctx = getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - lastClangAt < 0.05) return;
    lastClangAt = now;

    // Chain-link cage metallic ring & mesh rattle.
    const freqs = [690, 1140, 1740, 2490];
    freqs.forEach((f, i) => {
      const detune = (Math.random() - 0.5) * 45;
      tone({
        freq: f + detune,
        endFreq: f * 0.96,
        dur: 0.24 + i * 0.055,
        vol: 0.055 / (1 + i * 0.32),
        type: i % 2 === 0 ? 'triangle' : 'sine',
        delay: i * 0.007,
        attack: 0.002,
      });
    });
    noiseBurst({
      buf: 'white',
      dur: 0.105,
      vol: 0.10,
      freq: 2900,
      endFreq: 2100,
      q: 3.6,
      attack: 0.002,
    });
    // Secondary mesh bounce tick.
    noiseBurst({
      buf: 'white',
      dur: 0.07,
      vol: 0.048,
      freq: 2400,
      q: 3.0,
      delay: 0.09,
      attack: 0.003,
    });
  }

  function playCheer(dur = 0.7, intensity = 0.8, delay = 0) {
    if (!getReadyCtx()) return;
    const d = clamp(safeNum(dur, 0.7), 0.18, 3.5);
    const k = clamp(safeNum(intensity, 0.8), 0.1, 1.3);
    const off = Math.max(0, safeNum(delay, 0));
    const atk = clamp(d * 0.16, 0.04, 0.28);
    const hold = d * 0.34;

    // Layered crowd roar formants (chest warmth + vocal vowel + distant air).
    noiseBurst({
      buf: 'pink',
      dur: d,
      vol: 0.13 * k,
      freq: 520,
      midFreq: 690,
      midRatio: 0.42,
      endFreq: 480,
      q: 0.85,
      attack: atk,
      hold,
      delay: off,
    });
    noiseBurst({
      buf: 'pink',
      dur: d * 0.96,
      vol: 0.115 * k,
      freq: 1080,
      midFreq: 1360,
      midRatio: 0.38,
      endFreq: 980,
      q: 1.35,
      attack: atk * 1.15,
      hold: hold * 0.85,
      delay: off + 0.02,
    });
    noiseBurst({
      buf: 'pink',
      dur: d * 0.88,
      vol: 0.045 * k,
      freq: 2250,
      q: 0.95,
      type: 'highpass',
      attack: atk * 1.3,
      hold: hold * 0.65,
      delay: off + 0.03,
    });

    // Organic celebratory clap sparkles for energetic cheers.
    if (k >= 0.62) {
      const count = Math.min(5, Math.max(2, Math.floor(d * 3.8)));
      for (let i = 0; i < count; i++) {
        clap(off + 0.08 + i * (d / (count + 1)) * 0.85 + Math.random() * 0.05, 0.042 * k);
      }
    }
  }

  function playCrowdGasp() {
    if (!getReadyCtx()) return;
    // Rising-falling "OHH!" dual vowel formant glide.
    noiseBurst({
      buf: 'pink',
      dur: 0.60,
      vol: 0.145,
      freq: 330,
      midFreq: 590,
      midRatio: 0.36,
      endFreq: 350,
      q: 1.9,
      attack: 0.075,
      hold: 0.08,
    });
    noiseBurst({
      buf: 'pink',
      dur: 0.56,
      vol: 0.095,
      freq: 790,
      midFreq: 1180,
      midRatio: 0.36,
      endFreq: 710,
      q: 2.2,
      attack: 0.08,
      hold: 0.06,
      delay: 0.015,
    });
    noiseBurst({
      buf: 'pink',
      dur: 0.44,
      vol: 0.032,
      freq: 1900,
      q: 1.0,
      attack: 0.07,
      delay: 0.02,
    });
  }

  function playDhol() {
    if (!getReadyCtx()) return;
    // Energetic original Desi dhol rhythm (bayaan + daayaan + ghungroo + claps).
    dholBass(0.00, 0.28, true);
    dholTreble(0.00, 0.17, true);
    clap(0.00, 0.065);

    dholTreble(0.16, 0.12, false);
    ghungroo(0.16, 0.036);

    dholBass(0.28, 0.24, true);
    dholTreble(0.28, 0.16, true);

    dholTreble(0.44, 0.13, false);
    ghungroo(0.44, 0.042);

    dholBass(0.58, 0.26, false);
    clap(0.58, 0.06);
    dholBass(0.68, 0.22, true);

    dholTreble(0.76, 0.13, true);
    dholTreble(0.84, 0.16, false);
    ghungroo(0.84, 0.045);

    dholBass(0.92, 0.30, true);
    dholTreble(0.92, 0.19, true);
    clap(0.92, 0.08);
    ghungroo(0.92, 0.052);
  }

  function playFour() {
    if (!getReadyCtx()) return;
    playCheer(0.82, 0.78);
    // Bright original celebratory triad (warm filtered brass/bell shimmer).
    brassStab(523.25, 526, 0.16, 0.095, 0.02, 1650);
    brassStab(659.25, 662, 0.19, 0.10, 0.13, 1850);
    brassStab(783.99, 788, 0.28, 0.11, 0.25, 2100);
    tone({ freq: 1046.5, endFreq: 1052, dur: 0.32, vol: 0.065, type: 'triangle', delay: 0.34, attack: 0.01 });
    dholBass(0.04, 0.16, true);
    dholTreble(0.18, 0.11, true);
  }

  function playFirework() {
    if (!getReadyCtx()) return;
    // Distant rising whistle.
    tone({
      freq: 760,
      endFreq: 1980,
      dur: 0.31,
      vol: 0.036,
      type: 'sine',
      attack: 0.03,
    });
    noiseBurst({
      buf: 'pink',
      dur: 0.29,
      vol: 0.025,
      freq: 1450,
      endFreq: 2650,
      q: 2.5,
      attack: 0.04,
    });
    // Sky boom.
    tone({
      freq: 118,
      endFreq: 34,
      dur: 0.34,
      vol: 0.20,
      type: 'sine',
      delay: 0.29,
      attack: 0.008,
    });
    noiseBurst({
      buf: 'pink',
      dur: 0.42,
      vol: 0.18,
      freq: 360,
      endFreq: 120,
      type: 'lowpass',
      q: 0.7,
      delay: 0.29,
      attack: 0.01,
    });
    // Crisp ember crackle burst.
    noiseBurst({
      buf: 'crackle',
      dur: 0.56,
      vol: 0.16,
      freq: 2400,
      type: 'highpass',
      q: 0.7,
      delay: 0.32,
      attack: 0.02,
      hold: 0.14,
    });
    for (let i = 0; i < 5; i++) {
      noiseBurst({
        buf: 'white',
        dur: 0.026,
        vol: 0.065 * (1 - i * 0.12),
        freq: 3200 + Math.random() * 1900,
        q: 1.8,
        delay: 0.37 + i * 0.075 + Math.random() * 0.03,
        attack: 0.001,
      });
    }
  }

  function playSix() {
    if (!getReadyCtx()) return;
    // 1. Booming rooftop crowd roar.
    playCheer(1.38, 1.05);
    // 2. Punchy double dhol celebration hit.
    dholBass(0.00, 0.30, true);
    dholTreble(0.00, 0.18, true);
    ghungroo(0.00, 0.045);
    dholBass(0.20, 0.28, true);
    dholTreble(0.20, 0.17, true);
    clap(0.20, 0.07);
    dholTreble(0.36, 0.12, false);
    dholBass(0.44, 0.26, true);
    ghungroo(0.44, 0.05);

    // 3. Original festive brass / algoza-style celebratory sting.
    algozaNote(587.33, 0.14, 0.11, 0.06, 554.37); // D5
    algozaNote(739.99, 0.14, 0.115, 0.19, 698.46); // F#5
    algozaNote(880.00, 0.16, 0.125, 0.32, 830.61); // A5
    algozaNote(987.77, 0.14, 0.12, 0.47, 932.33); // B5
    algozaNote(880.00, 0.34, 0.115, 0.60, 932.33); // A5 flourish
    brassStab(293.66, 293.66, 0.22, 0.08, 0.06, 1200);
    brassStab(440.00, 440.00, 0.38, 0.085, 0.46, 1500);

    // 4. Subtle firework boom in the night sky.
    tone({ freq: 105, endFreq: 34, dur: 0.30, vol: 0.14, type: 'sine', delay: 0.38, attack: 0.01 });
    noiseBurst({ buf: 'crackle', dur: 0.45, vol: 0.10, freq: 2600, type: 'highpass', q: 0.7, delay: 0.40, attack: 0.02 });
  }

  function playWkt() {
    if (!getReadyCtx()) return;
    // 1. Timber stump shatter multi-knock & clattering bails.
    tone({ freq: 490, endFreq: 210, dur: 0.075, vol: 0.22, type: 'triangle', delay: 0.00 });
    noiseBurst({ buf: 'pink', dur: 0.09, vol: 0.28, freq: 780, q: 2.1, delay: 0.00, attack: 0.002 });

    tone({ freq: 640, endFreq: 255, dur: 0.07, vol: 0.19, type: 'triangle', delay: 0.062 });
    noiseBurst({ buf: 'white', dur: 0.058, vol: 0.22, freq: 1450, q: 1.9, delay: 0.062, attack: 0.002 });

    tone({ freq: 385, endFreq: 160, dur: 0.08, vol: 0.17, type: 'triangle', delay: 0.135 });
    noiseBurst({ buf: 'pink', dur: 0.075, vol: 0.18, freq: 640, q: 2.0, delay: 0.135, attack: 0.002 });

    // Dancing wooden bails ticks.
    tone({ freq: 860, endFreq: 420, dur: 0.036, vol: 0.09, type: 'triangle', delay: 0.22 });
    tone({ freq: 960, endFreq: 480, dur: 0.032, vol: 0.065, type: 'triangle', delay: 0.29 });

    // 2. Crowd gasp transitioning into wicket roar cheer.
    playCrowdGasp();
    playCheer(0.88, 0.85, 0.24);

    // 3. Dramatic falling low brass.
    brassStab(196.0, 128.0, 0.42, 0.145, 0.04, 1150);
    brassStab(293.66, 185.0, 0.36, 0.09, 0.08, 980);
  }

  function playPower() {
    if (!getReadyCtx()) return;
    // Rising harmonic power-up surge.
    tone({
      freq: 220,
      midFreq: 440,
      midRatio: 0.5,
      endFreq: 880,
      dur: 0.38,
      vol: 0.13,
      type: 'sawtooth',
      attack: 0.025,
      filterType: 'lowpass',
      filterFreq: 380,
      filterEndFreq: 3100,
      filterQ: 2.2,
    });
    tone({
      freq: 330,
      endFreq: 1320,
      dur: 0.36,
      vol: 0.10,
      type: 'triangle',
      delay: 0.06,
      attack: 0.025,
    });
    noiseBurst({
      buf: 'pink',
      dur: 0.34,
      vol: 0.09,
      freq: 520,
      endFreq: 2600,
      q: 1.8,
      attack: 0.04,
    });
    // Crystalline peak chimes.
    tone({ freq: 1046.5, endFreq: 1060, dur: 0.18, vol: 0.085, type: 'sine', delay: 0.24 });
    tone({ freq: 1318.5, endFreq: 1340, dur: 0.20, vol: 0.08, type: 'sine', delay: 0.30 });
    tone({ freq: 1568.0, endFreq: 1590, dur: 0.26, vol: 0.09, type: 'sine', delay: 0.36 });
  }

  function playKalesh() {
    if (!getReadyCtx()) return;
    // 1. Comedic record-scratch chirp.
    tone({
      freq: 1350,
      midFreq: 240,
      midRatio: 0.42,
      endFreq: 820,
      dur: 0.11,
      vol: 0.11,
      type: 'sawtooth',
      filterType: 'bandpass',
      filterFreq: 1200,
      filterEndFreq: 680,
      filterQ: 2.5,
    });
    noiseBurst({
      buf: 'white',
      dur: 0.13,
      vol: 0.12,
      freq: 2100,
      midFreq: 520,
      midRatio: 0.48,
      endFreq: 1350,
      q: 2.6,
      attack: 0.004,
    });
    // 2. Dramatic low comedic "DUN-DUN!" brass drop.
    brassStab(146.83, 142.0, 0.16, 0.16, 0.09, 1050);
    brassStab(138.59, 66.0, 0.44, 0.18, 0.23, 980);
    tone({ freq: 207.65, endFreq: 102.0, dur: 0.38, vol: 0.085, type: 'square', delay: 0.25, filterType: 'lowpass', filterFreq: 620 });
  }

  function playHorn() {
    if (!getReadyCtx()) return;
    // Classic Indian auto-rickshaw / scooter nasal double-horn ("pee-pee!").
    const honk = (delay, dur) => {
      const f1 = 425, f2 = 532;
      tone({
        freq: f1,
        endFreq: f1 - 8,
        dur,
        vol: 0.055,
        type: 'sawtooth',
        delay,
        attack: 0.006,
        filterType: 'bandpass',
        filterFreq: 960,
        filterQ: 1.3,
      });
      tone({
        freq: f2,
        endFreq: f2 - 10,
        dur,
        vol: 0.048,
        type: 'square',
        delay,
        attack: 0.006,
        filterType: 'lowpass',
        filterFreq: 1750,
        filterQ: 1.1,
      });
    };
    honk(0.00, 0.115);
    honk(0.165, 0.145);
  }

  function playToss() {
    if (!getReadyCtx()) return;
    // Tumbling bat-flip whoosh.
    noiseBurst({
      buf: 'pink',
      dur: 0.16,
      vol: 0.095,
      freq: 460,
      endFreq: 980,
      q: 1.8,
      attack: 0.02,
    });
    noiseBurst({
      buf: 'pink',
      dur: 0.17,
      vol: 0.085,
      freq: 920,
      endFreq: 390,
      q: 1.7,
      delay: 0.13,
      attack: 0.02,
    });
    // Soft catch thump + bright decision chime.
    tone({ freq: 185, endFreq: 75, dur: 0.06, vol: 0.08, type: 'sine', delay: 0.31 });
    tone({ freq: 659.25, dur: 0.16, vol: 0.10, type: 'sine', delay: 0.31, attack: 0.006 });
    tone({ freq: 987.77, dur: 0.22, vol: 0.095, type: 'triangle', delay: 0.38, attack: 0.006 });
    tone({ freq: 1318.5, dur: 0.30, vol: 0.08, type: 'sine', delay: 0.45, attack: 0.006 });
  }

  function playUiTick() {
    const ctx = getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - lastUiTickAt < 0.035) return;
    lastUiTickAt = now;

    tone({
      freq: 980,
      endFreq: 520,
      dur: 0.028,
      vol: 0.058,
      type: 'sine',
      attack: 0.002,
    });
    noiseBurst({
      buf: 'white',
      dur: 0.014,
      vol: 0.028,
      freq: 2900,
      q: 1.5,
      attack: 0.001,
    });
  }

  // ---------- Settings & State Controls ----------

  function setMuted(flag) {
    muted = Boolean(flag);
    if (!ac) return;
    applyMasterCurve();
    syncAmbience();
  }

  function setVoiceOn(flag) {
    voiceOn = Boolean(flag);
    if (!voiceOn) cancelSpeech();
  }

  function setAmbienceOn(flag) {
    ambienceOn = Boolean(flag);
    syncAmbience();
  }

  function setReducedIntensity(flag) {
    reducedIntensity = Boolean(flag);
    applyMasterCurve();
  }

  function updateAmbience(active, exciting = false) {
    desiredAmbActive = Boolean(active);
    desiredAmbExciting = Boolean(exciting);
    if (ac && !disposed) {
      syncAmbience();
    }
  }

  // ---------- Web Speech API Wrapper ----------

  function clearSpeechTimer() {
    if (speechResetTimer) {
      clearTimeout(speechResetTimer);
      speechResetTimer = null;
    }
  }

  function notifySpeechEnd(cb) {
    clearSpeechTimer();
    activeUtterance = null;
    if (typeof cb === 'function') {
      try { cb(false); } catch (_) {}
    }
  }

  function cancelSpeech() {
    const prevCb = activeOnState;
    activeOnState = null;
    clearSpeechTimer();
    activeUtterance = null;
    const synth = getSpeechSynth();
    if (synth) {
      try { synth.cancel(); } catch (_) {}
    }
    if (typeof prevCb === 'function') {
      try { prevCb(false); } catch (_) {}
    }
  }

  function speak(text, char = null, onState = null) {
    if (disposed || !text) return;
    const clean = String(text).trim();
    if (!clean) return;

    const cb = typeof onState === 'function' ? onState : null;
    const synth = getSpeechSynth();
    if (!voiceOn || !synth) return;

    const nowMs = Date.now();
    // Skip duplicate back-to-back voice lines inside cooldown window.
    if (clean === lastSpokenText && nowMs - lastSpokenAt < 950) {
      return;
    }
    // Skip micro-burst stale lines fired almost simultaneously.
    if (nowMs - lastSpokenAt < 160 && synth.speaking) {
      return;
    }

    try {
      // Cancel stale queued speech cleanly before speaking the new call.
      if (activeOnState && activeOnState !== cb) {
        const old = activeOnState;
        activeOnState = null;
        try { old(false); } catch (_) {}
      }
      clearSpeechTimer();
      if (synth.speaking || synth.pending) {
        synth.cancel();
      }

      if (!cachedVoice) pickVoice();
      const u = new SpeechSynthesisUtterance(clean);
      if (cachedVoice) {
        u.voice = cachedVoice;
        u.lang = cachedVoice.lang;
      } else {
        u.lang = 'en-IN';
      }
      u.pitch = clamp(safeNum(char?.pitch, 1.0), 0.55, 1.6);
      u.rate = clamp(safeNum(char?.rate, 1.05), 0.72, 1.38);
      u.volume = reducedIntensity ? 0.62 : 0.86;

      activeUtterance = u;
      activeOnState = cb;
      lastSpokenText = clean;
      lastSpokenAt = nowMs;

      let started = false;
      const emitStart = () => {
        if (!started && activeUtterance === u && cb) {
          started = true;
          try { cb(true); } catch (_) {}
        }
      };

      u.onstart = emitStart;
      const finish = () => {
        if (activeUtterance === u) {
          activeOnState = null;
          notifySpeechEnd(cb);
        }
      };
      u.onend = finish;
      u.onerror = finish;

      // Fallback timer in case headless/mobile browsers omit onend.
      speechResetTimer = setTimeout(finish, clamp(clean.length * 95 + 1400, 1800, 6000));

      emitStart();
      synth.speak(u);
    } catch (_) {
      activeOnState = null;
      notifySpeechEnd(cb);
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelSpeech();
    stopAmbienceNodes();

    const synth = getSpeechSynth();
    if (synth && voiceListenerAttached && typeof synth.removeEventListener === 'function') {
      try { synth.removeEventListener('voiceschanged', handleVoicesChanged); } catch (_) {}
    }
    voiceListenerAttached = false;

    try { sfxBus?.disconnect(); } catch (_) {}
    try { ambienceBus?.disconnect(); } catch (_) {}
    try { masterFilter?.disconnect(); } catch (_) {}
    try { compressor?.disconnect(); } catch (_) {}
    try { masterGain?.disconnect(); } catch (_) {}

    if (ac) {
      try { ac.close().catch(() => {}); } catch (_) {}
    }
    ac = null;
    sfxBus = ambienceBus = masterFilter = compressor = masterGain = null;
    whiteBuf = pinkBuf = crackleBuf = null;
    cachedVoice = null;
  }

  return {
    ensureAudio,
    setMuted,
    setVoiceOn,
    setAmbienceOn,
    setReducedIntensity,
    playBat,
    playFour,
    playSix,
    playWkt,
    playDot,
    playBounce,
    playNetClang,
    playPower,
    playKalesh,
    playHorn,
    playToss,
    playFirework,
    playDhol,
    playCheer,
    playCrowdGasp,
    playUiTick,
    updateAmbience,
    speak,
    cancelSpeech,
    dispose,
  };
}
