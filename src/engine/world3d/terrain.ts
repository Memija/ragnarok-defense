/**
 * Sculpted cavern terrain mesh (height, strata, moss, paving, AO baked into vertex colors)
 * plus flowing water / waterfall / lava ribbons that follow the carved channels.
 */
import * as THREE from 'three'

import {
  ASPECT,
  CANAL,
  FALLS_FROM,
  FALLS_TO,
  type FlowPt,
  HeightField,
  LAVA,
  RIVER,
  sampleTerrain,
  type TerrainSample,
  toWorld,
} from './layout'
import { fbm, lerp, smooth } from './noise'

const COLS = 400
const ROWS = 320

const C = (hex: string) => new THREE.Color(hex)
const PAL = {
  rockA: C('#8c8174'),
  rockB: C('#6b6158'),
  cliffA: C('#4d4743'),
  cliffB: C('#332f2d'),
  moss: C('#4d6b45'),
  mossDark: C('#2c3d2d'),
  basin: C('#3e4d40'),
  paving: C('#a1978a'),
  cobble: C('#716a61'),
  ochre: C('#b08050'),
  rust: C('#8a523a'),
  road: C('#a8916e'),
  char: C('#2a1c18'),
  ember: C('#8a2e12'),
  mountain: C('#5f5751'),
}

/** Sculpts the terrain incrementally (yields between row bands) and returns the height field & mesh. */
export function* buildTerrainSteps(
  material: THREE.Material,
): Generator<void, { field: HeightField; mesh: THREE.Mesh }> {
  const s: TerrainSample = {
    h: 0,
    river: 0,
    riverHw: 0,
    canal: 0,
    canalHw: 0,
    basin: 0,
    quarry: 0,
    plateau: 0,
    lava: 0,
    road: 0,
    mountain: 0,
    yard: 0,
    wall: 0,
  }
  const N = COLS * ROWS
  const heights = new Float32Array(N)
  const mask = new Float32Array(N * 11)
  const x0 = -0.09,
    x1 = 1.09,
    y0 = -0.12,
    y1 = 1.14
  for (let r = 0; r < ROWS; r++) {
    if ((r & 7) === 7) {
      yield
    }
    const py = y0 + ((y1 - y0) * r) / (ROWS - 1)
    for (let c = 0; c < COLS; c++) {
      const px = x0 + ((x1 - x0) * c) / (COLS - 1)
      sampleTerrain(px, py, s)
      const i = r * COLS + c
      heights[i] = s.h
      const m = i * 11
      mask[m] = s.river / Math.max(1e-4, s.riverHw)
      mask[m + 1] = s.canal / Math.max(1e-4, s.canalHw)
      mask[m + 2] = s.basin
      mask[m + 3] = s.quarry
      mask[m + 4] = s.plateau
      mask[m + 5] = s.lava
      mask[m + 6] = s.road
      mask[m + 7] = s.mountain
      mask[m + 8] = s.yard
      mask[m + 9] = s.wall
    }
  }
  const field = new HeightField(COLS, ROWS, heights)

  const pos = new Float32Array(N * 3)
  const uv = new Float32Array(N * 2)
  const v = new THREE.Vector3()
  for (let r = 0; r < ROWS; r++) {
    const py = y0 + ((y1 - y0) * r) / (ROWS - 1)
    for (let c = 0; c < COLS; c++) {
      const px = x0 + ((x1 - x0) * c) / (COLS - 1)
      const i = r * COLS + c
      toWorld(px, py, heights[i], v)
      pos[i * 3] = v.x
      pos[i * 3 + 1] = v.y
      pos[i * 3 + 2] = v.z
      uv[i * 2] = v.x * 0.24
      uv[i * 2 + 1] = v.z * 0.24
    }
  }
  const idx = new Uint32Array((COLS - 1) * (ROWS - 1) * 6)
  let k = 0
  for (let r = 0; r < ROWS - 1; r++) {
    for (let c = 0; c < COLS - 1; c++) {
      const a = r * COLS + c,
        b = a + 1,
        d = a + COLS,
        e = d + 1
      idx[k++] = a
      idx[k++] = d
      idx[k++] = b
      idx[k++] = b
      idx[k++] = d
      idx[k++] = e
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geo.setIndex(new THREE.BufferAttribute(idx, 1))
  geo.computeVertexNormals()
  yield

  const nrm = geo.attributes.normal as THREE.BufferAttribute
  const col = new Float32Array(N * 3)
  const tmp = new THREE.Color()
  const tmp2 = new THREE.Color()
  for (let r = 0; r < ROWS; r++) {
    if ((r & 15) === 15) {
      yield
    }
    const py = y0 + ((y1 - y0) * r) / (ROWS - 1)
    for (let c = 0; c < COLS; c++) {
      const px = x0 + ((x1 - x0) * c) / (COLS - 1)
      const i = r * COLS + c
      const m = i * 11
      const h = heights[i]
      const u = px * ASPECT
      const ny = Math.abs(nrm.getY(i))
      const slope = 1 - ny
      const n1 = fbm(u * 6, py * 6, 3, 301) * 0.5 + 0.5
      const n2 = fbm(u * 26, py * 26, 2, 305) * 0.5 + 0.5
      tmp.copy(PAL.rockB).lerp(PAL.rockA, n1)
      const strata = 0.5 + 0.5 * Math.sin(h * 2.4 + fbm(u * 4, py * 4, 2, 303) * 2.6)
      tmp2.copy(PAL.cliffB).lerp(PAL.cliffA, strata)
      tmp.lerp(tmp2, smooth(0.3, 0.72, slope))
      tmp.lerp(PAL.cliffB, mask[m + 9] * 0.3)
      tmp.lerp(PAL.mountain, mask[m + 7] * 0.35)
      const wet = Math.max(smooth(2.7, 1.15, mask[m]), smooth(2.6, 1.15, mask[m + 1]))
      const mossN = fbm(u * 15, py * 15, 3, 307) * 0.5 + 0.5
      tmp2.copy(PAL.mossDark).lerp(PAL.moss, mossN)
      tmp.lerp(tmp2, wet * 0.78 * (1 - slope * 0.4))
      tmp.lerp(PAL.basin, mask[m + 2] * 0.55 * (1 - slope) * (0.6 + mossN * 0.4))
      tmp2.copy(PAL.cobble).lerp(PAL.paving, n2)
      tmp.lerp(tmp2, mask[m + 4] * (1 - slope) * 0.85)
      tmp.lerp(tmp2, mask[m + 8] * (1 - slope) * 0.7)
      tmp2.copy(PAL.rust).lerp(PAL.ochre, strata * 0.7 + n2 * 0.3)
      tmp.lerp(tmp2, mask[m + 3] * 0.8)
      tmp.lerp(PAL.road, mask[m + 6] * 0.75 * (1 - slope))
      tmp.lerp(PAL.char, mask[m + 5] * 0.85)
      tmp.lerp(PAL.ember, Math.pow(mask[m + 5], 4) * 0.7)
      // Cheap ambient occlusion from local concavity
      let avg = 0,
        cnt = 0
      for (const [dr, dc] of [
        [-3, 0],
        [3, 0],
        [0, -3],
        [0, 3],
        [-2, -2],
        [2, 2],
        [-2, 2],
        [2, -2],
      ]) {
        const rr = r + dr,
          cc = c + dc
        if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) {
          continue
        }
        avg += heights[rr * COLS + cc]
        cnt++
      }
      const cav = cnt ? avg / cnt - h : 0
      const ao = Math.max(0.5, Math.min(1.12, 1 - cav * 0.32))
      tmp.multiplyScalar(ao * lerp(0.92, 1.06, n2))
      col[i * 3] = tmp.r
      col[i * 3 + 1] = tmp.g
      col[i * 3 + 2] = tmp.b
    }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const mesh = new THREE.Mesh(geo, material)
  mesh.receiveShadow = true
  mesh.castShadow = true
  return { field, mesh }
}

/** Flat ribbon following a flow polyline in map space; u = across (0..1), v = along (world units). */
export function flowRibbon(
  pts: ReadonlyArray<FlowPt>,
  from: number,
  to: number,
  step: number,
  heightOf: (px: number, py: number, level: number) => number,
  widthScale = 1,
): THREE.BufferGeometry {
  const L: number[] = []
  const uv: number[] = []
  const vA = new THREE.Vector3(),
    vB = new THREE.Vector3()
  let along = 0
  let prev: THREE.Vector3 | null = null
  const samples: Array<[number, number, number, number, number, number]> = []
  for (let i = from; i < to; i++) {
    const a = pts[i],
      b = pts[i + 1]
    const segLen = Math.hypot((b[0] - a[0]) * ASPECT, b[1] - a[1])
    const n = Math.max(1, Math.ceil(segLen / step))
    for (let k = 0; k < n || (i === to - 1 && k === n); k++) {
      const t = k / n
      const px = a[0] + (b[0] - a[0]) * t
      const py = a[1] + (b[1] - a[1]) * t
      const lv = a[2] + (b[2] - a[2]) * t
      const hw = (a[3] + (b[3] - a[3]) * t) * widthScale
      // tangent from neighbouring polyline geometry (smooth)
      const ia = Math.max(0, i - (t < 0.5 ? 1 : 0))
      const ib = Math.min(pts.length - 1, i + 1 + (t >= 0.5 ? 1 : 0))
      let tx = (pts[ib][0] - pts[ia][0]) * ASPECT,
        ty = pts[ib][1] - pts[ia][1]
      const tl = Math.hypot(tx, ty) || 1
      tx /= tl
      ty /= tl
      samples.push([px, py, lv, hw, -ty, tx])
    }
  }
  for (const [px, py, lv, hw, nx, ny] of samples) {
    const lpx = px + (nx * hw) / ASPECT,
      lpy = py + ny * hw
    const rpx = px - (nx * hw) / ASPECT,
      rpy = py - ny * hw
    toWorld(lpx, lpy, heightOf(lpx, lpy, lv), vA)
    toWorld(rpx, rpy, heightOf(rpx, rpy, lv), vB)
    const mid = vA.clone().add(vB).multiplyScalar(0.5)
    if (prev) {
      along += mid.distanceTo(prev)
    }
    prev = mid
    L.push(vA.x, vA.y, vA.z, vB.x, vB.y, vB.z)
    uv.push(0, along, 1, along)
  }
  const idx: number[] = []
  const rows = L.length / 6
  for (let r = 0; r < rows - 1; r++) {
    const a = r * 2,
      b = a + 1,
      c = a + 2,
      d = a + 3
    idx.push(a, c, b, b, c, d)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(L, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** Simple ribbon through arbitrary world points (used for the timber flume stream). */
export function worldRibbon(points: THREE.Vector3[], halfWidth: number): THREE.BufferGeometry {
  const pos: number[] = []
  const uv: number[] = []
  let along = 0
  for (let i = 0; i < points.length; i++) {
    const p = points[i]
    const q = points[Math.min(points.length - 1, i + 1)]
    const o = points[Math.max(0, i - 1)]
    const dx = q.x - o.x,
      dz = q.z - o.z
    const l = Math.hypot(dx, dz) || 1
    const nx = -dz / l,
      nz = dx / l
    if (i > 0) {
      along += p.distanceTo(points[i - 1])
    }
    pos.push(
      p.x + nx * halfWidth,
      p.y,
      p.z + nz * halfWidth,
      p.x - nx * halfWidth,
      p.y,
      p.z - nz * halfWidth,
    )
    uv.push(0, along, 1, along)
  }
  const idx: number[] = []
  for (let r = 0; r < points.length - 1; r++) {
    const a = r * 2
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}

export interface WaterGeos {
  upper: THREE.BufferGeometry
  falls: THREE.BufferGeometry
  lower: THREE.BufferGeometry
  canal: THREE.BufferGeometry
  lava: THREE.BufferGeometry
}

export function buildWaterGeometry(field: HeightField): WaterGeos {
  const flat = (_px: number, _py: number, lv: number) => lv
  return {
    upper: flowRibbon(RIVER, 0, FALLS_FROM, 0.006, flat),
    falls: flowRibbon(
      RIVER,
      FALLS_FROM,
      FALLS_TO,
      0.004,
      (px, py, lv) => Math.max(lv, field.heightAt(px, py) + 0.12),
      0.95,
    ),
    lower: flowRibbon(RIVER, FALLS_TO, RIVER.length - 1, 0.006, flat),
    canal: flowRibbon(CANAL, 0, CANAL.length - 1, 0.006, flat),
    lava: flowRibbon(
      LAVA,
      0,
      LAVA.length - 1,
      0.004,
      (px, py) => field.heightAt(px, py) + 0.35,
      1.0,
    ),
  }
}
