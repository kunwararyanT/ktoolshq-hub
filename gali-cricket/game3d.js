import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

// ---------- Procedural PBR Canvas Texture Generators ----------
function makeCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1, srgb = true) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(cv);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = repeatX > 1 || repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

function createTurfTexture() {
  return makeCanvasTex(512, 512, (ctx, w, h) => {
    const stripeW = w / 2;
    ctx.fillStyle = '#0f6a34'; ctx.fillRect(0, 0, stripeW, h);
    ctx.fillStyle = '#147a3d'; ctx.fillRect(stripeW, 0, stripeW, h);
    for (let i = 0; i < 16000; i++) {
      const x = Math.random() * w, y = Math.random() * h;
      const dark = Math.random() < 0.5;
      ctx.fillStyle = dark ? 'rgba(5,40,18,0.28)' : 'rgba(134,239,172,0.16)';
      ctx.fillRect(x, y, 2, 3);
    }
    // Rubber turf granule specks
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
    }
  }, 4, 6);
}

function createTurfBump() {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const v = 90 + Math.floor(Math.random() * 80);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  }, 6, 8, false);
}

function createPitchTexture() {
  return makeCanvasTex(512, 1024, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#991b1b'); g.addColorStop(0.5, '#c22929'); g.addColorStop(1, '#991b1b');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // Woven synthetic mat grain
    for (let y = 0; y < h; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.04)';
      ctx.fillRect(0, y, w, 2);
    }
    // Pitch scuff marks near both creases
    [130, h - 130].forEach(cy => {
      for (let i = 0; i < 80; i++) {
        ctx.fillStyle = 'rgba(255,235,205,0.06)';
        ctx.beginPath();
        ctx.arc(w/2 + (Math.random()-0.5)*150, cy + (Math.random()-0.5)*85, 4 + Math.random()*14, 0, Math.PI*2);
        ctx.fill();
      }
    });
    // Crisp white border stripes & creases
    ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 10;
    ctx.strokeRect(18, 12, w - 36, h - 24);
    [125, h - 125].forEach(cy => {
      ctx.fillStyle = 'rgba(255,255,255,0.94)';
      ctx.fillRect(14, cy, w - 28, 12);
      ctx.fillRect(w * 0.14, cy - 55, 10, 110);
      ctx.fillRect(w * 0.86 - 10, cy - 55, 10, 110);
    });
    // Subtle center emblem
    ctx.strokeStyle = 'rgba(250,204,21,0.35)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(w/2, h/2, 56, 0, Math.PI*2); ctx.stroke();
    ctx.fillStyle = 'rgba(250,204,21,0.45)';
    ctx.font = '900 28px system-ui,sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('NIGHT TURF', w/2, h/2 + 9);
  }, 1, 1);
}

function createNetTexture() {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
    ctx.lineWidth = 4;
    const step = 32;
    for (let i = -h; i < w + h; i += step) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i, h); ctx.lineTo(i + h, 0); ctx.stroke();
    }
  }, 10, 4);
}

function createHoardingTexture(title, sub, bg1, bg2, accent) {
  return makeCanvasTex(1024, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, bg1); g.addColorStop(1, bg2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accent; ctx.lineWidth = 14; ctx.strokeRect(10, 10, w - 20, h - 20);
    // Decorative diagonal accent stripes
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let x = -100; x < w + 200; x += 90) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 40, 0); ctx.lineTo(x - 60, h); ctx.lineTo(x - 100, h); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 94px system-ui,-apple-system,sans-serif'; ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 12;
    ctx.fillText(title, w / 2, 132, w - 70);
    ctx.shadowBlur = 0;
    ctx.fillStyle = accent;
    ctx.font = '800 44px system-ui,-apple-system,sans-serif';
    ctx.fillText(sub, w / 2, 206, w - 70);
  });
}

function createBuildingTexture(baseColor, seed) {
  return makeCanvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = baseColor; ctx.fillRect(0, 0, w, h);
    // Plaster floor ledges
    for (let y = 0; y < h; y += 64) {
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(0, y + 54, w, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(0, y, w, 3);
      for (let c = 0; c < 4; c++) {
        const wx = 14 + c * 60, wy = y + 14;
        const hash = Math.abs(Math.sin((seed * 19 + y * 3.1 + c * 7.7))) * 100;
        if (hash < 28) {
          ctx.fillStyle = hash < 16 ? '#fde68a' : (hash < 23 ? '#bae6fd' : '#fbcfe8');
        } else {
          ctx.fillStyle = '#090d1a';
        }
        ctx.fillRect(wx, wy, 38, 30);
        // Window grille
        ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2;
        ctx.strokeRect(wx, wy, 38, 30);
        ctx.beginPath(); ctx.moveTo(wx + 19, wy); ctx.lineTo(wx + 19, wy + 30); ctx.stroke();
      }
    }
  }, 1, 1);
}

function createBallTexture() {
  return makeCanvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#d9f900'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(w * 0.25, h * 0.5, h * 0.42, -1.1, 1.1); ctx.stroke();
    ctx.beginPath(); ctx.arc(w * 0.75, h * 0.5, h * 0.42, Math.PI - 1.1, Math.PI + 1.1); ctx.stroke();
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.fillRect(Math.random()*w, Math.random()*h, 2, 2);
    }
  });
}

function createJerseyTex(mainCol, stripeCol, numTxt) {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = mainCol; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = stripeCol; ctx.fillRect(0, 74, w, 28);
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(0, 0, w, 16);
    if (numTxt) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 112px system-ui,sans-serif'; ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 8;
      ctx.fillText(numTxt, w / 2, 185);
    }
  });
}

function createNameTagSprite(text, borderHex) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = 'rgba(6, 9, 22, 0.86)';
  ctx.beginPath(); ctx.roundRect(16, 10, 224, 44, 22); ctx.fill();
  ctx.strokeStyle = borderHex; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 28px system-ui,sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(text, 128, 42, 198);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(1.55, 0.39, 1);
  return sp;
}

// ---------- Articulated 3D Humanoid Character Builder ----------
function buildCharacterRig(charObj, opts = {}) {
  const root = new THREE.Group();
  const isNeta = charObj?.style === 'neta';
  const isFilmy = charObj?.style === 'filmy';
  const primary = charObj?.color || '#2563eb';
  const secondary = charObj?.hat || '#0f172a';
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc98a5b, roughness: 0.65, metalness: 0.02 });
  const darkPantMat = new THREE.MeshStandardMaterial({ color: isNeta ? 0xf1f5f9 : (opts.ump ? 0x1e293b : 0x0f172a), roughness: 0.82 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 });
  const torsoTex = createJerseyTex(primary, isNeta ? secondary : 'rgba(255,255,255,0.28)', isNeta ? '' : (charObj?.num || ''));
  const torsoMat = new THREE.MeshStandardMaterial({ map: torsoTex, roughness: 0.62, metalness: isFilmy ? 0.25 : 0.05 });

  const hips = new THREE.Group(); hips.position.y = 0.94; root.add(hips);

  // Legs (articulated thighs + shins + sneakers)
  function makeLeg(sideX) {
    const hip = new THREE.Group(); hip.position.set(sideX, 0, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.32, 6, 12), darkPantMat);
    thigh.position.y = -0.24; thigh.castShadow = true; hip.add(thigh);
    const shin = new THREE.Group(); shin.position.y = -0.46; hip.add(shin);
    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.28, 6, 12), darkPantMat);
    calf.position.y = -0.22; calf.castShadow = true; shin.add(calf);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.11, 0.32), shoeMat);
    shoe.position.set(0, -0.43, 0.07); shoe.castShadow = true; shin.add(shoe);
    hips.add(hip);
    return { hip, shin };
  }
  const legL = makeLeg(-0.145), legR = makeLeg(0.145);

  // Torso (Athletic chest or Kurta + Nehru Waistcoat)
  const torso = new THREE.Group(); torso.position.y = 0.06; hips.add(torso);
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.62, 16), torsoMat);
  chest.position.y = 0.32; chest.castShadow = true; torso.add(chest);

  if (isNeta) {
    const vestMat = new THREE.MeshStandardMaterial({ color: secondary, roughness: 0.65 });
    const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.255, 0.56, 16), vestMat);
    vest.position.y = 0.30; vest.castShadow = true; torso.add(vest);
    // Crisp kurta placket + collar
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.05), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }));
    placket.position.set(0, 0.35, 0.255); torso.add(placket);
    const kurtaSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.36, 14), torsoMat);
    kurtaSkirt.position.y = -0.10; kurtaSkirt.castShadow = true; torso.add(kurtaSkirt);
  } else if (isFilmy) {
    const lapelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45, metalness: 0.3 });
    const tee = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.54, 0.06), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 }));
    tee.position.set(0, 0.32, 0.245); torso.add(tee);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 16), lapelMat);
    collar.rotation.x = Math.PI / 2; collar.position.y = 0.63; torso.add(collar);
  }

  // Head, Hair/Helmet, Aviator Shades
  const head = new THREE.Group(); head.position.set(0, 0.78, 0); torso.add(head);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.14, 10), skinMat);
  neck.position.y = -0.10; head.add(neck);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.195, 18, 16), skinMat);
  skull.scale.set(0.92, 1.05, 0.96); skull.castShadow = true; head.add(skull);

  if (opts.hasHelmet && !isNeta && !isFilmy) {
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.215, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.45 })
    );
    helm.position.y = 0.02; helm.castShadow = true; head.add(helm);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.045, 0.14), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }));
    visor.position.set(0, 0.03, 0.18); head.add(visor);
  } else {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.206, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      new THREE.MeshStandardMaterial({ color: isNeta ? 0xd1d5db : 0x141418, roughness: 0.88 })
    );
    hair.position.set(0, 0.03, -0.015); head.add(hair);
  }
  if (isFilmy || isNeta) {
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.075, 0.06), new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.15, metalness: 0.85 }));
    shades.position.set(0, 0.02, 0.175); head.add(shades);
  }

  // Arms
  function makeArm(sideX) {
    const sh = new THREE.Group(); sh.position.set(sideX, 0.56, 0); torso.add(sh);
    const sleeveMat = isFilmy ? new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5 }) : torsoMat;
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.24, 6, 10), sleeveMat);
    upper.position.y = -0.18; upper.castShadow = true; sh.add(upper);
    const elbow = new THREE.Group(); elbow.position.y = -0.34; sh.add(elbow);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.23, 6, 10), isNeta ? torsoMat : skinMat);
    fore.position.y = -0.16; fore.castShadow = true; elbow.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), skinMat);
    hand.position.y = -0.30; elbow.add(hand);
    return { sh, elbow, hand };
  }
  const armL = makeArm(-0.34), armR = makeArm(0.34);

  // Real 3D Willow Cricket Bat
  const batPivot = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.30, 8), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 }));
  handle.position.y = -0.10; batPivot.add(handle);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.62, 0.048), new THREE.MeshStandardMaterial({ color: 0xe6be82, roughness: 0.6 }));
  blade.position.y = -0.54; blade.castShadow = true; batPivot.add(blade);
  const sticker = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.22, 0.052), new THREE.MeshStandardMaterial({ color: primary, roughness: 0.4 }));
  sticker.position.y = -0.44; batPivot.add(sticker);
  batPivot.visible = !!opts.hasBat;
  armR.hand.add(batPivot);

  // Optional energy slash trail for bat swings
  const slashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const slashMesh = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.35, 24, 1, -0.4, 2.2), slashMat);
  slashMesh.rotation.x = Math.PI * 0.42; slashMesh.position.set(0, 0.95, 0.55); root.add(slashMesh);

  let tagSprite = null;
  if (opts.label) {
    tagSprite = createNameTagSprite(opts.label, primary);
    tagSprite.position.set(0, 2.15, 0);
    root.add(tagSprite);
  }

  return {
    root, hips, torso, head, legL, legR, armL, armR, batPivot, slashMat, slashMesh, tagSprite,
    setChar(nextChar, nextLabel, hasBat) {
      if (!nextChar) return;
      batPivot.visible = !!hasBat;
      if (tagSprite) root.remove(tagSprite);
      if (nextLabel) {
        tagSprite = createNameTagSprite(nextLabel, nextChar.color);
        tagSprite.position.set(0, 2.15, 0);
        root.add(tagSprite);
      }
    }
  };
}

// ---------- Main Exported 3D Engine Factory ----------
export function createCricket3D(container, callbacks) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
  } catch (err) {
    container.innerHTML = `<div style="display:grid;place-items:center;height:100%;padding:24px;text-align:center;color:#e2e8f0;font-size:0.9rem;">WebGL 3D is unavailable on this browser/device. Try updating Chrome, Safari, or enabling hardware acceleration.</div>`;
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090f24);
  scene.fog = new THREE.FogExp2(0x0a1129, 0.013);

  const camera = new THREE.PerspectiveCamera(48, 16 / 10, 0.1, 220);
  camera.position.set(0, 4.2, 16);

  // ---------- Lighting Rig (Floodlights + Moonlight + Bounce) ----------
  const hemi = new THREE.HemisphereLight(0x8ba8ff, 0x0e4427, 0.72);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff4d6, 2.0);
  keyLight.position.set(12, 19, 10);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 2; keyLight.shadow.camera.far = 55;
  keyLight.shadow.camera.left = -16; keyLight.shadow.camera.right = 16;
  keyLight.shadow.camera.top = 18; keyLight.shadow.camera.bottom = -18;
  keyLight.shadow.bias = -0.0008;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x7c3aed, 0.85);
  rimLight.position.set(-14, 12, -16);
  scene.add(rimLight);

  // Floodlight corner point pools
  const flPositions = [[-8.6, 8.2, -13.2], [8.6, 8.2, -13.2], [-8.6, 8.2, 13.2], [8.6, 8.2, 13.2]];
  flPositions.forEach(([lx, ly, lz]) => {
    const pt = new THREE.PointLight(0xfff3c4, 48, 28, 1.5);
    pt.position.set(lx, ly - 0.6, lz);
    scene.add(pt);
  });

  // ---------- World Environment ----------
  // Stars + Moon dome
  const starPts = [];
  for (let i = 0; i < 650; i++) {
    const r = 75 + Math.random() * 45;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.random() * Math.PI * 0.44;
    starPts.push(r * Math.cos(th) * Math.cos(ph), r * Math.sin(ph) + 12, r * Math.sin(th) * Math.cos(ph));
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPts, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfef9c3, size: 0.42, transparent: true, opacity: 0.85 })));

  const moon = new THREE.Mesh(new THREE.SphereGeometry(2.8, 24, 24), new THREE.MeshBasicMaterial({ color: 0xfff8dc }));
  moon.position.set(-24, 34, -62); scene.add(moon);
  const moonHalo = new THREE.Mesh(new THREE.SphereGeometry(4.6, 20, 20), new THREE.MeshBasicMaterial({ color: 0x818cf8, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending }));
  moonHalo.position.copy(moon.position); scene.add(moonHalo);

  // Rooftop Concrete Deck surrounding turf
  const deck = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9, metalness: 0.08 })
  );
  deck.rotation.x = -Math.PI / 2; deck.position.y = -0.06; deck.receiveShadow = true;
  scene.add(deck);

  // Green Synthetic Box Cricket Turf
  const turf = new THREE.Mesh(
    new THREE.BoxGeometry(18.2, 0.08, 28.2),
    new THREE.MeshStandardMaterial({ map: createTurfTexture(), bumpMap: createTurfBump(), bumpScale: 0.035, roughness: 0.88 })
  );
  turf.position.y = -0.04; turf.receiveShadow = true; scene.add(turf);

  // Red-Carpet Pitch Mat
  const pitch = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.03, 19.6),
    new THREE.MeshStandardMaterial({ map: createPitchTexture(), roughness: 0.72 })
  );
  pitch.position.y = 0.015; pitch.receiveShadow = true; scene.add(pitch);

  // Box Cage Steel Posts + Netting + Arched Roof
  const netTex = createNetTexture();
  const netMat = new THREE.MeshBasicMaterial({ map: netTex, transparent: true, opacity: 0.52, side: THREE.DoubleSide, depthWrite: false });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.75 });

  [[-9.1, 14.1], [9.1, 14.1], [-9.1, -14.1], [9.1, -14.1], [-9.1, 0], [9.1, 0], [-9.1, -7], [9.1, -7], [-9.1, 7], [9.1, 7]].forEach(([px, pz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 7.6, 8), steelMat);
    pole.position.set(px, 3.8, pz); pole.castShadow = true; scene.add(pole);
  });
  // Side & end nets
  const backNet = new THREE.Mesh(new THREE.PlaneGeometry(18.2, 7.5), netMat);
  backNet.position.set(0, 3.75, -14.1); scene.add(backNet);
  const leftNet = new THREE.Mesh(new THREE.PlaneGeometry(28.2, 7.5), netMat);
  leftNet.rotation.y = Math.PI / 2; leftNet.position.set(-9.1, 3.75, 0); scene.add(leftNet);
  const rightNet = new THREE.Mesh(new THREE.PlaneGeometry(28.2, 7.5), netMat);
  rightNet.rotation.y = -Math.PI / 2; rightNet.position.set(9.1, 3.75, 0); scene.add(rightNet);

  // Arched cage roof trusses + glowing warm festoon string lights
  const bulbGeo = new THREE.SphereGeometry(0.11, 8, 8);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  for (let z = -12; z <= 12; z += 4.8) {
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-9.1, 7.5, z), new THREE.Vector3(0, 9.8, z), new THREE.Vector3(9.1, 7.5, z));
    const arch = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.06, 6, false), steelMat);
    scene.add(arch);
    for (let k = 1; k < 8; k++) {
      const pt = curve.getPoint(k / 8);
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(pt.x, pt.y - 0.16, pt.z);
      scene.add(bulb);
    }
  }

  // Corner Floodlight Panels & Additive Volumetric Light Beams
  const panelMat = new THREE.MeshBasicMaterial({ color: 0xfffce0 });
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.055, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  flPositions.forEach(([lx, ly, lz]) => {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 10.6, 8), steelMat);
    mast.position.set(lx, 5.3, lz); scene.add(mast);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 0.35), panelMat);
    housing.position.set(lx, ly + 1.8, lz);
    housing.lookAt(0, 0, 0); scene.add(housing);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(7.2, 16, 18, 1, true), beamMat);
    beam.position.set(lx * 0.52, ly * 0.52, lz * 0.52);
    beam.lookAt(0, 0, 0); beam.rotateX(-Math.PI / 2);
    scene.add(beam);
  });

  // Backlit Parody Desi Hoardings around the turf cage walls
  const hoardData = [
    ['RAJU CHAI', 'CUTTING ₹10 • OPEN 2AM', '#451a03', '#92400e', '#fde047'],
    ['GUPTA CATERERS', 'PURE VEG • SHAADI KING', '#052e16', '#166534', '#86efac'],
    ['SURESH DJ', 'FULL BASS • TURF SLOT', '#2e1065', '#6b21a8', '#e879f9'],
    ['LUCKY PROPERTY', '1 & 2 BHK • NO BROKER', '#172554', '#1e40af', '#7dd3fc'],
    ['SKYLINE GYM', 'LEG DAY? KAL PAKKA!', '#450a0a', '#991b1b', '#fca5a5']
  ];
  const hGeo = new THREE.BoxGeometry(3.45, 1.38, 0.14);
  hoardData.forEach((hd, i) => {
    const tex = createHoardingTexture(...hd);
    const mat = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.34, roughness: 0.45 });
    const mesh = new THREE.Mesh(hGeo, mat);
    mesh.position.set(-7.1 + i * 3.55, 0.72, -13.95);
    scene.add(mesh);
  });
  // Side hoardings
  hoardData.slice(0, 4).forEach((hd, i) => {
    const tex = createHoardingTexture(...hd);
    const mat = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.28, roughness: 0.5 });
    const ml = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.3, 0.14), mat);
    ml.rotation.y = Math.PI / 2; ml.position.set(-8.95, 0.68, -9 + i * 6); scene.add(ml);
    const mr = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.3, 0.14), mat);
    mr.rotation.y = -Math.PI / 2; mr.position.set(8.95, 0.68, -9 + i * 6); scene.add(mr);
  });

  // Indian Society Apartment Buildings encircling all sides + Blue Sintex Water Tanks!
  const bCols = ['#1e293b', '#27273a', '#1f2a38', '#2a2433', '#1c2536'];
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 });
  const buildingSpots = [
    [-22,-28,11,22,10], [-9,-30,12,26,11], [5,-29,11,19,10], [18,-28,12,28,11], [30,-20,10,21,12],
    [-26,-10,11,24,14], [-25,8,10,18,12], [25,-4,11,25,13], [26,13,12,20,12],
    [-16,28,12,18,10], [0,32,14,22,10], [16,29,11,19,11]
  ];
  buildingSpots.forEach(([bx, bz, bw, bh, bd], i) => {
    const bTex = createBuildingTexture(bCols[i % bCols.length], i + 1);
    const bMat = new THREE.MeshStandardMaterial({ map: bTex, emissive: 0xffffff, emissiveMap: bTex, emissiveIntensity: 0.35, roughness: 0.85 });
    const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bMat);
    bldg.position.set(bx, bh / 2 - 0.1, bz); scene.add(bldg);
    // Rooftop water tank (classic Indian skyline detail!)
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 2.0, 14), tankMat);
    tank.position.set(bx + (i % 2 ? 2.2 : -2.2), bh + 0.9, bz); scene.add(tank);
  });

  // ---------- 3D Stumps + Physics Bails ----------
  function makeStumpSet(zPos) {
    const grp = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.45, emissive: 0xca8a04, emissiveIntensity: 0.15 });
    const bailMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    const sticks = [];
    [-0.18, 0, 0.18].forEach(ox => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.92, 10), woodMat);
      m.position.set(ox, 0.46, 0); m.castShadow = true; grp.add(m);
      sticks.push({ m, home: new THREE.Vector3(ox, 0.46, 0), v: new THREE.Vector3(), rv: new THREE.Vector3() });
    });
    const bails = [];
    [-0.09, 0.09].forEach(ox => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.17, 8), bailMat);
      b.rotation.z = Math.PI / 2; b.position.set(ox, 0.94, 0); grp.add(b);
      bails.push({ m: b, home: new THREE.Vector3(ox, 0.94, 0), v: new THREE.Vector3(), rv: new THREE.Vector3() });
    });
    grp.position.set(0, 0, zPos); scene.add(grp);
    return {
      grp, sticks, bails, broken: false,
      reset() {
        this.broken = false;
        [...sticks, ...bails].forEach(o => { o.m.position.copy(o.home); o.m.rotation.set(0, 0, o.m.geometry.parameters.height < 0.3 ? Math.PI/2 : 0); o.v.set(0,0,0); o.rv.set(0,0,0); });
      },
      shatter() {
        this.broken = true;
        sticks.forEach((o, i) => { o.v.set((i-1)*2.4 + (Math.random()-0.5)*1.5, 2.8 + Math.random()*2.5, (Math.random()-0.5)*4.5 - 2); o.rv.set(Math.random()*9, Math.random()*9, Math.random()*9); });
        bails.forEach(o => { o.v.set((Math.random()-0.5)*5, 4.2 + Math.random()*2, -3.5 + Math.random()*3); o.rv.set(12, 9, 10); });
      },
      step(dt) {
        if (!this.broken) return;
        [...sticks, ...bails].forEach(o => {
          o.v.y -= 13 * dt;
          o.m.position.addScaledVector(o.v, dt);
          if (o.m.position.y < 0.05) { o.m.position.y = 0.05; o.v.y *= -0.35; o.v.x *= 0.7; o.v.z *= 0.7; o.rv.multiplyScalar(0.75); }
          o.m.rotation.x += o.rv.x * dt; o.m.rotation.y += o.rv.y * dt; o.m.rotation.z += o.rv.z * dt;
        });
      }
    };
  }
  const nearStumps = makeStumpSet(8.6);
  const farStumps = makeStumpSet(-8.6);

  // ---------- 3D Ball, Trail, Shadow, Aim Reticle & Toss Bat ----------
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 20, 20),
    new THREE.MeshStandardMaterial({ map: createBallTexture(), roughness: 0.42, emissive: 0xa3e635, emissiveIntensity: 0.25 })
  );
  ball.castShadow = true; ball.visible = false; scene.add(ball);

  const ballTrail = [];
  for (let i = 0; i < 16; i++) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.095 * (1 - i / 18), 8, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: (1 - i/16) * 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
    sp.visible = false; scene.add(sp); ballTrail.push(sp);
  }
  const ballTrailPts = [];

  const aimRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.055, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.92 })
  );
  aimRing.rotation.x = Math.PI / 2; aimRing.position.set(0, 0.04, -5.5); aimRing.visible = false; scene.add(aimRing);

  const sweetRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.65, 0.045, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.9 })
  );
  sweetRing.position.set(0, 0.95, 7.2); sweetRing.visible = false; scene.add(sweetRing);

  // 3D Hero Spinning Bat for Toss ("Geela ya Sookha?")
  const tossBat = new THREE.Group();
  const tbBlade = new THREE.Mesh(new THREE.BoxGeometry(0.48, 2.2, 0.16), new THREE.MeshStandardMaterial({ color: 0xe6be82, roughness: 0.45 }));
  const tbHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.95, 12), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 }));
  tbHandle.position.y = 1.55; tossBat.add(tbBlade, tbHandle);
  tossBat.position.set(0, 1.9, 0); tossBat.visible = false; scene.add(tossBat);

  // ---------- 3D Confetti Particles ----------
  const confettiPool = [];
  const confGeo = new THREE.BoxGeometry(0.18, 0.18, 0.04);
  const confCols = [0xfacc15, 0xf97316, 0x34d399, 0xec4899, 0x38bdf8, 0xa855f7];
  for (let i = 0; i < 90; i++) {
    const m = new THREE.Mesh(confGeo, new THREE.MeshBasicMaterial({ color: confCols[i % confCols.length], side: THREE.DoubleSide }));
    m.visible = false; scene.add(m);
    confettiPool.push({ m, v: new THREE.Vector3(), rv: new THREE.Vector3(), life: 0 });
  }
  function burstConfetti(x, y, z, count = 48) {
    let used = 0;
    for (const c of confettiPool) {
      if (used >= count) break;
      if (c.life <= 0) {
        c.m.position.set(x, y, z); c.m.visible = true;
        c.v.set((Math.random()-0.5)*11, 5 + Math.random()*7, (Math.random()-0.5)*10);
        c.rv.set(Math.random()*9, Math.random()*9, Math.random()*9);
        c.life = 1.6 + Math.random() * 0.9;
        used++;
      }
    }
  }

  // ---------- Dynamic Cast of Articulated Characters ----------
  let heroRig = buildCharacterRig(null, { hasBat: true, hasHelmet: true, label: 'YOU' });
  let rivalRig = buildCharacterRig(null, { hasBat: false, label: 'RIVAL' });
  const umpRig = buildCharacterRig({ color: '#e2e8f0', style: 'jersey', num: '' }, { ump: true, label: 'UMP' });
  umpRig.root.position.set(2.35, 0, -7.8); umpRig.root.rotation.y = 0; scene.add(umpRig.root);

  const fielders = [
    [-5.8, -6.2], [5.8, -5.6], [-5.4, 3.8], [5.5, 4.1]
  ].map(([fx, fz], i) => {
    const f = buildCharacterRig({ color: '#2563eb', style: 'jersey', num: ['07','45','11','03'][i] }, {});
    f.root.position.set(fx, 0, fz);
    f.root.lookAt(0, 0, 6.5);
    scene.add(f.root);
    return f;
  });
  scene.add(heroRig.root);
  scene.add(rivalRig.root);

  function rebuildCast(playerChar, rivalChar, playerRole) {
    scene.remove(heroRig.root); scene.remove(rivalRig.root);
    // Omit floating tag above near player so camera view stays 100% unobstructed (name shows in HUD bar!)
    heroRig = buildCharacterRig(playerChar, { hasBat: playerRole === 'bat', hasHelmet: playerRole === 'bat', label: '' });
    rivalRig = buildCharacterRig(rivalChar, { hasBat: playerRole === 'bowl', hasHelmet: playerRole === 'bowl', label: rivalChar.name.split(' ')[0].toUpperCase() });
    if (rivalRig.tagSprite) rivalRig.tagSprite.scale.set(1.25, 0.31, 1);
    scene.add(heroRig.root); scene.add(rivalRig.root);
  }

  // Animate joints cleanly by state
  function poseRig(rig, pose, t, swingAnim = 0, shotDir = 0) {
    rig.hips.position.y = 0.94; rig.hips.rotation.set(0, 0, 0);
    rig.torso.rotation.set(0, 0, 0);
    rig.legL.hip.rotation.set(0, 0, 0); rig.legR.hip.rotation.set(0, 0, 0);
    rig.legL.shin.rotation.set(0, 0, 0); rig.legR.shin.rotation.set(0, 0, 0);
    rig.armL.sh.rotation.set(0, 0, 0.14); rig.armR.sh.rotation.set(0, 0, -0.14);
    rig.armL.elbow.rotation.set(-0.2, 0, 0); rig.armR.elbow.rotation.set(-0.2, 0, 0);
    rig.batPivot.rotation.set(0.35, 0, 0.15);
    rig.slashMat.opacity = 0;

    if (pose === 'idle_bat') {
      const breath = Math.sin(t * 2.8) * 0.025;
      rig.hips.position.y = 0.88 + breath;
      rig.torso.rotation.x = 0.24;
      rig.armR.sh.rotation.set(-0.55 + Math.max(0, Math.sin(t * 3.5)) * 0.18, 0, -0.18);
      rig.armL.sh.rotation.set(-0.48, 0.25, 0.12);
      rig.armR.elbow.rotation.x = -0.65;
    } else if (pose === 'swing') {
      const p = Math.max(0, Math.min(1, 1 - swingAnim / 0.36));
      const arc = Math.sin(p * Math.PI);
      rig.torso.rotation.y = (p - 0.35) * 1.35 * (shotDir || 1);
      rig.torso.rotation.x = 0.18;
      rig.armR.sh.rotation.set(-1.35 - arc * 0.85, (shotDir || 1) * arc * 0.7, -0.35);
      rig.armL.sh.rotation.set(-1.2 - arc * 0.75, 0.4, 0.25);
      rig.batPivot.rotation.set(-0.6 + arc * 1.4, 0, 0);
      rig.slashMat.opacity = Math.max(0, Math.sin(p * Math.PI) * 0.82);
      rig.slashMesh.rotation.z = (shotDir || 1) * (p - 0.5) * 2.2;
    } else if (pose === 'run') {
      const ph = t * 14;
      rig.hips.position.y = 0.90 + Math.abs(Math.sin(ph)) * 0.11;
      rig.torso.rotation.x = 0.22;
      rig.legL.hip.rotation.x = Math.sin(ph) * 0.75; rig.legR.hip.rotation.x = -Math.sin(ph) * 0.75;
      rig.legL.shin.rotation.x = Math.max(0, -Math.sin(ph)) * 0.65;
      rig.legR.shin.rotation.x = Math.max(0, Math.sin(ph)) * 0.65;
      rig.armL.sh.rotation.x = -Math.sin(ph) * 0.85; rig.armR.sh.rotation.x = Math.sin(ph) * 0.85 - 0.35;
    } else if (pose === 'bowl_release') {
      rig.armR.sh.rotation.x = -t * 16; // Windmill bowling release
      rig.torso.rotation.x = 0.32;
    } else if (pose === 'dance') {
      const b = Math.abs(Math.sin(t * 9.5 + rig.root.position.x));
      rig.hips.position.y = 0.90 + b * 0.28;
      rig.hips.rotation.y = Math.sin(t * 5 + rig.root.position.x) * 0.5;
      rig.armL.sh.rotation.set(-2.6 + Math.sin(t * 12) * 0.45, 0, 0.35);
      rig.armR.sh.rotation.set(-2.6 - Math.sin(t * 12) * 0.45, 0, -0.35);
      rig.legL.hip.rotation.x = Math.sin(t * 9.5) * 0.38; rig.legR.hip.rotation.x = -Math.sin(t * 9.5) * 0.38;
    } else if (pose === 'ump_out') {
      rig.armR.sh.rotation.set(-3.0, 0, -0.1);
    } else if (pose === 'ump_six') {
      rig.armL.sh.rotation.set(-2.9, 0, 0.25); rig.armR.sh.rotation.set(-2.9, 0, -0.25);
    } else if (pose === 'ump_four') {
      rig.armR.sh.rotation.set(0, 0, -1.5 + Math.sin(t * 11) * 0.4);
    } else if (pose === 'kalesh') {
      rig.torso.rotation.x = 0.16;
      rig.armR.sh.rotation.set(-1.35, 0, -0.2 + Math.sin(t * 14) * 0.45);
      rig.armL.sh.rotation.set(-1.25, 0, 0.25 - Math.sin(t * 12) * 0.45);
      rig.head.rotation.y = Math.sin(t * 10) * 0.2;
    } else {
      rig.hips.position.y = 0.89 + Math.sin(t * 2.2 + rig.root.position.x) * 0.02;
      rig.torso.rotation.x = 0.15;
    }
  }

  // Smooth Camera Controller
  const camTargetPos = new THREE.Vector3(0, 4, 15);
  const camTargetLook = new THREE.Vector3(0, 1.4, 0);
  const curLook = new THREE.Vector3(0, 1.4, 0);

  function resize() {
    const r = container.getBoundingClientRect();
    const w = Math.max(300, r.width), h = Math.max(240, r.height);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  window.addEventListener('resize', resize);
  resize();

  let prevPhase = '', prevCastKey = '';
  let lastFlash = 0;

  return {
    resize,
    burstConfetti,
    shatterStumps(which) { (which === 'near' ? nearStumps : farStumps).shatter(); },
    resetStumps() { nearStumps.reset(); farStumps.reset(); },
    setSkyMood(mood) {
      if (mood === 'final') { scene.background.setHex(0x1b0b33); scene.fog.color.setHex(0x1e0f38); }
      else if (mood === 'classic') { scene.background.setHex(0x141028); scene.fog.color.setHex(0x14112c); }
      else { scene.background.setHex(0x090f24); scene.fog.color.setHex(0x0a1129); }
    },
    renderFrame(G, pChar, rChar, dt, t) {
      // Rebuild cast only when captain/rival/role changes
      const castKey = `${pChar.id}|${rChar.id}|${G.playerRole}`;
      if (castKey !== prevCastKey) { prevCastKey = castKey; rebuildCast(pChar, rChar, G.playerRole); }
      if (G.phase !== prevPhase) {
        if (G.phase === 'kalesh') burstConfetti(0, 2, 0, 12);
        prevPhase = G.phase;
      }

      // Position batter & bowler in real 3D meters!
      const isBat = G.playerRole === 'bat';
      const batZ = 7.45, bowlStartZ = -8.6;
      if (G.phase === 'kalesh') {
        heroRig.root.position.set(-0.95, 0, 0.2); heroRig.root.rotation.y = Math.PI / 2;
        rivalRig.root.position.set(0.95, 0, 0.2); rivalRig.root.rotation.y = -Math.PI / 2;
      } else if (isBat) {
        heroRig.root.position.set(-0.62 + G.shotDir * 0.32, 0, batZ);
        heroRig.root.rotation.y = Math.PI; // Facing down pitch toward bowler
        rivalRig.root.position.set(0.18, 0, bowlStartZ + G.bowlerProg * 2.2);
        rivalRig.root.rotation.y = 0; // Facing batter
      } else {
        rivalRig.root.position.set(-0.22, 0, -7.2);
        rivalRig.root.rotation.y = 0;
        heroRig.root.position.set(0.18, 0, 8.6 - G.bowlerProg * 2.2);
        heroRig.root.rotation.y = Math.PI;
      }

      // Animate poses
      const dancing = G.danceMode || G.phase === 'result';
      if (G.phase === 'kalesh') {
        poseRig(heroRig, 'kalesh', t); poseRig(rivalRig, 'kalesh', t + 0.5);
      } else if (dancing) {
        poseRig(heroRig, 'dance', t); poseRig(rivalRig, 'idle', t);
      } else if (isBat) {
        poseRig(heroRig, G.swingAnim > 0 ? 'swing' : 'idle_bat', t, G.swingAnim, G.shotDir);
        poseRig(rivalRig, G.phase === 'bowling_run' ? 'run' : (G.phase === 'ball_flight' ? 'bowl_release' : 'idle'), t);
      } else {
        poseRig(heroRig, G.phase === 'bowling_run' ? 'run' : 'idle', t);
        poseRig(rivalRig, G.phase === 'hit_flight' ? 'swing' : 'idle_bat', t, G.phase === 'hit_flight' ? 0.22 : 0, 0);
      }
      fielders.forEach((f, idx) => {
        poseRig(f, dancing ? 'dance' : 'idle', t + idx * 0.4);
      });
      const umpPose = G.umpirePose === 'out' ? 'ump_out' : (G.umpirePose === 'six' ? 'ump_six' : (G.umpirePose === 'four' ? 'ump_four' : 'idle'));
      poseRig(umpRig, umpPose, t);

      // Update Stump & Confetti physics
      nearStumps.step(dt); farStumps.step(dt);
      confettiPool.forEach(c => {
        if (c.life > 0) {
          c.life -= dt; c.v.y -= 9.5 * dt; c.m.position.addScaledVector(c.v, dt);
          c.m.rotation.x += c.rv.x * dt; c.m.rotation.y += c.rv.y * dt;
          if (c.life <= 0) c.m.visible = false;
        }
      });

      // Toss bat animation
      tossBat.visible = G.phase === 'toss';
      if (tossBat.visible) {
        tossBat.rotation.x = t * 4.8;
        tossBat.rotation.z = Math.sin(t * 2.1) * 0.25;
        tossBat.position.y = 3.15 + Math.abs(Math.sin(t * 3.0)) * 0.85;
      }

      // Sync 3D Ball position from normalized game physics [x:-1..1, y:0..3, z:0..1]
      const showBall = G.ball.active || G.phase === 'ball_flight' || G.phase === 'hit_flight';
      ball.visible = showBall;
      if (showBall) {
        const bx = G.ball.x * 5.6;
        const by = Math.max(0.12, G.ball.y * 1.9);
        const bz = 8.4 - G.ball.z * 16.8;
        ball.position.set(bx, by, bz);
        ball.rotation.x += dt * 18; ball.rotation.z += dt * 12;
        ballTrailPts.unshift(ball.position.clone());
        if (ballTrailPts.length > ballTrail.length) ballTrailPts.pop();
        ballTrail.forEach((sp, i) => {
          if (ballTrailPts[i]) { sp.visible = true; sp.position.copy(ballTrailPts[i]); }
          else sp.visible = false;
        });
      } else {
        ballTrailPts.length = 0; ballTrail.forEach(sp => sp.visible = false);
      }

      // Pitch aim reticle (bowling) & sweet-spot timing ring (batting)
      aimRing.visible = G.playerRole === 'bowl' && G.phase === 'ready';
      if (aimRing.visible) {
        aimRing.position.set(G.aimX * 4.5, 0.05, -2.5 - G.aimZ * 6.5);
        const s = 0.92 + Math.sin(t * 8) * 0.1; aimRing.scale.set(s, s, 1);
      }
      sweetRing.visible = G.playerRole === 'bat' && G.phase === 'ball_flight' && G.ball.swingable;
      if (sweetRing.visible) {
        const dist = Math.abs(G.ball.z - G.ball.sweetZ);
        sweetRing.position.set(G.ball.x * 5.2, 1.05, 6.9);
        const r = Math.max(0.55, Math.min(2.1, dist * 4.8));
        sweetRing.scale.set(r, r, 1);
        sweetRing.material.color.setHex(dist < 0.095 ? 0x34d399 : 0xfacc15);
      }

      // Dynamic Cinematic Camera Director
      if (G.phase === 'title') {
        const ang = t * 0.22;
        camTargetPos.set(Math.sin(ang) * 14.5, 5.4 + Math.sin(ang * 2) * 0.8, Math.cos(ang) * 16.5);
        camTargetLook.set(0, 1.6, -1);
      } else if (G.phase === 'toss') {
        camTargetPos.set(Math.sin(t * 0.35) * 4.2, 2.7, 7.6);
        camTargetLook.set(0, 2.6, 0);
      } else if (G.phase === 'kalesh') {
        camTargetPos.set(Math.sin(t * 1.4) * 1.8, 1.95, 5.2);
        camTargetLook.set(0, 1.35, 0.2);
      } else if (dancing) {
        const ang = t * 0.85;
        camTargetPos.set(Math.sin(ang) * 6.5, 2.5, (isBat ? 7.2 : -6.5) + Math.cos(ang) * 6.2);
        camTargetLook.set(0, 1.45, isBat ? 6.0 : -5.5);
      } else if (G.phase === 'hit_flight' && showBall) {
        camTargetPos.set(ball.position.x * 0.35, 3.8, isBat ? 12.6 : -11.5);
        camTargetLook.copy(ball.position);
      } else if (isBat) {
        camTargetPos.set(-1.35 + G.shotDir * 0.35, 2.95, 13.1);
        camTargetLook.set(0, 1.3, -4.5);
      } else {
        camTargetPos.set(0.65, 2.95, 12.8);
        camTargetLook.set(G.aimX * 1.2, 1.15, -6.0);
      }

      // Apply camera shake on Six/Wicket impact
      const lerpAmt = Math.min(1, dt * 5.2);
      camera.position.lerp(camTargetPos, lerpAmt);
      curLook.lerp(camTargetLook, lerpAmt);
      if (G.shake > 0.2) {
        camera.position.x += (Math.random() - 0.5) * G.shake * 0.03;
        camera.position.y += (Math.random() - 0.5) * G.shake * 0.025;
      }
      camera.lookAt(curLook);

      renderer.render(scene, camera);
    }
  };
}
