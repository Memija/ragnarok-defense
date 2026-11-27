import { SoundManager } from './SoundManager';
import {
  getEffectiveDpr,
  PROGRESSION_ORDER,
  INITIAL_UNLOCKED_CITY,
  getUnlockedCities,
  isCityUnlocked,
  getNextUnlockedCity
} from './GameConfig';
import { t } from '../i18n';

export interface LocationNode {
  id: string;
  name: string;
  subtitle: string;
  rune: string;
  role: string;
  threat: 'Normal' | 'Hard' | 'Extreme' | 'Nightmare';
  threatLevel: number;
  waves: number;
  level: number;
  locked: boolean;
  shake?: number;
  desc: string;
  px: number;
  py: number;
  radius: number;
  hover: number;
  type: 'capital' | 'city' | 'mine' | 'waterfall';
  icon: string;
  gemColor: string;
  lightGemColor?: string;
  accentColor: string;
  secondaryColor: string;
  chapter?: string;
  storyObjective?: string;
  storyTip?: string;
}

export class MapMenu {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  realmId: string;
  onSelectCity: (city: string) => void;
  animationId: number = 0;
  isActive: boolean = false;
  isPaused: boolean = false;

  // Shared background images cached across MapMenu instances; loaded on demand per active theme
  private static sharedDarkImg: HTMLImageElement | null = null;
  private static sharedLightImg: HTMLImageElement | null = null;
  private static sharedDarkLoaded: boolean = false;
  private static sharedLightLoaded: boolean = false;
  private static emberSpriteCache = new Map<string, HTMLCanvasElement>();
  private static padlockSpriteCache = new Map<string, HTMLCanvasElement>();

  bgDarkImg: HTMLImageElement | null = null;
  bgLightImg: HTMLImageElement | null = null;
  bgDarkLoaded: boolean = false;
  bgLightLoaded: boolean = false;
  private wrapCache = new Map<string, string[][]>();

  // Offscreen render caches (cleared on stop() or resize/theme/lang change)
  private cachedBgDark: HTMLCanvasElement | null = null;
  private cachedBgDarkKey = '';
  private cachedBgLight: HTMLCanvasElement | null = null;
  private cachedBgLightKey = '';
  private cachedBanner: { canvas: HTMLCanvasElement; key: string; x: number; y: number; w: number; h: number; pad: number } | null = null;
  private cachedCard: { canvas: HTMLCanvasElement; key: string; cardW: number; cardH: number; boxY: number; boxH: number; pad: number } | null = null;
  private cachedPedestalSprites = new Map<string, { canvas: HTMLCanvasElement; w: number; h: number; ox: number; oy: number }>();
  private cachedCrestBaseSprites = new Map<string, { canvas: HTMLCanvasElement; size: number; hasStaticInterior: boolean }>();
  private cachedLockOverlaySprites = new Map<string, { canvas: HTMLCanvasElement; size: number }>();
  private cachedBadgeSprites = new Map<string, { canvas: HTMLCanvasElement; w: number; h: number }>();
  private cachedPlaqueSprites = new Map<string, { canvas: HTMLCanvasElement; plaqueW: number; plaqueH: number; pad: number }>();
  private static glowSprites = new Map<string, HTMLCanvasElement>();

  private clearRenderCaches() {
    this.cachedBgDark = null;
    this.cachedBgDarkKey = '';
    this.cachedBgLight = null;
    this.cachedBgLightKey = '';
    this.cachedBanner = null;
    this.cachedCard = null;
    this.cachedPedestalSprites.clear();
    this.cachedCrestBaseSprites.clear();
    this.cachedLockOverlaySprites.clear();
    this.cachedBadgeSprites.clear();
    this.cachedPlaqueSprites.clear();
  }

  private static getSoftGlowSprite(key: string, c0: string, c1: string, stop1: number): HTMLCanvasElement {
    let sprite = MapMenu.glowSprites.get(key);
    if (sprite) return sprite;
    sprite = document.createElement('canvas');
    sprite.width = 128;
    sprite.height = 128;
    const sctx = sprite.getContext('2d')!;
    const grad = sctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    grad.addColorStop(0, c0);
    grad.addColorStop(stop1, c1);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 128, 128);
    MapMenu.glowSprites.set(key, sprite);
    return sprite;
  }

  private getScaledBgCanvas(mode: 'dark' | 'light', img: HTMLImageElement, w: number, h: number, dpr: number): HTMLCanvasElement {
    const key = `${w}|${h}|${dpr}`;
    if (mode === 'dark' && this.cachedBgDark && this.cachedBgDarkKey === key) return this.cachedBgDark;
    if (mode === 'light' && this.cachedBgLight && this.cachedBgLightKey === key) return this.cachedBgLight;

    const { dx, dy, dw, dh } = this.getMapTransform(w, h);
    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.ceil(w * dpr));
    off.height = Math.max(1, Math.ceil(h * dpr));
    const octx = off.getContext('2d')!;
    octx.scale(dpr, dpr);
    octx.drawImage(img, dx, dy, dw, dh);

    if (mode === 'dark') {
      this.cachedBgDark = off;
      this.cachedBgDarkKey = key;
    } else {
      this.cachedBgLight = off;
      this.cachedBgLightKey = key;
    }
    return off;
  }

  // Richly detailed locations ordered strictly by campaign difficulty (Level 1 to 7)
  locations: LocationNode[] = [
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
      storyObjective: "Hold the outer canal waterways and safeguard Althjof's Great Wheel from ruin.",
      px: 0.64, py: 0.47, radius: 34, hover: 0, type: 'mine', icon: 'waterwheel', gemColor: '#14b8a6', lightGemColor: '#0f766e',
      accentColor: '#14b8a6', secondaryColor: '#d97706'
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
      px: 0.38, py: 0.82, radius: 34, hover: 0, type: 'waterfall', icon: 'waterfall', gemColor: '#38bdf8', lightGemColor: '#0284c7',
      accentColor: '#38bdf8', secondaryColor: '#0284c7'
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
      px: 0.50, py: 0.24, radius: 32, hover: 0, type: 'city', icon: 'gungnir', gemColor: '#c084fc', lightGemColor: '#7e22ce',
      accentColor: '#c084fc', secondaryColor: '#7e22ce'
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
      px: 0.78, py: 0.28, radius: 34, hover: 0, type: 'mine', icon: 'minecart', gemColor: '#ea580c', lightGemColor: '#c2410c',
      accentColor: '#ea580c', secondaryColor: '#fb923c'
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
      px: 0.90, py: 0.58, radius: 34, hover: 0, type: 'mine', icon: 'minehoist', gemColor: '#f59e0b', lightGemColor: '#b45309',
      accentColor: '#f59e0b', secondaryColor: '#78350f'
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
      px: 0.72, py: 0.68, radius: 36, hover: 0, type: 'city', icon: 'forge', gemColor: '#ff5722', lightGemColor: '#c2410c',
      accentColor: '#ff5722', secondaryColor: '#fbbf24'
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
      px: 0.22, py: 0.36, radius: 38, hover: 0, type: 'capital', icon: 'castle', gemColor: '#ffd700', lightGemColor: '#b45309',
      accentColor: '#ffd700', secondaryColor: '#b45309'
    }
  ];

  hoveredCity: LocationNode | null = null;
  lastHoveredCityId: string | null = null;
  hoveredCard: boolean = false;
  activeCardRect: { x: number; y: number; w: number; h: number; loc: LocationNode } | null = null;
  hoveredReturn = false;
  lastHoveredReturn = false;

  // Particle systems
  waterSprayParticles: any[] = [];
  forgeEmbers: any[] = [];
  ambientMotes: any[] = [];
  onReturn: (() => void) | null = null;
  themeLightWeight: number = 0;
  returnBtnClearance: number = 258;

  constructor(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    realmId: string,
    onSelectCity: (city: string) => void,
    onReturn?: () => void
  ) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.realmId = realmId;
    this.onSelectCity = onSelectCity;
    this.onReturn = onReturn || null;

    const isLight = document.body.dataset.activeTheme === 'light';
    this.themeLightWeight = isLight ? 1 : 0;

    this.initProgression();
    this.loadBackgrounds();
    this.bindEvents();
    this.initParticles();
    this.updateReturnBtnClearance();
  }

  static readonly PROGRESSION_ORDER = PROGRESSION_ORDER;
  static readonly INITIAL_UNLOCKED_CITY = INITIAL_UNLOCKED_CITY;
  static getUnlockedCities = getUnlockedCities;
  static isCityUnlocked = isCityUnlocked;
  static getNextUnlockedCity = getNextUnlockedCity;

  static unlockNextCity(_currentCityId: string) {
    // Progression unlocking beyond the first level in Svartalfheim is currently disabled.
  }

  initProgression() {
    const unlocked = MapMenu.getUnlockedCities();

    for (const loc of this.locations) {
      loc.locked = !unlocked.includes(loc.id);
      loc.shake = 0;
    }
  }

  getMapTransform(w: number, h: number): { dx: number; dy: number; dw: number; dh: number } {
    const imgRatio = 1376 / 768;
    const canvasRatio = w / h;
    let dw = w, dh = h, dx = 0, dy = 0;

    if (canvasRatio > imgRatio) {
      dh = w / imgRatio;
      dy = (h - dh) / 2;
    } else {
      dw = h * imgRatio;
      dx = (w - dw) / 2;
    }
    return { dx, dy, dw, dh };
  }

  projectMapPoint(px: number, py: number, w: number, h: number): { x: number; y: number } {
    const { dx, dy, dw, dh } = this.getMapTransform(w, h);
    return {
      x: dx + px * dw,
      y: dy + py * dh
    };
  }

  getNodeScreenPos(loc: LocationNode, w: number, h: number): { x: number; y: number } {
    const raw = this.projectMapPoint(loc.px, loc.py, w, h);
    const padX = Math.max(56, loc.radius + 20);
    const padTop = Math.max(84, loc.radius + 38);
    const padBottom = Math.max(68, loc.radius + 32);
    return {
      x: Math.max(padX, Math.min(w - padX, raw.x)),
      y: Math.max(padTop, Math.min(h - padBottom, raw.y))
    };
  }

  getFrontierCity(): LocationNode | null {
    const unlocked = this.locations.filter(l => !l.locked);
    return unlocked.length > 0 ? unlocked[unlocked.length - 1] : null;
  }

  getPrerequisiteCity(loc: LocationNode): LocationNode | null {
    const idx = MapMenu.PROGRESSION_ORDER.indexOf(loc.id);
    if (idx <= 0) return null;
    const prevId = MapMenu.PROGRESSION_ORDER[idx - 1];
    return this.locations.find(l => l.id === prevId) || null;
  }

  getActiveInspectedCity(): LocationNode | null {
    // If hovering an unlocked location, inspect its briefing card
    if (this.hoveredCity && !this.hoveredCity.locked) {
      return this.hoveredCity;
    }
    // Never show the level description card for locked locations
    if (this.hoveredCity && this.hoveredCity.locked) {
      return null;
    }
    // If hovering over the active story card, maintain focus
    if (this.hoveredCard && this.activeCardRect && !this.activeCardRect.loc.locked) {
      return this.activeCardRect.loc;
    }
    // Default when no location is hovered: present the highest unlocked playable chapter
    return this.getFrontierCity();
  }

  private ensureThemeImage(mode: 'dark' | 'light') {
    if (mode === 'dark') {
      if (!MapMenu.sharedDarkImg) {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          MapMenu.sharedDarkLoaded = true;
          this.bgDarkLoaded = true;
        };
        img.src = '/assets/svartalfheim_map_dark.webp';
        MapMenu.sharedDarkImg = img;
      }
      this.bgDarkImg = MapMenu.sharedDarkImg;
      this.bgDarkLoaded = MapMenu.sharedDarkLoaded || Boolean(MapMenu.sharedDarkImg.complete && MapMenu.sharedDarkImg.naturalWidth > 0);
      if (this.bgDarkLoaded) MapMenu.sharedDarkLoaded = true;
    } else {
      if (!MapMenu.sharedLightImg) {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          MapMenu.sharedLightLoaded = true;
          this.bgLightLoaded = true;
        };
        img.src = '/assets/svartalfheim_map_light.webp';
        MapMenu.sharedLightImg = img;
      }
      this.bgLightImg = MapMenu.sharedLightImg;
      this.bgLightLoaded = MapMenu.sharedLightLoaded || Boolean(MapMenu.sharedLightImg.complete && MapMenu.sharedLightImg.naturalWidth > 0);
      if (this.bgLightLoaded) MapMenu.sharedLightLoaded = true;
    }
  }

  onThemeChanged = () => {
    const isLight = document.body.dataset.activeTheme === 'light';
    this.ensureThemeImage(isLight ? 'light' : 'dark');
  };

  loadBackgrounds() {
    const isLight = document.body.dataset.activeTheme === 'light';
    this.ensureThemeImage(isLight ? 'light' : 'dark');
    if (MapMenu.sharedDarkImg) {
      this.bgDarkImg = MapMenu.sharedDarkImg;
      this.bgDarkLoaded = MapMenu.sharedDarkLoaded;
    }
    if (MapMenu.sharedLightImg) {
      this.bgLightImg = MapMenu.sharedLightImg;
      this.bgLightLoaded = MapMenu.sharedLightLoaded;
    }
  }

  private static getEmberSprite(color: string): HTMLCanvasElement {
    let sprite = MapMenu.emberSpriteCache.get(color);
    if (sprite) return sprite;
    sprite = document.createElement('canvas');
    sprite.width = 32;
    sprite.height = 32;
    const sctx = sprite.getContext('2d')!;
    const cx = 16;
    const cy = 16;
    // Soft outer glow halo matching original shadowBlur
    const grad = sctx.createRadialGradient(cx, cy, 2, cx, cy, 15);
    grad.addColorStop(0, color);
    grad.addColorStop(0.32, color);
    grad.addColorStop(0.62, `${color}55`);
    grad.addColorStop(1, `${color}00`);
    sctx.fillStyle = grad;
    sctx.beginPath();
    sctx.arc(cx, cy, 15, 0, Math.PI * 2);
    sctx.fill();
    // Solid ember core
    sctx.fillStyle = color;
    sctx.beginPath();
    sctx.arc(cx, cy, 4.8, 0, Math.PI * 2);
    sctx.fill();
    MapMenu.emberSpriteCache.set(color, sprite);
    return sprite;
  }

  private static getPadlockSprite(isLight: boolean, dpr: number): HTMLCanvasElement {
    const key = `${isLight ? 'light' : 'dark'}|${dpr}`;
    let sprite = MapMenu.padlockSpriteCache.get(key);
    if (sprite) return sprite;

    const size = 52;
    const ox = 26;
    const oy = 22;
    sprite = document.createElement('canvas');
    sprite.width = Math.ceil(size * dpr);
    sprite.height = Math.ceil(size * dpr);
    const sctx = sprite.getContext('2d')!;
    sctx.scale(dpr, dpr);

    const lockW = 18;
    const lockH = 15;
    const lockY = oy + 2;

    sctx.save();
    sctx.shadowColor = isLight ? 'rgba(69, 26, 3, 0.45)' : 'rgba(253, 224, 71, 0.65)';
    sctx.shadowBlur = isLight ? 6 : 10;

    // Radiant gold & silver shackle
    sctx.beginPath();
    sctx.arc(ox, lockY - 1, 5.5, Math.PI, 0);
    sctx.strokeStyle = isLight ? '#78350f' : '#fef08a';
    sctx.lineWidth = 3.2;
    sctx.stroke();
    sctx.strokeStyle = isLight ? '#fde68a' : '#ffffff';
    sctx.lineWidth = 1.2;
    sctx.stroke();

    // Padlock body
    const lockGrad = sctx.createLinearGradient(ox - lockW * 0.5, lockY, ox + lockW * 0.5, lockY + lockH);
    lockGrad.addColorStop(0, '#ffffff');
    lockGrad.addColorStop(0.25, '#fef08a');
    lockGrad.addColorStop(0.7, '#f59e0b');
    lockGrad.addColorStop(1, '#b45309');
    sctx.fillStyle = lockGrad;
    sctx.beginPath();
    sctx.roundRect(ox - lockW * 0.5, lockY, lockW, lockH, 3.5);
    sctx.fill();
    sctx.strokeStyle = isLight ? '#78350f' : '#ffd700';
    sctx.lineWidth = 1.3;
    sctx.stroke();
    sctx.restore();

    // Specular diagonal highlight gleam across padlock
    sctx.beginPath();
    sctx.roundRect(ox - lockW * 0.5 + 1, lockY + 1, lockW - 2, 2.5, 1);
    sctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    sctx.fill();

    // Sparkling corner rivets
    sctx.fillStyle = isLight ? '#78350f' : '#ffffff';
    for (const rx of [ox - lockW * 0.5 + 2.5, ox + lockW * 0.5 - 2.5]) {
      for (const ry of [lockY + 2.5, lockY + lockH - 2.5]) {
        sctx.beginPath();
        sctx.arc(rx, ry, 0.9, 0, Math.PI * 2);
        sctx.fill();
      }
    }

    MapMenu.padlockSpriteCache.set(key, sprite);
    return sprite;
  }

  initParticles() {
    // Ambient water mist particles near Andvari's Falls
    for (let i = 0; i < 45; i++) {
      this.waterSprayParticles.push({
        x: 0.35 + Math.random() * 0.08,
        y: 0.78 + Math.random() * 0.10,
        vx: (Math.random() - 0.5) * 0.0008,
        vy: -0.0008 - Math.random() * 0.0016,
        size: 2.0 + Math.random() * 3.5,
        alpha: 0.25 + Math.random() * 0.45,
        life: Math.random(),
        phase: Math.random() * Math.PI * 2
      });
    }

    // Fiery volcanic embers rising from Sindri's Forge blast furnaces
    for (let i = 0; i < 50; i++) {
      this.forgeEmbers.push({
        x: 0.68 + Math.random() * 0.09,
        y: 0.62 + Math.random() * 0.12,
        vx: (Math.random() - 0.4) * 0.0006,
        vy: -0.001 - Math.random() * 0.0018,
        size: 1.5 + Math.random() * 3.0,
        color: ['#ff9100', '#ffab00', '#ffd54f', '#ff3d00'][Math.floor(Math.random() * 4)],
        pulse: Math.random() * Math.PI * 2
      });
    }

    // Ambient floating cavern motes across the subterranean air
    for (let i = 0; i < 70; i++) {
      this.ambientMotes.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.0002,
        vy: -0.0002 - Math.random() * 0.0004,
        size: 1.0 + Math.random() * 2.5,
        alpha: 0.2 + Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  updateReturnBtnClearance = () => {
    const returnBtnEl = document.getElementById('return-from-map-btn');
    if (returnBtnEl) {
      const btnRect = returnBtnEl.getBoundingClientRect();
      const canvasRect = this.canvas.getBoundingClientRect();
      if (btnRect.width > 0 && canvasRect.width > 0) {
        this.returnBtnClearance = Math.max(248, Math.ceil(btnRect.right - canvasRect.left + 16));
      }
    }
  };

  bindEvents() {
    this.canvas.addEventListener('mousemove', this.onMouseMove);
    this.canvas.addEventListener('click', this.onClick);
    this.canvas.addEventListener('mouseleave', this.onMouseLeave);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('resize', this.updateReturnBtnClearance);
    window.addEventListener('languagechange', this.updateReturnBtnClearance);
    window.addEventListener('ragnarok-theme-changed', this.onThemeChanged);
  }

  unbindEvents() {
    this.canvas.removeEventListener('mousemove', this.onMouseMove);
    this.canvas.removeEventListener('click', this.onClick);
    this.canvas.removeEventListener('mouseleave', this.onMouseLeave);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('resize', this.updateReturnBtnClearance);
    window.removeEventListener('languagechange', this.updateReturnBtnClearance);
    window.removeEventListener('ragnarok-theme-changed', this.onThemeChanged);
  }

  onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      const foreignModal = document.getElementById('foreign-worlds-modal');
      if (foreignModal && !foreignModal.classList.contains('hidden')) return;
      const settingsModal = document.getElementById('settings-modal');
      if (settingsModal && !settingsModal.classList.contains('hidden')) return;
      const defenderModal = document.getElementById('defender-modal');
      if (defenderModal && !defenderModal.classList.contains('hidden')) return;
      if (this.onReturn) {
        SoundManager.getInstance().playClick();
        this.onReturn();
      }
    }
  };

  onMouseLeave = () => {
    this.hoveredCity = null;
    this.hoveredCard = false;
    this.hoveredReturn = false;
    this.lastHoveredCityId = null;
    this.canvas.style.cursor = 'default';
  };

  onMouseMove = (e: MouseEvent) => {
    const mx = e.offsetX;
    const my = e.offsetY;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (w <= 0 || h <= 0) return;

    this.hoveredCity = null;
    this.hoveredCard = false;
    this.hoveredReturn = false;
    this.canvas.style.cursor = 'default';

    // 1. Check hover on unlocked location nodes using aspect-accurate projection
    for (const loc of this.locations) {
      if (loc.locked) continue;
      const pos = this.getNodeScreenPos(loc, w, h);
      if (Math.hypot(mx - pos.x, my - pos.y) < loc.radius * 1.65) {
        this.hoveredCity = loc;
        this.canvas.style.cursor = 'pointer';
        break;
      }
    }

    // 2. If not over an unlocked node, check if hovering over the active story card (drawn above map nodes)
    if (!this.hoveredCity && this.activeCardRect && !this.activeCardRect.loc.locked) {
      const { x, y, w: cw, h: ch } = this.activeCardRect;
      if (mx >= x && mx <= x + cw && my >= y && my <= y + ch) {
        this.hoveredCard = true;
        this.canvas.style.cursor = 'pointer';
      }
    }

    // 3. Otherwise, check hover on locked location nodes
    if (!this.hoveredCity && !this.hoveredCard) {
      for (const loc of this.locations) {
        if (!loc.locked) continue;
        const pos = this.getNodeScreenPos(loc, w, h);
        if (Math.hypot(mx - pos.x, my - pos.y) < loc.radius * 1.65) {
          this.hoveredCity = loc;
          this.canvas.style.cursor = 'not-allowed';
          break;
        }
      }
    }

    // Audio chime on node hover change
    if (this.hoveredCity && this.hoveredCity.id !== this.lastHoveredCityId) {
      SoundManager.getInstance().playClick();
    }
    this.lastHoveredCityId = this.hoveredCity ? this.hoveredCity.id : null;
  };

  onClick = (e?: MouseEvent) => {
    let targetCity = this.hoveredCity;

    if (!targetCity && !this.hoveredCard && e) {
      const mx = e.offsetX;
      const my = e.offsetY;
      const w = this.canvas.clientWidth;
      const h = this.canvas.clientHeight;

      for (const loc of this.locations) {
        if (loc.locked) continue;
        const pos = this.getNodeScreenPos(loc, w, h);
        if (Math.hypot(mx - pos.x, my - pos.y) < loc.radius * 1.65) {
          targetCity = loc;
          break;
        }
      }

      if (!targetCity && this.activeCardRect && !this.activeCardRect.loc.locked) {
        const { x, y, w: cw, h: ch, loc: cardLoc } = this.activeCardRect;
        if (mx >= x && mx <= x + cw && my >= y && my <= y + ch) {
          SoundManager.getInstance().playClick();
          this.onSelectCity(cardLoc.id);
          return;
        }
      }

      if (!targetCity) {
        for (const loc of this.locations) {
          if (!loc.locked) continue;
          const pos = this.getNodeScreenPos(loc, w, h);
          if (Math.hypot(mx - pos.x, my - pos.y) < loc.radius * 1.65) {
            targetCity = loc;
            break;
          }
        }
      }
    }

    if (targetCity) {
      if (targetCity.locked) {
        SoundManager.getInstance().playLocked();
        targetCity.shake = 12;
        return;
      }
      SoundManager.getInstance().playClick();
      this.onSelectCity(targetCity.id);
      return;
    }

    // Click on the story card action area / deploy button
    if (this.hoveredCard && this.activeCardRect && !this.activeCardRect.loc.locked) {
      SoundManager.getInstance().playClick();
      this.onSelectCity(this.activeCardRect.loc.id);
      return;
    }
  };

  start() {
    this.isActive = true;
    this.isPaused = false;
    this.initProgression();
    this.loadBackgrounds();
    this.unbindEvents();
    this.bindEvents();
    this.updateReturnBtnClearance();
    cancelAnimationFrame(this.animationId);
    this.loop();
  }

  pause() {
    if (!this.isActive || this.isPaused) return;
    this.isPaused = true;
    cancelAnimationFrame(this.animationId);
    this.animationId = 0;
  }

  resume() {
    if (!this.isActive || !this.isPaused) return;
    this.isPaused = false;
    cancelAnimationFrame(this.animationId);
    this.loop();
  }

  stop() {
    this.isActive = false;
    this.isPaused = false;
    cancelAnimationFrame(this.animationId);
    this.animationId = 0;
    this.unbindEvents();
    this.clearRenderCaches();
  }

  loop = () => {
    if (!this.isActive || this.isPaused) return;
    this.draw();
    this.animationId = requestAnimationFrame(this.loop);
  };

  draw() {
    const dpr = getEffectiveDpr();
    const w = this.canvas.clientWidth || (this.canvas.width / dpr);
    const h = this.canvas.clientHeight || (this.canvas.height / dpr);
    const ctx = this.ctx;
    const time = performance.now() / 1000;
    const isLight = document.body.dataset.activeTheme === 'light';
    const targetWeight = isLight ? 1 : 0;
    this.themeLightWeight += (targetWeight - this.themeLightWeight) * 0.08;
    this.themeLightWeight = Math.max(0, Math.min(1, this.themeLightWeight));

    // Sync shared image state in case decoding completed on another instance or tick
    if (MapMenu.sharedDarkImg) {
      this.bgDarkImg = MapMenu.sharedDarkImg;
      this.bgDarkLoaded = MapMenu.sharedDarkLoaded;
    }
    if (MapMenu.sharedLightImg) {
      this.bgLightImg = MapMenu.sharedLightImg;
      this.bgLightLoaded = MapMenu.sharedLightLoaded;
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);

    // ── 1. RENDER HIGH-RES ILLUSTRATED REALM MAP BACKGROUND (PRE-SCALED TO VIEWPORT) ──
    let renderedAny = false;
    const hasDark = Boolean(this.bgDarkImg && this.bgDarkLoaded);
    const hasLight = Boolean(this.bgLightImg && this.bgLightLoaded);

    // Skip blitting the Dark map when Light map is fully opaque on top of it
    if (hasDark && (!hasLight || this.themeLightWeight < 0.999)) {
      const bgDarkCanvas = this.getScaledBgCanvas('dark', this.bgDarkImg!, w, h, dpr);
      ctx.drawImage(bgDarkCanvas, 0, 0, w, h);
      renderedAny = true;
    }

    // Smoothly dissolve Light Realm Map on top based on themeLightWeight
    if (hasLight) {
      if (!hasDark || this.themeLightWeight >= 0.999) {
        const bgLightCanvas = this.getScaledBgCanvas('light', this.bgLightImg!, w, h, dpr);
        ctx.drawImage(bgLightCanvas, 0, 0, w, h);
        renderedAny = true;
      } else if (this.themeLightWeight > 0.005) {
        const bgLightCanvas = this.getScaledBgCanvas('light', this.bgLightImg!, w, h, dpr);
        ctx.save();
        ctx.globalAlpha = this.themeLightWeight;
        ctx.drawImage(bgLightCanvas, 0, 0, w, h);
        ctx.restore();
        renderedAny = true;
      } else {
        renderedAny = true;
      }
    }

    if (!renderedAny) {
      ctx.clearRect(0, 0, w, h);
      // Fallback procedural cavern gradient while images load
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      if (isLight) {
        bgGrad.addColorStop(0, '#fffbeb');
        bgGrad.addColorStop(0.5, '#fef3c7');
        bgGrad.addColorStop(1, '#fde68a');
      } else {
        bgGrad.addColorStop(0, '#1c1410');
        bgGrad.addColorStop(0.5, '#241a14');
        bgGrad.addColorStop(1, '#0e0a08');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);
    }

    // ── 2. DYNAMIC AMBIENT LIGHTING OVERLAYS (PRE-BAKED GLOW SPRITES) ──
    ctx.save();
    // Warm forge ambient pulse at Sindri's Forge
    const forgePulse = Math.sin(time * 3.5) * 0.15 + 0.85;
    const forgePt = this.projectMapPoint(0.72, 0.68, w, h);
    const forgeSprite = MapMenu.getSoftGlowSprite('forge', 'rgba(255, 140, 20, 1)', 'rgba(245, 158, 11, 0.38)', 0.5);
    ctx.globalAlpha = (isLight ? 0.22 : 0.30) * forgePulse;
    ctx.drawImage(forgeSprite, forgePt.x - 180, forgePt.y - 180, 360, 360);

    // Cyan bioluminescent pulse at Andvari's Falls
    const waterPulse = Math.sin(time * 2.0) * 0.12 + 0.88;
    const waterPt = this.projectMapPoint(0.38, 0.82, w, h);
    const waterSprite = MapMenu.getSoftGlowSprite('water', 'rgba(56, 189, 248, 1)', 'rgba(14, 165, 233, 0.36)', 0.6);
    ctx.globalAlpha = (isLight ? 0.20 : 0.28) * waterPulse;
    ctx.drawImage(waterSprite, waterPt.x - 165, waterPt.y - 165, 330, 330);

    // Royal Citadel gatehouse lantern glow at Nidavellir
    const gatePulse = Math.sin(time * 2.6 + 1.1) * 0.12 + 0.88;
    const gatePt = this.projectMapPoint(0.25, 0.35, w, h);
    const gateSprite = MapMenu.getSoftGlowSprite('gate', 'rgba(251, 191, 36, 1)', 'rgba(217, 119, 6, 0.38)', 0.55);
    ctx.globalAlpha = (isLight ? 0.16 : 0.22) * gatePulse;
    ctx.drawImage(gateSprite, gatePt.x - 150, gatePt.y - 150, 300, 300);
    ctx.restore();

    // ── 3. ANIMATED WATERFALL SPRAY PARTICLES (single-oval fast path, zero rgba() string allocs) ──
    ctx.save();
    const { dx: mapDx, dy: mapDy, dw: mapDw, dh: mapDh } = this.getMapTransform(w, h);
    const tau = Math.PI * 2;
    ctx.fillStyle = isLight ? '#0ea5e9' : '#7dd3fc';
    const sprayScale = isLight ? 0.65 : 1;
    for (let i = 0; i < this.waterSprayParticles.length; i++) {
      const p = this.waterSprayParticles[i];
      p.y += p.vy;
      p.x += p.vx + Math.sin(time * 2.2 + p.phase) * 0.00018;
      p.life -= 0.012;
      if (!Number.isFinite(p.life) || p.life <= 0 || p.y < 0.74) {
        p.x = 0.34 + Math.random() * 0.09;
        p.y = 0.82 + Math.random() * 0.08;
        p.life = 0.75 + Math.random() * 0.25;
      }
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * p.alpha)) * sprayScale;
      ctx.beginPath();
      ctx.arc(mapDx + p.x * mapDw, mapDy + p.y * mapDh, p.size, 0, tau);
      ctx.fill();
    }

    // ── 4. ANIMATED FORGE EMBERS (PRE-BAKED GLOW SPRITES, ZERO SHADOWBLUR) ──
    for (const emb of this.forgeEmbers) {
      emb.x += emb.vx;
      emb.y += emb.vy;
      if (emb.y < 0.55 || emb.x < 0.65 || emb.x > 0.82) {
        emb.x = 0.69 + Math.random() * 0.08;
        emb.y = 0.70 + Math.random() * 0.05;
      }
      const pSin = Math.sin(time * 5 + emb.pulse) * 0.3 + 0.7;
      const embX = mapDx + emb.x * mapDw;
      const embY = mapDy + emb.y * mapDh;
      const embColor = isLight && emb.color === '#ffd54f' ? '#ea580c' : emb.color;
      const sprite = MapMenu.getEmberSprite(embColor);
      const drawR = emb.size * 3.125;
      ctx.globalAlpha = (isLight ? 0.88 : 0.82) * pSin;
      ctx.drawImage(sprite, embX - drawR, embY - drawR, drawR * 2, drawR * 2);
    }

    // ── 5. AMBIENT DRIFTING CAVERN MOTES (single-oval fast path, zero rgba() string allocs) ──
    ctx.fillStyle = isLight ? '#b45309' : '#f59e0b';
    const moteScale = isLight ? 0.55 : 0.8;
    for (let i = 0; i < this.ambientMotes.length; i++) {
      const mote = this.ambientMotes[i];
      mote.x += mote.vx;
      mote.y += mote.vy;
      if (mote.y < 0) mote.y = 1;
      if (mote.x < 0) mote.x = 1;
      if (mote.x > 1) mote.x = 0;
      ctx.globalAlpha = mote.alpha * (Math.sin(time * 2 + mote.phase) * 0.25 + 0.75) * moteScale;
      ctx.beginPath();
      ctx.arc(mote.x * w, mote.y * h, mote.size, 0, tau);
      ctx.fill();
    }
    ctx.restore();

    // ── 5B. DWARVEN CAMPAIGN WAYPOINT TRAIL (FOLLOWING CANALS, TRACKS & VIADUCT) ──
    this.drawCampaignRoute(ctx, w, h, time, isLight);

    // ── 6. NATURALLY INTEGRATED DWARVEN LANDMARK MONUMENTS ──
    const frontierCity = this.getFrontierCity();
    for (const loc of this.locations) {
      const shakeOffset = (loc.shake && loc.shake > 0) ? Math.sin(loc.shake * 3) * (loc.shake * 0.4) : 0;
      if (loc.shake && loc.shake > 0) {
        loc.shake -= 1;
      }
      const pos = this.getNodeScreenPos(loc, w, h);
      const lx = pos.x + shakeOffset;
      const ly = pos.y;
      const isHovered = this.hoveredCity === loc;
      const isFrontier = frontierCity?.id === loc.id;
      loc.hover += (isHovered ? 1 : -1) * 0.15;
      loc.hover = Math.max(0, Math.min(1, loc.hover));

      const r = loc.radius;

      // 6A. Grounded Isometric Stone Pedestal on terrain
      this.drawGroundedPedestal(ctx, lx, ly, r, loc, time, isLight);

      // 6B. Elevated 3D Crest Standard with Bespoke Handcrafted Vectors
      this.drawElevatedCrest(ctx, lx, ly, r, loc, time, isLight, isFrontier);

      // 6C. Integrated Dwarven Stone Name Plaque (edge-clamped inside viewport)
      this.drawNamePlaque(ctx, lx, ly, r, loc, isLight, w, h);
    }

    // ── 7. STORY MISSION BRIEFING CARD (HIDDEN FOR LOCKED LEVELS) ──
    const activeLoc = this.getActiveInspectedCity();
    if (activeLoc && !activeLoc.locked) {
      this.drawMissionIntelCard(ctx, activeLoc, w, h, isLight, time);
    } else {
      this.activeCardRect = null;
    }

    // ── 8. MAJESTIC DWARVEN REALM TITLE BANNER ──
    this.drawRealmBanner(ctx, w, isLight);
  }

  private drawCampaignRoute(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    time: number,
    isLight: boolean
  ) {
    // Control points trace the illustrated waterways, cavern bridges, mine-cart tracks & central viaduct
    const routeControlPoints: Record<string, { cpx: number; cpy: number }> = {
      'althjofs-wheel->andvaris-falls':   { cpx: 0.53, cpy: 0.64 },
      'andvaris-falls->ivaldis-workshop': { cpx: 0.48, cpy: 0.52 },
      'ivaldis-workshop->jarnsmida-quarry': { cpx: 0.64, cpy: 0.16 },
      'jarnsmida-quarry->dvalins-depths': { cpx: 0.92, cpy: 0.40 },
      'dvalins-depths->sindris-forge':    { cpx: 0.83, cpy: 0.69 },
      'sindris-forge->nidavellir':        { cpx: 0.47, cpy: 0.53 }
    };

    ctx.save();
    ctx.lineCap = 'round';

    for (let i = 0; i < MapMenu.PROGRESSION_ORDER.length - 1; i++) {
      const fromId = MapMenu.PROGRESSION_ORDER[i];
      const toId = MapMenu.PROGRESSION_ORDER[i + 1];
      const fromLoc = this.locations.find(l => l.id === fromId);
      const toLoc = this.locations.find(l => l.id === toId);
      if (!fromLoc || !toLoc) continue;

      const p0 = this.getNodeScreenPos(fromLoc, w, h);
      const p2 = this.getNodeScreenPos(toLoc, w, h);
      const ctrlDef = routeControlPoints[`${fromId}->${toId}`];
      const p1 = ctrlDef
        ? this.projectMapPoint(ctrlDef.cpx, ctrlDef.cpy, w, h)
        : { x: (p0.x + p2.x) * 0.5, y: (p0.y + p2.y) * 0.5 };

      // Offset slightly toward ground plinth level (+10px Y) so path connects pedestals cleanly
      const sy0 = p0.y + 8;
      const sy1 = p1.y + 8;
      const sy2 = p2.y + 8;

      const isUnlockedPath = !fromLoc.locked && !toLoc.locked;
      const isNextUnlockPath = !fromLoc.locked && toLoc.locked;
      const isEndpointHovered = this.hoveredCity === fromLoc || this.hoveredCity === toLoc;

      // 1. Subtle high-contrast backing casing so route reads cleanly across glowing rivers & sandstone
      ctx.save();
      ctx.setLineDash([]);
      ctx.strokeStyle = isUnlockedPath
        ? (isLight ? 'rgba(69, 26, 3, 0.34)' : 'rgba(10, 6, 4, 0.55)')
        : (isLight ? 'rgba(69, 26, 3, 0.16)' : 'rgba(10, 6, 4, 0.34)');
      ctx.lineWidth = isUnlockedPath ? 5.2 : 3.6;
      ctx.beginPath();
      ctx.moveTo(p0.x, sy0);
      ctx.quadraticCurveTo(p1.x, sy1, p2.x, sy2);
      ctx.stroke();
      ctx.restore();

      // 2. Forged Dwarven Waypoint Dash Line (layered soft glow, zero shadowBlur)
      ctx.save();
      if (isUnlockedPath) {
        ctx.setLineDash([8, 7]);
        ctx.lineDashOffset = -time * 16;
        ctx.beginPath();
        ctx.moveTo(p0.x, sy0);
        ctx.quadraticCurveTo(p1.x, sy1, p2.x, sy2);
        ctx.strokeStyle = isLight ? 'rgba(217, 119, 6, 0.30)' : 'rgba(251, 191, 36, 0.35)';
        ctx.lineWidth = isLight ? 6.0 : 7.5;
        ctx.stroke();
        ctx.strokeStyle = isLight ? '#b45309' : '#fbbf24';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      } else if (isNextUnlockPath) {
        const nextPulse = Math.sin(time * 2.5) * 0.12 + 0.88;
        ctx.setLineDash([6, 9]);
        ctx.lineDashOffset = -time * 8;
        ctx.strokeStyle = isLight
          ? `rgba(180, 83, 9, ${(isEndpointHovered ? 0.72 : 0.48) * nextPulse})`
          : `rgba(251, 191, 36, ${(isEndpointHovered ? 0.65 : 0.40) * nextPulse})`;
        ctx.lineWidth = isEndpointHovered ? 2.2 : 1.8;
        ctx.beginPath();
        ctx.moveTo(p0.x, sy0);
        ctx.quadraticCurveTo(p1.x, sy1, p2.x, sy2);
        ctx.stroke();
      } else {
        ctx.setLineDash([4, 10]);
        ctx.strokeStyle = isLight
          ? `rgba(120, 53, 15, ${isEndpointHovered ? 0.52 : 0.28})`
          : `rgba(214, 199, 178, ${isEndpointHovered ? 0.45 : 0.22})`;
        ctx.lineWidth = isEndpointHovered ? 1.8 : 1.4;
        ctx.beginPath();
        ctx.moveTo(p0.x, sy0);
        ctx.quadraticCurveTo(p1.x, sy1, p2.x, sy2);
        ctx.stroke();
      }
      ctx.restore();

      // 3. Animated traveling forge-spark mote along unlocked campaign routes (pre-baked ember sprite)
      if (isUnlockedPath) {
        const sparkT = ((time * 0.38 + i * 0.27) % 1);
        const inv = 1 - sparkT;
        const sx = inv * inv * p0.x + 2 * inv * sparkT * p1.x + sparkT * sparkT * p2.x;
        const sy = inv * inv * sy0 + 2 * inv * sparkT * sy1 + sparkT * sparkT * sy2;
        const sparkSprite = MapMenu.getEmberSprite(isLight ? '#ea580c' : '#fef08a');
        ctx.drawImage(sparkSprite, sx - 10, sy - 10, 20, 20);
      }
    }

    ctx.restore();
  }

  private drawRealmBanner(ctx: CanvasRenderingContext2D, w: number, isLight: boolean) {
    const dpr = getEffectiveDpr();
    const realmSub = t('realm_svartalfheim');
    const worldTitle = t('world_svartalfheim');
    const key = `${w}|${dpr}|${isLight ? 1 : 0}|${this.returnBtnClearance}|${realmSub}|${worldTitle}`;

    if (!this.cachedBanner || this.cachedBanner.key !== key) {
      // Reserve safe horizontal clearance for #return-from-map-btn (left) and .top-action-buttons (right)
      const leftSafe = this.returnBtnClearance;
      const rightSafe = Math.max(leftSafe + 240, w - 144);
      const maxSafeW = rightSafe - leftSafe;
      const bannerW = Math.min(440, Math.max(240, Math.min(maxSafeW, w - 360)));
      const bannerH = 46;
      let bannerX = (w - bannerW) / 2;
      if (bannerX < leftSafe) bannerX = leftSafe;
      if (bannerX + bannerW > rightSafe) bannerX = Math.max(leftSafe, rightSafe - bannerW);
      const bannerY = 14;
      const pad = 22;

      const off = document.createElement('canvas');
      off.width = Math.max(1, Math.ceil((bannerW + pad * 2) * dpr));
      off.height = Math.max(1, Math.ceil((bannerH + pad * 2) * dpr));
      const bctx = off.getContext('2d')!;
      bctx.scale(dpr, dpr);

      const bx = pad;
      const by = pad;
      const centerX = bx + bannerW * 0.5;

      // Banner drop shadow & slate backing (baked once with full shadowBlur fidelity)
      bctx.shadowColor = isLight ? 'rgba(120, 53, 15, 0.22)' : 'rgba(0, 0, 0, 0.75)';
      bctx.shadowBlur = 14;
      bctx.shadowOffsetY = 3;
      bctx.fillStyle = isLight ? 'rgba(255, 251, 235, 0.96)' : 'rgba(18, 14, 11, 0.95)';
      bctx.beginPath();
      bctx.roundRect(bx, by, bannerW, bannerH, 10);
      bctx.fill();
      bctx.shadowBlur = 0;
      bctx.shadowOffsetY = 0;

      // Gold / Bronze filigree border
      bctx.strokeStyle = isLight ? '#b45309' : '#d4af37';
      bctx.lineWidth = 1.8;
      bctx.shadowColor = isLight ? 'rgba(180, 83, 9, 0.28)' : 'rgba(212, 175, 55, 0.55)';
      bctx.shadowBlur = 8;
      bctx.stroke();
      bctx.shadowBlur = 0;

      // Header Runic Text
      bctx.textAlign = 'center';
      bctx.fillStyle = isLight ? '#92400e' : '#f59e0b';
      bctx.font = '700 9.5px "Segoe UI Historic", "Segoe UI Symbol", sans-serif';
      bctx.fillText(
        `ᚱ ᚨ ᚷ ᚾ ᚨ ᚱ ᛟ ᚲ · ${realmSub} · ᛊ ᚹ ᚨ ᚱ ᛏ ᚨ ᛚ ᚠ`,
        centerX,
        by + 17,
        bannerW - 24
      );

      // Realm Title
      bctx.fillStyle = isLight ? '#1c1917' : '#fef08a';
      bctx.font = 'bold 15px "Cinzel", "Outfit", "Inter", serif';
      bctx.fillText(worldTitle, centerX, by + 36, bannerW - 24);

      this.cachedBanner = {
        canvas: off,
        key,
        x: bannerX - pad,
        y: bannerY - pad,
        w: bannerW + pad * 2,
        h: bannerH + pad * 2,
        pad
      };
    }

    const cb = this.cachedBanner;
    ctx.drawImage(cb.canvas, cb.x, cb.y, cb.w, cb.h);
  }

  private getPedestalSprite(loc: LocationNode, r: number, isLight: boolean, dpr: number) {
    const key = `${loc.id}|${loc.locked ? 1 : 0}|${r}|${isLight ? 1 : 0}|${dpr}`;
    const existing = this.cachedPedestalSprites.get(key);
    if (existing) return existing;

    const activeGemColor = isLight ? (loc.lightGemColor || loc.gemColor) : loc.gemColor;
    const w = Math.ceil(r * 3.2) + 16;
    const h = Math.ceil(r * 1.6) + 32;
    const ox = w * 0.5;
    const oy = h * 0.5 - 4;
    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.ceil(w * dpr));
    off.height = Math.max(1, Math.ceil(h * dpr));
    const pctx = off.getContext('2d')!;
    pctx.scale(dpr, dpr);

    // 1. Terrain Contact Shadow
    pctx.beginPath();
    pctx.ellipse(ox, oy + 14, r * 1.35, r * 0.44, 0, 0, Math.PI * 2);
    const shadowGrad = pctx.createRadialGradient(ox, oy + 14, 2, ox, oy + 14, r * 1.35);
    shadowGrad.addColorStop(0, isLight ? 'rgba(69, 26, 3, 0.48)' : 'rgba(0, 0, 0, 0.70)');
    shadowGrad.addColorStop(0.6, isLight ? 'rgba(69, 26, 3, 0.22)' : 'rgba(0, 0, 0, 0.40)');
    shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    pctx.fillStyle = shadowGrad;
    pctx.fill();

    // Subdued dormant boundary ring for locked locations
    if (loc.locked) {
      pctx.beginPath();
      pctx.ellipse(ox, oy + 12, r * 1.15, r * 0.42, 0, 0, Math.PI * 2);
      pctx.strokeStyle = isLight ? 'rgba(120, 53, 15, 0.35)' : 'rgba(120, 113, 108, 0.30)';
      pctx.lineWidth = 1.2;
      pctx.stroke();
    }

    // 3. Tiered Carved Dwarven Stone Plinth
    const plinthW = r * 1.15;
    const plinthH = r * 0.42;
    const plinthDepth = 9;

    pctx.beginPath();
    pctx.ellipse(ox, oy + 12, plinthW, plinthH, 0, 0, Math.PI);
    pctx.lineTo(ox - plinthW, oy + 12 - plinthDepth);
    pctx.ellipse(ox, oy + 12 - plinthDepth, plinthW, plinthH, 0, Math.PI, 0, true);
    pctx.closePath();
    const rimGrad = pctx.createLinearGradient(ox, oy, ox, oy + 16);
    rimGrad.addColorStop(0, isLight ? '#785f4e' : '#231812');
    rimGrad.addColorStop(1, isLight ? '#45352b' : '#120d09');
    pctx.fillStyle = rimGrad;
    pctx.fill();
    pctx.strokeStyle = '#b45309';
    pctx.lineWidth = 1;
    pctx.stroke();

    pctx.beginPath();
    pctx.ellipse(ox, oy + 12 - plinthDepth, plinthW, plinthH, 0, 0, Math.PI * 2);
    const topGrad = pctx.createRadialGradient(ox, oy + 12 - plinthDepth, 2, ox, oy + 12 - plinthDepth, plinthW);
    topGrad.addColorStop(0, isLight ? '#e7dac6' : '#3a2b22');
    topGrad.addColorStop(1, isLight ? '#a88c72' : '#1e140e');
    pctx.fillStyle = topGrad;
    pctx.fill();
    pctx.strokeStyle = isLight ? '#b45309' : '#d4af37';
    pctx.lineWidth = 1.4;
    pctx.stroke();

    pctx.beginPath();
    pctx.ellipse(ox, oy + 12 - plinthDepth, plinthW * 0.65, plinthH * 0.65, 0, 0, Math.PI * 2);
    pctx.strokeStyle = activeGemColor;
    pctx.lineWidth = 1.3;
    pctx.stroke();

    const entry = { canvas: off, w, h, ox, oy };
    this.cachedPedestalSprites.set(key, entry);
    return entry;
  }

  // ── GROUNDED ISOMETRIC STONE PEDESTAL ON TERRAIN ──
  private drawGroundedPedestal(
    ctx: CanvasRenderingContext2D,
    lx: number,
    ly: number,
    r: number,
    loc: LocationNode,
    time: number,
    isLight: boolean
  ) {
    const activeGemColor = isLight ? (loc.lightGemColor || loc.gemColor) : loc.gemColor;
    const ped = this.getPedestalSprite(loc, r, isLight, getEffectiveDpr());
    ctx.drawImage(ped.canvas, lx - ped.ox, ly - ped.oy, ped.w, ped.h);

    // Tactical Action-Inviting Ground Radar Pulse (unlocked only)
    if (!loc.locked) {
      const pingPhase = ((time * 0.7 + loc.px * 6) % 1);
      const pingR = (r * 1.1) + pingPhase * (r * 0.9);
      const pingAlpha = (1 - pingPhase) * (0.40 + loc.hover * 0.45);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(lx, ly + 12, pingR * 1.3, pingR * 0.46, 0, 0, Math.PI * 2);
      ctx.strokeStyle = activeGemColor;
      ctx.globalAlpha = pingAlpha;
      ctx.lineWidth = isLight ? 2.1 : 1.8;
      ctx.stroke();
      ctx.restore();
    }
  }

  private getCrestBaseSprite(loc: LocationNode, r: number, isLight: boolean, isFrontier: boolean, dpr: number) {
    const key = `${loc.id}|${loc.locked ? 1 : 0}|${isFrontier ? 1 : 0}|${r}|${isLight ? 1 : 0}|${dpr}`;
    const existing = this.cachedCrestBaseSprites.get(key);
    if (existing) return existing;

    const activeGemColor = isLight ? (loc.lightGemColor || loc.gemColor) : loc.gemColor;
    const pad = 20;
    const size = Math.ceil((r + pad) * 2);
    const half = size * 0.5;
    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.ceil(size * dpr));
    off.height = Math.max(1, Math.ceil(size * dpr));
    const sctx = off.getContext('2d')!;
    sctx.scale(dpr, dpr);

    // 2. Outer Heavy Dwarven Brass Medallion Frame (with baked glow — zero per-frame shadowBlur)
    sctx.beginPath();
    sctx.arc(half, half, r + 4, 0, Math.PI * 2);
    sctx.fillStyle = isLight ? '#e7d8bb' : '#1f1610';
    sctx.fill();
    sctx.strokeStyle = isLight ? '#b45309' : '#d4af37';
    sctx.lineWidth = 2.4;
    sctx.shadowColor = activeGemColor;
    sctx.shadowBlur = isFrontier && !loc.locked ? 10 : 6;
    sctx.stroke();
    sctx.shadowBlur = 0;

    // Decorative Dwarven Rivets / Corner Clamps at 8 points
    sctx.fillStyle = isLight ? '#b45309' : '#f59e0b';
    for (let rv = 0; rv < 8; rv++) {
      const rva = (rv * Math.PI * 2) / 8;
      const rvx = half + Math.cos(rva) * (r + 4);
      const rvy = half + Math.sin(rva) * (r + 4);
      sctx.beginPath();
      sctx.arc(rvx, rvy, 1.8, 0, Math.PI * 2);
      sctx.fill();
    }

    // 3. Inner Medallion Backing Disc with Element Gradient
    sctx.beginPath();
    sctx.arc(half, half, r, 0, Math.PI * 2);
    const coreGrad = sctx.createRadialGradient(half, half - r * 0.3, 2, half, half, r);
    if (loc.type === 'capital') {
      coreGrad.addColorStop(0, isLight ? '#fef08a' : '#78350f');
      coreGrad.addColorStop(1, isLight ? '#ca8a04' : '#2e1065');
    } else if (loc.type === 'waterfall') {
      coreGrad.addColorStop(0, isLight ? '#e0f2fe' : '#0369a1');
      coreGrad.addColorStop(1, isLight ? '#38bdf8' : '#0c4a6e');
    } else if (loc.id === 'sindris-forge') {
      coreGrad.addColorStop(0, isLight ? '#fed7aa' : '#9a3412');
      coreGrad.addColorStop(1, isLight ? '#ea580c' : '#18181b');
    } else if (loc.id === 'ivaldis-workshop') {
      coreGrad.addColorStop(0, isLight ? '#f3e8ff' : '#6b21a8');
      coreGrad.addColorStop(1, isLight ? '#c084fc' : '#1e1b4b');
    } else {
      coreGrad.addColorStop(0, isLight ? '#fef3c7' : '#92400e');
      coreGrad.addColorStop(1, isLight ? '#b45309' : '#1c1917');
    }
    sctx.fillStyle = coreGrad;
    sctx.fill();

    // Bake static interior geometry of EVERY crest once inside the disc clip (eliminates all per-frame ctx.clip() & gradients!)
    const hasStaticInterior = loc.id === 'nidavellir' || loc.id === 'jarnsmida-quarry';
    sctx.save();
    sctx.beginPath();
    sctx.arc(half, half, r - 0.5, 0, Math.PI * 2);
    sctx.clip();
    if (loc.locked) sctx.globalAlpha = 0.82;
    switch (loc.id) {
      case 'nidavellir':
        this.drawNidavellirCrest(sctx, half, half, r, 0, 0, isLight);
        break;
      case 'jarnsmida-quarry':
        this.drawJarnsmidaQuarryCrest(sctx, half, half, r, 0, 0, isLight);
        break;
      case 'sindris-forge':
        this.drawSindriForgeCrestStatic(sctx, half, half, r, isLight);
        break;
      case 'andvaris-falls':
        this.drawAndvariFallsCrestStatic(sctx, half, half, r, isLight);
        break;
      case 'althjofs-wheel':
        this.drawAlthjofsWheelCrestStatic(sctx, half, half, r, isLight);
        break;
      case 'dvalins-depths':
        this.drawDvalinsDepthsCrestStatic(sctx, half, half, r, isLight);
        break;
      case 'ivaldis-workshop':
        this.drawIvaldiWorkshopCrestStatic(sctx, half, half, r, isLight);
        break;
      default:
        this.drawNidavellirCrest(sctx, half, half, r, 0, 0, isLight);
        break;
    }
    sctx.restore();

    const entry = { canvas: off, size, hasStaticInterior };
    this.cachedCrestBaseSprites.set(key, entry);
    return entry;
  }

  private getLockedOverlaySprite(r: number, isLight: boolean, dpr: number) {
    const key = `${r}|${isLight ? 1 : 0}|${dpr}`;
    const existing = this.cachedLockOverlaySprites.get(key);
    if (existing) return existing;

    const size = Math.ceil((r + 12) * 2);
    const half = size * 0.5;
    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.ceil(size * dpr));
    off.height = Math.max(1, Math.ceil(size * dpr));
    const lctx = off.getContext('2d')!;
    lctx.scale(dpr, dpr);

    // 1. Slender, semi-translucent forged mithril/gold chains baked once
    lctx.save();
    lctx.globalAlpha = isLight ? 0.72 : 0.55;
    lctx.strokeStyle = isLight ? 'rgba(69, 26, 3, 0.55)' : 'rgba(20, 16, 12, 0.4)';
    lctx.lineWidth = 2.6;
    lctx.beginPath();
    lctx.moveTo(half - r * 0.72, half - r * 0.55);
    lctx.lineTo(half + r * 0.72, half + r * 0.55);
    lctx.moveTo(half + r * 0.72, half - r * 0.55);
    lctx.lineTo(half - r * 0.72, half + r * 0.55);
    lctx.stroke();

    lctx.strokeStyle = isLight ? '#d97706' : '#fef08a';
    lctx.lineWidth = 1.6;
    lctx.setLineDash([4, 4]);
    lctx.beginPath();
    lctx.moveTo(half - r * 0.72, half - r * 0.55);
    lctx.lineTo(half + r * 0.72, half + r * 0.55);
    lctx.moveTo(half + r * 0.72, half - r * 0.55);
    lctx.lineTo(half - r * 0.72, half + r * 0.55);
    lctx.stroke();
    lctx.restore();

    // 2. Padlock sprite baked together with chains
    const padlockSprite = MapMenu.getPadlockSprite(isLight, dpr);
    lctx.drawImage(padlockSprite, half - 26, half - 22, 52, 52);

    const entry = { canvas: off, size };
    this.cachedLockOverlaySprites.set(key, entry);
    return entry;
  }

  private getWaypointBadgeSprite(text: string, locked: boolean, isLight: boolean, dpr: number) {
    const key = `${text}|${locked ? 1 : 0}|${isLight ? 1 : 0}|${dpr}`;
    const existing = this.cachedBadgeSprites.get(key);
    if (existing) return existing;

    this.ctx.save();
    this.ctx.font = 'bold 8.5px sans-serif';
    const badgeW = Math.max(48, Math.ceil(this.ctx.measureText(text).width + 12));
    this.ctx.restore();

    const badgeH = 16;
    const pad = 10;
    const w = badgeW + pad * 2;
    const h = badgeH + pad * 2;
    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.ceil(w * dpr));
    off.height = Math.max(1, Math.ceil(h * dpr));
    const bctx = off.getContext('2d')!;
    bctx.scale(dpr, dpr);
    bctx.translate(w * 0.5, h * 0.5);

    if (locked) {
      bctx.fillStyle = isLight ? 'rgba(255, 251, 235, 0.96)' : 'rgba(24, 18, 14, 0.94)';
      bctx.beginPath();
      bctx.roundRect(-badgeW * 0.5, -8, badgeW, 16, 4);
      bctx.fill();
      bctx.strokeStyle = isLight ? '#b45309' : '#d4af37';
      bctx.lineWidth = 1.2;
      bctx.shadowColor = isLight ? 'rgba(180, 83, 9, 0.25)' : 'rgba(212, 175, 55, 0.4)';
      bctx.shadowBlur = 6;
      bctx.stroke();
      bctx.shadowBlur = 0;

      bctx.font = 'bold 8.5px sans-serif';
      bctx.textAlign = 'center';
      bctx.textBaseline = 'middle';
      bctx.fillStyle = isLight ? '#78350f' : '#fef08a';
      bctx.fillText(text, 0, 0);
    } else {
      bctx.fillStyle = isLight ? 'rgba(236, 253, 245, 0.96)' : 'rgba(14, 30, 24, 0.94)';
      bctx.beginPath();
      bctx.roundRect(-badgeW * 0.5, -8, badgeW, 16, 4);
      bctx.fill();
      bctx.strokeStyle = isLight ? '#0f766e' : '#2dd4bf';
      bctx.lineWidth = 1.2;
      bctx.stroke();

      bctx.font = 'bold 8.5px sans-serif';
      bctx.textAlign = 'center';
      bctx.textBaseline = 'middle';
      bctx.fillStyle = isLight ? '#115e59' : '#99f6e4';
      bctx.fillText(text, 0, 0);
    }

    const entry = { canvas: off, w, h };
    this.cachedBadgeSprites.set(key, entry);
    return entry;
  }

  // ── ELEVATED 3D CREST STANDARD WITH BESPOKE VECTOR ARTWORK ──
  private drawElevatedCrest(
    ctx: CanvasRenderingContext2D,
    lx: number,
    ly: number,
    r: number,
    loc: LocationNode,
    time: number,
    isLight: boolean,
    isFrontier: boolean = false
  ) {
    ctx.save();
    const dpr = getEffectiveDpr();
    const activeGemColor = isLight ? (loc.lightGemColor || loc.gemColor) : loc.gemColor;

    // Vertical tactile floating lift on hover and idle
    const floatY = -loc.hover * 10 + Math.sin(time * 2.2 + loc.px * 10) * 2.5;
    const cy = ly + floatY;

    // Intermediate contact shadow between floating crest and plinth
    ctx.beginPath();
    ctx.ellipse(lx, ly + 3 + loc.hover * 2, (r - 2) * 1.05, (r - 2) * 0.35, 0, 0, Math.PI * 2);
    ctx.fillStyle = isLight ? 'rgba(69, 26, 3, 0.32)' : 'rgba(0, 0, 0, 0.42)';
    ctx.fill();

    // 1. Rotating Elder Futhark Reticle on Hover + Soft Outer Hover Halo (zero shadowBlur)
    if (loc.hover > 0.05) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(lx, cy, r + 4, 0, Math.PI * 2);
      ctx.strokeStyle = activeGemColor;
      ctx.globalAlpha = loc.hover * 0.32;
      ctx.lineWidth = 10 + loc.hover * 6;
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(lx, cy);
      ctx.rotate(time * 0.65);
      const reticleR = r + 15 + loc.hover * 4;
      ctx.beginPath();
      ctx.arc(0, 0, reticleR, 0, Math.PI * 2);
      ctx.strokeStyle = loc.locked ? (isLight ? '#dc2626' : '#ef4444') : activeGemColor;
      ctx.globalAlpha = loc.hover * 0.9;
      ctx.setLineDash([7, 10]);
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // Outer runic markers: LOKA for locked, Elder Futhark for active
      const runeSymbols = loc.locked ? ['ᛚ','ᛟ','ᚲ','ᚨ','ᛚ','ᛟ','ᚲ','ᚨ'] : ['ᚠ','ᚢ','ᚦ','ᚨ','ᚱ','ᚲ','ᚷ','ᚹ'];
      ctx.font = 'bold 9.5px "Segoe UI Historic", "Segoe UI Symbol", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.setLineDash([]);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = isLight ? 'rgba(255, 251, 235, 0.9)' : 'rgba(10, 6, 4, 0.85)';
      ctx.fillStyle = loc.locked ? (isLight ? '#b91c1c' : '#f87171') : activeGemColor;
      for (let ri = 0; ri < runeSymbols.length; ri++) {
        const ra = (ri * Math.PI * 2) / runeSymbols.length;
        const rx = Math.cos(ra) * (reticleR + 7);
        const ry = Math.sin(ra) * (reticleR + 7);
        ctx.strokeText(runeSymbols[ri], rx, ry);
        ctx.fillText(runeSymbols[ri], rx, ry);
      }
      ctx.restore();
    }

    // 2 & 3. Cached Outer Heavy Dwarven Brass Medallion Frame + Core Gradient (+ static interior)
    const crestBase = this.getCrestBaseSprite(loc, r, isLight, isFrontier, dpr);
    ctx.drawImage(crestBase.canvas, lx - crestBase.size * 0.5, cy - crestBase.size * 0.5, crestBase.size, crestBase.size);

    if (!crestBase.hasStaticInterior) {
      // Dynamic accents stay strictly inside crest radius r — zero per-frame ctx.clip() needed!
      if (loc.locked) {
        ctx.globalAlpha = 0.82;
      }

      switch (loc.id) {
        case 'sindris-forge':
          this.drawSindriForgeCrest(ctx, lx, cy, r, time, loc.hover, isLight);
          break;
        case 'andvaris-falls':
          this.drawAndvariFallsCrest(ctx, lx, cy, r, time, loc.hover, isLight);
          break;
        case 'althjofs-wheel':
          this.drawAlthjofsWheelCrest(ctx, lx, cy, r, time, loc.hover, isLight);
          break;
        case 'dvalins-depths':
          this.drawDvalinsDepthsCrest(ctx, lx, cy, r, time, loc.hover, isLight);
          break;
        case 'ivaldis-workshop':
          this.drawIvaldiWorkshopCrest(ctx, lx, cy, r, time, loc.hover, isLight);
          break;
        default:
          break;
      }

      if (loc.locked) {
        ctx.globalAlpha = 1.0;
      }
    }

    // If locked, draw cached crossed chains + padlock sprite and pulsing keyhole
    if (loc.locked) {
      this.drawDwarvenLock(ctx, lx, cy, r, time, isLight, dpr);
    }

    // Inner gold hairline bezel ring
    ctx.beginPath();
    ctx.arc(lx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = isLight ? '#92400e' : '#d4af37';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 4. Waypoint Beacon: Frontier diamond, Secured badge, or Padlock badge (cached sprites)
    if (loc.locked) {
      const lockY = cy - r - 13;
      const badge = this.getWaypointBadgeSprite(`🔒 ${t('level_abbr')} ${loc.level}`, true, isLight, dpr);
      ctx.drawImage(badge.canvas, lx - badge.w * 0.5, lockY - badge.h * 0.5, badge.w, badge.h);
    } else if (isFrontier) {
      // Active Campaign Frontier Beacon: Pulsing Golden Battle Diamond
      const beaconY = cy - r - 14;
      const beaconPulse = Math.sin(time * 3.5 + loc.px * 8) * 0.25 + 0.75;
      ctx.save();
      ctx.translate(lx, beaconY);
      ctx.scale(1 + loc.hover * 0.25, 1 + loc.hover * 0.25);

      // Glow halo
      ctx.beginPath();
      ctx.arc(0, 0, 9 * beaconPulse, 0, Math.PI * 2);
      ctx.fillStyle = isLight
        ? `rgba(217, 119, 6, ${0.38 * beaconPulse + loc.hover * 0.28})`
        : `rgba(245, 158, 11, ${0.45 * beaconPulse + loc.hover * 0.3})`;
      ctx.fill();

      // Golden Diamond
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(6, 0);
      ctx.lineTo(0, 7);
      ctx.lineTo(-6, 0);
      ctx.closePath();
      ctx.fillStyle = loc.hover > 0.1 ? '#fef08a' : (isLight ? '#f59e0b' : '#fbbf24');
      ctx.fill();
      ctx.strokeStyle = isLight ? '#78350f' : '#ffd700';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Crisp downward battle chevron
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.7;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-2.6, -1.6);
      ctx.lineTo(0, 1.8);
      ctx.lineTo(2.6, -1.6);
      ctx.stroke();

      ctx.restore();
    } else {
      // Previously Conquered / Replayable Stronghold Badge
      const badgeY = cy - r - 13;
      const badge = this.getWaypointBadgeSprite(`✦ ${t('level_abbr')} ${loc.level}`, false, isLight, dpr);
      ctx.drawImage(badge.canvas, lx - badge.w * 0.5, badgeY - badge.h * 0.5, badge.w, badge.h);
    }

    ctx.restore();
  }

  // ── FORGED DWARVEN LOCK & HEAVY CHAINS (LOCKED MONUMENT OVERLAY) ──
  private drawDwarvenLock(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, time: number, isLight: boolean = false, dpr: number = getEffectiveDpr()) {
    const lockSprite = this.getLockedOverlaySprite(r, isLight, dpr);
    ctx.drawImage(lockSprite.canvas, cx - lockSprite.size * 0.5, cy - lockSprite.size * 0.5, lockSprite.size, lockSprite.size);

    // Glowing Crimson/Amber Rune Keyhole (Ward of sealing)
    const keyholePulse = Math.sin(time * 3.5) * 0.25 + 0.75;
    const khY = cy + 2 + 15 * 0.42;
    ctx.fillStyle = `rgba(239, 68, 68, ${0.32 * keyholePulse})`;
    ctx.beginPath();
    ctx.arc(cx, khY + 1.0, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(220, 38, 38, ${keyholePulse})`;
    ctx.beginPath();
    ctx.arc(cx, khY, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 0.9, khY, 1.8, 3.2);
  }

  // ── 1. NIDAVELLIR: ROYAL DWARVEN CITADEL, KING'S HORNED CROWN & CROSSED WARAXES ──
  private drawNidavellirCrest(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, _time: number, _hover: number, _isLight: boolean) {
    ctx.save();
    // Crossed Golden War-Axes behind the citadel
    ctx.save();
    ctx.translate(cx, cy);
    const axeAngle = 0.65;
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.rotate(dir * axeAngle);
      // Ash handle
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-1.5, -r * 0.75, 3, r * 1.5);
      // Gold end caps
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(-2, r * 0.65, 4, 3);
      // Double-crescent Axe Head
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.45);
      ctx.bezierCurveTo(dir * 12, -r * 0.65, dir * 18, -r * 0.55, dir * 16, -r * 0.25);
      ctx.bezierCurveTo(dir * 10, -r * 0.35, dir * 4, -r * 0.35, 0, -r * 0.35);
      ctx.fillStyle = '#ffd700';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#fef08a';
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Chiseled Stone Fortress Citadel Keep
    const kw = r * 0.7;
    const kh = r * 0.8;
    const kx = cx - kw * 0.5;
    const ky = cy - kh * 0.35;

    // Fortress center wall
    const stoneGrad = ctx.createLinearGradient(kx, ky, kx + kw, ky + kh);
    stoneGrad.addColorStop(0, '#52525b');
    stoneGrad.addColorStop(0.5, '#3f3f46');
    stoneGrad.addColorStop(1, '#27272a');
    ctx.fillStyle = stoneGrad;
    ctx.beginPath();
    ctx.rect(kx, ky, kw, kh);
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#d4af37';
    ctx.stroke();

    // Crenellations (battlements) atop center keep
    ctx.fillStyle = '#71717a';
    for (let c = 0; c < 4; c++) {
      ctx.fillRect(kx + (c * kw) / 4 + 1, ky - 5, kw / 4 - 2, 6);
    }

    // Flanking Bastion Watchtowers
    const tw = kw * 0.35;
    const th = kh * 0.9;
    for (const bx of [kx - tw * 0.6, kx + kw - tw * 0.4]) {
      ctx.fillStyle = '#3f3f46';
      ctx.fillRect(bx, ky - 3, tw, th);
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, ky - 3, tw, th);
      // Bastion conical roof
      ctx.beginPath();
      ctx.moveTo(bx - 1, ky - 3);
      ctx.lineTo(bx + tw * 0.5, ky - 10);
      ctx.lineTo(bx + tw + 1, ky - 3);
      ctx.closePath();
      ctx.fillStyle = '#d97706';
      ctx.fill();
      ctx.stroke();
    }

    // Glowing Arched Gateway & Portcullis
    const gw = kw * 0.4;
    const gh = kh * 0.5;
    const gx = cx - gw * 0.5;
    const gy = cy + kh * 0.65 - gh;
    ctx.beginPath();
    ctx.arc(cx, gy + gh * 0.4, gw * 0.5, Math.PI, 0);
    ctx.lineTo(gx + gw, gy + gh);
    ctx.lineTo(gx, gy + gh);
    ctx.closePath();
    const gateGlow = ctx.createRadialGradient(cx, gy + gh * 0.6, 2, cx, gy + gh * 0.6, gw);
    gateGlow.addColorStop(0, '#fef08a');
    gateGlow.addColorStop(0.7, '#f59e0b');
    gateGlow.addColorStop(1, '#78350f');
    ctx.fillStyle = gateGlow;
    ctx.fill();
    // Iron portcullis bars
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 1.2;
    for (let bar = 1; bar < 4; bar++) {
      ctx.beginPath();
      ctx.moveTo(gx + (bar * gw) / 4, gy + gh * 0.2);
      ctx.lineTo(gx + (bar * gw) / 4, gy + gh);
      ctx.stroke();
    }

    // High King's Crown atop Central Keep
    const crownY = ky - 11;
    ctx.beginPath();
    ctx.moveTo(cx - 10, crownY);
    ctx.lineTo(cx - 12, crownY - 7);
    ctx.lineTo(cx - 5, crownY - 3);
    ctx.lineTo(cx, crownY - 9);
    ctx.lineTo(cx + 5, crownY - 3);
    ctx.lineTo(cx + 12, crownY - 7);
    ctx.lineTo(cx + 10, crownY);
    ctx.closePath();
    ctx.fillStyle = '#ffd700';
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Ruby center cabochon
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(cx, crownY - 2, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // ── 2. SINDRI'S FORGE: ROARING DRAGONFIRE, MASTERWORK ANVIL, STRIKING HAMMER & SPARKS ──
  private drawSindriForgeCrestStatic(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, _isLight: boolean) {
    ctx.save();
    // 1. Roaring background forge fire flames (baked once)
    const flameGrad = ctx.createLinearGradient(cx, cy + r * 0.4, cx, cy - r * 0.8);
    flameGrad.addColorStop(0, 'rgba(239, 68, 68, 0.85)');
    flameGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.7)');
    flameGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = flameGrad;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.6, cy + r * 0.3);
    ctx.quadraticCurveTo(cx - r * 0.4, cy - r * 0.5, cx - r * 0.2, cy - r * 0.7);
    ctx.quadraticCurveTo(cx, cy - r * 0.4, cx + r * 0.1, cy - r * 0.75);
    ctx.quadraticCurveTo(cx + r * 0.3, cy - r * 0.45, cx + r * 0.6, cy + r * 0.3);
    ctx.closePath();
    ctx.fill();

    // 2. Oak anvil stump block
    const stumpW = r * 0.75;
    const stumpH = r * 0.3;
    const stumpX = cx - stumpW * 0.5;
    const stumpY = cy + r * 0.35;
    ctx.fillStyle = '#451a03';
    ctx.fillRect(stumpX, stumpY, stumpW, stumpH);
    ctx.fillStyle = '#27272a';
    ctx.fillRect(stumpX - 1, stumpY + stumpH * 0.3, stumpW + 2, 4);

    // 3. Heavy Dwarven Blacksmith Anvil
    const anvilW = r * 0.9;
    const anvilH = r * 0.45;
    const ax = cx - anvilW * 0.5;
    const ay = stumpY - anvilH;

    ctx.beginPath();
    ctx.moveTo(ax - 2, ay + 3);
    ctx.quadraticCurveTo(ax + anvilW * 0.25, ay + 2, ax + anvilW * 0.28, ay);
    ctx.lineTo(ax + anvilW * 0.85, ay);
    ctx.lineTo(ax + anvilW * 0.88, ay + 7);
    ctx.quadraticCurveTo(ax + anvilW * 0.65, ay + anvilH * 0.55, ax + anvilW * 0.8, ay + anvilH);
    ctx.lineTo(ax + anvilW * 0.2, ay + anvilH);
    ctx.quadraticCurveTo(ax + anvilW * 0.35, ay + anvilH * 0.55, ax - 2, ay + 3);
    ctx.closePath();

    const anvilGrad = ctx.createLinearGradient(ax, ay, ax + anvilW, ay + anvilH);
    anvilGrad.addColorStop(0, '#52525b');
    anvilGrad.addColorStop(0.5, '#27272a');
    anvilGrad.addColorStop(1, '#18181b');
    ctx.fillStyle = anvilGrad;
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#ff5722';
    ctx.fillRect(ax + anvilW * 0.35, ay, anvilW * 0.45, 2.5);
    ctx.restore();
  }

  private drawSindriForgeCrest(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, time: number, hover: number, _isLight: boolean) {
    const ay = cy + r * 0.35 - r * 0.45;
    // Striking Warhammer of Sindri (fits inside crest disc — zero clip/gradients!)
    const strikePhase = Math.sin(time * 4);
    const hammerAngle = -0.45 + (hover > 0.05 ? strikePhase * 0.25 : strikePhase * 0.12);
    ctx.save();
    ctx.translate(cx + 4, ay);
    ctx.rotate(hammerAngle);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-2, -r * 0.72, 4, r * 0.72);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-2.5, -r * 0.62, 5, r * 0.34);
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(-10, -r * 0.82, 20, 11);
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 1;
    ctx.strokeRect(-10, -r * 0.82, 20, 11);
    ctx.restore();

    // Radiating Spark Bursts from Strike Point (batched into 1 stroke call!)
    const sparkOriginX = cx + 8;
    const sparkOriginY = ay + 1;
    const numSparks = 6;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let s = 0; s < numSparks; s++) {
      const sparkAngle = -Math.PI * 0.15 - (s / numSparks) * Math.PI * 0.85 + Math.sin(time * 12 + s) * 0.2;
      const sparkDist = 6 + (Math.sin(time * 8 + s * 2) * 0.5 + 0.5) * 14;
      ctx.moveTo(sparkOriginX, sparkOriginY);
      ctx.lineTo(sparkOriginX + Math.cos(sparkAngle) * sparkDist, sparkOriginY + Math.sin(sparkAngle) * sparkDist);
    }
    ctx.stroke();
  }

  // ── 3. ANDVARI'S FALLS: CURSED GOLDEN RING (ANDVARANAUT) & MYSTICAL WATERFALL ──
  private drawAndvariFallsCrestStatic(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, isLight: boolean) {
    ctx.save();
    // 1. Cascading subterranean waterfall streams (baked once)
    for (let stream = -2; stream <= 2; stream++) {
      const sx = cx + stream * 8;
      ctx.strokeStyle = isLight
        ? (stream % 2 === 0 ? 'rgba(2, 132, 199, 0.72)' : 'rgba(3, 105, 161, 0.55)')
        : (stream % 2 === 0 ? 'rgba(224, 242, 254, 0.7)' : 'rgba(125, 211, 252, 0.6)');
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(sx, cy - r * 0.75);
      ctx.bezierCurveTo(sx + (stream % 2 === 0 ? 2 : -2), cy, sx - 2, cy + r * 0.4, sx, cy + r * 0.7);
      ctx.stroke();
    }

    // 2. Foaming splash pool ripples at base (baked once)
    ctx.strokeStyle = isLight ? 'rgba(3, 105, 161, 0.72)' : 'rgba(224, 242, 254, 0.8)';
    ctx.lineWidth = 1.2;
    for (let rip = 1; rip <= 3; rip++) {
      const ripR = (r * 0.3) + rip * 5;
      ctx.beginPath();
      ctx.ellipse(cx, cy + r * 0.55, ripR, ripR * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawAndvariFallsCrest(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, time: number, _hover: number, _isLight: boolean) {
    // 3. The Cursed Gold Ring (Andvaranaut — strictly inside disc, zero clip/gradients!)
    const ringR = r * 0.42;
    ctx.save();
    ctx.translate(cx, cy - 2);
    ctx.rotate(time * 0.6);

    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, Math.PI * 2);
    ctx.lineWidth = 8.5;
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.32)';
    ctx.stroke();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = '#ffd700';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, ringR - 2.5, 0, Math.PI * 2);
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#b45309';
    ctx.stroke();

    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(ringR, 0, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(ringR - 1, -1, 1.5, 1.5);
    ctx.restore();

    // 4. Central Cursed Aquamarine Jewel held in ring center (soft layered circle, zero gradient!)
    const gemPulse = Math.sin(time * 3) * 0.15 + 0.85;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.38)';
    ctx.beginPath();
    ctx.arc(cx, cy - 2, 9 * gemPulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx + 5, cy - 2);
    ctx.lineTo(cx, cy + 4);
    ctx.lineTo(cx - 5, cy - 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  // ── 4. ALTHJOF'S WHEEL: ROTATING WATERWHEEL, TIMBER FLUME & DREDGED GOLD ──
  private drawAlthjofsWheelCrestStatic(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, _isLight: boolean) {
    ctx.save();
    const riverGrad = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
    riverGrad.addColorStop(0, '#0f766e');
    riverGrad.addColorStop(0.5, '#14b8a6');
    riverGrad.addColorStop(1, '#0d9488');
    ctx.fillStyle = riverGrad;
    ctx.fillRect(cx - r * 0.7, cy + r * 0.25, r * 1.4, r * 0.45);

    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.75, cy + r * 0.35);
    ctx.lineTo(cx + r * 0.75, cy + r * 0.22);
    ctx.lineTo(cx + r * 0.75, cy + r * 0.48);
    ctx.lineTo(cx - r * 0.75, cy + r * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const goldPositions = [[-12, 14], [0, 10], [14, 7]];
    for (const [gx, gy] of goldPositions) {
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.arc(cx + gx, cy + gy, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawAlthjofsWheelCrest(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, time: number, _hover: number, _isLight: boolean) {
    // Rotating 8-Spoke Dwarven Timber & Brass Waterwheel (strictly inside disc, batched spokes!)
    const wheelR = r * 0.52;
    const wheelY = cy - 3;
    ctx.save();
    ctx.translate(cx, wheelY);
    ctx.rotate(time * 1.4);

    ctx.beginPath();
    ctx.arc(0, 0, wheelR, 0, Math.PI * 2);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#92400e';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, wheelR - 3, 0, Math.PI * 2);
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#d97706';
    ctx.stroke();

    // 4 full diameter spokes (= 8 radial spokes) in 1 stroke call
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let sp = 0; sp < 4; sp++) {
      const a = (sp * Math.PI) / 4;
      const dx = Math.cos(a) * wheelR;
      const dy = Math.sin(a) * wheelR;
      ctx.moveTo(-dx, -dy);
      ctx.lineTo(dx, dy);
    }
    ctx.stroke();

    // 8 rim paddle scoops
    ctx.fillStyle = '#b45309';
    for (let sp = 0; sp < 8; sp++) {
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-3.5, wheelR - 2, 7, 5);
    }

    ctx.fillStyle = '#d4af37';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // Water spray dots (batched into 1 fill call!)
    ctx.fillStyle = 'rgba(204, 251, 241, 0.75)';
    ctx.beginPath();
    for (let sp = 0; sp < 4; sp++) {
      const spx = cx - 14 + sp * 8 + Math.sin(time * 6 + sp) * 2;
      const spy = cy + 4 + Math.cos(time * 5 + sp) * 2;
      ctx.moveTo(spx + 1.8, spy);
      ctx.arc(spx, spy, 1.8, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  // ── 5. DVALIN'S DEPTHS: PRIMORDIAL MINE HOIST, PULLEY CABLE & GLOWING GEODES ──
  private drawDvalinsDepthsCrestStatic(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, _isLight: boolean) {
    ctx.save();
    const shaftR = r * 0.38;
    const shaftY = cy + r * 0.32;
    ctx.beginPath();
    ctx.ellipse(cx, shaftY, shaftR * 1.2, shaftR * 0.5, 0, 0, Math.PI * 2);
    const abyssGrad = ctx.createRadialGradient(cx, shaftY, 2, cx, shaftY, shaftR * 1.2);
    abyssGrad.addColorStop(0, '#000000');
    abyssGrad.addColorStop(0.7, '#1c1917');
    abyssGrad.addColorStop(1, '#451a03');
    ctx.fillStyle = abyssGrad;
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const topY = cy - r * 0.7;
    const baseW = r * 0.75;
    const leftX = cx - baseW * 0.5;
    const rightX = cx + baseW * 0.5;
    const baseY = shaftY;

    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(leftX, baseY);
    ctx.lineTo(cx, topY);
    ctx.lineTo(rightX, baseY);
    ctx.stroke();

    ctx.strokeStyle = '#71717a';
    ctx.lineWidth = 1.2;
    const midY = (topY + baseY) * 0.5;
    ctx.beginPath();
    ctx.moveTo(leftX + 4, midY);
    ctx.lineTo(rightX - 4, midY);
    ctx.moveTo(leftX + 2, baseY);
    ctx.lineTo(cx, midY);
    ctx.lineTo(rightX - 2, baseY);
    ctx.stroke();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - 3, topY + 11);
    ctx.lineTo(cx - 3, shaftY);
    ctx.stroke();

    const geodeClusters = [
      { x: cx - shaftR * 1.1, y: shaftY - 4, scale: 0.9 },
      { x: cx + shaftR * 0.9, y: shaftY - 5, scale: 1.1 }
    ];
    for (const gc of geodeClusters) {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.35)';
      ctx.beginPath();
      ctx.arc(gc.x, gc.y, 10 * gc.scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(gc.x - 3 * gc.scale, gc.y + 4);
      ctx.lineTo(gc.x, gc.y - 8 * gc.scale);
      ctx.lineTo(gc.x + 3 * gc.scale, gc.y + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(gc.x + 2, gc.y + 3);
      ctx.lineTo(gc.x + 6 * gc.scale, gc.y - 5 * gc.scale);
      ctx.lineTo(gc.x + 7 * gc.scale, gc.y + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawDvalinsDepthsCrest(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, time: number, _hover: number, _isLight: boolean) {
    // Spinning Mine Cable Sheave / Pulley Wheel at Apex (batched spokes, zero clip/gradients!)
    const topY = cy - r * 0.7;
    ctx.save();
    ctx.translate(cx, topY + 4);
    ctx.rotate(time * 2.2);
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#d4af37';
    ctx.stroke();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(0, 7);
    ctx.moveTo(-7, 0);
    ctx.lineTo(7, 0);
    ctx.stroke();
    ctx.restore();
  }

  // ── 6. JARNSMIDA QUARRY: TERRACED IRON QUARRY, RIVETED MINECART & CRANE ──
  private drawJarnsmidaQuarryCrest(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, _time: number, _hover: number, _isLight: boolean) {
    ctx.save();
    // 1. Concentric terraced quarry stone steps
    ctx.strokeStyle = '#52525b';
    ctx.lineWidth = 1.4;
    for (let step = 1; step <= 3; step++) {
      ctx.beginPath();
      ctx.arc(cx, cy - 10, r * 0.35 + step * 7, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }

    // 2. Twin steel mine tracks with wooden cross ties
    const trackY = cy + r * 0.42;
    const trackW = r * 0.8;
    const tx = cx - trackW * 0.5;
    // Sleepers (wooden ties)
    ctx.fillStyle = '#78350f';
    for (let tie = 0; tie < 6; tie++) {
      ctx.fillRect(tx + (tie * trackW) / 5, trackY - 2, 4, 8);
    }
    // Rails
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tx - 4, trackY);
    ctx.lineTo(tx + trackW + 4, trackY);
    ctx.moveTo(tx - 4, trackY + 4);
    ctx.lineTo(tx + trackW + 4, trackY + 4);
    ctx.stroke();

    // 3. Heavy Riveted Iron Minecart
    const cartW = r * 0.72;
    const cartH = r * 0.36;
    const cartX = cx - cartW * 0.5;
    const cartY = trackY - cartH - 4;

    // Cart hopper body (flared trapezoid)
    ctx.beginPath();
    ctx.moveTo(cartX - 3, cartY);
    ctx.lineTo(cartX + cartW + 3, cartY);
    ctx.lineTo(cartX + cartW - 2, cartY + cartH);
    ctx.lineTo(cartX + 2, cartY + cartH);
    ctx.closePath();
    const cartGrad = ctx.createLinearGradient(cartX, cartY, cartX + cartW, cartY + cartH);
    cartGrad.addColorStop(0, '#71717a');
    cartGrad.addColorStop(0.5, '#3f3f46');
    cartGrad.addColorStop(1, '#27272a');
    ctx.fillStyle = cartGrad;
    ctx.fill();
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Brass rivets on cart
    ctx.fillStyle = '#f59e0b';
    for (let rv = 0; rv < 4; rv++) {
      ctx.beginPath();
      ctx.arc(cartX + 4 + (rv * (cartW - 8)) / 3, cartY + cartH * 0.5, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cart flanged wheels
    for (const wx of [cartX + 5, cartX + cartW - 5]) {
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(wx, trackY - 1, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // 4. Heaped Raw Iron Hematite Ore chunks spilling over cart
    const oreColors = ['#ea580c', '#c2410c', '#fb923c', '#7c2d12'];
    for (let o = 0; o < 6; o++) {
      const ox = cartX + 4 + o * 4.5;
      const oy = cartY - 2 - (Math.sin(o * 1.5) * 3 + 2);
      ctx.fillStyle = oreColors[o % oreColors.length];
      ctx.beginPath();
      ctx.moveTo(ox, oy + 4);
      ctx.lineTo(ox + 3, oy);
      ctx.lineTo(ox + 6, oy + 3);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }

    // 5. Quarry Boom Crane Cable & Hook suspended overhead
    ctx.strokeStyle = '#a1a1aa';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + 8, cy - r * 0.7);
    ctx.lineTo(cx + 8, cartY - 6);
    ctx.stroke();
    // Hook
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx + 5, cartY - 3, 3, 0, Math.PI);
    ctx.stroke();

    ctx.restore();
  }

  // ── 7. IVALDI'S WORKSHOP: SACRED SPEARHEAD OF GUNGNIR & ROTATING CELESTIAL ASTROLABE ──
  private drawIvaldiWorkshopCrestStatic(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, isLight: boolean) {
    ctx.save();
    // Ethereal Violet Energy Aura in Center (baked once)
    const auraGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * 0.65);
    auraGrad.addColorStop(0, isLight ? 'rgba(147, 51, 234, 0.30)' : 'rgba(233, 213, 255, 0.42)');
    auraGrad.addColorStop(0.5, 'rgba(168, 85, 247, 0.20)');
    auraGrad.addColorStop(1, 'rgba(59, 7, 100, 0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.65, 0, Math.PI * 2);
    ctx.fill();

    // The Sacred Spearhead of Gungnir (baked once)
    const spearH = r * 0.95;
    const spearW = r * 0.36;
    const tipY = cy - spearH * 0.52;
    const baseY = cy + spearH * 0.48;

    ctx.fillStyle = '#78350f';
    ctx.fillRect(cx - 2, baseY - 8, 4, 14);

    ctx.beginPath();
    ctx.moveTo(cx, tipY);
    ctx.bezierCurveTo(cx + spearW * 0.45, tipY + spearH * 0.3, cx + spearW * 0.6, tipY + spearH * 0.55, cx + spearW * 0.5, tipY + spearH * 0.68);
    ctx.lineTo(cx + spearW * 0.15, tipY + spearH * 0.62);
    ctx.lineTo(cx + 2.5, baseY - 6);
    ctx.lineTo(cx - 2.5, baseY - 6);
    ctx.lineTo(cx - spearW * 0.15, tipY + spearH * 0.62);
    ctx.lineTo(cx - spearW * 0.5, tipY + spearH * 0.68);
    ctx.bezierCurveTo(cx - spearW * 0.6, tipY + spearH * 0.55, cx - spearW * 0.45, tipY + spearH * 0.3, cx, tipY);
    ctx.closePath();

    const bladeGrad = ctx.createLinearGradient(cx - spearW * 0.5, tipY, cx + spearW * 0.5, baseY);
    bladeGrad.addColorStop(0, '#ffffff');
    bladeGrad.addColorStop(0.3, '#c084fc');
    bladeGrad.addColorStop(0.7, '#7e22ce');
    bladeGrad.addColorStop(1, '#3b0764');
    ctx.fillStyle = bladeGrad;
    ctx.fill();
    ctx.strokeStyle = isLight ? '#581c87' : '#f5d0fe';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx, tipY + 4);
    ctx.lineTo(cx, tipY + spearH * 0.58);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 4.8;
    ctx.stroke();
    ctx.strokeStyle = isLight ? '#0284c7' : '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  private drawIvaldiWorkshopCrest(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, time: number, _hover: number, isLight: boolean) {
    // Rotating Celestial Astrolabe Rings + 3 Orbiting Glints (strictly inside disc, zero clip/gradients!)
    ctx.save();
    ctx.translate(cx, cy);

    ctx.rotate(time * 0.35);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = isLight ? '#7e22ce' : '#c084fc';
    ctx.setLineDash([4, 8]);
    ctx.stroke();

    ctx.rotate(-time * 0.7);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = isLight ? '#581c87' : '#e9d5ff';
    ctx.setLineDash([3, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.fillStyle = isLight ? '#6b21a8' : '#ffffff';
    ctx.beginPath();
    for (let g = 0; g < 3; g++) {
      const glintAngle = time * 1.8 + (g * Math.PI * 2) / 3;
      const gx = cx + Math.cos(glintAngle) * (r * 0.48);
      const gy = cy + Math.sin(glintAngle) * (r * 0.48);
      ctx.moveTo(gx + 1.8, gy);
      ctx.arc(gx, gy, 1.8, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  // ── LOCALIZATION HELPERS FOR MAP NODES & INTEL ──
  getLocalizedLocName(loc: LocationNode): string {
    const key = `loc_${loc.id.replace(/-/g, '_')}_name`;
    const val = t(key);
    return val !== key ? val : loc.name;
  }

  getLocalizedChapter(loc: LocationNode): string {
    const chapterPrefix = loc.chapter ? loc.chapter.split('·')[0].trim() : '';
    if (chapterPrefix.toLowerCase() === 'prologue') {
      return t('prologue');
    }
    const key = `loc_${loc.id.replace(/-/g, '_')}_chapter`;
    const val = t(key);
    return val !== key ? val : (chapterPrefix || t('prologue'));
  }

  getLocalizedDesc(loc: LocationNode): string {
    const key = `loc_${loc.id.replace(/-/g, '_')}_desc`;
    const val = t(key);
    return val !== key ? val : loc.desc;
  }

  getLocalizedObjective(loc: LocationNode): string {
    const key = `loc_${loc.id.replace(/-/g, '_')}_objective`;
    const val = t(key);
    return val !== key ? val : (loc.storyObjective || '');
  }

  getLocalizedSubtitle(loc: LocationNode): string {
    const key = `loc_${loc.id.replace(/-/g, '_')}_sub`;
    const val = t(key);
    return val !== key ? val : loc.subtitle;
  }

  getLocalizedThreat(loc: LocationNode): string {
    const key = `threat_${loc.threat.toLowerCase()}`;
    const val = t(key);
    return val !== key ? val : loc.threat;
  }

  private getNamePlaqueSprite(loc: LocationNode, locName: string, subText: string, isLight: boolean, dpr: number) {
    const key = `${loc.id}|${loc.locked ? 1 : 0}|${locName}|${subText}|${isLight ? 1 : 0}|${dpr}`;
    const existing = this.cachedPlaqueSprites.get(key);
    if (existing) return existing;

    this.ctx.save();
    this.ctx.font = 'bold 12.5px "Outfit", "Inter", sans-serif';
    const nameW = this.ctx.measureText(locName).width;
    this.ctx.font = 'bold 9.5px "Segoe UI Historic", "Segoe UI Symbol", sans-serif';
    const subW = this.ctx.measureText(subText).width;
    this.ctx.restore();

    const plaqueW = Math.max(140, Math.ceil(Math.max(nameW, subW) + 28));
    const plaqueH = 32;
    const pad = 6;
    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.ceil((plaqueW + pad * 2) * dpr));
    off.height = Math.max(1, Math.ceil((plaqueH + pad * 2) * dpr));
    const pctx = off.getContext('2d')!;
    pctx.scale(dpr, dpr);

    const px = pad;
    const py = pad;
    const centerX = px + plaqueW * 0.5;

    // Plaque Drop Shadow
    pctx.fillStyle = isLight ? 'rgba(120, 53, 15, 0.24)' : 'rgba(0, 0, 0, 0.65)';
    pctx.beginPath();
    pctx.roundRect(px + 2, py + 2, plaqueW, plaqueH, 5);
    pctx.fill();

    // Plaque Backing Slate
    pctx.beginPath();
    pctx.roundRect(px, py, plaqueW, plaqueH, 5);
    const pGrad = pctx.createLinearGradient(px, py, px, py + plaqueH);
    if (isLight) {
      if (loc.locked) {
        pGrad.addColorStop(0, 'rgba(254, 252, 232, 0.95)');
        pGrad.addColorStop(0.5, 'rgba(254, 243, 199, 0.96)');
        pGrad.addColorStop(1, 'rgba(253, 230, 138, 0.98)');
      } else {
        pGrad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
        pGrad.addColorStop(0.5, 'rgba(255, 251, 235, 0.98)');
        pGrad.addColorStop(1, 'rgba(254, 243, 199, 0.99)');
      }
    } else {
      pGrad.addColorStop(0, 'rgba(30, 22, 16, 0.94)');
      pGrad.addColorStop(0.5, 'rgba(20, 14, 10, 0.96)');
      pGrad.addColorStop(1, 'rgba(12, 8, 6, 0.98)');
    }
    pctx.fillStyle = pGrad;
    pctx.fill();

    pctx.strokeStyle = isLight
      ? (loc.locked ? '#ca8a04' : '#d97706')
      : (loc.locked ? '#854d0e' : '#d4af37');
    pctx.lineWidth = 1.3;
    pctx.stroke();

    pctx.fillStyle = isLight
      ? (loc.locked ? '#a16207' : '#b45309')
      : (loc.locked ? '#b45309' : '#f59e0b');
    for (const rx of [px + 5, px + plaqueW - 5]) {
      for (const ry of [py + 5, py + plaqueH - 5]) {
        pctx.beginPath();
        pctx.arc(rx, ry, 1.2, 0, Math.PI * 2);
        pctx.fill();
      }
    }

    pctx.textAlign = 'center';
    pctx.textBaseline = 'middle';
    pctx.fillStyle = isLight
      ? (loc.locked ? '#78350f' : '#451a03')
      : (loc.locked ? '#fef3c7' : '#fef08a');
    pctx.font = 'bold 12.5px "Outfit", "Inter", sans-serif';
    if (!isLight) {
      pctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
      pctx.shadowBlur = 4;
    }
    pctx.fillText(locName, centerX, py + 11);

    pctx.fillStyle = isLight
      ? (loc.locked ? '#92400e' : '#b45309')
      : (loc.locked ? '#fbbf24' : '#fde047');
    pctx.font = 'bold 9.5px "Segoe UI Historic", "Segoe UI Symbol", sans-serif';
    pctx.shadowBlur = 0;
    pctx.fillText(subText, centerX, py + 23);

    const entry = { canvas: off, plaqueW, plaqueH, pad };
    this.cachedPlaqueSprites.set(key, entry);
    return entry;
  }

  // ── INTEGRATED DWARVEN STONE NAME PLAQUE (EDGE-CLAMPED, CACHED WHEN IDLE) ──
  private drawNamePlaque(
    ctx: CanvasRenderingContext2D,
    lx: number,
    ly: number,
    _r: number,
    loc: LocationNode,
    isLight: boolean,
    canvasW: number = 1280,
    canvasH: number = 768
  ) {
    const locName = this.getLocalizedLocName(loc);
    const subText = loc.locked
      ? `[ ${loc.rune} ] 🔒 ${t('level')} ${loc.level} · ${t('locked')}`
      : `[ ${loc.rune} ] ✦ ${t('level')} ${loc.level} · ${t('unlocked')} ✦`;
    const sprite = this.getNamePlaqueSprite(loc, locName, subText, isLight, getEffectiveDpr());
    const plaqueW = sprite.plaqueW;
    const plaqueH = sprite.plaqueH;
    const px = Math.max(12, Math.min(canvasW - plaqueW - 12, lx - plaqueW * 0.5));
    const py = Math.max(12, Math.min(canvasH - plaqueH - 10, ly + 25));

    if (loc.hover <= 0.05) {
      ctx.drawImage(sprite.canvas, px - sprite.pad, py - sprite.pad, plaqueW + sprite.pad * 2, plaqueH + sprite.pad * 2);
      return;
    }

    // Smooth scale + luminous gold hover outline (zero shadowBlur)
    ctx.save();
    const centerX = px + plaqueW * 0.5;
    const centerY = py + plaqueH * 0.5;
    const scale = 1 + loc.hover * 0.045;
    ctx.translate(centerX, centerY);
    ctx.scale(scale, scale);
    ctx.drawImage(sprite.canvas, -plaqueW * 0.5 - sprite.pad, -plaqueH * 0.5 - sprite.pad, plaqueW + sprite.pad * 2, plaqueH + sprite.pad * 2);
    if (!loc.locked) {
      ctx.beginPath();
      ctx.roundRect(-plaqueW * 0.5, -plaqueH * 0.5, plaqueW, plaqueH, 5);
      ctx.strokeStyle = isLight ? `rgba(217, 119, 6, ${0.35 * loc.hover})` : `rgba(212, 175, 55, ${0.42 * loc.hover})`;
      ctx.lineWidth = 5.5;
      ctx.stroke();
      ctx.strokeStyle = isLight ? '#b45309' : '#fde047';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    ctx.restore();
  }

  // ── IMMERSIVE STORY CHAPTER BRIEFING CARD (UNLOCKED LEVELS ONLY, CACHED BODY) ──
  drawMissionIntelCard(ctx: CanvasRenderingContext2D, loc: LocationNode, w: number, h: number, isLight: boolean, time: number) {
    if (loc.locked) {
      this.activeCardRect = null;
      return;
    }
    const dpr = getEffectiveDpr();
    const cardW = Math.round(Math.min(450, Math.max(320, Math.min(w * 0.34, w - 40))));
    const locName = this.getLocalizedLocName(loc);
    const locChapter = this.getLocalizedChapter(loc);
    const locDesc = this.getLocalizedDesc(loc);
    const locObjective = this.getLocalizedObjective(loc);
    const locSubtitle = this.getLocalizedSubtitle(loc);
    const locThreat = this.getLocalizedThreat(loc);
    const mandateTitle = t('defense_mandate');
    const levelLabel = t('level');

    const cardKey = `${loc.id}|${cardW}|${dpr}|${isLight ? 1 : 0}|${locName}|${locChapter}|${locDesc}|${locObjective}|${locSubtitle}|${locThreat}|${mandateTitle}|${levelLabel}`;
    if (!this.cachedCard || this.cachedCard.key !== cardKey) {
      const activeGemColor = isLight ? (loc.lightGemColor || '#b45309') : loc.gemColor;
      const pad = 34;

      ctx.save();
      ctx.font = '12px "Outfit", "Inter", sans-serif';
      const textH = this.measureWrappedTextHeight(ctx, locDesc, cardW - 44, 16.5, 6);
      ctx.font = '500 11px "Outfit", "Inter", sans-serif';
      const objH = this.measureWrappedTextHeight(ctx, locObjective, cardW - 60, 15, 0);
      ctx.restore();

      const boxH = Math.max(44, 25 + objH);
      const btnH = 36;
      const headerTopOffset = 78;
      const cardH = Math.ceil(Math.max(274, headerTopOffset + textH + 10 + boxH + 12 + btnH + 16));

      const off = document.createElement('canvas');
      off.width = Math.max(1, Math.ceil((cardW + pad * 2) * dpr));
      off.height = Math.max(1, Math.ceil((cardH + pad * 2) * dpr));
      const cctx = off.getContext('2d')!;
      cctx.scale(dpr, dpr);

      const cx = pad;
      const cy = pad;

      // 1. Deep Atmospheric Drop Shadow (baked once with full shadowBlur = 24 fidelity!)
      cctx.shadowColor = isLight ? 'rgba(120, 53, 15, 0.32)' : 'rgba(0, 0, 0, 0.92)';
      cctx.shadowBlur = 24;
      cctx.shadowOffsetX = 0;
      cctx.shadowOffsetY = 6;
      cctx.fillStyle = isLight ? '#fefce8' : 'rgba(10, 8, 7, 0.96)';
      cctx.beginPath();
      cctx.roundRect(cx, cy, cardW, cardH, 12);
      cctx.fill();
      cctx.shadowBlur = 0;
      cctx.shadowOffsetY = 0;

      // 2. Card Background Slab: Multi-stop Obsidian Granite or Antique Parchment
      const cardGrad = cctx.createLinearGradient(cx, cy, cx, cy + cardH);
      if (isLight) {
        cardGrad.addColorStop(0, '#fffef5');
        cardGrad.addColorStop(0.35, '#fef3c7');
        cardGrad.addColorStop(0.75, '#fde68a');
        cardGrad.addColorStop(1, '#fed7aa');
      } else {
        cardGrad.addColorStop(0, '#1c1511');
        cardGrad.addColorStop(0.25, '#16110e');
        cardGrad.addColorStop(0.65, '#110d0a');
        cardGrad.addColorStop(1, '#0c0907');
      }
      cctx.fillStyle = cardGrad;
      cctx.beginPath();
      cctx.roundRect(cx, cy, cardW, cardH, 12);
      cctx.fill();

      // 2B. Subtle Cavern Vignette overlay inside card
      const vignette = cctx.createRadialGradient(
        cx + cardW * 0.5, cy + cardH * 0.45, cardW * 0.15,
        cx + cardW * 0.5, cy + cardH * 0.45, cardW * 0.75
      );
      vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vignette.addColorStop(1, isLight ? 'rgba(180, 83, 9, 0.07)' : 'rgba(0, 0, 0, 0.55)');
      cctx.fillStyle = vignette;
      cctx.beginPath();
      cctx.roundRect(cx, cy, cardW, cardH, 12);
      cctx.fill();

      // 3. Ornate Double Gold Border with Nordic Runic Knotwork Glow
      const borderColor = isLight ? '#b45309' : '#d4af37';
      cctx.lineWidth = 2;
      cctx.strokeStyle = borderColor;
      cctx.shadowColor = activeGemColor || borderColor;
      cctx.shadowBlur = 10;
      cctx.stroke();
      cctx.shadowBlur = 0;

      // Inner fine filigree hairline border
      cctx.lineWidth = 0.8;
      cctx.strokeStyle = isLight ? 'rgba(180, 83, 9, 0.35)' : 'rgba(212, 175, 55, 0.35)';
      cctx.strokeRect(cx + 6, cy + 6, cardW - 12, cardH - 12);

      // Corner Runic Rivets & Nordic Brackets (ᛟ at four corners)
      cctx.fillStyle = isLight ? '#92400e' : '#f59e0b';
      cctx.font = '700 9px "Segoe UI Historic", "Segoe UI Symbol", sans-serif';
      cctx.textAlign = 'center';
      cctx.textBaseline = 'middle';
      cctx.fillText('ᛟ', cx + 13, cy + 13);
      cctx.fillText('ᛟ', cx + cardW - 13, cy + 13);
      cctx.fillText('ᛟ', cx + 13, cy + cardH - 13);
      cctx.fillText('ᛟ', cx + cardW - 13, cy + cardH - 13);

      // 4A. Top Eyebrow Row
      cctx.textAlign = 'left';
      cctx.textBaseline = 'middle';
      cctx.fillStyle = isLight ? '#92400e' : '#f59e0b';
      cctx.font = 'bold 10px "Cinzel", "Outfit", sans-serif';
      cctx.fillText(`✦ ${locChapter} ✦`, cx + 22, cy + 19);

      const threatColors: Record<LocationNode['threat'], { dark: string; light: string }> = {
        Normal:    { dark: '#2dd4bf', light: '#0f766e' },
        Hard:      { dark: '#fbbf24', light: '#b45309' },
        Extreme:   { dark: '#fb923c', light: '#c2410c' },
        Nightmare: { dark: '#f87171', light: '#b91c1c' }
      };
      const threatTint = threatColors[loc.threat] || threatColors.Normal;
      const pillLabel = `${levelLabel} ${loc.level} · ${locThreat}`;
      cctx.font = 'bold 9.5px "Outfit", "Inter", sans-serif';
      const pillW = cctx.measureText(pillLabel).width + 16;
      const pillX = cx + cardW - 22 - pillW;
      const pillY = cy + 11;
      cctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.72)' : 'rgba(255, 255, 255, 0.07)';
      cctx.beginPath();
      cctx.roundRect(pillX, pillY, pillW, 16, 4);
      cctx.fill();
      cctx.strokeStyle = isLight ? threatTint.light : threatTint.dark;
      cctx.lineWidth = 0.9;
      cctx.stroke();
      cctx.textAlign = 'center';
      cctx.fillStyle = isLight ? threatTint.light : threatTint.dark;
      cctx.fillText(pillLabel, pillX + pillW * 0.5, pillY + 8.5);

      // 4B. Stronghold Title Row
      cctx.textAlign = 'left';
      cctx.textBaseline = 'alphabetic';
      const maxTitleW = cardW - 44;
      let titleFontSize = 20;
      cctx.font = `bold ${titleFontSize}px "Cinzel", "Outfit", "Inter", serif`;
      while (titleFontSize > 14 && cctx.measureText(locName).width > maxTitleW) {
        titleFontSize -= 0.5;
        cctx.font = `bold ${titleFontSize}px "Cinzel", "Outfit", "Inter", serif`;
      }
      cctx.fillStyle = isLight ? '#1c1917' : '#ffffff';
      cctx.shadowColor = isLight ? 'rgba(0,0,0,0.08)' : 'rgba(0, 0, 0, 0.9)';
      cctx.shadowBlur = 4;
      cctx.fillText(locName, cx + 22, cy + 43);
      cctx.shadowBlur = 0;

      // 4C. Subtitle & Tactical Role Line
      cctx.fillStyle = isLight ? '#78350f' : 'rgba(253, 230, 138, 0.78)';
      cctx.font = '600 10.5px "Outfit", "Inter", sans-serif';
      cctx.fillText(`${locSubtitle}  ·  [ ${loc.rune} ]`, cx + 22, cy + 57);

      // 5. Clean Gold Divider Line
      const divY = cy + 65;
      const divGrad = cctx.createLinearGradient(cx + 22, divY, cx + cardW - 22, divY);
      divGrad.addColorStop(0, 'rgba(212, 175, 55, 0.1)');
      divGrad.addColorStop(0.5, isLight ? 'rgba(180, 83, 9, 0.65)' : 'rgba(212, 175, 55, 0.75)');
      divGrad.addColorStop(1, 'rgba(212, 175, 55, 0.1)');
      cctx.strokeStyle = divGrad;
      cctx.lineWidth = 1;
      cctx.beginPath();
      cctx.moveTo(cx + 22, divY);
      cctx.lineTo(cx + cardW - 22, divY);
      cctx.stroke();

      // 6. Immersive Lore Narrative
      cctx.textAlign = 'left';
      cctx.fillStyle = isLight ? '#451a03' : '#fef3c7';
      cctx.font = '12px "Outfit", "Inter", sans-serif';
      const textEndY = this.drawWrappedText(cctx, locDesc, cx + 22, cy + headerTopOffset, cardW - 44, 16.5, 6);

      // 7. Carved Dwarven Mandate Plaque
      const boxW = cardW - 36;
      const boxX = cx + 18;
      const boxRelY = (textEndY - cy) + 10;
      const boxY = cy + boxRelY;

      cctx.fillStyle = isLight ? 'rgba(217, 119, 6, 0.14)' : 'rgba(245, 158, 11, 0.09)';
      cctx.beginPath();
      cctx.roundRect(boxX, boxY, boxW, boxH, 6);
      cctx.fill();

      cctx.strokeStyle = isLight ? 'rgba(180, 83, 9, 0.45)' : 'rgba(245, 158, 11, 0.35)';
      cctx.lineWidth = 1;
      cctx.stroke();

      cctx.fillStyle = isLight ? '#b45309' : '#f59e0b';
      for (const rx of [boxX + 5, boxX + boxW - 5]) {
        for (const ry of [boxY + 5, boxY + boxH - 5]) {
          cctx.beginPath();
          cctx.arc(rx, ry, 1.2, 0, Math.PI * 2);
          cctx.fill();
        }
      }

      cctx.fillStyle = isLight ? '#92400e' : '#fde047';
      cctx.font = 'bold 10px "Cinzel", "Outfit", sans-serif';
      cctx.fillText(`ᛏ ${mandateTitle}`, boxX + 12, boxY + 16);

      cctx.fillStyle = isLight ? '#292524' : '#e2e8f0';
      cctx.font = '500 11px "Outfit", "Inter", sans-serif';
      this.drawWrappedText(cctx, locObjective, boxX + 12, boxY + 31, boxW - 24, 14, 0);

      this.cachedCard = { canvas: off, key: cardKey, cardW, cardH, boxY: boxRelY, boxH, pad };
    }

    const cc = this.cachedCard;
    const cardH = cc.cardH;

    // Position card relative to aspect-projected node coordinates so it never occludes the active node
    const nodePos = this.getNodeScreenPos(loc, w, h);
    let cardX = nodePos.x + loc.radius + 26;
    if (cardX + cardW > w - 20) {
      cardX = nodePos.x - loc.radius - cardW - 26;
    }
    cardX = Math.max(18, Math.min(w - cardW - 18, cardX));

    let cardY = nodePos.y - cardH * 0.5;
    cardY = Math.max(76, Math.min(h - cardH - 16, cardY));

    // Save hit test bounds for clicking / hovering the card
    this.activeCardRect = { x: cardX, y: cardY, w: cardW, h: cardH, loc };

    // Blit pre-baked card body (steps 1-7) in a single drawImage call!
    ctx.drawImage(cc.canvas, cardX - cc.pad, cardY - cc.pad, cardW + cc.pad * 2, cardH + cc.pad * 2);

    // 8. Action Footer: Pulsing Call-to-Arms Button (layered glow, zero shadowBlur)
    ctx.save();
    const btnW = cardW - 36;
    const btnH = 36;
    const btnX = cardX + 18;
    const btnY = cardY + cc.boxY + cc.boxH + 12;

    const pulse = Math.sin(time * 3.5) * 0.25 + 0.75;
    const isBtnHovered = this.hoveredCard;

    const btnGrad = ctx.createLinearGradient(btnX, btnY, btnX, btnY + btnH);
    if (isLight) {
      btnGrad.addColorStop(0, isBtnHovered ? '#f59e0b' : '#d97706');
      btnGrad.addColorStop(1, isBtnHovered ? '#b45309' : '#92400e');
    } else {
      btnGrad.addColorStop(0, isBtnHovered ? 'rgba(217, 119, 6, 0.75)' : `rgba(180, 83, 9, ${0.34 + pulse * 0.12})`);
      btnGrad.addColorStop(1, isBtnHovered ? 'rgba(120, 53, 15, 0.85)' : `rgba(69, 26, 3, ${0.44 + pulse * 0.14})`);
    }
    ctx.fillStyle = btnGrad;
    ctx.beginPath();
    ctx.roundRect(btnX, btnY, btnW, btnH, 6);
    ctx.fill();

    // Soft outer border glow halo (replaces shadowBlur)
    ctx.strokeStyle = isLight
      ? `rgba(180, 83, 9, ${isBtnHovered ? 0.34 : 0.18 * pulse})`
      : (isBtnHovered ? 'rgba(253, 224, 71, 0.42)' : `rgba(212, 175, 55, ${0.26 * pulse})`);
    ctx.lineWidth = isBtnHovered ? 7.0 : 4.5;
    ctx.stroke();

    ctx.strokeStyle = isLight
      ? (isBtnHovered ? '#78350f' : '#92400e')
      : (isBtnHovered ? '#fef08a' : '#d4af37');
    ctx.lineWidth = isBtnHovered ? 2.0 : 1.4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isLight ? '#ffffff' : (isBtnHovered ? '#ffffff' : '#fef08a');
    ctx.font = 'bold 12.5px "Cinzel", "Outfit", sans-serif';
    ctx.fillText(t('commence_defense'), btnX + btnW * 0.5, btnY + btnH * 0.5 + 0.5);

    ctx.restore();
  }

  private getWrappedParagraphs(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[][] {
    const quantizedWidth = Math.round(maxWidth * 2) * 0.5;
    const cacheKey = `${ctx.font}|${quantizedWidth}|${text}`;
    const cached = this.wrapCache.get(cacheKey);
    if (cached) return cached;

    const paragraphs = text.split('\n\n');
    const result: string[][] = [];
    for (let p = 0; p < paragraphs.length; p++) {
      const words = paragraphs[p].replace(/\n/g, ' ').split(/\s+/);
      const lines: string[] = [];
      let line = '';
      for (let n = 0; n < words.length; n++) {
        if (!words[n]) continue;
        const testLine = line ? `${line} ${words[n]}` : words[n];
        if (line && ctx.measureText(testLine).width > quantizedWidth) {
          lines.push(line);
          line = words[n];
        } else {
          line = testLine;
        }
      }
      if (line) lines.push(line);
      result.push(lines);
    }

    if (this.wrapCache.size > 64) {
      this.wrapCache.clear();
    }
    this.wrapCache.set(cacheKey, result);
    return result;
  }

  measureWrappedTextHeight(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, lineHeight: number, paragraphSpacing: number = 6): number {
    const wrapped = this.getWrappedParagraphs(ctx, text, maxWidth);
    let totalH = 0;
    for (let p = 0; p < wrapped.length; p++) {
      totalH += wrapped[p].length * lineHeight;
      if (p < wrapped.length - 1) totalH += paragraphSpacing;
    }
    return totalH;
  }

  drawWrappedText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number, paragraphSpacing: number = 8): number {
    const wrapped = this.getWrappedParagraphs(ctx, text, maxWidth);
    let currY = y;
    for (let p = 0; p < wrapped.length; p++) {
      const lines = wrapped[p];
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], x, currY);
        currY += lineHeight;
      }
      if (p < wrapped.length - 1) {
        currY += paragraphSpacing;
      }
    }
    return currY;
  }
}
