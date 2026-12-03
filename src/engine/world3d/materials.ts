/**
 * Procedural textures & materials for the 3D Svartalfheim world (no image assets).
 */
import * as THREE from 'three'

import { fbm, rand, vnoise } from './noise'

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  return [c, c.getContext('2d')!]
}

/** Dressed dwarven ashlar masonry: staggered blocks, mortar joints, chisel bevels & grain. */
function* makeMasonryCanvas(): Generator<void, HTMLCanvasElement> {
  const S = 512
  const [c, ctx] = makeCanvas(S)
  const img = ctx.createImageData(S, S)
  const rows = 8
  const rowH = S / rows
  const blockOf = new Int16Array(S * rows)
  const edgeDist = new Float32Array(S * rows)
  for (let r = 0; r < rows; r++) {
    const edges: number[] = []
    let x = Math.floor(rand(r * 7.3) * 90)
    while (x < S + 200) {
      edges.push(x)
      x += 70 + Math.floor(rand(r * 13.1 + x) * 90)
    }
    for (let px = 0; px < S; px++) {
      let id = 0
      let dist = 999
      const p = px < edges[0] ? px + S : px
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i] % S
        const dd = Math.min(Math.abs(px - e), S - Math.abs(px - e))
        if (dd < dist) {
          dist = dd
        }
        if (edges[i] <= p) {
          id = i
        }
      }
      blockOf[r * S + px] = id
      edgeDist[r * S + px] = dist
    }
  }
  for (let y = 0; y < S; y++) {
    if ((y & 15) === 15) {
      yield
    }
    const r = Math.floor(y / rowH)
    const ly = y - r * rowH
    const yd = Math.min(ly, rowH - ly)
    for (let x = 0; x < S; x++) {
      const id = blockOf[r * S + x]
      const xd = edgeDist[r * S + x]
      const d = Math.min(xd, yd)
      const tone = 0.72 + rand(r * 31.7 + id * 5.3) * 0.24
      const grain = fbm(x / 34, y / 34, 4, 5, 512 / 34) * 0.09 + vnoise(x / 2.6, y / 2.6, 9) * 0.035
      let v: number
      if (d < 2.6) {
        v = 0.36 + grain * 0.5
      } else {
        v = tone + grain
        if (d < 7) {
          const bevel = (7 - d) / 7
          const lit = yd === d ? (ly < rowH * 0.5 ? 0.07 : -0.11) : -0.05
          v += lit * bevel
        }
        if (vnoise(x / 9, y / 9, 17) > 0.72) {
          v -= 0.08
        }
      }
      const i4 = (y * S + x) * 4
      const g = Math.max(0, Math.min(255, v * 255))
      img.data[i4] = g
      img.data[i4 + 1] = g * 0.985
      img.data[i4 + 2] = g * 0.96
      img.data[i4 + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return c
}

/** Natural cavern rock: layered fbm, mineral flecks & hairline cracks. */
function* makeRockCanvas(): Generator<void, HTMLCanvasElement> {
  // 256² tile (4× cheaper than 512²); UVs sample it at twice the rate so on-screen detail is unchanged
  const S = 256
  const [c, ctx] = makeCanvas(S)
  const img = ctx.createImageData(S, S)
  for (let y = 0; y < S; y++) {
    if ((y & 31) === 31) {
      yield
    }
    for (let x = 0; x < S; x++) {
      let v = 0.78 + fbm(x / 32, y / 32, 5, 101, 8) * 0.22 + fbm(x / 8, y / 8, 3, 103, 32) * 0.08
      v += vnoise(x / 1.4, y / 1.4, 107) * 0.04
      const fleck = vnoise(x / 1.6, y / 1.6, 109)
      if (fleck > 0.82) {
        v += 0.12
      }
      const i4 = (y * S + x) * 4
      const g = Math.max(0, Math.min(255, v * 235))
      img.data[i4] = g
      img.data[i4 + 1] = g * 0.98
      img.data[i4 + 2] = g * 0.95
      img.data[i4 + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  ctx.strokeStyle = 'rgba(20, 16, 14, 0.55)'
  for (let k = 0; k < 26; k++) {
    let x = rand(k * 3.1) * S
    let y = rand(k * 5.7) * S
    let a = rand(k * 9.9) * Math.PI * 2
    ctx.lineWidth = 0.5 + rand(k * 2.2) * 0.8
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let s = 0; s < 14; s++) {
      a += (rand(k * 31 + s) - 0.5) * 1.1
      x += Math.cos(a) * 4.5
      y += Math.sin(a) * 4.5
      ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  return c
}

/** Overlapping slate / copper roof shingles. */
function makeShingleCanvas(): HTMLCanvasElement {
  const S = 256
  const [c, ctx] = makeCanvas(S)
  const rowH = 22
  ctx.fillStyle = '#4a4a4a'
  ctx.fillRect(0, 0, S, S)
  for (let r = 0; r * rowH < S + rowH; r++) {
    let x = -Math.floor(rand(r * 4.4) * 30)
    while (x < S) {
      const w = 22 + Math.floor(rand(r * 17 + x) * 18)
      const tone = 150 + Math.floor(rand(r * 7 + x * 3) * 70)
      const g = ctx.createLinearGradient(0, r * rowH, 0, r * rowH + rowH)
      g.addColorStop(0, `rgb(${tone * 0.7},${tone * 0.7},${tone * 0.7})`)
      g.addColorStop(0.75, `rgb(${tone},${tone},${tone})`)
      g.addColorStop(1, `rgb(${tone * 0.45},${tone * 0.45},${tone * 0.45})`)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.roundRect(x + 1, r * rowH, w - 2, rowH + 4, [0, 0, 6, 6])
      ctx.fill()
      x += w
    }
  }
  return c
}

/** Weathered timber planks with grain. */
function* makePlankCanvas(): Generator<void, HTMLCanvasElement> {
  const S = 256
  const [c, ctx] = makeCanvas(S)
  const img = ctx.createImageData(S, S)
  const planks: number[] = []
  for (let x = 0; x < S; x += 26 + Math.floor(rand(x) * 22)) {
    planks.push(x)
  }
  for (let y = 0; y < S; y++) {
    if ((y & 15) === 15) {
      yield
    }
    for (let x = 0; x < S; x++) {
      let pi = 0
      for (let i = 0; i < planks.length; i++) {
        if (x >= planks[i]) {
          pi = i
        }
      }
      const gap = Math.min(Math.abs(x - planks[pi]), Math.abs(x - (planks[pi + 1] ?? S)))
      const grain =
        fbm(x / 3.5 + pi * 9, y / 60, 4, 201) * 0.22 + vnoise(x / 1.5, y / 9, 203) * 0.06
      let v = 0.7 + rand(pi * 3.3) * 0.18 + grain
      if (gap < 1.6) {
        v = 0.25
      }
      const i4 = (y * S + x) * 4
      const g = Math.max(0, Math.min(255, v * 255))
      img.data[i4] = g
      img.data[i4 + 1] = g * 0.97
      img.data[i4 + 2] = g * 0.93
      img.data[i4 + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return c
}

function tex(canvas: HTMLCanvasElement, color: boolean): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas)
  t.wrapS = THREE.RepeatWrapping
  t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace
  t.needsUpdate = true
  return t
}

export interface WorldTextures {
  masonry: THREE.Texture
  masonryBump: THREE.Texture
  rock: THREE.Texture
  rockBump: THREE.Texture
  shingle: THREE.Texture
  shingleBump: THREE.Texture
  plank: THREE.Texture
  plankBump: THREE.Texture
}

/** Generates all procedural textures, yielding between row bands so the page never stalls. */
export function* createTexturesSteps(): Generator<void, WorldTextures> {
  const m = yield* makeMasonryCanvas()
  const r = yield* makeRockCanvas()
  const s = makeShingleCanvas()
  yield
  const p = yield* makePlankCanvas()
  return {
    masonry: tex(m, true),
    masonryBump: tex(m, false),
    rock: tex(r, true),
    rockBump: tex(r, false),
    shingle: tex(s, true),
    shingleBump: tex(s, false),
    plank: tex(p, true),
    plankBump: tex(p, false),
  }
}

const hdr = (r: number, g: number, b: number) =>
  new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace)

export type MatKey =
  | 'stone'
  | 'stoneDark'
  | 'basalt'
  | 'slate'
  | 'copper'
  | 'shingle'
  | 'wood'
  | 'woodDark'
  | 'iron'
  | 'gold'
  | 'brick'
  | 'cloth'
  | 'rock'
  | 'window'
  | 'fire'
  | 'tunnel'
  | 'lamp'
  | 'crystalCyan'
  | 'crystalViolet'
  | 'crystalGold'
  | 'mushViolet'
  | 'mushCyan'
  | 'stem'
  | 'rune'
  | 'ember'

export function createMaterials(t: WorldTextures): Record<MatKey, THREE.Material> {
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o)
  return {
    stone: std({
      color: '#c8bcac',
      map: t.masonry,
      bumpMap: t.masonryBump,
      bumpScale: 2.2,
      roughness: 0.9,
    }),
    stoneDark: std({
      color: '#7c7168',
      map: t.masonry,
      bumpMap: t.masonryBump,
      bumpScale: 2.2,
      roughness: 0.92,
    }),
    basalt: std({
      color: '#55504c',
      map: t.rock,
      bumpMap: t.rockBump,
      bumpScale: 2.5,
      roughness: 0.85,
    }),
    slate: std({
      color: '#55607a',
      map: t.shingle,
      bumpMap: t.shingleBump,
      bumpScale: 2.0,
      roughness: 0.62,
      metalness: 0.1,
    }),
    copper: std({
      color: '#5fa892',
      map: t.shingle,
      bumpMap: t.shingleBump,
      bumpScale: 1.8,
      roughness: 0.5,
      metalness: 0.45,
    }),
    shingle: std({
      color: '#8a5634',
      map: t.shingle,
      bumpMap: t.shingleBump,
      bumpScale: 2.0,
      roughness: 0.85,
    }),
    wood: std({
      color: '#93633d',
      map: t.plank,
      bumpMap: t.plankBump,
      bumpScale: 1.5,
      roughness: 0.82,
    }),
    woodDark: std({
      color: '#5c3b22',
      map: t.plank,
      bumpMap: t.plankBump,
      bumpScale: 1.5,
      roughness: 0.85,
    }),
    iron: std({ color: '#4a4b50', roughness: 0.38, metalness: 0.85 }),
    gold: std({
      color: '#ffc861',
      roughness: 0.25,
      metalness: 1.0,
      emissive: '#4a2c00',
      emissiveIntensity: 0.6,
    }),
    brick: std({
      color: '#a8553a',
      map: t.masonry,
      bumpMap: t.masonryBump,
      bumpScale: 2.2,
      roughness: 0.9,
    }),
    cloth: std({ color: '#c2a57a', roughness: 1.0, side: THREE.DoubleSide }),
    rock: std({
      color: '#7f756b',
      map: t.rock,
      bumpMap: t.rockBump,
      bumpScale: 3.0,
      roughness: 0.95,
    }),
    window: new THREE.MeshBasicMaterial({ color: hdr(2.3, 1.15, 0.32) }),
    fire: new THREE.MeshBasicMaterial({ color: hdr(6.0, 2.1, 0.35) }),
    tunnel: new THREE.MeshBasicMaterial({ color: '#050302' }),
    lamp: new THREE.MeshBasicMaterial({ color: hdr(5.0, 3.0, 1.1) }),
    crystalCyan: std({
      color: '#7fdcf0',
      emissive: '#1aa6d8',
      emissiveIntensity: 1.2,
      roughness: 0.15,
      metalness: 0.2,
    }),
    crystalViolet: std({
      color: '#c9a2f5',
      emissive: '#8a3ee8',
      emissiveIntensity: 1.4,
      roughness: 0.15,
      metalness: 0.2,
    }),
    crystalGold: std({
      color: '#ffd98a',
      emissive: '#e8960e',
      emissiveIntensity: 1.1,
      roughness: 0.2,
      metalness: 0.4,
    }),
    mushViolet: std({
      color: '#b98ae6',
      emissive: '#7a2fe0',
      emissiveIntensity: 0.75,
      roughness: 0.55,
    }),
    mushCyan: std({
      color: '#62b9cc',
      emissive: '#139fd0',
      emissiveIntensity: 0.75,
      roughness: 0.55,
    }),
    stem: std({ color: '#cbbfae', emissive: '#1e1830', emissiveIntensity: 0.3, roughness: 0.8 }),
    rune: new THREE.MeshBasicMaterial({ color: hdr(2.4, 0.95, 4.6) }),
    ember: new THREE.MeshBasicMaterial({ color: hdr(4.0, 1.2, 0.2) }),
  }
}

export { createLavaMaterial, createParticleMaterial, createWaterMaterial } from './shaders'
