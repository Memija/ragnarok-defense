import * as THREE from 'three'

import { AMBER, BOX, CONE, CYL, HEMI, lantern, M, SPHERE, type WorldBuild } from './batch'
import { type Pt, RAIL, RAIL_DECK, toMap, toWorld } from './layout'
import type { MatKey } from './materials'

function dwarfStatue(w: WorldBuild, base: THREE.Vector3, ry: number): void {
  const { x, z } = base
  const y = base.y
  const c = Math.cos(ry)
  const s = Math.sin(ry)
  const f = (lx: number, ly: number, lz: number): [number, number, number] => [
    x + lx * c + lz * s,
    y + ly,
    z - lx * s + lz * c,
  ]
  const add = (
    mat: MatKey,
    geo: THREE.BufferGeometry,
    l: [number, number, number],
    scale: [number, number, number],
    rot: [number, number] = [0, 0],
  ) => {
    const [px, py, pz] = f(l[0], l[1], l[2])
    w.B.add(mat, geo, M(px, py, pz, ry, scale[0], scale[1], scale[2], rot[0], rot[1]))
  }
  add('stoneDark', BOX, [0, 0.2, 0], [3.0, 2.4, 3.0])
  add('stone', BOX, [0, 1.55, 0], [2.6, 0.3, 2.6])
  add('stone', CYL(8, 0.95, 1.25), [0, 3.2, 0], [1, 3.0, 1])
  add('stone', BOX, [0, 5.05, 0], [2.5, 1.1, 1.35])
  add('stone', SPHERE, [-1.25, 5.25, 0], [0.55, 0.5, 0.55])
  add('stone', SPHERE, [1.25, 5.25, 0], [0.55, 0.5, 0.55])
  add('stone', BOX, [-1.15, 4.1, 0.35], [0.5, 1.8, 0.5], [0.25, 0])
  add('stone', BOX, [1.15, 4.1, 0.35], [0.5, 1.8, 0.5], [0.25, 0])
  add('stone', BOX, [0, 6.05, 0.05], [0.95, 1.0, 0.95])
  add('stone', CONE(6), [0, 5.2, 0.62], [0.62, 1.9, 0.4], [Math.PI, 0])
  add('gold', HEMI, [0, 6.45, 0.05], [0.62, 0.55, 0.62])
  add('gold', CONE(6), [-0.75, 6.85, 0.05], [0.12, 0.8, 0.12], [0, 0.7])
  add('gold', CONE(6), [0.75, 6.85, 0.05], [0.12, 0.8, 0.12], [0, -0.7])
  add('stoneDark', CYL(6), [0, 2.5, 1.05], [0.13, 3.6, 0.13])
  add('stoneDark', BOX, [0, 0.95, 1.05], [1.1, 0.7, 0.62])
  add('window', BOX, [-0.2, 6.1, 0.49], [0.12, 0.06, 0.04])
  add('window', BOX, [0.2, 6.1, 0.49], [0.12, 0.06, 0.04])
}

export function buildSentinels(w: WorldBuild): void {
  const a = toWorld(RAIL[3][0], RAIL[3][1], RAIL_DECK)
  const b = toWorld(RAIL[4][0], RAIL[4][1], RAIL_DECK)
  const t = 0.22
  const cx = a.x + (b.x - a.x) * t
  const cz = a.z + (b.z - a.z) * t
  const dx = b.x - a.x
  const dz = b.z - a.z
  const len = Math.hypot(dx, dz)
  const nx = -dz / len
  const nz = dx / len
  let first: THREE.Vector3 | null = null
  for (const side of [-1, 1]) {
    const sx = cx + nx * 3.4 * side
    const sz = cz + nz * 3.4 * side
    const g = w.field.groundAtWorld(sx, sz)
    dwarfStatue(w, new THREE.Vector3(sx, g, sz), side * 0.3)
    const br = new THREE.Vector3(
      sx + nx * 1.9 * side + (dx / len) * 1.6,
      g,
      sz + nz * 1.9 * side + (dz / len) * 1.6,
    )
    w.B.add('stoneDark', CYL(8, 0.35, 0.22), M(br.x, br.y + 0.7, br.z, 0, 1, 1.4, 1))
    w.B.add('iron', CYL(10, 0.55, 0.3), M(br.x, br.y + 1.55, br.z, 0, 1, 0.4, 1))
    w.emitters.push({
      kind: 'flame',
      pos: new THREE.Vector3(br.x, br.y + 1.8, br.z),
      rate: 14,
      spread: 0.25,
      tag: 'statue',
    })
    w.glows.push({
      pos: new THREE.Vector3(br.x, br.y + 2.0, br.z),
      color: [1.0, 0.55, 0.15],
      size: 4.5,
      alpha: 0.55,
      phase: 0.4 + side * 0.2,
    })
    if (!first) {
      first = new THREE.Vector3(sx, g + 4, sz)
    }
  }
  w.lights.push({
    key: 'statue',
    pos: new THREE.Vector3(cx, RAIL_DECK + 1.5, cz),
    color: '#ffa94a',
    intensity: 40,
    distance: 18,
    flicker: 0.3,
  })
  if (first) {
    w.anchors.statues = toMap(cx, w.field.groundAtWorld(cx, cz) + 3, cz)
  }
}

export function buildArchBridge(
  w: WorldBuild,
  a: Pt,
  b: Pt,
  rise: number,
  width: number,
  tag: string,
): void {
  const A = w.field.place(a[0], a[1])
  const Bw = w.field.place(b[0], b[1])
  const base = Math.max(A.y, Bw.y) - 0.2
  const dx = Bw.x - A.x
  const dz = Bw.z - A.z
  const len = Math.hypot(dx, dz)
  const ry = Math.atan2(-dz, dx)
  const nx = -dz / len
  const nz = dx / len
  const n = 9
  for (let i = 0; i < n; i++) {
    const t0 = i / n
    const t1 = (i + 1) / n
    const tm = (t0 + t1) / 2
    const y0 = base + Math.sin(t0 * Math.PI) * rise
    const y1 = base + Math.sin(t1 * Math.PI) * rise
    const ym = (y0 + y1) / 2
    const pitch = Math.atan2(y1 - y0, len / n)
    const cx = A.x + dx * tm
    const cz = A.z + dz * tm
    w.B.add('stone', BOX, M(cx, ym - 0.35, cz, ry, len / n + 0.12, 0.7, width, 0, pitch))
    for (const side of [-1, 1]) {
      w.B.add(
        'stoneDark',
        BOX,
        M(
          cx + nx * (width / 2) * side,
          ym + 0.2,
          cz + nz * (width / 2) * side,
          ry,
          len / n + 0.12,
          0.45,
          0.2,
          0,
          pitch,
        ),
      )
    }
  }
  const under = new THREE.TorusGeometry(len * 0.36, 0.3, 6, 14, Math.PI)
  w.B.add(
    'stoneDark',
    under,
    M(A.x + dx / 2, base - 0.6 - len * 0.36 + rise * 0.9, A.z + dz / 2, ry, 1, 0.55, width * 1.2),
  )
  under.dispose()
  for (const [P, s] of [
    [A, -1],
    [Bw, 1],
  ] as Array<[THREE.Vector3, number]>) {
    for (const side of [-1, 1]) {
      const px = P.x + nx * (width / 2) * side - (dx / len) * 0.2 * s
      const pz = P.z + nz * (width / 2) * side - (dz / len) * 0.2 * s
      w.B.add('stoneDark', BOX, M(px, base + 0.55, pz, ry, 0.35, 1.3, 0.35))
      lantern(w, new THREE.Vector3(px, base + 1.35, pz), 1.5, AMBER, px + pz)
    }
  }
  const mid = new THREE.Vector3(A.x + dx / 2, base + rise, A.z + dz / 2)
  w.anchors[tag] = toMap(mid.x, mid.y, mid.z)
}
