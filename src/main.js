import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import gsap from 'gsap';
import { LAYERS, NODES, LINKS, TOUR, SCENARIOS, UI } from './data.js';
import './style.css';

// ─────────────────────────────────────────────────────────── state
let lang = 'en';
try { lang = localStorage.getItem('qurb-arch-lang') || 'en'; } catch {}
const T = (o) => (o ? o[lang] ?? o.en : '');
const isSmall = () => window.innerWidth < 760;

const INK = 0x15100c;
const KHAKI = 0xc9b28f;

// ─────────────────────────────────────────────────────────── renderer
const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.outputColorSpace = THREE.SRGBColorSpace;
stage.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(window.innerWidth, window.innerHeight);
labelRenderer.domElement.className = 'labels';
stage.appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(INK);
scene.fog = new THREE.FogExp2(INK, 0.0115);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 400);
camera.position.set(46, 26, 52);

const controls = new OrbitControls(camera, labelRenderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 8;
controls.maxDistance = 95;
controls.enablePan = false;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.45;
controls.target.set(0, 1, 0);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.85, 0.55, 0.62);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ─────────────────────────────────────────────────────────── lights
scene.add(new THREE.HemisphereLight(0xf8f1e4, 0x2a1d14, 1.15));
const key = new THREE.DirectionalLight(0xffeedd, 1.5);
key.position.set(12, 30, 18);
scene.add(key);
const rim = new THREE.DirectionalLight(0xd9a45b, 0.7);
rim.position.set(-20, -6, -20);
scene.add(rim);

// ─────────────────────────────────────────────────────────── helpers
const glow = (hex, k = 2.2) => new THREE.Color(hex).multiplyScalar(k);
const hexCss = (hex) => '#' + new THREE.Color(hex).getHexString();

function starPoints(outer, inner, n = 8) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = (i / (n * 2)) * Math.PI * 2 + Math.PI / 8;
    pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
  }
  return pts;
}

// Islamic 8-point star lattice drawn on a canvas, tiled over each layer.
function patternTexture(hex, repeatX, repeatY) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.strokeStyle = hexCss(hex);
  g.lineWidth = 2;
  const star = (cx, cy, s) => {
    g.beginPath();
    for (let k = 0; k < 2; k++) {
      const rot = k * Math.PI / 4;
      for (let i = 0; i <= 4; i++) {
        const a = rot + i * Math.PI / 2 + Math.PI / 4;
        const x = cx + Math.cos(a) * s, y = cy + Math.sin(a) * s;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
    }
    g.stroke();
  };
  star(128, 128, 70);
  star(0, 0, 70); star(256, 0, 70); star(0, 256, 70); star(256, 256, 70);
  g.globalAlpha = 0.6;
  g.beginPath(); g.arc(128, 128, 22, 0, Math.PI * 2); g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function roundedRectPoints(w, d, r, y) {
  const s = new THREE.Shape();
  const x0 = -w / 2, z0 = -d / 2;
  s.moveTo(x0 + r, z0);
  s.lineTo(x0 + w - r, z0); s.quadraticCurveTo(x0 + w, z0, x0 + w, z0 + r);
  s.lineTo(x0 + w, z0 + d - r); s.quadraticCurveTo(x0 + w, z0 + d, x0 + w - r, z0 + d);
  s.lineTo(x0 + r, z0 + d); s.quadraticCurveTo(x0, z0 + d, x0, z0 + d - r);
  s.lineTo(x0, z0 + r); s.quadraticCurveTo(x0, z0, x0 + r, z0);
  return s.getPoints(12).map((p) => new THREE.Vector3(p.x, y, p.y));
}

function makeLabel(html, cls) {
  const el = document.createElement('div');
  el.className = cls;
  el.innerHTML = html;
  return new CSS2DObject(el);
}

// ─────────────────────────────────────────────────────────── world
const world = new THREE.Group();
scene.add(world);

// floor: a huge faint star lattice far below
{
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(70, 96),
    new THREE.MeshBasicMaterial({ map: patternTexture(0x6b4f3a, 18, 18), transparent: true, opacity: 0.22, depthWrite: false }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -17;
  world.add(floor);
}

// drifting dust / lantern light
const dust = (() => {
  const n = 900, pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const r = 14 + Math.random() * 46, a = Math.random() * Math.PI * 2;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = -16 + Math.random() * 42;
    pos[i * 3 + 2] = Math.sin(a) * r;
    seed[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: 0xe8cfa0, size: 0.13, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(geo, mat);
  world.add(pts);
  return { pts, seed };
})();

// layers
const layerObj = {};   // id -> { group, mats[], labels[], y, def }
const nodeObj = {};    // id -> { def, mesh, anchor:Vector3, label, layer, flash() }
const pickables = [];

for (const L of LAYERS) {
  const group = new THREE.Group();
  group.position.y = L.y;
  world.add(group);
  const mats = [];
  const labels = [];

  if (L.kind === 'disc') {
    const r = L.size[0];
    const mat = new THREE.MeshPhysicalMaterial({ color: 0x2b2017, roughness: 0.45, metalness: 0.15, clearcoat: 0.6, transparent: true, opacity: 0.92 });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.4, 96), mat);
    group.add(disc); mats.push(mat);
    const top = new THREE.Mesh(new THREE.CircleGeometry(r - 0.3, 96),
      new THREE.MeshBasicMaterial({ map: patternTexture(L.color, 4, 4), transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
    top.rotation.x = -Math.PI / 2; top.position.y = 0.21; group.add(top); mats.push(top.material);
    const ringPts = [];
    for (let i = 0; i <= 128; i++) { const a = i / 128 * Math.PI * 2; ringPts.push(new THREE.Vector3(Math.cos(a) * r, 0.22, Math.sin(a) * r)); }
    const ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPts), new THREE.LineBasicMaterial({ color: glow(L.color, 2.4), transparent: true, toneMapped: false }));
    group.add(ring); mats.push(ring.material);
    const lab = makeLabel(`<b>${T(L.title)}</b><span>${T(L.sub)}</span>`, 'layer-label');
    lab.position.set(-r * 0.72, 0.4, r * 0.72); group.add(lab); labels.push(lab);
    layerObj[L.id] = { group, mats, labels, y: L.y, def: L, lab };
  } else {
    const [w, d] = L.size;
    const mat = new THREE.MeshPhysicalMaterial({ color: 0x2b2017, roughness: 0.42, metalness: 0.12, clearcoat: 0.7, clearcoatRoughness: 0.35, transparent: true, opacity: 0.9 });
    const slab = new THREE.Mesh(new RoundedBoxGeometry(w, 0.45, d, 4, 0.22), mat);
    group.add(slab); mats.push(mat);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.6, d - 0.6),
      new THREE.MeshBasicMaterial({ map: patternTexture(L.color, w / 3.2, d / 3.2), transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }));
    top.rotation.x = -Math.PI / 2; top.position.y = 0.235; group.add(top); mats.push(top.material);
    for (const y of [0.24, -0.24]) {
      const edge = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(roundedRectPoints(w, d, 0.5, y)),
        new THREE.LineBasicMaterial({ color: glow(L.color, y > 0 ? 2.6 : 1.2), transparent: true, toneMapped: false }));
      group.add(edge); mats.push(edge.material);
    }
    const under = new THREE.PointLight(L.color, 6, 14, 1.6);
    under.position.set(0, -1.6, 0); group.add(under);
    const lab = makeLabel(`<b>${T(L.title)}</b><span>${T(L.sub)}</span>`, 'layer-label');
    lab.position.set(-w / 2 + 0.2, 0.3, d / 2 + 0.2); group.add(lab); labels.push(lab);
    layerObj[L.id] = { group, mats, labels, y: L.y, def: L, lab };
  }
}

// external services live on their own ring
const extGroup = new THREE.Group();
world.add(extGroup);
layerObj.external = { group: extGroup, mats: [], labels: [], y: 0, def: { id: 'external' } };

// nodes
const boxGeo = new RoundedBoxGeometry(3, 0.85, 1.8, 3, 0.16);
const bigGeo = new RoundedBoxGeometry(3.8, 1.05, 2.1, 3, 0.2);
const starGeo = new THREE.ExtrudeGeometry(new THREE.Shape(starPoints(0.95, 0.62)), { depth: 0.28, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 });
starGeo.center();

for (const N of NODES) {
  const L = N.layer ? layerObj[N.layer] : layerObj.external;
  const layerColor = N.layer ? L.def.color : N.color;
  let mesh, anchor, labelY;
  const holder = new THREE.Group();

  if (N.kind === 'pawn') {
    const r = 5.6, a = THREE.MathUtils.degToRad(N.ang);
    holder.position.set(Math.cos(a) * r, 0.2, Math.sin(a) * r);
    const mat = new THREE.MeshStandardMaterial({ color: N.color, roughness: 0.35, metalness: 0.05, emissive: N.color, emissiveIntensity: 0.18, transparent: true });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.75, 6, 18), mat);
    body.position.y = 0.85;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 18), mat);
    head.position.y = 1.85;
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.86, 48), new THREE.MeshBasicMaterial({ color: glow(N.color, 2.5), transparent: true, opacity: 0.9, side: THREE.DoubleSide, toneMapped: false }));
    halo.rotation.x = -Math.PI / 2; halo.position.y = 0.03;
    holder.add(body, head, halo);
    mesh = body; head.userData.node = N.id; pickables.push(head);
    L.mats.push(mat, halo.material);
    anchor = new THREE.Vector3(0, 1.3, 0);
    labelY = 2.7;
  } else if (N.kind === 'box') {
    holder.position.set(N.pos[0], 0.22, N.pos[1]);
    const base = new THREE.Color(0xe2d3b8).lerp(new THREE.Color(layerColor), 0.38);
    const mat = new THREE.MeshStandardMaterial({ color: base, roughness: 0.38, metalness: 0.04, emissive: layerColor, emissiveIntensity: 0.12, transparent: true });
    mesh = new THREE.Mesh(N.big ? bigGeo : boxGeo, mat);
    const h = N.big ? 1.05 : 0.85;
    mesh.position.y = h / 2;
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(N.big ? 3.2 : 2.4, 0.12), new THREE.MeshBasicMaterial({ color: glow(layerColor, 2.8), transparent: true, toneMapped: false }));
    strip.rotation.x = -Math.PI / 2; strip.position.set(0, h + 0.005, (N.big ? 1.05 : 0.9) - 0.3);
    holder.add(mesh, strip);
    L.mats.push(mat, strip.material);
    anchor = new THREE.Vector3(0, h + 0.1, 0);
    labelY = h + 0.35;
  } else if (N.kind === 'db') {
    holder.position.set(N.pos[0], 0.22, N.pos[1]);
    const mat = new THREE.MeshStandardMaterial({ color: 0xe8dcc6, roughness: 0.4, emissive: 0xc9b28f, emissiveIntensity: 0.1, transparent: true });
    const ringMat = new THREE.MeshBasicMaterial({ color: glow(0xd9a45b, 2.2), transparent: true, toneMapped: false });
    const disk = new THREE.CylinderGeometry(0.95, 0.95, 0.36, 40);
    const ringGeo = new THREE.TorusGeometry(0.95, 0.03, 8, 48);
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Mesh(disk, mat); c.position.y = 0.2 + i * 0.44; holder.add(c);
      if (i === 0) mesh = c; c.userData.node = N.id; pickables.push(c);
      const rg = new THREE.Mesh(ringGeo, ringMat); rg.rotation.x = Math.PI / 2; rg.position.y = 0.4 + i * 0.44; holder.add(rg);
    }
    L.mats.push(mat, ringMat);
    anchor = new THREE.Vector3(0, 1.5, 0);
    labelY = 1.75;
  } else {
    holder.position.set(...N.at);
    const mat = new THREE.MeshStandardMaterial({ color: N.color, emissive: N.color, emissiveIntensity: 1.1, roughness: 0.3, metalness: 0.3, transparent: true });
    mesh = new THREE.Mesh(starGeo, mat);
    holder.add(mesh);
    const halo = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.33, 64), new THREE.MeshBasicMaterial({ color: glow(N.color, 2), transparent: true, opacity: 0.6, side: THREE.DoubleSide, toneMapped: false }));
    holder.add(halo);
    L.mats.push(mat, halo.material);
    anchor = new THREE.Vector3(0, 0, 0);
    labelY = 1.75;
    holder.userData.spin = 0.3 + Math.random() * 0.4;
  }

  mesh.userData.node = N.id;
  if (!pickables.includes(mesh)) pickables.push(mesh);
  L.group.add(holder);

  const lab = makeLabel('', 'node-label' + (N.kind === 'star' ? ' ext' : '') + (N.kind === 'pawn' ? ' pawn' : ''));
  lab.position.y = labelY;
  holder.add(lab);
  L.labels.push(lab);

  // shock ring used when a packet arrives
  const shock = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.72, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false, depthWrite: false }));
  shock.rotation.x = -Math.PI / 2; shock.position.copy(anchor); holder.add(shock);

  nodeObj[N.id] = {
    def: N, mesh, holder, anchor, label: lab, layer: N.layer || 'external', shock,
    world() { return holder.localToWorld(anchor.clone()); },
    flash(color) {
      shock.material.color.copy(glow(color, 3));
      gsap.fromTo(shock.scale, { x: 0.6, y: 0.6, z: 0.6 }, { x: 3.2, y: 3.2, z: 3.2, duration: 0.9, ease: 'power2.out' });
      gsap.fromTo(shock.material, { opacity: 0.95 }, { opacity: 0, duration: 0.9, ease: 'power2.out' });
      if (mesh.material.emissiveIntensity !== undefined) {
        const base = N.kind === 'star' ? 1.1 : N.kind === 'pawn' ? 0.18 : 0.12;
        gsap.fromTo(mesh.material, { emissiveIntensity: base + 1.6 }, { emissiveIntensity: base, duration: 1.1, ease: 'power2.out' });
      }
      gsap.fromTo(holder.scale, { x: 1.12, y: 1.12, z: 1.12 }, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'back.out(3)' });
      lab.element.classList.add('hot');
      clearTimeout(lab.element._t);
      lab.element._t = setTimeout(() => lab.element.classList.remove('hot'), 1600);
    },
  };
}

// ─────────────────────────────────────────────────────────── wires
world.updateMatrixWorld(true);

function curveBetween(a, b) {
  const pa = nodeObj[a].world(), pb = nodeObj[b].world();
  const mid = pa.clone().add(pb).multiplyScalar(0.5);
  const dy = Math.abs(pa.y - pb.y);
  if (dy < 0.8) mid.y += 1.4 + pa.distanceTo(pb) * 0.08;
  else {
    const out = new THREE.Vector3(mid.x, 0, mid.z);
    if (out.lengthSq() < 0.01) out.set(0, 0, 1);
    out.normalize().multiplyScalar(1.4 + dy * 0.12);
    mid.add(out);
  }
  return new THREE.QuadraticBezierCurve3(pa, mid, pb);
}
const reverse = (c) => new THREE.QuadraticBezierCurve3(c.v2.clone(), c.v1.clone(), c.v0.clone());

const linkMap = new Map();
const wireMat = new THREE.MeshBasicMaterial({ color: KHAKI, transparent: true, opacity: 0.2, depthWrite: false });
for (const [a, b] of LINKS) {
  const curve = curveBetween(a, b);
  linkMap.set(`${a}>${b}`, curve);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.028, 6, false), wireMat);
  world.add(tube);
}
function hopCurve(a, b) {
  if (linkMap.has(`${a}>${b}`)) return linkMap.get(`${a}>${b}`);
  if (linkMap.has(`${b}>${a}`)) return reverse(linkMap.get(`${b}>${a}`));
  const c = curveBetween(a, b);
  linkMap.set(`${a}>${b}`, c);
  return c;
}

// ─────────────────────────────────────────────────────────── packets
const sparkGeo = new THREE.SphereGeometry(1, 16, 12);
class Packet {
  constructor(color, size, trail) {
    this.mat = new THREE.MeshBasicMaterial({ color: glow(color, 3.2), transparent: true, toneMapped: false, depthWrite: false });
    this.head = new THREE.Mesh(sparkGeo, this.mat);
    this.head.scale.setScalar(size);
    this.trail = [];
    this.hist = [];
    for (let i = 0; i < trail; i++) {
      const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: glow(color, 2.4), transparent: true, opacity: (1 - i / trail) * 0.55, toneMapped: false, depthWrite: false }));
      m.scale.setScalar(size * (1 - i / trail) * 0.8);
      this.trail.push(m);
      world.add(m);
    }
    world.add(this.head);
  }
  setColor(color) {
    this.mat.color.copy(glow(color, 3.2));
    this.trail.forEach((m) => m.material.color.copy(glow(color, 2.4)));
  }
  place(p) {
    this.head.position.copy(p);
    this.hist.unshift(p.clone());
    if (this.hist.length > this.trail.length * 2) this.hist.length = this.trail.length * 2;
    this.trail.forEach((m, i) => { const h = this.hist[Math.min(this.hist.length - 1, i * 2 + 1)]; if (h) m.position.copy(h); });
  }
  visible(v) { this.head.visible = v; this.trail.forEach((m) => (m.visible = v)); if (!v) this.hist.length = 0; }
  dispose() { world.remove(this.head); this.trail.forEach((m) => world.remove(m)); this.mat.dispose(); this.trail.forEach((m) => m.material.dispose()); }
}

const ambient = [];
let ambientRate = 1;
const linkList = [...linkMap.values()];
function spawnAmbient() {
  if (ambient.length > 34) return;
  const c = linkList[(Math.random() * linkList.length) | 0];
  const curve = Math.random() < 0.5 ? c : reverse(c);
  const p = new Packet(Math.random() < 0.6 ? KHAKI : 0x8ba689, 0.09, 5);
  ambient.push({ p, curve, t: 0, speed: 0.35 + Math.random() * 0.35 });
}

// one bright packet for scenarios, with its own light
const hero = new Packet(0x8ba689, 0.3, 14);
const heroLight = new THREE.PointLight(0x8ba689, 0, 9, 1.5);
world.add(heroLight);
hero.visible(false);

// ─────────────────────────────────────────────────────────── focus / dim
function setFocus(focus) {
  const set = focus == null ? null : Array.isArray(focus) ? focus : [focus];
  for (const [id, L] of Object.entries(layerObj)) {
    const on = !set || set.includes(id);
    L.mats.forEach((m) => {
      if (m.userData.base === undefined) m.userData.base = m.opacity;
      gsap.to(m, { opacity: on ? m.userData.base : m.userData.base * 0.18, duration: 0.8 });
    });
    L.labels.forEach((l) => l.element.classList.toggle('dim', !on));
  }
  gsap.to(wireMat, { opacity: set ? 0.09 : 0.2, duration: 0.8 });
}

// ─────────────────────────────────────────────────────────── camera moves
function flyTo(pos, target, duration = 1.6) {
  controls.autoRotate = false;
  gsap.to(camera.position, { x: pos[0], y: pos[1], z: pos[2], duration, ease: 'power3.inOut' });
  gsap.to(controls.target, { x: target[0], y: target[1], z: target[2], duration, ease: 'power3.inOut' });
}
function tourCam(cam) {
  if (!isSmall()) return cam;
  return [cam[0] * 1.35, cam[1] + 3, cam[2] * 1.45];
}

// ─────────────────────────────────────────────────────────── UI refs
const $ = (s) => document.querySelector(s);
const hero$ = $('#hero');
const tourPanel = $('#tour');
const scenPanel = $('#scen');
const info = $('#info');
let mode = 'hero';
let tourIndex = 0;
// shift the picture sideways so the tower sits beside the text panels
const view = { shift: 0 };
let lastShift = null;
function targetShift() {
  if (isSmall()) return 0;
  if (mode === 'hero') return 0.2;
  if (mode === 'tour') return 0.09;
  return 0;
}
function applyViewOffset() {
  const s = Math.round(view.shift * 1000) / 1000;
  if (s === lastShift) return;
  lastShift = s;
  const w = window.innerWidth, h = window.innerHeight;
  const dir = lang === 'ar' ? 1 : -1;
  if (Math.abs(s) < 0.001) camera.clearViewOffset();
  else camera.setViewOffset(w, h, dir * s * w, 0, w, h);
}

function renderStatic() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  $('#brand-name').textContent = T(UI.brand);
  $('#brand-tag').textContent = T(UI.tagline);
  $('#hero-title').textContent = T(UI.heroTitle);
  $('#hero-body').textContent = T(UI.heroBody);
  $('#hero-stats').innerHTML = UI.stats.map((s) => `<div><b>${s.n}</b><span>${T(s)}</span></div>`).join('');
  $('#go-tour').textContent = T(UI.startTour);
  $('#go-scen').textContent = T(UI.playScenario);
  $('#tab-tour').textContent = T(UI.tour);
  $('#tab-scen').textContent = T(UI.scenarios);
  $('#lang').textContent = lang === 'en' ? 'عربي' : 'EN';
  $('#hint').textContent = T(UI.hint);
  for (const L of LAYERS) layerObj[L.id].lab.element.innerHTML = `<b>${T(L.title)}</b><span>${T(L.sub)}</span>`;
  for (const n of Object.values(nodeObj)) {
    const N = n.def;
    n.label.element.innerHTML = N.note && !isSmall() ? `<b>${T(N.label)}</b><span>${T(N.note)}</span>` : `<b>${T(N.label)}</b>`;
  }
  $('#scen-list').innerHTML = SCENARIOS.map((s, i) =>
    `<button class="chip" data-i="${i}" style="--c:${hexCss(s.color)}"><i></i>${T(s.name)}</button>`).join('');
  $('#scen-list').querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => playScenario(+b.dataset.i)));
  if (mode === 'tour') renderTour();
  if (mode === 'scen' && scen) { markChip(); renderStep(scen.step, true); }
  if (info.dataset.node) showInfo(info.dataset.node);
}

// ─────────────────────────────────────────────────────────── tour
function renderTour() {
  const s = TOUR[tourIndex];
  $('#t-kicker').textContent = T(s.kicker);
  $('#t-title').textContent = T(s.title);
  $('#t-body').textContent = T(s.body);
  $('#t-points').innerHTML = s.points[lang].map((p) => `<li>${p}</li>`).join('');
  $('#t-dots').innerHTML = TOUR.map((x, i) => `<button class="${i === tourIndex ? 'on' : ''}" data-i="${i}" title="${T(x.kicker)}"><span>${T(x.kicker)}</span></button>`).join('');
  $('#t-dots').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => goTour(+b.dataset.i)));
  $('#t-count').textContent = `${tourIndex + 1} / ${TOUR.length}`;
  const card = $('#t-card');
  card.classList.remove('in'); void card.offsetWidth; card.classList.add('in');
}
function goTour(i) {
  tourIndex = Math.max(0, Math.min(TOUR.length - 1, i));
  const s = TOUR[tourIndex];
  let focus = s.focus;
  if (focus === 'output') focus = ['input', 'app'];
  setFocus(focus);
  flyTo(tourCam(s.cam), s.target);
  renderTour();
  // a little life in the focused layer
  if (s.focus && layerObj[s.focus]) {
    NODES.filter((n) => (n.layer || 'external') === s.focus).forEach((n, k) => setTimeout(() => nodeObj[n.id].flash(layerObj[s.focus].def.color || n.color || KHAKI), 250 + k * 90));
  }
}

// ─────────────────────────────────────────────────────────── scenarios
let scen = null; // { i, def, tl, step, times[] }

function markChip() {
  document.querySelectorAll('#scen-list .chip').forEach((c) => c.classList.toggle('on', scen && +c.dataset.i === scen.i));
}

function pathBox(path) {
  const box = new THREE.Box3();
  path.forEach((id) => box.expandByPoint(nodeObj[id].world()));
  const c = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3()).length();
  return { c, size };
}

function playScenario(i) {
  stopScenario();
  setMode('scen');
  const def = SCENARIOS[i];
  hero.setColor(def.color);
  heroLight.color.set(def.color);
  hero.visible(true);
  setFocus(null);
  controls.autoRotate = false;
  ambientRate = 0.35;

  const tl = gsap.timeline({ paused: true, onUpdate: () => syncStep() });
  const times = [];
  let lastLayerSet = null;
  def.steps.forEach((st, si) => {
    tl.addLabel('s' + si);
    times.push(tl.duration());
    // camera frames the whole hop path
    const { c, size } = pathBox(st.path);
    const dist = Math.max(isSmall() ? 30 : 21, size * (isSmall() ? 1.9 : 1.45));
    const dir = new THREE.Vector3(0.38, 0.62, 1).normalize();
    const p = c.clone().add(dir.multiplyScalar(dist));
    tl.to(camera.position, { x: p.x, y: p.y, z: p.z, duration: 1.1, ease: 'power2.inOut' }, 's' + si);
    tl.to(controls.target, { x: c.x, y: c.y, z: c.z, duration: 1.1, ease: 'power2.inOut' }, 's' + si);
    const layers = [...new Set(st.path.map((id) => nodeObj[id].layer))];
    if (layers.join() !== lastLayerSet) { tl.call(() => setFocus(layers), [], 's' + si); lastLayerSet = layers.join(); }
    // packet hops
    let at = 0.35;
    for (let h = 0; h < st.path.length - 1; h++) {
      const a = st.path[h], b = st.path[h + 1];
      const curve = hopCurve(a, b);
      const dur = Math.max(0.32, Math.min(1.1, curve.getLength() / 13));
      const o = { t: 0 };
      tl.fromTo(o, { t: 0 }, {
        t: 1, duration: dur, ease: 'sine.inOut', immediateRender: false,
        onUpdate: () => { const pt = curve.getPointAt(o.t); hero.place(pt); heroLight.position.copy(pt); },
      }, `s${si}+=${at}`);
      tl.call(() => nodeObj[b].flash(def.color), [], `s${si}+=${at + dur}`);
      at += dur;
    }
    if (st.out) tl.call(() => burst(nodeObj[st.path[st.path.length - 1]].world(), def.color), [], `s${si}+=${at}`);
    tl.to({}, { duration: 2.1 }, `s${si}+=${at}`);
  });
  times.push(tl.duration());
  tl.eventCallback('onComplete', () => { $('#play').dataset.state = 'replay'; });

  scen = { i, def, tl, times, step: -1 };
  // start at the first node
  hero.place(nodeObj[def.steps[0].path[0]].world());
  heroLight.position.copy(hero.head.position);
  gsap.to(heroLight, { intensity: 14, duration: 0.6 });
  markChip();
  renderStep(0, true);
  tl.play();
  $('#play').dataset.state = 'pause';
}

function stopScenario() {
  if (!scen) return;
  scen.tl.kill();
  scen = null;
  hero.visible(false);
  gsap.to(heroLight, { intensity: 0, duration: 0.3 });
  ambientRate = 1;
  markChip();
}

function syncStep() {
  if (!scen) return;
  const t = scen.tl.time();
  let s = 0;
  for (let k = 0; k < scen.times.length - 1; k++) if (t >= scen.times[k] - 0.001) s = k;
  if (s !== scen.step) renderStep(s);
}

function renderStep(s, force) {
  if (!scen || (!force && s === scen.step)) return;
  scen.step = s;
  const st = scen.def.steps[s];
  $('#s-count').textContent = `${T(UI.step)} ${s + 1} / ${scen.def.steps.length}`;
  $('#s-name').textContent = T(scen.def.name);
  $('#s-text').textContent = st[lang] || st.en;
  $('#s-code').textContent = st.code || '';
  $('#s-code').hidden = !st.code;
  $('#s-out').textContent = T(UI.output);
  $('#s-out').hidden = !st.out;
  $('#s-bar').innerHTML = scen.def.steps.map((_, k) => `<i class="${k < s ? 'done' : k === s ? 'now' : ''}" data-k="${k}"></i>`).join('');
  $('#s-bar').querySelectorAll('i').forEach((el) => el.addEventListener('click', () => seekStep(+el.dataset.k)));
  $('#s-path').innerHTML = st.path.map((id) => `<span>${T(nodeObj[id].def.label)}</span>`).join('<em>→</em>');
  const cap = $('#s-cap');
  cap.style.setProperty('--c', hexCss(scen.def.color));
  cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in');
}

function seekStep(k) {
  if (!scen) return;
  k = Math.max(0, Math.min(scen.def.steps.length - 1, k));
  scen.tl.seek('s' + k, false);
  renderStep(k, true);
  if (!scen.tl.isActive() && $('#play').dataset.state !== 'play') { /* keep paused state */ }
}

function burst(pos, color) {
  const n = 46;
  const geo = new THREE.BufferGeometry();
  const arr = new Float32Array(n * 3);
  const vel = [];
  for (let i = 0; i < n; i++) {
    arr.set([pos.x, pos.y, pos.z], i * 3);
    vel.push(new THREE.Vector3().randomDirection().multiplyScalar(2 + Math.random() * 3));
  }
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const mat = new THREE.PointsMaterial({ color: glow(color, 3), size: 0.22, transparent: true, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(geo, mat);
  world.add(pts);
  const o = { t: 0 };
  gsap.to(o, {
    t: 1, duration: 1.4, ease: 'power2.out',
    onUpdate: () => {
      for (let i = 0; i < n; i++) {
        arr[i * 3] = pos.x + vel[i].x * o.t;
        arr[i * 3 + 1] = pos.y + vel[i].y * o.t - o.t * o.t * 1.2;
        arr[i * 3 + 2] = pos.z + vel[i].z * o.t;
      }
      geo.attributes.position.needsUpdate = true;
      mat.opacity = 1 - o.t;
    },
    onComplete: () => { world.remove(pts); geo.dispose(); mat.dispose(); },
  });
}

// ─────────────────────────────────────────────────────────── modes
function setMode(m) {
  mode = m;
  gsap.to(view, { shift: targetShift(), duration: 1.4, ease: 'power3.inOut' });
  document.body.dataset.mode = m;
  hero$.classList.toggle('show', m === 'hero');
  tourPanel.classList.toggle('show', m === 'tour');
  scenPanel.classList.toggle('show', m === 'scen');
  $('#tab-tour').classList.toggle('on', m === 'tour');
  $('#tab-scen').classList.toggle('on', m === 'scen');
}
function startTour(i = 0) { stopScenario(); setMode('tour'); goTour(i); }
function startScen() { playScenario(scen ? scen.i : 0); }

$('#go-tour').addEventListener('click', () => startTour(0));
$('#go-scen').addEventListener('click', startScen);
$('#tab-tour').addEventListener('click', () => startTour(mode === 'tour' ? tourIndex : 0));
$('#tab-scen').addEventListener('click', startScen);
$('#t-prev').addEventListener('click', () => goTour(tourIndex - 1));
$('#t-next').addEventListener('click', () => goTour(tourIndex + 1));
$('#s-prev').addEventListener('click', () => { if (scen) { scen.tl.pause(); $('#play').dataset.state = 'play'; seekStep(scen.step - 1); } });
$('#s-next').addEventListener('click', () => { if (scen) { scen.tl.pause(); $('#play').dataset.state = 'play'; seekStep(scen.step + 1); } });
$('#play').addEventListener('click', () => {
  if (!scen) return;
  const st = $('#play').dataset.state;
  if (st === 'replay') { scen.tl.restart(); $('#play').dataset.state = 'pause'; }
  else if (st === 'pause') { scen.tl.pause(); $('#play').dataset.state = 'play'; }
  else { scen.tl.play(); $('#play').dataset.state = 'pause'; }
});
$('#brand').addEventListener('click', () => { stopScenario(); setFocus(null); setMode('hero'); flyTo([46, 26, 52], [0, 1, 0], 1.8); setTimeout(() => (controls.autoRotate = true), 1800); });
$('#lang').addEventListener('click', () => {
  lang = lang === 'en' ? 'ar' : 'en';
  try { localStorage.setItem('qurb-arch-lang', lang); } catch {}
  renderStatic();
  lastShift = null;
});

// wheel / keys / swipe move through the tour
let wheelLock = 0, wheelAcc = 0;
window.addEventListener('wheel', (e) => {
  if (mode !== 'tour' || e.target.closest('.panel')) return;
  wheelAcc += e.deltaY;
  const now = performance.now();
  if (now < wheelLock || Math.abs(wheelAcc) < 60) return;
  goTour(tourIndex + (wheelAcc > 0 ? 1 : -1));
  wheelAcc = 0; wheelLock = now + 950;
}, { passive: true });
controls.enableZoom = false;
window.addEventListener('keydown', (e) => {
  const rtl = lang === 'ar';
  const fwd = e.key === 'ArrowDown' || e.key === (rtl ? 'ArrowLeft' : 'ArrowRight') || e.key === ' ';
  const back = e.key === 'ArrowUp' || e.key === (rtl ? 'ArrowRight' : 'ArrowLeft');
  if (mode === 'tour') { if (fwd) goTour(tourIndex + 1); if (back) goTour(tourIndex - 1); }
  else if (mode === 'scen' && scen) { if (fwd) $('#s-next').click(); if (back) $('#s-prev').click(); }
  else if (mode === 'hero' && (fwd || e.key === 'Enter')) startTour(0);
  if (e.key === 'Escape') hideInfo();
});
let touchY = null;
window.addEventListener('touchstart', (e) => { touchY = e.touches[0].clientY; }, { passive: true });
window.addEventListener('touchend', (e) => {
  if (mode !== 'tour' || touchY == null || e.target.closest('.panel')) return;
  const dy = touchY - e.changedTouches[0].clientY;
  if (Math.abs(dy) > 60) goTour(tourIndex + (dy > 0 ? 1 : -1));
  touchY = null;
}, { passive: true });

// ─────────────────────────────────────────────────────────── picking
const ray = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let hovered = null, downAt = null;
function pick(ev) {
  mouse.x = (ev.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(ev.clientY / window.innerHeight) * 2 + 1;
  ray.setFromCamera(mouse, camera);
  const hit = ray.intersectObjects(pickables, false)[0];
  return hit ? hit.object.userData.node : null;
}
labelRenderer.domElement.addEventListener('pointermove', (ev) => {
  const id = pick(ev);
  if (id === hovered) return;
  if (hovered) nodeObj[hovered].label.element.classList.remove('hover');
  hovered = id;
  if (id) nodeObj[id].label.element.classList.add('hover');
  labelRenderer.domElement.style.cursor = id ? 'pointer' : 'grab';
});
labelRenderer.domElement.addEventListener('pointerdown', (ev) => { downAt = [ev.clientX, ev.clientY]; });
labelRenderer.domElement.addEventListener('pointerup', (ev) => {
  if (!downAt || Math.hypot(ev.clientX - downAt[0], ev.clientY - downAt[1]) > 6) return;
  const id = pick(ev);
  if (id) { showInfo(id); nodeObj[id].flash(nodeObj[id].def.color || (layerObj[nodeObj[id].layer].def.color) || KHAKI); }
});

function showInfo(id) {
  const n = nodeObj[id];
  const N = n.def;
  const L = N.layer ? LAYERS.find((l) => l.id === N.layer) : null;
  const links = LINKS.filter(([a, b]) => a === id || b === id).map(([a, b]) => T(nodeObj[a === id ? b : a].def.label));
  info.dataset.node = id;
  info.innerHTML = `
    <button class="x" aria-label="${T(UI.close)}">×</button>
    <small>${L ? `${T(UI.layer)} · ${T(L.title)}` : T(TOUR[6].kicker)}</small>
    <h3>${T(N.label)}</h3>
    ${N.note ? `<p>${T(N.note)}</p>` : ''}
    ${N.code ? `<div class="code"><span>${T(UI.file)}</span><code>${N.code}</code></div>` : ''}
    ${links.length ? `<div class="links">${links.map((l) => `<span>${l}</span>`).join('')}</div>` : ''}`;
  info.classList.add('show');
  info.querySelector('.x').addEventListener('click', hideInfo);
}
function hideInfo() { info.classList.remove('show'); delete info.dataset.node; }

// ─────────────────────────────────────────────────────────── resize
window.addEventListener('resize', () => {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  labelRenderer.setSize(w, h);
  bloom.setSize(w, h);
  lastShift = null;
});

// ─────────────────────────────────────────────────────────── intro
renderStatic();
setMode('hero');
{
  const order = ['data', 'server', 'edge', 'app', 'input'];
  order.forEach((id, k) => {
    const g = layerObj[id].group;
    const y = g.position.y;
    g.position.y = y - 26;
    g.scale.setScalar(0.85);
    gsap.to(g.position, { y, duration: 1.8, delay: 0.2 + k * 0.18, ease: 'expo.out' });
    gsap.to(g.scale, { x: 1, y: 1, z: 1, duration: 1.8, delay: 0.2 + k * 0.18, ease: 'expo.out' });
  });
  extGroup.scale.setScalar(0.01);
  gsap.to(extGroup.scale, { x: 1, y: 1, z: 1, duration: 1.6, delay: 1.2, ease: 'back.out(1.4)' });
  gsap.from(camera.position, { x: 70, y: 46, z: 80, duration: 3, ease: 'power3.out' });
  setTimeout(() => document.body.classList.add('ready'), 150);
}

// ─────────────────────────────────────────────────────────── loop
const timer = new THREE.Timer();
timer.connect(document);
let spawnAcc = 0;
let lastFar = null;

renderer.setAnimationLoop(() => {
  timer.update();
  const dt = Math.min(timer.getDelta(), 0.05);
  const t = timer.getElapsed();

  spawnAcc += dt * ambientRate;
  if (spawnAcc > 0.16) { spawnAcc = 0; spawnAmbient(); }
  for (let i = ambient.length - 1; i >= 0; i--) {
    const a = ambient[i];
    a.t += dt * a.speed;
    if (a.t >= 1) { a.p.dispose(); ambient.splice(i, 1); continue; }
    a.p.place(a.curve.getPointAt(a.t));
    a.p.head.material.opacity = Math.sin(a.t * Math.PI) * (ambientRate < 1 ? 0.45 : 1);
  }

  for (const n of Object.values(nodeObj)) {
    if (n.holder.userData.spin) {
      n.mesh.rotation.y += dt * n.holder.userData.spin;
      n.holder.position.y = n.def.at[1] + Math.sin(t * 0.8 + n.def.at[0]) * 0.25;
    }
  }
  dust.pts.rotation.y = t * 0.012;

  const far = camera.position.distanceTo(controls.target) > 44;
  if (far !== lastFar) { document.body.classList.toggle('far', far); lastFar = far; }
  applyViewOffset();
  controls.update();
  composer.render();
  labelRenderer.render(scene, camera);
});

// show the canvas once the first frame is drawn
requestAnimationFrame(() => document.getElementById('loader')?.classList.add('gone'));
