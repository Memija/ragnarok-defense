import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'

import { COS_P, MAP_W, type Pt, SIN_P } from './layout'
import {
  createLavaMaterial,
  createMaterials,
  createTexturesSteps,
  createWaterMaterial,
} from './materials'
import { rand } from './noise'
import { ParticlePool } from './particles'
import { type AnimRefs, Batch, buildStructures, type WorldBuild } from './structures'
import { buildTerrainSteps, buildWaterGeometry, worldRibbon } from './terrain'
import {
  animateWorldLightsAndMaterials,
  applyWorldTheme,
  type LiveEmitter,
  type LiveLight,
  type ParticleStepCounters,
  placeObjectOnPath,
  stepTrainMotion,
  stepWorldParticles,
  type TrainMotionState,
  type World3DState,
  type World3DView,
} from './world-effects'

export type { World3DState, World3DView }

const CAM_DIST = 200

export class SvartalfheimWorld3D {
  private static instance: SvartalfheimWorld3D | null = null
  private static failed = false

  static get(nodes: ReadonlyArray<Pt>): SvartalfheimWorld3D | null {
    if (SvartalfheimWorld3D.failed || typeof document === 'undefined') {
      return null
    }
    if (!SvartalfheimWorld3D.instance) {
      const canvas = document.createElement('canvas')
      const attrs: WebGLContextAttributes = {
        antialias: false,
        alpha: false,
        powerPreference: 'high-performance',
      }
      const gl =
        (canvas.getContext('webgl2', attrs) as WebGL2RenderingContext | null) ||
        (canvas.getContext('webgl', attrs) as WebGLRenderingContext | null)
      if (!gl) {
        SvartalfheimWorld3D.failed = true
        return null
      }
      try {
        SvartalfheimWorld3D.instance = new SvartalfheimWorld3D(nodes, canvas, gl)
      } catch (err) {
        console.warn('[Svartalfheim3D] WebGL world unavailable, using fallback', err)
        SvartalfheimWorld3D.failed = true
        return null
      }
    }
    return SvartalfheimWorld3D.instance
  }

  static resetInstanceForTesting(): void {
    SvartalfheimWorld3D.instance = null
    SvartalfheimWorld3D.failed = false
  }

  readonly canvas: HTMLCanvasElement
  anchors: Record<string, Pt> = {}
  ready = false
  private revealT = 0
  private readyAt = 0
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera: THREE.OrthographicCamera
  private readonly composer: EffectComposer
  private readonly bloom: UnrealBloomPass
  private readonly hemi: THREE.HemisphereLight
  private readonly sun: THREE.DirectionalLight
  private readonly fog: THREE.Fog
  private readonly lights: LiveLight[] = []
  private readonly emitters: LiveEmitter[] = []
  private readonly fx: ParticlePool
  private readonly smoke: ParticlePool
  private glow!: ParticlePool
  private mats!: Record<string, THREE.Material>
  private water!: THREE.ShaderMaterial
  private falls!: THREE.ShaderMaterial
  private lava!: THREE.ShaderMaterial
  private anim: Partial<AnimRefs> = {}
  private trainState: TrainMotionState = {
    trainLen: 1,
    trainCum: [0],
    trainS: 0,
    trainDir: 1,
    trainWait: 0,
    trainBoost: 0,
    engineSmokeAcc: 0,
    tmpVec: new THREE.Vector3(),
  }
  private job: Generator<void, void> | null
  private compiling = false
  private idleScheduled = false
  private readonly buildStart = performance.now()
  private particleCounters: ParticleStepCounters = { sprayAcc: 0, sparkTimer: 0, dustAcc: 0 }
  private themeT = 0
  private emaDt = 0.016
  private qualityCap = 1.75
  private framesSinceQuality = 0
  private lost = false
  private sizeKey = ''

  private constructor(
    nodes: ReadonlyArray<Pt>,
    canvas: HTMLCanvasElement,
    context: WebGLRenderingContext | WebGL2RenderingContext,
  ) {
    this.canvas = canvas
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      context,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    })
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.0
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      this.lost = true
    })
    this.canvas.addEventListener('webglcontextrestored', () => {
      this.lost = false
    })

    this.fog = new THREE.Fog('#0b1119', 182, 300)
    this.scene.fog = this.fog
    this.scene.background = new THREE.Color('#0b1119')

    this.hemi = new THREE.HemisphereLight('#3d4c68', '#1a120c', 0.6)
    this.sun = new THREE.DirectionalLight('#9fb9ff', 1.0)
    this.sun.position.set(-38, 82, 10)
    this.sun.target.position.set(0, 0, 0)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    const sc = this.sun.shadow.camera
    sc.left = -72
    sc.right = 72
    sc.top = 62
    sc.bottom = -62
    sc.near = 10
    sc.far = 240
    this.sun.shadow.bias = -0.0005
    this.sun.shadow.normalBias = 0.05
    this.scene.add(this.hemi, this.sun, this.sun.target)

    this.smoke = new ParticlePool(900, false)
    this.fx = new ParticlePool(2400, true)
    this.scene.add(this.smoke.points, this.fx.points)

    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 600)
    this.camera.position.set(0, CAM_DIST * SIN_P, CAM_DIST * COS_P)
    this.camera.lookAt(0, 0, 0)
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 })
    this.composer = new EffectComposer(this.renderer, rt)
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.45, 0.9)
    this.composer.addPass(this.bloom)
    this.composer.addPass(new OutputPass())

    this.job = this.buildSteps(nodes)
  }

  get reveal(): number {
    return this.ready ? this.revealT : 0
  }

  private *buildSteps(nodes: ReadonlyArray<Pt>): Generator<void, void> {
    const pmrem = new THREE.PMREMGenerator(this.renderer)
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    pmrem.dispose()
    yield

    const textures = yield* createTexturesSteps()
    const mats = createMaterials(textures)
    this.mats = mats
    yield

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: textures.rock,
      bumpMap: textures.rockBump,
      bumpScale: 1.7,
      roughness: 0.95,
      side: THREE.DoubleSide,
    })
    const { field, mesh } = yield* buildTerrainSteps(terrainMat)
    this.scene.add(mesh)
    yield

    const root = new THREE.Group()
    this.scene.add(root)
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
    yield* buildStructures(build, nodes)
    yield
    root.add(build.B.build(mats))
    this.anim = build.anim
    yield

    this.water = createWaterMaterial({ speed: 0.9, alongScale: 1, foam: 1, streak: 1 })
    this.falls = createWaterMaterial({ speed: 3.0, alongScale: 5.0, foam: 2.6, streak: 4.0 })
    this.lava = createLavaMaterial()
    const wg = buildWaterGeometry(field)
    const canalMat = createWaterMaterial({ speed: 0.9, alongScale: 1, foam: 1, streak: 1 })
    canalMat.uniforms = { ...this.water.uniforms, uFadeIn: { value: 4.5 } }
    for (const [geo, mat, order] of [
      [wg.upper, this.water, 1],
      [wg.lower, this.water, 1],
      [wg.canal, canalMat, 2],
      [wg.falls, this.falls, 2],
      [wg.lava, this.lava, 1],
    ] as Array<[THREE.BufferGeometry, THREE.Material, number]>) {
      const m = new THREE.Mesh(geo, mat)
      m.renderOrder = order
      m.frustumCulled = false
      this.scene.add(m)
    }
    if (build.flume.length > 1) {
      const pts = build.flume.map((p) => p.clone().add(new THREE.Vector3(0, 0.05, 0)))
      const fm = new THREE.Mesh(worldRibbon(pts, 0.32), this.falls)
      fm.renderOrder = 2
      this.scene.add(fm)
      const end = pts[pts.length - 1]
      const dm = new THREE.Mesh(
        worldRibbon([end, end.clone().add(new THREE.Vector3(0.25, -1.3, 0.05))], 0.3),
        this.falls,
      )
      dm.renderOrder = 2
      this.scene.add(dm)
    }

    for (const L of build.lights) {
      const light = new THREE.PointLight(L.color, L.intensity, L.distance, 1.6)
      light.position.copy(L.pos)
      this.scene.add(light)
      this.lights.push({
        light,
        base: L.intensity,
        flicker: L.flicker,
        key: L.key,
        phase: rand(L.pos.x + L.pos.z) * 10,
      })
    }

    this.glow = new ParticlePool(Math.max(1, build.glows.length), true)
    this.scene.add(this.glow.points)
    for (const g of build.glows) {
      this.glow.spawn({
        x: g.pos.x,
        y: g.pos.y,
        z: g.pos.z,
        life: Infinity,
        size0: g.size,
        color: [g.color[0] * 1.25, g.color[1] * 1.25, g.color[2] * 1.25],
        alpha: g.alpha,
        phase: g.phase,
      })
    }
    for (const e of build.emitters) {
      this.emitters.push({ ...e, acc: rand(e.pos.x * 7 + e.pos.z) })
    }
    yield
    for (let i = 0; i < 90; i++) {
      this.updateParticles(0.1, i * 0.1, this.neutralState(), 0)
    }

    const path = this.anim.trainPath ?? []
    this.trainState.trainCum = [0]
    for (let i = 1; i < path.length; i++) {
      this.trainState.trainCum.push(
        this.trainState.trainCum[i - 1] + path[i].distanceTo(path[i - 1]),
      )
    }
    this.trainState.trainLen = this.trainState.trainCum[this.trainState.trainCum.length - 1] || 1
    this.trainState.trainS = this.trainState.trainLen * 0.25
    this.anchors = build.anchors
  }

  private advanceBuild(budgetMs: number): void {
    if (!this.job) {
      return
    }
    const end = performance.now() + budgetMs
    do {
      if (this.job.next().done) {
        this.job = null
        this.startCompile()
        return
      }
    } while (performance.now() < end)
  }

  buildInBackground(): void {
    if (this.idleScheduled || !this.job) {
      return
    }
    this.idleScheduled = true
    type IdleDeadline = { timeRemaining(): number }
    const ric: (cb: (d: IdleDeadline) => void, o?: { timeout: number }) => void =
      (window as unknown as { requestIdleCallback?: typeof ric }).requestIdleCallback?.bind(
        window,
      ) ??
      ((cb) => {
        setTimeout(() => cb({ timeRemaining: () => 8 }), 32)
      })
    ric(
      (deadline) => {
        this.idleScheduled = false
        if (!this.job) {
          return
        }
        this.advanceBuild(Math.max(4, Math.min(14, deadline.timeRemaining())))
        this.buildInBackground()
      },
      { timeout: 250 },
    )
  }

  private warmRender(): void {
    const rect = document.body.getBoundingClientRect()
    const w = Math.max(1, Math.round(rect.width))
    const h = Math.max(1, Math.round(rect.height))
    const pr = Math.min(Math.min(window.devicePixelRatio || 1, 2), this.qualityCap)
    this.sizeKey = `${w}|${h}|${pr}`
    this.renderer.setPixelRatio(pr)
    this.renderer.setSize(w, h, false)
    this.composer.setPixelRatio(pr)
    this.composer.setSize(w, h)
    this.composer.render(0.016)
  }

  private startCompile(): void {
    this.compiling = true
    const done = () => {
      if (!this.compiling) {
        return
      }
      this.compiling = false
      try {
        this.warmRender()
      } catch {
        /* best effort */
      }
      this.ready = true
      this.readyAt = performance.now()
      this.emaDt = 0.016
      this.framesSinceQuality = 0
      performance.measure('svartalfheim3d-build', {
        start: this.buildStart,
        end: performance.now(),
      })
    }
    try {
      const prev = this.renderer.getRenderTarget()
      this.renderer.setRenderTarget(this.composer.renderTarget1)
      const pending = this.renderer.compileAsync(this.scene, this.camera)
      this.renderer.setRenderTarget(prev)
      pending.then(done, done)
    } catch {
      done()
    }
  }

  private neutralState(): World3DState {
    return {
      lavaFlare: 0,
      mushroomFlare: 0,
      crystalFlare: 0,
      statueFlare: 0,
      bridgeFlare: 0,
      wheelBoost: 0,
      forgeFlare: 0,
      quarryBoost: 0,
    }
  }

  dispatchTrain(): void {
    this.trainState.trainBoost = 1
    this.trainState.trainWait = 0
  }

  render(view: World3DView, state: World3DState): HTMLCanvasElement | null {
    if (this.lost || view.w <= 0 || view.h <= 0) {
      return null
    }
    if (!this.ready) {
      this.advanceBuild(40)
      return null
    }
    this.revealT = Math.min(1, (performance.now() - this.readyAt) / 700)
    this.emaDt += (Math.min(0.1, view.dt) - this.emaDt) * 0.04
    this.framesSinceQuality++
    if (this.framesSinceQuality > 120 && this.emaDt > 0.026 && this.qualityCap > 0.75) {
      this.qualityCap = Math.max(0.75, this.qualityCap - 0.35)
      this.framesSinceQuality = 0
    }
    const pr = Math.min(view.dpr, this.qualityCap)
    const key = `${view.w}|${view.h}|${pr}`
    if (key !== this.sizeKey) {
      this.sizeKey = key
      this.renderer.setPixelRatio(pr)
      this.renderer.setSize(view.w, view.h, false)
      this.composer.setPixelRatio(pr)
      this.composer.setSize(view.w, view.h)
    }

    const s = view.mapDw / MAP_W
    const cam = this.camera
    cam.left = -view.w / 2 / s
    cam.right = view.w / 2 / s
    cam.top = view.h / 2 / s
    cam.bottom = -view.h / 2 / s
    cam.zoom = view.zoom
    const offX = -view.panX / (s * view.zoom)
    const offY = view.panY / (s * view.zoom)
    const tx = offX
    const ty = offY * COS_P
    const tz = -offY * SIN_P
    cam.position.set(tx, ty + CAM_DIST * SIN_P, tz + CAM_DIST * COS_P)
    cam.lookAt(tx, ty, tz)
    cam.updateProjectionMatrix()

    const pxPerUnit = s * view.zoom * pr
    this.fx.material.uniforms.uScale.value = pxPerUnit
    this.smoke.material.uniforms.uScale.value = pxPerUnit
    this.themeT = view.light
    applyWorldTheme(
      {
        hemi: this.hemi,
        sun: this.sun,
        scene: this.scene,
        fog: this.fog,
        bloom: this.bloom,
        renderer: this.renderer,
        water: this.water,
        falls: this.falls,
        glow: this.glow,
        fx: this.fx,
      },
      view.light,
      state,
    )
    this.animate(view.time, view.dt, state)
    this.updateParticles(view.dt, view.time, state, view.light)
    this.glow.update(0, view.time, pxPerUnit)
    this.composer.render(view.dt)
    return this.canvas
  }

  private animate(time: number, dt: number, st: World3DState): void {
    this.water.uniforms.uTime.value = time
    this.falls.uniforms.uTime.value = time
    this.lava.uniforms.uTime.value = time
    this.lava.uniforms.uHeat.value = (1 + st.lavaFlare * 0.9) * (1 - this.themeT * 0.3)

    const a = this.anim
    if (a.wheel) {
      a.wheel.rotation.z -= (0.55 + st.wheelBoost * 2.2) * dt
    }
    if (a.ivaldiCrystal && a.ivaldiBase !== undefined) {
      a.ivaldiCrystal.rotation.y += dt * 0.9
      a.ivaldiCrystal.position.y = a.ivaldiBase + Math.sin(time * 1.4) * 0.3
    }
    if (a.craneRope && a.craneBucket && a.craneTip) {
      const len = 2.5 + (Math.sin(time * (0.45 + st.quarryBoost * 1.2)) * 0.5 + 0.5) * 6.0
      a.craneRope.position.set(a.craneTip.x, a.craneTip.y - len / 2, a.craneTip.z)
      a.craneRope.scale.y = len
      a.craneBucket.position.set(a.craneTip.x, a.craneTip.y - len - 0.3, a.craneTip.z)
      a.craneBucket.rotation.y = Math.sin(time * 0.7) * 0.4
    }
    if (a.quarryCart && a.quarryPath && a.quarryPath.length > 1) {
      const t = Math.sin(time * (0.35 + st.quarryBoost * 1.1)) * 0.5 + 0.5
      placeObjectOnPath(a.quarryCart, a.quarryPath, t, 0)
    }
    if (a.cage && a.sheave && a.cageTop !== undefined && a.cageBottom !== undefined) {
      const k = Math.sin(time * 0.42) * 0.5 + 0.5
      a.cage.position.y = a.cageBottom + k * (a.cageTop - a.cageBottom)
      a.sheave.rotation.z = -a.cage.position.y * 1.3
    }
    stepTrainMotion(this.anim, this.trainState, this.smoke, dt)
    animateWorldLightsAndMaterials({
      lights: this.lights,
      mats: this.mats,
      time,
      themeT: this.themeT,
      st,
    })
  }

  private updateParticles(dt: number, time: number, st: World3DState, lightT: number): void {
    stepWorldParticles({
      emitters: this.emitters,
      anim: this.anim,
      smoke: this.smoke,
      fx: this.fx,
      counters: this.particleCounters,
      dt,
      time,
      st,
      lightT,
    })
  }
}
