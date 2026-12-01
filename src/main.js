import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { STATIONS, REQUESTS, UI, ORDER, LANE_GO, LANE_BACK, TABLE_GROUPS, KIND, SERVICES, INNER, UI4 } from './data.js';
import { LAYERS, XRAY, XUI, layersFor } from './xray.js';
import { erGraph, pkOf, CLASSES } from './schema.js';
import './style.css';

// ───────────────────────────────────────────── state
let lang = 'ar';
try { lang = localStorage.getItem('qurb-arch-lang') || 'ar'; } catch {}
const T = (o) => (o ? o[lang] ?? o.en : '');
const portrait = () => window.innerWidth / window.innerHeight < 0.85;
let mode = 'hero';        // hero | station | request
let current = 0;          // station index
let req = null;           // running request

const INK = 0x15100c;
const glow = (hex, k = 2.4) => new THREE.Color(hex).multiplyScalar(k);
const css = (hex) => '#' + new THREE.Color(hex).getHexString();

// ───────────────────────────────────────────── renderer
const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
renderer.outputColorSpace = THREE.SRGBColorSpace;
stage.appendChild(renderer.domElement);

const labels = new CSS2DRenderer();
labels.setSize(window.innerWidth, window.innerHeight);
labels.domElement.className = 'labels';
stage.appendChild(labels.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(INK);
scene.fog = new THREE.Fog(INK, 50, 160);

const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 300);
camera.position.set(0, 30, 70);

const controls = new OrbitControls(camera, labels.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enablePan = false;
controls.enableZoom = false;
controls.minPolarAngle = 0.35;
controls.maxPolarAngle = 1.45;
controls.rotateSpeed = 0.5;

// MSAA in the post-processing target keeps edges smooth
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, { samples: 4, type: THREE.HalfFloatType }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.32, 0.35, 0.92);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// real reflections from a soft indoor environment
{
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.32;
}
scene.add(new THREE.HemisphereLight(0xfff4e2, 0x2a1d14, 0.7));
const key = new THREE.DirectionalLight(0xfff0dc, 2.4);
key.position.set(14, 30, 22);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -45; key.shadow.camera.right = 45;
key.shadow.camera.top = 30; key.shadow.camera.bottom = -30;
key.shadow.camera.near = 1; key.shadow.camera.far = 90;
key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
key.shadow.radius = 4;
scene.add(key);
const rim = new THREE.DirectionalLight(0xd9a45b, 0.8);
rim.position.set(-18, 8, -20);
scene.add(rim);

// ───────────────────────────────────────────── textures
function starPattern(hex, rep) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.strokeStyle = css(hex);
  g.lineWidth = 2;
  const star = (cx, cy, s) => {
    g.beginPath();
    for (let k = 0; k < 2; k++) for (let i = 0; i <= 4; i++) {
      const a = k * Math.PI / 4 + i * Math.PI / 2 + Math.PI / 4;
      const x = cx + Math.cos(a) * s, y = cy + Math.sin(a) * s;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  };
  [[128, 128], [0, 0], [256, 0], [0, 256], [256, 256]].forEach(([x, y]) => star(x, y, 66));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep, rep);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const logoImg = new Image();
logoImg.src = '/logo.png';

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// phone screen drawn like a Qurb home screen
function phoneScreen() {
  const c = document.createElement('canvas');
  c.width = 360; c.height = 720;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const draw = () => {
    g.fillStyle = '#f8f7f2'; g.fillRect(0, 0, 360, 720);
    g.fillStyle = '#2b2017'; g.fillRect(0, 0, 360, 150);
    if (logoImg.complete && logoImg.naturalWidth) {
      const h = 96, w = h * logoImg.naturalWidth / logoImg.naturalHeight;
      g.drawImage(logoImg, (360 - w) / 2, 26, w, h);
    }
    const card = (y, h, fill, bar) => {
      g.fillStyle = fill; roundRect(g, 22, y, 316, h, 22); g.fill();
      g.fillStyle = bar; roundRect(g, 44, y + 24, 150, 16, 8); g.fill();
      g.globalAlpha = 0.45; roundRect(g, 44, y + 54, 230, 12, 6); g.fill(); g.globalAlpha = 1;
    };
    card(176, 140, '#e6ede4', '#4d6a4b');
    card(334, 112, '#fbf1e4', '#8a5a1e');
    card(464, 112, '#f6e7e3', '#a1544a');
    g.fillStyle = '#efe6d6'; g.fillRect(0, 640, 360, 80);
    ['#4d6a4b', '#c9b28f', '#c9b28f', '#c9b28f'].forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(54 + i * 84, 680, 13, 0, Math.PI * 2); g.fill(); });
    tex.needsUpdate = true;
  };
  draw();
  logoImg.addEventListener('load', draw);
  return tex;
}

// mushaf page: lines of text with one marked word
function pageTexture(marked) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 320;
  const g = c.getContext('2d');
  g.fillStyle = '#f8f1e1'; g.fillRect(0, 0, 256, 320);
  g.strokeStyle = '#c9b28f'; g.lineWidth = 6; g.strokeRect(10, 10, 236, 300);
  let seed = marked ? 7 : 3;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 11; i++) {
    let x = 30;
    while (x < 226) {
      const w = 14 + rnd() * 30;
      const isMark = marked && i === 5 && x > 90 && x < 140;
      g.fillStyle = isMark ? '#a1544a' : '#6b4f3a';
      g.globalAlpha = isMark ? 1 : 0.55;
      roundRect(g, x, 32 + i * 24, Math.min(w, 226 - x), isMark ? 14 : 8, 4); g.fill();
      x += w + 8;
    }
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ───────────────────────────────────────────── world
const world = new THREE.Group();
scene.add(world);

{
  const floor = new THREE.Mesh(new THREE.CircleGeometry(110, 96), new THREE.MeshStandardMaterial({ color: 0x1b1410, roughness: 0.92, metalness: 0 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.56;
  floor.receiveShadow = true;
  world.add(floor);
  const etch = new THREE.Mesh(new THREE.CircleGeometry(110, 96), new THREE.MeshBasicMaterial({ map: starPattern(0x6b4f3a, 26), transparent: true, opacity: 0.07, depthWrite: false }));
  etch.rotation.x = -Math.PI / 2;
  etch.position.y = -0.55;
  world.add(etch);
}

const dust = (() => {
  const n = 600, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 120;
    pos[i * 3 + 1] = -1 + Math.random() * 40;
    pos[i * 3 + 2] = -60 + Math.random() * 80;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xe8cfa0, size: 0.12, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
  world.add(pts);
  return pts;
})();

// ───────────────────────────────────────────── station objects
const dark = (c = 0x2b2017) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.5, metalness: 0.25, clearcoat: 0.35, clearcoatRoughness: 0.4 });
const brass = new THREE.MeshStandardMaterial({ color: 0xb08d57, metalness: 0.85, roughness: 0.32 });
const stone = (c = 0x2a211a) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.78, metalness: 0.04 });
const cream = (c = 0xece1cd) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.42, metalness: 0.03 });
const neon = (c, k = 2.6) => new THREE.MeshBasicMaterial({ color: glow(c, k), toneMapped: false });

// Every object stands on its pedestal. Nothing floats or bounces; the only
// motion is the globe turning slowly and the server lights blinking.
const BUILD = {
  people() {
    const g = new THREE.Group();
    const tones = [0x8ba689, 0xc9b28f, 0xd9a45b, 0xa1544a, 0x8a6a52, 0xa7a097];
    tones.forEach((c, i) => {
      const f = new THREE.Group();
      const a = Math.PI * (0.15 + 0.7 * (i / 5));
      const r = 1.75;
      f.position.set(Math.cos(a) * r, 0, -Math.sin(a) * r * 0.75 + 0.3);
      const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, emissive: c, emissiveIntensity: 0.12 });
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.62, 6, 16), m);
      body.position.y = 0.66;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 24, 16), m);
      head.position.y = 1.5;
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.6, 40), new THREE.MeshBasicMaterial({ color: c }));
      halo.rotation.x = -Math.PI / 2; halo.position.y = 0.02;
      f.add(body, head, halo);
      g.add(f);
    });
    return g;
  },

  phone() {
    const g = new THREE.Group();
    // a stand on the pedestal, the phone resting on it
    const wood = new THREE.MeshStandardMaterial({ color: 0x8a6a52, roughness: 0.6 });
    const base = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.18, 1.2, 2, 0.06), wood);
    base.position.y = 0.09;
    const back = new THREE.Mesh(new RoundedBoxGeometry(1.6, 2.4, 0.14, 2, 0.05), wood);
    back.position.set(0, 1.25, -0.45); back.rotation.x = -0.22;
    g.add(base, back);
    const p = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(2.1, 4.1, 0.26, 4, 0.24), dark(0x1f1712));
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 3.72), new THREE.MeshBasicMaterial({ map: phoneScreen(), color: 0xcfc6b8 }));
    screen.position.z = 0.135;
    p.add(body, screen);
    p.position.set(0, 2.2, -0.12);
    p.rotation.x = -0.22;
    g.add(p);
    return g;
  },

  globe() {
    const g = new THREE.Group();
    // a ring stand holds the globe
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.0, 0.35, 40), cream(0xc9a26b));
    stand.position.y = 0.18;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.55, 16), cream(0xc9a26b));
    neck.position.y = 0.6;
    g.add(stand, neck);
    const ball = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(1.45, 48, 32),
      new THREE.MeshPhysicalMaterial({ color: 0x2b2017, roughness: 0.3, metalness: 0.3, transparent: true, opacity: 0.88, clearcoat: 1 }));
    const wire = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.52, 2)),
      new THREE.LineBasicMaterial({ color: 0xd9b27a, transparent: true, opacity: 0.55 }));
    ball.add(core, wire);
    ball.position.y = 2.3;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.05, 12, 96), brass);
    ring.position.y = 2.3; ring.rotation.x = Math.PI / 2;
    // padlock fixed on the front of the globe: HTTPS
    const lock = new THREE.Group();
    const lb = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.54, 0.24, 2, 0.06), cream(0xd9a45b));
    const lsh = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.065, 8, 24, Math.PI), cream(0xe8d9bd));
    lsh.position.y = 0.27;
    lock.add(lb, lsh);
    lock.position.set(0, 2.2, 1.62);
    g.add(ball, ring, lock);
    g.userData.tick = (t) => { ball.rotation.y = t * 0.3; };
    return g;
  },

  server() {
    const g = new THREE.Group();
    const leds = [];
    for (let i = 0; i < 3; i++) {
      const u = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.82, 1.7, 3, 0.1), dark(0x2a1f17));
      u.position.set(-0.35, 0.45 + i * 0.9, 0);
      g.add(u);
      for (let k = 0; k < 5; k++) {
        const slit = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.05), new THREE.MeshBasicMaterial({ color: 0x5a4636 }));
        slit.position.set(-0.8, u.position.y - 0.2 + k * 0.1, 0.851);
        g.add(slit);
      }
      [0x8ba689, 0xd9a45b, 0x8ba689].forEach((c, k) => {
        const led = new THREE.Mesh(new THREE.CircleGeometry(0.075, 16), neon(c, 3));
        led.position.set(0.2 + k * 0.28, u.position.y, 0.852);
        g.add(led);
        leds.push(led);
      });
    }
    // the guards: a shield standing on the pedestal in front of the rack
    const s = new THREE.Shape();
    s.moveTo(0, 0.95); s.quadraticCurveTo(0.45, 0.8, 0.75, 0.82); s.quadraticCurveTo(0.8, -0.3, 0, -0.95);
    s.quadraticCurveTo(-0.8, -0.3, -0.75, 0.82); s.quadraticCurveTo(-0.45, 0.8, 0, 0.95);
    const shield = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }), cream(0xc9b28f));
    const check = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.32, 0.02, 0.24), new THREE.Vector3(-0.08, -0.24, 0.24), new THREE.Vector3(0.36, 0.3, 0.24)]),
      new THREE.LineBasicMaterial({ color: glow(0x8ba689, 3), toneMapped: false }));
    const sh = new THREE.Group();
    sh.add(shield, check);
    sh.position.set(1.55, 1.0, 1.25);
    sh.rotation.y = -0.4;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.12, 24), cream(0x8a6a52));
    foot.position.set(1.55, 0.06, 1.25);
    g.add(sh, foot);
    g.userData.tick = (t) => { leds.forEach((l, i) => { l.visible = Math.sin(t * (3 + i * 0.7) + i * 2) > -0.6; }); };
    return g;
  },

  database() {
    const g = new THREE.Group();
    const disk = new THREE.CylinderGeometry(1.25, 1.25, 0.5, 48);
    const band = new THREE.TorusGeometry(1.26, 0.04, 10, 64);
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Mesh(disk, cream(0xcdbb9c));
      c.position.y = 0.3 + i * 0.62;
      const b = new THREE.Mesh(band, brass);
      b.rotation.x = Math.PI / 2;
      b.position.y = 0.58 + i * 0.62;
      g.add(c, b);
    }
    // a map pin stuck into the top: PostGIS
    const pin = new THREE.Group();
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 18), new THREE.MeshStandardMaterial({ color: 0x8ba689, emissive: 0x8ba689, emissiveIntensity: 0.4, roughness: 0.3 }));
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.62, 24), head.material);
    tip.rotation.x = Math.PI; tip.position.y = -0.38;
    pin.add(head, tip);
    pin.position.set(0.45, 2.55 + 0.38, 0.2);
    g.add(pin);
    return g;
  },

  mushaf() {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x8a6a52, roughness: 0.6 });
    const a = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 1.4), wood);
    a.rotation.z = 0.55; a.position.set(-0.55, 0.65, 0);
    const b = a.clone(); b.rotation.z = -0.55; b.position.x = 0.55;
    g.add(a, b);
    const book = new THREE.Group();
    const left = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.55), new THREE.MeshStandardMaterial({ map: pageTexture(false), roughness: 0.8, side: THREE.DoubleSide }));
    const right = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.55), new THREE.MeshStandardMaterial({ map: pageTexture(true), roughness: 0.8, side: THREE.DoubleSide }));
    left.position.x = -0.6; left.rotation.y = 0.28;
    right.position.x = 0.6; right.rotation.y = -0.28;
    const cover = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.7, 0.05), new THREE.MeshStandardMaterial({ color: 0x4d6a4b, roughness: 0.5 }));
    cover.position.z = -0.2;
    book.add(cover, left, right);
    book.position.set(-0.4, 1.55, 0.15);
    book.rotation.x = -0.55;
    g.add(book);
    // the notification bell sits on its own base beside the mushaf
    const bell = new THREE.Group();
    const prof = [[0, 0.62], [0.12, 0.6], [0.2, 0.5], [0.26, 0.25], [0.32, 0.05], [0.42, -0.05], [0.42, -0.1], [0, -0.1]].map(([x, y]) => new THREE.Vector2(x, y));
    const shell = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), new THREE.MeshStandardMaterial({ color: 0xd9a45b, emissive: 0xd9a45b, emissiveIntensity: 0.3, metalness: 0.5, roughness: 0.3, side: THREE.DoubleSide }));
    const badge = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), neon(0xa1544a, 3));
    badge.position.set(0.3, 0.5, 0.1);
    bell.add(shell, badge);
    bell.position.set(1.85, 0.42, 0.6);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.3, 32), wood);
    foot.position.set(1.85, 0.15, 0.6);
    g.add(bell, foot);
    return g;
  },
};

// Small icons for the outside services, each on its own mini pedestal.
const ICON = {
  book() { const g = new THREE.Group(); const c = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.18, 0.65, 2, 0.04), cream(0x4d6a4b)); c.position.y = 0.1; const p = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.12, 0.58), cream(0xf8f1e1)); p.position.y = 0.22; g.add(c, p); g.rotation.y = 0.3; return g; },
  map() { const g = new THREE.Group(); [-0.3, 0, 0.3].forEach((x, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.8), cream(i % 2 ? 0xc9b28f : 0xe2d3b8)); m.position.set(x, 0.08 + (i % 2) * 0.06, 0); m.rotation.z = i % 2 ? 0.2 : -0.2; g.add(m); }); const pin = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), neon(0xa1544a, 2)); pin.position.set(0.05, 0.3, 0); g.add(pin); return g; },
  key() { const g = new THREE.Group(); const r = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.07, 10, 24), cream(0xd9a45b)); r.rotation.x = Math.PI / 2; r.position.set(-0.25, 0.08, 0); const s = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 0.1), cream(0xd9a45b)); s.position.set(0.2, 0.08, 0); const t = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.2), cream(0xd9a45b)); t.position.set(0.42, 0.08, 0.1); g.add(r, s, t); return g; },
  mail() { const g = new THREE.Group(); const b = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.6, 0.12, 2, 0.04), cream(0xf1e8d8)); b.position.y = 0.35; const v = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.45, 0.62, 0.07), new THREE.Vector3(0, 0.32, 0.07), new THREE.Vector3(0.45, 0.62, 0.07)]), new THREE.LineBasicMaterial({ color: 0xa1544a })); g.add(b, v); return g; },
  spark() { const g = new THREE.Group(); const sh = new THREE.Shape(starPoints2(0.42, 0.12, 4)); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0xd9a45b, emissive: 0xd9a45b, emissiveIntensity: 0.5 })); m.position.y = 0.45; g.add(m); return g; },
  plane() { const g = new THREE.Group(); const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0.5, 0, 0), new THREE.Vector3(-0.4, 0, 0.32), new THREE.Vector3(-0.2, 0.08, 0), new THREE.Vector3(0.5, 0, 0), new THREE.Vector3(-0.2, 0.08, 0), new THREE.Vector3(-0.4, 0, -0.32)]); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xe6ede4, side: THREE.DoubleSide })); m.position.y = 0.2; m.rotation.z = 0.25; g.add(m); return g; },
  gear() { const g = new THREE.Group(); const r = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.09, 10, 24), cream(0xa7a097)); r.rotation.x = Math.PI / 2; r.position.y = 0.1; g.add(r); for (let k = 0; k < 8; k++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.16), cream(0xa7a097)); const a = k / 8 * Math.PI * 2; t.position.set(Math.cos(a) * 0.38, 0.1, Math.sin(a) * 0.38); t.rotation.y = -a; g.add(t); } return g; },
  folder() { const g = new THREE.Group(); const b = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.55, 0.14, 2, 0.04), cream(0xc9a26b)); b.position.y = 0.3; const tab = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.1, 0.14), cream(0xc9a26b)); tab.position.set(-0.22, 0.6, 0); g.add(b, tab); return g; },
};
function starPoints2(outer, inner, n) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) { const r = i % 2 ? inner : outer; const a = (i / (n * 2)) * Math.PI * 2; pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); }
  return pts;
}

// ───────────────────────────────────────────── stations
const byId = {};
const stations = STATIONS.map((S, i) => {
  const group = new THREE.Group();
  world.add(group);

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.35, 0.55, 72), stone(0x2a211a));
  ped.position.y = -0.28;
  const top = new THREE.Mesh(new THREE.CircleGeometry(2.95, 72),
    new THREE.MeshBasicMaterial({ map: starPattern(S.color, 2.2), transparent: true, opacity: 0.13, depthWrite: false }));
  top.rotation.x = -Math.PI / 2; top.position.y = 0.005;
  const rimPts = [];
  for (let k = 0; k <= 96; k++) { const a = k / 96 * Math.PI * 2; rimPts.push(new THREE.Vector3(Math.cos(a) * 3.12, 0.01, Math.sin(a) * 3.12)); }
  const rimLine = new THREE.Mesh(new THREE.TorusGeometry(3.12, 0.05, 10, 120), brass);
  rimLine.rotation.x = Math.PI / 2; rimLine.position.y = 0.01;
  const focusRing = new THREE.Mesh(new THREE.RingGeometry(3.4, 3.5, 96), new THREE.MeshBasicMaterial({ color: S.color, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
  focusRing.rotation.x = -Math.PI / 2; focusRing.position.y = 0.02;
  const light = new THREE.PointLight(S.color, 0, 12, 1.6);
  light.position.set(0, 4.5, 2);
  group.add(ped, top, rimLine, focusRing, light);

  const obj = BUILD[S.obj]();
  group.add(obj);

  const el = document.createElement('div');
  el.className = 'st-label';
  el.style.setProperty('--c', css(S.color));
  const label = new CSS2DObject(el);
  label.position.set(0, -0.3, 3.45);
  group.add(label);
  el.addEventListener('click', () => { if (mode !== 'request') goStation(i); });

  const st = { def: S, i, group, obj, el, label, focusRing, light };
  byId[S.id] = st;
  return st;
});

// ───────────────────────────────────────────── layout + lanes
const SPACING = 9.6;
function slotOf(id) {
  const k = ORDER.indexOf(id);
  const sign = lang === 'ar' ? -1 : 1;
  if (portrait()) return new THREE.Vector3(0, 0, -k * 9.2);
  return new THREE.Vector3(sign * (k - 2.5) * SPACING, 0, -Math.pow(k - 2.5, 2) * 0.45);
}
function laneOffset(lane) {
  const d = 1.55;
  if (portrait()) return new THREE.Vector3((lane === 'go' ? 1 : -1) * d * (lang === 'ar' ? -1 : 1), 0, 0);
  return new THREE.Vector3(0, 0, lane === 'go' ? -d : d);
}
function lanePoint(id, lane, y = 0.12) { return slotOf(id).add(laneOffset(lane)).setY(y); }
function uTurn(y) {
  const a = lanePoint('data', 'go', y), b = lanePoint('data', 'back', y);
  const out = slotOf('data').sub(slotOf('server')).normalize().multiplyScalar(4.2);
  const c = slotOf('data').add(out).setY(y);
  return new THREE.QuadraticBezierCurve3(a, c, b);
}
function laneCurve(lane, y) {
  const seq = lane === 'go' ? LANE_GO : LANE_BACK;
  const path = new THREE.CurvePath();
  for (let i = 0; i < seq.length - 1; i++) path.add(new THREE.LineCurve3(lanePoint(seq[i], lane, y), lanePoint(seq[i + 1], lane, y)));
  if (lane === 'go') path.add(uTurn(y));
  return path;
}

const laneGroup = new THREE.Group();
world.add(laneGroup);
let flows = [];
const LANE_COLOR = { go: 0xc9b28f, back: 0x8ba689 };
const laneTags = {};
for (const lane of ['go', 'back']) {
  const el = document.createElement('div');
  el.className = 'lane-tag ' + lane;
  const o = new CSS2DObject(el);
  world.add(o);
  laneTags[lane] = { el, o };
}

// ───────────────────────────────────────────── outside services
// Fixed mini-stations behind their parent, joined by one straight dashed line.
const services = SERVICES.map((D) => {
  const group = new THREE.Group();
  world.add(group);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.3, 40), stone(0x2a211a));
  ped.position.y = -0.15;
  const rimPts = [];
  for (let k = 0; k <= 48; k++) { const a = k / 48 * Math.PI * 2; rimPts.push(new THREE.Vector3(Math.cos(a) * 0.97, 0.01, Math.sin(a) * 0.97)); }
  const svcRim = new THREE.Mesh(new THREE.TorusGeometry(0.97, 0.03, 8, 48), brass); svcRim.rotation.x = Math.PI / 2;
  group.add(ped, svcRim);
  const icon = ICON[D.icon]();
  icon.position.y = 0.02;
  group.add(icon);
  const el = document.createElement('div');
  el.className = 'svc-label';
  el.style.setProperty('--c', css(D.color));
  const lab = new CSS2DObject(el);
  lab.position.set(0, -0.2, 1.25);
  group.add(lab);
  const line = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: D.color, dashSize: 0.28, gapSize: 0.18, transparent: true, opacity: 0.8 }));
  world.add(line);
  return { def: D, group, icon, el, line, ends: null };
});
function serviceSlot(s) {
  const sibs = services.filter((x) => x.def.parent === s.def.parent);
  const k = sibs.indexOf(s), n = sibs.length;
  const p = slotOf(s.def.parent);
  const step = 2.35;
  if (portrait()) {
    const side = lang === 'ar' ? 1 : -1;
    return new THREE.Vector3(p.x + side * 6.2, 0, p.z + (k - (n - 1) / 2) * step);
  }
  const sign = lang === 'ar' ? -1 : 1;
  return new THREE.Vector3(p.x + sign * (k - (n - 1) / 2) * step, 0, p.z - 8.4);
}
function placeServices() {
  services.forEach((s) => {
    const q = serviceSlot(s);
    s.group.position.copy(q);
    const p = slotOf(s.def.parent);
    let a, b;
    if (portrait()) {
      const dir = Math.sign(q.x - p.x);
      a = new THREE.Vector3(p.x + dir * 3.15, 0.06, q.z);
      b = new THREE.Vector3(q.x - dir * 1.0, 0.06, q.z);
    } else {
      a = new THREE.Vector3(q.x, 0.06, p.z - 3.15);
      b = new THREE.Vector3(q.x, 0.06, q.z + 1.0);
    }
    s.line.geometry.dispose();
    s.line.geometry = new THREE.BufferGeometry().setFromPoints([a, b]);
    s.line.computeLineDistances();
    s.ends = [a, b];
  });
}

// ───────────────────────────────────────────── inside each station
const inner = {};
const tileGeo = new RoundedBoxGeometry(2.05, 0.42, 1.25, 3, 0.12);
function innerSlot(id) {
  const p = slotOf(id);
  return portrait() ? new THREE.Vector3(p.x, 0, p.z + 5.6) : new THREE.Vector3(p.x, 0, p.z + 6.9);
}
function buildInner(id) {
  const D = INNER[id];
  const S = STATIONS.find((x) => x.id === id);
  const group = new THREE.Group();
  group.visible = false;
  world.add(group);
  const tiles = {};
  const pos = {};
  const n = D.items.length;
  const rtl = lang === 'ar' ? -1 : 1;
  const gapX = portrait() ? 2.3 : 2.55;
  if (D.kind === 'line') {
    D.items.forEach((it, k) => { pos[it.id] = new THREE.Vector3(rtl * (k - (n - 1) / 2) * gapX, 0, 0); });
  } else if (D.kind === 'grid') {
    const cols = portrait() ? 2 : D.cols;
    const rows = Math.ceil(n / cols);
    D.items.forEach((it, k) => {
      const c = k % cols, r = Math.floor(k / cols);
      pos[it.id] = new THREE.Vector3(rtl * (c - (cols - 1) / 2) * gapX, 0, (r - (rows - 1) / 2) * 1.75);
    });
  } else {
    const w = portrait() ? 3.3 : 4.2;
    pos.from = new THREE.Vector3(-rtl * w, 0, 0);
    pos.vercel = new THREE.Vector3(0, 0, -0.95);
    pos.direct = new THREE.Vector3(0, 0, 0.95);
    pos.render = new THREE.Vector3(rtl * w, 0, 0);
  }
  D.items.forEach((it, k) => {
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0xcdbb9c).lerp(new THREE.Color(S.color), 0.3), roughness: 0.6, emissive: S.color, emissiveIntensity: 0.02 });
    const tile = new THREE.Mesh(tileGeo, mat);
    tile.position.copy(pos[it.id]).setY(0.21);
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.1), new THREE.MeshBasicMaterial({ color: S.color }));
    strip.rotation.x = -Math.PI / 2;
    strip.position.copy(pos[it.id]).add(new THREE.Vector3(0, 0.43, 0.42));
    group.add(tile, strip);
    const el = document.createElement('div');
    el.className = 'tile-label';
    el.style.setProperty('--c', css(S.color));
    const lab = new CSS2DObject(el);
    lab.position.copy(pos[it.id]).add(new THREE.Vector3(0, 0.45, 0));
    group.add(lab);
    tiles[it.id] = { it, tile, mat, el, k };
  });
  const paths = [];
  const P = (k) => pos[k].clone().setY(0.1);
  if (D.kind === 'line') paths.push(D.items.map((it) => P(it.id)));
  if (D.kind === 'routes') { paths.push([P('from'), P('vercel'), P('render')]); paths.push([P('from'), P('direct'), P('render')]); }
  paths.forEach((pts, r) => {
    const c = new THREE.CurvePath();
    for (let i = 0; i < pts.length - 1; i++) c.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
    group.add(new THREE.Mesh(new THREE.TubeGeometry(c, 60, 0.05, 8, false), new THREE.MeshStandardMaterial({ color: r ? 0x8ba689 : S.color, roughness: 0.45, metalness: 0.3 })));
  });
  const box = new THREE.Box3();
  Object.values(pos).forEach((v) => box.expandByPoint(v));
  const size = box.getSize(new THREE.Vector3());
  const ctr = box.getCenter(new THREE.Vector3());
  const plate = new THREE.Mesh(new RoundedBoxGeometry(size.x + 3.1, 0.12, size.z + 2.3, 3, 0.06), new THREE.MeshStandardMaterial({ color: 0x1f1712, roughness: 0.6, transparent: true, opacity: 0.92 }));
  plate.position.set(ctr.x, -0.07, ctr.z);
  group.add(plate);
  const titleEl = document.createElement('div');
  titleEl.className = 'inner-title';
  titleEl.style.setProperty('--c', css(S.color));
  const title = new CSS2DObject(titleEl);
  title.position.set(ctr.x, 0.05, ctr.z - size.z / 2 - 1.15);
  group.add(title);
  // dashed connector from the station down to its inside row
  const sp = slotOf(id), ip = innerSlot(id);
  const from = portrait() ? new THREE.Vector3(sp.x - ip.x, 0.04, sp.z - ip.z + 3.2) : new THREE.Vector3(sp.x - ip.x, 0.04, sp.z - ip.z + 3.2);
  const conn = new THREE.Line(new THREE.BufferGeometry().setFromPoints([from, new THREE.Vector3(0, 0.04, ctr.z - size.z / 2 - 1.15)]),
    new THREE.LineDashedMaterial({ color: S.color, dashSize: 0.2, gapSize: 0.14 }));
  conn.computeLineDistances();
  group.add(conn);
  group.position.copy(ip);
  inner[id] = { group, tiles, pos, def: D, titleEl, color: S.color, width: size.x + 3.1, depth: size.z + 2.3 };
}
function castShadows(root) {
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh) return;
    const m = o.material;
    if (!m || m.isMeshBasicMaterial || m.transparent) { o.receiveShadow = !!(m && m.isMeshStandardMaterial); return; }
    o.castShadow = true;
    o.receiveShadow = true;
  });
}
function buildAllInner() {
  Object.values(inner).forEach((x) => { world.remove(x.group); x.group.traverse((o) => { if (o.element) o.element.remove(); }); });
  Object.keys(INNER).forEach(buildInner);
  Object.values(inner).forEach((x) => castShadows(x.group));
  renderInnerLabels();
}
function renderInnerLabels() {
  Object.values(inner).forEach((x) => {
    x.titleEl.textContent = T(UI4.inside);
    Object.values(x.tiles).forEach((t) => {
      const num = x.def.kind === 'line' ? `<i>${t.k + 1}</i>` : '';
      t.el.innerHTML = `${num}<b>${T(t.it.name)}</b>`;
    });
  });
}
let shownInner = null;
function showInner(id) {
  if (shownInner === id) return;
  if (shownInner && inner[shownInner]) {
    const g = inner[shownInner].group;
    gsap.to(g.scale, { y: 0.01, duration: 0.3, onComplete: () => { g.visible = false; } });
  }
  shownInner = id;
  if (!id || !inner[id] || portrait()) return;
  const g = inner[id].group;
  gsap.killTweensOf(g.scale);
  g.visible = true;
  gsap.fromTo(g.scale, { y: 0.01 }, { y: 1, duration: 0.6, ease: 'back.out(1.6)' });
  Object.values(inner[id].tiles).forEach((t) => litTile(t, false));
}
function litTile(t, on) {
  t.el.classList.toggle('on', on);
  gsap.to(t.mat, { emissiveIntensity: on ? 0.32 : 0.02, duration: 0.35 });
  if (on) gsap.fromTo(t.tile.position, { y: 0.45 }, { y: 0.21, duration: 0.5, ease: 'bounce.out' });
}

// ───────────────────────────────────────────── layout
function showInnerNow(id) { shownInner = null; showInner(id); }
function layout(animate) {
  const apply = () => {
    stations.forEach((s) => s.group.position.copy(slotOf(s.def.id)));
    placeServices();
    buildLanes();
    buildAllInner();
    shownInner = null;
    if (mode === 'station') showInner(STATIONS[current].id);
  };
  if (!animate) return apply();
  laneGroup.visible = false;
  showInner(null);
  stations.forEach((s) => { const p = slotOf(s.def.id); gsap.to(s.group.position, { x: p.x, y: p.y, z: p.z, duration: 1.2, ease: 'power3.inOut' }); });
  services.forEach((s) => { const p = serviceSlot(s); gsap.to(s.group.position, { x: p.x, y: p.y, z: p.z, duration: 1.2, ease: 'power3.inOut' }); s.line.visible = false; });
  gsap.delayedCall(1.22, () => { apply(); laneGroup.visible = true; services.forEach((s) => (s.line.visible = true)); });
}
function buildLanes() {
  laneGroup.clear();
  flows = [];
  for (const lane of ['go', 'back']) {
    const curve = laneCurve(lane, 0.12);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 400, 0.05, 10, false),
      new THREE.MeshStandardMaterial({ color: LANE_COLOR[lane], roughness: 0.4, metalness: 0.35 }));
    tube.castShadow = true;
    laneGroup.add(tube);
    const n = lane === 'go' ? 26 : 30;
    const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 12, 10), new THREE.MeshStandardMaterial({ color: new THREE.Color(LANE_COLOR[lane]).lerp(new THREE.Color(0xffffff), 0.45), roughness: 0.3, metalness: 0.2, emissive: LANE_COLOR[lane], emissiveIntensity: 0.25 }), n);
    laneGroup.add(dots);
    flows.push({ curve, dots, n });
  }
  const off = (lane) => laneOffset(lane).normalize().multiplyScalar(1.5);
  const shift = portrait() ? new THREE.Vector3(0, 0, -4.6) : new THREE.Vector3(4.8 * (lang === 'ar' ? 1 : -1), 0, 0);
  laneTags.go.o.position.copy(lanePoint('edge', 'go', 0.2).add(off('go')).add(shift));
  laneTags.back.o.position.copy(lanePoint('edge', 'back', 0.2).add(off('back')).add(shift));
  const rtl = lang === 'ar';
  const arrows = portrait() ? { go: '↑', back: '↓' } : { go: rtl ? '←' : '→', back: rtl ? '→' : '←' };
  for (const lane of ['go', 'back']) laneTags[lane].el.innerHTML = `<i>${arrows[lane]}</i><b>${T(lane === 'go' ? UI.laneGo : UI.laneBack)}</b>`;
}

// ───────────────────────────────────────────── packets
const sparkGeo = new THREE.SphereGeometry(1, 16, 12);
function makePacket(size, trailN) {
  const p = { head: new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })), trail: [], hist: [], light: new THREE.PointLight(0xffffff, 0, 9, 1.5) };
  p.head.scale.setScalar(size);
  world.add(p.head, p.light);
  for (let i = 0; i < trailN; i++) {
    const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: (1 - i / trailN) * 0.5, toneMapped: false, depthWrite: false }));
    m.scale.setScalar(size * 0.9 * (1 - i / trailN));
    world.add(m);
    p.trail.push(m);
  }
  p.color = (c) => { p.head.material.color.copy(glow(c, 3.2)); p.trail.forEach((m) => m.material.color.copy(glow(c, 2.6))); p.light.color.set(c); };
  p.show = (v, li = 12) => { p.head.visible = v; p.trail.forEach((m) => (m.visible = v)); p.hist.length = 0; gsap.to(p.light, { intensity: v ? li : 0, duration: 0.4 }); };
  p.place = (v) => {
    p.head.position.copy(v); p.light.position.copy(v);
    p.hist.unshift(v.clone()); if (p.hist.length > trailN * 2) p.hist.length = trailN * 2;
    p.trail.forEach((m, i) => { const h = p.hist[Math.min(p.hist.length - 1, i * 2 + 1)]; if (h) m.position.copy(h); });
  };
  p.show(false);
  return p;
}
const packet = makePacket(0.28, 14);
const mini = makePacket(0.2, 10);

const PY = 0.5;
function arc(a, b, lift) {
  const mid = a.clone().add(b).multiplyScalar(0.5);
  mid.y += lift;
  return new THREE.QuadraticBezierCurve3(a, mid, b);
}
function route(from, to) {
  const path = new THREE.CurvePath();
  let cur = { ...from };
  const along = (lane, a, b) => {
    const seq = lane === 'go' ? LANE_GO : LANE_BACK;
    const ia = seq.indexOf(a), ib = seq.indexOf(b);
    for (let i = ia; i < ib; i++) path.add(new THREE.LineCurve3(lanePoint(seq[i], lane, PY), lanePoint(seq[i + 1], lane, PY)));
  };
  if (cur.lane !== to.lane) {
    if (cur.lane === 'go') {
      along('go', cur.at, 'data');
      path.add(uTurn(PY));
      cur = { at: 'data', lane: 'back' };
    } else if (LANE_GO.includes(cur.at)) {
      path.add(arc(lanePoint(cur.at, 'back', PY), lanePoint(cur.at, 'go', PY), 1.2));
      cur.lane = 'go';
    } else {
      path.add(arc(lanePoint(cur.at, 'back', PY), lanePoint('people', 'go', PY), 1.6));
      cur = { at: 'people', lane: 'go' };
    }
  }
  along(to.lane, cur.at, to.at);
  return path.curves.length ? path : null;
}

const GROUP_OF = {};
TABLE_GROUPS.forEach((g) => g.tables.forEach((t) => { GROUP_OF[t.name] = g.id; }));
function innerPath(st) {
  const D = INNER[st.at];
  if (st.inner) return st.inner;
  if (st.at === 'people') return [st.role || 'student'];
  if (st.at === 'data') return st.table ? [GROUP_OF[st.table.name]] : [];
  return st.lane === 'back' ? D.back : D.go;
}

// ───────────────────────────────────────────── camera
const view = { x: 0, y: 0 };
let lastView = '';
function applyView() {
  const k = view.x.toFixed(4) + view.y.toFixed(4) + window.innerWidth + 'x' + window.innerHeight;
  if (k === lastView) return;
  lastView = k;
  const w = window.innerWidth, h = window.innerHeight;
  if (Math.abs(view.x) < 0.0005 && Math.abs(view.y) < 0.0005) camera.clearViewOffset();
  else camera.setViewOffset(w, h, view.x * w, view.y * h, w, h);
}
function shiftFor(m) {
  if (portrait()) return m === 'hero' ? { x: 0, y: -0.12 } : { x: 0, y: 0.22 };
  if (m === 'hero') return { x: 0, y: -0.1 };
  const side = lang === 'ar' ? -1 : 1;
  return m === 'request' ? { x: side * 0.22, y: 0.03 } : { x: side * 0.17, y: 0.03 };
}
function setView(m) { const s = document.body.classList.contains('mapping') ? { x: 0, y: 0 } : shiftFor(m); gsap.to(view, { x: s.x, y: s.y, duration: 1.3, ease: 'power3.inOut', overwrite: true }); }

function fitAll(hero = mode === 'hero') {
  const box = new THREE.Box3();
  ORDER.forEach((id) => box.expandByPoint(slotOf(id)));
  services.forEach((s) => box.expandByPoint(serviceSlot(s)));
  box.min.add(new THREE.Vector3(-3.6, -1, -2.6));
  box.max.add(new THREE.Vector3(3.6, 4.5, 3.8));
  if (!portrait()) { const o = slotOf('data').sub(slotOf('server')).normalize().multiplyScalar(4.4); box.expandByPoint(slotOf('data').add(o)); }
  const c = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const vf = THREE.MathUtils.degToRad(camera.fov);
  const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
  if (portrait()) {
    const dir = new THREE.Vector3(0, 0.93, 0.38).normalize();
    const d = Math.max((size.x / 2 + 0.6) / Math.tan(hf / 2), (size.z * 0.52) / Math.tan(vf / 2)) * (hero ? 1.2 : 1.1);
    return { pos: c.clone().add(dir.multiplyScalar(d)), target: c };
  }
  const dir = new THREE.Vector3(0, 0.72, 1).normalize();
  const d = Math.max((size.x / 2) / Math.tan(hf / 2), (size.z * 0.55 + 2) / Math.tan(vf / 2)) * 1.06;
  return { pos: c.clone().add(dir.multiplyScalar(d)), target: c };
}
function frameStation(id) {
  const p = slotOf(id), q = portrait() ? slotOf(id) : innerSlot(id);
  const target = new THREE.Vector3(p.x, 1.0, (p.z + q.z) / 2 + 0.4);
  const vf = THREE.MathUtils.degToRad(camera.fov);
  const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
  const w = portrait() ? 10 : inner[id] ? inner[id].width : 12;
  const free = portrait() ? 0.94 : mode === 'request' ? 0.46 : 0.54;   // share of the width not covered by the card
  const need = (w / 2 + 0.6) / Math.tan((hf * free) / 2);
  const dist = Math.max(portrait() ? 33 : 18.5, need);
  const dir = portrait() ? new THREE.Vector3(0, 0.82, 0.58).normalize() : new THREE.Vector3(0, 0.62, 1).normalize();
  return { pos: target.clone().add(dir.multiplyScalar(dist)), target };
}
function fly({ pos, target }, duration = 1.5) {
  gsap.to(camera.position, { x: pos.x, y: pos.y, z: pos.z, duration, ease: 'power3.inOut', overwrite: true });
  gsap.to(controls.target, { x: target.x, y: target.y, z: target.z, duration, ease: 'power3.inOut', overwrite: true });
}

// ───────────────────────────────────────────── focus
function highlight(id) {
  stations.forEach((s) => {
    const on = s.def.id === id;
    s.el.classList.toggle('on', on);
    s.el.classList.toggle('dim', id != null && !on);
    gsap.to(s.focusRing.material, { opacity: on ? 0.6 : 0, duration: 0.6 });
    gsap.to(s.light, { intensity: on ? 5 : 0, duration: 0.8 });
  });
  services.forEach((s) => s.el.classList.toggle('dim', id != null && s.def.parent !== id));
  document.querySelectorAll('.lane-tag').forEach((e) => e.classList.toggle('dim', id != null));
}
function pop(id, color) {
  const s = byId[id];
  gsap.fromTo(s.obj.scale, { x: 1.08, y: 1.08, z: 1.08 }, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'back.out(3)' });
  if (color) s.focusRing.material.color.set(color);
}
function lightService(svc, on) {
  svc.el.classList.toggle('hot', on);
  if (on) gsap.fromTo(svc.icon.scale, { x: 1.5, y: 1.5, z: 1.5 }, { x: 1, y: 1, z: 1, duration: 0.8, ease: 'elastic.out(1, 0.5)' });
}

// ───────────────────────────────────────────── UI
const $ = (s) => document.querySelector(s);
let tab = 'over';

function renderText() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  $('#brand-name').textContent = T(UI.brand);
  $('#brand-tag').textContent = T(UI.tagline);
  $('#lang').textContent = lang === 'ar' ? 'English' : 'عربي';
  $('#hero-title').textContent = T(UI.heroTitle);
  $('#hero-body').textContent = T(UI.heroBody);
  $('#go-start').textContent = T(UI.start);
  $('#go-watch').textContent = T(UI.watch);
  $('#req-tab span').textContent = T(UI.watch);
  $('#tab-over').textContent = T(UI.overview);
  $('#tab-in').textContent = T(UI4.inside);
  $('#tab-det').textContent = T(UI.details);
  $('#open-map span').textContent = T(UI.openTables);
  $('#open-xray span').textContent = T(XUI.title);
  $('#r-xray').title = T(XUI.open);
  $('#x-title').textContent = T(XUI.title);
  $('#x-sub').textContent = T(XUI.sub);
  $('#x-honest').textContent = T(XUI.honest);
  if (!$('#xray').hidden) renderXray(xrayI, xrayActive);
  $('#c-back span').textContent = T(UI.back);
  $('#map-title').textContent = T(UI.dataMap);
  $('#map-sub').textContent = T(UI.dataMapSub);
  $('#map-legend').textContent = T(UI.legend);
  $('#map-q').placeholder = T(UI.search);
  $('#map-close').setAttribute('aria-label', T(UI.close));
  stations.forEach((s, i) => { s.el.innerHTML = `<i>${i + 1}</i><span><b>${T(s.def.name)}</b><small>${s.def.plaque}</small></span>`; });
  services.forEach((s) => { s.el.textContent = T(s.def.name); });
  renderInnerLabels();
  $('#steps').innerHTML = STATIONS.map((S, i) => `<button data-i="${i}" style="--c:${css(S.color)}"><i>${i + 1}</i><span>${T(S.name)}</span></button>`).join('');
  $('#steps').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => goStation(+b.dataset.i)));
  $('#req-list').innerHTML = REQUESTS.map((r, i) => `<button data-i="${i}" style="--c:${css(r.color)}">${T(r.name)}</button>`).join('');
  $('#req-list').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => playRequest(+b.dataset.i)));
  if (mode === 'station') renderStation(false);
  if (mode === 'request' && req) renderReq(req.step, false);
  if (!$('#map').hidden) renderMap();
  markSteps();
}

function markSteps() {
  const at = mode === 'request' && req ? REQUESTS[req.i].steps[req.step]?.at : null;
  $('#steps').querySelectorAll('button').forEach((b, i) => {
    b.classList.toggle('on', (mode === 'station' && i === current) || STATIONS[i].id === at);
  });
  $('#req-tab').classList.toggle('on', mode === 'request');
  $('#req-list').querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', !!req && req.i === i));
}

function innerListHtml(id) {
  const D = INNER[id];
  const svc = services.filter((s) => s.def.parent === id);
  const cls = D.kind === 'grid' ? 'cells' : 'flow';
  const items = D.items.map((it, k) => `<li data-id="${it.id}"><i>${D.kind === 'line' ? k + 1 : ''}</i><div><b>${T(it.name)}</b><span>${T(it.note)}</span></div></li>`).join('');
  const sv = svc.length ? `<h5>${T(UI4.services)}</h5><ul class="svc">${svc.map((s) => `<li style="--c:${css(s.def.color)}"><b>${T(s.def.name)}</b><span>${T(s.def.note)}</span></li>`).join('')}</ul>` : '';
  return `<ol class="${cls}">${items}</ol>${sv}`;
}

function renderStation(anim = true) {
  const S = STATIONS[current];
  const card = $('#card');
  card.style.setProperty('--c', css(S.color));
  $('#c-kicker').textContent = `${current + 1} / ${STATIONS.length}`;
  $('#c-where').textContent = S.plaque;
  $('#c-title').textContent = T(S.name);
  $('#c-sub').textContent = T(S.title);
  $('#c-body').textContent = T(S.body);
  $('#c-points').innerHTML = S.points[lang].map((p) => `<li>${p}</li>`).join('');
  $('#c-inner').innerHTML = innerListHtml(S.id);
  $('#c-details').innerHTML = S.details.map(([k, v]) => `<div><dt>${typeof k === 'string' ? k : T(k)}</dt><dd>${typeof v === 'string' ? v : T(v)}</dd></div>`).join('');
  $('#open-map').hidden = !S.tables;
  $('#open-xray').hidden = !S.tables;
  for (const [t, pane] of [['over', 'pane-over'], ['in', 'pane-in'], ['det', 'pane-det']]) {
    $('#tab-' + t).classList.toggle('on', tab === t);
    $('#' + pane).hidden = tab !== t;
  }
  $('#c-back').disabled = current === 0;
  const last = current === STATIONS.length - 1;
  $('#c-next span').textContent = last ? T(UI.watch) : T(UI.next);
  $('#c-next').classList.toggle('accent', last);
  if (anim) { card.classList.remove('in'); void card.offsetWidth; card.classList.add('in'); }
}

function setMode(m) {
  mode = m;
  document.body.dataset.mode = m;
  setView(m);
  markSteps();
}
function goHome() {
  stopRequest();
  clearRiser(true);
  if (walkTl) walkTl.kill();
  mini.show(false);
  setMode('hero');
  highlight(null);
  showInner(null);
  fly(fitAll(), 1.8);
}
let walkTl = null;
function goStation(i) {
  stopRequest();
  current = Math.max(0, Math.min(STATIONS.length - 1, i));
  setMode('station');
  const id = STATIONS[current].id;
  highlight(id);
  pop(id, STATIONS[current].color);
  showInner(id);
  fly(frameStation(id));
  renderStation();
  markSteps();
  if (walkTl) walkTl.kill();
  mini.show(false);
  const D = INNER[id];
  if (D.kind !== 'grid') {
    walkTl = gsap.timeline({ delay: 1.4, onComplete: () => mini.show(false) });
    walkTl.add(innerWalk(id, D.go, STATIONS[current].color));
  }
}

// tiles light one by one while the small packet walks over them
function innerWalk(id, ids, color) {
  const tl = gsap.timeline();
  const x = inner[id];
  if (!x || !ids.length) return tl;
  if (portrait()) {
    // phones: no 3D row, the card's list lights step by step instead
    tl.call(() => document.querySelectorAll('#c-inner li.now').forEach((li) => li.classList.remove('now')));
    ids.forEach((k) => { tl.call(() => document.querySelectorAll(`#c-inner li[data-id="${k}"]`).forEach((li) => li.classList.add('now'))); tl.to({}, { duration: 0.5 }); });
    return tl;
  }
  const base = innerSlot(id);
  const pts = ids.map((k) => x.pos[k].clone().add(base).setY(0.75));
  tl.call(() => {
    Object.values(x.tiles).forEach((t) => litTile(t, false));
    document.querySelectorAll('#c-inner li.now').forEach((li) => li.classList.remove('now'));
    mini.color(color); mini.show(true, 6); mini.place(pts[0]);
  });
  ids.forEach((k, i) => {
    if (i > 0) {
      const a = pts[i - 1], b = pts[i];
      const o = { t: 0 };
      tl.fromTo(o, { t: 0 }, { t: 1, duration: 0.42, ease: 'sine.inOut', immediateRender: false, onUpdate: () => mini.place(a.clone().lerp(b, o.t)) });
    }
    tl.call(() => {
      if (x.tiles[k]) litTile(x.tiles[k], true);
      document.querySelectorAll(`#c-inner li[data-id="${k}"]`).forEach((li) => li.classList.add('now'));
    });
    tl.to({}, { duration: 0.18 });
  });
  return tl;
}
function tableOnShelf(st) {
  const x = inner.data;
  if (!x || !st.table) return;
  const t = x.tiles[GROUP_OF[st.table.name]];
  if (!t) return;
  t.el.classList.add('table');
  t.el.innerHTML = `<b>${T(t.it.name)}</b><div class="tt"><em class="op ${st.table.op.toLowerCase()}">${st.table.op}</em><code>${st.table.name}</code></div><div class="tc">${st.table.cols.map((c) => `<span>${c}</span>`).join('')}</div>`;
}
function resetShelves() {
  const x = inner.data;
  if (!x) return;
  Object.values(x.tiles).forEach((t) => { t.el.classList.remove('table'); t.el.innerHTML = `<b>${T(t.it.name)}</b>`; });
}
function serviceTrip(svc, color) {
  const tl = gsap.timeline();
  const [a, b] = svc.ends;
  const A = a.clone().setY(0.4), B = b.clone().setY(0.4);
  const o = { t: 0 }, o2 = { t: 0 };
  tl.call(() => { mini.color(color); mini.show(true, 6); lightService(svc, true); });
  tl.fromTo(o, { t: 0 }, { t: 1, duration: 0.7, ease: 'sine.inOut', immediateRender: false, onUpdate: () => mini.place(A.clone().lerp(B, o.t)) });
  tl.fromTo(o2, { t: 0 }, { t: 1, duration: 0.7, ease: 'sine.inOut', immediateRender: false, onUpdate: () => mini.place(B.clone().lerp(A, o2.t)) }, '+=0.25');
  return tl;
}

// ───────────────────────────────────────────── data map
function renderMap() {
  const q = $('#map-q').value.trim().toLowerCase();
  const colHtml = (c) => {
    const [name, ...rest] = c.split(' ');
    const tag = rest.join(' ');
    let badge = '';
    if (tag.includes('PK')) badge += '<em class="pk">PK</em>';
    if (tag.includes('GEO')) badge += '<em class="geo">GEO</em>';
    const fk = tag.match(/→\s*(\w+)/);
    if (fk) badge += `<em class="fk">→ ${fk[1]}</em>`;
    const hit = q && name.toLowerCase().includes(q) ? 'hit' : '';
    return `<li class="${hit}"><code>${name}</code>${badge}</li>`;
  };
  let shown = 0;
  $('#map-grid').innerHTML = TABLE_GROUPS.map((g) => {
    const tables = g.tables.filter((t) => !q || t.name.includes(q) || t.cols.some((c) => c.toLowerCase().includes(q)) || T(t.desc).toLowerCase().includes(q));
    if (!tables.length) return '';
    shown += tables.length;
    return `<section class="grp" style="--c:${css(g.color)}"><h4><i></i>${T(g.name)}<small>${g.tables.length}</small></h4>${tables.map((t) => `
      <article class="tbl"><header><code>${t.name}</code></header><p>${T(t.desc)}</p><ul>${t.cols.map(colHtml).join('')}</ul>${t.more ? `<footer>+ ${t.more} ${T(UI.more)}</footer>` : ''}</article>`).join('')}</section>`;
  }).join('') || `<p class="none">${T(UI.noMatch)}</p>`;
  $('#map-count').textContent = q ? `${shown} / 33` : '';
}
function openMap() { $('#map').hidden = false; renderMap(); requestAnimationFrame(() => $('#map').classList.add('show')); }
function closeMap() { $('#map').classList.remove('show'); setTimeout(() => ($('#map').hidden = true), 300); }

// ───────────────────────────────────────────── requests
function playRequest(i) {
  stopRequest();
  closeMap();
  if (walkTl) walkTl.kill();
  const R = REQUESTS[i];
  setMode('request');
  packet.color(R.color);
  let mapT = null;
  const tl = gsap.timeline({ onUpdate: syncReq, onComplete: () => ($('#r-play').dataset.state = 'replay') });
  const times = [];
  let prev = null;
  R.steps.forEach((st, k) => {
    tl.addLabel('k' + k);
    times.push(tl.duration());
    const shot = frameStation(st.at);
    tl.to(camera.position, { x: shot.pos.x, y: shot.pos.y, z: shot.pos.z, duration: 1.2, ease: 'power2.inOut' }, 'k' + k);
    tl.to(controls.target, { x: shot.target.x, y: shot.target.y, z: shot.target.z, duration: 1.2, ease: 'power2.inOut' }, 'k' + k);
    tl.call(() => { highlight(st.at); showInner(st.at); mini.show(false); resetShelves(); services.forEach((s) => lightService(s, false)); if (riser.at && riser.at !== st.at) clearRiser(); }, [], 'k' + k);
    const laneColor = st.lane === 'go' ? R.color : 0x8ba689;
    tl.call(() => packet.color(laneColor), [], 'k' + k);
    let travel = 0;
    if (prev) {
      const curve = route(prev, st);
      if (curve) {
        travel = Math.max(0.7, Math.min(2.2, curve.getLength() / 12));
        const o = { t: 0 };
        tl.fromTo(o, { t: 0 }, { t: 1, duration: travel, ease: 'sine.inOut', immediateRender: false, onUpdate: () => packet.place(curve.getPointAt(o.t)) }, 'k' + k);
      }
    } else {
      tl.call(() => packet.place(lanePoint(st.at, st.lane, PY)), [], 'k0');
    }
    tl.call(() => pop(st.at, laneColor), [], `k${k}+=${Math.max(travel, 1.2)}`);
    tl.add(innerWalk(st.at, innerPath(st), laneColor), `k${k}+=${Math.max(travel, 1.2) + 0.1}`);
    if (st.table) tl.call(() => tableOnShelf(st));
    const svc = st.helper && services.find((s) => s.def.match === st.helper);
    if (svc) tl.add(serviceTrip(svc, laneColor));
    if (st.at === 'data' && k === R.steps.findIndex((s) => s.at === 'data')) {
      const at = tl.duration();
      mapT = at;
      tl.call(() => {
        if (seeking) return;   // jumped over by a seek, not reached by playing
        tl.pause();
        $('#r-play').dataset.state = 'play';
        showRiser(R, st);
      });
      tl.to({}, { duration: 0.4 });
    }
    if (wantsRiser(st)) {
      tl.call(() => showRiser(R, st));
      const shot = riserShot(st, R);
      tl.to(camera.position, { x: shot.pos.x, y: shot.pos.y, z: shot.pos.z, duration: 1.4, ease: 'power2.inOut' }, '+=0.2');
      tl.to(controls.target, { x: shot.target.x, y: shot.target.y, z: shot.target.z, duration: 1.4, ease: 'power2.inOut' }, '<');
      tl.to({}, { duration: 3.4 });
    }
    if (st.out) tl.call(() => burst(slotOf(st.at).setY(2.6), R.color));
    tl.to({}, { duration: 2.6 });
    prev = { at: st.at, lane: st.lane };
  });
  times.push(tl.duration());
  req = { i, tl, times, step: -1, mapT };
  packet.show(true, 12);
  packet.place(lanePoint(R.steps[0].at, R.steps[0].lane, PY));
  $('#r-play').dataset.state = 'pause';
  renderReq(0, true);
}
function stopRequest() {
  if (!req) return;
  req.tl.kill();
  req = null;
  packet.show(false);
  mini.show(false);
  resetShelves();
  clearRiser(true);
  services.forEach((s) => lightService(s, false));
}
function syncReq() {
  if (!req) return;
  const t = req.tl.time();
  let s = 0;
  for (let k = 0; k < req.times.length - 1; k++) if (t >= req.times[k] - 0.001) s = k;
  if (s !== req.step) renderReq(s, true);
}
let dockedI = -1;
function syncDock(i, step) {
  const box = $('#r-layers');
  if (dockedI !== i || box.dataset.lang !== lang) {
    box.innerHTML = stackHtml(i, []);
    box.style.setProperty('--c', css(REQUESTS[i].color));
    box.dataset.lang = lang;
    dockedI = i;
    requestAnimationFrame(() => drawLinks(box));
  }
  const on = layersFor(step);
  box.querySelectorAll('.xl').forEach((el) => el.classList.toggle('now', on.includes(+el.dataset.k)));
  const first = box.querySelector('.xl.now');
  if (first) requestAnimationFrame(() => box.scrollTo({ top: first.offsetTop - 8, behavior: 'smooth' }));
}
function renderReq(s, anim) {
  req.step = s;
  const R = REQUESTS[req.i];
  const st = R.steps[s];
  const S = STATIONS.find((x) => x.id === st.at);
  const card = $('#rcard');
  card.style.setProperty('--c', css(R.color));
  $('#r-where').innerHTML = `<i style="--c:${css(S.color)}">${STATIONS.indexOf(S) + 1}</i>${T(S.name)}<small>${S.plaque}</small>`;
  $('#r-lane').className = 'lane ' + st.lane;
  $('#r-lane').textContent = T(st.lane === 'go' ? UI.laneGo : UI.laneBack);
  $('#r-out').textContent = T(UI.result);
  $('#r-out').hidden = !st.out;
  $('#r-count').textContent = `${s + 1} / ${R.steps.length}`;
  $('#r-text').textContent = st[lang];
  $('#r-kind').textContent = T(KIND[st.data.kind]);
  $('#r-code').textContent = st.data.code;
  $('#r-pay').className = 'payload ' + st.data.kind;
  const D = INNER[st.at];
  const names = innerPath(st).map((k) => D.items.find((x) => x.id === k)).filter(Boolean).map((x) => T(x.name));
  if (st.table) names.push(st.table.op + ' ' + st.table.name);
  const svc = st.helper && services.find((x) => x.def.match === st.helper);
  if (svc) names.push(T(svc.def.name));
  $('#r-chain').innerHTML = names.map((n) => `<span>${n}</span>`).join('<em>›</em>');
  $('#r-chain').hidden = !names.length;
  $('#r-bar').innerHTML = R.steps.map((x, k) => `<i class="${x.lane} ${k < s ? 'done' : k === s ? 'now' : ''}" data-k="${k}"></i>`).join('');
  $('#r-bar').querySelectorAll('i').forEach((el) => el.addEventListener('click', () => { req.tl.pause(); $('#r-play').dataset.state = 'play'; seeking = true; req.tl.seek('k' + el.dataset.k, false); seeking = false; renderReq(+el.dataset.k, true); }));
  if (anim) { const t = $('#r-body'); t.classList.remove('in'); void t.offsetWidth; t.classList.add('in'); }
  $('#r-layers-title').textContent = T(XUI.title);
  $('#r-layers-note').textContent = T(XUI.honest);
  syncDock(req.i, st);
  markSteps();
}
function burst(pos, color) {
  const n = 50, arr = new Float32Array(n * 3), vel = [];
  for (let i = 0; i < n; i++) { arr.set([pos.x, pos.y, pos.z], i * 3); vel.push(new THREE.Vector3().randomDirection().multiplyScalar(2 + Math.random() * 3)); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const mat = new THREE.PointsMaterial({ color: glow(color, 3), size: 0.24, transparent: true, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(geo, mat);
  world.add(pts);
  const o = { t: 0 };
  gsap.to(o, {
    t: 1, duration: 1.5, ease: 'power2.out',
    onUpdate: () => {
      for (let i = 0; i < n; i++) { arr[i * 3] = pos.x + vel[i].x * o.t; arr[i * 3 + 1] = pos.y + vel[i].y * o.t - o.t * o.t; arr[i * 3 + 2] = pos.z + vel[i].z * o.t; }
      geo.attributes.position.needsUpdate = true;
      mat.opacity = 1 - o.t;
    },
    onComplete: () => { world.remove(pts); geo.dispose(); mat.dispose(); },
  });
}

// ───────────────────────────────────────────── events
$('#brand').addEventListener('click', goHome);
$('#go-start').addEventListener('click', () => goStation(0));
$('#go-watch').addEventListener('click', () => playRequest(0));
$('#req-tab').addEventListener('click', () => playRequest(req ? req.i : 0));
$('#c-back').addEventListener('click', () => goStation(current - 1));
$('#c-next').addEventListener('click', () => (current === STATIONS.length - 1 ? playRequest(0) : goStation(current + 1)));
for (const t of ['over', 'in', 'det']) $('#tab-' + t).addEventListener('click', () => { tab = t; renderStation(false); });
$('#open-map').addEventListener('click', openMap);
$('#open-xray').addEventListener('click', () => openXray(4, []));
$('#r-xray').addEventListener('click', () => {
  if (!req) return;
  req.tl.pause();
  $('#r-play').dataset.state = 'play';
  openXray(req.i, layersFor(REQUESTS[req.i].steps[req.step]));
});
$('#x-close').addEventListener('click', closeXray);
$('#xray').addEventListener('click', (e) => { if (e.target.id === 'xray') closeXray(); });
window.addEventListener('resize', () => { if (!$('#xray').hidden) drawLinks($('#x-stack')); if (mode === 'request') drawLinks($('#r-layers')); });
$('#map-close').addEventListener('click', closeMap);
$('#map').addEventListener('click', (e) => { if (e.target.id === 'map') closeMap(); });
$('#map-q').addEventListener('input', renderMap);
$('#rb-go').addEventListener('click', continueFromMap);
$('#r-play').addEventListener('click', () => {
  if (!req) return;
  const b = $('#r-play');
  if (riser.isDb && b.dataset.state === 'play') return continueFromMap();
  if (b.dataset.state === 'replay') { req.tl.restart(); b.dataset.state = 'pause'; }
  else if (b.dataset.state === 'pause') { req.tl.pause(); b.dataset.state = 'play'; }
  else { req.tl.play(); b.dataset.state = 'pause'; }
});
$('#lang').addEventListener('click', () => {
  lang = lang === 'ar' ? 'en' : 'ar';
  try { localStorage.setItem('qurb-arch-lang', lang); } catch {}
  const running = req ? req.i : null;
  stopRequest();
  renderText();
  layout(true);
  setView(mode === 'request' ? 'station' : mode);
  if (mode === 'hero') fly(fitAll(), 1.3);
  else if (mode === 'station') fly(frameStation(STATIONS[current].id), 1.3);
  else if (running != null) gsap.delayedCall(1.3, () => playRequest(running));
});
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') { if (e.key === 'Escape') closeMap(); return; }
  if (e.key === 'Escape') { if (!$('#xray').hidden) return closeXray(); if (!$('#map').hidden) return closeMap(); return goHome(); }
  const rtl = lang === 'ar';
  const fwd = e.key === (rtl ? 'ArrowLeft' : 'ArrowRight') || e.key === 'ArrowDown';
  const back = e.key === (rtl ? 'ArrowRight' : 'ArrowLeft') || e.key === 'ArrowUp';
  if (mode === 'hero' && (fwd || e.key === 'Enter')) goStation(0);
  else if (mode === 'station') { if (fwd) $('#c-next').click(); if (back && current > 0) goStation(current - 1); }
});

const ray = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let downAt = null, hoverI = null;
function pickStation(ev) {
  mouse.set((ev.clientX / window.innerWidth) * 2 - 1, -(ev.clientY / window.innerHeight) * 2 + 1);
  ray.setFromCamera(mouse, camera);
  const hit = ray.intersectObjects(stations.map((s) => s.group), true)[0];
  if (!hit) return null;
  let o = hit.object;
  while (o && !stations.some((s) => s.group === o)) o = o.parent;
  return o ? stations.findIndex((s) => s.group === o) : null;
}
labels.domElement.addEventListener('pointermove', (ev) => {
  const i = pickStation(ev);
  if (i === hoverI) return;
  if (hoverI != null) stations[hoverI].el.classList.remove('hover');
  hoverI = i;
  if (i != null) stations[i].el.classList.add('hover');
  labels.domElement.style.cursor = i != null && mode !== 'request' ? 'pointer' : 'grab';
});
labels.domElement.addEventListener('pointerdown', (ev) => { downAt = [ev.clientX, ev.clientY]; });
labels.domElement.addEventListener('pointerup', (ev) => {
  if (!downAt || Math.hypot(ev.clientX - downAt[0], ev.clientY - downAt[1]) > 6) return;
  const i = pickStation(ev);
  if (i != null && mode !== 'request') goStation(i);
});

let wasPortrait = portrait();
window.addEventListener('resize', () => {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  composer.setPixelRatio(renderer.getPixelRatio());
  labels.setSize(w, h);
  lastView = '';
  if (portrait() !== wasPortrait) { wasPortrait = portrait(); layout(false); }
  setView(mode);
  if (riser.map) fly(mapShot(riser.map), 0.6);
  if (mode === 'hero') fly(fitAll(), 0.6);
  else if (mode === 'station') fly(frameStation(STATIONS[current].id), 0.6);
});

// ───────────────────────────────────────────── start
layout(false);
stations.forEach((s) => castShadows(s.group));
services.forEach((s) => castShadows(s.group));
renderText();
setMode('hero');
{
  const shot = fitAll();
  camera.position.copy(shot.pos).add(new THREE.Vector3(0, 18, 30));
  controls.target.copy(shot.target);
  fly(shot, 2.6);
  stations.forEach((s, i) => {
    s.obj.scale.setScalar(0.001);
    gsap.to(s.obj.scale, { x: 1, y: 1, z: 1, duration: 1.1, delay: 0.5 + i * 0.14, ease: 'back.out(1.7)' });
  });
  setTimeout(() => document.body.classList.add('ready'), 100);
}

// Keep animation time honest on slow machines, and step quality down if needed.
gsap.ticker.lagSmoothing(0);
const forceHigh = /quality=high/.test(location.search);
const frameTimes = [];
let lite = false;
function goLite() {
  lite = true;
  renderer.setPixelRatio(1);
  composer.setPixelRatio(1);
  renderer.shadowMap.enabled = false;
  key.castShadow = false;
  scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
  lastView = '';
}
const timer = new THREE.Timer();
timer.connect(document);
const tmpM = new THREE.Matrix4();
renderer.setAnimationLoop(() => {
  timer.update();
  const t = timer.getElapsed();
  if (!lite && !forceHigh && frameTimes.length < 120) {
    frameTimes.push(timer.getDelta());
    if (frameTimes.length === 120) {
      const sorted = frameTimes.slice(20).sort((a, b) => a - b);
      if (sorted[Math.floor(sorted.length / 2)] > 0.045) goLite();
    }
  }
  stations.forEach((s) => s.obj.userData.tick?.(t));
  for (const f of flows) {
    for (let k = 0; k < f.n; k++) {
      const u = ((k / f.n) + t * 0.012) % 1;
      tmpM.makeTranslation(f.curve.getPointAt(u));
      f.dots.setMatrixAt(k, tmpM);
    }
    f.dots.instanceMatrix.needsUpdate = true;
  }
  dust.rotation.y = Math.sin(t * 0.05) * 0.05;
  applyView();
  controls.update();
  composer.render();
  labels.render(scene, camera);
});
requestAnimationFrame(() => document.getElementById('loader')?.classList.add('gone'));


// ───────────────────────────────────────────── data layers
let xrayI = 0, xrayActive = [];
const fmtVal = (v) => {
  if (v === null || v === undefined) return '<span class="v-null">NULL</span>';
  if (v === true || v === false) return `<span class="v-bool">${v}</span>`;
  if (typeof v === 'number') return `<span class="v-num">${v}</span>`;
  return `<span class="v-str">${String(v).replace(/</g, '&lt;')}</span>`;
};
function rowCard(r) {
  const op = r.op ? `<em class="op ${r.op.split(' ')[0].toLowerCase()}">${r.op}</em>` : '';
  const id = (r.key.split('#')[1]) || '';
  const rows = r.cols.map(([c, v, fk]) => `<tr class="${(r.changed || []).includes(c) ? 'chg' : ''}"><td class="c">${c}</td><td class="v"${fk ? ` data-fk="${fk}"` : ''}>${fmtVal(v)}${fk ? `<i class="fkc">→ ${fk.replace('#', ' #')}</i>` : ''}</td></tr>`).join('');
  return `<article class="xrow ${r.main ? 'main' : 'linked'}" data-key="${r.key}"><header>${op}<code>${r.table}</code><span>#${id}</span></header><table>${rows}</table></article>`;
}
function stackHtml(i, active = []) {
  const R = REQUESTS[i];
  const X = XRAY[R.id];
  return LAYERS.map((Ly, k) => {
    const d = X.layers[Ly.k];
    if (!d) return '';
    return layerHtml(Ly, k, d, active);
  }).join('');
}
function renderXray(i, active = []) {
  xrayI = i; xrayActive = active;
  const R = REQUESTS[i];
  const X = XRAY[R.id];
  $('#x-list').innerHTML = REQUESTS.map((r, k) => `<button data-i="${k}" class="${k === i ? 'on' : ''}" style="--c:${css(r.color)}">${T(r.name)}</button>`).join('');
  $('#x-list').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => renderXray(+b.dataset.i, [])));
  $('#x-stack').style.setProperty('--c', css(R.color));
  $('#x-stack').innerHTML = stackHtml(i, active);
  requestAnimationFrame(() => {
    drawLinks($('#x-stack'));
    const first = $('#x-stack .xl.now');
    if (first) first.scrollIntoView({ block: 'center', behavior: 'smooth' });
  });
}
function layerHtml(Ly, k, d, active) {
    let body = '';
    if (Ly.k === 'screen' || Ly.k === 'after') {
      body = `<dl class="fields">${d.fields.map(([a, b]) => `<div><dt>${typeof a === 'string' ? a : T(a)}</dt><dd>${typeof b === 'string' ? b : T(b)}</dd></div>`).join('')}</dl>`;
    } else if (Ly.k === 'db') {
      const mains = d.rows.filter((r) => r.main), linked = d.rows.filter((r) => !r.main);
      body = `<div class="db${linked.length ? '' : ' solo'}"><div class="db-col"><h6>${T(XUI.written)}</h6>${mains.map(rowCard).join('')}</div>${linked.length ? `<div class="db-col linked"><h6>${T(XUI.linked)}</h6>${linked.map(rowCard).join('')}</div>` : ''}<svg class="links"></svg></div>${d.note ? `<p class="db-note">${T(d.note)}</p>` : ''}`;
    } else {
      body = `<pre dir="ltr">${d.code.replace(/</g, '&lt;')}</pre>`;
    }
    const where = d.where ? `<small>${typeof d.where === 'string' ? d.where : T(d.where)}</small>` : '';
    const arrow = Ly.arrow && k < LAYERS.length - 1 ? `<div class="x-arrow"><i></i><span>${T(Ly.arrow)}</span></div>` : '';
    return `<section class="xl ${active.includes(k) ? 'now' : ''} k-${Ly.k}" data-k="${k}"><header><i>${k + 1}</i><b>${T(Ly.name)}</b>${where}</header>${body}</section>${arrow}`;
}
// curved lines from each foreign-key value to the row it points to.
// Across the two columns: straight through the gap. Inside one column: a
// bracket along that column's outer edge, so no line crosses a table.
function drawLinks(scope = document.querySelector('#x-stack')) {
  const rtl = lang === 'ar';
  if (!scope) return;
  scope.querySelectorAll('.db').forEach((db) => {
    const stacked = !!db.closest('.docked') || getComputedStyle(db).gridTemplateColumns.split(' ').length < 2;
    const svg = db.querySelector('svg.links');
    const box = db.getBoundingClientRect();
    svg.setAttribute('width', box.width); svg.setAttribute('height', box.height);
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    const seen = new Set();
    let paths = '';
    db.querySelectorAll('td[data-fk]').forEach((td, n) => {
      const card = td.closest('.xrow');
      const target = db.querySelector(`.xrow[data-key="${td.dataset.fk}"]`);
      if (!target || target === card) return;
      const pair = card.dataset.key + '>' + target.dataset.key;
      if (seen.has(pair)) return;
      seen.add(pair);
      const a = td.getBoundingClientRect(), c = card.getBoundingClientRect();
      const t = target.getBoundingClientRect(), h = target.querySelector('header').getBoundingClientRect();
      const ay = a.top + a.height / 2 - box.top, by = h.top + h.height / 2 - box.top;
      const isMain = card.classList.contains('main');
      const sameCol = !(c.right < t.left - 1 || t.right < c.left - 1);
      let d, ax, bx;
      if (!sameCol) {
        ax = (rtl ? c.left : c.right) - box.left;
        bx = (rtl ? t.right : t.left) - box.left;
        const mid = (ax + bx) / 2;
        d = `M${ax},${ay} C${mid},${ay} ${mid},${by} ${bx},${by}`;
      } else {
        // the outer edge: main column sits at the start, linked at the end
        const outerIsRight = stacked ? rtl : (isMain ? rtl : !rtl);
        ax = (outerIsRight ? c.right : c.left) - box.left;
        bx = (outerIsRight ? t.right : t.left) - box.left;
        const off = (outerIsRight ? 1 : -1) * (18 + (n % 3) * 6);
        const ox = (outerIsRight ? Math.max(ax, bx) : Math.min(ax, bx)) + off;
        d = `M${ax},${ay} C${ox},${ay} ${ox},${by} ${bx},${by}`;
      }
      paths += `<path d="${d}"/><circle cx="${ax}" cy="${ay}" r="3.5"/><circle cx="${bx}" cy="${by}" r="3.5"/>`;
    });
    svg.innerHTML = paths;
  });
}
function openXray(i, active) {
  $('#xray').hidden = false;
  renderXray(i, active);
  requestAnimationFrame(() => $('#xray').classList.add('show'));
}
function closeXray() { $('#xray').classList.remove('show'); setTimeout(() => ($('#xray').hidden = true), 300); }

// ───────────────────────────────────────────── v7: the layer rises
// When a request reaches the data, its rows rise out of the database as
// readable slabs, linked by tubes; at the app and the result, a large phone
// screen rises. The camera looks down at them, then the scenario goes on.
const riser = { group: null, at: null, key: null };
let seeking = false;
const hasArabic = (s) => /[؀-ۿ]/.test(s);
const FONT_UI = "'Thmanyah Sans', 'Segoe UI', Tahoma, sans-serif";
const FONT_CODE = "Consolas, 'Cascadia Mono', 'Thmanyah Sans', ui-monospace, monospace";

function canvasCard(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function roundRect2(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function fitText(g, text, max) {
  let t = String(text);
  if (g.measureText(t).width <= max) return t;
  while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1);
  return t + '…';
}
function drawText(g, text, x, y, max, alignRight) {
  const s = fitText(g, text, max);
  const ar = hasArabic(s);
  g.direction = ar ? 'rtl' : 'ltr';
  g.textAlign = ar || alignRight ? 'right' : 'left';
  g.fillText(s, ar || alignRight ? x + max : x, y);
  g.direction = 'ltr'; g.textAlign = 'left';
}
function rowTexture(r, color) {
  const W = 760, headH = 66, rowH = 42;
  const H = headH + r.cols.length * rowH + 14;
  const [c, g] = canvasCard(W, H);
  const col = css(color);
  roundRect2(g, 3, 3, W - 6, H - 6, 22);
  g.fillStyle = '#130e0b'; g.fill();
  g.lineWidth = r.main ? 5 : 2.5; g.strokeStyle = r.main ? col : '#5a4636'; g.stroke();
  g.save(); roundRect2(g, 3, 3, W - 6, headH, 22); g.clip();
  g.fillStyle = r.main ? col + '33' : '#2a2019'; g.fillRect(0, 0, W, headH); g.restore();
  let x = 26;
  if (r.op) {
    g.font = `700 22px ${FONT_CODE}`;
    const op = r.op.split(' ')[0];
    const ow = g.measureText(r.op).width + 22;
    roundRect2(g, x, 16, ow, 34, 8);
    g.fillStyle = op === 'INSERT' ? '#8ba689' : op === 'UPDATE' ? '#d9a45b' : '#b9c7d8'; g.fill();
    g.fillStyle = '#15100c'; g.fillText(r.op, x + 11, 41);
    x += ow + 14;
  }
  g.font = `700 32px ${FONT_CODE}`; g.fillStyle = '#f8f7f2'; g.fillText(r.table, x, 45);
  g.font = `500 24px ${FONT_CODE}`; g.fillStyle = '#b3a690'; g.textAlign = 'right';
  g.fillText('#' + (r.key.split('#')[1] || ''), W - 26, 44); g.textAlign = 'left';
  r.cols.forEach(([name, v, fk], i) => {
    const y = headH + i * rowH;
    if ((r.changed || []).includes(name)) { g.fillStyle = 'rgba(217,164,91,.2)'; g.fillRect(8, y + 2, W - 16, rowH - 2); }
    if (i) { g.fillStyle = 'rgba(201,178,143,.1)'; g.fillRect(20, y, W - 40, 1); }
    g.font = `500 23px ${FONT_CODE}`; g.fillStyle = '#a89a83';
    g.fillText(fitText(g, name, 250), 26, y + 29);
    let val = v === null || v === undefined ? 'NULL' : String(v);
    g.font = `${hasArabic(val) ? 500 : 500} 24px ${hasArabic(val) ? FONT_UI : FONT_CODE}`;
    g.fillStyle = v === null ? '#7d7266' : typeof v === 'number' ? '#f0c98d' : typeof v === 'boolean' ? '#b9c7d8' : '#efe6d6';
    const vx = 300;
    let maxW = W - vx - 26;
    if (fk) {
      g.font = `700 19px ${FONT_CODE}`;
      const chip = '→ ' + fk.replace('#', ' #');
      const cw = g.measureText(chip).width + 18;
      roundRect2(g, W - 26 - cw, y + 8, cw, 28, 7); g.fillStyle = col + '44'; g.fill();
      g.fillStyle = '#f8f7f2'; g.fillText(chip, W - 26 - cw + 9, y + 28);
      maxW -= cw + 12;
      g.font = `500 24px ${FONT_CODE}`; g.fillStyle = '#f0c98d';
    }
    drawText(g, val, vx, y + 29, maxW, false);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return { tex, aspect: H / W, rowY: (i) => (headH + i * rowH + rowH / 2) / H };
}
function screenTexture(where, fields, color) {
  const W = 720, H = 1280;
  const [c, g] = canvasCard(W, H);
  g.fillStyle = '#f8f7f2'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#2b2017'; g.fillRect(0, 0, W, 210);
  if (logoImg.complete && logoImg.naturalWidth) { const h = 110, w = h * logoImg.naturalWidth / logoImg.naturalHeight; g.drawImage(logoImg, (W - w) / 2, 26, w, h); }
  g.font = `500 30px ${FONT_UI}`; g.fillStyle = '#e8dcc6'; g.textAlign = 'center';
  g.fillText(where, W / 2, 182); g.textAlign = 'left';
  // long values wrap onto a second line
  const wrap = (text, max) => {
    g.font = `700 40px ${FONT_UI}`;
    if (g.measureText(text).width <= max) return [text];
    const words = String(text).split(' ');
    let one = '';
    for (let i = 0; i < words.length; i++) {
      const next = one ? one + ' ' + words[i] : words[i];
      if (g.measureText(next).width > max && one) return [one, words.slice(i).join(' ')];
      one = next;
    }
    return [one];
  };
  let y = 250;
  fields.forEach(([label, value], i) => {
    const lines = wrap(value, W - 144);
    const hCard = 144 + (lines.length - 1) * 50;
    roundRect2(g, 40, y, W - 80, hCard, 26);
    g.fillStyle = i === 0 ? css(color) + '26' : '#efe6d6'; g.fill();
    g.lineWidth = 3; g.strokeStyle = i === 0 ? css(color) : '#d8c9ae'; g.stroke();
    g.font = `500 30px ${FONT_UI}`; g.fillStyle = '#7a6c58';
    drawText(g, label, 72, y + 52, W - 144, lang === 'ar');
    g.font = `700 40px ${FONT_UI}`; g.fillStyle = '#2b2017';
    lines.forEach((ln, j) => drawText(g, ln, 72, y + 108 + j * 50, W - 144, lang === 'ar'));
    y += hCard + 24;
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function clearRiser(now) {
  const g = riser.group;
  if (!g) return;
  const wasMap = riser.isDb;
  riser.group = null; riser.at = null; riser.key = null; riser.isDb = false; riser.map = null;
  document.body.classList.remove('rising');
  if (wasMap) leaveMap();
  const drop = () => { world.remove(g); g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); };
  if (now) return drop();
  gsap.to(g.position, { y: g.position.y - 2, duration: 0.5, ease: 'power2.in' });
  gsap.to(g.scale, { x: 0.6, y: 0.6, z: 0.6, duration: 0.5, ease: 'power2.in', onComplete: drop });
}

// ───────────────────────────────────────────── v8: the data map rises
// A full ER map of the rows this scenario touches: one raised card per row
// (table, classes, every column with PK / FK marks and values), relation lines
// on the board from each FK row to the parent's PK row, numbered and listed.
const U = 0.0105;                       // world units per layout unit
const ER = { HEAD: 54, CLS: 64, ROW: 36, PAD: 12, MAXH: 820, GAP: 26 };
const ERT = {
  linked: L('not read in this request', 'لم يُقرأ في هذا الطلب'),
  rel: L('Relations', 'العلاقات'),
  title: L('Database · what this request touches', 'قاعدة البيانات · ما يلمسه هذا الطلب'),
  pk: L('primary key', 'مفتاح أساسي'), fk: L('foreign key', 'مفتاح أجنبي'),
  changed: L('changed', 'تغيّر'),
  many: (c, p) => L(`each ${c} row points to one ${p} row`, `كل صف في ${c} يشير إلى صف واحد في ${p}`),
  one: (c, p) => L(`each ${p} row has at most one ${c} row`, `لكل صف في ${p} صف واحد على الأكثر في ${c}`),
  go: L('Continue', 'أكمل'),
  hint: L('Tap a table to zoom in · tap the board to see all', 'اضغط على جدول لتقرّب عليه · اضغط على اللوح لترى الكل'),
};
function L(en, ar) { return { en, ar }; }
const OPC = { INSERT: '#8ba689', UPDATE: '#d9a45b', SELECT: '#b9c7d8' };

function unitCanvas(wu, hu, res) {
  const [c, g] = canvasCard(Math.round(wu * res), Math.round(hu * res));
  g.scale(res, res);
  return [c, g];
}
function texOf(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
const cardH = (n) => (n.stub ? ER.HEAD + ER.ROW + 30 : ER.HEAD + ER.CLS + n.cols.length * ER.ROW + ER.PAD);
const measureCtx = document.createElement('canvas').getContext('2d');
const mw = (font, t) => { measureCtx.font = font; return measureCtx.measureText(t).width; };
const cardW = (n) => {
  if (n.stub) return Math.max(230, mw(`700 23px ${FONT_CODE}`, n.table) + 90);
  const K = CLASSES[n.table] || { orm: '—', api: '—', dart: '—' };
  const head = 14 + mw(`700 13px ${FONT_CODE}`, n.op || 'SELECT') + 24 + mw(`700 23px ${FONT_CODE}`, n.table) + 80;
  const cls = 2 * (Math.max(mw(`600 11px ${FONT_CODE}`, 'SQLAlchemy') + 6 + mw(`600 15.5px ${FONT_CODE}`, K.orm), mw(`600 11px ${FONT_CODE}`, 'Dart') + 6 + mw(`600 15.5px ${FONT_CODE}`, K.dart)) + 14);
  const api = mw(`600 11px ${FONT_CODE}`, 'Pydantic') + 6 + mw(`600 15.5px ${FONT_CODE}`, K.api) + 30;
  return Math.ceil(Math.min(520, Math.max(n.main ? 410 : 350, head, cls, api)));
};
const rowY = (n, i) => n.y + (n.stub ? ER.HEAD : ER.HEAD + ER.CLS) + i * ER.ROW + ER.ROW / 2;

function erLayout(R) {
  const rows = XRAY[R.id].layers.db.rows;
  const { nodes, edges } = erGraph(rows);
  // depth: parents 0, children deeper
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
  // physical columns, deepest (the written rows) first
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
    // wrap a tall level into side-by-side sub-columns
    let cur = [], hh = 0;
    const flush = () => { if (cur.length) cols.push(cur); cur = []; hh = 0; };
    list.forEach((n) => { if (cur.length && hh + n.h > ER.MAXH) flush(); cur.push(n); hh += n.h + ER.GAP; });
    flush();
    // vertical placement of the new columns (centred on 0)
    cols.slice(-Math.max(1, cols.length)).forEach((col) => {
      if (col.placed) return;
      const tot = col.reduce((a, n) => a + n.h, 0) + ER.GAP * (col.length - 1);
      let y = -tot / 2;
      col.forEach((n) => { n.y = y; y += n.h + ER.GAP; });
      col.placed = true;
    });
  }
  nodes.forEach((n) => (n.c = cols.findIndex((col) => col.includes(n))));
  // lanes in the gutters: gutter g sits after column g
  const lanes = cols.map(() => 0);
  const top = Math.min(...nodes.map((n) => n.y));
  let chan = 0;
  edges.forEach((e) => {
    const a = e.from.c, b = e.to.c;
    e.adj = b === a + 1;
    e.l1 = lanes[a]++;
    if (!e.adj) { e.l2 = lanes[b - 1]++; e.ch = chan++; }
  });
  const gw = lanes.map((k) => 58 + Math.max(0, k - 1) * 18);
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
    while (placed.some(([x, y]) => Math.hypot(x - bx, y - by) < 32) && tries++ < 12) { if (e.adj) by += 34; else bx += 34; }
    e.badge = [bx, by]; placed.push(e.badge);
  });
  const minY = Math.min(top - 34 - Math.max(0, chan) * 18, top);
  const maxY = Math.max(...nodes.map((n) => n.y + n.h));
  return { nodes, edges, cols, contentW, minY, maxY };
}

function drawCard(n, color, res) {
  const [c, g] = unitCanvas(n.w, n.h, res);
  const col = css(color);
  roundRect2(g, 2, 2, n.w - 4, n.h - 4, 14);
  g.fillStyle = n.stub ? '#100c09' : '#15100c'; g.fill();
  g.lineWidth = n.main ? 3.5 : 2;
  if (n.stub) g.setLineDash([7, 6]);
  g.strokeStyle = n.main ? col : n.stub ? '#4a3a2d' : '#6a5440'; g.stroke(); g.setLineDash([]);
  g.save(); roundRect2(g, 2, 2, n.w - 4, ER.HEAD, 14); g.clip();
  g.fillStyle = n.main ? col + '30' : n.stub ? '#17120e' : '#241b15'; g.fillRect(0, 0, n.w, ER.HEAD); g.restore();
  let x = 14;
  if (!n.stub) {
    const op = n.op || 'SELECT';
    g.font = `700 13px ${FONT_CODE}`;
    const ow = g.measureText(op).width + 14;
    roundRect2(g, x, 15, ow, 22, 6); g.fillStyle = OPC[op.split(' ')[0]] || '#b9c7d8'; g.fill();
    g.fillStyle = '#15100c'; g.fillText(op, x + 7, 31);
    x += ow + 10;
  }
  g.font = `700 23px ${FONT_CODE}`; g.fillStyle = n.stub ? '#a89a83' : '#f8f7f2';
  const idTxt = '#' + n.key.split('#')[1];
  g.fillText(fitText(g, n.table, n.w - x - 70), x, 35);
  g.font = `500 16px ${FONT_CODE}`; g.fillStyle = '#b3a690'; g.textAlign = 'right'; g.fillText(idTxt, n.w - 14, 32); g.textAlign = 'left';
  let y0 = ER.HEAD;
  if (!n.stub) {
    const K = CLASSES[n.table] || { orm: '—', api: '—', dart: '—' };
    const seg = (label, name, sx, sy, max) => {
      g.font = `600 11px ${FONT_CODE}`; g.fillStyle = '#857761'; g.fillText(label, sx, sy);
      const lw = g.measureText(label).width + 6;
      g.font = `600 15.5px ${FONT_CODE}`; g.fillStyle = name === '—' ? '#6d6153' : '#e9c88f';
      g.fillText(fitText(g, name, max - lw), sx + lw, sy);
    };
    const half = (n.w - 28) / 2;
    seg('SQLAlchemy', K.orm, 14, y0 + 24, half);
    seg('Dart', K.dart, 14 + half + 8, y0 + 24, half - 8);
    seg('Pydantic', K.api, 14, y0 + 50, n.w - 28);
    g.fillStyle = 'rgba(201,178,143,.18)'; g.fillRect(12, y0 + ER.CLS - 2, n.w - 24, 1);
    y0 += ER.CLS;
  }
  const pk = pkOf(n.table);
  n.cols.forEach(([name, v], i) => {
    const y = y0 + i * ER.ROW;
    const fe = n.fkEdges && n.fkEdges[i];
    if ((n.changed || []).includes(name)) { g.fillStyle = 'rgba(217,164,91,.22)'; g.fillRect(6, y + 2, n.w - 12, ER.ROW - 3); }
    if (i) { g.fillStyle = 'rgba(201,178,143,.08)'; g.fillRect(12, y, n.w - 24, 1); }
    // key badges
    let bx = 12;
    if (name === pk) {
      roundRect2(g, bx, y + 8, 32, 21, 5); g.fillStyle = '#e0b56a'; g.fill();
      g.font = `800 12px ${FONT_CODE}`; g.fillStyle = '#1a130d'; g.fillText('PK', bx + 7, y + 23);
      bx += 34;
    }
    if (fe) {
      const t = 'FK' + fe.n;
      g.font = `800 12px ${FONT_CODE}`;
      const tw = g.measureText(t).width + 12;
      roundRect2(g, bx, y + 8, tw, 21, 5); g.fillStyle = col + '55'; g.fill();
      g.lineWidth = 1.2; g.strokeStyle = col; g.stroke();
      g.fillStyle = '#fbf6ea'; g.fillText(t, bx + 6, y + 23);
    }
    const nx = n.both ? 112 : 84;
    g.font = `500 16px ${FONT_CODE}`; g.fillStyle = name === pk ? '#f0d29b' : '#b2a48d';
    const vx = nx + Math.round((n.w - nx) * 0.46);
    g.fillText(fitText(g, name, vx - nx - 8), nx, y + 24);
    const val = v === null || v === undefined ? 'NULL' : String(v);
    g.font = `${fe || name === pk ? 700 : 500} 16.5px ${hasArabic(val) ? FONT_UI : FONT_CODE}`;
    g.fillStyle = v === null ? '#7d7266' : fe || name === pk ? '#f0c98d' : typeof v === 'number' ? '#f0c98d' : typeof v === 'boolean' ? '#b9c7d8' : '#efe6d6';
    drawText(g, val, vx, y + 24, n.w - vx - 12, false);
  });
  if (n.stub) { g.font = `500 13px ${FONT_UI}`; g.fillStyle = '#857761'; drawText(g, T(ERT.linked), 14, n.h - 12, n.w - 28, false); }
  return texOf(c);
}

function drawBoard(R, lay, W, H, ox, oy, res, rtl) {
  const [c, g] = unitCanvas(W, H, res);
  const col = css(R.color);
  roundRect2(g, 3, 3, W - 6, H - 6, 26);
  const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#201812'); grd.addColorStop(1, '#16110d');
  g.fillStyle = grd; g.fill();
  g.lineWidth = 4; g.strokeStyle = '#7a5f3e'; g.stroke();
  // faint grid
  g.fillStyle = 'rgba(201,178,143,.05)';
  for (let gx = 40; gx < W; gx += 40) g.fillRect(gx, 130, 1, H - 160);
  // header
  const ar = lang === 'ar';
  const hx = (x, w = 0) => (ar ? W - x - w : x);
  g.font = `700 30px ${FONT_UI}`; g.fillStyle = '#f8f7f2';
  drawText(g, T(R.name) + ' · ' + T(ERT.title), 48, 56, W - 96 - 560, ar);
  g.font = `500 18px ${FONT_UI}`; g.fillStyle = '#c9bba2';
  drawText(g, T(XRAY[R.id].layers.db.note), 48, 92, W - 96, ar);
  // legend chips (opposite side of the title)
  const chips = [['PK', '#e0b56a', '#1a130d', T(ERT.pk)], ['FK', col + '55', '#fbf6ea', T(ERT.fk)], ['INSERT', OPC.INSERT, '#15100c', ''], ['UPDATE', OPC.UPDATE, '#15100c', ''], ['SELECT', OPC.SELECT, '#15100c', '']];
  let lx = 48;
  g.font = `800 13px ${FONT_CODE}`;
  const parts = chips.map(([t, bg, fg, lab]) => {
    g.font = `800 13px ${FONT_CODE}`; const tw = g.measureText(t).width + 14;
    g.font = `500 14px ${FONT_UI}`; const lw = lab ? g.measureText(lab).width + 8 : 0;
    return { t, bg, fg, lab, tw, lw, w: tw + lw + 14 };
  });
  const totalW = parts.reduce((a, p) => a + p.w, 0);
  lx = W - 48 - totalW;
  parts.forEach((p) => {
    const x0 = ar ? W - lx - p.w + 14 : lx;
    roundRect2(g, x0, 36, p.tw, 22, 6); g.fillStyle = p.bg; g.fill();
    g.font = `800 13px ${FONT_CODE}`; g.fillStyle = p.fg; g.fillText(p.t, x0 + 7, 52);
    if (p.lab) { g.font = `500 14px ${FONT_UI}`; g.fillStyle = '#b3a690'; g.fillText(p.lab, x0 + p.tw + 6, 52); }
    lx += p.w;
  });
  g.fillStyle = 'rgba(201,178,143,.2)'; g.fillRect(40, 118, W - 80, 1);
  // relation lines (mirrored for Arabic)
  const P = ([x, y]) => [rtl ? W - (ox + x) : ox + x, oy + y];
  g.lineJoin = 'round'; g.lineCap = 'round';
  lay.edges.forEach((e) => {
    const pts = e.pts.map(P);
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.lineWidth = 7; g.strokeStyle = 'rgba(10,7,5,.75)'; g.stroke();
    g.lineWidth = 3; g.strokeStyle = col; g.stroke();
    // ends: crow's foot (many) at the child, double bar (one) at the parent
    const [ax, ay] = pts[0], [bx] = pts[1];
    const d = Math.sign(bx - ax) || 1;
    g.lineWidth = 2.5;
    g.beginPath();
    if (e.one) { g.moveTo(ax + d * 12, ay - 9); g.lineTo(ax + d * 12, ay + 9); }
    else { g.moveTo(ax + d * 16, ay); g.lineTo(ax + d * 2, ay - 10); g.moveTo(ax + d * 16, ay); g.lineTo(ax + d * 2, ay + 10); g.moveTo(ax + d * 16, ay); g.lineTo(ax + d * 2, ay); }
    const [zx, zy] = pts[pts.length - 1], [yx] = pts[pts.length - 2];
    const d2 = Math.sign(yx - zx) || 1;
    g.moveTo(zx + d2 * 8, zy - 9); g.lineTo(zx + d2 * 8, zy + 9);
    g.moveTo(zx + d2 * 14, zy - 9); g.lineTo(zx + d2 * 14, zy + 9);
    g.stroke();
    g.beginPath(); g.arc(zx + d2 * 2, zy, 4.5, 0, Math.PI * 2); g.fillStyle = col; g.fill();
  });
  // numbered badges on the lines
  lay.edges.forEach((e) => {
    const [x, y] = P(e.badge);
    g.beginPath(); g.arc(x, y, 14, 0, Math.PI * 2); g.fillStyle = '#15100c'; g.fill();
    g.lineWidth = 2.5; g.strokeStyle = col; g.stroke();
    g.font = `800 14px ${FONT_CODE}`; g.fillStyle = '#fbf6ea'; g.textAlign = 'center'; g.fillText(String(e.n), x, y + 5); g.textAlign = 'left';
  });
  // the list of relations
  const ly = oy + lay.maxY + 46;
  g.fillStyle = 'rgba(201,178,143,.2)'; g.fillRect(40, ly - 24, W - 80, 1);
  g.font = `700 20px ${FONT_UI}`; g.fillStyle = '#f8f7f2';
  drawText(g, T(ERT.rel), 48, ly + 6, 300, ar);
  const ncol = Math.max(1, Math.min(3, Math.floor((W - 96) / 600)));
  const cw = (W - 96) / ncol;
  lay.edges.forEach((e, k) => {
    const cx = 48 + (k % ncol) * cw, cy = ly + 30 + Math.floor(k / ncol) * 58;
    const x0 = ar ? W - cx - cw : cx;
    const bxp = ar ? x0 + cw - 16 : x0 + 14;
    g.beginPath(); g.arc(bxp, cy + 12, 12, 0, Math.PI * 2); g.fillStyle = '#15100c'; g.fill(); g.lineWidth = 2; g.strokeStyle = col; g.stroke();
    g.font = `800 12px ${FONT_CODE}`; g.fillStyle = '#fbf6ea'; g.textAlign = 'center'; g.fillText(String(e.n), bxp, cy + 16); g.textAlign = 'left';
    const tx = ar ? x0 : x0 + 36, tw = cw - 48;
    g.font = `600 17px ${FONT_CODE}`; g.fillStyle = '#e9c88f';
    const card = e.one ? '1:1' : 'N:1';
    const s = `${e.from.table}.${e.col} → ${e.to.table}.${pkOf(e.to.table)}   ${card}`;
    g.direction = 'ltr'; g.textAlign = ar ? 'right' : 'left';
    g.fillText(fitText(g, s, tw), ar ? tx + tw : tx, cy + 17);
    g.textAlign = 'left';
    g.font = `500 16px ${FONT_UI}`; g.fillStyle = '#b3a690';
    drawText(g, T((e.one ? ERT.one : ERT.many)(e.from.table, e.to.table)), tx, cy + 40, tw, ar);
  });
  return texOf(c);
}

function buildErMap(R) {
  const lay = erLayout(R);
  lay.nodes.forEach((n) => { n.fkEdges = {}; });
  lay.edges.forEach((e) => (e.from.fkEdges[e.row] = e));
  lay.nodes.forEach((n) => (n.both = n.cols.some(([c], i) => c === pkOf(n.table) && n.fkEdges[i])));
  const rtl = lang === 'ar';
  const M = 48;
  const relRows = Math.ceil(lay.edges.length / Math.max(1, Math.min(3, Math.floor((Math.max(lay.contentW + 2 * M, 1200) - 96) / 600))));
  const W = Math.max(lay.contentW + 2 * M, 1200);
  const ox = (W - lay.contentW) / 2;
  const oy = 150 - lay.minY;
  const H = oy + lay.maxY + 46 + 30 + relRows * 58 + 30;
  const res = Math.min(2.4, 8192 / Math.max(W, H));
  const group = new THREE.Group();
  const board = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(W * U, H * U, 0.24, 3, 0.1), new THREE.MeshStandardMaterial({ color: 0x2a1f17, roughness: 0.55, metalness: 0.35 }));
  body.receiveShadow = true;
  const faceMat = new THREE.MeshBasicMaterial({ map: drawBoard(R, lay, W, H, ox, oy, res, rtl), color: 0xe4e0d8, toneMapped: false });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W * U, H * U), faceMat);
  face.position.z = 0.125;
  board.add(body, face);
  group.add(board);
  const cards = [];
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1b1410, roughness: 0.5, metalness: 0.25 });
  lay.nodes.forEach((n) => {
    const x = rtl ? W - (ox + n.x) - n.w : ox + n.x;
    const card = new THREE.Group();
    const b = new THREE.Mesh(new RoundedBoxGeometry(n.w * U, n.h * U, 0.09, 2, 0.04), bodyMat);
    b.castShadow = true;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(n.w * U, n.h * U), new THREE.MeshBasicMaterial({ map: drawCard(n, R.color, res), color: 0xe4e0d8, toneMapped: false, transparent: true }));
    f.position.z = 0.047;
    card.add(b, f);
    card.position.set((x + n.w / 2 - W / 2) * U, (H / 2 - (oy + n.y + n.h / 2)) * U, 0.2);
    card.userData.z = 0.2;
    card.userData.size = [n.w * U, n.h * U];
    group.add(card);
    cards.push(card);
  });
  group.rotation.x = -0.06;
  return { group, cards, w: W * U, h: H * U };
}

function buildPhoneRiser(R, kind) {
  const X = XRAY[R.id];
  const d = X.layers[kind];
  if (!d) return null;
  const where = typeof d.where === 'string' ? d.where : T(d.where);
  const fields = d.fields.map(([a, b]) => [typeof a === 'string' ? a : T(a), typeof b === 'string' ? b : T(b)]);
  const group = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(3.7, 6.5, 0.3, 4, 0.36), dark(0x1f1712));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.35, 6.0), new THREE.MeshBasicMaterial({ map: screenTexture(where, fields, R.color), color: 0xcfc8bb }));
  screen.position.z = 0.156;
  group.add(body, screen);
  group.rotation.x = -0.12;
  return { group, box: new THREE.Box3().setFromObject(group) };
}

function showRiser(R, st) {
  const key = R.id + ':' + st.at + ':' + st.lane + ':' + lang;
  if (riser.key === key) return;
  clearRiser(true);
  const isDb = st.at === 'data';
  if (isDb) return showMap(R, st, key);
  const built = buildPhoneRiser(R, st.at === 'output' ? 'after' : 'screen');
  if (!built) return;
  const base = slotOf(st.at);
  const g = built.group;
  const lift = isDb ? 5.2 : 5.6;
  g.position.set(base.x, isDb ? 2.6 : 2.4, base.z + (isDb ? 0.6 : 1.2));
  world.add(g);
  castShadows(g);
  g.scale.setScalar(0.35);
  gsap.to(g.position, { y: lift, duration: 1.1, ease: 'power3.out' });
  gsap.to(g.scale, { x: 1, y: 1, z: 1, duration: 1.1, ease: 'back.out(1.3)' });
  riser.group = g; riser.at = st.at; riser.key = key; riser.box = built.box; riser.isDb = isDb;
  document.body.classList.add('rising');
}
// camera that reads the risen layer: from above for the data, face-on for the phone
function riserShot(st, R) {
  const isDb = st.at === 'data';
  const base = slotOf(st.at);
  const vf = THREE.MathUtils.degToRad(camera.fov);
  const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
  const free = portrait() ? 0.94 : 0.46;
  const target = new THREE.Vector3(base.x, 5.6, base.z + 1.2);
  const dist = Math.max(4.2 / Math.tan(vf / 2), 2.6 / Math.tan((hf * free) / 2));
  const dir = new THREE.Vector3(0, 0.18, 1).normalize();
  return { pos: target.clone().add(dir.multiplyScalar(dist)), target };
}
function wantsRiser(st) {
  return (st.at === 'app' && st.lane === 'go') || (st.at === 'output' && st.out);
}

// the map: rises over the data station, the side card steps aside, the
// scenario waits until «Continue»
function mapShot(m) {
  const vf = THREE.MathUtils.degToRad(camera.fov);
  const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
  const fw = portrait() ? 0.98 : 0.96, fh = portrait() ? 0.7 : 0.76;
  const dist = Math.max((m.w / 2) / Math.tan((hf * fw) / 2), (m.h / 2) / Math.tan((vf * fh) / 2)) + 0.3;
  // the board sits a little high: the continue bar lives under it
  const target = m.center.clone().add(new THREE.Vector3(0, -m.h * 0.045, 0));
  const n = new THREE.Vector3(0, Math.sin(0.06), Math.cos(0.06));
  return { pos: target.clone().add(n.multiplyScalar(dist)), target };
}
function showMap(R, st, key) {
  const m = buildErMap(R);
  const base = slotOf('data');
  const g = m.group;
  const y = 3.6 + m.h / 2;
  g.position.set(base.x, 2.4, base.z + 3.2);
  m.center = new THREE.Vector3(base.x, y, base.z + 3.2);
  world.add(g);
  castShadows(g);
  g.scale.setScalar(0.12);
  gsap.to(g.position, { y, duration: 1.2, ease: 'power3.out' });
  gsap.to(g.scale, { x: 1, y: 1, z: 1, duration: 1.2, ease: 'power3.out' });
  m.cards.forEach((c, i) => {
    c.scale.setScalar(0.001);
    gsap.fromTo(c.position, { z: 1.6 }, { z: c.userData.z, duration: 0.7, delay: 0.9 + i * 0.11, ease: 'back.out(1.4)' });
    gsap.to(c.scale, { x: 1, y: 1, z: 1, duration: 0.6, delay: 0.9 + i * 0.11, ease: 'power2.out' });
  });
  riser.group = g; riser.at = 'data'; riser.key = key; riser.isDb = true; riser.map = m;
  document.body.classList.add('rising', 'mapping');
  gsap.to(view, { x: 0, y: 0, duration: 1.1, ease: 'power3.inOut', overwrite: true });
  fly(mapShot(m), 1.6);
  // on a phone the whole map is too small to read: start on the written row
  if (portrait()) gsap.delayedCall(2.6, () => { if (riser.map === m) zoomCard(m.cards[0], 1.2); });
  $('#rb-title').textContent = T(R.name) + ' · ' + T(st);
  $('#rb-hint').textContent = T(ERT.hint);
  $('#rb-go').textContent = T(ERT.go) + (lang === 'ar' ? ' ←' : ' →');
  $('#rise-bar').hidden = false;
}
const mapRay = new THREE.Raycaster();
let mapDown = null;
labels.domElement.addEventListener('pointerdown', (e) => (mapDown = [e.clientX, e.clientY]));
labels.domElement.addEventListener('pointerup', (e) => {
  const m = riser.map;
  if (!m || !mapDown || Math.hypot(e.clientX - mapDown[0], e.clientY - mapDown[1]) > 6) return;
  const r = renderer.domElement.getBoundingClientRect();
  mapRay.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
  const hit = mapRay.intersectObjects(m.cards, true)[0];
  if (!hit) {
    if (mapRay.intersectObject(m.group, true).length) fly(mapShot(m), 1.1);
    return;
  }
  let card = hit.object;
  while (card.parent && !m.cards.includes(card)) card = card.parent;
  zoomCard(card);
});
function zoomCard(card, duration = 1.1) {
  const p = card.getWorldPosition(new THREE.Vector3());
  const [cw, ch] = card.userData.size;
  const vf = THREE.MathUtils.degToRad(camera.fov);
  const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
  // room for the card plus a margin of its lines on both sides
  const dist = Math.max((cw * (portrait() ? 1.12 : 1.9)) / 2 / Math.tan(hf / 2), (ch * 1.25) / 2 / Math.tan(vf / 2)) + 0.2;
  const n = new THREE.Vector3(0, Math.sin(0.06), Math.cos(0.06));
  fly({ pos: p.clone().add(n.multiplyScalar(dist)), target: p }, duration);
}
function leaveMap() {
  document.body.classList.remove('mapping');
  $('#rise-bar').hidden = true;
  if (mode === 'request') setView('request');
}
function continueFromMap() {
  if (!req) return;
  leaveMap();
  clearRiser();
  fly(frameStation('data'), 1.2);
  req.tl.play();
  $('#r-play').dataset.state = 'pause';
}
// test hook (only with ?debug): lets automated checks pause at an exact moment
if (/debug/.test(location.search)) window.__qurb = { req: () => req, cam: () => [camera.position.toArray().map((v) => +v.toFixed(2)), controls.target.toArray().map((v) => +v.toFixed(2))], shot: (i, k) => { const R = REQUESTS[i]; const s = riserShot(R.steps[k], R); return [s.pos.toArray().map((v) => +v.toFixed(2)), s.target.toArray().map((v) => +v.toFixed(2))]; }, kids: () => req.tl.getChildren(false, true, false).map((c) => [+c.startTime().toFixed(2), +c.duration().toFixed(2), c.targets ? (c.targets()[0] === camera.position ? 'CAM' : c.targets()[0] === controls.target ? 'TGT' : '') : '']).filter((x) => x[2]) };
