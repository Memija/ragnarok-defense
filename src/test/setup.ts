import { afterEach, vi } from 'vitest'

import { SoundManager } from '@/engine/audio'
import { EntitySpriteCache } from '@/engine/EntitySpriteCache'
import { SvartalfheimWorld3D } from '@/engine/world3d'
import { registerLocale } from '@/i18n/locale-loader'
import * as bsLocale from '@/i18n/locales/bs'
import * as deLocale from '@/i18n/locales/de'
import * as idLocale from '@/i18n/locales/id'
import * as plLocale from '@/i18n/locales/pl'
import * as srCyrlLocale from '@/i18n/locales/sr-Cyrl'
import { clearMemoryCache } from '@/utils/storage'

// Register all lazy locales synchronously so tests can switch languages immediately
registerLocale('de', deLocale)
registerLocale('id', idLocale)
registerLocale('bs', bsLocale)
registerLocale('pl', plLocale)
registerLocale('sr-Cyrl', srCyrlLocale)

function createMockGradient(): CanvasGradient {
  return {
    addColorStop: () => {},
  }
}

export function createMockCanvas2DContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  let lineDash: number[] = []
  const ctx = {
    canvas,
    fillStyle: '#000000',
    strokeStyle: '#000000',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    miterLimit: 10,
    lineDashOffset: 0,
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    font: '10px sans-serif',
    textAlign: 'start',
    textBaseline: 'alphabetic',
    shadowColor: 'rgba(0, 0, 0, 0)',
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    imageSmoothingEnabled: true,
    imageSmoothingQuality: 'low',
    filter: 'none',
    save: () => {},
    restore: () => {},
    scale: () => {},
    rotate: () => {},
    translate: () => {},
    transform: () => {},
    setTransform: () => {},
    resetTransform: () => {},
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
    clearRect: () => {},
    fillRect: () => {},
    strokeRect: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    bezierCurveTo: () => {},
    quadraticCurveTo: () => {},
    arc: () => {},
    arcTo: () => {},
    ellipse: () => {},
    rect: () => {},
    roundRect: () => {},
    fill: () => {},
    stroke: () => {},
    clip: () => {},
    isPointInPath: () => false,
    isPointInStroke: () => false,
    fillText: () => {},
    strokeText: () => {},
    measureText: (text: string) => ({
      width: text.length * 7,
      actualBoundingBoxAscent: 10,
      actualBoundingBoxDescent: 2,
      actualBoundingBoxLeft: 0,
      actualBoundingBoxRight: text.length * 7,
      fontBoundingBoxAscent: 12,
      fontBoundingBoxDescent: 3,
    }),
    drawImage: () => {},
    createLinearGradient: createMockGradient,
    createRadialGradient: createMockGradient,
    createConicGradient: createMockGradient,
    createPattern: () => ({ setTransform: () => {} }),
    getLineDash: () => [...lineDash],
    setLineDash: (segments: number[]) => {
      lineDash = [...segments]
    },
    createImageData: (w: number, h: number) => ({
      width: Math.max(1, Math.floor(w)),
      height: Math.max(1, Math.floor(h)),
      data: new Uint8ClampedArray(Math.max(1, Math.floor(w)) * Math.max(1, Math.floor(h)) * 4),
      colorSpace: 'srgb',
    }),
    getImageData: (_x: number, _y: number, w: number, h: number) => ({
      width: Math.max(1, Math.floor(w)),
      height: Math.max(1, Math.floor(h)),
      data: new Uint8ClampedArray(Math.max(1, Math.floor(w)) * Math.max(1, Math.floor(h)) * 4),
      colorSpace: 'srgb',
    }),
    putImageData: () => {},
  }
  return ctx as unknown as CanvasRenderingContext2D
}

const canvasContextCache = new WeakMap<HTMLCanvasElement, CanvasRenderingContext2D>()

HTMLCanvasElement.prototype.getContext = function getContext(
  this: HTMLCanvasElement,
  contextId: string,
) {
  if (contextId === '2d') {
    let existing = canvasContextCache.get(this)
    if (!existing) {
      existing = createMockCanvas2DContext(this)
      canvasContextCache.set(this, existing)
    }
    return existing
  }
  return null
} as unknown as HTMLCanvasElement['getContext']

HTMLCanvasElement.prototype.toDataURL = function toDataURL(): string {
  return 'data:image/png;base64,AA=='
}

function createAudioParam(initial = 0) {
  const param = {
    value: initial,
    setValueAtTime: (val: number) => {
      param.value = val
      return param
    },
    linearRampToValueAtTime: (val: number) => {
      param.value = val
      return param
    },
    exponentialRampToValueAtTime: (val: number) => {
      param.value = val
      return param
    },
    setTargetAtTime: (val: number) => {
      param.value = val
      return param
    },
    cancelScheduledValues: () => param,
  }
  return param
}

class MockAudioContext {
  public state: AudioContextState = 'running'
  public currentTime = 1
  public sampleRate = 44100
  public destination = { connect: () => {}, disconnect: () => {} }

  resume(): Promise<void> {
    this.state = 'running'
    return Promise.resolve()
  }

  suspend(): Promise<void> {
    this.state = 'suspended'
    return Promise.resolve()
  }

  close(): Promise<void> {
    this.state = 'closed'
    return Promise.resolve()
  }

  createGain() {
    return {
      gain: createAudioParam(1),
      connect: (dest: unknown) => dest,
      disconnect: () => {},
    }
  }

  createOscillator() {
    return {
      type: 'sine' as OscillatorType,
      frequency: createAudioParam(440),
      detune: createAudioParam(0),
      connect: (dest: unknown) => dest,
      disconnect: () => {},
      start: () => {},
      stop: () => {},
    }
  }

  createBiquadFilter() {
    return {
      type: 'lowpass' as BiquadFilterType,
      frequency: createAudioParam(350),
      Q: createAudioParam(1),
      gain: createAudioParam(0),
      connect: (dest: unknown) => dest,
      disconnect: () => {},
    }
  }

  createDynamicsCompressor() {
    return {
      threshold: createAudioParam(-24),
      knee: createAudioParam(30),
      ratio: createAudioParam(12),
      attack: createAudioParam(0.003),
      release: createAudioParam(0.25),
      connect: (dest: unknown) => dest,
      disconnect: () => {},
    }
  }

  createBuffer(numChannels: number, length: number, sampleRate: number) {
    const channels = Array.from({ length: numChannels }, () => new Float32Array(length))
    return {
      numberOfChannels: numChannels,
      length,
      sampleRate,
      duration: length / sampleRate,
      getChannelData: (ch: number) => channels[ch] || channels[0],
    }
  }

  createBufferSource() {
    return {
      buffer: null as unknown,
      playbackRate: createAudioParam(1),
      loop: false,
      connect: (dest: unknown) => dest,
      disconnect: () => {},
      start: () => {},
      stop: () => {},
    }
  }
}

Object.defineProperty(window, 'AudioContext', {
  writable: true,
  configurable: true,
  value: MockAudioContext,
})

class MockResizeObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

window.ResizeObserver = MockResizeObserver

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  configurable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})

let nextRafId = 1
window.requestAnimationFrame = () => nextRafId++
window.cancelAnimationFrame = () => {}

afterEach(() => {
  localStorage.clear()
  clearMemoryCache()
  SoundManager.resetInstanceForTesting()
  SvartalfheimWorld3D.resetInstanceForTesting()
  EntitySpriteCache.clear()
  document.body.innerHTML = ''
  document.body.className = ''
  delete document.body.dataset.activeTheme
  delete document.body.dataset.theme
  delete document.body.dataset.lang
  delete window.__getGame
  delete window.__defenderSelectionModal
  delete window.__foreignWorldsModal
  delete window.__foreignTroopsModal
  delete window.__openForeignWorldsModal
  delete window.__openForeignTroopsModal
  delete window.__openSettings
  delete window.__closeSettings
  delete window.__startGame
  delete window.__launchGame
  delete window.__promptDefenderSelection
  delete window.__openRealmMap
  delete window.__returnToYggdrasil
})
