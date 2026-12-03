import type { DefenderCategory } from './categories'
import { DEFENDER_ICONS } from './defender-icons'
import type { WorldId } from './worlds'

export interface DefenderInfo {
  id: string
  name: string
  category: DefenderCategory
  categoryName: string
  cost: number
  icon: string
  desc: string
  tooltip: string
  role: string
  origin: string
  world: WorldId
  hotkey?: string
  isCurrencyProducer?: boolean
}

export const REALM_SUNFLOWERS: Record<string, DefenderInfo> = {
  midgard: {
    id: 'sunflower',
    name: 'Solflower',
    category: 'plants',
    categoryName: 'Sacred Flora',
    cost: 50,
    icon: DEFENDER_ICONS.sunflower,
    desc: 'Yggdrasil sun-blossom that channels +25 radiant Hacksilver every 10 seconds.',
    tooltip: 'Solflower: Essential economy generator producing golden Hacksilver over time.',
    role: 'Solar Flora',
    origin: 'Midgard',
    world: 'midgard',
    isCurrencyProducer: true,
  },
  asgard: {
    id: 'sunflower_asgard',
    name: 'Draupnir Font',
    category: 'towers',
    categoryName: 'Celestial Shrine',
    cost: 50,
    icon: DEFENDER_ICONS.sunflower_asgard,
    desc: 'Celestial Aesir font blessed by Odin that drips +25 Draupnir Gold every 10 seconds.',
    tooltip: 'Draupnir Font: Sacred celestial pedestal multiplying Draupnir Gold over time.',
    role: 'Celestial Shrine',
    origin: 'Asgard',
    world: 'asgard',
    isCurrencyProducer: true,
  },
  svartalfheim: {
    id: 'sunflower_svartalfheim',
    name: 'Forge Bellows',
    category: 'towers',
    categoryName: 'Forge Mechanism',
    cost: 50,
    icon: DEFENDER_ICONS.sunflower_svartalfheim,
    desc: 'Geothermal dwarven crucible and bellows casting +25 Dwarven Ingots every 10 seconds.',
    tooltip: 'Forge Bellows: Subterranean smelting furnace producing Dwarven Ingots over time.',
    role: 'Smelting Foundry',
    origin: 'Svartalfheim',
    world: 'svartalfheim',
    isCurrencyProducer: true,
  },
  alfheim: {
    id: 'sunflower_alfheim',
    name: 'Sunstone Prism',
    category: 'plants',
    categoryName: 'Crystal Condenser',
    cost: 50,
    icon: DEFENDER_ICONS.sunflower_alfheim,
    desc: 'Luminous crystalline lotus refracting aurora rays into +25 Sunstones every 10 seconds.',
    tooltip: 'Sunstone Prism: Luminous crystalline lotus condensing Sunstones over time.',
    role: 'Crystal Condenser',
    origin: 'Alfheim',
    world: 'alfheim',
    isCurrencyProducer: true,
  },
  vanaheim: {
    id: 'sunflower_vanaheim',
    name: 'Amber Sapling',
    category: 'plants',
    categoryName: 'Living Grove',
    cost: 50,
    icon: DEFENDER_ICONS.sunflower_vanaheim,
    desc: 'Sacred Yggdrasil sapling from Freyja’s groves weeping +25 Golden Amber every 10 seconds.',
    tooltip: 'Amber Sapling: Blessed golden tree sprout producing Golden Amber over time.',
    role: 'Living Grove',
    origin: 'Vanaheim',
    world: 'vanaheim',
    isCurrencyProducer: true,
  },
  jotunheim: {
    id: 'sunflower_jotunheim',
    name: 'Rime Geyser',
    category: 'towers',
    categoryName: 'Glacial Obelisk',
    cost: 50,
    icon: DEFENDER_ICONS.sunflower_jotunheim,
    desc: 'Glacial Utgard ice monolith venting blizzard energy into +25 Rime Shards every 10 seconds.',
    tooltip: 'Rime Geyser: Frozen elemental monolith producing Rime Shards over time.',
    role: 'Glacial Obelisk',
    origin: 'Jötunheim',
    world: 'jotunheim',
    isCurrencyProducer: true,
  },
  niflheim: {
    id: 'sunflower_niflheim',
    name: 'Hvergelmir Well',
    category: 'towers',
    categoryName: 'Vapor Shrine',
    cost: 50,
    icon: DEFENDER_ICONS.sunflower_niflheim,
    desc: 'Primordial dark-slate well tapping ancient springs to distill +25 Mist Crystals every 10 seconds.',
    tooltip: 'Hvergelmir Well: Primordial vapor shrine distilling Mist Crystals over time.',
    role: 'Vapor Shrine',
    origin: 'Niflheim',
    world: 'niflheim',
    isCurrencyProducer: true,
  },
  muspelheim: {
    id: 'sunflower_muspelheim',
    name: 'Magma Font',
    category: 'towers',
    categoryName: 'Molten Brazier',
    cost: 50,
    icon: DEFENDER_ICONS.sunflower_muspelheim,
    desc: 'Obsidian brazier brimming with Surtr’s magma that manifests +25 Fire Embers every 10 seconds.',
    tooltip: 'Magma Font: Volcanic fire cauldron forging Fire Embers over time.',
    role: 'Molten Brazier',
    origin: 'Muspelheim',
    world: 'muspelheim',
    isCurrencyProducer: true,
  },
  helheim: {
    id: 'sunflower_helheim',
    name: 'Soul Beacon',
    category: 'towers',
    categoryName: 'Soul Beacon',
    cost: 50,
    icon: DEFENDER_ICONS.sunflower_helheim,
    desc: 'Chained underworld cemetery lantern gathering departed spirits for +25 Soul Obols every 10 seconds.',
    tooltip: 'Soul Beacon: Spectral underworld lantern collecting Soul Obols over time.',
    role: 'Spirit Beacon',
    origin: 'Helheim',
    world: 'helheim',
    isCurrencyProducer: true,
  },
}

export const DEFENDERS_LIST: DefenderInfo[] = [
  {
    id: 'sunflower',
    name: 'Solflower',
    category: 'plants',
    categoryName: 'Sacred Flora',
    cost: 50,
    icon: DEFENDER_ICONS.sunflower,
    desc: 'Yggdrasil sun-blossom that channels +25 radiant Hacksilver every 10 seconds.',
    tooltip: 'Solflower: Essential economy generator producing golden Hacksilver over time.',
    role: 'Solar Flora',
    origin: 'Midgard',
    world: 'midgard',
    isCurrencyProducer: true,
  },
  {
    id: 'peashooter',
    name: 'Peashooter',
    category: 'plants',
    categoryName: 'Sacred Flora',
    cost: 100,
    icon: DEFENDER_ICONS.peashooter,
    desc: 'Kinetic seedling that rapidly fires mystic energy orbs at approaching invaders.',
    tooltip: 'Peashooter: Reliable ranged attacker firing mystic orbs down the row.',
    role: 'Ranged Attacker',
    origin: 'Vanaheim',
    world: 'vanaheim',
  },
  {
    id: 'repeater',
    name: 'Repeater',
    category: 'plants',
    categoryName: 'Sacred Flora',
    cost: 200,
    icon: DEFENDER_ICONS.repeater,
    desc: 'Ancient twin-stem flora that rapidly launches twin kinetic projectiles in succession.',
    tooltip: 'Repeater: Heavy ranged attacker firing two projectiles per volley.',
    role: 'Heavy Barrage',
    origin: 'Vanaheim',
    world: 'vanaheim',
  },
  {
    id: 'chomper',
    name: 'Chomper',
    category: 'plants',
    categoryName: 'Sacred Flora',
    cost: 150,
    icon: DEFENDER_ICONS.chomper,
    desc: 'Carnivorous underworld vine that lunges to devour a nearby invader whole in one bite.',
    tooltip: 'Chomper: Devours tough enemies instantly, but takes time to chew and digest.',
    role: 'Burst Devour',
    origin: 'Helheim',
    world: 'helheim',
  },
  {
    id: 'snowpea',
    name: 'Frost Sprite',
    category: 'plants',
    categoryName: 'Sacred Flora',
    cost: 175,
    icon: DEFENDER_ICONS.snowpea,
    desc: 'Ethereal frost spirit from Niflheim whose icy shards pierce invaders and slow their movement by 50%.',
    tooltip:
      'Frost Sprite (Snow Pea): Fires slowing frost shards that cut enemy advance speed in half.',
    role: 'Frost & Slow',
    origin: 'Niflheim',
    world: 'niflheim',
  },
  {
    id: 'wallnut',
    name: 'Rune Bastion',
    category: 'towers',
    categoryName: 'Tower',
    cost: 50,
    icon: DEFENDER_ICONS.wallnut,
    desc: 'Fortified Norse stone bastion tower with colossal vitality (4000 health) that blocks advancing hordes.',
    tooltip:
      'Rune Bastion: High-health fortress bastion tower to buy crucial time for your defense line.',
    role: 'Defensive Bastion',
    origin: 'Jötunheim',
    world: 'jotunheim',
  },
  {
    id: 'torchwood',
    name: 'Fire Spire',
    category: 'towers',
    categoryName: 'Tower',
    cost: 175,
    icon: DEFENDER_ICONS.torchwood,
    desc: 'Blazing arcane beacon spire tower that ignites passing projectiles into devastating fireballs dealing double damage.',
    tooltip:
      'Fire Spire: Arcane beacon tower that ignites projectiles into blazing fireballs for massive bonus damage.',
    role: 'Damage Amplifier',
    origin: 'Muspelheim',
    world: 'muspelheim',
  },
  {
    id: 'potatomine',
    name: 'Rune Mine',
    category: 'ordnance',
    categoryName: 'Ordnance',
    cost: 25,
    icon: DEFENDER_ICONS.potatomine,
    desc: 'Subterranean runic ward mine. Takes 14 seconds to arm, then detonates for 1800 contact damage.',
    tooltip:
      'Rune Mine: Low-cost runic ward mine. Arms underground and eliminates the first enemy that steps on it.',
    role: 'Ambush Ward',
    origin: 'Svartalfheim',
    world: 'svartalfheim',
  },
  {
    id: 'kernelpult',
    name: 'Dwarven Catapult',
    category: 'siege',
    categoryName: 'Siege',
    cost: 100,
    icon: DEFENDER_ICONS.kernelpult,
    desc: 'Artisan dwarven siege catapult that lobs runic boulders and adhesive pitch flasks that immobilize foes.',
    tooltip:
      'Dwarven Catapult: Artillery siege engine that lobs heavy boulders and paralyzing adhesive pitch.',
    role: 'Siege Artillery',
    origin: 'Svartalfheim',
    world: 'svartalfheim',
  },
  {
    id: 'cherrybomb',
    name: 'Forge Blaster',
    category: 'ordnance',
    categoryName: 'Ordnance',
    cost: 150,
    icon: DEFENDER_ICONS.cherrybomb,
    desc: 'Heavy dwarven magma blast ordnance charge that detonates instantly in a devastating 3x3 radius.',
    tooltip:
      'Forge Blaster: Instant area-of-effect blast ordnance charge that obliterates tight enemy clusters.',
    role: 'Area Demolition',
    origin: 'Svartalfheim',
    world: 'svartalfheim',
  },
  {
    id: 'jalapeno',
    name: 'Forge Dragonfire',
    category: 'ordnance',
    categoryName: 'Ordnance',
    cost: 125,
    icon: DEFENDER_ICONS.jalapeno,
    desc: 'Unleashes Nidavellir blast furnace dragonfire, incinerating all invaders across an entire lane for 1000 damage.',
    tooltip:
      'Forge Dragonfire: Instant row cleanser that obliterates every invader in the chosen lane.',
    role: 'Lane Annihilation',
    origin: 'Svartalfheim',
    world: 'svartalfheim',
  },
  {
    id: 'einherjar',
    name: 'Asgard Einherjar',
    category: 'towers',
    categoryName: 'Tower',
    cost: 225,
    icon: DEFENDER_ICONS.einherjar,
    desc: 'Celestial Asgardian watchtower manned by an elite Einherjar champion casting radiant light spears.',
    tooltip:
      'Asgard Einherjar: Celestial watchtower with an elite Asgardian warrior casting lethal radiant lances.',
    role: 'Celestial Watchtower',
    origin: 'Asgard',
    world: 'asgard',
  },
]

export const DEFENDERS_MAP: Record<string, DefenderInfo> = {
  ...Object.fromEntries(DEFENDERS_LIST.map((def) => [def.id, def])),
  ...Object.fromEntries(Object.values(REALM_SUNFLOWERS).map((def) => [def.id, def])),
  sunflower_midgard: {
    ...REALM_SUNFLOWERS.midgard,
    id: 'sunflower_midgard',
    world: 'midgard',
  },
}

/**
 * Checks whether a defender generates realm currency.
 * @param def - Defender descriptor
 * @returns True if this unit is a currency producer
 */
export function isCurrencyProducer(def?: DefenderInfo | null): boolean {
  if (!def) {
    return false
  }
  return (
    def.isCurrencyProducer === true || def.id === 'sunflower' || def.id.startsWith('sunflower_')
  )
}

/**
 * Returns the realm-specific currency producer metadata.
 * @param realm - Realm identifier
 * @returns Realm sunflower/producer descriptor
 */
export function getSunflowerForRealm(realm?: string): DefenderInfo {
  const norm = (realm || 'midgard').toLowerCase().trim()
  return REALM_SUNFLOWERS[norm] || REALM_SUNFLOWERS.midgard
}
