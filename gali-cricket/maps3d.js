// maps3d.js — Data-driven 3D Indian gully & rooftop maps for Gali Cricket v2.0
// Zero external CDN imports: accepts THREE (and optional makeCanvasTex) as arguments.
// All geometry is original stylized procedural art inspired by public architectural heritage.

const ATTRIBUTION_TEXT =
  'Stylized procedural geometry inspired by public architectural heritage (no scraped Street View)';

export const MAPS_CATALOG = [
  {
    id: 'chandni-chowk',
    kind: 'turf',
    name: 'Old Delhi — Chandni Chowk Haveli',
    city: 'Old Delhi',
    coords: '28.6562°N, 77.2300°E',
    tagline: 'Red sandstone havelis, blue heritage doors, Mughal domes & glowing bazaar lanes.',
    attribution: ATTRIBUTION_TEXT,
    skyMood: 'classic',
    fogHex: 0x20151c,
    fogDensity: 0.0112,
    ambientTint: 0xffd2a6,
    skyColors: {
      top: 0x110b1c,
      mid: 0x2d1828,
      horizon: 0x5c2b2c,
      haze: 0xf59e0b,
      cloudCol: 0x45242c,
      moonCol: 0xffe4b5,
      moonHalo: 0xf97316
    },
    palette: {
      primary: '#c27b56',
      secondary: '#8f3b2e',
      accent: '#1d4ed8'
    },
    pitchProfile: {
      spinTurn: 1.35,
      bounceRestitution: 0.62,
      swingFactor: 0.90,
      surfaceColor: '#9c2d23',
      surfaceLabel: 'Dry Dusty Mat'
    },
    puddleOpacity: 0.10
  },
  {
    id: 'mumbai-chawl',
    kind: 'turf',
    name: 'Mumbai — Dadar / Marine Drive Terrace',
    city: 'Mumbai',
    coords: '19.0178°N, 72.8478°E',
    tagline: 'Pastel Art Deco chawls, Arabian Sea shimmer, coastal lamp arc & wet monsoon turf.',
    attribution: ATTRIBUTION_TEXT,
    skyMood: 'night',
    fogHex: 0x0b162c,
    fogDensity: 0.0102,
    ambientTint: 0xbad7ff,
    skyColors: {
      top: 0x050b1f,
      mid: 0x0b1a3d,
      horizon: 0x1f2a4f,
      haze: 0xf59e0b,
      cloudCol: 0x1b2d52,
      moonCol: 0xfff8dc,
      moonHalo: 0x60a5fa
    },
    palette: {
      primary: '#f3ebd8',
      secondary: '#9fd8c4',
      accent: '#e59283'
    },
    pitchProfile: {
      spinTurn: 0.85,
      bounceRestitution: 0.72,
      swingFactor: 1.35,
      surfaceColor: '#7f1d1d',
      surfaceLabel: 'Wet Skiddy Turf'
    },
    puddleOpacity: 0.90
  },
  {
    id: 'jaipur-pink',
    kind: 'turf',
    name: 'Jaipur — Pink City Courtyard',
    city: 'Jaipur',
    coords: '26.9239°N, 75.8267°E',
    tagline: 'Terracotta-pink plaster, white border trim, jharokha bays & marigold lanterns.',
    attribution: ATTRIBUTION_TEXT,
    skyMood: 'final',
    fogHex: 0x261224,
    fogDensity: 0.0108,
    ambientTint: 0xffc699,
    skyColors: {
      top: 0x14071e,
      mid: 0x321238,
      horizon: 0x63243f,
      haze: 0xfbbf24,
      cloudCol: 0x4b1d45,
      moonCol: 0xffedd5,
      moonHalo: 0xf472b6
    },
    palette: {
      primary: '#d97c6c',
      secondary: '#c8645c',
      accent: '#fff7ed'
    },
    pitchProfile: {
      spinTurn: 1.45,
      bounceRestitution: 0.66,
      swingFactor: 0.82,
      surfaceColor: '#b45309',
      surfaceLabel: 'Sandstone Grip'
    },
    puddleOpacity: 0.08
  },
  {
    id: 'bengaluru-turf',
    kind: 'turf',
    name: 'Bengaluru — Indiranagar Dusk Turf',
    city: 'Bengaluru',
    coords: '12.9784°N, 77.6408°E',
    tagline: 'Exposed brick & granite cafés, clay jali screens, rain trees & fairy-light pergolas.',
    attribution: ATTRIBUTION_TEXT,
    skyMood: 'night',
    fogHex: 0x0c1b22,
    fogDensity: 0.0116,
    ambientTint: 0xbef5d9,
    skyColors: {
      top: 0x051118,
      mid: 0x0c2430,
      horizon: 0x1d3b42,
      haze: 0x34d399,
      cloudCol: 0x18343c,
      moonCol: 0xe2f7ef,
      moonHalo: 0x2dd4bf
    },
    palette: {
      primary: '#7c3f2c',
      secondary: '#475569',
      accent: '#15803d'
    },
    pitchProfile: {
      spinTurn: 1.00,
      bounceRestitution: 0.76,
      swingFactor: 1.18,
      surfaceColor: '#15803d',
      surfaceLabel: 'Fast Even Turf'
    },
    puddleOpacity: 0.24
  },
  {
    id: 'kolkata-para',
    kind: 'turf',
    name: 'Kolkata — North Para Courtyard',
    city: 'Kolkata',
    coords: '22.5958°N, 88.3639°E',
    tagline: 'Ochre & red colonial verandas, teal louvers, yellow cabs, tram wires & steel bridge.',
    attribution: ATTRIBUTION_TEXT,
    skyMood: 'classic',
    fogHex: 0x1a1520,
    fogDensity: 0.0112,
    ambientTint: 0xffe0ad,
    skyColors: {
      top: 0x0d0c1c,
      mid: 0x221b36,
      horizon: 0x452c36,
      haze: 0xeab308,
      cloudCol: 0x352538,
      moonCol: 0xfef3c7,
      moonHalo: 0xf59e0b
    },
    palette: {
      primary: '#d9a13b',
      secondary: '#9f2323',
      accent: '#0f766e'
    },
    pitchProfile: {
      spinTurn: 1.20,
      bounceRestitution: 0.64,
      swingFactor: 1.28,
      surfaceColor: '#991b1b',
      surfaceLabel: 'Swing Oxide Floor'
    },
    puddleOpacity: 0.34
  },
  {
    id: 'bandra-lane',
    kind: 'open',
    name: 'Bandra — Coastal By-Lane',
    city: 'Mumbai',
    coords: '19.0596°N, 72.8295°E',
    tagline: 'Open-sky pastel cottages, arched wooden verandas, bougainvillea planters & fairy lights.',
    attribution: ATTRIBUTION_TEXT,
    skyMood: 'night',
    fogHex: 0x101c33,
    fogDensity: 0.0096,
    ambientTint: 0xcbe6ff,
    skyColors: {
      top: 0x081329,
      mid: 0x152c54,
      horizon: 0x2e3f63,
      haze: 0xf472b6,
      cloudCol: 0x243b61,
      moonCol: 0xfff8e7,
      moonHalo: 0x93c5fd
    },
    palette: {
      primary: '#a7f3d0',
      secondary: '#f9a8d4',
      accent: '#fde68a'
    },
    pitchProfile: {
      spinTurn: 0.92,
      bounceRestitution: 0.72,
      swingFactor: 1.24,
      surfaceColor: '#6b7280',
      surfaceLabel: 'Fast Tiled Lane'
    },
    puddleOpacity: 0.22
  },
  {
    id: 'varanasi-ghat',
    kind: 'open',
    name: 'Varanasi — Ghat Sandstone Lane',
    city: 'Varanasi',
    coords: '25.3109°N, 83.0104°E',
    tagline: 'Open-sky terraced sandstone steps, carved arches, saffron awnings, glowing diyas & river vista.',
    attribution: ATTRIBUTION_TEXT,
    skyMood: 'classic',
    fogHex: 0x241614,
    fogDensity: 0.0098,
    ambientTint: 0xffcfa0,
    skyColors: {
      top: 0x120b1c,
      mid: 0x2c1a24,
      horizon: 0x613224,
      haze: 0xf59e0b,
      cloudCol: 0x452626,
      moonCol: 0xffedd5,
      moonHalo: 0xf97316
    },
    palette: {
      primary: '#d99156',
      secondary: '#b45309',
      accent: '#fbbf24'
    },
    pitchProfile: {
      spinTurn: 1.48,
      bounceRestitution: 0.60,
      swingFactor: 0.85,
      surfaceColor: '#9a5b32',
      surfaceLabel: 'Gripping Stone Lane'
    },
    puddleOpacity: 0.08
  },
  {
    id: 'pune-wada',
    kind: 'open',
    name: 'Old Pune — Wada Courtyard Alley',
    city: 'Pune',
    coords: '18.5196°N, 73.8553°E',
    tagline: 'Open-sky brick & teakwood wada balconies, green shutters, clotheslines & leafy alley shade.',
    attribution: ATTRIBUTION_TEXT,
    skyMood: 'night',
    fogHex: 0x131d24,
    fogDensity: 0.0102,
    ambientTint: 0xe6e0c2,
    skyColors: {
      top: 0x0a131c,
      mid: 0x172b36,
      horizon: 0x33414a,
      haze: 0x86efac,
      cloudCol: 0x243942,
      moonCol: 0xfef9c3,
      moonHalo: 0x34d399
    },
    palette: {
      primary: '#8f4c34',
      secondary: '#3f2e22',
      accent: '#15803d'
    },
    pitchProfile: {
      spinTurn: 1.15,
      bounceRestitution: 0.69,
      swingFactor: 1.05,
      surfaceColor: '#7c2d12',
      surfaceLabel: 'Bouncy Wada Alley'
    },
    puddleOpacity: 0.14
  }
];

// Optional Blender Wave 3/4 landmark props placed strictly outside the cage/pitch corridor.
export const MAP_HERO_PROPS = Object.freeze({
  'chandni-chowk': Object.freeze({ id: 'chandni_arch', x: -13.6, y: -0.05, z: 0.2, rotY: Math.PI / 2, scale: 1.0 }),
  'mumbai-chawl': Object.freeze({ id: 'mumbai_cab', x: -14.0, y: -0.05, z: 0.8, rotY: 0.24, scale: 1.0 }),
  'jaipur-pink': Object.freeze({ id: 'jaipur_chhatri', x: 14.8, y: -0.05, z: 0.4, rotY: 0, scale: 1.0 }),
  'bengaluru-turf': Object.freeze({ id: 'bengaluru_tree', x: -11.8, y: -0.05, z: -21.8, rotY: 0.4, scale: 1.0 }),
  'kolkata-para': Object.freeze({ id: 'kolkata_taxi', x: 14.2, y: -0.05, z: 0.6, rotY: -0.22, scale: 1.0 }),
  'bandra-lane': Object.freeze({ id: 'bandra_scooter', x: -12.6, y: -0.05, z: 1.2, rotY: 0.65, scale: 1.0 }),
  'varanasi-ghat': Object.freeze({ id: 'varanasi_diya_pillar', x: 12.2, y: -0.05, z: -16.2, rotY: 0, scale: 1.0 }),
  'pune-wada': Object.freeze({ id: 'pune_wada_balcony', x: 15.2, y: -0.05, z: -2.0, rotY: -Math.PI / 2, scale: 1.0 })
});

const MAPS_BY_ID = new Map(MAPS_CATALOG.map((m) => [m.id, m]));

export function getMapConfig(mapId) {
  return MAPS_BY_ID.get(mapId) || MAPS_BY_ID.get('mumbai-chawl');
}

// ---------- Deterministic PRNG ----------
function makeRng(seed = 1001) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---------- Safe CanvasTexture Fallback (if caller omits makeCanvasTex) ----------
function makeFallbackTexFn(THREE) {
  return (w, h, drawFn, repeatX = 1, repeatY = 1, srgb = true, maxAniso = 4) => {
    if (typeof document === 'undefined') {
      const data = new Uint8Array(4);
      data[0] = 200; data[1] = 200; data[2] = 200; data[3] = 255;
      const dt = new THREE.DataTexture(data, 1, 1);
      dt.needsUpdate = true;
      return dt;
    }
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const ctx2d = cv.getContext('2d');
    if (ctx2d) drawFn(ctx2d, w, h);
    const tex = new THREE.CanvasTexture(cv);
    if (srgb && 'SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAniso;
    tex.needsUpdate = true;
    return tex;
  };
}

// ---------- Color Helpers ----------
function hexToRgb(hex) {
  const n = parseInt(String(hex).replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shadeHex(hex, delta) {
  const [r, g, b] = hexToRgb(hex);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v + delta)));
  return `rgb(${c(r)},${c(g)},${c(b)})`;
}

// ---------- Procedural Architectural Texture Generators ----------
function createHaveliFacadeTex(ctx, baseHex, trimHex, doorHex, seed) {
  const rng = makeRng(seed);
  const albedo = ctx.makeTex(256, 512, (g, w, h) => {
    g.fillStyle = baseHex;
    g.fillRect(0, 0, w, h);
    // Sandstone coursing blocks
    for (let y = 0; y < h; y += 16) {
      g.fillStyle = y % 32 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,225,190,0.05)';
      g.fillRect(0, y, w, 2);
      const off = (y / 16) % 2 === 0 ? 0 : 18;
      for (let x = off; x < w; x += 36) {
        g.fillStyle = 'rgba(0,0,0,0.055)';
        g.fillRect(x, y, 2, 16);
      }
    }
    // Weathering variation
    for (let i = 0; i < 650; i++) {
      g.fillStyle = rng() < 0.5 ? 'rgba(40,18,12,0.06)' : 'rgba(255,215,175,0.05)';
      g.fillRect(rng() * w, rng() * h, 4 + rng() * 14, 3 + rng() * 9);
    }

    const floors = 4;
    const fh = h / floors;
    for (let r = 0; r < floors; r++) {
      const fy = r * fh;
      // Projecting sandstone chhajja cornice band
      g.fillStyle = trimHex;
      g.fillRect(0, fy + 2, w, 8);
      g.fillStyle = 'rgba(255,230,190,0.22)';
      g.fillRect(0, fy + 2, w, 2);
      g.fillStyle = 'rgba(0,0,0,0.28)';
      g.fillRect(0, fy + 10, w, 5);

      const cols = 3;
      const cw = w / cols;
      for (let c = 0; c < cols; c++) {
        const cx = c * cw + cw * 0.5;
        const archW = 48;
        const archTop = fy + 28;
        const archBot = r === floors - 1 ? fy + fh - 4 : fy + fh - 16;

        // Carved arch outer frame
        g.fillStyle = shadeHex(trimHex, 20);
        g.beginPath();
        g.moveTo(cx - archW / 2 - 4, archBot);
        g.lineTo(cx - archW / 2 - 4, archTop + 20);
        g.quadraticCurveTo(cx - archW / 2 - 4, archTop, cx, archTop - 8);
        g.quadraticCurveTo(cx + archW / 2 + 4, archTop, cx + archW / 2 + 4, archTop + 20);
        g.lineTo(cx + archW / 2 + 4, archBot);
        g.closePath();
        g.fill();

        const isDoorRow = r === floors - 1;
        const isLit = !isDoorRow && rng() < 0.62;
        if (isDoorRow) {
          // Vivid heritage blue wooden doors
          g.fillStyle = doorHex;
        } else if (isLit) {
          const wg = g.createLinearGradient(0, archTop, 0, archBot);
          wg.addColorStop(0, rng() < 0.5 ? '#f59e0b' : '#fbbf24');
          wg.addColorStop(1, '#c2651f');
          g.fillStyle = wg;
        } else {
          g.fillStyle = '#1b1418';
        }
        g.beginPath();
        g.moveTo(cx - archW / 2, archBot);
        g.lineTo(cx - archW / 2, archTop + 20);
        g.quadraticCurveTo(cx - archW / 2, archTop + 2, cx, archTop - 3);
        g.quadraticCurveTo(cx + archW / 2, archTop + 2, cx + archW / 2, archTop + 20);
        g.lineTo(cx + archW / 2, archBot);
        g.closePath();
        g.fill();

        if (isDoorRow) {
          // Double panel seam + brass studs
          g.strokeStyle = 'rgba(10,20,55,0.65)';
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(cx, archTop + 4);
          g.lineTo(cx, archBot);
          g.stroke();
          g.fillStyle = '#facc15';
          g.beginPath();
          g.arc(cx - 5, archTop + 48, 2.2, 0, Math.PI * 2);
          g.arc(cx + 5, archTop + 48, 2.2, 0, Math.PI * 2);
          g.fill();
        } else {
          // Wooden shutter lattice bars
          g.fillStyle = 'rgba(30,15,12,0.52)';
          g.fillRect(cx - 1.5, archTop + 4, 3, archBot - archTop - 4);
          g.fillRect(cx - archW / 2, archTop + 34, archW, 2.5);
          g.fillRect(cx - archW / 2, archTop + 54, archW, 2.5);
        }
      }
    }
  }, 1, 1, true, 4);

  const emissive = ctx.makeTex(128, 256, (g, w, h) => {
    g.fillStyle = '#000000';
    g.fillRect(0, 0, w, h);
    const rngE = makeRng(seed + 99);
    const floors = 4;
    const fh = h / floors;
    for (let r = 0; r < floors - 1; r++) {
      const fy = r * fh;
      const cw = w / 3;
      for (let c = 0; c < 3; c++) {
        if (rngE() < 0.62) {
          const cx = c * cw + cw * 0.5;
          g.fillStyle = rngE() < 0.45 ? '#ffa94d' : '#ffcf70';
          g.fillRect(cx - 10, fy + 18, 20, fh - 28);
        }
      }
    }
  }, 1, 1, true, 2);

  return { albedo, emissive };
}

function createArtDecoFacadeTex(ctx, baseHex, trimHex, seed) {
  const rng = makeRng(seed);
  const albedo = ctx.makeTex(256, 512, (g, w, h) => {
    g.fillStyle = baseHex;
    g.fillRect(0, 0, w, h);
    // Subtle coastal plaster rain patina
    for (let x = 0; x < w; x += 6) {
      if (rng() < 0.25) {
        const sg = g.createLinearGradient(0, 0, 0, h);
        sg.addColorStop(0, 'rgba(18,32,54,0.16)');
        sg.addColorStop(0.55, 'rgba(18,32,54,0.04)');
        sg.addColorStop(1, 'rgba(18,32,54,0)');
        g.fillStyle = sg;
        g.fillRect(x, 0, 4 + rng() * 5, h);
      }
    }
    // Art Deco vertical center fin & stepped crown stripes
    g.fillStyle = trimHex;
    g.fillRect(w * 0.46, 0, w * 0.08, h);
    g.fillStyle = 'rgba(255,255,255,0.28)';
    g.fillRect(0, 8, w, 6);
    g.fillRect(0, 20, w, 4);

    // Rounded horizontal speed bands per floor
    const floors = 5;
    const fh = (h - 28) / floors;
    for (let r = 0; r < floors; r++) {
      const fy = 28 + r * fh;
      g.fillStyle = trimHex;
      g.fillRect(0, fy + fh - 12, w, 8);
      g.fillStyle = 'rgba(15,23,42,0.18)';
      g.fillRect(0, fy + fh - 4, w, 4);

      // Center porthole window on Art Deco vertical fin
      g.fillStyle = rng() < 0.65 ? '#fde68a' : '#18243a';
      g.beginPath();
      g.arc(w * 0.5, fy + fh * 0.44, 11, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = shadeHex(trimHex, -28);
      g.lineWidth = 3;
      g.stroke();

      // Flanking horizontal casement windows
      [0.2, 0.8].forEach((fx) => {
        const wx = w * fx - 32;
        const wy = fy + 16;
        const lit = rng() < 0.66;
        g.fillStyle = lit
          ? (rng() < 0.35 ? '#bae6fd' : '#fcd34d')
          : '#162033';
        g.fillRect(wx, wy, 64, fh - 42);
        // Sun-breaker eyebrow ledge + thin mullions
        g.fillStyle = 'rgba(255,255,255,0.35)';
        g.fillRect(wx - 4, wy - 5, 72, 4);
        g.fillStyle = 'rgba(15,23,42,0.52)';
        g.fillRect(wx + 20, wy, 2, fh - 42);
        g.fillRect(wx + 42, wy, 2, fh - 42);
        g.fillRect(wx, wy + (fh - 42) * 0.5, 64, 2);
      });
    }
  }, 1, 1, true, 4);

  const emissive = ctx.makeTex(128, 256, (g, w, h) => {
    g.fillStyle = '#000000';
    g.fillRect(0, 0, w, h);
    const rngE = makeRng(seed + 71);
    const floors = 5;
    const fh = (h - 14) / floors;
    for (let r = 0; r < floors; r++) {
      const fy = 14 + r * fh;
      if (rngE() < 0.58) {
        g.fillStyle = rngE() < 0.3 ? '#93c5fd' : '#fbbf24';
        g.beginPath();
        g.arc(w * 0.5, fy + fh * 0.44, 5.5, 0, Math.PI * 2);
        g.fill();
      }
      [0.2, 0.8].forEach((fx) => {
        if (rngE() < 0.64) {
          g.fillStyle = rngE() < 0.25 ? '#7dd3fc' : '#f5c26b';
          g.fillRect(w * fx - 14, fy + 9, 28, fh - 22);
        }
      });
    }
  }, 1, 1, true, 2);

  return { albedo, emissive };
}

function createPinkCityFacadeTex(ctx, baseHex, seed) {
  const rng = makeRng(seed);
  const albedo = ctx.makeTex(256, 512, (g, w, h) => {
    g.fillStyle = baseHex;
    g.fillRect(0, 0, w, h);
    // Delicate lime-plaster mottling
    for (let i = 0; i < 600; i++) {
      g.fillStyle = rng() < 0.5 ? 'rgba(255,245,235,0.06)' : 'rgba(110,32,28,0.06)';
      g.fillRect(rng() * w, rng() * h, 5 + rng() * 16, 3 + rng() * 10);
    }
    const white = '#fff7ed';
    // Crisp Rajasthani white geometric side borders
    g.strokeStyle = white;
    g.lineWidth = 4;
    g.strokeRect(6, 6, w - 12, h - 12);

    const floors = 4;
    const fh = h / floors;
    for (let r = 0; r < floors; r++) {
      const fy = r * fh;
      // White cornice & diamond chevron trim band
      g.fillStyle = white;
      g.fillRect(0, fy + 2, w, 4);
      g.fillRect(0, fy + 16, w, 3);
      for (let x = 8; x < w - 8; x += 16) {
        g.beginPath();
        g.moveTo(x, fy + 11);
        g.lineTo(x + 5, fy + 6);
        g.lineTo(x + 10, fy + 11);
        g.lineTo(x + 5, fy + 16);
        g.closePath();
        g.fill();
      }
      // 3 arched niches with white border outline
      const cw = w / 3;
      for (let c = 0; c < 3; c++) {
        const cx = c * cw + cw * 0.5;
        const aw = 46;
        const top = fy + 34;
        const bot = fy + fh - 16;
        const lit = rng() < 0.66;
        g.fillStyle = lit ? '#fbbf24' : '#3a1a22';
        g.beginPath();
        g.moveTo(cx - aw / 2, bot);
        g.lineTo(cx - aw / 2, top + 16);
        g.quadraticCurveTo(cx - aw / 2, top, cx, top - 8);
        g.quadraticCurveTo(cx + aw / 2, top, cx + aw / 2, top + 16);
        g.lineTo(cx + aw / 2, bot);
        g.closePath();
        g.fill();
        // Crisp white arch trim
        g.strokeStyle = white;
        g.lineWidth = 3;
        g.stroke();
        // Diamond lattice jaali mullions
        g.strokeStyle = lit ? 'rgba(130,45,35,0.58)' : 'rgba(255,247,237,0.28)';
        g.lineWidth = 1.6;
        for (let lx = -16; lx <= 16; lx += 10) {
          g.beginPath();
          g.moveTo(cx + lx, top + 6);
          g.lineTo(cx + lx, bot);
          g.stroke();
        }
        for (let ly = top + 18; ly < bot; ly += 14) {
          g.beginPath();
          g.moveTo(cx - aw / 2, ly);
          g.lineTo(cx + aw / 2, ly);
          g.stroke();
        }
      }
    }
  }, 1, 1, true, 4);

  const emissive = ctx.makeTex(128, 256, (g, w, h) => {
    g.fillStyle = '#000000';
    g.fillRect(0, 0, w, h);
    const rngE = makeRng(seed + 53);
    const floors = 4;
    const fh = h / floors;
    for (let r = 0; r < floors; r++) {
      const fy = r * fh;
      const cw = w / 3;
      for (let c = 0; c < 3; c++) {
        if (rngE() < 0.64) {
          g.fillStyle = rngE() < 0.45 ? '#fdba74' : '#fde047';
          g.fillRect(c * cw + 11, fy + 20, cw - 22, fh - 30);
        }
      }
    }
  }, 1, 1, true, 2);

  return { albedo, emissive };
}

function createLatticeJharokhaTex(ctx, baseHex = '#d97c6c') {
  return ctx.makeTex(128, 128, (g, w, h) => {
    g.fillStyle = baseHex;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#fff7ed';
    g.lineWidth = 4;
    g.strokeRect(4, 4, w - 8, h - 8);
    // Warm amber interior behind lattice cutouts
    for (let y = 16; y < h - 16; y += 16) {
      for (let x = 16; x < w - 16; x += 16) {
        g.fillStyle = (x + y) % 32 === 0 ? '#f59e0b' : '#572025';
        g.beginPath();
        g.moveTo(x + 8, y + 1);
        g.lineTo(x + 15, y + 8);
        g.lineTo(x + 8, y + 15);
        g.lineTo(x + 1, y + 8);
        g.closePath();
        g.fill();
        g.strokeStyle = '#fff7ed';
        g.lineWidth = 1.4;
        g.stroke();
      }
    }
  }, 1, 1, true, 2);
}

function createBrickJaliFacadeTex(ctx, brickHex, graniteHex, seed) {
  const rng = makeRng(seed);
  const albedo = ctx.makeTex(256, 512, (g, w, h) => {
    g.fillStyle = brickHex;
    g.fillRect(0, 0, w, h);
    // Running-bond exposed brick courses
    for (let y = 0; y < h; y += 10) {
      const off = (y / 10) % 2 === 0 ? 0 : 12;
      g.fillStyle = 'rgba(20,12,10,0.28)';
      g.fillRect(0, y, w, 1.5);
      for (let x = off; x < w; x += 24) {
        g.fillStyle = rng() < 0.35 ? 'rgba(255,190,150,0.08)' : 'rgba(20,10,8,0.12)';
        g.fillRect(x + 1, y + 1, 22, 8);
        g.fillStyle = 'rgba(20,12,10,0.26)';
        g.fillRect(x, y, 1.5, 10);
      }
    }
    // Granite grey concrete slab bands & cafe glass ground level
    const floors = 4;
    const fh = h / floors;
    for (let r = 0; r < floors; r++) {
      const fy = r * fh;
      g.fillStyle = graniteHex;
      g.fillRect(0, fy, w, 14);
      g.fillStyle = 'rgba(15,23,42,0.35)';
      g.fillRect(0, fy + 14, w, 4);

      if (r === floors - 1) {
        // Warm glowing glass café front
        const cg = g.createLinearGradient(0, fy + 26, 0, fy + fh);
        cg.addColorStop(0, '#fcd34d');
        cg.addColorStop(1, '#92400e');
        g.fillStyle = cg;
        g.fillRect(16, fy + 28, w - 32, fh - 38);
        g.strokeStyle = '#1e293b';
        g.lineWidth = 5;
        g.strokeRect(16, fy + 28, w - 32, fh - 38);
        for (let mx = 68; mx < w - 32; mx += 52) {
          g.fillStyle = '#1e293b';
          g.fillRect(mx, fy + 28, 4, fh - 38);
        }
      } else if (r % 2 === 1) {
        // Perforated clay jali feature wall!
        g.fillStyle = '#5c2618';
        g.fillRect(24, fy + 26, w - 48, fh - 40);
        for (let jy = fy + 34; jy < fy + fh - 22; jy += 16) {
          for (let jx = 34; jx < w - 34; jx += 18) {
            g.fillStyle = rng() < 0.72 ? '#f59e0b' : '#24130f';
            g.beginPath();
            g.moveTo(jx + 6, jy);
            g.lineTo(jx + 12, jy + 6);
            g.lineTo(jx + 6, jy + 12);
            g.lineTo(jx, jy + 6);
            g.closePath();
            g.fill();
          }
        }
      } else {
        // Minimalist black-framed studio windows
        [0.24, 0.76].forEach((fx) => {
          const wx = w * fx - 40;
          g.fillStyle = rng() < 0.65 ? '#fde68a' : '#18242b';
          g.fillRect(wx, fy + 28, 80, fh - 46);
          g.strokeStyle = '#0f172a';
          g.lineWidth = 4;
          g.strokeRect(wx, fy + 28, 80, fh - 46);
          g.fillStyle = '#0f172a';
          g.fillRect(wx + 38, fy + 28, 4, fh - 46);
        });
      }
    }
  }, 1, 1, true, 4);

  const emissive = ctx.makeTex(128, 256, (g, w, h) => {
    g.fillStyle = '#000000';
    g.fillRect(0, 0, w, h);
    const rngE = makeRng(seed + 41);
    const floors = 4;
    const fh = h / floors;
    for (let r = 0; r < floors; r++) {
      const fy = r * fh;
      if (r === floors - 1) {
        g.fillStyle = '#f59e0b';
        g.fillRect(10, fy + 16, w - 20, fh - 22);
      } else if (r % 2 === 1) {
        g.fillStyle = '#b45309';
        for (let jy = fy + 18; jy < fy + fh - 12; jy += 8) {
          for (let jx = 18; jx < w - 18; jx += 9) {
            if (rngE() < 0.68) g.fillRect(jx, jy, 4, 4);
          }
        }
      } else {
        [0.24, 0.76].forEach((fx) => {
          if (rngE() < 0.65) {
            g.fillStyle = '#d9f99d';
            g.fillRect(w * fx - 18, fy + 16, 36, fh - 25);
          }
        });
      }
    }
  }, 1, 1, true, 2);

  return { albedo, emissive };
}

function createColonialParaFacadeTex(ctx, wallHex, shutterHex, seed) {
  const rng = makeRng(seed);
  const albedo = ctx.makeTex(256, 512, (g, w, h) => {
    g.fillStyle = wallHex;
    g.fillRect(0, 0, w, h);
    // Gentle tropical monsoon aging near cornices
    for (let i = 0; i < 420; i++) {
      g.fillStyle = rng() < 0.55 ? 'rgba(30,22,12,0.07)' : 'rgba(255,235,195,0.05)';
      g.fillRect(rng() * w, rng() * h, 4 + rng() * 14, 4 + rng() * 12);
    }
    const floors = 4;
    const fh = h / floors;
    for (let r = 0; r < floors; r++) {
      const fy = r * fh;
      // Heavy colonial molding cornice
      g.fillStyle = shadeHex(wallHex, -42);
      g.fillRect(0, fy, w, 10);
      g.fillStyle = 'rgba(255,245,220,0.22)';
      g.fillRect(0, fy + 10, w, 3);
      // 3 arched French windows with teal louvered shutters!
      const cw = w / 3;
      for (let c = 0; c < 3; c++) {
        const cx = c * cw + cw * 0.5;
        const ww = 34;
        const top = fy + 26;
        const bot = fy + fh - 16;
        const lit = rng() < 0.62;
        // Center pane
        g.fillStyle = lit ? '#fbbf24' : '#1b161a';
        g.fillRect(cx - ww / 2, top, ww, bot - top);
        // Arch fanlight
        g.fillStyle = lit ? '#fde68a' : '#261f24';
        g.beginPath();
        g.arc(cx, top, ww / 2, Math.PI, 0);
        g.fill();
        // Left & right teal wooden louvered shutters
        [cx - ww / 2 - 14, cx + ww / 2].forEach((sx) => {
          g.fillStyle = shutterHex;
          g.fillRect(sx, top + 2, 14, bot - top - 2);
          g.fillStyle = 'rgba(6,44,40,0.52)';
          for (let ly = top + 6; ly < bot - 4; ly += 6) {
            g.fillRect(sx + 2, ly, 10, 2);
          }
        });
        // Window frame crossbars
        g.fillStyle = 'rgba(30,20,15,0.55)';
        g.fillRect(cx - 1, top, 2, bot - top);
        g.fillRect(cx - ww / 2, top + 30, ww, 2);
      }
    }
  }, 1, 1, true, 4);

  const emissive = ctx.makeTex(128, 256, (g, w, h) => {
    g.fillStyle = '#000000';
    g.fillRect(0, 0, w, h);
    const rngE = makeRng(seed + 89);
    const floors = 4;
    const fh = h / floors;
    for (let r = 0; r < floors; r++) {
      const fy = r * fh;
      const cw = w / 3;
      for (let c = 0; c < 3; c++) {
        if (rngE() < 0.62) {
          g.fillStyle = rngE() < 0.4 ? '#fb923c' : '#fde047';
          g.fillRect(c * cw + 14, fy + 16, cw - 28, fh - 26);
        }
      }
    }
  }, 1, 1, true, 2);

  return { albedo, emissive };
}

function createWaterTex(ctx, darkHex, midHex, glintHex, seed) {
  const rng = makeRng(seed);
  const albedo = ctx.makeTex(256, 256, (g, w, h) => {
    g.fillStyle = darkHex;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 42; i++) {
      const y = rng() * h;
      const ww = 30 + rng() * 95;
      const x = rng() * w;
      g.fillStyle = rng() < 0.72 ? midHex : glintHex;
      g.fillRect(x, y, ww, 2 + rng() * 2.5);
      if (x + ww > w) g.fillRect(x - w, y, ww, 2 + rng() * 2.5);
    }
  }, 8, 5, true, 4);

  const bump = ctx.makeTex(256, 256, (g, w, h) => {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 85; i++) {
      const v = 90 + Math.floor(rng() * 110);
      const x = rng() * w;
      const y = rng() * h;
      const ww = 22 + rng() * 72;
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(x, y, ww, 3);
      if (x + ww > w) g.fillRect(x - w, y, ww, 3);
    }
  }, 8, 5, false, 2);

  return { albedo, bump };
}

function createSignBoardTex(ctx, title, sub, bg, fg, accent) {
  return ctx.makeTex(512, 128, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = accent;
    g.lineWidth = 8;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = fg;
    g.font = '900 40px system-ui, -apple-system, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(title, w / 2, sub ? 50 : 66, w - 44);
    if (sub) {
      g.fillStyle = accent;
      g.font = '700 20px system-ui, -apple-system, sans-serif';
      g.fillText(sub, w / 2, 92, w - 48);
    }
  }, 1, 1, true, 4);
}

function createGlowDotTex(ctx, inner = 'rgba(255,220,130,0.95)', mid = 'rgba(245,158,11,0.35)') {
  return ctx.makeTex(64, 64, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
    gr.addColorStop(0, inner);
    gr.addColorStop(0.42, mid);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  }, 1, 1, true, 1);
}

// ---------- Reusable Architectural & Prop Builders ----------
function makeChhatri(ctx, x, y, z, scale = 1, stoneHex = 0xc27b56, domeHex = 0xf5efe6) {
  const { THREE, group } = ctx;
  const g = new THREE.Group();
  const stoneMat = ctx.stdMat({ color: stoneHex, roughness: 0.78, metalness: 0.06 });
  const domeMat = ctx.stdMat({ color: domeHex, roughness: 0.45, metalness: 0.14 });
  const goldMat = ctx.stdMat({ color: 0xfacc15, roughness: 0.25, metalness: 0.85 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.7, 0.42, 6), stoneMat);
  base.position.y = 0.21;
  g.add(base);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.9, 6), stoneMat);
    col.position.set(Math.cos(a) * 1.15, 1.35, Math.sin(a) * 1.15);
    g.add(col);
  }
  const eave = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.45, 0.26, 6), stoneMat);
  eave.position.y = 2.38;
  g.add(eave);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.22, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), domeMat);
  dome.scale.set(1, 1.08, 1);
  dome.position.y = 2.52;
  g.add(dome);

  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.78, 8), goldMat);
  finial.position.y = 4.0;
  g.add(finial);

  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  group.add(g);
  return g;
}

function makeOnionDome(ctx, x, y, z, radius = 2.8, height = 4.6, colorHex = 0xf5efe6, finialHex = 0xfacc15) {
  const { THREE, group } = ctx;
  const g = new THREE.Group();
  const pts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(radius * 0.86, 0.04 * height),
    new THREE.Vector2(radius * 1.04, 0.24 * height),
    new THREE.Vector2(radius * 0.98, 0.44 * height),
    new THREE.Vector2(radius * 0.72, 0.64 * height),
    new THREE.Vector2(radius * 0.36, 0.82 * height),
    new THREE.Vector2(radius * 0.12, 0.94 * height),
    new THREE.Vector2(0.01, height)
  ];
  const domeMat = ctx.stdMat({ color: colorHex, roughness: 0.42, metalness: 0.1 });
  const dome = new THREE.Mesh(new THREE.LatheGeometry(pts, 16), domeMat);
  g.add(dome);
  const spire = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 0.09, height * 0.36, 8),
    ctx.stdMat({ color: finialHex, roughness: 0.22, metalness: 0.88 })
  );
  spire.position.y = height + height * 0.16;
  g.add(spire);
  g.position.set(x, y, z);
  group.add(g);
  return g;
}

function makeCoconutPalm(ctx, x, y, z, height = 10.5, lean = 1.6, rotY = 0, frondHex = 0x165b33) {
  const { THREE, group, swayGroups, rng } = ctx;
  const root = new THREE.Group();
  root.position.set(x, y, z);
  root.rotation.y = rotY;

  const trunkMat = ctx.stdMat({ color: 0x5c4632, roughness: 0.92, metalness: 0.02 });
  const segments = 6;
  const segH = height / segments;
  let curX = 0;
  let curY = 0;
  for (let i = 0; i < segments; i++) {
    const rBot = 0.28 - i * 0.026;
    const rTop = 0.25 - i * 0.025;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH * 1.08, 7), trunkMat);
    const t0 = i / segments;
    const dx = lean * 0.18 * (0.4 + t0);
    seg.position.set(curX + dx * 0.5, curY + segH * 0.5, 0);
    seg.rotation.z = -Math.atan2(dx, segH);
    root.add(seg);
    curX += dx;
    curY += segH;
  }

  const crown = new THREE.Group();
  crown.position.set(curX, curY, 0);
  const frondMat = ctx.stdMat({ color: frondHex, roughness: 0.72, metalness: 0.04, side: THREE.DoubleSide });
  const numFronds = 8;
  for (let i = 0; i < numFronds; i++) {
    const ang = (i / numFronds) * Math.PI * 2 + (rng() - 0.5) * 0.25;
    const fGrp = new THREE.Group();
    fGrp.rotation.y = ang;
    const droop = 0.35 + rng() * 0.38;
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 2.2), frondMat);
    blade1.position.set(0, 0.15, 1.05);
    blade1.rotation.x = -0.18 + droop * 0.3;
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 1.8), frondMat);
    blade2.position.set(0, -0.35, 2.75);
    blade2.rotation.x = 0.52 + droop * 0.35;
    fGrp.add(blade1, blade2);
    crown.add(fGrp);
  }
  root.add(crown);
  group.add(root);
  swayGroups.push({ obj: crown, baseRotX: 0, baseRotZ: 0, amp: 0.065, speed: 1.0 + rng() * 0.35, phase: rng() * Math.PI * 2 });
  return root;
}

function makeCanopyTree(ctx, x, y, z, scale = 1, trunkHex = 0x3b2c26, leafPalette = [0x14532d, 0x166534, 0x15803d], isRainTree = false) {
  const { THREE, group, swayGroups, rng } = ctx;
  const root = new THREE.Group();
  root.position.set(x, y, z);
  root.scale.setScalar(scale);

  const trunkMat = ctx.stdMat({ color: trunkHex, roughness: 0.94, metalness: 0.02 });
  const trunkH = isRainTree ? 5.6 : 4.2;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.56, trunkH, 8), trunkMat);
  trunk.position.y = trunkH / 2;
  root.add(trunk);

  const canopy = new THREE.Group();
  canopy.position.y = trunkH;

  const branchCount = isRainTree ? 5 : 3;
  for (let i = 0; i < branchCount; i++) {
    const a = (i / branchCount) * Math.PI * 2 + rng() * 0.4;
    const reach = isRainTree ? 2.6 + rng() * 1.4 : 1.3 + rng() * 0.7;
    const bh = isRainTree ? 1.8 + rng() * 0.9 : 1.5 + rng() * 0.6;
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.21, reach, 6), trunkMat);
    br.position.set(Math.cos(a) * reach * 0.42, bh * 0.45, Math.sin(a) * reach * 0.42);
    br.rotation.z = -Math.cos(a) * 0.68;
    br.rotation.x = Math.sin(a) * 0.68;
    canopy.add(br);

    const leafCol = leafPalette[i % leafPalette.length];
    const leafMat = ctx.stdMat({ color: leafCol, roughness: 0.85, metalness: 0.02 });
    const pad = new THREE.Mesh(new THREE.DodecahedronGeometry(isRainTree ? 2.35 + rng() * 0.65 : 1.55 + rng() * 0.4, 1), leafMat);
    pad.scale.set(isRainTree ? 1.45 : 1.15, isRainTree ? 0.52 : 0.78, isRainTree ? 1.45 : 1.15);
    pad.position.set(Math.cos(a) * reach * 0.88, bh + 0.55 + rng() * 0.45, Math.sin(a) * reach * 0.88);
    canopy.add(pad);
  }
  const topMat = ctx.stdMat({ color: leafPalette[0], roughness: 0.82, metalness: 0.02 });
  const topPad = new THREE.Mesh(new THREE.DodecahedronGeometry(isRainTree ? 2.8 : 1.85, 1), topMat);
  topPad.scale.set(isRainTree ? 1.55 : 1.2, isRainTree ? 0.55 : 0.82, isRainTree ? 1.55 : 1.2);
  topPad.position.set(0, isRainTree ? 2.85 : 2.3, 0);
  canopy.add(topPad);

  root.add(canopy);
  group.add(root);
  swayGroups.push({ obj: canopy, baseRotX: 0, baseRotZ: 0, amp: 0.032, speed: 0.85 + rng() * 0.35, phase: rng() * Math.PI * 2 });
  return root;
}

function makePlanter(ctx, x, y, z, potHex = 0x9a3412, leafHex = 0x15803d, scale = 1) {
  const { THREE, group } = ctx;
  const g = new THREE.Group();
  const potMat = ctx.stdMat({ color: potHex, roughness: 0.82, metalness: 0.04 });
  const leafMat = ctx.stdMat({ color: leafHex, roughness: 0.75, metalness: 0.04 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.34, 0.58, 8), potMat);
  pot.position.y = 0.29;
  g.add(pot);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.51, 0.48, 0.1, 8), potMat);
  rim.position.y = 0.58;
  g.add(rim);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.85, 5), leafMat);
    leaf.position.set(Math.cos(a) * 0.18, 0.92, Math.sin(a) * 0.18);
    leaf.rotation.z = -Math.cos(a) * 0.42;
    leaf.rotation.x = Math.sin(a) * 0.42;
    g.add(leaf);
  }
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  group.add(g);
  return g;
}

function makeKaaliPeeliTaxi(ctx, x, y, z, rotY = 0) {
  const { THREE, group } = ctx;
  const g = new THREE.Group();
  const blackMat = ctx.stdMat({ color: 0x111827, roughness: 0.36, metalness: 0.55 });
  const yellowMat = ctx.stdMat({ color: 0xfacc15, roughness: 0.38, metalness: 0.28 });
  const glassMat = ctx.stdMat({ color: 0x1e293b, roughness: 0.15, metalness: 0.75 });
  const chromeMat = ctx.stdMat({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.88 });
  const tireMat = ctx.stdMat({ color: 0x0b0f17, roughness: 0.9 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.58, 3.65), blackMat);
  chassis.position.y = 0.58;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 3.67), yellowMat);
  stripe.position.y = 0.56;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.58, 1.95), yellowMat);
  cabin.position.set(0, 1.14, -0.15);
  const windows = new THREE.Mesh(new THREE.BoxGeometry(1.51, 0.36, 1.72), glassMat);
  windows.position.set(0, 1.14, -0.15);
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 1.8), yellowMat);
  roofCap.position.set(0, 1.46, -0.15);
  const bumperF = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.14, 0.14), chromeMat);
  bumperF.position.set(0, 0.36, 1.86);
  const bumperR = bumperF.clone();
  bumperR.position.z = -1.86;
  const hlMat = ctx.basicMat({ color: new THREE.Color(1.9, 1.65, 0.9), toneMapped: false });
  [-0.54, 0.54].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10), hlMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(hx, 0.62, 1.84);
    g.add(hl);
  });
  [[-0.78, 0.3, 1.15], [0.78, 0.3, 1.15], [-0.78, 0.3, -1.15], [0.78, 0.3, -1.15]].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.18, 12), tireMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, wy, wz);
    g.add(w);
  });
  g.add(chassis, stripe, cabin, windows, roofCap, bumperF, bumperR);
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  group.add(g);
  return g;
}

function makeYellowTaxi(ctx, x, y, z, rotY = 0) {
  const { THREE, group } = ctx;
  const g = new THREE.Group();
  const yellowMat = ctx.stdMat({ color: 0xeab308, roughness: 0.34, metalness: 0.35 });
  const blackMat = ctx.stdMat({ color: 0x111827, roughness: 0.72, metalness: 0.25 });
  const glassMat = ctx.stdMat({ color: 0x1e293b, roughness: 0.14, metalness: 0.8 });
  const chromeMat = ctx.stdMat({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.88 });
  const tireMat = ctx.stdMat({ color: 0x0b0f17, roughness: 0.92 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.62, 3.8), yellowMat);
  body.position.y = 0.6;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.62, 2.02), yellowMat);
  cabin.position.set(0, 1.16, -0.18);
  const crown = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.14, 1.82), yellowMat);
  crown.position.set(0, 1.5, -0.18);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.36, 1.76), glassMat);
  glass.position.set(0, 1.16, -0.18);
  const band = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 3.82), blackMat);
  band.position.y = 0.56;
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 0.16), chromeMat);
  bumper.position.set(0, 0.36, 1.94);
  const beacon = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.14, 0.16),
    ctx.basicMat({ color: new THREE.Color(1.9, 1.35, 0.35), toneMapped: false })
  );
  beacon.position.set(0, 1.62, -0.1);
  const hlMat = ctx.basicMat({ color: new THREE.Color(1.85, 1.6, 0.85), toneMapped: false });
  [-0.56, 0.56].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 10), hlMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(hx, 0.64, 1.92);
    g.add(hl);
  });
  [[-0.8, 0.31, 1.2], [0.8, 0.31, 1.2], [-0.8, 0.31, -1.2], [0.8, 0.31, -1.2]].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.19, 12), tireMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, wy, wz);
    g.add(w);
  });
  g.add(body, cabin, crown, glass, band, bumper, beacon);
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  group.add(g);
  return g;
}

function makeCycleRickshaw(ctx, x, y, z, rotY = 0, hoodHex = 0xbe123c) {
  const { THREE, group } = ctx;
  const g = new THREE.Group();
  const metalMat = ctx.stdMat({ color: 0x1e293b, roughness: 0.45, metalness: 0.72 });
  const hoodMat = ctx.stdMat({ color: hoodHex, roughness: 0.72, metalness: 0.08 });
  const wheelMat = ctx.stdMat({ color: 0x0f172a, roughness: 0.85, metalness: 0.25 });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.48, 0.92), hoodMat);
  seat.position.set(0, 0.64, -0.35);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.76, 0.96), hoodMat);
  hood.position.set(0, 1.26, -0.45);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.45), metalMat);
  frame.position.set(0, 0.56, 0.42);
  const fork = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.88, 0.12), metalMat);
  fork.position.set(0, 0.76, 1.05);
  fork.rotation.x = -0.25;
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.06), metalMat);
  bar.position.set(0, 1.18, 0.94);

  [[-0.64, 0.42, -0.42], [0.64, 0.42, -0.42], [0, 0.38, 1.08]].forEach(([wx, wy, wz], idx) => {
    const r = idx === 2 ? 0.36 : 0.42;
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 6, 14), wheelMat);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(wx, wy, wz);
    g.add(wheel);
  });
  g.add(seat, hood, frame, fork, bar);
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  group.add(g);
  return g;
}

function makeScooter(ctx, x, y, z, rotY = 0, bodyHex = 0x38bdf8) {
  const { THREE, group } = ctx;
  const g = new THREE.Group();
  const bodyMat = ctx.stdMat({ color: bodyHex, roughness: 0.32, metalness: 0.46 });
  const darkMat = ctx.stdMat({ color: 0x0f172a, roughness: 0.65, metalness: 0.35 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 1.52), bodyMat);
  body.position.y = 0.46;
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.84, 0.22), bodyMat);
  stem.position.set(0, 0.8, 0.56);
  stem.rotation.x = -0.22;
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.07, 0.08), darkMat);
  handle.position.set(0, 1.18, 0.46);
  [0.54, -0.54].forEach((wz) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 10), darkMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(0, 0.2, wz);
    g.add(w);
  });
  g.add(body, stem, handle);
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  group.add(g);
  return g;
}

function makeAutoRickshaw(ctx, x, y, z, rotY = 0) {
  const { THREE, group } = ctx;
  const g = new THREE.Group();
  const greenMat = ctx.stdMat({ color: 0x15803d, roughness: 0.44, metalness: 0.3 });
  const yellowMat = ctx.stdMat({ color: 0xfacc15, roughness: 0.42, metalness: 0.2 });
  const tireMat = ctx.stdMat({ color: 0x111827, roughness: 0.9 });
  const shieldMat = ctx.stdMat({ color: 0x38bdf8, roughness: 0.18, metalness: 0.65 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.84, 2.2), greenMat);
  body.position.y = 0.66;
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.72, 1.88), yellowMat);
  canopy.position.set(0, 1.38, -0.1);
  const shield = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.54, 0.08), shieldMat);
  shield.position.set(0, 1.24, 0.92);
  const hl = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    ctx.basicMat({ color: new THREE.Color(1.85, 1.65, 0.85), toneMapped: false })
  );
  hl.position.set(0, 0.66, 1.12);
  [[-0.6, 0.25, -0.68], [0.6, 0.25, -0.68], [0, 0.25, 0.84]].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.16, 10), tireMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, wy, wz);
    g.add(w);
  });
  g.add(body, canopy, shield, hl);
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  group.add(g);
  return g;
}

function makeCableLine(ctx, p1, p2, sag = 1.2, wireHex = 0x1e293b) {
  const { THREE, group } = ctx;
  const pts = [];
  const segs = 12;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = p1[0] + (p2[0] - p1[0]) * u;
    const z = p1[2] + (p2[2] - p1[2]) * u;
    const y = p1[1] + (p2[1] - p1[1]) * u - Math.sin(u * Math.PI) * sag;
    pts.push(new THREE.Vector3(x, y, z));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = ctx.lineMat({ color: wireHex });
  const line = new THREE.Line(geo, mat);
  group.add(line);
  return line;
}

function makeLanternString(ctx, p1, p2, sag = 1.1, count = 8, colorHex = 0xf59e0b, intensity = 1.55, bulbRadius = 0.22) {
  const { THREE, group, lampMeshes, rng } = ctx;
  makeCableLine(ctx, p1, p2, sag, 0x1f1924);
  const bulbGeo = new THREE.SphereGeometry(bulbRadius, 8, 6);
  const col = new THREE.Color(colorHex).multiplyScalar(intensity);
  const bulbMat = ctx.basicMat({ color: col, toneMapped: false });

  for (let i = 1; i < count; i++) {
    const u = i / count;
    const x = p1[0] + (p2[0] - p1[0]) * u;
    const z = p1[2] + (p2[2] - p1[2]) * u;
    const y = p1[1] + (p2[1] - p1[1]) * u - Math.sin(u * Math.PI) * sag - bulbRadius * 0.9;
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(x, y, z);
    group.add(bulb);
    lampMeshes.push({ mesh: bulb, mat: bulbMat, baseScale: 1, baseCol: col.clone(), phase: rng() * Math.PI * 2, isSharedMat: true });
  }
}

function makeJharokhaBay(ctx, x, y, z, rotY, wallHex, whiteHex, latticeTex, width = 3.2, height = 3.4) {
  const { THREE, group } = ctx;
  const g = new THREE.Group();
  const wallMat = ctx.stdMat({ color: wallHex, roughness: 0.78, metalness: 0.04 });
  const whiteMat = ctx.stdMat({ color: whiteHex, roughness: 0.65, metalness: 0.04 });
  const latMat = ctx.stdMat({
    map: latticeTex,
    emissive: 0xf59e0b,
    emissiveMap: latticeTex,
    emissiveIntensity: 0.28,
    roughness: 0.72
  });

  // Corbel brackets under projecting bay
  [-width * 0.34, width * 0.34].forEach((bx) => {
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.95), whiteMat);
    br.position.set(bx, -height * 0.52, 0.42);
    g.add(br);
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(width + 0.32, 0.24, 1.38), whiteMat);
  base.position.set(0, -height * 0.38, 0.62);
  g.add(base);

  const bayBody = new THREE.Mesh(new THREE.BoxGeometry(width, height * 0.78, 1.18), latMat);
  bayBody.position.set(0, 0.06, 0.58);
  g.add(bayBody);

  // Curved bangla canopy eave
  const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.55, 0.26, 1.56), wallMat);
  roof.position.set(0, height * 0.48, 0.68);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(width + 0.62, 0.09, 1.6), whiteMat);
  trim.position.set(0, height * 0.58, 0.68);
  g.add(roof, trim);

  g.position.set(x, y, z);
  g.rotation.y = rotY;
  group.add(g);
  return g;
}

function makeSignBoard(ctx, x, y, z, rotY, w, h, title, sub, bg, fg, accent) {
  const { THREE, group } = ctx;
  const tex = createSignBoardTex(ctx, title, sub, bg, fg, accent);
  const mat = ctx.stdMat({
    map: tex,
    emissive: 0xffffff,
    emissiveMap: tex,
    emissiveIntensity: 0.48,
    roughness: 0.45
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.16), mat);
  sign.position.set(x, y, z);
  sign.rotation.y = rotY;
  group.add(sign);
  return sign;
}

function makeDistantRidge(ctx, z, height, colorHex, width = 128, seed = 42) {
  const { THREE, group } = ctx;
  const rng = makeRng(seed);
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, -2);
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = -width / 2 + u * width;
    const hill = Math.sin(u * Math.PI) * height * (0.45 + 0.55 * rng());
    shape.lineTo(x, Math.max(0.5, hill));
  }
  shape.lineTo(width / 2, -2);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  const mat = ctx.basicMat({ color: colorHex, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, -0.2, z);
  group.add(mesh);
  return mesh;
}

// =====================================================================
// THEME 1: Old Delhi — Chandni Chowk Haveli
// =====================================================================
function buildChandniChowk(ctx) {
  const { THREE, group, rng } = ctx;
  const redSand = '#8f3b2e';
  const buffSand = '#c27b56';
  const blueDoor = '#1d4ed8';

  const texSet = [
    createHaveliFacadeTex(ctx, buffSand, redSand, blueDoor, 101),
    createHaveliFacadeTex(ctx, redSand, '#e0a57c', blueDoor, 202),
    createHaveliFacadeTex(ctx, '#b36b48', '#7c2d23', '#1e40af', 303)
  ];
  const sandMat = ctx.stdMat({ color: 0x8f3b2e, roughness: 0.85, metalness: 0.05 });
  const buffMat = ctx.stdMat({ color: 0xc27b56, roughness: 0.84, metalness: 0.04 });

  // Tighter historic bazaar havelis flanking Left & Right + Rear (+Z)
  const havelis = [
    [-22.5, -24, 9.5, 16.5, 11.5], [-22.5, -10.5, 9.5, 14.5, 12.0], [-22.5, 3.5, 9.5, 17.5, 12.0], [-23.0, 17.5, 10.0, 14.0, 11.5],
    [22.5, -24, 9.5, 15.5, 11.5], [22.5, -10.5, 9.5, 18.0, 12.0], [22.5, 3.5, 9.5, 15.0, 12.0], [23.0, 17.5, 10.0, 16.5, 11.5],
    [-16.5, -31.5, 11.5, 15.5, 9.5], [16.5, -31.5, 11.5, 15.8, 9.5],
    [-19, 32, 12, 15, 10], [-4, 34, 13, 17, 10], [11, 33, 12, 14.5, 10], [24, 32, 11, 16, 10]
  ];
  havelis.forEach(([bx, bz, bw, bh, bd], idx) => {
    const tex = texSet[idx % texSet.length];
    const mat = ctx.stdMat({
      map: tex.albedo,
      emissive: 0xffffff,
      emissiveMap: tex.emissive,
      emissiveIntensity: 0.56,
      roughness: 0.86,
      metalness: 0.04
    });
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
    b.position.set(bx, bh / 2 - 0.06, bz);
    group.add(b);
    // Projecting eaves/parapet coping
    const eave = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.7, 0.45, bd + 0.7), idx % 2 === 0 ? sandMat : buffMat);
    eave.position.set(bx, bh - 0.2, bz);
    group.add(eave);
    // Corner sandstone chhatris on select flanking havelis
    if (idx < 8 && idx % 2 === 0) {
      makeChhatri(ctx, bx + (bx < 0 ? bw * 0.34 : -bw * 0.34), bh - 0.06, bz, 0.72, 0xc27b56, 0x8f3b2e);
    }
  });

  // Dramatic -Z Vista: Red Sandstone Mughal Fort Gatehouse + 3 Ivory Onion Domes + Minarets!
  makeDistantRidge(ctx, -62, 11.5, 0x2a1822, 140, 29);
  const fortWall = new THREE.Mesh(new THREE.BoxGeometry(36, 9.6, 4.2), sandMat);
  fortWall.position.set(0, 4.7, -40.5);
  group.add(fortWall);
  // Central tall Lahori-style arch bastion
  const gate = new THREE.Mesh(new THREE.BoxGeometry(14.5, 12.2, 5.2), sandMat);
  gate.position.set(0, 6.0, -39.2);
  group.add(gate);
  const archVoid = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 7.6, 0.6),
    ctx.stdMat({ color: 0x201012, emissive: 0x7c2d12, emissiveIntensity: 0.42, roughness: 0.9 })
  );
  archVoid.position.set(0, 3.8, -36.5);
  group.add(archVoid);
  // Scalloped red sandstone parapet merlons
  for (let mx = -17; mx <= 17; mx += 2.2) {
    const merlon = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.35, 4), buffMat);
    merlon.rotation.y = Math.PI / 4;
    merlon.position.set(mx, 10.1, -38.5);
    group.add(merlon);
  }
  // 3 Grand marble onion domes rising visibly above scoreboard!
  makeOnionDome(ctx, 0, 12.1, -39.5, 3.1, 4.9, 0xf6efe2, 0xfacc15);
  makeOnionDome(ctx, -11.8, 9.5, -40.5, 2.35, 3.8, 0xf3ead8, 0xfacc15);
  makeOnionDome(ctx, 11.8, 9.5, -40.5, 2.35, 3.8, 0xf3ead8, 0xfacc15);
  // Flanking corner minarets
  [-21.5, 21.5].forEach((mx) => {
    const min = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 16.5, 10), sandMat);
    min.position.set(mx, 8.2, -39.5);
    group.add(min);
    makeChhatri(ctx, mx, 16.4, -39.5, 0.68, 0xf5efe6, 0xf5efe6);
  });

  // Original fictional bazaar signboards along flank walls
  makeSignBoard(ctx, -17.5, 5.2, -10.5, Math.PI / 2, 5.4, 1.3, 'CHANDNI CHAI', 'EST. 1954 · SPICE TEA', '#7c2d12', '#fef3c7', '#f59e0b');
  makeSignBoard(ctx, 17.5, 5.4, -10.5, -Math.PI / 2, 5.4, 1.3, 'PURANI SWEETS', 'JALEBI & RABRI', '#1e3a8a', '#fef9c3', '#facc15');
  makeSignBoard(ctx, -17.5, 5.0, 3.5, Math.PI / 2, 5.0, 1.25, 'SHAHI KITES', 'GULLY SPECIALS', '#9f1239', '#fff7ed', '#fbbf24');
  makeSignBoard(ctx, 17.5, 5.0, 3.5, -Math.PI / 2, 5.0, 1.25, 'GALI MASALA', 'HERITAGE SPICES', '#14532d', '#fef3c7', '#f59e0b');

  // Overhead crisscrossing bazaar lane wires (behind far cage z < -15 & along side lanes!)
  makeCableLine(ctx, [-18, 10.6, -18.5], [18, 10.9, -18.5], 1.15, 0x1a151b);
  makeCableLine(ctx, [-18, 11.4, -22.5], [18, 10.4, -20.2], 1.45, 0x1a151b);
  makeCableLine(ctx, [-18, 9.8, -26.8], [18, 11.1, -24.5], 1.35, 0x1a151b);
  makeCableLine(ctx, [-18, 11.0, 22.0], [18, 10.7, 22.0], 1.2, 0x1a151b);
  // Warm amber bazaar lanterns strung across -Z corridor (high & framing scoreboard) & side alleys
  makeLanternString(ctx, [-18, 10.4, -17.6], [18, 10.4, -17.6], 1.1, 10, 0xf59e0b, 1.75, 0.25);
  makeLanternString(ctx, [-17.6, 8.8, -14.5], [-17.6, 8.8, 11.5], 0.9, 8, 0xfb923c, 1.65, 0.22);
  makeLanternString(ctx, [17.6, 8.8, -14.5], [17.6, 8.8, 11.5], 0.9, 8, 0xfb923c, 1.65, 0.22);

  // Foreground street/courtyard props cleanly outside cage (|x| > 11.5)
  makeCycleRickshaw(ctx, -13.6, -0.05, -6.2, 0.35, 0xbe123c);
  makeCycleRickshaw(ctx, 13.7, -0.05, 5.2, -2.55, 0x1d4ed8);
  makeAutoRickshaw(ctx, 13.6, -0.05, -6.8, -0.45);
  makeScooter(ctx, -13.2, -0.05, 5.4, 0.9, 0xd97706);

  // Courtyard neem/peepal foliage & terracotta planters
  makeCanopyTree(ctx, -15.6, -0.05, -18.2, 0.85, 0x3b261d, [0x1c4a26, 0x265c2e, 0x3f6212], false);
  makeCanopyTree(ctx, 15.6, -0.05, -18.2, 0.9, 0x3b261d, [0x1c4a26, 0x265c2e, 0x3f6212], false);
  [[-12.2, -16.8], [12.2, -16.8], [-12.2, 16.5], [12.2, 16.5]].forEach(([px, pz]) => {
    makePlanter(ctx, px, -0.05, pz, 0x9a3412, 0x166534, 0.95);
  });

  // Subtle heritage bollards outside corners
  const bolMat = ctx.stdMat({ color: 0x8f3b2e, roughness: 0.7 });
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.85, 8), bolMat);
    b.position.set(i < 2 ? -11.4 : 11.4, 0.38, i % 2 === 0 ? -15.4 : 15.4);
    group.add(b);
  }
  void rng;
}

// =====================================================================
// THEME 2: Mumbai — Dadar / Marine Drive Terrace
// =====================================================================
function buildMumbaiChawl(ctx) {
  const { THREE, group, lampMeshes, rng } = ctx;
  const decoPalettes = [
    ['#f3ebd8', '#d9ceb8'], // cream
    ['#b8e6d5', '#7bbfa6'], // mint
    ['#f2a799', '#d17869'], // coral
    ['#e8dec7', '#89c4b0']  // cream-mint
  ];
  const texSet = decoPalettes.map(([b, t], i) => createArtDecoFacadeTex(ctx, b, t, 401 + i * 73));

  // Art Deco chawl/apartments flanking Left, Right & Rear (+Z), leaving grand -Z SEA OPENING!
  const buildings = [
    [-25.5, -24, 11.0, 21.0, 12.0], [-26.0, -9.0, 11.5, 24.5, 12.5], [-25.5, 7.0, 11.0, 19.5, 12.0], [-25.5, 22.0, 11.5, 22.0, 11.5],
    [25.5, -24, 11.0, 22.0, 12.0], [26.0, -9.0, 11.5, 19.5, 12.5], [25.5, 7.0, 11.0, 25.0, 12.0], [25.5, 22.0, 11.5, 20.5, 11.5],
    [-19, 32.5, 12.5, 19.0, 10.5], [-4, 34.0, 13.0, 22.5, 10.5], [12, 33.0, 12.0, 18.5, 10.5], [25, 32.5, 11.5, 20.0, 10.5]
  ];
  const trimMat = ctx.stdMat({ color: 0xe2e8f0, roughness: 0.72, metalness: 0.1 });
  const tankMat = ctx.stdMat({ color: 0x0284c7, roughness: 0.45, metalness: 0.14 });

  buildings.forEach(([bx, bz, bw, bh, bd], idx) => {
    const tex = texSet[idx % texSet.length];
    const mat = ctx.stdMat({
      map: tex.albedo,
      emissive: 0xffffff,
      emissiveMap: tex.emissive,
      emissiveIntensity: 0.50,
      roughness: 0.80,
      metalness: 0.06
    });
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
    b.position.set(bx, bh / 2 - 0.06, bz);
    group.add(b);
    // Art Deco rounded rooftop step crown
    const step = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.56, 1.8, bd * 0.56), trimMat);
    step.position.set(bx, bh + 0.8, bz);
    group.add(step);
    // Overhead blue terrace water tank
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.8, 10), tankMat);
    tank.position.set(bx + (idx % 2 === 0 ? 2.1 : -2.1), bh + 0.82, bz + 1.5);
    group.add(tank);
  });

  // Dramatic -Z Vista: Arabian Sea Plane + Curved Amber "Queen's Necklace" Coastal Arc!
  const seawallCurb = new THREE.Mesh(
    new THREE.BoxGeometry(58, 0.92, 0.95),
    ctx.stdMat({ color: 0x334155, roughness: 0.78, metalness: 0.16 })
  );
  seawallCurb.position.set(0, 0.40, -19.35);
  group.add(seawallCurb);
  const waterTex = createWaterTex(ctx, '#06142e', '#0e2956', '#38bdf8', 555);
  const seaMat = ctx.stdMat({
    map: waterTex.albedo,
    bumpMap: waterTex.bump,
    bumpScale: 0.06,
    color: 0x1e40af,
    emissive: 0x08193a,
    emissiveIntensity: 0.48,
    roughness: 0.18,
    metalness: 0.72
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(176, 86, 1, 1), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, 0.10, -62.5); // starts cleanly past -Z parapet (-19.5) and ABOVE concrete deck (-0.06)!
  group.add(sea);
  ctx.setWaterMesh(sea, waterTex);

  // Distant headland silhouette framing the western (left) side of the bay
  const headland = makeDistantRidge(ctx, -84, 12.5, 0x0a1326, 72, 77);
  headland.position.x = -26;
  // Subtle twinkling headland skyline specks
  const speckGeo = new THREE.SphereGeometry(0.32, 6, 5);
  const speckMat = ctx.basicMat({ color: new THREE.Color(1.9, 1.35, 0.55), toneMapped: false });
  for (let i = 0; i < 18; i++) {
    const sp = new THREE.Mesh(speckGeo, speckMat);
    sp.position.set(-46 + rng() * 34, 1.6 + rng() * 6.8, -81.5);
    group.add(sp);
  }

  // Curved Queen's Necklace promenade seawall & 34 glowing amber coastal lamps!
  const wallMat = ctx.stdMat({ color: 0x1e293b, roughness: 0.85, metalness: 0.18 });
  const lampPoleMat = ctx.stdMat({ color: 0x334155, roughness: 0.6, metalness: 0.55 });
  const lampCol = new THREE.Color(2.1, 1.35, 0.42);
  const lampMat = ctx.basicMat({ color: lampCol, toneMapped: false });
  const reflTex = createGlowDotTex(ctx, 'rgba(255,210,110,0.85)', 'rgba(245,158,11,0.22)');
  const reflMat = ctx.basicMat({ map: reflTex, transparent: true, depthWrite: false, opacity: 0.72, blending: THREE.AdditiveBlending });
  const bulbGeo = new THREE.SphereGeometry(0.42, 8, 6);
  const reflGeo = new THREE.PlaneGeometry(2.6, 5.2);

  const arcCount = 34;
  for (let i = 0; i < arcCount; i++) {
    const u = i / (arcCount - 1);
    const ang = -Math.PI * 0.82 + u * Math.PI * 0.64; // sweeps cleanly behind & flanking scoreboard!
    const lx = Math.cos(ang) * 58;
    const lz = -24 + Math.sin(ang) * 44; // curves from (±49, -47) to (0, -68)
    const seg = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.35, 1.4), wallMat);
    seg.position.set(lx, 0.72, lz);
    seg.lookAt(0, 0.72, -24);
    group.add(seg);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 4.9, 6), lampPoleMat);
    pole.position.set(lx, 3.3, lz);
    group.add(pole);

    const bulb = new THREE.Mesh(bulbGeo, lampMat);
    bulb.position.set(lx, 5.95, lz);
    group.add(bulb);
    lampMeshes.push({ mesh: bulb, mat: lampMat, baseScale: 1, baseCol: lampCol.clone(), phase: i * 0.28, isSharedMat: true });

    // Amber reflection streak on water surface directly in front of seawall
    const rf = new THREE.Mesh(reflGeo, reflMat);
    rf.rotation.x = -Math.PI / 2;
    rf.position.set(lx * 0.94, 0.15, lz + 3.6);
    group.add(rf);
  }

  // Original coastal signboards flanking terrace
  makeSignBoard(ctx, -19.8, 6.2, -9.0, Math.PI / 2, 5.6, 1.35, 'MARINE CHAI', 'SEA-FACING CUTTING', '#0f172a', '#bae6fd', '#facc15');
  makeSignBoard(ctx, 19.8, 6.2, -9.0, -Math.PI / 2, 5.6, 1.35, 'DADAR BAKERY', 'BRUN MASKA & BUNS', '#7f1d1d', '#fef3c7', '#fbbf24');

  // Swaying Coconut Palms framing terrace & sea view!
  makeCoconutPalm(ctx, -13.8, -0.05, -21.2, 11.4, 2.2, 0.4, 0x14532d);
  makeCoconutPalm(ctx, -16.8, -0.05, -24.5, 13.0, 2.5, 0.85, 0x166534);
  makeCoconutPalm(ctx, 13.8, -0.05, -21.0, 11.8, 2.1, 2.5, 0x14532d);
  makeCoconutPalm(ctx, 17.2, -0.05, -24.8, 12.6, 2.4, 2.1, 0x15803d);
  makeCoconutPalm(ctx, -15.8, -0.05, 8.6, 10.6, 1.8, 0.2, 0x166534);
  makeCoconutPalm(ctx, 16.0, -0.05, 8.0, 10.9, 1.9, 2.9, 0x14532d);

  // Subtle side terrace fairy lights (coastal breeze warm contrast)
  makeLanternString(ctx, [-19.4, 7.6, -15.0], [-19.4, 7.6, 11.0], 0.85, 8, 0xfde68a, 1.45, 0.18);
  makeLanternString(ctx, [19.4, 7.6, -15.0], [19.4, 7.6, 11.0], 0.85, 8, 0xfde68a, 1.45, 0.18);

  // Iconic kaali-peeli black-and-yellow Mumbai cab + parked scooter outside side netting
  makeKaaliPeeliTaxi(ctx, -13.6, -0.05, -5.8, 0.18);
  makeScooter(ctx, 13.4, -0.05, 5.2, -0.65, 0x38bdf8);
  makeAutoRickshaw(ctx, 13.6, -0.05, -6.4, -0.35);

  // Wet rooftop monsoon puddle sheen patches outside cage apron
  const puddleMat = ctx.stdMat({ color: 0x0b1a36, roughness: 0.08, metalness: 0.88, transparent: true, opacity: 0.72 });
  [[-12.6, 1.4, 3.2, 2.1], [12.4, -1.8, 3.0, 2.4], [-11.8, -16.8, 4.2, 2.0], [11.6, -16.8, 3.8, 1.8]].forEach(([px, pz, rw, rd]) => {
    const p = new THREE.Mesh(new THREE.CircleGeometry(1, 14), puddleMat);
    p.rotation.x = -Math.PI / 2;
    p.scale.set(rw * 0.5, rd * 0.5, 1);
    p.position.set(px, -0.045, pz);
    group.add(p);
  });
}

// =====================================================================
// THEME 3: Jaipur — Pink City Courtyard
// =====================================================================
function buildJaipurPink(ctx) {
  const { THREE, group } = ctx;
  const pinkA = '#d97c6c';
  const pinkB = '#c8645c';
  const whiteHex = '#fff7ed';
  const texSet = [
    createPinkCityFacadeTex(ctx, pinkA, 601),
    createPinkCityFacadeTex(ctx, pinkB, 607),
    createPinkCityFacadeTex(ctx, '#d46e63', 613)
  ];
  const latticeTex = createLatticeJharokhaTex(ctx, pinkA);
  const pinkMat = ctx.stdMat({ color: 0xd97c6c, roughness: 0.82, metalness: 0.04 });
  const deepPinkMat = ctx.stdMat({ color: 0xc8645c, roughness: 0.82, metalness: 0.04 });
  const whiteMat = ctx.stdMat({ color: 0xfff7ed, roughness: 0.72, metalness: 0.04 });

  // Courtyard flanking Pink City mansions
  const mansions = [
    [-23.5, -24, 10.5, 16.0, 11.5], [-23.5, -10.5, 10.5, 15.0, 12.0], [-23.5, 3.5, 10.5, 17.0, 12.0], [-24.0, 18.0, 11.0, 14.5, 11.5],
    [23.5, -24, 10.5, 16.5, 11.5], [23.5, -10.5, 10.5, 15.5, 12.0], [23.5, 3.5, 10.5, 17.5, 12.0], [24.0, 18.0, 11.0, 15.0, 11.5],
    [-19, 32.5, 12, 15.5, 10], [-4, 34, 13, 17.0, 10], [11, 33, 12, 15.0, 10], [24, 32.5, 11, 16.0, 10]
  ];
  mansions.forEach(([bx, bz, bw, bh, bd], idx) => {
    const tex = texSet[idx % texSet.length];
    const mat = ctx.stdMat({
      map: tex.albedo,
      emissive: 0xffffff,
      emissiveMap: tex.emissive,
      emissiveIntensity: 0.56,
      roughness: 0.82,
      metalness: 0.04
    });
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
    b.position.set(bx, bh / 2 - 0.06, bz);
    group.add(b);
    // White-trimmed scalloped parapet
    const trim = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.45, 0.36, bd + 0.45), whiteMat);
    trim.position.set(bx, bh, bz);
    group.add(trim);
    const step = idx % 2 === 0 ? pinkMat : deepPinkMat;
    for (let s = -1; s <= 1; s++) {
      const scallop = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.38, 10), step);
      scallop.rotation.x = Math.PI / 2;
      scallop.position.set(bx + (bx < 0 ? bw * 0.46 : -bw * 0.46), bh + 0.45, bz + s * 2.8);
      group.add(scallop);
    }
    // Overhanging jharokha lattice balconies facing the pitch!
    if (idx < 8) {
      const jx = bx + (bx < 0 ? bw / 2 : -bw / 2);
      const jRot = bx < 0 ? Math.PI / 2 : -Math.PI / 2;
      makeJharokhaBay(ctx, jx, bh * 0.56, bz, jRot, pinkA, whiteHex, latticeTex, 3.4, 3.2);
    }
    // Sandstone chhatri turret on corner roofs
    if (idx === 0 || idx === 2 || idx === 4 || idx === 6) {
      makeChhatri(ctx, bx + (bx < 0 ? bw * 0.25 : -bw * 0.25), bh + 0.1, bz - 2.4, 0.88, 0xd97c6c, 0xfff7ed);
    }
  });

  // Dramatic -Z Vista: Honeycomb Pink Palace Screen Facade + 3 Chhatri Domes + Aravalli Ridge!
  makeDistantRidge(ctx, -64, 13.5, 0x3a1c30, 136, 91);
  const palaceMat = ctx.stdMat({
    map: texSet[0].albedo,
    emissive: 0xffffff,
    emissiveMap: texSet[0].emissive,
    emissiveIntensity: 0.62,
    roughness: 0.80
  });
  const screenWall = new THREE.Mesh(new THREE.BoxGeometry(38, 12.2, 3.6), palaceMat);
  screenWall.position.set(0, 6.0, -40.5);
  group.add(screenWall);
  const screenTrim = new THREE.Mesh(new THREE.BoxGeometry(38.6, 0.45, 4.0), whiteMat);
  screenTrim.position.set(0, 12.2, -40.5);
  group.add(screenTrim);

  // Semi-octagonal projecting jharokha bays across the palace screen!
  [-13.5, -6.8, 0, 6.8, 13.5].forEach((px, i) => {
    makeJharokhaBay(ctx, px, 7.6 + (i % 2 === 0 ? 1.2 : 0), -38.7, 0, pinkB, whiteHex, latticeTex, 3.8, 3.4);
  });
  // Crowning central + flanking sandstone chhatris rising above scoreboard
  makeChhatri(ctx, 0, 12.3, -40.2, 1.32, 0xc8645c, 0xfff7ed);
  makeChhatri(ctx, -12.6, 12.3, -40.2, 1.05, 0xd97c6c, 0xfff7ed);
  makeChhatri(ctx, 12.6, 12.3, -40.2, 1.05, 0xd97c6c, 0xfff7ed);

  // Fictional courtyard signboards
  makeSignBoard(ctx, -18.0, 5.4, -10.5, Math.PI / 2, 5.4, 1.3, 'KITE PALACE', 'ROOFTOP COURTYARD', '#881337', '#fff7ed', '#fbbf24');
  makeSignBoard(ctx, 18.0, 5.4, -10.5, -Math.PI / 2, 5.4, 1.3, 'PINK ARCH CHAI', 'SAFFRON KULHAD', '#9a3412', '#fff7ed', '#facc15');

  // Warm marigold & amber lantern garlands across flanks & -Z upper arch
  makeLanternString(ctx, [-18.5, 10.6, -18.5], [18.5, 10.6, -18.5], 1.2, 12, 0xf97316, 1.8, 0.24);
  makeLanternString(ctx, [-18.0, 11.4, -23.0], [18.0, 11.4, -23.0], 1.0, 12, 0xfacc15, 1.75, 0.22);
  makeLanternString(ctx, [-18.0, 8.8, -14.8], [-18.0, 8.8, 12.0], 0.9, 9, 0xf97316, 1.65, 0.22);
  makeLanternString(ctx, [18.0, 8.8, -14.8], [18.0, 8.8, 12.0], 0.9, 9, 0xfacc15, 1.65, 0.22);

  // Courtyard palms, sandstone planters & parked vehicles
  makeCoconutPalm(ctx, -15.5, -0.05, -20.5, 10.2, 1.4, 0.6, 0x1e5c32);
  makeCoconutPalm(ctx, 15.5, -0.05, -20.5, 10.6, 1.5, 2.5, 0x1e5c32);
  makeScooter(ctx, -13.5, -0.05, -6.2, 0.52, 0xf97316);
  makeAutoRickshaw(ctx, 13.7, -0.05, -6.5, -0.45);
  makeCycleRickshaw(ctx, -13.6, -0.05, 5.6, 2.6, 0xe11d48);
  [[-12.2, -16.8], [12.2, -16.8], [-12.2, 16.6], [12.2, 16.6], [-12.8, 0], [12.8, 0]].forEach(([px, pz]) => {
    makePlanter(ctx, px, -0.05, pz, 0xc8645c, 0x15803d, 1.05);
  });
  // Warm flanking courtyard diya pedestal lamps outside cage corners
  const pedMat = ctx.stdMat({ color: 0xc8645c, roughness: 0.72, metalness: 0.06 });
  const flameMat = ctx.basicMat({ color: new THREE.Color(2.0, 1.35, 0.35), toneMapped: false });
  [[-11.2, -15.4], [11.2, -15.4]].forEach(([dx, dz]) => {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.05, 8), pedMat);
    ped.position.set(dx, 0.48, dz);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.18, 0.22, 8), whiteMat);
    bowl.position.set(dx, 1.08, dz);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), flameMat);
    glow.position.set(dx, 1.24, dz);
    group.add(ped, bowl, glow);
  });
}

// =====================================================================
// THEME 4: Bengaluru — Indiranagar Dusk Turf
// =====================================================================
function buildBengaluruTurf(ctx) {
  const { THREE, group } = ctx;
  const brickA = '#7c3f2c';
  const granite = '#475569';
  const texSet = [
    createBrickJaliFacadeTex(ctx, brickA, granite, 701),
    createBrickJaliFacadeTex(ctx, '#6e3828', '#334155', 709),
    createBrickJaliFacadeTex(ctx, '#874834', '#475569', 719)
  ];
  const graniteMat = ctx.stdMat({ color: 0x475569, roughness: 0.85, metalness: 0.14 });
  const timberMat = ctx.stdMat({ color: 0x5c3a21, roughness: 0.78, metalness: 0.04 });
  const darkSteelMat = ctx.stdMat({ color: 0x0f172a, roughness: 0.45, metalness: 0.75 });

  // Modernist Indiranagar brick-and-granite café/studio buildings flanking sides & rear
  const buildings = [
    [-24.5, -23.5, 10.5, 15.5, 12.0], [-25.0, -9.0, 10.5, 17.5, 12.5], [-24.5, 6.0, 10.5, 14.5, 12.0], [-25.0, 21.0, 11.0, 16.0, 11.5],
    [24.5, -23.5, 10.5, 16.5, 12.0], [25.0, -9.0, 10.5, 15.0, 12.5], [24.5, 6.0, 10.5, 18.0, 12.0], [25.0, 21.0, 11.0, 14.5, 11.5],
    [-19, 32.5, 12, 16, 10.5], [-4, 34.0, 13, 18.5, 10.5], [12, 33.0, 12, 15.5, 10.5], [25, 32.5, 11, 16.5, 10.5]
  ];
  buildings.forEach(([bx, bz, bw, bh, bd], idx) => {
    const tex = texSet[idx % texSet.length];
    const mat = ctx.stdMat({
      map: tex.albedo,
      emissive: 0xffffff,
      emissiveMap: tex.emissive,
      emissiveIntensity: 0.58,
      roughness: 0.84,
      metalness: 0.08
    });
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
    b.position.set(bx, bh / 2 - 0.06, bz);
    group.add(b);
    // Clean granite slab overhang & timber pergola accent
    const slab = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.9, 0.55, bd + 0.9), graniteMat);
    slab.position.set(bx, bh, bz);
    group.add(slab);
  });

  // Dramatic -Z Vista: Lush Dusk Park Ridge + Elevated Concrete Metro Viaduct + Gliding Train!
  makeDistantRidge(ctx, -60, 14.5, 0x0b2220, 132, 33);
  const viaduct = new THREE.Mesh(new THREE.BoxGeometry(92, 1.45, 3.6), graniteMat);
  viaduct.position.set(0, 7.6, -42.5);
  group.add(viaduct);
  const vRail = new THREE.Mesh(new THREE.BoxGeometry(92, 0.45, 0.25), darkSteelMat);
  vRail.position.set(0, 8.55, -40.8);
  group.add(vRail);
  for (let px = -36; px <= 36; px += 12) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.4, 7.6, 2.2), graniteMat);
    pier.position.set(px, 3.7, -42.5);
    group.add(pier);
  }
  // Animated sleek twilight metro train gliding cleanly behind scoreboard & trees!
  const trainGrp = new THREE.Group();
  const bodyMat = ctx.stdMat({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.58 });
  const accentMat = ctx.stdMat({ color: 0x10b981, roughness: 0.35, metalness: 0.35 });
  const winMat = ctx.basicMat({ color: new THREE.Color(0.85, 1.9, 1.75), toneMapped: false });
  for (let c = 0; c < 4; c++) {
    const carX = (c - 1.5) * 6.4;
    const car = new THREE.Mesh(new THREE.BoxGeometry(5.9, 2.1, 2.1), bodyMat);
    car.position.set(carX, 9.38, -42.2);
    const band = new THREE.Mesh(new THREE.BoxGeometry(5.94, 0.36, 2.14), accentMat);
    band.position.set(carX, 8.68, -42.2);
    const win = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.72, 2.16), winMat);
    win.position.set(carX, 9.61, -42.2);
    trainGrp.add(car, band, win);
  }
  group.add(trainGrp);
  ctx.setMovingProp(trainGrp, (t) => {
    trainGrp.position.x = ((t * 5.2 + 28) % 92) - 46;
  });

  // Fairy-light timber pergolas lining left & right edges outside cage (|x| = 12.6..17.4)
  [-15.2, 15.2].forEach((px) => {
    const outerX = px < 0 ? px - 2.2 : px + 2.2;
    const innerX = px < 0 ? px + 2.0 : px - 2.0;
    for (let pz = -13.5; pz <= 11.5; pz += 6.2) {
      const postA = new THREE.Mesh(new THREE.BoxGeometry(0.24, 5.2, 0.24), darkSteelMat);
      postA.position.set(outerX, 2.55, pz);
      const postB = new THREE.Mesh(new THREE.BoxGeometry(0.24, 5.2, 0.24), darkSteelMat);
      postB.position.set(innerX, 2.55, pz);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(outerX - innerX) + 0.5, 0.2, 0.22), timberMat);
      beam.position.set(px, 5.2, pz);
      group.add(postA, postB, beam);
    }
    // Delicate fairy-light strings zigzagging along pergola top!
    makeLanternString(ctx, [innerX, 5.25, -13.5], [outerX, 5.25, -7.2], 0.35, 7, 0xfef08a, 1.5, 0.12);
    makeLanternString(ctx, [outerX, 5.25, -7.2], [innerX, 5.25, -1.0], 0.35, 7, 0xa7f3d0, 1.45, 0.12);
    makeLanternString(ctx, [innerX, 5.25, -1.0], [outerX, 5.25, 5.2], 0.35, 7, 0xfef08a, 1.5, 0.12);
    makeLanternString(ctx, [outerX, 5.25, 5.2], [innerX, 5.25, 11.4], 0.35, 7, 0xa7f3d0, 1.45, 0.12);
  });

  // Café Signboards
  makeSignBoard(ctx, -19.0, 5.8, -9.0, Math.PI / 2, 5.6, 1.35, 'ROAST & BOUNCE', 'FILTER COFFEE CLUB', '#1c1917', '#ecfdf5', '#34d399');
  makeSignBoard(ctx, 19.0, 5.8, -9.0, -Math.PI / 2, 5.6, 1.35, 'INDIRA BREWS', 'CRAFT ROASTERY', '#292524', '#fef3c7', '#f59e0b');

  // Lush overhanging Rain-Tree Canopies cradling the dusk turf!
  makeCanopyTree(ctx, -15.6, -0.05, -20.5, 1.15, 0x362820, [0x0f3f26, 0x14532d, 0x166534], true);
  makeCanopyTree(ctx, 15.6, -0.05, -20.5, 1.18, 0x362820, [0x0f3f26, 0x14532d, 0x166534], true);
  makeCanopyTree(ctx, -17.6, -0.05, -3.5, 1.05, 0x362820, [0x0f3f26, 0x166534, 0x15803d], true);
  makeCanopyTree(ctx, 17.6, -0.05, 4.5, 1.08, 0x362820, [0x0f3f26, 0x166534, 0x15803d], true);
  makeCanopyTree(ctx, -16.8, -0.05, 18.8, 0.96, 0x362820, [0x0f3f26, 0x14532d, 0x166534], true);

  // Urban cafe planters & parked scooters / EV-style green auto
  makeScooter(ctx, -13.6, -0.05, -5.8, 0.42, 0x10b981);
  makeScooter(ctx, 13.6, -0.05, 5.2, -0.68, 0xe2e8f0);
  makeAutoRickshaw(ctx, 13.6, -0.05, -6.4, -0.32);
  [[-12.2, -16.6], [12.2, -16.6], [-12.2, 16.5], [12.2, 16.5]].forEach(([px, pz]) => {
    makePlanter(ctx, px, -0.05, pz, 0x475569, 0x15803d, 1.15);
  });
}

// =====================================================================
// THEME 5: Kolkata — North Para Courtyard
// =====================================================================
function buildKolkataPara(ctx) {
  const { THREE, group } = ctx;
  const ochre = '#d9a13b';
  const red = '#9f2323';
  const tealShutter = '#0f766e';
  const texSet = [
    createColonialParaFacadeTex(ctx, ochre, tealShutter, 801),
    createColonialParaFacadeTex(ctx, red, tealShutter, 811),
    createColonialParaFacadeTex(ctx, '#cc9030', '#115e59', 821)
  ];
  const darkSteelMat = ctx.stdMat({ color: 0x1f2937, roughness: 0.55, metalness: 0.65 });
  const corniceOchre = ctx.stdMat({ color: 0xb57d24, roughness: 0.85, metalness: 0.04 });
  const corniceRed = ctx.stdMat({ color: 0x7f1d1d, roughness: 0.85, metalness: 0.04 });

  // Heritage North Para colonial mansions flanking sides & rear (+Z), opening to bridge/river vista!
  const buildings = [
    [-23.5, -24, 10.5, 16.0, 11.5], [-23.5, -10.5, 10.5, 18.0, 12.0], [-23.5, 3.5, 10.5, 15.0, 12.0], [-24.0, 18.0, 11.0, 16.5, 11.5],
    [23.5, -24, 10.5, 17.0, 11.5], [23.5, -10.5, 10.5, 15.5, 12.0], [23.5, 3.5, 10.5, 17.5, 12.0], [24.0, 18.0, 11.0, 14.5, 11.5],
    [-19, 32.5, 12, 15.5, 10], [-4, 34, 13, 17.5, 10], [11, 33, 12, 15.0, 10], [24, 32.5, 11, 16.5, 10]
  ];
  buildings.forEach(([bx, bz, bw, bh, bd], idx) => {
    const tex = texSet[idx % texSet.length];
    const mat = ctx.stdMat({
      map: tex.albedo,
      emissive: 0xffffff,
      emissiveMap: tex.emissive,
      emissiveIntensity: 0.56,
      roughness: 0.84,
      metalness: 0.04
    });
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
    b.position.set(bx, bh / 2 - 0.06, bz);
    group.add(b);
    // Classical parapet balustrade ledge
    const cap = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.65, 0.45, bd + 0.65), idx % 2 === 0 ? corniceOchre : corniceRed);
    cap.position.set(bx, bh, bz);
    group.add(cap);
    // Subtle arched veranda projection ledge
    if (idx < 8) {
      const sideX = bx + (bx < 0 ? bw / 2 + 0.4 : -bw / 2 - 0.4);
      const veranda = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.25, bd * 0.78), idx % 2 === 0 ? corniceOchre : corniceRed);
      veranda.position.set(sideX, bh * 0.36, bz);
      group.add(veranda);
    }
  });

  // Dramatic -Z Vista: River Reflection + Iconic Steel Cantilever Truss Bridge Silhouette!
  const ghatRail = new THREE.Mesh(
    new THREE.BoxGeometry(56, 0.88, 0.85),
    ctx.stdMat({ color: 0x4b5563, roughness: 0.84, metalness: 0.12 })
  );
  ghatRail.position.set(0, 0.38, -19.8);
  group.add(ghatRail);
  const waterTex = createWaterTex(ctx, '#0b1624', '#162c42', '#eab308', 909);
  const riverMat = ctx.stdMat({
    map: waterTex.albedo,
    bumpMap: waterTex.bump,
    bumpScale: 0.05,
    color: 0x1e3a5f,
    emissive: 0x111827,
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.65
  });
  const river = new THREE.Mesh(new THREE.PlaneGeometry(168, 72, 1, 1), riverMat);
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, 0.09, -56);
  group.add(river);
  ctx.setWaterMesh(river, waterTex);

  // Cantilever Steel Bridge at z = -54 (visible wide above scoreboard!)
  const bridgeGrp = new THREE.Group();
  const bridgeMat = ctx.stdMat({ color: 0x334155, emissive: 0x1e293b, emissiveIntensity: 0.35, roughness: 0.55, metalness: 0.72 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(88, 0.85, 3.2), bridgeMat);
  deck.position.set(0, 4.4, -54);
  bridgeGrp.add(deck);
  // Twin iconic steel truss towers at x = ±18.5
  [-18.5, 18.5].forEach((tx) => {
    const towerL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 13.8, 1.4), bridgeMat);
    towerL.position.set(tx, 10.6, -53.2);
    const towerR = towerL.clone();
    towerR.position.z = -54.8;
    const cross = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 2.8), bridgeMat);
    cross.position.set(tx, 16.5, -54);
    bridgeGrp.add(towerL, towerR, cross);
    // Glowing bridge amber aviation/arch lamps
    const brBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 8, 6),
      ctx.basicMat({ color: new THREE.Color(2.0, 1.35, 0.38), toneMapped: false })
    );
    brBulb.position.set(tx, 17.6, -54);
    bridgeGrp.add(brBulb);
  });
  // Angled truss chords connecting towers to outer anchors & central span
  const makeStrut = (x1, y1, x2, y2) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    const s = new THREE.Mesh(new THREE.BoxGeometry(len, 0.52, 0.65), bridgeMat);
    s.position.set((x1 + x2) / 2, (y1 + y2) / 2, -53.4);
    s.rotation.z = Math.atan2(dy, dx);
    bridgeGrp.add(s);
  };
  makeStrut(-40, 4.8, -18.5, 16.8);
  makeStrut(-18.5, 16.8, 0, 10.2);
  makeStrut(0, 10.2, 18.5, 16.8);
  makeStrut(18.5, 16.8, 40, 4.8);
  // Subtle deck lights along bridge
  for (let bx = -32; bx <= 32; bx += 6.4) {
    const dl = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 6, 5),
      ctx.basicMat({ color: new THREE.Color(1.9, 1.4, 0.55), toneMapped: false })
    );
    dl.position.set(bx, 5.2, -52.5);
    bridgeGrp.add(dl);
  }
  group.add(bridgeGrp);

  // North Para fictional signboards
  makeSignBoard(ctx, -18.0, 5.6, -10.5, Math.PI / 2, 5.6, 1.35, 'NORTH PARA CLUB', 'ADDAS & EVENING MATCHES', '#9f2323', '#fef3c7', '#eab308');
  makeSignBoard(ctx, 18.0, 5.6, -10.5, -Math.PI / 2, 5.6, 1.35, 'ADDA CHAI HOUSE', 'CLAY CUP & BISCUITS', '#0f766e', '#fef9c3', '#f59e0b');

  // Tram-wire steel poles flanking terrace with overhead sagging catenary wires!
  [[-15.4, -13.5], [15.4, -13.5], [-15.4, 11.5], [15.4, 11.5]].forEach(([px, pz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 9.6, 7), darkSteelMat);
    pole.position.set(px, 4.75, pz);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.12), darkSteelMat);
    arm.position.set(px + (px < 0 ? 1.1 : -1.1), 9.2, pz);
    group.add(pole, arm);
  });
  makeCableLine(ctx, [-14.2, 9.1, -13.5], [-14.2, 9.1, 11.5], 0.48, 0x1e293b);
  makeCableLine(ctx, [14.2, 9.1, -13.5], [14.2, 9.1, 11.5], 0.48, 0x1e293b);
  makeCableLine(ctx, [-15.4, 9.4, -16.8], [15.4, 9.4, -16.8], 0.85, 0x1e293b);
  // Hanging terracotta corner lamps
  makeLanternString(ctx, [-17.8, 8.6, -14.8], [-17.8, 8.6, 11.2], 0.85, 8, 0xea580c, 1.7, 0.23);
  makeLanternString(ctx, [17.8, 8.6, -14.8], [17.8, 8.6, 11.2], 0.85, 8, 0xea580c, 1.7, 0.23);

  // Classic yellow Kolkata taxis parked cleanly outside side cage!
  makeYellowTaxi(ctx, -13.6, -0.05, 5.2, 0.25);
  makeYellowTaxi(ctx, 13.7, -0.05, -6.4, -0.28);
  makeCycleRickshaw(ctx, -13.5, -0.05, -6.2, 0.45, 0x0f766e);

  // Courtyard foliage & terracotta planters
  makeCanopyTree(ctx, -15.6, -0.05, -20.5, 0.96, 0x3b2c22, [0x14532d, 0x166534, 0x3f6212], false);
  makeCanopyTree(ctx, 15.6, -0.05, -20.5, 0.98, 0x3b2c22, [0x14532d, 0x166534, 0x3f6212], false);
  [[-12.2, -16.8], [12.2, -16.8], [-12.2, 16.5], [12.2, 16.5]].forEach(([px, pz]) => {
    makePlanter(ctx, px, -0.05, pz, 0x9f2323, 0x15803d, 0.98);
  });
}

// =====================================================================
// THEME 6 (OPEN): Bandra — Coastal By-Lane
// =====================================================================
function buildBandraLane(ctx) {
  const { THREE, group } = ctx;
  const pastels = [
    ['#d1fae5', '#a7f3d0'],
    ['#fce7f3', '#f9a8d4'],
    ['#fef3c7', '#fde68a'],
    ['#e0f2fe', '#bae6fd']
  ];
  const texSet = pastels.map(([b, t], i) => createArtDecoFacadeTex(ctx, b, t, 1101 + i * 47));
  const cottages = [
    [-20.5, -18, 9.5, 9.2, 10.5], [-21.0, -5.5, 9.5, 10.5, 11.0], [-20.5, 7.5, 9.5, 8.8, 10.5],
    [20.5, -18, 9.5, 9.8, 10.5], [21.0, -5.5, 9.5, 8.6, 11.0], [20.5, 7.5, 9.5, 10.2, 10.5],
    [-16, 29, 11, 9.5, 9.5], [0, 30, 12, 10.5, 9.5], [16, 29, 11, 9.2, 9.5]
  ];
  const roofTileMat = ctx.stdMat({ color: 0x9a3412, roughness: 0.85, metalness: 0.04 });
  const woodMat = ctx.stdMat({ color: 0x78350f, roughness: 0.78, metalness: 0.04 });

  cottages.forEach(([bx, bz, bw, bh, bd], idx) => {
    const tex = texSet[idx % texSet.length];
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bd),
      ctx.stdMat({ map: tex.albedo, emissive: 0xffffff, emissiveMap: tex.emissive, emissiveIntensity: 0.48, roughness: 0.82 })
    );
    b.position.set(bx, bh / 2 - 0.06, bz);
    group.add(b);
    // Pitched coastal Mangalore-tile gable roof cap
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(bw, bd) * 0.74, 2.2, 4), roofTileMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(bx, bh + 1.0, bz);
    group.add(roof);
    // Arched wooden veranda overhang facing the lane
    if (idx < 6) {
      const vx = bx + (bx < 0 ? bw / 2 + 0.7 : -bw / 2 - 0.7);
      const veranda = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.24, bd * 0.78), woodMat);
      veranda.position.set(vx, 3.6, bz);
      group.add(veranda);
    }
  });

  // Bougainvillea magenta planters lining the open lane
  [[-12.0, -14.5], [12.0, -14.5], [-12.0, -4.0], [12.0, -4.0], [-12.0, 6.5], [12.0, 6.5]].forEach(([px, pz], i) => {
    makePlanter(ctx, px, -0.05, pz, 0xfef3c7, i % 2 === 0 ? 0xdb2777 : 0xec4899, 1.05);
  });

  // Swaying palms framing open coastal horizon
  makeCoconutPalm(ctx, -14.8, -0.05, -24.5, 11.4, 2.0, 0.5, 0x15803d);
  makeCoconutPalm(ctx, 14.8, -0.05, -24.5, 11.8, 2.1, 2.6, 0x166534);
  makeDistantRidge(ctx, -68, 9.5, 0x132642, 136, 111);

  // Overhead fairy lights crossing the open lane
  makeLanternString(ctx, [-15.8, 7.6, -11.5], [15.8, 7.6, -11.5], 0.9, 11, 0xfde68a, 1.6, 0.16);
  makeLanternString(ctx, [-15.8, 8.2, -19.0], [15.8, 8.2, -19.0], 1.0, 11, 0xf9a8d4, 1.5, 0.15);

  makeSignBoard(ctx, -15.4, 4.6, -5.5, Math.PI / 2, 4.8, 1.15, 'PALM BAKERY', 'FRESH PAO & CHAI', '#0f172a', '#fce7f3', '#f472b6');
  makeSignBoard(ctx, 15.4, 4.6, -5.5, -Math.PI / 2, 4.8, 1.15, 'BANDRA CHAI', 'SUNSET BY-LANE', '#064e3b', '#fef9c3', '#34d399');
  makeScooter(ctx, 13.4, -0.05, -7.2, -0.45, 0x99f6e4);
}

// =====================================================================
// THEME 7 (OPEN): Varanasi — Ghat Sandstone Lane
// =====================================================================
function buildVaranasiGhat(ctx) {
  const { THREE, group } = ctx;
  const sandTex = [
    createHaveliFacadeTex(ctx, '#d99156', '#a15027', '#b45309', 1201),
    createHaveliFacadeTex(ctx, '#c97c46', '#7c2d12', '#d97706', 1217)
  ];
  const stoneMat = ctx.stdMat({ color: 0xc28554, roughness: 0.88, metalness: 0.04 });
  const awningMat = ctx.stdMat({ color: 0xea580c, roughness: 0.78, metalness: 0.04 });
  const flameMat = ctx.basicMat({ color: new THREE.Color(2.2, 1.35, 0.35), toneMapped: false });

  // Sandstone havelis framing sides, opening wide to the -Z river ghat horizon!
  [
    [-21.5, -18, 9.5, 13.0, 11.0], [-21.5, -4.5, 9.5, 14.5, 11.5], [-21.5, 9.0, 9.5, 12.0, 11.0],
    [21.5, -18, 9.5, 13.5, 11.0], [21.5, -4.5, 9.5, 12.5, 11.5], [21.5, 9.0, 9.5, 14.0, 11.0],
    [-16, 30, 11, 13.5, 9.5], [0, 31, 12, 15.0, 9.5], [16, 30, 11, 13.0, 9.5]
  ].forEach(([bx, bz, bw, bh, bd], idx) => {
    const tex = sandTex[idx % sandTex.length];
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bd),
      ctx.stdMat({ map: tex.albedo, emissive: 0xffffff, emissiveMap: tex.emissive, emissiveIntensity: 0.56, roughness: 0.86 })
    );
    b.position.set(bx, bh / 2 - 0.06, bz);
    group.add(b);
    if (idx < 6) {
      // Saffron cloth ghat awnings
      const ax = bx + (bx < 0 ? bw / 2 + 0.8 : -bw / 2 - 0.8);
      const awning = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, bd * 0.65), awningMat);
      awning.position.set(ax, 3.8, bz);
      awning.rotation.z = bx < 0 ? -0.18 : 0.18;
      group.add(awning);
    }
  });

  // Terraced sandstone ghat steps leading down to the calm night river!
  for (let i = 0; i < 4; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(46, 0.32, 1.8), stoneMat);
    step.position.set(0, 0.25 - i * 0.16, -20.5 - i * 1.7);
    group.add(step);
  }
  const waterTex = createWaterTex(ctx, '#091324', '#162842', '#fbbf24', 1299);
  const river = new THREE.Mesh(
    new THREE.PlaneGeometry(168, 72, 1, 1),
    ctx.stdMat({ map: waterTex.albedo, bumpMap: waterTex.bump, bumpScale: 0.05, color: 0x1e3a5f, emissive: 0x1a1510, emissiveIntensity: 0.42, roughness: 0.22, metalness: 0.68 })
  );
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, 0.06, -62);
  group.add(river);
  ctx.setWaterMesh(river, waterTex);

  // Distant sandstone temple spires & chhatri silhouettes across the horizon
  [-20, 0, 20].forEach((sx, i) => {
    const h = i === 1 ? 10.5 : 8.2;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(2.6, h, 8), stoneMat);
    spire.position.set(sx, h * 0.5 + 0.2, -38.5);
    group.add(spire);
    makeChhatri(ctx, sx + (sx < 0 ? -5.0 : 5.0), 0.1, -35.5, 0.78, 0xc28554, 0xfef3c7);
  });

  // Glowing floating ghat diya row along the water edge & lane corners
  const diyaGeo = new THREE.SphereGeometry(0.16, 7, 5);
  for (let dx = -16; dx <= 16; dx += 3.2) {
    const diya = new THREE.Mesh(diyaGeo, flameMat);
    diya.position.set(dx, 0.18, -26.8);
    group.add(diya);
  }
  makeLanternString(ctx, [-16.0, 8.6, -15.0], [16.0, 8.6, -15.0], 1.1, 12, 0xf97316, 1.75, 0.2);
  makeSignBoard(ctx, -16.2, 5.2, -4.5, Math.PI / 2, 5.0, 1.2, 'GHAT CHAI STALL', 'KULHAD & MALAI', '#7c2d12', '#fef3c7', '#fbbf24');
}

// =====================================================================
// THEME 8 (OPEN): Old Pune — Wada Courtyard Alley
// =====================================================================
function buildPuneWada(ctx) {
  const { THREE, group } = ctx;
  const wadaTex = [
    createColonialParaFacadeTex(ctx, '#8f4c34', '#166534', 1301),
    createColonialParaFacadeTex(ctx, '#7a3e2b', '#14532d', 1319)
  ];
  const teakMat = ctx.stdMat({ color: 0x3f2e22, roughness: 0.76, metalness: 0.08 });
  const roofMat = ctx.stdMat({ color: 0x5c2e20, roughness: 0.86, metalness: 0.04 });

  // Brick & teakwood wada walls with wooden balcony galleries
  [
    [-20.5, -18, 9.5, 11.5, 11.0], [-20.5, -4.5, 9.5, 12.8, 11.5], [-20.5, 9.0, 9.5, 11.0, 11.0],
    [20.5, -18, 9.5, 12.0, 11.0], [20.5, -4.5, 9.5, 11.5, 11.5], [20.5, 9.0, 9.5, 12.5, 11.0],
    [-16, 30, 11, 12.0, 9.5], [0, 31, 12, 13.5, 9.5], [16, 30, 11, 11.5, 9.5]
  ].forEach(([bx, bz, bw, bh, bd], idx) => {
    const tex = wadaTex[idx % wadaTex.length];
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bd),
      ctx.stdMat({ map: tex.albedo, emissive: 0xffffff, emissiveMap: tex.emissive, emissiveIntensity: 0.50, roughness: 0.84 })
    );
    b.position.set(bx, bh / 2 - 0.06, bz);
    group.add(b);
    const eave = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.8, 0.35, bd + 0.8), roofMat);
    eave.position.set(bx, bh, bz);
    group.add(eave);
    if (idx < 6) {
      const gx = bx + (bx < 0 ? bw / 2 + 0.65 : -bw / 2 - 0.65);
      const gal = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.25, bd * 0.84), teakMat);
      gal.position.set(gx, 4.4, bz);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, bd * 0.84), teakMat);
      rail.position.set(gx + (bx < 0 ? 0.58 : -0.58), 4.95, bz);
      group.add(gal, rail);
    }
  });

  // High overhead alley clotheslines & subtle warm dusk bulbs
  makeCableLine(ctx, [-15.8, 8.8, -16.5], [15.8, 8.8, -16.5], 0.95, 0x1f2937);
  makeCableLine(ctx, [-15.8, 9.4, -21.5], [15.8, 9.4, -21.5], 1.1, 0x1f2937);
  makeLanternString(ctx, [-15.8, 8.4, -12.5], [15.8, 8.4, -12.5], 0.85, 10, 0xfde68a, 1.45, 0.16);

  // Leafy courtyard canopy trees & terracotta planters
  makeCanopyTree(ctx, -14.8, -0.05, -22.5, 1.0, 0x3b261d, [0x14532d, 0x166534, 0x15803d], true);
  makeCanopyTree(ctx, 14.8, -0.05, -22.5, 1.05, 0x3b261d, [0x14532d, 0x166534, 0x15803d], true);
  makeDistantRidge(ctx, -64, 11.0, 0x122624, 134, 131);
  [[-12.0, -15.2], [12.0, -15.2], [-12.0, 14.8], [12.0, 14.8]].forEach(([px, pz]) => {
    makePlanter(ctx, px, -0.05, pz, 0x7c2d12, 0x15803d, 1.02);
  });

  makeSignBoard(ctx, -15.6, 5.2, -4.5, Math.PI / 2, 5.0, 1.2, 'WADA MISAL CLUB', 'EVENING ALLEY MATCH', '#451a03', '#fef3c7', '#fbbf24');
  makeScooter(ctx, -13.2, -0.05, 4.8, 0.72, 0x86efac);
}

// ---------- Main Export: buildMapThemeProps ----------
const TEX_SLOTS = ['map', 'emissiveMap', 'bumpMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'alphaMap', 'aoMap', 'lightMap', 'envMap'];

export function buildMapThemeProps(mapId, THREE, makeCanvasTex) {
  const config = getMapConfig(mapId);
  const resolvedId = config.id;
  const texFn = typeof makeCanvasTex === 'function' ? makeCanvasTex : makeFallbackTexFn(THREE);

  const group = new THREE.Group();
  group.name = `map-theme-${resolvedId}`;

  const swayGroups = [];
  const lampMeshes = [];
  const createdGeos = new Set();
  const createdMats = new Set();
  const createdTexs = new Set();
  const movingCallbacks = [];

  let waterMesh = null;
  let waterTexRef = null;
  let disposed = false;

  const trackTex = (tex) => {
    if (tex) createdTexs.add(tex);
    return tex;
  };
  const makeTex = (w, h, drawFn, rx = 1, ry = 1, srgb = true, maxAniso = 4) => {
    return trackTex(texFn(w, h, drawFn, rx, ry, srgb, maxAniso));
  };
  const stdMatCache = new Map();
  const basicMatCache = new Map();
  const lineMatCache = new Map();

  const trackMat = (mat) => {
    if (!mat) return mat;
    createdMats.add(mat);
    for (const k of TEX_SLOTS) {
      if (mat[k]) createdTexs.add(mat[k]);
    }
    return mat;
  };
  const hasTexOrSpecial = (opts) => {
    if (!opts) return false;
    for (const k of TEX_SLOTS) if (opts[k]) return true;
    return Boolean(opts.transparent || opts.blending || opts.side || opts.depthWrite === false);
  };
  const colorKey = (c) => {
    if (c == null) return '';
    if (typeof c === 'object' && 'r' in c) return `${c.r.toFixed(3)},${c.g.toFixed(3)},${c.b.toFixed(3)}`;
    return String(c);
  };

  const ctx = {
    THREE,
    group,
    rng: makeRng(resolvedId.length * 997 + resolvedId.charCodeAt(0) * 131),
    makeTex,
    swayGroups,
    lampMeshes,
    stdMat: (opts = {}) => {
      if (hasTexOrSpecial(opts)) return trackMat(new THREE.MeshStandardMaterial(opts));
      const key = `${colorKey(opts.color)}|${colorKey(opts.emissive)}|${opts.emissiveIntensity ?? 0}|${opts.roughness ?? 1}|${opts.metalness ?? 0}`;
      if (stdMatCache.has(key)) return stdMatCache.get(key);
      const m = trackMat(new THREE.MeshStandardMaterial(opts));
      stdMatCache.set(key, m);
      return m;
    },
    basicMat: (opts = {}) => {
      if (hasTexOrSpecial(opts)) return trackMat(new THREE.MeshBasicMaterial(opts));
      const key = `${colorKey(opts.color)}|${opts.toneMapped === false ? '0' : '1'}`;
      if (basicMatCache.has(key)) return basicMatCache.get(key);
      const m = trackMat(new THREE.MeshBasicMaterial(opts));
      basicMatCache.set(key, m);
      return m;
    },
    lineMat: (opts = {}) => {
      const key = colorKey(opts.color);
      if (lineMatCache.has(key)) return lineMatCache.get(key);
      const m = trackMat(new THREE.LineBasicMaterial(opts));
      lineMatCache.set(key, m);
      return m;
    },
    setWaterMesh: (mesh, texPair) => {
      waterMesh = mesh;
      waterTexRef = texPair;
      if (texPair?.albedo) createdTexs.add(texPair.albedo);
      if (texPair?.bump) createdTexs.add(texPair.bump);
    },
    setMovingProp: (_obj, fn) => {
      if (typeof fn === 'function') movingCallbacks.push(fn);
    }
  };

  if (resolvedId === 'chandni-chowk') buildChandniChowk(ctx);
  else if (resolvedId === 'mumbai-chawl') buildMumbaiChawl(ctx);
  else if (resolvedId === 'jaipur-pink') buildJaipurPink(ctx);
  else if (resolvedId === 'bengaluru-turf') buildBengaluruTurf(ctx);
  else if (resolvedId === 'bandra-lane') buildBandraLane(ctx);
  else if (resolvedId === 'varanasi-ghat') buildVaranasiGhat(ctx);
  else if (resolvedId === 'pune-wada') buildPuneWada(ctx);
  else buildKolkataPara(ctx);

  // Track every geometry & material placed inside group up front
  group.traverse((obj) => {
    if (obj.geometry) createdGeos.add(obj.geometry);
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => trackMat(m));
    }
  });

  function update(t = 0, dt = 0.016) {
    if (disposed) return;
    // Breeze sway on palms & courtyard/rain trees
    for (let i = 0; i < swayGroups.length; i++) {
      const s = swayGroups[i];
      s.obj.rotation.z = s.baseRotZ + Math.sin(t * s.speed + s.phase) * s.amp;
      s.obj.rotation.x = s.baseRotX + Math.cos(t * s.speed * 0.78 + s.phase) * s.amp * 0.6;
    }
    // Gentle lantern / coastal pearl breathing pulse
    for (let i = 0; i < lampMeshes.length; i++) {
      const l = lampMeshes[i];
      const pulse = 1 + Math.sin(t * 2.1 + l.phase) * 0.08;
      l.mesh.scale.setScalar(l.baseScale * pulse);
    }
    // Animated sea/river shimmer UV scroll
    if (waterTexRef && waterTexRef.albedo && waterTexRef.bump) {
      const stepDt = Number.isFinite(dt) ? Math.max(0, Math.min(dt, 0.1)) : 0.016;
      waterTexRef.albedo.offset.x = (waterTexRef.albedo.offset.x + stepDt * 0.025) % 1;
      waterTexRef.albedo.offset.y = (waterTexRef.albedo.offset.y + stepDt * 0.012) % 1;
      waterTexRef.bump.offset.x = (waterTexRef.bump.offset.x - stepDt * 0.018) % 1;
      waterTexRef.bump.offset.y = (waterTexRef.bump.offset.y + stepDt * 0.02) % 1;
    }
    // Animated map-specific distant props (e.g. Bengaluru twilight metro train)
    for (let i = 0; i < movingCallbacks.length; i++) {
      movingCallbacks[i](t, dt);
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;

    const seenGeos = new Set();
    const seenMats = new Set();
    const seenTexs = new Set();

    const collectFromObj = (obj) => {
      if (obj.geometry) seenGeos.add(obj.geometry);
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (!m) return;
          seenMats.add(m);
          for (const k of TEX_SLOTS) {
            if (m[k]) seenTexs.add(m[k]);
          }
        });
      }
    };

    group.traverse(collectFromObj);
    createdGeos.forEach((g) => seenGeos.add(g));
    createdMats.forEach((m) => seenMats.add(m));
    createdTexs.forEach((tx) => seenTexs.add(tx));

    seenGeos.forEach((g) => {
      if (typeof g.dispose === 'function') g.dispose();
    });
    seenMats.forEach((m) => {
      if (typeof m.dispose === 'function') m.dispose();
    });
    seenTexs.forEach((tx) => {
      if (typeof tx.dispose === 'function') tx.dispose();
    });

    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
    swayGroups.length = 0;
    lampMeshes.length = 0;
    movingCallbacks.length = 0;
    createdGeos.clear();
    createdMats.clear();
    createdTexs.clear();
    stdMatCache.clear();
    basicMatCache.clear();
    lineMatCache.clear();
    waterMesh = null;
    waterTexRef = null;
  }

  return {
    mapId: resolvedId,
    config,
    group,
    swayGroups,
    lampMeshes,
    waterMesh,
    update,
    dispose
  };
}
