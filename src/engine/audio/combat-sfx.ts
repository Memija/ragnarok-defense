export interface AudioPlaybackContext {
  ctx: AudioContext
  destination: AudioNode
  noiseBuffer: AudioBuffer
  autoCleanup: (source: OscillatorNode | AudioBufferSourceNode, nodes?: AudioNode[]) => void
}

export type ShootSoundType = 'pea' | 'ice' | 'fire' | 'butter'
export type EnemyAttackSoundStyle = 'blade' | 'blunt' | 'heavy' | 'bite' | 'fire_breath'

/**
 * Synthesizes projectile fire SFX (pea, ice, fire, or butter).
 */
export function synthShoot(audio: AudioPlaybackContext, type: ShootSoundType): void {
  const { ctx, destination, autoCleanup } = audio
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  if (type === 'ice') {
    osc.type = 'sine'
    osc.frequency.setValueAtTime(1200, now)
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.12)
    gain.gain.setValueAtTime(0.12, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12)
  } else if (type === 'fire') {
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(280, now)
    osc.frequency.linearRampToValueAtTime(140, now + 0.15)
    gain.gain.setValueAtTime(0.15, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15)
  } else if (type === 'butter') {
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(520, now)
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.18)
    gain.gain.setValueAtTime(0.18, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
  } else {
    osc.type = 'sine'
    osc.frequency.setValueAtTime(450, now)
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.08)
    gain.gain.setValueAtTime(0.14, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08)
  }

  osc.connect(gain)
  gain.connect(destination)
  autoCleanup(osc, [gain])
  osc.start(now)
  osc.stop(now + 0.2)
}

/**
 * Synthesizes projectile impact thud.
 */
export function synthHit(audio: AudioPlaybackContext): void {
  const { ctx, destination, autoCleanup } = audio
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(165, now)
  osc.frequency.exponentialRampToValueAtTime(58, now + 0.08)
  gain.gain.setValueAtTime(0.18, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08)
  osc.connect(gain)
  gain.connect(destination)
  autoCleanup(osc, [gain])
  osc.start(now)
  osc.stop(now + 0.08)
}

/**
 * Synthesizes metallic armor clang for armored invaders.
 */
export function synthArmorHit(audio: AudioPlaybackContext, isHeavyIron: boolean): void {
  const { ctx, destination, autoCleanup } = audio
  const now = ctx.currentTime
  const baseFreq = isHeavyIron ? 760 : 980
  const osc = ctx.createOscillator()
  const osc2 = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'triangle'
  osc2.type = 'sine'
  osc.frequency.setValueAtTime(baseFreq, now)
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.42, now + 0.09)
  osc2.frequency.setValueAtTime(baseFreq * 1.47, now)
  osc2.frequency.exponentialRampToValueAtTime(baseFreq * 0.85, now + 0.07)

  gain.gain.setValueAtTime(0.13, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09)

  osc.connect(gain)
  osc2.connect(gain)
  gain.connect(destination)
  autoCleanup(osc, [gain])
  autoCleanup(osc2)
  osc.start(now)
  osc2.start(now)
  osc.stop(now + 0.09)
  osc2.stop(now + 0.075)
}

/**
 * Synthesizes shattering forged helm/armor break SFX.
 */
export function synthArmorBreak(audio: AudioPlaybackContext): void {
  const { ctx, destination, autoCleanup } = audio
  const now = ctx.currentTime
  ;[920, 610, 380].forEach((freq, idx) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = idx === 0 ? 'sawtooth' : 'triangle'
    osc.frequency.setValueAtTime(freq, now + idx * 0.02)
    osc.frequency.exponentialRampToValueAtTime(freq * 0.35, now + idx * 0.02 + 0.16)
    gain.gain.setValueAtTime(0.15, now + idx * 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.02 + 0.16)
    osc.connect(gain)
    gain.connect(destination)
    autoCleanup(osc, [gain])
    osc.start(now + idx * 0.02)
    osc.stop(now + idx * 0.02 + 0.16)
  })
}

/**
 * Synthesizes enemy melee, heavy slam, bite, or dragonfire breath SFX.
 */
export function synthEnemyAttack(audio: AudioPlaybackContext, style: EnemyAttackSoundStyle): void {
  const { ctx, destination, noiseBuffer, autoCleanup } = audio
  const now = ctx.currentTime

  if (style === 'fire_breath') {
    const noise = ctx.createBufferSource()
    noise.buffer = noiseBuffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(520, now)
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.22)
    filter.Q.value = 1.4
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.18, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22)
    noise.connect(filter)
    filter.connect(gain)
    gain.connect(destination)
    autoCleanup(noise, [filter, gain])
    noise.start(now)
    noise.stop(now + 0.22)
    return
  }

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'

  if (style === 'heavy') {
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(115, now)
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.24)
    gain.gain.setValueAtTime(0.22, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24)
    filter.frequency.setValueAtTime(340, now)
    osc.connect(filter)
    filter.connect(gain)
    gain.connect(destination)
    autoCleanup(osc, [filter, gain])
    osc.start(now)
    osc.stop(now + 0.24)
    return
  }

  if (style === 'bite') {
    osc.type = 'square'
    osc.frequency.setValueAtTime(420, now)
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.06)
    gain.gain.setValueAtTime(0.09, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06)
    filter.frequency.setValueAtTime(1100, now)
    osc.connect(filter)
    filter.connect(gain)
    gain.connect(destination)
    autoCleanup(osc, [filter, gain])
    osc.start(now)
    osc.stop(now + 0.065)
    return
  }

  osc.type = style === 'blade' ? 'sawtooth' : 'triangle'
  osc.frequency.setValueAtTime(style === 'blade' ? 310 : 190, now)
  osc.frequency.exponentialRampToValueAtTime(style === 'blade' ? 95 : 65, now + 0.075)
  gain.gain.setValueAtTime(0.09, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075)
  filter.frequency.setValueAtTime(style === 'blade' ? 900 : 480, now)
  osc.connect(filter)
  filter.connect(gain)
  gain.connect(destination)
  autoCleanup(osc, [filter, gain])
  osc.start(now)
  osc.stop(now + 0.08)
}

/**
 * Synthesizes berserker blood-rage roar.
 */
export function synthBerserkRoar(audio: AudioPlaybackContext): void {
  const { ctx, destination, autoCleanup } = audio
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(145, now)
  osc.frequency.linearRampToValueAtTime(215, now + 0.12)
  osc.frequency.exponentialRampToValueAtTime(92, now + 0.34)
  gain.gain.setValueAtTime(0.001, now)
  gain.gain.linearRampToValueAtTime(0.18, now + 0.05)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34)

  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(620, now)

  osc.connect(filter)
  filter.connect(gain)
  gain.connect(destination)
  autoCleanup(osc, [filter, gain])
  osc.start(now)
  osc.stop(now + 0.35)
}

/**
 * Synthesizes enemy collapse/banishment sound.
 */
export function synthEnemyDeath(audio: AudioPlaybackContext, isHeavy: boolean): void {
  const { ctx, destination, autoCleanup } = audio
  const now = ctx.currentTime
  const dur = isHeavy ? 0.28 : 0.15
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = isHeavy ? 'sawtooth' : 'sine'
  osc.frequency.setValueAtTime(isHeavy ? 125 : 220, now)
  osc.frequency.exponentialRampToValueAtTime(isHeavy ? 36 : 68, now + dur)
  gain.gain.setValueAtTime(isHeavy ? 0.2 : 0.11, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur)
  osc.connect(gain)
  gain.connect(destination)
  autoCleanup(osc, [gain])
  osc.start(now)
  osc.stop(now + dur)
}

/**
 * Synthesizes deep sub-bass + noise explosion blast.
 */
export function synthExplosion(audio: AudioPlaybackContext): void {
  const { ctx, destination, noiseBuffer, autoCleanup } = audio
  const now = ctx.currentTime

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(140, now)
  osc.frequency.exponentialRampToValueAtTime(30, now + 0.6)
  gain.gain.setValueAtTime(0.4, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6)
  osc.connect(gain)
  gain.connect(destination)
  autoCleanup(osc, [gain])
  osc.start(now)
  osc.stop(now + 0.6)

  const noise = ctx.createBufferSource()
  noise.buffer = noiseBuffer
  const noiseFilter = ctx.createBiquadFilter()
  noiseFilter.type = 'lowpass'
  noiseFilter.frequency.setValueAtTime(800, now)
  noiseFilter.frequency.exponentialRampToValueAtTime(80, now + 0.4)
  const noiseGain = ctx.createGain()
  noiseGain.gain.setValueAtTime(0.35, now)
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4)

  noise.connect(noiseFilter)
  noiseFilter.connect(noiseGain)
  noiseGain.connect(destination)
  autoCleanup(noise, [noiseFilter, noiseGain])
  noise.start(now)
  noise.stop(now + 0.4)
}
