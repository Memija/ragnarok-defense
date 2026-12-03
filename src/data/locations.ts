export interface LocationNode {
  id: string
  name: string
  subtitle: string
  rune: string
  role: string
  threat: 'Normal' | 'Hard' | 'Extreme' | 'Nightmare'
  threatLevel: number
  waves: number
  level: number
  locked: boolean
  shake?: number
  desc: string
  px: number
  py: number
  radius: number
  hover: number
  type: 'capital' | 'city' | 'mine' | 'waterfall'
  icon: string
  gemColor: string
  lightGemColor?: string
  accentColor: string
  secondaryColor: string
  chapter?: string
  storyObjective?: string
  storyTip?: string
}

export const CITY_LEVELS: Record<string, number> = {
  'althjofs-wheel': 1,
  'andvaris-falls': 2,
  'ivaldis-workshop': 3,
  'jarnsmida-quarry': 4,
  'dvalins-depths': 5,
  'sindris-forge': 6,
  nidavellir: 7,
}

/**
 * Creates a fresh mutable array of Svartalfheim campaign strongholds ordered by difficulty (Levels 1–7).
 * @returns Array of campaign stronghold location nodes
 */
export function createSvartalfheimLocations(): LocationNode[] {
  return [
    {
      id: 'althjofs-wheel',
      name: "Althjof's Wheel",
      subtitle: 'Dwarven Watermill · Outer Canal',
      chapter: 'Prologue · The River Gate',
      rune: 'ᚨ ᛚ ᛏ',
      role: 'Outer Canal Defense',
      threat: 'Normal',
      threatLevel: 1,
      level: 1,
      waves: 6,
      locked: false,
      desc: 'Deep within the subterranean waterways of Svartalfheim, the colossal Great Wheel of master artisan Althjof churns the canal torrents to power the royal foundries of Nidavellir.\n\nAs the tremors of Ragnarök reverberate across the roots of Yggdrasil, an ominous advance threatens to breach the outer river gates. The dwarven architects have called upon you to secure the waterways and hold the threshold.',
      storyObjective:
        "Hold the outer canal waterways and safeguard Althjof's Great Wheel from ruin.",
      px: 0.618,
      py: 0.535,
      radius: 34,
      hover: 0,
      type: 'mine',
      icon: 'waterwheel',
      gemColor: '#14b8a6',
      lightGemColor: '#0f766e',
      accentColor: '#14b8a6',
      secondaryColor: '#d97706',
    },
    {
      id: 'andvaris-falls',
      name: "Andvari's Falls",
      subtitle: 'Mystical Waterfall Cavern',
      chapter: 'Chapter II · Cursed Rapids',
      rune: 'ᚨ ᚾ ᛞ',
      role: 'Subterranean Rapids Chokepoint',
      threat: 'Normal',
      threatLevel: 2,
      level: 2,
      waves: 7,
      locked: true,
      desc: 'Subterranean rapids plunging into crystal chasms. Waterborne raiders and serpent beasts contest the passage to the cursed gold hoards. Hold the slippery stone bridge chokepoint before the waterways are overrun.',
      storyObjective: 'Hold the central bridge against 7 waves of aquatic fiends',
      storyTip: 'Pair rapid archers with slowing runes to control enemy flow.',
      px: 0.455,
      py: 0.875,
      radius: 34,
      hover: 0,
      type: 'waterfall',
      icon: 'waterfall',
      gemColor: '#38bdf8',
      lightGemColor: '#0284c7',
      accentColor: '#38bdf8',
      secondaryColor: '#0284c7',
    },
    {
      id: 'ivaldis-workshop',
      name: "Ivaldi's Workshop",
      subtitle: 'Arcane Runecraft Sanctum',
      chapter: 'Chapter III · The Divine Anvil',
      rune: 'ᛁ ᚹ ᚨ',
      role: 'Ancient Celestial Forge',
      threat: 'Normal',
      threatLevel: 3,
      level: 3,
      waves: 8,
      locked: true,
      desc: 'The sacred craft enclave of the Sons of Ivaldi where legendary relics like Gungnir were forged. Corrupted shadow fiends swarm the crystal anvil chambers attempting to desecrate the divine armories.',
      storyObjective: 'Safeguard the forge hall across 8 waves of shadow fiends',
      storyTip: 'Upgrade your central towers to pierce heavily armored fiends.',
      px: 0.5,
      py: 0.24,
      radius: 32,
      hover: 0,
      type: 'city',
      icon: 'gungnir',
      gemColor: '#c084fc',
      lightGemColor: '#7e22ce',
      accentColor: '#c084fc',
      secondaryColor: '#7e22ce',
    },
    {
      id: 'jarnsmida-quarry',
      name: 'Jarnsmida Quarry',
      subtitle: 'Terraced Iron Pit',
      chapter: 'Chapter IV · The Iron Terraces',
      rune: 'ᛃ ᚨ ᚱ',
      role: 'Terraced Industrial Quarry',
      threat: 'Hard',
      threatLevel: 4,
      level: 4,
      waves: 9,
      locked: true,
      desc: 'A colossal circular quarry carved in descending terraces. Armored iron-eaters and heavy siege trolls have smashed the railway lines and storm the lifts toward the inner halls.',
      storyObjective: 'Hold the spiral stone terraces against 9 siege waves',
      storyTip: 'Splash damage and heavy ballistas are essential against grouped armored trolls.',
      px: 0.78,
      py: 0.28,
      radius: 34,
      hover: 0,
      type: 'mine',
      icon: 'minecart',
      gemColor: '#ea580c',
      lightGemColor: '#c2410c',
      accentColor: '#ea580c',
      secondaryColor: '#fb923c',
    },
    {
      id: 'dvalins-depths',
      name: "Dvalin's Depths",
      subtitle: 'Primordial Geode Shafts',
      chapter: 'Chapter V · The Crystal Chasms',
      rune: 'ᛞ ᚹ ᚨ',
      role: 'Deep Crystal Mines',
      threat: 'Hard',
      threatLevel: 5,
      level: 5,
      waves: 10,
      locked: true,
      desc: 'The colossal primordial geode mines of dwarf lord Dvalin. Vast timbered mine shafts plunge into glowing crystal chasms where ancient subterranean horrors have awakened.',
      storyObjective: 'Eliminate 10 waves of subterranean crystal horrors',
      storyTip: 'Concentrate fire at the lift intersections to prevent breaches.',
      px: 0.9,
      py: 0.58,
      radius: 34,
      hover: 0,
      type: 'mine',
      icon: 'minehoist',
      gemColor: '#f59e0b',
      lightGemColor: '#b45309',
      accentColor: '#f59e0b',
      secondaryColor: '#78350f',
    },
    {
      id: 'sindris-forge',
      name: "Sindri's Forge",
      subtitle: 'Legendary Dragonfire Armory',
      chapter: 'Chapter VI · The Blast Furnaces',
      rune: 'ᛊ ᛁ ᚾ',
      role: 'Royal Weaponsmith Forges',
      threat: 'Extreme',
      threatLevel: 6,
      level: 6,
      waves: 11,
      locked: true,
      desc: 'Twin blast furnaces roaring day and night with divine dragonfire. Elite flame drakes and apocalyptic fiends launch an all-out assault on the divine armories.',
      storyObjective: 'Protect the sacred furnaces through 11 extreme assault waves',
      storyTip: 'Max-tier ballistas and tactical rune placement are required to survive.',
      px: 0.72,
      py: 0.68,
      radius: 36,
      hover: 0,
      type: 'city',
      icon: 'forge',
      gemColor: '#ff5722',
      lightGemColor: '#c2410c',
      accentColor: '#ff5722',
      secondaryColor: '#fbbf24',
    },
    {
      id: 'nidavellir',
      name: 'Nidavellir',
      subtitle: 'The Royal Dwarven Citadel',
      chapter: 'Chapter VII · The Final Stand',
      rune: 'ᚲ ᚨ ᛈ',
      role: 'Seat of Brokkr & Eitri · Capital',
      threat: 'Nightmare',
      threatLevel: 7,
      level: 7,
      waves: 12,
      locked: true,
      desc: 'The great subterranean capital fortress. Massive stone keeps, fortified bastions, and the golden throne of Brokkr and Eitri face the final apocalyptic horde of Ragnarök.',
      storyObjective: 'Survive 12 nightmare waves to defend the dwarven throne',
      storyTip: 'Unleash every power, upgrade every bastion, and hold the citadel gate.',
      px: 0.22,
      py: 0.36,
      radius: 38,
      hover: 0,
      type: 'capital',
      icon: 'castle',
      gemColor: '#ffd700',
      lightGemColor: '#b45309',
      accentColor: '#ffd700',
      secondaryColor: '#b45309',
    },
  ]
}
