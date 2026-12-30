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
  if (!tex.userData) tex.userData = {};
  tex.userData.shared = true;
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
function createJerseyTexture(primary, accent, num, style, shortName, isUmp, charId = '') {
  const gullyArch = style === 'gully' ? (charId || 'chaiwala') : '';
  const key = `jersey_${primary}_${accent}_${num}_${style}_${shortName}_${isUmp ? 1 : 0}_${gullyArch}`;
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

    if (style === 'gully') {
      if (gullyArch === 'rider') {
        // Hi-vis orange upper + neon-lime delivery windbreaker with silver reflective bands
        const topG = ctx.createLinearGradient(0, 0, 0, h * 0.62);
        topG.addColorStop(0, '#fb923c');
        topG.addColorStop(1, '#ea580c');
        ctx.fillStyle = topG;
        ctx.fillRect(0, 0, w, h * 0.62);

        const botG = ctx.createLinearGradient(0, h * 0.62, 0, h);
        botG.addColorStop(0, '#a3e635');
        botG.addColorStop(1, '#65a30d');
        ctx.fillStyle = botG;
        ctx.fillRect(0, h * 0.62, w, h * 0.38);

        // Dark charcoal side contour gussets
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(w * 0.20, 0, w * 0.075, h);
        ctx.fillRect(w * 0.725, 0, w * 0.075, h);

        // Silver reflective bands wrapping waist & upper chest
        const refGrad = ctx.createLinearGradient(0, 0, w, 0);
        refGrad.addColorStop(0, '#cbd5e1');
        refGrad.addColorStop(0.25, '#f8fafc');
        refGrad.addColorStop(0.5, '#e2e8f0');
        refGrad.addColorStop(0.75, '#f8fafc');
        refGrad.addColorStop(1, '#cbd5e1');
        ctx.fillStyle = refGrad;
        ctx.fillRect(0, h * 0.36, w, 20);
        ctx.fillRect(0, h * 0.59, w, 24);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, h * 0.59 + 24, w, 5);

        // Subtle zip seam on front
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, 10, h);
        ctx.fillRect(w - 10, 0, 10, h);

        // Original stylized delivery chevron crest on back
        ctx.fillStyle = '#0f172a';
        roundRectPath(ctx, w * 0.31, 66, w * 0.38, 128, 18);
        ctx.fill();
        ctx.strokeStyle = '#a3e635';
        ctx.lineWidth = 4;
        ctx.stroke();
        if (shortName) {
          ctx.fillStyle = '#a3e635';
          ctx.font = '900 24px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(shortName.toUpperCase().slice(0, 10), w * 0.5, 96, 170);
        }
        if (num) {
          ctx.fillStyle = '#f8fafc';
          ctx.font = '900 94px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(String(num), w * 0.5, 174);
        }
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, h - 18, w, 18);
        return;
      }

      if (gullyArch === 'coder') {
        // Dark slate fleece hoodie with zipper seam + cyan terminal aesthetic
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#334155');
        g.addColorStop(0.55, '#1e293b');
        g.addColorStop(1, '#0f172a');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);

        // Subtle heather fleece micro-texture
        ctx.fillStyle = 'rgba(255,255,255,0.03)';
        for (let y = 0; y < h; y += 8) {
          for (let x = (y % 16 === 0 ? 0 : 6); x < w; x += 14) {
            ctx.fillRect(x, y, 4, 2);
          }
        }
        // Subtle hoodie side seam piping
        ctx.fillStyle = 'rgba(15,23,42,0.55)';
        ctx.fillRect(w * 0.24, 0, 6, h);
        ctx.fillRect(w * 0.76 - 6, 0, 6, h);
        // Front zipper seam line at u = 0 / 1
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(0, 0, 5, h);
        ctx.fillRect(w - 5, 0, 5, h);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(5, 0, 4, h);
        ctx.fillRect(w - 9, 0, 4, h);
        // Bottom ribbed hem with subtle cyan hairline
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, h - 26, w, 26);
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(0, h - 30, w, 4);

        // Crisp back terminal badge + number in cyan
        ctx.fillStyle = '#0f172a';
        roundRectPath(ctx, w * 0.30, 82, w * 0.40, 210, 22);
        ctx.fill();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.fillStyle = '#22d3ee';
        ctx.font = '800 26px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`> ${shortName ? shortName.toUpperCase().slice(0, 8) : 'DEV'}`, w * 0.5, 126, 180);
        if (num) {
          ctx.fillStyle = '#f8fafc';
          ctx.font = '900 124px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(String(num), w * 0.5, 250);
        }
        return;
      }

      if (gullyArch === 'uncle') {
        // Crisp yarn-dyed horizontal striped polo collar shirt
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, w, h);
        const stripeCol = '#1e3a5f';
        const pinCol = primary && primary !== '#f8fafc' ? primary : '#0f766e';
        for (let y = 0; y < h; y += 44) {
          ctx.fillStyle = stripeCol;
          ctx.fillRect(0, y, w, 18);
          ctx.fillStyle = pinCol;
          ctx.fillRect(0, y + 22, w, 4);
        }
        // Subtle woven cotton grain
        ctx.fillStyle = 'rgba(15,23,42,0.03)';
        for (let x = 0; x < w; x += 6) ctx.fillRect(x, 0, 2, h);

        // Clean high-contrast solid navy back patch for jersey number readability
        ctx.fillStyle = 'rgba(15,23,42,0.9)';
        roundRectPath(ctx, w * 0.30, 88, w * 0.40, 198, 18);
        ctx.fill();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 4;
        ctx.stroke();
        if (shortName) {
          ctx.fillStyle = '#fde68a';
          ctx.font = '800 28px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(shortName.toUpperCase().slice(0, 10), w * 0.5, 128, 175);
        }
        if (num) {
          ctx.fillStyle = '#f8fafc';
          ctx.font = '900 116px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(String(num), w * 0.5, 248);
        }
        return;
      }

      // Default gully archetype: `chaiwala` — crisp white cotton tee under maroon 3D apron
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.6, '#f8fafc');
      g.addColorStop(1, '#e5e7eb');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Fine cotton weave
      ctx.fillStyle = 'rgba(15,23,42,0.03)';
      for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);
      // Maroon collar rim + apron waist tie straps wrapping to back bow
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(0, 0, w, 14);
      ctx.fillRect(0, h * 0.72, w, 18);
      // Crisp maroon bow tie knot at back center (u=0.5)
      ctx.fillStyle = '#991b1b';
      ctx.beginPath();
      ctx.ellipse(w * 0.5 - 22, h * 0.74, 24, 13, -0.25, 0, Math.PI * 2);
      ctx.ellipse(w * 0.5 + 22, h * 0.74, 24, 13, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.74, 9, 0, Math.PI * 2);
      ctx.fill();
      // Back name & bold maroon number
      if (shortName) {
        ctx.fillStyle = '#7f1d1d';
        ctx.font = '900 32px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(shortName.toUpperCase().slice(0, 10), w * 0.5, 114, 200);
      }
      if (num) {
        ctx.font = '900 144px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#facc15';
        ctx.strokeText(String(num), w * 0.5, 272);
        ctx.fillStyle = '#7f1d1d';
        ctx.fillText(String(num), w * 0.5, 272);
      }
      return;
    }

    if (style === 'neta') {
      // Crisp woven cotton kurta base fabric with subtle satin sheen
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, shadeHex(primary, 0.05));
      g.addColorStop(0.55, primary);
      g.addColorStop(1, shadeHex(primary, -0.06));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Fine cotton weave grain
      ctx.fillStyle = 'rgba(0,0,0,0.038)';
      for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      for (let x = 0; x < w; x += 8) ctx.fillRect(x, 0, 2, h);
      // Subtle embroidered collar & hem border
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, w, 14);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, 14, w, 4);
      ctx.fillRect(0, h - 18, w, 4);
      ctx.fillStyle = accent;
      ctx.fillRect(0, h - 14, w, 14);
      return;
    }

    if (style === 'filmy') {
      // Stylish varsity / leather jacket torso base under layered lapels
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#222633');
      g.addColorStop(0.62, '#13161f');
      g.addColorStop(1, '#0a0c12');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Subtle pebbled leather sheen highlights
      ctx.fillStyle = 'rgba(255,255,255,0.055)';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(i * 92 + 12, 0, 16, h);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.02)';
      for (let y = 0; y < h; y += 12) ctx.fillRect(0, y, w, 2);
      // Team-colored vertical side racing stripes
      ctx.fillStyle = primary;
      ctx.fillRect(w * 0.23, 0, 22, h);
      ctx.fillRect(w * 0.77 - 22, 0, 22, h);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(w * 0.23 + 24, 0, 4, h);
      ctx.fillRect(w * 0.77 - 28, 0, 4, h);
      // Back emblem + number with double-ring metallic sheen
      ctx.strokeStyle = primary;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(w * 0.5, 220, 94, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(253,224,71,0.75)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(w * 0.5, 220, 82, 0, Math.PI * 2);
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
      // Subtle jacket ribbed waist trim
      ctx.fillStyle = '#090b10';
      ctx.fillRect(0, h - 20, w, 20);
      ctx.fillStyle = primary;
      ctx.fillRect(0, h - 24, w, 4);
      return;
    }

    // Default athletic cricket jersey (`style === 'jersey'`)
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, shadeHex(primary, 0.1));
    g.addColorStop(0.5, primary);
    g.addColorStop(1, shadeHex(primary, -0.15));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Subtle geometric athletic diagonal sheen pattern
    ctx.save();
    ctx.globalAlpha = 0.11;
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

    // Dynamic side contour panels with sharp shoulder taper
    const panelCol = shadeHex(primary, -0.24);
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
    ctx.fillRect(0, 146, 112, 46);
    ctx.fillRect(w - 112, 146, 112, 46);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(0, 140, 112, 6);
    ctx.fillRect(w - 112, 140, 112, 6);
    ctx.fillRect(0, 192, 112, 6);
    ctx.fillRect(w - 112, 192, 112, 6);

    // Subtle left-chest crest shield near u = 0.90 (x = 456)
    ctx.fillStyle = '#0f172a';
    roundRectPath(ctx, w - 76, 84, 38, 44, 10);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GC', w - 57, 112);

    // Athletic hem & collar trim
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, 14);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(0, 14, w, 4);
    ctx.fillStyle = '#0f172a';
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
    // Thin gold shoulder yoke line + subtle chevron across back
    ctx.fillStyle = '#fde047';
    ctx.fillRect(w * 0.34, 62, w * 0.32, 6);
    ctx.beginPath();
    ctx.moveTo(w * 0.48, 68);
    ctx.lineTo(w * 0.52, 68);
    ctx.lineTo(w * 0.5, 79);
    ctx.closePath();
    ctx.fill();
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
  if (!tex.userData) tex.userData = {};
  tex.userData.disposable = true;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false
  });
  if (!mat.userData) mat.userData = {};
  mat.userData.disposable = true;
  const sp = new THREE.Sprite(mat);
  sp.scale.set(1.48, 0.37, 1);
  return sp;
}

function createKettleBadgeTexture() {
  return getCachedTex('gully_kettle_badge', 128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // Warm cream medallion with maroon & gold rim
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(64, 64, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(64, 64, 49, 0, Math.PI * 2);
    ctx.stroke();

    // Stylized steaming chai kettle icon (100% original)
    ctx.fillStyle = '#7f1d1d';
    // Kettle body
    ctx.beginPath();
    ctx.ellipse(62, 74, 24, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    // Lid rim & knob
    ctx.fillStyle = '#b45309';
    ctx.fillRect(46, 51, 32, 7);
    ctx.beginPath();
    ctx.arc(62, 46, 5, 0, Math.PI * 2);
    ctx.fill();
    // Curved spout
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(82, 74);
    ctx.quadraticCurveTo(96, 68, 97, 56);
    ctx.stroke();
    // Handle arch
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(41, 72, 13, Math.PI * 0.52, Math.PI * 1.48);
    ctx.stroke();
    // Steam wisps
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 3.5;
    for (const sx of [52, 64, 75]) {
      ctx.beginPath();
      ctx.moveTo(sx, 39);
      ctx.quadraticCurveTo(sx - 5, 31, sx + 2, 23);
      ctx.stroke();
    }
  }, true);
}

function createTerminalBadgeTexture() {
  return getCachedTex('gully_terminal_badge', 128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a';
    roundRectPath(ctx, 8, 8, 112, 112, 18);
    ctx.fill();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 7;
    ctx.stroke();

    // Minimalist cyan laptop frame
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 5;
    roundRectPath(ctx, 24, 30, 80, 52, 8);
    ctx.stroke();
    ctx.fillStyle = '#083344';
    roundRectPath(ctx, 27, 33, 74, 46, 6);
    ctx.fill();
    // Keyboard base lip
    ctx.fillStyle = '#22d3ee';
    roundRectPath(ctx, 16, 86, 96, 10, 5);
    ctx.fill();

    // Glowing ">_" terminal prompt
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(39, 46);
    ctx.lineTo(54, 56);
    ctx.lineTo(39, 66);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(61, 66);
    ctx.lineTo(84, 66);
    ctx.stroke();
  }, true);
}

function createIdCardTexture(accentHex = '#06b6d4') {
  return getCachedTex(`gully_idcard_${accentHex}`, 128, 176, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    roundRectPath(ctx, 4, 4, w - 8, h - 8, 12);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.stroke();
    // Lanyard slot + cyan header strip
    ctx.fillStyle = accentHex;
    ctx.fillRect(6, 6, w - 12, 34);
    ctx.fillStyle = '#0f172a';
    roundRectPath(ctx, 46, 14, 36, 10, 5);
    ctx.fill();
    // Abstract avatar box
    ctx.fillStyle = '#cbd5e1';
    roundRectPath(ctx, 32, 52, 64, 62, 10);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(64, 74, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(64, 106, 22, 12, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    // Minimal code stripes
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(24, 128, 80, 9);
    ctx.fillStyle = accentHex;
    ctx.fillRect(36, 145, 56, 7);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(28, 158, 72, 5);
  }, true);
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
if (!SHARED_BAT_GEO.userData) SHARED_BAT_GEO.userData = {};
SHARED_BAT_GEO.userData.shared = true;
if (!SHARED_SLASH_GEO.userData) SHARED_SLASH_GEO.userData = {};
SHARED_SLASH_GEO.userData.shared = true;
const SHARED_GEOS = new Set([SHARED_BAT_GEO, SHARED_SLASH_GEO]);

const TEX_SLOTS = [
  'map', 'normalMap', 'roughnessMap', 'metalnessMap',
  'emissiveMap', 'bumpMap', 'alphaMap', 'aoMap',
  'specularMap', 'specularIntensityMap', 'envMap'
];

function markRigDisposables(root) {
  if (!root || typeof root.traverse !== 'function') return;
  root.traverse(obj => {
    if (obj.geometry && !obj.isSprite && !SHARED_GEOS.has(obj.geometry)) {
      const g = obj.geometry;
      if (!g.userData) g.userData = {};
      if (!g.userData.shared) g.userData.disposable = true;
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        if (!m.userData) m.userData = {};
        if (!m.userData.shared) m.userData.disposable = true;
        for (const slot of TEX_SLOTS) {
          const t = m[slot];
          if (t && t.isTexture) {
            if (!t.userData) t.userData = {};
            if (!t.userData.shared) t.userData.disposable = true;
          }
        }
      }
    }
  });
}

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
    chase:    { skin: 0xc68557, hairCol: 0x171414, hairStyle: 'fade',     facial: 'full_beard',  facialCol: 0x1a1514, shades: 'none',      accessory: 'watch',     tikka: false, shoulderScale: 1.02 },
    thala:    { skin: 0xc18052, hairCol: 0x1a191b, hairStyle: 'swept',    facial: 'stubble_gt',  facialCol: 0x2c2b30, shades: 'none',      accessory: 'armband',   tikka: false, shoulderScale: 1.04 },
    hitman:   { skin: 0xca8b5f, hairCol: 0x161519, hairStyle: 'crop',     facial: 'box_beard',   facialCol: 0x1d1c22, shades: 'none',      accessory: 'band',      tikka: false, shoulderScale: 1.08 },
    boom:     { skin: 0xb47348, hairCol: 0x141418, hairStyle: 'spiky',    facial: 'light_stub',  facialCol: 0x1f1e22, shades: 'none',      accessory: 'sportband', tikka: false, shoulderScale: 0.99 },
    // Filmy
    king:     { skin: 0xcf9366, hairCol: 0x121216, hairStyle: 'hero',     facial: 'light_stub',  facialCol: 0x252329, shades: 'aviator',   accessory: 'chain',     tikka: false, shoulderScale: 1.02 },
    bhai:     { skin: 0xc8885a, hairCol: 0x151419, hairStyle: 'quiff',    facial: 'mustache',    facialCol: 0x19181d, shades: 'aviator',   accessory: 'bracelet',  tikka: false, shoulderScale: 1.12 },
    rocky:    { skin: 0xb9784c, hairCol: 0x161311, hairStyle: 'wavy',     facial: 'boss_beard',  facialCol: 0x171412, shades: 'gold_av',   accessory: 'dbl_chain', tikka: false, shoulderScale: 1.10 },
    khiladi:  { skin: 0xc7895c, hairCol: 0x1f1f24, hairStyle: 'buzz',     facial: 'salt_must',   facialCol: 0x6b7280, shades: 'sport',     accessory: 'watch',     tikka: false, shoulderScale: 1.04 },
    // Neta
    mantri:   { skin: 0xd1986c, hairCol: 0xd8dde6, hairStyle: 'white_sw', facial: 'white_beard', facialCol: 0xe2e8f0, shades: 'rimless',   accessory: 'lapel_mic', tikka: true,  shoulderScale: 1.05 },
    neta:     { skin: 0xc58558, hairCol: 0x1d1f26, hairStyle: 'parted',   facial: 'mustache',    facialCol: 0x1f2128, shades: 'none',      accessory: 'lapel_mic', tikka: false, shoulderScale: 1.06 },
    sarpanch: { skin: 0xb67448, hairCol: 0x9ca3af, hairStyle: 'short',    facial: 'grand_must',  facialCol: 0x6b7280, shades: 'none',      accessory: 'gamcha',    tikka: true,  shoulderScale: 1.09 },
    mla:      { skin: 0xc98c60, hairCol: 0x121318, hairStyle: 'slick',    facial: 'stubble_gt',  facialCol: 0x262830, shades: 'dark',      accessory: 'lapel_mic', tikka: false, shoulderScale: 1.05 },
    // Gully Heroes (everyday Indian street archetypes — 100% fictional parody)
    chaiwala: { skin: 0xbf7d50, hairCol: 0x161414, hairStyle: 'crop',     facial: 'friendly_must', facialCol: 0x1f1916, shades: 'none',      accessory: 'bandana',   tikka: false, shoulderScale: 1.00, archetype: 'chaiwala' },
    rider:    { skin: 0xc8885a, hairCol: 0x151418, hairStyle: 'short',    facial: 'light_stub',    facialCol: 0x222026, shades: 'none',      accessory: 'scooter_h', tikka: false, shoulderScale: 1.04, archetype: 'rider' },
    coder:    { skin: 0xd09569, hairCol: 0x18171c, hairStyle: 'swept',    facial: 'stubble_gt',    facialCol: 0x26252b, shades: 'rect_gl',   accessory: 'lanyard',   tikka: false, shoulderScale: 0.96, archetype: 'coder' },
    uncle:    { skin: 0xc48458, hairCol: 0x23252c, hairStyle: 'silver_t', facial: 'uncle_must',    facialCol: 0x4b5563, shades: 'gold_read', accessory: 'whistle',   tikka: false, shoulderScale: 1.07, archetype: 'uncle' }
  };
  if (profiles[id]) return profiles[id];
  const h = hashId(id);
  const hairStyles = ['fade', 'crop', 'short', 'spiky', 'swept'];
  const facials = ['none', 'light_stub', 'mustache', 'box_beard'];
  const gullyArchs = ['chaiwala', 'rider', 'coder', 'uncle'];
  return {
    skin: SKIN_PALETTE[h % SKIN_PALETTE.length],
    hairCol: 0x151418,
    hairStyle: hairStyles[h % hairStyles.length],
    facial: facials[(h >> 3) % facials.length],
    facialCol: 0x1e1d22,
    shades: 'none',
    accessory: 'watch',
    tikka: false,
    shoulderScale: 1.0,
    archetype: charData?.style === 'gully' ? gullyArchs[h % gullyArchs.length] : null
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
  const isGully = !isUmp && data.style === 'gully';
  const isJersey = !isUmp && !isNeta && !isFilmy && !isGully;
  const wearPads = (hasBat || hasHelmet) && !isUmp;

  const profile = getAppearanceProfile(data, isUmp);
  const gullyArch = isGully ? (profile.archetype || 'chaiwala') : null;
  const isChai = gullyArch === 'chaiwala';
  const isRider = gullyArch === 'rider';
  const isCoder = gullyArch === 'coder';
  const isUncle = gullyArch === 'uncle';

  const primary = data.color;
  const secondary = data.hat;
  const shortName = isUmp ? 'UMP' : (data.name.split(' ')[0] || '').slice(0, 10);

  // Materials tuned cleanly for ACESFilmic + PMREM scene.environment reflections
  const skinMat = new THREE.MeshStandardMaterial({
    color: profile.skin,
    roughness: 0.60,
    metalness: 0.03,
    envMapIntensity: 0.36
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: profile.hairCol,
    roughness: 0.74,
    metalness: 0.10,
    envMapIntensity: 0.42
  });
  const facialMat = new THREE.MeshStandardMaterial({
    color: profile.facialCol,
    roughness: 0.84,
    metalness: 0.04,
    envMapIntensity: 0.28
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: isFilmy ? 0.32 : 0.44,
    metalness: isFilmy ? 0.32 : 0.26,
    envMapIntensity: isFilmy ? 0.96 : 0.62
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.15,
    metalness: 0.95,
    envMapIntensity: 1.9
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.12,
    metalness: 0.97,
    envMapIntensity: 2.0
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.56,
    metalness: 0.04,
    envMapIntensity: 0.42
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: primary,
    roughness: isFilmy ? 0.34 : 0.42,
    metalness: isFilmy ? 0.28 : 0.10,
    envMapIntensity: isFilmy ? 0.82 : 0.58
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: secondary,
    roughness: isNeta ? 0.52 : 0.48,
    metalness: isNeta ? 0.12 : 0.20,
    envMapIntensity: isNeta ? 0.58 : 0.60
  });
  const pantColor = isNeta ? 0xf1f5f9
    : (isUmp ? 0x1e293b
    : (isFilmy ? 0x0e131f
    : (isUncle ? 0x57534e
    : (isChai ? 0x1e293b
    : (isRider || isCoder ? 0x0f172a
    : shadeHex(secondary, -0.05))))));
  const pantMat = new THREE.MeshStandardMaterial({
    color: pantColor,
    roughness: isUncle ? 0.72 : 0.78,
    metalness: 0.05,
    envMapIntensity: 0.34
  });
  const padMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.30,
    metalness: 0.12,
    envMapIntensity: 0.78
  });

  const torsoTex = createJerseyTexture(primary, secondary, data.num, data.style, shortName, isUmp, gullyArch || data.id);
  const torsoMat = new THREE.MeshStandardMaterial({
    map: torsoTex,
    roughness: isFilmy ? 0.34 : (isRider ? 0.38 : (isCoder ? 0.84 : 0.60)),
    metalness: isFilmy ? 0.30 : (isRider ? 0.16 : 0.06),
    envMapIntensity: isFilmy ? 0.94 : (isRider ? 0.72 : 0.42)
  });

  const root = new THREE.Group();
  root.userData.charId = data.id;

  // ---------- Hips / Pelvis ----------
  const hips = new THREE.Group();
  hips.position.y = 0.94;
  root.add(hips);

  const pelvisH = isUncle ? 0.25 : 0.19;
  const pelvis = setShadow(
    new THREE.Mesh(new THREE.CylinderGeometry(isUncle ? 0.208 : 0.195, 0.185, pelvisH, 16), isNeta ? torsoMat : pantMat),
    castShadow
  );
  pelvis.scale.set(isUncle ? 1.18 : 1.16, 1, isUncle ? 0.82 : 0.76);
  pelvis.position.y = isUncle ? 0.06 : 0.02;
  hips.add(pelvis);

  // Waist belt with metallic buckle (high-waisted brown leather belt on Uncle!)
  const beltY = isUncle ? 0.155 : 0.09;
  const beltMat = isUncle
    ? new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.36, metalness: 0.15, envMapIntensity: 0.72 })
    : darkTrimMat;
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(isUncle ? 0.214 : 0.205, isUncle ? 0.214 : 0.205, isUncle ? 0.06 : 0.052, 18), beltMat);
  belt.scale.set(isUncle ? 1.17 : 1.14, 1, isUncle ? 0.82 : 0.78);
  belt.position.y = beltY;
  hips.add(belt);
  const buckle = new THREE.Mesh(
    new THREE.BoxGeometry(isUncle ? 0.088 : 0.075, isUncle ? 0.058 : 0.048, 0.028),
    isUmp || isNeta ? chromeMat : goldMat
  );
  buckle.position.set(0, beltY, isUncle ? 0.175 : 0.16);
  hips.add(buckle);
  if (isUncle) {
    // Neat belt loops around high waist
    for (const ang of [-0.55, 0.55, -1.65, 1.65, 2.75, -2.75]) {
      const loop = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.075, 0.022), pantMat);
      loop.position.set(Math.sin(ang) * 0.238, beltY, Math.cos(ang) * 0.175);
      loop.rotation.y = ang;
      hips.add(loop);
    }
  }

  // ---------- Sculpted Torso ----------
  const torso = new THREE.Group();
  torso.position.y = 0.10;
  hips.add(torso);

  const chestW = profile.shoulderScale;
  const chest = setShadow(
    new THREE.Mesh(new THREE.CylinderGeometry(0.248, isUncle ? 0.202 : 0.192, 0.54, 20), torsoMat),
    castShadow
  );
  chest.scale.set(1.19 * chestW, 1, isUncle ? 0.80 : 0.75);
  chest.position.y = 0.27;
  torso.add(chest);

  // Sculpted shoulder yoke + smooth trapezius neck-to-shoulder taper
  const yokeMat = isFilmy ? darkTrimMat
    : (isNeta ? secondaryMat
    : (isRider ? new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.36, metalness: 0.14, envMapIntensity: 0.72 })
    : (isCoder ? new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.84, envMapIntensity: 0.28 })
    : (isChai ? whiteMat
    : torsoMat))));
  const yoke = setShadow(
    new THREE.Mesh(new THREE.CapsuleGeometry(0.112, 0.32 * chestW, 8, 14), yokeMat),
    castShadow
  );
  yoke.rotation.z = Math.PI / 2;
  yoke.scale.set(0.84, 1, 0.90);
  yoke.position.y = 0.51;
  torso.add(yoke);

  const trapSlope = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.165, 0.085, 16), yokeMat);
  trapSlope.scale.set(1.45 * chestW, 1, 0.84);
  trapSlope.position.y = 0.555;
  torso.add(trapSlope);

  // Outfit-specific 3D tailoring layers
  if (isNeta) {
    // Long flowing kurta lower hem skirt below waist
    const kurtaSkirt = setShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.248, 0.34, 18), new THREE.MeshStandardMaterial({ color: primary, roughness: 0.72, envMapIntensity: 0.34 })),
      castShadow
    );
    kurtaSkirt.scale.set(1.15, 1, 0.78);
    kurtaSkirt.position.y = -0.14;
    torso.add(kurtaSkirt);

    // Structured sleeveless Nehru waistcoat with gold hem edge
    const vest = setShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.252, 0.214, 0.49, 20), secondaryMat),
      castShadow
    );
    vest.scale.set(1.20 * chestW, 1, 0.78);
    vest.position.y = 0.26;
    torso.add(vest);
    const vestHem = new THREE.Mesh(new THREE.CylinderGeometry(0.216, 0.216, 0.018, 20), goldMat);
    vestHem.scale.set(1.20 * chestW, 1, 0.79);
    vestHem.position.y = 0.024;
    torso.add(vestHem);

    // Mandarin band collar with fine gold rim piping
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.028, 10, 20), secondaryMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.558, 0.01);
    torso.add(collar);
    const collarRim = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.008, 6, 20), goldMat);
    collarRim.rotation.x = Math.PI / 2;
    collarRim.position.set(0, 0.584, 0.01);
    torso.add(collarRim);

    // Crisp kurta front button placket with glossy metallic buttons
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.34, 0.03), whiteMat);
    placket.position.set(0, 0.37, 0.186);
    torso.add(placket);
    for (let i = 0; i < 4; i++) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), goldMat);
      btn.position.set(0, 0.43 - i * 0.085, 0.203);
      torso.add(btn);
    }

    // Pocket square neatly folded at left chest (-X is front-left when facing +Z)
    const pocketSq = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.042, 0.016), whiteMat);
    pocketSq.position.set(-0.115, 0.39, 0.19);
    pocketSq.rotation.z = -0.08;
    torso.add(pocketSq);
    const pocketTrim = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.014, 0.018), goldMat);
    pocketTrim.position.set(-0.115, 0.37, 0.192);
    torso.add(pocketTrim);

    // Subtle lapel clip mic on collar/chest
    if (profile.accessory === 'lapel_mic') {
      const micClip = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.032, 8), darkTrimMat);
      micClip.position.set(0.09, 0.45, 0.188);
      torso.add(micClip);
      const micFoam = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), chromeMat);
      micFoam.position.set(0.09, 0.468, 0.19);
      torso.add(micFoam);
      const micCord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 6), darkTrimMat);
      micCord.position.set(0.105, 0.39, 0.185);
      micCord.rotation.z = -0.22;
      torso.add(micCord);
    }

    // Optional folded gamcha/scarf draped across shoulder (Sarpanch Ji)
    if (profile.accessory === 'gamcha') {
      const gamchaMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.78 });
      const stripeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.75 });
      const drape = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.50, 0.36), gamchaMat);
      drape.position.set(-0.18 * chestW, 0.33, 0.01);
      drape.rotation.z = 0.08;
      torso.add(drape);
      const gStripe = new THREE.Mesh(new THREE.BoxGeometry(0.099, 0.04, 0.37), stripeMat);
      gStripe.position.set(-0.18 * chestW, 0.16, 0.01);
      torso.add(gStripe);
      const gStripe2 = new THREE.Mesh(new THREE.BoxGeometry(0.099, 0.02, 0.37), stripeMat);
      gStripe2.position.set(-0.18 * chestW, 0.22, 0.01);
      torso.add(gStripe2);
    }
  } else if (isFilmy) {
    // Open layered varsity / leather jacket framing crisp white V-tee
    const tee = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.48, 0.055), whiteMat);
    tee.position.set(0, 0.28, 0.164);
    torso.add(tee);

    // Open jacket lapels flanking tee with metallic zipper teeth & lapel snaps
    [-1, 1].forEach(side => {
      const panel = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.122, 0.50, 0.076), darkTrimMat), castShadow);
      panel.position.set(side * 0.125, 0.28, 0.168);
      panel.rotation.y = side * -0.18;
      torso.add(panel);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.46, 0.022), accentMat);
      trim.position.set(side * 0.075, 0.28, 0.203);
      torso.add(trim);
      // Chrome lapel button snap + shoulder epaulette piping
      const snap = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.01, 10), chromeMat);
      snap.rotation.x = Math.PI / 2;
      snap.position.set(side * 0.105, 0.465, 0.208);
      torso.add(snap);
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.018, 0.042), accentMat);
      ep.position.set(side * 0.205 * chestW, 0.545, 0.01);
      ep.rotation.z = side * -0.16;
      torso.add(ep);
    });

    // Turned-up sculpted leather jacket collar
    const jCollar = new THREE.Mesh(new THREE.TorusGeometry(0.126, 0.036, 10, 20, Math.PI * 1.48), darkTrimMat);
    jCollar.rotation.x = Math.PI / 2;
    jCollar.rotation.z = Math.PI * 0.76;
    jCollar.position.set(0, 0.548, -0.01);
    torso.add(jCollar);

    // Subtle metallic gold chain resting over tee
    if (profile.accessory === 'chain' || profile.accessory === 'dbl_chain') {
      const ch = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.009, 8, 20, Math.PI), goldMat);
      ch.position.set(0, 0.46, 0.192);
      ch.rotation.x = -0.35;
      ch.rotation.z = Math.PI;
      torso.add(ch);
      if (profile.accessory === 'dbl_chain') {
        const ch2 = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.010, 8, 20, Math.PI), goldMat);
        ch2.position.set(0, 0.425, 0.197);
        ch2.rotation.x = -0.3;
        ch2.rotation.z = Math.PI;
        torso.add(ch2);
      }
    }
  } else if (isChai) {
    // Crisp white tee collar + 3D maroon chaiwala apron + kettle chest badge
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.024, 8, 18), whiteMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.548, 0.008);
    torso.add(collar);

    const apronMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.72, metalness: 0.05, envMapIntensity: 0.36 });
    const apronTrimMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.55, metalness: 0.15 });
    // Apron upper chest bib
    const bib = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.36, 0.036), apronMat), castShadow);
    bib.position.set(0, 0.24, 0.172);
    torso.add(bib);
    const bibTopTrim = new THREE.Mesh(new THREE.BoxGeometry(0.314, 0.02, 0.04), apronTrimMat);
    bibTopTrim.position.set(0, 0.415, 0.173);
    torso.add(bibTopTrim);
    // Lower curved apron skirt wrapping legs front/sides
    const apronSkirt = setShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.214, 0.242, 0.34, 18, 1, false, -1.35, 2.7), apronMat),
      castShadow
    );
    apronSkirt.scale.set(1.16, 1, 0.80);
    apronSkirt.position.y = -0.10;
    torso.add(apronSkirt);
    // Neck halter straps into bib corners
    [-1, 1].forEach(side => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.20, 0.022), apronMat);
      strap.position.set(side * 0.105, 0.495, 0.11);
      strap.rotation.x = -0.62;
      strap.rotation.z = side * 0.18;
      torso.add(strap);
    });
    // Apron waist tie band + front kangaroo pocket + tucked cloth corner
    const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.208, 0.208, 0.028, 18), apronMat);
    tie.scale.set(1.16, 1, 0.82);
    tie.position.y = 0.07;
    torso.add(tie);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.10, 0.02), new THREE.MeshStandardMaterial({ color: 0x6b1414, roughness: 0.78 }));
    pocket.position.set(0, 0.145, 0.194);
    torso.add(pocket);
    const towel = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.068, 0.018), whiteMat);
    towel.position.set(0.065, 0.185, 0.202);
    towel.rotation.z = -0.22;
    torso.add(towel);

    // Subtle tea-kettle chest badge on apron upper-left chest
    const badgeMat = new THREE.MeshStandardMaterial({
      map: createKettleBadgeTexture(),
      roughness: 0.32,
      metalness: 0.25,
      envMapIntensity: 0.75
    });
    const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.012, 18), badgeMat);
    badge.rotation.x = Math.PI / 2;
    badge.position.set(-0.082, 0.345, 0.195);
    torso.add(badge);
  } else if (isRider) {
    // Delivery windbreaker zip collar + reflective chest strips + backpack straps!
    const collarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.22, envMapIntensity: 0.65 });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.032, 10, 20), collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.555, 0.006);
    torso.add(collar);
    // Silver front zipper seam
    const zip = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.50, 0.02), chromeMat);
    zip.position.set(0, 0.28, 0.192);
    torso.add(zip);

    // Hi-vis metallic reflective chest strips catching floodlights!
    const reflectMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.16,
      metalness: 0.76,
      emissive: 0xd9f99d,
      emissiveIntensity: 0.22,
      envMapIntensity: 1.75
    });
    [0.34, 0.17].forEach(ry => {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(ry > 0.25 ? 0.236 : 0.214, ry > 0.25 ? 0.230 : 0.210, 0.032, 20), reflectMat);
      band.scale.set(1.20 * chestW, 1, 0.77);
      band.position.y = ry;
      torso.add(band);
    });

    // Padded backpack straps arching smoothly over both shoulders + sternum clip
    const strapMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.68, metalness: 0.14 });
    [-1, 1].forEach(side => {
      const frontStrap = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.44, 0.036), strapMat), castShadow);
      frontStrap.position.set(side * 0.145 * chestW, 0.31, 0.184);
      frontStrap.rotation.z = side * 0.08;
      torso.add(frontStrap);
      // Reflective mini-stripe on each shoulder strap
      const sRef = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.026, 0.04), reflectMat);
      sRef.position.set(side * 0.145 * chestW, 0.39, 0.186);
      sRef.rotation.z = side * 0.08;
      torso.add(sRef);
      const topArch = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.044, 0.33), strapMat);
      topArch.position.set(side * 0.155 * chestW, 0.545, 0.0);
      torso.add(topArch);
    });
    // Sternum chest buckle
    const sternum = new THREE.Mesh(new THREE.BoxGeometry(0.28 * chestW, 0.024, 0.022), strapMat);
    sternum.position.set(0, 0.30, 0.196);
    torso.add(sternum);
    const clipBtn = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.032, 0.028), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3 }));
    clipBtn.position.set(0, 0.30, 0.20);
    torso.add(clipBtn);
  } else if (isCoder) {
    // Dark slate hoodie: zipper seam, draped hood, drawstrings, cyan terminal badge & ID lanyard!
    const hoodieMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.86, envMapIntensity: 0.26 });
    const cyanMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      roughness: 0.30,
      metalness: 0.28,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.32,
      envMapIntensity: 0.9
    });
    // Draped hood ring + soft folded back hood resting behind shoulders
    const hoodRing = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.038, 10, 20), hoodieMat);
    hoodRing.rotation.x = Math.PI / 2;
    hoodRing.position.set(0, 0.545, -0.015);
    torso.add(hoodRing);
    const hoodFold = setShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.13, 6, 12), hoodieMat), castShadow);
    hoodFold.rotation.z = Math.PI / 2;
    hoodFold.scale.set(0.88, 1.0, 0.72);
    hoodFold.position.set(0, 0.505, -0.155);
    torso.add(hoodFold);

    // Metallic center zipper seam + pull tab
    const zip = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.52, 0.02), chromeMat);
    zip.position.set(0, 0.27, 0.188);
    torso.add(zip);
    const pull = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.032, 0.012), chromeMat);
    pull.position.set(0, 0.45, 0.201);
    torso.add(pull);

    // Hoodie drawstrings with metal aglets
    [-1, 1].forEach(side => {
      const len = side < 0 ? 0.16 : 0.135;
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, len, 6), whiteMat);
      str.position.set(side * 0.044, 0.50 - len * 0.5, 0.194);
      str.rotation.z = side * 0.04;
      torso.add(str);
      const aglet = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.016, 6), chromeMat);
      aglet.position.set(side * 0.047, 0.50 - len, 0.195);
      torso.add(aglet);
    });

    // Bright cyan laptop/terminal chest badge on left chest (-X)
    const termBadge = new THREE.Mesh(
      new THREE.BoxGeometry(0.088, 0.088, 0.014),
      new THREE.MeshStandardMaterial({
        map: createTerminalBadgeTexture(),
        roughness: 0.26,
        metalness: 0.20,
        emissive: 0x06b6d4,
        emissiveMap: createTerminalBadgeTexture(),
        emissiveIntensity: 0.42
      })
    );
    termBadge.position.set(-0.118, 0.375, 0.188);
    torso.add(termBadge);

    // ID lanyard strap around neck + swivel clip + hanging ID badge card
    [-1, 1].forEach(side => {
      const lStrap = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.30, 0.012), cyanMat);
      lStrap.position.set(side * 0.056, 0.415, 0.188);
      lStrap.rotation.z = side * -0.34;
      torso.add(lStrap);
    });
    const lClip = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.026, 0.016), chromeMat);
    lClip.position.set(0, 0.265, 0.198);
    torso.add(lClip);
    const idCard = new THREE.Mesh(
      new THREE.BoxGeometry(0.068, 0.094, 0.010),
      new THREE.MeshStandardMaterial({
        map: createIdCardTexture('#06b6d4'),
        roughness: 0.28,
        metalness: 0.08,
        envMapIntensity: 0.72
      })
    );
    idCard.position.set(0, 0.208, 0.200);
    torso.add(idCard);
  } else if (isUncle) {
    // Tucked striped polo collar wings + placket + pocket pen + whistle cord!
    const poloCol = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.56, metalness: 0.06 });
    const collarBand = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.026, 8, 18), poloCol);
    collarBand.rotation.x = Math.PI / 2;
    collarBand.position.set(0, 0.550, 0.008);
    torso.add(collarBand);
    [-1, 1].forEach(side => {
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.022, 0.062), poloCol);
      flap.position.set(side * 0.058, 0.532, 0.115);
      flap.rotation.y = side * -0.45;
      flap.rotation.x = 0.35;
      flap.rotation.z = side * -0.22;
      torso.add(flap);
    });
    // Button placket
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.18, 0.026), whiteMat);
    placket.position.set(0, 0.44, 0.188);
    torso.add(placket);
    for (let i = 0; i < 3; i++) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 6), goldMat);
      btn.position.set(0, 0.49 - i * 0.052, 0.202);
      torso.add(btn);
    }
    // Left-chest shirt pocket + peeking chrome ballpoint pen!
    const uPocket = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.088, 0.016), poloCol);
    uPocket.position.set(-0.118, 0.365, 0.190);
    torso.add(uPocket);
    const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.006, 0.065, 8), chromeMat);
    pen.position.set(-0.095, 0.415, 0.198);
    pen.rotation.z = -0.08;
    torso.add(pen);

    // Small whistle cord looping from neck + shiny chrome pea-whistle!
    const cordMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });
    [-1, 1].forEach(side => {
      const wStr = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.25, 6), cordMat);
      wStr.position.set(side * 0.048, 0.425, 0.192);
      wStr.rotation.z = side * -0.34;
      torso.add(wStr);
    });
    const whistleBody = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.032, 12), chromeMat);
    whistleBody.rotation.z = Math.PI / 2;
    whistleBody.position.set(0, 0.295, 0.206);
    torso.add(whistleBody);
    const whistleMouth = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.014, 0.022), chromeMat);
    whistleMouth.position.set(0.022, 0.305, 0.206);
    torso.add(whistleMouth);
  } else {
    // Athletic collared tee (`jersey` or `ump`)
    const collarMat = isUmp ? darkTrimMat : secondaryMat;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.028, 10, 20), collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.548, 0.008);
    torso.add(collar);
    // Crisp shoulder seam piping for athletic silhouette contrast
    if (!isUmp) {
      [-1, 1].forEach(side => {
        const pipe = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.016, 0.026), accentMat);
        pipe.position.set(side * 0.195 * chestW, 0.545, 0.008);
        pipe.rotation.z = side * -0.18;
        torso.add(pipe);
      });
    }
    // Athletic V-neck placket / button tab
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.16, 0.024), isUmp ? darkTrimMat : accentMat);
    tab.position.set(0, 0.45, 0.184);
    torso.add(tab);
    if (isUmp) {
      // Official chest pocket + navy piping + whistle lanyard
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 0.018), darkTrimMat);
      pocket.position.set(-0.11, 0.36, 0.178);
      torso.add(pocket);
      const cord = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.006, 6, 16, Math.PI), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 }));
      cord.position.set(0, 0.44, 0.188);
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

  // Facial hair variations so all 16 captains feel unmistakably distinct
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
  if (['mustache', 'salt_must', 'grand_must', 'friendly_must', 'uncle_must', 'full_beard', 'boss_beard', 'white_beard', 'box_beard'].includes(fType)) {
    const isFriendly = fType === 'friendly_must';
    const isUncleM = fType === 'uncle_must';
    const mWidth = fType === 'grand_must' ? 0.056 : (isFriendly || isUncleM ? 0.046 : 0.036);
    const mRad = fType === 'grand_must' ? 0.015 : (isFriendly ? 0.014 : 0.011);
    const mTilt = fType === 'grand_must' ? 0.25 : (isFriendly ? -0.10 : (isUncleM ? 0.08 : 0.12));
    [-1, 1].forEach(side => {
      const stache = new THREE.Mesh(new THREE.CapsuleGeometry(mRad, mWidth, 4, 8), facialMat);
      stache.rotation.z = Math.PI / 2 + side * mTilt;
      stache.position.set(side * (fType === 'grand_must' ? 0.042 : (isFriendly || isUncleM ? 0.032 : 0.026)), -0.046, 0.146);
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
  } else if (isRider) {
    // Sporty open-face scooter visor helmet (ALWAYS ON — even when fielding!)
    const scShellMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.14,
      metalness: 0.44,
      envMapIntensity: 1.75
    });
    const scStripeMat = new THREE.MeshStandardMaterial({
      color: 0xa3e635,
      roughness: 0.18,
      metalness: 0.32,
      envMapIntensity: 1.35
    });
    const shell = setShadow(new THREE.Mesh(new THREE.SphereGeometry(0.194, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), scShellMat), castShadow);
    shell.scale.set(0.97, 1.05, 1.06);
    shell.position.set(0, 0.018, -0.015);
    head.add(shell);

    // Lower cheek wrap panels for authentic open-face scooter silhouette
    [-1, 1].forEach(side => {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.115, 0.135), scShellMat);
      cheek.position.set(side * 0.162, -0.048, -0.012);
      cheek.rotation.z = side * -0.14;
      head.add(cheek);
      // Circular visor pivot hinge bolt
      const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.016, 12), darkTrimMat);
      hinge.rotation.z = Math.PI / 2;
      hinge.position.set(side * 0.184, 0.028, 0.028);
      head.add(hinge);
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.022, 10), chromeMat);
      bolt.rotation.z = Math.PI / 2;
      bolt.position.set(side * 0.186, 0.028, 0.028);
      head.add(bolt);
    });

    // Neon-lime racing crown stripe + glossy black rubber edge gasket
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.196, 0.016, 8, 22, Math.PI * 0.88), scStripeMat);
    stripe.rotation.y = Math.PI / 2;
    stripe.rotation.z = Math.PI * 0.06;
    stripe.position.set(0, 0.018, -0.015);
    head.add(stripe);
    const gasket = new THREE.Mesh(new THREE.TorusGeometry(0.188, 0.010, 6, 24), darkTrimMat);
    gasket.rotation.x = Math.PI / 2 + 0.14;
    gasket.scale.set(0.96, 1.04, 1);
    gasket.position.set(0, -0.012, -0.012);
    head.add(gasket);

    // Curved tinted polycarbonate scooter flip-visor catching floodlight sheen!
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.05,
      metalness: 0.86,
      transparent: true,
      opacity: 0.36,
      envMapIntensity: 2.15,
      side: THREE.DoubleSide
    });
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.184, 0.178, 0.118, 24, 1, true, -1.08, 2.16), visorMat);
    visor.position.set(0, 0.022, 0.008);
    visor.rotation.x = -0.10;
    head.add(visor);
    // Subtle dark visor top trim brow
    const visorLip = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.007, 6, 22, Math.PI * 0.68), darkTrimMat);
    visorLip.rotation.x = Math.PI / 2 - 0.10;
    visorLip.rotation.z = Math.PI * 0.16;
    visorLip.position.set(0, 0.078, 0.005);
    head.add(visorLip);

    // Chin strap beneath jaw
    const cStrap = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.008, 6, 18, Math.PI), darkTrimMat);
    cStrap.position.set(0, -0.058, 0.024);
    cStrap.rotation.z = Math.PI;
    cStrap.rotation.x = 0.25;
    head.add(cStrap);
  } else if (hasHelmet && isJersey) {
    // Glossy metallic-grilled cricket helmet catching floodlight & sky PMREM reflections!
    const shellMat = new THREE.MeshStandardMaterial({
      color: secondary,
      roughness: 0.15,
      metalness: 0.52,
      envMapIntensity: 1.72
    });
    const shell = setShadow(new THREE.Mesh(new THREE.SphereGeometry(0.192, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.65), shellMat), castShadow);
    shell.scale.set(0.95, 1.05, 1.02);
    shell.position.set(0, 0.015, -0.01);
    head.add(shell);

    // Center accent racing crest stripe along helmet crown
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.194, 0.014, 8, 22, Math.PI * 0.80), accentMat);
    stripe.rotation.y = Math.PI / 2;
    stripe.rotation.z = Math.PI * 0.10;
    stripe.position.set(0, 0.015, -0.01);
    head.add(stripe);

    // Contoured glossy peak visor + rubber edge rim
    const visor = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.172, 0.022, 18, 1, false, -0.95, 1.9), accentMat), castShadow);
    visor.position.set(0, 0.055, 0.13);
    visor.rotation.x = 0.22;
    head.add(visor);
    const rimTrim = new THREE.Mesh(new THREE.TorusGeometry(0.186, 0.008, 6, 22), darkTrimMat);
    rimTrim.rotation.x = Math.PI / 2 + 0.12;
    rimTrim.scale.set(0.95, 1.02, 1);
    rimTrim.position.set(0, -0.005, -0.01);
    head.add(rimTrim);

    // Metallic titanium-style protective face grille!
    for (let row = 0; row < 3; row++) {
      const bar = new THREE.Mesh(new THREE.TorusGeometry(0.165 - row * 0.008, 0.0068, 6, 18, Math.PI * 0.85), chromeMat);
      bar.rotation.x = Math.PI / 2;
      bar.rotation.z = Math.PI * 0.075;
      bar.position.set(0, -0.018 - row * 0.044, 0.036);
      head.add(bar);
    }
    [-0.08, 0, 0.08].forEach(bx => {
      const vBar = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0062, 0.135, 6), chromeMat);
      vBar.position.set(bx, -0.058, 0.184 - Math.abs(bx) * 0.35);
      vBar.rotation.x = 0.24;
      head.add(vBar);
    });
  } else {
    // Distinct sculpted hair per archetype
    const baseHair = setShadow(
      new THREE.Mesh(new THREE.SphereGeometry(0.174, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), hairMat),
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
    } else if (profile.hairStyle === 'silver_t') {
      // Uncle's distinguished silver-grey temple streaks + neat back hair
      const silverMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.65, metalness: 0.15, envMapIntensity: 0.55 });
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.12, 0.095), hairMat);
      back.position.set(0, -0.005, -0.116);
      head.add(back);
      [-1, 1].forEach(side => {
        const temple = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.072, 0.092), silverMat);
        temple.position.set(side * 0.146, 0.048, -0.005);
        temple.rotation.z = side * 0.10;
        head.add(temple);
        const sBurn = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.055, 0.042), silverMat);
        sBurn.position.set(side * 0.144, 0.0, 0.045);
        head.add(sBurn);
      });
    }

    // Chaiwala's folded maroon forehead bandana + trailing rear knot tails!
    if (isChai) {
      const bandMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.72, metalness: 0.04 });
      const bGoldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, metalness: 0.25 });
      const bandana = new THREE.Mesh(new THREE.TorusGeometry(0.160, 0.026, 8, 22), bandMat);
      bandana.rotation.x = Math.PI / 2;
      bandana.position.set(0, 0.094, 0.002);
      bandana.scale.set(0.95, 1.03, 1.0);
      head.add(bandana);
      const bStripe = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.006, 6, 22), bGoldMat);
      bStripe.rotation.x = Math.PI / 2;
      bStripe.position.set(0, 0.094, 0.002);
      bStripe.scale.set(0.95, 1.03, 1.0);
      head.add(bStripe);
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), bandMat);
      knot.position.set(0, 0.088, -0.172);
      head.add(knot);
      [-1, 1].forEach(side => {
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.115, 0.012), bandMat);
        tail.position.set(side * 0.026, 0.032, -0.184);
        tail.rotation.z = side * 0.28;
        tail.rotation.x = 0.25;
        head.add(tail);
      });
    }

    // Sporty headband / cap for non-helmeted jersey captains
    if (isJersey && (data.id === 'chase' || data.id === 'hitman')) {
      const hb = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.018, 8, 20), accentMat);
      hb.rotation.x = Math.PI / 2;
      hb.position.set(0, 0.088, 0.002);
      hb.scale.set(0.95, 1.02, 1);
      head.add(hb);
    } else if (isJersey) {
      // Crisp forward sporty cap for non-helmeted bowlers/fielders
      const capMat = new THREE.MeshStandardMaterial({ color: secondary, roughness: 0.56, envMapIntensity: 0.48 });
      const capDome = setShadow(new THREE.Mesh(new THREE.SphereGeometry(0.181, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), capMat), castShadow);
      capDome.scale.set(0.93, 0.96, 1.0);
      capDome.position.set(0, 0.055, -0.008);
      head.add(capDome);
      const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.155, 0.016, 14, 1, false, -0.85, 1.7), accentMat);
      capBrim.position.set(0, 0.072, 0.125);
      capBrim.rotation.x = 0.08;
      head.add(capBrim);
    }
  }

  // Sunglasses / Metallic Reflective Aviators / Coder Rectangular / Uncle Reading Glasses
  if (profile.shades !== 'none') {
    const isRectGl = profile.shades === 'rect_gl';
    const isGoldRead = profile.shades === 'gold_read';
    const isGlasses = isRectGl || isGoldRead;
    const isGoldAv = profile.shades === 'gold_av';
    const isAviator = profile.shades === 'aviator' || isGoldAv;
    const isRimless = profile.shades === 'rimless';

    const lensMat = new THREE.MeshStandardMaterial({
      color: isGlasses ? 0xbae6fd : (isGoldAv ? 0x3f2305 : (isRimless ? 0x1e293b : 0x050814)),
      roughness: 0.05,
      metalness: isGlasses ? 0.85 : 0.96,
      transparent: isRimless || isGlasses,
      opacity: isGlasses ? 0.22 : (isRimless ? 0.52 : 1.0),
      envMapIntensity: 2.1
    });
    const frameMat = isGoldAv || isRimless || isGoldRead ? goldMat : (isRectGl ? darkTrimMat : chromeMat);
    const lensY = isGoldRead ? 0.014 : 0.022;

    [-1, 1].forEach(side => {
      if (isGlasses) {
        // Open rectangular / gold-rimmed wireframe around translucent lens (eyes stay clear!)
        const gw = isRectGl ? 0.068 : 0.060;
        const gh = isRectGl ? 0.042 : 0.036;
        const t = isRectGl ? 0.009 : 0.0055;
        const lens = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), lensMat);
        lens.position.set(side * 0.058, lensY, 0.165);
        head.add(lens);
        // 4 frame bars
        const topBar = new THREE.Mesh(new THREE.BoxGeometry(gw + t, t, 0.010), frameMat);
        topBar.position.set(side * 0.058, lensY + gh * 0.5, 0.167);
        head.add(topBar);
        const botBar = new THREE.Mesh(new THREE.BoxGeometry(gw + t, t, 0.010), frameMat);
        botBar.position.set(side * 0.058, lensY - gh * 0.5, 0.167);
        head.add(botBar);
        const outBar = new THREE.Mesh(new THREE.BoxGeometry(t, gh + t, 0.010), frameMat);
        outBar.position.set(side * (0.058 + gw * 0.5), lensY, 0.167);
        head.add(outBar);
        const inBar = new THREE.Mesh(new THREE.BoxGeometry(t, gh + t, 0.010), frameMat);
        inBar.position.set(side * (0.058 - gw * 0.5), lensY, 0.167);
        head.add(inBar);
      } else {
        const lens = new THREE.Mesh(
          isAviator ? new THREE.CircleGeometry(0.042, 14) : new THREE.BoxGeometry(0.068, 0.042, 0.016),
          lensMat
        );
        lens.scale.set(isAviator ? 1.15 : 1, isAviator ? 0.92 : 1, 1);
        lens.position.set(side * 0.058, lensY, 0.164);
        head.add(lens);
        if (isAviator || isRimless) {
          const rim = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.0052, 6, 16), frameMat);
          rim.scale.set(1.15, 0.92, 1);
          rim.position.set(side * 0.058, lensY, 0.164);
          head.add(rim);
        }
      }
      // Temple arms reaching back to ears
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.009, 0.175), frameMat);
      arm.position.set(side * 0.132, lensY + 0.006, 0.08);
      head.add(arm);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.007, 0.011), frameMat);
    bridge.position.set(0, lensY + 0.009, 0.167);
    head.add(bridge);
    if (isAviator) {
      // Classic aviator upper brow bar
      const browBar = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.006, 0.008), frameMat);
      browBar.position.set(0, lensY + 0.034, 0.167);
      head.add(browBar);
    }
  }

  // ---------- Arms (articulated shoulder -> elbow -> hand + gloves + index finger) ----------
  let extendedIndexFinger = null;
  function makeArm(sideSign) {
    const sh = new THREE.Group();
    sh.position.set(sideSign * (0.295 * chestW), 0.495, 0);
    torso.add(sh);

    // Sculpted deltoid shoulder cap & style-matched sleeve fabric
    const sleeveMat = isFilmy ? darkTrimMat
      : (isNeta ? new THREE.MeshStandardMaterial({ color: primary, roughness: 0.70 })
      : (isChai ? whiteMat
      : (isRider ? new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.38, metalness: 0.14, envMapIntensity: 0.70 })
      : (isCoder ? new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, envMapIntensity: 0.25 })
      : torsoMat))));
    const deltoid = setShadow(new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), sleeveMat), castShadow);
    sh.add(deltoid);

    const upper = setShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.19, 6, 10), sleeveMat), castShadow);
    upper.position.y = -0.145;
    sh.add(upper);

    // Sleeve cuff ring
    const cuffMat = isUmp ? darkTrimMat
      : (isChai ? new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.72 })
      : (isRider ? new THREE.MeshStandardMaterial({ color: 0xa3e635, roughness: 0.34, metalness: 0.20, envMapIntensity: 0.75 })
      : (isCoder ? new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.80 })
      : (isUncle ? new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.56 })
      : accentMat))));
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.068, 0.038, 12), cuffMat);
    cuff.position.y = -0.22;
    sh.add(cuff);

    const elbow = new THREE.Group();
    elbow.position.y = -0.285;
    sh.add(elbow);

    const fullSleeve = isNeta || isFilmy || isRider || isCoder;
    const foreMat = fullSleeve ? sleeveMat : skinMat;
    const fore = setShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.185, 6, 10), foreMat), castShadow);
    fore.position.y = -0.135;
    elbow.add(fore);

    if (isRider) {
      // Reflective wrist band on delivery windbreaker
      const wRef = new THREE.Mesh(new THREE.CylinderGeometry(0.060, 0.058, 0.026, 12), chromeMat);
      wRef.position.y = -0.22;
      elbow.add(wRef);
    } else if (isCoder) {
      // Ribbed dark hoodie cuff with bright cyan trim ring
      const hCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.059, 0.056, 0.036, 12), darkTrimMat);
      hCuff.position.y = -0.22;
      elbow.add(hCuff);
    }

    // Subtle character wrist accessories (silver bracelet / watch / captain armband)
    if (sideSign > 0 && profile.accessory === 'bracelet') {
      const bangle = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.011, 6, 14), chromeMat);
      bangle.rotation.x = Math.PI / 2;
      bangle.position.y = -0.21;
      elbow.add(bangle);
      const stone = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.18, metalness: 0.45 }));
      stone.position.set(0.056, -0.21, 0.02);
      elbow.add(stone);
    } else if (sideSign < 0 && (profile.accessory === 'watch' || profile.accessory === 'sportband' || isCoder || isUncle)) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.056, 0.032, 12), isUncle ? goldMat : darkTrimMat);
      band.position.y = -0.22;
      elbow.add(band);
      const faceMat = isCoder
        ? new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.4, roughness: 0.18 })
        : (isUncle ? goldMat : (profile.accessory === 'watch' ? chromeMat : accentMat));
      const face = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.014, 10), faceMat);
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

  // ---------- Blazing Dual-Brightness Crescent Bat-Slash Ribbon (Additive HDR Bloom!) ----------
  const slashTex = createSlashTexture();
  const slashMat = new THREE.MeshBasicMaterial({
    map: slashTex,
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

  // Inner ultra-bright hot core ribbon (ignites during finisher_bat / finisher_bowl!)
  const slashCoreMat = new THREE.MeshBasicMaterial({
    map: slashTex,
    color: new THREE.Color(4.0, 2.95, 1.5),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false
  });
  const slashCoreMesh = new THREE.Mesh(SHARED_SLASH_GEO, slashCoreMat);
  slashCoreMesh.position.set(0, 1.02, 0.50);
  slashCoreMesh.visible = false;
  root.add(slashCoreMesh);

  // ---------- Optional Compact Name Tag Sprite ----------
  let tagSprite = null;
  if (opts.label) {
    tagSprite = createNameTagSprite(opts.label, isUmp ? '#e2e8f0' : primary);
    tagSprite.position.set(0, 2.08, 0);
    root.add(tagSprite);
  }

  // Tag ONLY non-shared per-rig geometries, materials & textures for leak-free disposal
  markRigDisposables(root);
  const extraMats = [
    skinMat, hairMat, facialMat, darkTrimMat, goldMat, chromeMat, whiteMat,
    accentMat, secondaryMat, pantMat, padMat, torsoMat, yokeMat, beltMat,
    gripMat, willowMat, slashMat, slashCoreMat
  ];
  for (const m of extraMats) {
    if (!m) continue;
    if (!m.userData) m.userData = {};
    if (!m.userData.shared) m.userData.disposable = true;
  }

  const rig = {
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
    slashCoreMesh,
    slashCoreMat,
    tagSprite,
    _extraMats: extraMats,
    poseState: {
      inited: false,
      beatOffset: (hashId(data.id) % 100) / 100 * 0.65,
      indexFinger: extendedIndexFinger
    }
  };
  rig.dispose = () => disposeRig(rig);
  return rig;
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
  s.slashCoreOp = 0;
  s.slashPos = [0, 1.02, 0.50];
  s.slashRot = [0, 0, 0];
  s.slashScale = 1;
  s.slashCoreScale = 1;
  s.slashOuterCol = [2.2, 1.38, 0.48];
  s.slashCoreCol = [4.0, 2.95, 1.5];
  s.beatOffset = s.beatOffset || 0;
  return s;
}

// ---------- Export 2: poseRig ----------
function computeSlashParams(pose, t, opts = {}) {
  let slashOp = 0, slashCoreOp = 0;
  let slashPX = 0, slashPY = 1.02, slashPZ = 0.50;
  let slashRX = 0.18, slashRY = 0, slashRZ = 0, slashScale = 1.0, slashCoreScale = 0.94;
  let slashOutR = 2.2, slashOutG = 1.38, slashOutB = 0.48;
  let slashCorR = 4.0, slashCorG = 2.95, slashCorB = 1.5;

  if (pose === 'swing') {
    const swingAnim = opts.swingAnim ?? 0;
    const p = Math.max(0, Math.min(1, 1 - swingAnim / 0.36));
    const dir = opts.shotDir || 0;
    const loft = !!opts.loft;
    const flare = p > 0.14 && p < 0.92 ? Math.pow(Math.sin(((p - 0.14) / 0.78) * Math.PI), 0.68) : 0;
    slashOp = flare * (loft ? 1.0 : 0.88);
    slashCoreOp = flare * (loft ? 0.75 : 0.55);
    slashRX = loft ? -0.42 : 0.16;
    slashRY = dir * 0.58 - (p - 0.45) * 1.95;
    slashRZ = (dir === -1 ? 0.38 : (dir === 1 ? -0.28 : 0.08)) + (loft ? -0.32 : 0);
    slashScale = loft ? 1.16 : 1.0;
    slashCoreScale = loft ? 1.0 : 0.88;
  } else if (pose === 'finisher_bat') {
    const p = typeof opts.finisherProg === 'number'
      ? Math.max(0, Math.min(1, opts.finisherProg))
      : (opts.swingAnim != null && opts.swingAnim > 0
        ? Math.max(0, Math.min(1, 1 - opts.swingAnim / (opts.swingDur || 0.42)))
        : (t * 1.35) % 1);
    const dir = opts.shotDir || 0;
    const flare = p > 0.18 && p < 0.90 ? Math.pow(Math.sin(((p - 0.18) / 0.72) * Math.PI), 0.56) : 0;
    slashOp = flare * 1.0;
    slashCoreOp = flare * 1.0;
    slashPX = 0; slashPY = 1.18 + Math.sin(Math.min(1, Math.max(0, (p - 0.2) / 0.5)) * Math.PI) * 0.28; slashPZ = 0.48;
    slashRX = -0.36 + (p - 0.5) * 0.42;
    slashRY = dir * 0.55 - (p - 0.48) * 3.15;
    slashRZ = -0.44 + (p - 0.3) * 0.65;
    slashScale = 1.36;
    slashCoreScale = 1.12;
    if (opts.finisherColor != null) {
      const fc = new THREE.Color(opts.finisherColor);
      slashOutR = fc.r * 2.6 + 0.35; slashOutG = fc.g * 2.4 + 0.2; slashOutB = fc.b * 2.6 + 0.15;
      slashCorR = fc.r * 2.0 + 2.1;  slashCorG = fc.g * 2.0 + 1.8; slashCorB = fc.b * 1.8 + 1.3;
    } else {
      slashOutR = 2.95; slashOutG = 1.18; slashOutB = 0.24;
      slashCorR = 4.35; slashCorG = 3.25; slashCorB = 1.65;
    }
  } else if (pose === 'finisher_bowl') {
    const p = typeof opts.finisherProg === 'number'
      ? Math.max(0, Math.min(1, opts.finisherProg))
      : (t * 2.55) % 1;
    const flare = p > 0.28 && p < 0.78 ? Math.pow(Math.sin(((p - 0.28) / 0.50) * Math.PI), 0.62) : 0;
    slashOp = flare * 0.96;
    slashCoreOp = flare * 0.96;
    slashPX = 0.36; slashPY = 1.48; slashPZ = 0.24;
    slashRX = 0.08 - (p - 0.5) * 0.95;
    slashRY = 0.18;
    slashRZ = Math.PI * 0.5;
    slashScale = 1.18;
    slashCoreScale = 0.96;
    if (opts.finisherColor != null) {
      const fc = new THREE.Color(opts.finisherColor);
      slashOutR = fc.r * 2.6 + 0.2; slashOutG = fc.g * 2.6 + 0.25; slashOutB = fc.b * 2.8 + 0.35;
      slashCorR = fc.r * 1.9 + 1.8; slashCorG = fc.g * 2.0 + 2.0;  slashCorB = fc.b * 2.0 + 2.2;
    } else {
      slashOutR = 0.65; slashOutG = 2.25; slashOutB = 3.45;
      slashCorR = 2.40; slashCorG = 3.70; slashCorB = 4.45;
    }
  }

  return {
    slashOp, slashCoreOp, slashPX, slashPY, slashPZ,
    slashRX, slashRY, slashRZ, slashScale, slashCoreScale,
    slashOutR, slashOutG, slashOutB, slashCorR, slashCorG, slashCorB
  };
}

function applySlashRibbons(rig, s, sp, safeDt) {
  const slashLambda = sp.slashOp > s.slashOp ? 42 : 24;
  s.slashOp = dampVal(s.slashOp, sp.slashOp, slashLambda, safeDt);
  const coreLambda = sp.slashCoreOp > s.slashCoreOp ? 46 : 26;
  s.slashCoreOp = dampVal(s.slashCoreOp, sp.slashCoreOp, coreLambda, safeDt);
  if (sp.slashOp > 0.01) {
    s.slashPos[0] = sp.slashPX;
    s.slashPos[1] = sp.slashPY;
    s.slashPos[2] = sp.slashPZ;
    s.slashRot[0] = sp.slashRX;
    s.slashRot[1] = sp.slashRY;
    s.slashRot[2] = sp.slashRZ;
    s.slashScale = sp.slashScale;
    s.slashCoreScale = sp.slashCoreScale;
    s.slashOuterCol[0] = sp.slashOutR; s.slashOuterCol[1] = sp.slashOutG; s.slashOuterCol[2] = sp.slashOutB;
    s.slashCoreCol[0] = sp.slashCorR;  s.slashCoreCol[1] = sp.slashCorG;  s.slashCoreCol[2] = sp.slashCorB;
  }

  if (rig.slashMat && rig.slashMesh) {
    rig.slashMat.opacity = s.slashOp;
    rig.slashMat.color.setRGB(s.slashOuterCol[0], s.slashOuterCol[1], s.slashOuterCol[2]);
    rig.slashMesh.visible = s.slashOp > 0.015;
    if (rig.slashMesh.visible) {
      rig.slashMesh.position.set(s.slashPos[0], s.slashPos[1], s.slashPos[2]);
      rig.slashMesh.rotation.set(s.slashRot[0], s.slashRot[1], s.slashRot[2]);
      rig.slashMesh.scale.setScalar(s.slashScale);
    }
  }
  if (rig.slashCoreMat && rig.slashCoreMesh) {
    rig.slashCoreMat.opacity = s.slashCoreOp;
    rig.slashCoreMat.color.setRGB(s.slashCoreCol[0], s.slashCoreCol[1], s.slashCoreCol[2]);
    rig.slashCoreMesh.visible = s.slashCoreOp > 0.015;
    if (rig.slashCoreMesh.visible) {
      rig.slashCoreMesh.position.set(s.slashPos[0], s.slashPos[1], s.slashPos[2]);
      rig.slashCoreMesh.rotation.set(s.slashRot[0], s.slashRot[1], s.slashRot[2]);
      rig.slashCoreMesh.scale.setScalar(s.slashCoreScale);
    }
  }
}

const ONE_SHOT_GLB_CLIPS = new Set(['swing', 'bowl_release', 'dive_catch', 'throw', 'finisher_bat', 'finisher_bowl']);
const SNAPPY_GLB_CLIPS = new Set(['swing', 'bowl_release', 'dive_catch', 'throw', 'finisher_bat', 'finisher_bowl']);
const ONE_SHOT_CLB_SAFE = key => ONE_SHOT_GLB_CLIPS.has(key);

export function poseRig(rig, pose, t, dt = 0.016, opts = {}) {
  if (!rig) return;
  const s = ensurePoseState(rig);
  const safeDt = dt === 0 ? 0 : Math.min(0.05, Math.max(0.001, dt || 0.016));
  const phOff = s.beatOffset * Math.PI * 2;

  // Optional Blender .glb AnimationMixer support (smooth cross-fades, LoopOnce one-shots, speed scaling, HDR slash ribbon!)
  // Run emotes and 'dejected' procedurally on mapped bones so all 18 GLBs perform signature celebrations!
  const isProceduralEmote = (pose === 'dejected' || String(pose || '').startsWith('emote_'));
  if (rig.isCustomGlb && rig.mixer && rig.actions) {
    if (isProceduralEmote && rig._hasMatchedBones) {
      if (s.activeAction) {
        s.activeAction.fadeOut(0.12);
        s.activeAction = null;
      }
      if (safeDt > 0) rig.mixer.update(safeDt);
    } else {
      const rawKey = String(pose || 'idle').toLowerCase();
      const clipKey = (rawKey === 'throw' && !rig.actions.throw && rig.actions.bowl_release) ? 'bowl_release' : rawKey;
      const nextAction = rig.actions[clipKey] || rig.actions.idle || null;
      if (nextAction && s.activeAction !== nextAction) {
        const fadeDur = SNAPPY_GLB_CLIPS.has(rawKey) ? 0.08 : 0.22;
        const isOneShot = ONE_SHOT_CLB_SAFE(rawKey);
        if (typeof nextAction.setLoop === 'function') {
          nextAction.setLoop(isOneShot ? THREE.LoopOnce : THREE.LoopRepeat, isOneShot ? 1 : Infinity);
          nextAction.clampWhenFinished = isOneShot;
        }
        if (s.activeAction) s.activeAction.fadeOut(fadeDur);
        nextAction.reset().fadeIn(fadeDur).play();
        s.activeAction = nextAction;
      }
      const ts = Number.isFinite(opts.timeScale) ? Math.max(0.65, Math.min(1.45, opts.timeScale)) : 1.0;
      rig.mixer.timeScale = ts;
      if (safeDt > 0) rig.mixer.update(safeDt);
      // Let Blender AnimationMixer clips drive matched bones cleanly unless caller forces procedural override
      if ((nextAction || !rig._hasMatchedBones) && opts.driveBones !== true) {
        const slashPose = (pose === 'swing' || pose === 'finisher_bat' || pose === 'finisher_bowl' || (opts.swingAnim != null && opts.swingAnim > 0))
          ? (pose === 'finisher_bat' || pose === 'finisher_bowl' ? pose : 'swing')
          : '';
        applySlashRibbons(rig, s, computeSlashParams(slashPose, t, opts), safeDt);
        s.lastPose = pose;
        return;
      }
    }
  }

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
  let slashOp = 0, slashCoreOp = 0;
  let slashPX = 0, slashPY = 1.02, slashPZ = 0.50;
  let slashRX = 0.18, slashRY = 0, slashRZ = 0, slashScale = 1.0, slashCoreScale = 0.94;
  let slashOutR = 2.2, slashOutG = 1.38, slashOutB = 0.48;
  let slashCorR = 4.0, slashCorG = 2.95, slashCorB = 1.5;
  let showIndex = false;
  let lambda = 11.0;

  // Shortest-arc unwrap when exiting windmill bowl or spinning finisher moves
  const wrapAngle = a => {
    while (a < -Math.PI) a += Math.PI * 2;
    while (a > Math.PI) a -= Math.PI * 2;
    return a;
  };
  if ((s.lastPose === 'bowl_release' || s.lastPose === 'finisher_bowl') && pose !== s.lastPose) {
    s.armRSh[0] = wrapAngle(s.armRSh[0]);
  }
  if (s.lastPose === 'finisher_bat' && pose !== 'finisher_bat') {
    s.hipsRot[1] = wrapAngle(s.hipsRot[1]);
    s.torsoRot[1] = wrapAngle(s.torsoRot[1]);
    s.batRot[1] = wrapAngle(s.batRot[1]);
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

    // Both gloved hands gripping bat handle close together IN FRONT of lead pad / torso centerline
    aRShX = -0.56 + tap * 0.48; aRShY = 0.42; aRShZ = -0.10;
    aRElX = -0.82 - tap * 0.36; aRElZ = -0.16;
    aLShX = -0.66 + tap * 0.36; aLShY = 0.44; aLShZ = -0.20;
    aLElX = -0.72 - tap * 0.30;

    // Bat face angled cleanly down directly in front of the crease / stumps
    batX = 0.46 - tap * 1.0;
    batY = -0.22;
    batZ = 0.08;
    lambda = 12.5;
  } else if (pose === 'swing') {
    const swingAnim = opts.swingAnim ?? 0;
    const p = Math.max(0, Math.min(1, 1 - swingAnim / 0.36));
    const dir = opts.shotDir || 0; // -1 leg, 0 straight, +1 off
    const loft = !!opts.loft;
    lambda = 34.0; // Explosive whip snap during active shot!

    // 3-phase biomechanics: coil (0..0.24) -> hip-leads-shoulder whip (0.24..0.64) -> high follow-through (0.64..1)
    const whip = p < 0.24 ? -Math.sin((p / 0.24) * Math.PI * 0.5) * 0.34
      : Math.min(1.0, (p - 0.24) / 0.40);
    const hipWhip = whip < 0 ? whip : (1 - Math.pow(1 - whip, 2.8));
    const shWhip = whip < 0 ? whip : (1 - Math.pow(1 - Math.max(0, whip - 0.08) / 0.92, 2.2));
    const easedWhip = shWhip;
    const follow = Math.max(0, (p - 0.58) / 0.42);
    const arc = Math.sin(p * Math.PI);

    // Directional footwork step toward leg / straight / off
    hX = dir * 0.20 * Math.min(1, p * 1.5);
    hZ = 0.12 + Math.min(1, p * 1.4) * 0.28;
    hY = 0.85 - arc * 0.045 + (loft ? follow * 0.11 : 0);

    // Authentic kinetic chain: hips fire slightly BEFORE shoulders uncoil!
    hrY = 0.88 - hipWhip * (dir < 0 ? 1.52 : (dir > 0 ? 0.72 : 1.12));
    trY = 0.36 - shWhip * (dir < 0 ? 1.18 : (dir > 0 ? 0.48 : 0.86));
    trX = 0.28 - (loft ? follow * 0.44 : follow * 0.10);
    trZ = -dir * 0.15 * shWhip;
    hdY = -(hrY + trY) * 0.74; // Eyes lock down at ball contact!
    hdX = loft ? -0.25 * follow : -0.09;

    // Firm braced front knee on contact; back heel pivots smoothly
    lLHX = -0.60 - hipWhip * 0.16; lLHZ = -0.10; lLSX = Math.max(0.18, 0.64 - hipWhip * 0.34); lLFX = -0.10;
    lRHX = 0.24 + hipWhip * 0.18;  lRHZ = 0.14;  lRSX = 0.38; lRFX = -0.35;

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
      // Front leg braces rigidly straight on landing for real kinetic lever!
      lLHX = -0.62 + u * 0.12; lLSX = 0.08;
      lRHX = 0.44 - u * 0.22;  lRSX = 0.50;
    } else {
      // Explosive snap follow-through crunch across body!
      const u = (cycle - 0.68) / 0.32;
      hop = 0;
      hrY = 0.32;
      trX = 0.50 - u * 0.18;
      trY = 0.38 - u * 0.08;
      aRShX = 1.18 - u * 0.34; aRShZ = -0.48; aRElX = -0.88;
      aLShX = 0.54; aLShZ = -0.38; aLElX = -0.98;
      lLHX = -0.34; lLSX = 0.32;
      lRHX = 0.28;  lRSX = 0.40;
    }
    hY = 0.90 + hop;
    hdX = -trX * 0.65;
    lambda = 28.0;
  } else if (pose === 'dive_catch') {
    // 3-phase diving lunge: explosive launch -> full horizontal extension reach -> soft landing roll absorb!
    const dp = typeof opts.diveProg === 'number'
      ? Math.max(0, Math.min(1, opts.diveProg))
      : ((t * 1.45) % 1);
    if (dp < 0.25) {
      const u = dp / 0.25;
      hY = 0.72 - u * 0.16;
      hZ = u * 0.20;
      hrX = 0.18 * u;
      trX = 0.62 + u * 0.46;
      hdX = -0.58 - u * 0.34;
      aLShX = -1.65 - u * 0.72; aLShZ = -0.22; aLElX = -0.24;
      aRShX = -1.65 - u * 0.72; aRShZ = 0.22;  aRElX = -0.24;
      lLHX = 0.35 + u * 0.28; lLSX = 0.72 - u * 0.28;
      lRHX = 0.28 + u * 0.22; lRSX = 0.84 - u * 0.18;
    } else if (dp < 0.72) {
      const bob = Math.sin(t * 8.0) * 0.025;
      hY = 0.46 + bob;
      hZ = 0.38;
      hrX = 0.26;
      trX = 1.18;
      trZ = Math.sin(t * 3.0) * 0.08;
      hdX = -1.02;
      aLShX = -2.44; aLShZ = -0.20; aLElX = -0.14;
      aRShX = -2.44; aRShZ = 0.20;  aRElX = -0.14;
      lLHX = 0.66; lLSX = 0.44;
      lRHX = 0.50; lRSX = 0.68;
    } else {
      const u = (dp - 0.72) / 0.28;
      hY = 0.42 + u * 0.08;
      hZ = 0.40;
      hrX = 0.22 * (1 - u * 0.4);
      trX = 1.08 - u * 0.36;
      hdX = -0.78 + u * 0.32;
      aLShX = -2.18 + u * 0.92; aLShZ = -0.32; aLElX = -0.68;
      aRShX = -2.18 + u * 0.92; aRShZ = 0.32;  aRElX = -0.68;
      lLHX = 0.42 - u * 0.36; lLSX = 0.76;
      lRHX = 0.34 - u * 0.28; lRSX = 0.86;
    }
    lambda = 18.0;
  } else if (pose === 'throw') {
    // Athletic cricket fielder crow-hop gather -> arm cock back -> hip-lead whip release -> knee-bent deceleration!
    const p = typeof opts.throwProg === 'number'
      ? Math.max(0, Math.min(1, opts.throwProg))
      : ((t * 2.2) % 1);
    lambda = 30.0;
    if (p < 0.34) {
      const u = p / 0.34;
      hY = 0.86 + Math.sin(u * Math.PI) * 0.11;
      hrY = -0.88 * u;
      trX = -0.16 * u;
      trY = -0.48 * u;
      hdY = 0.68 * u;
      hdX = -0.06;
      aLShX = -1.48 * u; aLShZ = -0.22; aLElX = -0.22;
      aRShX = 0.92 * u;  aRShZ = 0.48;  aRElX = -1.38 * u;
      lLHX = -0.46 * u; lLSX = 0.62 * u;
      lRHX = 0.26 * u;  lRSX = 0.36;
    } else if (p < 0.66) {
      const u = (p - 0.34) / 0.32;
      const hipLead = 1 - Math.pow(1 - u, 2.6);
      const armLead = 1 - Math.pow(1 - Math.max(0, u - 0.08) / 0.92, 2.1);
      hY = 0.89;
      hZ = u * 0.26;
      hrY = -0.88 + hipLead * 1.28;
      trX = -0.16 + armLead * 0.58;
      trY = -0.48 + armLead * 0.96;
      hdY = 0.68 - armLead * 0.68;
      hdX = -0.18 * armLead;
      aRShX = 0.92 - armLead * 3.25;
      aRShZ = 0.48 - armLead * 0.36;
      aRElX = -1.38 + armLead * 1.22;
      aLShX = -1.48 + armLead * 2.0; aLShZ = -0.35; aLElX = -1.18;
      lLHX = -0.60; lLSX = 0.14;
      lRHX = 0.40;  lRSX = 0.52;
    } else {
      const u = (p - 0.66) / 0.34;
      hY = 0.84 + u * 0.05;
      hZ = 0.26;
      hrY = 0.40;
      trX = 0.42 - u * 0.16;
      trY = 0.48 - u * 0.16;
      aRShX = -2.33 + u * 3.0; aRShZ = -0.38; aRElX = -0.84;
      aLShX = 0.52; aLShZ = -0.32; aLElX = -0.94;
      lLHX = -0.52; lLSX = 0.48;
      lRHX = 0.36;  lRSX = 0.54;
    }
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
  } else if (pose === 'emote_arms') {
    // Signature Arms-Open Hero Pose (king / khiladi)
    const breathe = Math.sin(t * 3.8 + phOff) * 0.04;
    hY = 0.94 + breathe * 0.4;
    trX = -0.18;
    trY = Math.sin(t * 1.8 + phOff) * 0.12;
    hdX = -0.18;
    aLShX = -0.15; aLShZ = -1.62 + breathe; aLElX = -0.12;
    aRShX = -0.15; aRShZ = 1.62 - breathe;  aRElX = -0.12;
    lLHX = -0.16; lLHZ = -0.14; lLSX = 0.24; lLFX = -0.08;
    lRHX = 0.12;  lRHZ = 0.14;  lRSX = 0.16; lRFX = -0.10;
    lambda = 14.0;
  } else if (pose === 'emote_heli') {
    // Signature Helicopter Bat Pump (chase / thala)
    const pump = Math.sin(t * 10.2 + phOff);
    const hop = Math.abs(Math.sin(t * 5.1 + phOff)) * 0.12;
    hY = 0.90 + hop;
    trX = -0.08;
    trY = Math.sin(t * 5.0 + phOff) * 0.28;
    hdX = -0.16;
    aRShX = -2.25 + pump * 0.35; aRShZ = 0.42; aRElX = -0.25;
    aLShX = -1.85 - pump * 0.25; aLShZ = -0.35; aLElX = -0.45;
    batX = 0.4; batY = t * 8.5; batZ = 0.2;
    lLHX = -0.28; lLHZ = -0.12; lLSX = 0.42; lLFX = -0.14;
    lRHX = -0.12; lRHZ = 0.14;  lRSX = 0.28; lRFX = -0.12;
    lambda = 18.0;
  } else if (pose === 'emote_flex') {
    // Signature Bracelet Swag Double Flex (bhai / rocky / hitman / boom)
    const pulse = Math.sin(t * 6.4 + phOff) * 0.09;
    hY = 0.92;
    trX = -0.10;
    hdY = Math.sin(t * 2.5 + phOff) * 0.22;
    hdX = -0.06;
    aLShX = -0.35; aLShZ = -1.48; aLElX = -1.58 - pulse;
    aRShX = -0.35; aRShZ = 1.48;  aRElX = -1.58 - pulse;
    lLHX = -0.14; lLHZ = -0.16; lLSX = 0.22; lLFX = -0.08;
    lRHX = -0.14; lRHZ = 0.16;  lRSX = 0.22; lRFX = -0.08;
    lambda = 16.0;
  } else if (pose === 'emote_namaste') {
    // Signature Respectful Namaste Bow (mantri / neta / sarpanch / mla)
    const bow = 0.5 + 0.5 * Math.sin(t * 3.0 + phOff);
    hY = 0.92;
    trX = 0.14 + bow * 0.16;
    hdX = 0.12 + bow * 0.10;
    aLShX = -1.08; aLShY = 0.46; aLShZ = -0.22; aLElX = -1.18;
    aRShX = -1.08; aRShY = -0.46; aRShZ = 0.22; aRElX = -1.18;
    lLHX = -0.06; lLHZ = -0.08; lLSX = 0.10; lLFX = -0.04;
    lRHX = -0.06; lRHZ = 0.08;  lRSX = 0.10; lRFX = -0.04;
    lambda = 12.0;
  } else if (pose === 'emote_chai') {
    // Signature Cutting Chai Toast Salute (chaiwala)
    const lift = Math.sin(t * 5.2 + phOff) * 0.12;
    hY = 0.92;
    trX = -0.04;
    hdY = Math.sin(t * 2.8 + phOff) * 0.18;
    aRShX = -1.58 + lift; aRShY = -0.18; aRShZ = 0.24; aRElX = -0.82;
    aLShX = -0.25; aLShZ = -0.45; aLElX = -0.95;
    lLHX = -0.10; lLHZ = -0.12; lLSX = 0.18; lLFX = -0.08;
    lRHX = -0.10; lRHZ = 0.12;  lRSX = 0.18; lRFX = -0.08;
    lambda = 14.0;
  } else if (pose === 'emote_rev') {
    // Signature Scooter Throttle Rev Pump (rider)
    const rev = Math.sin(t * 14.0 + phOff) * 0.18;
    hY = 0.87 + Math.abs(Math.sin(t * 7.0 + phOff)) * 0.06;
    trX = 0.24;
    hdX = -0.16;
    aRShX = -1.25 + rev; aRShZ = 0.26; aRElX = -0.88 - rev * 0.6;
    aLShX = -1.22; aLShZ = -0.26; aLElX = -0.92;
    lLHX = -0.34; lLHZ = -0.18; lLSX = 0.56; lLFX = -0.22;
    lRHX = -0.34; lRHZ = 0.18;  lRSX = 0.56; lRFX = -0.22;
    lambda = 20.0;
  } else if (pose === 'emote_code') {
    // Signature Air-Keyboard Victory Type (coder)
    const tapL = Math.sin(t * 18.0 + phOff) * 0.14;
    const tapR = Math.cos(t * 18.0 + phOff) * 0.14;
    hY = 0.90 + Math.abs(Math.sin(t * 4.5 + phOff)) * 0.05;
    trX = 0.14;
    hdX = 0.10 + Math.sin(t * 4.0) * 0.08;
    aLShX = -1.12 + tapL; aLShY = 0.28; aLShZ = -0.14; aLElX = -1.08;
    aRShX = -1.12 + tapR; aRShY = -0.28; aRShZ = 0.14; aRElX = -1.08;
    lLHX = -0.16; lLHZ = -0.10; lLSX = 0.26; lLFX = -0.10;
    lRHX = -0.16; lRHZ = 0.10;  lRSX = 0.26; lRFX = -0.10;
    lambda = 22.0;
  } else if (pose === 'emote_whistle') {
    // Signature Secretary Whistle & Finger Wag (uncle)
    const wag = Math.sin(t * 11.5 + phOff) * 0.28;
    hY = 0.92;
    trX = 0.04;
    hdY = Math.sin(t * 5.8 + phOff) * 0.24;
    aRShX = -1.48; aRShY = -0.12 + wag; aRShZ = 0.18; aRElX = -0.76;
    aLShX = -0.18; aLShZ = -0.48; aLElX = -1.12; // hand on hip
    lLHX = -0.08; lLHZ = -0.10; lLSX = 0.16; lLFX = -0.08;
    lRHX = -0.08; lRHZ = 0.10;  lRSX = 0.16; lRFX = -0.08;
    showIndex = true;
    lambda = 16.0;
  } else if (pose === 'dejected') {
    // Hands-on-hips slumped head-shake (losing side of the ball!)
    const shake = Math.sin(t * 4.2 + phOff) * 0.22;
    hY = 0.89;
    trX = 0.26;
    trZ = Math.sin(t * 1.8 + phOff) * 0.04;
    hdX = 0.30;
    hdY = shake;
    aLShX = -0.08; aLShZ = -0.56; aLElX = -1.28;
    aRShX = -0.08; aRShZ = 0.56;  aRElX = -1.28;
    lLHX = -0.10; lLHZ = -0.12; lLSX = 0.20; lLFX = -0.10;
    lRHX = -0.10; lRHZ = 0.12;  lRSX = 0.20; lRFX = -0.10;
    batX = 0.95; batZ = 0.25;
    lambda = 8.5;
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
  } else if (pose === 'finisher_bat') {
    // Dramatic coiled leaping helicopter / sky-rip finisher + dual-brightness HDR slash ribbon!
    const p = typeof opts.finisherProg === 'number'
      ? Math.max(0, Math.min(1, opts.finisherProg))
      : (opts.swingAnim != null && opts.swingAnim > 0
        ? Math.max(0, Math.min(1, 1 - opts.swingAnim / (opts.swingDur || 0.42)))
        : (t * 1.35) % 1);
    const dir = opts.shotDir || 0;
    lambda = 38.0;

    if (p < 0.22) {
      // Deep coiled crouch loading huge potential energy
      const u = p / 0.22;
      const e = Math.sin(u * Math.PI * 0.5);
      hY = 0.86 - e * 0.12;
      hZ = -0.10 * e;
      hrY = 0.95 + e * 0.62;
      trX = 0.28 + e * 0.22;
      trY = 0.32 + e * 0.58;
      trZ = -0.16 * e;
      hdY = -1.15 * e;
      hdX = -0.14;
      lLHX = -0.68; lLHZ = -0.16; lLSX = 1.18; lLFX = -0.44;
      lRHX = -0.58; lRHZ = 0.18;  lRSX = 1.05; lRFX = -0.42;
      aRShX = 0.52 * e - 0.35; aRShY = -0.52; aRShZ = 0.62; aRElX = -1.05;
      aLShX = -0.65; aLShY = 0.58; aLShZ = -0.34; aLElX = -0.78;
      batX = -0.55; batY = -0.65; batZ = -0.42;
    } else if (p < 0.60) {
      // Airborne leaping sky-rip helicopter uncoil!
      const u = (p - 0.22) / 0.38;
      const arc = Math.sin(u * Math.PI);
      const ease = 1 - Math.pow(1 - u, 2.6);
      hX = dir * 0.26 * ease;
      hY = 0.78 + arc * 0.44 + ease * 0.12; // Dramatic airborne leap!
      hZ = -0.10 + ease * 0.52;
      hrY = 1.57 - ease * 2.95; // Full explosive torso whip twist!
      trX = 0.50 - ease * 0.82;
      trY = 0.90 - ease * 2.05;
      trZ = -0.16 + ease * 0.38 - dir * 0.12;
      hdY = -(hrY + trY) * 0.62;
      hdX = -0.18 - ease * 0.24;

      // Tucked spring-jump legs mid-air
      lLHX = -0.82 * arc - 0.35 * (1 - arc); lLHZ = -0.14; lLSX = 1.25 * arc + 0.32; lLFX = -0.12;
      lRHX = 0.36 + 0.24 * arc; lRHZ = 0.18; lRSX = 0.62 * arc + 0.28; lRFX = -0.32;

      // High-velocity helicopter blade whip sweep!
      aRShX = -0.45 - ease * 2.45;
      aRShY = -0.52 + ease * 1.48;
      aRShZ = 0.62 - ease * 0.42;
      aRElX = -0.25 - (1 - arc) * 0.38;

      aLShX = -0.78 - ease * 2.15;
      aLShY = 0.58 - ease * 0.72;
      aLShZ = -0.22;
      aLElX = -0.38;

      batX = 0.35 + arc * 1.65 + ease * 0.55;
      batY = -0.45 + ease * Math.PI * 1.25; // Helicopter wrist whip spin!
      batZ = -0.32 + arc * 0.92;
    } else if (p < 0.82) {
      // Towering skyward follow-through finish + landing absorb
      const u = (p - 0.60) / 0.22;
      hX = dir * 0.26;
      hY = 0.98 - u * 0.08;
      hZ = 0.42;
      hrY = -1.38 - u * 0.22;
      trX = -0.32 + u * 0.10;
      trY = -1.15 - u * 0.16;
      trZ = 0.22 - u * 0.08;
      hdY = 0.92;
      hdX = -0.42;
      lLHX = -0.52; lLHZ = -0.14; lLSX = 0.58; lLFX = -0.06;
      lRHX = 0.30;  lRHZ = 0.16;  lRSX = 0.42; lRFX = -0.34;
      aRShX = -2.85 + u * 0.22; aRShY = 0.92; aRShZ = 0.28; aRElX = -0.55;
      aLShX = -2.75 + u * 0.18; aLShY = -0.18; aLShZ = -0.28; aLElX = -0.48;
      batX = 0.92; batY = Math.PI * 1.25 + u * 0.75; batZ = 0.32;
    } else {
      // Heroic sky-watch hold
      const u = (p - 0.82) / 0.18;
      hX = dir * 0.26 * (1 - u * 0.25);
      hY = 0.90 + u * 0.02;
      hZ = 0.42 - u * 0.14;
      hrY = -1.60 + u * 0.38;
      trX = -0.22 + u * 0.12;
      trY = -1.31 + u * 0.45;
      trZ = 0.14 * (1 - u);
      hdY = 0.72;
      hdX = -0.35;
      lLHX = -0.38; lLHZ = -0.12; lLSX = 0.46; lLFX = -0.08;
      lRHX = 0.22;  lRHZ = 0.14;  lRSX = 0.34; lRFX = -0.26;
      aRShX = -2.63 + u * 0.35; aRShY = 0.72; aRShZ = 0.32; aRElX = -0.62;
      aLShX = -2.57 + u * 0.28; aLShY = -0.14; aLShZ = -0.28; aLElX = -0.52;
      batX = 0.85; batY = Math.PI * 1.25 + 0.75; batZ = 0.24;
    }

    // Dual-brightness blazing finisher slash ribbon!
    const flare = p > 0.18 && p < 0.90 ? Math.pow(Math.sin(((p - 0.18) / 0.72) * Math.PI), 0.56) : 0;
    slashOp = flare * 1.0;
    slashCoreOp = flare * 1.0;
    slashPX = 0; slashPY = 1.18 + Math.sin(Math.min(1, Math.max(0, (p - 0.2) / 0.5)) * Math.PI) * 0.28; slashPZ = 0.48;
    slashRX = -0.36 + (p - 0.5) * 0.42;
    slashRY = dir * 0.55 - (p - 0.48) * 3.15;
    slashRZ = -0.44 + (p - 0.3) * 0.65;
    slashScale = 1.36;
    slashCoreScale = 1.12;
    if (opts.finisherColor != null) {
      const fc = new THREE.Color(opts.finisherColor);
      slashOutR = fc.r * 2.6 + 0.35; slashOutG = fc.g * 2.4 + 0.2; slashOutB = fc.b * 2.6 + 0.15;
      slashCorR = fc.r * 2.0 + 2.1;  slashCorG = fc.g * 2.0 + 1.8; slashCorB = fc.b * 1.8 + 1.3;
    } else {
      slashOutR = 2.95; slashOutG = 1.18; slashOutB = 0.24;
      slashCorR = 4.35; slashCorG = 3.25; slashCorB = 1.65;
    }
  } else if (pose === 'finisher_bowl') {
    // Explosive power jump gather + ultra-high-velocity windmill snap + blazing vertical arc!
    const p = typeof opts.finisherProg === 'number'
      ? Math.max(0, Math.min(1, opts.finisherProg))
      : (t * 2.55) % 1;
    lambda = 38.0;

    if (p < 0.34) {
      // Massive coiled leap gather
      const u = p / 0.34;
      const hop = Math.sin(u * Math.PI * 0.88) * 0.44;
      hY = 0.92 + hop;
      hrY = -1.18 * u;
      trX = -0.28 * u;
      trY = -0.52 * u;
      trZ = 0.18 * u;
      aLShX = -2.65 * u; aLShZ = -0.34; aLElX = -0.18;
      aRShX = 1.15 * u;  aRShZ = 0.38;  aRElX = -0.32;
      lLHX = -1.05 * u; lLSX = 1.24 * u; lLFX = -0.14;
      lRHX = 0.34 * u;  lRSX = 0.48;
      hdX = 0.14 * u;
    } else if (p < 0.66) {
      // High-velocity explosive windmill snap over top!
      const u = (p - 0.34) / 0.32;
      const e = 1 - Math.pow(1 - u, 2.2);
      const hop = Math.max(0, (1 - u) * 0.38);
      hY = 0.90 + hop;
      hZ = u * 0.32;
      hrY = -1.18 + e * 1.56;
      trX = -0.28 + e * 0.84;
      trY = -0.52 + e * 0.96;
      trZ = 0.18 - e * 0.32;
      // Supercharged windmill snap over 12 o'clock (ends at -5.10 ≈ +1.18 mod 2π)
      aRShX = 1.15 - e * 6.25;
      aRShZ = 0.24 - e * 0.32;
      aRElX = -0.06;
      aLShX = -2.65 + e * 3.45; aLShZ = -0.44; aLElX = -1.25;
      lLHX = -0.68 + e * 0.12; lLSX = 0.14;
      lRHX = 0.56 - e * 0.12;  lRSX = 0.54;
      hdX = -trX * 0.65;
    } else {
      // Heroic violent crouch follow-through lunge
      const u = (p - 0.66) / 0.34;
      hY = 0.84 + u * 0.04;
      hZ = 0.32 + u * 0.14;
      hrY = 0.38;
      trX = 0.56 - u * 0.18;
      trY = 0.44 - u * 0.10;
      trZ = -0.14;
      aRShX = 1.18 - u * 0.35; aRShZ = -0.55; aRElX = -0.95;
      aLShX = 0.80 - u * 0.25; aLShZ = -0.42; aLElX = -1.05;
      lLHX = -0.56; lLSX = 0.42;
      lRHX = 0.44 + u * 0.22; lRSX = 0.58;
      hdX = -trX * 0.62;
    }

    // Dual-brightness vertical windmill energy ribbon!
    const flare = p > 0.28 && p < 0.78 ? Math.pow(Math.sin(((p - 0.28) / 0.50) * Math.PI), 0.62) : 0;
    slashOp = flare * 0.96;
    slashCoreOp = flare * 0.96;
    slashPX = 0.36; slashPY = 1.48; slashPZ = 0.24;
    slashRX = 0.08 - (p - 0.5) * 0.95;
    slashRY = 0.18;
    slashRZ = Math.PI * 0.5;
    slashScale = 1.18;
    slashCoreScale = 0.96;
    if (opts.finisherColor != null) {
      const fc = new THREE.Color(opts.finisherColor);
      slashOutR = fc.r * 2.6 + 0.2; slashOutG = fc.g * 2.6 + 0.25; slashOutB = fc.b * 2.8 + 0.35;
      slashCorR = fc.r * 1.9 + 1.8; slashCorG = fc.g * 2.0 + 2.0;  slashCorB = fc.b * 2.0 + 2.2;
    } else {
      slashOutR = 0.65; slashOutG = 2.25; slashOutB = 3.45;
      slashCorR = 2.40; slashCorG = 3.70; slashCorB = 4.45;
    }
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

  // Fast decay / flare for dual-brightness blazing slash ribbons
  const slashLambda = slashOp > s.slashOp ? 42 : 24;
  s.slashOp = dampVal(s.slashOp, slashOp, slashLambda, safeDt);
  const coreLambda = slashCoreOp > s.slashCoreOp ? 46 : 26;
  s.slashCoreOp = dampVal(s.slashCoreOp, slashCoreOp, coreLambda, safeDt);
  if (slashOp > 0.01) {
    s.slashPos[0] = slashPX;
    s.slashPos[1] = slashPY;
    s.slashPos[2] = slashPZ;
    s.slashRot[0] = slashRX;
    s.slashRot[1] = slashRY;
    s.slashRot[2] = slashRZ;
    s.slashScale = slashScale;
    s.slashCoreScale = slashCoreScale;
    s.slashOuterCol[0] = slashOutR; s.slashOuterCol[1] = slashOutG; s.slashOuterCol[2] = slashOutB;
    s.slashCoreCol[0] = slashCorR;  s.slashCoreCol[1] = slashCorG;  s.slashCoreCol[2] = slashCorB;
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

  if (rig.slashMat && rig.slashMesh) {
    rig.slashMat.opacity = s.slashOp;
    rig.slashMat.color.setRGB(s.slashOuterCol[0], s.slashOuterCol[1], s.slashOuterCol[2]);
    rig.slashMesh.visible = s.slashOp > 0.015;
    if (rig.slashMesh.visible) {
      rig.slashMesh.position.set(s.slashPos[0], s.slashPos[1], s.slashPos[2]);
      rig.slashMesh.rotation.set(s.slashRot[0], s.slashRot[1], s.slashRot[2]);
      rig.slashMesh.scale.setScalar(s.slashScale);
    }
  }
  if (rig.slashCoreMat && rig.slashCoreMesh) {
    rig.slashCoreMat.opacity = s.slashCoreOp;
    rig.slashCoreMat.color.setRGB(s.slashCoreCol[0], s.slashCoreCol[1], s.slashCoreCol[2]);
    rig.slashCoreMesh.visible = s.slashCoreOp > 0.015;
    if (rig.slashCoreMesh.visible) {
      rig.slashCoreMesh.position.set(s.slashPos[0], s.slashPos[1], s.slashPos[2]);
      rig.slashCoreMesh.rotation.set(s.slashRot[0], s.slashRot[1], s.slashRot[2]);
      rig.slashCoreMesh.scale.setScalar(s.slashCoreScale);
    }
  }

  if (s.indexFinger) {
    s.indexFinger.visible = showIndex;
  }
}

// ---------- Export 3: disposeRig (Memory-Leak-Free Per-Rig Cleanup) ----------
export function disposeRig(rig) {
  if (!rig || rig._disposed) return;
  rig._disposed = true;

  if (rig.mixer) {
    try {
      rig.mixer.stopAllAction();
      if (rig.root && typeof rig.mixer.uncacheRoot === 'function') {
        rig.mixer.uncacheRoot(rig.root);
      }
    } catch (_) {}
    rig.mixer = null;
  }
  rig.actions = null;
  if (rig.poseState) rig.poseState.activeAction = null;

  const geos = new Set();
  const mats = new Set();
  const texs = new Set();

  const collect = obj => {
    if (!obj) return;
    const g = obj.geometry;
    if (g && !obj.isSprite && !SHARED_GEOS.has(g) && g.userData?.disposable === true && !g.userData?.shared) {
      geos.add(g);
    }
    if (obj.material) {
      const list = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of list) {
        if (!m || m.userData?.shared || m.userData?.disposable !== true) continue;
        mats.add(m);
        for (const slot of TEX_SLOTS) {
          const t = m[slot];
          if (t && t.isTexture && !t.userData?.shared && t.userData?.disposable === true) {
            texs.add(t);
          }
        }
      }
    }
  };

  if (rig.root && typeof rig.root.traverse === 'function') {
    rig.root.traverse(collect);
  }
  if (rig.tagSprite) collect(rig.tagSprite);
  if (rig.slashMesh) collect(rig.slashMesh);
  if (rig.slashCoreMesh) collect(rig.slashCoreMesh);
  if (Array.isArray(rig._extraMats)) {
    for (const m of rig._extraMats) {
      if (!m || m.userData?.shared || m.userData?.disposable !== true) continue;
      mats.add(m);
      for (const slot of TEX_SLOTS) {
        const t = m[slot];
        if (t && t.isTexture && !t.userData?.shared && t.userData?.disposable === true) {
          texs.add(t);
        }
      }
    }
    rig._extraMats = null;
  }

  for (const t of texs) {
    try { t.dispose?.(); } catch (_) {}
  }
  for (const m of mats) {
    try { m.dispose?.(); } catch (_) {}
  }
  for (const g of geos) {
    try { g.dispose?.(); } catch (_) {}
  }
}

// ---------- Export 4: tryLoadCustomGlbRig (Optional Blender .glb Hook; ZERO 404s by Default!) ----------
function findRigNode(scene, candidates) {
  let found = null;
  const lower = candidates.map(c => c.toLowerCase());
  scene.traverse(obj => {
    if (found || !obj.name) return;
    const n = obj.name.toLowerCase();
    for (const key of lower) {
      if (n === key || n.endsWith(`:${key}`) || n.endsWith(`_${key}`)) {
        found = obj;
        break;
      }
    }
  });
  return found;
}

export async function tryLoadCustomGlbRig(charId, opts = {}) {
  // Strictly disabled unless explicitly opted in (prevents failing 404 fetches!)
  if (!opts || opts.enabled !== true) return null;

  const safeId = String(charId || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
  if (!safeId) return null;

  const url = (typeof opts.url === 'string' && opts.url.trim())
    ? opts.url.trim()
    : `/gali-cricket/models/${safeId}.glb`;

  try {
    const res = await fetch(url, opts.signal ? { signal: opts.signal } : undefined);
    if (!res.ok) return null;
    const buffer = await res.arrayBuffer();
    if (!buffer || buffer.byteLength === 0) return null;

    const { GLTFLoader } = await import(
      'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js'
    );
    const loader = new GLTFLoader();
    const basePath = url.slice(0, url.lastIndexOf('/') + 1);
    const gltf = await loader.parseAsync(buffer, basePath);
    if (!gltf || !gltf.scene) return null;

    const root = new THREE.Group();
    root.userData.charId = safeId;
    root.userData.isCustomGlb = true;

    const model = gltf.scene;
    const scale = typeof opts.scale === 'number' && opts.scale > 0 ? opts.scale : 1;
    if (scale !== 1) model.scale.setScalar(scale);

    const castShadow = opts.shadow !== false;
    const hideBat = opts.hasBat === false;
    const tintColor = opts.tintHex ? new THREE.Color(opts.tintHex) : null;
    let glbBatMesh = null;
    model.traverse(obj => {
      if (obj.isMesh) {
        obj.castShadow = castShadow;
        obj.receiveShadow = true;
        const n = (obj.name || '').toLowerCase();
        if (n === 'cricketbat' || n.endsWith('_bathandle') || n.endsWith('_batknob')) {
          obj.visible = !hideBat;
          if (n === 'cricketbat') glbBatMesh = obj;
        } else if (tintColor && obj.material && /(jersey|shirt|torso|sleeve|chest|collar)/i.test(n)) {
          const cloneMat = obj.material.clone();
          if (cloneMat.color) cloneMat.color.lerp(tintColor, 0.32);
          obj.material = cloneMat;
        }
      }
    });
    root.add(model);

    // Optional bone auto-mapping (falls back cleanly to dummy Groups so poseRig never throws)
    const hipsNode = findRigNode(model, ['Hips', 'Pelvis', 'Root']);
    const torsoNode = findRigNode(model, ['Spine', 'Spine1', 'Torso', 'Chest']);
    const neckNode = findRigNode(model, ['Neck']);
    const headNode = findRigNode(model, ['Head']);
    const lArmNode = findRigNode(model, ['LeftArm', 'UpperArmL', 'ArmL']);
    const lForeNode = findRigNode(model, ['LeftForeArm', 'LowerArmL', 'ForeArmL']);
    const lHandNode = findRigNode(model, ['LeftHand', 'HandL']);
    const rArmNode = findRigNode(model, ['RightArm', 'UpperArmR', 'ArmR']);
    const rForeNode = findRigNode(model, ['RightForeArm', 'LowerArmR', 'ForeArmR']);
    const rHandNode = findRigNode(model, ['RightHand', 'HandR']);
    const lLegNode = findRigNode(model, ['LeftUpLeg', 'ThighL', 'LegL']);
    const lShinNode = findRigNode(model, ['LeftLeg', 'ShinL', 'CalfL']);
    const lFootNode = findRigNode(model, ['LeftFoot', 'FootL']);
    const rLegNode = findRigNode(model, ['RightUpLeg', 'ThighR', 'LegR']);
    const rShinNode = findRigNode(model, ['RightLeg', 'ShinR', 'CalfR']);
    const rFootNode = findRigNode(model, ['RightFoot', 'FootR']);

    const hasMatchedBones = Boolean(hipsNode && torsoNode);
    const dummy = () => new THREE.Group();

    const slashTex = createSlashTexture();
    const slashMat = new THREE.MeshBasicMaterial({
      map: slashTex,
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

    const slashCoreMat = new THREE.MeshBasicMaterial({
      map: slashTex,
      color: new THREE.Color(4.0, 2.95, 1.5),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false
    });
    const slashCoreMesh = new THREE.Mesh(SHARED_SLASH_GEO, slashCoreMat);
    slashCoreMesh.position.set(0, 1.02, 0.50);
    slashCoreMesh.visible = false;
    root.add(slashCoreMesh);

    let tagSprite = null;
    if (opts.label) {
      tagSprite = createNameTagSprite(opts.label, opts.borderColor || '#facc15');
      tagSprite.position.set(0, 2.08, 0);
      root.add(tagSprite);
    }

    let mixer = null;
    const actions = {};
    if (Array.isArray(gltf.animations) && gltf.animations.length > 0) {
      mixer = new THREE.AnimationMixer(model);
      for (const clip of gltf.animations) {
        const key = String(clip.name || '').toLowerCase();
        if (key) actions[key] = mixer.clipAction(clip);
      }
    }

    markRigDisposables(root);

    const rig = {
      root,
      hips: hipsNode || dummy(),
      torso: torsoNode || dummy(),
      neck: neckNode || dummy(),
      head: headNode || dummy(),
      armL: { sh: lArmNode || dummy(), elbow: lForeNode || dummy(), hand: lHandNode || dummy() },
      armR: { sh: rArmNode || dummy(), elbow: rForeNode || dummy(), hand: rHandNode || dummy() },
      legL: { hip: lLegNode || dummy(), shin: lShinNode || dummy(), foot: lFootNode || dummy() },
      legR: { hip: rLegNode || dummy(), shin: rShinNode || dummy(), foot: rFootNode || dummy() },
      batPivot: dummy(),
      batMesh: glbBatMesh,
      slashMesh,
      slashMat,
      slashCoreMesh,
      slashCoreMat,
      tagSprite,
      isCustomGlb: true,
      _hasMatchedBones: hasMatchedBones,
      mixer,
      actions,
      poseState: {
        inited: false,
        beatOffset: (hashId(safeId) % 100) / 100 * 0.65,
        indexFinger: null
      }
    };
    rig.dispose = () => disposeRig(rig);
    return rig;
  } catch (_) {
    return null;
  }
}

