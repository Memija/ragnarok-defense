export { escapeHtml, formatSlugTitle, scopeSvgIds } from './dom'
export {
  getBestPossibleMixLoadout,
  getDefenderSlotLimit,
  getRecommendedLoadout,
  getSavedLoadout,
  getSquadSynergies,
  saveLoadout,
  type SquadMixPreset,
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
