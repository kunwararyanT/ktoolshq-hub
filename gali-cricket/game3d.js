import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { EffectComposer } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/OutputPass.js';
import { createWorld3D } from '/gali-cricket/world3d.js';
import { buildCharacterRig, poseRig, disposeRig, tryLoadCustomGlbRig } from '/gali-cricket/characters3d.js';

// Fallback Wave 1 Blender GLB models (used if /gali-cricket/models/manifest.json is unavailable)
const FALLBACK_GLB_IDS = new Set(['chase', 'king', 'mantri', 'chaiwala', 'umpire']);
const GLB_MANIFEST_URL = '/gali-cricket/models/manifest.json';
let cachedGlbIdsPromise = null;
let cachedGlbIds = null;

function sanitizeGlbId(raw) {
  const id = String(raw || '').trim().toLowerCase();
  return /^[a-z0-9_-]+$/.test(id) ? id : '';
}

function getAvailableGlbIds() {
  if (cachedGlbIds) return Promise.resolve(cachedGlbIds);
  if (cachedGlbIdsPromise) return cachedGlbIdsPromise;
  cachedGlbIdsPromise = (async () => {
    try {
      const res = await fetch(GLB_MANIFEST_URL, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const list = Array.isArray(data?.models) ? data.models : [];
      const parsed = new Set();
      for (const item of list) {
        const clean = sanitizeGlbId(item);
        if (clean) parsed.add(clean);
      }
      if (parsed.size > 0) {
        cachedGlbIds = parsed;
        return cachedGlbIds;
      }
    } catch (_) {
      // Offline, missing manifest, or parse error -> fall back cleanly to Wave 1 set
    }
    cachedGlbIds = new Set(FALLBACK_GLB_IDS);
    return cachedGlbIds;
  })();
  return cachedGlbIdsPromise;
}

const QUALITY_PROFILES = {
  eco: { maxDpr: 1.0, shadows: false, bloom: false, bloomStrength: 0.0, bloomRadius: 0.3, bloomThreshold: 0.94 },
  high: { maxDpr: 1.75, shadows: true, bloom: true, bloomStrength: 0.40, bloomRadius: 0.36, bloomThreshold: 0.90 },
  ultra: { maxDpr: 2.0, shadows: true, bloom: true, bloomStrength: 0.48, bloomRadius: 0.40, bloomThreshold: 0.88 }
};

const VALID_QUALITIES = new Set(['auto', 'eco', 'high', 'ultra']);
const VALID_PRESETS = new Set(['broadcast', 'pro', 'dynamic', 'umpire', 'fpv']);
const VALID_MOODS = new Set(['night', 'classic', 'final']);
const MAX_FIELDER_SPRINT = 6.2;   // m/s strict physical sprint cap (zero teleport!)
const MAX_FIELDER_JOG = 4.2;      // m/s smooth return jog between balls
const MAX_FIELDER_REACH = 7.2;    // m zone-aware commitment radius
const MAX_DIVE_REACH = 2.2;       // m realistic dive lunge radius

const FIREWORK_COLORS = [0xfacc15, 0x34d399, 0xec4899, 0x38bdf8, 0xf97316, 0xa855f7];

const FIELDER_HOMES = [
  { x: -5.8, z: -6.2, num: '07' },
  { x: 5.8, z: -5.6, num: '45' },
  { x: -5.4, z: 3.8, num: '11' },
  { x: 5.5, z: 4.1, num: '03' }
];

function resolveAutoQuality() {
  try {
    const cores = typeof navigator !== 'undefined' ? (navigator.hardwareConcurrency || 4) : 4;
    const mem = typeof navigator !== 'undefined' ? (navigator.deviceMemory || 0) : 0;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
    const narrow = Math.min(vw, vh) < 520;
    if (cores <= 2) return 'eco';
    if (mem > 0 && mem <= 2) return 'eco';
    if (narrow && cores <= 4 && mem > 0 && mem <= 3) return 'eco';
    return 'high';
  } catch (_) {
    return 'high';
  }
}

function normalizeQuality(q) {
  return VALID_QUALITIES.has(q) ? q : 'auto';
}

function normalizePreset(p) {
  return VALID_PRESETS.has(p) ? p : 'dynamic';
}

function normalizeMood(m) {
  return VALID_MOODS.has(m) ? m : 'night';
}

function safeFirstName(charData) {
  const raw = charData && typeof charData.name === 'string' ? charData.name.trim() : '';
  return (raw.split(/\s+/)[0] || 'RIVAL').toUpperCase();
}

function dampAngle(cur, target, lambda, dt) {
  return THREE.MathUtils.lerp(cur, target, 1 - Math.exp(-lambda * Math.max(0, dt)));
}

export function createCricket3D(container, opts = {}) {
  if (!container) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false
    });
  } catch (err) {
    container.innerHTML = `<div style="display:grid;place-items:center;height:100%;padding:24px;text-align:center;color:#e2e8f0;font-size:0.9rem;">WebGL 3D is unavailable on this browser/device. Try updating Chrome, Safari, or enabling hardware acceleration.</div>`;
    return null;
  }

  let requestedQuality = normalizeQuality(opts.quality || 'auto');
  let activeQuality = requestedQuality === 'auto' ? resolveAutoQuality() : requestedQuality;
  let cameraPreset = normalizePreset(opts.cameraPreset || opts.preset || 'dynamic');
  const hasExplicitMood = Boolean(opts.skyMood || opts.mood);
  let skyMood = normalizeMood(opts.skyMood || opts.mood || 'night');
  let activeMapId = typeof opts.mapId === 'string' && opts.mapId.trim() ? opts.mapId.trim() : 'mumbai-chawl';
  let reducedFlash = Boolean(opts.reducedFlash);

  const BASE_EXPOSURE = 1.06;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = BASE_EXPOSURE;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.enabled = QUALITY_PROFILES[activeQuality].shadows;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, QUALITY_PROFILES[activeQuality].maxDpr));

  const dom = renderer.domElement;
  dom.style.width = '100%';
  dom.style.height = '100%';
  dom.style.display = 'block';
  container.appendChild(dom);

  const scene = new THREE.Scene();
  if (!scene.background) scene.background = new THREE.Color(0x090f24);
  if (!scene.fog) scene.fog = new THREE.FogExp2(0x0a1129, 0.0115);

  const camera = new THREE.PerspectiveCamera(48, 16 / 10, 0.1, 360);
  camera.position.set(0, 4.75, 13.2);

  // Build world via world3d.js module
  const world = createWorld3D(scene, renderer, { quality: activeQuality, mapId: activeMapId });
  activeMapId = world.getMapId?.() || activeMapId;
  if (hasExplicitMood && world.setSkyMood) world.setSkyMood(skyMood);

  // Defensive lighting check only if world3d.js didn't attach scene lights
  const fallbackLights = [];
  let hasHemi = false;
  let hasDir = false;
  scene.traverse(obj => {
    if (obj.isHemisphereLight) hasHemi = true;
    if (obj.isDirectionalLight) hasDir = true;
  });
  if (!hasHemi) {
    const hemi = new THREE.HemisphereLight(0x8ba8ff, 0x0e4427, 0.72);
    scene.add(hemi);
    fallbackLights.push(hemi);
  }
  if (!hasDir) {
    const key = new THREE.DirectionalLight(0xfff4d6, 1.9);
    key.position.set(12, 19, 10);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0008;
    scene.add(key);
    fallbackLights.push(key);
  }

  // Derive pitch anchors directly from world stumps so alignments stay exact
  const nearStumpZ = world.nearStumps?.group?.position?.z ?? 8.15;
  const farStumpZ = world.farStumps?.group?.position?.z ?? -8.15;
  const pitchSpan = Math.max(12, nearStumpZ - farStumpZ);

  // Post-processing composer with graceful WebGL fallback
  let composer = null;
  let bloomPass = null;
  let composerFailed = false;
  let contextLost = false;
  let disposed = false;

  function disposeComposer() {
    if (!composer) return;
    try {
      const disposedPasses = new Set();
      if (Array.isArray(composer.passes)) {
        for (const p of composer.passes) {
          if (p && !disposedPasses.has(p) && typeof p.dispose === 'function') {
            disposedPasses.add(p);
            try { p.dispose(); } catch (_) {}
          }
        }
      }
      if (bloomPass && !disposedPasses.has(bloomPass) && typeof bloomPass.dispose === 'function') {
        disposedPasses.add(bloomPass);
        bloomPass.dispose();
      }
      if (composer.renderTarget1) composer.renderTarget1.dispose();
      if (composer.renderTarget2) composer.renderTarget2.dispose();
      if (typeof composer.dispose === 'function') composer.dispose();
    } catch (_) {
      // Ignore cleanup errors on partial contexts
    }
    composer = null;
    bloomPass = null;
  }

  function getViewportSize() {
    const r = container.getBoundingClientRect();
    const w = Math.max(200, Math.floor(r.width || container.clientWidth || 640));
    const h = Math.max(160, Math.floor(r.height || container.clientHeight || 400));
    return { w, h };
  }

  function initComposer() {
    disposeComposer();
    const profile = QUALITY_PROFILES[activeQuality];
    if (!profile.bloom || composerFailed || contextLost || disposed) return;
    try {
      const { w, h } = getViewportSize();
      const dpr = Math.min(window.devicePixelRatio || 1, profile.maxDpr);
      const nextComposer = new EffectComposer(renderer);
      nextComposer.setPixelRatio(dpr);
      nextComposer.setSize(w, h);

      const renderPass = new RenderPass(scene, camera);
      const nextBloom = new UnrealBloomPass(
        new THREE.Vector2(w, h),
        profile.bloomStrength,
        profile.bloomRadius,
        profile.bloomThreshold
      );
      const outputPass = new OutputPass();

      nextComposer.addPass(renderPass);
      nextComposer.addPass(nextBloom);
      nextComposer.addPass(outputPass);

      composer = nextComposer;
      bloomPass = nextBloom;
    } catch (err) {
      composerFailed = true;
      disposeComposer();
    }
  }

  function isBloomActive() {
    return Boolean(composer && bloomPass && !composerFailed && !contextLost && QUALITY_PROFILES[activeQuality].bloom);
  }

  function applyQuality() {
    const profile = QUALITY_PROFILES[activeQuality];
    const dpr = Math.min(window.devicePixelRatio || 1, profile.maxDpr);
    renderer.setPixelRatio(dpr);
    renderer.shadowMap.enabled = profile.shadows;
    renderer.shadowMap.needsUpdate = true;

    world.setQuality?.(activeQuality);

    if (profile.bloom && !composerFailed) {
      if (!composer) initComposer();
      else if (bloomPass) {
        bloomPass.threshold = profile.bloomThreshold;
        bloomPass.radius = profile.bloomRadius;
        bloomPass.strength = profile.bloomStrength;
      }
    } else {
      disposeComposer();
    }
    resize();
  }

  function resize() {
    if (disposed) return;
    const { w, h } = getViewportSize();
    const dpr = Math.min(window.devicePixelRatio || 1, QUALITY_PROFILES[activeQuality].maxDpr);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    if (composer) {
      try {
        composer.setPixelRatio(dpr);
        composer.setSize(w, h);
        if (bloomPass && bloomPass.resolution) {
          bloomPass.resolution.set(w, h);
        }
      } catch (_) {
        composerFailed = true;
        disposeComposer();
      }
    }
  }

  function onContextLost(e) {
    e.preventDefault();
    contextLost = true;
  }
  function onContextRestored() {
    contextLost = false;
    composerFailed = false;
    applyQuality();
  }
  dom.addEventListener('webglcontextlost', onContextLost, false);
  dom.addEventListener('webglcontextrestored', onContextRestored, false);
  window.addEventListener('resize', resize);

  // Build articulated cast using characters3d.js
  let heroRig = buildCharacterRig(null, { hasBat: true, hasHelmet: true, label: '', shadow: true });
  let rivalRig = buildCharacterRig(null, { hasBat: false, hasHelmet: false, label: 'RIVAL', shadow: true });
  if (rivalRig.tagSprite) rivalRig.tagSprite.scale.set(1.25, 0.30, 1);

  let umpRig = buildCharacterRig(
    { id: 'umpire', cat: 'sports', name: 'Umpire', num: '', color: '#e2e8f0', hat: '#f8fafc', style: 'jersey' },
    { hasBat: false, hasHelmet: false, ump: true, label: 'UMP', shadow: true }
  );
  if (umpRig.tagSprite) umpRig.tagSprite.scale.set(1.05, 0.26, 1);
  umpRig.root.position.set(2.55, 0, farStumpZ + 0.15);
  umpRig.root.rotation.y = 0;

  const activeAbortControllers = new Set();
  function createFetchAbort() {
    if (typeof AbortController === 'undefined') return null;
    const ctrl = new AbortController();
    activeAbortControllers.add(ctrl);
    return ctrl;
  }
  function releaseFetchAbort(ctrl) {
    if (ctrl) activeAbortControllers.delete(ctrl);
  }
  function abortAllGlbFetches() {
    for (const ctrl of activeAbortControllers) {
      try { ctrl.abort(); } catch (_) {}
    }
    activeAbortControllers.clear();
  }

  let castSwapToken = 0;
  let castAbortCtrl = null;
  let umpireGlbUpgraded = false;
  let fieldersGlbUpgraded = false;

  const fielders = FIELDER_HOMES.map(info => {
    const f = buildCharacterRig(
      { id: `fielder_${info.num}`, cat: 'sports', name: 'Fielder', num: info.num, color: '#2563eb', hat: '#1e293b', style: 'jersey' },
      { hasBat: false, hasHelmet: false, ump: false, label: '', shadow: true }
    );
    f.root.position.set(info.x, 0, info.z);
    f.root.lookAt(0, 0, nearStumpZ - 1.2);
    scene.add(f.root);
    return {
      rig: f,
      homeX: info.x,
      homeZ: info.z,
      state: 'home',
      diving: false,
      diveDir: 1,
      diveDustFired: false,
      throwTimer: 0,
      throwDur: 0.55,
      targetX: info.x,
      targetZ: info.z
    };
  });

  // Dedicated throw-return ball mesh (reused, zero per-frame allocations, disposed cleanly)
  const throwBallGeo = new THREE.SphereGeometry(0.115, 14, 12);
  const throwBallMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.45,
    roughness: 0.38,
    metalness: 0.08
  });
  const throwBall = new THREE.Mesh(throwBallGeo, throwBallMat);
  throwBall.visible = false;
  throwBall.castShadow = true;
  scene.add(throwBall);
  const throwState = {
    active: false,
    t: 0,
    dur: 0.52,
    startX: 0, startY: 1.5, startZ: 0,
    endX: 0, endY: 1.0, endZ: 0,
    fielderIdx: -1
  };
  let throwAutoFiredForHit = false;
  const fielderSortBuf = [0, 1, 2, 3];
  const fielderDists = [0, 0, 0, 0];

  scene.add(umpRig.root);
  scene.add(heroRig.root);
  scene.add(rivalRig.root);

  function upgradeUmpireGlb(ids) {
    if (disposed || umpireGlbUpgraded || !ids.has('umpire')) return;
    umpireGlbUpgraded = true;
    const ctrl = createFetchAbort();
    tryLoadCustomGlbRig('umpire', {
      enabled: true,
      hasBat: false,
      label: 'UMP',
      borderColor: '#e2e8f0',
      shadow: true,
      signal: ctrl?.signal
    }).then(glb => {
      releaseFetchAbort(ctrl);
      if (!glb || disposed || !umpRig) { if (glb) disposeRig(glb); return; }
      if (glb.tagSprite) glb.tagSprite.scale.set(1.05, 0.26, 1);
      glb.root.position.copy(umpRig.root.position);
      glb.root.rotation.copy(umpRig.root.rotation);
      const old = umpRig;
      umpRig = glb;
      scene.add(umpRig.root);
      scene.remove(old.root);
      disposeRig(old);
    }).catch(() => { releaseFetchAbort(ctrl); });
  }

  function upgradeFieldersGlb(ids) {
    if (disposed || fieldersGlbUpgraded || !ids.has('fielder')) return;
    fieldersGlbUpgraded = true;
    fielders.forEach(f => {
      if (disposed || !f || !f.rig) return;
      const ctrl = createFetchAbort();
      tryLoadCustomGlbRig('fielder', {
        enabled: true,
        hasBat: false,
        label: '',
        shadow: true,
        signal: ctrl?.signal
      }).then(glb => {
        releaseFetchAbort(ctrl);
        if (!glb || disposed || !f.rig) { if (glb) disposeRig(glb); return; }
        glb.root.position.copy(f.rig.root.position);
        glb.root.rotation.copy(f.rig.root.rotation);
        const old = f.rig;
        f.rig = glb;
        scene.add(f.rig.root);
        scene.remove(old.root);
        disposeRig(old);
      }).catch(() => { releaseFetchAbort(ctrl); });
    });
  }

  function upgradeActiveCastGlbs(ids, token, meta, signal) {
    const { pId, rId, isBat, rLabel, rColor } = meta;
    if (pId && ids.has(pId) && !heroRig?.isCustomGlb) {
      tryLoadCustomGlbRig(pId, { enabled: true, hasBat: isBat, label: '', shadow: true, signal }).then(glb => {
        if (!glb || disposed || token !== castSwapToken || !heroRig) { if (glb) disposeRig(glb); return; }
        glb.root.position.copy(heroRig.root.position);
        glb.root.rotation.copy(heroRig.root.rotation);
        const old = heroRig;
        heroRig = glb;
        scene.add(heroRig.root);
        scene.remove(old.root);
        disposeRig(old);
      }).catch(() => {});
    }
    if (rId && ids.has(rId) && !rivalRig?.isCustomGlb) {
      tryLoadCustomGlbRig(rId, {
        enabled: true,
        hasBat: !isBat,
        label: rLabel,
        borderColor: rColor,
        shadow: true,
        signal
      }).then(glb => {
        if (!glb || disposed || token !== castSwapToken || !rivalRig) { if (glb) disposeRig(glb); return; }
        if (glb.tagSprite) glb.tagSprite.scale.set(1.25, 0.30, 1);
        glb.root.position.copy(rivalRig.root.position);
        glb.root.rotation.copy(rivalRig.root.rotation);
        const old = rivalRig;
        rivalRig = glb;
        scene.add(rivalRig.root);
        scene.remove(old.root);
        disposeRig(old);
      }).catch(() => {});
    }
  }

  // Lazy single manifest fetch (non-blocking, zero 404s!)
  getAvailableGlbIds().then(ids => {
    if (disposed) return;
    upgradeUmpireGlb(ids);
    upgradeFieldersGlb(ids);
  });

  function rebuildCast(playerChar, rivalChar, playerRole) {
    const oldHero = heroRig;
    const oldRival = rivalRig;
    if (oldHero) {
      scene.remove(oldHero.root);
      disposeRig(oldHero);
    }
    if (oldRival) {
      scene.remove(oldRival.root);
      disposeRig(oldRival);
    }

    const isBat = playerRole === 'bat';
    const rLabel = safeFirstName(rivalChar);
    const rColor = rivalChar?.color || '#facc15';
    // Keep heroRig label empty so the near camera sightline stays 100% unobstructed
    heroRig = buildCharacterRig(playerChar || null, {
      hasBat: isBat,
      hasHelmet: isBat,
      ump: false,
      label: '',
      shadow: true
    });
    rivalRig = buildCharacterRig(rivalChar || null, {
      hasBat: !isBat,
      hasHelmet: !isBat,
      ump: false,
      label: rLabel,
      shadow: true
    });
    if (rivalRig.tagSprite) rivalRig.tagSprite.scale.set(1.25, 0.30, 1);

    scene.add(heroRig.root);
    scene.add(rivalRig.root);

    // Abort any in-flight GLB upgrades from prior cast swaps & fetch manifest-verified models only
    if (castAbortCtrl) {
      try { castAbortCtrl.abort(); } catch (_) {}
      releaseFetchAbort(castAbortCtrl);
    }
    castAbortCtrl = createFetchAbort();
    const token = ++castSwapToken;
    const meta = {
      pId: sanitizeGlbId(playerChar?.id),
      rId: sanitizeGlbId(rivalChar?.id),
      isBat,
      rLabel,
      rColor
    };
    const localAbort = castAbortCtrl;
    getAvailableGlbIds().then(ids => {
      if (disposed || token !== castSwapToken) return;
      upgradeActiveCastGlbs(ids, token, meta, localAbort?.signal);
    });
  }

  // Ball trail ring buffer (reused Vector3 instances to avoid per-frame GC)
  const trailMeshes = Array.isArray(world.ballTrail) ? world.ballTrail : [];
  const trailCap = trailMeshes.length;
  const trailBuf = Array.from({ length: trailCap }, () => new THREE.Vector3());
  let trailHead = 0;
  let trailLen = 0;
  const trailColorNormal = new THREE.Color(0xfacc15);
  const trailColorSix = new THREE.Color(0xf97316);
  const trailColorFour = new THREE.Color(0x34d399);
  const trailColorWkt = new THREE.Color(0xfb7185);
  const activeTrailColor = new THREE.Color(0xfacc15);

  function pushTrailPoint(pos) {
    if (trailCap === 0) return;
    trailHead = (trailHead - 1 + trailCap) % trailCap;
    trailBuf[trailHead].copy(pos);
    if (trailLen < trailCap) trailLen++;
  }

  function clearTrail() {
    trailLen = 0;
    for (let i = 0; i < trailCap; i++) trailMeshes[i].visible = false;
  }

  // Juice, hitstop, finisher FX, fireworks & FPS state
  let hitstopTimer = 0;
  let bloomPulse = 0;
  let fovPunch = 0;
  let internalShake = 0;
  let camRoll = 0;
  let finisherCamTimer = 0;
  let finisherCamDur = 1.3;
  let finisherCamSide = 'bat';
  let finisherColorHex = 0xf97316;
  let activeBallVfx = 'normal';
  let resultFireworkTimer = 0.25;
  let fireworkIdx = 0;

  let prevPhase = '';
  let prevCastKey = '';
  let prevBounced = false;
  let prevFlash = 0;
  let prevBatSwing = 0;
  let frozenAnimTime = 0;

  let lastWallNow = performance.now();
  let smoothedFps = 60;

  // Scratch vectors
  const camTargetPos = new THREE.Vector3(0, 4.75, 13.2);
  const camTargetLook = new THREE.Vector3(0, 1.4, 0);
  const curLook = new THREE.Vector3(0, 1.4, 0);
  const tmpBallPos = new THREE.Vector3();

  // Initialize composer & sizing
  initComposer();
  resize();

  function triggerHitstop(ms = 60) {
    const dur = THREE.MathUtils.clamp((Number(ms) || 60) / 1000, 0.02, 0.16);
    hitstopTimer = Math.max(hitstopTimer, dur);
    internalShake = Math.max(internalShake, 7.5);
    bloomPulse = Math.max(bloomPulse, reducedFlash ? 0.06 : 0.24);
    fovPunch = Math.max(fovPunch, reducedFlash ? 1.8 : 3.6);
  }

  function triggerFinisherFX(side = 'bat', colorHex = 0xf97316) {
    if (disposed) return;
    const resolvedSide = side === 'bowl' ? 'bowl' : 'bat';
    finisherColorHex = Number.isFinite(colorHex) ? colorHex : 0xf97316;
    world.triggerFinisherFX?.(resolvedSide, finisherColorHex);
    finisherCamSide = resolvedSide;
    finisherCamDur = 1.3;
    finisherCamTimer = 1.3;
    hitstopTimer = Math.max(hitstopTimer, 0.095);
    internalShake = Math.max(internalShake, 9.5);
    bloomPulse = Math.max(bloomPulse, reducedFlash ? 0.10 : 0.42);
    fovPunch = Math.max(fovPunch, reducedFlash ? 1.5 : 3.2);
  }

  function triggerGlassSmashFX(x = 6.5, y = 4.2, z = -10.5) {
    if (disposed) return;
    world.triggerGlassSmashFX?.(x, y, z);
    internalShake = Math.max(internalShake, reducedFlash ? 3.5 : 8.5);
    bloomPulse = Math.max(bloomPulse, reducedFlash ? 0.08 : 0.32);
    fovPunch = Math.max(fovPunch, reducedFlash ? 1.2 : 2.8);
  }

  function triggerMonsterSixFX(meters = 90) {
    if (disposed) return;
    const boost = THREE.MathUtils.clamp((Number(meters) - 75) / 35, 0.3, 1.0);
    internalShake = Math.max(internalShake, reducedFlash ? 4.0 : 9.0 + boost * 4.0);
    bloomPulse = Math.max(bloomPulse, reducedFlash ? 0.08 : 0.28 + boost * 0.16);
    fovPunch = Math.max(fovPunch, reducedFlash ? 1.5 : 3.2 + boost * 1.8);
  }

  function setBallVfx(mode = 'normal') {
    if (disposed) return;
    const next = mode === 'fire' || mode === 'ice' || mode === 'gold' ? mode : 'normal';
    activeBallVfx = next;
    world.setBallVfx?.(next);
  }

  function setMap(mapId) {
    if (disposed) return activeMapId;
    const nextId = world.setMap?.(mapId) || mapId || activeMapId;
    activeMapId = nextId;
    if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true;
    return activeMapId;
  }

  function burstConfetti(x = 0, y = 2, z = 0, count = 48) {
    world.burstConfetti?.(x, y, z, count);
  }

  function triggerFirework(x = 0, y = 13, z = -18, colorHex = 0xfacc15) {
    if (reducedFlash) return;
    world.triggerFirework?.(x, y, z, colorHex);
  }

  function spawnDustPuff(x = 0, z = 0, count = 10, colorHex = 0xe2e8f0) {
    world.spawnDustPuff?.(x, z, count, colorHex);
  }

  function shatterStumps(which) {
    if (which === 'near') world.nearStumps?.shatter();
    else world.farStumps?.shatter();
    internalShake = Math.max(internalShake, 8.5);
    bloomPulse = Math.max(bloomPulse, reducedFlash ? 0.08 : 0.30);
    fovPunch = Math.max(fovPunch, reducedFlash ? 1.6 : 4.2);
  }

  function resetStumps() {
    world.nearStumps?.reset();
    world.farStumps?.reset();
  }

  function setSkyMood(mood) {
    skyMood = normalizeMood(mood);
    world.setSkyMood?.(skyMood);
  }

  function setCrowdMood(mood = 'idle', intensity = 1) {
    if (disposed) return;
    world.setCrowdMood?.(mood, intensity);
  }

  function setQuality(q) {
    requestedQuality = normalizeQuality(q);
    activeQuality = requestedQuality === 'auto' ? resolveAutoQuality() : requestedQuality;
    applyQuality();
  }

  let pendingCamSnap = false;
  function setCameraPreset(p) {
    const next = normalizePreset(p);
    if (next !== cameraPreset) pendingCamSnap = true;
    cameraPreset = next;
  }

  function setReducedFlash(val) {
    reducedFlash = Boolean(val);
    if (reducedFlash) {
      bloomPulse = Math.min(bloomPulse, 0.08);
      fovPunch = Math.min(fovPunch, 1.5);
    }
  }

  function updateScoreboard(data) {
    world.updateScoreboard?.(data);
  }

  function getPerfStats() {
    return {
      fps: Math.round(smoothedFps),
      quality: activeQuality,
      preset: cameraPreset,
      bloomActive: isBloomActive(),
      mapId: world.getMapId?.() || activeMapId,
      mem: renderer.info?.memory
        ? {
            geometries: renderer.info.memory.geometries,
            textures: renderer.info.memory.textures
          }
        : { geometries: 0, textures: 0 },
      worldMem: world.getResourceStats?.() || null
    };
  }

  function updateCamera(G, isBat, dancing, showBall, realDt, t) {
    const aspect = camera.aspect || 1.6;
    const isPortrait = aspect < 0.9;
    const portraitFovBoost = isPortrait ? THREE.MathUtils.clamp((0.92 - aspect) * 26, 0, 15) : 0;
    const portraitBack = isPortrait ? THREE.MathUtils.clamp((0.92 - aspect) * 5.0, 0, 2.7) : 0;
    const portraitLift = isPortrait ? THREE.MathUtils.clamp((0.92 - aspect) * 2.2, 0, 1.1) : 0;

    let baseFov = (cameraPreset === 'pro' ? 52 : (cameraPreset === 'broadcast' ? 47 : 48)) + portraitFovBoost;
    let targetRoll = 0;

    if (G.phase === 'title') {
      // Keep sweep strictly inside the open +Z cage corridor (walls x=±9.2, front masts z=14.25)
      const camX = THREE.MathUtils.clamp(Math.sin(t * 0.24) * 4.6, -4.6, 4.6);
      const camY = 4.75 + portraitLift * 0.55 + Math.sin(t * 0.42) * 0.35;
      const camZ = Math.min(13.85, 13.2 + portraitBack * 0.3);
      camTargetPos.set(camX, camY, camZ);
      camTargetLook.set(0, 2.35, -5.4);
      baseFov = 50 + portraitFovBoost;
    } else if (G.phase === 'toss') {
      camTargetPos.set(Math.sin(t * 0.36) * 3.4, 2.95 + portraitLift * 0.4, 7.6 + portraitBack * 0.55);
      camTargetLook.set(0, 2.85, -0.4);
      baseFov = 46 + portraitFovBoost;
    } else if (G.phase === 'kalesh') {
      const sway = Math.sin(t * 1.55) * 1.25;
      camTargetPos.set(sway, 1.88, 4.9 + portraitBack * 0.5);
      camTargetLook.set(0, 1.38, 0.2);
      baseFov = 40 + portraitFovBoost;
      targetRoll = Math.sin(t * 1.2) * 0.018;
    } else if (G.phase === 'result') {
      // Grand celebration sweep showcasing squad + live LED scoreboard + fireworks above skyline
      const ang = Math.sin(t * 0.48) * 0.78;
      camTargetPos.set(
        Math.sin(ang) * 11.6,
        3.6 + portraitLift * 0.5 + Math.sin(t * 0.7) * 0.4,
        (isBat ? 7.8 : -2.0) + Math.cos(ang) * 7.8 + portraitBack
      );
      camTargetLook.set(0, 2.4, -5.5);
      baseFov = 52 + portraitFovBoost;
    } else if (dancing) {
      const ang = t * 0.92;
      const focusZ = isBat ? nearStumpZ - 1.1 : nearStumpZ - 1.2;
      camTargetPos.set(
        Math.sin(ang) * 6.0,
        2.45 + portraitLift * 0.4,
        focusZ + Math.cos(ang) * 5.8 + portraitBack * 0.4
      );
      camTargetLook.set(0, 1.45, focusZ - 0.6);
      baseFov = 47 + portraitFovBoost;
    } else if (G.phase === 'hit_flight' && showBall) {
      const bx = tmpBallPos.x;
      const by = tmpBallPos.y;
      const bz = tmpBallPos.z;
      if (cameraPreset === 'fpv') {
        if (isBat) {
          // First-person batter eye view looking straight down pitch at bowler!
          const eyeX = heroRig ? heroRig.root.position.x : -0.23;
          const eyeZ = (heroRig ? heroRig.root.position.z : nearStumpZ - 0.72) - 0.28;
          camTargetPos.set(eyeX, 1.62, eyeZ);
          const lookX = showBall && G.phase === 'ball_flight' ? THREE.MathUtils.clamp(tmpBallPos.x * 0.65, -2.5, 2.5) : 0;
          const lookY = showBall && G.phase === 'ball_flight' ? THREE.MathUtils.clamp(tmpBallPos.y, 0.5, 3.2) : 1.38;
          const lookZ = showBall && G.phase === 'ball_flight' ? Math.min(eyeZ - 2.0, tmpBallPos.z) : farStumpZ;
          camTargetLook.set(lookX, lookY, lookZ);
        } else {
          // First-person bowler shoulder eye view looking down pitch at batter & stumps!
          const eyeX = (heroRig ? heroRig.root.position.x : 0.42) + 0.16;
          const eyeZ = (heroRig ? heroRig.root.position.z : nearStumpZ + 0.65) - 0.34;
          camTargetPos.set(eyeX, 1.72, eyeZ);
          camTargetLook.set((aimX || 0) * 1.15, 1.15, farStumpZ);
          targetRoll = G.phase === 'ball_flight' ? -0.025 : 0;
        }
        baseFov = isPortrait ? 78 : 66;
      } else if (cameraPreset === 'umpire') {
        // Straight down-the-pitch umpire / non-striker corridor view!
        if (isBat) {
          camTargetPos.set(0.22, 2.18 + portraitLift * 0.4, nearStumpZ + 3.45 + portraitBack * 0.5);
          camTargetLook.set(0, 1.12, farStumpZ + 0.5);
        } else {
          camTargetPos.set(-0.22, 2.22 + portraitLift * 0.4, nearStumpZ + 3.25 + portraitBack * 0.5);
          camTargetLook.set((aimX || 0) * 0.9, 1.10, farStumpZ + 0.2);
        }
        baseFov = 45 + portraitFovBoost;
      } else if (cameraPreset === 'broadcast') {
        camTargetPos.set(bx * 0.32, 4.65 + portraitLift, nearStumpZ + 7.1 + portraitBack);
        camTargetLook.set(bx * 0.68, Math.max(1.08, by * 0.62), THREE.MathUtils.clamp(bz, farStumpZ - 4, nearStumpZ - 2));
      } else if (cameraPreset === 'pro') {
        camTargetPos.set(bx * 0.28 - 0.26, 2.65 + portraitLift * 0.6, nearStumpZ + 4.35 + portraitBack);
        camTargetLook.set(bx * 0.78, Math.max(1.4, by * 0.75), THREE.MathUtils.clamp(bz, farStumpZ - 5, nearStumpZ - 1));
        targetRoll = THREE.MathUtils.clamp(-bx * 0.008, -0.04, 0.04);
      } else {
        // Dynamic energetic shot follow with subtle banking
        const zoomIn = G.hitOutcome === 6 ? -1.4 : (G.hitOutcome === 4 ? -0.8 : 0);
        camTargetPos.set(
          bx * 0.44,
          3.25 + portraitLift * 0.6 + Math.min(1.6, by * 0.2),
          nearStumpZ + 4.8 + zoomIn + portraitBack
        );
        camTargetLook.set(bx * 0.85, Math.max(1.3, by * 0.82), THREE.MathUtils.clamp(bz, farStumpZ - 6, nearStumpZ + 1.2));
        targetRoll = THREE.MathUtils.clamp(-bx * 0.012, -0.06, 0.06);
        baseFov -= G.hitOutcome === 6 ? 3.5 : 1.5;
      }
    } else {
      // Standard ready / bowling_run / ball_flight / catch_qte framing
      const aimX = G.aimX || 0;
      const shotDir = G.shotDir || 0;
      const deliveryPull = G.phase === 'bowling_run' ? (G.bowlerProg || 0) * 0.55 : (G.phase === 'ball_flight' ? 0.78 : 0);
      const ballLeanX = G.phase === 'ball_flight' && showBall ? tmpBallPos.x * 0.16 : 0;

      if (cameraPreset === 'fpv') {
        if (isBat) {
          // First-person batter eye view looking straight down pitch at bowler!
          const eyeX = heroRig ? heroRig.root.position.x : -0.23;
          const eyeZ = (heroRig ? heroRig.root.position.z : nearStumpZ - 0.72) - 0.28;
          camTargetPos.set(eyeX, 1.62, eyeZ);
          const lookX = showBall && G.phase === 'ball_flight' ? THREE.MathUtils.clamp(tmpBallPos.x * 0.65, -2.5, 2.5) : 0;
          const lookY = showBall && G.phase === 'ball_flight' ? THREE.MathUtils.clamp(tmpBallPos.y, 0.5, 3.2) : 1.38;
          const lookZ = showBall && G.phase === 'ball_flight' ? Math.min(eyeZ - 2.0, tmpBallPos.z) : farStumpZ;
          camTargetLook.set(lookX, lookY, lookZ);
        } else {
          // First-person bowler shoulder eye view looking down pitch at batter & stumps!
          const eyeX = (heroRig ? heroRig.root.position.x : 0.42) + 0.16;
          const eyeZ = (heroRig ? heroRig.root.position.z : nearStumpZ + 0.65) - 0.34;
          camTargetPos.set(eyeX, 1.72, eyeZ);
          camTargetLook.set((aimX || 0) * 1.15, 1.15, farStumpZ);
          targetRoll = G.phase === 'ball_flight' ? -0.025 : 0;
        }
        baseFov = isPortrait ? 78 : 66;
      } else if (cameraPreset === 'umpire') {
        // Straight down-the-pitch umpire / non-striker corridor view!
        if (isBat) {
          camTargetPos.set(0.22, 2.18 + portraitLift * 0.4, nearStumpZ + 3.45 + portraitBack * 0.5);
          camTargetLook.set(0, 1.12, farStumpZ + 0.5);
        } else {
          camTargetPos.set(-0.22, 2.22 + portraitLift * 0.4, nearStumpZ + 3.25 + portraitBack * 0.5);
          camTargetLook.set((aimX || 0) * 0.9, 1.10, farStumpZ + 0.2);
        }
        baseFov = 45 + portraitFovBoost;
      } else if (cameraPreset === 'broadcast') {
        if (isBat) {
          camTargetPos.set(-1.1 + shotDir * 0.25 + ballLeanX, 4.35 + portraitLift, nearStumpZ + 7.25 + portraitBack);
          camTargetLook.set(0, 1.05, farStumpZ + 1.5);
        } else {
          camTargetPos.set(0.85 + aimX * 0.35, 4.42 + portraitLift, nearStumpZ + 7.45 + portraitBack);
          camTargetLook.set(aimX * 0.85, 1.08, farStumpZ + 1.4);
        }
      } else if (cameraPreset === 'pro') {
        if (isBat) {
          camTargetPos.set(-0.78 + shotDir * 0.28 + ballLeanX, 2.28 + portraitLift * 0.65, nearStumpZ + 4.45 + portraitBack);
          camTargetLook.set(0, 1.72, farStumpZ + 0.2);
        } else {
          camTargetPos.set(0.58 + aimX * 0.3, 2.42 + portraitLift * 0.65, nearStumpZ + 4.25 + portraitBack);
          camTargetLook.set(aimX * 1.15, 1.62, farStumpZ + 0.3);
        }
      } else {
        // Dynamic: pulls subtly in and banks gently during delivery
        if (isBat) {
          camTargetPos.set(
            -1.02 + shotDir * 0.36 + ballLeanX,
            2.95 + portraitLift * 0.7 - deliveryPull * 0.18,
            nearStumpZ + 4.95 - deliveryPull * 0.6 + portraitBack
          );
          camTargetLook.set(ballLeanX * 1.4, 1.36, farStumpZ + 2.4);
          targetRoll = THREE.MathUtils.clamp(-shotDir * 0.015 - ballLeanX * 0.025, -0.04, 0.04);
        } else {
          camTargetPos.set(
            0.68 + aimX * 0.42,
            3.02 + portraitLift * 0.7 - deliveryPull * 0.16,
            nearStumpZ + 4.75 - deliveryPull * 0.55 + portraitBack
          );
          camTargetLook.set(aimX * 1.25, 1.28, farStumpZ + 1.9);
        }
        baseFov -= deliveryPull * 2.8;
      }
    }

    // Dramatic 1.3s finisher camera zoom & FOV tighten centered on active performer
    if (finisherCamTimer > 0 && G.phase !== 'title' && G.phase !== 'toss' && heroRig && rivalRig) {
      const p = 1 - finisherCamTimer / finisherCamDur;
      const env = p < 0.2 ? (p / 0.2) * (2 - p / 0.2) : Math.pow(Math.max(0, 1 - (p - 0.2) / 0.8), 1.8);
      const performer = (isBat === (finisherCamSide === 'bat')) ? heroRig : rivalRig;
      const px = performer.root.position.x;
      const pz = performer.root.position.z;
      const towardZ = (performer === heroRig) ? 4.35 : 4.45;
      const fxPosX = px + (isBat ? -0.95 : 0.95);
      const fxPosY = 2.08 + portraitLift * 0.45;
      const fxPosZ = pz + towardZ + portraitBack * 0.45;
      camTargetPos.x = THREE.MathUtils.lerp(camTargetPos.x, fxPosX, env * 0.72);
      camTargetPos.y = THREE.MathUtils.lerp(camTargetPos.y, fxPosY, env * 0.72);
      camTargetPos.z = THREE.MathUtils.lerp(camTargetPos.z, fxPosZ, env * 0.72);
      camTargetLook.x = THREE.MathUtils.lerp(camTargetLook.x, px, env * 0.82);
      camTargetLook.y = THREE.MathUtils.lerp(camTargetLook.y, 1.48, env * 0.82);
      camTargetLook.z = THREE.MathUtils.lerp(camTargetLook.z, pz, env * 0.82);
      baseFov -= env * (reducedFlash ? 3.0 : 8.5);
      if (!reducedFlash) {
        targetRoll += (finisherCamSide === 'bat' ? -0.042 : 0.042) * env;
      }
    }

    const snapNow = pendingCamSnap;
    pendingCamSnap = false;
    const camLambda = finisherCamTimer > 0 ? 8.2 : 5.6;
    const lerpAmt = snapNow ? 1 : (realDt > 0 ? 1 - Math.exp(-realDt * camLambda) : 0);
    if (lerpAmt > 0) {
      camera.position.lerp(camTargetPos, lerpAmt);
      curLook.lerp(camTargetLook, lerpAmt);
    }

    // Subtle micro-shake (kept alive during hitstop, frozen during pause!)
    const totalShake = Math.max(G.shake || 0, internalShake) * (reducedFlash ? 0.42 : 1.0);
    if (totalShake > 0.15 && realDt > 0) {
      camera.position.x += (Math.random() - 0.5) * totalShake * 0.028;
      camera.position.y += (Math.random() - 0.5) * totalShake * 0.022;
    }

    // Smooth FOV punch decay
    const nextFov = THREE.MathUtils.clamp(baseFov + fovPunch, 30, 72);
    if (Math.abs(camera.fov - nextFov) > 0.03 && (snapNow || realDt > 0)) {
      camera.fov = snapNow ? nextFov : THREE.MathUtils.lerp(camera.fov, nextFov, 1 - Math.exp(-realDt * 9));
      camera.updateProjectionMatrix();
    }

    camera.lookAt(curLook);
    if (snapNow) camRoll = targetRoll;
    else if (realDt > 0) camRoll = dampAngle(camRoll, targetRoll, 7.5, realDt);
    if (Math.abs(camRoll) > 0.0005) camera.rotateZ(camRoll);
  }

  function triggerFielderThrow(targetEnd = 'far', fromX = null, fromZ = null) {
    if (disposed || fielders.length === 0) return;
    let bestIdx = 0;
    let bestDist = Infinity;
    const refX = Number.isFinite(fromX) ? fromX : tmpBallPos.x;
    const refZ = Number.isFinite(fromZ) ? fromZ : tmpBallPos.z;
    for (let i = 0; i < fielders.length; i++) {
      const fr = fielders[i].rig.root.position;
      const d = Math.hypot(fr.x - refX, fr.z - refZ);
      if (d < bestDist) { bestDist = d; bestIdx = i; }
    }
    const f = fielders[bestIdx];
    const destZ = targetEnd === 'near' ? nearStumpZ - 0.35 : farStumpZ + 0.35;
    f.state = 'pickup_throw';
    f.throwDur = 0.56;
    f.throwTimer = 0.56;
    f.targetX = 0;
    f.targetZ = destZ;
    f.rig.root.lookAt(0, 0, destZ);

    throwState.active = true;
    throwState.t = 0;
    throwState.dur = 0.52;
    throwState.startX = f.rig.root.position.x;
    throwState.startY = 1.55;
    throwState.startZ = f.rig.root.position.z;
    throwState.endX = 0;
    throwState.endY = 0.92;
    throwState.endZ = destZ;
    throwState.fielderIdx = bestIdx;
    throwBall.visible = true;
    throwBall.position.set(throwState.startX, throwState.startY, throwState.startZ);
    throwAutoFiredForHit = true;
  }

  function moveFielderCapped(root, tx, tz, maxSpeed, simDt) {
    if (simDt <= 0) return 0;
    const dx = tx - root.position.x;
    const dz = tz - root.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.001) return 0;
    const step = Math.min(dist, maxSpeed * simDt);
    root.position.x += (dx / dist) * step;
    root.position.z += (dz / dist) * step;
    return dist;
  }

  function updateFielders(G, showBall, dancing, simDt, t) {
    const bx = tmpBallPos.x;
    const bz = tmpBallPos.z;
    const by = tmpBallPos.y;
    const ball = G.ball || {};
    const predX = THREE.MathUtils.clamp(bx + (ball.vx || 0) * 0.22, -7.8, 7.8);
    const predZ = THREE.MathUtils.clamp(bz + (ball.vz || 0) * 0.22, farStumpZ - 3.6, nearStumpZ + 2.8);
    const liveHit = G.phase === 'hit_flight' && showBall;
    const catchQte = G.phase === 'catch_qte';
    const isSix = G.hitOutcome === 6;
    const celebTeam = G.celebTeam || null; // 'bat' | 'bowl' | null

    // Step throw-return ball parabolic arc
    if (throwState.active && simDt > 0) {
      throwState.t += simDt;
      const u = Math.min(1, throwState.t / Math.max(0.15, throwState.dur));
      const arc = Math.sin(u * Math.PI) * 2.15;
      throwBall.position.set(
        THREE.MathUtils.lerp(throwState.startX, throwState.endX, u),
        THREE.MathUtils.lerp(throwState.startY, throwState.endY, u) + arc,
        THREE.MathUtils.lerp(throwState.startZ, throwState.endZ, u)
      );
      if (u >= 1) {
        throwState.active = false;
        throwBall.visible = false;
        spawnDustPuff(throwState.endX, throwState.endZ, 5, 0xf8fafc);
      }
    }

    // Zone-aware commitment using real current distance / MAX_FIELDER_SPRINT (zero teleport!)
    let primaryIdx = -1;
    let backupIdx = -1;
    if ((liveHit || catchQte) && !isSix) {
      for (let i = 0; i < fielders.length; i++) {
        fielderSortBuf[i] = i;
        const rp = fielders[i].rig.root.position;
        const d = Math.hypot(rp.x - predX, rp.z - predZ);
        // Penalize fielders trapped behind the opposite crease corridor
        const sameHalfPenalty = (rp.z * predZ < -12) ? 6.0 : 0;
        fielderDists[i] = d + sameHalfPenalty;
      }
      fielderSortBuf.sort((a, b) => fielderDists[a] - fielderDists[b]);
      if (fielderDists[fielderSortBuf[0]] <= MAX_FIELDER_REACH) primaryIdx = fielderSortBuf[0];
      if (fielderDists[fielderSortBuf[1]] <= MAX_FIELDER_REACH + 2.8) backupIdx = fielderSortBuf[1];
    }

    for (let i = 0; i < fielders.length; i++) {
      const f = fielders[i];
      const root = f.rig.root;

      if (f.throwTimer > 0) {
        f.throwTimer = Math.max(0, f.throwTimer - simDt);
        const throwProg = 1 - f.throwTimer / Math.max(0.15, f.throwDur);
        root.lookAt(f.targetX, 0, f.targetZ);
        poseRig(f.rig, 'throw', t + i * 0.1, simDt, { throwProg });
        if (f.throwTimer <= 0) f.state = 'return';
        continue;
      }

      // Strict team-only celebrations: fielders are ALWAYS on the bowling team!
      if (celebTeam === 'bat') {
        f.diveDustFired = false;
        root.lookAt(0, 0, nearStumpZ - 1.5);
        poseRig(f.rig, 'dejected', t + i * 0.35, simDt, {});
        continue;
      }
      if (celebTeam === 'bowl' || (dancing && G.playerRole === 'bowl')) {
        f.diveDustFired = false;
        moveFielderCapped(root, f.homeX, f.homeZ, MAX_FIELDER_JOG, simDt);
        root.lookAt(0, 0, nearStumpZ - 1.5);
        poseRig(f.rig, 'dance', t + i * 0.42, simDt, {});
        continue;
      }
      if (G.phase === 'result') {
        f.diveDustFired = false;
        root.lookAt(0, 0, nearStumpZ - 1.5);
        poseRig(f.rig, G.playerRole === 'bat' ? 'dejected' : 'dance', t + i * 0.42, simDt, {});
        continue;
      }

      if (liveHit || catchQte) {
        const distNow = Math.hypot(bx - root.position.x, bz - root.position.z);
        if (i === primaryIdx && !isSix) {
          const tx = THREE.MathUtils.clamp(predX, -7.8, 7.8);
          const tz = THREE.MathUtils.clamp(predZ, farStumpZ - 3.6, nearStumpZ + 2.8);
          moveFielderCapped(root, tx, tz, MAX_FIELDER_SPRINT, simDt);
          root.lookAt(bx, 0, bz);
          const shouldDive = distNow <= MAX_DIVE_REACH && by < 2.2;
          if (shouldDive) {
            f.state = 'dive';
            if (!f.diveDustFired) {
              f.diveDustFired = true;
              spawnDustPuff(root.position.x, root.position.z, 9, 0xe2e8f0);
              internalShake = Math.max(internalShake, 2.5);
            }
            poseRig(f.rig, 'dive_catch', t + i * 0.2, simDt, {});
          } else {
            f.state = 'sprint';
            poseRig(f.rig, 'run', t + i * 0.22, simDt, {});
          }
        } else if (i === backupIdx && !isSix) {
          const bxTgt = THREE.MathUtils.clamp(f.homeX + (predX - f.homeX) * 0.42, -7.8, 7.8);
          const bzTgt = THREE.MathUtils.clamp(f.homeZ + (predZ - f.homeZ) * 0.36, farStumpZ - 3.6, nearStumpZ + 2.8);
          moveFielderCapped(root, bxTgt, bzTgt, MAX_FIELDER_JOG, simDt);
          root.lookAt(bx, 0, bz);
          poseRig(f.rig, 'run', t + i * 0.27, simDt, {});
        } else {
          // Distant fielders hold their zone & pivot toward the ball (no jumping across the ground!)
          const sxTgt = THREE.MathUtils.clamp(f.homeX + Math.sign(bx - f.homeX) * 0.65, -7.8, 7.8);
          moveFielderCapped(root, sxTgt, f.homeZ, 2.4, simDt);
          root.lookAt(bx, 0, bz);
          poseRig(f.rig, 'idle', t + i * 0.35, simDt, {});
        }
      } else {
        f.diveDustFired = false;
        const dHome = moveFielderCapped(root, f.homeX, f.homeZ, MAX_FIELDER_JOG, simDt);
        if (dHome > 0.45) {
          root.lookAt(f.homeX, 0, f.homeZ);
          poseRig(f.rig, 'run', t + i * 0.31, simDt, {});
        } else {
          f.state = 'home';
          root.lookAt(0, 0, nearStumpZ - 1.2);
          poseRig(f.rig, 'idle', t + i * 0.37, simDt, {});
        }
      }
    }
  }

  function renderFrame(G, pChar, rChar, dt, t) {
    if (disposed || !G) return;

    const wallNow = performance.now();
    const rawWallDt = (wallNow - lastWallNow) / 1000;
    lastWallNow = wallNow;
    if (rawWallDt > 0.001 && rawWallDt < 0.5) {
      const instFps = Math.min(240, 1 / rawWallDt);
      smoothedFps = smoothedFps * 0.90 + instFps * 0.10;
    }

    const isPausedFrame = Number.isFinite(dt) && dt === 0;
    const realDt = isPausedFrame ? 0 : THREE.MathUtils.clamp(Number.isFinite(dt) ? dt : 0.016, 0.001, 0.05);
    if (!isPausedFrame) frozenAnimTime = Number.isFinite(t) ? t : wallNow * 0.001;
    const time = frozenAnimTime;

    // Decay impact & finisher camera effects smoothly (paused cleanly when realDt === 0)
    if (realDt > 0) {
      if (internalShake > 0) internalShake = Math.max(0, internalShake - realDt * 24);
      if (bloomPulse > 0) bloomPulse *= Math.exp(-realDt * 4.5);
      if (fovPunch > 0) fovPunch *= Math.exp(-realDt * 5.2);
      if (finisherCamTimer > 0) finisherCamTimer = Math.max(0, finisherCamTimer - realDt);
    }

    // Hitstop timer freezes action simulation briefly while shake & bloom stay alive
    let inHitstop = false;
    if (hitstopTimer > 0 && realDt > 0) {
      hitstopTimer = Math.max(0, hitstopTimer - realDt);
      inHitstop = true;
    }
    const simDt = (isPausedFrame || inHitstop) ? 0 : realDt;
    const worldDt = isPausedFrame ? 0 : (inHitstop ? realDt * 0.08 : realDt);

    // Rebuild hero/rival cast only when captain/rival/role changes
    const castKey = `${pChar?.id || ''}|${rChar?.id || ''}|${G.playerRole || 'bat'}`;
    if (castKey !== prevCastKey) {
      prevCastKey = castKey;
      rebuildCast(pChar, rChar, G.playerRole || 'bat');
    }

    // Detect phase & flash rising edges for automatic juice
    if (G.phase !== prevPhase) {
      if (G.phase === 'kalesh') {
        burstConfetti(0, 2.0, 0, 12);
        internalShake = Math.max(internalShake, 5.0);
      } else if (G.phase === 'result') {
        resultFireworkTimer = 0.15;
      }
      if (G.phase === 'ready' || G.phase === 'title') {
        prevBounced = false;
        throwAutoFiredForHit = false;
        throwState.active = false;
        throwBall.visible = false;
      } else if (G.phase === 'post_ball' && !throwAutoFiredForHit && G.ball && G.hitZone && G.umpirePose !== 'six') {
        throwAutoFiredForHit = true;
        triggerFielderThrow(G.playerRole === 'bat' ? 'near' : 'far', tmpBallPos.x, tmpBallPos.z);
      }
      prevPhase = G.phase;
    }

    const curFlash = G.flash || 0;
    if (curFlash > 0.35 && curFlash > prevFlash + 0.12) {
      bloomPulse = Math.max(bloomPulse, reducedFlash ? 0.06 : 0.28);
      fovPunch = Math.max(fovPunch, reducedFlash ? 1.5 : 4.2);
    }
    prevFlash = curFlash;

    // Periodic celebration fireworks outside the cage during Result phase
    if (G.phase === 'result' && !reducedFlash) {
      resultFireworkTimer -= realDt;
      if (resultFireworkTimer <= 0) {
        resultFireworkTimer = 1.05 + Math.random() * 0.65;
        const side = fireworkIdx % 3;
        const fx = side === 0 ? (-15 - Math.random() * 6) : (side === 1 ? (15 + Math.random() * 6) : (Math.random() - 0.5) * 18);
        const fz = side === 2 ? (-19 - Math.random() * 6) : (-12 - Math.random() * 8);
        const fy = 12.5 + Math.random() * 5.0;
        const col = FIREWORK_COLORS[fireworkIdx % FIREWORK_COLORS.length];
        fireworkIdx++;
        triggerFirework(fx, fy, fz, col);
      }
    }

    const isBat = G.playerRole !== 'bowl';
    const dancing = Boolean(G.danceMode || G.phase === 'result');
    const exciting = Boolean(dancing || G.phase === 'hit_flight' || G.phase === 'kalesh' || G.phase === 'catch_qte' || G.finisherPose || finisherCamTimer > 0);

    // Position batter & bowler accurately in real meters along the pitch
    const batZ = nearStumpZ - 0.72;
    const cpuBatZ = farStumpZ + 0.95;
    const bowlRunProg = G.bowlerProg || 0;

    if (G.phase === 'kalesh') {
      heroRig.root.position.set(-0.92, 0, 0.2);
      heroRig.root.rotation.y = Math.PI / 2;
      rivalRig.root.position.set(0.92, 0, 0.2);
      rivalRig.root.rotation.y = -Math.PI / 2;
    } else if (isBat) {
      const batActive = (G.swingAnim || 0) > 0 || G.finisherPose === 'bat';
      const targetBatX = -0.23 + (batActive ? (G.shotDir || 0) * 0.15 : 0);
      heroRig.root.position.x = simDt > 0 ? THREE.MathUtils.lerp(heroRig.root.position.x, targetBatX, 1 - Math.exp(-simDt * 12)) : targetBatX;
      heroRig.root.position.z = batZ;
      heroRig.root.rotation.y = Math.PI; // facing bowler down pitch
      rivalRig.root.position.set(0.42, 0, farStumpZ - 1.35 + bowlRunProg * 2.1);
      rivalRig.root.rotation.y = 0; // facing batter
    } else {
      const cpuBatActive = (G.cpuSwingAnim || 0) > 0 || G.finisherPose === 'bat';
      const targetCpuX = 0.23 - (cpuBatActive ? (G.cpuShotDir || 0) * 0.14 : 0);
      rivalRig.root.position.x = simDt > 0 ? THREE.MathUtils.lerp(rivalRig.root.position.x, targetCpuX, 1 - Math.exp(-simDt * 12)) : targetCpuX;
      rivalRig.root.position.z = cpuBatZ;
      rivalRig.root.rotation.y = 0;
      heroRig.root.position.set(0.42, 0, nearStumpZ + 0.65 - bowlRunProg * 2.1);
      heroRig.root.rotation.y = Math.PI;
    }

    // Animate hero & rival poses via characters3d.js (with finisher poses & speed-matched timeScale)
    const swingAnim = G.swingAnim || 0;
    const speedTs = G.bowlType === 'spin' ? 0.94 : (G.bowlType === 'fast' || G.bowlType === 'york' ? 1.12 : 1.0);
    const shotOpts = { swingAnim, shotDir: G.shotDir || 0, loft: Boolean(G.loft), timeScale: G.loft ? 1.1 : 1.0 };
    const finisherPose = G.finisherPose === 'bat' || G.finisherPose === 'bowl' ? G.finisherPose : null;
    const activeFinisherColor = Number.isFinite(G.finisherColor) ? G.finisherColor : finisherColorHex;
    const finisherBatOpts = {
      swingAnim,
      shotDir: G.shotDir || 0,
      loft: Boolean(G.loft),
      finisherColor: activeFinisherColor,
      timeScale: 1.15
    };
    const finisherBowlOpts = { finisherColor: activeFinisherColor, timeScale: 1.15 };
    if (Number.isFinite(G.finisherProg)) {
      finisherBatOpts.finisherProg = G.finisherProg;
      finisherBowlOpts.finisherProg = G.finisherProg;
    }

    if (G.phase === 'kalesh') {
      poseRig(heroRig, 'kalesh', time, simDt, {});
      poseRig(rivalRig, 'kalesh', time + 0.55, simDt, {});
    } else if (G.heroEmote || G.rivalEmote || G.celebTeam) {
      // Strict team-only celebrations: winner celebrates with signature emote, loser slumps ('dejected')!
      const batWins = G.celebTeam === 'bat';
      const bowlWins = G.celebTeam === 'bowl';
      const heroPose = G.heroEmote
        || (batWins ? (isBat ? 'dance' : 'dejected') : (bowlWins ? (isBat ? 'dejected' : 'dance') : (isBat ? 'idle_bat' : 'idle')));
      const rivalPose = G.rivalEmote
        || (batWins ? (isBat ? 'dejected' : 'dance') : (bowlWins ? (isBat ? 'dance' : 'dejected') : (isBat ? 'idle' : 'idle_bat')));
      poseRig(heroRig, heroPose, time, simDt, {});
      poseRig(rivalRig, rivalPose, time + 0.35, simDt, {});
    } else if (G.phase === 'result') {
      const heroWon = Boolean(G.matchWon);
      poseRig(heroRig, heroWon ? (G.heroEmote || 'dance') : 'dejected', time, simDt, {});
      poseRig(rivalRig, heroWon ? 'dejected' : (G.rivalEmote || 'dance'), time + 0.45, simDt, {});
    } else if (dancing) {
      poseRig(heroRig, 'dance', time, simDt, {});
      poseRig(rivalRig, 'dejected', time + 0.45, simDt, {});
    } else if (isBat) {
      const batPose = finisherPose === 'bat' ? 'finisher_bat' : (swingAnim > 0 ? 'swing' : 'idle_bat');
      poseRig(heroRig, batPose, time, simDt, finisherPose === 'bat' ? finisherBatOpts : shotOpts);
      const bowlPose = finisherPose === 'bowl'
        ? 'finisher_bowl'
        : (G.phase === 'bowling_run' ? 'bowl_run' : (G.phase === 'ball_flight' ? 'bowl_release' : 'idle'));
      poseRig(rivalRig, bowlPose, time, simDt, finisherPose === 'bowl' ? finisherBowlOpts : { timeScale: speedTs });
    } else {
      const bowlPose = finisherPose === 'bowl'
        ? 'finisher_bowl'
        : (G.phase === 'bowling_run' ? 'bowl_run' : (G.phase === 'ball_flight' ? 'bowl_release' : 'idle'));
      poseRig(heroRig, bowlPose, time, simDt, finisherPose === 'bowl' ? finisherBowlOpts : { timeScale: speedTs });
      const cpuSwingActive = (G.cpuSwingAnim || 0) > 0;
      const isCpuSwing = cpuSwingActive || G.phase === 'hit_flight' || G.phase === 'catch_qte';
      const cpuBatPose = finisherPose === 'bat' ? 'finisher_bat' : (isCpuSwing ? 'swing' : 'idle_bat');
      poseRig(rivalRig, cpuBatPose, time, simDt, finisherPose === 'bat' ? finisherBatOpts : {
        swingAnim: cpuSwingActive ? G.cpuSwingAnim : (isCpuSwing ? Math.max(0.08, prevBatSwing) : 0),
        shotDir: Number.isFinite(G.cpuShotDir) ? G.cpuShotDir : 0,
        loft: Boolean(G.cpuLoft || G.hitOutcome === 6 || G.phase === 'catch_qte'),
        timeScale: speedTs
      });
    }
    prevBatSwing = (G.phase === 'hit_flight' || G.phase === 'catch_qte')
      ? Math.max(0.06, prevBatSwing - simDt)
      : 0.34;

    // Hide hero head cleanly during First-Person View (FPV) to prevent mesh clipping
    const hideHeadForFpv = cameraPreset === 'fpv' && G.phase !== 'title' && G.phase !== 'toss' && G.phase !== 'result' && G.phase !== 'kalesh';
    if (heroRig && heroRig.head) heroRig.head.visible = !hideHeadForFpv;

    // Umpire pose
    let umpPose = 'idle';
    if (G.umpirePose === 'out') umpPose = 'ump_out';
    else if (G.umpirePose === 'six') umpPose = 'ump_six';
    else if (G.umpirePose === 'four') umpPose = 'ump_four';
    else if (G.umpirePose === 'wide') umpPose = 'ump_wide';
    poseRig(umpRig, umpPose, time, simDt, {});

    // Toss spinning bat (Geela vs Sookha)
    if (world.tossBat) {
      world.tossBat.visible = G.phase === 'toss';
      if (world.tossBat.visible) {
        world.tossBat.rotation.x = time * 4.8;
        world.tossBat.rotation.z = Math.sin(time * 2.1) * 0.24;
        world.tossBat.position.y = 3.1 + Math.abs(Math.sin(time * 3.0)) * 0.85;
      }
    }

    // Sync 3D Ball position from normalized game physics [x:-1..1, y:0..3, z:0..1]
    const ballData = G.ball || {};
    const showBall = Boolean(ballData.active || G.phase === 'ball_flight' || G.phase === 'hit_flight');

    if (world.ball) {
      world.ball.visible = showBall;
      if (showBall) {
        const bx = (ballData.x || 0) * 5.6;
        const by = Math.max(0.12, (ballData.y || 0) * 1.9);
        const bz = (nearStumpZ - 0.15) - (ballData.z || 0) * (pitchSpan - 0.3);
        tmpBallPos.set(bx, by, bz);

        world.ball.position.copy(tmpBallPos);
        if (simDt > 0) {
          const spinMul = G.bowlType === 'spin' ? 28 : 18;
          world.ball.rotation.x += simDt * spinMul;
          world.ball.rotation.z += simDt * (G.bowlType === 'spin' ? 22 : 11);

          // Automatically trigger turf dust puff when ball bounces!
          if (ballData.bounced && !prevBounced) {
            spawnDustPuff(bx, bz, 8, 0xe2e8f0);
          }
          prevBounced = Boolean(ballData.bounced);

          pushTrailPoint(tmpBallPos);
        }

        // Dynamic trail tint matching shot energy (preserve world special VFX palettes!)
        if (G.phase === 'hit_flight') {
          if (G.hitOutcome === 6) activeTrailColor.copy(trailColorSix);
          else if (G.hitOutcome === 4) activeTrailColor.copy(trailColorFour);
          else if (G.hitOutcome === 'W') activeTrailColor.copy(trailColorWkt);
          else activeTrailColor.copy(trailColorNormal);
        } else {
          activeTrailColor.copy(trailColorNormal);
        }

        for (let i = 0; i < trailCap; i++) {
          const sp = trailMeshes[i];
          if (i < trailLen) {
            const idx = (trailHead + i) % trailCap;
            sp.visible = true;
            sp.position.copy(trailBuf[idx]);
            if (activeBallVfx === 'normal' && sp.material && sp.material.color) {
              sp.material.color.copy(activeTrailColor);
            }
          } else {
            sp.visible = false;
          }
        }
      } else {
        if (G.phase !== 'hit_flight') prevBounced = false;
        clearTrail();
      }
    }

    // Fielders react dynamically to ball flight & celebrations
    updateFielders(G, showBall, dancing, simDt, time);

    // Pitch aim reticle (bowling) & sweet-spot timing ring (batting)
    if (world.aimRing) {
      world.aimRing.visible = !isBat && G.phase === 'ready';
      if (world.aimRing.visible) {
        const ax = THREE.MathUtils.clamp((G.aimX || 0) * 4.2, -2.4, 2.4);
        const az = THREE.MathUtils.clamp(-2.5 - (G.aimZ || 0) * 5.6, farStumpZ + 0.85, -1.2);
        world.aimRing.position.set(ax, 0.05, az);
        const s = 0.92 + Math.sin(time * 8) * 0.1;
        world.aimRing.scale.set(s, s, 1);
      }
    }

    if (world.sweetRing) {
      world.sweetRing.visible = isBat && G.phase === 'ball_flight' && Boolean(ballData.swingable);
      if (world.sweetRing.visible) {
        const dist = Math.abs((ballData.z || 0) - (ballData.sweetZ ?? 0.1));
        world.sweetRing.position.set((ballData.x || 0) * 5.0, 1.05, nearStumpZ - 1.25);
        const r = THREE.MathUtils.clamp(dist * 4.8, 0.55, 2.1);
        world.sweetRing.scale.set(r, r, 1);
        const ringHex = dist < 0.095 ? 0x34d399 : 0xfacc15;
        if (world.sweetRing.material && world.sweetRing.material.color) {
          world.sweetRing.material.color.setHex(ringHex);
        }
        const halo = world.sweetRing.children && world.sweetRing.children[0];
        if (halo && halo.material && halo.material.color) {
          halo.material.color.setHex(ringHex);
        }
      }
    }

    // Step world animations (frozen cleanly during Pause!)
    if (worldDt > 0) {
      world.step?.(worldDt, time, { exciting, dancing, reducedFlash });
    }

    // Update cinematic camera director
    updateCamera(G, isBat, dancing, showBall, realDt, time);

    if (contextLost) return;

    // Selective bloom modulation + graceful fallback to direct WebGLRenderer
    if (isBloomActive()) {
      const baseStrength = QUALITY_PROFILES[activeQuality].bloomStrength;
      const pulseAdd = reducedFlash ? bloomPulse * 0.25 : bloomPulse;
      bloomPass.strength = Math.min(0.82, baseStrength + pulseAdd);
      renderer.toneMappingExposure = BASE_EXPOSURE + (reducedFlash ? 0 : Math.min(0.06, pulseAdd * 0.22));
      try {
        composer.render();
        return;
      } catch (err) {
        composerFailed = true;
        disposeComposer();
      }
    }

    renderer.toneMappingExposure = BASE_EXPOSURE;
    renderer.render(scene, camera);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    abortAllGlbFetches();
    castAbortCtrl = null;
    window.removeEventListener('resize', resize);
    dom.removeEventListener('webglcontextlost', onContextLost);
    dom.removeEventListener('webglcontextrestored', onContextRestored);

    if (heroRig) {
      scene.remove(heroRig.root);
      disposeRig(heroRig);
      heroRig = null;
    }
    if (rivalRig) {
      scene.remove(rivalRig.root);
      disposeRig(rivalRig);
      rivalRig = null;
    }
    if (umpRig) {
      scene.remove(umpRig.root);
      disposeRig(umpRig);
      umpRig = null;
    }
    for (let i = 0; i < fielders.length; i++) {
      const f = fielders[i];
      if (f && f.rig) {
        scene.remove(f.rig.root);
        disposeRig(f.rig);
        f.rig = null;
      }
    }
    fielders.length = 0;

    scene.remove(throwBall);
    try { throwBallGeo.dispose(); } catch (_) {}
    try { throwBallMat.dispose(); } catch (_) {}

    for (let i = 0; i < fallbackLights.length; i++) {
      const l = fallbackLights[i];
      if (l.shadow && l.shadow.map) {
        try { l.shadow.map.dispose(); } catch (_) {}
        l.shadow.map = null;
      }
      scene.remove(l);
      if (typeof l.dispose === 'function') {
        try { l.dispose(); } catch (_) {}
      }
    }
    fallbackLights.length = 0;

    disposeComposer();
    if (typeof world.dispose === 'function') {
      try { world.dispose(); } catch (_) {}
    }
    try { renderer.dispose(); } catch (_) {}
    if (dom.parentNode === container) container.removeChild(dom);
  }

  return {
    resize,
    burstConfetti,
    triggerFirework,
    triggerHitstop,
    triggerFinisherFX,
    setBallVfx,
    setMap,
    spawnDustPuff,
    triggerFielderThrow,
    triggerGlassSmashFX,
    triggerMonsterSixFX,
    shatterStumps,
    resetStumps,
    setSkyMood,
    setCrowdMood,
    setQuality,
    setCameraPreset,
    setReducedFlash,
    updateScoreboard,
    getPerfStats,
    renderFrame,
    dispose
  };
}
