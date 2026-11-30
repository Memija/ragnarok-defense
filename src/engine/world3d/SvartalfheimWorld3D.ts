/**
 * SvartalfheimWorld3D — real-time WebGL diorama of the dwarven realm.
 *
 * Fully procedural (no background images): sculpted cavern terrain, dwarven citadel, forge, waterwheel,
 * quarry, mines, viaduct & train, flowing water, lava, lights, shadows, bloom and particle life.
 * Rendered with an orthographic camera locked to the MapMenu's 2D camera so UI overlays stay aligned.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createTexturesSteps, createMaterials, createWaterMaterial, createLavaMaterial } from './materials';
import { buildTerrainSteps, buildWaterGeometry, worldRibbon } from './terrain';
import { buildStructures, Batch, type WorldBuild, type EmitterSpec, type AnimRefs } from './structures';
import { ParticlePool } from './particles';
import { MAP_W, SIN_P, COS_P, toWorld, type Pt } from './layout';
import { rand } from './noise';

export interface World3DState {
  lavaFlare: number;
  mushroomFlare: number;
  crystalFlare: number;
  statueFlare: number;
  bridgeFlare: number;
  wheelBoost: number;
  forgeFlare: number;
  quarryBoost: number;
}

export interface World3DView {
  w: number;
  h: number;
  dpr: number;
  mapDw: number;
  zoom: number;
  panX: number;
  panY: number;
  time: number;
  dt: number;
  light: number;
}

const CAM_DIST = 200;

interface LiveLight { light: THREE.PointLight; base: number; flicker: number; key: string; phase: number }
interface LiveEmitter extends EmitterSpec { acc: number }

const lerpColor = (out: THREE.Color, a: THREE.Color, b: THREE.Color, t: number) => out.copy(a).lerp(b, t);

/** Dark (cavern night) → Light (sunlit cavern) palette, allocated once. */
const THEME = {
  hemiSky: [new THREE.Color('#4a5a7a'), new THREE.Color('#fff2da')],
  hemiGround: [new THREE.Color('#21170f'), new THREE.Color('#8a6a44')],
  sun: [new THREE.Color('#a8bfff'), new THREE.Color('#ffe9c4')],
  fog: [new THREE.Color('#0b1119'), new THREE.Color('#d6c09a')],
  deep: [new THREE.Color('#042531'), new THREE.Color('#145f6e')],
  shallow: [new THREE.Color('#1597ab'), new THREE.Color('#4cbfc6')]
} as const;

export class SvartalfheimWorld3D {
  private static instance: SvartalfheimWorld3D | null = null;
  private static failed = false;

  static get(nodes: ReadonlyArray<Pt>): SvartalfheimWorld3D | null {
    if (SvartalfheimWorld3D.failed) return null;
    if (!SvartalfheimWorld3D.instance) {
      try {
        SvartalfheimWorld3D.instance = new SvartalfheimWorld3D(nodes);
      } catch (err) {
        console.warn('[Svartalfheim3D] WebGL world unavailable, using fallback', err);
        SvartalfheimWorld3D.failed = true;
        return null;
      }
    }
    return SvartalfheimWorld3D.instance;
  }

  readonly canvas: HTMLCanvasElement;
  /** Map-space anchors of built landmarks (filled once the world is ready). */
  anchors: Record<string, Pt> = {};
  /** True once the world is fully built, shaders are compiled and frames can be shown. */
  ready = false;
  private revealT = 0;
  private readyAt = 0;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.OrthographicCamera;
  private readonly composer: EffectComposer;
  private readonly bloom: UnrealBloomPass;
  private readonly hemi: THREE.HemisphereLight;
  private readonly sun: THREE.DirectionalLight;
  private readonly fog: THREE.Fog;
  private readonly lights: LiveLight[] = [];
  private readonly emitters: LiveEmitter[] = [];
  private readonly fx: ParticlePool;
  private readonly smoke: ParticlePool;
  private glow!: ParticlePool;
  private mats!: Record<string, THREE.Material>;
  private water!: THREE.ShaderMaterial;
  private falls!: THREE.ShaderMaterial;
  private lava!: THREE.ShaderMaterial;
  private anim: Partial<AnimRefs> = {};
  private trainLen = 1;
  private trainCum: number[] = [0];
  private job: Generator<void, void> | null;
  private compiling = false;
  private idleScheduled = false;
  private readonly buildStart = performance.now();
  private trainS = 0;
  private trainDir = 1;
  private trainWait = 0;
  private trainBoost = 0;
  private sparkTimer = 0;
  private dustAcc = 0;
  private sprayAcc = 0;
  private themeT = 0;
  private emaDt = 0.016;
  private qualityCap = 1.75;
  private framesSinceQuality = 0;
  private engineSmokeAcc = 0;
  private lost = false;
  private sizeKey = '';
  private readonly tmpVec = new THREE.Vector3();

  private constructor(nodes: ReadonlyArray<Pt>) {
    this.canvas = document.createElement('canvas');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    this.canvas.addEventListener('webglcontextrestored', () => { this.lost = false; });

    this.fog = new THREE.Fog('#0b1119', 182, 300);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color('#0b1119');

    // Lighting rig
    this.hemi = new THREE.HemisphereLight('#3d4c68', '#1a120c', 0.6);
    this.sun = new THREE.DirectionalLight('#9fb9ff', 1.0);
    this.sun.position.set(-38, 82, 10);
    this.sun.target.position.set(0, 0, 0);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -72; sc.right = 72; sc.top = 62; sc.bottom = -62; sc.near = 10; sc.far = 240;
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.05;
    this.scene.add(this.hemi, this.sun, this.sun.target);

    this.smoke = new ParticlePool(900, false);
    this.fx = new ParticlePool(2400, true);
    this.scene.add(this.smoke.points, this.fx.points);

    // Camera & post-processing
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 600);
    this.camera.position.set(0, CAM_DIST * SIN_P, CAM_DIST * COS_P);
    this.camera.lookAt(0, 0, 0);
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.45, 0.9);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    // The heavy world generation runs incrementally across frames so opening the map never freezes
    this.job = this.buildSteps(nodes);
  }

  /** Fade-in factor (0..1) for compositing the world over the loading backdrop. */
  get reveal(): number {
    return this.ready ? this.revealT : 0;
  }

  private *buildSteps(nodes: ReadonlyArray<Pt>): Generator<void, void> {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    yield;

    const textures = yield* createTexturesSteps();
    const mats = createMaterials(textures);
    this.mats = mats;
    yield;

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: textures.rock,
      bumpMap: textures.rockBump,
      bumpScale: 1.7,
      roughness: 0.95,
      side: THREE.DoubleSide
    });
    const { field, mesh } = yield* buildTerrainSteps(terrainMat);
    this.scene.add(mesh);
    yield;

    const root = new THREE.Group();
    this.scene.add(root);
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
      flume: []
    };
    yield* buildStructures(build, nodes);
    yield;
    root.add(build.B.build(mats));
    this.anim = build.anim;
    yield;

    // Flowing water, roaring falls & molten lava
    this.water = createWaterMaterial({ speed: 0.9, alongScale: 1, foam: 1, streak: 1 });
    this.falls = createWaterMaterial({ speed: 3.0, alongScale: 5.0, foam: 2.6, streak: 4.0 });
    this.lava = createLavaMaterial();
    const wg = buildWaterGeometry(field);
    // Canal shares the river's live uniforms but feathers in where it branches off the river
    const canalMat = createWaterMaterial({ speed: 0.9, alongScale: 1, foam: 1, streak: 1 });
    canalMat.uniforms = { ...this.water.uniforms, uFadeIn: { value: 4.5 } };
    for (const [geo, mat, order] of [
      [wg.upper, this.water, 1], [wg.lower, this.water, 1], [wg.canal, canalMat, 2],
      [wg.falls, this.falls, 2], [wg.lava, this.lava, 1]
    ] as Array<[THREE.BufferGeometry, THREE.Material, number]>) {
      const m = new THREE.Mesh(geo, mat);
      m.renderOrder = order;
      m.frustumCulled = false;
      this.scene.add(m);
    }
    if (build.flume.length > 1) {
      const pts = build.flume.map(p => p.clone().add(new THREE.Vector3(0, 0.05, 0)));
      const fm = new THREE.Mesh(worldRibbon(pts, 0.32), this.falls);
      fm.renderOrder = 2;
      this.scene.add(fm);
      const end = pts[pts.length - 1];
      const drop = [end, end.clone().add(new THREE.Vector3(0.25, -1.3, 0.05))];
      const dm = new THREE.Mesh(worldRibbon(drop, 0.3), this.falls);
      dm.renderOrder = 2;
      this.scene.add(dm);
    }

    for (const L of build.lights) {
      const light = new THREE.PointLight(L.color, L.intensity, L.distance, 1.6);
      light.position.copy(L.pos);
      this.scene.add(light);
      this.lights.push({ light, base: L.intensity, flicker: L.flicker, key: L.key, phase: rand(L.pos.x + L.pos.z) * 10 });
    }

    // Particles: static lantern halos + emitters, pre-warmed so smoke & mist are alive on first sight
    this.glow = new ParticlePool(Math.max(1, build.glows.length), true);
    this.scene.add(this.glow.points);
    for (const g of build.glows) {
      this.glow.spawn({ x: g.pos.x, y: g.pos.y, z: g.pos.z, life: Infinity, size0: g.size, color: [g.color[0] * 1.25, g.color[1] * 1.25, g.color[2] * 1.25], alpha: g.alpha, phase: g.phase });
    }
    for (const e of build.emitters) this.emitters.push({ ...e, acc: rand(e.pos.x * 7 + e.pos.z) });
    yield;
    for (let i = 0; i < 90; i++) this.updateParticles(0.1, i * 0.1, this.neutralState(), 0);

    // Train path bookkeeping
    const path = this.anim.trainPath ?? [];
    this.trainCum = [0];
    for (let i = 1; i < path.length; i++) this.trainCum.push(this.trainCum[i - 1] + path[i].distanceTo(path[i - 1]));
    this.trainLen = this.trainCum[this.trainCum.length - 1] || 1;
    this.trainS = this.trainLen * 0.25;
    this.anchors = build.anchors;
  }

  /** Advance the incremental build within a per-frame time budget. */
  private advanceBuild(budgetMs: number) {
    if (!this.job) return;
    const end = performance.now() + budgetMs;
    do {
      if (this.job.next().done) {
        this.job = null;
        this.startCompile();
        return;
      }
    } while (performance.now() < end);
  }

  /** Keep forging the world in small idle-time slices without disturbing whatever is on screen. */
  buildInBackground() {
    if (this.idleScheduled || !this.job) return;
    this.idleScheduled = true;
    type IdleDeadline = { timeRemaining(): number };
    const ric: (cb: (d: IdleDeadline) => void, o?: { timeout: number }) => void =
      (window as unknown as { requestIdleCallback?: typeof ric }).requestIdleCallback?.bind(window) ??
      ((cb) => { setTimeout(() => cb({ timeRemaining: () => 8 }), 32); });
    ric((deadline) => {
      this.idleScheduled = false;
      if (!this.job) return;
      this.advanceBuild(Math.max(4, Math.min(14, deadline.timeRemaining())));
      this.buildInBackground();
    }, { timeout: 250 });
  }

  /** Render a single off-screen frame at the expected map size so GPU uploads happen ahead of time. */
  private warmRender() {
    const rect = document.body.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    const pr = Math.min(Math.min(window.devicePixelRatio || 1, 2), this.qualityCap);
    this.sizeKey = `${w}|${h}|${pr}`;
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(pr);
    this.composer.setSize(w, h);
    this.composer.render(0.016);
  }

  /** Compile every shader off the critical path (parallel compile where supported), then reveal. */
  private startCompile() {
    this.compiling = true;
    const done = () => {
      if (!this.compiling) return;
      this.compiling = false;
      // One hidden warm-up frame uploads textures & shadow maps before the player ever sees the map
      try { this.warmRender(); } catch { /* best effort */ }
      this.ready = true;
      this.readyAt = performance.now();
      this.emaDt = 0.016;
      this.framesSinceQuality = 0;
      performance.measure('svartalfheim3d-build', { start: this.buildStart, end: performance.now() });
    };
    try {
      // Compile against the post-processing target the scene really renders into (linear HDR, no
      // tone mapping) so the programs match and nothing recompiles on the first visible frame.
      const prev = this.renderer.getRenderTarget();
      this.renderer.setRenderTarget(this.composer.renderTarget1);
      const pending = this.renderer.compileAsync(this.scene, this.camera);
      this.renderer.setRenderTarget(prev);
      pending.then(done, done);
    } catch {
      done();
    }
  }
  private neutralState(): World3DState {
    return { lavaFlare: 0, mushroomFlare: 0, crystalFlare: 0, statueFlare: 0, bridgeFlare: 0, wheelBoost: 0, forgeFlare: 0, quarryBoost: 0 };
  }

  /** Send the royal ore train rolling at full steam. */
  dispatchTrain() {
    this.trainBoost = 1;
    this.trainWait = 0;
  }

  /** Render one frame matched to the MapMenu camera. Returns the WebGL canvas, or null if unavailable. */
  render(view: World3DView, state: World3DState): HTMLCanvasElement | null {
    if (this.lost || view.w <= 0 || view.h <= 0) return null;
    if (!this.ready) {
      // The player is looking at the map and waiting: forge with a generous budget so it finishes fast
      this.advanceBuild(40);
      return null;
    }
    this.revealT = Math.min(1, (performance.now() - this.readyAt) / 700);
    // Adaptive resolution: step down on slow GPUs, keep crisp on fast ones
    this.emaDt += (Math.min(0.1, view.dt) - this.emaDt) * 0.04;
    this.framesSinceQuality++;
    if (this.framesSinceQuality > 120 && this.emaDt > 0.026 && this.qualityCap > 0.75) {
      this.qualityCap = Math.max(0.75, this.qualityCap - 0.35);
      this.framesSinceQuality = 0;
    }
    const pr = Math.min(view.dpr, this.qualityCap);
    const key = `${view.w}|${view.h}|${pr}`;
    if (key !== this.sizeKey) {
      this.sizeKey = key;
      this.renderer.setPixelRatio(pr);
      this.renderer.setSize(view.w, view.h, false);
      this.composer.setPixelRatio(pr);
      this.composer.setSize(view.w, view.h);
    }

    const s = view.mapDw / MAP_W;
    const cam = this.camera;
    cam.left = -view.w / 2 / s;
    cam.right = view.w / 2 / s;
    cam.top = view.h / 2 / s;
    cam.bottom = -view.h / 2 / s;
    cam.zoom = view.zoom;
    const offX = -view.panX / (s * view.zoom);
    const offY = view.panY / (s * view.zoom);
    const tx = offX, ty = offY * COS_P, tz = -offY * SIN_P;
    cam.position.set(tx, ty + CAM_DIST * SIN_P, tz + CAM_DIST * COS_P);
    cam.lookAt(tx, ty, tz);
    cam.updateProjectionMatrix();

    const pxPerUnit = s * view.zoom * pr;
    this.fx.material.uniforms.uScale.value = pxPerUnit;
    this.smoke.material.uniforms.uScale.value = pxPerUnit;
    this.applyTheme(view.light, state);
    this.animate(view.time, view.dt, state);
    this.updateParticles(view.dt, view.time, state, view.light);
    this.glow.update(0, view.time, pxPerUnit);
    this.composer.render(view.dt);
    return this.canvas;
  }

  private applyTheme(t: number, state: World3DState) {
    this.themeT = t;
    const P = THEME;
    lerpColor(this.hemi.color, P.hemiSky[0], P.hemiSky[1], t);
    lerpColor(this.hemi.groundColor, P.hemiGround[0], P.hemiGround[1], t);
    this.hemi.intensity = 0.9 + t * 1.2;
    lerpColor(this.sun.color, P.sun[0], P.sun[1], t);
    this.sun.intensity = 1.5 + t * 2.4;
    this.scene.environmentIntensity = 0.18 + t * 0.35;
    lerpColor(this.fog.color, P.fog[0], P.fog[1], t);
    (this.scene.background as THREE.Color).copy(this.fog.color);
    this.bloom.strength = 0.6 - t * 0.38;
    this.bloom.threshold = 0.9 + t * 0.08;
    this.renderer.toneMappingExposure = 1.05 + t * 0.12;
    const wu = this.water.uniforms;
    lerpColor(wu.uDeep.value, P.deep[0], P.deep[1], t);
    lerpColor(wu.uShallow.value, P.shallow[0], P.shallow[1], t);
    wu.uGlow.value = 0.95 - t * 0.12;
    const fu = this.falls.uniforms;
    fu.uDeep.value.copy(wu.uDeep.value);
    fu.uShallow.value.copy(wu.uShallow.value);
    fu.uGlow.value = 1.05 - t * 0.12 + state.wheelBoost * 0.15;
    this.glow.setAlphaMul(1 - t * 0.6);
    this.fx.setAlphaMul(1 - t * 0.35);
  }

  private animate(time: number, dt: number, st: World3DState) {
    this.water.uniforms.uTime.value = time;
    this.falls.uniforms.uTime.value = time;
    this.lava.uniforms.uTime.value = time;
    this.lava.uniforms.uHeat.value = (1 + st.lavaFlare * 0.9) * (1 - this.themeT * 0.3);

    const a = this.anim;
    if (a.wheel) a.wheel.rotation.z -= (0.55 + st.wheelBoost * 2.2) * dt;
    if (a.ivaldiCrystal && a.ivaldiBase !== undefined) {
      a.ivaldiCrystal.rotation.y += dt * 0.9;
      a.ivaldiCrystal.position.y = a.ivaldiBase + Math.sin(time * 1.4) * 0.3;
    }
    if (a.craneRope && a.craneBucket && a.craneTip) {
      const len = 2.5 + (Math.sin(time * (0.45 + st.quarryBoost * 1.2)) * 0.5 + 0.5) * 6.0;
      a.craneRope.position.set(a.craneTip.x, a.craneTip.y - len / 2, a.craneTip.z);
      a.craneRope.scale.y = len;
      a.craneBucket.position.set(a.craneTip.x, a.craneTip.y - len - 0.3, a.craneTip.z);
      a.craneBucket.rotation.y = Math.sin(time * 0.7) * 0.4;
    }
    if (a.quarryCart && a.quarryPath && a.quarryPath.length > 1) {
      const t = Math.sin(time * (0.35 + st.quarryBoost * 1.1)) * 0.5 + 0.5;
      this.placeOnPath(a.quarryCart, a.quarryPath, t, 0);
    }
    if (a.cage && a.sheave && a.cageTop !== undefined && a.cageBottom !== undefined) {
      const k = Math.sin(time * 0.42) * 0.5 + 0.5;
      a.cage.position.y = a.cageBottom + k * (a.cageTop - a.cageBottom);
      a.sheave.rotation.z = -a.cage.position.y * 1.3;
    }
    this.animateTrain(dt);

    // Flickering lights & flare reactions
    const theme = 1 - this.themeT * 0.45;
    for (const L of this.lights) {
      const f = L.flicker;
      const n = Math.sin(time * 9.1 + L.phase) * 0.5 + Math.sin(time * 15.7 + L.phase * 2.1) * 0.3 + Math.sin(time * 3.3 + L.phase) * 0.2;
      let boost = 1;
      if (L.key === 'forge') boost += st.forgeFlare * 1.2;
      else if (L.key === 'lava') boost += st.lavaFlare * 1.6;
      else if (L.key === 'crystal') boost += st.crystalFlare * 1.8;
      else if (L.key === 'mushroom') boost += st.mushroomFlare * 1.8;
      else if (L.key === 'statue') boost += st.statueFlare * 1.8;
      L.light.intensity = L.base * theme * boost * (1 + n * f * 0.5);
    }
    const m = this.mats as Record<string, THREE.MeshStandardMaterial & THREE.MeshBasicMaterial>;
    m.crystalCyan.emissiveIntensity = (1.15 + Math.sin(time * 1.9) * 0.2) * (1 + st.crystalFlare * 1.6);
    m.crystalViolet.emissiveIntensity = 1.35 + Math.sin(time * 2.4 + 1) * 0.25;
    m.crystalGold.emissiveIntensity = 1.0 + Math.sin(time * 3.1) * 0.2;
    m.mushViolet.emissiveIntensity = (0.7 + Math.sin(time * 1.6) * 0.15) * (1 + st.mushroomFlare * 1.8);
    m.mushCyan.emissiveIntensity = (0.7 + Math.sin(time * 1.6 + 2) * 0.15) * (1 + st.mushroomFlare * 1.8);
    const fl = (0.86 + Math.sin(time * 13) * 0.08 + Math.sin(time * 21) * 0.06) * (1 + st.forgeFlare * 0.6);
    m.fire.color.setRGB(6.0 * fl, 2.1 * fl, 0.35 * fl, THREE.LinearSRGBColorSpace);
    const rp = 0.75 + Math.sin(time * 1.3) * 0.25;
    m.rune.color.setRGB(2.4 * rp, 0.95 * rp, 4.6 * rp, THREE.LinearSRGBColorSpace);
  }

  private placeOnPath(obj: THREE.Object3D, path: THREE.Vector3[], t: number, yOff: number) {
    const f = Math.max(0, Math.min(0.9999, t)) * (path.length - 1);
    const i = Math.floor(f);
    const k = f - i;
    const p0 = path[i], p1 = path[i + 1];
    obj.position.set(p0.x + (p1.x - p0.x) * k, p0.y + (p1.y - p0.y) * k + yOff, p0.z + (p1.z - p0.z) * k);
    obj.rotation.y = Math.atan2(-(p1.z - p0.z), p1.x - p0.x);
  }

  private sampleTrain(s: number, out: THREE.Vector3): number {
    const path = this.anim.trainPath!;
    const cum = this.trainCum;
    const cs = Math.max(0, Math.min(this.trainLen - 0.001, s));
    let i = 0;
    while (i < cum.length - 2 && cum[i + 1] < cs) i++;
    const k = (cs - cum[i]) / Math.max(1e-6, cum[i + 1] - cum[i]);
    const p0 = path[i], p1 = path[i + 1];
    out.set(p0.x + (p1.x - p0.x) * k, p0.y + (p1.y - p0.y) * k, p0.z + (p1.z - p0.z) * k);
    return Math.atan2(-(p1.z - p0.z), p1.x - p0.x);
  }

  private animateTrain(dt: number) {
    const cars = this.anim.train;
    if (!cars || !this.anim.trainPath || this.anim.trainPath.length < 2) return;
    if (this.trainBoost > 0) this.trainBoost = Math.max(0, this.trainBoost - dt * 0.12);
    const spacing = 1.75;
    const span = spacing * (cars.length - 1);
    if (this.trainWait > 0) {
      this.trainWait -= dt;
    } else {
      const speed = 2.6 + this.trainBoost * 5.5;
      this.trainS += this.trainDir * speed * dt;
      const minS = span + 0.4;
      const maxS = this.trainLen - 0.4;
      if (this.trainS >= maxS) { this.trainS = maxS; this.trainDir = -1; this.trainWait = 2.5; }
      else if (this.trainS <= minS) { this.trainS = minS; this.trainDir = 1; this.trainWait = 2.5; }
    }
    const v = this.tmpVec;
    for (let c = 0; c < cars.length; c++) {
      // Push-pull consist: the engine stays at the Nidavellir end and the wagons keep their order,
      // so reversing at either terminus never makes cars jump around the engine.
      const ry = this.sampleTrain(this.trainS - c * spacing, v);
      cars[c].position.set(v.x, v.y + 0.02, v.z);
      cars[c].rotation.y = ry;
    }
    if (this.trainWait <= 0) {
      this.engineSmokeAcc += dt * (5 + this.trainBoost * 8);
      const eng = cars[0];
      while (this.engineSmokeAcc >= 1) {
        this.engineSmokeAcc -= 1;
        const fx = Math.cos(eng.rotation.y) * 0.6, fz = -Math.sin(eng.rotation.y) * 0.6;
        this.smoke.spawn({ x: eng.position.x + fx, y: eng.position.y + 1.4, z: eng.position.z + fz, vx: (rand(this.trainS) - 0.5) * 0.4, vy: 1.4, vz: 0, life: 2.6, size0: 0.5, size1: 2.6, color: [0.62, 0.6, 0.58], alpha: 0.42, drag: 0.4, wobble: 0.3 });
      }
    }
  }

  private updateParticles(dt: number, time: number, st: World3DState, t: number) {
    const smokeCol: [number, number, number] = [0.2 + t * 0.5, 0.19 + t * 0.48, 0.18 + t * 0.45];
    for (const e of this.emitters) {
      let mult = 1;
      if (e.tag === 'forge') mult += st.forgeFlare * 2.2;
      else if (e.tag === 'lava') mult += st.lavaFlare * 3;
      else if (e.tag === 'mushroom') mult += st.mushroomFlare * 4;
      else if (e.tag === 'crystal') mult += st.crystalFlare * 5;
      else if (e.tag === 'statue') mult += st.statueFlare * 2.5;
      else if (e.tag === 'flume') mult += st.wheelBoost * 2.5;
      e.acc += e.rate * mult * dt;
      while (e.acc >= 1) {
        e.acc -= 1;
        this.emit(e, smokeCol);
      }
    }
    // Waterwheel churn
    const ws = this.anim.wheelSpray;
    if (ws) {
      this.sprayAcc += (16 + st.wheelBoost * 34) * dt;
      while (this.sprayAcc >= 1) {
        this.sprayAcc -= 1;
        this.smoke.spawn({ x: ws.x + (Math.random() - 0.5) * 1.6, y: ws.y, z: ws.z + (Math.random() - 0.5) * 0.8, vx: (Math.random() - 0.3) * 2.2, vy: 1.8 + Math.random() * 1.8, vz: (Math.random() - 0.5) * 0.8, accY: -7, life: 0.7 + Math.random() * 0.4, size0: 0.28, size1: 0.12, color: [0.86, 0.97, 1.0], alpha: 0.75 });
      }
    }
    // Anvil hammer sparks
    const an = this.anim.anvil;
    if (an) {
      this.sparkTimer -= dt * (1 + st.forgeFlare * 1.5);
      if (this.sparkTimer <= 0) {
        this.sparkTimer = 1.25 + Math.random() * 0.5;
        for (let i = 0; i < 16; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 1.5 + Math.random() * 3.2;
          this.fx.spawn({ x: an.x, y: an.y, z: an.z, vx: Math.cos(a) * sp, vy: 2 + Math.random() * 3.5, vz: Math.sin(a) * sp, accY: -14, life: 0.45 + Math.random() * 0.45, size0: 0.2, size1: 0.06, color: [4, 2.3, 0.6], alpha: 1 });
        }
      }
    }
    // Drifting cavern motes
    this.dustAcc += dt * 7;
    while (this.dustAcc >= 1) {
      this.dustAcc -= 1;
      const p = toWorld(Math.random() * 1.04 - 0.02, 0.05 + Math.random() * 0.95, 1.5 + Math.random() * 6);
      this.fx.spawn({ x: p.x, y: p.y, z: p.z, vx: 0.15, vy: 0.08, vz: 0, life: 7 + Math.random() * 4, size0: 0.16, size1: 0.1, color: [1.3, 1.0, 0.55], alpha: 0.45, wobble: 0.3 });
    }
    this.fx.update(dt, time, this.fx.material.uniforms.uScale.value);
    this.smoke.update(dt, time, this.smoke.material.uniforms.uScale.value);
  }

  private emit(e: LiveEmitter, smokeCol: [number, number, number]) {
    const r = () => Math.random() - 0.5;
    const p = e.pos;
    const sp = e.spread;
    switch (e.kind) {
      case 'smoke': {
        const dark = e.tag === 'forge' ? 0.7 : 1;
        this.smoke.spawn({ x: p.x + r() * sp, y: p.y, z: p.z + r() * sp, vx: 0.35 + Math.random() * 0.25, vy: 1.0 + Math.random() * 0.5, vz: r() * 0.2, life: 4.5 + Math.random() * 1.8, size0: e.tag === 'house' ? 0.5 : 0.9, size1: e.tag === 'house' ? 2.4 : 4.8, color: [smokeCol[0] * dark, smokeCol[1] * dark, smokeCol[2] * dark], alpha: e.tag === 'house' ? 0.28 : 0.4, drag: 0.12, wobble: 0.22 });
        break;
      }
      case 'embers': {
        const violet = e.tag === 'violet';
        this.fx.spawn({ x: p.x + r() * sp, y: p.y, z: p.z + r() * sp, vx: r() * 0.8, vy: 1.6 + Math.random() * 1.6, vz: r() * 0.8, life: 1.4 + Math.random() * 1.6, size0: 0.24, size1: 0.08, color: violet ? [1.8, 0.7, 3.0] : [3.0, 1.0, 0.18], alpha: 1, drag: 0.25, wobble: 0.7 });
        break;
      }
      case 'flame':
        this.fx.spawn({ x: p.x + r() * sp, y: p.y, z: p.z + r() * sp, vx: r() * 0.3, vy: 1.1 + Math.random() * 0.7, vz: r() * 0.3, life: 0.4 + Math.random() * 0.35, size0: 0.62, size1: 0.12, color: [3.2, 1.25, 0.25], alpha: 0.9 });
        break;
      case 'mist':
        this.smoke.spawn({ x: p.x + r() * sp * 2, y: p.y, z: p.z + r() * sp, vx: r() * 0.8, vy: 0.7 + Math.random() * 0.8, vz: 0.3 + Math.random() * 0.4, life: 2.8 + Math.random() * 1.2, size0: 1.2, size1: 4.2, color: [0.8, 0.95, 1.0], alpha: 0.1, drag: 0.2 });
        break;
      case 'spray':
        this.smoke.spawn({ x: p.x + r() * sp, y: p.y, z: p.z + r() * sp, vx: r() * 1.2, vy: 0.6 + Math.random(), vz: r() * 0.6, accY: -8, life: 0.6 + Math.random() * 0.3, size0: 0.3, size1: 0.14, color: [0.88, 0.98, 1.0], alpha: 0.7 });
        break;
      case 'spores': {
        const vio = Math.random() > 0.45;
        this.fx.spawn({ x: p.x + r() * sp * 2, y: p.y + r() * 1.2, z: p.z + r() * sp, vx: r() * 0.3, vy: 0.3 + Math.random() * 0.45, vz: r() * 0.3, life: 4.5 + Math.random() * 3, size0: 0.3, size1: 0.18, color: vio ? [1.3, 0.55, 2.4] : [0.35, 1.5, 2.4], alpha: 0.95, wobble: 0.55 });
        break;
      }
      case 'sparkle': {
        const col: [number, number, number] = e.tag === 'gold' ? [3.2, 2.2, 0.7] : e.tag === 'violet' ? [2.2, 1.0, 3.6] : [1.8, 2.8, 3.4];
        this.fx.spawn({ x: p.x + r() * sp * 2, y: p.y + r() * sp, z: p.z + r() * sp * 2, vy: 0.2, life: 0.5 + Math.random() * 0.7, size0: 0.55, size1: 0.02, color: col, alpha: 1 });
        break;
      }
      case 'sparks':
        break;
    }
  }
}
