import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { getMapConfig, buildMapThemeProps, MAP_HERO_PROPS } from '/gali-cricket/maps3d.js';

// ---------- Seeded RNG for Deterministic Craftsmanship ----------
function makeRng(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---------- CanvasTexture Helper (shared untracked factory for maps3d.js) ----------
function makeCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1, srgb = true, maxAniso = 4) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(cv);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

// ---------- Color Helpers for Dynamic Pitch Painting ----------
function hexToRgb(hex) {
  const c = new THREE.Color(hex || '#991b1b');
  return {
    r: Math.round(c.r * 255),
    g: Math.round(c.g * 255),
    b: Math.round(c.b * 255)
  };
}

function shadeHex(hex, factor) {
  const { r, g, b } = hexToRgb(hex);
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v * factor)));
  return `rgb(${clamp(r)},${clamp(g)},${clamp(b)})`;
}

// ---------- Procedural PBR Surface Maps ----------
function createTurfMaps(makeTex) {
  const rng = makeRng(4201);
  const albedo = makeTex(512, 512, (ctx, w, h) => {
    const bands = 2;
    const bw = w / bands;
    for (let b = 0; b < bands; b++) {
      ctx.fillStyle = b % 2 === 0 ? '#0d6b34' : '#138141';
      ctx.fillRect(b * bw, 0, bw, h);
    }
    for (let i = 0; i < 18000; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const v = rng();
      if (v < 0.44) ctx.fillStyle = 'rgba(4, 38, 17, 0.30)';
      else if (v < 0.85) ctx.fillStyle = 'rgba(110, 231, 155, 0.14)';
      else ctx.fillStyle = 'rgba(220, 252, 231, 0.09)';
      ctx.fillRect(x, y, 1.5, 3 + rng() * 2);
    }
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = 'rgba(3, 12, 8, 0.28)';
      ctx.fillRect(rng() * w, rng() * h, 1.5, 1.5);
    }
  }, 4, 6, true, 8);

  const bump = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 11000; i++) {
      const v = 70 + Math.floor(rng() * 116);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, 6, 9, false, 4);

  const roughness = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#d4d4d4';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const r = 18 + rng() * 38;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(155,155,155,0.45)');
      g.addColorStop(1, 'rgba(212,212,212,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 4000; i++) {
      const v = 180 + Math.floor(rng() * 60);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, 4, 6, false, 4);

  return { albedo, bump, roughness };
}

function drawPitchAlbedo(ctx, w, h, surfaceColor = '#991b1b') {
  const rng = makeRng(8812);
  // Pitch mat is 2.85m × 19.6m (z: -9.8..+9.8). Stumps sit at z = ±8.15.
  const farStumpY = 512 - Math.round((8.15 / 9.8) * 512);  // 86
  const nearStumpY = 512 + Math.round((8.15 / 9.8) * 512); // 938
  const creaseOffset = Math.round((1.22 / 19.6) * 1024);   // 64px in front of stumps

  const edgeCol = shadeHex(surfaceColor, 0.78);
  const midCol = shadeHex(surfaceColor, 1.18);
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, edgeCol);
  g.addColorStop(0.08, surfaceColor);
  g.addColorStop(0.5, midCol);
  g.addColorStop(0.92, surfaceColor);
  g.addColorStop(1, edgeCol);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Woven ribbed synthetic mat grain
  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(0, y, w, 1.5);
  }
  for (let x = 0; x < w; x += 6) {
    ctx.fillStyle = 'rgba(0,0,0,0.04)';
    ctx.fillRect(x, 0, 1, h);
  }

  // Stitched outer gold border trim
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.58)';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.setLineDash([]);

  // Scuff / chalk / footmark wear zones near creases & good length
  const wearZones = [
    [w * 0.5, farStumpY + creaseOffset + 25, 110, 95, 0.085],
    [w * 0.5, nearStumpY - creaseOffset - 20, 120, 90, 0.095],
    [w * 0.5, 290, 88, 120, 0.05],
    [w * 0.5, h - 290, 88, 120, 0.05]
  ];
  wearZones.forEach(([cx, cy, rx, ry, alpha]) => {
    for (let i = 0; i < 95; i++) {
      const px = cx + (rng() - 0.5) * rx * 1.4;
      const py = cy + (rng() - 0.5) * ry * 1.4;
      ctx.fillStyle = rng() < 0.72
        ? `rgba(255, 240, 220, ${alpha * (0.4 + rng() * 0.6)})`
        : `rgba(18, 10, 10, ${alpha * 0.9})`;
      ctx.beginPath();
      ctx.ellipse(px, py, 3 + rng() * 14, 2 + rng() * 9, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Crisp outer chalk boundary frame
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
  ctx.lineWidth = 8;
  ctx.strokeRect(22, 16, w - 44, h - 32);

  // Authentic bowling, popping & return creases at both ends
  const drawEnd = (stumpY, dir) => {
    const popY = stumpY + dir * creaseOffset;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.fillRect(w * 0.14, stumpY - 4, w * 0.72, 8);
    ctx.fillRect(16, popY - 6, w - 32, 12);
    ctx.fillRect(w * 0.14, Math.min(stumpY, popY) - 18, 9, Math.abs(popY - stumpY) + 52);
    ctx.fillRect(w * 0.86 - 9, Math.min(stumpY, popY) - 18, 9, Math.abs(popY - stumpY) + 52);
    [-0.18, 0, 0.18].forEach((ox) => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.beginPath();
      ctx.arc(w / 2 + (ox / 2.85) * w, stumpY, 5, 0, Math.PI * 2);
      ctx.fill();
    });
  };
  drawEnd(farStumpY, 1);
  drawEnd(nearStumpY, -1);

  // Center "NIGHT TURF" stadium emblem
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 68, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(250, 204, 21, 0.82)';
  ctx.font = '900 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NIGHT', 0, -4);
  ctx.fillStyle = 'rgba(248, 250, 252, 0.80)';
  ctx.font = '800 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('TURF', 0, 20);
  ctx.restore();
}

function createPitchMaps(makeTex, trackTex, initialColor = '#991b1b') {
  const rng = makeRng(8815);
  const pitchCanvas = document.createElement('canvas');
  pitchCanvas.width = 512;
  pitchCanvas.height = 1024;
  const pitchCtx = pitchCanvas.getContext('2d');
  drawPitchAlbedo(pitchCtx, 512, 1024, initialColor);
  const albedo = trackTex(new THREE.CanvasTexture(pitchCanvas));
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.ClampToEdgeWrapping;
  albedo.wrapT = THREE.ClampToEdgeWrapping;
  albedo.anisotropy = 8;
  albedo.needsUpdate = true;

  const bump = makeTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#7e7e7e';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? '#686868' : '#969696';
      ctx.fillRect(0, y, w, 1.5);
    }
    for (let i = 0; i < 4000; i++) {
      const v = 100 + Math.floor(rng() * 56);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, 1, 1, false, 4);

  const roughness = makeTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#b4b4b4';
    ctx.fillRect(0, 0, w, h);
    [72, h - 72].forEach((cy) => {
      for (let i = 0; i < 45; i++) {
        ctx.fillStyle = 'rgba(235,235,235,0.22)';
        ctx.beginPath();
        ctx.arc(w / 2 + (rng() - 0.5) * 90, cy + (rng() - 0.5) * 70, 5 + rng() * 14, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }, 1, 1, false, 4);

  return {
    albedo,
    bump,
    roughness,
    repaint(colorHex) {
      drawPitchAlbedo(pitchCtx, 512, 1024, colorHex);
      albedo.needsUpdate = true;
    }
  };
}

function createRooftopConcreteMaps(makeTex) {
  const rng = makeRng(2193);
  const albedo = makeTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#1d2636';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(5, 8, 16, 0.72)';
    ctx.lineWidth = 4;
    for (let x = 0; x <= w; x += 128) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y <= h; y += 128) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    for (let i = 0; i < 40; i++) {
      const px = rng() * w;
      const py = rng() * h;
      const r = 24 + rng() * 68;
      const g = ctx.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, rng() < 0.55 ? 'rgba(9, 13, 24, 0.42)' : 'rgba(51, 65, 85, 0.16)');
      g.addColorStop(1, 'rgba(23, 31, 46, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(px - r, py - r, r * 2, r * 2);
    }
    for (let i = 0; i < 5500; i++) {
      const v = rng() < 0.5 ? 12 : 54;
      ctx.fillStyle = `rgba(${v},${v + 6},${v + 18},0.28)`;
      ctx.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, 10, 10, true, 8);

  const roughness = makeTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e0e0e0';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 18; i++) {
      const px = 40 + rng() * (w - 80);
      const py = 40 + rng() * (h - 80);
      const rx = 26 + rng() * 64;
      const ry = 20 + rng() * 52;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rng() * Math.PI);
      const g = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
      g.addColorStop(0, 'rgba(20, 20, 20, 0.94)');
      g.addColorStop(0.65, 'rgba(40, 40, 40, 0.74)');
      g.addColorStop(1, 'rgba(224, 224, 224, 0)');
      ctx.scale(1, ry / rx);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }, 8, 8, false, 4);

  return { albedo, roughness };
}

function createNetTexture(makeTex) {
  return makeTex(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round';
    const step = 32;
    ctx.strokeStyle = 'rgba(110, 231, 183, 0.28)';
    ctx.lineWidth = 4.5;
    for (let i = -h; i < w + h; i += step) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i, h); ctx.lineTo(i + h, 0); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(167, 243, 208, 0.62)';
    ctx.lineWidth = 1.6;
    for (let i = -h; i < w + h; i += step) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i, h); ctx.lineTo(i + h, 0); ctx.stroke();
    }
  }, 14, 5, true, 8);
}

function createHoardingTexture(makeTex, title, sub, bg1, bg2, accent, tag = 'SPONSOR') {
  return makeTex(1024, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, bg1);
    g.addColorStop(1, bg2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let x = -120; x < w + 240; x += 86) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 38, 0);
      ctx.lineTo(x - 66, h);
      ctx.lineTo(x - 104, h);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = accent;
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, w - 48, h - 48);

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(38, 34, 150, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#090d16';
    ctx.font = '900 18px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tag, 113, 56);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 88px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 12;
    ctx.fillText(title, w / 2, 146, w - 90);
    ctx.shadowBlur = 0;

    ctx.fillStyle = accent;
    ctx.font = '800 40px system-ui, -apple-system, sans-serif';
    ctx.fillText(sub, w / 2, 212, w - 90);
  }, 1, 1, true, 8);
}

function createBallMaps(makeTex) {
  const rng = makeRng(771);
  const albedo = makeTex(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#bef264');
    g.addColorStop(0.5, '#d9f900');
    g.addColorStop(1, '#a3e635');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 4500; i++) {
      ctx.fillStyle = rng() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.10)';
      ctx.fillRect(rng() * w, rng() * h, 2, 2);
    }
    const drawSeam = (cx) => {
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(cx, h * 0.5, h * 0.44, -1.18, 1.18);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(203,213,225,0.8)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(cx, h * 0.5, h * 0.44, -1.18, 1.18);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    drawSeam(w * 0.25);
    ctx.save();
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    drawSeam(w * 0.25);
    ctx.restore();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.fillRect(0, h * 0.46, w, 3);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fillRect(0, h * 0.48, w, 10);
  }, 1, 1, true, 4);

  const bump = makeTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3500; i++) {
      const v = 90 + Math.floor(rng() * 80);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, 1, 1, false, 2);

  return { albedo, bump };
}

function createSoftGlowSpriteTex(makeTex, inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.45)') {
  return makeTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, inner);
    g.addColorStop(0.28, mid);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 1, 1, true, 1);
}

function createTossFaceTexture(makeTex, isWet) {
  const rng = makeRng(isWet ? 901 : 402);
  return makeTex(256, 768, (ctx, w, h) => {
    if (isWet) {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#0f2544');
      g.addColorStop(0.5, '#1d4ed8');
      g.addColorStop(1, '#0b1e38');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 55; i++) {
        ctx.fillStyle = rng() < 0.5 ? 'rgba(186,230,253,0.22)' : 'rgba(56,189,248,0.34)';
        ctx.beginPath();
        ctx.ellipse(20 + rng() * (w - 40), 20 + rng() * (h - 40), 3 + rng() * 10, 6 + rng() * 20, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 10;
      ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.save();
      ctx.translate(w / 2, h * 0.5);
      ctx.fillStyle = '#e0f2fe';
      ctx.font = '900 54px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GEELA', 0, -8);
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '800 28px system-ui, sans-serif';
      ctx.fillText('WET SIDE', 0, 32);
      ctx.restore();
    } else {
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, '#d7a86e');
      g.addColorStop(0.5, '#f0d098');
      g.addColorStop(1, '#cfa064');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let x = 8; x < w; x += 10) {
        ctx.strokeStyle = `rgba(120, 72, 24, ${0.12 + rng() * 0.14})`;
        ctx.lineWidth = 2 + rng() * 2;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(x + (rng() - 0.5) * 14, h * 0.35, x + (rng() - 0.5) * 14, h * 0.7, x, h);
        ctx.stroke();
      }
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 10;
      ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.save();
      ctx.translate(w / 2, h * 0.5);
      ctx.fillStyle = '#451a03';
      ctx.font = '900 48px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SOOKHA', 0, -8);
      ctx.fillStyle = '#92400e';
      ctx.font = '800 28px system-ui, sans-serif';
      ctx.fillText('DRY SIDE', 0, 32);
      ctx.restore();
    }
  }, 1, 1, true, 4);
}

// ---------- Procedural Night Environment Map (PMREM) ----------
function createNightEnvironment(renderer) {
  let pmrem = null;
  let envScene = null;
  try {
    pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0b122c);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshBasicMaterial({ color: 0x0b4a26 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -4;
    envScene.add(floor);

    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(18, 18, 4.5, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x2b1d42, side: THREE.BackSide })
    );
    envScene.add(band);

    const panelGeo = new THREE.PlaneGeometry(5, 2.6);
    const panelMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.8, 2.1), side: THREE.DoubleSide });
    [[-10, 8, -10], [10, 8, -10], [-10, 8, 10], [10, 8, 10]].forEach(([x, y, z]) => {
      const p = new THREE.Mesh(panelGeo, panelMat);
      p.position.set(x, y, z);
      p.lookAt(0, 0, 0);
      envScene.add(p);
    });

    const rimA = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 2),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 0.35, 1.8), side: THREE.DoubleSide })
    );
    rimA.position.set(-14, 3, -2);
    rimA.lookAt(0, 0, 0);
    envScene.add(rimA);

    const rimB = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 2),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 1.1, 1.6), side: THREE.DoubleSide })
    );
    rimB.position.set(14, 3, 2);
    rimB.lookAt(0, 0, 0);
    envScene.add(rimB);

    const rt = pmrem.fromScene(envScene, 0.04);
    return { envRT: rt, envTex: rt.texture };
  } catch {
    return { envRT: null, envTex: null };
  } finally {
    if (pmrem) {
      try { pmrem.dispose(); } catch (_) {}
    }
    if (envScene) {
      const gSet = new Set();
      const mSet = new Set();
      envScene.traverse((obj) => {
        if (obj.geometry) gSet.add(obj.geometry);
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => mSet.add(m));
          else mSet.add(obj.material);
        }
      });
      gSet.forEach((g) => g.dispose());
      mSet.forEach((m) => m.dispose());
    }
  }
}

// ---------- Sky Mood Presets ----------
const SKY_MOODS = {
  night: {
    zenith: 0x030715,
    mid: 0x0b173c,
    horizon: 0x261d42,
    haze: 0xf59e0b,
    cloudCol: 0x1e2c52,
    moonCol: 0xfff8dc,
    moonHalo: 0x818cf8,
    fog: 0x091128,
    fogDensity: 0.0112,
    hemiSky: 0x88a8ff,
    hemiGround: 0x0e4427,
    hemiInt: 0.72,
    keyCol: 0xfff3d4,
    keyInt: 2.05,
    rimCol: 0x7c3aed,
    rimInt: 0.9,
    flCol: 0xfff0c2,
    beamCol: 0xfde68a,
    flInt: 46
  },
  classic: {
    zenith: 0x0d0b24,
    mid: 0x221840,
    horizon: 0x4b243c,
    haze: 0xfb923c,
    cloudCol: 0x3b2646,
    moonCol: 0xffe8b5,
    moonHalo: 0xf59e0b,
    fog: 0x16112b,
    fogDensity: 0.0118,
    hemiSky: 0xfdba74,
    hemiGround: 0x143e25,
    hemiInt: 0.76,
    keyCol: 0xffe4b5,
    keyInt: 2.0,
    rimCol: 0xc084fc,
    rimInt: 0.85,
    flCol: 0xffdf9e,
    beamCol: 0xfdba74,
    flInt: 48
  },
  final: {
    zenith: 0x0e041f,
    mid: 0x2a0c4a,
    horizon: 0x52164e,
    haze: 0xfacc15,
    cloudCol: 0x421a5c,
    moonCol: 0xfef08a,
    moonHalo: 0xc084fc,
    fog: 0x1b0933,
    fogDensity: 0.0112,
    hemiSky: 0xc4b5fd,
    hemiGround: 0x143f26,
    hemiInt: 0.78,
    keyCol: 0xfff1c2,
    keyInt: 2.15,
    rimCol: 0xe879f9,
    rimInt: 1.05,
    flCol: 0xfef08a,
    beamCol: 0xfacc15,
    flInt: 52
  }
};

// ---------- Ball VFX Presets ----------
const BALL_VFX_PRESETS = {
  normal: {
    ballColor: 0xffffff,
    emissive: 0xa3e635,
    emissiveIntensity: 0.34,
    auraVisible: false,
    auraColor: 0xfacc15,
    auraOpacity: 0,
    trailInner: 0xfef08a,
    trailOuter: 0xfacc15,
    trailOpacity: 0.62,
    trailScale: 1.0,
    sparkA: [1.0, 0.94, 0.54],
    sparkB: [0.98, 0.8, 0.08]
  },
  fire: {
    ballColor: 0xffedd5,
    emissive: 0xff4500,
    emissiveIntensity: 1.38,
    auraVisible: true,
    auraColor: 0xff5500,
    auraOpacity: 0.42,
    trailInner: 0xfff3b0,
    trailOuter: 0xf97316,
    trailOpacity: 0.82,
    trailScale: 1.35,
    sparkA: [1.9, 0.95, 0.16],
    sparkB: [1.65, 0.24, 0.04]
  },
  ice: {
    ballColor: 0xe0f2fe,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.34,
    auraVisible: true,
    auraColor: 0x38bdf8,
    auraOpacity: 0.40,
    trailInner: 0xe0f2fe,
    trailOuter: 0x0284c7,
    trailOpacity: 0.80,
    trailScale: 1.32,
    sparkA: [1.35, 1.85, 2.1],
    sparkB: [0.18, 1.15, 1.95]
  },
  gold: {
    ballColor: 0xfef9c3,
    emissive: 0xfacc15,
    emissiveIntensity: 1.44,
    auraVisible: true,
    auraColor: 0xfbbf24,
    auraOpacity: 0.44,
    trailInner: 0xffffff,
    trailOuter: 0xf59e0b,
    trailOpacity: 0.84,
    trailScale: 1.4,
    sparkA: [2.05, 1.82, 0.52],
    sparkB: [1.75, 1.12, 0.08]
  }
};

// ---------- Procedural GLSL Sky Dome ----------
function createSkyDome(initialMood, trackGeo, trackMat) {
  const m = SKY_MOODS[initialMood] || SKY_MOODS.night;
  const uniforms = {
    uTime: { value: 0 },
    uZenith: { value: new THREE.Color(m.zenith) },
    uMid: { value: new THREE.Color(m.mid) },
    uHorizon: { value: new THREE.Color(m.horizon) },
    uHaze: { value: new THREE.Color(m.haze) },
    uCloudCol: { value: new THREE.Color(m.cloudCol) },
    uMoonCol: { value: new THREE.Color(m.moonCol) },
    uMoonHalo: { value: new THREE.Color(m.moonHalo) },
    uMoonDir: { value: new THREE.Vector3(-0.34, 0.36, -0.87).normalize() }
  };

  const mat = trackMat(new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uHaze;
      uniform vec3 uCloudCol;
      uniform vec3 uMoonCol;
      uniform vec3 uMoonHalo;
      uniform vec3 uMoonDir;
      varying vec3 vDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 3; i++) {
          v += a * noise(p);
          p = rot * p * 2.07;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float elev = clamp(d.y, 0.0, 1.0);

        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.34, elev));
        col = mix(col, uZenith, smoothstep(0.24, 0.90, elev));

        float cityGlow = pow(max(1.0 - elev, 0.0001), 6.2);
        col += uHaze * cityGlow * 0.24;

        float azim = atan(d.x, d.z);
        float cityWave = 0.72 + 0.28 * sin(azim * 5.0 + 1.1) * cos(azim * 3.0);
        col += uHaze * pow(max(1.0 - abs(d.y + 0.02), 0.0001), 16.0) * 0.14 * cityWave;

        if (d.y > 0.04) {
          vec2 starGrid = d.xz / (d.y + 0.38) * 145.0;
          vec2 cell = floor(starGrid);
          vec2 gv = fract(starGrid) - 0.5;
          float r = hash21(cell);
          if (r > 0.983) {
            float dist = length(gv);
            float twinkle = 0.58 + 0.42 * sin(uTime * (1.8 + fract(r * 41.3) * 2.8) + r * 80.0);
            float starSize = mix(0.08, 0.17, fract(r * 17.7));
            float brightness = (1.0 - smoothstep(0.01, starSize, dist)) * twinkle;
            vec3 starTint = mix(vec3(0.78, 0.88, 1.0), vec3(1.0, 0.94, 0.76), fract(r * 29.1));
            col += starTint * brightness * smoothstep(0.04, 0.28, d.y) * 1.18;
          }
        }

        if (d.y > 0.02) {
          vec2 cloudUv = d.xz / (d.y + 0.22) * 1.65;
          cloudUv += vec2(uTime * 0.014, uTime * 0.006);
          float c1 = fbm(cloudUv);
          float c2 = fbm(cloudUv * 1.9 - vec2(uTime * 0.010, 0.0));
          float density = smoothstep(0.46, 0.78, c1 * 0.7 + c2 * 0.35);
          float cloudFade = smoothstep(0.02, 0.20, d.y) * (1.0 - smoothstep(0.65, 0.98, d.y) * 0.35);
          float moonLit = pow(max(dot(d, uMoonDir), 0.0001), 4.0);
          vec3 cloudShade = mix(uCloudCol, uHaze * 0.55 + uCloudCol, cityGlow * 0.65);
          cloudShade += uMoonHalo * moonLit * 0.22;
          col = mix(col, cloudShade, density * cloudFade * 0.52);
        }

        float md = dot(d, uMoonDir);
        float halo = pow(max(md, 0.0001), 22.0) * 0.28 + pow(max(md, 0.0001), 240.0) * 0.45;
        col += uMoonHalo * halo;

        float moonDisc = smoothstep(0.99835, 0.9988, md);
        if (moonDisc > 0.0) {
          vec3 shadowDir = normalize(uMoonDir + vec3(0.024, 0.018, 0.0));
          float cutout = smoothstep(0.99842, 0.99888, dot(d, shadowDir));
          float crescent = clamp(moonDisc - cutout * 0.96, 0.0, 1.0);
          col += uMoonHalo * moonDisc * 0.14;
          col += uMoonCol * crescent * 1.45;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `
  }));

  const mesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(158, 36, 22)), mat);
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

// ---------- Volumetric Additive Light Cone Shader ----------
function createVolumetricBeamMat(hexColor, trackMat) {
  return trackMat(new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(hexColor) },
      uOpacity: { value: 0.085 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        float edge = pow(max(abs(dot(normalize(vNormalV), normalize(vViewDir))), 0.0), 1.65);
        float axial = smoothstep(0.0, 0.45, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));
        float alpha = edge * axial * uOpacity;
        gl_FragColor = vec4(uColor * alpha, alpha);
      }
    `
  }));
}

// ---------- Optional Zero-404 Blender Wave 3/4 Hero Landmark Props ----------
const GLTF_LOADER_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';
const MODELS_MANIFEST_URL = '/gali-cricket/models/manifest.json';
const HERO_PROP_ID_RE = /^[a-z0-9_-]+$/i;
const HERO_PROP_TEX_KEYS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'bumpMap', 'alphaMap', 'aoMap', 'lightMap'];

let cachedPropsManifestPromise = null;
let cachedGltfLoaderPromise = null;

function fetchPropsManifestOnce() {
  if (cachedPropsManifestPromise) return cachedPropsManifestPromise;
  if (typeof fetch !== 'function') {
    cachedPropsManifestPromise = Promise.resolve(new Set());
    return cachedPropsManifestPromise;
  }
  cachedPropsManifestPromise = fetch(MODELS_MANIFEST_URL, { cache: 'default' })
    .then((res) => (res && res.ok ? res.json() : null))
    .then((data) => {
      const out = new Set();
      if (data && Array.isArray(data.props)) {
        for (const id of data.props) {
          if (typeof id === 'string' && HERO_PROP_ID_RE.test(id)) {
            out.add(id);
          }
        }
      }
      return out;
    })
    .catch(() => new Set());
  return cachedPropsManifestPromise;
}

function getSharedGltfLoader() {
  if (cachedGltfLoaderPromise) return cachedGltfLoaderPromise;
  cachedGltfLoaderPromise = import(GLTF_LOADER_URL)
    .then((mod) => new mod.GLTFLoader())
    .catch(() => {
      cachedGltfLoaderPromise = null;
      return null;
    });
  return cachedGltfLoaderPromise;
}

function disposeObjectTree(root) {
  if (!root) return;
  const geos = new Set();
  const mats = new Set();
  const texs = new Set();
  root.traverse((obj) => {
    if (obj.geometry) geos.add(obj.geometry);
    if (obj.material) {
      const list = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of list) {
        if (!m) continue;
        mats.add(m);
        for (const k of HERO_PROP_TEX_KEYS) {
          if (m[k] && m[k].isTexture) texs.add(m[k]);
        }
      }
    }
  });
  texs.forEach((tx) => {
    try {
      if (tx.source && tx.source.data && typeof tx.source.data.close === 'function') {
        tx.source.data.close();
      }
    } catch (_) {}
    try { tx.dispose(); } catch (_) {}
  });
  mats.forEach((m) => { try { m.dispose(); } catch (_) {} });
  geos.forEach((g) => { try { g.dispose(); } catch (_) {} });
}

// ---------- Main Exported World Factory ----------
export function createWorld3D(scene, renderer, options = {}) {
  let activeQuality = options.quality || 'high';
  let activeMood = SKY_MOODS[options.mood] ? options.mood : 'night';
  let activeMapId = null;
  let activePuddleOpacity = 0.45;
  let activeBallVfx = 'normal';
  let currentTheme = null;
  let currentMapLabel = 'SHANTI NAGAR CUP • NIGHT TURF';
  let heroPropsEnabled = options.heroProps !== false;
  let heroPropOverrideSet = null;
  let heroPropGroup = null;
  let heroPropLoadedId = null;
  let heroPropGen = 0;
  let disposed = false;

  // Resource tracking Sets for leak-free dispose()
  const geoSet = new Set();
  const matSet = new Set();
  const texSet = new Set();
  const worldRoot = new THREE.Group();
  worldRoot.name = 'gali_world_root';
  scene.add(worldRoot);

  const trackGeo = (g) => { if (g) geoSet.add(g); return g; };
  const trackMat = (m) => { if (m) matSet.add(m); return m; };
  const trackTex = (t) => { if (t) texSet.add(t); return t; };
  const makeWorldTex = (w, h, drawFn, rx = 1, ry = 1, srgb = true, maxAniso = 4) =>
    trackTex(makeCanvasTex(w, h, drawFn, rx, ry, srgb, maxAniso));

  const moodTarget = { ...SKY_MOODS[activeMood] };
  const baseBeamColor = new THREE.Color(moodTarget.beamCol);
  const baseFlColor = new THREE.Color(moodTarget.flCol);
  const baseFlInt = { value: moodTarget.flInt };
  const finisherFlareColor = new THREE.Color(0xf97316);
  let finisherFlareTimer = 0;

  // 1. Procedural Night Environment Reflection Map (PMREM — retain envRT for disposal!)
  let { envRT, envTex } = createNightEnvironment(renderer);
  if (envTex) {
    scene.environment = envTex;
    if ('environmentIntensity' in scene) scene.environmentIntensity = 0.85;
  }

  scene.background = new THREE.Color(moodTarget.fog);
  scene.fog = new THREE.FogExp2(moodTarget.fog, moodTarget.fogDensity);

  // 2. Sky Dome
  const sky = createSkyDome(activeMood, trackGeo, trackMat);
  worldRoot.add(sky.mesh);

  // 3. Lighting Rig (floodlights + moonlight + turf bounce)
  const hemi = new THREE.HemisphereLight(moodTarget.hemiSky, moodTarget.hemiGround, moodTarget.hemiInt);
  worldRoot.add(hemi);

  const keyLight = new THREE.DirectionalLight(moodTarget.keyCol, moodTarget.keyInt);
  keyLight.position.set(13, 22, 11);
  keyLight.castShadow = activeQuality !== 'eco';
  keyLight.shadow.mapSize.set(activeQuality === 'ultra' ? 2048 : 1024, activeQuality === 'ultra' ? 2048 : 1024);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 62;
  keyLight.shadow.camera.left = -18;
  keyLight.shadow.camera.right = 18;
  keyLight.shadow.camera.top = 20;
  keyLight.shadow.camera.bottom = -20;
  keyLight.shadow.bias = -0.0007;
  keyLight.shadow.normalBias = 0.025;
  worldRoot.add(keyLight);

  const rimLight = new THREE.DirectionalLight(moodTarget.rimCol, moodTarget.rimInt);
  rimLight.position.set(-15, 13, -17);
  worldRoot.add(rimLight);

  const flPositions = [
    [-9.65, 11.4, -14.25],
    [9.65, 11.4, -14.25],
    [-9.65, 11.4, 14.25],
    [9.65, 11.4, 14.25]
  ];
  const flPointLights = flPositions.map(([lx, ly, lz]) => {
    const pt = new THREE.PointLight(moodTarget.flCol, moodTarget.flInt, 32, 1.45);
    pt.position.set(lx * 0.88, ly - 1.4, lz * 0.88);
    worldRoot.add(pt);
    return pt;
  });

  // 4. Wet Concrete Ground Apron (outer buildings/landmarks/parapets owned by maps3d.js!)
  const concreteMaps = createRooftopConcreteMaps(makeWorldTex);
  const deckMat = trackMat(new THREE.MeshStandardMaterial({
    map: concreteMaps.albedo,
    roughnessMap: concreteMaps.roughness,
    roughness: activeQuality === 'eco' ? 0.92 : 0.95,
    metalness: activeQuality === 'eco' ? 0.04 : 0.22
  }));
  const deck = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(180, 180)), deckMat);
  deck.rotation.x = -Math.PI / 2;
  deck.position.y = -0.06;
  deck.receiveShadow = true;
  worldRoot.add(deck);

  function applyDeckPuddleState() {
    const p = THREE.MathUtils.clamp(activePuddleOpacity, 0, 1);
    if (activeQuality === 'eco') {
      deckMat.metalness = 0.04 + p * 0.04;
      deckMat.roughness = 0.96 - p * 0.06;
      deckMat.envMapIntensity = 0.3;
    } else if (activeQuality === 'ultra') {
      deckMat.metalness = 0.08 + p * 0.42;
      deckMat.roughness = 1.0 - p * 0.16;
      deckMat.envMapIntensity = 0.45 + p * 0.95;
    } else {
      deckMat.metalness = 0.06 + p * 0.34;
      deckMat.roughness = 1.0 - p * 0.14;
      deckMat.envMapIntensity = 0.38 + p * 0.82;
    }
    // Damp concrete reads slightly darker/cooler than dry dusty concrete
    const shade = 1.12 - p * 0.26;
    deckMat.color.setRGB(shade, shade, shade + p * 0.05);
  }

  // 5. Lush Striped Synthetic Turf, Cushioned Padding & Red-Carpet Pitch
  const turfMaps = createTurfMaps(makeWorldTex);
  const turfMat = trackMat(new THREE.MeshStandardMaterial({
    map: turfMaps.albedo,
    bumpMap: turfMaps.bump,
    bumpScale: 0.032,
    roughnessMap: turfMaps.roughness,
    roughness: 0.96,
    metalness: 0.02
  }));
  const turf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18.3, 0.08, 28.4)), turfMat);
  turf.position.y = -0.04;
  turf.receiveShadow = true;
  worldRoot.add(turf);

  const padMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.12 }));
  const padTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.48, metalness: 0.18 }));
  const addBorderPad = (w, d, x, z, isTrim = true) => {
    const p = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.24, d)), padMat);
    p.position.set(x, 0.08, z);
    p.receiveShadow = true;
    worldRoot.add(p);
    if (isTrim) {
      const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w > d ? w : 0.08, 0.05, d > w ? d : 0.08)), padTrimMat);
      strip.position.set(x, 0.21, z);
      worldRoot.add(strip);
    }
  };
  addBorderPad(0.28, 28.6, -9.2, 0);
  addBorderPad(0.28, 28.6, 9.2, 0);
  addBorderPad(18.6, 0.28, 0, -14.2);
  addBorderPad(3.6, 0.22, -7.45, 14.2, true);
  addBorderPad(3.6, 0.22, 7.45, 14.2, true);

  // Stitched Pitch Mat (dynamically repainted + subtly tinted per map!)
  const initialMapCfg = getMapConfig(options.mapId || 'mumbai-chawl');
  const pitchMaps = createPitchMaps(makeWorldTex, trackTex, initialMapCfg?.pitchProfile?.surfaceColor || '#7f1d1d');
  const pitchMat = trackMat(new THREE.MeshStandardMaterial({
    map: pitchMaps.albedo,
    bumpMap: pitchMaps.bump,
    bumpScale: 0.018,
    roughnessMap: pitchMaps.roughness,
    roughness: 0.86,
    metalness: 0.04,
    color: 0xffffff
  }));
  const pitch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.85, 0.03, 19.6)), pitchMat);
  pitch.position.y = 0.015;
  pitch.receiveShadow = true;
  worldRoot.add(pitch);

  // 6. Heavy Box-Cricket Steel Truss Cage (hidden automatically on 'open' street gully maps!)
  const cageGroup = new THREE.Group();
  cageGroup.name = 'box_cricket_cage';
  worldRoot.add(cageGroup);

  // Subtle painted chalk alley boundary lines visible ONLY on 'open' street gully maps
  const openBoundaryGroup = new THREE.Group();
  openBoundaryGroup.name = 'open_gully_boundaries';
  openBoundaryGroup.visible = false;
  const chalkMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.62, depthWrite: false }));
  const addChalkLine = (w, d, x, z) => {
    const ln = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, d)), chalkMat);
    ln.rotation.x = -Math.PI / 2;
    ln.position.set(x, 0.015, z);
    openBoundaryGroup.add(ln);
  };
  addChalkLine(0.14, 28.2, -9.15, 0);
  addChalkLine(0.14, 28.2, 9.15, 0);
  addChalkLine(18.4, 0.14, 0, -14.1);
  worldRoot.add(openBoundaryGroup);

  const steelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.36, metalness: 0.78 }));
  const darkSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.74 }));
  const netTex = createNetTexture(makeWorldTex);
  const netMat = trackMat(new THREE.MeshStandardMaterial({
    map: netTex,
    transparent: true,
    opacity: 0.56,
    roughness: 0.48,
    metalness: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false
  }));
  const roofNetMat = trackMat(netMat.clone());
  roofNetMat.opacity = 0.38;

  const postXs = [-9.2, 9.2];
  const postZs = [-14.2, -9.4, -4.7, 0, 4.7, 9.4, 14.2];
  const postGeo = trackGeo(new THREE.BoxGeometry(0.22, 7.85, 0.22));
  const flangeGeo = trackGeo(new THREE.BoxGeometry(0.32, 7.85, 0.06));
  const basePlateGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.08, 0.56));
  const postTotal = postXs.length * postZs.length;
  const postsIM = new THREE.InstancedMesh(postGeo, steelMat, postTotal);
  const baseIM = new THREE.InstancedMesh(basePlateGeo, darkSteelMat, postTotal);
  const flangeIM = new THREE.InstancedMesh(flangeGeo, darkSteelMat, postTotal * 2);
  const tmpM = new THREE.Matrix4();
  let pIdx = 0;
  for (const px of postXs) {
    for (const pz of postZs) {
      tmpM.makeTranslation(px, 3.92, pz);
      postsIM.setMatrixAt(pIdx, tmpM);
      tmpM.makeTranslation(px, 0.04, pz);
      baseIM.setMatrixAt(pIdx, tmpM);
      tmpM.makeTranslation(px, 3.92, pz - 0.11);
      flangeIM.setMatrixAt(pIdx * 2, tmpM);
      tmpM.makeTranslation(px, 3.92, pz + 0.11);
      flangeIM.setMatrixAt(pIdx * 2 + 1, tmpM);
      pIdx++;
    }
  }
  postsIM.castShadow = true;
  cageGroup.add(postsIM, baseIM, flangeIM);

  const sideBeamGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.26, 28.6));
  const leftBeam = new THREE.Mesh(sideBeamGeo, steelMat);
  leftBeam.position.set(-9.2, 7.8, 0);
  const rightBeam = new THREE.Mesh(sideBeamGeo, steelMat);
  rightBeam.position.set(9.2, 7.8, 0);
  const farBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18.6, 0.30, 0.24)), steelMat);
  farBeam.position.set(0, 7.8, -14.2);
  const midRailGeo = trackGeo(new THREE.BoxGeometry(0.10, 0.10, 28.4));
  const midRailL = new THREE.Mesh(midRailGeo, darkSteelMat);
  midRailL.position.set(-9.2, 4.1, 0);
  const midRailR = new THREE.Mesh(midRailGeo, darkSteelMat);
  midRailR.position.set(9.2, 4.1, 0);
  cageGroup.add(leftBeam, rightBeam, farBeam, midRailL, midRailR);

  // Overhead diagonal Warren-style truss arched rafters
  const festoonBulbPositions = [];
  const trussZs = [-14.0, -9.35, -4.65, 0, 4.65, 9.35, 14.0];
  const webMatrices = [];
  const dummyObj = new THREE.Object3D();

  trussZs.forEach((tz, ti) => {
    const lowCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-9.2, 7.75, tz),
      new THREE.Vector3(0, 10.6, tz),
      new THREE.Vector3(9.2, 7.75, tz)
    );
    const highCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-9.2, 8.18, tz),
      new THREE.Vector3(0, 11.12, tz),
      new THREE.Vector3(9.2, 8.18, tz)
    );
    const lowArch = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(lowCurve, 20, 0.065, 6, false)), steelMat);
    const highArch = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(highCurve, 20, 0.065, 6, false)), darkSteelMat);
    cageGroup.add(lowArch, highArch);

    const segs = 10;
    for (let s = 0; s < segs; s++) {
      const a = lowCurve.getPoint(s / segs);
      const b = highCurve.getPoint((s + 0.5) / segs);
      const c = lowCurve.getPoint((s + 1) / segs);
      [[a, b], [b, c]].forEach(([p1, p2]) => {
        const mid = p1.clone().add(p2).multiplyScalar(0.5);
        const len = p1.distanceTo(p2);
        dummyObj.position.copy(mid);
        dummyObj.lookAt(p2);
        dummyObj.rotateX(Math.PI / 2);
        dummyObj.scale.set(1, len, 1);
        dummyObj.updateMatrix();
        webMatrices.push(dummyObj.matrix.clone());
      });
    }

    if (ti > 0 && ti < trussZs.length - 1) {
      for (let k = 1; k <= 9; k++) {
        const pt = lowCurve.getPoint(k / 10);
        const sag = Math.sin((k / 10) * Math.PI) * 0.24;
        festoonBulbPositions.push(new THREE.Vector3(pt.x, pt.y - 0.14 - sag, pt.z));
      }
    }
  });
  const webIM = new THREE.InstancedMesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 1, 5)), darkSteelMat, webMatrices.length);
  webMatrices.forEach((m, i) => webIM.setMatrixAt(i, m));
  cageGroup.add(webIM);

  [-8.95, 8.95].forEach((sx) => {
    for (let z = -12.6; z <= 12.6; z += 1.68) {
      const sag = Math.sin(((z + 12.6) / 25.2) * Math.PI * 5) * 0.09;
      festoonBulbPositions.push(new THREE.Vector3(sx, 7.55 - Math.abs(sag), z));
    }
  });

  // Side & end diamond-mesh netting (leave +Z open for camera sightline!)
  const sideNetGeo = trackGeo(new THREE.PlaneGeometry(28.4, 7.7));
  const leftNet = new THREE.Mesh(sideNetGeo, netMat);
  leftNet.rotation.y = Math.PI / 2;
  leftNet.position.set(-9.18, 3.9, 0);
  const rightNet = new THREE.Mesh(sideNetGeo, netMat);
  rightNet.rotation.y = -Math.PI / 2;
  rightNet.position.set(9.18, 3.9, 0);
  const backWingGeo = trackGeo(new THREE.PlaneGeometry(4.7, 7.7));
  const backNetL = new THREE.Mesh(backWingGeo, netMat);
  backNetL.position.set(-6.85, 3.9, -14.18);
  const backNetR = new THREE.Mesh(backWingGeo, netMat);
  backNetR.position.set(6.85, 3.9, -14.18);
  const backNetLow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(9.2, 4.1)), netMat);
  backNetLow.position.set(0, 2.05, -14.18);
  cageGroup.add(leftNet, rightNet, backNetL, backNetR, backNetLow);

  // Curved translucent roof net above trusses
  const roofCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-9.2, 8.22, 0),
    new THREE.Vector3(0, 11.16, 0),
    new THREE.Vector3(9.2, 8.22, 0)
  );
  const roofSegs = 12;
  const roofPts = roofCurve.getPoints(roofSegs);
  const roofGeo = trackGeo(new THREE.BufferGeometry());
  const rVerts = [];
  const rUvs = [];
  const rIdx = [];
  for (let i = 0; i <= roofSegs; i++) {
    const p = roofPts[i];
    rVerts.push(p.x, p.y, -14.1, p.x, p.y, 14.1);
    rUvs.push(0, i / roofSegs, 1, i / roofSegs);
    if (i < roofSegs) {
      const a = i * 2;
      rIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  roofGeo.setAttribute('position', new THREE.Float32BufferAttribute(rVerts, 3));
  roofGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rUvs, 2));
  roofGeo.setIndex(rIdx);
  roofGeo.computeVertexNormals();
  cageGroup.add(new THREE.Mesh(roofGeo, roofNetMat));

  // Draped Festoon Bulbs (InstancedMesh)
  const bulbMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  const festoonCount = festoonBulbPositions.length;
  const festoonIM = new THREE.InstancedMesh(trackGeo(new THREE.SphereGeometry(0.115, 10, 8)), bulbMat, festoonCount);
  const bulbColors = festoonBulbPositions.map((pos, i) => {
    tmpM.makeTranslation(pos.x, pos.y, pos.z);
    festoonIM.setMatrixAt(i, tmpM);
    const warm = i % 3 === 0 ? new THREE.Color(1.45, 0.92, 0.30) : new THREE.Color(1.55, 1.18, 0.42);
    festoonIM.setColorAt(i, warm);
    return warm;
  });
  festoonIM.instanceMatrix.needsUpdate = true;
  if (festoonIM.instanceColor) festoonIM.instanceColor.needsUpdate = true;
  cageGroup.add(festoonIM);

  // 7. 4 Corner Floodlight Masts, Bloom-Ready LED Head Panels & Volumetric Cones
  const ledTileMat = trackMat(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.25, 1.75), toneMapped: false }));
  const beamMat = createVolumetricBeamMat(moodTarget.beamCol, trackMat);
  const beamMeshes = [];
  const guyCableMat = trackMat(new THREE.LineBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.72 }));
  const mastPoleGeo = trackGeo(new THREE.CylinderGeometry(0.15, 0.25, 11.4, 8));
  const mastCollarGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 8));
  const mastFrameGeo = trackGeo(new THREE.BoxGeometry(2.75, 1.45, 0.36));
  const mastTileGeo = trackGeo(new THREE.PlaneGeometry(0.76, 0.52));
  const coneGeo = trackGeo(new THREE.ConeGeometry(8.4, 19.5, 22, 1, true));

  flPositions.forEach(([lx, ly, lz]) => {
    const mastGrp = new THREE.Group();
    const pole = new THREE.Mesh(mastPoleGeo, steelMat);
    pole.position.set(lx, ly / 2, lz);
    pole.castShadow = true;
    mastGrp.add(pole);

    [3.5, 7.2, 10.6].forEach((ry) => {
      const collar = new THREE.Mesh(mastCollarGeo, darkSteelMat);
      collar.position.set(lx, ry, lz);
      mastGrp.add(collar);
    });

    const anchorX = lx + (lx < 0 ? -4.2 : 4.2);
    const anchorZ = lz + (lz < 0 ? -2.8 : 2.8);
    const cableGeo = trackGeo(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(lx, ly - 0.8, lz),
      new THREE.Vector3(anchorX, 0.1, anchorZ)
    ]));
    mastGrp.add(new THREE.Line(cableGeo, guyCableMat));

    const headGrp = new THREE.Group();
    headGrp.position.set(lx, ly + 0.3, lz);
    headGrp.lookAt(0, 1.2, lz > 0 ? 3.5 : -3.5);
    headGrp.add(new THREE.Mesh(mastFrameGeo, darkSteelMat));
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        const tile = new THREE.Mesh(mastTileGeo, ledTileMat);
        tile.position.set(-0.84 + c * 0.84, -0.32 + r * 0.64, 0.2);
        headGrp.add(tile);
      }
    }
    mastGrp.add(headGrp);
    worldRoot.add(mastGrp);

    const cone = new THREE.Mesh(coneGeo, beamMat);
    const tgt = new THREE.Vector3(0, 0.4, lz > 0 ? 3.2 : -3.2);
    const orig = new THREE.Vector3(lx * 0.94, ly + 0.1, lz * 0.94);
    cone.position.copy(orig.clone().lerp(tgt, 0.48));
    cone.lookAt(tgt);
    cone.rotateX(-Math.PI / 2);
    worldRoot.add(cone);
    beamMeshes.push(cone);
  });

  // 8. Dark Matte Sightscreen Behind Far Stumps
  const sightFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, 2.75, 0.24)), darkSteelMat);
  sightFrame.position.set(0, 2.72, -13.92);
  worldRoot.add(sightFrame);
  const sightFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(6.4, 2.45)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.94, metalness: 0.05 }))
  );
  sightFace.position.set(0, 2.72, -13.78);
  worldRoot.add(sightFace);

  // 9. Backlit Parody Desi Hoardings inside glossy steel frames
  const hoardData = [
    ['RAJU CHAI', 'CUTTING ₹10 • OPEN 2AM', '#451a03', '#92400e', '#fde047', 'HOT'],
    ['GUPTA CATERERS', 'PURE VEG • SHAADI KING', '#052e16', '#166534', '#86efac', 'CATERING'],
    ['SURESH DJ', 'FULL BASS • TURF SLOT', '#2e1065', '#6b21a8', '#e879f9', 'LIVE DJ'],
    ['K-THUMB LAB', 'TEST YT THUMBNAILS • KTOOLSHQ', '#172554', '#1e40af', '#7dd3fc', 'TOOL'],
    ['SKYLINE GYM', 'LEG DAY? KAL PAKKA!', '#450a0a', '#991b1b', '#fca5a5', 'FITNESS'],
    ['DOMSCROOL + ARCADE', 'PRESS [K] • SECRET NIGHT PASS', '#0c4a6e', '#0369a1', '#facc15', 'HIDDEN'],
    ['SHANTI NAGAR CUP', 'NIGHT TURF • SEASON 4', '#312e81', '#6d28d9', '#facc15', 'CUP'],
    ['ROYAL HEIGHTS', 'ROOFTOP BOX ARENA', '#1e1b4b', '#334155', '#34d399', 'VENUE']
  ];
  const hoardingFrameMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.85 }));
  const hoardingTexMap = hoardData.map((hd) => createHoardingTexture(makeWorldTex, ...hd));
  const hoardingFaceMats = hoardingTexMap.map((tex) => trackMat(new THREE.MeshStandardMaterial({
    map: tex,
    emissive: 0xffffff,
    emissiveMap: tex,
    emissiveIntensity: 0.42,
    roughness: 0.30,
    metalness: 0.14
  })));
  const farBackGeo = trackGeo(new THREE.BoxGeometry(3.54, 1.36, 0.12));
  const farFaceGeo = trackGeo(new THREE.PlaneGeometry(3.42, 1.24));
  const sideBackGeo = trackGeo(new THREE.BoxGeometry(5.72, 1.34, 0.12));
  const sideFaceGeo = trackGeo(new THREE.PlaneGeometry(5.6, 1.22));
  const placeHoarding = (idx, backGeo, faceGeo, x, y, z, rotY) => {
    const grp = new THREE.Group();
    const back = new THREE.Mesh(backGeo, hoardingFrameMat);
    const face = new THREE.Mesh(faceGeo, hoardingFaceMats[idx % hoardingFaceMats.length]);
    face.position.z = 0.068;
    grp.add(back, face);
    grp.position.set(x, y, z);
    grp.rotation.y = rotY;
    worldRoot.add(grp);
  };
  for (let i = 0; i < 5; i++) {
    placeHoarding(i, farBackGeo, farFaceGeo, -7.12 + i * 3.56, 0.68, -13.94, 0);
  }
  [0, 1, 2, 3].forEach((i) => {
    placeHoarding(i + 4, sideBackGeo, sideFaceGeo, -8.98, 0.68, -9.8 + i * 6.5, Math.PI / 2);
    placeHoarding((i + 2) % hoardData.length, sideBackGeo, sideFaceGeo, 8.98, 0.68, -9.8 + i * 6.5, -Math.PI / 2);
  });

  // 10. Live 3D LED Stadium Scoreboard (mounted visibly above far sightscreen, facing +Z!)
  const sbCanvas = document.createElement('canvas');
  sbCanvas.width = 1024;
  sbCanvas.height = 384;
  const sbCtx = sbCanvas.getContext('2d');
  const sbTex = trackTex(new THREE.CanvasTexture(sbCanvas));
  sbTex.colorSpace = THREE.SRGBColorSpace;
  sbTex.anisotropy = 8;

  const sbGrp = new THREE.Group();
  sbGrp.position.set(0, 5.72, -14.12);
  sbGrp.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.9, 3.45, 0.55)), darkSteelMat));
  const sbTrimMat = trackMat(new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.0, 0.18), toneMapped: false }));
  const sbTrimGeo = trackGeo(new THREE.BoxGeometry(8.6, 0.14, 0.12));
  const sbTrimTop = new THREE.Mesh(sbTrimGeo, sbTrimMat);
  sbTrimTop.position.set(0, 1.76, 0.24);
  const sbTrimBot = new THREE.Mesh(sbTrimGeo, sbTrimMat);
  sbTrimBot.position.set(0, -1.76, 0.24);
  sbGrp.add(sbTrimTop, sbTrimBot);

  const spkGeo = trackGeo(new THREE.BoxGeometry(0.85, 2.8, 0.65));
  const grilleGeo = trackGeo(new THREE.PlaneGeometry(0.65, 2.4));
  const grilleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.9, metalness: 0.3 }));
  [-4.95, 4.95].forEach((sx) => {
    const spk = new THREE.Mesh(spkGeo, hoardingFrameMat);
    spk.position.set(sx, 0, -0.02);
    sbGrp.add(spk);
    const grille = new THREE.Mesh(grilleGeo, grilleMat);
    grille.position.set(sx, 0, 0.31);
    sbGrp.add(grille);
  });

  const legGeo = trackGeo(new THREE.BoxGeometry(0.32, 6.2, 0.32));
  [-3.8, 3.8].forEach((lx) => {
    const leg = new THREE.Mesh(legGeo, steelMat);
    leg.position.set(lx, -3.1, -0.18);
    sbGrp.add(leg);
  });

  const sbScreenMat = trackMat(new THREE.MeshStandardMaterial({
    map: sbTex,
    emissive: 0xffffff,
    emissiveMap: sbTex,
    emissiveIntensity: 0.85,
    roughness: 0.22,
    metalness: 0.1
  }));
  const sbScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.36, 3.12)), sbScreenMat);
  sbScreen.position.z = 0.29;
  sbGrp.add(sbScreen);
  worldRoot.add(sbGrp);

  let lastScoreboardData = null;
  function updateScoreboard(data = {}) {
    lastScoreboardData = data ? { ...data } : {};
    const ctx = sbCtx;
    const w = sbCanvas.width;
    const h = sbCanvas.height;

    const batTeam = String(data.batTeam || 'SHANTI XI').toUpperCase().slice(0, 18);
    const bowlTeam = String(data.bowlTeam || 'ROYAL XI').toUpperCase().slice(0, 18);
    const score = Number.isFinite(data.score) ? data.score : 0;
    const wickets = Number.isFinite(data.wickets) ? data.wickets : 0;
    const overs = data.overs != null ? String(data.overs) : '0.0';
    const maxOvers = data.maxOvers != null ? String(data.maxOvers) : '2';
    const targetText = data.targetText ? String(data.targetText).toUpperCase() : currentMapLabel;
    const overLog = Array.isArray(data.overLog) ? data.overLog.slice(-6) : [];
    const freeHit = !!data.freeHit;
    const banner = data.banner ? String(data.banner).toUpperCase() : '';

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#070b18');
    bg.addColorStop(1, '#0d1528');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#111d38';
    ctx.fillRect(0, 0, w, 66);
    ctx.fillStyle = freeHit ? '#f59e0b' : '#34d399';
    ctx.fillRect(0, 64, w, 4);

    const maxSideW = w / 2 - 72;
    const batSize = batTeam.length > 12 ? 27 : 32;
    const bowlSize = bowlTeam.length > 12 ? 26 : 28;
    ctx.fillStyle = '#facc15';
    ctx.font = `900 ${batSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(batTeam, 28, 44, maxSideW);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VS', w / 2, 42);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = `800 ${bowlSize}px system-ui, sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText(bowlTeam, w - 28, 44, maxSideW);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 148px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.shadowColor = 'rgba(56, 189, 248, 0.35)';
    ctx.shadowBlur = 16;
    ctx.fillText(`${score}/${wickets}`, 32, 232);
    ctx.shadowBlur = 0;

    ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
    ctx.beginPath();
    ctx.roundRect(w - 315, 92, 285, 112, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText('OVERS', w - 172, 126);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '900 58px ui-monospace, monospace';
    ctx.fillText(`${overs}/${maxOvers}`, w - 172, 186);

    if (freeHit) {
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(w - 315, 218, 285, 48, 12);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 28px system-ui, sans-serif';
      ctx.fillText('FREE HIT!', w - 172, 252);
    } else {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fde047';
      ctx.font = '800 27px system-ui, sans-serif';
      ctx.fillText(targetText, 36, 276, w - 380);
    }

    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(0, 294, w, 90);
    ctx.fillStyle = '#64748b';
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('THIS OVER', 28, 348);

    const startX = 186;
    for (let i = 0; i < 6; i++) {
      const bx = startX + i * 74;
      const by = 339;
      const val = overLog[i] != null ? String(overLog[i]).toUpperCase() : '';
      let fill = '#1e293b';
      let fg = '#64748b';
      let stroke = '#334155';
      if (val === '6') { fill = '#eab308'; fg = '#090d16'; stroke = '#fef08a'; }
      else if (val === '4') { fill = '#10b981'; fg = '#042f2e'; stroke = '#6ee7b7'; }
      else if (val === 'W' || val === 'OUT') { fill = '#ef4444'; fg = '#fff1f2'; stroke = '#fca5a5'; }
      else if (val === 'WD' || val === 'NB') { fill = '#a855f7'; fg = '#faf5ff'; stroke = '#e9d5ff'; }
      else if (val === '•' || val === '0' || val === '.') { fill = '#334155'; fg = '#e2e8f0'; stroke = '#64748b'; }
      else if (val) { fill = '#0284c7'; fg = '#f0f9ff'; stroke = '#7dd3fc'; }

      ctx.beginPath();
      ctx.arc(bx, by, 26, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = stroke;
      ctx.stroke();

      ctx.fillStyle = fg;
      ctx.font = '900 24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(val === '•' || val === '.' ? '•' : val.slice(0, 2), bx, by + 9);
    }

    if (banner) {
      const isWkt = banner.includes('OUT') || banner.includes('WKT');
      const isSix = banner.includes('6') || banner.includes('CHHAKKA') || banner.includes('SIX');
      const banBg = isWkt ? 'rgba(220, 38, 38, 0.94)' : (isSix ? 'rgba(234, 179, 8, 0.95)' : 'rgba(16, 185, 129, 0.94)');
      ctx.fillStyle = banBg;
      ctx.beginPath();
      ctx.roundRect(w - 390, 304, 362, 68, 14);
      ctx.fill();
      ctx.fillStyle = isSix ? '#090d16' : '#ffffff';
      ctx.font = '900 36px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(banner.slice(0, 14), w - 209, 350, 338);
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);

    sbTex.needsUpdate = true;
  }

  // 11. Animated Perimeter Spectators & Twinkling Phone Flashlights (always grounded near cage!)
  const rngWorld = makeRng(2026);
  const specPositions = [];
  const phonePts = [];
  for (let z = -11.4; z <= 9.6; z += 2.1) {
    [-1, 1].forEach((side) => {
      const sx = side * (10.15 + rngWorld() * 0.65);
      const sz = z + (rngWorld() - 0.5) * 0.6;
      specPositions.push({ x: sx, y: 0.0, z: sz, phase: rngWorld() * Math.PI * 2 });
      if (rngWorld() < 0.8) {
        phonePts.push(sx + (rngWorld() - 0.5) * 0.25, 1.24 + rngWorld() * 0.26, sz + (rngWorld() - 0.5) * 0.2);
      }
    });
  }
  // Extra far corner terrace fans flanking the scoreboard legs (well outside sightline)
  [[-7.8, -14.85], [-6.1, -14.95], [6.1, -14.95], [7.8, -14.85]].forEach(([sx, sz], i) => {
    specPositions.push({ x: sx, y: 0.0, z: sz, phase: i * 1.1 });
    phonePts.push(sx, 1.32, sz);
  });

  const specBodyGeo = trackGeo(new THREE.CapsuleGeometry(0.22, 0.65, 4, 7));
  const specHeadGeo = trackGeo(new THREE.SphereGeometry(0.17, 7, 6));
  const specArmGeo = trackGeo(new THREE.CapsuleGeometry(0.065, 0.42, 3, 6));
  const specBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }));
  const specHeadMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 }));
  const specArmMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6a47d, roughness: 0.65 }));
  const specCount = specPositions.length;
  const specBodyIM = new THREE.InstancedMesh(specBodyGeo, specBodyMat, specCount);
  const specHeadIM = new THREE.InstancedMesh(specHeadGeo, specHeadMat, specCount);
  const specArmLIM = new THREE.InstancedMesh(specArmGeo, specArmMat, specCount);
  const specArmRIM = new THREE.InstancedMesh(specArmGeo, specArmMat, specCount);
  const shirtPalette = [0xf43f5e, 0x3b82f6, 0xfacc15, 0x10b981, 0xa855f7, 0xf97316, 0xe2e8f0];
  specPositions.forEach((sp, i) => {
    specBodyIM.setColorAt(i, new THREE.Color(shirtPalette[i % shirtPalette.length]));
    tmpM.makeTranslation(sp.x, sp.y + 0.56, sp.z);
    specBodyIM.setMatrixAt(i, tmpM);
    tmpM.makeTranslation(sp.x, sp.y + 1.16, sp.z);
    specHeadIM.setMatrixAt(i, tmpM);
    tmpM.makeTranslation(sp.x - 0.28, sp.y + 0.72, sp.z);
    specArmLIM.setMatrixAt(i, tmpM);
    tmpM.makeTranslation(sp.x + 0.28, sp.y + 0.72, sp.z);
    specArmRIM.setMatrixAt(i, tmpM);
  });
  if (specBodyIM.instanceColor) specBodyIM.instanceColor.needsUpdate = true;
  worldRoot.add(specBodyIM, specHeadIM, specArmLIM, specArmRIM);

  let crowdMood = 'idle';
  let crowdIntensity = 1;
  let crowdMoodTimer = 0;
  const tmpArmObj = new THREE.Object3D();

  function setCrowdMood(mood = 'idle', intensity = 1) {
    const valid = ['idle', 'cheer', 'six', 'wicket', 'gasp', 'kalesh', 'team_bat', 'team_bowl'];
    crowdMood = valid.includes(mood) ? mood : 'idle';
    crowdIntensity = THREE.MathUtils.clamp(Number.isFinite(intensity) ? intensity : 1, 0.2, 1.5);
    crowdMoodTimer = crowdMood === 'idle' ? 0 : (crowdMood === 'six' || crowdMood === 'wicket' ? 3.2 : 2.2);
  }

  const phoneGeo = trackGeo(new THREE.BufferGeometry());
  phoneGeo.setAttribute('position', new THREE.Float32BufferAttribute(phonePts, 3));
  const phoneBaseColors = new Float32Array(phonePts.length);
  for (let i = 0; i < phonePts.length / 3; i++) {
    phoneBaseColors[i * 3] = 1.0;
    phoneBaseColors[i * 3 + 1] = 0.96;
    phoneBaseColors[i * 3 + 2] = 0.85;
  }
  phoneGeo.setAttribute('color', new THREE.BufferAttribute(phoneBaseColors, 3));
  const glowTex = createSoftGlowSpriteTex(makeWorldTex, 'rgba(255,255,255,1)', 'rgba(254,240,138,0.65)');
  const phoneMat = trackMat(new THREE.PointsMaterial({
    map: glowTex,
    size: 0.72,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  }));
  worldRoot.add(new THREE.Points(phoneGeo, phoneMat));

  // 12. Drifting Illuminated Night Dust Motes Inside Floodlight Cones
  const MAX_MOTES = 620;
  const motePos = new Float32Array(MAX_MOTES * 3);
  const motePhase = new Float32Array(MAX_MOTES);
  for (let i = 0; i < MAX_MOTES; i++) {
    motePos[i * 3] = (rngWorld() - 0.5) * 18.0;
    motePos[i * 3 + 1] = 0.8 + rngWorld() * 8.6;
    motePos[i * 3 + 2] = (rngWorld() - 0.5) * 26.0;
    motePhase[i] = rngWorld() * Math.PI * 2;
  }
  const moteGeo = trackGeo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = trackMat(new THREE.PointsMaterial({
    map: glowTex,
    color: 0xfef3c7,
    size: 0.14,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  const dustMotes = new THREE.Points(moteGeo, moteMat);
  const setMoteDensity = (q) => {
    const count = q === 'eco' ? 120 : (q === 'ultra' ? MAX_MOTES : 360);
    moteGeo.setDrawRange(0, count);
  };
  setMoteDensity(activeQuality);
  worldRoot.add(dustMotes);

  // 13. Physics Wickets (3 Stumps + 2 Zing-Style LED Bails)
  const stumpStickGeo = trackGeo(new THREE.CylinderGeometry(0.030, 0.034, 0.90, 10));
  const stumpBandGeo = trackGeo(new THREE.CylinderGeometry(0.033, 0.033, 0.14, 10));
  const stumpBailGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.17, 8));
  function makeStumpSet(zPos) {
    const group = new THREE.Group();
    const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.42, metalness: 0.08, emissive: 0xca8a04, emissiveIntensity: 0.12 }));
    const bandMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 }));
    const bailMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.32, emissive: 0xf97316, emissiveIntensity: 0.08 }));
    const sticks = [];
    [-0.18, 0, 0.18].forEach((ox) => {
      const m = new THREE.Mesh(stumpStickGeo, woodMat);
      m.position.set(ox, 0.45, 0);
      m.castShadow = true;
      const stripe = new THREE.Mesh(stumpBandGeo, bandMat);
      stripe.position.y = 0.06;
      m.add(stripe);
      group.add(m);
      sticks.push({ m, home: new THREE.Vector3(ox, 0.45, 0), v: new THREE.Vector3(), rv: new THREE.Vector3(), restY: 0.035 });
    });
    const bails = [];
    [-0.09, 0.09].forEach((ox) => {
      const b = new THREE.Mesh(stumpBailGeo, bailMat);
      b.rotation.z = Math.PI / 2;
      b.position.set(ox, 0.92, 0);
      b.castShadow = true;
      group.add(b);
      bails.push({ m: b, home: new THREE.Vector3(ox, 0.92, 0), v: new THREE.Vector3(), rv: new THREE.Vector3(), restY: 0.024 });
    });
    group.position.set(0, 0, zPos);
    worldRoot.add(group);

    return {
      group,
      broken: false,
      flashTimer: 0,
      reset() {
        this.broken = false;
        this.flashTimer = 0;
        bailMat.emissiveIntensity = 0.08;
        woodMat.emissiveIntensity = 0.12;
        bailMat.toneMapped = true;
        sticks.forEach((o) => {
          o.m.position.copy(o.home);
          o.m.rotation.set(0, 0, 0);
          o.v.set(0, 0, 0);
          o.rv.set(0, 0, 0);
        });
        bails.forEach((o) => {
          o.m.position.copy(o.home);
          o.m.rotation.set(0, 0, Math.PI / 2);
          o.v.set(0, 0, 0);
          o.rv.set(0, 0, 0);
        });
      },
      shatter() {
        this.broken = true;
        this.flashTimer = 2.6;
        bailMat.emissive.setHex(0xff4d00);
        bailMat.emissiveIntensity = 2.8;
        bailMat.toneMapped = false;
        woodMat.emissiveIntensity = 0.45;
        const zDir = zPos > 0 ? 1 : -1;
        sticks.forEach((o, i) => {
          o.v.set((i - 1) * 2.5 + (Math.random() - 0.5) * 1.4, 3.0 + Math.random() * 2.6, zDir * (1.8 + Math.random() * 3.8));
          o.rv.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 14);
        });
        bails.forEach((o) => {
          o.v.set((Math.random() - 0.5) * 5.6, 4.6 + Math.random() * 2.2, zDir * (2.6 + Math.random() * 4.2));
          o.rv.set(14 + Math.random() * 6, 10 + Math.random() * 5, 12 + Math.random() * 6);
        });
      },
      step(dt) {
        if (!this.broken) return;
        if (this.flashTimer > 0) {
          this.flashTimer -= dt;
          if (this.flashTimer <= 0) {
            bailMat.emissiveIntensity = 0.6;
            woodMat.emissiveIntensity = 0.14;
            bailMat.toneMapped = true;
          }
        }
        const all = [...sticks, ...bails];
        for (const o of all) {
          o.v.y -= 13.5 * dt;
          o.m.position.addScaledVector(o.v, dt);
          if (o.m.position.y < o.restY) {
            o.m.position.y = o.restY;
            o.v.y *= -0.34;
            o.v.x *= 0.72;
            o.v.z *= 0.72;
            o.rv.multiplyScalar(0.76);
          }
          o.m.rotation.x += o.rv.x * dt;
          o.m.rotation.y += o.rv.y * dt;
          o.m.rotation.z += o.rv.z * dt;
        }
      }
    };
  }
  const nearStumps = makeStumpSet(8.15);
  const farStumps = makeStumpSet(-8.15);

  // 14. Hero Spinning Toss Bat (Geela vs Sookha)
  const tossBat = new THREE.Group();
  const wetFaceMat = trackMat(new THREE.MeshStandardMaterial({
    map: createTossFaceTexture(makeWorldTex, true),
    roughness: 0.14,
    metalness: 0.22
  }));
  const dryFaceMat = trackMat(new THREE.MeshStandardMaterial({
    map: createTossFaceTexture(makeWorldTex, false),
    roughness: 0.72,
    metalness: 0.02
  }));
  const edgeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc29860, roughness: 0.58 }));
  const tbBlade = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.56, 2.35, 0.18)),
    [edgeMat, edgeMat, edgeMat, edgeMat, wetFaceMat, dryFaceMat]
  );
  tbBlade.castShadow = true;
  const tbShoulders = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.24, 0.15)), edgeMat);
  tbShoulders.position.y = 1.24;
  const tbHandle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.085, 1.05, 12)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 }))
  );
  tbHandle.position.y = 1.78;
  const tbGripRing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.088, 0.088, 0.14, 12)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 }))
  );
  tbGripRing.position.y = 2.02;
  tossBat.add(tbBlade, tbShoulders, tbHandle, tbGripRing);
  tossBat.position.set(0, 2.2, 0);
  tossBat.visible = false;
  worldRoot.add(tossBat);

  // 15. Ball, Aura, Trail (16 spheres), Special VFX Spark Stream, Aim Reticle & Timing Ring
  const ballMaps = createBallMaps(makeWorldTex);
  const ballMat = trackMat(new THREE.MeshStandardMaterial({
    map: ballMaps.albedo,
    bumpMap: ballMaps.bump,
    bumpScale: 0.012,
    roughness: 0.44,
    emissive: 0xa3e635,
    emissiveIntensity: 0.34
  }));
  const ball = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.118, 22, 18)), ballMat);
  ball.castShadow = true;
  ball.visible = false;

  // Additive outer energy aura around ball for 'fire' | 'ice' | 'gold' VFX
  const ballAuraMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xff5500,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  }));
  const ballAura = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.205, 14, 12)), ballAuraMat);
  ballAura.visible = false;
  ball.add(ballAura);
  worldRoot.add(ball);

  const ballTrail = [];
  for (let i = 0; i < 16; i++) {
    const f = 1 - i / 16;
    const sp = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.105 * (0.28 + f * 0.72), 8, 8)),
      trackMat(new THREE.MeshBasicMaterial({
        color: i < 4 ? 0xfef08a : 0xfacc15,
        transparent: true,
        opacity: f * 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false
      }))
    );
    sp.visible = false;
    worldRoot.add(sp);
    ballTrail.push(sp);
  }

  // Dedicated 1-draw-call spark stream following the ball during special VFX modes
  const MAX_BALL_SPARKS = 84;
  const ballSparkPos = new Float32Array(MAX_BALL_SPARKS * 3);
  const ballSparkCol = new Float32Array(MAX_BALL_SPARKS * 3);
  const ballSparkData = [];
  for (let i = 0; i < MAX_BALL_SPARKS; i++) {
    ballSparkPos[i * 3 + 1] = -999;
    ballSparkData.push({ life: 0, maxLife: 0.45, vel: new THREE.Vector3(), baseCol: new THREE.Color() });
  }
  const ballSparkGeo = trackGeo(new THREE.BufferGeometry());
  ballSparkGeo.setAttribute('position', new THREE.BufferAttribute(ballSparkPos, 3));
  ballSparkGeo.setAttribute('color', new THREE.BufferAttribute(ballSparkCol, 3));
  const ballSparkMat = trackMat(new THREE.PointsMaterial({
    map: glowTex,
    size: 0.56,
    vertexColors: true,
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  }));
  const ballSparkPoints = new THREE.Points(ballSparkGeo, ballSparkMat);
  ballSparkPoints.frustumCulled = false;
  worldRoot.add(ballSparkPoints);

  function setBallVfx(mode = 'normal') {
    const key = BALL_VFX_PRESETS[mode] ? mode : 'normal';
    activeBallVfx = key;
    const preset = BALL_VFX_PRESETS[key];
    ballMat.color.setHex(preset.ballColor);
    ballMat.emissive.setHex(preset.emissive);
    ballMat.emissiveIntensity = preset.emissiveIntensity;
    ballAura.visible = preset.auraVisible;
    ballAuraMat.color.setHex(preset.auraColor);
    ballAuraMat.opacity = preset.auraOpacity;
    for (let i = 0; i < ballTrail.length; i++) {
      const f = 1 - i / ballTrail.length;
      const sp = ballTrail[i];
      sp.scale.setScalar(preset.trailScale);
      sp.material.color.setHex(i < 4 ? preset.trailInner : preset.trailOuter);
      sp.material.opacity = f * preset.trailOpacity;
    }
  }

  function spawnBallSpark() {
    const preset = BALL_VFX_PRESETS[activeBallVfx];
    for (let i = 0; i < MAX_BALL_SPARKS; i++) {
      const s = ballSparkData[i];
      if (s.life <= 0) {
        ballSparkPos[i * 3] = ball.position.x + (Math.random() - 0.5) * 0.16;
        ballSparkPos[i * 3 + 1] = ball.position.y + (Math.random() - 0.5) * 0.16;
        ballSparkPos[i * 3 + 2] = ball.position.z + (Math.random() - 0.5) * 0.16;
        s.vel.set((Math.random() - 0.5) * 1.4, (Math.random() - 0.35) * 1.5, (Math.random() - 0.5) * 1.4);
        s.maxLife = 0.25 + Math.random() * 0.24;
        s.life = s.maxLife;
        const c = Math.random() < 0.45 ? preset.sparkA : preset.sparkB;
        s.baseCol.setRGB(c[0], c[1], c[2]);
        ballSparkCol[i * 3] = c[0];
        ballSparkCol[i * 3 + 1] = c[1];
        ballSparkCol[i * 3 + 2] = c[2];
        return;
      }
    }
  }

  // Bowling pitch aim reticle
  const aimRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.46, 0.055, 10, 32)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.92, toneMapped: false }))
  );
  const aimInner = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.08, 0.16, 20)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xfff7ed, side: THREE.DoubleSide, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }))
  );
  aimRing.add(aimInner);
  aimRing.rotation.x = Math.PI / 2;
  aimRing.position.set(0, 0.05, -5.5);
  aimRing.visible = false;
  worldRoot.add(aimRing);

  // Batting timing sweet-spot ring
  const sweetRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.66, 0.046, 10, 32)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.92, toneMapped: false }))
  );
  const sweetHalo = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.55, 0.78, 32)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }))
  );
  sweetRing.add(sweetHalo);
  sweetRing.position.set(0, 1.05, 6.9);
  sweetRing.visible = false;
  worldRoot.add(sweetRing);

  // 16. Finisher FX (Dual Expanding Shockwave Rings on Pitch + Radial Spark Burst)
  const fxRingGeo = trackGeo(new THREE.RingGeometry(0.62, 1.0, 48));
  const fxRings = [0, 1].map((idx) => {
    const mat = trackMat(new THREE.MeshBasicMaterial({
      color: 0xf97316,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false
    }));
    const mesh = new THREE.Mesh(fxRingGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.visible = false;
    worldRoot.add(mesh);
    return { mesh, mat, life: 0, maxLife: idx === 0 ? 0.85 : 0.65, delay: 0, maxScale: idx === 0 ? 10.5 : 6.8 };
  });

  const MAX_FX_SPARKS = 96;
  const fxSparkPos = new Float32Array(MAX_FX_SPARKS * 3);
  const fxSparkCol = new Float32Array(MAX_FX_SPARKS * 3);
  const fxSparkData = [];
  for (let i = 0; i < MAX_FX_SPARKS; i++) {
    fxSparkPos[i * 3 + 1] = -999;
    fxSparkData.push({ life: 0, maxLife: 0.8, vel: new THREE.Vector3(), baseCol: new THREE.Color() });
  }
  const fxSparkGeo = trackGeo(new THREE.BufferGeometry());
  fxSparkGeo.setAttribute('position', new THREE.BufferAttribute(fxSparkPos, 3));
  fxSparkGeo.setAttribute('color', new THREE.BufferAttribute(fxSparkCol, 3));
  const fxSparkMat = trackMat(new THREE.PointsMaterial({
    map: glowTex,
    size: 0.82,
    vertexColors: true,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  }));
  const fxSparkPoints = new THREE.Points(fxSparkGeo, fxSparkMat);
  fxSparkPoints.frustumCulled = false;
  worldRoot.add(fxSparkPoints);

  function triggerFinisherFX(side = 'bat', colorHex = 0xf97316) {
    const zOrigin = side === 'bowl' ? -7.2 : 6.95;
    const baseColor = new THREE.Color(colorHex);
    finisherFlareColor.copy(baseColor);
    finisherFlareTimer = 0.95;

    fxRings.forEach((ring, idx) => {
      ring.mesh.position.set(0, 0.08 + idx * 0.04, zOrigin);
      ring.mesh.scale.setScalar(0.35);
      ring.mat.color.copy(baseColor).multiplyScalar(idx === 0 ? 1.65 : 1.9);
      ring.mat.opacity = 0.95;
      ring.delay = idx * 0.12;
      ring.life = ring.maxLife;
      ring.mesh.visible = ring.delay === 0;
    });

    let spawned = 0;
    for (let i = 0; i < MAX_FX_SPARKS && spawned < 64; i++) {
      const s = fxSparkData[i];
      if (s.life <= 0) {
        const ang = (spawned / 64) * Math.PI * 2 + (Math.random() - 0.5) * 0.18;
        const spd = 4.2 + Math.random() * 8.6;
        fxSparkPos[i * 3] = Math.cos(ang) * 0.35;
        fxSparkPos[i * 3 + 1] = 0.25 + Math.random() * 0.45;
        fxSparkPos[i * 3 + 2] = zOrigin + Math.sin(ang) * 0.35;
        s.vel.set(Math.cos(ang) * spd, 2.2 + Math.random() * 4.8, Math.sin(ang) * spd);
        s.maxLife = 0.55 + Math.random() * 0.45;
        s.life = s.maxLife;
        const boost = Math.random() < 0.25 ? 2.1 : 1.5;
        s.baseCol.copy(baseColor).multiplyScalar(boost);
        if (boost > 1.9) s.baseCol.lerp(new THREE.Color(2, 2, 2), 0.35);
        fxSparkCol[i * 3] = s.baseCol.r;
        fxSparkCol[i * 3 + 1] = s.baseCol.g;
        fxSparkCol[i * 3 + 2] = s.baseCol.b;
        spawned++;
      }
    }
    fxSparkGeo.attributes.position.needsUpdate = true;
    fxSparkGeo.attributes.color.needsUpdate = true;
  }

  function triggerGlassSmashFX(x = 6.5, y = 4.2, z = -10.5) {
    if (disposed) return;
    // Reuse existing spark pool, confetti pool, and floodlight flare — zero new GPU allocations!
    finisherFlareColor.setHex(0xe0f2fe);
    finisherFlareTimer = Math.max(finisherFlareTimer, 0.38);

    let spawned = 0;
    for (let i = 0; i < MAX_FX_SPARKS && spawned < 38; i++) {
      const s = fxSparkData[i];
      if (s.life <= 0) {
        const ang = (Math.random() - 0.5) * Math.PI * 1.4;
        const spd = 2.6 + Math.random() * 6.4;
        fxSparkPos[i * 3] = x + (Math.random() - 0.5) * 0.55;
        fxSparkPos[i * 3 + 1] = y + (Math.random() - 0.5) * 0.55;
        fxSparkPos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.35;
        s.vel.set(-Math.sign(x || 1) * (1.5 + Math.random() * 3.8), 1.4 + Math.random() * 3.6, Math.sin(ang) * spd);
        s.maxLife = 0.45 + Math.random() * 0.42;
        s.life = s.maxLife;
        if (Math.random() < 0.55) s.baseCol.setRGB(1.85, 2.05, 2.25); // crisp icy glass glint
        else s.baseCol.setRGB(0.85, 1.55, 2.15);
        fxSparkCol[i * 3] = s.baseCol.r;
        fxSparkCol[i * 3 + 1] = s.baseCol.g;
        fxSparkCol[i * 3 + 2] = s.baseCol.b;
        spawned++;
      }
    }
    fxSparkGeo.attributes.position.needsUpdate = true;
    fxSparkGeo.attributes.color.needsUpdate = true;
    burstConfetti(x, y, z, 18);
  }

  // 17. Confetti Pool
  const confettiPool = [];
  const confGeo = trackGeo(new THREE.BoxGeometry(0.19, 0.14, 0.03));
  const confCols = [0xfacc15, 0xf97316, 0x34d399, 0xec4899, 0x38bdf8, 0xa855f7];
  const confMats = confCols.map((c) => trackMat(new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })));
  for (let i = 0; i < 140; i++) {
    const m = new THREE.Mesh(confGeo, confMats[i % confMats.length]);
    m.visible = false;
    worldRoot.add(m);
    confettiPool.push({ m, v: new THREE.Vector3(), rv: new THREE.Vector3(), life: 0 });
  }

  function burstConfetti(x, y, z, count = 56) {
    let used = 0;
    for (const c of confettiPool) {
      if (used >= count) break;
      if (c.life <= 0) {
        c.m.position.set(x, y, z);
        c.m.visible = true;
        c.v.set((Math.random() - 0.5) * 12, 5.2 + Math.random() * 7.5, (Math.random() - 0.5) * 11);
        c.rv.set(Math.random() * 10, Math.random() * 10, Math.random() * 10);
        c.life = 1.65 + Math.random() * 1.1;
        used++;
      }
    }
  }

  // 18. Turf Bounce Chalk / Dust Puff Pool
  const dustGeo = trackGeo(new THREE.PlaneGeometry(0.62, 0.62));
  const dustTex = createSoftGlowSpriteTex(makeWorldTex, 'rgba(241,245,249,0.72)', 'rgba(203,213,225,0.28)');
  const dustPool = [];
  for (let i = 0; i < 42; i++) {
    const mat = trackMat(new THREE.MeshBasicMaterial({
      map: dustTex,
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide
    }));
    const m = new THREE.Mesh(dustGeo, mat);
    m.visible = false;
    worldRoot.add(m);
    dustPool.push({ m, mat, v: new THREE.Vector3(), life: 0, maxLife: 0.65 });
  }

  function spawnDustPuff(x, z, count = 10, colorHex = 0xe2e8f0) {
    let used = 0;
    for (const d of dustPool) {
      if (used >= count) break;
      if (d.life <= 0) {
        d.m.position.set(x + (Math.random() - 0.5) * 0.25, 0.08 + Math.random() * 0.14, z + (Math.random() - 0.5) * 0.25);
        d.m.rotation.set(-Math.PI * 0.42, 0, Math.random() * Math.PI * 2);
        d.m.scale.setScalar(0.35);
        d.mat.color.setHex(colorHex);
        d.mat.opacity = 0.68;
        d.m.visible = true;
        d.v.set((Math.random() - 0.5) * 2.1, 0.55 + Math.random() * 1.15, (Math.random() - 0.5) * 2.1);
        d.maxLife = 0.45 + Math.random() * 0.28;
        d.life = d.maxLife;
        used++;
      }
    }
  }

  // 19. Fireworks Rockets + Glowing Ember Trails Pool (outside cage!)
  const MAX_FW_ROCKETS = 6;
  const MAX_FW_EMBERS = 280;
  const fwRocketGeo = trackGeo(new THREE.SphereGeometry(0.16, 6, 6));
  const fwRockets = [];
  for (let i = 0; i < MAX_FW_ROCKETS; i++) {
    const rMesh = new THREE.Mesh(
      fwRocketGeo,
      trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }))
    );
    rMesh.visible = false;
    worldRoot.add(rMesh);
    fwRockets.push({
      m: rMesh,
      active: false,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      targetY: 20,
      color: new THREE.Color(0xfacc15)
    });
  }

  const emberPos = new Float32Array(MAX_FW_EMBERS * 3);
  const emberCol = new Float32Array(MAX_FW_EMBERS * 3);
  const emberData = [];
  for (let i = 0; i < MAX_FW_EMBERS; i++) {
    emberPos[i * 3 + 1] = -999;
    emberData.push({ life: 0, maxLife: 1.4, vel: new THREE.Vector3(), baseCol: new THREE.Color() });
  }
  const emberGeo = trackGeo(new THREE.BufferGeometry());
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  emberGeo.setAttribute('color', new THREE.BufferAttribute(emberCol, 3));
  const emberMat = trackMat(new THREE.PointsMaterial({
    map: glowTex,
    size: 0.95,
    vertexColors: true,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  }));
  const emberPoints = new THREE.Points(emberGeo, emberMat);
  emberPoints.frustumCulled = false;
  worldRoot.add(emberPoints);

  function spawnEmberBurst(ox, oy, oz, color, count = 42) {
    let used = 0;
    for (let i = 0; i < MAX_FW_EMBERS; i++) {
      if (used >= count) break;
      const e = emberData[i];
      if (e.life <= 0) {
        emberPos[i * 3] = ox;
        emberPos[i * 3 + 1] = oy;
        emberPos[i * 3 + 2] = oz;
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(2 * Math.random() - 1);
        const spd = 6.5 + Math.random() * 8.5;
        e.vel.set(Math.sin(ph) * Math.cos(th) * spd, Math.cos(ph) * spd + 1.8, Math.sin(ph) * Math.sin(th) * spd);
        e.maxLife = 1.05 + Math.random() * 0.85;
        e.life = e.maxLife;
        const mixWhite = Math.random() < 0.25 ? 1.8 : 1.35;
        e.baseCol.copy(color).multiplyScalar(mixWhite);
        emberCol[i * 3] = e.baseCol.r;
        emberCol[i * 3 + 1] = e.baseCol.g;
        emberCol[i * 3 + 2] = e.baseCol.b;
        used++;
      }
    }
    emberGeo.attributes.position.needsUpdate = true;
    emberGeo.attributes.color.needsUpdate = true;
  }

  function spawnRocketSpark(ox, oy, oz, color) {
    for (let i = 0; i < MAX_FW_EMBERS; i++) {
      const e = emberData[i];
      if (e.life <= 0) {
        emberPos[i * 3] = ox + (Math.random() - 0.5) * 0.14;
        emberPos[i * 3 + 1] = oy - 0.1;
        emberPos[i * 3 + 2] = oz + (Math.random() - 0.5) * 0.14;
        e.vel.set((Math.random() - 0.5) * 1.1, -1.6 - Math.random() * 1.4, (Math.random() - 0.5) * 1.1);
        e.maxLife = 0.28 + Math.random() * 0.18;
        e.life = e.maxLife;
        e.baseCol.setRGB(1.6, 1.15, 0.45).lerp(color, 0.35);
        emberCol[i * 3] = e.baseCol.r;
        emberCol[i * 3 + 1] = e.baseCol.g;
        emberCol[i * 3 + 2] = e.baseCol.b;
        return;
      }
    }
  }

  function triggerFirework(x, y, z, colorHex = 0xfacc15) {
    const rocket = fwRockets.find((r) => !r.active);
    if (!rocket) return;
    let lx = x;
    let lz = z;
    if (Math.abs(lx) < 11.5 && lz > -15.5 && lz < 15.0) {
      lz = -19.5 - Math.random() * 4.5;
      lx = (Math.random() < 0.5 ? -1 : 1) * (9 + Math.random() * 9);
    }
    rocket.active = true;
    rocket.pos.set(lx, 1.2, lz);
    rocket.vel.set((Math.random() - 0.5) * 1.2, 20 + Math.random() * 4, (Math.random() - 0.5) * 1.0);
    rocket.targetY = Math.max(15.0, Math.min(23.5, y || 18.0));
    rocket.color.setHex(colorHex);
    rocket.m.material.color.copy(rocket.color).multiplyScalar(1.9);
    rocket.m.position.copy(rocket.pos);
    rocket.m.visible = true;
  }

  // 20. Lighting, Sky Mood & Dynamic Map Theme Switching
  function applyAtmosphere(moodKey, mapCfg = null) {
    const m = SKY_MOODS[moodKey] || SKY_MOODS.night;
    Object.assign(moodTarget, m);

    const skyTop = mapCfg?.skyColors?.top ?? m.zenith;
    const skyMid = mapCfg?.skyColors?.mid ?? m.mid;
    const skyHorizon = mapCfg?.skyColors?.horizon ?? m.horizon;
    const skyHaze = mapCfg?.skyColors?.haze ?? m.haze;
    const skyCloud = mapCfg?.skyColors?.cloudCol ?? m.cloudCol;
    const skyMoon = mapCfg?.skyColors?.moonCol ?? m.moonCol;
    const skyMoonHalo = mapCfg?.skyColors?.moonHalo ?? m.moonHalo;
    const fogHex = mapCfg?.fogHex ?? m.fog;
    const fogDensity = Number.isFinite(mapCfg?.fogDensity) ? mapCfg.fogDensity : m.fogDensity;
    const ambientTint = mapCfg?.ambientTint ?? null;

    sky.uniforms.uZenith.value.set(skyTop);
    sky.uniforms.uMid.value.set(skyMid);
    sky.uniforms.uHorizon.value.set(skyHorizon);
    sky.uniforms.uHaze.value.set(skyHaze);
    sky.uniforms.uCloudCol.value.set(skyCloud);
    sky.uniforms.uMoonCol.value.set(skyMoon);
    sky.uniforms.uMoonHalo.value.set(skyMoonHalo);

    scene.background.set(fogHex);
    scene.fog.color.set(fogHex);
    scene.fog.density = fogDensity;

    hemi.color.setHex(m.hemiSky);
    keyLight.color.setHex(m.keyCol);
    baseFlColor.setHex(m.flCol);
    baseBeamColor.setHex(m.beamCol);
    if (ambientTint != null) {
      const tint = new THREE.Color(ambientTint);
      hemi.color.lerp(tint, 0.42);
      keyLight.color.lerp(tint, 0.25);
      baseFlColor.lerp(tint, 0.45);
      baseBeamColor.lerp(tint, 0.48);
    }

    hemi.groundColor.setHex(m.hemiGround);
    hemi.intensity = m.hemiInt;
    keyLight.intensity = m.keyInt;
    rimLight.color.setHex(m.rimCol);
    rimLight.intensity = m.rimInt;
    baseFlInt.value = m.flInt;
    flPointLights.forEach((pt) => {
      pt.color.copy(baseFlColor);
      pt.intensity = m.flInt;
    });
    beamMat.uniforms.uColor.value.copy(baseBeamColor);
  }

  function setSkyMood(mood) {
    const key = SKY_MOODS[mood] ? mood : 'night';
    activeMood = key;
    const cfg = activeMapId ? getMapConfig(activeMapId) : null;
    applyAtmosphere(key, cfg && cfg.skyMood === key ? cfg : null);
  }

  function clearHeroProp() {
    heroPropGen++;
    if (heroPropGroup) {
      worldRoot.remove(heroPropGroup);
      disposeObjectTree(heroPropGroup);
      heroPropGroup = null;
    }
    heroPropLoadedId = null;
  }

  function normalizePropIds(propIds) {
    if (propIds == null) return null;
    const next = new Set();
    if (propIds instanceof Set || Array.isArray(propIds)) {
      for (const id of propIds) {
        if (typeof id === 'string' && HERO_PROP_ID_RE.test(id)) next.add(id);
      }
    }
    return next;
  }

  async function syncHeroPropForMap(mapId) {
    if (disposed || !heroPropsEnabled) {
      clearHeroProp();
      return null;
    }
    const spec = MAP_HERO_PROPS[mapId];
    if (!spec || !HERO_PROP_ID_RE.test(spec.id)) {
      clearHeroProp();
      return null;
    }
    if (heroPropLoadedId === spec.id && heroPropGroup) {
      return spec.id;
    }

    clearHeroProp();
    const myGen = heroPropGen;
    const available = heroPropOverrideSet ? heroPropOverrideSet : await fetchPropsManifestOnce();
    if (disposed || myGen !== heroPropGen || !heroPropsEnabled) return null;
    if (!available || !available.has(spec.id)) return null;

    const loader = await getSharedGltfLoader();
    if (disposed || myGen !== heroPropGen || !heroPropsEnabled || !loader) return null;

    const url = `/gali-cricket/models/props/${spec.id}.glb`;
    return new Promise((resolve) => {
      loader.load(
        url,
        (gltf) => {
          const sceneRoot = gltf && gltf.scene ? gltf.scene : null;
          if (!sceneRoot) {
            resolve(null);
            return;
          }
          if (disposed || myGen !== heroPropGen || !heroPropsEnabled) {
            disposeObjectTree(sceneRoot);
            resolve(null);
            return;
          }
          const holder = new THREE.Group();
          holder.name = `hero_prop_${spec.id}`;
          sceneRoot.traverse((obj) => {
            if (obj.isMesh) {
              obj.castShadow = activeQuality !== 'eco';
              obj.receiveShadow = true;
            }
          });
          sceneRoot.scale.setScalar(spec.scale || 1.0);
          sceneRoot.rotation.y = spec.rotY || 0;
          sceneRoot.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(sceneRoot);
          if (Number.isFinite(box.min.y)) {
            sceneRoot.position.y -= box.min.y;
          }
          holder.position.set(spec.x, spec.y, spec.z);
          holder.add(sceneRoot);
          worldRoot.add(holder);
          heroPropGroup = holder;
          heroPropLoadedId = spec.id;
          resolve(spec.id);
        },
        undefined,
        () => resolve(null)
      );
    });
  }

  function setHeroPropsEnabled(enabled, propIds = undefined) {
    heroPropsEnabled = Boolean(enabled);
    if (propIds !== undefined) {
      heroPropOverrideSet = normalizePropIds(propIds);
    }
    if (!heroPropsEnabled) {
      clearHeroProp();
      return Promise.resolve(null);
    }
    return syncHeroPropForMap(activeMapId || 'mumbai-chawl');
  }

  function getHeroPropsState() {
    return {
      enabled: heroPropsEnabled,
      loadedId: heroPropLoadedId,
      mapId: activeMapId || 'mumbai-chawl'
    };
  }

  function setMap(mapId) {
    if (disposed) return activeMapId;
    const cfg = getMapConfig(mapId || 'mumbai-chawl');
    const resolvedId = cfg?.id || 'mumbai-chawl';

    if (currentTheme && activeMapId === resolvedId) {
      return activeMapId;
    }

    // Dispose and unmount previous map theme and optional hero prop cleanly
    clearHeroProp();
    if (currentTheme) {
      if (currentTheme.group) worldRoot.remove(currentTheme.group);
      if (typeof currentTheme.dispose === 'function') {
        try { currentTheme.dispose(); } catch (_) {}
      }
      currentTheme = null;
    }

    // Build and mount new themed neighborhood props (using untracked makeCanvasTex so theme owns disposal)
    let nextTheme = null;
    try {
      nextTheme = buildMapThemeProps(resolvedId, THREE, makeCanvasTex);
    } catch (err) {
      console.warn('[world3d] buildMapThemeProps failed for', resolvedId, err);
    }
    if (nextTheme && nextTheme.group) {
      worldRoot.add(nextTheme.group);
    }
    currentTheme = nextTheme;
    activeMapId = resolvedId;
    currentMapLabel = String(cfg?.name || cfg?.city || 'SHANTI NAGAR CUP • NIGHT TURF').toUpperCase();

    // Open-sky street gully maps hide the enclosed box cage and show clean chalk boundaries
    const isOpenMap = cfg?.kind === 'open';
    cageGroup.visible = !isOpenMap;
    openBoundaryGroup.visible = isOpenMap;

    // Optional zero-404 Wave 3/4 Blender landmark prop outside the cage/pitch corridor
    if (heroPropsEnabled) {
      syncHeroPropForMap(resolvedId).catch(() => {});
    }

    // Sky mood, fog, floodlight ambient tint
    activeMood = SKY_MOODS[cfg?.skyMood] ? cfg.skyMood : activeMood;
    applyAtmosphere(activeMood, cfg);

    // Pitch surface color repaint (keeps white creases & gold emblem crisp!) + mild surface tint
    const surfaceColor = cfg?.pitchProfile?.surfaceColor || '#7f1d1d';
    pitchMaps.repaint(surfaceColor);
    pitchMat.color.set(surfaceColor).lerp(new THREE.Color(0xffffff), 0.84);

    // Wet puddle reflectivity on concrete apron
    activePuddleOpacity = Number.isFinite(cfg?.puddleOpacity) ? cfg.puddleOpacity : 0.45;
    applyDeckPuddleState();

    // Refresh scoreboard default map tagline without wiping active match scores
    updateScoreboard(lastScoreboardData || {});
    return activeMapId;
  }

  function getMapId() {
    return activeMapId || 'mumbai-chawl';
  }

  function setQuality(quality) {
    activeQuality = quality === 'eco' || quality === 'ultra' ? quality : 'high';
    setMoteDensity(activeQuality);

    const aniso = activeQuality === 'eco' ? 1 : (activeQuality === 'ultra' ? 8 : 4);
    const maxAniso = renderer.capabilities?.getMaxAnisotropy?.() || aniso;
    [turfMaps.albedo, pitchMaps.albedo, concreteMaps.albedo, netTex, sbTex].forEach((tx) => {
      if (tx) {
        tx.anisotropy = Math.min(aniso, maxAniso);
        tx.needsUpdate = true;
      }
    });

    if (activeQuality === 'eco') {
      keyLight.castShadow = false;
      beamMat.uniforms.uOpacity.value = 0.045;
      if ('environmentIntensity' in scene) scene.environmentIntensity = 0.55;
      beamMeshes.forEach((b) => { b.visible = false; });
    } else if (activeQuality === 'ultra') {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      if (keyLight.shadow.map) { keyLight.shadow.map.dispose(); keyLight.shadow.map = null; }
      beamMat.uniforms.uOpacity.value = 0.095;
      if ('environmentIntensity' in scene) scene.environmentIntensity = 0.95;
      beamMeshes.forEach((b) => { b.visible = true; });
    } else {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      if (keyLight.shadow.map) { keyLight.shadow.map.dispose(); keyLight.shadow.map = null; }
      beamMat.uniforms.uOpacity.value = 0.075;
      if ('environmentIntensity' in scene) scene.environmentIntensity = 0.85;
      beamMeshes.forEach((b) => { b.visible = true; });
    }
    applyDeckPuddleState();
  }

  // Mount initial theme & quality
  setMap(options.mapId || 'mumbai-chawl');
  setQuality(activeQuality);

  // 21. Resource Stats & Leak-Free dispose()
  function collectLiveResources() {
    const geos = new Set();
    const mats = new Set();
    const texs = new Set();
    const texKeys = ['map', 'bumpMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap', 'aoMap'];
    worldRoot.traverse((obj) => {
      if (obj.geometry) geos.add(obj.geometry);
      if (obj.material) {
        const list = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of list) {
          if (!m) continue;
          mats.add(m);
          for (const k of texKeys) {
            if (m[k] && m[k].isTexture) texs.add(m[k]);
          }
        }
      }
    });
    if (envRT && envRT.texture) texs.add(envRT.texture);
    return { geos, mats, texs };
  }

  function getResourceStats() {
    if (disposed) return { geometries: 0, textures: 0, materials: 0 };
    const { geos, mats, texs } = collectLiveResources();
    return {
      geometries: geos.size,
      textures: texs.size,
      materials: mats.size
    };
  }

  function dispose() {
    if (disposed) return;
    disposed = true;

    // 1. Dispose active hero prop and map theme first
    clearHeroProp();
    if (currentTheme) {
      if (currentTheme.group) worldRoot.remove(currentTheme.group);
      if (typeof currentTheme.dispose === 'function') {
        try { currentTheme.dispose(); } catch (_) {}
      }
      currentTheme = null;
    }

    // 2. Collect any remaining geometries, materials, and textures attached to worldRoot
    const live = collectLiveResources();
    live.geos.forEach((g) => geoSet.add(g));
    live.mats.forEach((m) => matSet.add(m));
    live.texs.forEach((t) => {
      if (!envRT || t !== envRT.texture) texSet.add(t);
    });

    // 3. Remove worldRoot and shadow maps
    if (keyLight.shadow && keyLight.shadow.map) {
      try { keyLight.shadow.map.dispose(); } catch (_) {}
      keyLight.shadow.map = null;
    }
    scene.remove(worldRoot);

    // 4. Dispose all tracked GPU assets cleanly
    texSet.forEach((t) => { try { t.dispose(); } catch (_) {} });
    matSet.forEach((m) => { try { m.dispose(); } catch (_) {} });
    geoSet.forEach((g) => { try { g.dispose(); } catch (_) {} });
    texSet.clear();
    matSet.clear();
    geoSet.clear();

    // 5. Dispose PMREM render target
    if (envRT) {
      if (scene.environment === envRT.texture) scene.environment = null;
      try { envRT.dispose(); } catch (_) {}
      envRT = null;
      envTex = null;
    }
  }

  // 22. World Per-Frame Animation Loop (zero per-frame allocations!)
  const tmpCol = new THREE.Color();
  const tmpFlareCol = new THREE.Color();
  let ballSparkAccum = 0;

  function step(dt, t, ctx = {}) {
    if (disposed) return;
    const safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
    const exciting = !!ctx.exciting;
    const dancing = !!ctx.dancing;
    const reducedFlash = !!ctx.reducedFlash;

    // Sky clouds & twinkling starfield
    sky.uniforms.uTime.value = t;

    // Active map theme animations (palms, lanterns, sea shimmer, etc.)
    if (currentTheme && typeof currentTheme.update === 'function') {
      currentTheme.update(t, safeDt);
    }

    // Finisher floodlight flare pulse
    if (finisherFlareTimer > 0) {
      finisherFlareTimer = Math.max(0, finisherFlareTimer - safeDt);
      const flare = (finisherFlareTimer / 0.95) * (reducedFlash ? 0.25 : 0.65);
      tmpFlareCol.copy(baseFlColor).lerp(finisherFlareColor, flare);
      flPointLights.forEach((pt) => {
        pt.color.copy(tmpFlareCol);
        pt.intensity = baseFlInt.value * (1 + flare * 0.45);
      });
      tmpFlareCol.copy(baseBeamColor).lerp(finisherFlareColor, flare);
      beamMat.uniforms.uColor.value.copy(tmpFlareCol);
      if (finisherFlareTimer === 0) {
        flPointLights.forEach((pt) => {
          pt.color.copy(baseFlColor);
          pt.intensity = baseFlInt.value;
        });
        beamMat.uniforms.uColor.value.copy(baseBeamColor);
      }
    }

    // Drifting dust motes in floodlight beams
    const moteCount = activeQuality === 'eco' ? 120 : (activeQuality === 'ultra' ? MAX_MOTES : 360);
    for (let i = 0; i < moteCount; i++) {
      const ph = motePhase[i];
      motePos[i * 3] += Math.sin(t * 0.45 + ph) * safeDt * 0.18;
      motePos[i * 3 + 1] += Math.cos(t * 0.35 + ph * 1.3) * safeDt * 0.09;
      if (motePos[i * 3 + 1] > 9.6) motePos[i * 3 + 1] = 0.9;
      if (motePos[i * 3 + 1] < 0.7) motePos[i * 3 + 1] = 9.2;
    }
    moteGeo.attributes.position.needsUpdate = true;

    // Subtle warm festoon bulb shimmer
    const shimmerAmp = reducedFlash ? 0.03 : (exciting || dancing ? 0.24 : 0.08);
    for (let i = 0; i < festoonCount; i++) {
      const s = 1.0 + Math.sin(t * (dancing ? 9.5 : 2.6) + i * 0.85) * shimmerAmp;
      tmpCol.copy(bulbColors[i]).multiplyScalar(s);
      festoonIM.setColorAt(i, tmpCol);
    }
    if (festoonIM.instanceColor) festoonIM.instanceColor.needsUpdate = true;

    // Animated perimeter spectators responding to live crowdMood (jumps, arm-waves, kalesh lean-in)
    if (crowdMoodTimer > 0) {
      crowdMoodTimer = Math.max(0, crowdMoodTimer - safeDt);
      if (crowdMoodTimer === 0) crowdMood = 'idle';
    }
    const effMood = (crowdMood !== 'idle') ? crowdMood : (dancing ? 'six' : (exciting ? 'cheer' : 'idle'));
    const isBigCheer = effMood === 'six' || effMood === 'wicket' || effMood === 'team_bat' || effMood === 'team_bowl';
    const cheerSpd = isBigCheer ? 11.0 : (effMood === 'cheer' ? 7.5 : (effMood === 'kalesh' ? 5.2 : 2.3));
    const cheerAmp = (isBigCheer ? 0.26 : (effMood === 'cheer' ? 0.16 : (effMood === 'gasp' ? 0.09 : 0.045))) * crowdIntensity;
    for (let i = 0; i < specCount; i++) {
      const sp = specPositions[i];
      const bob = Math.abs(Math.sin(t * cheerSpd + sp.phase)) * cheerAmp;
      const leanX = effMood === 'kalesh' ? -Math.sign(sp.x) * 0.18 : 0;
      const headShake = effMood === 'gasp' ? Math.sin(t * 10 + sp.phase) * 0.08 : 0;
      tmpM.makeTranslation(sp.x + leanX, sp.y + 0.56 + bob, sp.z);
      specBodyIM.setMatrixAt(i, tmpM);
      tmpM.makeTranslation(sp.x + leanX + headShake, sp.y + 1.16 + bob * 1.08, sp.z);
      specHeadIM.setMatrixAt(i, tmpM);

      const wave = isBigCheer
        ? 2.45 + Math.sin(t * 12 + sp.phase) * 0.45
        : (effMood === 'cheer' ? 1.85 + Math.sin(t * 8 + sp.phase) * 0.35 : (effMood === 'kalesh' ? 1.35 + Math.sin(t * 7 + sp.phase) * 0.25 : 0.18 + Math.sin(t * 2 + sp.phase) * 0.08));
      const armY = sp.y + (isBigCheer || effMood === 'cheer' ? 1.02 : 0.72) + bob * 1.05;
      tmpArmObj.position.set(sp.x + leanX - 0.28, armY, sp.z);
      tmpArmObj.rotation.set(0, 0, wave);
      tmpArmObj.updateMatrix();
      specArmLIM.setMatrixAt(i, tmpArmObj.matrix);
      tmpArmObj.position.set(sp.x + leanX + 0.28, armY, sp.z);
      tmpArmObj.rotation.set(0, 0, -wave);
      tmpArmObj.updateMatrix();
      specArmRIM.setMatrixAt(i, tmpArmObj.matrix);
    }
    specBodyIM.instanceMatrix.needsUpdate = true;
    specHeadIM.instanceMatrix.needsUpdate = true;
    specArmLIM.instanceMatrix.needsUpdate = true;
    specArmRIM.instanceMatrix.needsUpdate = true;

    // Twinkling phone flashlights intensifying on excitement
    const pCols = phoneGeo.attributes.color.array;
    const nPhones = pCols.length / 3;
    const pSpd = reducedFlash ? 1.2 : (exciting || dancing ? 8.0 : 2.2);
    const pBase = exciting || dancing ? 0.72 : 0.28;
    const pPeak = reducedFlash ? 0.85 : (exciting || dancing ? 1.95 : 1.05);
    for (let i = 0; i < nPhones; i++) {
      const wave = 0.5 + 0.5 * Math.sin(t * pSpd + i * 2.17);
      const inten = pBase + wave * (pPeak - pBase);
      pCols[i * 3] = inten;
      pCols[i * 3 + 1] = inten * 0.94;
      pCols[i * 3 + 2] = inten * (dancing && i % 3 === 0 ? 1.15 : 0.78);
    }
    phoneGeo.attributes.color.needsUpdate = true;
    phoneMat.size = exciting || dancing ? (reducedFlash ? 0.75 : 1.02) : 0.68;

    // Ball special VFX aura pulse + spark trail
    if (ball.visible && activeBallVfx !== 'normal') {
      const pulse = 1.0 + Math.sin(t * 24) * 0.14;
      ballAura.scale.setScalar(pulse);
      ballSparkAccum += safeDt;
      if (ballSparkAccum >= 0.018) {
        ballSparkAccum = 0;
        spawnBallSpark();
        if (!reducedFlash) spawnBallSpark();
      }
    }
    let bsDirty = false;
    for (let i = 0; i < MAX_BALL_SPARKS; i++) {
      const s = ballSparkData[i];
      if (s.life > 0) {
        bsDirty = true;
        s.life -= safeDt * (activeBallVfx === 'normal' ? 2.6 : 1.0);
        if (s.life <= 0) {
          ballSparkPos[i * 3 + 1] = -999;
        } else {
          const fade = s.life / s.maxLife;
          ballSparkPos[i * 3] += s.vel.x * safeDt;
          ballSparkPos[i * 3 + 1] += s.vel.y * safeDt;
          ballSparkPos[i * 3 + 2] += s.vel.z * safeDt;
          s.vel.y += (activeBallVfx === 'fire' ? 1.8 : -1.2) * safeDt;
          ballSparkCol[i * 3] = s.baseCol.r * fade;
          ballSparkCol[i * 3 + 1] = s.baseCol.g * fade;
          ballSparkCol[i * 3 + 2] = s.baseCol.b * fade;
        }
      }
    }
    if (bsDirty) {
      ballSparkGeo.attributes.position.needsUpdate = true;
      ballSparkGeo.attributes.color.needsUpdate = true;
    }

    // Finisher shockwave rings & radial spark burst
    for (const ring of fxRings) {
      if (ring.life <= 0) continue;
      if (ring.delay > 0) {
        ring.delay -= safeDt;
        if (ring.delay <= 0) ring.mesh.visible = true;
        continue;
      }
      ring.life -= safeDt;
      if (ring.life <= 0) {
        ring.mesh.visible = false;
        continue;
      }
      const p = 1 - ring.life / ring.maxLife;
      const eased = 1 - Math.pow(1 - p, 2.2);
      ring.mesh.scale.setScalar(0.35 + eased * ring.maxScale);
      ring.mat.opacity = (1 - p) * (reducedFlash ? 0.55 : 0.92);
    }

    let fxDirty = false;
    for (let i = 0; i < MAX_FX_SPARKS; i++) {
      const s = fxSparkData[i];
      if (s.life > 0) {
        fxDirty = true;
        s.life -= safeDt;
        if (s.life <= 0) {
          fxSparkPos[i * 3 + 1] = -999;
        } else {
          const fade = s.life / s.maxLife;
          s.vel.y -= 9.8 * safeDt;
          fxSparkPos[i * 3] += s.vel.x * safeDt;
          fxSparkPos[i * 3 + 1] += s.vel.y * safeDt;
          fxSparkPos[i * 3 + 2] += s.vel.z * safeDt;
          if (fxSparkPos[i * 3 + 1] < 0.06) {
            fxSparkPos[i * 3 + 1] = 0.06;
            s.vel.y *= -0.35;
            s.vel.x *= 0.82;
            s.vel.z *= 0.82;
          }
          fxSparkCol[i * 3] = s.baseCol.r * fade;
          fxSparkCol[i * 3 + 1] = s.baseCol.g * fade;
          fxSparkCol[i * 3 + 2] = s.baseCol.b * fade;
        }
      }
    }
    if (fxDirty) {
      fxSparkGeo.attributes.position.needsUpdate = true;
      fxSparkGeo.attributes.color.needsUpdate = true;
    }

    // Physics wickets
    nearStumps.step(safeDt);
    farStumps.step(safeDt);

    // Confetti pool
    for (const c of confettiPool) {
      if (c.life > 0) {
        c.life -= safeDt;
        c.v.y -= 9.5 * safeDt;
        c.m.position.addScaledVector(c.v, safeDt);
        c.m.rotation.x += c.rv.x * safeDt;
        c.m.rotation.y += c.rv.y * safeDt;
        if (c.m.position.y < 0.03) {
          c.m.position.y = 0.03;
          c.v.y *= -0.25;
          c.v.x *= 0.8;
          c.v.z *= 0.8;
        }
        if (c.life <= 0) c.m.visible = false;
      }
    }

    // Turf bounce dust puffs
    for (const d of dustPool) {
      if (d.life > 0) {
        d.life -= safeDt;
        const p = 1 - Math.max(0, d.life) / d.maxLife;
        d.m.position.addScaledVector(d.v, safeDt);
        d.v.multiplyScalar(0.92);
        d.m.scale.setScalar(0.35 + p * 1.65);
        d.mat.opacity = (1 - p) * 0.62;
        if (d.life <= 0) d.m.visible = false;
      }
    }

    // Fireworks rockets + glowing ember trails
    let emberDirty = false;
    for (const r of fwRockets) {
      if (!r.active) continue;
      r.vel.y -= 4.2 * safeDt;
      r.pos.addScaledVector(r.vel, safeDt);
      r.m.position.copy(r.pos);
      if (!reducedFlash && Math.random() < 0.72) {
        spawnRocketSpark(r.pos.x, r.pos.y, r.pos.z, r.color);
        emberDirty = true;
      }
      if (r.pos.y >= r.targetY || r.vel.y <= 1.2) {
        r.active = false;
        r.m.visible = false;
        spawnEmberBurst(r.pos.x, r.pos.y, r.pos.z, r.color, reducedFlash ? 24 : 44);
        emberDirty = true;
      }
    }
    for (let i = 0; i < MAX_FW_EMBERS; i++) {
      const e = emberData[i];
      if (e.life > 0) {
        emberDirty = true;
        e.life -= safeDt;
        if (e.life <= 0) {
          emberPos[i * 3 + 1] = -999;
        } else {
          const fade = e.life / e.maxLife;
          e.vel.y -= 7.8 * safeDt;
          e.vel.multiplyScalar(0.975);
          emberPos[i * 3] += e.vel.x * safeDt;
          emberPos[i * 3 + 1] += e.vel.y * safeDt;
          emberPos[i * 3 + 2] += e.vel.z * safeDt;
          emberCol[i * 3] = e.baseCol.r * fade;
          emberCol[i * 3 + 1] = e.baseCol.g * fade;
          emberCol[i * 3 + 2] = e.baseCol.b * fade;
        }
      }
    }
    if (emberDirty) {
      emberGeo.attributes.position.needsUpdate = true;
      emberGeo.attributes.color.needsUpdate = true;
    }
  }

  return {
    nearStumps,
    farStumps,
    tossBat,
    ball,
    ballTrail,
    aimRing,
    sweetRing,
    setSkyMood,
    setQuality,
    setMap,
    getMapId,
    setHeroPropsEnabled,
    getHeroPropsState,
    updateScoreboard,
    burstConfetti,
    triggerFirework,
    spawnDustPuff,
    triggerFinisherFX,
    triggerGlassSmashFX,
    setBallVfx,
    setCrowdMood,
    getResourceStats,
    dispose,
    step
  };
}
