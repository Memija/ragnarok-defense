import * as THREE from 'three'
import type { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'

import type { AnimRefs, EmitterSpec } from './batch'
import { toWorld } from './layout'
import { rand } from './noise'
import type { ParticlePool } from './particles'

export interface World3DState {
  lavaFlare: number
  mushroomFlare: number
  crystalFlare: number
  statueFlare: number
  bridgeFlare: number
  wheelBoost: number
  forgeFlare: number
  quarryBoost: number
}

export interface World3DView {
  w: number
  h: number
  dpr: number
  mapDw: number
  zoom: number
  panX: number
  panY: number
  time: number
  dt: number
  light: number
}

export interface LiveLight {
  light: THREE.PointLight
  base: number
  flicker: number
  key: string
  phase: number
}

export interface LiveEmitter extends EmitterSpec {
  acc: number
}

const WORLD_THEME = {
  hemiSky: [new THREE.Color('#4a5a7a'), new THREE.Color('#fff2da')],
  hemiGround: [new THREE.Color('#21170f'), new THREE.Color('#8a6a44')],
  sun: [new THREE.Color('#a8bfff'), new THREE.Color('#ffe9c4')],
  fog: [new THREE.Color('#0b1119'), new THREE.Color('#d6c09a')],
  deep: [new THREE.Color('#042531'), new THREE.Color('#145f6e')],
  shallow: [new THREE.Color('#1597ab'), new THREE.Color('#4cbfc6')],
} as const

function lerpColor(out: THREE.Color, a: THREE.Color, b: THREE.Color, t: number): THREE.Color {
  return out.copy(a).lerp(b, t)
}

export interface ThemeTargets {
  hemi: THREE.HemisphereLight
  sun: THREE.DirectionalLight
  scene: THREE.Scene
  fog: THREE.Fog
  bloom: UnrealBloomPass
  renderer: THREE.WebGLRenderer
  water: THREE.ShaderMaterial
  falls: THREE.ShaderMaterial
  glow: ParticlePool
  fx: ParticlePool
}

export function applyWorldTheme(targets: ThemeTargets, t: number, state: World3DState): void {
  const P = WORLD_THEME
  lerpColor(targets.hemi.color, P.hemiSky[0], P.hemiSky[1], t)
  lerpColor(targets.hemi.groundColor, P.hemiGround[0], P.hemiGround[1], t)
  targets.hemi.intensity = 0.9 + t * 1.2
  lerpColor(targets.sun.color, P.sun[0], P.sun[1], t)
  targets.sun.intensity = 1.5 + t * 2.4
  targets.scene.environmentIntensity = 0.18 + t * 0.35
  lerpColor(targets.fog.color, P.fog[0], P.fog[1], t)
  ;(targets.scene.background as THREE.Color).copy(targets.fog.color)
  targets.bloom.strength = 0.6 - t * 0.38
  targets.bloom.threshold = 0.9 + t * 0.08
  targets.renderer.toneMappingExposure = 1.05 + t * 0.12
  const wu = targets.water.uniforms
  lerpColor(wu.uDeep.value, P.deep[0], P.deep[1], t)
  lerpColor(wu.uShallow.value, P.shallow[0], P.shallow[1], t)
  wu.uGlow.value = 0.95 - t * 0.12
  const fu = targets.falls.uniforms
  fu.uDeep.value.copy(wu.uDeep.value)
  fu.uShallow.value.copy(wu.uShallow.value)
  fu.uGlow.value = 1.05 - t * 0.12 + state.wheelBoost * 0.15
  targets.glow.setAlphaMul(1 - t * 0.6)
  targets.fx.setAlphaMul(1 - t * 0.35)
}

export function emitWorldParticle(
  e: LiveEmitter,
  smokeCol: [number, number, number],
  smoke: ParticlePool,
  fx: ParticlePool,
): void {
  const r = () => Math.random() - 0.5
  const p = e.pos
  const sp = e.spread
  switch (e.kind) {
    case 'smoke': {
      const dark = e.tag === 'forge' ? 0.7 : 1
      smoke.spawn({
        x: p.x + r() * sp,
        y: p.y,
        z: p.z + r() * sp,
        vx: 0.35 + Math.random() * 0.25,
        vy: 1.0 + Math.random() * 0.5,
        vz: r() * 0.2,
        life: 4.5 + Math.random() * 1.8,
        size0: e.tag === 'house' ? 0.5 : 0.9,
        size1: e.tag === 'house' ? 2.4 : 4.8,
        color: [smokeCol[0] * dark, smokeCol[1] * dark, smokeCol[2] * dark],
        alpha: e.tag === 'house' ? 0.28 : 0.4,
        drag: 0.12,
        wobble: 0.22,
      })
      break
    }
    case 'embers': {
      const violet = e.tag === 'violet'
      fx.spawn({
        x: p.x + r() * sp,
        y: p.y,
        z: p.z + r() * sp,
        vx: r() * 0.8,
        vy: 1.6 + Math.random() * 1.6,
        vz: r() * 0.8,
        life: 1.4 + Math.random() * 1.6,
        size0: 0.24,
        size1: 0.08,
        color: violet ? [1.8, 0.7, 3.0] : [3.0, 1.0, 0.18],
        alpha: 1,
        drag: 0.25,
        wobble: 0.7,
      })
      break
    }
    case 'flame':
      fx.spawn({
        x: p.x + r() * sp,
        y: p.y,
        z: p.z + r() * sp,
        vx: r() * 0.3,
        vy: 1.1 + Math.random() * 0.7,
        vz: r() * 0.3,
        life: 0.4 + Math.random() * 0.35,
        size0: 0.62,
        size1: 0.12,
        color: [3.2, 1.25, 0.25],
        alpha: 0.9,
      })
      break
    case 'mist':
      smoke.spawn({
        x: p.x + r() * sp * 2,
        y: p.y,
        z: p.z + r() * sp,
        vx: r() * 0.8,
        vy: 0.7 + Math.random() * 0.8,
        vz: 0.3 + Math.random() * 0.4,
        life: 2.8 + Math.random() * 1.2,
        size0: 1.2,
        size1: 4.2,
        color: [0.8, 0.95, 1.0],
        alpha: 0.1,
        drag: 0.2,
      })
      break
    case 'spray':
      smoke.spawn({
        x: p.x + r() * sp,
        y: p.y,
        z: p.z + r() * sp,
        vx: r() * 1.2,
        vy: 0.6 + Math.random(),
        vz: r() * 0.6,
        accY: -8,
        life: 0.6 + Math.random() * 0.3,
        size0: 0.3,
        size1: 0.14,
        color: [0.88, 0.98, 1.0],
        alpha: 0.7,
      })
      break
    case 'spores': {
      const vio = Math.random() > 0.45
      fx.spawn({
        x: p.x + r() * sp * 2,
        y: p.y + r() * 1.2,
        z: p.z + r() * sp,
        vx: r() * 0.3,
        vy: 0.3 + Math.random() * 0.45,
        vz: r() * 0.3,
        life: 4.5 + Math.random() * 3,
        size0: 0.3,
        size1: 0.18,
        color: vio ? [1.3, 0.55, 2.4] : [0.35, 1.5, 2.4],
        alpha: 0.95,
        wobble: 0.55,
      })
      break
    }
    case 'sparkle': {
      const col: [number, number, number] =
        e.tag === 'gold' ? [3.2, 2.2, 0.7] : e.tag === 'violet' ? [2.2, 1.0, 3.6] : [1.8, 2.8, 3.4]
      fx.spawn({
        x: p.x + r() * sp * 2,
        y: p.y + r() * sp,
        z: p.z + r() * sp * 2,
        vy: 0.2,
        life: 0.5 + Math.random() * 0.7,
        size0: 0.55,
        size1: 0.02,
        color: col,
        alpha: 1,
      })
      break
    }
    case 'sparks':
      break
  }
}

export function animateWorldLightsAndMaterials(params: {
  lights: LiveLight[]
  mats: Record<string, THREE.Material>
  time: number
  themeT: number
  st: World3DState
}): void {
  const { lights, mats, time, themeT, st } = params
  const theme = 1 - themeT * 0.45
  for (const L of lights) {
    const f = L.flicker
    const n =
      Math.sin(time * 9.1 + L.phase) * 0.5 +
      Math.sin(time * 15.7 + L.phase * 2.1) * 0.3 +
      Math.sin(time * 3.3 + L.phase) * 0.2
    let boost = 1
    if (L.key === 'forge') {
      boost += st.forgeFlare * 1.2
    } else if (L.key === 'lava') {
      boost += st.lavaFlare * 1.6
    } else if (L.key === 'crystal') {
      boost += st.crystalFlare * 1.8
    } else if (L.key === 'mushroom') {
      boost += st.mushroomFlare * 1.8
    } else if (L.key === 'statue') {
      boost += st.statueFlare * 1.8
    }
    L.light.intensity = L.base * theme * boost * (1 + n * f * 0.5)
  }
  const m = mats as Record<string, THREE.MeshStandardMaterial & THREE.MeshBasicMaterial>
  m.crystalCyan.emissiveIntensity =
    (1.15 + Math.sin(time * 1.9) * 0.2) * (1 + st.crystalFlare * 1.6)
  m.crystalViolet.emissiveIntensity = 1.35 + Math.sin(time * 2.4 + 1) * 0.25
  m.crystalGold.emissiveIntensity = 1.0 + Math.sin(time * 3.1) * 0.2
  m.mushViolet.emissiveIntensity =
    (0.7 + Math.sin(time * 1.6) * 0.15) * (1 + st.mushroomFlare * 1.8)
  m.mushCyan.emissiveIntensity =
    (0.7 + Math.sin(time * 1.6 + 2) * 0.15) * (1 + st.mushroomFlare * 1.8)
  const fl =
    (0.86 + Math.sin(time * 13) * 0.08 + Math.sin(time * 21) * 0.06) * (1 + st.forgeFlare * 0.6)
  m.fire.color.setRGB(6.0 * fl, 2.1 * fl, 0.35 * fl, THREE.LinearSRGBColorSpace)
  const rp = 0.75 + Math.sin(time * 1.3) * 0.25
  m.rune.color.setRGB(2.4 * rp, 0.95 * rp, 4.6 * rp, THREE.LinearSRGBColorSpace)
}

export interface ParticleStepCounters {
  sprayAcc: number
  sparkTimer: number
  dustAcc: number
}

export function stepWorldParticles(params: {
  emitters: LiveEmitter[]
  anim: Partial<AnimRefs>
  smoke: ParticlePool
  fx: ParticlePool
  counters: ParticleStepCounters
  dt: number
  time: number
  st: World3DState
  lightT: number
}): void {
  const { emitters, anim, smoke, fx, counters, dt, time, st, lightT } = params
  const smokeCol: [number, number, number] = [
    0.2 + lightT * 0.5,
    0.19 + lightT * 0.48,
    0.18 + lightT * 0.45,
  ]
  for (const e of emitters) {
    let mult = 1
    if (e.tag === 'forge') {
      mult += st.forgeFlare * 2.2
    } else if (e.tag === 'lava') {
      mult += st.lavaFlare * 3
    } else if (e.tag === 'mushroom') {
      mult += st.mushroomFlare * 4
    } else if (e.tag === 'crystal') {
      mult += st.crystalFlare * 5
    } else if (e.tag === 'statue') {
      mult += st.statueFlare * 2.5
    } else if (e.tag === 'flume') {
      mult += st.wheelBoost * 2.5
    }
    e.acc += e.rate * mult * dt
    while (e.acc >= 1) {
      e.acc -= 1
      emitWorldParticle(e, smokeCol, smoke, fx)
    }
  }
  const ws = anim.wheelSpray
  if (ws) {
    counters.sprayAcc += (16 + st.wheelBoost * 34) * dt
    while (counters.sprayAcc >= 1) {
      counters.sprayAcc -= 1
      smoke.spawn({
        x: ws.x + (Math.random() - 0.5) * 1.6,
        y: ws.y,
        z: ws.z + (Math.random() - 0.5) * 0.8,
        vx: (Math.random() - 0.3) * 2.2,
        vy: 1.8 + Math.random() * 1.8,
        vz: (Math.random() - 0.5) * 0.8,
        accY: -7,
        life: 0.7 + Math.random() * 0.4,
        size0: 0.28,
        size1: 0.12,
        color: [0.86, 0.97, 1.0],
        alpha: 0.75,
      })
    }
  }
  const an = anim.anvil
  if (an) {
    counters.sparkTimer -= dt * (1 + st.forgeFlare * 1.5)
    if (counters.sparkTimer <= 0) {
      counters.sparkTimer = 1.25 + Math.random() * 0.5
      for (let i = 0; i < 16; i++) {
        const a = Math.random() * Math.PI * 2
        const sp = 1.5 + Math.random() * 3.2
        fx.spawn({
          x: an.x,
          y: an.y,
          z: an.z,
          vx: Math.cos(a) * sp,
          vy: 2 + Math.random() * 3.5,
          vz: Math.sin(a) * sp,
          accY: -14,
          life: 0.45 + Math.random() * 0.45,
          size0: 0.2,
          size1: 0.06,
          color: [4, 2.3, 0.6],
          alpha: 1,
        })
      }
    }
  }
  counters.dustAcc += dt * 7
  while (counters.dustAcc >= 1) {
    counters.dustAcc -= 1
    const p = toWorld(
      Math.random() * 1.04 - 0.02,
      0.05 + Math.random() * 0.95,
      1.5 + Math.random() * 6,
    )
    fx.spawn({
      x: p.x,
      y: p.y,
      z: p.z,
      vx: 0.15,
      vy: 0.08,
      vz: 0,
      life: 7 + Math.random() * 4,
      size0: 0.16,
      size1: 0.1,
      color: [1.3, 1.0, 0.55],
      alpha: 0.45,
      wobble: 0.3,
    })
  }
  fx.update(dt, time, fx.material.uniforms.uScale.value)
  smoke.update(dt, time, smoke.material.uniforms.uScale.value)
}

export function placeObjectOnPath(
  obj: THREE.Object3D,
  path: THREE.Vector3[],
  t: number,
  yOff: number,
): void {
  const f = Math.max(0, Math.min(0.9999, t)) * (path.length - 1)
  const i = Math.floor(f)
  const k = f - i
  const p0 = path[i]
  const p1 = path[i + 1]
  obj.position.set(
    p0.x + (p1.x - p0.x) * k,
    p0.y + (p1.y - p0.y) * k + yOff,
    p0.z + (p1.z - p0.z) * k,
  )
  obj.rotation.y = Math.atan2(-(p1.z - p0.z), p1.x - p0.x)
}

export interface TrainMotionState {
  trainLen: number
  trainCum: number[]
  trainS: number
  trainDir: number
  trainWait: number
  trainBoost: number
  engineSmokeAcc: number
  tmpVec: THREE.Vector3
}

function sampleTrainPath(
  path: THREE.Vector3[],
  cum: number[],
  trainLen: number,
  s: number,
  out: THREE.Vector3,
): number {
  const cs = Math.max(0, Math.min(trainLen - 0.001, s))
  let i = 0
  while (i < cum.length - 2 && cum[i + 1] < cs) {
    i++
  }
  const k = (cs - cum[i]) / Math.max(1e-6, cum[i + 1] - cum[i])
  const p0 = path[i]
  const p1 = path[i + 1]
  out.set(p0.x + (p1.x - p0.x) * k, p0.y + (p1.y - p0.y) * k, p0.z + (p1.z - p0.z) * k)
  return Math.atan2(-(p1.z - p0.z), p1.x - p0.x)
}

export function stepTrainMotion(
  anim: Partial<AnimRefs>,
  state: TrainMotionState,
  smoke: ParticlePool,
  dt: number,
): void {
  const cars = anim.train
  const path = anim.trainPath
  if (!cars || !path || path.length < 2) {
    return
  }
  if (state.trainBoost > 0) {
    state.trainBoost = Math.max(0, state.trainBoost - dt * 0.12)
  }
  const spacing = 1.75
  const span = spacing * (cars.length - 1)
  if (state.trainWait > 0) {
    state.trainWait -= dt
  } else {
    const speed = 2.6 + state.trainBoost * 5.5
    state.trainS += state.trainDir * speed * dt
    const minS = span + 0.4
    const maxS = state.trainLen - 0.4
    if (state.trainS >= maxS) {
      state.trainS = maxS
      state.trainDir = -1
      state.trainWait = 2.5
    } else if (state.trainS <= minS) {
      state.trainS = minS
      state.trainDir = 1
      state.trainWait = 2.5
    }
  }
  for (let c = 0; c < cars.length; c++) {
    const ry = sampleTrainPath(
      path,
      state.trainCum,
      state.trainLen,
      state.trainS - c * spacing,
      state.tmpVec,
    )
    cars[c].position.set(state.tmpVec.x, state.tmpVec.y + 0.02, state.tmpVec.z)
    cars[c].rotation.y = ry
  }
  if (state.trainWait <= 0) {
    state.engineSmokeAcc += dt * (5 + state.trainBoost * 8)
    const eng = cars[0]
    while (state.engineSmokeAcc >= 1) {
      state.engineSmokeAcc -= 1
      const fx = Math.cos(eng.rotation.y) * 0.6
      const fz = -Math.sin(eng.rotation.y) * 0.6
      smoke.spawn({
        x: eng.position.x + fx,
        y: eng.position.y + 1.4,
        z: eng.position.z + fz,
        vx: (rand(state.trainS) - 0.5) * 0.4,
        vy: 1.4,
        vz: 0,
        life: 2.6,
        size0: 0.5,
        size1: 2.6,
        color: [0.62, 0.6, 0.58],
        alpha: 0.42,
        drag: 0.4,
        wobble: 0.3,
      })
    }
  }
}
