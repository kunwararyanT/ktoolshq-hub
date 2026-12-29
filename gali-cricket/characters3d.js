import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

// ---------- Shared Procedural Texture Cache ----------
const texCache = new Map();

function getCachedTex(key, w, h, drawFn, srgb = true, repeatX = 1, repeatY = 1) {
  if (texCache.has(key)) return texCache.get(key);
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
  tex.anisotropy = 4;
  texCache.set(key, tex);
  return tex;
}

// Deterministic hash from character id for subtle organic variation
function hashId(str = 'default') {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

// Normalize hex color string safely
function hexToRgb(hex) {
  const c = new THREE.Color(hex || '#2563eb');
  return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
}

function contrastInk(hex) {
  const [r, g, b] = hexToRgb(hex);
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luma > 165 ? '#0f172a' : '#f8fafc';
}

function shadeHex(hex, amt) {
  const c = new THREE.Color(hex || '#2563eb');
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  hsl.l = Math.max(0.03, Math.min(0.96, hsl.l + amt));
  c.setHSL(hsl.h, hsl.s, hsl.l);
  return `#${c.getHexString()}`;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

// ---------- Procedural Jersey, Willow, Grip, Slash, & Tag Textures ----------
function createJerseyTexture(primary, accent, num, style, shortName, isUmp) {
  const key = `jersey_${primary}_${accent}_${num}_${style}_${shortName}_${isUmp ? 1 : 0}`;
  return getCachedTex(key, 512, 512, (ctx, w, h) => {
    // CylinderGeometry seam (u = 0 & 1) sits at +Z (FRONT); u = 0.5 sits at -Z (BACK).
    // Putting the jersey number cleanly at u = 0.5 ensures zero seam distortion on camera!
    if (isUmp) {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(1, '#e2e8f0');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Side breathable navy mesh panels
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(w * 0.22, 0, w * 0.06, h);
      ctx.fillRect(w * 0.72, 0, w * 0.06, h);
      // Subtle seam lines
      ctx.fillStyle = 'rgba(15,23,42,0.14)';
      ctx.fillRect(0, h * 0.04, w, 6);
      // Official back emblem
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 32px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('UMPIRE', w * 0.5, 165);
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(w * 0.5 - 56, 180, 112, 5);
      return;
    }

    if (style === 'neta') {
      // Crisp woven cotton kurta base fabric
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, shadeHex(primary, 0.04));
      g.addColorStop(1, shadeHex(primary, -0.05));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Fine cotton weave grain
      ctx.fillStyle = 'rgba(0,0,0,0.035)';
      for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      for (let x = 0; x < w; x += 8) ctx.fillRect(x, 0, 2, h);
      // Subtle embroidered collar rim
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, w, 12);
      return;
    }

    if (style === 'filmy') {
      // Stylish varsity / leather jacket torso base under layered lapels
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#1e2028');
      g.addColorStop(0.65, '#13151c');
      g.addColorStop(1, '#0b0c12');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Subtle leather sheen highlights
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(i * 92 + 12, 0, 18, h);
      }
      // Team-colored vertical side racing stripes
      ctx.fillStyle = primary;
      ctx.fillRect(w * 0.23, 0, 20, h);
      ctx.fillRect(w * 0.77 - 20, 0, 20, h);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(w * 0.23 + 22, 0, 5, h);
      ctx.fillRect(w * 0.77 - 27, 0, 5, h);
      // Back emblem + number
      ctx.strokeStyle = primary;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(w * 0.5, 220, 92, 0, Math.PI * 2);
      ctx.stroke();
      if (shortName) {
        ctx.fillStyle = '#fde047';
        ctx.font = '800 30px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(shortName.toUpperCase().slice(0, 10), w * 0.5, 114, 210);
      }
      if (num) {
        ctx.fillStyle = '#f8fafc';
        ctx.font = '900 132px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 7;
        ctx.strokeStyle = primary;
        ctx.strokeText(String(num), w * 0.5, 272);
        ctx.fillText(String(num), w * 0.5, 272);
      }
      return;
    }

    // Default athletic cricket jersey (`style === 'jersey'`)
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, shadeHex(primary, 0.08));
    g.addColorStop(0.5, primary);
    g.addColorStop(1, shadeHex(primary, -0.14));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Subtle geometric athletic diagonal sheen pattern
    ctx.save();
    ctx.globalAlpha = 0.1;
    ctx.fillStyle = '#ffffff';
    for (let i = -h; i < w + h; i += 44) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 18, 0);
      ctx.lineTo(i - 120, h);
      ctx.lineTo(i - 138, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Dynamic side contour panels
    const panelCol = shadeHex(primary, -0.22);
    ctx.fillStyle = panelCol;
    ctx.fillRect(w * 0.21, 0, w * 0.08, h);
    ctx.fillRect(w * 0.71, 0, w * 0.08, h);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(w * 0.21, 0, 5, h);
    ctx.fillRect(w * 0.29 - 5, 0, 5, h);
    ctx.fillRect(w * 0.71, 0, 5, h);
    ctx.fillRect(w * 0.79 - 5, 0, 5, h);

    // Front chest stripe wrapping seamlessly at u = 0 and u = 1
    ctx.fillStyle = accent;
    ctx.fillRect(0, 148, 108, 44);
    ctx.fillRect(w - 108, 148, 108, 44);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(0, 142, 108, 6);
    ctx.fillRect(w - 108, 142, 108, 6);
    ctx.fillRect(0, 192, 108, 6);
    ctx.fillRect(w - 108, 192, 108, 6);

    // Subtle left-chest crest shield near u = 0.90 (x = 456)
    ctx.fillStyle = '#0f172a';
    roundRectPath(ctx, w - 76, 86, 38, 44, 10);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GC', w - 57, 114);

    // Athletic hem & collar trim
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, 14);
    ctx.fillRect(0, h - 18, w, 18);

    // Crisp BACK jersey name & bold number centered at u = 0.5 (-Z, facing rear camera!)
    const ink = contrastInk(primary);
    const strokeInk = ink === '#f8fafc' ? 'rgba(9,13,26,0.88)' : 'rgba(255,255,255,0.65)';
    if (shortName) {
      ctx.fillStyle = ink;
      ctx.font = '900 34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(shortName.toUpperCase().slice(0, 10), w * 0.5, 112, 200);
    }
    if (num) {
      ctx.font = '900 162px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 10;
      ctx.strokeStyle = strokeInk;
      ctx.strokeText(String(num), w * 0.5, 292);
      ctx.fillStyle = ink;
      ctx.fillText(String(num), w * 0.5, 292);
    }
    // Thin gold shoulder yoke line across back
    ctx.fillStyle = '#fde047';
    ctx.fillRect(w * 0.34, 66, w * 0.32, 6);
  }, true);
}

function createWillowTexture(primary) {
  const key = `willow_${primary}`;
  return getCachedTex(key, 256, 512, (ctx, w, h) => {
    // Rich English willow warm honey gradient
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#c89b60');
    g.addColorStop(0.28, '#e8c488');
    g.addColorStop(0.55, '#f0d29c');
    g.addColorStop(0.82, '#e2b879');
    g.addColorStop(1, '#bd8e52');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Fine straight willow heartwood grain lines
    for (let i = 0; i < 42; i++) {
      const gx = (i / 42) * w + Math.sin(i * 1.9) * 2.5;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(130,82,36,0.22)' : 'rgba(255,244,214,0.18)';
      ctx.lineWidth = 1.2 + (i % 4 === 0 ? 1.0 : 0);
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      for (let y = 0; y <= h; y += 64) {
        ctx.lineTo(gx + Math.sin(y * 0.015 + i) * 2.2, y);
      }
      ctx.stroke();
    }

    // Sweet-spot slight ball-seam scuff marks
    ctx.save();
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = 'rgba(153,27,27,0.12)';
      ctx.beginPath();
      ctx.ellipse(w * 0.5 + (Math.sin(i * 7.3) * 32), h * 0.64 + (Math.cos(i * 5.1) * 44), 10, 6, i, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Stylized original team graphic sticker band (upper-mid blade)
    ctx.fillStyle = '#0f172a';
    roundRectPath(ctx, 20, 44, w - 40, 178, 18);
    ctx.fill();
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(28, 190);
    ctx.lineTo(w - 28, 128);
    ctx.lineTo(w - 28, 212);
    ctx.lineTo(28, 212);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(28, 188);
    ctx.lineTo(w - 28, 126);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 42px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TURF', w * 0.5, 118);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 32px system-ui, sans-serif';
    ctx.fillText('PRO', w * 0.5, 152);

    // Subtle dark rubber toe guard strip near bottom
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, h - 22, w, 22);
    ctx.fillStyle = primary;
    ctx.fillRect(0, h - 27, w, 5);
  }, true);
}

function createGripTexture(accentHex) {
  const key = `grip_${accentHex}`;
  return getCachedTex(key, 128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, w, h);
    // Diamond octopus-style rubber grip dots + rings
    for (let y = 0; y < h; y += 16) {
      ctx.fillStyle = y % 32 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.35)';
      ctx.fillRect(0, y, w, 5);
    }
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 12, w, 14);
    ctx.fillRect(0, h - 26, w, 14);
  }, true);
}

function createSlashTexture() {
  return getCachedTex('bat_slash_crescent', 512, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // Sweep runs along U (x: 0 tail -> 1 leading edge); thickness across V (y: 0 inner -> 1 outer)
    const gradX = ctx.createLinearGradient(0, 0, w, 0);
    gradX.addColorStop(0.0, 'rgba(249,115,22,0.0)');
    gradX.addColorStop(0.28, 'rgba(249,115,22,0.45)');
    gradX.addColorStop(0.68, 'rgba(250,204,21,0.92)');
    gradX.addColorStop(0.92, 'rgba(255,252,232,1.0)');
    gradX.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = gradX;
    ctx.fillRect(0, 0, w, h);

    // Mask radial feathering across thickness (V) so leading rim glows hot white-gold
    ctx.globalCompositeOperation = 'destination-in';
    const gradY = ctx.createLinearGradient(0, 0, 0, h);
    gradY.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    gradY.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    gradY.addColorStop(0.76, 'rgba(255,255,255,0.98)');
    gradY.addColorStop(0.94, 'rgba(255,255,255,0.75)');
    gradY.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = gradY;
    ctx.fillRect(0, 0, w, h);

    // Bright additive motion-streak highlights along outer arc
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const y = h * (0.48 + i * 0.08);
      const sg = ctx.createLinearGradient(w * 0.15, y, w * 0.96, y);
      sg.addColorStop(0, 'rgba(255,230,120,0)');
      sg.addColorStop(0.7, 'rgba(255,248,200,0.65)');
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(w * 0.15, y, w * 0.81, i === 4 ? 7 : 3);
    }
  }, true);
}

function createNameTagSprite(text, borderHex) {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 64;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, 256, 64);

  // Crisp translucent pill backing
  ctx.fillStyle = 'rgba(8, 12, 26, 0.86)';
  roundRectPath(ctx, 14, 10, 228, 44, 22);
  ctx.fill();
  ctx.strokeStyle = borderHex || '#facc15';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // Inner top sheen line
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5;
  roundRectPath(ctx, 19, 14, 218, 36, 18);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 26px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(text).toUpperCase(), 128, 33, 196);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: false,
      depthWrite: false
    })
  );
  sp.scale.set(1.48, 0.37, 1);
  return sp;
}

// ---------- Custom Geometry Builders ----------
function buildBatBladeGeometry() {
  // Authentic cricket bat cross-section: flat front face (+Z), beveled edges, raised V-spine (-Z)
  const s = new THREE.Shape();
  const hw = 0.062;
  s.moveTo(-hw, 0.022);
  s.lineTo(hw, 0.022);            // Flat hitting face (+Z once extruded & rotated)
  s.quadraticCurveTo(hw + 0.008, 0.015, hw, 0.0);
  s.lineTo(0.018, -0.028);        // Angled back bevel toward ridge
  s.quadraticCurveTo(0, -0.036, -0.018, -0.028); // Contoured spine peak
  s.lineTo(-hw, 0.0);
  s.quadraticCurveTo(-hw - 0.008, 0.015, -hw, 0.022);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.62,
    steps: 4,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.005,
    bevelSegments: 2
  });

  // Orient blade along -Y starting at shoulder (y = 0) down to toe (y = -0.62)
  geo.rotateX(Math.PI / 2);

  // Subtle taper toward shoulders (top) & gentle swell at sweet spot (~68% down)
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const u = Math.max(0, Math.min(1, -y / 0.62)); // 0 at shoulder, 1 at toe
    const widthScale = u < 0.16 ? 0.52 + (u / 0.16) * 0.48 : 1.0 - Math.max(0, (u - 0.88) / 0.12) * 0.08;
    const swell = Math.sin(Math.pow(u, 0.85) * Math.PI * 0.92);
    const depthScale = u < 0.15 ? 0.58 + (u / 0.15) * 0.42 : 0.82 + swell * 0.32;
    x *= widthScale;
    if (z < 0.01) z *= depthScale; // keep hitting face flatter while swelling spine
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();

  // Planar front/back UVs so willow grain & sticker align cleanly down the blade
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = Math.max(0, Math.min(1, (x + hw) / (hw * 2)));
    const v = Math.max(0, Math.min(1, 1 + y / 0.62));
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
  return geo;
}

function buildCrescentSlashGeometry() {
  // Custom tapered curved crescent ribbon (thick mid-arc, razor ends)
  const segs = 28;
  const arcStart = -0.35;
  const arcSpan = 2.45;
  const innerBase = 0.82;
  const outerBase = 1.62;

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const ang = arcStart + u * arcSpan;
    const taper = Math.pow(Math.sin(u * Math.PI), 0.72);
    const width = (outerBase - innerBase) * (0.14 + taper * 0.86);
    const rOuter = innerBase + (outerBase - innerBase) * (0.72 + u * 0.28);
    const rInner = rOuter - width;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const curlY = Math.sin(u * Math.PI) * 0.09; // gentle 3D dish curve

    positions.push(c * rInner, curlY * 0.4, s * rInner);
    positions.push(c * rOuter, curlY, s * rOuter);
    uvs.push(u, 0);
    uvs.push(u, 1);

    if (i < segs) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const SHARED_BAT_GEO = buildBatBladeGeometry();
const SHARED_SLASH_GEO = buildCrescentSlashGeometry();

// ---------- Per-Captain Visual Identity Profiles (100% Fictional Archetypes) ----------
const SKIN_PALETTE = [0xc8885a, 0xbd7c4f, 0xd19468, 0xb17145, 0xc38355, 0xd49a70];

function getAppearanceProfile(charData, isUmp) {
  if (isUmp) {
    return {
      skin: 0xc28154,
      hairCol: 0x2a2a30,
      hairStyle: 'short',
      facial: 'mustache',
      facialCol: 0x2a2a30,
      shades: 'dark',
      accessory: 'whistle',
      tikka: false,
      shoulderScale: 1.0
    };
  }
  const id = charData?.id || 'default';
  const profiles = {
    // Sports
    chase:    { skin: 0xc68557, hairCol: 0x171414, hairStyle: 'fade',    facial: 'full_beard',  facialCol: 0x1a1514, shades: 'none',    accessory: 'watch',     tikka: false, shoulderScale: 1.02 },
    thala:    { skin: 0xc18052, hairCol: 0x1a191b, hairStyle: 'swept',   facial: 'stubble_gt',  facialCol: 0x2c2b30, shades: 'none',    accessory: 'armband',   tikka: false, shoulderScale: 1.04 },
    hitman:   { skin: 0xca8b5f, hairCol: 0x161519, hairStyle: 'crop',    facial: 'box_beard',   facialCol: 0x1d1c22, shades: 'none',    accessory: 'band',      tikka: false, shoulderScale: 1.08 },
    boom:     { skin: 0xb47348, hairCol: 0x141418, hairStyle: 'spiky',   facial: 'light_stub',  facialCol: 0x1f1e22, shades: 'none',    accessory: 'sportband', tikka: false, shoulderScale: 0.99 },
    // Filmy
    king:     { skin: 0xcf9366, hairCol: 0x121216, hairStyle: 'hero',    facial: 'light_stub',  facialCol: 0x252329, shades: 'aviator', accessory: 'chain',     tikka: false, shoulderScale: 1.02 },
    bhai:     { skin: 0xc8885a, hairCol: 0x151419, hairStyle: 'quiff',   facial: 'mustache',    facialCol: 0x19181d, shades: 'aviator', accessory: 'bracelet',  tikka: false, shoulderScale: 1.12 },
    rocky:    { skin: 0xb9784c, hairCol: 0x161311, hairStyle: 'wavy',    facial: 'boss_beard',  facialCol: 0x171412, shades: 'gold_av', accessory: 'dbl_chain', tikka: false, shoulderScale: 1.10 },
    khiladi:  { skin: 0xc7895c, hairCol: 0x1f1f24, hairStyle: 'buzz',    facial: 'salt_must',   facialCol: 0x6b7280, shades: 'sport',   accessory: 'watch',     tikka: false, shoulderScale: 1.04 },
    // Neta
    mantri:   { skin: 0xd1986c, hairCol: 0xd8dde6, hairStyle: 'white_sw',facial: 'white_beard', facialCol: 0xe2e8f0, shades: 'rimless', accessory: 'lapel_mic', tikka: true,  shoulderScale: 1.05 },
    neta:     { skin: 0xc58558, hairCol: 0x1d1f26, hairStyle: 'parted',  facial: 'mustache',    facialCol: 0x1f2128, shades: 'none',    accessory: 'lapel_mic', tikka: false, shoulderScale: 1.06 },
    sarpanch: { skin: 0xb67448, hairCol: 0x9ca3af, hairStyle: 'short',   facial: 'grand_must',  facialCol: 0x6b7280, shades: 'none',    accessory: 'gamcha',    tikka: true,  shoulderScale: 1.09 },
    mla:      { skin: 0xc98c60, hairCol: 0x121318, hairStyle: 'slick',   facial: 'stubble_gt',  facialCol: 0x262830, shades: 'dark',    accessory: 'lapel_mic', tikka: false, shoulderScale: 1.05 }
  };
  if (profiles[id]) return profiles[id];
  const h = hashId(id);
  const hairStyles = ['fade', 'crop', 'short', 'spiky', 'swept'];
  const facials = ['none', 'light_stub', 'mustache', 'box_beard'];
  return {
    skin: SKIN_PALETTE[h % SKIN_PALETTE.length],
    hairCol: 0x151418,
    hairStyle: hairStyles[h % hairStyles.length],
    facial: facials[(h >> 3) % facials.length],
    facialCol: 0x1e1d22,
    shades: 'none',
    accessory: 'watch',
    tikka: false,
    shoulderScale: 1.0
  };
}

// ---------- Shadow Helper ----------
function setShadow(mesh, cast) {
  mesh.castShadow = !!cast;
  mesh.receiveShadow = true;
  return mesh;
}

// ---------- Export 1: buildCharacterRig ----------
export function buildCharacterRig(charData, opts = {}) {
  const data = {
    id: charData?.id || 'default',
    cat: charData?.cat || 'sports',
    name: charData?.name || 'Player',
    num: charData?.num != null ? String(charData.num) : '',
    color: charData?.color || '#2563eb',
    hat: charData?.hat || '#0f172a',
    style: charData?.style || 'jersey'
  };

  const isUmp = !!opts.ump;
  const hasBat = !!opts.hasBat;
  const hasHelmet = !!opts.hasHelmet && !isUmp;
  const castShadow = opts.shadow !== false;
  const isNeta = !isUmp && data.style === 'neta';
  const isFilmy = !isUmp && data.style === 'filmy';
  const isJersey = !isUmp && !isNeta && !isFilmy;
  const wearPads = (hasBat || hasHelmet) && !isUmp;

  const profile = getAppearanceProfile(data, isUmp);
  const primary = data.color;
  const secondary = data.hat;
  const shortName = isUmp ? 'UMP' : (data.name.split(' ')[0] || '').slice(0, 10);

  // Materials tuned cleanly for ACESFilmic + scene.environment reflections
  const skinMat = new THREE.MeshStandardMaterial({
    color: profile.skin,
    roughness: 0.62,
    metalness: 0.03,
    envMapIntensity: 0.35
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: profile.hairCol,
    roughness: 0.78,
    metalness: 0.08,
    envMapIntensity: 0.35
  });
  const facialMat = new THREE.MeshStandardMaterial({
    color: profile.facialCol,
    roughness: 0.85,
    metalness: 0.04,
    envMapIntensity: 0.28
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.5,
    metalness: 0.25,
    envMapIntensity: 0.55
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.22,
    metalness: 0.92,
    envMapIntensity: 1.55
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.16,
    metalness: 0.95,
    envMapIntensity: 1.65
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.58,
    metalness: 0.04,
    envMapIntensity: 0.4
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: primary,
    roughness: 0.46,
    metalness: isFilmy ? 0.22 : 0.08,
    envMapIntensity: 0.55
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: secondary,
    roughness: 0.55,
    metalness: isNeta ? 0.1 : 0.18,
    envMapIntensity: 0.5
  });
  const pantColor = isNeta ? 0xf1f5f9 : (isUmp ? 0x1e293b : (isFilmy ? 0x111827 : shadeHex(secondary, -0.05)));
  const pantMat = new THREE.MeshStandardMaterial({
    color: pantColor,
    roughness: 0.8,
    metalness: 0.04,
    envMapIntensity: 0.3
  });
  const padMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.36,
    metalness: 0.08,
    envMapIntensity: 0.65
  });

  const torsoTex = createJerseyTexture(primary, secondary, data.num, data.style, shortName, isUmp);
  const torsoMat = new THREE.MeshStandardMaterial({
    map: torsoTex,
    roughness: isFilmy ? 0.44 : 0.64,
    metalness: isFilmy ? 0.24 : 0.06,
    envMapIntensity: isFilmy ? 0.72 : 0.38
  });

  const root = new THREE.Group();
  root.userData.charId = data.id;

  // ---------- Hips / Pelvis ----------
  const hips = new THREE.Group();
  hips.position.y = 0.94;
  root.add(hips);

  const pelvis = setShadow(
    new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.185, 0.19, 14), isNeta ? torsoMat : pantMat),
    castShadow
  );
  pelvis.scale.set(1.16, 1, 0.76);
  pelvis.position.y = 0.02;
  hips.add(pelvis);

  // Waist belt with metallic buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.052, 16), darkTrimMat);
  belt.scale.set(1.14, 1, 0.78);
  belt.position.y = 0.09;
  hips.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.048, 0.025), isUmp || isNeta ? chromeMat : goldMat);
  buckle.position.set(0, 0.09, 0.16);
  hips.add(buckle);

  // ---------- Sculpted Torso ----------
  const torso = new THREE.Group();
  torso.position.y = 0.10;
  hips.add(torso);

  const chestW = profile.shoulderScale;
  const chest = setShadow(
    new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.192, 0.54, 18), torsoMat),
    castShadow
  );
  chest.scale.set(1.18 * chestW, 1, 0.74);
  chest.position.y = 0.27;
  torso.add(chest);

  // Sculpted shoulder yoke / collar transition capsule
  const yoke = setShadow(
    new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.31 * chestW, 6, 12), isFilmy ? darkTrimMat : (isNeta ? secondaryMat : torsoMat)),
    castShadow
  );
  yoke.rotation.z = Math.PI / 2;
  yoke.scale.set(0.85, 1, 0.92);
  yoke.position.y = 0.51;
  torso.add(yoke);

  // Outfit-specific 3D tailoring layers
  if (isNeta) {
    // Long flowing kurta lower hem skirt below waist
    const kurtaSkirt = setShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.248, 0.34, 16), new THREE.MeshStandardMaterial({ color: primary, roughness: 0.76, envMapIntensity: 0.3 })),
      castShadow
    );
    kurtaSkirt.scale.set(1.15, 1, 0.78);
    kurtaSkirt.position.y = -0.14;
    torso.add(kurtaSkirt);

    // Structured sleeveless Nehru waistcoat
    const vest = setShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.252, 0.214, 0.49, 18), secondaryMat),
      castShadow
    );
    vest.scale.set(1.20 * chestW, 1, 0.78);
    vest.position.y = 0.26;
    torso.add(vest);

    // Mandarin band collar
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.028, 8, 18), secondaryMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.555, 0.01);
    torso.add(collar);

    // Crisp kurta front button placket
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.03), whiteMat);
    placket.position.set(0, 0.37, 0.185);
    torso.add(placket);
    for (let i = 0; i < 4; i++) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), goldMat);
      btn.position.set(0, 0.43 - i * 0.085, 0.20);
      torso.add(btn);
    }

    // Pocket square neatly folded at left chest (-X is front-left when facing +Z)
    const pocketSq = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.042, 0.016), whiteMat);
    pocketSq.position.set(-0.115, 0.39, 0.188);
    pocketSq.rotation.z = -0.08;
    torso.add(pocketSq);
    const pocketTrim = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.014, 0.018), goldMat);
    pocketTrim.position.set(-0.115, 0.37, 0.19);
    torso.add(pocketTrim);

    // Subtle lapel clip mic on collar/chest
    if (profile.accessory === 'lapel_mic') {
      const micClip = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.032, 8), darkTrimMat);
      micClip.position.set(0.09, 0.45, 0.185);
      torso.add(micClip);
      const micCord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 6), darkTrimMat);
      micCord.position.set(0.105, 0.39, 0.182);
      micCord.rotation.z = -0.22;
      torso.add(micCord);
    }

    // Optional folded gamcha/scarf draped across shoulder (Sarpanch Ji)
    if (profile.accessory === 'gamcha') {
      const gamchaMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.78 });
      const stripeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.75 });
      const drape = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.50, 0.35), gamchaMat);
      drape.position.set(-0.18 * chestW, 0.33, 0.01);
      drape.rotation.z = 0.08;
      torso.add(drape);
      const gStripe = new THREE.Mesh(new THREE.BoxGeometry(0.099, 0.04, 0.36), stripeMat);
      gStripe.position.set(-0.18 * chestW, 0.16, 0.01);
      torso.add(gStripe);
    }
  } else if (isFilmy) {
    // Open layered varsity / leather jacket framing crisp white V-tee
    const tee = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.48, 0.055), whiteMat);
    tee.position.set(0, 0.28, 0.162);
    torso.add(tee);

    // Open jacket lapels flanking tee
    [-1, 1].forEach(side => {
      const panel = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.50, 0.075), darkTrimMat), castShadow);
      panel.position.set(side * 0.125, 0.28, 0.165);
      panel.rotation.y = side * -0.18;
      torso.add(panel);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.46, 0.02), accentMat);
      trim.position.set(side * 0.075, 0.28, 0.20);
      torso.add(trim);
    });

    // Turned-up leather jacket collar
    const jCollar = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.036, 8, 18, Math.PI * 1.45), darkTrimMat);
    jCollar.rotation.x = Math.PI / 2;
    jCollar.rotation.z = Math.PI * 0.78;
    jCollar.position.set(0, 0.545, -0.01);
    torso.add(jCollar);

    // Subtle metallic gold chain resting over tee
    if (profile.accessory === 'chain' || profile.accessory === 'dbl_chain') {
      const ch = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.0085, 6, 18, Math.PI), goldMat);
      ch.position.set(0, 0.46, 0.188);
      ch.rotation.x = -0.35;
      ch.rotation.z = Math.PI;
      torso.add(ch);
      if (profile.accessory === 'dbl_chain') {
        const ch2 = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.009, 6, 18, Math.PI), goldMat);
        ch2.position.set(0, 0.43, 0.193);
        ch2.rotation.x = -0.3;
        ch2.rotation.z = Math.PI;
        torso.add(ch2);
      }
    }
  } else {
    // Athletic collared tee (`jersey` or `ump`)
    const collarMat = isUmp ? darkTrimMat : secondaryMat;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.028, 8, 18), collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.545, 0.008);
    torso.add(collar);
    // Athletic V-neck placket / button tab
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.16, 0.024), isUmp ? darkTrimMat : accentMat);
    tab.position.set(0, 0.45, 0.18);
    torso.add(tab);
    if (isUmp) {
      // Official chest pocket + navy piping + whistle lanyard
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 0.018), darkTrimMat);
      pocket.position.set(-0.11, 0.36, 0.175);
      torso.add(pocket);
      const cord = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.006, 6, 16, Math.PI), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 }));
      cord.position.set(0, 0.44, 0.185);
      cord.rotation.z = Math.PI;
      torso.add(cord);
    }
  }

  // ---------- Neck & Sculpted Head ----------
  const neck = new THREE.Group();
  neck.position.set(0, 0.56, 0);
  torso.add(neck);

  const neckMesh = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.14, 12), skinMat), castShadow);
  neckMesh.position.y = 0.06;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.21, 0.01);
  neck.add(head);

  // Slightly oval athletic cranium + sculpted jaw volume
  const skull = setShadow(new THREE.Mesh(new THREE.SphereGeometry(0.165, 18, 16), skinMat), castShadow);
  skull.scale.set(0.89, 1.07, 0.96);
  head.add(skull);

  const jaw = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.096, 0.11, 14), skinMat), castShadow);
  jaw.scale.set(0.95, 1, 0.92);
  jaw.position.set(0, -0.095, 0.024);
  head.add(jaw);

  // Ears
  [-1, 1].forEach(side => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), skinMat);
    ear.scale.set(0.45, 1.05, 0.72);
    ear.position.set(side * 0.146, 0.005, -0.005);
    head.add(ear);
  });

  // Sculpted nose bridge + tip
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.068, 8), skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, -0.015, 0.158);
  head.add(nose);

  // Expressive Eyes (sclera + dark iris + subtle highlight) & Eyebrows
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
  [-1, 1].forEach(side => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 8), eyeWhiteMat);
    eye.scale.set(1.1, 0.72, 0.55);
    eye.position.set(side * 0.056, 0.022, 0.142);
    head.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), pupilMat);
    pupil.position.set(side * 0.056, 0.022, 0.151);
    head.add(pupil);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.015, 0.018), facialMat);
    brow.position.set(side * 0.058, 0.058, 0.144);
    brow.rotation.z = side * (profile.facial === 'boss_beard' ? -0.14 : -0.05);
    head.add(brow);
  });

  // Warm confident smile / mouth
  const mouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.032, 0.0065, 6, 12, Math.PI * 0.78),
    new THREE.MeshBasicMaterial({ color: 0x6b2f24 })
  );
  mouth.position.set(0, -0.064, 0.132);
  mouth.rotation.z = Math.PI * 1.11;
  mouth.rotation.x = 0.28;
  head.add(mouth);

  // Forehead vermilion tikka (for Mantri Ji / Sarpanch Ji archetypes)
  if (profile.tikka) {
    const tikka = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.008, 0.028, 4, 6),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    tikka.position.set(0, 0.072, 0.146);
    head.add(tikka);
  }

  // Facial hair variations so all 12 captains feel unmistakably distinct
  const fType = profile.facial;
  if (fType === 'full_beard' || fType === 'boss_beard' || fType === 'white_beard' || fType === 'box_beard') {
    const extraBulk = fType === 'boss_beard' ? 1.18 : (fType === 'box_beard' ? 1.06 : 1.0);
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.118, 12, 10, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.56), facialMat);
    beard.scale.set(1.06 * extraBulk, fType === 'boss_beard' ? 1.15 : 0.92, 1.04 * extraBulk);
    beard.position.set(0, -0.055, 0.034);
    head.add(beard);
    // Sideburns connecting jaw to hair/temple
    [-1, 1].forEach(side => {
      const burn = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.085, 0.055), facialMat);
      burn.position.set(side * 0.128, -0.02, 0.035);
      head.add(burn);
    });
  } else if (fType === 'stubble_gt' || fType === 'light_stub') {
    const stubMat = new THREE.MeshStandardMaterial({
      color: profile.facialCol,
      roughness: 0.92,
      transparent: true,
      opacity: fType === 'light_stub' ? 0.55 : 0.78
    });
    const stub = new THREE.Mesh(new THREE.SphereGeometry(0.116, 12, 10, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48), stubMat);
    stub.scale.set(1.01, 0.85, 0.98);
    stub.position.set(0, -0.062, 0.036);
    head.add(stub);
  }
  if (['mustache', 'salt_must', 'grand_must', 'full_beard', 'boss_beard', 'white_beard', 'box_beard'].includes(fType)) {
    const mWidth = fType === 'grand_must' ? 0.056 : 0.036;
    [-1, 1].forEach(side => {
      const stache = new THREE.Mesh(new THREE.CapsuleGeometry(fType === 'grand_must' ? 0.015 : 0.011, mWidth, 4, 8), facialMat);
      stache.rotation.z = Math.PI / 2 + side * (fType === 'grand_must' ? 0.25 : 0.12);
      stache.position.set(side * (fType === 'grand_must' ? 0.042 : 0.026), -0.046, 0.145);
      head.add(stache);
    });
  }

  // Headgear vs Varied Hair Styles
  if (isUmp) {
    // Wide-brimmed cricket umpire sun hat with navy band
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 });
    const brim = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.305, 0.022, 22), hatMat), castShadow);
    brim.position.set(0, 0.095, 0.01);
    brim.rotation.x = 0.04;
    head.add(brim);
    const crown = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.172, 0.125, 18), hatMat), castShadow);
    crown.position.set(0, 0.155, -0.004);
    head.add(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.172, 0.032, 18), darkTrimMat);
    band.position.set(0, 0.118, -0.004);
    head.add(band);
  } else if (hasHelmet && isJersey) {
    // Glossy metallic-grilled cricket helmet catching floodlight & sky env reflections!
    const shellMat = new THREE.MeshStandardMaterial({
      color: secondary,
      roughness: 0.22,
      metalness: 0.42,
      envMapIntensity: 1.4
    });
    const shell = setShadow(new THREE.Mesh(new THREE.SphereGeometry(0.192, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.65), shellMat), castShadow);
    shell.scale.set(0.95, 1.05, 1.02);
    shell.position.set(0, 0.015, -0.01);
    head.add(shell);

    // Center accent racing crest stripe along helmet crown
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.194, 0.014, 6, 20, Math.PI * 0.78), accentMat);
    stripe.rotation.y = Math.PI / 2;
    stripe.rotation.z = Math.PI * 0.11;
    stripe.position.set(0, 0.015, -0.01);
    head.add(stripe);

    // Contoured glossy peak visor
    const visor = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.172, 0.022, 16, 1, false, -0.95, 1.9), accentMat), castShadow);
    visor.position.set(0, 0.055, 0.13);
    visor.rotation.x = 0.22;
    head.add(visor);

    // Metallic titanium-style protective face grille!
    for (let row = 0; row < 3; row++) {
      const bar = new THREE.Mesh(new THREE.TorusGeometry(0.165 - row * 0.008, 0.0065, 6, 16, Math.PI * 0.85), chromeMat);
      bar.rotation.x = Math.PI / 2;
      bar.rotation.z = Math.PI * 0.075;
      bar.position.set(0, -0.018 - row * 0.044, 0.036);
      head.add(bar);
    }
    [-0.08, 0, 0.08].forEach(bx => {
      const vBar = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.135, 6), chromeMat);
      vBar.position.set(bx, -0.058, 0.184 - Math.abs(bx) * 0.35);
      vBar.rotation.x = 0.24;
      head.add(vBar);
    });
  } else {
    // Distinct sculpted hair per archetype
    const baseHair = setShadow(
      new THREE.Mesh(new THREE.SphereGeometry(0.174, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), hairMat),
      castShadow
    );
    baseHair.scale.set(0.92, 1.05, 0.98);
    baseHair.position.set(0, 0.022, -0.012);
    head.add(baseHair);

    if (profile.hairStyle === 'hero' || profile.hairStyle === 'quiff' || profile.hairStyle === 'slick') {
      const crest = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.12, 6, 10), hairMat);
      crest.rotation.z = Math.PI / 2;
      crest.rotation.y = profile.hairStyle === 'hero' ? 0.24 : 0;
      crest.position.set(profile.hairStyle === 'hero' ? 0.02 : 0, 0.138, 0.068);
      crest.scale.set(1.0, 1.15, profile.hairStyle === 'slick' ? 0.72 : 1.0);
      head.add(crest);
    } else if (profile.hairStyle === 'spiky') {
      for (let i = -2; i <= 2; i++) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.09, 6), hairMat);
        sp.position.set(i * 0.042, 0.172, 0.045 - Math.abs(i) * 0.016);
        sp.rotation.x = 0.25;
        sp.rotation.z = -i * 0.18;
        head.add(sp);
      }
    } else if (profile.hairStyle === 'wavy' || profile.hairStyle === 'swept' || profile.hairStyle === 'white_sw') {
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.15, 0.11), hairMat);
      back.position.set(0, -0.015, -0.115);
      head.add(back);
      if (profile.hairStyle === 'wavy') {
        [-1, 1].forEach(side => {
          const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.12, 5, 8), hairMat);
          lock.position.set(side * 0.14, -0.04, -0.055);
          head.add(lock);
        });
      }
    }

    // Sporty headband / cap for non-helmeted jersey captains
    if (isJersey && (data.id === 'chase' || data.id === 'hitman')) {
      const hb = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.018, 6, 18), accentMat);
      hb.rotation.x = Math.PI / 2;
      hb.position.set(0, 0.088, 0.002);
      hb.scale.set(0.95, 1.02, 1);
      head.add(hb);
    } else if (isJersey) {
      // Crisp forward sporty cap for non-helmeted bowlers/fielders
      const capMat = new THREE.MeshStandardMaterial({ color: secondary, roughness: 0.62 });
      const capDome = setShadow(new THREE.Mesh(new THREE.SphereGeometry(0.181, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), capMat), castShadow);
      capDome.scale.set(0.93, 0.96, 1.0);
      capDome.position.set(0, 0.055, -0.008);
      head.add(capDome);
      const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.155, 0.016, 14, 1, false, -0.85, 1.7), accentMat);
      capBrim.position.set(0, 0.072, 0.125);
      capBrim.rotation.x = 0.08;
      head.add(capBrim);
    }
  }

  // Sunglasses / Metallic Reflective Aviators
  if (profile.shades !== 'none') {
    const isGoldAv = profile.shades === 'gold_av';
    const isAviator = profile.shades === 'aviator' || isGoldAv;
    const isRimless = profile.shades === 'rimless';
    const lensMat = new THREE.MeshStandardMaterial({
      color: isGoldAv ? 0x3f2305 : (isRimless ? 0x1e293b : 0x050814),
      roughness: 0.08,
      metalness: 0.95,
      transparent: isRimless,
      opacity: isRimless ? 0.55 : 1.0,
      envMapIntensity: 1.9
    });
    const frameMat = isGoldAv || isRimless ? goldMat : chromeMat;
    [-1, 1].forEach(side => {
      const lens = new THREE.Mesh(
        isAviator ? new THREE.CircleGeometry(0.042, 12) : new THREE.BoxGeometry(0.068, 0.042, 0.016),
        lensMat
      );
      lens.scale.set(isAviator ? 1.15 : 1, isAviator ? 0.92 : 1, 1);
      lens.position.set(side * 0.058, 0.022, 0.164);
      head.add(lens);
      if (isAviator || isRimless) {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.005, 6, 14), frameMat);
        rim.scale.set(1.15, 0.92, 1);
        rim.position.set(side * 0.058, 0.022, 0.164);
        head.add(rim);
      }
      // Temple arms reaching back to ears
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.01, 0.175), frameMat);
      arm.position.set(side * 0.132, 0.028, 0.08);
      head.add(arm);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.008, 0.012), frameMat);
    bridge.position.set(0, 0.032, 0.165);
    head.add(bridge);
  }

  // ---------- Arms (articulated shoulder -> elbow -> hand + gloves + index finger) ----------
  let extendedIndexFinger = null;
  function makeArm(sideSign) {
    const sh = new THREE.Group();
    sh.position.set(sideSign * (0.295 * chestW), 0.495, 0);
    torso.add(sh);

    // Sculpted deltoid shoulder cap
    const sleeveMat = isFilmy ? darkTrimMat : (isNeta ? new THREE.MeshStandardMaterial({ color: primary, roughness: 0.72 }) : torsoMat);
    const deltoid = setShadow(new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), sleeveMat), castShadow);
    sh.add(deltoid);

    const upper = setShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.19, 6, 10), sleeveMat), castShadow);
    upper.position.y = -0.145;
    sh.add(upper);

    // Sleeve cuff ring
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.068, 0.038, 12), isUmp ? darkTrimMat : accentMat);
    cuff.position.y = -0.22;
    sh.add(cuff);

    const elbow = new THREE.Group();
    elbow.position.y = -0.285;
    sh.add(elbow);

    const foreMat = isNeta || isFilmy ? sleeveMat : skinMat;
    const fore = setShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.185, 6, 10), foreMat), castShadow);
    fore.position.y = -0.135;
    elbow.add(fore);

    // Subtle character wrist accessories (silver bracelet / watch / captain armband)
    if (sideSign > 0 && profile.accessory === 'bracelet') {
      const bangle = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.011, 6, 14), chromeMat);
      bangle.rotation.x = Math.PI / 2;
      bangle.position.y = -0.21;
      elbow.add(bangle);
      const stone = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.2, metalness: 0.4 }));
      stone.position.set(0.056, -0.21, 0.02);
      elbow.add(stone);
    } else if (sideSign < 0 && (profile.accessory === 'watch' || profile.accessory === 'sportband')) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.056, 0.032, 12), darkTrimMat);
      band.position.y = -0.22;
      elbow.add(band);
      const face = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.014, 10), profile.accessory === 'watch' ? chromeMat : accentMat);
      face.rotation.z = Math.PI / 2;
      face.position.set(-0.054, -0.22, 0.015);
      elbow.add(face);
    }
    if (sideSign < 0 && profile.accessory === 'armband') {
      const ab = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.072, 0.048, 12), goldMat);
      ab.position.y = -0.16;
      sh.add(ab);
    }

    const hand = new THREE.Group();
    hand.position.y = -0.265;
    elbow.add(hand);

    if (wearPads) {
      // Padded fingerless cricket batting glove matching team color!
      const gloveWrist = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.058, 0.068, 10), accentMat);
      gloveWrist.position.y = 0.018;
      hand.add(gloveWrist);
      const glovePalm = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.095, 0.072), whiteMat), castShadow);
      glovePalm.position.set(0, -0.045, 0.01);
      hand.add(glovePalm);
      // Segmented foam protection rolls across back of fingers
      for (let r = 0; r < 3; r++) {
        const roll = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.068, 4, 6), r === 1 ? accentMat : padMat);
        roll.rotation.z = Math.PI / 2;
        roll.position.set(0, -0.02 - r * 0.028, -0.026);
        hand.add(roll);
      }
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.042, 4, 6), accentMat);
      thumb.position.set(-sideSign * 0.048, -0.032, 0.025);
      thumb.rotation.z = sideSign * 0.45;
      hand.add(thumb);
    } else {
      const palm = setShadow(new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), skinMat), castShadow);
      palm.scale.set(0.88, 1.08, 0.72);
      palm.position.y = -0.032;
      hand.add(palm);
    }

    // Crisp articulated index finger on right hand for `ump_out` & `kalesh` pointing!
    if (sideSign > 0) {
      extendedIndexFinger = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.072, 4, 6), skinMat);
      extendedIndexFinger.position.set(0.015, -0.105, 0.018);
      extendedIndexFinger.visible = false;
      hand.add(extendedIndexFinger);
    }

    return { sh, elbow, hand };
  }

  const armL = makeArm(-1);
  const armR = makeArm(1);

  // ---------- Legs (thigh -> shin -> foot + sneakers + batting pads!) ----------
  function makeLeg(sideSign) {
    const hip = new THREE.Group();
    hip.position.set(sideSign * 0.132, -0.02, 0);
    hips.add(hip);

    const thigh = setShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.098, 0.25, 6, 12), pantMat), castShadow);
    thigh.position.y = -0.21;
    thigh.scale.set(0.96, 1, 1.02);
    hip.add(thigh);

    const shin = new THREE.Group();
    shin.position.y = -0.44;
    hip.add(shin);

    const calf = setShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.24, 6, 12), pantMat), castShadow);
    calf.position.y = -0.195;
    shin.add(calf);

    // Sculpted Cricket Batting Pads (with knee rolls, thigh wing & velcro straps!)
    if (wearPads) {
      const padFront = setShadow(
        new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.088, 0.36, 10, 1, false, -1.05, 2.1), padMat),
        castShadow
      );
      padFront.position.set(0, -0.18, 0.024);
      shin.add(padFront);

      // Vertical front bolsters
      [-0.044, 0, 0.044].forEach(ox => {
        const ridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.25, 4, 6), padMat);
        ridge.position.set(ox, -0.215, 0.094 - Math.abs(ox) * 0.15);
        shin.add(ridge);
      });
      // 3 iconic horizontal knee rolls right at knee joint!
      for (let r = 0; r < 3; r++) {
        const kRoll = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.145, 4, 8), r === 1 ? accentMat : padMat);
        kRoll.rotation.z = Math.PI / 2;
        kRoll.position.set(0, 0.045 - r * 0.046, 0.098);
        shin.add(kRoll);
      }
      // Top rounded knee-cap wing above knee rolls
      const topWing = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.042), padMat);
      topWing.position.set(0, 0.125, 0.095);
      topWing.rotation.x = -0.12;
      shin.add(topWing);
      // Team accent piping across top wing
      const wingPiping = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.022, 0.046), accentMat);
      wingPiping.position.set(0, 0.168, 0.096);
      shin.add(wingPiping);
      // 2 rear velcro straps
      [-0.12, -0.28].forEach(sy => {
        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.011, 6, 14, Math.PI * 1.15), darkTrimMat);
        strap.rotation.x = Math.PI / 2;
        strap.rotation.z = Math.PI * 0.92;
        strap.position.set(0, sy, 0.008);
        shin.add(strap);
      });
    }

    // Articulated Foot + Athletic Sneaker with contrast white rubber sole
    const foot = new THREE.Group();
    foot.position.y = -0.40;
    shin.add(foot);

    const upperMat = isUmp ? darkTrimMat : new THREE.MeshStandardMaterial({ color: primary, roughness: 0.48, metalness: 0.12 });
    const shoeUpper = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.072, 0.275), upperMat), castShadow);
    shoeUpper.position.set(0, -0.022, 0.055);
    foot.add(shoeUpper);
    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), upperMat);
    toeCap.scale.set(1.04, 0.56, 1.05);
    toeCap.position.set(0, -0.026, 0.162);
    foot.add(toeCap);
    // Contrast white vulcanized rubber sole (bottom at y = -0.08 => rests cleanly on ground y = 0!)
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.156, 0.032, 0.298), whiteMat);
    sole.position.set(0, -0.064, 0.062);
    foot.add(sole);
    // Crisp side accent stripe
    const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(0.152, 0.018, 0.16), whiteMat);
    sideStripe.position.set(0, -0.024, 0.07);
    foot.add(sideStripe);

    return { hip, shin, foot };
  }

  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // ---------- Sculpted Willow Cricket Bat ----------
  const batPivot = new THREE.Group();
  batPivot.position.set(0, -0.035, 0.015);
  armR.hand.add(batPivot);

  const gripMat = new THREE.MeshStandardMaterial({
    map: createGripTexture(primary),
    roughness: 0.86,
    metalness: 0.05
  });
  const handle = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.022, 0.28, 12), gripMat), castShadow);
  handle.position.y = -0.11;
  batPivot.add(handle);

  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 0.022, 12), darkTrimMat);
  knob.position.y = 0.032;
  batPivot.add(knob);

  const willowMat = new THREE.MeshStandardMaterial({
    map: createWillowTexture(primary),
    roughness: 0.36,
    metalness: 0.08,
    envMapIntensity: 0.78
  });
  const batMesh = setShadow(new THREE.Mesh(SHARED_BAT_GEO, willowMat), castShadow);
  batMesh.position.y = -0.24;
  batPivot.add(batMesh);

  batPivot.visible = hasBat;

  // ---------- Blazing Crescent Bat-Slash Ribbon (Additive HDR Bloom!) ----------
  const slashMat = new THREE.MeshBasicMaterial({
    map: createSlashTexture(),
    color: new THREE.Color(2.2, 1.38, 0.48),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false
  });
  const slashMesh = new THREE.Mesh(SHARED_SLASH_GEO, slashMat);
  slashMesh.position.set(0, 1.02, 0.50);
  slashMesh.visible = false;
  root.add(slashMesh);

  // ---------- Optional Compact Name Tag Sprite ----------
  let tagSprite = null;
  if (opts.label) {
    tagSprite = createNameTagSprite(opts.label, isUmp ? '#e2e8f0' : primary);
    tagSprite.position.set(0, 2.08, 0);
    root.add(tagSprite);
  }

  return {
    root,
    hips,
    torso,
    neck,
    head,
    armL,
    armR,
    legL,
    legR,
    batPivot,
    batMesh,
    slashMesh,
    slashMat,
    tagSprite,
    poseState: {
      inited: false,
      beatOffset: (hashId(data.id) % 100) / 100 * 0.65,
      indexFinger: extendedIndexFinger
    }
  };
}

// ---------- Smooth Exponential Damping Helpers ----------
function dampVal(cur, target, lambda, dt) {
  return cur + (target - cur) * (1 - Math.exp(-lambda * dt));
}

function dampVec3(cur, tx, ty, tz, lambda, dt) {
  const k = 1 - Math.exp(-lambda * dt);
  cur[0] += (tx - cur[0]) * k;
  cur[1] += (ty - cur[1]) * k;
  cur[2] += (tz - cur[2]) * k;
}

function ensurePoseState(rig) {
  const s = rig.poseState;
  if (s.inited) return s;
  s.inited = true;
  s.hipsPos = [0, 0.94, 0];
  s.hipsRot = [0, 0, 0];
  s.torsoRot = [0, 0, 0];
  s.neckRot = [0, 0, 0];
  s.headRot = [0, 0, 0];
  s.armLSh = [0, 0, -0.16];
  s.armLEl = [-0.22, 0, 0];
  s.armRSh = [0, 0, 0.16];
  s.armREl = [-0.22, 0, 0];
  s.legLHip = [0, 0, -0.05];
  s.legLSh = [0.06, 0, 0];
  s.legLFoot = [-0.04, 0, 0];
  s.legRHip = [0, 0, 0.05];
  s.legRSh = [0.06, 0, 0];
  s.legRFoot = [-0.04, 0, 0];
  s.batRot = [0.35, 0, -0.12];
  s.slashOp = 0;
  s.slashRot = [0, 0, 0];
  s.slashScale = 1;
  s.beatOffset = s.beatOffset || 0;
  return s;
}

// ---------- Export 2: poseRig ----------
export function poseRig(rig, pose, t, dt = 0.016, opts = {}) {
  if (!rig) return;
  const s = ensurePoseState(rig);
  const safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
  const phOff = s.beatOffset * Math.PI * 2;

  // Default target pose (neutral poised athletic stand, soles grounded at y=0)
  let hX = 0, hY = 0.94, hZ = 0;
  let hrX = 0, hrY = 0, hrZ = 0;
  let trX = 0.06, trY = 0, trZ = 0;
  let nrX = 0, nrY = 0, nrZ = 0;
  let hdX = 0, hdY = 0, hdZ = 0;

  let aLShX = -0.08, aLShY = 0, aLShZ = -0.18;
  let aLElX = -0.28, aLElY = 0, aLElZ = 0;
  let aRShX = -0.08, aRShY = 0, aRShZ = 0.18;
  let aRElX = -0.28, aRElY = 0, aRElZ = 0;

  let lLHX = -0.06, lLHY = 0, lLHZ = -0.05;
  let lLSX = 0.12, lLSY = 0, lLSZ = 0;
  let lLFX = -0.06;
  let lRHX = -0.06, lRHY = 0, lRHZ = 0.05;
  let lRSX = 0.12, lRSY = 0, lRSZ = 0;
  let lRFX = -0.06;

  let batX = 0.35, batY = 0.05, batZ = -0.15;
  let slashOp = 0, slashRX = 0.18, slashRY = 0, slashRZ = 0, slashScale = 1.0;
  let showIndex = false;
  let lambda = 11.0;

  // Shortest-arc unwrap on right shoulder X when exiting windmill bowl_release
  if (s.lastPose === 'bowl_release' && pose !== 'bowl_release') {
    while (s.armRSh[0] < -Math.PI) s.armRSh[0] += Math.PI * 2;
    while (s.armRSh[0] > Math.PI) s.armRSh[0] -= Math.PI * 2;
  }
  s.lastPose = pose;

  if (pose === 'idle_bat') {
    // Authentic side-on right-handed batting stance (armL shoulder points down pitch +Z!)
    const sway = Math.sin(t * 2.1 + phOff);
    const breath = Math.sin(t * 2.8 + phOff) * 0.015;

    // Periodic cricket bat tapping on pitch every ~2.7s (clean double-tap pulse)
    const tapCycle = ((t + s.beatOffset * 2.0) % 2.7);
    let tap = 0;
    if (tapCycle > 0.55 && tapCycle < 1.15) {
      tap = Math.max(0, Math.sin(((tapCycle - 0.55) / 0.60) * Math.PI * 2)) * 0.24;
    }

    hY = 0.865 + breath + sway * 0.006;
    hZ = 0.03;
    hrY = 0.96;             // Side-on crouch: left hip/shoulder aims toward bowler (+Z)
    trX = 0.26;             // Athletic forward lean over front knee
    trY = 0.12 + sway * 0.04;
    trZ = -0.05;
    hdY = -0.92;            // Eyes locked squarely down pitch at bowler (+Z)!
    hdX = -0.16;            // Chin slightly tucked under eyes

    // Balanced wide bent-knee batting base (soles flush on turf)
    lLHX = -0.48; lLHZ = -0.14; lLSX = 0.86; lLFX = -0.38;
    lRHX = -0.42; lRHZ = 0.16;  lRSX = 0.80; lRFX = -0.38;

    // Both gloved hands gripping bat handle close together near back pad
    aRShX = -0.46 + tap * 0.55; aRShY = -0.22; aRShZ = 0.22;
    aRElX = -0.68 - tap * 0.45; aRElZ = -0.18;
    aLShX = -0.68 + tap * 0.38; aLShY = 0.45; aLShZ = -0.22;
    aLElX = -0.62 - tap * 0.32;

    // Bat face slightly angled with crisp periodic crease tap
    batX = 0.52 - tap * 1.15;
    batY = -0.35;
    batZ = -0.18;
    lambda = 12.5;
  } else if (pose === 'swing') {
    const swingAnim = opts.swingAnim ?? 0;
    const p = Math.max(0, Math.min(1, 1 - swingAnim / 0.36));
    const dir = opts.shotDir || 0; // -1 leg, 0 straight, +1 off
    const loft = !!opts.loft;
    lambda = 34.0; // Explosive whip snap during active shot!

    // 3-phase biomechanics: coil (0..0.24) -> explosive whip (0.24..0.64) -> high follow-through (0.64..1)
    const whip = p < 0.24 ? -Math.sin((p / 0.24) * Math.PI * 0.5) * 0.32
      : Math.min(1.0, (p - 0.24) / 0.40);
    const easedWhip = whip < 0 ? whip : (1 - Math.pow(1 - whip, 2.4));
    const follow = Math.max(0, (p - 0.58) / 0.42);
    const arc = Math.sin(p * Math.PI);

    // Directional footwork step toward leg / straight / off
    hX = dir * 0.19 * Math.min(1, p * 1.5);
    hZ = 0.12 + Math.min(1, p * 1.4) * 0.26;
    hY = 0.855 - arc * 0.045 + (loft ? follow * 0.10 : 0);

    // Explosive hip-to-shoulder uncoil
    hrY = 0.85 - easedWhip * (dir < 0 ? 1.45 : (dir > 0 ? 0.65 : 1.05));
    trY = 0.35 - easedWhip * (dir < 0 ? 1.15 : (dir > 0 ? 0.45 : 0.82));
    trX = 0.28 - (loft ? follow * 0.42 : follow * 0.10);
    trZ = -dir * 0.14 * easedWhip;
    hdY = -(hrY + trY) * 0.72; // Eyes track ball at contact!
    hdX = loft ? -0.25 * follow : -0.08;

    // Front leg lunges cleanly forward; back heel pivots
    lLHX = -0.58 - easedWhip * 0.16; lLHZ = -0.10; lLSX = 0.68 - easedWhip * 0.12; lLFX = -0.10;
    lRHX = 0.22 + easedWhip * 0.18;  lRHZ = 0.14;  lRSX = 0.34; lRFX = -0.35;

    // Bat arms whip through arc and finish high on lofted shots!
    const loftLift = loft ? 0.85 : 0.32;
    aRShX = -0.62 - Math.sin(easedWhip * Math.PI * 0.65) * 1.25 - follow * loftLift;
    aRShY = -0.25 + easedWhip * (0.65 - dir * 0.35);
    aRShZ = 0.45 - easedWhip * 0.32;
    aRElX = -0.45 - (1 - arc) * 0.45;

    aLShX = -0.78 - easedWhip * 1.15 - follow * (loftLift * 0.85);
    aLShY = 0.48 - easedWhip * 0.32;
    aLShZ = -0.18;
    aLElX = -0.52;

    batX = -0.25 + arc * 1.55 + follow * 0.45;
    batY = -0.2 + dir * 0.25;
    batZ = -0.15 + easedWhip * 0.25;

    // Blazing HDR crescent bat-slash ribbon!
    const flare = p > 0.14 && p < 0.92 ? Math.pow(Math.sin(((p - 0.14) / 0.78) * Math.PI), 0.68) : 0;
    slashOp = flare * (loft ? 1.0 : 0.88);
    slashRX = loft ? -0.42 : 0.16;
    slashRY = dir * 0.58 - (p - 0.45) * 1.95;
    slashRZ = (dir === -1 ? 0.38 : (dir === 1 ? -0.28 : 0.08)) + (loft ? -0.32 : 0);
    slashScale = loft ? 1.16 : 1.0;
  } else if (pose === 'run') {
    const ph = t * 14.2 + phOff;
    const sPh = Math.sin(ph);
    hY = 0.91 + Math.abs(Math.cos(ph)) * 0.095;
    trX = 0.28;
    trY = -sPh * 0.16;
    hdX = -0.18;

    lLHX = sPh * 0.78; lLSX = Math.max(0.08, -sPh * 0.75 + 0.22); lLFX = -0.15;
    lRHX = -sPh * 0.78; lRSX = Math.max(0.08, sPh * 0.75 + 0.22); lRFX = -0.15;

    aLShX = -sPh * 0.88; aLShZ = -0.18; aLElX = -1.25;
    aRShX = sPh * 0.88;  aRShZ = 0.18;  aRElX = -1.25;
    batX = 0.65; batZ = -0.25;
    lambda = 22.0;
  } else if (pose === 'bowl_run') {
    const ph = t * 15.2 + phOff;
    const sPh = Math.sin(ph);
    hY = 0.92 + Math.abs(Math.cos(ph)) * 0.12;
    trX = 0.34;
    trY = -sPh * 0.22;
    hdX = -0.24;

    lLHX = sPh * 0.86; lLSX = Math.max(0.1, -sPh * 0.85 + 0.25); lLFX = -0.15;
    lRHX = -sPh * 0.86; lRSX = Math.max(0.1, sPh * 0.85 + 0.25); lRFX = -0.15;

    aLShX = -sPh * 0.96; aLShZ = -0.22; aLElX = -1.42;
    // Right bowling hand held tight slightly closer to ribs cradling delivery
    aRShX = sPh * 0.55 - 0.35; aRShZ = 0.28; aRElX = -1.55;
    lambda = 24.0;
  } else if (pose === 'bowl_release') {
    // Dynamic leap / gather -> high-arm windmill release -> snap follow-through!
    const cycle = (t * 2.15) % 1;
    let hop = 0;
    if (cycle < 0.32) {
      // Gather leap upward + coil sideways
      const u = cycle / 0.32;
      hop = Math.sin(u * Math.PI * 0.85) * 0.24;
      hrY = -0.88 * u;
      trX = -0.16 * u;
      trY = -0.35 * u;
      aLShX = -2.35 * u; aLShZ = -0.28; aLElX = -0.25;
      aRShX = 0.95 * u;  aRShZ = 0.32;  aRElX = -0.38;
      lLHX = -0.78 * u; lLSX = 0.92 * u;
      lRHX = 0.22 * u;  lRSX = 0.35;
    } else if (cycle < 0.68) {
      // High-arm windmill over top!
      const u = (cycle - 0.32) / 0.36;
      hop = Math.max(0, (1 - u) * 0.22);
      hrY = -0.88 + u * 1.15;
      trX = -0.16 + u * 0.58;
      trY = -0.35 + u * 0.65;
      // Full high-arc windmill sweep on bowling arm (right)
      aRShX = 0.95 - u * 4.95; // drives up backward over 12 o'clock and snaps down!
      aRShZ = 0.22;
      aRElX = -0.12;
      // Front arm pulls down hard across left ribs
      aLShX = -2.35 + u * 2.85; aLShZ = -0.38; aLElX = -1.15;
      // Front leg braces rigidly straight on landing
      lLHX = -0.58 + u * 0.14; lLSX = 0.15;
      lRHX = 0.42 - u * 0.22;  lRSX = 0.48;
    } else {
      // Explosive snap follow-through (1.15..0.85 normalized matches end of -4.0 mod 2pi!)
      const u = (cycle - 0.68) / 0.32;
      hop = 0;
      hrY = 0.27;
      trX = 0.42 - u * 0.16;
      trY = 0.30;
      aRShX = 1.15 - u * 0.30; aRShZ = -0.45; aRElX = -0.85;
      aLShX = 0.50; aLShZ = -0.35; aLElX = -0.95;
      lLHX = -0.32; lLSX = 0.28;
      lRHX = 0.26;  lRSX = 0.36;
    }
    hY = 0.90 + hop;
    hdX = -trX * 0.65;
    lambda = 28.0;
  } else if (pose === 'dive_catch') {
    // Athletic flying horizontal lunge reaching BOTH hands forward!
    const bob = Math.sin(t * 7.5) * 0.025;
    hY = 0.46 + bob;
    hZ = 0.36;
    hrX = 0.25;
    trX = 1.18;             // Nearly horizontal torso diving forward (+Z)
    trZ = Math.sin(t * 3.0) * 0.08;
    hdX = -1.02;            // Eyes lifted looking straight ahead toward ball!

    // Both arms stretched straight ahead reaching for catch!
    aLShX = -2.42; aLShZ = -0.22; aLElX = -0.18;
    aRShX = -2.42; aRShZ = 0.22;  aRElX = -0.18;

    // Legs trailing dynamically behind body
    lLHX = 0.65; lLSX = 0.45;
    lRHX = 0.48; lRSX = 0.68;
    lambda = 14.0;
  } else if (pose === 'dance') {
    // Energetic Desi Bhangra! Bouncy knees, shoulder pump, high angled arms!
    const b = t * 9.0 + phOff * 0.45; // Loosely synchronized across squad!
    const hop = Math.abs(Math.sin(b));
    const sway = Math.sin(b * 0.5);

    hY = 0.84 + hop * 0.24;
    hrY = sway * 0.42;
    trX = 0.08;
    trZ = sway * 0.16;      // Lively bhangra shoulder bounce tilt!
    trY = -sway * 0.22;
    hdZ = -sway * 0.18;
    hdY = sway * 0.25;
    hdX = -0.10 - hop * 0.06;

    // Bent bouncy bhangra knees & hopping feet (soles grounded at dip)
    lLHX = -0.50 + Math.sin(b) * 0.24; lLHZ = -0.16; lLSX = 0.92 - hop * 0.38; lLFX = -0.34;
    lRHX = -0.50 - Math.sin(b) * 0.24; lRHZ = 0.16;  lRSX = 0.92 - hop * 0.38; lRFX = -0.34;

    // Classic arms-high bent-elbow bhangra pump alternating shoulders
    const pump = Math.sin(b);
    aLShX = -0.32; aLShZ = -2.35 + pump * 0.34; aLElX = -0.82 - pump * 0.22;
    aRShX = -0.32; aRShZ = 2.35 + pump * 0.34;  aRElX = -0.82 + pump * 0.22;
    batX = -0.25; batZ = 0.35;
    lambda = 16.0;
  } else if (pose === 'ump_out') {
    // Crisp upright official OUT — straight raised index finger + slight nod!
    hY = 0.94;
    trX = 0.02;
    hdX = Math.sin(t * 3.8) * 0.06 - 0.04;
    aRShX = -3.02; aRShZ = 0.08; aRElX = -0.06;
    aLShX = -0.05; aLShZ = -0.18; aLElX = -0.25;
    lLHX = 0; lLHZ = -0.04; lLSX = 0.02; lLFX = -0.02;
    lRHX = 0; lRHZ = 0.04;  lRSX = 0.02; lRFX = -0.02;
    showIndex = true;
    lambda = 14.0;
  } else if (pose === 'ump_six') {
    // Authoritative BOTH arms high V!
    hY = 0.94;
    trX = -0.05;
    hdX = -0.10;
    aLShX = -0.16; aLShZ = -2.72; aLElX = -0.08;
    aRShX = -0.16; aRShZ = 2.72;  aRElX = -0.08;
    lLHX = 0; lLHZ = -0.05; lLSX = 0.02; lLFX = -0.02;
    lRHX = 0; lRHZ = 0.05;  lRSX = 0.02; lRFX = -0.02;
    lambda = 14.0;
  } else if (pose === 'ump_four') {
    // Classic sweeping horizontal boundary wave across chest!
    const wave = Math.sin(t * 10.5);
    hY = 0.94;
    trY = -0.12 + wave * 0.14;
    aRShX = -0.18; aRShY = -0.35 + wave * 0.58; aRShZ = 1.56 + wave * 0.12;
    aRElX = -0.15;
    aLShX = -0.06; aLShZ = -0.18; aLElX = -0.22;
    lLHX = 0; lLHZ = -0.05; lLSX = 0.02; lLFX = -0.02;
    lRHX = 0; lRHZ = 0.05;  lRSX = 0.02; lRFX = -0.02;
    lambda = 16.0;
  } else if (pose === 'ump_wide') {
    // Both arms outstretched crisp horizontal
    hY = 0.94;
    trX = 0.02;
    aLShX = -0.06; aLShZ = -1.56; aLElX = -0.04;
    aRShX = -0.06; aRShZ = 1.56;  aRElX = -0.04;
    lLHX = 0; lLHZ = -0.08; lLSX = 0.02; lLFX = -0.02;
    lRHX = 0; lRHZ = 0.08;  lRSX = 0.02; lRFX = -0.02;
    lambda = 14.0;
  } else if (pose === 'kalesh') {
    // Expressive nose-to-nose gully cricket argument!
    const jab = Math.sin(t * 13.5 + phOff);
    const wave = Math.sin(t * 9.5 + phOff);
    hY = 0.90 + Math.abs(Math.sin(t * 6.5 + phOff)) * 0.04;
    trX = 0.24;
    trY = jab * 0.14;
    hdY = Math.sin(t * 11.0 + phOff) * 0.28; // Animated head shake!
    hdX = -0.08 + Math.sin(t * 7.0) * 0.08;

    // Right arm accusingly thrust forward pointing with finger jab!
    aRShX = -1.42 + jab * 0.18; aRShY = -0.10; aRShZ = 0.12;
    aRElX = -0.18 + jab * 0.15;

    // Free left hand waving passionately palm-up ("Arre bhai?!")
    aLShX = -1.18 + wave * 0.22; aLShY = 0.28; aLShZ = -0.35 - wave * 0.22;
    aLElX = -0.78 + wave * 0.25;

    lLHX = -0.26; lLHZ = -0.12; lLSX = 0.50; lLFX = -0.24;
    lRHX = -0.12; lRHZ = 0.12;  lRSX = 0.34; lRFX = -0.22;
    batX = 0.55; batZ = 0.45;
    showIndex = true;
    lambda = 18.0;
  } else {
    // `'idle'` — Athletic fielder crouch sway, breathing & subtle look scan
    const sway = Math.sin(t * 1.9 + phOff);
    const breath = Math.sin(t * 2.6 + phOff) * 0.015;
    const look = Math.sin(t * 1.15 + phOff * 1.7) * 0.22;
    hY = 0.90 + breath;
    hX = sway * 0.045;
    trX = 0.20;
    trZ = sway * 0.03;
    hdY = look;
    hdX = -0.14;

    lLHX = -0.28; lLHZ = -0.14; lLSX = 0.56; lLFX = -0.28;
    lRHX = -0.28; lRHZ = 0.14;  lRSX = 0.56; lRFX = -0.28;

    aLShX = -0.28; aLShZ = -0.26; aLElX = -0.58;
    aRShX = -0.28; aRShZ = 0.26;  aRElX = -0.58;
    lambda = 9.0;
  }

  // Smooth exponential damping across every joint channel
  dampVec3(s.hipsPos, hX, hY, hZ, lambda, safeDt);
  dampVec3(s.hipsRot, hrX, hrY, hrZ, lambda, safeDt);
  dampVec3(s.torsoRot, trX, trY, trZ, lambda, safeDt);
  dampVec3(s.neckRot, nrX, nrY, nrZ, lambda, safeDt);
  dampVec3(s.headRot, hdX, hdY, hdZ, lambda, safeDt);

  dampVec3(s.armLSh, aLShX, aLShY, aLShZ, lambda, safeDt);
  dampVec3(s.armLEl, aLElX, aLElY, aLElZ, lambda, safeDt);
  dampVec3(s.armRSh, aRShX, aRShY, aRShZ, lambda, safeDt);
  dampVec3(s.armREl, aRElX, aRElY, aRElZ, lambda, safeDt);

  dampVec3(s.legLHip, lLHX, lLHY, lLHZ, lambda, safeDt);
  dampVec3(s.legLSh, lLSX, lLSY, lLSZ, lambda, safeDt);
  dampVec3(s.legLFoot, lLFX, 0, 0, lambda, safeDt);
  dampVec3(s.legRHip, lRHX, lRHY, lRHZ, lambda, safeDt);
  dampVec3(s.legRSh, lRSX, lRSY, lRSZ, lambda, safeDt);
  dampVec3(s.legRFoot, lRFX, 0, 0, lambda, safeDt);

  dampVec3(s.batRot, batX, batY, batZ, lambda, safeDt);

  // Fast decay / flare for blazing slash ribbon
  const slashLambda = slashOp > s.slashOp ? 42 : 24;
  s.slashOp = dampVal(s.slashOp, slashOp, slashLambda, safeDt);
  if (slashOp > 0.01) {
    s.slashRot[0] = slashRX;
    s.slashRot[1] = slashRY;
    s.slashRot[2] = slashRZ;
    s.slashScale = slashScale;
  }

  // Apply damped transforms to rig hierarchy
  rig.hips.position.set(s.hipsPos[0], s.hipsPos[1], s.hipsPos[2]);
  rig.hips.rotation.set(s.hipsRot[0], s.hipsRot[1], s.hipsRot[2]);
  rig.torso.rotation.set(s.torsoRot[0], s.torsoRot[1], s.torsoRot[2]);
  rig.neck.rotation.set(s.neckRot[0], s.neckRot[1], s.neckRot[2]);
  rig.head.rotation.set(s.headRot[0], s.headRot[1], s.headRot[2]);

  rig.armL.sh.rotation.set(s.armLSh[0], s.armLSh[1], s.armLSh[2]);
  rig.armL.elbow.rotation.set(s.armLEl[0], s.armLEl[1], s.armLEl[2]);
  rig.armR.sh.rotation.set(s.armRSh[0], s.armRSh[1], s.armRSh[2]);
  rig.armR.elbow.rotation.set(s.armREl[0], s.armREl[1], s.armREl[2]);

  rig.legL.hip.rotation.set(s.legLHip[0], s.legLHip[1], s.legLHip[2]);
  rig.legL.shin.rotation.set(s.legLSh[0], s.legLSh[1], s.legLSh[2]);
  rig.legL.foot.rotation.set(s.legLFoot[0], s.legLFoot[1], s.legLFoot[2]);
  rig.legR.hip.rotation.set(s.legRHip[0], s.legRHip[1], s.legRHip[2]);
  rig.legR.shin.rotation.set(s.legRSh[0], s.legRSh[1], s.legRSh[2]);
  rig.legR.foot.rotation.set(s.legRFoot[0], s.legRFoot[1], s.legRFoot[2]);

  rig.batPivot.rotation.set(s.batRot[0], s.batRot[1], s.batRot[2]);

  rig.slashMat.opacity = s.slashOp;
  rig.slashMesh.visible = s.slashOp > 0.015;
  if (rig.slashMesh.visible) {
    rig.slashMesh.rotation.set(s.slashRot[0], s.slashRot[1], s.slashRot[2]);
    rig.slashMesh.scale.setScalar(s.slashScale);
  }

  if (s.indexFinger) {
    s.indexFinger.visible = showIndex;
  }
}
