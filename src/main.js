import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import gsap from 'gsap';
import { STATIONS, REQUESTS, UI, ORDER, LANE_GO, LANE_BACK, TABLE_GROUPS, KIND } from './data.js';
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
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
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

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.55, 0.5, 0.72);
composer.addPass(bloom);
composer.addPass(new OutputPass());

scene.add(new THREE.HemisphereLight(0xfff4e2, 0x2a1d14, 1.3));
const key = new THREE.DirectionalLight(0xfff0dc, 1.8);
key.position.set(10, 24, 20);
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
  const floor = new THREE.Mesh(new THREE.CircleGeometry(90, 96),
    new THREE.MeshBasicMaterial({ map: starPattern(0x6b4f3a, 22), transparent: true, opacity: 0.16, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.2;
  world.add(floor);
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
const dark = (c = 0x2b2017) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.4, metalness: 0.2, clearcoat: 0.6 });
const cream = (c = 0xece1cd) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.42, metalness: 0.03 });
const neon = (c, k = 2.6) => new THREE.MeshBasicMaterial({ color: glow(c, k), toneMapped: false });

const BUILD = {
  people() {
    const g = new THREE.Group();
    const tones = [0x8ba689, 0xc9b28f, 0xd9a45b, 0xa1544a, 0x8a6a52, 0xa7a097];
    const figs = [];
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
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.6, 40), neon(c, 2));
      halo.rotation.x = -Math.PI / 2; halo.position.y = 0.02;
      f.add(body, head, halo);
      g.add(f);
      figs.push(f);
    });
    const tap = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.9, 0.08, 2, 0.05), dark());
    tap.position.set(0, 1.4, 0.6);
    const tapGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.8), neon(0x8ba689, 1.6));
    tapGlow.position.set(0, 1.4, 0.645);
    g.add(tap, tapGlow);
    g.userData.tick = (t) => {
      figs.forEach((f, i) => { f.position.y = Math.max(0, Math.sin(t * 1.6 + i) * 0.06); });
      tap.rotation.y = tapGlow.rotation.y = Math.sin(t * 0.8) * 0.3;
    };
    return g;
  },

  phone() {
    const g = new THREE.Group();
    const p = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(2.1, 4.1, 0.26, 4, 0.24), dark(0x1f1712));
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 3.72), new THREE.MeshBasicMaterial({ map: phoneScreen(), color: 0xcfc6b8 }));
    screen.position.z = 0.135;
    const frame = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(
      [[-1.05, -2.05], [1.05, -2.05], [1.05, 2.05], [-1.05, 2.05]].map(([x, y]) => new THREE.Vector3(x, y, 0.14))),
    new THREE.LineBasicMaterial({ color: glow(0x8ba689, 2.4), toneMapped: false }));
    p.add(body, screen, frame);
    p.position.y = 2.5;
    p.rotation.x = -0.12;
    g.add(p);
    g.userData.tick = (t) => { p.position.y = 2.5 + Math.sin(t * 1.2) * 0.12; p.rotation.y = Math.sin(t * 0.5) * 0.22; };
    return g;
  },

  globe() {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(1.45, 48, 32),
      new THREE.MeshPhysicalMaterial({ color: 0x2b2017, roughness: 0.3, metalness: 0.3, transparent: true, opacity: 0.85, clearcoat: 1 }));
    const wire = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.52, 2)),
      new THREE.LineBasicMaterial({ color: glow(0xd9a45b, 1.6), transparent: true, opacity: 0.75, toneMapped: false }));
    const tilt = Math.PI / 2.3;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.035, 8, 96), neon(0xd9a45b, 2.6));
    ring.rotation.x = tilt;
    const sat = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), neon(0xf8f1e1, 3));
    const lock = new THREE.Group();
    const lb = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.5, 0.22, 2, 0.06), cream(0xd9a45b));
    const lsh = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 24, Math.PI), cream(0xe8d9bd));
    lsh.position.y = 0.25;
    lock.add(lb, lsh);
    const ball = new THREE.Group();
    ball.add(core, wire);
    ball.position.y = 2.3;
    ring.position.y = 2.3;
    g.add(ball, ring, sat, lock);
    g.userData.tick = (t) => {
      ball.rotation.y = t * 0.35;
      const a = t * 1.3;
      const v = new THREE.Vector3(Math.cos(a) * 2.15, Math.sin(a) * 2.15, 0).applyAxisAngle(new THREE.Vector3(1, 0, 0), tilt);
      sat.position.set(v.x, 2.3 + v.y, v.z);
      lock.position.set(0, 4.15 + Math.sin(t * 1.5) * 0.08, 0.4);
      lock.rotation.y = Math.sin(t * 0.7) * 0.4;
    };
    return g;
  },

  server() {
    const g = new THREE.Group();
    const leds = [];
    for (let i = 0; i < 3; i++) {
      const u = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.82, 1.7, 3, 0.1), dark(0x2a1f17));
      u.position.y = 0.55 + i * 0.92;
      g.add(u);
      for (let k = 0; k < 5; k++) {
        const slit = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.05), new THREE.MeshBasicMaterial({ color: 0x5a4636 }));
        slit.position.set(-0.45, u.position.y - 0.2 + k * 0.1, 0.851);
        g.add(slit);
      }
      [0x8ba689, 0xd9a45b, 0x8ba689].forEach((c, k) => {
        const led = new THREE.Mesh(new THREE.CircleGeometry(0.075, 16), neon(c, 3));
        led.position.set(0.55 + k * 0.28, u.position.y, 0.852);
        g.add(led);
        leds.push(led);
      });
    }
    const s = new THREE.Shape();
    s.moveTo(0, 0.95); s.quadraticCurveTo(0.45, 0.8, 0.75, 0.82); s.quadraticCurveTo(0.8, -0.3, 0, -0.95);
    s.quadraticCurveTo(-0.8, -0.3, -0.75, 0.82); s.quadraticCurveTo(-0.45, 0.8, 0, 0.95);
    const shield = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }), cream(0xc9b28f));
    const check = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.32, 0.02, 0.24), new THREE.Vector3(-0.08, -0.24, 0.24), new THREE.Vector3(0.36, 0.3, 0.24)]),
      new THREE.LineBasicMaterial({ color: glow(0x8ba689, 3), toneMapped: false }));
    const sh = new THREE.Group();
    sh.add(shield, check);
    sh.position.set(1.7, 1.9, 1.3);
    sh.scale.setScalar(0.9);
    g.add(sh);
    g.userData.tick = (t) => {
      leds.forEach((l, i) => { l.visible = Math.sin(t * (3 + i * 0.7) + i * 2) > -0.6; });
      sh.position.y = 1.9 + Math.sin(t * 1.4) * 0.1;
      sh.rotation.y = -0.35 + Math.sin(t * 0.8) * 0.15;
    };
    return g;
  },

  database() {
    const g = new THREE.Group();
    const disk = new THREE.CylinderGeometry(1.25, 1.25, 0.5, 48);
    const band = new THREE.TorusGeometry(1.25, 0.035, 8, 64);
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Mesh(disk, cream(0xe2d3b8));
      c.position.y = 0.3 + i * 0.62;
      const b = new THREE.Mesh(band, neon(0xd9a45b, 2.2));
      b.rotation.x = Math.PI / 2;
      b.position.y = 0.58 + i * 0.62;
      g.add(c, b);
    }
    const pin = new THREE.Group();
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), new THREE.MeshStandardMaterial({ color: 0x8ba689, emissive: 0x8ba689, emissiveIntensity: 0.5, roughness: 0.3 }));
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 24), head.material);
    tip.rotation.x = Math.PI; tip.position.y = -0.42;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), cream(0xf8f7f2));
    dot.position.z = 0.33;
    pin.add(head, tip, dot);
    pin.position.y = 3.2;
    g.add(pin);
    g.userData.tick = (t) => { pin.position.y = 3.2 + Math.abs(Math.sin(t * 2)) * 0.25; pin.rotation.y = t * 0.8; };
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
    book.position.set(0, 1.55, 0.15);
    book.rotation.x = -0.55;
    g.add(book);
    const bell = new THREE.Group();
    const prof = [[0, 0.62], [0.12, 0.6], [0.2, 0.5], [0.26, 0.25], [0.32, 0.05], [0.42, -0.05], [0.42, -0.1], [0, -0.1]].map(([x, y]) => new THREE.Vector2(x, y));
    const shell = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), new THREE.MeshStandardMaterial({ color: 0xd9a45b, emissive: 0xd9a45b, emissiveIntensity: 0.35, metalness: 0.5, roughness: 0.3, side: THREE.DoubleSide }));
    const clap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), neon(0xd9a45b, 3));
    clap.position.y = -0.16;
    const badge = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), neon(0xa1544a, 3));
    badge.position.set(0.3, 0.5, 0.1);
    bell.add(shell, clap, badge);
    bell.position.set(1.65, 3.1, 0.3);
    g.add(bell);
    g.userData.tick = (t) => { bell.rotation.z = Math.sin(t * 6) * 0.25 * Math.max(0, Math.sin(t * 0.9)); bell.position.y = 3.1 + Math.sin(t) * 0.08; };
    return g;
  },
};

// ───────────────────────────────────────────── stations
const byId = {};
const stations = STATIONS.map((S, i) => {
  const group = new THREE.Group();
  world.add(group);

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.35, 0.55, 72), dark(0x241b14));
  ped.position.y = -0.28;
  const top = new THREE.Mesh(new THREE.CircleGeometry(2.95, 72),
    new THREE.MeshBasicMaterial({ map: starPattern(S.color, 2.2), transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }));
  top.rotation.x = -Math.PI / 2; top.position.y = 0.005;
  const rimPts = [];
  for (let k = 0; k <= 96; k++) { const a = k / 96 * Math.PI * 2; rimPts.push(new THREE.Vector3(Math.cos(a) * 3.12, 0.01, Math.sin(a) * 3.12)); }
  const rimLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(rimPts), new THREE.LineBasicMaterial({ color: glow(S.color, 2), toneMapped: false }));
  const focusRing = new THREE.Mesh(new THREE.RingGeometry(3.35, 3.5, 96), new THREE.MeshBasicMaterial({ color: glow(S.color, 2.6), transparent: true, opacity: 0, toneMapped: false, side: THREE.DoubleSide, depthWrite: false }));
  focusRing.rotation.x = -Math.PI / 2; focusRing.position.y = 0.02;
  const light = new THREE.PointLight(S.color, 0, 12, 1.6);
  light.position.set(0, 4.5, 2);
  group.add(ped, top, rimLine, focusRing, light);

  const obj = BUILD[S.obj]();
  group.add(obj);

  // the only label: number + name + where it lives
  const el = document.createElement('div');
  el.className = 'st-label';
  el.style.setProperty('--c', css(S.color));
  const label = new CSS2DObject(el);
  label.position.set(0, -0.75, 3.45);
  group.add(label);
  el.addEventListener('click', () => { if (mode !== 'request') goStation(i); });

  const helpers = (S.helpers || []).map((h, k) => {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), neon(S.color, 2.6));
    orb.visible = false;
    const he = document.createElement('div');
    he.className = 'helper';
    const hl = new CSS2DObject(he);
    hl.position.y = 0.55;
    orb.add(hl);
    group.add(orb);
    return { orb, el: he, def: h, phase: (k / S.helpers.length) * Math.PI * 2 };
  });

  const st = { def: S, i, group, obj, el, label, helpers, focusRing, light };
  byId[S.id] = st;
  return st;
});

// the table badge floats above the database while a scenario reads or writes it
const badgeEl = document.createElement('div');
badgeEl.className = 'tbadge';
const badge = new CSS2DObject(badgeEl);
badge.position.set(0, 5.3, 0);
byId.data.group.add(badge);

// ───────────────────────────────────────────── layout + lanes
const SPACING = 9.2;
function slotOf(id) {
  const k = ORDER.indexOf(id);
  const sign = lang === 'ar' ? -1 : 1;
  if (portrait()) return new THREE.Vector3(0, 0, -k * 8.6);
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

function layout(animate) {
  const apply = () => {
    stations.forEach((s) => s.group.position.copy(slotOf(s.def.id)));
    buildLanes();
  };
  if (!animate) return apply();
  laneGroup.visible = false;
  stations.forEach((s) => { const p = slotOf(s.def.id); gsap.to(s.group.position, { x: p.x, y: p.y, z: p.z, duration: 1.2, ease: 'power3.inOut' }); });
  gsap.delayedCall(1.22, () => { apply(); laneGroup.visible = true; });
}
function buildLanes() {
  laneGroup.clear();
  flows = [];
  for (const lane of ['go', 'back']) {
    const curve = laneCurve(lane, 0.12);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 400, 0.075, 8, false),
      new THREE.MeshBasicMaterial({ color: glow(LANE_COLOR[lane], 1.25), transparent: true, opacity: 0.7, toneMapped: false }));
    laneGroup.add(tube);
    const n = lane === 'go' ? 44 : 50;
    const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: glow(LANE_COLOR[lane], 2.8), toneMapped: false }), n);
    laneGroup.add(dots);
    flows.push({ curve, dots, n });
  }
  // lane names sit next to the middle station, outside the pedestals
  const mid = 'edge';
  const off = (lane) => laneOffset(lane).normalize().multiplyScalar(portrait() ? 1.6 : 1.5);
  laneTags.go.o.position.copy(lanePoint(mid, 'go', 0.3).add(off('go')).add(portrait() ? new THREE.Vector3(0, 0, -4.3) : new THREE.Vector3(4.6 * (lang === 'ar' ? 1 : -1), 0, 0)));
  laneTags.back.o.position.copy(lanePoint(mid, 'back', 0.3).add(off('back')).add(portrait() ? new THREE.Vector3(0, 0, -4.3) : new THREE.Vector3(4.6 * (lang === 'ar' ? 1 : -1), 0, 0)));
  const rtl = lang === 'ar';
  const arrows = portrait() ? { go: '↑', back: '↓' } : { go: rtl ? '←' : '→', back: rtl ? '→' : '←' };
  for (const lane of ['go', 'back']) {
    laneTags[lane].el.innerHTML = `<i>${arrows[lane]}</i><b>${T(lane === 'go' ? UI.laneGo : UI.laneBack)}</b>`;
  }
}

// ───────────────────────────────────────────── packet
const sparkGeo = new THREE.SphereGeometry(1, 16, 12);
const packet = {
  head: new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })),
  trail: [],
  hist: [],
  light: new THREE.PointLight(0xffffff, 0, 10, 1.5),
  at: null,
};
packet.head.scale.setScalar(0.34);
world.add(packet.head, packet.light);
for (let i = 0; i < 16; i++) {
  const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: (1 - i / 16) * 0.5, toneMapped: false, depthWrite: false }));
  m.scale.setScalar(0.3 * (1 - i / 16));
  world.add(m);
  packet.trail.push(m);
}
function packetColor(c) {
  packet.head.material.color.copy(glow(c, 3.2));
  packet.trail.forEach((m) => m.material.color.copy(glow(c, 2.6)));
  packet.light.color.set(c);
}
function packetShow(v) {
  packet.head.visible = v;
  packet.trail.forEach((m) => (m.visible = v));
  packet.hist.length = 0;
  gsap.to(packet.light, { intensity: v ? 14 : 0, duration: 0.5 });
}
function packetPlace(p) {
  packet.head.position.copy(p);
  packet.light.position.copy(p);
  packet.hist.unshift(p.clone());
  if (packet.hist.length > 34) packet.hist.length = 34;
  packet.trail.forEach((m, i) => { const h = packet.hist[Math.min(packet.hist.length - 1, i * 2 + 1)]; if (h) m.position.copy(h); });
}
packetShow(false);

// The packet only ever moves along the lanes, never across the scene.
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
    if (cur.lane === 'go') {            // request reaches the data, turns, answer starts
      along('go', cur.at, 'data');
      path.add(uTurn(PY));
      cur = { at: 'data', lane: 'back' };
    } else if (LANE_GO.includes(cur.at)) {   // a new request from the same place
      path.add(arc(lanePoint(cur.at, 'back', PY), lanePoint(cur.at, 'go', PY), 1.2));
      cur.lane = 'go';
    } else {                             // from the result back to the people
      path.add(arc(lanePoint(cur.at, 'back', PY), lanePoint('people', 'go', PY), 1.6));
      cur = { at: 'people', lane: 'go' };
    }
  }
  along(to.lane, cur.at, to.at);
  return path.curves.length ? path : null;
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
  if (portrait()) return m === 'hero' ? { x: 0, y: -0.12 } : { x: 0, y: 0.2 };
  if (m === 'hero') return { x: 0, y: -0.12 };
  const side = lang === 'ar' ? -1 : 1;   // the card sits on the inline-end side
  return { x: side * 0.17, y: 0.04 };
}
function setView(m) { const s = shiftFor(m); gsap.to(view, { x: s.x, y: s.y, duration: 1.3, ease: 'power3.inOut', overwrite: true }); }

function fitAll(hero = mode === 'hero') {
  const box = new THREE.Box3();
  ORDER.forEach((id) => box.expandByPoint(slotOf(id)));
  box.min.add(new THREE.Vector3(-3.8, -1, -3.8));
  box.max.add(new THREE.Vector3(3.8, 5, 3.8));
  if (!portrait()) { const o = slotOf('data').sub(slotOf('server')).normalize().multiplyScalar(4.4); box.expandByPoint(slotOf('data').add(o)); }
  const c = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const vf = THREE.MathUtils.degToRad(camera.fov);
  const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
  if (portrait()) {
    const dir = new THREE.Vector3(0, 0.93, 0.38).normalize();
    const d = Math.max((size.x / 2 + 1.2) / Math.tan(hf / 2), (size.z * 0.52) / Math.tan(vf / 2)) * (hero ? 1.25 : 1.12);
    return { pos: c.clone().add(dir.multiplyScalar(d)), target: c };
  }
  const dir = new THREE.Vector3(0, 0.55, 1).normalize();
  const d = Math.max((size.x / 2) / Math.tan(hf / 2), (size.y / 2 + 2.5) / Math.tan(vf / 2)) * 1.08;
  return { pos: c.clone().add(dir.multiplyScalar(d)), target: c };
}
function frameStation(id, wide) {
  const p = slotOf(id);
  const target = new THREE.Vector3(p.x, wide ? 2.4 : 1.9, p.z);
  const dist = (portrait() ? 25 : 15.5) * (wide ? 1.22 : 1);
  const dir = portrait() ? new THREE.Vector3(0, 0.62, 0.8).normalize() : new THREE.Vector3(0, 0.42, 1).normalize();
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
    gsap.to(s.light, { intensity: on ? 12 : 0, duration: 0.8 });
    s.helpers.forEach((h) => { h.orb.visible = on; h.el.classList.toggle('show', on); h.el.classList.remove('hot'); });
  });
}
function pop(id, color) {
  const s = byId[id];
  gsap.fromTo(s.obj.scale, { x: 1.1, y: 1.1, z: 1.1 }, { x: 1, y: 1, z: 1, duration: 0.7, ease: 'back.out(3)' });
  if (color) s.focusRing.material.color.copy(glow(color, 3));
  gsap.fromTo(s.focusRing.scale, { x: 0.9, y: 0.9, z: 0.9 }, { x: 1.12, y: 1.12, z: 1.12, duration: 0.8, yoyo: true, repeat: 1, ease: 'sine.inOut' });
}
function showBadge(t, color) {
  if (!t) { badgeEl.classList.remove('show'); return; }
  badgeEl.style.setProperty('--c', css(color));
  badgeEl.innerHTML = `<div class="tb-head"><em class="op ${t.op.toLowerCase()}">${t.op}</em><b>${t.name}</b></div><div class="tb-cols">${t.cols.map((c) => `<span>${c}</span>`).join('')}</div>`;
  badgeEl.classList.remove('show'); void badgeEl.offsetWidth; badgeEl.classList.add('show');
}
function lightHelper(stationId, name) {
  const s = byId[stationId];
  const h = s && s.helpers.find((x) => x.def.en === name);
  if (!h) return;
  h.el.classList.add('hot');
  gsap.fromTo(h.orb.scale, { x: 2.2, y: 2.2, z: 2.2 }, { x: 1, y: 1, z: 1, duration: 1, ease: 'elastic.out(1, 0.5)' });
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
  $('#tab-det').textContent = T(UI.details);
  $('#open-map span').textContent = T(UI.openTables);
  $('#c-back span').textContent = T(UI.back);
  $('#map-title').textContent = T(UI.dataMap);
  $('#map-sub').textContent = T(UI.dataMapSub);
  $('#map-legend').textContent = T(UI.legend);
  $('#map-q').placeholder = T(UI.search);
  $('#map-close').setAttribute('aria-label', T(UI.close));
  stations.forEach((s, i) => {
    s.el.innerHTML = `<i>${i + 1}</i><span><b>${T(s.def.name)}</b><small>${s.def.plaque}</small></span>`;
    s.helpers.forEach((h) => (h.el.textContent = T(h.def)));
  });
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
  $('#c-details').innerHTML = S.details.map(([k, v]) => `<div><dt>${typeof k === 'string' ? k : T(k)}</dt><dd>${typeof v === 'string' ? v : T(v)}</dd></div>`).join('');
  $('#open-map').hidden = !S.tables;
  $('#tab-over').classList.toggle('on', tab === 'over');
  $('#tab-det').classList.toggle('on', tab === 'det');
  $('#pane-over').hidden = tab !== 'over';
  $('#pane-det').hidden = tab !== 'det';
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
  setMode('hero');
  highlight(null);
  fly(fitAll(), 1.8);
}
function goStation(i) {
  stopRequest();
  current = Math.max(0, Math.min(STATIONS.length - 1, i));
  setMode('station');
  const id = STATIONS[current].id;
  highlight(id);
  pop(id, STATIONS[current].color);
  fly(frameStation(id));
  renderStation();
  markSteps();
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
    const hit = q && name.toLowerCase().includes(q) ? ' hit' : '';
    return `<li class="${hit.trim()}"><code>${name}</code>${badge}</li>`;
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
  const R = REQUESTS[i];
  setMode('request');
  packetColor(R.color);
  const tl = gsap.timeline({ onUpdate: syncReq, onComplete: () => ($('#r-play').dataset.state = 'replay') });
  const times = [];
  let prev = null;
  R.steps.forEach((st, k) => {
    tl.addLabel('k' + k);
    times.push(tl.duration());
    const shot = frameStation(st.at, true);
    tl.to(camera.position, { x: shot.pos.x, y: shot.pos.y, z: shot.pos.z, duration: 1.2, ease: 'power2.inOut' }, 'k' + k);
    tl.to(controls.target, { x: shot.target.x, y: shot.target.y, z: shot.target.z, duration: 1.2, ease: 'power2.inOut' }, 'k' + k);
    tl.call(() => { highlight(st.at); showBadge(null); }, [], 'k' + k);
    const laneColor = st.lane === 'go' ? R.color : 0x8ba689;
    tl.call(() => packetColor(laneColor), [], 'k' + k);
    let travel = 0;
    if (prev) {
      const curve = route(prev, st);
      if (curve) {
        travel = Math.max(0.7, Math.min(2.2, curve.getLength() / 12));
        const o = { t: 0 };
        tl.fromTo(o, { t: 0 }, { t: 1, duration: travel, ease: 'sine.inOut', immediateRender: false, onUpdate: () => packetPlace(curve.getPointAt(o.t)) }, 'k' + k);
      }
    } else {
      tl.call(() => packetPlace(lanePoint(st.at, st.lane, PY)), [], 'k0');
    }
    tl.call(() => { pop(st.at, laneColor); if (st.table) showBadge(st.table, R.color); if (st.helper) lightHelper(st.at, st.helper); }, [], `k${k}+=${travel}`);
    if (st.out) tl.call(() => burst(slotOf(st.at).setY(2.6), R.color), [], `k${k}+=${travel + 0.1}`);
    tl.to({}, { duration: 3.1 }, `k${k}+=${travel}`);
    prev = { at: st.at, lane: st.lane };
  });
  times.push(tl.duration());
  req = { i, tl, times, step: -1 };
  packetShow(true);
  packetPlace(lanePoint(R.steps[0].at, R.steps[0].lane, PY));
  $('#r-play').dataset.state = 'pause';
  renderReq(0, true);
}
function stopRequest() {
  if (!req) return;
  req.tl.kill();
  req = null;
  packetShow(false);
  showBadge(null);
}
function syncReq() {
  if (!req) return;
  const t = req.tl.time();
  let s = 0;
  for (let k = 0; k < req.times.length - 1; k++) if (t >= req.times[k] - 0.001) s = k;
  if (s !== req.step) renderReq(s, true);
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
  $('#r-bar').innerHTML = R.steps.map((x, k) => `<i class="${x.lane} ${k < s ? 'done' : k === s ? 'now' : ''}" data-k="${k}"></i>`).join('');
  $('#r-bar').querySelectorAll('i').forEach((el) => el.addEventListener('click', () => { req.tl.pause(); $('#r-play').dataset.state = 'play'; req.tl.seek('k' + el.dataset.k, false); renderReq(+el.dataset.k, true); }));
  if (anim) { const t = $('#r-body'); t.classList.remove('in'); void t.offsetWidth; t.classList.add('in'); }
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
$('#tab-over').addEventListener('click', () => { tab = 'over'; renderStation(false); });
$('#tab-det').addEventListener('click', () => { tab = 'det'; renderStation(false); });
$('#open-map').addEventListener('click', openMap);
$('#map-close').addEventListener('click', closeMap);
$('#map').addEventListener('click', (e) => { if (e.target.id === 'map') closeMap(); });
$('#map-q').addEventListener('input', renderMap);
$('#r-play').addEventListener('click', () => {
  if (!req) return;
  const b = $('#r-play');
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
  if (e.key === 'Escape') { if (!$('#map').hidden) return closeMap(); return goHome(); }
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
  labels.setSize(w, h);
  lastView = '';
  if (portrait() !== wasPortrait) { wasPortrait = portrait(); layout(false); }
  setView(mode);
  if (mode === 'hero') fly(fitAll(), 0.6);
  else if (mode === 'station') fly(frameStation(STATIONS[current].id), 0.6);
});

// ───────────────────────────────────────────── start
layout(false);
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

const timer = new THREE.Timer();
timer.connect(document);
const tmpM = new THREE.Matrix4();
renderer.setAnimationLoop(() => {
  timer.update();
  const t = timer.getElapsed();
  stations.forEach((s) => {
    s.obj.userData.tick?.(t);
    s.helpers.forEach((h, k) => {
      if (!h.orb.visible) return;
      const a = t * 0.5 + h.phase;
      h.orb.position.set(Math.cos(a) * 4.1, 3.4 + Math.sin(t * 1.3 + k) * 0.25, Math.sin(a) * 2.3);
    });
  });
  for (const f of flows) {
    for (let k = 0; k < f.n; k++) {
      const u = ((k / f.n) + t * 0.022) % 1;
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
