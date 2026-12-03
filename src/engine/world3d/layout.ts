/**
 * Svartalfheim world layout.
 *
 * The 3D world is sculpted in "map space" (px, py in 0..1 — the same normalized coordinates the
 * MapMenu uses for strongholds, landmarks and the campaign route). Every surface point is lifted
 * into 3D so that, seen through the fixed-pitch orthographic map camera, it projects exactly back
 * onto its (px, py). That keeps 2D UI overlays perfectly glued to the living 3D terrain while the
 * world itself has genuine height, lighting and shadows.
 */
import * as THREE from 'three'

import { fbm, lerp, ridged, smooth } from './noise'

export const PITCH = (52 * Math.PI) / 180
export const SIN_P = Math.sin(PITCH)
export const COS_P = Math.cos(PITCH)
/** World units spanning map width (px 0..1). */
export const MAP_W = 100
/** Screen-space world units spanning map height (py 0..1). */
export const MAP_SH = (100 * 768) / 1376
export const ASPECT = 1376 / 768

export type Pt = [number, number]
/** [px, py, surfaceLevel, halfWidth (in py units)] */
export type FlowPt = [number, number, number, number]

export const WATER_LEVEL = 0.3
export const POOL_LEVEL = -6.5

export const RIVER: FlowPt[] = [
  [0.552, -0.12, WATER_LEVEL, 0.03],
  [0.555, 0.03, WATER_LEVEL, 0.032],
  [0.562, 0.115, WATER_LEVEL, 0.034],
  [0.53, 0.205, WATER_LEVEL, 0.036],
  [0.524, 0.305, WATER_LEVEL, 0.038],
  [0.548, 0.398, WATER_LEVEL, 0.04],
  [0.556, 0.495, WATER_LEVEL, 0.042],
  [0.526, 0.568, WATER_LEVEL, 0.042],
  [0.478, 0.628, WATER_LEVEL, 0.042],
  [0.44, 0.668, WATER_LEVEL, 0.04],
  [0.428, 0.69, WATER_LEVEL - 0.15, 0.038],
  [0.415, 0.775, POOL_LEVEL, 0.05],
  [0.4, 0.83, POOL_LEVEL, 0.08],
  [0.37, 0.9, POOL_LEVEL, 0.058],
  [0.354, 0.96, POOL_LEVEL, 0.05],
  [0.342, 1.16, POOL_LEVEL, 0.045],
]
/** Index range of the waterfall drop inside RIVER. */
export const FALLS_FROM = 10
export const FALLS_TO = 11

export const CANAL: FlowPt[] = [
  [0.546, 0.425, WATER_LEVEL, 0.03],
  [0.585, 0.44, WATER_LEVEL, 0.025],
  [0.622, 0.449, WATER_LEVEL, 0.025],
  [0.655, 0.458, WATER_LEVEL, 0.026],
  [0.712, 0.5, WATER_LEVEL, 0.026],
  [0.768, 0.594, WATER_LEVEL, 0.026],
  [0.82, 0.69, WATER_LEVEL, 0.026],
  [0.814, 0.785, WATER_LEVEL, 0.026],
  [0.862, 0.852, WATER_LEVEL, 0.026],
  [0.925, 0.897, WATER_LEVEL, 0.026],
  [1.14, 0.965, WATER_LEVEL, 0.026],
]

/** Molten fissure down the left cavern cliff (level is a relative carve depth). */
export const LAVA: FlowPt[] = [
  [0.0, 0.43, 0, 0.012],
  [0.04, 0.462, 0, 0.014],
  [0.068, 0.495, 0, 0.017],
  [0.09, 0.53, 0, 0.021],
  [0.08, 0.57, 0, 0.017],
  [0.1, 0.6, 0, 0.012],
  [0.092, 0.632, 0, 0.009],
]

export const RAIL: Pt[] = [
  [0.8, 0.858],
  [0.715, 0.855],
  [0.652, 0.805],
  [0.588, 0.738],
  [0.495, 0.642],
  [0.402, 0.548],
  [0.31, 0.45],
]
export const RAIL_DECK = 5.6

export const QUARRY_RAIL: Pt[] = [
  [0.912, 0.142],
  [0.93, 0.184],
  [0.94, 0.222],
  [0.93, 0.262],
]

export const ROADS: Pt[][] = [
  [
    [0.3, 0.42],
    [0.35, 0.44],
    [0.4, 0.42],
    [0.46, 0.38],
    [0.5, 0.3],
  ],
  [
    [0.6, 0.53],
    [0.65, 0.58],
    [0.69, 0.64],
    [0.73, 0.72],
    [0.78, 0.78],
    [0.86, 0.79],
    [0.9, 0.7],
    [0.89, 0.62],
  ],
  [
    [0.12, 0.5],
    [0.12, 0.58],
    [0.11, 0.66],
  ],
  [
    [0.6, 0.38],
    [0.66, 0.4],
    [0.72, 0.43],
  ],
]

export const QUARRY = { px: 0.79, py: 0.27, r: 9.5 }

/** 2D water polylines (for click hit-testing in MapMenu). */
export const WATER_LINES_2D: ReadonlyArray<ReadonlyArray<Pt>> = [
  RIVER.map((p) => [p[0], p[1]] as Pt),
  CANAL.map((p) => [p[0], p[1]] as Pt),
]

/** Lift a map-space point at absolute height h into world space. */
export function toWorld(
  px: number,
  py: number,
  h: number,
  out = new THREE.Vector3(),
): THREE.Vector3 {
  return out.set((px - 0.5) * MAP_W, h, ((py - 0.5) * MAP_SH + h * COS_P) / SIN_P)
}

/** Project a world point back to map space (inverse of toWorld). */
export function toMap(x: number, y: number, z: number): Pt {
  return [x / MAP_W + 0.5, (z * SIN_P - y * COS_P) / MAP_SH + 0.5]
}

export interface FlowHit {
  d: number
  level: number
  hw: number
  along: number
}

export function nearestOnFlow(
  px: number,
  py: number,
  pts: ReadonlyArray<FlowPt>,
  out: FlowHit,
): FlowHit {
  const x = px * ASPECT
  let best = Infinity
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]
    const b = pts[i + 1]
    const ax = a[0] * ASPECT,
      ay = a[1]
    const dx = b[0] * ASPECT - ax,
      dy = b[1] - ay
    const l2 = dx * dx + dy * dy
    let t = l2 > 0 ? ((x - ax) * dx + (py - ay) * dy) / l2 : 0
    t = t < 0 ? 0 : t > 1 ? 1 : t
    const ex = x - (ax + dx * t)
    const ey = py - (ay + dy * t)
    const d2 = ex * ex + ey * ey
    if (d2 < best) {
      best = d2
      out.level = a[2] + (b[2] - a[2]) * t
      out.hw = a[3] + (b[3] - a[3]) * t
      out.along = i + t
    }
  }
  out.d = Math.sqrt(best)
  return out
}

export function distToLine(px: number, py: number, pts: ReadonlyArray<Pt>): number {
  const x = px * ASPECT
  let best = Infinity
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0] * ASPECT,
      ay = pts[i][1]
    const dx = pts[i + 1][0] * ASPECT - ax,
      dy = pts[i + 1][1] - ay
    const l2 = dx * dx + dy * dy
    let t = l2 > 0 ? ((x - ax) * dx + (py - ay) * dy) / l2 : 0
    t = t < 0 ? 0 : t > 1 ? 1 : t
    const ex = x - (ax + dx * t),
      ey = py - (ay + dy * t)
    const d2 = ex * ex + ey * ey
    if (d2 < best) {
      best = d2
    }
  }
  return Math.sqrt(best)
}

export interface TerrainSample {
  h: number
  river: number
  riverHw: number
  canal: number
  canalHw: number
  basin: number
  quarry: number
  plateau: number
  lava: number
  road: number
  mountain: number
  yard: number
  wall: number
}

const hitA: FlowHit = { d: 0, level: 0, hw: 0, along: 0 }

function carve(h: number, hit: FlowHit): number {
  const { d, level, hw } = hit
  if (d > hw * 2.3) {
    return h
  }
  const bank = Math.max(h, level + 0.95)
  const hb = lerp(h, bank, smooth(hw * 2.3, hw * 1.45, d))
  const bottom = level - 1.3
  return lerp(bottom, hb, smooth(hw * 0.5, hw * 1.32, d))
}

/** Raw procedural terrain height & material masks at a map-space point. */
export function sampleTerrain(px: number, py: number, s: TerrainSample): TerrainSample {
  const u = px * ASPECT
  const v = py

  let h = 1.75 + fbm(u * 2.1, v * 2.1, 5, 11) * 1.4 + fbm(u * 9, v * 9, 3, 23) * 0.38
  const spur = ridged(u * 3.3, v * 3.3, 4, 31)
  h += Math.max(0, spur - 0.6) * 8.5

  // Cavern walls framing the realm (noise only evaluated where a wall can actually rise)
  let tw = 0,
    lw = 0,
    rw = 0
  if (py < 0.225) {
    tw = smooth(0.17, -0.08, py + fbm(u * 3.2, 7.1, 3, 41) * 0.05)
    if (tw > 0) {
      h += tw * tw * (15 + fbm(u * 4.4, v * 4.4, 4, 43) * 6 + ridged(u * 7, v * 7, 3, 44) * 4)
    }
  }
  if (px < 0.115) {
    lw = smooth(0.085, -0.06, px + fbm(3.3, v * 4.2, 3, 47) * 0.025)
    if (lw > 0) {
      h += lw * lw * (15 + fbm(u * 5, v * 5, 3, 53) * 5)
    }
  }
  if (px > 0.93) {
    rw = smooth(0.955, 1.08, px + fbm(9.1, v * 4.0, 3, 59) * 0.022)
    if (rw > 0) {
      h += rw * rw * (14 + fbm(u * 5, v * 5, 3, 57) * 5)
    }
  }
  s.wall = Math.max(tw, lw, rw)

  // Dvalin's mountain on the eastern flank
  const mdRaw = Math.hypot((px - 0.995) / 0.125, (py - 0.53) / 0.23)
  let m = 0
  if (mdRaw < 1.22) {
    m = smooth(1.05, 0.22, mdRaw + fbm(u * 4, v * 4, 3, 61) * 0.16)
    if (m > 0) {
      h += m * (9.5 + ridged(u * 5.5, v * 5.5, 4, 67) * 4.5)
    }
  }
  s.mountain = m

  // Nidavellir citadel plateau
  const pm = smooth(1.0, 0.78, Math.hypot((px - 0.2) / 0.168, (py - 0.335) / 0.172))
  if (pm > 0) {
    h = lerp(h, 3.3 + fbm(u * 22, v * 22, 2, 71) * 0.1, pm)
  }
  s.plateau = pm

  // Sindri's forge yard
  const fm = smooth(1.0, 0.68, Math.hypot((px - 0.715) / 0.09, (py - 0.665) / 0.105))
  if (fm > 0) {
    h = lerp(h, 1.95 + fbm(u * 20, v * 20, 2, 73) * 0.08, fm)
  }
  s.yard = fm

  // Jarnsmida terraced quarry pit
  const R = QUARRY.r
  const qRaw = Math.hypot((px - QUARRY.px) * MAP_W, ((py - QUARRY.py) * MAP_SH) / SIN_P)
  s.quarry = 0
  if (qRaw < R * 1.5 + 0.5) {
    const qr = qRaw + fbm(u * 7, v * 7, 3, 75) * 0.45
    h += smooth(R * 1.5, R * 1.02, qr) * smooth(R * 0.9, R * 1.02, qr) * 1.1
    if (qr < R * 1.02) {
      const t = Math.max(0, 1 - qr / R)
      const k = t * 6
      const lvl = Math.floor(k) + smooth(0.74, 1.0, k - Math.floor(k))
      h = lerp(h, 2.9 - lvl * 1.35, smooth(R * 1.02, R * 0.95, qr))
    }
    s.quarry = smooth(R * 1.1, R * 0.92, qr)
  }

  // Lower cavern basin beneath Andvari's falls
  s.basin = 0
  if (py > 0.665 && px > 0.15 && px < 0.585) {
    const cliffY = 0.682 + fbm(u * 5, 3.7, 3, 79) * 0.016
    const bm = smooth(cliffY, cliffY + 0.09, py) * smooth(0.15, 0.21, px) * smooth(0.585, 0.52, px)
    if (bm > 0) {
      h = lerp(h, -6.2 + fbm(u * 6, v * 6, 3, 83) * 0.55, bm)
    }
    s.basin = bm
  }

  // Molten fissure
  nearestOnFlow(px, py, LAVA, hitA)
  h -= smooth(hitA.hw * 1.8, hitA.hw * 0.35, hitA.d) * 1.3
  s.lava = smooth(hitA.hw * 6, hitA.hw * 0.6, hitA.d)

  // Waterways — carve each channel from the same ground and keep the deepest, so one channel's
  // raised banks never wall off the other where the canal branches from the river.
  nearestOnFlow(px, py, RIVER, hitA)
  const hRiver = carve(h, hitA)
  s.river = hitA.d
  s.riverHw = hitA.hw
  nearestOnFlow(px, py, CANAL, hitA)
  const hCanal = carve(h, hitA)
  s.canal = hitA.d
  s.canalHw = hitA.hw
  const wet = Math.max(
    smooth(s.riverHw * 1.6, s.riverHw * 1.15, s.river),
    smooth(s.canalHw * 1.6, s.canalHw * 1.15, s.canal),
  )
  h = lerp(Math.max(hRiver, hCanal), Math.min(hRiver, hCanal), wet)

  let road = 0
  for (const r of ROADS) {
    road = Math.max(road, smooth(0.017, 0.006, distToLine(px, py, r)))
  }
  s.road = road * (1 - s.wall)

  s.h = h
  return s
}

/** Baked terrain height grid with bilinear lookup (shared by terrain mesh & all props). */
export class HeightField {
  readonly cols: number
  readonly rows: number
  readonly x0 = -0.09
  readonly x1 = 1.09
  readonly y0 = -0.12
  readonly y1 = 1.14
  readonly heights: Float32Array

  constructor(cols: number, rows: number, heights: Float32Array) {
    this.cols = cols
    this.rows = rows
    this.heights = heights
  }

  heightAt(px: number, py: number): number {
    const fx = ((px - this.x0) / (this.x1 - this.x0)) * (this.cols - 1)
    const fy = ((py - this.y0) / (this.y1 - this.y0)) * (this.rows - 1)
    const ix = Math.max(0, Math.min(this.cols - 2, Math.floor(fx)))
    const iy = Math.max(0, Math.min(this.rows - 2, Math.floor(fy)))
    const tx = Math.max(0, Math.min(1, fx - ix))
    const ty = Math.max(0, Math.min(1, fy - iy))
    const c = this.cols
    const h = this.heights
    const a = h[iy * c + ix],
      b = h[iy * c + ix + 1]
    const d = h[(iy + 1) * c + ix],
      e = h[(iy + 1) * c + ix + 1]
    return lerp(lerp(a, b, tx), lerp(d, e, tx), ty)
  }

  /** World point resting on the terrain surface at map point (px, py), lifted by dh. */
  place(px: number, py: number, dh = 0, out = new THREE.Vector3()): THREE.Vector3 {
    return toWorld(px, py, this.heightAt(px, py) + dh, out)
  }

  /** Terrain height directly beneath a world-space (x, z) position. */
  groundAtWorld(x: number, z: number): number {
    const px = x / MAP_W + 0.5
    let h = 0
    for (let i = 0; i < 6; i++) {
      const py = (z * SIN_P - h * COS_P) / MAP_SH + 0.5
      h = this.heightAt(px, py)
    }
    return h
  }
}
