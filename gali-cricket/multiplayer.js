/**
 * Gali Cricket v2.0 — Lean, Zero-Backend Multiplayer Controller
 *
 * Supports:
 *  1. Local Pass-and-Play (2P same device, zero network).
 *  2. Online Room Code P2P (WebRTC via LAZY-LOADED PeerJS 1.5.4).
 *
 * LCP critical: PeerJS is NOT fetched on module import or controller init.
 * The CDN <script> is injected ONLY when hostRoom() or joinRoom(code) runs.
 */

export const PEERJS_CDN_URL = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
export const PEER_ID_PREFIX = 'ktoolshq-gc-v2-';

// 32 unambiguous uppercase alphanumeric characters (excludes 0, O, 1, I).
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_LEN = 4;
const ROOM_CODE_RE = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/;

export const ALLOWED_PACKET_TYPES = new Set([
  'hello',
  'config',
  'toss',
  'role',
  'delivery',
  'swing',
  'bowl',
  'catch',
  'power',
  'finisher',
  'kalesh_vote',
  'taunt',
  'state',
  'state_sync',
  'ack',
  'resync_req',
  'emote',
  'voice_clip',
  'rematch',
  'ping',
  'pong',
]);

const ALLOWED_VOICE_SLOTS = new Set(['intro', 'six', 'four', 'out', 'kalesh', 'finisher']);
const ALLOWED_VOICE_MIMES = new Set(['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/ogg']);
const MAX_VOICE_B64_LEN = 240000; // ~180 KB binary cap for P2P voice clip relay
const MAX_VOICE_PACKET_BYTES = 260 * 1024;
const VOICE_RELAY_COOLDOWN_MS = 2500;
const RELIABLE_RETRY_MS = 1200;
const RELIABLE_MAX_RETRIES = 3;

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const MAX_PACKET_BYTES = 8 * 1024;
const MAX_SANITIZE_DEPTH = 6;
const MAX_OBJECT_KEYS = 64;
const MAX_ARRAY_LEN = 128;
const MAX_STRING_LEN = 2048;
const MAX_PLAYER_NAME_LEN = 24;

const RATE_LIMIT_WINDOW_MS = 1000;
const OUTBOUND_MAX_PER_WINDOW = 30;
const INBOUND_MAX_PER_WINDOW = 60;

const CDN_LOAD_TIMEOUT_MS = 10000;
const HOST_OPEN_TIMEOUT_MS = 12000;
const JOIN_TIMEOUT_MS = 10000;
const HEARTBEAT_INTERVAL_MS = 4000;
const HEARTBEAT_STALL_MS = 8500;
const HEARTBEAT_TIMEOUT_MS = 12000;
const MAX_HOST_ID_RETRIES = 3;
const MAX_SIGNALING_RECONNECTS = 2;
const RECONNECT_DELAY_MS = 1500;

const DEFAULT_ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

const LOCAL_FALLBACK_HINT = 'Try 2P Local Pass-and-Play on the same device instead.';

const textEncoder = typeof TextEncoder === 'function' ? new TextEncoder() : null;

let peerJsLoadPromise = null;

function byteLengthUtf8(str) {
  if (textEncoder) return textEncoder.encode(str).byteLength;
  return unescape(encodeURIComponent(str)).length;
}

function sanitizeDisplayName(name) {
  if (typeof name !== 'string') return '';
  return name
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_PLAYER_NAME_LEN);
}

function isPlainObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function sanitizeValue(value, depth) {
  if (depth > MAX_SANITIZE_DEPTH) return undefined;
  if (value === null || typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value === 'string') return value.slice(0, MAX_STRING_LEN);

  if (Array.isArray(value)) {
    const out = [];
    const len = Math.min(value.length, MAX_ARRAY_LEN);
    for (let i = 0; i < len; i++) {
      const cleaned = sanitizeValue(value[i], depth + 1);
      out.push(cleaned === undefined ? null : cleaned);
    }
    return out;
  }

  if (isPlainObject(value)) {
    const out = {};
    const keys = Object.keys(value);
    let kept = 0;
    for (let i = 0; i < keys.length && kept < MAX_OBJECT_KEYS; i++) {
      const key = keys[i];
      if (DANGEROUS_KEYS.has(key)) continue;
      if (!Object.prototype.hasOwnProperty.call(value, key)) continue;
      const cleaned = sanitizeValue(value[key], depth + 1);
      if (cleaned !== undefined) {
        Object.defineProperty(out, key, {
          value: cleaned,
          enumerable: true,
          writable: true,
          configurable: true,
        });
        kept++;
      }
    }
    return out;
  }

  return undefined;
}

function normalizeVoiceMime(mime) {
  const base = String(mime || '').toLowerCase().split(';')[0].trim();
  if (base === 'audio/mp3' || base === 'audio/x-mpeg') return 'audio/mpeg';
  if (base === 'audio/wave' || base === 'audio/x-wav') return 'audio/wav';
  if (base === 'audio/oga') return 'audio/ogg';
  if (base === 'audio/m4a' || base === 'audio/x-m4a') return 'audio/mp4';
  return base;
}

function validateVoiceClipPayload(rawPayload) {
  if (!isPlainObject(rawPayload)) return null;
  const slot = typeof rawPayload.slot === 'string' ? rawPayload.slot.trim().toLowerCase() : '';
  if (!ALLOWED_VOICE_SLOTS.has(slot)) return null;
  const mime = normalizeVoiceMime(rawPayload.mime);
  if (!ALLOWED_VOICE_MIMES.has(mime)) return null;
  const data = rawPayload.data;
  if (typeof data !== 'string' || data.length === 0 || data.length > MAX_VOICE_B64_LEN) return null;
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return null;
  const dur = typeof rawPayload.dur === 'number' && Number.isFinite(rawPayload.dur)
    ? Math.max(0, Math.min(8, rawPayload.dur))
    : 0;
  return { slot, mime, dur, data };
}

function validateIncomingPacket(raw) {
  if (!isPlainObject(raw)) return null;
  if (!Object.prototype.hasOwnProperty.call(raw, 'type')) return null;

  const type = raw.type;
  if (typeof type !== 'string' || !ALLOWED_PACKET_TYPES.has(type)) return null;

  const maxBytes = type === 'voice_clip' ? MAX_VOICE_PACKET_BYTES : MAX_PACKET_BYTES;
  let serialized;
  try {
    serialized = JSON.stringify(raw);
  } catch {
    return null;
  }
  if (typeof serialized !== 'string' || byteLengthUtf8(serialized) > maxBytes) {
    return null;
  }

  let cleanedPayload;
  if (type === 'voice_clip') {
    cleanedPayload = validateVoiceClipPayload(raw.payload);
    if (!cleanedPayload) return null;
  } else {
    const hasPayload = Object.prototype.hasOwnProperty.call(raw, 'payload');
    cleanedPayload = hasPayload ? sanitizeValue(raw.payload, 0) : {};
  }
  const ts = typeof raw.ts === 'number' && Number.isFinite(raw.ts) ? raw.ts : Date.now();
  const seq = typeof raw.seq === 'number' && Number.isFinite(raw.seq) && raw.seq >= 0 ? Math.floor(raw.seq) : null;

  return {
    type,
    payload: cleanedPayload === undefined ? {} : cleanedPayload,
    ts,
    ...(seq !== null ? { seq } : {}),
  };
}

function generateRoomCode() {
  const len = ROOM_CODE_ALPHABET.length; // 32 (power of two -> no modulo bias)
  if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(ROOM_CODE_LEN);
    globalThis.crypto.getRandomValues(bytes);
    let code = '';
    for (let i = 0; i < ROOM_CODE_LEN; i++) {
      code += ROOM_CODE_ALPHABET[bytes[i] & (len - 1)];
    }
    return code;
  }
  let code = '';
  for (let i = 0; i < ROOM_CODE_LEN; i++) {
    code += ROOM_CODE_ALPHABET[Math.floor(Math.random() * len)];
  }
  return code;
}

function normalizeRoomCode(code) {
  return String(code ?? '').trim().toUpperCase();
}

function buildInviteUrl(roomCode) {
  try {
    if (globalThis.location && typeof globalThis.location.href === 'string') {
      const url = new URL(globalThis.location.href);
      url.searchParams.set('room', roomCode);
      url.hash = '';
      return url.toString();
    }
  } catch {
    // Fallback to relative query below.
  }
  return `?room=${encodeURIComponent(roomCode)}`;
}

function hasWebRTCSupport() {
  return Boolean(
    typeof globalThis.RTCPeerConnection === 'function' ||
    typeof globalThis.webkitRTCPeerConnection === 'function'
  );
}

function loadPeerJS() {
  if (typeof globalThis.Peer === 'function') {
    return Promise.resolve(globalThis.Peer);
  }
  if (peerJsLoadPromise) return peerJsLoadPromise;

  if (typeof document === 'undefined' || !document.head) {
    return Promise.reject(
      new Error(`Online rooms require a browser environment. ${LOCAL_FALLBACK_HINT}`)
    );
  }

  peerJsLoadPromise = new Promise((resolve, reject) => {
    let settled = false;
    let timer = null;
    let scriptEl = null;

    const cleanupListeners = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (scriptEl) {
        scriptEl.removeEventListener('load', onLoad);
        scriptEl.removeEventListener('error', onError);
      }
    };

    const fail = (message, removeScript) => {
      if (settled) return;
      settled = true;
      cleanupListeners();
      if (removeScript && scriptEl && scriptEl.parentNode) {
        scriptEl.parentNode.removeChild(scriptEl);
      }
      peerJsLoadPromise = null;
      reject(new Error(`${message} ${LOCAL_FALLBACK_HINT}`));
    };

    const onLoad = () => {
      if (settled) return;
      if (typeof globalThis.Peer === 'function') {
        settled = true;
        cleanupListeners();
        resolve(globalThis.Peer);
      } else {
        fail('Multiplayer library loaded without PeerJS support.', true);
      }
    };

    const onError = () => {
      fail('Could not load PeerJS from CDN (offline or blocked).', true);
    };

    timer = setTimeout(() => {
      fail('Timed out loading PeerJS from CDN.', true);
    }, CDN_LOAD_TIMEOUT_MS);

    const existing = document.querySelector(`script[src="${PEERJS_CDN_URL}"]`);
    if (existing) {
      scriptEl = existing;
      if (typeof globalThis.Peer === 'function') {
        onLoad();
        return;
      }
      scriptEl.addEventListener('load', onLoad);
      scriptEl.addEventListener('error', onError);
      return;
    }

    scriptEl = document.createElement('script');
    scriptEl.src = PEERJS_CDN_URL;
    scriptEl.async = true;
    scriptEl.crossOrigin = 'anonymous';
    scriptEl.addEventListener('load', onLoad);
    scriptEl.addEventListener('error', onError);
    document.head.appendChild(scriptEl);
  });

  return peerJsLoadPromise;
}

function mapPeerError(err, roomCode) {
  const type = typeof err?.type === 'string' ? err.type : '';
  const codeLabel = roomCode ? `Room ${roomCode}` : 'That room';
  switch (type) {
    case 'peer-unavailable':
      return `${codeLabel} does not exist or the host left. Check the 4-char code. ${LOCAL_FALLBACK_HINT}`;
    case 'browser-incompatible':
      return `WebRTC is not supported in this browser. ${LOCAL_FALLBACK_HINT}`;
    case 'webrtc':
      return `WebRTC connection blocked by firewall or NAT. ${LOCAL_FALLBACK_HINT}`;
    case 'network':
    case 'server-error':
    case 'socket-error':
    case 'socket-closed':
      return `Could not reach the signaling server (network or firewall block). ${LOCAL_FALLBACK_HINT}`;
    case 'unavailable-id':
      return `Room code ${roomCode || ''} is already in use. Please try hosting again.`;
    case 'ssl-unavailable':
      return `Secure WebRTC signaling is unavailable on this connection. ${LOCAL_FALLBACK_HINT}`;
    default: {
      const detail = type ? ` (${type})` : '';
      return `Online room connection failed${detail}. ${LOCAL_FALLBACK_HINT}`;
    }
  }
}

function allowRateWindow(timestamps, maxPerWindow, now) {
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  while (timestamps.length > 0 && timestamps[0] <= cutoff) {
    timestamps.shift();
  }
  if (timestamps.length >= maxPerWindow) return false;
  timestamps.push(now);
  return true;
}

function safeCall(fn, arg) {
  if (typeof fn !== 'function') return;
  try {
    fn(arg);
  } catch {
    // Prevent callback errors from breaking multiplayer teardown/heartbeat.
  }
}

function buildPeerConfig(opts) {
  const iceServers = Array.isArray(opts?.iceServers) && opts.iceServers.length > 0
    ? opts.iceServers
    : DEFAULT_ICE_SERVERS;
  return {
    debug: 0,
    config: { iceServers },
  };
}

export function createMultiplayerController(callbacks = {}) {
  const cbs = callbacks && typeof callbacks === 'object' ? callbacks : {};

  let state = {
    mode: 'solo',
    role: 'none',
    roomCode: null,
    connected: false,
    peerName: '',
  };

  let peer = null;
  let conn = null;
  let localName = '';
  let sessionId = 0;
  let disposed = false;

  let heartbeatTimer = null;
  let openTimer = null;
  let connectTimer = null;
  let reconnectTimer = null;
  let signalingReconnects = 0;
  let cleanupPcListener = null;
  let lastInboundAt = 0;
  let disconnectNotified = false;
  let stallWarned = false;
  let outboundSeq = 0;
  let lastRecvSeq = 0;
  let lastInboundVoiceAt = 0;
  let lastOutboundVoiceAt = 0;
  const pendingReliable = new Map(); // seq -> { timer, retries, packet }

  const outboundTimestamps = [];
  const inboundTimestamps = [];

  function getState() {
    return {
      mode: state.mode,
      role: state.role,
      roomCode: state.roomCode,
      connected: state.connected,
      peerName: state.peerName,
    };
  }

  function emitStatus(phase, message, extra = null) {
    if (disposed) return;
    const info = {
      ...getState(),
      phase,
      status: phase,
      message,
    };
    if (extra && isPlainObject(extra)) {
      const cleaned = sanitizeValue(extra, 0);
      if (cleaned) Object.assign(info, cleaned);
    }
    safeCall(cbs.onStatus, info);
  }

  function emitError(message) {
    if (disposed) return;
    safeCall(cbs.onError, String(message));
  }

  function emitConnectionIssue(issue) {
    if (disposed) return;
    safeCall(cbs.onConnectionIssue, {
      ...getState(),
      ...issue,
    });
  }

  function clearPendingReliable() {
    for (const entry of pendingReliable.values()) {
      if (entry && entry.timer) clearTimeout(entry.timer);
    }
    pendingReliable.clear();
  }

  function clearTimers() {
    clearPendingReliable();
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    if (openTimer) {
      clearTimeout(openTimer);
      openTimer = null;
    }
    if (connectTimer) {
      clearTimeout(connectTimer);
      connectTimer = null;
    }
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  }

  function resetState() {
    state = {
      mode: 'solo',
      role: 'none',
      roomCode: null,
      connected: false,
      peerName: '',
    };
    outboundTimestamps.length = 0;
    inboundTimestamps.length = 0;
    signalingReconnects = 0;
    lastInboundAt = 0;
    disconnectNotified = false;
    stallWarned = false;
    outboundSeq = 0;
    lastRecvSeq = 0;
    lastInboundVoiceAt = 0;
    lastOutboundVoiceAt = 0;
  }

  function teardownPeerAndConn() {
    clearTimers();

    if (typeof cleanupPcListener === 'function') {
      try { cleanupPcListener(); } catch { /* noop */ }
      cleanupPcListener = null;
    }

    const oldConn = conn;
    conn = null;
    if (oldConn) {
      try {
        if (typeof oldConn.removeAllListeners === 'function') oldConn.removeAllListeners();
      } catch { /* noop */ }
      try {
        oldConn.close();
      } catch { /* noop */ }
    }

    const oldPeer = peer;
    peer = null;
    if (oldPeer) {
      try {
        if (typeof oldPeer.removeAllListeners === 'function') oldPeer.removeAllListeners();
      } catch { /* noop */ }
      try {
        oldPeer.destroy();
      } catch { /* noop */ }
    }
  }

  function sendInternal(type, payload, seq = null) {
    if (!conn || !conn.open || state.mode !== 'online' || !state.connected) return false;
    if (!ALLOWED_PACKET_TYPES.has(type)) return false;

    const maxBytes = type === 'voice_clip' ? MAX_VOICE_PACKET_BYTES : MAX_PACKET_BYTES;
    let cleanPayload;
    if (type === 'voice_clip') {
      cleanPayload = validateVoiceClipPayload(payload);
      if (!cleanPayload) return false;
    } else {
      let rawSerialized;
      try {
        rawSerialized = JSON.stringify({ type, payload: payload === undefined ? {} : payload, ts: Date.now() });
      } catch {
        return false;
      }
      if (typeof rawSerialized !== 'string' || byteLengthUtf8(rawSerialized) > maxBytes) {
        return false;
      }
      cleanPayload = payload === undefined ? {} : sanitizeValue(payload, 0);
      if (cleanPayload === undefined) return false;
    }

    const packet = {
      type,
      payload: cleanPayload,
      ts: Date.now(),
      ...(seq !== null ? { seq } : {}),
    };

    let serialized;
    try {
      serialized = JSON.stringify(packet);
    } catch {
      return false;
    }
    if (typeof serialized !== 'string' || byteLengthUtf8(serialized) > maxBytes) {
      return false;
    }

    try {
      conn.send(packet);
      return true;
    } catch {
      return false;
    }
  }

  function send(type, payload = {}) {
    if (disposed || state.mode !== 'online' || !state.connected || !conn || !conn.open) {
      return false;
    }
    if (typeof type !== 'string' || !ALLOWED_PACKET_TYPES.has(type)) {
      return false;
    }
    if (type === 'voice_clip') {
      const now = Date.now();
      if (now - lastOutboundVoiceAt < VOICE_RELAY_COOLDOWN_MS) return false;
      const ok = sendInternal('voice_clip', payload);
      if (ok) lastOutboundVoiceAt = now;
      return ok;
    }
    if (!allowRateWindow(outboundTimestamps, OUTBOUND_MAX_PER_WINDOW, Date.now())) {
      return false;
    }
    return sendInternal(type, payload);
  }

  function sendReliable(type, payload = {}) {
    if (disposed || state.mode !== 'online' || !state.connected || !conn || !conn.open) {
      return false;
    }
    if (typeof type !== 'string' || !ALLOWED_PACKET_TYPES.has(type) || type === 'ack' || type === 'voice_clip') {
      return false;
    }
    if (!allowRateWindow(outboundTimestamps, OUTBOUND_MAX_PER_WINDOW, Date.now())) {
      return false;
    }
    const seq = ++outboundSeq;
    const sent = sendInternal(type, payload, seq);
    if (!sent) return false;

    const activeSession = sessionId;
    const entry = { retries: 0, timer: null, type, payload, seq };
    const scheduleRetry = () => {
      entry.timer = setTimeout(() => {
        if (disposed || activeSession !== sessionId || !pendingReliable.has(seq)) return;
        if (entry.retries >= RELIABLE_MAX_RETRIES) {
          pendingReliable.delete(seq);
          emitConnectionIssue({
            kind: 'ack_timeout',
            type,
            seq,
            message: 'Opponent connection stalled — try Resync or switch to Local.',
          });
          return;
        }
        entry.retries++;
        sendInternal(entry.type, entry.payload, entry.seq);
        scheduleRetry();
      }, RELIABLE_RETRY_MS);
    };
    pendingReliable.set(seq, entry);
    scheduleRetry();
    return seq;
  }

  function requestResync() {
    return send('resync_req', { lastRecvSeq, t: Date.now() });
  }

  function handleRemoteDisconnect(activeSession, reason) {
    if (disposed || activeSession !== sessionId || disconnectNotified) return;
    disconnectNotified = true;
    const lastRoom = state.roomCode;
    teardownPeerAndConn();
    resetState();
    emitStatus('disconnected', reason || 'Opponent disconnected.', lastRoom ? { roomCode: lastRoom } : null);
    safeCall(cbs.onPeerLeft);
  }

  function startHeartbeat(activeSession) {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    lastInboundAt = Date.now();
    stallWarned = false;
    heartbeatTimer = setInterval(() => {
      if (disposed || activeSession !== sessionId || !state.connected || !conn || !conn.open) {
        return;
      }
      const idleMs = Date.now() - lastInboundAt;
      if (idleMs > HEARTBEAT_TIMEOUT_MS) {
        emitConnectionIssue({
          kind: 'timeout',
          message: 'Connection timed out (opponent stopped responding).',
        });
        handleRemoteDisconnect(activeSession, 'Connection timed out (opponent stopped responding).');
        return;
      }
      if (idleMs > HEARTBEAT_STALL_MS && !stallWarned) {
        stallWarned = true;
        emitConnectionIssue({
          kind: 'stalled',
          idleMs,
          message: 'Connection lagging — you can Resync or switch to Local.',
        });
      }
      sendInternal('ping', { t: Date.now() });
    }, HEARTBEAT_INTERVAL_MS);
  }

  function bindDataConnection(dc, activeSession) {
    conn = dc;
    disconnectNotified = false;

    const markConnected = () => {
      if (disposed || activeSession !== sessionId || conn !== dc) return;
      if (connectTimer) {
        clearTimeout(connectTimer);
        connectTimer = null;
      }
      state.connected = true;
      inboundTimestamps.length = 0;
      outboundTimestamps.length = 0;
      startHeartbeat(activeSession);
      if (localName) {
        sendInternal('hello', { name: localName, role: state.role });
      }
      emitStatus('connected', `Connected in room ${state.roomCode}.`);
    };

    if (dc.open) {
      markConnected();
    } else {
      dc.on('open', markConnected);
    }

    dc.on('data', (raw) => {
      if (disposed || activeSession !== sessionId || conn !== dc) return;
      const now = Date.now();
      if (!allowRateWindow(inboundTimestamps, INBOUND_MAX_PER_WINDOW, now)) return;

      const msg = validateIncomingPacket(raw);
      if (!msg) return;

      lastInboundAt = now;
      stallWarned = false;

      if (msg.type === 'voice_clip') {
        if (now - lastInboundVoiceAt < VOICE_RELAY_COOLDOWN_MS) return;
        lastInboundVoiceAt = now;
      }

      if (msg.type === 'ack') {
        const ackSeq = typeof msg.payload?.seq === 'number' && Number.isFinite(msg.payload.seq)
          ? Math.floor(msg.payload.seq)
          : null;
        if (ackSeq !== null && pendingReliable.has(ackSeq)) {
          const entry = pendingReliable.get(ackSeq);
          if (entry && entry.timer) clearTimeout(entry.timer);
          pendingReliable.delete(ackSeq);
        }
        return;
      }

      if (typeof msg.seq === 'number' && Number.isFinite(msg.seq) && msg.seq > 0) {
        sendInternal('ack', { seq: msg.seq });
        if (msg.seq <= lastRecvSeq) {
          // Duplicate reliable retransmit — already processed cleanly.
          return;
        }
        lastRecvSeq = msg.seq;
      }

      if (msg.type === 'ping') {
        const echoT = typeof msg.payload?.t === 'number' && Number.isFinite(msg.payload.t)
          ? msg.payload.t
          : now;
        sendInternal('pong', { t: echoT });
      } else if (msg.type === 'hello' && isPlainObject(msg.payload)) {
        const incomingName = sanitizeDisplayName(msg.payload.name);
        if (incomingName && incomingName !== state.peerName) {
          state.peerName = incomingName;
          emitStatus('peer_ready', `${incomingName} joined room ${state.roomCode}.`);
        }
      }

      safeCall(cbs.onPacket, msg);
    });

    dc.on('close', () => {
      if (disposed || activeSession !== sessionId || conn !== dc) return;
      if (state.connected) {
        handleRemoteDisconnect(activeSession, 'Opponent left the room.');
      }
    });

    dc.on('error', () => {
      if (disposed || activeSession !== sessionId || conn !== dc) return;
      if (state.connected) {
        handleRemoteDisconnect(activeSession, 'Data channel error — opponent disconnected.');
      }
    });

    // Detect fatal ICE/WebRTC state transitions (e.g., corporate firewall/NAT drop).
    if (typeof cleanupPcListener === 'function') {
      try { cleanupPcListener(); } catch { /* noop */ }
      cleanupPcListener = null;
    }
    try {
      const pc = dc.peerConnection;
      if (pc && typeof pc.addEventListener === 'function') {
        const onConnState = () => {
          if (disposed || activeSession !== sessionId || conn !== dc) return;
          if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
            if (state.connected) {
              handleRemoteDisconnect(
                activeSession,
                `WebRTC connection lost (NAT/firewall). ${LOCAL_FALLBACK_HINT}`
              );
            }
          }
        };
        pc.addEventListener('connectionstatechange', onConnState);
        cleanupPcListener = () => {
          if (typeof pc.removeEventListener === 'function') {
            pc.removeEventListener('connectionstatechange', onConnState);
          }
        };
      }
    } catch {
      // Optional listener; close/heartbeat handle disconnects otherwise.
    }
  }

  function leave() {
    sessionId++;
    teardownPeerAndConn();
    resetState();
    emitStatus('solo', 'Left multiplayer session.');
  }

  function setLocalMode(enabled) {
    if (disposed) return getState();
    sessionId++;
    teardownPeerAndConn();
    resetState();

    if (enabled) {
      state.mode = 'local';
      state.role = 'none';
      state.roomCode = null;
      state.connected = false;
      state.peerName = 'P2 (Local)';
      emitStatus('local', '2P Local Pass-and-Play ready.');
    } else {
      emitStatus('solo', 'Solo vs CPU mode.');
    }
    return getState();
  }

  async function hostRoom(opts = {}) {
    if (disposed) {
      throw new Error('Multiplayer controller has been disposed.');
    }

    const activeSession = ++sessionId;
    teardownPeerAndConn();
    resetState();
    localName = sanitizeDisplayName(opts?.name ?? opts?.playerName ?? opts?.localName ?? '');

    if (!hasWebRTCSupport()) {
      const msg = `WebRTC is unavailable in this browser. ${LOCAL_FALLBACK_HINT}`;
      emitError(msg);
      emitStatus('error', msg);
      throw new Error(msg);
    }

    emitStatus('loading', 'Loading online multiplayer module…');

    let PeerCtor;
    try {
      PeerCtor = await loadPeerJS();
    } catch (err) {
      if (disposed || activeSession !== sessionId) {
        throw err;
      }
      const msg = err?.message || `Failed to load PeerJS. ${LOCAL_FALLBACK_HINT}`;
      emitError(msg);
      emitStatus('error', msg);
      throw new Error(msg);
    }

    if (disposed || activeSession !== sessionId) {
      throw new Error('Hosting cancelled.');
    }

    const peerConfig = buildPeerConfig(opts);

    const openHostPeer = (attempt) => new Promise((resolve, reject) => {
      if (disposed || activeSession !== sessionId) {
        reject(new Error('Hosting cancelled.'));
        return;
      }

      const roomCode = generateRoomCode();
      const inviteUrl = buildInviteUrl(roomCode);
      const peerId = PEER_ID_PREFIX + roomCode;

      state.mode = 'online';
      state.role = 'host';
      state.roomCode = roomCode;
      state.connected = false;
      state.peerName = '';

      let hostPeer;
      let opened = false;
      let settled = false;

      const clearOpenTimer = () => {
        if (openTimer) {
          clearTimeout(openTimer);
          openTimer = null;
        }
      };

      const failAttempt = (errMsg, canRetry) => {
        if (settled) return;
        settled = true;
        clearOpenTimer();
        try {
          if (hostPeer) hostPeer.destroy();
        } catch { /* noop */ }
        if (peer === hostPeer) peer = null;

        if (canRetry && attempt < MAX_HOST_ID_RETRIES && !disposed && activeSession === sessionId) {
          openHostPeer(attempt + 1).then(resolve, reject);
          return;
        }
        if (disposed || activeSession !== sessionId) {
          reject(new Error('Hosting cancelled.'));
          return;
        }
        resetState();
        emitError(errMsg);
        emitStatus('error', errMsg);
        reject(new Error(errMsg));
      };

      try {
        hostPeer = new PeerCtor(peerId, peerConfig);
      } catch (err) {
        failAttempt(mapPeerError(err, roomCode), false);
        return;
      }

      peer = hostPeer;

      openTimer = setTimeout(() => {
        failAttempt(
          `Timed out opening room ${roomCode} (signaling server or firewall). ${LOCAL_FALLBACK_HINT}`,
          false
        );
      }, HOST_OPEN_TIMEOUT_MS);

      hostPeer.on('open', () => {
        if (disposed || activeSession !== sessionId || peer !== hostPeer) {
          try { hostPeer.destroy(); } catch { /* noop */ }
          if (!settled) {
            settled = true;
            clearOpenTimer();
            reject(new Error('Hosting cancelled.'));
          }
          return;
        }
        opened = true;
        settled = true;
        clearOpenTimer();
        emitStatus('hosting', `Room ${roomCode} ready — share code or invite link.`, { inviteUrl });
        resolve({ roomCode, inviteUrl });
      });

      hostPeer.on('connection', (incoming) => {
        if (disposed || activeSession !== sessionId || peer !== hostPeer) {
          try { incoming.close(); } catch { /* noop */ }
          return;
        }
        // Enforce single active guest per room.
        if (conn) {
          try { incoming.close(); } catch { /* noop */ }
          return;
        }
        bindDataConnection(incoming, activeSession);
      });

      hostPeer.on('error', (err) => {
        if (disposed || activeSession !== sessionId || peer !== hostPeer) return;
        const msg = mapPeerError(err, roomCode);
        if (!opened) {
          failAttempt(msg, err?.type === 'unavailable-id');
          return;
        }
        if (
          err?.type === 'peer-unavailable' ||
          err?.type === 'webrtc' ||
          err?.type === 'network' ||
          err?.type === 'server-error' ||
          err?.type === 'socket-error' ||
          err?.type === 'socket-closed'
        ) {
          emitError(msg);
          if (state.connected) {
            handleRemoteDisconnect(activeSession, msg);
          } else {
            emitStatus('error', msg);
          }
        }
      });

      hostPeer.on('disconnected', () => {
        if (disposed || activeSession !== sessionId || peer !== hostPeer) return;
        if (!state.connected) {
          emitStatus('reconnecting', 'Signaling connection dropped…');
          if (signalingReconnects < MAX_SIGNALING_RECONNECTS && typeof hostPeer.reconnect === 'function') {
            signalingReconnects++;
            if (reconnectTimer) clearTimeout(reconnectTimer);
            reconnectTimer = setTimeout(() => {
              reconnectTimer = null;
              if (disposed || activeSession !== sessionId || peer !== hostPeer) return;
              if (!hostPeer.destroyed && hostPeer.disconnected) {
                try { hostPeer.reconnect(); } catch { /* noop */ }
              }
            }, RECONNECT_DELAY_MS);
          }
        }
      });
    });

    return openHostPeer(0);
  }

  async function joinRoom(code, opts = {}) {
    if (disposed) {
      throw new Error('Multiplayer controller has been disposed.');
    }

    const normalizedCode = normalizeRoomCode(code);
    if (!ROOM_CODE_RE.test(normalizedCode)) {
      const msg = 'Invalid room code. Enter 4 characters (A–Z, 2–9; no 0, O, 1, or I).';
      emitError(msg);
      emitStatus('error', msg);
      throw new Error(msg);
    }

    const activeSession = ++sessionId;
    teardownPeerAndConn();
    resetState();
    localName = sanitizeDisplayName(opts?.name ?? opts?.playerName ?? opts?.localName ?? '');

    if (!hasWebRTCSupport()) {
      const msg = `WebRTC is unavailable in this browser. ${LOCAL_FALLBACK_HINT}`;
      emitError(msg);
      emitStatus('error', msg);
      throw new Error(msg);
    }

    emitStatus('loading', 'Loading online multiplayer module…');

    let PeerCtor;
    try {
      PeerCtor = await loadPeerJS();
    } catch (err) {
      if (disposed || activeSession !== sessionId) {
        throw err;
      }
      const msg = err?.message || `Failed to load PeerJS. ${LOCAL_FALLBACK_HINT}`;
      emitError(msg);
      emitStatus('error', msg);
      throw new Error(msg);
    }

    if (disposed || activeSession !== sessionId) {
      throw new Error('Joining cancelled.');
    }

    const inviteUrl = buildInviteUrl(normalizedCode);
    const peerConfig = buildPeerConfig(opts);

    state.mode = 'online';
    state.role = 'guest';
    state.roomCode = normalizedCode;
    state.connected = false;
    state.peerName = '';

    emitStatus('connecting', `Connecting to room ${normalizedCode}…`);

    return new Promise((resolve, reject) => {
      let guestPeer;
      let dc = null;
      let settled = false;

      const failJoin = (msg) => {
        if (settled) return;
        settled = true;
        if (disposed || activeSession !== sessionId) {
          reject(new Error('Joining cancelled.'));
          return;
        }
        teardownPeerAndConn();
        resetState();
        emitError(msg);
        emitStatus('error', msg);
        reject(new Error(msg));
      };

      connectTimer = setTimeout(() => {
        failJoin(
          `Connection to room ${normalizedCode} timed out (host offline, firewall, or NAT block). ${LOCAL_FALLBACK_HINT}`
        );
      }, JOIN_TIMEOUT_MS);

      try {
        guestPeer = new PeerCtor(peerConfig);
      } catch (err) {
        failJoin(mapPeerError(err, normalizedCode));
        return;
      }

      peer = guestPeer;

      guestPeer.on('open', () => {
        if (disposed || activeSession !== sessionId || peer !== guestPeer) {
          try { guestPeer.destroy(); } catch { /* noop */ }
          if (!settled) {
            settled = true;
            reject(new Error('Joining cancelled.'));
          }
          return;
        }

        try {
          dc = guestPeer.connect(PEER_ID_PREFIX + normalizedCode, {
            reliable: true,
            serialization: 'json',
          });
        } catch (err) {
          failJoin(mapPeerError(err, normalizedCode));
          return;
        }

        if (!dc) {
          failJoin(`Could not open connection to room ${normalizedCode}. ${LOCAL_FALLBACK_HINT}`);
          return;
        }

        bindDataConnection(dc, activeSession);

        const onDcOpen = () => {
          if (settled || disposed || activeSession !== sessionId || conn !== dc) return;
          settled = true;
          resolve({ roomCode: normalizedCode, inviteUrl });
        };

        if (dc.open) {
          onDcOpen();
        } else {
          dc.on('open', onDcOpen);
        }

        dc.on('error', () => {
          if (!settled) {
            failJoin(
              `WebRTC data channel failed for room ${normalizedCode} (firewall/NAT). ${LOCAL_FALLBACK_HINT}`
            );
          }
        });

        dc.on('close', () => {
          if (!settled) {
            failJoin(
              `Room ${normalizedCode} closed before connecting. ${LOCAL_FALLBACK_HINT}`
            );
          }
        });
      });

      guestPeer.on('error', (err) => {
        if (disposed || activeSession !== sessionId || peer !== guestPeer) return;
        const msg = mapPeerError(err, normalizedCode);
        if (!settled) {
          failJoin(msg);
          return;
        }
        emitError(msg);
        if (state.connected) {
          handleRemoteDisconnect(activeSession, msg);
        }
      });
    });
  }

  function dispose() {
    if (disposed) return;
    leave();
    disposed = true;
  }

  return {
    getState,
    setLocalMode,
    hostRoom,
    joinRoom,
    send,
    sendReliable,
    requestResync,
    leave,
    dispose,
  };
}
