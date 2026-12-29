import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

// ---------- Seeded RNG for Deterministic Craftsmanship ----------
function makeRng(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---------- CanvasTexture Helper ----------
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

// ---------- Procedural PBR Surface Maps ----------
function createTurfMaps() {
  const rng = makeRng(4201);
  const albedo = makeCanvasTex(512, 512, (ctx, w, h) => {
    // Alternating lush mowed synthetic turf bands
    const bands = 2;
    const bw = w / bands;
    for (let b = 0; b < bands; b++) {
      ctx.fillStyle = b % 2 === 0 ? '#0d6b34' : '#138141';
      ctx.fillRect(b * bw, 0, bw, h);
    }
    // Subtle blade streaks
    for (let i = 0; i < 18000; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const v = rng();
      if (v < 0.44) ctx.fillStyle = 'rgba(4, 38, 17, 0.30)';
      else if (v < 0.85) ctx.fillStyle = 'rgba(110, 231, 155, 0.14)';
      else ctx.fillStyle = 'rgba(220, 252, 231, 0.09)';
      ctx.fillRect(x, y, 1.5, 3 + rng() * 2);
    }
    // Black rubber turf infill granules
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = 'rgba(3, 12, 8, 0.28)';
      ctx.fillRect(rng() * w, rng() * h, 1.5, 1.5);
    }
  }, 4, 6, true, 8);

  const bump = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 11000; i++) {
      const v = 70 + Math.floor(rng() * 116);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, 6, 9, false, 4);

  const roughness = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#d4d4d4';
    ctx.fillRect(0, 0, w, h);
    // Subtle dew dampness variance across turf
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

function createPitchMaps() {
  const rng = makeRng(8812);
  // Pitch mat is 2.85m × 19.6m (z: -9.8..+9.8). Stumps sit at z = ±8.15.
  // In canvas Y (0..1024): stump crease = 512 ± (8.15 / 9.8) * 512 => 86px and 938px.
  const farStumpY = 512 - Math.round((8.15 / 9.8) * 512);  // 86
  const nearStumpY = 512 + Math.round((8.15 / 9.8) * 512); // 938
  const creaseOffset = Math.round((1.22 / 19.6) * 1024);   // 64px in front of stumps

  const albedo = makeCanvasTex(512, 1024, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#7f1d1d');
    g.addColorStop(0.08, '#991b1b');
    g.addColorStop(0.5, '#c42b2b');
    g.addColorStop(0.92, '#991b1b');
    g.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Woven ribbed synthetic mat grain
    for (let y = 0; y < h; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.035)';
      ctx.fillRect(0, y, w, 1.5);
    }
    for (let x = 0; x < w; x += 6) {
      ctx.fillStyle = 'rgba(0,0,0,0.04)';
      ctx.fillRect(x, 0, 1, h);
    }

    // Stitched outer gold border trim
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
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
          ? `rgba(255, 236, 209, ${alpha * (0.4 + rng() * 0.6)})`
          : `rgba(38, 10, 10, ${alpha * 0.9})`;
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
      // Bowling crease (aligned right under the stumps!)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fillRect(w * 0.14, stumpY - 4, w * 0.72, 8);
      // Popping crease
      ctx.fillRect(16, popY - 6, w - 32, 12);
      // Return creases
      ctx.fillRect(w * 0.14, Math.min(stumpY, popY) - 18, 9, Math.abs(popY - stumpY) + 52);
      ctx.fillRect(w * 0.86 - 9, Math.min(stumpY, popY) - 18, 9, Math.abs(popY - stumpY) + 52);
      // Subtle stump slot dots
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
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.62)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(250, 204, 21, 0.78)';
    ctx.font = '900 22px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NIGHT', 0, -4);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.75)';
    ctx.font = '800 20px system-ui, -apple-system, sans-serif';
    ctx.fillText('TURF', 0, 20);
    ctx.restore();
  }, 1, 1, true, 8);

  const bump = makeCanvasTex(256, 512, (ctx, w, h) => {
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

  const roughness = makeCanvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#b4b4b4';
    ctx.fillRect(0, 0, w, h);
    // Scuffed dust patches slightly rougher
    [72, h - 72].forEach((cy) => {
      for (let i = 0; i < 45; i++) {
        ctx.fillStyle = 'rgba(235,235,235,0.22)';
        ctx.beginPath();
        ctx.arc(w / 2 + (rng() - 0.5) * 90, cy + (rng() - 0.5) * 70, 5 + rng() * 14, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }, 1, 1, false, 4);

  return { albedo, bump, roughness };
}

function createRooftopConcreteMaps() {
  const rng = makeRng(2193);
  const albedo = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#171f2e';
    ctx.fillRect(0, 0, w, h);
    // Expansion slab joints
    ctx.strokeStyle = 'rgba(5, 8, 16, 0.72)';
    ctx.lineWidth = 4;
    for (let x = 0; x <= w; x += 128) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y <= h; y += 128) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    // Weathered aggregate speckles & damp blotches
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
      const v = rng() < 0.5 ? 12 : 48;
      ctx.fillStyle = `rgba(${v},${v + 6},${v + 18},0.28)`;
      ctx.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, 10, 10, true, 8);

  // Specular puddle roughness map: dark = glossy wet puddle, bright = dry rough concrete
  const roughness = makeCanvasTex(512, 512, (ctx, w, h) => {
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
      g.addColorStop(0, 'rgba(22, 22, 22, 0.92)');
      g.addColorStop(0.65, 'rgba(42, 42, 42, 0.72)');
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

function createNetTexture() {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round';
    const step = 32;
    // Soft outer sheath sheen
    ctx.strokeStyle = 'rgba(110, 231, 183, 0.28)';
    ctx.lineWidth = 4.5;
    for (let i = -h; i < w + h; i += step) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i, h); ctx.lineTo(i + h, 0); ctx.stroke();
    }
    // Crisp inner nylon strand
    ctx.strokeStyle = 'rgba(167, 243, 208, 0.62)';
    ctx.lineWidth = 1.6;
    for (let i = -h; i < w + h; i += step) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i, h); ctx.lineTo(i + h, 0); ctx.stroke();
    }
  }, 14, 5, true, 8);
}

function createHoardingTexture(title, sub, bg1, bg2, accent, tag = 'SPONSOR') {
  return makeCanvasTex(1024, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, bg1);
    g.addColorStop(1, bg2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Subtle diagonal print sheen stripes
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

    // Inner backlit frame border
    ctx.strokeStyle = accent;
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, w - 48, h - 48);

    // Tiny corner badge
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(38, 34, 150, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#090d16';
    ctx.font = '900 18px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tag, 113, 56);

    // Bold title
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 88px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 12;
    ctx.fillText(title, w / 2, 146, w - 90);
    ctx.shadowBlur = 0;

    // Subtitle
    ctx.fillStyle = accent;
    ctx.font = '800 40px system-ui, -apple-system, sans-serif';
    ctx.fillText(sub, w / 2, 212, w - 90);
  }, 1, 1, true, 8);
}

function createBuildingTextures(baseColor, seed) {
  const rng = makeRng(seed * 997 + 31);
  const w = 512, h = 512;
  const cols = 4;
  const floors = 8;
  const cellW = w / cols;
  const cellH = h / floors;

  const albedoCv = document.createElement('canvas');
  albedoCv.width = w; albedoCv.height = h;
  const actx = albedoCv.getContext('2d');

  const emitCv = document.createElement('canvas');
  emitCv.width = w; emitCv.height = h;
  const ectx = emitCv.getContext('2d');

  actx.fillStyle = baseColor;
  actx.fillRect(0, 0, w, h);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  // Monsoon vertical plaster stains
  for (let i = 0; i < 28; i++) {
    const sx = rng() * w;
    actx.fillStyle = rng() < 0.5 ? 'rgba(0,0,0,0.09)' : 'rgba(255,255,255,0.03)';
    actx.fillRect(sx, rng() * 140, 6 + rng() * 18, 120 + rng() * 340);
  }

  for (let r = 0; r < floors; r++) {
    const fy = r * cellH;
    // Floor slab ledge & shadow strip
    actx.fillStyle = 'rgba(0,0,0,0.34)';
    actx.fillRect(0, fy + cellH - 10, w, 10);
    actx.fillStyle = 'rgba(255,255,255,0.06)';
    actx.fillRect(0, fy, w, 3);

    for (let c = 0; c < cols; c++) {
      const fx = c * cellW;
      const wx = fx + 22;
      const wy = fy + 14;
      const ww = cellW - 44;
      const wh = cellH - 30;
      const roll = rng();

      // Recessed sill frame
      actx.fillStyle = '#060a14';
      actx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);

      if (roll < 0.36) {
        // Lit Indian flat interior variations: warm tube, tungsten, TV blue, festive curtain
        let winColor = '#fde68a';
        let tintBottom = '#b45309';
        if (roll < 0.14) { winColor = '#fef08a'; tintBottom = '#d97706'; }
        else if (roll < 0.24) { winColor = '#fed7aa'; tintBottom = '#9a3412'; }
        else if (roll < 0.31) { winColor = '#bae6fd'; tintBottom = '#0284c7'; }
        else { winColor = '#e9d5ff'; tintBottom = '#7e22ce'; }

        const g = actx.createLinearGradient(wx, wy, wx, wy + wh);
        g.addColorStop(0, winColor);
        g.addColorStop(1, tintBottom);
        actx.fillStyle = g;
        actx.fillRect(wx, wy, ww, wh);
        ectx.fillStyle = g;
        ectx.fillRect(wx, wy, ww, wh);

        // Occasional curtain silhouette
        if (rng() < 0.55) {
          actx.fillStyle = 'rgba(15, 23, 42, 0.38)';
          ectx.fillStyle = 'rgba(0, 0, 0, 0.52)';
          const cw = ww * (0.2 + rng() * 0.22);
          actx.fillRect(wx, wy, cw, wh);
          ectx.fillRect(wx, wy, cw, wh);
        }
      } else {
        actx.fillStyle = '#0a1020';
        actx.fillRect(wx, wy, ww, wh);
      }

      // Security window grille bars (very Indian apartment!)
      actx.strokeStyle = 'rgba(10, 12, 18, 0.72)';
      actx.lineWidth = 2.5;
      actx.strokeRect(wx, wy, ww, wh);
      actx.beginPath();
      actx.moveTo(wx + ww * 0.5, wy);
      actx.lineTo(wx + ww * 0.5, wy + wh);
      actx.moveTo(wx, wy + wh * 0.55);
      actx.lineTo(wx + ww, wy + wh * 0.55);
      actx.stroke();

      ectx.strokeStyle = '#000000';
      ectx.lineWidth = 3;
      ectx.beginPath();
      ectx.moveTo(wx + ww * 0.5, wy);
      ectx.lineTo(wx + ww * 0.5, wy + wh);
      ectx.stroke();
    }
  }

  const albedo = new THREE.CanvasTexture(albedoCv);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping;
  albedo.anisotropy = 4;

  const emissive = new THREE.CanvasTexture(emitCv);
  emissive.colorSpace = THREE.SRGBColorSpace;
  emissive.wrapS = emissive.wrapT = THREE.RepeatWrapping;
  emissive.anisotropy = 2;

  return { albedo, emissive };
}

function createBallMaps() {
  const rng = makeRng(771);
  const albedo = makeCanvasTex(512, 256, (ctx, w, h) => {
    // Vibrant fluorescent night-turf taped tennis ball
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#bef264');
    g.addColorStop(0.5, '#d9f900');
    g.addColorStop(1, '#a3e635');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Subtle felt nap texture
    for (let i = 0; i < 4500; i++) {
      ctx.fillStyle = rng() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.10)';
      ctx.fillRect(rng() * w, rng() * h, 2, 2);
    }
    // Red-ish/white crisp tennis-ball taped seam curves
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

    // Classic half-taped electrical tape band (authentic Gali Cricket taped tennis ball!)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.fillRect(0, h * 0.46, w, 3);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fillRect(0, h * 0.48, w, 10);
  }, 1, 1, true, 4);

  const bump = makeCanvasTex(256, 128, (ctx, w, h) => {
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

function createSoftGlowSpriteTex(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.45)') {
  return makeCanvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, inner);
    g.addColorStop(0.28, mid);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 1, 1, true, 1);
}

function createTossFaceTexture(isWet) {
  const rng = makeRng(isWet ? 901 : 402);
  return makeCanvasTex(256, 768, (ctx, w, h) => {
    if (isWet) {
      // GEELA: wet glossy dark indigo-blue saturated willow
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#0f2544');
      g.addColorStop(0.5, '#1d4ed8');
      g.addColorStop(1, '#0b1e38');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Wet sheen streaks & droplets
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
      // SOOKHA: dry warm Kashmir willow wood grain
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
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0b122c);

    // Subtle dark turf floor bounce
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshBasicMaterial({ color: 0x0b4a26 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -4;
    envScene.add(floor);

    // Warm horizon skyline bounce band
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(18, 18, 4.5, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x2b1d42, side: THREE.BackSide })
    );
    band.position.y = 0;
    envScene.add(band);

    // 4 crisp warm LED floodlight panels for glossy reflections on helmets/shades/puddles
    const panelGeo = new THREE.PlaneGeometry(5, 2.6);
    const panelMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.8, 2.1), side: THREE.DoubleSide });
    [[-10, 8, -10], [10, 8, -10], [-10, 8, 10], [10, 8, 10]].forEach(([x, y, z]) => {
      const p = new THREE.Mesh(panelGeo, panelMat);
      p.position.set(x, y, z);
      p.lookAt(0, 0, 0);
      envScene.add(p);
    });

    // Subtle purple/cyan neon rim strips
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
    pmrem.dispose();
    // Clean temporary env scene meshes
    envScene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
    return rt.texture;
  } catch {
    return null;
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
    fogDensity: 0.0115,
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
    fogDensity: 0.012,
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
    fogDensity: 0.0115,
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

// ---------- Procedural GLSL Sky Dome ----------
function createSkyDome(initialMood) {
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

  const mat = new THREE.ShaderMaterial({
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

        // Smooth vertical night sky gradient
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.34, elev));
        col = mix(col, uZenith, smoothstep(0.24, 0.90, elev));

        // Warm sodium city light-pollution glow at horizon band
        float cityGlow = pow(max(1.0 - elev, 0.0001), 6.2);
        col += uHaze * cityGlow * 0.24;

        // Subtle horizon magenta-amber skyline undulation
        float azim = atan(d.x, d.z);
        float cityWave = 0.72 + 0.28 * sin(azim * 5.0 + 1.1) * cos(azim * 3.0);
        col += uHaze * pow(max(1.0 - abs(d.y + 0.02), 0.0001), 16.0) * 0.14 * cityWave;

        // Crisp procedural twinkling starfield (suppressed low on horizon)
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

        // Drifting volumetric-look night clouds
        if (d.y > 0.02) {
          vec2 cloudUv = d.xz / (d.y + 0.22) * 1.65;
          cloudUv += vec2(uTime * 0.014, uTime * 0.006);
          float c1 = fbm(cloudUv);
          float c2 = fbm(cloudUv * 1.9 - vec2(uTime * 0.010, 0.0));
          float density = smoothstep(0.46, 0.78, c1 * 0.7 + c2 * 0.35);
          float cloudFade = smoothstep(0.02, 0.20, d.y) * (1.0 - smoothstep(0.65, 0.98, d.y) * 0.35);
          // Warm underlighting from Indian city glow + moon rim
          float moonLit = pow(max(dot(d, uMoonDir), 0.0001), 4.0);
          vec3 cloudShade = mix(uCloudCol, uHaze * 0.55 + uCloudCol, cityGlow * 0.65);
          cloudShade += uMoonHalo * moonLit * 0.22;
          col = mix(col, cloudShade, density * cloudFade * 0.52);
        }

        // Crescent moon with atmospheric halo glow
        float md = dot(d, uMoonDir);
        float halo = pow(max(md, 0.0001), 22.0) * 0.28 + pow(max(md, 0.0001), 240.0) * 0.45;
        col += uMoonHalo * halo;

        float moonDisc = smoothstep(0.99835, 0.9988, md);
        if (moonDisc > 0.0) {
          vec3 shadowDir = normalize(uMoonDir + vec3(0.024, 0.018, 0.0));
          float cutout = smoothstep(0.99842, 0.99888, dot(d, shadowDir));
          float crescent = clamp(moonDisc - cutout * 0.96, 0.0, 1.0);
          // Soft earthshine on dark moon side
          col += uMoonHalo * moonDisc * 0.14;
          col += uMoonCol * crescent * 1.45;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(158, 36, 22), mat);
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

// ---------- Volumetric Additive Light Cone Shader ----------
function createVolumetricBeamMat(hexColor) {
  return new THREE.ShaderMaterial({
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
  });
}

// ---------- Main Exported World Factory ----------
export function createWorld3D(scene, renderer, options = {}) {
  let activeQuality = options.quality || 'high';
  let activeMood = options.mood || 'night';
  const moodTarget = { ...SKY_MOODS[activeMood] || SKY_MOODS.night };

  // 1. Procedural Night Environment Reflection Map (PMREM)
  const envTex = createNightEnvironment(renderer);
  if (envTex) {
    scene.environment = envTex;
    if ('environmentIntensity' in scene) scene.environmentIntensity = 0.85;
  }

  scene.background = new THREE.Color(moodTarget.fog);
  scene.fog = new THREE.FogExp2(moodTarget.fog, moodTarget.fogDensity);

  // 2. Sky Dome
  const sky = createSkyDome(activeMood);
  scene.add(sky.mesh);

  // 3. Lighting Rig (floodlights + moonlight + turf bounce)
  const hemi = new THREE.HemisphereLight(moodTarget.hemiSky, moodTarget.hemiGround, moodTarget.hemiInt);
  scene.add(hemi);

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
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(moodTarget.rimCol, moodTarget.rimInt);
  rimLight.position.set(-15, 13, -17);
  scene.add(rimLight);

  const flPositions = [
    [-9.65, 11.4, -14.25],
    [9.65, 11.4, -14.25],
    [-9.65, 11.4, 14.25],
    [9.65, 11.4, 14.25]
  ];
  const flPointLights = flPositions.map(([lx, ly, lz]) => {
    const pt = new THREE.PointLight(moodTarget.flCol, moodTarget.flInt, 32, 1.45);
    pt.position.set(lx * 0.88, ly - 1.4, lz * 0.88);
    scene.add(pt);
    return pt;
  });

  // 4. Wet Concrete Rooftop Apron & Parapet
  const concreteMaps = createRooftopConcreteMaps();
  const deckMat = new THREE.MeshStandardMaterial({
    map: concreteMaps.albedo,
    roughnessMap: concreteMaps.roughness,
    roughness: activeQuality === 'eco' ? 0.92 : 1.0,
    metalness: activeQuality === 'eco' ? 0.04 : 0.22
  });
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), deckMat);
  deck.rotation.x = -Math.PI / 2;
  deck.position.y = -0.06;
  deck.receiveShadow = true;
  scene.add(deck);

  // Subtle rooftop parapet border wall & concrete terrace trim outside the cage
  const parapetMat = new THREE.MeshStandardMaterial({ color: 0x263144, roughness: 0.85, metalness: 0.08 });
  const copingMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72, metalness: 0.14 });
  const addParapet = (w, d, x, z) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 1.15, d), parapetMat);
    wall.position.set(x, 0.51, z);
    wall.receiveShadow = true;
    scene.add(wall);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.12, d + 0.14), copingMat);
    cap.position.set(x, 1.12, z);
    scene.add(cap);
  };
  addParapet(34.6, 0.45, 0, -18.8);
  addParapet(34.6, 0.45, 0, 20.8);
  addParapet(0.45, 39.6, -17.2, 1.0);
  addParapet(0.45, 39.6, 17.2, 1.0);

  // Terrace stairwell entrance hut (iconic Mumbai/Delhi rooftop detail!)
  const hutGroup = new THREE.Group();
  const hutMat = new THREE.MeshStandardMaterial({ color: 0x2c3648, roughness: 0.88 });
  const hutBody = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.7, 3.8), hutMat);
  hutBody.position.y = 1.3;
  hutGroup.add(hutBody);
  const hutDoor = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 0.12), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5, metalness: 0.45 }));
  hutDoor.position.set(1.72, 0.96, 0.4);
  hutDoor.rotation.y = Math.PI / 2;
  hutGroup.add(hutDoor);
  const hutRoof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.22, 4.2), copingMat);
  hutRoof.position.y = 2.74;
  hutGroup.add(hutRoof);
  // Warm stairwell sconce glow
  const sconce = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.34, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.5, roughness: 0.2 })
  );
  sconce.position.set(1.78, 2.1, -0.55);
  hutGroup.add(sconce);
  hutGroup.position.set(-14.2, -0.04, 12.2);
  scene.add(hutGroup);

  // 5. Lush Striped Synthetic Turf, Cushioned Padding & Red-Carpet Pitch
  const turfMaps = createTurfMaps();
  const turfMat = new THREE.MeshStandardMaterial({
    map: turfMaps.albedo,
    bumpMap: turfMaps.bump,
    bumpScale: 0.032,
    roughnessMap: turfMaps.roughness,
    roughness: 0.96,
    metalness: 0.02
  });
  const turf = new THREE.Mesh(new THREE.BoxGeometry(18.3, 0.08, 28.4), turfMat);
  turf.position.y = -0.04;
  turf.receiveShadow = true;
  scene.add(turf);

  // Crisp cushioned turf border padding around playing rectangle
  const padMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.12 });
  const padTrimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.48, metalness: 0.18 });
  const addBorderPad = (w, d, x, z, isTrim = true) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w, 0.24, d), padMat);
    p.position.set(x, 0.08, z);
    p.receiveShadow = true;
    scene.add(p);
    if (isTrim) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(w > d ? w : 0.08, 0.05, d > w ? d : 0.08), padTrimMat);
      strip.position.set(x, 0.21, z);
      scene.add(strip);
    }
  };
  addBorderPad(0.28, 28.6, -9.2, 0);
  addBorderPad(0.28, 28.6, 9.2, 0);
  addBorderPad(18.6, 0.28, 0, -14.2);
  // Short side curb returns at +Z corners keeping center camera 100% open
  addBorderPad(3.6, 0.22, -7.45, 14.2, true);
  addBorderPad(3.6, 0.22, 7.45, 14.2, true);

  // Stitched Red-Carpet Pitch Mat
  const pitchMaps = createPitchMaps();
  const pitchMat = new THREE.MeshStandardMaterial({
    map: pitchMaps.albedo,
    bumpMap: pitchMaps.bump,
    bumpScale: 0.018,
    roughnessMap: pitchMaps.roughness,
    roughness: 0.86,
    metalness: 0.04
  });
  const pitch = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.03, 19.6), pitchMat);
  pitch.position.y = 0.015;
  pitch.receiveShadow = true;
  scene.add(pitch);

  // 6. Heavy Box-Cricket Steel Truss Cage, Arched Rafters & Diamond-Mesh Netting
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.36, metalness: 0.78 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.74 });
  const netTex = createNetTexture();
  const netMat = new THREE.MeshStandardMaterial({
    map: netTex,
    transparent: true,
    opacity: 0.56,
    roughness: 0.48,
    metalness: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const roofNetMat = netMat.clone();
  roofNetMat.opacity = 0.38;

  // Vertical I-beam/steel posts with bolted base plates
  const postXs = [-9.2, 9.2];
  const postZs = [-14.2, -9.4, -4.7, 0, 4.7, 9.4, 14.2];
  const postGeo = new THREE.BoxGeometry(0.22, 7.85, 0.22);
  const flangeGeo = new THREE.BoxGeometry(0.32, 7.85, 0.06);
  const basePlateGeo = new THREE.BoxGeometry(0.56, 0.08, 0.56);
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
  scene.add(postsIM, baseIM, flangeIM);

  // Top perimeter steel girders (left, right, far end)
  const leftBeam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 28.6), steelMat);
  leftBeam.position.set(-9.2, 7.8, 0);
  const rightBeam = leftBeam.clone();
  rightBeam.position.x = 9.2;
  const farBeam = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.30, 0.24), steelMat);
  farBeam.position.set(0, 7.8, -14.2);
  const midRailL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 28.4), darkSteelMat);
  midRailL.position.set(-9.2, 4.1, 0);
  const midRailR = midRailL.clone();
  midRailR.position.x = 9.2;
  scene.add(leftBeam, rightBeam, farBeam, midRailL, midRailR);

  // Overhead diagonal Warren-style truss arched rafters
  const festoonBulbPositions = [];
  const trussZs = [-14.0, -9.35, -4.65, 0, 4.65, 9.35, 14.0];
  const webMatrices = [];
  const chordLowerPts = [];
  const chordUpperPts = [];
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
    const lowArch = new THREE.Mesh(new THREE.TubeGeometry(lowCurve, 20, 0.065, 6, false), steelMat);
    const highArch = new THREE.Mesh(new THREE.TubeGeometry(highCurve, 20, 0.065, 6, false), darkSteelMat);
    scene.add(lowArch, highArch);

    // Diagonal lattice struts between upper & lower chords
    const segs = 10;
    for (let s = 0; s < segs; s++) {
      const a = lowCurve.getPoint(s / segs);
      const b = highCurve.getPoint((s + 0.5) / segs);
      const c = lowCurve.getPoint((s + 1) / segs);
      [ [a, b], [b, c] ].forEach(([p1, p2]) => {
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

    // Festoon bulb positions hanging beneath every interior arch (skip extreme ends for cleaner scoreboard view)
    if (ti > 0 && ti < trussZs.length - 1) {
      for (let k = 1; k <= 9; k++) {
        const pt = lowCurve.getPoint(k / 10);
        const sag = Math.sin((k / 10) * Math.PI) * 0.24;
        festoonBulbPositions.push(new THREE.Vector3(pt.x, pt.y - 0.14 - sag, pt.z));
      }
    }
    if (ti === 1) {
      for (let s = 0; s <= 12; s++) {
        chordLowerPts.push(lowCurve.getPoint(s / 12));
        chordUpperPts.push(highCurve.getPoint(s / 12));
      }
    }
  });
  const webGeo = new THREE.CylinderGeometry(0.025, 0.025, 1, 5);
  const webIM = new THREE.InstancedMesh(webGeo, darkSteelMat, webMatrices.length);
  webMatrices.forEach((m, i) => webIM.setMatrixAt(i, m));
  scene.add(webIM);

  // Side eave longitudinal festoon strings
  [-8.95, 8.95].forEach((sx) => {
    for (let z = -12.6; z <= 12.6; z += 1.68) {
      const sag = Math.sin(((z + 12.6) / 25.2) * Math.PI * 5) * 0.09;
      festoonBulbPositions.push(new THREE.Vector3(sx, 7.55 - Math.abs(sag), z));
    }
  });

  // Side & end diamond-mesh netting (leave +Z open for camera sightline!)
  const leftNet = new THREE.Mesh(new THREE.PlaneGeometry(28.4, 7.7), netMat);
  leftNet.rotation.y = Math.PI / 2;
  leftNet.position.set(-9.18, 3.9, 0);
  const rightNet = new THREE.Mesh(new THREE.PlaneGeometry(28.4, 7.7), netMat);
  rightNet.rotation.y = -Math.PI / 2;
  rightNet.position.set(9.18, 3.9, 0);
  // Far netting left/right wings flank the LED Scoreboard cleanly so ZERO mesh blurs scoreboard text!
  const backNetL = new THREE.Mesh(new THREE.PlaneGeometry(4.7, 7.7), netMat);
  backNetL.position.set(-6.85, 3.9, -14.18);
  const backNetR = new THREE.Mesh(new THREE.PlaneGeometry(4.7, 7.7), netMat);
  backNetR.position.set(6.85, 3.9, -14.18);
  const backNetLow = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 4.1), netMat);
  backNetLow.position.set(0, 2.05, -14.18);
  scene.add(leftNet, rightNet, backNetL, backNetR, backNetLow);

  // Curved translucent roof net above trusses
  const roofCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-9.2, 8.22, 0),
    new THREE.Vector3(0, 11.16, 0),
    new THREE.Vector3(9.2, 8.22, 0)
  );
  const roofSegs = 12;
  const roofPts = roofCurve.getPoints(roofSegs);
  const roofGeo = new THREE.BufferGeometry();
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
  const roofNet = new THREE.Mesh(roofGeo, roofNetMat);
  scene.add(roofNet);

  // Draped Festoon Bulbs (InstancedMesh for 1 draw call!)
  const bulbGeo = new THREE.SphereGeometry(0.115, 10, 8);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const festoonCount = festoonBulbPositions.length;
  const festoonIM = new THREE.InstancedMesh(bulbGeo, bulbMat, festoonCount);
  const bulbColors = festoonBulbPositions.map((pos, i) => {
    tmpM.makeTranslation(pos.x, pos.y, pos.z);
    festoonIM.setMatrixAt(i, tmpM);
    const warm = i % 3 === 0 ? new THREE.Color(1.45, 0.92, 0.30) : new THREE.Color(1.55, 1.18, 0.42);
    festoonIM.setColorAt(i, warm);
    return warm;
  });
  festoonIM.instanceMatrix.needsUpdate = true;
  if (festoonIM.instanceColor) festoonIM.instanceColor.needsUpdate = true;
  scene.add(festoonIM);

  // 7. 4 Corner Floodlight Masts, Bloom-Ready LED Head Panels & Volumetric Cones
  const ledTileMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.25, 1.75), toneMapped: false });
  const beamMat = createVolumetricBeamMat(moodTarget.beamCol);
  const beamMeshes = [];
  const guyCableMat = new THREE.LineBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.72 });

  flPositions.forEach(([lx, ly, lz]) => {
    const mastGrp = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, ly, 8), steelMat);
    pole.position.set(lx, ly / 2, lz);
    pole.castShadow = true;
    mastGrp.add(pole);

    // Steel collar rings along mast
    [3.5, 7.2, 10.6].forEach((ry) => {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 8), darkSteelMat);
      collar.position.set(lx, ry, lz);
      mastGrp.add(collar);
    });

    // Taut steel diagonal guide cables anchored to rooftop parapet side
    const anchorX = lx + (lx < 0 ? -4.2 : 4.2);
    const anchorZ = lz + (lz < 0 ? -2.8 : 2.8);
    const cableGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(lx, ly - 0.8, lz),
      new THREE.Vector3(anchorX, 0.1, anchorZ)
    ]);
    mastGrp.add(new THREE.Line(cableGeo, guyCableMat));

    // Angled LED floodlight bank head housing
    const headGrp = new THREE.Group();
    headGrp.position.set(lx, ly + 0.3, lz);
    headGrp.lookAt(0, 1.2, lz > 0 ? 3.5 : -3.5);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.75, 1.45, 0.36), darkSteelMat);
    headGrp.add(frame);
    // 6 bright LED emitter tiles (3x2 grid)
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        const tile = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.52), ledTileMat);
        tile.position.set(-0.84 + c * 0.84, -0.32 + r * 0.64, 0.2);
        headGrp.add(tile);
      }
    }
    mastGrp.add(headGrp);
    scene.add(mastGrp);

    // Volumetric soft additive light cone aiming diagonally onto pitch
    const coneGeo = new THREE.ConeGeometry(8.4, 19.5, 22, 1, true);
    const cone = new THREE.Mesh(coneGeo, beamMat);
    const tgt = new THREE.Vector3(0, 0.4, lz > 0 ? 3.2 : -3.2);
    const orig = new THREE.Vector3(lx * 0.94, ly + 0.1, lz * 0.94);
    const mid = orig.clone().lerp(tgt, 0.48);
    cone.position.copy(mid);
    cone.lookAt(tgt);
    cone.rotateX(-Math.PI / 2);
    scene.add(cone);
    beamMeshes.push(cone);
  });

  // 8. Dark Matte Sightscreen Behind Far Stumps (for elite white/lime ball visibility!)
  const sightFrame = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.75, 0.24), darkSteelMat);
  sightFrame.position.set(0, 2.72, -13.92);
  scene.add(sightFrame);
  const sightFace = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 2.45),
    new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.94, metalness: 0.05 })
  );
  sightFace.position.set(0, 2.72, -13.78);
  scene.add(sightFace);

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
  const hoardingFrameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.85 });
  const placeHoarding = (hd, w, h, x, y, z, rotY) => {
    const tex = createHoardingTexture(...hd);
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: 0xffffff,
      emissiveMap: tex,
      emissiveIntensity: 0.42,
      roughness: 0.30,
      metalness: 0.14
    });
    const grp = new THREE.Group();
    const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.12), hoardingFrameMat);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
    face.position.z = 0.068;
    grp.add(back, face);
    grp.position.set(x, y, z);
    grp.rotation.y = rotY;
    scene.add(grp);
  };
  // Far wall bottom hoardings (clean continuous strip)
  for (let i = 0; i < 5; i++) {
    placeHoarding(hoardData[i], 3.42, 1.24, -7.12 + i * 3.56, 0.68, -13.94, 0);
  }
  // Left & Right side hoardings (facing inward!)
  [0, 1, 2, 3].forEach((i) => {
    placeHoarding(hoardData[i + 4], 5.6, 1.22, -8.98, 0.68, -9.8 + i * 6.5, Math.PI / 2);
    placeHoarding(hoardData[(i + 2) % hoardData.length], 5.6, 1.22, 8.98, 0.68, -9.8 + i * 6.5, -Math.PI / 2);
  });

  // 10. Live 3D LED Stadium Scoreboard (mounted cleanly above far sightscreen, facing +Z!)
  const sbCanvas = document.createElement('canvas');
  sbCanvas.width = 1024;
  sbCanvas.height = 384;
  const sbCtx = sbCanvas.getContext('2d');
  const sbTex = new THREE.CanvasTexture(sbCanvas);
  sbTex.colorSpace = THREE.SRGBColorSpace;
  sbTex.anisotropy = 8;

  const sbGrp = new THREE.Group();
  sbGrp.position.set(0, 5.72, -14.12);
  // Heavy outer steel housing + bezel
  const sbBody = new THREE.Mesh(new THREE.BoxGeometry(8.9, 3.45, 0.55), darkSteelMat);
  sbGrp.add(sbBody);
  const sbTrimTop = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.14, 0.12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.0, 0.18), toneMapped: false })
  );
  sbTrimTop.position.set(0, 1.76, 0.24);
  sbGrp.add(sbTrimTop);
  const sbTrimBot = sbTrimTop.clone();
  sbTrimBot.position.y = -1.76;
  sbGrp.add(sbTrimBot);

  // Side speaker array boxes flanking scoreboard
  [-4.95, 4.95].forEach((sx) => {
    const spk = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.8, 0.65), hoardingFrameMat);
    spk.position.set(sx, 0, -0.02);
    sbGrp.add(spk);
    const grille = new THREE.Mesh(
      new THREE.PlaneGeometry(0.65, 2.4),
      new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.9, metalness: 0.3 })
    );
    grille.position.set(sx, 0, 0.31);
    sbGrp.add(grille);
  });

  // Grounded steel support legs behind sightscreen
  [-3.8, 3.8].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 6.2, 0.32), steelMat);
    leg.position.set(lx, -3.1, -0.18);
    sbGrp.add(leg);
  });

  // Emissive LED screen face (facing +Z toward batter & camera)
  const sbScreenMat = new THREE.MeshStandardMaterial({
    map: sbTex,
    emissive: 0xffffff,
    emissiveMap: sbTex,
    emissiveIntensity: 0.85,
    roughness: 0.22,
    metalness: 0.1
  });
  const sbScreen = new THREE.Mesh(new THREE.PlaneGeometry(8.36, 3.12), sbScreenMat);
  sbScreen.position.z = 0.29;
  sbGrp.add(sbScreen);
  scene.add(sbGrp);

  function updateScoreboard(data = {}) {
    const ctx = sbCtx;
    const w = sbCanvas.width;
    const h = sbCanvas.height;

    const batTeam = String(data.batTeam || 'SHANTI XI').toUpperCase().slice(0, 18);
    const bowlTeam = String(data.bowlTeam || 'ROYAL XI').toUpperCase().slice(0, 18);
    const score = Number.isFinite(data.score) ? data.score : 0;
    const wickets = Number.isFinite(data.wickets) ? data.wickets : 0;
    const overs = data.overs != null ? String(data.overs) : '0.0';
    const maxOvers = data.maxOvers != null ? String(data.maxOvers) : '2';
    const targetText = data.targetText ? String(data.targetText).toUpperCase() : 'SHANTI NAGAR CUP • NIGHT TURF';
    const overLog = Array.isArray(data.overLog) ? data.overLog.slice(-6) : [];
    const freeHit = !!data.freeHit;
    const banner = data.banner ? String(data.banner).toUpperCase() : '';

    // Deep glossy OLED black-navy screen bg
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#070b18');
    bg.addColorStop(1, '#0d1528');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle glowing gold/emerald header stripe
    ctx.fillStyle = '#111d38';
    ctx.fillRect(0, 0, w, 66);
    ctx.fillStyle = freeHit ? '#f59e0b' : '#34d399';
    ctx.fillRect(0, 64, w, 4);

    // Header matchup text (sized cleanly so all 12 fictional captain names fit uncut)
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

    // Big crisp tabular score readout
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 148px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.shadowColor = 'rgba(56, 189, 248, 0.35)';
    ctx.shadowBlur = 16;
    ctx.fillText(`${score}/${wickets}`, 32, 232);
    ctx.shadowBlur = 0;

    // Overs readout block on right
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

    // Free Hit badge
    if (freeHit) {
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(w - 315, 218, 285, 48, 12);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 28px system-ui, sans-serif';
      ctx.fillText('FREE HIT!', w - 172, 252);
    } else {
      // Target / match context line
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fde047';
      ctx.font = '800 27px system-ui, sans-serif';
      ctx.fillText(targetText, 36, 276, w - 380);
    }

    // Bottom bar: Over ball dots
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

    // Event flash banner ribbon if present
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

    // Crisp subtle LED matrix scanline overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);

    sbTex.needsUpdate = true;
  }
  updateScoreboard({});

  // 11. Multi-Layered Indian Apartment Skyline (17 Detailed + 10 Distant Towers)
  const bPalette = ['#232d40', '#2b283b', '#222f3c', '#332833', '#1f293b', '#2e2a28'];
  const balconyMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85, metalness: 0.1 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.6 });
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.44, metalness: 0.12 });
  const tankRibMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.5 });
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.55, metalness: 0.25 });
  const acMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.65, metalness: 0.25 });
  const dishMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.35 });

  // Inner ring surrounding all 360° (keeping clear corridor |x|<22 & z:-20..22 for camera orbits!)
  const innerBuildings = [
    [-26, -30, 11, 24, 10], [-13, -31, 11.5, 29, 10.5], [0, -32, 12, 22, 10],
    [13, -31, 11.5, 30, 10.5], [26, -30, 11, 23, 10],
    [-27, -18, 10.5, 21, 11], [-27, -4, 11, 26, 12], [-26, 10, 10.5, 19, 11], [-27, 23, 11, 22, 10],
    [27, -17, 10.5, 25, 11], [27, -3, 11, 20, 12], [26, 11, 10.5, 24, 11], [27, 23, 11, 19, 10],
    [-18, 31, 12, 20, 10], [-4, 33, 13, 24, 10], [11, 32, 11.5, 18, 10], [23, 33, 11, 21, 10]
  ];

  const acMatrices = [];
  const dishMatrices = [];
  const balconyMatrices = [];
  const specPositions = [];
  const phonePts = [];
  const rngWorld = makeRng(2026);

  innerBuildings.forEach(([bx, bz, bw, bh, bd], idx) => {
    const tex = createBuildingTextures(bPalette[idx % bPalette.length], idx + 1);
    const bMat = new THREE.MeshStandardMaterial({
      map: tex.albedo,
      emissive: 0xffffff,
      emissiveMap: tex.emissive,
      emissiveIntensity: 0.42,
      roughness: 0.86,
      metalness: 0.05
    });
    const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bMat);
    bldg.position.set(bx, bh / 2 - 0.1, bz);
    scene.add(bldg);

    // Rooftop penthouse water-tank hut + blue overhead water tank + PVC pipe
    const hut = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.34, 2.4, bd * 0.32), parapetMat);
    hut.position.set(bx + (idx % 2 ? -bw * 0.18 : bw * 0.18), bh + 1.1, bz);
    scene.add(hut);

    const tx = bx + (idx % 2 ? bw * 0.22 : -bw * 0.22);
    const tz = bz + (idx % 3 === 0 ? -1.4 : 1.4);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 2.0, 12), tankMat);
    tank.position.set(tx, bh + 0.9, tz);
    scene.add(tank);
    const rib = new THREE.Mesh(new THREE.TorusGeometry(1.07, 0.06, 6, 12), tankRibMat);
    rib.rotation.x = Math.PI / 2;
    rib.position.set(tx, bh + 1.35, tz);
    scene.add(rib);
    const pvc = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 6), pipeMat);
    pvc.position.set(tx + 1.0, bh - 0.4, tz);
    scene.add(pvc);

    // Determine building front face looking toward stadium center (0,0,0)
    const dirToCenter = new THREE.Vector2(-bx, -bz).normalize();
    const faceZ = Math.abs(dirToCenter.y) >= Math.abs(dirToCenter.x);
    const faceSign = faceZ ? Math.sign(dirToCenter.y) : Math.sign(dirToCenter.x);
    const faceDist = (faceZ ? bd : bw) / 2;

    // 3D protruding balconies, AC outdoor units, DTH satellite dishes & spectators!
    const numBalcFloors = Math.min(4, Math.floor((bh - 7) / 4.2));
    for (let f = 0; f < numBalcFloors; f++) {
      const fy = 7.8 + f * 4.2;
      const offsetAlong = (f % 2 === 0 ? -1 : 1) * (faceZ ? bw : bd) * 0.2;
      const px = faceZ ? bx + offsetAlong : bx + faceSign * (faceDist + 0.55);
      const pz = faceZ ? bz + faceSign * (faceDist + 0.55) : bz + offsetAlong;

      dummyObj.position.set(px, fy, pz);
      dummyObj.rotation.set(0, faceZ ? 0 : Math.PI / 2, 0);
      dummyObj.scale.set(faceZ ? 3.8 : 3.4, 1, 1);
      dummyObj.updateMatrix();
      balconyMatrices.push(dummyObj.matrix.clone());

      // Populate spectators & phone flashlights on balconies!
      const sCount = 1 + Math.floor(rngWorld() * 3);
      for (let s = 0; s < sCount; s++) {
        const slide = (s - (sCount - 1) / 2) * 0.85;
        const sx = faceZ ? px + slide : px;
        const sz = faceZ ? pz : pz + slide;
        specPositions.push({ x: sx, y: fy + 0.14, z: sz, phase: rngWorld() * Math.PI * 2 });
        if (rngWorld() < 0.72) {
          phonePts.push(sx + (rngWorld() - 0.5) * 0.25, fy + 1.15 + rngWorld() * 0.35, sz + (rngWorld() - 0.5) * 0.25);
        }
      }

      // AC outdoor unit beside balcony
      const acX = faceZ ? bx - offsetAlong : bx + faceSign * (faceDist + 0.22);
      const acZ = faceZ ? bz + faceSign * (faceDist + 0.22) : bz - offsetAlong;
      dummyObj.position.set(acX, fy + 1.1, acZ);
      dummyObj.rotation.set(0, faceZ ? 0 : Math.PI / 2, 0);
      dummyObj.scale.set(1, 1, 1);
      dummyObj.updateMatrix();
      acMatrices.push(dummyObj.matrix.clone());

      // Satellite dish on upper balcony corners
      if (f === numBalcFloors - 1 || rngWorld() < 0.32) {
        dummyObj.position.set(px + (faceZ ? 1.55 : 0), fy + 0.82, pz + (faceZ ? 0 : 1.35));
        dummyObj.rotation.set(-0.5, Math.atan2(-bx, -bz), 0);
        dummyObj.scale.set(1, 1, 1);
        dummyObj.updateMatrix();
        dishMatrices.push(dummyObj.matrix.clone());
      }
    }

    // Extra twinkling window phone lights across building facade
    for (let k = 0; k < 4; k++) {
      const fx = faceZ ? bx + (rngWorld() - 0.5) * (bw * 0.72) : bx + faceSign * (faceDist + 0.35);
      const fz = faceZ ? bz + faceSign * (faceDist + 0.35) : bz + (rngWorld() - 0.5) * (bd * 0.72);
      phonePts.push(fx, 4.5 + rngWorld() * (bh - 7), fz);
    }
  });

  // Distant city skyline silhouette towers + aviation red beacons
  const distantMat = new THREE.MeshBasicMaterial({ color: 0x0d152a });
  const beaconMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.25, 0.2), toneMapped: false });
  const beaconMeshes = [];
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2 + 0.25;
    const dist = 52 + rngWorld() * 14;
    const bw = 10 + rngWorld() * 7;
    const bh = 28 + rngWorld() * 24;
    const bd = 10 + rngWorld() * 7;
    const tx = Math.cos(ang) * dist;
    const tz = Math.sin(ang) * dist;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), distantMat);
    tower.position.set(tx, bh / 2 - 2, tz);
    scene.add(tower);
    if (bh > 38) {
      const bcn = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 6), beaconMat);
      bcn.position.set(tx, bh - 1.2, tz);
      scene.add(bcn);
      beaconMeshes.push(bcn);
    }
  }

  // Batched InstancedMesh balconies, AC units, satellite dishes
  if (balconyMatrices.length) {
    const bSlabIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.16, 1.35), balconyMat, balconyMatrices.length);
    const bRailIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.72, 0.08), railMat, balconyMatrices.length);
    balconyMatrices.forEach((m, i) => {
      bSlabIM.setMatrixAt(i, m);
      const rm = m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.42, 0.62));
      bRailIM.setMatrixAt(i, rm);
    });
    scene.add(bSlabIM, bRailIM);
  }
  if (acMatrices.length) {
    const acIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.85, 0.58, 0.42), acMat, acMatrices.length);
    acMatrices.forEach((m, i) => acIM.setMatrixAt(i, m));
    scene.add(acIM);
  }
  if (dishMatrices.length) {
    const dishIM = new THREE.InstancedMesh(new THREE.ConeGeometry(0.45, 0.25, 10), dishMat, dishMatrices.length);
    dishMatrices.forEach((m, i) => dishIM.setMatrixAt(i, m));
    scene.add(dishIM);
  }

  // 12. Streetlamps & Stylized Parked 3D Auto-Rickshaw / Scooters Outside Cage
  const lampHeadMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.25, 0.45), toneMapped: false });
  [[-13.5, -15.6], [13.5, -15.6], [-14.2, 2.0], [14.2, 2.0]].forEach(([sx, sz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.2, 7), darkSteelMat);
    pole.position.set(sx, 2.54, sz);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(sx < 0 ? 1.3 : -1.3, 0.09, 0.09), darkSteelMat);
    arm.position.set(sx + (sx < 0 ? 0.55 : -0.55), 5.08, sz);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.26), lampHeadMat);
    head.position.set(sx + (sx < 0 ? 1.05 : -1.05), 5.0, sz);
    scene.add(pole, arm, head);
  });

  // Iconic yellow-green Indian auto-rickshaw silhouette parked outside corner fence
  const makeAutoRickshaw = (x, z, rotY) => {
    const g = new THREE.Group();
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45, metalness: 0.3 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, metalness: 0.2 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 2.2), greenMat);
    body.position.y = 0.65;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.72, 1.9), yellowMat);
    canopy.position.set(0, 1.38, -0.1);
    const shield = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.08), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.6 }));
    shield.position.set(0, 1.25, 0.92);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    hl.position.set(0, 0.65, 1.12);
    [[-0.62, 0.25, -0.7], [0.62, 0.25, -0.7], [0, 0.25, 0.85]].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.16, 10), tireMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, wy, wz);
      g.add(w);
    });
    g.add(body, canopy, shield, hl);
    g.position.set(x, -0.04, z);
    g.rotation.y = rotY;
    scene.add(g);
  };
  makeAutoRickshaw(-13.4, -12.6, 0.52);

  // Stylized parked scooters near opposite terrace railing
  const makeScooter = (x, z, rotY, col) => {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.45 });
    const deckB = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 1.4), bodyMat);
    deckB.position.y = 0.45;
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.82, 0.18), bodyMat);
    stem.position.set(0, 0.78, 0.52);
    stem.rotation.x = -0.22;
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.08), darkSteelMat);
    handle.position.set(0, 1.16, 0.44);
    g.add(deckB, stem, handle);
    g.position.set(x, -0.04, z);
    g.rotation.y = rotY;
    scene.add(g);
  };
  makeScooter(12.8, -12.4, -0.65, 0x38bdf8);
  makeScooter(13.8, -10.8, -0.82, 0xf43f5e);

  // 13. Animated Spectators (Balconies + Perimeter) & Twinkling Phone Flashlights
  // Add perimeter terrace spectators outside side netting
  [[-10.4, -5], [-10.6, 1.5], [-10.5, 6.2], [10.4, -4.2], [10.7, 2.2], [10.5, 7.0]].forEach(([sx, sz], i) => {
    specPositions.push({ x: sx, y: 0.0, z: sz, phase: i * 1.15 });
    phonePts.push(sx, 1.25, sz);
  });

  const specBodyGeo = new THREE.CapsuleGeometry(0.22, 0.65, 4, 7);
  const specHeadGeo = new THREE.SphereGeometry(0.17, 7, 6);
  const specBodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 });
  const specHeadMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
  const specCount = specPositions.length;
  const specBodyIM = new THREE.InstancedMesh(specBodyGeo, specBodyMat, specCount);
  const specHeadIM = new THREE.InstancedMesh(specHeadGeo, specHeadMat, specCount);
  const shirtPalette = [0xf43f5e, 0x3b82f6, 0xfacc15, 0x10b981, 0xa855f7, 0xf97316, 0xe2e8f0];
  specPositions.forEach((sp, i) => {
    specBodyIM.setColorAt(i, new THREE.Color(shirtPalette[i % shirtPalette.length]));
    tmpM.makeTranslation(sp.x, sp.y + 0.56, sp.z);
    specBodyIM.setMatrixAt(i, tmpM);
    tmpM.makeTranslation(sp.x, sp.y + 1.16, sp.z);
    specHeadIM.setMatrixAt(i, tmpM);
  });
  if (specBodyIM.instanceColor) specBodyIM.instanceColor.needsUpdate = true;
  scene.add(specBodyIM, specHeadIM);

  // Twinkling phone flashlights across apartments
  const phoneGeo = new THREE.BufferGeometry();
  phoneGeo.setAttribute('position', new THREE.Float32BufferAttribute(phonePts, 3));
  const phoneBaseColors = new Float32Array(phonePts.length);
  for (let i = 0; i < phonePts.length / 3; i++) {
    phoneBaseColors[i * 3] = 1.0;
    phoneBaseColors[i * 3 + 1] = 0.96;
    phoneBaseColors[i * 3 + 2] = 0.85;
  }
  phoneGeo.setAttribute('color', new THREE.BufferAttribute(phoneBaseColors, 3));
  const glowTex = createSoftGlowSpriteTex('rgba(255,255,255,1)', 'rgba(254,240,138,0.65)');
  const phoneMat = new THREE.PointsMaterial({
    map: glowTex,
    size: 0.72,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  });
  const phonePoints = new THREE.Points(phoneGeo, phoneMat);
  scene.add(phonePoints);

  // 14. Drifting Illuminated Night Dust Motes Inside Floodlight Cones
  const MAX_MOTES = 620;
  const motePos = new Float32Array(MAX_MOTES * 3);
  const motePhase = new Float32Array(MAX_MOTES);
  for (let i = 0; i < MAX_MOTES; i++) {
    motePos[i * 3] = (rngWorld() - 0.5) * 18.0;
    motePos[i * 3 + 1] = 0.8 + rngWorld() * 8.6;
    motePos[i * 3 + 2] = (rngWorld() - 0.5) * 26.0;
    motePhase[i] = rngWorld() * Math.PI * 2;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    map: glowTex,
    color: 0xfef3c7,
    size: 0.14,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const dustMotes = new THREE.Points(moteGeo, moteMat);
  const setMoteDensity = (q) => {
    const count = q === 'eco' ? 120 : (q === 'ultra' ? MAX_MOTES : 360);
    moteGeo.setDrawRange(0, count);
  };
  setMoteDensity(activeQuality);
  scene.add(dustMotes);

  // 15. Physics Wickets (3 Stumps + 2 Zing-Style LED Bails glowing orange on shatter!)
  function makeStumpSet(zPos) {
    const group = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.42, metalness: 0.08, emissive: 0xca8a04, emissiveIntensity: 0.12 });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });
    const bailMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.32, emissive: 0xf97316, emissiveIntensity: 0.08 });
    const sticks = [];
    [-0.18, 0, 0.18].forEach((ox) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.034, 0.90, 10), woodMat);
      m.position.set(ox, 0.45, 0);
      m.castShadow = true;
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.14, 10), bandMat);
      stripe.position.y = 0.06;
      m.add(stripe);
      group.add(m);
      sticks.push({ m, home: new THREE.Vector3(ox, 0.45, 0), v: new THREE.Vector3(), rv: new THREE.Vector3(), restY: 0.035 });
    });
    const bails = [];
    [-0.09, 0.09].forEach((ox) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.17, 8), bailMat);
      b.rotation.z = Math.PI / 2;
      b.position.set(ox, 0.92, 0);
      b.castShadow = true;
      group.add(b);
      bails.push({ m: b, home: new THREE.Vector3(ox, 0.92, 0), v: new THREE.Vector3(), rv: new THREE.Vector3(), restY: 0.024 });
    });
    group.position.set(0, 0, zPos);
    scene.add(group);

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
        // Zing LED bails ignite glowing orange/red!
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

  // 16. Hero Spinning Toss Bat (Geela glossy wet dark/blue side vs Sookha dry willow side)
  const tossBat = new THREE.Group();
  const wetFaceMat = new THREE.MeshStandardMaterial({
    map: createTossFaceTexture(true),
    roughness: 0.14,
    metalness: 0.22
  });
  const dryFaceMat = new THREE.MeshStandardMaterial({
    map: createTossFaceTexture(false),
    roughness: 0.72,
    metalness: 0.02
  });
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0xc29860, roughness: 0.58 });
  // BoxGeometry material order: +X, -X, +Y, -Y, +Z (Geela), -Z (Sookha)
  const tbBlade = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 2.35, 0.18),
    [edgeMat, edgeMat, edgeMat, edgeMat, wetFaceMat, dryFaceMat]
  );
  tbBlade.castShadow = true;
  const tbShoulders = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.15), edgeMat);
  tbShoulders.position.y = 1.24;
  const tbHandle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.085, 1.05, 12),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 })
  );
  tbHandle.position.y = 1.78;
  const tbGripRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.088, 0.088, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 })
  );
  tbGripRing.position.y = 2.02;
  tossBat.add(tbBlade, tbShoulders, tbHandle, tbGripRing);
  tossBat.position.set(0, 2.2, 0);
  tossBat.visible = false;
  scene.add(tossBat);

  // 17. Ball, Trail (16 fading glow spheres), Aim Reticle & Timing Ring
  const ballMaps = createBallMaps();
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.118, 22, 18),
    new THREE.MeshStandardMaterial({
      map: ballMaps.albedo,
      bumpMap: ballMaps.bump,
      bumpScale: 0.012,
      roughness: 0.44,
      emissive: 0xa3e635,
      emissiveIntensity: 0.34
    })
  );
  ball.castShadow = true;
  ball.visible = false;
  scene.add(ball);

  const ballTrail = [];
  for (let i = 0; i < 16; i++) {
    const f = 1 - i / 16;
    const sp = new THREE.Mesh(
      new THREE.SphereGeometry(0.105 * (0.28 + f * 0.72), 8, 8),
      new THREE.MeshBasicMaterial({
        color: i < 4 ? 0xfef08a : 0xfacc15,
        transparent: true,
        opacity: f * 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false
      })
    );
    sp.visible = false;
    scene.add(sp);
    ballTrail.push(sp);
  }

  // Bowling pitch aim reticle (parent Mesh retains .material.color compatibility!)
  const aimRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.055, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.92, toneMapped: false })
  );
  const aimInner = new THREE.Mesh(
    new THREE.RingGeometry(0.08, 0.16, 20),
    new THREE.MeshBasicMaterial({ color: 0xfff7ed, side: THREE.DoubleSide, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  aimRing.add(aimInner);
  aimRing.rotation.x = Math.PI / 2;
  aimRing.position.set(0, 0.05, -5.5);
  aimRing.visible = false;
  scene.add(aimRing);

  // Batting timing sweet-spot ring
  const sweetRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.66, 0.046, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.92, toneMapped: false })
  );
  const sweetHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.78, 32),
    new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  sweetRing.add(sweetHalo);
  sweetRing.position.set(0, 1.05, 6.9);
  sweetRing.visible = false;
  scene.add(sweetRing);

  // 18. Confetti Pool
  const confettiPool = [];
  const confGeo = new THREE.BoxGeometry(0.19, 0.14, 0.03);
  const confCols = [0xfacc15, 0xf97316, 0x34d399, 0xec4899, 0x38bdf8, 0xa855f7];
  for (let i = 0; i < 140; i++) {
    const m = new THREE.Mesh(confGeo, new THREE.MeshBasicMaterial({ color: confCols[i % confCols.length], side: THREE.DoubleSide }));
    m.visible = false;
    scene.add(m);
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

  // 19. Turf Bounce Chalk / Dust Puff Pool
  const dustGeo = new THREE.PlaneGeometry(0.62, 0.62);
  const dustTex = createSoftGlowSpriteTex('rgba(241,245,249,0.72)', 'rgba(203,213,225,0.28)');
  const dustPool = [];
  for (let i = 0; i < 42; i++) {
    const mat = new THREE.MeshBasicMaterial({
      map: dustTex,
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const m = new THREE.Mesh(dustGeo, mat);
    m.visible = false;
    scene.add(m);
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

  // 20. Real Fireworks Rocket + Glowing Ember Trails Pool (outside cage!)
  const MAX_FW_ROCKETS = 6;
  const MAX_FW_EMBERS = 280;
  const fwRockets = [];
  for (let i = 0; i < MAX_FW_ROCKETS; i++) {
    const rMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
    );
    rMesh.visible = false;
    scene.add(rMesh);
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
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  emberGeo.setAttribute('color', new THREE.BufferAttribute(emberCol, 3));
  const emberMat = new THREE.PointsMaterial({
    map: glowTex,
    size: 0.95,
    vertexColors: true,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  });
  const emberPoints = new THREE.Points(emberGeo, emberMat);
  emberPoints.frustumCulled = false;
  scene.add(emberPoints);

  function spawnEmberBurst(ox, oy, oz, color, count = 42) {
    let used = 0;
    for (let i = 0; i < MAX_FW_EMBERS; i++) {
      if (used >= count) break;
      const e = emberData[i];
      if (e.life <= 0) {
        emberPos[i * 3] = ox;
        emberPos[i * 3 + 1] = oy;
        emberPos[i * 3 + 2] = oz;
        // Spherical burst with slight ring emphasis
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(2 * Math.random() - 1);
        const spd = 6.5 + Math.random() * 8.5;
        e.vel.set(Math.sin(ph) * Math.cos(th) * spd, Math.cos(ph) * spd + 1.8, Math.sin(ph) * Math.sin(th) * spd);
        e.maxLife = 1.05 + Math.random() * 0.85;
        e.life = e.maxLife;
        // HDR boost so selective bloom lights up the embers!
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
    // Keep launch safely outside the box cage if caller passes near-pitch coords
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

  // 21. Public Control API
  function setSkyMood(mood) {
    const key = SKY_MOODS[mood] ? mood : 'night';
    activeMood = key;
    const m = SKY_MOODS[key];
    Object.assign(moodTarget, m);

    sky.uniforms.uZenith.value.setHex(m.zenith);
    sky.uniforms.uMid.value.setHex(m.mid);
    sky.uniforms.uHorizon.value.setHex(m.horizon);
    sky.uniforms.uHaze.value.setHex(m.haze);
    sky.uniforms.uCloudCol.value.setHex(m.cloudCol);
    sky.uniforms.uMoonCol.value.setHex(m.moonCol);
    sky.uniforms.uMoonHalo.value.setHex(m.moonHalo);

    scene.background.setHex(m.fog);
    scene.fog.color.setHex(m.fog);
    scene.fog.density = m.fogDensity;

    hemi.color.setHex(m.hemiSky);
    hemi.groundColor.setHex(m.hemiGround);
    hemi.intensity = m.hemiInt;
    keyLight.color.setHex(m.keyCol);
    keyLight.intensity = m.keyInt;
    rimLight.color.setHex(m.rimCol);
    rimLight.intensity = m.rimInt;
    flPointLights.forEach((pt) => {
      pt.color.setHex(m.flCol);
      pt.intensity = m.flInt;
    });
    beamMat.uniforms.uColor.value.setHex(m.beamCol);
  }

  function setQuality(quality) {
    activeQuality = quality === 'eco' || quality === 'ultra' ? quality : 'high';
    setMoteDensity(activeQuality);

    const aniso = activeQuality === 'eco' ? 1 : (activeQuality === 'ultra' ? 8 : 4);
    [turfMaps.albedo, pitchMaps.albedo, concreteMaps.albedo, netTex, sbTex].forEach((tx) => {
      if (tx) {
        tx.anisotropy = Math.min(aniso, renderer.capabilities?.getMaxAnisotropy?.() || aniso);
        tx.needsUpdate = true;
      }
    });

    if (activeQuality === 'eco') {
      keyLight.castShadow = false;
      deckMat.metalness = 0.04;
      deckMat.roughness = 0.94;
      beamMat.uniforms.uOpacity.value = 0.045;
      if ('environmentIntensity' in scene) scene.environmentIntensity = 0.55;
      beamMeshes.forEach((b) => { b.visible = false; });
    } else if (activeQuality === 'ultra') {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      if (keyLight.shadow.map) { keyLight.shadow.map.dispose(); keyLight.shadow.map = null; }
      deckMat.metalness = 0.28;
      deckMat.roughness = 1.0;
      beamMat.uniforms.uOpacity.value = 0.095;
      if ('environmentIntensity' in scene) scene.environmentIntensity = 0.95;
      beamMeshes.forEach((b) => { b.visible = true; });
    } else {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      if (keyLight.shadow.map) { keyLight.shadow.map.dispose(); keyLight.shadow.map = null; }
      deckMat.metalness = 0.22;
      deckMat.roughness = 1.0;
      beamMat.uniforms.uOpacity.value = 0.075;
      if ('environmentIntensity' in scene) scene.environmentIntensity = 0.85;
      beamMeshes.forEach((b) => { b.visible = true; });
    }
  }
  setQuality(activeQuality);

  // 22. World Per-Frame Animation Loop
  let beaconTimer = 0;
  function step(dt, t, ctx = {}) {
    const safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
    const exciting = !!ctx.exciting;
    const dancing = !!ctx.dancing;
    const reducedFlash = !!ctx.reducedFlash;

    // Sky clouds & twinkling starfield
    sky.uniforms.uTime.value = t;

    // Aviation beacons gentle pulse
    beaconTimer += safeDt;
    if (beaconTimer > 0.06) {
      beaconTimer = 0;
      const bOn = reducedFlash ? 0.65 : (Math.sin(t * 2.8) > 0.2 ? 1.0 : 0.15);
      beaconMat.color.setRGB(2.4 * bOn, 0.25 * bOn, 0.2 * bOn);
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
    const tmpCol = new THREE.Color();
    const shimmerAmp = reducedFlash ? 0.03 : (exciting || dancing ? 0.24 : 0.08);
    for (let i = 0; i < festoonCount; i++) {
      const s = 1.0 + Math.sin(t * (dancing ? 9.5 : 2.6) + i * 0.85) * shimmerAmp;
      tmpCol.copy(bulbColors[i]).multiplyScalar(s);
      festoonIM.setColorAt(i, tmpCol);
    }
    if (festoonIM.instanceColor) festoonIM.instanceColor.needsUpdate = true;

    // Animated balcony & perimeter spectators cheering/bouncing
    const cheerSpd = dancing ? 11.0 : (exciting ? 7.5 : 2.4);
    const cheerAmp = dancing ? 0.24 : (exciting ? 0.16 : 0.045);
    for (let i = 0; i < specCount; i++) {
      const sp = specPositions[i];
      const bob = Math.abs(Math.sin(t * cheerSpd + sp.phase)) * cheerAmp;
      tmpM.makeTranslation(sp.x, sp.y + 0.56 + bob, sp.z);
      specBodyIM.setMatrixAt(i, tmpM);
      tmpM.makeTranslation(sp.x, sp.y + 1.16 + bob * 1.08, sp.z);
      specHeadIM.setMatrixAt(i, tmpM);
    }
    specBodyIM.instanceMatrix.needsUpdate = true;
    specHeadIM.instanceMatrix.needsUpdate = true;

    // Twinkling glowing phone flashlights intensifying on excitement!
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
    updateScoreboard,
    burstConfetti,
    triggerFirework,
    spawnDustPuff,
    step
  };
}
