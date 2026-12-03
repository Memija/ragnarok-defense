import * as THREE from 'three'
import type { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { describe, expect, it } from 'vitest'

import { createSvartalfheimLocations } from '@/data/locations'
import {
  Batch,
  buildStructures,
  buildTerrainSteps,
  buildWaterGeometry,
  clamp01,
  createLavaMaterial,
  createMaterials,
  createTexturesSteps,
  createWaterMaterial,
  fbm,
  lerp,
  ParticlePool,
  type Pt,
  rand,
  ridged,
  smooth,
  SvartalfheimWorld3D,
  vnoise,
  type WorldBuild,
  worldRibbon,
} from '@/engine/world3d'
import {
  animateWorldLightsAndMaterials,
  applyWorldTheme,
  type LiveEmitter,
  type LiveLight,
  placeObjectOnPath,
  stepTrainMotion,
  stepWorldParticles,
  type World3DState,
} from '@/engine/world3d/world-effects'

describe('world3d Svartalfheim 3D diorama modules', () => {
  it('generates deterministic noise, textures, materials, terrain, structures, and effects', () => {
    // Noise primitives
    expect(vnoise(1.5, 2.5, 7, 8)).toBe(vnoise(1.5, 2.5, 7, 8))
    expect(fbm(3.2, 4.8)).toBeGreaterThanOrEqual(-1)
    expect(ridged(2.1, 3.4)).toBeGreaterThanOrEqual(0)
    expect(rand(42)).toBeGreaterThanOrEqual(0)
    expect(clamp01(1.5)).toBe(1)
    expect(lerp(0, 10, 0.5)).toBe(5)
    expect(smooth(0, 1, 0.5)).toBeCloseTo(0.5)

    // Procedural textures & materials
    const texGen = createTexturesSteps()
    let texStep = texGen.next()
    while (!texStep.done) {
      texStep = texGen.next()
    }
    const textures = texStep.value
    const mats = createMaterials(textures)
    expect(Object.keys(mats).length).toBeGreaterThan(5)

    const waterMat = createWaterMaterial({ speed: 0.7, alongScale: 0.35, foam: 0.16, streak: 0.25 })
    const fallsMat = createWaterMaterial({ speed: 2.2, alongScale: 0.45, foam: 0.65, streak: 0.55 })
    const lavaMat = createLavaMaterial()
    expect(waterMat.uniforms.uTime).toBeDefined()
    expect(fallsMat.uniforms.uTime).toBeDefined()
    expect(lavaMat.uniforms.uTime).toBeDefined()

    // Terrain & water geometry
    const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true })
    const terrainGen = buildTerrainSteps(terrainMat)
    let tStep = terrainGen.next()
    while (!tStep.done) {
      tStep = terrainGen.next()
    }
    const { field, mesh } = tStep.value
    expect(mesh).toBeInstanceOf(THREE.Mesh)
    expect(field).toBeDefined()

    const waterGeo = buildWaterGeometry(field)
    expect(waterGeo.upper.getAttribute('position').count).toBeGreaterThan(0)
    expect(waterGeo.lava.getAttribute('position').count).toBeGreaterThan(0)
    const ribbon = worldRibbon(
      [new THREE.Vector3(0, 0, 0), new THREE.Vector3(2, 0, 1), new THREE.Vector3(4, 0, 2)],
      0.5,
    )
    expect(ribbon.getAttribute('position').count).toBeGreaterThan(0)

    // Build all structures (citadel, rail-mines, bridges, waterwheel, forge, quarry)
    const nodes: Pt[] = createSvartalfheimLocations().map((l) => [l.px, l.py] as Pt)
    const root = new THREE.Group()
    const build: WorldBuild = {
      field,
      B: new Batch(),
      mats,
      root,
      lights: [],
      glows: [],
      emitters: [],
      zones: [],
      anchors: {},
      anim: {},
      flume: [],
    }
    const structGen = buildStructures(build, nodes)
    let sStep = structGen.next()
    while (!sStep.done) {
      sStep = structGen.next()
    }
    const batched = build.B.build(mats)
    root.add(batched)
    expect(Object.keys(build.anchors).length).toBeGreaterThan(0)

    // Particles & world effects
    const fx = new ParticlePool(200, true)
    const smoke = new ParticlePool(150, false)
    const glow = new ParticlePool(32, true)
    fx.spawn({
      x: 0,
      y: 10,
      z: 0,
      vx: 1,
      vy: 2,
      vz: 0,
      life: 1.2,
      size0: 2,
      size1: 0.5,
      color: [1, 0.8, 0.2],
      alpha: 0.9,
    })
    fx.update(0.05, 1.0, 1.0)
    smoke.spawn({
      x: 0,
      y: 10,
      z: 0,
      vx: 0,
      vy: 1,
      vz: 0,
      life: 1.5,
      size0: 1,
      size1: 3,
      color: [0.5, 0.5, 0.5],
      alpha: 0.7,
    })
    smoke.update(0.05, 1.0, 1.0)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#0b1119')
    const fog = new THREE.Fog('#0b1119', 180, 300)
    const hemi = new THREE.HemisphereLight('#3d4c68', '#1a120c', 0.6)
    const sun = new THREE.DirectionalLight('#9fb9ff', 1.0)
    const st: World3DState = {
      lavaFlare: 1,
      mushroomFlare: 1,
      crystalFlare: 1,
      statueFlare: 1,
      bridgeFlare: 1,
      wheelBoost: 1,
      forgeFlare: 1,
      quarryBoost: 1,
    }

    applyWorldTheme(
      {
        hemi,
        sun,
        scene,
        fog,
        bloom: { strength: 0.6, threshold: 0.9 } as unknown as UnrealBloomPass,
        renderer: { toneMappingExposure: 1.0 } as unknown as THREE.WebGLRenderer,
        water: waterMat,
        falls: fallsMat,
        glow,
        fx,
      },
      1.0,
      st,
    )

    const liveLights: LiveLight[] = build.lights.map((spec, idx) => ({
      light: new THREE.PointLight(spec.color, spec.intensity, spec.distance),
      base: spec.intensity,
      flicker: spec.flicker ?? 0.2,
      key: spec.key ?? 'forge',
      phase: idx * 0.7,
    }))

    animateWorldLightsAndMaterials({
      lights: liveLights,
      mats,
      time: 2.5,
      themeT: 0.5,
      st,
    })

    const liveEmitters: LiveEmitter[] = build.emitters.map((e) => ({ ...e, acc: 1 }))
    const counters = { sprayAcc: 1, sparkTimer: 0, dustAcc: 1 }
    stepWorldParticles({
      emitters: liveEmitters,
      anim: build.anim,
      smoke,
      fx,
      counters,
      dt: 0.2,
      time: 2.5,
      st,
      lightT: 0.5,
    })

    if (build.anim.trainPath && build.anim.trainPath.length > 1) {
      const cum = [0]
      let len = 0
      for (let i = 1; i < build.anim.trainPath.length; i++) {
        len += build.anim.trainPath[i].distanceTo(build.anim.trainPath[i - 1])
        cum.push(len)
      }
      const trainState = {
        trainLen: len || 1,
        trainCum: cum,
        trainS: 0,
        trainDir: 1,
        trainWait: 0,
        trainBoost: 1,
        engineSmokeAcc: 1,
        tmpVec: new THREE.Vector3(),
      }
      placeObjectOnPath(new THREE.Object3D(), build.anim.trainPath, 0.5, 0.2)
      for (let i = 0; i < 4; i++) {
        stepTrainMotion(build.anim, trainState, smoke, 0.4)
      }
    }

    // Graceful null fallback when WebGL is unavailable in jsdom
    SvartalfheimWorld3D.resetInstanceForTesting()
    expect(SvartalfheimWorld3D.get(nodes)).toBeNull()
    expect(SvartalfheimWorld3D.get(nodes)).toBeNull()
  })
})
