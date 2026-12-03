import {
  type Branch,
  type CanopyCloud,
  type CosmicMote,
  type LeafBatch,
  qbz,
  type RealmNode,
  sr,
} from './types'

export interface TreeGeometry {
  branches: Branch[]
  sortedBranches: Branch[]
  leafBatches: LeafBatch[]
  canopyClouds: CanopyCloud[]
  motes: CosmicMote[]
  trunkBaseY: number
  trunkTopY: number
  trunkCenterX: number
}

export interface BranchSurfaceInfo {
  x: number
  y: number
  tanX: number
  tanY: number
  normX: number
  normY: number
  w: number
}

export function getBranchSurfaceInfo(
  br: Branch,
  t: number,
  trunkCenterX: number,
): BranchSurfaceInfo {
  const clampedT = Math.max(0, Math.min(1, t))
  const bx = qbz(br.x1, br.cx, br.x2, clampedT)
  const by = qbz(br.y1, br.cy, br.y2, clampedT)

  const tx = 2 * (1 - clampedT) * (br.cx - br.x1) + 2 * clampedT * (br.x2 - br.cx)
  const ty = 2 * (1 - clampedT) * (br.cy - br.y1) + 2 * clampedT * (br.y2 - br.cy)
  const tLen = Math.hypot(tx, ty) || 1
  const tanX = tx / tLen
  const tanY = ty / tLen

  let normX = -tanY
  let normY = tanX
  if (normY > 0.1) {
    normX = -normX
    normY = -normY
  } else if (Math.abs(normY) <= 0.1 && normX * (bx - trunkCenterX) < 0) {
    normX = -normX
    normY = -normY
  }

  const w = br.w1 + (br.w2 - br.w1) * clampedT
  return { x: bx + normX * (w * 0.35), y: by + normY * (w * 0.35), tanX, tanY, normX, normY, w }
}

interface BranchSpec {
  x1: number
  y1: number
  x2: number
  y2: number
  w1: number
  w2: number
  depth: number
  seed: number
  realmId?: string
  isRoot?: boolean
}

function addFractalBranch(branches: Branch[], leafBatches: LeafBatch[], spec: BranchSpec): void {
  const { x1, y1, x2, y2, w1, w2, depth, seed, realmId, isRoot = false } = spec
  const dx = x2 - x1
  const dy = y2 - y1
  const len = Math.hypot(dx, dy)
  if (len < 5) {
    return
  }
  const px = -dy / len
  const py = dx / len
  const curveMag = (sr(seed + 1) - 0.5) * len * 0.18

  const br: Branch = {
    x1,
    y1,
    x2,
    y2,
    cx: (x1 + x2) / 2 + px * curveMag,
    cy: (y1 + y2) / 2 + py * curveMag,
    w1,
    w2,
    depth,
    seed,
    realmId,
    isRoot,
    hover: 0,
    len: Math.max(10, len),
  }
  branches.push(br)
  const branchIdx = branches.length - 1

  if (!isRoot && depth <= 5 && w1 < 44) {
    const leafCount = 14 + Math.floor(sr(seed + 89) * 14)
    const batchCount = leafBatches.length
    for (let k = 0; k < leafCount; k++) {
      const t = 0.08 + sr(seed + k * 31) * 0.92
      const spread = (sr(seed + k * 17) - 0.5) * 44
      const lx = qbz(x1, br.cx, x2, t) + spread
      const ly = qbz(y1, br.cy, y2, t) + (sr(seed + k * 23) - 0.5) * 38
      const batchIdx = (seed + k) % batchCount
      leafBatches[batchIdx].leaves.push({
        x: lx,
        y: ly,
        rx: 7.0 + sr(seed + k * 41) * 6.0,
        ry: 3.8 + sr(seed + k * 43) * 3.8,
        rot: sr(seed + k * 19) * Math.PI,
        branchIdx,
      })
    }
  }

  if (depth > 0 && w2 > 0.7) {
    for (let i = 0; i < 2; i++) {
      const t = 0.25 + i * 0.3 + sr(seed + i * 13) * 0.12
      const mx = qbz(x1, br.cx, x2, t)
      const my = qbz(y1, br.cy, y2, t)
      const side = i % 2 === 0 ? -1 : 1
      const ang = Math.atan2(dy, dx) + side * (0.28 + sr(seed + i * 7) * 0.44)
      const sl = len * (0.38 + sr(seed + i * 19) * 0.22)
      addFractalBranch(branches, leafBatches, {
        x1: mx,
        y1: my,
        x2: mx + Math.cos(ang) * sl,
        y2: my + Math.sin(ang) * sl,
        w1: Math.min(7.5, w2 * 0.48),
        w2: Math.max(0.6, w2 * 0.18),
        depth: depth - 1,
        seed: seed + 100 + i * 73,
        isRoot,
      })
    }
  }
}

export function buildYggdrasilTree(w: number, h: number, realms: RealmNode[]): TreeGeometry {
  const branches: Branch[] = []
  const canopyClouds: CanopyCloud[] = []
  const cx = w * 0.5
  const baseY = h * 0.74
  const topY = h * 0.15
  const tw = Math.max(56, w * 0.058)

  const darkPalette = [
    '#064e3b',
    '#065f46',
    '#047857',
    '#0d9488',
    '#14b8a6',
    '#2dd4bf',
    '#5eead4',
    '#a5f3fc',
    '#f0fdfa',
  ]
  const lightPalette = [
    '#0f766e',
    '#0d9488',
    '#14b8a6',
    '#38bdf8',
    '#7dd3fc',
    '#a5f3fc',
    '#bae6fd',
    '#e0f2fe',
    '#ffffff',
  ]
  const leafBatches: LeafBatch[] = darkPalette.map((colorDark, idx) => ({
    colorDark,
    colorLight: lightPalette[idx],
    leaves: [],
  }))

  const add = (spec: BranchSpec) => addFractalBranch(branches, leafBatches, spec)
  const midY1 = baseY - (baseY - topY) * 0.38
  const midY2 = baseY - (baseY - topY) * 0.72

  add({ x1: cx, y1: baseY, x2: cx, y2: midY1, w1: tw * 1.35, w2: tw * 0.95, depth: 1, seed: 10 })
  add({ x1: cx, y1: midY1, x2: cx, y2: midY2, w1: tw * 0.95, w2: tw * 0.7, depth: 1, seed: 20 })
  add({
    x1: cx,
    y1: midY2,
    x2: cx,
    y2: topY + h * 0.02,
    w1: tw * 0.7,
    w2: tw * 0.45,
    depth: 1,
    seed: 30,
  })

  const [asg, alf, van, sva, mid, jot, nif, mus, hel] = realms
  add({
    x1: cx,
    y1: topY + h * 0.02,
    x2: asg.x * w,
    y2: asg.y * h + h * 0.02,
    w1: tw * 0.45,
    w2: tw * 0.12,
    depth: 5,
    seed: 500,
    realmId: 'asgard',
  })
  add({
    x1: cx,
    y1: topY + h * 0.02,
    x2: cx - w * 0.18,
    y2: topY - h * 0.04,
    w1: tw * 0.35,
    w2: tw * 0.06,
    depth: 5,
    seed: 510,
  })
  add({
    x1: cx,
    y1: topY + h * 0.02,
    x2: cx + w * 0.18,
    y2: topY - h * 0.04,
    w1: tw * 0.35,
    w2: tw * 0.06,
    depth: 5,
    seed: 520,
  })
  add({
    x1: cx,
    y1: topY + h * 0.05,
    x2: cx - w * 0.26,
    y2: topY + h * 0.01,
    w1: tw * 0.3,
    w2: tw * 0.05,
    depth: 4,
    seed: 530,
  })
  add({
    x1: cx,
    y1: topY + h * 0.05,
    x2: cx + w * 0.26,
    y2: topY + h * 0.01,
    w1: tw * 0.3,
    w2: tw * 0.05,
    depth: 4,
    seed: 540,
  })

  add({
    x1: cx,
    y1: midY2,
    x2: alf.x * w + w * 0.02,
    y2: alf.y * h + h * 0.015,
    w1: tw * 0.55,
    w2: tw * 0.12,
    depth: 5,
    seed: 1100,
    realmId: 'alfheim',
  })
  add({
    x1: cx,
    y1: midY2 + h * 0.03,
    x2: alf.x * w + w * 0.08,
    y2: alf.y * h - h * 0.04,
    w1: tw * 0.32,
    w2: tw * 0.06,
    depth: 4,
    seed: 1120,
  })
  add({
    x1: cx,
    y1: midY2 - h * 0.04,
    x2: alf.x * w - w * 0.06,
    y2: alf.y * h + h * 0.05,
    w1: tw * 0.28,
    w2: tw * 0.05,
    depth: 4,
    seed: 1130,
  })

  add({
    x1: cx,
    y1: midY2,
    x2: van.x * w - w * 0.02,
    y2: van.y * h + h * 0.015,
    w1: tw * 0.55,
    w2: tw * 0.12,
    depth: 5,
    seed: 600,
    realmId: 'vanaheim',
  })
  add({
    x1: cx,
    y1: midY2 + h * 0.03,
    x2: van.x * w - w * 0.08,
    y2: van.y * h - h * 0.04,
    w1: tw * 0.32,
    w2: tw * 0.06,
    depth: 4,
    seed: 620,
  })
  add({
    x1: cx,
    y1: midY2 - h * 0.04,
    x2: van.x * w + w * 0.06,
    y2: van.y * h + h * 0.05,
    w1: tw * 0.28,
    w2: tw * 0.05,
    depth: 4,
    seed: 630,
  })

  add({
    x1: cx,
    y1: midY1,
    x2: sva.x * w + w * 0.02,
    y2: sva.y * h + h * 0.015,
    w1: tw * 0.6,
    w2: tw * 0.12,
    depth: 5,
    seed: 1200,
    realmId: 'svartalfheim',
  })
  add({
    x1: cx,
    y1: midY1 - h * 0.04,
    x2: sva.x * w + w * 0.1,
    y2: sva.y * h - h * 0.05,
    w1: tw * 0.35,
    w2: tw * 0.06,
    depth: 4,
    seed: 1220,
  })

  add({
    x1: cx,
    y1: midY1,
    x2: jot.x * w - w * 0.02,
    y2: jot.y * h + h * 0.015,
    w1: tw * 0.6,
    w2: tw * 0.12,
    depth: 5,
    seed: 700,
    realmId: 'jotunheim',
  })
  add({
    x1: cx,
    y1: midY1 - h * 0.04,
    x2: jot.x * w - w * 0.1,
    y2: jot.y * h - h * 0.05,
    w1: tw * 0.35,
    w2: tw * 0.06,
    depth: 4,
    seed: 720,
  })

  add({
    x1: cx,
    y1: midY1 + h * 0.02,
    x2: mid.x * w - w * 0.03,
    y2: mid.y * h + h * 0.015,
    w1: tw * 0.4,
    w2: tw * 0.08,
    depth: 3,
    seed: 800,
    realmId: 'midgard',
  })
  add({
    x1: cx,
    y1: midY1 + h * 0.02,
    x2: mid.x * w + w * 0.03,
    y2: mid.y * h + h * 0.015,
    w1: tw * 0.4,
    w2: tw * 0.08,
    depth: 3,
    seed: 810,
    realmId: 'midgard',
  })

  add({
    x1: cx,
    y1: baseY - h * 0.05,
    x2: nif.x * w + w * 0.02,
    y2: nif.y * h + h * 0.015,
    w1: tw * 0.6,
    w2: tw * 0.12,
    depth: 4,
    seed: 1300,
    realmId: 'niflheim',
  })
  add({
    x1: cx,
    y1: baseY - h * 0.05,
    x2: mus.x * w - w * 0.02,
    y2: mus.y * h + h * 0.015,
    w1: tw * 0.6,
    w2: tw * 0.12,
    depth: 4,
    seed: 1400,
    realmId: 'muspelheim',
  })

  add({
    x1: cx,
    y1: baseY,
    x2: hel.x * w,
    y2: hel.y * h - h * 0.03,
    w1: tw * 0.75,
    w2: tw * 0.14,
    depth: 3,
    seed: 900,
    realmId: 'helheim',
    isRoot: true,
  })
  const rootAngles = [-0.85, -0.55, -0.28, 0, 0.28, 0.55, 0.85]
  for (let i = 0; i < 7; i++) {
    const a = Math.PI / 2 + rootAngles[i]
    const rl = h * (0.15 + sr(i * 33) * 0.1)
    add({
      x1: cx,
      y1: baseY,
      x2: cx + Math.cos(a) * rl,
      y2: baseY + Math.sin(a) * rl,
      w1: tw * 0.5,
      w2: tw * 0.04,
      depth: 2,
      seed: 1000 + i * 53,
      isRoot: true,
    })
  }

  const sortedBranches = [...branches].sort((a, b) => b.w1 - a.w1)

  const clusterCenters = [
    { x: cx, y: topY - h * 0.02, radius: w * 0.16, count: 120 },
    { x: cx - w * 0.16, y: topY + h * 0.01, radius: w * 0.12, count: 85 },
    { x: cx + w * 0.16, y: topY + h * 0.01, radius: w * 0.12, count: 85 },
    { x: alf.x * w, y: alf.y * h - h * 0.03, radius: w * 0.1, count: 70 },
    { x: van.x * w, y: van.y * h - h * 0.03, radius: w * 0.1, count: 70 },
    { x: sva.x * w + w * 0.04, y: sva.y * h - h * 0.04, radius: w * 0.09, count: 60 },
    { x: jot.x * w - w * 0.04, y: jot.y * h - h * 0.04, radius: w * 0.09, count: 60 },
    { x: cx, y: midY1, radius: w * 0.09, count: 50 },
  ]
  const leafDensityScale = w <= 520 ? 0.55 : 1
  const batchCount = leafBatches.length
  for (let c = 0; c < clusterCenters.length; c++) {
    const cl = clusterCenters[c]
    const clusterLeafCount = Math.round(cl.count * leafDensityScale)
    for (let k = 0; k < clusterLeafCount; k++) {
      const ang = sr(c * 53 + k * 17) * Math.PI * 2
      const rad = Math.sqrt(sr(c * 71 + k * 31)) * cl.radius
      const batchIdx = (c * 7 + k) % batchCount
      leafBatches[batchIdx].leaves.push({
        x: cl.x + Math.cos(ang) * rad,
        y: cl.y + Math.sin(ang) * rad * 0.65,
        rx: 7.5 + sr(c * 19 + k * 23) * 6.5,
        ry: 4.0 + sr(c * 29 + k * 41) * 4.0,
        rot: sr(c * 31 + k * 13) * Math.PI,
        branchIdx: -1,
      })
    }
  }

  for (let i = 0; i < 48; i++) {
    const ang = sr(i * 37) * Math.PI * 2
    const dist = sr(i * 29) * w * 0.38
    const clx = cx + Math.cos(ang) * dist
    const cly = topY + h * 0.12 + Math.sin(ang) * dist * 0.44
    if (cly < baseY - h * 0.1 && cly > topY - h * 0.1) {
      canopyClouds.push({
        x: clx,
        y: cly,
        rx: 48 + sr(i * 43) * 60,
        ry: 30 + sr(i * 47) * 40,
        colorDark: 'rgba(6, 42, 38, 0.26)',
        colorLight: 'rgba(186, 230, 253, 0.22)',
        seed: 5000 + i * 31,
      })
    }
  }

  const motes: CosmicMote[] = []
  for (let i = 0; i < 75; i++) {
    motes.push({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.45,
      vy: 0.35 + Math.random() * 0.85,
      r: 1.0 + Math.random() * 2.4,
      alpha: 0.35 + Math.random() * 0.55,
      colorDark: Math.random() > 0.35 ? '#e0f2fe' : '#a5f3fc',
      colorLight: Math.random() > 0.35 ? '#ffffff' : '#38bdf8',
    })
  }

  return {
    branches,
    sortedBranches,
    leafBatches,
    canopyClouds,
    motes,
    trunkBaseY: baseY,
    trunkTopY: topY,
    trunkCenterX: cx,
  }
}
