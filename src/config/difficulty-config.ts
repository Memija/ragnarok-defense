import {
  getMemoryCache,
  readStorageString,
  setMemoryCache,
  writeStorageString,
} from '@/utils/storage'

export type DifficultyLevel = 'easy' | 'normal' | 'hard' | 'extra_hard'

export const DIFFICULTY_LEVELS: readonly DifficultyLevel[] = [
  'easy',
  'normal',
  'hard',
  'extra_hard',
] as const

export const DIFFICULTY_STORAGE_KEY = 'ragnarok_difficulty'
export const DEFAULT_DIFFICULTY: DifficultyLevel = 'normal'

export interface DifficultyProfile {
  id: DifficultyLevel
  /** Offset added to Fimbulwinter onset wave (0 = Extra Hard baseline) */
  winterOnsetWaveOffset: number
  /** Minimum wave where infinite/high-wealth early major waves can trigger */
  earlyMajorMinWave: number
  /** Rate at which Fimbulwinter depth deepens per wave (1.0 = Extra Hard baseline) */
  winterRampSpeed: number
  /** Rate at which tougher enemy archetypes enter the wave roster (1.0 = Extra Hard baseline) */
  rosterEscalationSpeed: number
  /** Multiplier on positive adaptive resource & ordnance pressure (1.0 = Extra Hard baseline) */
  resourcePressureScale: number
  /** Multiplier on overall Fimbulwinter empowerment scaling (1.0 = Extra Hard baseline) */
  empowermentScale: number
  /** Multiplier on wave enemy count (1.0 = Extra Hard baseline) */
  waveCountScale: number
  /** Maximum enemies spawned in a single salvo */
  maxSalvoSize: number
  /** Multiplier on initial spawn grace period before Wave 1 (1.0 = Extra Hard baseline) */
  graceMultiplier: number
  /** Multiplier on intra-salvo and inter-salvo spawn gaps (>1.0 = slower enemy trickle) */
  spawnGapMultiplier: number
  /** Multiplier on inter-wave, straggler, and post-clear breathers (>1.0 = longer rest) */
  interWaveMultiplier: number
  /** Base enemy health multiplier (1.0 = Extra Hard baseline) */
  enemyHpMult: number
  /** Base enemy melee/breath damage multiplier (1.0 = Extra Hard baseline) */
  enemyDamageMult: number
  /** Base enemy movement speed multiplier (1.0 = Extra Hard baseline) */
  enemySpeedMult: number
  /** Multiplier on ordnance heat buildup and Fimbulwinter ordnance dampening (1.0 = Extra Hard baseline) */
  ordnanceDampenScale: number
}

export const DIFFICULTY_PROFILES: Record<DifficultyLevel, DifficultyProfile> = {
  easy: {
    id: 'easy',
    winterOnsetWaveOffset: 6,
    earlyMajorMinWave: 7,
    winterRampSpeed: 0.36,
    rosterEscalationSpeed: 0.55,
    resourcePressureScale: 0.3,
    empowermentScale: 0.5,
    waveCountScale: 0.62,
    maxSalvoSize: 3,
    graceMultiplier: 1.45,
    spawnGapMultiplier: 1.55,
    interWaveMultiplier: 1.4,
    enemyHpMult: 0.75,
    enemyDamageMult: 0.7,
    enemySpeedMult: 0.84,
    ordnanceDampenScale: 0.45,
  },
  normal: {
    id: 'normal',
    winterOnsetWaveOffset: 3,
    earlyMajorMinWave: 5,
    winterRampSpeed: 0.58,
    rosterEscalationSpeed: 0.72,
    resourcePressureScale: 0.55,
    empowermentScale: 0.7,
    waveCountScale: 0.76,
    maxSalvoSize: 4,
    graceMultiplier: 1.22,
    spawnGapMultiplier: 1.3,
    interWaveMultiplier: 1.22,
    enemyHpMult: 0.88,
    enemyDamageMult: 0.85,
    enemySpeedMult: 0.92,
    ordnanceDampenScale: 0.68,
  },
  hard: {
    id: 'hard',
    winterOnsetWaveOffset: 1,
    earlyMajorMinWave: 4,
    winterRampSpeed: 0.8,
    rosterEscalationSpeed: 0.88,
    resourcePressureScale: 0.78,
    empowermentScale: 0.86,
    waveCountScale: 0.88,
    maxSalvoSize: 5,
    graceMultiplier: 1.08,
    spawnGapMultiplier: 1.12,
    interWaveMultiplier: 1.08,
    enemyHpMult: 0.95,
    enemyDamageMult: 0.94,
    enemySpeedMult: 0.97,
    ordnanceDampenScale: 0.85,
  },
  extra_hard: {
    id: 'extra_hard',
    winterOnsetWaveOffset: 0,
    earlyMajorMinWave: 3,
    winterRampSpeed: 1.0,
    rosterEscalationSpeed: 1.0,
    resourcePressureScale: 1.0,
    empowermentScale: 1.0,
    waveCountScale: 1.0,
    maxSalvoSize: 5,
    graceMultiplier: 1.0,
    spawnGapMultiplier: 1.0,
    interWaveMultiplier: 1.0,
    enemyHpMult: 1.0,
    enemyDamageMult: 1.0,
    enemySpeedMult: 1.0,
    ordnanceDampenScale: 1.0,
  },
}

/**
 * Type guard verifying whether a string is a valid DifficultyLevel.
 * @param value - Candidate difficulty string
 * @returns True if value is a supported difficulty level
 */
export function isDifficultyLevel(value: string | null | undefined): value is DifficultyLevel {
  return Boolean(value && (DIFFICULTY_LEVELS as readonly string[]).includes(value))
}

/**
 * Get current battle difficulty level ('easy' | 'normal' | 'hard' | 'extra_hard').
 * Extra Hard reproduces the original aggressive Fimbulwinter overwhelm curve.
 * @returns Active difficulty level
 */
export function getDifficultyLevel(): DifficultyLevel {
  const cached = getMemoryCache<DifficultyLevel>(DIFFICULTY_STORAGE_KEY)
  if (cached !== undefined) {
    return cached
  }
  const saved = readStorageString(DIFFICULTY_STORAGE_KEY)
  if (isDifficultyLevel(saved)) {
    setMemoryCache(DIFFICULTY_STORAGE_KEY, saved)
    return saved
  }
  setMemoryCache(DIFFICULTY_STORAGE_KEY, DEFAULT_DIFFICULTY)
  return DEFAULT_DIFFICULTY
}

/**
 * Save battle difficulty level and notify listeners.
 * @param level - Target difficulty level
 */
export function setDifficultyLevel(level: DifficultyLevel): void {
  const safeLevel: DifficultyLevel = isDifficultyLevel(level) ? level : DEFAULT_DIFFICULTY
  setMemoryCache(DIFFICULTY_STORAGE_KEY, safeLevel)
  writeStorageString(DIFFICULTY_STORAGE_KEY, safeLevel)
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('difficultysettingchanged', {
        detail: { difficulty: safeLevel, profile: DIFFICULTY_PROFILES[safeLevel] },
      }),
    )
  }
}

/**
 * Get the full wave-director tuning profile for the active (or specified) difficulty level.
 * @param level - Optional explicit difficulty override
 * @returns Matching difficulty profile
 */
export function getDifficultyProfile(level?: DifficultyLevel): DifficultyProfile {
  return DIFFICULTY_PROFILES[level ?? getDifficultyLevel()]
}
