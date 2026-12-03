import { readStorageString, writeStorageString } from '@/utils/storage'

import {
  type AudioPlaybackContext,
  type EnemyAttackSoundStyle,
  type ShootSoundType,
  synthArmorBreak,
  synthArmorHit,
  synthBerserkRoar,
  synthEnemyAttack,
  synthEnemyDeath,
  synthExplosion,
  synthHit,
  synthShoot,
} from './combat-sfx'

/**
 * Procedural Web Audio API Sound Synthesizer for Ragnarök Defense.
 * Generates dynamic UI, horn, and combat SFX without external audio files.
 */
export class SoundManager {
  private static instance: SoundManager | null = null
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private noiseBuffer: AudioBuffer | null = null
  private lastShootSoundTime = 0
  private lastHitSoundTime = 0
  private lastMeleeSoundTime = 0
  private lastDeathSoundTime = 0
  public isMuted = false
  public volume = 0.8

  private constructor() {
    this.isMuted = readStorageString('ragnarok_muted') === 'true'
    const savedVol = readStorageString('ragnarok_volume')
    if (savedVol !== null) {
      const parsed = Number.parseFloat(savedVol)
      if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 1) {
        this.volume = parsed
      }
    }
  }

  public static getInstance(): SoundManager {
    if (!SoundManager.instance) {
      SoundManager.instance = new SoundManager()
    }
    return SoundManager.instance
  }

  /**
   * Resets the singleton instance (intended for isolated unit tests).
   */
  public static resetInstanceForTesting(): void {
    SoundManager.instance = null
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (!this.noiseBuffer || this.noiseBuffer.sampleRate !== ctx.sampleRate) {
      const bufferSize = Math.floor(ctx.sampleRate * 0.4)
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1
      }
      this.noiseBuffer = buffer
    }
    return this.noiseBuffer
  }

  private initCtx(): AudioContext | null {
    if (this.isMuted || typeof window === 'undefined') {
      return null
    }
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (AudioCtx) {
        this.ctx = new AudioCtx()
      }
    }
    if (this.ctx && !this.masterGain) {
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime)
      this.masterGain.connect(this.ctx.destination)
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
      return null
    }
    return this.ctx
  }

  private createPlaybackContext(): AudioPlaybackContext | null {
    const ctx = this.initCtx()
    if (!ctx) {
      return null
    }
    return {
      ctx,
      destination: this.getDestination(ctx),
      noiseBuffer: this.getNoiseBuffer(ctx),
      autoCleanup: this.autoCleanup,
    }
  }

  public getDestination(ctx: AudioContext): AudioNode {
    if (!this.masterGain) {
      this.masterGain = ctx.createGain()
      this.masterGain.gain.setValueAtTime(this.volume, ctx.currentTime)
      this.masterGain.connect(ctx.destination)
    }
    return this.masterGain
  }

  public setVolume(vol: number, persist = true): void {
    this.volume = Math.max(0, Math.min(1, vol))
    if (persist) {
      writeStorageString('ragnarok_volume', this.volume.toString())
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime)
    }
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted
    writeStorageString('ragnarok_muted', this.isMuted.toString())
    if (this.isMuted && this.ctx) {
      void this.ctx.suspend()
    } else if (!this.isMuted) {
      this.initCtx()
    }
    return this.isMuted
  }

  public warmUp(): void {
    if (this.isMuted || this.ctx || typeof window === 'undefined') {
      return
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (!AudioCtx) {
        return
      }
      this.ctx = new AudioCtx()
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime)
      this.masterGain.connect(this.ctx.destination)
      this.getNoiseBuffer(this.ctx)
    } catch {
      // AudioContext unavailable in restricted environments
    }
  }

  public resumeContext(): void {
    if (this.ctx && this.ctx.state === 'suspended' && !this.isMuted) {
      this.ctx.resume().catch(() => {})
    }
  }

  private autoCleanup = (
    source: OscillatorNode | AudioBufferSourceNode,
    nodes: AudioNode[] = [],
  ): void => {
    source.onended = () => {
      try {
        source.disconnect()
        for (const node of nodes) {
          node.disconnect()
        }
      } catch {
        // Ignore already-disconnected nodes
      }
    }
  }

  public playClick(): void {
    const ctx = this.initCtx()
    if (!ctx) {
      return
    }
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(440, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.05)
    gain.gain.setValueAtTime(0.12, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05)
    osc.connect(gain)
    gain.connect(this.getDestination(ctx))
    this.autoCleanup(osc, [gain])
    osc.start()
    osc.stop(ctx.currentTime + 0.05)
  }

  public playLocked(): void {
    const ctx = this.initCtx()
    if (!ctx) {
      return
    }
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(160, now)
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.09)
    gain.gain.setValueAtTime(0.18, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09)
    osc.connect(gain)
    gain.connect(this.getDestination(ctx))
    this.autoCleanup(osc, [gain])
    osc.start(now)
    osc.stop(now + 0.09)
  }

  public playSquirrelChirp(): void {
    const ctx = this.initCtx()
    if (!ctx) {
      return
    }
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(650, now)
    osc.frequency.exponentialRampToValueAtTime(1400, now + 0.08)
    osc.frequency.exponentialRampToValueAtTime(950, now + 0.16)
    gain.gain.setValueAtTime(0.12, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16)
    osc.connect(gain)
    gain.connect(this.getDestination(ctx))
    this.autoCleanup(osc, [gain])
    osc.start(now)
    osc.stop(now + 0.16)
  }

  public playPlant(): void {
    const ctx = this.initCtx()
    if (!ctx) {
      return
    }
    const now = ctx.currentTime
    ;[330, 440, 554.37, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + i * 0.03)
      gain.gain.setValueAtTime(0.15, now + i * 0.03)
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.03 + 0.18)
      osc.connect(gain)
      gain.connect(this.getDestination(ctx))
      this.autoCleanup(osc, [gain])
      osc.start(now + i * 0.03)
      osc.stop(now + i * 0.03 + 0.18)
    })
  }

  public playShoot(type: ShootSoundType = 'pea'): void {
    const audio = this.createPlaybackContext()
    if (!audio || audio.ctx.currentTime - this.lastShootSoundTime < 0.028) {
      return
    }
    this.lastShootSoundTime = audio.ctx.currentTime
    synthShoot(audio, type)
  }

  public playHit(): void {
    const audio = this.createPlaybackContext()
    if (!audio || audio.ctx.currentTime - this.lastHitSoundTime < 0.035) {
      return
    }
    this.lastHitSoundTime = audio.ctx.currentTime
    synthHit(audio)
  }

  public playArmorHit(isHeavyIron = false): void {
    const audio = this.createPlaybackContext()
    if (!audio || audio.ctx.currentTime - this.lastHitSoundTime < 0.035) {
      return
    }
    this.lastHitSoundTime = audio.ctx.currentTime
    synthArmorHit(audio, isHeavyIron)
  }

  public playArmorBreak(): void {
    const audio = this.createPlaybackContext()
    if (audio) {
      synthArmorBreak(audio)
    }
  }

  public playEnemyAttack(style: EnemyAttackSoundStyle = 'blade'): void {
    const audio = this.createPlaybackContext()
    if (!audio) {
      return
    }
    if (
      style !== 'heavy' &&
      style !== 'fire_breath' &&
      audio.ctx.currentTime - this.lastMeleeSoundTime < 0.08
    ) {
      return
    }
    this.lastMeleeSoundTime = audio.ctx.currentTime
    synthEnemyAttack(audio, style)
  }

  public playBerserkRoar(): void {
    const audio = this.createPlaybackContext()
    if (audio) {
      synthBerserkRoar(audio)
    }
  }

  public playEnemyDeath(isHeavy = false): void {
    const audio = this.createPlaybackContext()
    if (!audio) {
      return
    }
    if (!isHeavy && audio.ctx.currentTime - this.lastDeathSoundTime < 0.06) {
      return
    }
    this.lastDeathSoundTime = audio.ctx.currentTime
    synthEnemyDeath(audio, isHeavy)
  }

  public playExplosion(): void {
    const audio = this.createPlaybackContext()
    if (audio) {
      synthExplosion(audio)
    }
  }

  public playSun(): void {
    const ctx = this.initCtx()
    if (!ctx) {
      return
    }
    const now = ctx.currentTime
    ;[523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + i * 0.04)
      gain.gain.setValueAtTime(0.12, now + i * 0.04)
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.22)
      osc.connect(gain)
      gain.connect(this.getDestination(ctx))
      this.autoCleanup(osc, [gain])
      osc.start(now + i * 0.04)
      osc.stop(now + i * 0.04 + 0.22)
    })
  }

  public playScoutHorn(): void {
    const ctx = this.initCtx()
    if (!ctx) {
      return
    }
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(196, now)
    osc.frequency.exponentialRampToValueAtTime(293.66, now + 0.16)
    osc.frequency.setValueAtTime(293.66, now + 0.35)
    osc.frequency.exponentialRampToValueAtTime(246.94, now + 0.58)
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.18, now + 0.08)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58)

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 780
    osc.connect(filter)
    filter.connect(gain)
    gain.connect(this.getDestination(ctx))
    this.autoCleanup(osc, [filter, gain])
    osc.start(now)
    osc.stop(now + 0.58)
  }

  public playWave(): void {
    const ctx = this.initCtx()
    if (!ctx) {
      return
    }
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(110, now)
    osc.frequency.linearRampToValueAtTime(165, now + 0.5)
    osc.frequency.linearRampToValueAtTime(130, now + 1.2)
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.3, now + 0.3)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2)

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 600
    osc.connect(filter)
    filter.connect(gain)
    gain.connect(this.getDestination(ctx))
    this.autoCleanup(osc, [filter, gain])
    osc.start(now)
    osc.stop(now + 1.2)
  }

  public playVictory(): void {
    const ctx = this.initCtx()
    if (!ctx) {
      return
    }
    const now = ctx.currentTime
    const chords = [
      { t: 0.0, f: [440, 554.37, 659.25] },
      { t: 0.25, f: [493.88, 622.25, 739.99] },
      { t: 0.55, f: [554.37, 659.25, 880] },
    ]
    chords.forEach(({ t: offset, f }) => {
      f.forEach((freq) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, now + offset)
        gain.gain.setValueAtTime(0.12, now + offset)
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.7)
        osc.connect(gain)
        gain.connect(this.getDestination(ctx))
        this.autoCleanup(osc, [gain])
        osc.start(now + offset)
        osc.stop(now + offset + 0.7)
      })
    })
  }

  public playDefeat(): void {
    const ctx = this.initCtx()
    if (!ctx) {
      return
    }
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(180, now)
    osc.frequency.exponentialRampToValueAtTime(45, now + 1.5)
    gain.gain.setValueAtTime(0.35, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5)

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(400, now)
    osc.connect(filter)
    filter.connect(gain)
    gain.connect(this.getDestination(ctx))
    this.autoCleanup(osc, [filter, gain])
    osc.start(now)
    osc.stop(now + 1.5)
  }
}
