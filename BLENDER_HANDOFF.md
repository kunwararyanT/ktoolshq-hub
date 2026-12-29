# Gali Cricket: Night Turf — v2.0 Summary & Blender MCP Handoff

Branch: `feat-gali-cricket-v2` (not merged to `main` yet).  
Purpose: hand off exact v2.0 status and the `GLTFLoader` character/prop specs so a local desktop session with **Blender** + the official **Blender Lab MCP** add-on can sculpt, rig, and drop `.glb` assets straight into `/gali-cricket/models/<id>.glb`.

> **Safety / Monetization Rule:** Keep every model, outfit, texture, voice line, and sign **100% original fictional parody**. Do not sculpt likenesses of real living politicians, athletes, or actors, and avoid trademarks, copyrighted audio, or scraped Street View textures.

---

## 1. Everything Built in Gali Cricket v2.0 So Far

All files live under `/gali-cricket/` and use **root-relative imports** (`/gali-cricket/*.js`) for Vercel `cleanUrls: true` compatibility:

| File | Responsibility |
|---|---|
| `gali-cricket/physics.js` | Pure ES module (zero Three.js/DOM deps). SI gravity (`9.81 m/s²`), quadratic drag, Magnus swing/drift, map-driven bounce restitution & pitch spin turn, swept stump-box collision (`nearStumpZ = +8.15`, `farStumpZ = -8.15`), cage wall/roof bounds (`±8.4 × ±13.0 × 7.4m`). Selectable **Gully Rules** (`oneTipOneHand`, `roofOut`, `trialBall`, `kaleshEnabled`) vs **Official Mini-Cricket** (`lbwEnabled`, `noBallOverstep`, `noBallHeight`, `strikerRotation`, `extrasEnabled`, `powerplayOvers`). Full live stats engine (`stage`, `CRR`, `RRR`, `projected`, `extras`, batting/bowling tables, bowled wickets, `wagonWheel`, `overSummaries`) and symmetric Hype/Finisher meters (`0..100` for both teams). |
| `gali-cricket/maps3d.js` | **5 distinct real-world-inspired Indian gully/rooftop maps** (stylized procedural architecture from public heritage references — no scraped Street View): **`chandni-chowk`** (Old Delhi havelis, Mughal gate/domes, blue doors, dry dusty mat), **`mumbai-chawl`** (Art Deco wings, Arabian Sea + Queen's Necklace coastal lamp arc, palms, wet skiddy turf), **`jaipur-pink`** (terracotta pink jharokha facades, scalloped parapets, chhatri domes, sandstone grip), **`bengaluru-turf`** (exposed brick/clay-jali cafés, rain trees, metro viaduct, fast even turf), **`kolkata-para`** (ochre/red colonial facades, teal shutters, cantilever bridge, yellow taxis, swing oxide floor). Idempotent `dispose()` per theme. |
| `gali-cricket/world3d.js` | Dynamic `setMap(mapId)` swapping themes with full GPU disposal, GLSL sky dome + PMREM night environment reflections, steel truss cage + netting, 4 bloom-ready floodlights, festoon bulbs, live **3D LED scoreboard**, K Tools HQ discovery hoardings (`K-THUMB LAB`, `DOMSCROOL + ARCADE · PRESS [K]`), flying LED-bail stumps, `GEELA`/`SOOKHA` spinning toss bat, dust puffs, confetti, fireworks, `triggerFinisherFX()`, `setBallVfx('normal'|'fire'|'ice'|'gold')`, and `getResourceStats()`. |
| `gali-cricket/characters3d.js` | Sculpted procedural rigs for **16 original fictional captains** across 4 styles (`jersey`, `filmy`, `neta`, `gully`), batting pads/gloves, sneakers, metallic helmet grilles/shades under PMREM reflections, smooth damped `poseRig()` with **`finisher_bat`** & **`finisher_bowl`**, leak-free `disposeRig()`, and optional **`tryLoadCustomGlbRig(charId, opts)`**. |
| `gali-cricket/audio-fx.js` | Zero-copyright Web Audio SFX engine (`DynamicsCompressorNode`, bat crack, bounce, net clang, wall thud, stump shatter, crowd roar/gasp, Desi dhol, night ambience, `playFinisher()`, `playTrialBell()`) plus **Custom Human / Meme Voice Pack** (`off` | `browser` | `custom` mode, mic recorder via `MediaRecorder` max 5s + `.mp3`/`.wav`/`.ogg` upload up to 2.5 MB saved locally in IndexedDB `ktools_gali_voiceclips_v1` across 6 slots: `intro`, `six`, `four`, `out`, `kalesh`, `finisher`). |
| `gali-cricket/multiplayer.js` | **2P Local Pass-and-Play** + **Online Room Code P2P (WebRTC)** via **lazy-loaded PeerJS `1.5.4`** (0 bytes downloaded on initial page boot; only fetched when clicking Host/Join Room). 4-char unambiguous room codes (`ktoolshq-gc-v2-<CODE>`), `?room=CODE` invite links, rate-limited & sanitized 16-type packet whitelist, 5s heartbeat, graceful 2P Local fallback. |
| `gali-cricket/game3d.js` | Three.js `0.170.0` `EffectComposer` + `UnrealBloomPass` + `OutputPass` (`ACESFilmicToneMapping`, automatic fallback), Quality tiers (`auto`/`eco`/`high`/`ultra`), Camera presets (`broadcast`/`pro`/`dynamic`, portrait-safe FOV, clear `+Z` title corridor), `setMap()`, `triggerFinisherFX()` zoom/hitstop, `disposeRig()` on cast swaps, `getPerfStats()` with `renderer.info.memory`. |
| `gali-cricket/index.html` | Full v2.0 UI: 5-Map live picker, Play Mode & Rulebook toggles (`Roof Out`, `Trial Ball`), 4-tab 16-Captain picker, twin Hype progressbars + `🔥 FINISHER (Q)` + `E` perk, Live Scorecard & inline SVG Wagon Wheel (`#ovStats`, `S`), Online Room modal (`#ovOnline`), Voice Pack manager in Settings (`⚙️`), Desktop Fullscreen (`F` + Theater fallback), Mobile/Tablet Touch & Swipe controls (`>=48px` targets), Pause (`P`), **Secret Night Turf Pass (`K` / `#slotBadge`)**, ARIA dialogs (`role="dialog"`, `aria-modal`, `aria-live`, sync focus restore, `prefers-reduced-motion`), AdSense/SEO guides, and `<script type="importmap">` for Three.js `0.170.0`. |

### QA Verification Snapshot (`feat-gali-cricket-v2`)
- `node --check` passed on all 7 JS modules + extracted inline `<script type="module">`.
- `physics.js` unit assertions passed (gravity/drag/Magnus, dry vs wet spin turn, swept stumps at 35 m/s, Gully 1-tip/roof-out vs Official LBW/overstep/free-hit, stats math, symmetric hype).
- Headless Chromium WebGL (`SwiftShader`): `0` page errors, `0` console errors/warnings, `0` HTTP errors, `0` horizontal overflow at `1440×900`, `768×1024`, `390×844`, and `844×390`.
- PeerJS lazy-load confirmed (`0` requests on boot, `1` only after Host Room). First Contentful Paint / LCP: `308ms` local.
- WebGL driver-boundary leak audit: 10 map switches (`Δtextures = 0, Δbuffers = -40, Δprograms = 0`); 12 repeat captain swaps (`Δtextures = 0, Δbuffers = +1`).

---

## 2. Exact `characters3d.js` `GLTFLoader` Specs for Blender Exports

`tryLoadCustomGlbRig(charId, opts = {})` is already implemented in `gali-cricket/characters3d.js`.

- **Default model path:** `/gali-cricket/models/<id>.glb` (e.g., `/gali-cricket/models/chase.glb`, `/gali-cricket/models/chaiwala.glb`). Only lowercase letters, digits, `_`, and `-` are allowed in `<id>`.
- **Zero-404 safety:** `tryLoadCustomGlbRig` returns `null` immediately with **zero** network/CDN requests unless called with `{ enabled: true }`. Once real `.glb` files are placed in `gali-cricket/models/`, wire `rebuildCast` in `game3d.js` (or enable a manifest flag) to call `tryLoadCustomGlbRig(char.id, { enabled: true, label, shadow, scale })`, falling back gracefully to `buildCharacterRig()` on `null`.
- **Blender GLTF loader version:** `https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js` (binary `.glb`, single self-contained file with embedded PBR textures; use `glTF 2.0` export in Blender with **+Y Up** enabled — Blender default export setting).
- **Scale & Origin:**
  - `1 Blender unit = 1 meter` (`scale = 1.0` default; override via `opts.scale`).
  - Character standing height: **~`1.80 m – 1.88 m`** (matches existing rig; floating `tagSprite` sits at `y = 2.08 m`, `slashMesh` sits at `(0, 1.02, 0.50)`).
  - Origin `(0, 0, 0)` **between the soles of the shoes**, flush with ground plane `y = 0`.
  - Hips rest height: **`y ≈ 0.94 m`**.
- **Orientation (Forward Axis):**
  - Model front faces **`+Z`** in Three.js after glTF export (in Blender with standard `+Y Up` glTF export, model faces **`-Y`**).
  - Left side (`armL`, `legL`) on **`-X`**; Right side (`armR`, `legR`, bat hand) on **`+X`**. (`game3d.js` rotates near batter by `Math.PI` to face the bowler down `-Z`, and bowler stays at `rotation.y = 0` facing `+Z`).
- **Shadows & Materials:**
  - `GLTFLoader` sets `castShadow = (opts.shadow !== false)` and `receiveShadow = true` on every child `Mesh`.
  - Use `Principled BSDF` PBR (`roughness`, `metallic`, `baseColor` / packed `ORM` textures). Keep helmet shells/shades/chrome glossy (`roughness 0.12–0.22`) so the `PMREMGenerator` night stadium reflections pop.
  - Keep texture maps `<= 1024×1024` (512px for accents) and target `<= 8k–15k` triangles per character so mobile `eco`/`high` stays at 60 FPS with bloom.
- **Auto-Mapped Bone / Node Names (`findRigNode`):**
  Name armature bones or child empties with **any** of these exact names (case-matched by `findRigNode`; missing bones gracefully fall back to dummy `Group`s so `poseRig()` never throws):

| Rig Slot | Accepted Names |
|---|---|
| `hips` | `Hips`, `Pelvis`, `Root` |
| `torso` | `Spine`, `Spine1`, `Torso`, `Chest` |
| `neck` | `Neck` |
| `head` | `Head` |
| `armL.sh` / `elbow` / `hand` | `LeftArm` / `UpperArmL` / `ArmL` · `LeftForeArm` / `LowerArmL` / `ForeArmL` · `LeftHand` / `HandL` |
| `armR.sh` / `elbow` / `hand` | `RightArm` / `UpperArmR` / `ArmR` · `RightForeArm` / `LowerArmR` / `ForeArmR` · `RightHand` / `HandR` |
| `legL.hip` / `shin` / `foot` | `LeftUpLeg` / `ThighL` / `LegL` · `LeftLeg` / `ShinL` / `CalfL` · `LeftFoot` / `FootL` |
| `legR.hip` / `shin` / `foot` | `RightUpLeg` / `ThighR` / `LegR` · `RightLeg` / `ShinR` / `CalfR` · `RightFoot` / `FootR` |

  *(Both `Hips` and `Spine`/`Torso` should exist for `_hasMatchedBones = true`.)*

- **Expected Animation Clip Names (Lowercased by `AnimationMixer`):**
  `poseRig()` looks up `rig.actions[pose.toLowerCase()]` and falls back to `rig.actions.idle`. Export non-linear actions named exactly:
  - `idle` (fielder crouch sway / default fallback)
  - `idle_bat` (side-on batting stance + subtle bat tap)
  - `swing` (directional bat swing)
  - `run` (sprint cycle)
  - `bowl_run` (approach run-up)
  - `bowl_release` (leap + windmill release)
  - `dive_catch` (diving fielding lunge)
  - `dance` (celebration bhangra bounce)
  - `ump_out`, `ump_six`, `ump_four`, `ump_wide` (umpire signals)
  - `kalesh` (animated pointing argument standoff)
  - `finisher_bat` (leaping helicopter / sky-rip swing)
  - `finisher_bowl` (explosive jump gather + thunderbolt launch)
- **Prop Attachment Notes:**
  - `tryLoadCustomGlbRig` creates a dummy `batPivot` / `batMesh: null`; if sculpting a batter variant, either include the willow bat mesh bound to `RightHand` (with visibility toggled in animation clips or named `CricketBat`) or attach a shared bat mesh to `armR.hand` during integration.
  - Ensure `disposeRig(rig)` continues to be called on cast swaps (it disposes cloned geometries, materials, and non-shared textures cleanly).

---

## 3. Characters & 3D Upgrades to Build Next in Local Blender MCP

### A. Complete 16 Captain Roster (`/gali-cricket/models/<id>.glb`)

| `<id>` | Category | Name / Occupation Parody | Number | Key Visual Props & Silhouette |
|---|---|---|---|---|
| `chase` | `sports` | Chase Bhai (Cover Drive Pro) | `18` | Orange athletic cricket tee, dark helmet + metallic face grille, batting pads, trimmed beard |
| `thala` | `sports` | Captain Coolji (Last-Ball Finisher) | `07` | Gold/yellow jersey, sharp dark visor helmet, calm wicketkeeper/finisher build |
| `hitman` | `sports` | Sharmaji Hit (Lazy Opener) | `45` | Royal blue jersey, relaxed broad athletic stance, batting pads & gloves |
| `boom` | `sports` | Toe-Crusher Rao (Yorker Specialist) | `93` | Cyan bowling jersey, sleek runner build, wrist tape, athletic cap |
| `king` | `actor` | Romesh Romantic (Arms-Open Hero) | `01` | Crimson open collar jacket over white tee, reflective aviators, swept hair |
| `bhai` | `actor` | Dabangg Chacha (Bracelet Swag) | `10` | Violet jacket, signature turquoise stone bracelet, broad chest, shades |
| `rocky` | `actor` | Rocky Bhau (Shades & Beard) | `88` | Amber-brown rugged jacket, full sculpted beard, dark aviators, heavy chain |
| `khiladi` | `actor` | Subah 4AM Raju (Stuntman Captain) | `04` | Emerald fitted action jacket, lean stuntman proportions, sporty stubble |
| `mantri` | `neta` | Mantri Ji (Mic & Waistcoat) | `00` | Crisp white kurta + saffron Nehru waistcoat, collar lapel mic, glasses |
| `neta` | `neta` | Chunav Bhaiya (Free Floodlights) | `24` | White kurta + blue Nehru waistcoat, pocket square, rolled sleeves |
| `sarpanch` | `neta` | Sarpanch Ji (On-Spot Faisla) | `99` | Cream kurta + amber waistcoat, classic mustache, gamcha shoulder drape |
| `mla` | `neta` | VIP Siren Babu (Convoy Entry) | `05` | Silver-slate kurta + dark navy waistcoat, lapel pin, confident posture |
| `chaiwala` | `gully` | Babu Chaiwala (Cutting Master) | `88` | White tee, maroon bib apron w/ steaming kettle badge, forehead bandana, mustache |
| `rider` | `gully` | Turbo Bunty (10-Min Express) | `09` | Hi-vis orange/lime windbreaker, reflective chest stripes, backpack straps, open-face visor helmet |
| `coder` | `gully` | Debug Dev (Night Shift Coder) | `64` | Dark slate hoodie + `>_` glowing cyan badge, rectangular glasses, ID lanyard, smartwatch |
| `uncle` | `gully` | Tiwari Uncle (Society Secretary) | `60` | Striped tucked polo, high-waisted belt trousers, gold reading specs, silver temples, pea whistle |

*(Plus shared supporting models: `umpire.glb` — white shirt, dark trousers, wide-brimmed sun hat, sunglasses, raised index finger bone; `fielder.glb` — generic blue team squad member with swappable jersey color/number.)*

### B. Priority Order & Bonus World/Prop Upgrades for Blender
1. **Wave 1 (Hero Showcase — 4 captains + Umpire):** `chase.glb`, `king.glb`, `mantri.glb`, `chaiwala.glb`, `umpire.glb` — verify lighting, `PMREM` reflections, shadow grounding, `finisher_bat` & `finisher_bowl` animation blend, and FPS on mobile before doing the remaining 12.
2. **Wave 2 (Remaining 12 captains + `fielder.glb`):** export with shared armature template + atlas textures (`<=1024px`) so swapping rigs keeps memory flat.
3. **Wave 3 (Hero Props `.glb` — optional):**
   - High-detail **Kashmir Willow Cricket Bat** (contoured spine, sticker UV, rubber diamond grip, separate `GEELA`/`SOOKHA` toss texture variant).
   - Detailed **LED-Bail Wickets** with separate stump/bail rigid bodies for cleaner shatter physics.
   - Iconic regional landmark hero meshes (dropped cleanly outside `|x| > 9.4` / `|z| > 14.5`): carved Chandni Chowk *jharokha* archway, Mumbai *kaali-peeli* cab, Jaipur scalloped *chhatri* dome, Bengaluru rain-tree trunk/canopy, Kolkata yellow Ambassador-style cab silhouette (unbranded).
4. **Post-Export Integration Checklist (When `.glb`s Exist):**
   - Add a `models.json` manifest (or `AVAILABLE_GLB_IDS` `Set`) in `gali-cricket/` so `game3d.js` only fetches `.glb` files that actually exist (preserving 0 console 404s!).
   - Run the existing QA suite (`static_audit.py`, `verify_v2.py`, WebGL leak check across 12 captain swaps & 10 map switches) and visually check all 4 viewports (`1440×900`, `768×1024`, `390×844`, `844×390`).
   - Run a small CSS tweak if desired: make mobile bowling delivery pills a strict 2×2 grid (`FAST`/`YORK` + `SPIN`/`BNCE`) and trim ~4px top margin on `.modal-badge` at `max-height: 98%`.
