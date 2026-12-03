import * as THREE from 'three'

import {
  blocked,
  BOX,
  CONE,
  crystalCluster,
  CYL,
  gableHouse,
  lampPost,
  M,
  mushroomGrove,
  OCTA,
  SPHERE,
  type WorldBuild,
  zone,
} from './batch'
import {
  ASPECT,
  CANAL,
  distToLine,
  type FlowHit,
  nearestOnFlow,
  type Pt,
  RAIL,
  RIVER,
  toMap,
  toWorld,
} from './layout'
import { rand, vnoise } from './noise'
import { buildIvaldi, buildNidavellir, buildSindri, buildWaterwheel } from './structures-citadel'
import {
  buildArchBridge,
  buildDvalin,
  buildQuarry,
  buildSentinels,
  buildTrainCars,
  buildViaduct,
} from './structures-rail-mines'

export {
  type AnimRefs,
  Batch,
  type EmitterSpec,
  type GlowSpec,
  type LightSpec,
  M,
  type WorldBuild,
} from './batch'

function buildBasin(w: WorldBuild): void {
  const pc = [0.4, 0.835]
  for (let i = 0; i < 9; i++) {
    const a = -0.3 + (i / 8) * Math.PI * 1.3 + Math.PI * 0.85
    const r = 0.15
    const px = pc[0] + (Math.cos(a) * r) / ASPECT
    const py = pc[1] + Math.sin(a) * r * 0.75
    const b = w.field.place(px, py)
    const h = 2.2 + rand(i * 3.3) * 1.8
    w.B.add(
      'basalt',
      BOX,
      M(
        b.x,
        b.y + h / 2 - 0.4,
        b.z,
        rand(i) * 3,
        0.7,
        h,
        0.5,
        (rand(i + 1) - 0.5) * 0.25,
        (rand(i + 2) - 0.5) * 0.25,
      ),
    )
    if (i % 3 === 1) {
      w.B.add('rune', BOX, M(b.x, b.y + h * 0.55, b.z + 0.27, rand(i) * 3, 0.12, 0.6, 0.04))
    }
  }
  const hoard = w.field.place(0.352, 0.79)
  w.B.add('gold', CONE(10), M(hoard.x, hoard.y + 0.35, hoard.z, 0, 1.3, 0.75, 1.0))
  for (let i = 0; i < 10; i++) {
    w.B.add(
      'gold',
      CYL(10),
      M(
        hoard.x + (rand(i) - 0.5) * 2.6,
        hoard.y + 0.06,
        hoard.z + (rand(i + 5) - 0.5) * 2,
        0,
        0.2,
        0.05,
        0.2,
        rand(i) * 0.5,
      ),
    )
  }
  w.B.add('crystalGold', OCTA, M(hoard.x, hoard.y + 0.95, hoard.z, 0.5, 0.25, 0.4, 0.25))
  w.emitters.push({
    kind: 'sparkle',
    pos: new THREE.Vector3(hoard.x, hoard.y + 0.6, hoard.z),
    rate: 3,
    spread: 1.0,
    tag: 'gold',
  })
  mushroomGrove(w, 0.255, 0.93, 6, 0.75, 503)
  mushroomGrove(w, 0.5, 0.955, 5, 0.7, 501)
  const pool = toWorld(0.4, 0.83, RIVER[12][2])
  w.lights.push({
    key: 'falls',
    pos: pool.clone().add(new THREE.Vector3(0, 3, 0)),
    color: '#46e0ff',
    intensity: 35,
    distance: 20,
    flicker: 0.05,
  })
  for (let i = 0; i < 3; i++) {
    w.emitters.push({
      kind: 'mist',
      pos: toWorld(0.415 + (i - 1) * 0.012, 0.778, RIVER[11][2] + 0.4),
      rate: 3,
      spread: 1.0,
    })
  }
  w.anchors.falls = toMap(pool.x, pool.y, pool.z)
  zone(w, 0.4, 0.82, 0.085)
}

function buildLavaCliff(w: WorldBuild): void {
  const p = w.field.place(0.085, 0.53, 1.5)
  w.lights.push({
    key: 'lava',
    pos: p.clone().add(new THREE.Vector3(1.5, 1.5, 1)),
    color: '#ff5414',
    intensity: 60,
    distance: 22,
    flicker: 0.25,
  })
  for (const [px, py] of [
    [0.05, 0.47],
    [0.085, 0.525],
    [0.085, 0.565],
    [0.098, 0.605],
  ] as Pt[]) {
    w.emitters.push({
      kind: 'embers',
      pos: w.field.place(px, py, 0.3),
      rate: 3,
      spread: 0.6,
      tag: 'lava',
    })
  }
  for (let i = 0; i < 9; i++) {
    const b = w.field.place(0.1 + rand(i * 2.9) * 0.04, 0.5 + rand(i * 1.3) * 0.11)
    w.B.add(
      'basalt',
      CONE(5),
      M(
        b.x,
        b.y + 0.8,
        b.z,
        rand(i) * 3,
        0.4 + rand(i + 3) * 0.3,
        1.6 + rand(i + 4) * 1.6,
        0.4,
        (rand(i + 5) - 0.5) * 0.3,
      ),
    )
  }
  w.anchors.lava = toMap(p.x, p.y, p.z)
  zone(w, 0.085, 0.53, 0.05)
}

function buildCamp(w: WorldBuild): void {
  for (const [px, py, r] of [
    [0.15, 0.575, 0.4],
    [0.178, 0.598, -0.3],
    [0.142, 0.615, 0.9],
  ] as Array<[number, number, number]>) {
    const b = w.field.place(px, py)
    w.B.add('cloth', CONE(4), M(b.x, b.y + 0.8, b.z, r, 1.3, 1.6, 1.1))
    w.B.add('woodDark', CYL(5), M(b.x, b.y + 1.0, b.z, 0, 0.05, 2.0, 0.05))
  }
  const f = w.field.place(0.163, 0.6)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    w.B.add(
      'basalt',
      SPHERE,
      M(f.x + Math.cos(a) * 0.45, f.y + 0.08, f.z + Math.sin(a) * 0.45, 0, 0.16, 0.12, 0.16),
    )
  }
  w.emitters.push({
    kind: 'flame',
    pos: new THREE.Vector3(f.x, f.y + 0.2, f.z),
    rate: 16,
    spread: 0.18,
    tag: 'camp',
  })
  w.emitters.push({
    kind: 'smoke',
    pos: new THREE.Vector3(f.x, f.y + 1.0, f.z),
    rate: 1.2,
    spread: 0.1,
  })
  w.lights.push({
    key: 'camp',
    pos: new THREE.Vector3(f.x, f.y + 1.4, f.z),
    color: '#ff9a40',
    intensity: 22,
    distance: 12,
    flicker: 0.4,
  })
  zone(w, 0.16, 0.595, 0.045)
}

function buildTowns(w: WorldBuild): void {
  const clusters: Array<{
    x0: number
    x1: number
    y0: number
    y1: number
    n: number
    seed: number
  }> = [
    { x0: 0.37, x1: 0.5, y0: 0.29, y1: 0.47, n: 16, seed: 1000 },
    { x0: 0.59, x1: 0.72, y0: 0.86, y1: 0.99, n: 10, seed: 2000 },
  ]
  const hit: FlowHit = { d: 0, level: 0, hw: 0, along: 0 }
  for (const c of clusters) {
    let placed = 0
    for (let tries = 0; tries < c.n * 8 && placed < c.n; tries++) {
      const px = c.x0 + rand(c.seed + tries * 3.7) * (c.x1 - c.x0)
      const py = c.y0 + rand(c.seed + tries * 5.1) * (c.y1 - c.y0)
      if (blocked(w, px, py, 0.026)) {
        continue
      }
      nearestOnFlow(px, py, RIVER, hit)
      if (hit.d < hit.hw * 1.7) {
        continue
      }
      nearestOnFlow(px, py, CANAL, hit)
      if (hit.d < hit.hw * 1.8) {
        continue
      }
      if (distToLine(px, py, RAIL) < 0.035) {
        continue
      }
      const b = w.field.place(px, py)
      const wd = 2.0 + rand(c.seed + tries) * 1.2
      gableHouse(
        w,
        b,
        (rand(c.seed + tries * 9) - 0.5) * 1.4,
        wd,
        wd * (0.7 + rand(tries) * 0.3),
        1.6 + rand(tries * 3) * 1.0,
        rand(tries * 7) > 0.5 ? 'slate' : 'shingle',
        rand(tries * 11) > 0.4 ? 'stone' : 'wood',
        c.seed + tries,
      )
      zone(w, px, py, 0.022)
      placed++
    }
  }
  for (const [px, py] of [
    [0.36, 0.43],
    [0.44, 0.38],
    [0.48, 0.32],
    [0.62, 0.5],
    [0.69, 0.73],
    [0.83, 0.77],
    [0.12, 0.55],
    [0.66, 0.88],
  ] as Pt[]) {
    if (!blocked(w, px, py, 0.008)) {
      lampPost(w, px, py, px * 31 + py)
    }
  }
}

function buildScatter(w: WorldBuild, nodes: ReadonlyArray<Pt>): void {
  const hit: FlowHit = { d: 0, level: 0, hw: 0, along: 0 }
  const ok = (px: number, py: number, pad: number): boolean => {
    if (blocked(w, px, py, pad)) {
      return false
    }
    for (const n of nodes) {
      if (Math.hypot((px - n[0]) * ASPECT, py - n[1]) < 0.06) {
        return false
      }
    }
    nearestOnFlow(px, py, RIVER, hit)
    if (hit.d < hit.hw * 1.35) {
      return false
    }
    nearestOnFlow(px, py, CANAL, hit)
    if (hit.d < hit.hw * 1.4) {
      return false
    }
    if (distToLine(px, py, RAIL) < 0.02) {
      return false
    }
    return true
  }
  const boulderGeo = new THREE.IcosahedronGeometry(1, 1)
  const pos = boulderGeo.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const k = 1 + vnoise(x * 2.1 + 5, y * 2.1 + z * 1.7, 7) * 0.28
    pos.setXYZ(i, x * k, y * k * 0.72, z * k)
  }
  boulderGeo.computeVertexNormals()
  const stalGeo = new THREE.ConeGeometry(1, 1, 7, 3)
  stalGeo.translate(0, 0.5, 0)
  const sp = stalGeo.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i)
    const y = sp.getY(i)
    const z = sp.getZ(i)
    const k = 1 + vnoise(x * 3 + y * 5, z * 3, 13) * 0.25
    sp.setXYZ(i, x * k, y, z * k)
  }
  stalGeo.computeVertexNormals()

  const boulders: THREE.Matrix4[] = []
  const stals: THREE.Matrix4[] = []
  const shrooms: Array<[number, number]> = []
  for (let i = 0; i < 900 && boulders.length < 300; i++) {
    const px = -0.05 + rand(i * 1.37 + 0.5) * 1.1
    const py = -0.05 + rand(i * 2.71 + 0.3) * 1.1
    if (!ok(px, py, 0.01)) {
      continue
    }
    const b = w.field.place(px, py)
    const s = 0.3 + Math.pow(rand(i * 3.3), 2) * 1.3
    boulders.push(
      M(
        b.x,
        b.y + s * 0.15,
        b.z,
        rand(i) * 6,
        s * (0.8 + rand(i + 1) * 0.5),
        s,
        s * (0.8 + rand(i + 2) * 0.5),
        rand(i + 3) * 0.4,
        rand(i + 4) * 0.4,
      ),
    )
  }
  for (let i = 0; i < 1400 && stals.length < 200; i++) {
    const px = -0.05 + rand(i * 4.13 + 0.7) * 1.1
    const py = -0.08 + rand(i * 3.17 + 0.9) * 1.1
    const h = w.field.heightAt(px, py)
    const wallBias = h > 5 ? 0.85 : 0.22
    if (rand(i * 7.7) > wallBias || !ok(px, py, 0.012)) {
      continue
    }
    const b = w.field.place(px, py)
    const hgt = 1.0 + Math.pow(rand(i * 5.5), 2) * 4.5
    const r = hgt * (0.16 + rand(i * 6.6) * 0.1)
    stals.push(
      M(
        b.x,
        b.y - 0.3,
        b.z,
        rand(i) * 6,
        r,
        hgt,
        r,
        (rand(i + 7) - 0.5) * 0.15,
        (rand(i + 8) - 0.5) * 0.15,
      ),
    )
  }
  for (let i = 0; i < 1200 && shrooms.length < 16; i++) {
    const px = rand(i * 9.1 + 0.2)
    const py = 0.1 + rand(i * 8.3 + 0.4) * 0.9
    nearestOnFlow(px, py, RIVER, hit)
    const nearWater = hit.d < hit.hw * 3.2 && hit.d > hit.hw * 1.4
    if (!nearWater || !ok(px, py, 0.01)) {
      continue
    }
    shrooms.push([px, py])
  }
  const mk = (geo: THREE.BufferGeometry, mat: THREE.Material, list: THREE.Matrix4[]) => {
    const im = new THREE.InstancedMesh(geo, mat, list.length)
    list.forEach((m, i) => im.setMatrixAt(i, m))
    im.castShadow = true
    im.receiveShadow = true
    w.root.add(im)
  }
  mk(boulderGeo, w.mats.rock, boulders)
  mk(stalGeo, w.mats.rock, stals)
  shrooms.forEach(([px, py], i) => mushroomGrove(w, px, py, 3, 0.38, 7000 + i * 13))
  crystalCluster(w, 0.968, 0.68, 6, 0.6, 'crystalCyan', 801)
  crystalCluster(w, 0.035, 0.75, 6, 0.65, 'crystalViolet', 803)
  crystalCluster(w, 0.63, 0.07, 5, 0.6, 'crystalCyan', 805)
}

export function* buildStructures(w: WorldBuild, nodes: ReadonlyArray<Pt>): Generator<void, void> {
  buildNidavellir(w)
  yield
  buildIvaldi(w)
  buildSindri(w)
  buildWaterwheel(w)
  yield
  buildQuarry(w)
  buildDvalin(w)
  yield
  buildViaduct(w)
  buildTrainCars(w)
  buildSentinels(w)
  yield
  buildBasin(w)
  buildLavaCliff(w)
  buildCamp(w)
  buildArchBridge(w, [0.792, 0.79], [0.845, 0.79], 1.4, 2.0, 'canalBridge')
  buildArchBridge(w, [0.512, 0.158], [0.59, 0.168], 1.8, 1.9, 'upperBridge')
  mushroomGrove(w, 0.502, 0.452, 9, 0.8, 301)
  w.lights.push({
    key: 'mushroom',
    pos: w.field.place(0.502, 0.452, 3),
    color: '#a55cff',
    intensity: 26,
    distance: 15,
    flicker: 0.05,
  })
  w.emitters.push({
    kind: 'spores',
    pos: w.field.place(0.502, 0.452, 2.0),
    rate: 6,
    spread: 2.2,
    tag: 'mushroom',
  })
  w.anchors.mushroom = toMap(
    ...(w.field.place(0.502, 0.452, 1.5).toArray() as [number, number, number]),
  )
  zone(w, 0.502, 0.452, 0.05)
  crystalCluster(w, 0.592, 0.3, 11, 1.0, 'crystalCyan', 401)
  crystalCluster(w, 0.612, 0.325, 5, 0.6, 'crystalCyan', 403)
  w.lights.push({
    key: 'crystal',
    pos: w.field.place(0.595, 0.3, 3.5),
    color: '#3fd2ff',
    intensity: 38,
    distance: 18,
    flicker: 0.04,
  })
  w.emitters.push({
    kind: 'sparkle',
    pos: w.field.place(0.595, 0.3, 2.2),
    rate: 5,
    spread: 2.0,
    tag: 'crystal',
  })
  w.anchors.crystal = toMap(
    ...(w.field.place(0.595, 0.3, 1.5).toArray() as [number, number, number]),
  )
  zone(w, 0.595, 0.305, 0.05)
  yield
  buildTowns(w)
  yield
  buildScatter(w, nodes)
}
