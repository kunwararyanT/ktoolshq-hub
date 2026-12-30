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

export const VOICE_CLIP_SLOTS = Object.freeze(['intro', 'six', 'four', 'out', 'kalesh', 'finisher']);

const VOICE_DB_NAME = 'ktools_gali_voiceclips_v1';
const VOICE_STORE_NAME = 'clips';
const MAX_CLIP_BYTES = Math.floor(2.5 * 1024 * 1024); // 2.5 MB max import size
const MAX_PACK_BYTES = 4 * 1024 * 1024; // 4 MB max shared .gcvp.json voice pack
const MAX_RELAY_BYTES = 180 * 1024; // 180 KB compact P2P voice relay cap
const MAX_RELAY_B64_LEN = 240000;
const RELAY_PLAY_COOLDOWN_MS = 2500;
const REC_PREROLL_MS = 180; // lets click thump & game audio fade completely before recording starts
const MAX_RECORD_MS = 5000; // 5s auto-stop cap for mic recordings
const AUDIO_EXT_RE = /\.(mp3|wav|wave|ogg|oga|opus|webm|m4a|aac|flac|mp4)$/i;
const VALID_VOICE_MODES = new Set(['off', 'browser', 'custom']);
const ALLOWED_PACK_MIMES = new Set(['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/ogg']);

function normalizeBaseMime(mime) {
  const base = String(mime || '').toLowerCase().split(';')[0].trim();
  if (base === 'audio/mp3' || base === 'audio/x-mpeg') return 'audio/mpeg';
  if (base === 'audio/wave' || base === 'audio/x-wav') return 'audio/wav';
  if (base === 'audio/oga') return 'audio/ogg';
  if (base === 'audio/m4a' || base === 'audio/x-m4a') return 'audio/mp4';
  return base;
}

function arrayBufferToBase64(buf) {
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return typeof btoa === 'function' ? btoa(binary) : '';
}

function base64ToArrayBuffer(b64) {
  if (typeof b64 !== 'string' || !b64 || b64.length % 4 === 1) return null;
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) return null;
  if (typeof atob !== 'function') return null;
  try {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out.buffer;
  } catch (_) {
    return null;
  }
}

function sanitizeClipLabel(name, fallback) {
  const clean = String(name || '')
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, 48);
  return clean || fallback;
}

const ROBOTIC_VOICE_RE = /\b(espeak|festival|mbrola|compact|novelty|zarvox|trinoids|boing|albert|whisper|fred|ralph|kathy|pipe organ|cellos|bells|bubbles|bad news|good news|deranged|hysterical|jester|superstar|wobble|organ|bahh)\b/i;
const NATURAL_VOICE_RE = /\b(natural|neural|online|enhanced|premium|google|microsoft|aria|jenny|sonia|neerja|prabhat|rishi|heera|samantha|daniel|karen|moira|tessa|serena|oliver)\b/i;
const ACRONYM_MAP = [
  [/\bLBW\b/gi, 'leg before'],
  [/\bQTE\b/gi, 'quick catch'],
  [/\bCRR\b/gi, 'run rate'],
  [/\bRRR\b/gi, 'required rate'],
  [/\bFH\b/g, 'free hit'],
  [/\bNB\b/g, 'no ball'],
  [/\bWD\b/g, 'wide'],
  [/\bWKT\b/gi, 'wicket'],
  [/\bKM\/H\b/gi, 'kph'],
];

export function sanitizeSpeechText(raw) {
  if (!raw) return '';
  let s = String(raw);
  // Strip HTML tags & emojis/pictographs/unusual symbols
  s = s.replace(/<[^>]*>/g, ' ');
  s = s.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}]/gu, ' ');
  // Normalize dashes, ellipses, slashes, and repeated punctuation into smooth pauses
  s = s.replace(/[…]+|\.{2,}/g, ', ');
  s = s.replace(/[—–]+|--+/g, ', ');
  s = s.replace(/&amp;/gi, ' and ').replace(/&nbsp;/gi, ' ');
  s = s.replace(/[*_~`#@^|\\[\]{}<>]/g, ' ');
  for (const [re, rep] of ACRONYM_MAP) s = s.replace(re, rep);
  s = s.replace(/!{2,}/g, '!').replace(/\?{2,}/g, '?').replace(/,{2,}/g, ',');
  // Convert ALL-CAPS hype words (2+ chars) to lowercase so TTS speaks naturally instead of spelling/shrieking
  s = s.replace(/\b[A-Z]{2,}\b/g, (w) => w.toLowerCase());
  // Collapse whitespace & stray leading/trailing punctuation
  s = s.replace(/\s*,\s*,+\s*/g, ', ').replace(/\s+([,.;!?])/g, '$1').replace(/\s+/g, ' ').replace(/^[\s,.;:!?-]+/, '').trim();
  // Capitalize first letter for natural intonation
  if (s.length > 0) s = s[0].toUpperCase() + s.slice(1);
  // Keep spoken lines crisp & intelligible (cap ~140 chars at word boundary)
  if (s.length > 140) {
    const cut = s.lastIndexOf(' ', 138);
    s = (cut > 40 ? s.slice(0, cut) : s.slice(0, 138)).replace(/[,;:-\s]+$/, '');
  }
  return s;
}

function scoreVoiceClarity(v) {
  if (!v) return -999;
  const lang = String(v.lang || '');
  const name = String(v.name || '');
  if (!/^en(?:[-_]|$)/i.test(lang)) return -500;
  let score = 0;
  if (/^en[-_]IN$/i.test(lang)) score += 12;
  else if (/^en[-_]GB$/i.test(lang)) score += 10;
  else if (/^en[-_]US$/i.test(lang)) score += 9;
  else score += 5;
  if (NATURAL_VOICE_RE.test(name)) score += 28;
  if (/\bgoogle\b/i.test(name)) score += 8;
  if (/\bmicrosoft\b/i.test(name) && /\b(online|natural)\b/i.test(name)) score += 14;
  if (v.localService === true) score += 3;
  if (ROBOTIC_VOICE_RE.test(name)) score -= 80;
  return score;
}

function isValidSlot(slot) {
  return typeof slot === 'string' && VOICE_CLIP_SLOTS.includes(slot);
}

function readBlobAsArrayBuffer(file) {
  if (file && typeof file.arrayBuffer === 'function') {
    return file.arrayBuffer();
  }
  return new Promise((resolve, reject) => {
    try {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = () => reject(fr.error || new Error('Failed to read file'));
      fr.readAsArrayBuffer(file);
    } catch (err) {
      reject(err);
    }
  });
}

function decodeAudioDataCompat(ctx, arrayBuf) {
  return new Promise((resolve, reject) => {
    try {
      const maybePromise = ctx.decodeAudioData(
        arrayBuf,
        (decoded) => resolve(decoded),
        (err) => reject(err || new Error('Unable to decode audio'))
      );
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise.then(resolve, reject);
      }
    } catch (err) {
      reject(err);
    }
  });
}

function releaseStreamTracks(stream) {
  if (!stream || typeof stream.getTracks !== 'function') return;
  try {
    const tracks = stream.getTracks();
    for (const track of tracks) {
      try { track.stop(); } catch (_) {}
    }
  } catch (_) {}
}

function pickRecorderMime() {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  // Prefer high-clarity Opus WebM / MP4 / Ogg for clean desktop & mobile voice capture.
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/aac',
  ];
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    } catch (_) {}
  }
  return '';
}

export function createAudioEngine() {
  let ac = null;
  let masterGain = null;
  let masterFilter = null;
  let compressor = null;
  let sfxBus = null;
  let voiceBus = null;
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
  let voiceMode = 'browser'; // 'off' | 'browser' | 'custom'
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
  let lastWallAt = 0;
  let lastFinisherAt = 0;
  let lastTrialBellAt = 0;
  let lastMemeAt = 0;

  // Web Speech state.
  let cachedVoice = null;
  let activeUtterance = null;
  let activeOnState = null;
  let speechResetTimer = null;
  let lastSpokenText = '';
  let lastSpokenAt = 0;
  let voiceListenerAttached = false;

  // Custom voice clip pack state (IndexedDB + decoded AudioBuffer cache).
  let idbHandle = null;
  let idbOpenPromise = null;
  const customClips = new Map(); // slot -> { name, mime, dur, rawBuffer, audioBuffer }
  const touchedSlots = new Set(); // avoids stale hydration overwriting user actions
  let activeClipSrc = null;
  let activeClipNodes = [];
  let activeClipOnState = null;
  let activeClipTimer = null;
  let clipGen = 0;
  let lastClipSlot = '';
  let lastClipAt = 0;

  // Mic MediaRecorder + live level metering state.
  let activeRecorder = null;
  let activeRecStream = null;
  let activeRecSlot = null;
  let activeRecChunks = [];
  let activeRecMime = '';
  let activeRecAutoStop = null;
  let activeRecPreRoll = null;
  let activeRecOnAutoStop = null;
  let activeRecStopPromise = null;
  let activeRecResolve = null;
  let activeRecMeterSrc = null;
  let activeRecAnalyser = null;
  let activeRecMeterBuf = null;
  let activeRecLevelRaf = null;
  let activeRecLevel = 0;
  let lastRemoteVoiceAt = 0;
  let recSessionId = 0;

  function pickVoice() {
    const synth = getSpeechSynth();
    if (!synth) return null;
    try {
      const list = synth.getVoices ? synth.getVoices() || [] : [];
      let best = null;
      let bestScore = -100;
      for (const v of list) {
        const sc = scoreVoiceClarity(v);
        if (sc > bestScore) {
          bestScore = sc;
          best = v;
        }
      }
      cachedVoice = bestScore > -100 ? best : (list.find((v) => /^en/i.test(v.lang)) || null);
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
        if (disposed) return;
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

    voiceBus = ctx.createGain();
    voiceBus.gain.value = 0.96;

    ambienceBus = ctx.createGain();
    ambienceBus.gain.value = 0.0001;

    sfxBus.connect(masterFilter);
    voiceBus.connect(masterFilter);
    ambienceBus.connect(masterFilter);
    masterFilter.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    whiteBuf = createNoiseBuffer(ctx, 2.0, 'white');
    pinkBuf = createNoiseBuffer(ctx, 3.0, 'pink');
    crackleBuf = createNoiseBuffer(ctx, 1.1, 'crackle');
  }

  function ensureDecodeContext() {
    if (disposed) return null;
    try {
      if (!ac) {
        const AC = getAudioCtor();
        if (!AC) {
          const OAC = typeof window !== 'undefined'
            ? (window.OfflineAudioContext || window.webkitOfflineAudioContext)
            : null;
          if (!OAC) return null;
          return new OAC(1, 44100, 44100);
        }
        ac = new AC();
        buildGraph(ac);
        applyMasterCurve();
      }
      return ac;
    } catch (_) {
      return null;
    }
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

  function playFinisher(side = 'bat') {
    const ctx = getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - lastFinisherAt < 0.12) return;
    lastFinisherAt = now;

    if (side === 'bowl') {
      // Dramatic rising filtered tension sweep.
      noiseBurst({
        buf: 'pink',
        dur: 0.28,
        vol: 0.14,
        freq: 340,
        endFreq: 3500,
        q: 1.9,
        attack: 0.03,
      });
      tone({
        freq: 165,
        endFreq: 1180,
        dur: 0.26,
        vol: 0.085,
        type: 'sawtooth',
        attack: 0.025,
        filterType: 'bandpass',
        filterFreq: 520,
        filterEndFreq: 2600,
        filterQ: 2.0,
      });
      // Thunderbolt crack + crisp electric snap.
      noiseBurst({
        buf: 'white',
        dur: 0.095,
        vol: 0.28,
        freq: 3100,
        endFreq: 900,
        q: 1.1,
        delay: 0.24,
        attack: 0.002,
      });
      noiseBurst({
        buf: 'crackle',
        dur: 0.44,
        vol: 0.17,
        freq: 2200,
        type: 'highpass',
        q: 0.7,
        delay: 0.26,
        attack: 0.008,
        hold: 0.12,
      });
      // Deep sub-drop rumble boom.
      tone({
        freq: 136,
        midFreq: 58,
        midRatio: 0.32,
        endFreq: 34,
        dur: 0.46,
        vol: 0.26,
        type: 'sine',
        delay: 0.24,
        attack: 0.005,
      });
      noiseBurst({
        buf: 'pink',
        dur: 0.48,
        vol: 0.18,
        freq: 380,
        endFreq: 110,
        type: 'lowpass',
        q: 0.75,
        delay: 0.26,
        attack: 0.01,
      });
      // Punchy stadium siren blip (dual rising-falling synth pulse).
      const sirenPulse = (delay) => {
        tone({
          freq: 720,
          midFreq: 1180,
          midRatio: 0.48,
          endFreq: 760,
          dur: 0.18,
          vol: 0.075,
          type: 'triangle',
          delay,
          attack: 0.012,
          filterType: 'bandpass',
          filterFreq: 1200,
          filterQ: 1.5,
        });
        tone({
          freq: 724,
          midFreq: 1186,
          midRatio: 0.48,
          endFreq: 765,
          dur: 0.18,
          vol: 0.036,
          type: 'sawtooth',
          delay,
          attack: 0.012,
          filterType: 'lowpass',
          filterFreq: 1950,
          filterQ: 1.2,
        });
      };
      sirenPulse(0.32);
      sirenPulse(0.54);
      return;
    }

    // 'bat' finisher: rising filtered sweep + accelerating dhol roll + deep sub-drop boom.
    noiseBurst({
      buf: 'pink',
      dur: 0.34,
      vol: 0.135,
      freq: 260,
      endFreq: 3800,
      q: 1.85,
      attack: 0.04,
    });
    tone({
      freq: 196,
      midFreq: 392,
      midRatio: 0.55,
      endFreq: 784,
      dur: 0.33,
      vol: 0.105,
      type: 'sawtooth',
      attack: 0.025,
      filterType: 'lowpass',
      filterFreq: 420,
      filterEndFreq: 3400,
      filterQ: 2.1,
    });
    // Crisp accelerating dhol roll leading into the drop.
    dholBass(0.00, 0.20, false);
    dholTreble(0.06, 0.13, false);
    dholTreble(0.13, 0.14, true);
    dholTreble(0.19, 0.15, false);
    dholTreble(0.24, 0.17, true);
    dholTreble(0.28, 0.19, true);
    ghungroo(0.28, 0.045);

    // Deep sub-drop boom + peak dhol impact slam.
    tone({
      freq: 156,
      midFreq: 62,
      midRatio: 0.28,
      endFreq: 32,
      dur: 0.52,
      vol: 0.30,
      type: 'sine',
      delay: 0.32,
      attack: 0.005,
    });
    tone({
      freq: 294,
      endFreq: 72,
      dur: 0.22,
      vol: 0.11,
      type: 'triangle',
      delay: 0.32,
      attack: 0.004,
      filterType: 'lowpass',
      filterFreq: 640,
    });
    dholBass(0.32, 0.32, true);
    dholTreble(0.32, 0.20, true);
    clap(0.32, 0.085);
    ghungroo(0.32, 0.052);
    dholBass(0.49, 0.28, true);
    dholTreble(0.49, 0.17, true);
    clap(0.49, 0.065);

    // Heroic original brass hit anchoring the drop.
    brassStab(293.66, 296, 0.28, 0.11, 0.32, 1900);
    brassStab(440.0, 444, 0.32, 0.10, 0.34, 2100);
    brassStab(587.33, 592, 0.38, 0.095, 0.36, 2350);
  }

  function playWallThud() {
    const ctx = getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - lastWallAt < 0.045) return;
    lastWallAt = now;

    // Concrete / masonry boundary wall rebound thud for Gully 1-tip catches.
    tone({
      freq: 198,
      endFreq: 56,
      dur: 0.095,
      vol: 0.22,
      type: 'sine',
      attack: 0.002,
    });
    tone({
      freq: 325,
      endFreq: 142,
      dur: 0.068,
      vol: 0.12,
      type: 'triangle',
      attack: 0.002,
      filterType: 'lowpass',
      filterFreq: 680,
    });
    noiseBurst({
      buf: 'pink',
      dur: 0.062,
      vol: 0.17,
      freq: 640,
      endFreq: 320,
      q: 1.55,
      attack: 0.002,
    });
    noiseBurst({
      buf: 'white',
      dur: 0.024,
      vol: 0.075,
      freq: 1780,
      q: 2.2,
      attack: 0.001,
    });
  }

  function playTrialBell() {
    const ctx = getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - lastTrialBellAt < 0.12) return;
    lastTrialBellAt = now;

    // Subtle brass chime for Trial Ball / Powerplay start.
    const ring = (freq, delay, vol, dur) => {
      tone({ freq, endFreq: freq * 0.999, dur, vol, type: 'sine', delay, attack: 0.004 });
      tone({ freq: freq * 2, endFreq: freq * 1.998, dur: dur * 0.65, vol: vol * 0.28, type: 'sine', delay, attack: 0.003 });
      tone({ freq: freq * 3, endFreq: freq * 2.996, dur: dur * 0.35, vol: vol * 0.11, type: 'sine', delay, attack: 0.002 });
      noiseBurst({ buf: 'white', dur: 0.012, vol: vol * 0.16, freq: freq * 2.4, q: 2.2, delay, attack: 0.001 });
    };
    ring(880.0, 0.0, 0.085, 0.58);
    ring(1318.51, 0.115, 0.065, 0.68);
  }

  function playCrowdCheer(mood = 'cheer', intensity = 0.8) {
    if (!getReadyCtx()) return false;
    const key = String(mood || 'cheer').toLowerCase().trim();
    const k = clamp(safeNum(intensity, 0.8), 0.15, 1.25);
    if (key === 'six' || key === 'team_bat') {
      playCheer(1.45, k * 1.1);
      dholBass(0.0, 0.24 * k, true);
      dholTreble(0.14, 0.14 * k, true);
      clap(0.08, 0.075 * k);
      clap(0.28, 0.065 * k);
      return true;
    }
    if (key === 'wicket' || key === 'team_bowl') {
      playCrowdGasp();
      playCheer(1.15, k * 0.95, 0.2);
      // Rising stadium cheer whistle accent.
      tone({ freq: 1480, midFreq: 1960, midRatio: 0.45, endFreq: 1620, dur: 0.18, vol: 0.045 * k, type: 'sine', delay: 0.18, attack: 0.015 });
      return true;
    }
    if (key === 'gasp') {
      playCrowdGasp();
      return true;
    }
    if (key === 'kalesh') {
      playCrowdGasp();
      noiseBurst({ buf: 'pink', dur: 0.72, vol: 0.095 * k, freq: 760, q: 1.4, delay: 0.15, attack: 0.05 });
      return true;
    }
    if (key === 'idle') return false;
    playCheer(0.9, k * 0.85);
    return true;
  }

  function playMemeSfx(id) {
    const ctx = getReadyCtx();
    if (!ctx) return false;
    const now = ctx.currentTime;
    if (now - lastMemeAt < 0.08) return false;
    lastMemeAt = now;
    const key = String(id || '').toLowerCase().trim();

    if (key === 'airhorn') {
      // Triple-detuned wedding/DJ stadium airhorn blast (100% synthesized).
      const blast = (delay, dur, vol) => {
        for (const [f, det] of [[415, -9], [415, 0], [415, 11], [523.25, -4]]) {
          tone({
            freq: f,
            endFreq: f * 0.992,
            dur,
            vol,
            type: 'sawtooth',
            delay,
            attack: 0.008,
            detune: det,
            filterType: 'bandpass',
            filterFreq: 1320,
            filterQ: 0.9,
          });
        }
      };
      blast(0.00, 0.16, 0.062);
      blast(0.18, 0.15, 0.060);
      blast(0.35, 0.34, 0.072);
      return true;
    }

    if (key === 'violin') {
      // Dramatic slow-mo soap-opera sad violin slide.
      const cry = (f0, f1, delay, dur, vol) => {
        tone({
          freq: f0,
          midFreq: (f0 + f1) * 0.52,
          midRatio: 0.45,
          endFreq: f1,
          dur,
          vol,
          type: 'triangle',
          delay,
          attack: 0.06,
          filterType: 'bandpass',
          filterFreq: f0 * 1.6,
          filterQ: 1.5,
        });
        tone({
          freq: f0 * 1.008,
          endFreq: f1 * 0.992,
          dur,
          vol: vol * 0.38,
          type: 'sawtooth',
          delay: delay + 0.015,
          attack: 0.07,
          filterType: 'lowpass',
          filterFreq: 1450,
          filterQ: 1.1,
        });
      };
      cry(587.33, 523.25, 0.00, 0.38, 0.10);
      cry(523.25, 440.00, 0.36, 0.42, 0.105);
      cry(440.00, 349.23, 0.76, 0.62, 0.115);
      return true;
    }

    if (key === 'bleep') {
      // Crisp 1000Hz comic TV censor beep.
      tone({ freq: 1000, endFreq: 1000, dur: 0.28, vol: 0.135, type: 'sine', attack: 0.008 });
      return true;
    }

    if (key === 'glass') {
      // Layered high-frequency sparkling window shatter crash.
      noiseBurst({ buf: 'white', dur: 0.16, vol: 0.24, freq: 3800, type: 'highpass', q: 0.8, attack: 0.002 });
      noiseBurst({ buf: 'crackle', dur: 0.55, vol: 0.19, freq: 3100, type: 'highpass', q: 0.7, delay: 0.02, attack: 0.004, hold: 0.12 });
      const shards = [2480, 3120, 3890, 4420, 5180, 6050];
      shards.forEach((f, idx) => {
        const d = 0.015 + idx * 0.048 + Math.random() * 0.028;
        tone({ freq: f, endFreq: f * 0.86, dur: 0.09 + Math.random() * 0.06, vol: 0.048 * (1 - idx * 0.08), type: 'triangle', delay: d, attack: 0.002 });
      });
      return true;
    }

    if (key === 'scooter') {
      playHorn();
      return true;
    }

    if (key === 'laugh') {
      // Rhythmic comic crowd ooh / chuckle pulses.
      [0.00, 0.14, 0.27, 0.40].forEach((d, idx) => {
        noiseBurst({
          buf: 'pink',
          dur: 0.115,
          vol: 0.115 - idx * 0.012,
          freq: 460 + (idx % 2) * 140,
          midFreq: 980 - idx * 70,
          midRatio: 0.45,
          endFreq: 420,
          q: 2.2,
          delay: d,
          attack: 0.012,
        });
      });
      playCheer(0.55, 0.45, 0.05);
      return true;
    }

    if (key === 'boom') {
      // Deep cinematic bass-drop thud for monster 90m+ sixes.
      tone({ freq: 148, midFreq: 56, midRatio: 0.25, endFreq: 28, dur: 0.62, vol: 0.34, type: 'sine', attack: 0.004 });
      tone({ freq: 220, endFreq: 48, dur: 0.30, vol: 0.14, type: 'triangle', attack: 0.004, filterType: 'lowpass', filterFreq: 460 });
      noiseBurst({ buf: 'pink', dur: 0.36, vol: 0.18, freq: 260, endFreq: 85, type: 'lowpass', q: 0.8, attack: 0.006 });
      return true;
    }

    return false;
  }

  async function exportVoicePackJson() {
    if (disposed) return '';
    const slots = {};
    let totalBytes = 0;
    for (const slot of VOICE_CLIP_SLOTS) {
      const entry = customClips.get(slot);
      if (!entry || !entry.rawBuffer || entry.rawBuffer.byteLength <= 0) continue;
      const baseMime = normalizeBaseMime(entry.mime);
      if (!ALLOWED_PACK_MIMES.has(baseMime)) continue;
      if (entry.rawBuffer.byteLength > MAX_CLIP_BYTES) continue;
      if (totalBytes + entry.rawBuffer.byteLength > MAX_PACK_BYTES) break;
      const data = arrayBufferToBase64(entry.rawBuffer);
      if (!data) continue;
      totalBytes += entry.rawBuffer.byteLength;
      slots[slot] = {
        name: sanitizeClipLabel(entry.name, slot),
        mime: baseMime,
        dur: Math.max(0, safeNum(entry.dur, 0)),
        data,
      };
    }
    return JSON.stringify({
      version: 1,
      app: 'gali-cricket',
      exportedAt: Date.now(),
      slots,
    });
  }

  async function importVoicePackJson(jsonText) {
    if (disposed) return { ok: false, imported: 0, skipped: 0, error: 'Audio engine disposed' };
    if (typeof jsonText !== 'string' || jsonText.length === 0) {
      return { ok: false, imported: 0, skipped: 0, error: 'Empty voice pack file' };
    }
    if (jsonText.length > Math.ceil(MAX_PACK_BYTES * 1.45)) {
      return { ok: false, imported: 0, skipped: 0, error: 'Voice pack exceeds 4 MB limit' };
    }
    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch (_) {
      return { ok: false, imported: 0, skipped: 0, error: 'Invalid JSON voice pack' };
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, imported: 0, skipped: 0, error: 'Invalid voice pack structure' };
    }
    const slotObj = parsed.slots;
    if (!slotObj || typeof slotObj !== 'object' || Array.isArray(slotObj)) {
      return { ok: false, imported: 0, skipped: 0, error: 'Missing slots map in voice pack' };
    }

    let imported = 0;
    let skipped = 0;
    let totalBytes = 0;
    for (const slot of Object.keys(slotObj)) {
      if (slot === '__proto__' || slot === 'constructor' || slot === 'prototype' || !isValidSlot(slot)) {
        skipped++;
        continue;
      }
      const item = slotObj[slot];
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        skipped++;
        continue;
      }
      const baseMime = normalizeBaseMime(item.mime);
      if (!ALLOWED_PACK_MIMES.has(baseMime)) {
        skipped++;
        continue;
      }
      const rawBuf = base64ToArrayBuffer(item.data);
      if (!rawBuf || rawBuf.byteLength === 0 || rawBuf.byteLength > MAX_CLIP_BYTES) {
        skipped++;
        continue;
      }
      if (totalBytes + rawBuf.byteLength > MAX_PACK_BYTES) {
        skipped++;
        continue;
      }
      const cleanName = sanitizeClipLabel(item.name, slot);
      const res = await saveClipBuffer(slot, rawBuf, cleanName, baseMime);
      if (res && res.ok) {
        imported++;
        totalBytes += rawBuf.byteLength;
      } else {
        skipped++;
      }
    }
    return { ok: imported > 0, imported, skipped, error: imported > 0 ? null : 'No valid audio clips found in pack' };
  }

  // ---------- IndexedDB Custom Voice Clip Persistence ----------

  function openVoiceDb() {
    if (disposed) return Promise.resolve(null);
    if (idbHandle) return Promise.resolve(idbHandle);
    if (idbOpenPromise) return idbOpenPromise;
    if (typeof indexedDB === 'undefined' || !indexedDB || typeof indexedDB.open !== 'function') {
      return Promise.resolve(null);
    }

    idbOpenPromise = new Promise((resolve) => {
      let settled = false;
      const openTimer = setTimeout(() => done(null), 3000);
      const done = (db) => {
        if (settled) return;
        settled = true;
        clearTimeout(openTimer);
        if (!db) idbOpenPromise = null;
        resolve(db);
      };
      try {
        const req = indexedDB.open(VOICE_DB_NAME, 1);
        req.onupgradeneeded = () => {
          try {
            const db = req.result;
            if (!db.objectStoreNames.contains(VOICE_STORE_NAME)) {
              db.createObjectStore(VOICE_STORE_NAME, { keyPath: 'slot' });
            }
          } catch (_) {}
        };
        req.onsuccess = () => {
          const db = req.result;
          if (disposed) {
            try { db.close(); } catch (_) {}
            done(null);
            return;
          }
          idbHandle = db;
          db.onversionchange = () => {
            try { db.close(); } catch (_) {}
            if (idbHandle === db) {
              idbHandle = null;
              idbOpenPromise = null;
            }
          };
          done(db);
        };
        req.onerror = () => done(null);
        req.onblocked = () => done(null);
      } catch (_) {
        done(null);
      }
    });
    return idbOpenPromise;
  }

  async function dbPutClip(record) {
    const db = await openVoiceDb();
    if (!db || disposed) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(VOICE_STORE_NAME, 'readwrite');
        tx.objectStore(VOICE_STORE_NAME).put(record);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  async function dbDeleteClip(slot) {
    const db = await openVoiceDb();
    if (!db || disposed) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(VOICE_STORE_NAME, 'readwrite');
        tx.objectStore(VOICE_STORE_NAME).delete(slot);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  async function hydrateClipsFromDb() {
    const db = await openVoiceDb();
    if (!db || disposed) return;
    await new Promise((resolve) => {
      try {
        const tx = db.transaction(VOICE_STORE_NAME, 'readonly');
        const store = tx.objectStore(VOICE_STORE_NAME);
        if (typeof store.getAll === 'function') {
          const req = store.getAll();
          req.onsuccess = () => {
            if (!disposed && Array.isArray(req.result)) {
              for (const rec of req.result) {
                if (!rec || !isValidSlot(rec.slot) || touchedSlots.has(rec.slot)) continue;
                let rawBuffer = null;
                if (rec.buffer instanceof ArrayBuffer) {
                  rawBuffer = rec.buffer;
                } else if (ArrayBuffer.isView(rec.buffer)) {
                  rawBuffer = rec.buffer.buffer.slice(
                    rec.buffer.byteOffset,
                    rec.buffer.byteOffset + rec.buffer.byteLength
                  );
                }
                if (!rawBuffer || rawBuffer.byteLength === 0) continue;
                customClips.set(rec.slot, {
                  name: String(rec.name || rec.slot).slice(0, 64),
                  mime: String(rec.mime || 'audio/webm'),
                  dur: Math.max(0, safeNum(rec.dur, 0)),
                  rawBuffer,
                  audioBuffer: null,
                });
              }
            }
            resolve();
          };
          req.onerror = () => resolve();
        } else {
          resolve();
        }
      } catch (_) {
        resolve();
      }
    });
  }

  // ---------- Custom Clip Playback Helpers ----------

  function clearClipTimer() {
    if (activeClipTimer) {
      clearTimeout(activeClipTimer);
      activeClipTimer = null;
    }
  }

  function restoreMixAfterClip() {
    if (disposed || !ac) return;
    if (sfxBus) rampParam(sfxBus.gain, 1.0, 0.14);
    syncAmbience();
  }

  function stopActiveClip(restoreMix = true) {
    clipGen += 1;
    clearClipTimer();
    const prevSrc = activeClipSrc;
    const prevNodes = activeClipNodes;
    const prevCb = activeClipOnState;
    activeClipSrc = null;
    activeClipNodes = [];
    activeClipOnState = null;

    if (prevSrc) {
      try { prevSrc.onended = null; } catch (_) {}
      try { prevSrc.stop(); } catch (_) {}
    }
    for (const node of prevNodes) {
      try { node.disconnect(); } catch (_) {}
    }
    if (restoreMix) restoreMixAfterClip();
    if (typeof prevCb === 'function') {
      try { prevCb(false); } catch (_) {}
    }
  }

  function startDecodedClipBuffer(audioBuf, onState, expectedGen) {
    const ctx = getReadyCtx();
    if (!ctx || !voiceBus || disposed || muted || !voiceOn || voiceMode !== 'custom') return false;
    if (expectedGen !== clipGen) return false;

    try {
      const src = ctx.createBufferSource();
      src.buffer = audioBuf;

      const g = ctx.createGain();
      g.gain.value = reducedIntensity ? 0.72 : 1.0;

      src.connect(g);
      g.connect(voiceBus);

      activeClipSrc = src;
      activeClipNodes = [src, g];
      activeClipOnState = typeof onState === 'function' ? onState : null;

      // Gently duck SFX/ambience while a human voice clip plays.
      if (sfxBus) rampParam(sfxBus.gain, 0.72, 0.04);
      if (ambienceBus && ambienceOn && desiredAmbActive) {
        rampParam(ambienceBus.gain, 0.25, 0.06);
      }

      const finish = () => {
        if (expectedGen !== clipGen) return;
        clearClipTimer();
        const cb = activeClipOnState;
        const nodes = activeClipNodes;
        activeClipSrc = null;
        activeClipNodes = [];
        activeClipOnState = null;
        for (const n of nodes) {
          try { n.disconnect(); } catch (_) {}
        }
        restoreMixAfterClip();
        if (typeof cb === 'function') {
          try { cb(false); } catch (_) {}
        }
      };

      src.onended = finish;
      const durMs = Math.ceil(Math.max(0.1, safeNum(audioBuf.duration, 1)) * 1000);
      activeClipTimer = setTimeout(finish, durMs + 1200);

      if (activeClipOnState) {
        try { activeClipOnState(true); } catch (_) {}
      }
      src.start(0);
      return true;
    } catch (_) {
      stopActiveClip(true);
      return false;
    }
  }

  function playCustomClipEntry(slot, onState) {
    const entry = customClips.get(slot);
    if (!entry) return false;

    stopActiveClip(false);
    const myGen = clipGen;

    if (entry.audioBuffer) {
      return startDecodedClipBuffer(entry.audioBuffer, onState, myGen);
    }

    const ctx = getReadyCtx();
    if (!ctx || !entry.rawBuffer) {
      restoreMixAfterClip();
      return false;
    }
    const copy = entry.rawBuffer.slice(0);
    decodeAudioDataCompat(ctx, copy)
      .then((decoded) => {
        if (disposed || myGen !== clipGen || !voiceOn || voiceMode !== 'custom' || muted || customClips.get(slot) !== entry) {
          if (myGen === clipGen) restoreMixAfterClip();
          return;
        }
        if (!decoded || !Number.isFinite(decoded.duration) || decoded.duration <= 0) {
          restoreMixAfterClip();
          return;
        }
        entry.audioBuffer = decoded;
        entry.dur = Math.round(decoded.duration * 100) / 100;
        startDecodedClipBuffer(decoded, onState, myGen);
      })
      .catch(() => {
        if (myGen === clipGen) restoreMixAfterClip();
      });
    return true;
  }

  // ---------- DSP Cleanup for Recorded Mic Clips (removes DC, 90Hz boom, clicks) ----------

  function cleanAudioBufferInPlace(audioBuf) {
    if (!audioBuf || !audioBuf.numberOfChannels || !audioBuf.length) return audioBuf;
    const sr = audioBuf.sampleRate || 48000;
    const len = audioBuf.length;
    const fadeInSamples = Math.min(Math.floor(len * 0.25), Math.floor(sr * 0.06));
    const fadeOutSamples = Math.min(Math.floor(len * 0.25), Math.floor(sr * 0.08));
    // 1-pole high-pass (~90Hz) coefficient to kill desk/breath/click booms cleanly
    const rc = 1 / (2 * Math.PI * 90);
    const dt = 1 / sr;
    const alpha = rc / (rc + dt);

    let globalPeak = 0;
    for (let ch = 0; ch < audioBuf.numberOfChannels; ch++) {
      const data = audioBuf.getChannelData(ch);
      let mean = 0;
      for (let i = 0; i < len; i++) mean += data[i];
      mean /= len;

      let prevX = 0;
      let prevY = 0;
      for (let i = 0; i < len; i++) {
        const x = data[i] - mean;
        const y = alpha * (prevY + x - prevX);
        prevX = x;
        prevY = y;
        let sample = y;
        if (i < fadeInSamples) sample *= i / Math.max(1, fadeInSamples);
        else if (i >= len - fadeOutSamples) sample *= (len - 1 - i) / Math.max(1, fadeOutSamples);
        data[i] = sample;
        const abs = Math.abs(sample);
        if (abs > globalPeak) globalPeak = abs;
      }
    }

    if (globalPeak > 0.008) {
      const gain = Math.min(8.0, 0.85 / globalPeak);
      for (let ch = 0; ch < audioBuf.numberOfChannels; ch++) {
        const data = audioBuf.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          data[i] = clamp(data[i] * gain, -0.95, 0.95);
        }
      }
    }
    return audioBuf;
  }

  function encodeClipForRelay(slot) {
    if (disposed || !isValidSlot(slot)) return null;
    const entry = customClips.get(slot);
    if (!entry || !entry.rawBuffer || entry.rawBuffer.byteLength <= 0) return null;
    if (entry.rawBuffer.byteLength > MAX_RELAY_BYTES) return null;
    const mime = normalizeBaseMime(entry.mime);
    if (!ALLOWED_PACK_MIMES.has(mime)) return null;
    const data = arrayBufferToBase64(entry.rawBuffer);
    if (!data || data.length > MAX_RELAY_B64_LEN) return null;
    return {
      slot,
      mime,
      dur: Math.max(0, safeNum(entry.dur, 0)),
      data,
    };
  }

  function playRemoteVoiceClip(payload) {
    if (disposed || muted || !payload || typeof payload !== 'object') return false;
    const nowMs = Date.now();
    if (nowMs - lastRemoteVoiceAt < RELAY_PLAY_COOLDOWN_MS) return false;
    const slot = typeof payload.slot === 'string' ? payload.slot.toLowerCase().trim() : '';
    if (!isValidSlot(slot)) return false;
    const mime = normalizeBaseMime(payload.mime);
    if (!ALLOWED_PACK_MIMES.has(mime)) return false;
    const data = payload.data;
    if (typeof data !== 'string' || data.length === 0 || data.length > MAX_RELAY_B64_LEN) return false;
    const rawBuf = base64ToArrayBuffer(data);
    if (!rawBuf || rawBuf.byteLength === 0 || rawBuf.byteLength > MAX_RELAY_BYTES) return false;

    const ctx = getReadyCtx();
    if (!ctx || !sfxBus) return false;
    lastRemoteVoiceAt = nowMs;

    decodeAudioDataCompat(ctx, rawBuf.slice(0))
      .then((decoded) => {
        if (disposed || muted || !decoded || decoded.duration <= 0) return;
        cleanAudioBufferInPlace(decoded);
        const src = ctx.createBufferSource();
        src.buffer = decoded;
        const g = ctx.createGain();
        g.gain.value = reducedIntensity ? 0.65 : 0.90;
        src.connect(g);
        g.connect(sfxBus);
        src.onended = () => {
          try { src.disconnect(); } catch (_) {}
          try { g.disconnect(); } catch (_) {}
        };
        src.start(0);
      })
      .catch(() => {});
    return true;
  }

  // ---------- Custom Clip Import / Recording / Listing API ----------

  async function saveClipBuffer(slot, rawBuffer, name, mime, opts = {}) {
    if (disposed) return { ok: false, slot, dur: 0, error: 'Audio engine disposed' };
    if (!rawBuffer || rawBuffer.byteLength === 0) {
      return { ok: false, slot, dur: 0, error: 'Empty audio data' };
    }
    if (rawBuffer.byteLength > MAX_CLIP_BYTES) {
      return { ok: false, slot, dur: 0, error: 'Clip exceeds 2.5 MB limit' };
    }

    const ctx = ensureDecodeContext();
    if (!ctx) {
      return { ok: false, slot, dur: 0, error: 'Audio decoding unavailable in this browser' };
    }

    let decoded;
    try {
      decoded = await decodeAudioDataCompat(ctx, rawBuffer.slice(0));
    } catch (_) {
      return { ok: false, slot, dur: 0, error: 'Unsupported or corrupted audio clip' };
    }

    if (disposed) return { ok: false, slot, dur: 0, error: 'Audio engine disposed' };
    if (!decoded || !Number.isFinite(decoded.duration) || decoded.duration <= 0) {
      return { ok: false, slot, dur: 0, error: 'Decoded clip has zero duration' };
    }

    if (opts.applyDsp !== false) {
      cleanAudioBufferInPlace(decoded);
    }

    const dur = Math.round(decoded.duration * 100) / 100;
    const cleanName = String(name || slot).trim().slice(0, 64) || slot;
    const cleanMime = String(mime || 'audio/webm');

    if (lastClipSlot === slot && activeClipSrc) stopActiveClip(true);
    touchedSlots.add(slot);
    customClips.set(slot, {
      name: cleanName,
      mime: cleanMime,
      dur,
      rawBuffer,
      audioBuffer: ac ? decoded : null,
    });

    // Persist to IndexedDB best-effort (graceful in-memory fallback if blocked).
    await dbPutClip({
      slot,
      name: cleanName,
      mime: cleanMime,
      dur,
      buffer: rawBuffer,
      updatedAt: Date.now(),
    });

    return { ok: true, slot, name: cleanName, dur, error: null };
  }

  async function importCustomClip(slot, file) {
    if (disposed) return { ok: false, slot, dur: 0, error: 'Audio engine disposed' };
    if (!isValidSlot(slot)) return { ok: false, slot, dur: 0, error: 'Invalid voice clip slot' };
    if (!file) return { ok: false, slot, dur: 0, error: 'No file selected' };

    const mime = String(file.type || '').trim();
    const name = String(file.name || slot).trim();
    const validMime = /^audio\//i.test(mime);
    const validExt = (!mime || /^application\/octet-stream$/i.test(mime)) && AUDIO_EXT_RE.test(name);
    if (!validMime && !validExt) {
      return { ok: false, slot, dur: 0, error: 'Please select a valid audio file (.mp3, .wav, .ogg, .m4a, .webm)' };
    }

    const size = Number(file.size || 0);
    if (size <= 0) {
      return { ok: false, slot, dur: 0, error: 'Audio file is empty' };
    }
    if (size > MAX_CLIP_BYTES) {
      return { ok: false, slot, dur: 0, error: 'File too large (max 2.5 MB)' };
    }

    let rawBuffer;
    try {
      rawBuffer = await readBlobAsArrayBuffer(file);
    } catch (_) {
      return { ok: false, slot, dur: 0, error: 'Failed to read audio file' };
    }
    if (!(rawBuffer instanceof ArrayBuffer)) {
      return { ok: false, slot, dur: 0, error: 'Invalid audio buffer' };
    }

    return saveClipBuffer(slot, rawBuffer, name, mime || 'audio/mpeg');
  }

  function clearRecTimer() {
    if (activeRecAutoStop) {
      clearTimeout(activeRecAutoStop);
      activeRecAutoStop = null;
    }
    if (activeRecPreRoll) {
      clearTimeout(activeRecPreRoll);
      activeRecPreRoll = null;
    }
    if (activeRecLevelRaf && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(activeRecLevelRaf);
      activeRecLevelRaf = null;
    }
  }

  function restoreMixAfterRecording() {
    if (disposed || !ac) return;
    if (sfxBus) rampParam(sfxBus.gain, 1.0, 0.12);
    syncAmbience();
  }

  function disconnectMeterNodes() {
    try { activeRecMeterSrc?.disconnect(); } catch (_) {}
    try { activeRecAnalyser?.disconnect(); } catch (_) {}
    activeRecMeterSrc = null;
    activeRecAnalyser = null;
    activeRecMeterBuf = null;
    activeRecLevel = 0;
  }

  function getMicLevel() {
    if (activeRecAnalyser && activeRecMeterBuf) {
      try {
        activeRecAnalyser.getByteTimeDomainData(activeRecMeterBuf);
        let sumSq = 0;
        for (let i = 0; i < activeRecMeterBuf.length; i++) {
          const v = (activeRecMeterBuf[i] - 128) / 128;
          sumSq += v * v;
        }
        activeRecLevel = clamp(Math.sqrt(sumSq / activeRecMeterBuf.length) * 3.2, 0, 1);
      } catch (_) {}
    }
    return activeRecLevel;
  }

  function resetRecorderRefs() {
    clearRecTimer();
    disconnectMeterNodes();
    restoreMixAfterRecording();
    const stream = activeRecStream;
    activeRecorder = null;
    activeRecStream = null;
    activeRecSlot = null;
    activeRecChunks = [];
    activeRecMime = '';
    activeRecOnAutoStop = null;
    activeRecStopPromise = null;
    activeRecResolve = null;
    releaseStreamTracks(stream);
  }

  function forceAbortRecording() {
    recSessionId += 1;
    clearRecTimer();
    disconnectMeterNodes();
    restoreMixAfterRecording();
    const rec = activeRecorder;
    const stream = activeRecStream;
    const resolvePending = activeRecResolve;
    const slot = activeRecSlot;
    activeRecorder = null;
    activeRecStream = null;
    activeRecSlot = null;
    activeRecChunks = [];
    activeRecMime = '';
    activeRecOnAutoStop = null;
    activeRecStopPromise = null;
    activeRecResolve = null;

    if (rec) {
      try { rec.ondataavailable = null; } catch (_) {}
      try { rec.onstop = null; } catch (_) {}
      try { rec.onerror = null; } catch (_) {}
      try {
        if (rec.state !== 'inactive') rec.stop();
      } catch (_) {}
    }
    releaseStreamTracks(stream);
    if (typeof resolvePending === 'function') {
      resolvePending({ ok: false, slot, dur: 0, error: 'Recording cancelled' });
    }
  }

  function triggerStopRecording(wasAutoStop = false) {
    if (activeRecStopPromise) return activeRecStopPromise;
    const rec = activeRecorder;
    const slot = activeRecSlot;
    if (!rec) {
      // Cancel cleanly if still inside the 180ms pre-roll window.
      if (activeRecPreRoll || activeRecStream) {
        forceAbortRecording();
      }
      return Promise.resolve({ ok: false, slot: null, dur: 0, error: 'No active recording' });
    }

    clearRecTimer();
    activeRecStopPromise = new Promise((resolve) => {
      let settled = false;
      const done = (res) => {
        if (settled) return;
        settled = true;
        resolve(res);
      };
      activeRecResolve = done;
      rec.__ktoolsAutoStopped = wasAutoStop;

      try {
        if (rec.state === 'inactive') {
          const stream = activeRecStream;
          resetRecorderRefs();
          releaseStreamTracks(stream);
          done({ ok: false, slot, dur: 0, error: 'Recording already stopped' });
          return;
        }
        try {
          if (typeof rec.requestData === 'function') rec.requestData();
        } catch (_) {}
        rec.stop();
      } catch (_) {
        resetRecorderRefs();
        done({ ok: false, slot, dur: 0, error: 'Could not stop recording cleanly' });
      }
    });
    return activeRecStopPromise;
  }

  async function startRecordingClip(slot, onAutoStop = null, onLevel = null) {
    if (disposed) return { ok: false, slot, error: 'Audio engine disposed' };
    if (!isValidSlot(slot)) return { ok: false, slot, error: 'Invalid voice clip slot' };

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      return { ok: false, slot, error: 'Microphone recording is not supported in this browser' };
    }

    if (activeRecorder || activeRecStream) {
      forceAbortRecording();
    }

    const mySession = ++recSessionId;
    let stream = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 48000,
          channelCount: 1,
        },
      });
    } catch (_) {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (__) {
        return { ok: false, slot, error: 'Microphone permission denied or unavailable' };
      }
    }

    // Release mic immediately if cancelled or disposed while awaiting permission.
    if (disposed || mySession !== recSessionId) {
      releaseStreamTracks(stream);
      return { ok: false, slot, error: 'Recording cancelled' };
    }

    // Silence SFX & ambience so game audio/click thumps never bleed into frame 1.
    if (ac) {
      if (sfxBus) rampParam(sfxBus.gain, 0.0001, 0.02);
      if (ambienceBus) rampParam(ambienceBus.gain, 0.0001, 0.02);
    }

    // Optional live mic level meter via AnalyserNode.
    try {
      const mCtx = ensureDecodeContext();
      if (mCtx && typeof mCtx.createMediaStreamSource === 'function' && typeof mCtx.createAnalyser === 'function') {
        activeRecMeterSrc = mCtx.createMediaStreamSource(stream);
        activeRecAnalyser = mCtx.createAnalyser();
        activeRecAnalyser.fftSize = 256;
        activeRecMeterBuf = new Uint8Array(activeRecAnalyser.fftSize);
        activeRecMeterSrc.connect(activeRecAnalyser);
        if (typeof onLevel === 'function' && typeof requestAnimationFrame === 'function') {
          const tickLevel = () => {
            if (disposed || mySession !== recSessionId || !activeRecAnalyser) return;
            try { onLevel(getMicLevel()); } catch (_) {}
            activeRecLevelRaf = requestAnimationFrame(tickLevel);
          };
          activeRecLevelRaf = requestAnimationFrame(tickLevel);
        }
      }
    } catch (_) {}

    let recorder = null;
    const preferredMime = pickRecorderMime();
    try {
      const recOpts = preferredMime
        ? { mimeType: preferredMime, audioBitsPerSecond: 128000 }
        : { audioBitsPerSecond: 128000 };
      recorder = new MediaRecorder(stream, recOpts);
    } catch (_) {
      try {
        recorder = preferredMime
          ? new MediaRecorder(stream, { mimeType: preferredMime })
          : new MediaRecorder(stream);
      } catch (__) {
        try {
          recorder = new MediaRecorder(stream);
        } catch (___) {
          disconnectMeterNodes();
          restoreMixAfterRecording();
          releaseStreamTracks(stream);
          return { ok: false, slot, error: 'MediaRecorder could not be initialized' };
        }
      }
    }

    const recChunks = [];
    const recMime = recorder.mimeType || preferredMime || 'audio/webm';
    activeRecorder = recorder;
    activeRecStream = stream;
    activeRecSlot = slot;
    activeRecChunks = recChunks;
    activeRecMime = recMime;
    activeRecOnAutoStop = typeof onAutoStop === 'function' ? onAutoStop : null;
    activeRecStopPromise = null;
    activeRecResolve = null;

    recorder.ondataavailable = (ev) => {
      if (ev && ev.data && ev.data.size > 0) {
        recChunks.push(ev.data);
      }
    };

    recorder.onerror = () => {
      if (mySession !== recSessionId) {
        releaseStreamTracks(stream);
        return;
      }
      const autoCb = activeRecOnAutoStop;
      const resolvePending = activeRecResolve;
      resetRecorderRefs();
      const errRes = { ok: false, slot, dur: 0, error: 'Microphone recording error' };
      if (typeof resolvePending === 'function') resolvePending(errRes);
      else if (typeof autoCb === 'function') {
        try { autoCb(errRes); } catch (_) {}
      }
    };

    recorder.onstop = async () => {
      const wasAuto = Boolean(recorder.__ktoolsAutoStopped);
      const autoCb = activeRecOnAutoStop;
      const resolvePending = activeRecResolve;

      // Immediately release all microphone tracks before async decode.
      try {
        if (mySession === recSessionId) {
          activeRecStream = null;
          resetRecorderRefs();
        }
      } finally {
        releaseStreamTracks(stream);
      }

      if (disposed || mySession !== recSessionId) {
        const cancelRes = { ok: false, slot, dur: 0, error: 'Recording cancelled' };
        if (typeof resolvePending === 'function') resolvePending(cancelRes);
        return;
      }

      let res;
      if (recChunks.length === 0) {
        res = { ok: false, slot, dur: 0, error: 'Empty recording' };
      } else {
        try {
          const blob = new Blob(recChunks, { type: recMime });
          if (blob.size <= 0) {
            res = { ok: false, slot, dur: 0, error: 'Empty recording' };
          } else {
            const rawBuf = await readBlobAsArrayBuffer(blob);
            res = await saveClipBuffer(slot, rawBuf, `Mic (${slot})`, recMime, { applyDsp: true });
          }
        } catch (_) {
          res = { ok: false, slot, dur: 0, error: 'Failed to save recording' };
        }
      }

      if (wasAuto) res = { ...res, autoStopped: true };
      if (typeof resolvePending === 'function') resolvePending(res);
      if (wasAuto && typeof autoCb === 'function') {
        try { autoCb(res); } catch (_) {}
      }
    };

    // 180ms pre-roll avoids recording the UI click thump / game SFX tail on desktop mics.
    activeRecPreRoll = setTimeout(() => {
      activeRecPreRoll = null;
      if (disposed || mySession !== recSessionId || activeRecorder !== recorder) return;
      try {
        recorder.start(); // single-flush recording (no flaky timeslice chunks)
      } catch (_) {
        resetRecorderRefs();
        return;
      }
      activeRecAutoStop = setTimeout(() => {
        if (mySession === recSessionId && activeRecorder === recorder) {
          triggerStopRecording(true);
        }
      }, MAX_RECORD_MS);
    }, REC_PREROLL_MS);

    return { ok: true, slot, error: null };
  }

  function stopRecordingClip() {
    // Cancel any pending getUserMedia request if stop is called before stream resolves.
    if (!activeRecorder) {
      recSessionId += 1;
      if (activeRecStream) {
        releaseStreamTracks(activeRecStream);
        activeRecStream = null;
      }
      return Promise.resolve({ ok: false, slot: null, dur: 0, error: 'No active recording' });
    }
    return triggerStopRecording(false);
  }

  async function clearCustomClip(slot) {
    if (!isValidSlot(slot)) return { ok: false, slot };
    if (lastClipSlot === slot && activeClipSrc) stopActiveClip(true);
    touchedSlots.add(slot);
    customClips.delete(slot);
    if (lastClipSlot === slot) lastClipSlot = '';
    await dbDeleteClip(slot);
    return { ok: true, slot };
  }

  function listCustomClips() {
    const out = {};
    for (const slot of VOICE_CLIP_SLOTS) {
      const entry = customClips.get(slot);
      if (entry) {
        out[slot] = { hasClip: true, name: entry.name, dur: entry.dur };
      } else {
        out[slot] = { hasClip: false, name: '', dur: 0 };
      }
    }
    return out;
  }

  // ---------- Settings & State Controls ----------

  function setMuted(flag) {
    muted = Boolean(flag);
    if (muted) stopActiveClip(true);
    if (!ac) return;
    applyMasterCurve();
    syncAmbience();
  }

  function setVoiceOn(flag) {
    voiceOn = Boolean(flag);
    if (!voiceOn) {
      cancelSpeech();
    } else if (voiceMode === 'off') {
      voiceMode = 'browser';
    }
  }

  function setVoiceMode(mode) {
    const next = typeof mode === 'string' ? mode.toLowerCase().trim() : '';
    if (!VALID_VOICE_MODES.has(next)) return voiceMode;
    voiceMode = next;
    if (voiceMode === 'off') {
      voiceOn = false;
      cancelSpeech();
    } else if (voiceMode === 'browser') {
      voiceOn = true;
      stopActiveClip(true);
    } else {
      // 'custom': silence browser speech synthesis so robotic voice never interrupts.
      voiceOn = true;
      cancelSpeechOnly();
    }
    return voiceMode;
  }

  function getVoiceMode() {
    return voiceMode;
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

  function duckForSpeech(active) {
    if (disposed || !ac) return;
    if (active) {
      if (sfxBus) rampParam(sfxBus.gain, 0.58, 0.04);
      if (ambienceBus && ambienceOn && desiredAmbActive) {
        rampParam(ambienceBus.gain, 0.24, 0.06);
      }
    } else {
      if (sfxBus) rampParam(sfxBus.gain, 1.0, 0.14);
      syncAmbience();
    }
  }

  function notifySpeechEnd(cb) {
    clearSpeechTimer();
    activeUtterance = null;
    duckForSpeech(false);
    if (typeof cb === 'function') {
      try { cb(false); } catch (_) {}
    }
  }

  function cancelSpeechOnly() {
    const prevCb = activeOnState;
    activeOnState = null;
    clearSpeechTimer();
    activeUtterance = null;
    duckForSpeech(false);
    const synth = getSpeechSynth();
    if (synth) {
      try { synth.cancel(); } catch (_) {}
    }
    if (typeof prevCb === 'function') {
      try { prevCb(false); } catch (_) {}
    }
  }

  function cancelSpeech() {
    stopActiveClip(true);
    cancelSpeechOnly();
  }

  function speak(text, char = null, onState = null) {
    if (disposed || !text) return;
    const clean = sanitizeSpeechText(text);
    if (!clean) return;

    const cb = typeof onState === 'function' ? onState : null;
    const synth = getSpeechSynth();
    if (!voiceOn || voiceMode !== 'browser' || !synth) return;

    const nowMs = Date.now();
    // Skip duplicate back-to-back voice lines inside cooldown window.
    if (clean === lastSpokenText && nowMs - lastSpokenAt < 1400) {
      return;
    }
    // Avoid chopping active clear sentences off mid-word during rapid events.
    if (nowMs - lastSpokenAt < 450 && (synth.speaking || activeUtterance)) {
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
      // Keep pitch & rate tightly within crisp natural human speech bounds.
      u.pitch = clamp(safeNum(char?.pitch, 1.0), 0.95, 1.05);
      u.rate = clamp(safeNum(char?.rate, 0.98), 0.94, 1.04);
      u.volume = reducedIntensity ? 0.72 : 0.92;

      activeUtterance = u;
      activeOnState = cb;
      lastSpokenText = clean;
      lastSpokenAt = nowMs;

      let started = false;
      const emitStart = () => {
        if (!started && activeUtterance === u) {
          started = true;
          duckForSpeech(true);
          if (cb) {
            try { cb(true); } catch (_) {}
          }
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
      speechResetTimer = setTimeout(finish, clamp(clean.length * 105 + 1600, 2000, 6800));

      emitStart();
      synth.speak(u);
    } catch (_) {
      activeOnState = null;
      notifySpeechEnd(cb);
    }
  }

  function playVoiceSlot(slot, fallbackText = '', char = null, onState = null) {
    if (disposed || !voiceOn || voiceMode === 'off') return false;

    if (voiceMode === 'custom') {
      if (muted || !isValidSlot(slot) || !customClips.has(slot)) {
        // Silent fallback to SFX — never trigger robotic AI speech in 'custom' mode.
        return false;
      }
      const nowMs = Date.now();
      if (slot === lastClipSlot && nowMs - lastClipAt < 180) {
        return false;
      }
      lastClipSlot = slot;
      lastClipAt = nowMs;
      cancelSpeechOnly();
      return playCustomClipEntry(slot, onState);
    }

    if (voiceMode === 'browser' && fallbackText) {
      speak(fallbackText, char, onState);
      return true;
    }
    return false;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    forceAbortRecording();
    cancelSpeech();
    stopAmbienceNodes();

    const synth = getSpeechSynth();
    if (synth && voiceListenerAttached && typeof synth.removeEventListener === 'function') {
      try { synth.removeEventListener('voiceschanged', handleVoicesChanged); } catch (_) {}
    }
    voiceListenerAttached = false;

    try { sfxBus?.disconnect(); } catch (_) {}
    try { voiceBus?.disconnect(); } catch (_) {}
    try { ambienceBus?.disconnect(); } catch (_) {}
    try { masterFilter?.disconnect(); } catch (_) {}
    try { compressor?.disconnect(); } catch (_) {}
    try { masterGain?.disconnect(); } catch (_) {}

    if (ac) {
      try { ac.close().catch(() => {}); } catch (_) {}
    }
    if (idbHandle) {
      try { idbHandle.close(); } catch (_) {}
    }
    idbHandle = null;
    idbOpenPromise = null;
    customClips.clear();
    touchedSlots.clear();

    ac = null;
    sfxBus = voiceBus = ambienceBus = masterFilter = compressor = masterGain = null;
    whiteBuf = pinkBuf = crackleBuf = null;
    cachedVoice = null;
  }

  // Kick off non-blocking IndexedDB hydration on engine boot.
  hydrateClipsFromDb().catch(() => {});

  return {
    ensureAudio,
    setMuted,
    setVoiceOn,
    setVoiceMode,
    getVoiceMode,
    setAmbienceOn,
    setReducedIntensity,
    playBat,
    playFour,
    playSix,
    playWkt,
    playDot,
    playBounce,
    playNetClang,
    playWallThud,
    playTrialBell,
    playPower,
    playFinisher,
    playKalesh,
    playHorn,
    playToss,
    playFirework,
    playDhol,
    playCheer,
    playCrowdCheer,
    playCrowdGasp,
    playMemeSfx,
    playUiTick,
    updateAmbience,
    speak,
    playVoiceSlot,
    importCustomClip,
    startRecordingClip,
    stopRecordingClip,
    getMicLevel,
    clearCustomClip,
    listCustomClips,
    exportVoicePackJson,
    importVoicePackJson,
    encodeClipForRelay,
    playRemoteVoiceClip,
    cancelSpeech,
    dispose,
  };
}
