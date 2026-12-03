import * as THREE from 'three'

import {
  AMBER,
  BOX,
  CONE,
  CYL,
  gableHouse,
  lantern,
  M,
  merlonRing,
  OCTA,
  SPHERE,
  tower,
  wallRun,
  type WorldBuild,
  zone,
} from './batch'
import { ASPECT, MAP_SH, MAP_W, type Pt, SIN_P, toMap, toWorld, WATER_LEVEL } from './layout'
import { rand } from './noise'

function keep(w: WorldBuild, px: number, py: number): void {
  const b = w.field.place(px, py)
  const { x, z } = b
  const y = b.y
  w.B.add('stoneDark', BOX, M(x, y - 1, z, 0, 8.2, 3, 7.2))
  w.B.add('stone', BOX, M(x, y + 3, z, 0, 7.4, 6, 6.4))
  for (const [ox, oz] of [
    [-3.7, -3.2],
    [3.7, -3.2],
    [-3.7, 3.2],
    [3.7, 3.2],
  ]) {
    w.B.add('stoneDark', BOX, M(x + ox, y + 3.2, z + oz, 0, 1.3, 6.4, 1.3))
    tower(w, px + ox / MAP_W, py + (oz * SIN_P) / MAP_SH, 0.75, 8.2, 'copper', ox * 10 + oz)
  }
  for (let i = -2; i <= 2; i++) {
    w.B.add('stoneDark', BOX, M(x + i * 1.3, y + 2.6, z + 3.28, 0, 0.5, 5.2, 0.3))
    w.B.add('window', BOX, M(x + i * 1.3 + 0.62, y + 3.6, z + 3.24, 0, 0.32, 0.7, 0.06))
  }
  w.B.add('fire', BOX, M(x, y + 0.9, z + 3.24, 0, 1.3, 1.8, 0.06))
  w.B.add('stoneDark', BOX, M(x, y + 1.95, z + 3.35, 0, 1.9, 0.3, 0.3))
  w.B.add('stoneDark', BOX, M(x, y + 6.15, z, 0, 7.8, 0.3, 6.8))
  merlonRing(w, x, y + 6.6, z, 4.3, 22)
  w.B.add('stone', BOX, M(x, y + 8.2, z - 0.3, 0, 5.4, 4.2, 4.6))
  for (let i = -1; i <= 1; i++) {
    w.B.add('window', BOX, M(x + i * 1.5, y + 8.6, z + 2.0, 0, 0.36, 0.9, 0.06))
  }
  w.B.add('stoneDark', BOX, M(x, y + 10.4, z - 0.3, 0, 5.8, 0.3, 5.0))
  w.B.add('stone', BOX, M(x, y + 12, z - 0.5, 0, 3.8, 3.2, 3.4))
  w.B.add('window', BOX, M(x, y + 12.3, z + 1.23, 0, 0.5, 1.0, 0.06))
  w.B.add('copper', CONE(4), M(x, y + 15.7, z - 0.5, Math.PI / 4, 3.3, 4.2, 3.0))
  w.B.add('gold', SPHERE, M(x, y + 17.9, z - 0.5, 0, 0.3, 0.3, 0.3))
  w.B.add('gold', CONE(6), M(x, y + 18.8, z - 0.5, 0, 0.1, 1.6, 0.1))
  w.lights.push({
    key: 'keep',
    pos: new THREE.Vector3(x, y + 2.5, z + 5),
    color: '#ffb35a',
    intensity: 30,
    distance: 18,
    flicker: 0.1,
  })
  zone(w, px, py, 0.075)
}

function gatehouse(w: WorldBuild, px: number, py: number, ry: number): void {
  const b = w.field.place(px, py)
  const c = Math.cos(ry)
  const s = Math.sin(ry)
  const off = (lx: number, lz: number) =>
    new THREE.Vector3(b.x + lx * c + lz * s, b.y, b.z - lx * s + lz * c)
  w.B.add('stone', BOX, M(b.x, b.y + 2.5, b.z, ry, 3.4, 8, 2.6))
  const portal = off(0, 1.32)
  w.B.add('tunnel', BOX, M(portal.x, b.y + 1.3, portal.z, ry, 1.6, 2.6, 0.08))
  w.B.add('window', BOX, M(portal.x, b.y + 1.2, portal.z, ry, 1.3, 0.12, 0.1))
  for (let k = -2; k <= 2; k++) {
    const pp = off(k * 0.28, 1.36)
    w.B.add('iron', BOX, M(pp.x, b.y + 1.3, pp.z, ry, 0.06, 2.5, 0.06))
  }
  w.B.add('stoneDark', BOX, M(b.x, b.y + 5.1, b.z, ry, 3.8, 0.3, 3.0))
  for (let k = -1; k <= 1; k++) {
    const mp = off(k * 1.2, 1.25)
    w.B.add('stone', BOX, M(mp.x, b.y + 5.55, mp.z, ry, 0.55, 0.6, 0.4))
  }
  for (const side of [-1, 1]) {
    const t = off(side * 2.3, 0.2)
    const [tpx, tpy] = toMap(t.x, w.field.groundAtWorld(t.x, t.z), t.z)
    tower(w, tpx, tpy, 1.25, 6.8, 'copper', side * 5)
    const lp = off(side * 1.05, 1.5)
    lantern(w, new THREE.Vector3(lp.x, b.y + 3.0, lp.z), 2.0, AMBER, side)
    w.emitters.push({
      kind: 'flame',
      pos: new THREE.Vector3(lp.x, b.y + 3.1, lp.z),
      rate: 6,
      spread: 0.06,
    })
  }
  w.lights.push({
    key: 'gate',
    pos: off(0, 4),
    color: '#ffa94d',
    intensity: 45,
    distance: 20,
    flicker: 0.2,
  })
  w.anchors.gate = toMap(b.x, b.y, b.z)
}

export function buildNidavellir(w: WorldBuild): void {
  const poly: Pt[] = [
    [0.075, 0.215],
    [0.285, 0.185],
    [0.345, 0.35],
    [0.275, 0.475],
    [0.105, 0.47],
    [0.052, 0.34],
  ]
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    if (i === 2) {
      const g0: Pt = [a[0] + (b[0] - a[0]) * 0.6, a[1] + (b[1] - a[1]) * 0.6]
      const g1: Pt = [a[0] + (b[0] - a[0]) * 0.84, a[1] + (b[1] - a[1]) * 0.84]
      wallRun(w, a, g0, 3.6, 1.1)
      wallRun(w, g1, b, 3.6, 1.1)
    } else {
      wallRun(w, a, b, 3.6, 1.1)
    }
  }
  poly.forEach((p, i) =>
    tower(w, p[0], p[1], i === 2 || i === 3 ? 1.7 : 1.5, i === 1 ? 9 : 7.4, 'copper', i * 11),
  )
  const A = w.field.place(0.345, 0.35)
  const Bq = w.field.place(0.275, 0.475)
  gatehouse(w, 0.303, 0.425, Math.atan2(-(Bq.z - A.z), Bq.x - A.x) + Math.PI)
  keep(w, 0.165, 0.285)
  const hall = w.field.place(0.245, 0.262)
  gableHouse(w, hall, 0.12, 7.0, 3.4, 3.4, 'slate', 'stone', 71, false)
  for (let i = -1; i <= 1; i++) {
    w.B.add('stoneDark', BOX, M(hall.x + i * 2.2, hall.y + 1.4, hall.z + 1.85, 0.12, 0.5, 4.8, 0.4))
  }
  const spots: Array<[number, number, number]> = [
    [0.105, 0.405, 0.3],
    [0.135, 0.44, -0.2],
    [0.17, 0.425, 0.15],
    [0.09, 0.31, 1.4],
    [0.275, 0.33, 0.9],
    [0.27, 0.41, 0.4],
    [0.115, 0.36, 0.0],
  ]
  spots.forEach(([px, py, r], i) =>
    gableHouse(
      w,
      w.field.place(px, py),
      r,
      2.4 + rand(i) * 0.8,
      2.0 + rand(i + 9) * 0.6,
      1.9 + rand(i + 3) * 0.6,
      i % 2 ? 'slate' : 'shingle',
      'stone',
      100 + i,
    ),
  )
  zone(w, 0.2, 0.33, 0.2)
}

export function buildIvaldi(w: WorldBuild): void {
  const b = w.field.place(0.47, 0.198)
  const { x, z } = b
  const y = b.y
  w.B.add('stoneDark', CYL(8, 2.4, 2.8), M(x, y - 0.6, z, 0, 1, 2.2, 1))
  w.B.add('basalt', CYL(8, 1.25, 1.55), M(x, y + 5.3, z, Math.PI / 8, 1, 10.6, 1))
  for (const hh of [2.6, 5.6, 8.6]) {
    w.B.add(
      'rune',
      CYL(8, 1.46 - hh * 0.028, 1.46 - hh * 0.028),
      M(x, y + hh, z, Math.PI / 8, 1, 0.16, 1),
    )
  }
  for (let i = 0; i < 3; i++) {
    const a = -0.6 + i * 0.6
    w.B.add(
      'rune',
      BOX,
      M(x + Math.sin(a) * 1.42, y + 4.1 + i * 0.3, z + Math.cos(a) * 1.42, a, 0.16, 0.9, 0.06),
    )
  }
  w.B.add('stoneDark', CYL(8, 2.0, 1.4), M(x, y + 11, z, Math.PI / 8, 1, 0.8, 1))
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8
    w.B.add(
      'basalt',
      BOX,
      M(x + Math.sin(a) * 1.65, y + 12.3, z + Math.cos(a) * 1.65, a, 0.32, 2.0, 0.32),
    )
  }
  w.B.add('stoneDark', CYL(8, 1.5, 2.0), M(x, y + 13.45, z, Math.PI / 8, 1, 0.4, 1))
  const crystal = new THREE.Mesh(OCTA, w.mats.crystalViolet)
  crystal.scale.set(0.75, 1.5, 0.75)
  crystal.position.set(x, y + 12.4, z)
  w.root.add(crystal)
  w.anim.ivaldiCrystal = crystal
  w.anim.ivaldiBase = y + 12.4
  w.lights.push({
    key: 'ivaldi',
    pos: new THREE.Vector3(x, y + 12.4, z + 1),
    color: '#b26bff',
    intensity: 55,
    distance: 24,
    flicker: 0.05,
  })
  w.glows.push({
    pos: new THREE.Vector3(x, y + 12.4, z),
    color: [0.7, 0.35, 1.0],
    size: 7,
    alpha: 0.5,
    phase: 0.33,
  })
  w.emitters.push({
    kind: 'sparkle',
    pos: new THREE.Vector3(x, y + 12.4, z),
    rate: 4,
    spread: 1.6,
    tag: 'violet',
  })
  const hall = w.field.place(0.437, 0.228)
  gableHouse(w, hall, 0.35, 4.4, 3.0, 2.6, 'slate', 'stoneDark', 41, false)
  w.B.add('stoneDark', BOX, M(hall.x - 1.2, hall.y + 4.4, hall.z - 0.5, 0.35, 0.6, 2.4, 0.6))
  w.emitters.push({
    kind: 'smoke',
    pos: new THREE.Vector3(hall.x - 1.2, hall.y + 5.7, hall.z - 0.5),
    rate: 2,
    spread: 0.15,
  })
  w.emitters.push({
    kind: 'embers',
    pos: new THREE.Vector3(hall.x - 1.2, hall.y + 5.6, hall.z - 0.5),
    rate: 1.5,
    spread: 0.2,
    tag: 'violet',
  })
  zone(w, 0.465, 0.21, 0.07)
}

function furnace(w: WorldBuild, px: number, py: number): void {
  const b = w.field.place(px, py)
  const { x, z } = b
  const y = b.y
  w.B.add('stoneDark', BOX, M(x, y - 0.6, z, 0, 4.6, 2.6, 4.6))
  w.B.add('brick', CYL(12, 1.35, 2.05), M(x, y + 3.4, z, 0, 1, 6.8, 1))
  for (const hh of [1.4, 3.4, 5.4]) {
    const r = 2.05 - (hh / 6.8) * 0.7 + 0.05
    w.B.add('iron', CYL(16, r, r), M(x, y + hh, z, 0, 1, 0.22, 1))
  }
  w.B.add('stoneDark', CYL(12, 1.55, 1.45), M(x, y + 7.0, z, 0, 1, 0.5, 1))
  w.B.add('brick', CYL(10, 0.55, 0.65), M(x + 0.35, y + 9.6, z - 0.3, 0, 1, 5.2, 1))
  w.B.add('iron', CYL(10, 0.7, 0.7), M(x + 0.35, y + 12.25, z - 0.3, 0, 1, 0.3, 1))
  w.B.add('fire', CYL(10, 0.5, 0.5), M(x + 0.35, y + 12.42, z - 0.3, 0, 1, 0.05, 1))
  w.B.add('stoneDark', BOX, M(x, y + 1.15, z + 1.85, 0, 1.9, 2.0, 0.7))
  w.B.add('fire', BOX, M(x, y + 1.0, z + 2.22, 0, 1.2, 1.25, 0.06))
  w.emitters.push({
    kind: 'smoke',
    pos: new THREE.Vector3(x + 0.35, y + 12.6, z - 0.3),
    rate: 5,
    spread: 0.25,
    tag: 'forge',
  })
  w.emitters.push({
    kind: 'embers',
    pos: new THREE.Vector3(x + 0.35, y + 12.5, z - 0.3),
    rate: 4,
    spread: 0.3,
    tag: 'forge',
  })
  w.emitters.push({
    kind: 'flame',
    pos: new THREE.Vector3(x, y + 1.3, z + 2.3),
    rate: 10,
    spread: 0.4,
    tag: 'forge',
  })
}

export function buildSindri(w: WorldBuild): void {
  furnace(w, 0.692, 0.598)
  furnace(w, 0.756, 0.625)
  const hall = w.field.place(0.655, 0.66)
  gableHouse(w, hall, -0.35, 5.0, 3.2, 2.8, 'slate', 'brick', 61, false)
  w.B.add('brick', BOX, M(hall.x + 1.4, hall.y + 4.4, hall.z - 0.6, -0.35, 0.7, 2.6, 0.7))
  w.emitters.push({
    kind: 'smoke',
    pos: new THREE.Vector3(hall.x + 1.4, hall.y + 5.8, hall.z - 0.6),
    rate: 2.5,
    spread: 0.2,
    tag: 'forge',
  })
  const an = w.field.place(0.75, 0.712)
  w.B.add('stoneDark', CYL(8), M(an.x, an.y + 0.25, an.z, 0, 0.7, 0.5, 0.7))
  w.B.add('iron', BOX, M(an.x, an.y + 0.75, an.z, 0.4, 1.1, 0.35, 0.45))
  w.B.add(
    'iron',
    CONE(4),
    M(an.x + 0.75, an.y + 0.8, an.z - 0.3, 0.4, 0.2, 0.5, 0.2, 0, Math.PI / 2),
  )
  w.anim.anvil = new THREE.Vector3(an.x, an.y + 1.0, an.z)
  w.lights.push({
    key: 'forge',
    pos: new THREE.Vector3(an.x - 1.5, an.y + 3.5, an.z - 2.5),
    color: '#ff7a1f',
    intensity: 120,
    distance: 28,
    flicker: 0.35,
  })
  for (let i = 0; i < 4; i++) {
    const p = w.field.place(0.665 + rand(i * 7) * 0.035, 0.705 + rand(i * 3) * 0.03)
    w.B.add('basalt', CONE(7), M(p.x, p.y + 0.4, p.z, rand(i), 0.9, 0.9, 0.9))
  }
  for (let i = 0; i < 3; i++) {
    const p = w.field.place(0.785 + i * 0.008, 0.69)
    w.B.add('gold', BOX, M(p.x, p.y + 0.15, p.z, 0.3, 0.8, 0.28, 0.35))
    w.B.add('gold', BOX, M(p.x, p.y + 0.42, p.z, 0.3, 0.8, 0.28, 0.35))
  }
  zone(w, 0.72, 0.65, 0.09)
}

export function buildWaterwheel(w: WorldBuild): void {
  const water = toWorld(0.655, 0.458, WATER_LEVEL)
  const R = 2.35
  const center = water.clone().add(new THREE.Vector3(0, R - 0.45, 0))
  const g = new THREE.Group()
  g.position.copy(center)
  const wood = w.mats.wood
  const dark = w.mats.woodDark
  const iron = w.mats.iron
  for (const zz of [-0.5, 0.5]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.13, 6, 36), dark)
    rim.position.z = zz
    g.add(rim)
    const inner = new THREE.Mesh(new THREE.TorusGeometry(R * 0.55, 0.09, 6, 24), dark)
    inner.position.z = zz
    g.add(inner)
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    for (const zz of [-0.5, 0.5]) {
      const sp = new THREE.Mesh(BOX, wood)
      sp.scale.set(R * 2, 0.16, 0.14)
      sp.rotation.z = a
      sp.position.z = zz
      g.add(sp)
    }
  }
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2
    const pd = new THREE.Mesh(BOX, wood)
    pd.scale.set(0.6, 0.09, 1.15)
    pd.position.set(Math.cos(a) * (R - 0.15), Math.sin(a) * (R - 0.15), 0)
    pd.rotation.z = a
    g.add(pd)
  }
  const hub = new THREE.Mesh(CYL(10), iron)
  hub.scale.set(0.4, 1.4, 0.4)
  hub.rotation.x = Math.PI / 2
  g.add(hub)
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = true
      o.receiveShadow = true
    }
  })
  w.root.add(g)
  w.anim.wheel = g
  w.anim.wheelSpray = water.clone().add(new THREE.Vector3(0.6, 0.2, 0.3))
  w.B.add('iron', CYL(8), M(center.x, center.y, center.z - 2.2, 0, 0.16, 3.4, 0.16, Math.PI / 2))
  const house = w.field.place(0.658, 0.398)
  gableHouse(w, house, 0, 3.6, 3.0, 3.2, 'shingle', 'stone', 51, true)
  w.B.add('woodDark', BOX, M(center.x, center.y - 0.2, center.z - 1.1, 0, 0.5, R * 2 + 1.5, 0.5))
  w.anchors.wheel = toMap(center.x, center.y, center.z)
  zone(w, 0.655, 0.44, 0.065)

  const cis = w.field.place(0.742, 0.425)
  w.B.add('stoneDark', CYL(12), M(cis.x, cis.y + 2.4, cis.z, 0, 1.25, 6.8, 1.25))
  w.B.add('stone', CYL(12, 1.4, 1.4), M(cis.x, cis.y + 5.0, cis.z, 0, 1, 0.4, 1))
  const start = new THREE.Vector3(cis.x - 1.0, cis.y + 5.0, cis.z)
  const end = center.clone().add(new THREE.Vector3(0.9, R + 0.55, 0))
  const dir = end.clone().sub(start)
  const len = dir.length()
  const ry = Math.atan2(-dir.z, dir.x)
  const pitch = Math.asin(dir.y / len)
  const mid = start.clone().add(end).multiplyScalar(0.5)
  w.B.add('wood', BOX, M(mid.x, mid.y - 0.15, mid.z, ry, len, 0.14, 0.9, 0, pitch))
  for (const side of [-1, 1]) {
    const nx = Math.sin(ry) * 0.42 * side
    const nz = Math.cos(ry) * 0.42 * side
    w.B.add('wood', BOX, M(mid.x + nx, mid.y + 0.05, mid.z + nz, ry, len, 0.42, 0.08, 0, pitch))
  }
  const steps = Math.ceil(len / 2.2)
  const flumePts: THREE.Vector3[] = []
  for (let i = 0; i <= steps; i++) {
    const p = start.clone().lerp(end, i / steps)
    flumePts.push(p)
    if (i > 0 && i < steps) {
      const gH = w.field.groundAtWorld(p.x, p.z)
      const hh = p.y - gH
      w.B.add('woodDark', BOX, M(p.x, gH + hh / 2 - 1, p.z, ry, 0.2, hh + 2, 0.2, 0.18))
      w.B.add('woodDark', BOX, M(p.x, gH + hh / 2 - 1, p.z, ry, 0.2, hh + 2, 0.2, -0.18))
    }
  }
  w.anim.wheelSpray = water.clone().add(new THREE.Vector3(0.9, 0.3, 0.2))
  w.flume = flumePts
  let bestT = 0.5
  let bestD = Infinity
  for (let i = 0; i <= 40; i++) {
    const p = start.clone().lerp(end, i / 40)
    const [mx, my] = toMap(p.x, p.y, p.z)
    const d = Math.hypot((mx - 0.692) * ASPECT, my - 0.432)
    if (d < bestD) {
      bestD = d
      bestT = i / 40
    }
  }
  const sg = start.clone().lerp(end, bestT)
  for (const side of [-1, 1]) {
    const nx = Math.sin(ry) * 0.62 * side
    const nz = Math.cos(ry) * 0.62 * side
    w.B.add('woodDark', BOX, M(sg.x + nx, sg.y + 0.6, sg.z + nz, ry, 0.22, 1.7, 0.22))
  }
  w.B.add('woodDark', BOX, M(sg.x, sg.y + 1.45, sg.z, ry, 0.26, 0.22, 1.5))
  w.B.add('iron', BOX, M(sg.x, sg.y + 0.95, sg.z, ry, 0.08, 0.7, 0.95))
  w.B.add('iron', CYL(10), M(sg.x, sg.y + 1.75, sg.z, ry, 0.28, 0.08, 0.28))
  w.anchors.sluice = toMap(sg.x, sg.y, sg.z)
  w.emitters.push({
    kind: 'spray',
    pos: end.clone().add(new THREE.Vector3(0.2, -0.3, 0)),
    rate: 10,
    spread: 0.3,
    tag: 'flume',
  })
}
