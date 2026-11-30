/**
 * Procedural dwarven architecture & scenery for the 3D Svartalfheim world.
 * Static geometry is batched per material (few draw calls); moving parts are returned as animated refs.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { MatKey } from './materials';
import {
  HeightField, toWorld, toMap, ASPECT, MAP_W, MAP_SH, SIN_P,
  RAIL, RAIL_DECK, QUARRY, QUARRY_RAIL, RIVER, CANAL, WATER_LEVEL, nearestOnFlow, distToLine,
  type Pt, type FlowHit
} from './layout';
import { rand, vnoise } from './noise';

// ── Geometry primitives ────────────────────────────────────────────────────────
const BOX = new THREE.BoxGeometry(1, 1, 1);
const SPHERE = new THREE.SphereGeometry(1, 12, 8);
const HEMI = new THREE.SphereGeometry(1, 18, 7, 0, Math.PI * 2, 0, Math.PI / 2);
const OCTA = new THREE.OctahedronGeometry(1, 0);
const GABLE = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
  g.translate(0, 0, -0.5);
  return g;
})();
const cylCache = new Map<string, THREE.BufferGeometry>();
function CYL(n: number, rt = 1, rb = 1): THREE.BufferGeometry {
  const k = `${n}|${rt}|${rb}`;
  let g = cylCache.get(k);
  if (!g) { g = new THREE.CylinderGeometry(rt, rb, 1, n); cylCache.set(k, g); }
  return g;
}
const coneCache = new Map<number, THREE.BufferGeometry>();
function CONE(n: number): THREE.BufferGeometry {
  let g = coneCache.get(n);
  if (!g) { g = new THREE.ConeGeometry(1, 1, n); coneCache.set(n, g); }
  return g;
}

const _e = new THREE.Euler();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
export function M(x: number, y: number, z: number, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0): THREE.Matrix4 {
  _e.set(rx, ry, rz, 'YXZ');
  _q.setFromEuler(_e);
  return new THREE.Matrix4().compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
}

/** Box-projected world UVs so textures keep a consistent scale across merged pieces. */
function boxUV(g: THREE.BufferGeometry, scale: number) {
  const pos = g.attributes.position as THREE.BufferAttribute;
  const nrm = g.attributes.normal as THREE.BufferAttribute;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const ax = Math.abs(nrm.getX(i)), ay = Math.abs(nrm.getY(i)), az = Math.abs(nrm.getZ(i));
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    let u: number, v: number;
    if (ay >= ax && ay >= az) { u = x; v = z; }
    else if (ax >= az) { u = z; v = y; }
    else { u = x; v = y; }
    uv[i * 2] = u * scale;
    uv[i * 2 + 1] = v * scale;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

export class Batch {
  private parts = new Map<MatKey, THREE.BufferGeometry[]>();

  add(key: MatKey, geo: THREE.BufferGeometry, m: THREE.Matrix4) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(m);
    for (const name of Object.keys(g.attributes)) {
      if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
    }
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    let list = this.parts.get(key);
    if (!list) { list = []; this.parts.set(key, list); }
    list.push(g);
  }

  build(mats: Record<MatKey, THREE.Material>): THREE.Group {
    const group = new THREE.Group();
    const uvScale: Partial<Record<MatKey, number>> = {
      stone: 0.26, stoneDark: 0.26, brick: 0.34, basalt: 0.32, rock: 0.32,
      slate: 0.45, copper: 0.45, shingle: 0.45, wood: 0.5, woodDark: 0.5
    };
    for (const [key, list] of this.parts) {
      const merged = mergeGeometries(list, false);
      if (!merged) continue;
      boxUV(merged, uvScale[key] ?? 0.3);
      const mesh = new THREE.Mesh(merged, mats[key]);
      const emissive = key === 'window' || key === 'fire' || key === 'lamp' || key === 'rune' || key === 'tunnel' || key === 'ember';
      mesh.castShadow = !emissive;
      mesh.receiveShadow = !emissive;
      group.add(mesh);
      for (const g of list) g.dispose();
    }
    return group;
  }
}

// ── Build context ─────────────────────────────────────────────────────────────
export interface LightSpec { key: string; pos: THREE.Vector3; color: string; intensity: number; distance: number; flicker: number }
export interface GlowSpec { pos: THREE.Vector3; color: [number, number, number]; size: number; alpha: number; phase: number }
export interface EmitterSpec { kind: 'smoke' | 'embers' | 'flame' | 'mist' | 'spray' | 'spores' | 'sparkle' | 'sparks'; pos: THREE.Vector3; rate: number; spread: number; tag?: string }

export interface AnimRefs {
  wheel: THREE.Group;
  wheelSpray: THREE.Vector3;
  train: THREE.Group[];
  trainPath: THREE.Vector3[];
  trainLengths: number[];
  craneRope: THREE.Mesh;
  craneBucket: THREE.Mesh;
  craneTip: THREE.Vector3;
  quarryCart: THREE.Group;
  quarryPath: THREE.Vector3[];
  sheave: THREE.Mesh;
  cage: THREE.Mesh;
  cageTop: number;
  cageBottom: number;
  ivaldiCrystal: THREE.Mesh;
  ivaldiBase: number;
  anvil: THREE.Vector3;
}

export interface WorldBuild {
  field: HeightField;
  B: Batch;
  mats: Record<MatKey, THREE.Material>;
  root: THREE.Group;
  lights: LightSpec[];
  glows: GlowSpec[];
  emitters: EmitterSpec[];
  zones: Array<[number, number, number]>;
  anchors: Record<string, Pt>;
  anim: Partial<AnimRefs>;
  flume: THREE.Vector3[];
}

const AMBER: [number, number, number] = [1.0, 0.5, 0.14];

function zone(w: WorldBuild, px: number, py: number, r: number) { w.zones.push([px, py, r]); }

function lantern(w: WorldBuild, pos: THREE.Vector3, size = 1.6, color: [number, number, number] = AMBER, seed = 0) {
  w.B.add('lamp', SPHERE, M(pos.x, pos.y, pos.z, 0, 0.14, 0.18, 0.14));
  w.glows.push({ pos: pos.clone(), color, size: size * 0.6, alpha: 0.55, phase: 0.05 + rand(seed + pos.x * 3.1 + pos.z) * 0.95 });
}

function lampPost(w: WorldBuild, px: number, py: number, seed: number) {
  const b = w.field.place(px, py);
  w.B.add('woodDark', BOX, M(b.x, b.y + 0.9, b.z, 0, 0.14, 1.8, 0.14));
  w.B.add('iron', BOX, M(b.x + 0.18, b.y + 1.75, b.z, 0, 0.42, 0.08, 0.08));
  lantern(w, new THREE.Vector3(b.x + 0.36, b.y + 1.6, b.z), 1.5, AMBER, seed);
}

// ── Architectural kits ───────────────────────────────────────────────────────
function merlonRing(w: WorldBuild, cx: number, y: number, cz: number, r: number, n: number, mat: MatKey = 'stone') {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    w.B.add(mat, BOX, M(cx + Math.sin(a) * r, y, cz + Math.cos(a) * r, a, 0.5, 0.62, 0.38));
  }
}

function tower(w: WorldBuild, px: number, py: number, r: number, h: number, roof: MatKey = 'copper', seed = 0) {
  const b = w.field.place(px, py);
  const { x, z } = b;
  const y = b.y;
  w.B.add('stoneDark', CYL(14), M(x, y - 1.2, z, 0, r * 1.18, 3.2, r * 1.18));
  w.B.add('stone', CYL(14), M(x, y + h / 2, z, 0, r, h, r));
  w.B.add('stoneDark', CYL(14), M(x, y + h * 0.42, z, 0, r * 1.04, 0.28, r * 1.04));
  w.B.add('stoneDark', CYL(14, 1.16, 1.0), M(x, y + h + 0.3, z, 0, r, 0.6, r));
  merlonRing(w, x, y + h + 0.88, z, r * 1.08, Math.max(8, Math.round(r * 7)));
  if (roof !== 'stone') {
    w.B.add(roof, CONE(14), M(x, y + h + 0.6 + r * 1.25, z, 0, r * 1.12, r * 2.5, r * 1.12));
    w.B.add('gold', SPHERE, M(x, y + h + 0.6 + r * 2.5 + 0.1, z, 0, 0.18, 0.18, 0.18));
    w.B.add('gold', CONE(6), M(x, y + h + 0.6 + r * 2.5 + 0.55, z, 0, 0.07, 0.8, 0.07));
  }
  for (let k = 0; k < 2; k++) {
    for (let j = -1; j <= 1; j++) {
      const a = j * 0.75 + (k ? 0.35 : 0) + (rand(seed + j) - 0.5) * 0.2;
      const lit = rand(seed * 3 + k * 7 + j) > 0.28;
      w.B.add(lit ? 'window' : 'tunnel', BOX, M(x + Math.sin(a) * r * 0.99, y + h * (0.55 + k * 0.22), z + Math.cos(a) * r * 0.99, a, 0.22, 0.46, 0.1));
    }
  }
  zone(w, px, py, r / MAP_W * ASPECT + 0.02);
}

function wallRun(w: WorldBuild, a: Pt, b: Pt, h: number, thick: number) {
  const A = w.field.place(a[0], a[1]);
  const Bp = w.field.place(b[0], b[1]);
  const dx = Bp.x - A.x, dz = Bp.z - A.z;
  const len = Math.hypot(dx, dz);
  const ry = Math.atan2(-dz, dx);
  const ux = dx / len, uz = dz / len;
  const n = Math.max(1, Math.ceil(len / 2.4));
  const seg = len / n;
  for (let i = 0; i < n; i++) {
    const cx = A.x + ux * seg * (i + 0.5);
    const cz = A.z + uz * seg * (i + 0.5);
    const g = w.field.groundAtWorld(cx, cz);
    w.B.add('stone', BOX, M(cx, g + h / 2 - 1.6, cz, ry, seg + 0.04, h + 3.2, thick));
    w.B.add('stoneDark', BOX, M(cx, g + h, cz, ry, seg + 0.04, 0.3, thick * 1.2));
    const mc = Math.max(1, Math.floor(seg / 0.95));
    for (let k = 0; k < mc; k++) {
      const off = -seg / 2 + (k + 0.5) * (seg / mc);
      w.B.add('stone', BOX, M(cx + ux * off, g + h + 0.45, cz + uz * off, ry, 0.5, 0.6, thick * 1.05));
    }
    if (i % 2 === 0) {
      w.B.add('stoneDark', BOX, M(cx - uz * thick * 0.55, g + h * 0.4, cz + ux * thick * 0.55, ry, 0.55, h * 0.8 + 1.6, 0.4));
    }
  }
}

function gableHouse(w: WorldBuild, b: THREE.Vector3, ry: number, wd: number, dp: number, h: number, roof: MatKey, body: MatKey, seed: number, chimney = true) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const loc = (lx: number, lz: number): [number, number] => [b.x + lx * c + lz * s, b.z - lx * s + lz * c];
  w.B.add(body, BOX, M(b.x, b.y + h / 2 - 1.2, b.z, ry, wd, h + 2.4, dp));
  w.B.add('woodDark', BOX, M(b.x, b.y + h - 0.08, b.z, ry, wd + 0.08, 0.16, dp + 0.08));
  w.B.add(roof, GABLE, M(b.x, b.y + h, b.z, ry, wd * 1.16, wd * 0.62, dp * 1.12));
  const [dx, dz] = loc(0, dp / 2 + 0.02);
  w.B.add('woodDark', BOX, M(dx, b.y + 0.55, dz, ry, 0.5, 1.1, 0.08));
  const lit = rand(seed * 1.7) > 0.25;
  const [w1x, w1z] = loc(-wd * 0.28, dp / 2 + 0.03);
  const [w2x, w2z] = loc(wd * 0.28, dp / 2 + 0.03);
  w.B.add(lit ? 'window' : 'tunnel', BOX, M(w1x, b.y + h * 0.62, w1z, ry, 0.26, 0.32, 0.06));
  w.B.add(rand(seed * 2.3) > 0.4 ? 'window' : 'tunnel', BOX, M(w2x, b.y + h * 0.62, w2z, ry, 0.26, 0.32, 0.06));
  if (chimney) {
    const [cx, cz] = loc(wd * 0.25, -dp * 0.2);
    w.B.add('stoneDark', BOX, M(cx, b.y + h + wd * 0.45, cz, ry, 0.34, 1.1, 0.34));
    if (rand(seed * 5.1) > 0.55) w.emitters.push({ kind: 'smoke', pos: new THREE.Vector3(cx, b.y + h + wd * 0.45 + 0.6, cz), rate: 0.8, spread: 0.1, tag: 'house' });
  }
}

function keep(w: WorldBuild, px: number, py: number) {
  const b = w.field.place(px, py);
  const { x, z } = b;
  const y = b.y;
  // Tier 1 — massive base with buttresses
  w.B.add('stoneDark', BOX, M(x, y - 1, z, 0, 8.2, 3, 7.2));
  w.B.add('stone', BOX, M(x, y + 3, z, 0, 7.4, 6, 6.4));
  for (const [ox, oz] of [[-3.7, -3.2], [3.7, -3.2], [-3.7, 3.2], [3.7, 3.2]]) {
    w.B.add('stoneDark', BOX, M(x + ox, y + 3.2, z + oz, 0, 1.3, 6.4, 1.3));
    tower(w, px + ox / MAP_W, py + (oz * SIN_P) / MAP_SH, 0.75, 8.2, 'copper', ox * 10 + oz);
  }
  for (let i = -2; i <= 2; i++) {
    w.B.add('stoneDark', BOX, M(x + i * 1.3, y + 2.6, z + 3.28, 0, 0.5, 5.2, 0.3));
    w.B.add('window', BOX, M(x + i * 1.3 + 0.62, y + 3.6, z + 3.24, 0, 0.32, 0.7, 0.06));
  }
  w.B.add('fire', BOX, M(x, y + 0.9, z + 3.24, 0, 1.3, 1.8, 0.06));
  w.B.add('stoneDark', BOX, M(x, y + 1.95, z + 3.35, 0, 1.9, 0.3, 0.3));
  // Tier 2
  w.B.add('stoneDark', BOX, M(x, y + 6.15, z, 0, 7.8, 0.3, 6.8));
  merlonRing(w, x, y + 6.6, z, 4.3, 22);
  w.B.add('stone', BOX, M(x, y + 8.2, z - 0.3, 0, 5.4, 4.2, 4.6));
  for (let i = -1; i <= 1; i++) w.B.add('window', BOX, M(x + i * 1.5, y + 8.6, z + 2.0, 0, 0.36, 0.9, 0.06));
  // Tier 3 + great copper spire roof
  w.B.add('stoneDark', BOX, M(x, y + 10.4, z - 0.3, 0, 5.8, 0.3, 5.0));
  w.B.add('stone', BOX, M(x, y + 12, z - 0.5, 0, 3.8, 3.2, 3.4));
  w.B.add('window', BOX, M(x, y + 12.3, z + 1.23, 0, 0.5, 1.0, 0.06));
  w.B.add('copper', CONE(4), M(x, y + 15.7, z - 0.5, Math.PI / 4, 3.3, 4.2, 3.0));
  w.B.add('gold', SPHERE, M(x, y + 17.9, z - 0.5, 0, 0.3, 0.3, 0.3));
  w.B.add('gold', CONE(6), M(x, y + 18.8, z - 0.5, 0, 0.1, 1.6, 0.1));
  w.lights.push({ key: 'keep', pos: new THREE.Vector3(x, y + 2.5, z + 5), color: '#ffb35a', intensity: 30, distance: 18, flicker: 0.1 });
  zone(w, px, py, 0.075);
}

function gatehouse(w: WorldBuild, px: number, py: number, ry: number) {
  const b = w.field.place(px, py);
  const c = Math.cos(ry), s = Math.sin(ry);
  const off = (lx: number, lz: number) => new THREE.Vector3(b.x + lx * c + lz * s, b.y, b.z - lx * s + lz * c);
  w.B.add('stone', BOX, M(b.x, b.y + 2.5, b.z, ry, 3.4, 5 + 3, 2.6));
  const portal = off(0, 1.32);
  w.B.add('tunnel', BOX, M(portal.x, b.y + 1.3, portal.z, ry, 1.6, 2.6, 0.08));
  w.B.add('window', BOX, M(portal.x, b.y + 1.2, portal.z, ry, 1.3, 0.12, 0.1));
  for (let k = -2; k <= 2; k++) {
    const pp = off(k * 0.28, 1.36);
    w.B.add('iron', BOX, M(pp.x, b.y + 1.3, pp.z, ry, 0.06, 2.5, 0.06));
  }
  w.B.add('stoneDark', BOX, M(b.x, b.y + 5.1, b.z, ry, 3.8, 0.3, 3.0));
  for (let k = -1; k <= 1; k++) {
    const mp = off(k * 1.2, 1.25);
    w.B.add('stone', BOX, M(mp.x, b.y + 5.55, mp.z, ry, 0.55, 0.6, 0.4));
  }
  for (const side of [-1, 1]) {
    const t = off(side * 2.3, 0.2);
    const [tpx, tpy] = toMap(t.x, w.field.groundAtWorld(t.x, t.z), t.z);
    tower(w, tpx, tpy, 1.25, 6.8, 'copper', side * 5);
    const lp = off(side * 1.05, 1.5);
    lantern(w, new THREE.Vector3(lp.x, b.y + 3.0, lp.z), 2.0, AMBER, side);
    w.emitters.push({ kind: 'flame', pos: new THREE.Vector3(lp.x, b.y + 3.1, lp.z), rate: 6, spread: 0.06 });
  }
  w.lights.push({ key: 'gate', pos: off(0, 4), color: '#ffa94d', intensity: 45, distance: 20, flicker: 0.2 });
  w.anchors.gate = toMap(b.x, b.y, b.z);
}

function nidavellir(w: WorldBuild) {
  const poly: Pt[] = [[0.075, 0.215], [0.285, 0.185], [0.345, 0.35], [0.275, 0.475], [0.105, 0.47], [0.052, 0.34]];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    if (i === 2) {
      // Leave the gate gap on the eastern wall facing the viaduct
      const g0: Pt = [a[0] + (b[0] - a[0]) * 0.6, a[1] + (b[1] - a[1]) * 0.6];
      const g1: Pt = [a[0] + (b[0] - a[0]) * 0.84, a[1] + (b[1] - a[1]) * 0.84];
      wallRun(w, a, g0, 3.6, 1.1);
      wallRun(w, g1, b, 3.6, 1.1);
    } else {
      wallRun(w, a, b, 3.6, 1.1);
    }
  }
  poly.forEach((p, i) => tower(w, p[0], p[1], i === 2 || i === 3 ? 1.7 : 1.5, i === 1 ? 9 : 7.4, 'copper', i * 11));
  const A = w.field.place(0.345, 0.35);
  const Bq = w.field.place(0.275, 0.475);
  gatehouse(w, 0.303, 0.425, Math.atan2(-(Bq.z - A.z), Bq.x - A.x) + Math.PI);
  keep(w, 0.165, 0.285);
  // Great hall
  const hall = w.field.place(0.245, 0.262);
  gableHouse(w, hall, 0.12, 7.0, 3.4, 3.4, 'slate', 'stone', 71, false);
  for (let i = -1; i <= 1; i++) w.B.add('stoneDark', BOX, M(hall.x + i * 2.2, hall.y + 1.4, hall.z + 1.85, 0.12, 0.5, 2.8 + 2, 0.4));
  // Courtyard houses
  const spots: Array<[number, number, number]> = [[0.105, 0.405, 0.3], [0.135, 0.44, -0.2], [0.17, 0.425, 0.15], [0.09, 0.31, 1.4], [0.275, 0.33, 0.9], [0.27, 0.41, 0.4], [0.115, 0.36, 0.0]];
  spots.forEach(([px, py, r], i) => gableHouse(w, w.field.place(px, py), r, 2.4 + rand(i) * 0.8, 2.0 + rand(i + 9) * 0.6, 1.9 + rand(i + 3) * 0.6, i % 2 ? 'slate' : 'shingle', 'stone', 100 + i));
  zone(w, 0.2, 0.33, 0.2);
}

function ivaldi(w: WorldBuild) {
  const b = w.field.place(0.47, 0.198);
  const { x, z } = b;
  const y = b.y;
  w.B.add('stoneDark', CYL(8, 2.4, 2.8), M(x, y - 0.6, z, 0, 1, 2.2, 1));
  w.B.add('basalt', CYL(8, 1.25, 1.55), M(x, y + 5.3, z, Math.PI / 8, 1, 10.6, 1));
  for (const hh of [2.6, 5.6, 8.6]) w.B.add('rune', CYL(8, 1.46 - hh * 0.028, 1.46 - hh * 0.028), M(x, y + hh, z, Math.PI / 8, 1, 0.16, 1));
  for (let i = 0; i < 3; i++) {
    const a = -0.6 + i * 0.6;
    w.B.add('rune', BOX, M(x + Math.sin(a) * 1.42, y + 4.1 + i * 0.3, z + Math.cos(a) * 1.42, a, 0.16, 0.9, 0.06));
  }
  w.B.add('stoneDark', CYL(8, 2.0, 1.4), M(x, y + 11, z, Math.PI / 8, 1, 0.8, 1));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    w.B.add('basalt', BOX, M(x + Math.sin(a) * 1.65, y + 12.3, z + Math.cos(a) * 1.65, a, 0.32, 2.0, 0.32));
  }
  w.B.add('stoneDark', CYL(8, 1.5, 2.0), M(x, y + 13.45, z, Math.PI / 8, 1, 0.4, 1));
  const crystal = new THREE.Mesh(OCTA, w.mats.crystalViolet);
  crystal.scale.set(0.75, 1.5, 0.75);
  crystal.position.set(x, y + 12.4, z);
  w.root.add(crystal);
  w.anim.ivaldiCrystal = crystal;
  w.anim.ivaldiBase = y + 12.4;
  w.lights.push({ key: 'ivaldi', pos: new THREE.Vector3(x, y + 12.4, z + 1), color: '#b26bff', intensity: 55, distance: 24, flicker: 0.05 });
  w.glows.push({ pos: new THREE.Vector3(x, y + 12.4, z), color: [0.7, 0.35, 1.0], size: 7, alpha: 0.5, phase: 0.33 });
  w.emitters.push({ kind: 'sparkle', pos: new THREE.Vector3(x, y + 12.4, z), rate: 4, spread: 1.6, tag: 'violet' });
  // Runesmith workshop hall
  const hall = w.field.place(0.437, 0.228);
  gableHouse(w, hall, 0.35, 4.4, 3.0, 2.6, 'slate', 'stoneDark', 41, false);
  w.B.add('stoneDark', BOX, M(hall.x - 1.2, hall.y + 4.4, hall.z - 0.5, 0.35, 0.6, 2.4, 0.6));
  w.emitters.push({ kind: 'smoke', pos: new THREE.Vector3(hall.x - 1.2, hall.y + 5.7, hall.z - 0.5), rate: 2, spread: 0.15 });
  w.emitters.push({ kind: 'embers', pos: new THREE.Vector3(hall.x - 1.2, hall.y + 5.6, hall.z - 0.5), rate: 1.5, spread: 0.2, tag: 'violet' });
  zone(w, 0.465, 0.21, 0.07);
}

function furnace(w: WorldBuild, px: number, py: number, seed: number) {
  const b = w.field.place(px, py);
  const { x, z } = b;
  const y = b.y;
  w.B.add('stoneDark', BOX, M(x, y - 0.6, z, 0, 4.6, 2.6, 4.6));
  w.B.add('brick', CYL(12, 1.35, 2.05), M(x, y + 3.4, z, 0, 1, 6.8, 1));
  for (const hh of [1.4, 3.4, 5.4]) {
    const r = 2.05 - (hh / 6.8) * 0.7 + 0.05;
    w.B.add('iron', CYL(16, r, r), M(x, y + hh, z, 0, 1, 0.22, 1));
  }
  w.B.add('stoneDark', CYL(12, 1.55, 1.45), M(x, y + 7.0, z, 0, 1, 0.5, 1));
  w.B.add('brick', CYL(10, 0.55, 0.65), M(x + 0.35, y + 9.6, z - 0.3, 0, 1, 5.2, 1));
  w.B.add('iron', CYL(10, 0.7, 0.7), M(x + 0.35, y + 12.25, z - 0.3, 0, 1, 0.3, 1));
  w.B.add('fire', CYL(10, 0.5, 0.5), M(x + 0.35, y + 12.42, z - 0.3, 0, 1, 0.05, 1));
  // Roaring hearth mouth
  w.B.add('stoneDark', BOX, M(x, y + 1.15, z + 1.85, 0, 1.9, 2.0, 0.7));
  w.B.add('fire', BOX, M(x, y + 1.0, z + 2.22, 0, 1.2, 1.25, 0.06));
  w.emitters.push({ kind: 'smoke', pos: new THREE.Vector3(x + 0.35, y + 12.6, z - 0.3), rate: 5, spread: 0.25, tag: 'forge' });
  w.emitters.push({ kind: 'embers', pos: new THREE.Vector3(x + 0.35, y + 12.5, z - 0.3), rate: 4, spread: 0.3, tag: 'forge' });
  w.emitters.push({ kind: 'flame', pos: new THREE.Vector3(x, y + 1.3, z + 2.3), rate: 10, spread: 0.4, tag: 'forge' });
  void seed;
}

function sindri(w: WorldBuild) {
  furnace(w, 0.692, 0.598, 1);
  furnace(w, 0.756, 0.625, 2);
  const hall = w.field.place(0.655, 0.66);
  gableHouse(w, hall, -0.35, 5.0, 3.2, 2.8, 'slate', 'brick', 61, false);
  w.B.add('brick', BOX, M(hall.x + 1.4, hall.y + 4.4, hall.z - 0.6, -0.35, 0.7, 2.6, 0.7));
  w.emitters.push({ kind: 'smoke', pos: new THREE.Vector3(hall.x + 1.4, hall.y + 5.8, hall.z - 0.6), rate: 2.5, spread: 0.2, tag: 'forge' });
  // Anvil yard
  const an = w.field.place(0.75, 0.712);
  w.B.add('stoneDark', CYL(8), M(an.x, an.y + 0.25, an.z, 0, 0.7, 0.5, 0.7));
  w.B.add('iron', BOX, M(an.x, an.y + 0.75, an.z, 0.4, 1.1, 0.35, 0.45));
  w.B.add('iron', CONE(4), M(an.x + 0.75, an.y + 0.8, an.z - 0.3, 0.4, 0.2, 0.5, 0.2, 0, Math.PI / 2));
  w.anim.anvil = new THREE.Vector3(an.x, an.y + 1.0, an.z);
  w.lights.push({ key: 'forge', pos: new THREE.Vector3(an.x - 1.5, an.y + 3.5, an.z - 2.5), color: '#ff7a1f', intensity: 120, distance: 28, flicker: 0.35 });
  // Coal heaps & ingot stacks
  for (let i = 0; i < 4; i++) {
    const p = w.field.place(0.665 + rand(i * 7) * 0.035, 0.705 + rand(i * 3) * 0.03);
    w.B.add('basalt', CONE(7), M(p.x, p.y + 0.4, p.z, rand(i), 0.9, 0.9, 0.9));
  }
  for (let i = 0; i < 3; i++) {
    const p = w.field.place(0.785 + i * 0.008, 0.69);
    w.B.add('gold', BOX, M(p.x, p.y + 0.15, p.z, 0.3, 0.8, 0.28, 0.35));
    w.B.add('gold', BOX, M(p.x, p.y + 0.42, p.z, 0.3, 0.8, 0.28, 0.35));
  }
  zone(w, 0.72, 0.65, 0.09);
}

function waterwheel(w: WorldBuild) {
  const water = toWorld(0.655, 0.458, WATER_LEVEL);
  const R = 2.35;
  const center = water.clone().add(new THREE.Vector3(0, R - 0.45, 0));
  const g = new THREE.Group();
  g.position.copy(center);
  const wood = w.mats.wood;
  const dark = w.mats.woodDark;
  const iron = w.mats.iron;
  for (const zz of [-0.5, 0.5]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.13, 6, 36), dark);
    rim.position.z = zz;
    g.add(rim);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(R * 0.55, 0.09, 6, 24), dark);
    inner.position.z = zz;
    g.add(inner);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    for (const zz of [-0.5, 0.5]) {
      const sp = new THREE.Mesh(BOX, wood);
      sp.scale.set(R * 2, 0.16, 0.14);
      sp.rotation.z = a;
      sp.position.z = zz;
      g.add(sp);
    }
  }
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const pd = new THREE.Mesh(BOX, wood);
    pd.scale.set(0.6, 0.09, 1.15);
    pd.position.set(Math.cos(a) * (R - 0.15), Math.sin(a) * (R - 0.15), 0);
    pd.rotation.z = a;
    g.add(pd);
  }
  const hub = new THREE.Mesh(CYL(10), iron);
  hub.scale.set(0.4, 1.4, 0.4);
  hub.rotation.x = Math.PI / 2;
  g.add(hub);
  g.traverse(o => { if (o instanceof THREE.Mesh) { o.castShadow = true; o.receiveShadow = true; } });
  w.root.add(g);
  w.anim.wheel = g;
  w.anim.wheelSpray = water.clone().add(new THREE.Vector3(0.6, 0.2, 0.3));
  // Axle into the mill house on the north bank
  w.B.add('iron', CYL(8), M(center.x, center.y, center.z - 2.2, 0, 0.16, 3.4, 0.16, Math.PI / 2));
  const house = w.field.place(0.658, 0.398);
  gableHouse(w, house, 0, 3.6, 3.0, 3.2, 'shingle', 'stone', 51, true);
  w.B.add('woodDark', BOX, M(center.x, center.y - 0.2, center.z - 1.1, 0, 0.5, R * 2 + 1.5, 0.5));
  w.anchors.wheel = toMap(center.x, center.y, center.z);
  zone(w, 0.655, 0.44, 0.065);

  // Elevated timber flume from the stone cistern, through the sluice gate, onto the wheel crown
  const cis = w.field.place(0.742, 0.425);
  w.B.add('stoneDark', CYL(12), M(cis.x, cis.y + 2.4, cis.z, 0, 1.25, 4.8 + 2, 1.25));
  w.B.add('stone', CYL(12, 1.4, 1.4), M(cis.x, cis.y + 5.0, cis.z, 0, 1, 0.4, 1));
  const start = new THREE.Vector3(cis.x - 1.0, cis.y + 5.0, cis.z);
  const end = center.clone().add(new THREE.Vector3(0.9, R + 0.55, 0));
  const dir = end.clone().sub(start);
  const len = dir.length();
  const ry = Math.atan2(-dir.z, dir.x);
  const pitch = Math.asin(dir.y / len);
  const mid = start.clone().add(end).multiplyScalar(0.5);
  w.B.add('wood', BOX, M(mid.x, mid.y - 0.15, mid.z, ry, len, 0.14, 0.9, 0, pitch));
  for (const side of [-1, 1]) {
    const nx = Math.sin(ry) * 0.42 * side, nz = Math.cos(ry) * 0.42 * side;
    w.B.add('wood', BOX, M(mid.x + nx, mid.y + 0.05, mid.z + nz, ry, len, 0.42, 0.08, 0, pitch));
  }
  const steps = Math.ceil(len / 2.2);
  const flumePts: THREE.Vector3[] = [];
  for (let i = 0; i <= steps; i++) {
    const p = start.clone().lerp(end, i / steps);
    flumePts.push(p);
    if (i > 0 && i < steps) {
      const gH = w.field.groundAtWorld(p.x, p.z);
      const hh = p.y - gH;
      w.B.add('woodDark', BOX, M(p.x, gH + hh / 2 - 1, p.z, ry, 0.2, hh + 2, 0.2, 0.18));
      w.B.add('woodDark', BOX, M(p.x, gH + hh / 2 - 1, p.z, ry, 0.2, hh + 2, 0.2, -0.18));
    }
  }
  w.anim.wheelSpray = water.clone().add(new THREE.Vector3(0.9, 0.3, 0.2));
  w.flume = flumePts;
  // Sluice gate frame at the landmark point along the flume
  let bestT = 0.5, bestD = Infinity;
  for (let i = 0; i <= 40; i++) {
    const p = start.clone().lerp(end, i / 40);
    const [mx, my] = toMap(p.x, p.y, p.z);
    const d = Math.hypot((mx - 0.692) * ASPECT, my - 0.432);
    if (d < bestD) { bestD = d; bestT = i / 40; }
  }
  const sg = start.clone().lerp(end, bestT);
  for (const side of [-1, 1]) {
    const nx = Math.sin(ry) * 0.62 * side, nz = Math.cos(ry) * 0.62 * side;
    w.B.add('woodDark', BOX, M(sg.x + nx, sg.y + 0.6, sg.z + nz, ry, 0.22, 1.7, 0.22));
  }
  w.B.add('woodDark', BOX, M(sg.x, sg.y + 1.45, sg.z, ry, 0.26, 0.22, 1.5));
  w.B.add('iron', BOX, M(sg.x, sg.y + 0.95, sg.z, ry, 0.08, 0.7, 0.95));
  w.B.add('iron', CYL(10), M(sg.x, sg.y + 1.75, sg.z, ry, 0.28, 0.08, 0.28));
  w.anchors.sluice = toMap(sg.x, sg.y, sg.z);
  w.emitters.push({ kind: 'spray', pos: end.clone().add(new THREE.Vector3(0.2, -0.3, 0)), rate: 10, spread: 0.3, tag: 'flume' });
}

function viaduct(w: WorldBuild) {
  const pts = RAIL.map(([px, py]) => toWorld(px, py, RAIL_DECK));
  const path: THREE.Vector3[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    const ry = Math.atan2(-dz, dx);
    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const n = Math.max(1, Math.round(len / 3.6));
    const seg = len / n;
    for (let k = 0; k < n; k++) {
      const cx = a.x + ux * seg * (k + 0.5), cz = a.z + uz * seg * (k + 0.5);
      w.B.add('stone', BOX, M(cx, RAIL_DECK - 0.5, cz, ry, seg + 0.3, 1.0, 2.5));
      w.B.add('stoneDark', BOX, M(cx, RAIL_DECK - 1.0, cz, ry, seg + 0.3, 0.2, 2.75));
      for (const side of [-1, 1]) {
        w.B.add('stone', BOX, M(cx + nx * 1.15 * side, RAIL_DECK + 0.28, cz + nz * 1.15 * side, ry, seg + 0.3, 0.56, 0.22));
        w.B.add('iron', BOX, M(cx + nx * 0.36 * side, RAIL_DECK + 0.1, cz + nz * 0.36 * side, ry, seg + 0.3, 0.1, 0.08));
      }
      const sl = Math.floor(seg / 0.55);
      for (let j = 0; j < sl; j++) {
        const o = -seg / 2 + (j + 0.5) * (seg / sl);
        w.B.add('woodDark', BOX, M(cx + ux * o, RAIL_DECK + 0.02, cz + uz * o, ry, 0.22, 0.07, 1.1));
      }
      // Arch spanning to the next pier
      const gMid = w.field.groundAtWorld(cx, cz);
      const archR = seg / 2 - 0.45;
      if (RAIL_DECK - 1.0 - gMid > archR * 0.6) {
        const arch = new THREE.TorusGeometry(archR, 0.42, 6, 14, Math.PI);
        w.B.add('stone', arch, M(cx, RAIL_DECK - 1.05 - archR * 0.92, cz, ry, 1, 1, 2.6));
        arch.dispose();
      }
      // Pier at the segment start
      const px0 = a.x + ux * seg * k, pz0 = a.z + uz * seg * k;
      const g0 = w.field.groundAtWorld(px0, pz0);
      const ph = RAIL_DECK - 1.0 - g0;
      if (ph > 0.4) {
        w.B.add('stone', BOX, M(px0, g0 + ph / 2 - 1.5, pz0, ry, 1.0, ph + 3, 2.5));
        w.B.add('stoneDark', BOX, M(px0, g0 + 0.4, pz0, ry, 1.5, 1.6, 3.0));
      }
      if (k % 2 === 0) lantern(w, new THREE.Vector3(px0 + nx * 1.2, RAIL_DECK + 0.95, pz0 + nz * 1.2), 1.4, AMBER, k + i * 7);
      if (k % 2 === 0) w.B.add('iron', BOX, M(px0 + nx * 1.2, RAIL_DECK + 0.6, pz0 + nz * 1.2, ry, 0.08, 0.7, 0.08));
    }
    path.push(a.clone());
  }
  path.push(pts[pts.length - 1].clone());
  // Terminus platform at the forge end
  const t0 = pts[0];
  const g = w.field.groundAtWorld(t0.x + 1.5, t0.z);
  w.B.add('stoneDark', BOX, M(t0.x + 1.5, (g + RAIL_DECK) / 2 - 1, t0.z, 0, 4, RAIL_DECK - g + 2, 3.2));
  gableHouse(w, new THREE.Vector3(t0.x + 2.2, RAIL_DECK, t0.z - 1.6), 0, 3.2, 1.8, 1.8, 'slate', 'stone', 88, true);
  w.anim.trainPath = path;
  for (const [px, py] of RAIL) zone(w, px, py, 0.03);
}

function trainCars(w: WorldBuild) {
  const cars: THREE.Group[] = [];
  const iron = w.mats.iron, gold = w.mats.crystalGold, wood = w.mats.woodDark, lamp = w.mats.lamp, brick = w.mats.brick;
  for (let c = 0; c < 4; c++) {
    const g = new THREE.Group();
    if (c === 0) {
      const body = new THREE.Mesh(CYL(12), iron);
      body.scale.set(0.42, 1.4, 0.42);
      body.rotation.z = Math.PI / 2;
      body.position.set(0.15, 0.62, 0);
      g.add(body);
      const cab = new THREE.Mesh(BOX, brick);
      cab.scale.set(0.6, 0.8, 0.85);
      cab.position.set(-0.65, 0.75, 0);
      g.add(cab);
      const stack = new THREE.Mesh(CYL(8, 0.16, 0.11), iron);
      stack.scale.set(1, 0.6, 1);
      stack.position.set(0.6, 1.15, 0);
      g.add(stack);
      const lp = new THREE.Mesh(SPHERE, lamp);
      lp.scale.setScalar(0.12);
      lp.position.set(0.9, 0.62, 0);
      g.add(lp);
    } else {
      const tub = new THREE.Mesh(CYL(4, 0.72, 0.5), iron);
      tub.rotation.y = Math.PI / 4;
      tub.scale.set(1.15, 0.6, 0.8);
      tub.position.y = 0.55;
      g.add(tub);
      for (let k = 0; k < 4; k++) {
        const ore = new THREE.Mesh(OCTA, gold);
        ore.scale.setScalar(0.22 + rand(c * 9 + k) * 0.08);
        ore.position.set((k - 1.5) * 0.25, 0.9, (rand(k + c) - 0.5) * 0.3);
        ore.rotation.set(rand(k) * 3, rand(k + 1) * 3, 0);
        g.add(ore);
      }
    }
    const chassis = new THREE.Mesh(BOX, wood);
    chassis.scale.set(1.5, 0.14, 0.8);
    chassis.position.y = 0.2;
    g.add(chassis);
    for (const sx of [-0.45, 0.45]) for (const sz of [-0.36, 0.36]) {
      const wh = new THREE.Mesh(CYL(10), iron);
      wh.scale.set(0.16, 0.08, 0.16);
      wh.rotation.x = Math.PI / 2;
      wh.position.set(sx, 0.16, sz);
      g.add(wh);
    }
    g.traverse(o => { if (o instanceof THREE.Mesh) o.castShadow = true; });
    w.root.add(g);
    cars.push(g);
  }
  w.anim.train = cars;
}

function quarry(w: WorldBuild) {
  // Derrick crane on the western rim, boom swinging out over the pit
  const base = w.field.place(0.703, 0.205);
  const { x, z } = base;
  const y = base.y;
  w.B.add('woodDark', BOX, M(x, y + 0.2, z, 0, 2.6, 0.4, 2.6));
  for (const side of [-1, 1]) {
    w.B.add('wood', BOX, M(x + side * 0.55, y + 3.2, z, 0, 0.26, 6.4, 0.26, 0, side * 0.12));
    w.B.add('wood', BOX, M(x, y + 3.2, z + side * 0.55, 0, 0.26, 6.4, 0.26, side * -0.12, 0));
  }
  for (const hh of [1.6, 3.4, 5.0]) w.B.add('woodDark', BOX, M(x, y + hh, z, 0.785, 1.4, 0.14, 0.14));
  const boomLen = 7.5;
  w.B.add('wood', BOX, M(x + boomLen / 2 - 1.2, y + 6.4, z, 0, boomLen, 0.3, 0.3, 0, 0.08));
  w.B.add('stoneDark', BOX, M(x - 1.6, y + 6.0, z, 0, 0.9, 0.9, 0.9));
  w.B.add('iron', CYL(10), M(x, y + 6.4, z, 0, 0.35, 0.35, 0.35, Math.PI / 2));
  const tip = new THREE.Vector3(x + boomLen - 1.4, y + 6.4 + Math.sin(0.08) * boomLen * 0.5, z);
  const rope = new THREE.Mesh(CYL(5), w.mats.iron);
  rope.scale.set(0.04, 1, 0.04);
  w.root.add(rope);
  const bucket = new THREE.Mesh(CYL(8, 0.45, 0.32), w.mats.iron);
  bucket.scale.set(1, 0.55, 1);
  bucket.castShadow = true;
  w.root.add(bucket);
  w.anim.craneRope = rope;
  w.anim.craneBucket = bucket;
  w.anim.craneTip = tip;
  lantern(w, new THREE.Vector3(x + 0.4, y + 6.9, z + 0.3), 1.6, AMBER, 77);
  zone(w, 0.703, 0.205, 0.04);

  // Lantern rings along the terraces & ore heaps on the pit floor
  for (let k = 1; k <= 3; k++) {
    const r = QUARRY.r * (1 - (k - 0.45) / 6);
    const count = 3 + (3 - k);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + k * 0.7;
      const px = QUARRY.px + (Math.cos(a) * r) / MAP_W;
      const py = QUARRY.py + (Math.sin(a) * r * SIN_P) / MAP_SH;
      const p = w.field.place(px, py, 0.6);
      lantern(w, p, 0.9, AMBER, k * 20 + i);
    }
  }
  for (let i = 0; i < 7; i++) {
    const a = rand(i * 3.3) * Math.PI * 2;
    const r = rand(i * 1.7) * QUARRY.r * 0.3;
    const p = w.field.place(QUARRY.px + (Math.cos(a) * r) / MAP_W, QUARRY.py + (Math.sin(a) * r * SIN_P) / MAP_SH);
    w.B.add('rock', CONE(7), M(p.x, p.y + 0.45, p.z, a, 0.9 + rand(i) * 0.5, 0.9, 0.9));
    for (let k = 0; k < 3; k++) w.B.add('crystalGold', OCTA, M(p.x + (rand(i + k) - 0.5), p.y + 0.6 + rand(k) * 0.3, p.z + (rand(i * k + 2) - 0.5), rand(k) * 3, 0.16, 0.24, 0.16));
  }
  // Rim sheds
  for (const [px, py, r] of [[0.71, 0.135, 0.3], [0.86, 0.125, -0.4], [0.895, 0.36, 0.8]] as Array<[number, number, number]>) {
    gableHouse(w, w.field.place(px, py), r, 2.6, 2.0, 1.8, 'shingle', 'wood', px * 100, false);
  }

  // Rim railway with shuttling ore cart & tunnel portal
  const qp = QUARRY_RAIL.map(([px, py]) => w.field.place(px, py, 0.1));
  for (let i = 0; i < qp.length - 1; i++) {
    const a = qp[i], b = qp[i + 1];
    const d = b.clone().sub(a);
    const len = Math.hypot(d.x, d.z);
    const ry = Math.atan2(-d.z, d.x);
    const pitch = Math.atan2(d.y, len);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    for (const side of [-1, 1]) {
      w.B.add('iron', BOX, M(mid.x + Math.sin(ry) * 0.3 * side, mid.y + 0.08, mid.z + Math.cos(ry) * 0.3 * side, ry, len + 0.1, 0.08, 0.07, 0, pitch));
    }
    const sl = Math.floor(len / 0.6);
    for (let j = 0; j < sl; j++) {
      const p = a.clone().lerp(b, (j + 0.5) / sl);
      w.B.add('woodDark', BOX, M(p.x, p.y, p.z, ry, 0.2, 0.06, 0.95));
    }
  }
  const portal = qp[0];
  w.B.add('tunnel', BOX, M(portal.x, portal.y + 0.9, portal.z - 0.4, 0.2, 1.6, 1.8, 0.6));
  w.B.add('woodDark', BOX, M(portal.x - 0.9, portal.y + 1.0, portal.z, 0.2, 0.26, 2.1, 0.26));
  w.B.add('woodDark', BOX, M(portal.x + 0.9, portal.y + 1.0, portal.z, 0.2, 0.26, 2.1, 0.26));
  w.B.add('woodDark', BOX, M(portal.x, portal.y + 2.1, portal.z, 0.2, 2.2, 0.3, 0.32));
  lantern(w, new THREE.Vector3(portal.x + 1.0, portal.y + 1.6, portal.z + 0.2), 1.5, AMBER, 91);
  const cart = new THREE.Group();
  const tub = new THREE.Mesh(CYL(4, 0.55, 0.4), w.mats.iron);
  tub.rotation.y = Math.PI / 4;
  tub.scale.set(1, 0.55, 0.75);
  tub.position.y = 0.42;
  cart.add(tub);
  for (let k = 0; k < 3; k++) {
    const ore = new THREE.Mesh(OCTA, w.mats.crystalGold);
    ore.scale.setScalar(0.17);
    ore.position.set((k - 1) * 0.22, 0.72, 0);
    cart.add(ore);
  }
  cart.traverse(o => { if (o instanceof THREE.Mesh) o.castShadow = true; });
  w.root.add(cart);
  w.anim.quarryCart = cart;
  w.anim.quarryPath = qp;
  const mid = qp[Math.floor(qp.length / 2)];
  w.anchors.quarryRail = toMap(mid.x, mid.y, mid.z);
  zone(w, 0.93, 0.2, 0.04);
}

function dvalin(w: WorldBuild) {
  const portals: Array<[number, number, number]> = [[0.874, 0.505, -0.55], [0.948, 0.458, -0.3]];
  portals.forEach(([px, py, ry], i) => {
    const b = w.field.place(px, py);
    const c = Math.cos(ry), s = Math.sin(ry);
    const f = (lx: number, ly: number, lz: number) => new THREE.Vector3(b.x + lx * c + lz * s, b.y + ly, b.z - lx * s + lz * c);
    const tn = f(0, 1.1, -0.2);
    w.B.add('tunnel', BOX, M(tn.x, tn.y, tn.z, ry, 1.8, 2.2, 1.6));
    for (const sx of [-1, 1]) {
      const p = f(sx * 1.0, 1.25, 0.55);
      w.B.add('woodDark', BOX, M(p.x, p.y, p.z, ry, 0.3, 2.5, 0.3));
    }
    const l = f(0, 2.55, 0.55);
    w.B.add('woodDark', BOX, M(l.x, l.y, l.z, ry, 2.6, 0.34, 0.4));
    const sign = f(0, 3.0, 0.6);
    w.B.add('gold', BOX, M(sign.x, sign.y, sign.z, ry, 0.9, 0.5, 0.06));
    lantern(w, f(-1.2, 2.1, 0.8), 1.7, AMBER, 60 + i);
    lantern(w, f(1.2, 2.1, 0.8), 1.7, AMBER, 70 + i);
    for (let k = 0; k < 4; k++) {
      const p = f(0, 0.05, 1.0 + k * 0.8);
      const gH = w.field.groundAtWorld(p.x, p.z);
      w.B.add('woodDark', BOX, M(p.x, gH + 0.05, p.z, ry, 1.1, 0.07, 0.22));
      for (const sx of [-1, 1]) {
        const q = f(sx * 0.32, 0, 1.0 + k * 0.8);
        w.B.add('iron', BOX, M(q.x, gH + 0.13, q.z, ry, 0.07, 0.07, 0.82));
      }
    }
  });
  w.lights.push({ key: 'dvalin', pos: w.field.place(0.905, 0.5, 3.5), color: '#ffb547', intensity: 55, distance: 22, flicker: 0.15 });
  // Headframe hoist tower over the deep shaft
  const hb = w.field.place(0.93, 0.405);
  const { x, z } = hb;
  const y = hb.y;
  const H = 8.5;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    w.B.add('woodDark', BOX, M(x + sx * 0.95, y + H / 2, z + sz * 0.95, 0, 0.26, H + 0.5, 0.26, sz * -0.07, sx * 0.07));
  }
  for (let k = 1; k <= 3; k++) {
    const hh = y + k * (H / 3.4);
    for (const sz of [-1, 1]) w.B.add('woodDark', BOX, M(x, hh, z + sz * (0.95 - k * 0.12), 0, 2.0 - k * 0.24, 0.14, 0.14));
    for (const sx of [-1, 1]) w.B.add('woodDark', BOX, M(x + sx * (0.95 - k * 0.12), hh, z, 0, 0.14, 0.14, 2.0 - k * 0.24));
  }
  w.B.add('wood', BOX, M(x, y + H + 0.2, z, 0, 1.6, 0.3, 1.6));
  w.B.add('tunnel', BOX, M(x, y + 0.05, z, 0, 1.3, 0.1, 1.3));
  const sheave = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.12, 6, 22), w.mats.iron);
  sheave.position.set(x, y + H + 1.2, z);
  sheave.castShadow = true;
  w.root.add(sheave);
  const spokes = new THREE.Mesh(BOX, w.mats.iron);
  spokes.scale.set(1.8, 0.08, 0.08);
  sheave.add(spokes);
  spokes.scale.set(1.8 / 1, 0.08, 0.08);
  const cage = new THREE.Mesh(BOX, w.mats.wood);
  cage.scale.set(0.9, 1.1, 0.9);
  cage.castShadow = true;
  w.root.add(cage);
  const cageLamp = new THREE.Mesh(SPHERE, w.mats.lamp);
  cageLamp.scale.setScalar(0.14 / 0.9);
  cageLamp.position.set(0, 0.62, 0.55);
  cage.add(cageLamp);
  w.anim.sheave = sheave;
  w.anim.cage = cage;
  w.anim.cageTop = y + H - 0.8;
  w.anim.cageBottom = y + 0.6;
  cage.position.set(x, y + 3, z);
  const eng = w.field.place(0.955, 0.43);
  gableHouse(w, eng, -0.4, 2.6, 2.2, 2.0, 'slate', 'brick', 93, false);
  w.B.add('brick', CYL(8, 0.3, 0.4), M(eng.x + 0.6, eng.y + 3.6, eng.z - 0.4, 0, 1, 3.2, 1));
  w.emitters.push({ kind: 'smoke', pos: new THREE.Vector3(eng.x + 0.6, eng.y + 5.3, eng.z - 0.4), rate: 2.5, spread: 0.15 });
  // Glittering gold veins on the mountain face
  for (let i = 0; i < 18; i++) {
    const px = 0.865 + rand(i * 4.1) * 0.12;
    const py = 0.44 + rand(i * 2.7) * 0.2;
    const p = w.field.place(px, py, 0.1);
    w.B.add('crystalGold', OCTA, M(p.x, p.y + 0.2, p.z, rand(i) * 3, 0.14 + rand(i + 1) * 0.12, 0.35 + rand(i + 2) * 0.3, 0.14, rand(i + 3) - 0.5, rand(i + 4) - 0.5));
  }
  w.anchors.dvalin = toMap(hb.x, hb.y, hb.z);
  zone(w, 0.91, 0.47, 0.08);
}

function dwarfStatue(w: WorldBuild, base: THREE.Vector3, ry: number) {
  const { x, z } = base;
  const y = base.y;
  const c = Math.cos(ry), s = Math.sin(ry);
  const f = (lx: number, ly: number, lz: number): [number, number, number] => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
  const add = (mat: MatKey, geo: THREE.BufferGeometry, l: [number, number, number], sx: number, sy: number, sz: number, rx = 0, rz = 0) => {
    const [px, py, pz] = f(l[0], l[1], l[2]);
    w.B.add(mat, geo, M(px, py, pz, ry, sx, sy, sz, rx, rz));
  };
  add('stoneDark', BOX, [0, 0.2, 0], 3.0, 2.4, 3.0);
  add('stone', BOX, [0, 1.55, 0], 2.6, 0.3, 2.6);
  add('stone', CYL(8, 0.95, 1.25), [0, 3.2, 0], 1, 3.0, 1);
  add('stone', BOX, [0, 5.05, 0], 2.5, 1.1, 1.35);
  add('stone', SPHERE, [-1.25, 5.25, 0], 0.55, 0.5, 0.55);
  add('stone', SPHERE, [1.25, 5.25, 0], 0.55, 0.5, 0.55);
  add('stone', BOX, [-1.15, 4.1, 0.35], 0.5, 1.8, 0.5, 0.25);
  add('stone', BOX, [1.15, 4.1, 0.35], 0.5, 1.8, 0.5, 0.25);
  add('stone', BOX, [0, 6.05, 0.05], 0.95, 1.0, 0.95);
  add('stone', CONE(6), [0, 5.2, 0.62], 0.62, 1.9, 0.4, Math.PI);
  add('gold', HEMI, [0, 6.45, 0.05], 0.62, 0.55, 0.62);
  add('gold', CONE(6), [-0.75, 6.85, 0.05], 0.12, 0.8, 0.12, 0, 0.7);
  add('gold', CONE(6), [0.75, 6.85, 0.05], 0.12, 0.8, 0.12, 0, -0.7);
  add('stoneDark', CYL(6), [0, 2.5, 1.05], 0.13, 3.6, 0.13);
  add('stoneDark', BOX, [0, 0.95, 1.05], 1.1, 0.7, 0.62);
  add('window', BOX, [-0.2, 6.1, 0.49], 0.12, 0.06, 0.04);
  add('window', BOX, [0.2, 6.1, 0.49], 0.12, 0.06, 0.04);
}

function sentinels(w: WorldBuild) {
  const a = toWorld(RAIL[3][0], RAIL[3][1], RAIL_DECK);
  const b = toWorld(RAIL[4][0], RAIL[4][1], RAIL_DECK);
  const t = 0.22;
  const cx = a.x + (b.x - a.x) * t, cz = a.z + (b.z - a.z) * t;
  const dx = b.x - a.x, dz = b.z - a.z;
  const len = Math.hypot(dx, dz);
  const nx = -dz / len, nz = dx / len;
  let first: THREE.Vector3 | null = null;
  for (const side of [-1, 1]) {
    const sx = cx + nx * 3.4 * side, sz = cz + nz * 3.4 * side;
    const g = w.field.groundAtWorld(sx, sz);
    const base = new THREE.Vector3(sx, g, sz);
    dwarfStatue(w, base, side * 0.3);
    const br = new THREE.Vector3(sx + nx * 1.9 * side + dx / len * 1.6, g, sz + nz * 1.9 * side + dz / len * 1.6);
    w.B.add('stoneDark', CYL(8, 0.35, 0.22), M(br.x, br.y + 0.7, br.z, 0, 1, 1.4, 1));
    w.B.add('iron', CYL(10, 0.55, 0.3), M(br.x, br.y + 1.55, br.z, 0, 1, 0.4, 1));
    w.emitters.push({ kind: 'flame', pos: new THREE.Vector3(br.x, br.y + 1.8, br.z), rate: 14, spread: 0.25, tag: 'statue' });
    w.glows.push({ pos: new THREE.Vector3(br.x, br.y + 2.0, br.z), color: [1.0, 0.55, 0.15], size: 4.5, alpha: 0.55, phase: 0.4 + side * 0.2 });
    if (!first) first = new THREE.Vector3(sx, g + 4, sz);
  }
  w.lights.push({ key: 'statue', pos: new THREE.Vector3(cx, RAIL_DECK + 1.5, cz), color: '#ffa94a', intensity: 40, distance: 18, flicker: 0.3 });
  if (first) w.anchors.statues = toMap(cx, w.field.groundAtWorld(cx, cz) + 3, cz);
}

function archBridge(w: WorldBuild, a: Pt, b: Pt, rise: number, width: number, tag: string) {
  const A = w.field.place(a[0], a[1]);
  const Bw = w.field.place(b[0], b[1]);
  const base = Math.max(A.y, Bw.y) - 0.2;
  const dx = Bw.x - A.x, dz = Bw.z - A.z;
  const len = Math.hypot(dx, dz);
  const ry = Math.atan2(-dz, dx);
  const nx = -dz / len, nz = dx / len;
  const n = 9;
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, tm = (t0 + t1) / 2;
    const y0 = base + Math.sin(t0 * Math.PI) * rise, y1 = base + Math.sin(t1 * Math.PI) * rise;
    const ym = (y0 + y1) / 2;
    const pitch = Math.atan2(y1 - y0, len / n);
    const cx = A.x + dx * tm, cz = A.z + dz * tm;
    w.B.add('stone', BOX, M(cx, ym - 0.35, cz, ry, len / n + 0.12, 0.7, width, 0, pitch));
    for (const side of [-1, 1]) {
      w.B.add('stoneDark', BOX, M(cx + nx * (width / 2) * side, ym + 0.2, cz + nz * (width / 2) * side, ry, len / n + 0.12, 0.45, 0.2, 0, pitch));
    }
  }
  const under = new THREE.TorusGeometry(len * 0.36, 0.3, 6, 14, Math.PI);
  w.B.add('stoneDark', under, M(A.x + dx / 2, base - 0.6 - len * 0.36 + rise * 0.9, A.z + dz / 2, ry, 1, 0.55, width * 1.2));
  under.dispose();
  for (const [P, s] of [[A, -1], [Bw, 1]] as Array<[THREE.Vector3, number]>) {
    for (const side of [-1, 1]) {
      const px = P.x + nx * (width / 2) * side - (dx / len) * 0.2 * s, pz = P.z + nz * (width / 2) * side - (dz / len) * 0.2 * s;
      w.B.add('stoneDark', BOX, M(px, base + 0.55, pz, ry, 0.35, 1.3, 0.35));
      lantern(w, new THREE.Vector3(px, base + 1.35, pz), 1.5, AMBER, px + pz);
    }
  }
  const mid = new THREE.Vector3(A.x + dx / 2, base + rise, A.z + dz / 2);
  w.anchors[tag] = toMap(mid.x, mid.y, mid.z);
}

function mushroomGrove(w: WorldBuild, cpx: number, cpy: number, count: number, scale: number, seed: number) {
  for (let i = 0; i < count; i++) {
    const a = rand(seed + i * 3.1) * Math.PI * 2;
    const r = Math.sqrt(rand(seed + i * 5.3)) * 0.045 * scale;
    const px = cpx + (Math.cos(a) * r) / ASPECT;
    const py = cpy + Math.sin(a) * r;
    const hit: FlowHit = { d: 0, level: 0, hw: 0, along: 0 };
    nearestOnFlow(px, py, RIVER, hit);
    if (hit.d < hit.hw * 1.25) continue;
    const b = w.field.place(px, py);
    const h = (0.9 + rand(seed + i * 7.7) * 2.6) * scale;
    const capR = (0.5 + rand(seed + i * 2.2) * 0.9) * scale;
    const lean = (rand(seed + i) - 0.5) * 0.3;
    w.B.add('stem', CYL(8, 0.55, 0.8), M(b.x, b.y + h / 2, b.z, 0, capR * 0.32, h, capR * 0.32, lean, lean * 0.5));
    const cap = rand(seed + i * 9.9) > 0.45 ? 'mushViolet' : 'mushCyan';
    w.B.add(cap, HEMI, M(b.x + Math.sin(lean * 0.5) * h * 0.3, b.y + h - 0.05, b.z + lean * h * 0.3, 0, capR, capR * 0.55, capR));
    w.B.add('stem', CYL(14), M(b.x + Math.sin(lean * 0.5) * h * 0.3, b.y + h - 0.06, b.z + lean * h * 0.3, 0, capR * 0.95, 0.06, capR * 0.95));
  }
}

function crystalCluster(w: WorldBuild, cpx: number, cpy: number, count: number, scale: number, mat: MatKey, seed: number) {
  const c = w.field.place(cpx, cpy);
  w.B.add('basalt', SPHERE, M(c.x, c.y - 0.2, c.z, 0, 1.8 * scale, 0.8 * scale, 1.5 * scale));
  for (let i = 0; i < count; i++) {
    const a = rand(seed + i * 4.4) * Math.PI * 2;
    const r = rand(seed + i * 1.9) * 1.4 * scale;
    const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
    const g = w.field.groundAtWorld(x, z);
    const h = (1.2 + rand(seed + i * 6.1) * 2.8) * scale * (1 - r / (2.4 * scale));
    const rad = (0.22 + rand(seed + i * 8.3) * 0.25) * scale;
    const tx = Math.cos(a) * 0.45 * (r / scale), tz = Math.sin(a) * 0.45 * (r / scale);
    w.B.add(mat, CYL(6), M(x, g + h / 2, z, a, rad, h, rad, tz, -tx));
    w.B.add(mat, CONE(6), M(x + Math.sin(-tx) * h * 0.5, g + h + rad * 0.9 - Math.abs(tx) * h * 0.1, z + Math.sin(tz) * h * 0.5, a, rad, rad * 1.8, rad, tz, -tx));
  }
}

function basin(w: WorldBuild) {
  const pc = [0.4, 0.835];
  for (let i = 0; i < 9; i++) {
    const a = -0.3 + (i / 8) * Math.PI * 1.3 + Math.PI * 0.85;
    const r = 0.15;
    const px = pc[0] + (Math.cos(a) * r) / ASPECT;
    const py = pc[1] + Math.sin(a) * r * 0.75;
    const b = w.field.place(px, py);
    const h = 2.2 + rand(i * 3.3) * 1.8;
    w.B.add('basalt', BOX, M(b.x, b.y + h / 2 - 0.4, b.z, rand(i) * 3, 0.7, h, 0.5, (rand(i + 1) - 0.5) * 0.25, (rand(i + 2) - 0.5) * 0.25));
    if (i % 3 === 1) w.B.add('rune', BOX, M(b.x, b.y + h * 0.55, b.z + 0.27, rand(i) * 3, 0.12, 0.6, 0.04));
  }
  // Andvari's cursed gold hoard glinting beside the falls
  const hoard = w.field.place(0.352, 0.79);
  w.B.add('gold', CONE(10), M(hoard.x, hoard.y + 0.35, hoard.z, 0, 1.3, 0.75, 1.0));
  for (let i = 0; i < 10; i++) {
    w.B.add('gold', CYL(10), M(hoard.x + (rand(i) - 0.5) * 2.6, hoard.y + 0.06, hoard.z + (rand(i + 5) - 0.5) * 2, 0, 0.2, 0.05, 0.2, rand(i) * 0.5));
  }
  w.B.add('crystalGold', OCTA, M(hoard.x, hoard.y + 0.95, hoard.z, 0.5, 0.25, 0.4, 0.25));
  w.emitters.push({ kind: 'sparkle', pos: new THREE.Vector3(hoard.x, hoard.y + 0.6, hoard.z), rate: 3, spread: 1.0, tag: 'gold' });
  mushroomGrove(w, 0.255, 0.93, 6, 0.75, 503);
  mushroomGrove(w, 0.5, 0.955, 5, 0.7, 501);
  const pool = toWorld(0.4, 0.83, RIVER[12][2]);
  w.lights.push({ key: 'falls', pos: pool.clone().add(new THREE.Vector3(0, 3, 0)), color: '#46e0ff', intensity: 35, distance: 20, flicker: 0.05 });
  for (let i = 0; i < 3; i++) w.emitters.push({ kind: 'mist', pos: toWorld(0.415 + (i - 1) * 0.012, 0.778, RIVER[11][2] + 0.4), rate: 3, spread: 1.0 });
  w.anchors.falls = toMap(pool.x, pool.y, pool.z);
  zone(w, 0.4, 0.82, 0.085);
}

function lavaCliff(w: WorldBuild) {
  const p = w.field.place(0.085, 0.53, 1.5);
  w.lights.push({ key: 'lava', pos: p.clone().add(new THREE.Vector3(1.5, 1.5, 1)), color: '#ff5414', intensity: 60, distance: 22, flicker: 0.25 });
  for (const [px, py] of [[0.05, 0.47], [0.085, 0.525], [0.085, 0.565], [0.098, 0.605]] as Pt[]) {
    w.emitters.push({ kind: 'embers', pos: w.field.place(px, py, 0.3), rate: 3, spread: 0.6, tag: 'lava' });
  }
  for (let i = 0; i < 9; i++) {
    const b = w.field.place(0.1 + rand(i * 2.9) * 0.04, 0.5 + rand(i * 1.3) * 0.11);
    w.B.add('basalt', CONE(5), M(b.x, b.y + 0.8, b.z, rand(i) * 3, 0.4 + rand(i + 3) * 0.3, 1.6 + rand(i + 4) * 1.6, 0.4, (rand(i + 5) - 0.5) * 0.3));
  }
  w.anchors.lava = toMap(p.x, p.y, p.z);
  zone(w, 0.085, 0.53, 0.05);
}

function camp(w: WorldBuild) {
  for (const [px, py, r] of [[0.15, 0.575, 0.4], [0.178, 0.598, -0.3], [0.142, 0.615, 0.9]] as Array<[number, number, number]>) {
    const b = w.field.place(px, py);
    w.B.add('cloth', CONE(4), M(b.x, b.y + 0.8, b.z, r, 1.3, 1.6, 1.1));
    w.B.add('woodDark', CYL(5), M(b.x, b.y + 1.0, b.z, 0, 0.05, 2.0, 0.05));
  }
  const f = w.field.place(0.163, 0.6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    w.B.add('basalt', SPHERE, M(f.x + Math.cos(a) * 0.45, f.y + 0.08, f.z + Math.sin(a) * 0.45, 0, 0.16, 0.12, 0.16));
  }
  w.emitters.push({ kind: 'flame', pos: new THREE.Vector3(f.x, f.y + 0.2, f.z), rate: 16, spread: 0.18, tag: 'camp' });
  w.emitters.push({ kind: 'smoke', pos: new THREE.Vector3(f.x, f.y + 1.0, f.z), rate: 1.2, spread: 0.1 });
  w.lights.push({ key: 'camp', pos: new THREE.Vector3(f.x, f.y + 1.4, f.z), color: '#ff9a40', intensity: 22, distance: 12, flicker: 0.4 });
  zone(w, 0.16, 0.595, 0.045);
}

function towns(w: WorldBuild) {
  const clusters: Array<{ x0: number; x1: number; y0: number; y1: number; n: number; seed: number }> = [
    { x0: 0.37, x1: 0.5, y0: 0.29, y1: 0.47, n: 16, seed: 1000 },
    { x0: 0.59, x1: 0.72, y0: 0.86, y1: 0.99, n: 10, seed: 2000 }
  ];
  const hit: FlowHit = { d: 0, level: 0, hw: 0, along: 0 };
  for (const c of clusters) {
    let placed = 0;
    for (let tries = 0; tries < c.n * 8 && placed < c.n; tries++) {
      const px = c.x0 + rand(c.seed + tries * 3.7) * (c.x1 - c.x0);
      const py = c.y0 + rand(c.seed + tries * 5.1) * (c.y1 - c.y0);
      if (blocked(w, px, py, 0.026)) continue;
      nearestOnFlow(px, py, RIVER, hit);
      if (hit.d < hit.hw * 1.7) continue;
      nearestOnFlow(px, py, CANAL, hit);
      if (hit.d < hit.hw * 1.8) continue;
      if (distToLine(px, py, RAIL) < 0.035) continue;
      const b = w.field.place(px, py);
      const wd = 2.0 + rand(c.seed + tries) * 1.2;
      gableHouse(w, b, (rand(c.seed + tries * 9) - 0.5) * 1.4, wd, wd * (0.7 + rand(tries) * 0.3), 1.6 + rand(tries * 3) * 1.0, rand(tries * 7) > 0.5 ? 'slate' : 'shingle', rand(tries * 11) > 0.4 ? 'stone' : 'wood', c.seed + tries);
      zone(w, px, py, 0.022);
      placed++;
    }
  }
  for (const [px, py] of [[0.36, 0.43], [0.44, 0.38], [0.48, 0.32], [0.62, 0.5], [0.69, 0.73], [0.83, 0.77], [0.12, 0.55], [0.66, 0.88]] as Pt[]) {
    if (!blocked(w, px, py, 0.008)) lampPost(w, px, py, px * 31 + py);
  }
}

function blocked(w: WorldBuild, px: number, py: number, r: number): boolean {
  for (const [zx, zy, zr] of w.zones) {
    if (Math.hypot((px - zx) * ASPECT, py - zy) < zr + r) return true;
  }
  return false;
}

/** Instanced boulders, stalagmites & glowing fungus scattered across the cavern floor. */
function scatter(w: WorldBuild, nodes: ReadonlyArray<Pt>) {
  const hit: FlowHit = { d: 0, level: 0, hw: 0, along: 0 };
  const ok = (px: number, py: number, pad: number) => {
    if (blocked(w, px, py, pad)) return false;
    for (const n of nodes) if (Math.hypot((px - n[0]) * ASPECT, py - n[1]) < 0.06) return false;
    nearestOnFlow(px, py, RIVER, hit);
    if (hit.d < hit.hw * 1.35) return false;
    nearestOnFlow(px, py, CANAL, hit);
    if (hit.d < hit.hw * 1.4) return false;
    if (distToLine(px, py, RAIL) < 0.02) return false;
    return true;
  };
  const boulderGeo = new THREE.IcosahedronGeometry(1, 1);
  const pos = boulderGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const k = 1 + vnoise(x * 2.1 + 5, y * 2.1 + z * 1.7, 7) * 0.28;
    pos.setXYZ(i, x * k, y * k * 0.72, z * k);
  }
  boulderGeo.computeVertexNormals();
  const stalGeo = new THREE.ConeGeometry(1, 1, 7, 3);
  stalGeo.translate(0, 0.5, 0);
  const sp = stalGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i);
    const k = 1 + vnoise(x * 3 + y * 5, z * 3, 13) * 0.25;
    sp.setXYZ(i, x * k, y, z * k);
  }
  stalGeo.computeVertexNormals();

  const boulders: THREE.Matrix4[] = [];
  const stals: THREE.Matrix4[] = [];
  const shrooms: Array<[number, number]> = [];
  for (let i = 0; i < 900 && boulders.length < 300; i++) {
    const px = -0.05 + rand(i * 1.37 + 0.5) * 1.1;
    const py = -0.05 + rand(i * 2.71 + 0.3) * 1.1;
    if (!ok(px, py, 0.01)) continue;
    const b = w.field.place(px, py);
    const s = 0.3 + Math.pow(rand(i * 3.3), 2) * 1.3;
    boulders.push(M(b.x, b.y + s * 0.15, b.z, rand(i) * 6, s * (0.8 + rand(i + 1) * 0.5), s, s * (0.8 + rand(i + 2) * 0.5), rand(i + 3) * 0.4, rand(i + 4) * 0.4));
  }
  for (let i = 0; i < 1400 && stals.length < 200; i++) {
    const px = -0.05 + rand(i * 4.13 + 0.7) * 1.1;
    const py = -0.08 + rand(i * 3.17 + 0.9) * 1.1;
    const t = { h: 0 } as { h: number };
    t.h = w.field.heightAt(px, py);
    const wallBias = t.h > 5 ? 0.85 : 0.22;
    if (rand(i * 7.7) > wallBias) continue;
    if (!ok(px, py, 0.012)) continue;
    const b = w.field.place(px, py);
    const hgt = 1.0 + Math.pow(rand(i * 5.5), 2) * 4.5;
    const r = hgt * (0.16 + rand(i * 6.6) * 0.1);
    stals.push(M(b.x, b.y - 0.3, b.z, rand(i) * 6, r, hgt, r, (rand(i + 7) - 0.5) * 0.15, (rand(i + 8) - 0.5) * 0.15));
  }
  for (let i = 0; i < 1200 && shrooms.length < 16; i++) {
    const px = rand(i * 9.1 + 0.2);
    const py = 0.1 + rand(i * 8.3 + 0.4) * 0.9;
    nearestOnFlow(px, py, RIVER, hit);
    const nearWater = hit.d < hit.hw * 3.2 && hit.d > hit.hw * 1.4;
    if (!nearWater || !ok(px, py, 0.01)) continue;
    shrooms.push([px, py]);
  }
  const mk = (geo: THREE.BufferGeometry, mat: THREE.Material, list: THREE.Matrix4[]) => {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((m, i) => im.setMatrixAt(i, m));
    im.castShadow = true;
    im.receiveShadow = true;
    w.root.add(im);
  };
  mk(boulderGeo, w.mats.rock, boulders);
  mk(stalGeo, w.mats.rock, stals);
  shrooms.forEach(([px, py], i) => mushroomGrove(w, px, py, 3, 0.38, 7000 + i * 13));
  crystalCluster(w, 0.968, 0.68, 6, 0.6, 'crystalCyan', 801);
  crystalCluster(w, 0.035, 0.75, 6, 0.65, 'crystalViolet', 803);
  crystalCluster(w, 0.63, 0.07, 5, 0.6, 'crystalCyan', 805);
}

/** Assemble every architectural set-piece into the build context (yields between set-pieces). */
export function* buildStructures(w: WorldBuild, nodes: ReadonlyArray<Pt>): Generator<void, void> {
  nidavellir(w);
  yield;
  ivaldi(w);
  sindri(w);
  waterwheel(w);
  yield;
  quarry(w);
  dvalin(w);
  yield;
  viaduct(w);
  trainCars(w);
  sentinels(w);
  yield;
  basin(w);
  lavaCliff(w);
  camp(w);
  archBridge(w, [0.792, 0.79], [0.845, 0.79], 1.4, 2.0, 'canalBridge');
  archBridge(w, [0.512, 0.158], [0.59, 0.168], 1.8, 1.9, 'upperBridge');
  // Fungal grove & quartz vein landmarks
  mushroomGrove(w, 0.502, 0.452, 9, 0.8, 301);
  w.lights.push({ key: 'mushroom', pos: w.field.place(0.502, 0.452, 3), color: '#a55cff', intensity: 26, distance: 15, flicker: 0.05 });
  w.emitters.push({ kind: 'spores', pos: w.field.place(0.502, 0.452, 2.0), rate: 6, spread: 2.2, tag: 'mushroom' });
  w.anchors.mushroom = toMap(...(w.field.place(0.502, 0.452, 1.5).toArray() as [number, number, number]));
  zone(w, 0.502, 0.452, 0.05);
  crystalCluster(w, 0.592, 0.3, 11, 1.0, 'crystalCyan', 401);
  crystalCluster(w, 0.612, 0.325, 5, 0.6, 'crystalCyan', 403);
  w.lights.push({ key: 'crystal', pos: w.field.place(0.595, 0.3, 3.5), color: '#3fd2ff', intensity: 38, distance: 18, flicker: 0.04 });
  w.emitters.push({ kind: 'sparkle', pos: w.field.place(0.595, 0.3, 2.2), rate: 5, spread: 2.0, tag: 'crystal' });
  w.anchors.crystal = toMap(...(w.field.place(0.595, 0.3, 1.5).toArray() as [number, number, number]));
  zone(w, 0.595, 0.305, 0.05);
  yield;
  towns(w);
  yield;
  scatter(w, nodes);
}
