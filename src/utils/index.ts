export { escapeHtml, formatSlugTitle, scopeSvgIds } from './dom'
export {
  getBestPossibleMixLoadout,
  getDefenderSlotLimit,
  getRecommendedLoadout,
  getSavedLoadout,
  LOADOUT_STORAGE_KEY,
  saveLoadout,
  type SquadMixPreset,
} from './loadout-presets'
export {
  getSquadSynergies,
  isKnownDefenderId,
  normalizeRealm,
  type SquadSynergyReport,
} from './squad-synergy'
export {
  clearMemoryCache,
  deleteMemoryCache,
  getMemoryCache,
  getStoredObject,
  readStorageString,
  removeStorageItem,
  setMemoryCache,
  setStoredObject,
  writeStorageString,
} from './storage'
