import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

import {
  ASPECT,
  type FlowHit,
  type HeightField,
  MAP_W,
  nearestOnFlow,
  type Pt,
  RIVER,
} from './layout'
import type { MatKey } from './materials'
import { rand } from './noise'

export const BOX = new THREE.BoxGeometry(1, 1, 1)
export const SPHERE = new THREE.SphereGeometry(1, 12, 8)
export const HEMI = new THREE.SphereGeometry(1, 18, 7, 0, Math.PI * 2, 0, Math.PI / 2)
export const OCTA = new THREE.OctahedronGeometry(1, 0)
export const GABLE = (() => {
  const s = new THREE.Shape()
  s.moveTo(-0.5, 0)
  s.lineTo(0.5, 0)
  s.lineTo(0, 1)
  s.closePath()
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false })
  g.translate(0, 0, -0.5)
  return g
})()

const cylCache = new Map<string, THREE.BufferGeometry>()
export function CYL(n: number, rt = 1, rb = 1): THREE.BufferGeometry {
  const k = `${n}|${rt}|${rb}`
  let g = cylCache.get(k)
  if (!g) {
    g = new THREE.CylinderGeometry(rt, rb, 1, n)
    cylCache.set(k, g)
  }
  return g
}

const coneCache = new Map<number, THREE.BufferGeometry>()
export function CONE(n: number): THREE.BufferGeometry {
  let g = coneCache.get(n)
  if (!g) {
    g = new THREE.ConeGeometry(1, 1, n)
    coneCache.set(n, g)
  }
  return g
}

const _e = new THREE.Euler()
const _q = new THREE.Quaternion()
const _p = new THREE.Vector3()
const _s = new THREE.Vector3()

export type MatrixArgs = [
  x: number,
  y: number,
  z: number,
  ry?: number,
  sx?: number,
  sy?: number,
  sz?: number,
  rx?: number,
  rz?: number,
]

export function M(...args: MatrixArgs): THREE.Matrix4 {
  const [x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0] = args
  _e.set(rx, ry, rz, 'YXZ')
  _q.setFromEuler(_e)
  return new THREE.Matrix4().compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz))
}

function boxUV(g: THREE.BufferGeometry, scale: number): void {
  const pos = g.attributes.position as THREE.BufferAttribute
  const nrm = g.attributes.normal as THREE.BufferAttribute
  const uv = new Float32Array(pos.count * 2)
  for (let i = 0; i < pos.count; i++) {
    const ax = Math.abs(nrm.getX(i))
    const ay = Math.abs(nrm.getY(i))
    const az = Math.abs(nrm.getZ(i))
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    let u: number
    let v: number
    if (ay >= ax && ay >= az) {
      u = x
      v = z
    } else if (ax >= az) {
      u = z
      v = y
    } else {
      u = x
      v = y
    }
    uv[i * 2] = u * scale
    uv[i * 2 + 1] = v * scale
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
}

export class Batch {
  private parts = new Map<MatKey, THREE.BufferGeometry[]>()

  add(key: MatKey, geo: THREE.BufferGeometry, m: THREE.Matrix4): void {
    const g = geo.index ? geo.toNonIndexed() : geo.clone()
    g.applyMatrix4(m)
    for (const name of Object.keys(g.attributes)) {
      if (name !== 'position' && name !== 'normal' && name !== 'uv') {
        g.deleteAttribute(name)
      }
    }
    if (!g.attributes.uv) {
      g.setAttribute(
        'uv',
        new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2),
      )
    }
    let list = this.parts.get(key)
    if (!list) {
      list = []
      this.parts.set(key, list)
    }
    list.push(g)
  }

  build(mats: Record<MatKey, THREE.Material>): THREE.Group {
    const group = new THREE.Group()
    const uvScale: Partial<Record<MatKey, number>> = {
      stone: 0.26,
      stoneDark: 0.26,
      brick: 0.34,
      basalt: 0.32,
      rock: 0.32,
      slate: 0.45,
      copper: 0.45,
      shingle: 0.45,
      wood: 0.5,
      woodDark: 0.5,
    }
    for (const [key, list] of this.parts) {
      const merged = mergeGeometries(list, false)
      if (!merged) {
        continue
      }
      boxUV(merged, uvScale[key] ?? 0.3)
      const mesh = new THREE.Mesh(merged, mats[key])
      const emissive =
        key === 'window' ||
        key === 'fire' ||
        key === 'lamp' ||
        key === 'rune' ||
        key === 'tunnel' ||
        key === 'ember'
      mesh.castShadow = !emissive
      mesh.receiveShadow = !emissive
      group.add(mesh)
      for (const g of list) {
        g.dispose()
      }
    }
    return group
  }
}

export interface LightSpec {
  key: string
  pos: THREE.Vector3
  color: string
  intensity: number
  distance: number
  flicker: number
}

export interface GlowSpec {
  pos: THREE.Vector3
  color: [number, number, number]
  size: number
  alpha: number
  phase: number
}

export interface EmitterSpec {
  kind: 'smoke' | 'embers' | 'flame' | 'mist' | 'spray' | 'spores' | 'sparkle' | 'sparks'
  pos: THREE.Vector3
  rate: number
  spread: number
  tag?: string
}

export interface AnimRefs {
  wheel: THREE.Group
  wheelSpray: THREE.Vector3
  train: THREE.Group[]
  trainPath: THREE.Vector3[]
  trainLengths: number[]
  craneRope: THREE.Mesh
  craneBucket: THREE.Mesh
  craneTip: THREE.Vector3
  quarryCart: THREE.Group
  quarryPath: THREE.Vector3[]
  sheave: THREE.Mesh
  cage: THREE.Mesh
  cageTop: number
  cageBottom: number
  ivaldiCrystal: THREE.Mesh
  ivaldiBase: number
  anvil: THREE.Vector3
}

export interface WorldBuild {
  field: HeightField
  B: Batch
  mats: Record<MatKey, THREE.Material>
  root: THREE.Group
  lights: LightSpec[]
  glows: GlowSpec[]
  emitters: EmitterSpec[]
  zones: Array<[number, number, number]>
  anchors: Record<string, Pt>
  anim: Partial<AnimRefs>
  flume: THREE.Vector3[]
}

export const AMBER: [number, number, number] = [1.0, 0.5, 0.14]

export function zone(w: WorldBuild, px: number, py: number, r: number): void {
  w.zones.push([px, py, r])
}

export function blocked(w: WorldBuild, px: number, py: number, r: number): boolean {
  for (const [zx, zy, zr] of w.zones) {
    if (Math.hypot((px - zx) * ASPECT, py - zy) < zr + r) {
      return true
    }
  }
  return false
}

export function lantern(
  w: WorldBuild,
  pos: THREE.Vector3,
  size = 1.6,
  color: [number, number, number] = AMBER,
  seed = 0,
): void {
  w.B.add('lamp', SPHERE, M(pos.x, pos.y, pos.z, 0, 0.14, 0.18, 0.14))
  w.glows.push({
    pos: pos.clone(),
    color,
    size: size * 0.6,
    alpha: 0.55,
    phase: 0.05 + rand(seed + pos.x * 3.1 + pos.z) * 0.95,
  })
}

export function lampPost(w: WorldBuild, px: number, py: number, seed: number): void {
  const b = w.field.place(px, py)
  w.B.add('woodDark', BOX, M(b.x, b.y + 0.9, b.z, 0, 0.14, 1.8, 0.14))
  w.B.add('iron', BOX, M(b.x + 0.18, b.y + 1.75, b.z, 0, 0.42, 0.08, 0.08))
  lantern(w, new THREE.Vector3(b.x + 0.36, b.y + 1.6, b.z), 1.5, AMBER, seed)
}

export type MerlonArgs = [
  w: WorldBuild,
  cx: number,
  y: number,
  cz: number,
  r: number,
  n: number,
  mat?: MatKey,
]

export function merlonRing(...args: MerlonArgs): void {
  const [w, cx, y, cz, r, n, mat = 'stone'] = args
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    w.B.add(mat, BOX, M(cx + Math.sin(a) * r, y, cz + Math.cos(a) * r, a, 0.5, 0.62, 0.38))
  }
}

export type TowerArgs = [
  w: WorldBuild,
  px: number,
  py: number,
  r: number,
  h: number,
  roof?: MatKey,
  seed?: number,
]

export function tower(...args: TowerArgs): void {
  const [w, px, py, r, h, roof = 'copper', seed = 0] = args
  const b = w.field.place(px, py)
  const { x, z } = b
  const y = b.y
  w.B.add('stoneDark', CYL(14), M(x, y - 1.2, z, 0, r * 1.18, 3.2, r * 1.18))
  w.B.add('stone', CYL(14), M(x, y + h / 2, z, 0, r, h, r))
  w.B.add('stoneDark', CYL(14), M(x, y + h * 0.42, z, 0, r * 1.04, 0.28, r * 1.04))
  w.B.add('stoneDark', CYL(14, 1.16, 1.0), M(x, y + h + 0.3, z, 0, r, 0.6, r))
  merlonRing(w, x, y + h + 0.88, z, r * 1.08, Math.max(8, Math.round(r * 7)))
  if (roof !== 'stone') {
    w.B.add(roof, CONE(14), M(x, y + h + 0.6 + r * 1.25, z, 0, r * 1.12, r * 2.5, r * 1.12))
    w.B.add('gold', SPHERE, M(x, y + h + 0.6 + r * 2.5 + 0.1, z, 0, 0.18, 0.18, 0.18))
    w.B.add('gold', CONE(6), M(x, y + h + 0.6 + r * 2.5 + 0.55, z, 0, 0.07, 0.8, 0.07))
  }
  for (let k = 0; k < 2; k++) {
    for (let j = -1; j <= 1; j++) {
      const a = j * 0.75 + (k ? 0.35 : 0) + (rand(seed + j) - 0.5) * 0.2
      const lit = rand(seed * 3 + k * 7 + j) > 0.28
      w.B.add(
        lit ? 'window' : 'tunnel',
        BOX,
        M(
          x + Math.sin(a) * r * 0.99,
          y + h * (0.55 + k * 0.22),
          z + Math.cos(a) * r * 0.99,
          a,
          0.22,
          0.46,
          0.1,
        ),
      )
    }
  }
  zone(w, px, py, (r / MAP_W) * ASPECT + 0.02)
}

export function wallRun(w: WorldBuild, a: Pt, b: Pt, h: number, thick: number): void {
  const A = w.field.place(a[0], a[1])
  const Bp = w.field.place(b[0], b[1])
  const dx = Bp.x - A.x
  const dz = Bp.z - A.z
  const len = Math.hypot(dx, dz)
  const ry = Math.atan2(-dz, dx)
  const ux = dx / len
  const uz = dz / len
  const n = Math.max(1, Math.ceil(len / 2.4))
  const seg = len / n
  for (let i = 0; i < n; i++) {
    const cx = A.x + ux * seg * (i + 0.5)
    const cz = A.z + uz * seg * (i + 0.5)
    const g = w.field.groundAtWorld(cx, cz)
    w.B.add('stone', BOX, M(cx, g + h / 2 - 1.6, cz, ry, seg + 0.04, h + 3.2, thick))
    w.B.add('stoneDark', BOX, M(cx, g + h, cz, ry, seg + 0.04, 0.3, thick * 1.2))
    const mc = Math.max(1, Math.floor(seg / 0.95))
    for (let k = 0; k < mc; k++) {
      const off = -seg / 2 + (k + 0.5) * (seg / mc)
      w.B.add(
        'stone',
        BOX,
        M(cx + ux * off, g + h + 0.45, cz + uz * off, ry, 0.5, 0.6, thick * 1.05),
      )
    }
    if (i % 2 === 0) {
      w.B.add(
        'stoneDark',
        BOX,
        M(
          cx - uz * thick * 0.55,
          g + h * 0.4,
          cz + ux * thick * 0.55,
          ry,
          0.55,
          h * 0.8 + 1.6,
          0.4,
        ),
      )
    }
  }
}

export type GableHouseArgs = [
  w: WorldBuild,
  b: THREE.Vector3,
  ry: number,
  wd: number,
  dp: number,
  h: number,
  roof: MatKey,
  body: MatKey,
  seed: number,
  chimney?: boolean,
]

export function gableHouse(...args: GableHouseArgs): void {
  const [w, b, ry, wd, dp, h, roof, body, seed, chimney = true] = args
  const c = Math.cos(ry)
  const s = Math.sin(ry)
  const loc = (lx: number, lz: number): [number, number] => [
    b.x + lx * c + lz * s,
    b.z - lx * s + lz * c,
  ]
  w.B.add(body, BOX, M(b.x, b.y + h / 2 - 1.2, b.z, ry, wd, h + 2.4, dp))
  w.B.add('woodDark', BOX, M(b.x, b.y + h - 0.08, b.z, ry, wd + 0.08, 0.16, dp + 0.08))
  w.B.add(roof, GABLE, M(b.x, b.y + h, b.z, ry, wd * 1.16, wd * 0.62, dp * 1.12))
  const [dx, dz] = loc(0, dp / 2 + 0.02)
  w.B.add('woodDark', BOX, M(dx, b.y + 0.55, dz, ry, 0.5, 1.1, 0.08))
  const lit = rand(seed * 1.7) > 0.25
  const [w1x, w1z] = loc(-wd * 0.28, dp / 2 + 0.03)
  const [w2x, w2z] = loc(wd * 0.28, dp / 2 + 0.03)
  w.B.add(lit ? 'window' : 'tunnel', BOX, M(w1x, b.y + h * 0.62, w1z, ry, 0.26, 0.32, 0.06))
  w.B.add(
    rand(seed * 2.3) > 0.4 ? 'window' : 'tunnel',
    BOX,
    M(w2x, b.y + h * 0.62, w2z, ry, 0.26, 0.32, 0.06),
  )
  if (chimney) {
    const [cx, cz] = loc(wd * 0.25, -dp * 0.2)
    w.B.add('stoneDark', BOX, M(cx, b.y + h + wd * 0.45, cz, ry, 0.34, 1.1, 0.34))
    if (rand(seed * 5.1) > 0.55) {
      w.emitters.push({
        kind: 'smoke',
        pos: new THREE.Vector3(cx, b.y + h + wd * 0.45 + 0.6, cz),
        rate: 0.8,
        spread: 0.1,
        tag: 'house',
      })
    }
  }
}

export function mushroomGrove(
  w: WorldBuild,
  cpx: number,
  cpy: number,
  count: number,
  scale: number,
  seed: number,
): void {
  for (let i = 0; i < count; i++) {
    const a = rand(seed + i * 3.1) * Math.PI * 2
    const r = Math.sqrt(rand(seed + i * 5.3)) * 0.045 * scale
    const px = cpx + (Math.cos(a) * r) / ASPECT
    const py = cpy + Math.sin(a) * r
    const hit: FlowHit = { d: 0, level: 0, hw: 0, along: 0 }
    nearestOnFlow(px, py, RIVER, hit)
    if (hit.d < hit.hw * 1.25) {
      continue
    }
    const b = w.field.place(px, py)
    const h = (0.9 + rand(seed + i * 7.7) * 2.6) * scale
    const capR = (0.5 + rand(seed + i * 2.2) * 0.9) * scale
    const lean = (rand(seed + i) - 0.5) * 0.3
    w.B.add(
      'stem',
      CYL(8, 0.55, 0.8),
      M(b.x, b.y + h / 2, b.z, 0, capR * 0.32, h, capR * 0.32, lean, lean * 0.5),
    )
    const cap = rand(seed + i * 9.9) > 0.45 ? 'mushViolet' : 'mushCyan'
    w.B.add(
      cap,
      HEMI,
      M(
        b.x + Math.sin(lean * 0.5) * h * 0.3,
        b.y + h - 0.05,
        b.z + lean * h * 0.3,
        0,
        capR,
        capR * 0.55,
        capR,
      ),
    )
    w.B.add(
      'stem',
      CYL(14),
      M(
        b.x + Math.sin(lean * 0.5) * h * 0.3,
        b.y + h - 0.06,
        b.z + lean * h * 0.3,
        0,
        capR * 0.95,
        0.06,
        capR * 0.95,
      ),
    )
  }
}

export type CrystalClusterArgs = [
  w: WorldBuild,
  cpx: number,
  cpy: number,
  count: number,
  scale: number,
  mat: MatKey,
  seed: number,
]

export function crystalCluster(...args: CrystalClusterArgs): void {
  const [w, cpx, cpy, count, scale, mat, seed] = args
  const c = w.field.place(cpx, cpy)
  w.B.add('basalt', SPHERE, M(c.x, c.y - 0.2, c.z, 0, 1.8 * scale, 0.8 * scale, 1.5 * scale))
  for (let i = 0; i < count; i++) {
    const a = rand(seed + i * 4.4) * Math.PI * 2
    const r = rand(seed + i * 1.9) * 1.4 * scale
    const x = c.x + Math.cos(a) * r
    const z = c.z + Math.sin(a) * r
    const g = w.field.groundAtWorld(x, z)
    const h = (1.2 + rand(seed + i * 6.1) * 2.8) * scale * (1 - r / (2.4 * scale))
    const rad = (0.22 + rand(seed + i * 8.3) * 0.25) * scale
    const tx = Math.cos(a) * 0.45 * (r / scale)
    const tz = Math.sin(a) * 0.45 * (r / scale)
    w.B.add(mat, CYL(6), M(x, g + h / 2, z, a, rad, h, rad, tz, -tx))
    w.B.add(
      mat,
      CONE(6),
      M(
        x + Math.sin(-tx) * h * 0.5,
        g + h + rad * 0.9 - Math.abs(tx) * h * 0.1,
        z + Math.sin(tz) * h * 0.5,
        a,
        rad,
        rad * 1.8,
        rad,
        tz,
        -tx,
      ),
    )
  }
}
