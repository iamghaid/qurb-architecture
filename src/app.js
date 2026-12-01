// Qurb · how it works — v9: a clean isometric diagram where the data is the hero.
// Each scenario is a list of steps; every step shows, over its station, the real
// data in the shape it has at that moment (screen → Dart → HTTPS → server →
// rows → JSON → screen). Structure and values come from data.js, xray.js and
// schema.js (read from Qurb's code). See SPEC.md, «النسخة 9».
import * as THREE from 'three';
import CameraControls from 'camera-controls';
import { N8AOPass } from 'n8ao';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import gsap from 'gsap';
import { STATIONS, REQUESTS, UI, ORDER, SERVICES } from './data.js';
import { LAYERS, XRAY, layersFor } from './xray.js';
import { erGraph, pkOf, CLASSES } from './schema.js';
import './app.css';

CameraControls.install({ THREE });
gsap.ticker.lagSmoothing(0);

// ───────────────────────────────────────────── basics
const $ = (s) => document.querySelector(s);
const L = (en, ar) => ({ en, ar });
let lang = (() => { try { return localStorage.getItem('qurb-arch-lang') || 'ar'; } catch { return 'ar'; } })();
const T = (o) => (o == null ? '' : typeof o === 'string' ? o : o[lang] ?? o.en ?? '');
const hasArabic = (s) => /[؀-ۿ]/.test(s);
const FONT = "'Thmanyah Sans', 'Segoe UI', Tahoma, sans-serif";
const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, 'DejaVu Sans Mono', 'Thmanyah Sans', monospace";
const PAL = {
  light: {
    sand: '#fdf9f2', card: '#ffffff', paper: '#ffffff', inset: '#f1ede6', ink: '#1c1c18', ink2: '#40484f', muted: '#6f6a61',
    line: '#e2dbcf', terra: '#9b4511', sky: '#006192', amber: '#9d6a23', navy: '#00486e',
    code: '#faf7f1', board: '#fbf8f2', rowline: '#efe9df', boardLine: '#d9d0c1', erBorder: '#d9d1c3', nul: '#a9a296', comment: '#8a8378', dots: 'rgba(64,72,79,0.16)',
    bg: 0xfdf9f2, ground: 0xfbf6ec, plate: 0xfffdf8, plateSide: 0xf3ede2, top: 0xf4efe6, soft: 0xe9e3d8, white: 0xffffff,
    hemi: [0xfffaf0, 0xefe4d2, 1.8], sun: 2.1, ao: 0x5a3a20, face: 0xfbfaf7,
  },
  dark: {
    sand: '#17130f', card: '#221c17', paper: '#241e19', inset: '#2e2620', ink: '#f3eee5', ink2: '#c2baae', muted: '#9a9184',
    line: '#3d342b', terra: '#e98552', sky: '#6db6e0', amber: '#dba65c', navy: '#9fcdea',
    code: '#1b1713', board: '#1e1915', rowline: '#332b24', boardLine: '#4a3f34', erBorder: '#4a3f34', nul: '#756c60', comment: '#8a8174', dots: 'rgba(243,238,229,0.09)',
    bg: 0x17130f, ground: 0x1d1813, plate: 0x3d3833, plateSide: 0x322d29, top: 0x47413b, soft: 0x58514a, white: 0x47413b,
    hemi: [0xeeeae4, 0x25211d, 1.7], sun: 2.2, ao: 0x000000, face: 0xeeeae3,
  },
};
let theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
const C = { ...PAL[theme] };
// one colour per scenario, from the brand palette (no green)
const SCEN_COLORS = ['#9b4511', '#006192', '#9d6a23', '#00486e', '#c0622a', '#805209', '#2f6f93'];
const colorOf = (i) => SCEN_COLORS[i % SCEN_COLORS.length];
const params = new URLSearchParams(location.search);

const TXT = {
  go: L('Request', 'الطلب'), back: L('Answer', 'الرد'),
  watch: L('Watch a request', 'شاهد طلبًا'),
  title: L('How does Qurb work?', 'كيف يعمل قُرب؟'),
  body: L('Pick a scenario and follow the same data step by step: from the screen, through the internet and the server, into the database — and back.',
    'اختر سيناريو وتابع البيانات نفسها خطوة بخطوة: من الشاشة، عبر الإنترنت والخادم، إلى قاعدة البيانات، ثم رجوعها.'),
  becomes: L('becomes', 'يصير'),
  tap: L('Tap a table to zoom in', 'اضغط على جدول لتقرّب عليه'),
  pick: L('Choose a scenario', 'اختر سيناريو'),
  steps: (n) => L(`${n} steps`, `${n} خطوات`),
  full: L('Full size', 'حجم كامل'), fit: L('Fit', 'ملاءمة'),
  tapZoom: L('Tap to enlarge', 'اضغط للتكبير'), tapInfo: L('Tap for details', 'اضغط للتفاصيل'),
  service: L('Outside service', 'خدمة خارجية'), station: L('Station', 'محطة'),
  usedBy: L('Connected to', 'متصلة بـ'), usedIn: L('Appears in', 'تظهر في'), notUsed: L('Not used in the scenarios shown here.', 'لا تظهر في السيناريوهات المعروضة هنا.'),
  details: L('Technical details', 'التفاصيل التقنية'), stepN: (k) => L(`step ${k}`, `الخطوة ${k}`),
  stepOf: (k, n) => L(`${k} / ${n}`, `${k} / ${n}`),
};

// ───────────────────────────────────────────── renderer, scene, camera
const stage = $('#stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(C.bg);

// orthographic: 1 world unit = `zoom` pixels
const camera = new THREE.OrthographicCamera(-innerWidth / 2, innerWidth / 2, innerHeight / 2, -innerHeight / 2, 0.1, 600);
camera.zoom = 14;
const EL = THREE.MathUtils.degToRad(33), AZ = THREE.MathUtils.degToRad(17);
const DIR = new THREE.Vector3(Math.sin(AZ) * Math.cos(EL), Math.sin(EL), Math.cos(AZ) * Math.cos(EL));
camera.position.copy(DIR).multiplyScalar(120);
camera.lookAt(0, 0, 0);
const controls = new CameraControls(camera, renderer.domElement);
controls.smoothTime = 0.55;
controls.draggingSmoothTime = 0.12;
controls.minZoom = 3; controls.maxZoom = 140;
controls.minPolarAngle = THREE.MathUtils.degToRad(30);
controls.maxPolarAngle = THREE.MathUtils.degToRad(72);
controls.mouseButtons.right = CameraControls.ACTION.TRUCK;
controls.mouseButtons.wheel = CameraControls.ACTION.ZOOM;
controls.touches.two = CameraControls.ACTION.TOUCH_ZOOM_TRUCK;
controls.touches.one = CameraControls.ACTION.TOUCH_ROTATE;

// light: soft daylight + a warm sky fill
const hemi = new THREE.HemisphereLight(...C.hemi);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff4e2, C.sun);
sun.position.set(-30, 60, 40);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.camera.left = -60; sun.shadow.camera.right = 60; sun.shadow.camera.top = 40; sun.shadow.camera.bottom = -40;
sun.shadow.camera.far = 200;
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
sun.shadow.radius = 6;
scene.add(sun);

// post: ambient occlusion gives the matte "maquette" depth
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { samples: 4, type: THREE.HalfFloatType }));
const ao = new N8AOPass(scene, camera, innerWidth, innerHeight);
ao.configuration.aoRadius = 2.2;
ao.configuration.distanceFalloff = 1.2;
ao.configuration.intensity = 2.2;
ao.configuration.color = new THREE.Color(C.ao);
ao.configuration.gammaCorrection = false;
ao.setQualityMode('Medium');
composer.addPass(ao);
composer.addPass(new OutputPass());
let lite = params.get('quality') === 'low';

// ───────────────────────────────────────────── canvas helpers (crisp text)
function makeCanvas(w, h, res) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * res); c.height = Math.round(h * res);
  const g = c.getContext('2d');
  g.scale(res, res);
  return [c, g];
}
function texOf(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function fit(g, text, max) {
  let t = String(text);
  if (g.measureText(t).width <= max) return t;
  while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1);
  return t + '…';
}
// draws text; Arabic runs right-to-left and aligns to the right edge of the box
function txt(g, text, x, y, max, align) {
  const s = fit(g, text, max);
  const ar = hasArabic(s);
  g.direction = ar ? 'rtl' : 'ltr';
  const a = align || (ar ? 'right' : 'left');
  g.textAlign = a;
  g.fillText(s, a === 'right' ? x + max : a === 'center' ? x + max / 2 : x, y);
  g.direction = 'ltr'; g.textAlign = 'left';
}
function wrapWords(g, text, max) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let cur = '';
  words.forEach((w) => {
    const n = cur ? cur + ' ' + w : w;
    if (g.measureText(n).width > max && cur) { lines.push(cur); cur = w; } else cur = n;
  });
  if (cur) lines.push(cur);
  return lines;
}
function wrapChars(g, line, max) {
  if (g.measureText(line).width <= max) return [line];
  const out = [];
  let cur = '';
  for (const ch of line) {
    if (g.measureText(cur + ch).width > max && cur) { out.push(cur); cur = '   ' + ch; } else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}

// ───────────────────────────────────────────── materials
const mat = (color, rough = 0.85, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
const M = {
  plate: mat(C.plate, 0.9), plateSide: mat(C.plateSide, 0.9), inlay: mat(0xf1ede6, 0.95),
  ink: mat(0x2b2a26, 0.55, 0.1), soft: mat(C.soft, 0.85), terra: mat(0x9b4511, 0.7), sky: mat(0x006192, 0.6),
  amber: mat(0x9d6a23, 0.7), sand: mat(0xe7dccb, 0.9), white: mat(C.white, 0.8), navy: mat(0x00486e, 0.6),
};
function shadowAll(o) { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); }

// ───────────────────────────────────────────── world
const world = new THREE.Group();
scene.add(world);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: C.ground, roughness: 1 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
// faint dot grid
let gridMesh = null;
function buildGrid() {
  if (gridMesh) { scene.remove(gridMesh); gridMesh.material.map.dispose(); }
  const [c, g] = makeCanvas(64, 64, 2);
  g.fillStyle = C.dots; g.beginPath(); g.arc(32, 32, 1.6, 0, Math.PI * 2); g.fill();
  const t = texOf(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(200, 200);
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  grid.rotation.x = -Math.PI / 2; grid.position.y = 0.005;
  scene.add(grid);
  gridMesh = grid;
}
buildGrid();
function applyTheme() {
  Object.assign(C, PAL[theme]);
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name=theme-color]').content = C.sand;
  scene.background.set(C.bg);
  ground.material.color.set(C.ground);
  hemi.color.set(C.hemi[0]); hemi.groundColor.set(C.hemi[1]); hemi.intensity = C.hemi[2];
  sun.intensity = C.sun;
  ao.configuration.color = new THREE.Color(C.ao);
  M.plate.color.set(C.plate); M.plateSide.color.set(C.plateSide); M.soft.color.set(C.soft); M.white.color.set(C.white);
  $('#logo').src = theme === 'dark' ? '/logo.png' : '/logo-ink.png';
  buildGrid();
}

const SP = 11.5;            // distance between station centres
const PW = 7.4, PH = 0.8;   // platform width / height
const stations = {};        // id → { group, plate, top, pos, def }
let lanes = [];
let serviceTiles = [];
const rtl = () => lang === 'ar';
const portrait = () => innerWidth / innerHeight < 0.85;
let vertical = portrait();   // phones: the stations form a column, top to bottom
function slot(id) {
  const i = ORDER.indexOf(id);
  const d = (i - (ORDER.length - 1) / 2) * SP;
  return vertical ? new THREE.Vector3(0, 0, d) : new THREE.Vector3(d * (rtl() ? -1 : 1), 0, 0);
}

// ── station icons, built from simple shapes (matte, no textures except screens)
function phoneTexture(kind) {
  const [c, g] = makeCanvas(200, 380, 3);
  g.fillStyle = C.sand; g.fillRect(0, 0, 200, 380);
  g.fillStyle = '#2b2017'; g.fillRect(0, 0, 200, 66);
  if (logo.complete && logo.naturalWidth) { const h = 40, w = h * logo.naturalWidth / logo.naturalHeight; g.drawImage(logo, 100 - w / 2, 13, w, h); }
  const rows = kind === 'out' ? [[C.sky, 0.9], ['#e8dfd0', 0.7], ['#e8dfd0', 0.8]] : [['#e8dfd0', 0.85], ['#e8dfd0', 0.7], ['#e8dfd0', 0.78], [C.terra, 0.5]];
  rows.forEach(([col, w], i) => { rr(g, 18, 92 + i * 62, 164 * w, 42, 10); g.fillStyle = col; g.fill(); });
  return texOf(c);
}
const logo = new Image();
logo.src = '/logo.png';
function makePhone(kind, scale = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(2.0, 3.8, 0.24, 4, 0.22), M.ink);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 3.42), new THREE.MeshBasicMaterial({ map: phoneTexture(kind), toneMapped: false, color: 0xf2efe8 }));
  screen.position.z = 0.125;
  g.add(body, screen);
  g.scale.setScalar(scale);
  return g;
}
function icon(id) {
  const g = new THREE.Group();
  if (id === 'people') {
    [[-1.5, 0.95, M.terra], [0, 1.15, M.sky], [1.5, 0.85, M.amber]].forEach(([x, s, m]) => {
      const p = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 0.9, 8, 24), m); body.position.y = 0.95;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 20), m); head.position.y = 2.2;
      p.add(body, head); p.scale.setScalar(s); p.position.x = x;
      g.add(p);
    });
  } else if (id === 'app') {
    const ph = makePhone('app'); ph.position.y = 1.95; ph.rotation.x = -0.12;
    g.add(ph);
  } else if (id === 'edge') {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.26, 20, 64, Math.PI), M.soft);
    arch.position.y = 0.05;
    const lock = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(1.2, 1.0, 0.55, 3, 0.14), M.amber); body.position.y = 1.05;
    const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.1, 12, 32, Math.PI), M.soft); shackle.position.y = 1.55;
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.6, 16), M.ink); hole.rotation.x = Math.PI / 2; hole.position.y = 1.0;
    lock.add(body, shackle, hole);
    g.add(arch, lock);
  } else if (id === 'server') {
    for (let i = 0; i < 3; i++) {
      const u = new THREE.Mesh(new RoundedBoxGeometry(3.4, 0.78, 2.4, 3, 0.12), M.soft); u.position.y = 0.45 + i * 0.9;
      const strip = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.16, 0.06, 2, 0.03), M.sky); strip.position.set(-0.35, 0.45 + i * 0.9, 1.21);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), M.terra); led.position.set(1.2, 0.45 + i * 0.9, 1.22);
      g.add(u, strip, led);
    }
  } else if (id === 'data') {
    for (let i = 0; i < 3; i++) {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.72, 64), i === 2 ? M.white : M.soft);
      cyl.position.y = 0.42 + i * 0.86;
      const band = new THREE.Mesh(new THREE.TorusGeometry(1.555, 0.045, 8, 64), M.terra);
      band.rotation.x = Math.PI / 2; band.position.y = 0.42 + i * 0.86 - 0.2;
      g.add(cyl, band);
    }
  } else if (id === 'output') {
    const ph = makePhone('out', 0.9); ph.position.set(-0.4, 1.75, 0); ph.rotation.x = -0.12;
    const bell = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.amber);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.08, 10, 32), M.amber); rim.rotation.x = Math.PI / 2;
    const badge = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), M.terra); badge.position.set(0.45, 0.55, 0.2);
    bell.add(dome, rim, badge); bell.position.set(1.5, 3.4, 0.4);
    g.add(ph, bell);
  }
  return g;
}

// platform label: a small sloped plaque on the front edge, readable from the iso view
function plaqueTexture(def) {
  const W = 620, H = 150;
  const [c, g] = makeCanvas(W, H, 3);
  rr(g, 0, 0, W, H, 22); g.fillStyle = C.paper; g.fill();
  g.lineWidth = 2; g.strokeStyle = C.line; g.stroke();
  g.font = `700 50px ${FONT}`; g.fillStyle = C.ink;
  txt(g, T(def.name), 34, 68, W - 68, rtl() ? 'right' : 'left');
  g.font = `500 32px ${FONT}`; g.fillStyle = C.ink2;
  txt(g, def.plaque, 34, 118, W - 68, rtl() ? 'right' : 'left');
  return texOf(c);
}
function buildStation(def) {
  const g = new THREE.Group();
  const plate = new THREE.Mesh(new RoundedBoxGeometry(PW, PH, PW, 5, 0.38), M.plate);
  plate.position.y = PH / 2;
  const top = new THREE.Mesh(new RoundedBoxGeometry(PW - 1.0, 0.06, PW - 1.0, 3, 0.03), new THREE.MeshStandardMaterial({ color: C.top, roughness: 0.95 }));
  top.position.y = PH + 0.01;
  const ic = icon(def.id);
  ic.position.set(0, PH, -0.7);
  // plaque on a little stand, tilted toward the camera
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6 * 150 / 620), new THREE.MeshBasicMaterial({ map: plaqueTexture(def), toneMapped: false, color: C.face }));
  pl.position.set(0, PH + 0.62, 2.55);
  pl.rotation.x = -0.62;
  const stand = new THREE.Mesh(new RoundedBoxGeometry(5.7, 0.2, 1.0, 2, 0.08), M.plateSide);
  stand.position.set(0, PH + 0.18, 2.62);
  g.add(plate, top, ic, stand);
  shadowAll(g);
  g.add(pl);
  g.position.copy(slot(def.id));
  g.userData.id = def.id;
  world.add(g);
  stations[def.id] = { group: g, plate, top, def, icon: ic };
}

// lanes: flat strips on the ground with moving chevrons
function arrowTexture(color) {
  const [c, g] = makeCanvas(128, 64, 2);
  g.fillStyle = color; g.globalAlpha = 0.16; g.fillRect(0, 0, 128, 64); g.globalAlpha = 1;
  g.strokeStyle = color; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(50, 18); g.lineTo(70, 32); g.lineTo(50, 46); g.stroke();
  const t = texOf(c); t.wrapS = THREE.RepeatWrapping;
  return t;
}
const LANE_Z = { go: -1.45, back: 1.45 };
function buildLane(from, to, kind) {
  const a = slot(from), b = slot(to);
  const len = vertical ? Math.abs(b.z - a.z) : Math.abs(b.x - a.x);
  const t = arrowTexture(kind === 'go' ? C.terra : C.sky);
  t.repeat.set(len / 1.3, 1);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.0), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2;
  if (vertical) {
    m.rotation.z = b.z < a.z ? Math.PI / 2 : -Math.PI / 2;
    m.position.set(LANE_Z[kind], 0.02, (a.z + b.z) / 2);
  } else {
    if (b.x < a.x) m.rotation.z = Math.PI;   // arrows point from → to
    m.position.set((a.x + b.x) / 2, 0.02, LANE_Z[kind]);
  }
  m.renderOrder = 1;
  world.add(m);
  lanes.push({ mesh: m, tex: t });
}
// outside services: small tiles behind their station
function serviceTexture(s) {
  const W = 420, H = 120;
  const [c, g] = makeCanvas(W, H, 3);
  rr(g, 0, 0, W, H, 18); g.fillStyle = C.paper; g.fill(); g.lineWidth = 2; g.strokeStyle = C.line; g.stroke();
  g.font = `700 36px ${FONT}`; g.fillStyle = C.ink; txt(g, T(s.name), 24, 54, W - 48, 'center');
  g.font = `500 24px ${FONT}`; g.fillStyle = C.ink2; txt(g, T(s.note), 24, 92, W - 48, 'center');
  return texOf(c);
}
function buildServices() {
  const per = {};
  SERVICES.forEach((s) => {
    const k = (per[s.parent] = (per[s.parent] || 0) + 1) - 1;
    const n = SERVICES.filter((x) => x.parent === s.parent).length;
    const base = slot(s.parent);
    const g = new THREE.Group();
    const tile = new THREE.Mesh(new RoundedBoxGeometry(3.3, 0.36, 1.25, 3, 0.12), M.plate);
    tile.position.y = 0.18;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 3.1 * 120 / 420), new THREE.MeshBasicMaterial({ map: serviceTexture(s), toneMapped: false, color: C.face }));
    face.rotation.x = -Math.PI / 2; face.position.y = 0.37;
    shadowAll(tile);
    g.add(tile, face);
    if (vertical) g.position.set(base.x + PW / 2 + 2.6, 0, base.z + (k - (n - 1) / 2) * 1.55);
    else g.position.set(base.x + (k - (n - 1) / 2) * 3.6, 0, -6.6);
    // dotted link to the station
    const pts = vertical
      ? [new THREE.Vector3(g.position.x - 1.7, 0.03, g.position.z), new THREE.Vector3(base.x + PW / 2, 0.03, base.z)]
      : [new THREE.Vector3(g.position.x, 0.03, -5.9), new THREE.Vector3(base.x, 0.03, -3.8)];
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: 0xb9ad9a, dashSize: 0.25, gapSize: 0.2 }));
    line.computeLineDistances();
    world.add(g, line);
    serviceTiles.push({ def: s, group: g, tile, line });
  });
}
function buildWorld() {
  world.clear();
  vertical = portrait();
  CARD_PX = vertical ? 560 : 860;
  CARD_W = CARD_PX / 100;
  lanes = []; serviceTiles = [];
  STATIONS.forEach(buildStation);
  buildLane('people', 'data', 'go');
  buildLane('data', 'output', 'back');
  buildServices();
}

// ───────────────────────────────────────────── data cards
// Every layer of xray.js becomes a white card over the station.
let CARD_PX = 860;         // canvas width of a card
let CARD_W = 8.6;          // its width in the world
const RES = 2.6;
const LAYER_OF = Object.fromEntries(LAYERS.map((l, i) => [l.k, i]));

function cardHeader(g, W, i, layer, sub, color) {
  rr(g, 22, 20, 40, 40, 12); g.fillStyle = color; g.fill();
  g.font = `700 22px ${FONT}`; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(String(i + 1), 42, 48); g.textAlign = 'left';
  const ar = rtl();
  g.font = `700 26px ${FONT}`; g.fillStyle = C.ink;
  if (ar) { txt(g, T(layer.name), 80, 48, W - 110, 'right'); } else txt(g, T(layer.name), 80, 48, W - 110, 'left');
  if (sub) { g.font = `500 18px ${MONO}`; g.fillStyle = C.muted; txt(g, sub, 80, 76, W - 110, ar ? 'right' : 'left'); }
}
// syntax colours for code lines
function paintCode(g, line, x, y) {
  const re = /(\/\/.*$)|("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?)|(\b\d[\d.:\-+T]*\b)|(\b(?:await|final|POST|GET|PUT|PATCH|DELETE|INSERT|UPDATE|SELECT|INTO|SET|WHERE|VALUES|true|false|null|NULL)\b)|([✓✗→←])/g;
  let last = 0, m, cx = x;
  const draw = (s, col) => { if (!s) return; g.fillStyle = col; g.fillText(s, cx, y); cx += g.measureText(s).width; };
  while ((m = re.exec(line))) {
    draw(line.slice(last, m.index), C.ink);
    if (m[1]) draw(m[1], C.comment);
    else if (m[2]) draw(m[2], C.terra);
    else if (m[3]) draw(m[3], C.sky);
    else if (m[4]) draw(m[4], C.navy);
    else draw(m[5], m[5] === '✓' ? C.sky : C.amber);
    last = re.lastIndex;
  }
  draw(line.slice(last), C.ink);
}
function drawLayerCard(key, d, color) {
  const i = LAYER_OF[key];
  const layer = LAYERS[i];
  const W = CARD_PX;
  const isFields = !!d.fields;
  const where = d.where ? T(d.where) : '';
  // measure first
  const [mc, mg] = makeCanvas(1, 1, 1);
  let body = [];
  let H = 0;
  const top = where ? 100 : 82;
  if (isFields) {
    mg.font = `700 25px ${FONT}`;
    body = d.fields.map(([a, b]) => ({ label: T(a), lines: wrapWords(mg, T(b), W - 92) }));
    H = top + body.reduce((s, f) => s + 44 + f.lines.length * 36 + 14, 0) + 18;
  } else {
    mg.font = `500 22px ${MONO}`;
    String(d.code).split('\n').forEach((ln) => body.push(...wrapChars(mg, ln, W - 76)));
    H = top + 18 + body.length * 33 + 30;
  }
  const [c, g] = makeCanvas(W, H, RES);
  rr(g, 2, 2, W - 4, H - 4, 22); g.fillStyle = C.paper; g.fill();
  g.lineWidth = 2; g.strokeStyle = C.line; g.stroke();
  rr(g, 2, 2, W - 4, 8, 4); g.fillStyle = color; g.fill();
  cardHeader(g, W, i, layer, where, color);
  let y = top;
  if (isFields) {
    body.forEach((f, k) => {
      const h = 44 + f.lines.length * 36;
      rr(g, 24, y, W - 48, h, 14); g.fillStyle = k === 0 ? 'rgba(155,69,17,0.07)' : C.inset; g.fill();
      g.font = `500 19px ${FONT}`; g.fillStyle = C.muted;
      txt(g, f.label, 46, y + 30, W - 92);
      g.font = `700 25px ${FONT}`; g.fillStyle = C.ink;
      f.lines.forEach((ln, j) => txt(g, ln, 46, y + 66 + j * 36, W - 92));
      y += h + 14;
    });
  } else {
    rr(g, 22, y, W - 44, H - y - 22, 14); g.fillStyle = C.code; g.fill();
    g.font = `500 22px ${MONO}`;
    body.forEach((ln, k) => paintCode(g, ln, 38, y + 40 + k * 33));
  }
  return { tex: texOf(c), w: W, h: H, canvas: c, title: T(layer.name) + (where ? ' · ' + where : '') };
}
function cardMesh(drawn, scale = CARD_W / CARD_PX) {
  const g = new THREE.Group();
  const w = drawn.w * scale, h = drawn.h * scale;
  const slab = new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.12, 3, 0.06), M.white);
  slab.position.z = -0.065;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: drawn.tex, toneMapped: false, color: C.face }));
  face.position.z = 0.0;
  slab.castShadow = true;
  g.add(slab, face);
  g.userData.size = [w, h];
  g.userData.canvas = drawn.canvas;
  g.userData.title = drawn.title;
  return g;
}
// a small arrow tag between two cards: "becomes JSON"
function arrowTag(text, color) {
  const W = 300, H = 120;
  const [c, g] = makeCanvas(W, H, RES);
  g.strokeStyle = color; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
  if (vertical) {
    g.beginPath(); g.moveTo(40, 30); g.lineTo(40, 100); g.moveTo(26, 86); g.lineTo(40, 100); g.lineTo(54, 86); g.stroke();
    g.font = `700 26px ${FONT}`; g.fillStyle = color; txt(g, text, 66, 74, W - 70, rtl() ? 'right' : 'left');
  } else {
    const dir = rtl() ? -1 : 1;
    const x0 = W / 2 - dir * 100, x1 = W / 2 + dir * 100;
    g.beginPath(); g.moveTo(x0, 82); g.lineTo(x1, 82); g.moveTo(x1 - dir * 16, 68); g.lineTo(x1, 82); g.lineTo(x1 - dir * 16, 96); g.stroke();
    g.font = `700 26px ${FONT}`; g.fillStyle = color; txt(g, text, 0, 50, W, 'center');
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W * CARD_W / CARD_PX, H * CARD_W / CARD_PX), new THREE.MeshBasicMaterial({ map: texOf(c), transparent: true, toneMapped: false, depthWrite: false }));
  m.userData.size = [W * CARD_W / CARD_PX, H * CARD_W / CARD_PX];
  return m;
}

// ── the ER map for the database step (light version of v8)
const ER = { HEAD: 54, CLS: 64, ROW: 36, PAD: 12, MAXH: 820, GAP: 26 };
const ERU = 0.0105;
const OPC = { INSERT: C.terra, UPDATE: C.amber, SELECT: C.sky };
const ERT = {
  linked: L('not read in this request', 'لم يُقرأ في هذا الطلب'),
  rel: L('Relations', 'العلاقات'),
  title: L('Database · what this request touches', 'قاعدة البيانات · ما يلمسه هذا الطلب'),
  pk: L('primary key', 'مفتاح أساسي'), fk: L('foreign key', 'مفتاح أجنبي'),
  many: (c, p) => L(`each ${c} row points to one ${p} row`, `كل صف في ${c} يشير إلى صف واحد في ${p}`),
  one: (c, p) => L(`each ${p} row has at most one ${c} row`, `لكل صف في ${p} صف واحد على الأكثر في ${c}`),
};
const measureCtx = document.createElement('canvas').getContext('2d');
const mw = (font, t) => { measureCtx.font = font; return measureCtx.measureText(t).width; };
const MONO_ER = MONO;
const cardH = (n) => (n.stub ? ER.HEAD + ER.ROW + 30 : ER.HEAD + ER.CLS + n.cols.length * ER.ROW + ER.PAD);
const cardW = (n) => {
  if (n.stub) return Math.max(230, mw(`700 23px ${MONO_ER}`, n.table) + 90);
  const K = CLASSES[n.table] || { orm: '—', api: '—', dart: '—' };
  const head = 14 + mw(`700 13px ${MONO_ER}`, n.op || 'SELECT') + 24 + mw(`700 23px ${MONO_ER}`, n.table) + 80;
  const cls = 2 * (Math.max(mw(`600 11px ${MONO_ER}`, 'SQLAlchemy') + 6 + mw(`600 15.5px ${MONO_ER}`, K.orm), mw(`600 11px ${MONO_ER}`, 'Dart') + 6 + mw(`600 15.5px ${MONO_ER}`, K.dart)) + 14);
  const api = mw(`600 11px ${MONO_ER}`, 'Pydantic') + 6 + mw(`600 15.5px ${MONO_ER}`, K.api) + 30;
  return Math.ceil(Math.min(520, Math.max(n.main ? 410 : 350, head, cls, api)));
};
const rowY = (n, i) => n.y + (n.stub ? ER.HEAD : ER.HEAD + ER.CLS) + i * ER.ROW + ER.ROW / 2;

function erLayout(rows) {
  const { nodes, edges } = erGraph(rows);
  const lv = new Map();
  const level = (n, d = 0) => {
    if (lv.has(n)) return lv.get(n);
    if (d > 12) return 0;
    const ps = edges.filter((e) => e.from === n).map((e) => e.to);
    const v = ps.length ? 1 + Math.max(...ps.map((p) => level(p, d + 1))) : 0;
    lv.set(n, v); return v;
  };
  nodes.forEach((n) => { n.w = cardW(n); n.h = cardH(n); level(n); });
  const maxL = Math.max(...nodes.map((n) => lv.get(n)));
  const cols = [];
  for (let L0 = maxL; L0 >= 0; L0--) {
    let list = nodes.filter((n) => lv.get(n) === L0);
    if (!list.length) continue;
    if (cols.length) {
      const bary = (n) => {
        const ys = edges.filter((e) => e.to === n && e.from.y !== undefined).map((e) => rowY(e.from, e.row));
        return ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : 1e6;
      };
      list = list.map((n, k) => [bary(n), k, n]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
    }
    let cur = [], hh = 0;
    const flush = () => { if (cur.length) cols.push(cur); cur = []; hh = 0; };
    list.forEach((n) => { if (cur.length && hh + n.h > ER.MAXH) flush(); cur.push(n); hh += n.h + ER.GAP; });
    flush();
    cols.forEach((col) => {
      if (col.placed) return;
      const tot = col.reduce((a, n) => a + n.h, 0) + ER.GAP * (col.length - 1);
      let y = -tot / 2;
      col.forEach((n) => { n.y = y; y += n.h + ER.GAP; });
      col.placed = true;
    });
  }
  nodes.forEach((n) => (n.c = cols.findIndex((col) => col.includes(n))));
  const lanesN = cols.map(() => 0);
  const top = Math.min(...nodes.map((n) => n.y));
  let chan = 0;
  edges.forEach((e) => {
    const a = e.from.c, b = e.to.c;
    e.adj = b === a + 1;
    e.l1 = lanesN[a]++;
    if (!e.adj) { e.l2 = lanesN[b - 1]++; e.ch = chan++; }
  });
  const gw = lanesN.map((k) => 58 + Math.max(0, k - 1) * 18);
  let x = 0;
  cols.forEach((col, c) => {
    const w = Math.max(...col.map((n) => n.w));
    col.forEach((n) => (n.x = x + (w - n.w) / 2));
    col.x = x; col.w = w;
    x += w + (c < cols.length - 1 ? gw[c] : 0);
  });
  const contentW = x;
  const laneX = (g, k) => cols[g].x + cols[g].w + 28 + k * 18;
  const yT = (k) => top - 34 - k * 18;
  edges.forEach((e) => {
    const f = e.from, p = e.to;
    const y1 = rowY(f, e.row), y2 = rowY(p, e.toRow);
    const sx = f.x + f.w, ex = p.x;
    if (e.adj) {
      const lx = laneX(f.c, e.l1);
      e.pts = [[sx, y1], [lx, y1], [lx, y2], [ex, y2]];
      e.badge = [lx, (y1 + y2) / 2];
    } else {
      const l1 = laneX(f.c, e.l1), l2 = laneX(p.c - 1, e.l2), t = yT(e.ch);
      e.pts = [[sx, y1], [l1, y1], [l1, t], [l2, t], [l2, y2], [ex, y2]];
      e.badge = [(l1 + l2) / 2, t];
    }
  });
  const placed = [];
  edges.forEach((e) => {
    let [bx, by] = e.badge, tries = 0;
    while (placed.some(([px, py]) => Math.hypot(px - bx, py - by) < 32) && tries++ < 12) { if (e.adj) by += 34; else bx += 34; }
    e.badge = [bx, by]; placed.push(e.badge);
  });
  const minY = Math.min(top - 34 - Math.max(0, chan) * 18, top);
  const maxY = Math.max(...nodes.map((n) => n.y + n.h));
  nodes.forEach((n) => { n.fkEdges = {}; });
  edges.forEach((e) => (e.from.fkEdges[e.row] = e));
  nodes.forEach((n) => (n.both = n.cols.some(([cn], i) => cn === pkOf(n.table) && n.fkEdges[i])));
  return { nodes, edges, cols, contentW, minY, maxY };
}
function drawErCard(n, color, res) {
  const [c, g] = makeCanvas(n.w, n.h, res);
  rr(g, 2, 2, n.w - 4, n.h - 4, 14);
  g.fillStyle = n.stub ? C.code : C.paper; g.fill();
  g.lineWidth = n.main ? 3.5 : 2;
  if (n.stub) g.setLineDash([7, 6]);
  g.strokeStyle = n.main ? color : C.erBorder; g.stroke(); g.setLineDash([]);
  g.save(); rr(g, 2, 2, n.w - 4, ER.HEAD, 14); g.clip();
  g.fillStyle = n.main ? color + '1f' : C.inset; g.fillRect(0, 0, n.w, ER.HEAD); g.restore();
  let x = 14;
  if (!n.stub) {
    const op = n.op || 'SELECT';
    g.font = `700 13px ${MONO_ER}`;
    const ow = g.measureText(op).width + 14;
    rr(g, x, 15, ow, 22, 6); g.fillStyle = OPC[op.split(' ')[0]] || C.sky; g.fill();
    g.fillStyle = '#fff'; g.fillText(op, x + 7, 31);
    x += ow + 10;
  }
  g.font = `700 23px ${MONO_ER}`; g.fillStyle = n.stub ? C.muted : C.ink;
  g.fillText(fit(g, n.table, n.w - x - 70), x, 35);
  g.font = `500 16px ${MONO_ER}`; g.fillStyle = C.muted; g.textAlign = 'right'; g.fillText('#' + n.key.split('#')[1], n.w - 14, 33); g.textAlign = 'left';
  let y0 = ER.HEAD;
  if (!n.stub) {
    const K = CLASSES[n.table] || { orm: '—', api: '—', dart: '—' };
    const seg = (label, name, sx, sy, max) => {
      g.font = `600 11px ${MONO_ER}`; g.fillStyle = C.comment; g.fillText(label, sx, sy);
      const lw = g.measureText(label).width + 6;
      g.font = `600 15.5px ${MONO_ER}`; g.fillStyle = name === '—' ? C.nul : C.navy;
      g.fillText(fit(g, name, max - lw), sx + lw, sy);
    };
    const half = (n.w - 28) / 2;
    seg('SQLAlchemy', K.orm, 14, y0 + 24, half);
    seg('Dart', K.dart, 14 + half + 8, y0 + 24, half - 8);
    seg('Pydantic', K.api, 14, y0 + 50, n.w - 28);
    g.fillStyle = C.line; g.fillRect(12, y0 + ER.CLS - 2, n.w - 24, 1);
    y0 += ER.CLS;
  }
  const pk = pkOf(n.table);
  n.cols.forEach(([name, v], i) => {
    const y = y0 + i * ER.ROW;
    const fe = n.fkEdges && n.fkEdges[i];
    if ((n.changed || []).includes(name)) { g.fillStyle = 'rgba(157,106,35,.16)'; g.fillRect(6, y + 2, n.w - 12, ER.ROW - 3); }
    if (i) { g.fillStyle = C.rowline; g.fillRect(12, y, n.w - 24, 1); }
    let bx = 12;
    if (name === pk) {
      rr(g, bx, y + 8, 32, 21, 5); g.fillStyle = C.amber; g.fill();
      g.font = `800 12px ${MONO_ER}`; g.fillStyle = '#fff'; g.fillText('PK', bx + 7, y + 23);
      bx += 36;
    }
    if (fe) {
      const t = 'FK' + fe.n;
      g.font = `800 12px ${MONO_ER}`;
      const tw = g.measureText(t).width + 12;
      rr(g, bx, y + 8, tw, 21, 5); g.fillStyle = 'rgba(0,97,146,.12)'; g.fill();
      g.lineWidth = 1.3; g.strokeStyle = C.sky; g.stroke();
      g.fillStyle = C.sky; g.fillText(t, bx + 6, y + 23);
    }
    const nx = n.both ? 112 : 84;
    g.font = `500 16px ${MONO_ER}`; g.fillStyle = name === pk ? C.amber : C.ink2;
    const vx = nx + Math.round((n.w - nx) * 0.46);
    g.fillText(fit(g, name, vx - nx - 8), nx, y + 24);
    const val = v === null || v === undefined ? 'NULL' : String(v);
    g.font = `${fe || name === pk ? 700 : 500} 16.5px ${hasArabic(val) ? FONT : MONO_ER}`;
    g.fillStyle = v === null ? C.nul : fe ? C.sky : name === pk ? C.amber : typeof v === 'number' ? C.sky : C.ink;
    txt(g, val, vx, y + 24, n.w - vx - 12);
  });
  if (n.stub) { g.font = `500 13px ${FONT}`; g.fillStyle = C.muted; txt(g, T(ERT.linked), 14, n.h - 12, n.w - 28); }
  return texOf(c);
}
function drawErBoard(R, color, lay, W, H, ox, oy, res) {
  const [c, g] = makeCanvas(W, H, res);
  const ar = rtl();
  rr(g, 3, 3, W - 6, H - 6, 26); g.fillStyle = C.board; g.fill();
  g.lineWidth = 3; g.strokeStyle = C.boardLine; g.stroke();
  g.font = `700 30px ${FONT}`; g.fillStyle = C.ink;
  txt(g, T(R.name) + ' · ' + T(ERT.title), 48, 56, W - 96 - 560, ar ? 'right' : 'left');
  g.font = `500 18px ${FONT}`; g.fillStyle = C.ink2;
  txt(g, T(XRAY[R.id].layers.db.note), 48, 92, W - 96, ar ? 'right' : 'left');
  const chips = [['PK', C.amber, '#fff', T(ERT.pk)], ['FK', 'rgba(0,97,146,.12)', C.sky, T(ERT.fk)], ['INSERT', OPC.INSERT, '#fff', ''], ['UPDATE', OPC.UPDATE, '#fff', ''], ['SELECT', OPC.SELECT, '#fff', '']];
  const parts = chips.map(([t, bg, fg, lab]) => {
    g.font = `800 13px ${MONO_ER}`; const tw = g.measureText(t).width + 14;
    g.font = `500 14px ${FONT}`; const lw = lab ? g.measureText(lab).width + 8 : 0;
    return { t, bg, fg, lab, tw, lw, w: tw + lw + 14 };
  });
  let lx = ar ? 48 : W - 48 - parts.reduce((a, p) => a + p.w, 0);
  parts.forEach((p) => {
    rr(g, lx, 36, p.tw, 22, 6); g.fillStyle = p.bg; g.fill();
    g.font = `800 13px ${MONO_ER}`; g.fillStyle = p.fg; g.fillText(p.t, lx + 7, 52);
    if (p.lab) { g.font = `500 14px ${FONT}`; g.fillStyle = C.ink2; g.direction = 'ltr'; g.textAlign = 'left'; g.fillText(p.lab, lx + p.tw + 6, 52); }
    lx += p.w;
  });
  g.fillStyle = C.line; g.fillRect(40, 118, W - 80, 1);
  const P = ([x, y]) => [ar ? W - (ox + x) : ox + x, oy + y];
  g.lineJoin = 'round'; g.lineCap = 'round';
  lay.edges.forEach((e) => {
    const pts = e.pts.map(P);
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.lineWidth = 7; g.strokeStyle = C.board; g.stroke();
    g.lineWidth = 2.6; g.strokeStyle = C.sky; g.stroke();
    const [ax, ay] = pts[0], [bx] = pts[1];
    const d = Math.sign(bx - ax) || 1;
    g.lineWidth = 2.4; g.beginPath();
    if (e.one) { g.moveTo(ax + d * 12, ay - 9); g.lineTo(ax + d * 12, ay + 9); }
    else { g.moveTo(ax + d * 16, ay); g.lineTo(ax + d * 2, ay - 10); g.moveTo(ax + d * 16, ay); g.lineTo(ax + d * 2, ay + 10); g.moveTo(ax + d * 16, ay); g.lineTo(ax + d * 2, ay); }
    const [zx, zy] = pts[pts.length - 1], [yx] = pts[pts.length - 2];
    const d2 = Math.sign(yx - zx) || 1;
    g.moveTo(zx + d2 * 8, zy - 9); g.lineTo(zx + d2 * 8, zy + 9);
    g.moveTo(zx + d2 * 14, zy - 9); g.lineTo(zx + d2 * 14, zy + 9);
    g.stroke();
  });
  lay.edges.forEach((e) => {
    const [x, y] = P(e.badge);
    g.beginPath(); g.arc(x, y, 14, 0, Math.PI * 2); g.fillStyle = C.paper; g.fill();
    g.lineWidth = 2.5; g.strokeStyle = C.sky; g.stroke();
    g.font = `800 14px ${MONO_ER}`; g.fillStyle = C.sky; g.textAlign = 'center'; g.fillText(String(e.n), x, y + 5); g.textAlign = 'left';
  });
  const ly = oy + lay.maxY + 46;
  g.fillStyle = C.line; g.fillRect(40, ly - 24, W - 80, 1);
  g.font = `700 20px ${FONT}`; g.fillStyle = C.ink;
  txt(g, T(ERT.rel), 48, ly + 6, 300, ar ? 'right' : 'left');
  if (ar) { g.font = `700 20px ${FONT}`; }
  const ncol = Math.max(1, Math.min(3, Math.floor((W - 96) / 600)));
  const cw = (W - 96) / ncol;
  lay.edges.forEach((e, k) => {
    const cx = 48 + (k % ncol) * cw, cy = ly + 30 + Math.floor(k / ncol) * 58;
    const x0 = ar ? W - cx - cw : cx;
    const bxp = ar ? x0 + cw - 16 : x0 + 14;
    g.beginPath(); g.arc(bxp, cy + 12, 12, 0, Math.PI * 2); g.fillStyle = C.paper; g.fill(); g.lineWidth = 2; g.strokeStyle = C.sky; g.stroke();
    g.font = `800 12px ${MONO_ER}`; g.fillStyle = C.sky; g.textAlign = 'center'; g.fillText(String(e.n), bxp, cy + 16); g.textAlign = 'left';
    const tx = ar ? x0 : x0 + 36, tw = cw - 48;
    g.font = `600 17px ${MONO_ER}`; g.fillStyle = C.navy;
    const s = `${e.from.table}.${e.col} → ${e.to.table}.${pkOf(e.to.table)}   ${e.one ? '1:1' : 'N:1'}`;
    g.direction = 'ltr'; g.textAlign = ar ? 'right' : 'left';
    g.fillText(fit(g, s, tw), ar ? tx + tw : tx, cy + 17);
    g.textAlign = 'left';
    g.font = `500 16px ${FONT}`; g.fillStyle = C.ink2;
    txt(g, T((e.one ? ERT.one : ERT.many)(e.from.table, e.to.table)), tx, cy + 40, tw, ar ? 'right' : 'left');
  });
  return texOf(c);
}
function buildEr(ri) {
  const R = REQUESTS[ri];
  const color = colorOf(ri);
  const lay = erLayout(XRAY[R.id].layers.db.rows);
  const Mg = 48;
  const ncol = Math.max(1, Math.min(3, Math.floor((Math.max(lay.contentW + 2 * Mg, 1200) - 96) / 600)));
  const relRows = Math.ceil(lay.edges.length / ncol);
  const W = Math.max(lay.contentW + 2 * Mg, 1200);
  const ox = (W - lay.contentW) / 2, oy = 150 - lay.minY;
  const H = oy + lay.maxY + 46 + 30 + relRows * 58 + 30;
  const res = Math.min(2.4, 8192 / Math.max(W, H));
  const group = new THREE.Group();
  const boardTex = drawErBoard(R, color, lay, W, H, ox, oy, res);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W * ERU, H * ERU), new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false, color: C.face }));
  // one flat picture of the whole map, for the lightbox
  const full = document.createElement('canvas');
  full.width = boardTex.image.width; full.height = boardTex.image.height;
  const fg = full.getContext('2d');
  fg.drawImage(boardTex.image, 0, 0);
  const slab = new THREE.Mesh(new RoundedBoxGeometry(W * ERU, H * ERU, 0.16, 3, 0.08), M.plate);
  slab.position.z = -0.09; slab.castShadow = true;
  group.add(slab, face);
  const cards = [];
  lay.nodes.forEach((n) => {
    const x = rtl() ? W - (ox + n.x) - n.w : ox + n.x;
    const card = new THREE.Group();
    const b = new THREE.Mesh(new RoundedBoxGeometry(n.w * ERU, n.h * ERU, 0.08, 2, 0.035), M.white);
    b.position.z = -0.04; b.castShadow = true;
    const ct = drawErCard(n, color, res);
    fg.drawImage(ct.image, Math.round(x * res), Math.round((oy + n.y) * res));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(n.w * ERU, n.h * ERU), new THREE.MeshBasicMaterial({ map: ct, toneMapped: false, color: C.face }));
    f.position.z = 0.002;
    card.add(b, f);
    card.position.set((x + n.w / 2 - W / 2) * ERU, (H / 2 - (oy + n.y + n.h / 2)) * ERU, 0.16);
    card.userData.size = [n.w * ERU, n.h * ERU];
    card.userData.er = true;
    group.add(card);
    cards.push(card);
  });
  group.userData.size = [W * ERU, H * ERU];
  group.userData.canvas = full;
  group.userData.title = T(R.name) + ' · ' + T(ERT.title);
  return { group, cards };
}

// ───────────────────────────────────────────── camera framing
// Fit a set of objects into the free part of the screen (between the bars).
function freeRect() {
  const top = $('#top').getBoundingClientRect();
  const bar = $('#bar').getBoundingClientRect();
  const pad = innerWidth < 760 ? 10 : 22;
  return { l: pad, r: innerWidth - pad, t: top.bottom + pad * 0.4, b: bar.top - pad };
}
function frame(objs, { margin = 1.0, smooth = true, maxZoom = 70 } = {}) {
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(DIR, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)));
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(q), up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity, dsum = 0, n = 0;
  // project each mesh's own (local) box corners: tight even for tilted cards
  objs.forEach((o) => {
    o.updateWorldMatrix(true, true);
    o.traverse((m) => {
      if (!m.isMesh || !m.geometry) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const bb = m.geometry.boundingBox;
      for (let i = 0; i < 8; i++) {
        const p = new THREE.Vector3((i & 1) ? bb.max.x : bb.min.x, (i & 2) ? bb.max.y : bb.min.y, (i & 4) ? bb.max.z : bb.min.z).applyMatrix4(m.matrixWorld);
        const u = p.dot(right), v = p.dot(up);
        u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
        dsum += p.dot(DIR); n++;
      }
    });
  });
  if (!n) return;
  const fr = freeRect();
  const fw = Math.max(80, fr.r - fr.l), fh = Math.max(80, fr.b - fr.t);
  const zoom = Math.min(maxZoom, Math.min(fw / ((u1 - u0) * margin), fh / ((v1 - v0) * margin)));
  const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2, dc = dsum / n;
  const dx = (fr.l + fr.r) / 2 - innerWidth / 2, dy = (fr.t + fr.b) / 2 - innerHeight / 2;
  const target = right.clone().multiplyScalar(uc - dx / zoom).add(up.clone().multiplyScalar(vc + dy / zoom)).add(DIR.clone().multiplyScalar(dc));
  const pos = target.clone().add(DIR.clone().multiplyScalar(120));
  controls.setLookAt(pos.x, pos.y, pos.z, target.x, target.y, target.z, smooth);
  controls.zoomTo(zoom, smooth);
}

// ───────────────────────────────────────────── packet (the moving envelope)
const packet = new THREE.Group();
{
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.85, 0.2, 3, 0.08), M.terra);
  const [c, g] = makeCanvas(130, 85, 4);
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 6; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(10, 12); g.lineTo(65, 50); g.lineTo(120, 12); g.stroke();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.85), new THREE.MeshBasicMaterial({ map: texOf(c), transparent: true, toneMapped: false }));
  face.position.z = 0.11;
  body.castShadow = true;
  packet.add(body, face);
  packet.visible = false;
  scene.add(packet);
}
function lanePoint(id, lane, y = 1.3) {
  const p = slot(id);
  return vertical ? new THREE.Vector3(LANE_Z[lane], y, p.z) : new THREE.Vector3(p.x, y, LANE_Z[lane]);
}

// ───────────────────────────────────────────── state
let cur = { ri: null, k: -1 };
let shown = [];             // objects shown for the current step
let erNow = null;           // ER map when on the database step
let autoplay = false, autoTimer = null;

function clearShown(fast) {
  shown.forEach((o) => {
    gsap.killTweensOf(o.position); gsap.killTweensOf(o.scale);
    const drop = () => { world.remove(o); o.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } }); };
    if (fast) drop();
    else gsap.to(o.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.25, ease: 'power2.in', onComplete: drop });
  });
  shown = [];
  erNow = null;
}
function highlight(id, color) {
  Object.values(stations).forEach((s) => {
    const on = s.def.id === id;
    const tint = new THREE.Color(C.top).lerp(new THREE.Color(color), on ? 0.55 : 0);
    gsap.to(s.top.material.color, { r: tint.r, g: tint.g, b: tint.b, duration: 0.5 });
    gsap.to(s.group.position, { y: on ? 0.25 : 0, duration: 0.6, ease: 'power2.out' });
  });
}
function lightServices(helper) {
  serviceTiles.forEach((s) => {
    const on = !!helper && helper.includes(s.def.match);
    gsap.to(s.group.position, { y: on ? 0.5 : 0, duration: 0.5 });
    s.tile.material = on ? M.white : M.plate;
  });
}

// lay out the cards for one step over its station; returns the objects
function stepObjects(ri, step) {
  const R = REQUESTS[ri];
  const color = colorOf(ri);
  const base = slot(step.at);
  const keys = layersFor(step).map((i) => LAYERS[i].k);
  const X = XRAY[R.id].layers;
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(DIR, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)));
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
  if (keys.includes('db')) {
    const er = buildEr(ri);
    const [w, h] = er.group.userData.size;
    er.group.quaternion.copy(q);
    er.group.position.set(base.x, 3.2 + h / 2, base.z - 1.5);
    erNow = er;
    return { objs: [er.group], er };
  }
  const items = [];
  keys.forEach((k, i) => {
    const d = X[k];
    if (!d) return;
    if (i > 0) items.push(arrowTag(T(LAYERS[LAYER_OF[keys[i - 1]]].arrow) || T(TXT.becomes), color));
    items.push(cardMesh(drawLayerCard(k, d, color)));
  });
  if (vertical) {
    // stacked, first on top, centred over the station
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    const gapV = 0.25;
    const total = items.reduce((a, m) => a + m.userData.size[1], 0) + gapV * (items.length - 1);
    let y = PH + 3.9 + total;
    items.forEach((m) => {
      const [, h] = m.userData.size;
      m.quaternion.copy(q);
      m.position.copy(base).add(up.clone().multiplyScalar(y - h / 2)).add(new THREE.Vector3(0, 0, 0.6));
      y -= h + gapV;
    });
    return { objs: items };
  }
  // side by side, in reading order, centred over the station, bottoms aligned
  const gap = 0.35;
  const total = items.reduce((a, m) => a + m.userData.size[0], 0) + gap * (items.length - 1);
  const maxH = Math.max(...items.map((m) => m.userData.size[1]));
  let off = -total / 2;
  const dir = rtl() ? -1 : 1;
  const bottom = PH + 3.9;
  items.forEach((m) => {
    const [w, h] = m.userData.size;
    const along = (off + w / 2) * dir;
    m.quaternion.copy(q);
    const y = m.isMesh ? bottom + maxH * 0.5 : bottom + h / 2;
    m.position.copy(base).add(right.clone().multiplyScalar(along)).add(new THREE.Vector3(0, y, 0.6));
    off += w + gap;
  });
  return { objs: items };
}

function goStep(k, animate = true) {
  const ri = cur.ri;
  const R = REQUESTS[ri];
  if (k < 0 || k >= R.steps.length) return;
  const prev = cur.k;
  const st = R.steps[k];
  const color = colorOf(ri);
  cur.k = k;
  clearTimeout(autoTimer);
  clearShown(!animate);
  highlight(st.at, color);
  lightServices(st.helper);
  renderBar();
  const { objs, er } = stepObjects(ri, st);
  const forward = animate && prev === k - 1 && prev >= 0;
  const prevSt = prev >= 0 ? R.steps[prev] : null;
  const travel = forward && prevSt && prevSt.at !== st.at;
  // the envelope walks the lane from the previous station
  packet.traverse((m) => { if (m.material && m.material.color && m.isMesh && m.geometry.type === 'RoundedBoxGeometry') m.material = st.lane === 'go' ? M.terra : M.sky; });
  let delay = 0;
  if (travel) {
    const a = lanePoint(prevSt.at, st.lane), b = lanePoint(st.at, st.lane);
    packet.visible = true;
    packet.position.copy(a);
    packet.quaternion.copy(camera.quaternion);
    const o = { t: 0 };
    const dist = a.distanceTo(b);
    const dur = Math.min(1.6, 0.5 + dist / 26);
    gsap.to(o, { t: 1, duration: dur, ease: 'sine.inOut', onUpdate: () => { packet.position.lerpVectors(a, b, o.t); packet.position.y = 1.3 + Math.sin(o.t * Math.PI) * 1.2; } });
    gsap.to(packet.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.25, delay: dur, onComplete: () => { packet.visible = false; packet.scale.setScalar(1); } });
    delay = dur * 0.85;
  } else packet.visible = false;
  // frame the station + its data, using the resting positions (before the rise)
  const ghosts = objs.map((o) => {
    const [w, h] = o.userData.size || [1, 1];
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1));
    m.quaternion.copy(o.quaternion); m.position.copy(o.position);
    return m;
  });
  frame([stations[st.at].icon, ...ghosts], { margin: er ? 1.02 : 1.05, maxZoom: 90 });
  ghosts.forEach((m) => m.geometry.dispose());
  objs.forEach((o, i) => {
    world.add(o);
    shown.push(o);
    const y = o.position.y;
    o.scale.setScalar(0.001);
    o.position.y = 1.5;
    gsap.to(o.position, { y, duration: 0.8, delay: delay + i * 0.12, ease: 'power3.out' });
    gsap.to(o.scale, { x: 1, y: 1, z: 1, duration: 0.7, delay: delay + i * 0.12, ease: 'back.out(1.25)' });
  });
  if (er) {
    er.cards.forEach((c, i) => { c.scale.setScalar(0.001); gsap.to(c.scale, { x: 1, y: 1, z: 1, duration: 0.5, delay: delay + 0.6 + i * 0.07, ease: 'back.out(1.4)' }); });
  }
  if (er && vertical) setTimeout(() => { if (erNow === er) frame([er.cards[0]], { margin: 1.08, maxZoom: 200 }); }, 1600);
  if (autoplay) scheduleNext();
  $('#b-next').classList.toggle('pulse', !!er && !autoplay);
}

function scheduleNext() {
  clearTimeout(autoTimer);
  const R = REQUESTS[cur.ri];
  const st = R.steps[cur.k];
  if (st.at === 'data') { setAuto(false); $('#b-next').classList.add('pulse'); return; }   // stop here: the map needs reading
  if (cur.k >= R.steps.length - 1) { setAuto(false); return; }
  const words = T(st).split(/\s+/).length;
  autoTimer = setTimeout(() => goStep(cur.k + 1), 4200 + words * 160);
}
function setAuto(on) {
  autoplay = on;
  $('#b-play').classList.toggle('on', on);
  clearTimeout(autoTimer);
  if (on) {
    const R = REQUESTS[cur.ri];
    if (cur.k >= R.steps.length - 1) goStep(0, false);
    else scheduleNext();
  }
}

function startScenario(ri) {
  cur = { ri, k: -1 };
  renderTop();
  $('#bar-home').hidden = true;
  $('#bar-step').hidden = false;
  renderDots();
  goStep(0, false);
  setAuto(true);
}
function goHome() {
  setAuto(false);
  cur = { ri: null, k: -1 };
  clearShown(true);
  packet.visible = false;
  highlight(null, 0xf4efe6);
  lightServices(null);
  renderTop();
  $('#bar-home').hidden = false;
  $('#bar-step').hidden = true;
  requestAnimationFrame(() => frame(Object.values(stations).map((s) => s.group).concat(serviceTiles.map((s) => s.group)), { margin: 1.04 }));
}
function focusStation(id) {
  if (cur.ri != null) return;
  const s = stations[id];
  frame([s.group, ...serviceTiles.filter((t) => t.def.parent === id).map((t) => t.group)], { margin: 1.5 });
}

// ───────────────────────────────────────────── UI
function renderTop() {
  $('#lang').textContent = lang === 'ar' ? 'English' : 'عربي';
  $('#scen-name').textContent = cur.ri == null ? T(TXT.pick) : T(REQUESTS[cur.ri].name);
  $('#scen-dot').style.background = cur.ri == null ? '' : colorOf(cur.ri);
  $('#scen-list').innerHTML = REQUESTS.map((R, i) => `<button type="button" role="option" data-i="${i}" class="${cur.ri === i ? 'on' : ''}"><b>${i + 1}</b><i style="background:${colorOf(i)}"></i><span>${T(R.name)}</span><small>${T(TXT.steps(R.steps.length))}</small></button>`).join('');
  $('#scen-list').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { closeList(); startScenario(+b.dataset.i); }));
  if (cur.ri == null) {
    $('#h-title').textContent = T(TXT.title);
    $('#h-body').textContent = T(TXT.body);
    $('#h-go').textContent = T(TXT.watch);
  }
}
function closeList() { $('#scen-list').hidden = true; $('#scen-btn').setAttribute('aria-expanded', 'false'); }
$('#scen-btn').addEventListener('click', (e) => {
  e.stopPropagation();
  const open = $('#scen-list').hidden;
  $('#scen-list').hidden = !open;
  $('#scen-btn').setAttribute('aria-expanded', String(open));
});
addEventListener('click', (e) => { if (!e.target.closest('#scen-wrap')) closeList(); });
function renderDots() {
  const R = REQUESTS[cur.ri];
  $('#b-dots').innerHTML = R.steps.map((s, k) => `<button type="button" data-k="${k}" class="${s.lane}" aria-label="${k + 1}"></button>`).join('');
  $('#b-dots').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { setAuto(false); goStep(+b.dataset.k, +b.dataset.k === cur.k + 1); }));
}
function renderBar() {
  const R = REQUESTS[cur.ri];
  const st = R.steps[cur.k];
  const S = STATIONS.find((s) => s.id === st.at);
  $('#b-num').textContent = `${cur.k + 1} / ${R.steps.length}`;
  $('#b-where').textContent = T(S.name);
  $('#b-tech').textContent = S.plaque + (st.helper ? ' · ' + st.helper : '');
  $('#b-lane').textContent = T(st.lane === 'go' ? TXT.go : TXT.back);
  $('#b-lane').className = st.lane;
  $('#b-text').textContent = T(st);
  $('#b-dots').querySelectorAll('button').forEach((b, k) => { b.classList.toggle('now', k === cur.k); b.classList.toggle('done', k < cur.k); });
  $('#b-prev').disabled = cur.k <= 0;
  $('#b-next').disabled = cur.k >= R.steps.length - 1;
}

$('#h-go').addEventListener('click', () => startScenario(0));
$('#brand').addEventListener('click', goHome);
$('#b-prev').addEventListener('click', () => { setAuto(false); goStep(cur.k - 1, false); });
$('#b-next').addEventListener('click', () => { setAuto(false); goStep(cur.k + 1, true); });
$('#b-play').addEventListener('click', () => setAuto(!autoplay));
$('#theme').addEventListener('click', () => {
  theme = theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('qurb-arch-theme', theme); } catch {}
  applyTheme();
  const keep = cur.ri, k = cur.k;
  clearShown(true);
  buildWorld();
  renderTop();
  if (keep != null) goStep(k, false); else goHome();
});
$('#lang').addEventListener('click', () => {
  lang = lang === 'ar' ? 'en' : 'ar';
  try { localStorage.setItem('qurb-arch-lang', lang); } catch {}
  applyLang();
  const keep = cur.ri, k = cur.k;
  clearShown(true);
  buildWorld();
  renderTop();
  if (keep != null) { renderDots(); goStep(k, false); } else goHome();
});
addEventListener('keydown', (e) => {
  if (cur.ri == null || !$('#lb').hidden) return;
  const fwd = rtl() ? 'ArrowLeft' : 'ArrowRight', bwd = rtl() ? 'ArrowRight' : 'ArrowLeft';
  if (e.key === fwd) { setAuto(false); goStep(cur.k + 1, true); }
  else if (e.key === bwd) { setAuto(false); goStep(cur.k - 1, false); }
  else if (e.key === ' ') { e.preventDefault(); setAuto(!autoplay); }
  else if (e.key === 'Escape') goHome();
});
function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = rtl() ? 'rtl' : 'ltr';
  document.title = lang === 'ar' ? 'قُرب · كيف يعمل' : 'Qurb · How it works';
}

// lightbox: a card or the whole data map, sharp; or an info sheet
function openPicture(canvas, title) {
  setAuto(false);
  const lb = $('#lb');
  lb.classList.remove('sheet', 'full');
  $('#lb-title').textContent = title || '';
  $('#lb-zoom').hidden = false;
  $('#lb-zoom').textContent = T(TXT.full);
  const body = $('#lb-body');
  body.innerHTML = '';
  body.appendChild(canvas);
  lb.hidden = false;
}
function openSheet(title, html) {
  setAuto(false);
  const lb = $('#lb');
  lb.classList.add('sheet'); lb.classList.remove('full');
  $('#lb-title').textContent = title;
  $('#lb-zoom').hidden = true;
  $('#lb-body').innerHTML = `<div class="sheet-in">${html}</div>`;
  $('#lb-body').querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => {
    const [ri, k] = b.dataset.go.split(':').map(Number);
    closeLb();
    if (cur.ri !== ri) startScenario(ri);
    setAuto(false);
    goStep(k, false);
  }));
  lb.hidden = false;
}
function closeLb() { $('#lb').hidden = true; $('#lb-body').innerHTML = ''; }
const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
function toggleFull() {
  const lb = $('#lb');
  lb.classList.toggle('full');
  $('#lb-zoom').textContent = T(lb.classList.contains('full') ? TXT.fit : TXT.full);
}
$('#lb-zoom').addEventListener('click', toggleFull);
$('#lb-close').addEventListener('click', closeLb);
$('#lb').addEventListener('click', (e) => { if (e.target.id === 'lb') closeLb(); });
$('#lb-body').addEventListener('click', (e) => { if (e.target.tagName === 'CANVAS') toggleFull(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#lb').hidden) { e.stopImmediatePropagation(); closeLb(); } }, true);

function stationSheet(id) {
  const s = STATIONS.find((x) => x.id === id);
  const pts = T(s.points) || [];
  const rows = (s.details || []).map(([a, b]) => `<dt>${esc(T(a))}</dt><dd>${esc(T(b))}</dd>`).join('');
  openSheet(T(s.name), `<span class="tag">${esc(T(TXT.station))} · <bdi>${esc(s.plaque)}</bdi></span><h2>${esc(T(s.title))}</h2><p>${esc(T(s.body))}</p>`
    + (pts.length ? `<ul>${pts.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '')
    + (rows ? `<h3>${esc(T(TXT.details))}</h3><dl>${rows}</dl>` : ''));
}
function serviceSheet(def) {
  const parent = STATIONS.find((x) => x.id === def.parent);
  const uses = [];
  REQUESTS.forEach((R, ri) => R.steps.forEach((st, k) => { if (st.helper && st.helper.includes(def.match)) uses.push([ri, k, st]); }));
  openSheet(T(def.name), `<span class="tag">${esc(T(TXT.service))}</span><h2>${esc(T(def.name))}</h2><p>${esc(T(def.note))}</p>`
    + `<dl><dt>${esc(T(TXT.usedBy))}</dt><dd>${esc(T(parent.name))} · <bdi>${esc(parent.plaque)}</bdi></dd></dl>`
    + `<h3>${esc(T(TXT.usedIn))}</h3>`
    + (uses.length ? uses.map(([ri, k, st]) => `<button class="use" type="button" data-go="${ri}:${k}"><b>${esc(T(REQUESTS[ri].name))} · ${esc(T(TXT.stepN(k + 1)))}</b>${esc(T(st))}</button>`).join('') : `<p>${esc(T(TXT.notUsed))}</p>`));
}

// picking: data cards and the map (enlarge), stations and services (details)
const ray = new THREE.Raycaster();
let down = null;
const ndc = (e) => new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
function pickStation(e) {
  ray.setFromCamera(ndc(e), camera);
  const hit = ray.intersectObjects(Object.values(stations).map((s) => s.group), true)[0];
  if (!hit) return null;
  let o = hit.object;
  while (o && !o.userData.id) o = o.parent;
  return o ? o.userData.id : null;
}
function pick(e) {
  ray.setFromCamera(ndc(e), camera);
  const cards = shown.filter((o) => o.userData.canvas);
  const ch = ray.intersectObjects(cards, true)[0];
  if (ch) { let o = ch.object; while (o && !o.userData.canvas) o = o.parent; return { kind: 'pic', obj: o, d: ch.distance }; }
  const sh = ray.intersectObjects(serviceTiles.map((t) => t.group), true)[0];
  if (sh) { const t = serviceTiles.find((x) => { let o = sh.object; while (o) { if (o === x.group) return true; o = o.parent; } return false; }); return { kind: 'svc', def: t.def }; }
  const id = pickStation(e);
  if (id) return { kind: 'st', id };
  return null;
}
renderer.domElement.addEventListener('pointerdown', (e) => (down = [e.clientX, e.clientY]));
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
  const h = pick(e);
  if (!h) return;
  if (h.kind === 'pic') openPicture(h.obj.userData.canvas, h.obj.userData.title);
  else if (h.kind === 'svc') serviceSheet(h.def);
  else if (h.kind === 'st') { if (cur.ri == null) focusStation(h.id); stationSheet(h.id); }
});
renderer.domElement.addEventListener('pointermove', (e) => {
  const tip = $('#tip');
  if (e.pointerType === 'touch') { tip.hidden = true; return; }
  const h = pick(e);
  renderer.domElement.style.cursor = h ? 'pointer' : '';
  if (!h) { tip.hidden = true; return; }
  tip.textContent = h.kind === 'pic' ? T(TXT.tapZoom) : h.kind === 'svc' ? T(h.def.name) + ' · ' + T(TXT.tapInfo) : T(stations[h.id].def.name) + ' · ' + T(TXT.tapInfo);
  tip.style.left = e.clientX + 'px'; tip.style.top = e.clientY + 'px';
  tip.hidden = false;
});
renderer.domElement.addEventListener('pointerleave', () => ($('#tip').hidden = true));

// ───────────────────────────────────────────── loop + resize
let lastW = innerWidth, lastH = innerHeight;
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h);
  composer.setSize(w, h);
  ao.setSize(w, h);
  camera.left = -w / 2; camera.right = w / 2; camera.top = h / 2; camera.bottom = -h / 2;
  camera.updateProjectionMatrix();
  if (cur.ri != null && cur.k >= 0) {
    const st = REQUESTS[cur.ri].steps[cur.k];
    frame([stations[st.at].icon, ...shown], { smooth: false, margin: erNow ? 1.02 : 1.05, maxZoom: 90 });
  } else if (cur.ri == null) frame(Object.values(stations).map((s) => s.group).concat(serviceTiles.map((s) => s.group)), { smooth: false, margin: 1.04 });
}
addEventListener('resize', () => {
  if (innerWidth === lastW && innerHeight === lastH) return;
  lastW = innerWidth; lastH = innerHeight;
  if (portrait() !== vertical) {
    const keep = cur.ri, k = cur.k;
    clearShown(true); buildWorld(); resize();
    if (keep != null) goStep(k, false); else goHome();
    return;
  }
  resize();
});

const clock = new THREE.Timer();
const ft = [];
function loop() {
  clock.update();
  const dt = Math.min(1, clock.getDelta());
  controls.update(dt);
  lanes.forEach((l) => (l.tex.offset.x -= dt * 0.6));
  if (packet.visible) packet.quaternion.copy(camera.quaternion);
  if (!lite) {
    ft.push(dt);
    if (ft.length > 90) {
      const s = ft.slice().sort((a, b) => a - b)[45];
      ft.length = 0;
      if (s > 0.05 && !params.has('quality')) { lite = true; renderer.shadowMap.enabled = false; }
    }
  }
  if (lite) renderer.render(scene, camera);
  else composer.render();
  requestAnimationFrame(loop);
}

// ───────────────────────────────────────────── boot
(async () => {
  applyLang();
  applyTheme();
  try { await Promise.all([document.fonts.load(`700 20px 'Thmanyah Sans'`), document.fonts.load(`500 20px 'Thmanyah Sans'`), document.fonts.load(`400 20px 'Thmanyah Sans'`)]); } catch {}
  await new Promise((r) => (logo.complete ? r() : (logo.onload = logo.onerror = r)));
  buildWorld();
  renderTop();
  resize();
  goHome();
  controls.update(1);
  loop();
  setTimeout(() => document.body.classList.add('ready'), 300);
  if (params.has('debug')) window.__qurb = { start: startScenario, go: goStep, cur: () => cur, auto: setAuto, home: goHome,
    cardScreen: () => { const o = shown.find((x) => x.userData.canvas); const v = o.getWorldPosition(new THREE.Vector3()).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; },
    svcSheet: (id) => serviceSheet(SERVICES.find((x) => x.id === id)) };
})();
