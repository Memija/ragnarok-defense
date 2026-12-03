/**
 * Lightweight CPU particle pool rendered as soft GPU points (embers, smoke, mist, spores, sparks, lantern halos).
 */
import * as THREE from 'three'

import { createParticleMaterial } from './materials'

export interface SpawnOpts {
  x: number
  y: number
  z: number
  vx?: number
  vy?: number
  vz?: number
  life: number
  size0: number
  size1?: number
  color: THREE.Color | [number, number, number]
  alpha?: number
  drag?: number
  accY?: number
  phase?: number
  wobble?: number
}

export class ParticlePool {
  readonly points: THREE.Points
  readonly material: THREE.ShaderMaterial
  private readonly max: number
  private cursor = 0
  private readonly pos: Float32Array
  private readonly vel: Float32Array
  private readonly life: Float32Array
  private readonly maxLife: Float32Array
  private readonly s0: Float32Array
  private readonly s1: Float32Array
  private readonly a0: Float32Array
  private readonly drag: Float32Array
  private readonly accY: Float32Array
  private readonly wob: Float32Array
  private readonly size: Float32Array
  private readonly alpha: Float32Array
  private readonly color: Float32Array
  private readonly phase: Float32Array
  private readonly geo: THREE.BufferGeometry
  private clock = 0

  constructor(max: number, additive: boolean) {
    this.max = max
    this.pos = new Float32Array(max * 3)
    this.vel = new Float32Array(max * 3)
    this.life = new Float32Array(max)
    this.maxLife = new Float32Array(max)
    this.s0 = new Float32Array(max)
    this.s1 = new Float32Array(max)
    this.a0 = new Float32Array(max)
    this.drag = new Float32Array(max)
    this.accY = new Float32Array(max)
    this.wob = new Float32Array(max)
    this.size = new Float32Array(max)
    this.alpha = new Float32Array(max)
    this.color = new Float32Array(max * 3)
    this.phase = new Float32Array(max)
    this.geo = new THREE.BufferGeometry()
    this.geo.setAttribute(
      'position',
      new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage),
    )
    this.geo.setAttribute(
      'aSize',
      new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage),
    )
    this.geo.setAttribute(
      'aAlpha',
      new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage),
    )
    this.geo.setAttribute(
      'aColor',
      new THREE.BufferAttribute(this.color, 3).setUsage(THREE.DynamicDrawUsage),
    )
    this.geo.setAttribute(
      'aPhase',
      new THREE.BufferAttribute(this.phase, 1).setUsage(THREE.DynamicDrawUsage),
    )
    this.material = createParticleMaterial(additive)
    this.points = new THREE.Points(this.geo, this.material)
    this.points.frustumCulled = false
    this.points.renderOrder = additive ? 20 : 10
  }

  spawn(o: SpawnOpts) {
    const i = this.cursor
    this.cursor = (this.cursor + 1) % this.max
    const i3 = i * 3
    this.pos[i3] = o.x
    this.pos[i3 + 1] = o.y
    this.pos[i3 + 2] = o.z
    this.vel[i3] = o.vx ?? 0
    this.vel[i3 + 1] = o.vy ?? 0
    this.vel[i3 + 2] = o.vz ?? 0
    this.life[i] = o.life
    this.maxLife[i] = o.life
    this.s0[i] = o.size0
    this.s1[i] = o.size1 ?? o.size0
    this.a0[i] = o.alpha ?? 1
    this.drag[i] = o.drag ?? 0
    this.accY[i] = o.accY ?? 0
    this.wob[i] = o.wobble ?? 0
    this.phase[i] = o.phase ?? 0
    const c = o.color
    if (Array.isArray(c)) {
      this.color[i3] = c[0]
      this.color[i3 + 1] = c[1]
      this.color[i3 + 2] = c[2]
    } else {
      this.color[i3] = c.r
      this.color[i3 + 1] = c.g
      this.color[i3 + 2] = c.b
    }
    this.size[i] = this.s0[i]
    this.alpha[i] = 0
    ;(this.geo.attributes.aColor as THREE.BufferAttribute).needsUpdate = true
    ;(this.geo.attributes.aPhase as THREE.BufferAttribute).needsUpdate = true
  }

  update(dt: number, time: number, pxPerUnit: number) {
    this.clock += dt
    this.material.uniforms.uScale.value = pxPerUnit
    this.material.uniforms.uTime.value = time
    const p = this.pos,
      v = this.vel
    for (let i = 0; i < this.max; i++) {
      const L = this.life[i]
      if (L <= 0) {
        if (this.alpha[i] !== 0) {
          this.alpha[i] = 0
          this.size[i] = 0
        }
        continue
      }
      const i3 = i * 3
      if (!Number.isFinite(L)) {
        this.alpha[i] = this.a0[i]
        this.size[i] = this.s0[i]
        continue
      }
      const nl = L - dt
      this.life[i] = nl
      const t = 1 - nl / this.maxLife[i]
      const dr = Math.max(0, 1 - this.drag[i] * dt)
      v[i3] *= dr
      v[i3 + 1] *= dr
      v[i3 + 2] *= dr
      v[i3 + 1] += this.accY[i] * dt
      const w = this.wob[i]
      p[i3] += (v[i3] + (w ? Math.sin(this.clock * 2.1 + i) * w : 0)) * dt
      p[i3 + 1] += v[i3 + 1] * dt
      p[i3 + 2] += (v[i3 + 2] + (w ? Math.cos(this.clock * 1.7 + i * 1.3) * w : 0)) * dt
      this.size[i] = this.s0[i] + (this.s1[i] - this.s0[i]) * t
      const fadeIn = t < 0.12 ? t / 0.12 : 1
      const fadeOut = t > 0.6 ? Math.max(0, (1 - t) / 0.4) : 1
      this.alpha[i] = nl > 0 ? this.a0[i] * fadeIn * fadeOut : 0
    }
    ;(this.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true
    ;(this.geo.attributes.aSize as THREE.BufferAttribute).needsUpdate = true
    ;(this.geo.attributes.aAlpha as THREE.BufferAttribute).needsUpdate = true
  }

  setAlphaMul(mul: number) {
    this.material.uniforms.uAlphaMul.value = mul
  }
}
