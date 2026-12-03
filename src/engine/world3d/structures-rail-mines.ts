import * as THREE from 'three'

import {
  AMBER,
  BOX,
  CONE,
  CYL,
  gableHouse,
  lantern,
  M,
  OCTA,
  SPHERE,
  type WorldBuild,
  zone,
} from './batch'
import {
  MAP_SH,
  MAP_W,
  QUARRY,
  QUARRY_RAIL,
  RAIL,
  RAIL_DECK,
  SIN_P,
  toMap,
  toWorld,
} from './layout'
import { rand } from './noise'

export { buildArchBridge, buildSentinels } from './structures-bridges'

export function buildViaduct(w: WorldBuild): void {
  const pts = RAIL.map(([px, py]) => toWorld(px, py, RAIL_DECK))
  const path: THREE.Vector3[] = []
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]
    const b = pts[i + 1]
    const dx = b.x - a.x
    const dz = b.z - a.z
    const len = Math.hypot(dx, dz)
    const ry = Math.atan2(-dz, dx)
    const ux = dx / len
    const uz = dz / len
    const nx = -uz
    const nz = ux
    const n = Math.max(1, Math.round(len / 3.6))
    const seg = len / n
    for (let k = 0; k < n; k++) {
      const cx = a.x + ux * seg * (k + 0.5)
      const cz = a.z + uz * seg * (k + 0.5)
      w.B.add('stone', BOX, M(cx, RAIL_DECK - 0.5, cz, ry, seg + 0.3, 1.0, 2.5))
      w.B.add('stoneDark', BOX, M(cx, RAIL_DECK - 1.0, cz, ry, seg + 0.3, 0.2, 2.75))
      for (const side of [-1, 1]) {
        w.B.add(
          'stone',
          BOX,
          M(
            cx + nx * 1.15 * side,
            RAIL_DECK + 0.28,
            cz + nz * 1.15 * side,
            ry,
            seg + 0.3,
            0.56,
            0.22,
          ),
        )
        w.B.add(
          'iron',
          BOX,
          M(
            cx + nx * 0.36 * side,
            RAIL_DECK + 0.1,
            cz + nz * 0.36 * side,
            ry,
            seg + 0.3,
            0.1,
            0.08,
          ),
        )
      }
      const sl = Math.floor(seg / 0.55)
      for (let j = 0; j < sl; j++) {
        const o = -seg / 2 + (j + 0.5) * (seg / sl)
        w.B.add('woodDark', BOX, M(cx + ux * o, RAIL_DECK + 0.02, cz + uz * o, ry, 0.22, 0.07, 1.1))
      }
      const gMid = w.field.groundAtWorld(cx, cz)
      const archR = seg / 2 - 0.45
      if (RAIL_DECK - 1.0 - gMid > archR * 0.6) {
        const arch = new THREE.TorusGeometry(archR, 0.42, 6, 14, Math.PI)
        w.B.add('stone', arch, M(cx, RAIL_DECK - 1.05 - archR * 0.92, cz, ry, 1, 1, 2.6))
        arch.dispose()
      }
      const px0 = a.x + ux * seg * k
      const pz0 = a.z + uz * seg * k
      const g0 = w.field.groundAtWorld(px0, pz0)
      const ph = RAIL_DECK - 1.0 - g0
      if (ph > 0.4) {
        w.B.add('stone', BOX, M(px0, g0 + ph / 2 - 1.5, pz0, ry, 1.0, ph + 3, 2.5))
        w.B.add('stoneDark', BOX, M(px0, g0 + 0.4, pz0, ry, 1.5, 1.6, 3.0))
      }
      if (k % 2 === 0) {
        lantern(
          w,
          new THREE.Vector3(px0 + nx * 1.2, RAIL_DECK + 0.95, pz0 + nz * 1.2),
          1.4,
          AMBER,
          k + i * 7,
        )
        w.B.add(
          'iron',
          BOX,
          M(px0 + nx * 1.2, RAIL_DECK + 0.6, pz0 + nz * 1.2, ry, 0.08, 0.7, 0.08),
        )
      }
    }
    path.push(a.clone())
  }
  path.push(pts[pts.length - 1].clone())
  const t0 = pts[0]
  const g = w.field.groundAtWorld(t0.x + 1.5, t0.z)
  w.B.add(
    'stoneDark',
    BOX,
    M(t0.x + 1.5, (g + RAIL_DECK) / 2 - 1, t0.z, 0, 4, RAIL_DECK - g + 2, 3.2),
  )
  gableHouse(
    w,
    new THREE.Vector3(t0.x + 2.2, RAIL_DECK, t0.z - 1.6),
    0,
    3.2,
    1.8,
    1.8,
    'slate',
    'stone',
    88,
    true,
  )
  w.anim.trainPath = path
  for (const [px, py] of RAIL) {
    zone(w, px, py, 0.03)
  }
}

export function buildTrainCars(w: WorldBuild): void {
  const cars: THREE.Group[] = []
  const { iron, crystalGold: gold, woodDark: wood, lamp, brick } = w.mats
  for (let c = 0; c < 4; c++) {
    const g = new THREE.Group()
    if (c === 0) {
      const body = new THREE.Mesh(CYL(12), iron)
      body.scale.set(0.42, 1.4, 0.42)
      body.rotation.z = Math.PI / 2
      body.position.set(0.15, 0.62, 0)
      g.add(body)
      const cab = new THREE.Mesh(BOX, brick)
      cab.scale.set(0.6, 0.8, 0.85)
      cab.position.set(-0.65, 0.75, 0)
      g.add(cab)
      const stack = new THREE.Mesh(CYL(8, 0.16, 0.11), iron)
      stack.scale.set(1, 0.6, 1)
      stack.position.set(0.6, 1.15, 0)
      g.add(stack)
      const lp = new THREE.Mesh(SPHERE, lamp)
      lp.scale.setScalar(0.12)
      lp.position.set(0.9, 0.62, 0)
      g.add(lp)
    } else {
      const tub = new THREE.Mesh(CYL(4, 0.72, 0.5), iron)
      tub.rotation.y = Math.PI / 4
      tub.scale.set(1.15, 0.6, 0.8)
      tub.position.y = 0.55
      g.add(tub)
      for (let k = 0; k < 4; k++) {
        const ore = new THREE.Mesh(OCTA, gold)
        ore.scale.setScalar(0.22 + rand(c * 9 + k) * 0.08)
        ore.position.set((k - 1.5) * 0.25, 0.9, (rand(k + c) - 0.5) * 0.3)
        ore.rotation.set(rand(k) * 3, rand(k + 1) * 3, 0)
        g.add(ore)
      }
    }
    const chassis = new THREE.Mesh(BOX, wood)
    chassis.scale.set(1.5, 0.14, 0.8)
    chassis.position.y = 0.2
    g.add(chassis)
    for (const sx of [-0.45, 0.45]) {
      for (const sz of [-0.36, 0.36]) {
        const wh = new THREE.Mesh(CYL(10), iron)
        wh.scale.set(0.16, 0.08, 0.16)
        wh.rotation.x = Math.PI / 2
        wh.position.set(sx, 0.16, sz)
        g.add(wh)
      }
    }
    g.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.castShadow = true
      }
    })
    w.root.add(g)
    cars.push(g)
  }
  w.anim.train = cars
}

export function buildQuarry(w: WorldBuild): void {
  const base = w.field.place(0.703, 0.205)
  const { x, z } = base
  const y = base.y
  w.B.add('woodDark', BOX, M(x, y + 0.2, z, 0, 2.6, 0.4, 2.6))
  for (const side of [-1, 1]) {
    w.B.add('wood', BOX, M(x + side * 0.55, y + 3.2, z, 0, 0.26, 6.4, 0.26, 0, side * 0.12))
    w.B.add('wood', BOX, M(x, y + 3.2, z + side * 0.55, 0, 0.26, 6.4, 0.26, side * -0.12, 0))
  }
  for (const hh of [1.6, 3.4, 5.0]) {
    w.B.add('woodDark', BOX, M(x, y + hh, z, 0.785, 1.4, 0.14, 0.14))
  }
  const boomLen = 7.5
  w.B.add('wood', BOX, M(x + boomLen / 2 - 1.2, y + 6.4, z, 0, boomLen, 0.3, 0.3, 0, 0.08))
  w.B.add('stoneDark', BOX, M(x - 1.6, y + 6.0, z, 0, 0.9, 0.9, 0.9))
  w.B.add('iron', CYL(10), M(x, y + 6.4, z, 0, 0.35, 0.35, 0.35, Math.PI / 2))
  const tip = new THREE.Vector3(x + boomLen - 1.4, y + 6.4 + Math.sin(0.08) * boomLen * 0.5, z)
  const rope = new THREE.Mesh(CYL(5), w.mats.iron)
  rope.scale.set(0.04, 1, 0.04)
  w.root.add(rope)
  const bucket = new THREE.Mesh(CYL(8, 0.45, 0.32), w.mats.iron)
  bucket.scale.set(1, 0.55, 1)
  bucket.castShadow = true
  w.root.add(bucket)
  w.anim.craneRope = rope
  w.anim.craneBucket = bucket
  w.anim.craneTip = tip
  lantern(w, new THREE.Vector3(x + 0.4, y + 6.9, z + 0.3), 1.6, AMBER, 77)
  zone(w, 0.703, 0.205, 0.04)

  for (let k = 1; k <= 3; k++) {
    const r = QUARRY.r * (1 - (k - 0.45) / 6)
    const count = 3 + (3 - k)
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + k * 0.7
      const px = QUARRY.px + (Math.cos(a) * r) / MAP_W
      const py = QUARRY.py + (Math.sin(a) * r * SIN_P) / MAP_SH
      lantern(w, w.field.place(px, py, 0.6), 0.9, AMBER, k * 20 + i)
    }
  }
  for (let i = 0; i < 7; i++) {
    const a = rand(i * 3.3) * Math.PI * 2
    const r = rand(i * 1.7) * QUARRY.r * 0.3
    const p = w.field.place(
      QUARRY.px + (Math.cos(a) * r) / MAP_W,
      QUARRY.py + (Math.sin(a) * r * SIN_P) / MAP_SH,
    )
    w.B.add('rock', CONE(7), M(p.x, p.y + 0.45, p.z, a, 0.9 + rand(i) * 0.5, 0.9, 0.9))
    for (let k = 0; k < 3; k++) {
      w.B.add(
        'crystalGold',
        OCTA,
        M(
          p.x + (rand(i + k) - 0.5),
          p.y + 0.6 + rand(k) * 0.3,
          p.z + (rand(i * k + 2) - 0.5),
          rand(k) * 3,
          0.16,
          0.24,
          0.16,
        ),
      )
    }
  }
  for (const [px, py, r] of [
    [0.71, 0.135, 0.3],
    [0.86, 0.125, -0.4],
    [0.895, 0.36, 0.8],
  ] as Array<[number, number, number]>) {
    gableHouse(w, w.field.place(px, py), r, 2.6, 2.0, 1.8, 'shingle', 'wood', px * 100, false)
  }

  const qp = QUARRY_RAIL.map(([px, py]) => w.field.place(px, py, 0.1))
  for (let i = 0; i < qp.length - 1; i++) {
    const a = qp[i]
    const b = qp[i + 1]
    const d = b.clone().sub(a)
    const len = Math.hypot(d.x, d.z)
    const ry = Math.atan2(-d.z, d.x)
    const pitch = Math.atan2(d.y, len)
    const mid = a.clone().add(b).multiplyScalar(0.5)
    for (const side of [-1, 1]) {
      w.B.add(
        'iron',
        BOX,
        M(
          mid.x + Math.sin(ry) * 0.3 * side,
          mid.y + 0.08,
          mid.z + Math.cos(ry) * 0.3 * side,
          ry,
          len + 0.1,
          0.08,
          0.07,
          0,
          pitch,
        ),
      )
    }
    const sl = Math.floor(len / 0.6)
    for (let j = 0; j < sl; j++) {
      const p = a.clone().lerp(b, (j + 0.5) / sl)
      w.B.add('woodDark', BOX, M(p.x, p.y, p.z, ry, 0.2, 0.06, 0.95))
    }
  }
  const portal = qp[0]
  w.B.add('tunnel', BOX, M(portal.x, portal.y + 0.9, portal.z - 0.4, 0.2, 1.6, 1.8, 0.6))
  w.B.add('woodDark', BOX, M(portal.x - 0.9, portal.y + 1.0, portal.z, 0.2, 0.26, 2.1, 0.26))
  w.B.add('woodDark', BOX, M(portal.x + 0.9, portal.y + 1.0, portal.z, 0.2, 0.26, 2.1, 0.26))
  w.B.add('woodDark', BOX, M(portal.x, portal.y + 2.1, portal.z, 0.2, 2.2, 0.3, 0.32))
  lantern(w, new THREE.Vector3(portal.x + 1.0, portal.y + 1.6, portal.z + 0.2), 1.5, AMBER, 91)
  const cart = new THREE.Group()
  const tub = new THREE.Mesh(CYL(4, 0.55, 0.4), w.mats.iron)
  tub.rotation.y = Math.PI / 4
  tub.scale.set(1, 0.55, 0.75)
  tub.position.y = 0.42
  cart.add(tub)
  for (let k = 0; k < 3; k++) {
    const ore = new THREE.Mesh(OCTA, w.mats.crystalGold)
    ore.scale.setScalar(0.17)
    ore.position.set((k - 1) * 0.22, 0.72, 0)
    cart.add(ore)
  }
  cart.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = true
    }
  })
  w.root.add(cart)
  w.anim.quarryCart = cart
  w.anim.quarryPath = qp
  const mid = qp[Math.floor(qp.length / 2)]
  w.anchors.quarryRail = toMap(mid.x, mid.y, mid.z)
  zone(w, 0.93, 0.2, 0.04)
}

export function buildDvalin(w: WorldBuild): void {
  const portals: Array<[number, number, number]> = [
    [0.874, 0.505, -0.55],
    [0.948, 0.458, -0.3],
  ]
  portals.forEach(([px, py, ry], i) => {
    const b = w.field.place(px, py)
    const c = Math.cos(ry)
    const s = Math.sin(ry)
    const f = (lx: number, ly: number, lz: number) =>
      new THREE.Vector3(b.x + lx * c + lz * s, b.y + ly, b.z - lx * s + lz * c)
    const tn = f(0, 1.1, -0.2)
    w.B.add('tunnel', BOX, M(tn.x, tn.y, tn.z, ry, 1.8, 2.2, 1.6))
    for (const sx of [-1, 1]) {
      const p = f(sx * 1.0, 1.25, 0.55)
      w.B.add('woodDark', BOX, M(p.x, p.y, p.z, ry, 0.3, 2.5, 0.3))
    }
    const l = f(0, 2.55, 0.55)
    w.B.add('woodDark', BOX, M(l.x, l.y, l.z, ry, 2.6, 0.34, 0.4))
    const sign = f(0, 3.0, 0.6)
    w.B.add('gold', BOX, M(sign.x, sign.y, sign.z, ry, 0.9, 0.5, 0.06))
    lantern(w, f(-1.2, 2.1, 0.8), 1.7, AMBER, 60 + i)
    lantern(w, f(1.2, 2.1, 0.8), 1.7, AMBER, 70 + i)
    for (let k = 0; k < 4; k++) {
      const p = f(0, 0.05, 1.0 + k * 0.8)
      const gH = w.field.groundAtWorld(p.x, p.z)
      w.B.add('woodDark', BOX, M(p.x, gH + 0.05, p.z, ry, 1.1, 0.07, 0.22))
      for (const sx of [-1, 1]) {
        const q = f(sx * 0.32, 0, 1.0 + k * 0.8)
        w.B.add('iron', BOX, M(q.x, gH + 0.13, q.z, ry, 0.07, 0.07, 0.82))
      }
    }
  })
  w.lights.push({
    key: 'dvalin',
    pos: w.field.place(0.905, 0.5, 3.5),
    color: '#ffb547',
    intensity: 55,
    distance: 22,
    flicker: 0.15,
  })
  const hb = w.field.place(0.93, 0.405)
  const { x, z } = hb
  const y = hb.y
  const H = 8.5
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      w.B.add(
        'woodDark',
        BOX,
        M(x + sx * 0.95, y + H / 2, z + sz * 0.95, 0, 0.26, H + 0.5, 0.26, sz * -0.07, sx * 0.07),
      )
    }
  }
  for (let k = 1; k <= 3; k++) {
    const hh = y + k * (H / 3.4)
    for (const sz of [-1, 1]) {
      w.B.add('woodDark', BOX, M(x, hh, z + sz * (0.95 - k * 0.12), 0, 2.0 - k * 0.24, 0.14, 0.14))
    }
    for (const sx of [-1, 1]) {
      w.B.add('woodDark', BOX, M(x + sx * (0.95 - k * 0.12), hh, z, 0, 0.14, 0.14, 2.0 - k * 0.24))
    }
  }
  w.B.add('wood', BOX, M(x, y + H + 0.2, z, 0, 1.6, 0.3, 1.6))
  w.B.add('tunnel', BOX, M(x, y + 0.05, z, 0, 1.3, 0.1, 1.3))
  const sheave = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.12, 6, 22), w.mats.iron)
  sheave.position.set(x, y + H + 1.2, z)
  sheave.castShadow = true
  w.root.add(sheave)
  const spokes = new THREE.Mesh(BOX, w.mats.iron)
  spokes.scale.set(1.8, 0.08, 0.08)
  sheave.add(spokes)
  const cage = new THREE.Mesh(BOX, w.mats.wood)
  cage.scale.set(0.9, 1.1, 0.9)
  cage.castShadow = true
  w.root.add(cage)
  const cageLamp = new THREE.Mesh(SPHERE, w.mats.lamp)
  cageLamp.scale.setScalar(0.14 / 0.9)
  cageLamp.position.set(0, 0.62, 0.55)
  cage.add(cageLamp)
  w.anim.sheave = sheave
  w.anim.cage = cage
  w.anim.cageTop = y + H - 0.8
  w.anim.cageBottom = y + 0.6
  cage.position.set(x, y + 3, z)
  const eng = w.field.place(0.955, 0.43)
  gableHouse(w, eng, -0.4, 2.6, 2.2, 2.0, 'slate', 'brick', 93, false)
  w.B.add('brick', CYL(8, 0.3, 0.4), M(eng.x + 0.6, eng.y + 3.6, eng.z - 0.4, 0, 1, 3.2, 1))
  w.emitters.push({
    kind: 'smoke',
    pos: new THREE.Vector3(eng.x + 0.6, eng.y + 5.3, eng.z - 0.4),
    rate: 2.5,
    spread: 0.15,
  })
  for (let i = 0; i < 18; i++) {
    const px = 0.865 + rand(i * 4.1) * 0.12
    const py = 0.44 + rand(i * 2.7) * 0.2
    const p = w.field.place(px, py, 0.1)
    w.B.add(
      'crystalGold',
      OCTA,
      M(
        p.x,
        p.y + 0.2,
        p.z,
        rand(i) * 3,
        0.14 + rand(i + 1) * 0.12,
        0.35 + rand(i + 2) * 0.3,
        0.14,
        rand(i + 3) - 0.5,
        rand(i + 4) - 0.5,
      ),
    )
  }
  w.anchors.dvalin = toMap(hb.x, hb.y, hb.z)
  zone(w, 0.91, 0.47, 0.08)
}
