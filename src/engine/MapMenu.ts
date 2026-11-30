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
import { SvartalfheimWorld3D } from './world3d/SvartalfheimWorld3D';
import { WATER_LINES_2D } from './world3d/layout';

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

interface WorldLandmark {
  id: 'lava_vein' | 'mushroom_grove' | 'crystal_cavern' | 'guardian_statues' | 'ore_railway' | 'canal_bridge' | 'waterwheel_sluice' | 'quarry_mine';
  name: string;
  whisper: string;
  px: number;
  py: number;
  radius: number;
  accent: string;
  lightAccent: string;
  hover: number;
  flare: number;
}

interface MapRipple {
  px: number;
  py: number;
  age: number;
  maxAge: number;
  maxRadius: number;
  color: string;
  rings: number;
}

interface BurstParticle {
  px: number;
  py: number;
  vx: number;
  vy: number;
  size: number;
  age: number;
  maxAge: number;
  color: string;
  glow: boolean;
}

interface WorldToast {
  px: number;
  py: number;
  title: string;
  subtitle: string;
  accent: string;
  lightAccent: string;
  age: number;
  maxAge: number;
}

/** Svartalfheim strongholds ordered strictly by campaign difficulty (Level 1 to 7). */
function createSvartalfheimLocations(): LocationNode[] {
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
      storyObjective: "Hold the outer canal waterways and safeguard Althjof's Great Wheel from ruin.",
      px: 0.618, py: 0.535, radius: 34, hover: 0, type: 'mine', icon: 'waterwheel', gemColor: '#14b8a6', lightGemColor: '#0f766e',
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
      px: 0.455, py: 0.875, radius: 34, hover: 0, type: 'waterfall', icon: 'waterfall', gemColor: '#38bdf8', lightGemColor: '#0284c7',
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
}

export class MapMenu {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  realmId: string;
  onSelectCity: (city: string) => void;
  animationId: number = 0;
  isActive: boolean = false;
  isPaused: boolean = false;

  private static emberSpriteCache = new Map<string, HTMLCanvasElement>();
  private wrapCache = new Map<string, string[][]>();

  // Fully procedural real-time 3D Svartalfheim world (no background images)
  private world3d: SvartalfheimWorld3D | null = null;
  private worldAnchorsApplied = false;

  // Offscreen render caches (cleared on stop() or resize/theme/lang change)
  private cachedVignette: { canvas: HTMLCanvasElement; key: string } | null = null;
  private cachedBanner: { canvas: HTMLCanvasElement; key: string; x: number; y: number; w: number; h: number; pad: number } | null = null;
  private cachedCard: { canvas: HTMLCanvasElement; key: string; cardW: number; cardH: number; boxY: number; boxH: number; pad: number } | null = null;
  private cachedPedestalSprites = new Map<string, { canvas: HTMLCanvasElement; w: number; h: number; ox: number; oy: number }>();
  private cachedCrestBaseSprites = new Map<string, { canvas: HTMLCanvasElement; size: number; hasStaticInterior: boolean }>();
  private cachedBadgeSprites = new Map<string, { canvas: HTMLCanvasElement; w: number; h: number }>();
  private cachedPlaqueSprites = new Map<string, { canvas: HTMLCanvasElement; plaqueW: number; plaqueH: number; pad: number }>();
  private static glowSprites = new Map<string, HTMLCanvasElement>();

  private clearRenderCaches() {
    this.cachedVignette = null;
    this.cachedBanner = null;
    this.cachedCard = null;
    this.cachedPedestalSprites.clear();
    this.cachedCrestBaseSprites.clear();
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

  private drawScreenAtmosphere(ctx: CanvasRenderingContext2D, w: number, h: number, isLight: boolean) {
    const key = `${w}|${h}|${isLight ? 1 : 0}`;
    if (!this.cachedVignette || this.cachedVignette.key !== key) {
      const off = document.createElement('canvas');
      off.width = Math.max(1, Math.ceil(w));
      off.height = Math.max(1, Math.ceil(h));
      const vctx = off.getContext('2d')!;

      const cx = w * 0.5;
      const cy = h * 0.48;
      const maxR = Math.hypot(w, h) * 0.58;
      const vig = vctx.createRadialGradient(cx, cy, maxR * 0.54, cx, cy, maxR);
      if (!isLight) {
        vig.addColorStop(0, 'rgba(6, 4, 3, 0)');
        vig.addColorStop(0.76, 'rgba(6, 4, 3, 0.14)');
        vig.addColorStop(1, 'rgba(4, 3, 2, 0.48)');
      } else {
        vig.addColorStop(0, 'rgba(69, 26, 3, 0)');
        vig.addColorStop(0.80, 'rgba(69, 26, 3, 0.05)');
        vig.addColorStop(1, 'rgba(69, 26, 3, 0.20)');
      }
      vctx.fillStyle = vig;
      vctx.fillRect(0, 0, w, h);

      const topScrim = vctx.createLinearGradient(0, 0, 0, 86);
      topScrim.addColorStop(0, isLight ? 'rgba(69, 26, 3, 0.18)' : 'rgba(6, 4, 3, 0.54)');
      topScrim.addColorStop(1, 'rgba(0, 0, 0, 0)');
      vctx.fillStyle = topScrim;
      vctx.fillRect(0, 0, w, 86);

      this.cachedVignette = { canvas: off, key };
    }
    ctx.drawImage(this.cachedVignette.canvas, 0, 0, w, h);
  }

  // Richly detailed locations ordered strictly by campaign difficulty (Level 1 to 7)
  locations: LocationNode[] = createSvartalfheimLocations();

  /**
   * Start forging the 3D realm quietly in idle time (e.g. while the player is on the main menu),
   * so the map opens instantly with the living world already built.
   */
  static prewarmWorld() {
    const world = SvartalfheimWorld3D.get(createSvartalfheimLocations().map(l => [l.px, l.py] as [number, number]));
    world?.buildInBackground();
  }

  hoveredCity: LocationNode | null = null;
  lastHoveredCityId: string | null = null;
  hoveredCard: boolean = false;
  activeCardRect: { x: number; y: number; w: number; h: number; loc: LocationNode } | null = null;
  hoveredReturn = false;
  lastHoveredReturn = false;

  // Interactive camera (smooth zoom, pan, parallax)
  private camZoom: number = 1;
  private targetZoom: number = 1;
  private camPanX: number = 0;
  private camPanY: number = 0;
  private targetPanX: number = 0;
  private targetPanY: number = 0;
  private isDragging: boolean = false;
  private dragMoved: boolean = false;
  private suppressNextClick: boolean = false;
  private dragStartX: number = 0;
  private dragStartY: number = 0;
  private dragOriginPanX: number = 0;
  private dragOriginPanY: number = 0;
  private pointerScreenX: number = -999;
  private pointerScreenY: number = -999;
  private pointerInside: boolean = false;
  private parallaxX: number = 0;
  private parallaxY: number = 0;

  // Interactive UI controls & focused inspection state
  private inspectedCity: LocationNode | null = null;
  private prerequisiteHighlightId: string | null = null;
  private prerequisiteHighlightTimer: number = 0;
  private hoveredLandmark: WorldLandmark | null = null;
  private hoveredBannerPipIdx: number = -1;
  private bannerPipHits: Array<{ x: number; y: number; r: number; loc: LocationNode }> = [];
  private hoveredZoomBtn: 'out' | 'reset' | 'in' | null = null;
  private zoomControlRects: {
    bar: { x: number; y: number; w: number; h: number };
    out: { x: number; y: number; w: number; h: number };
    reset: { x: number; y: number; w: number; h: number };
    in: { x: number; y: number; w: number; h: number };
  } | null = null;

  // Interactive live world landmarks (aligned to illustrated Svartalfheim map & SvartalfheimLiveFX)
  private landmarks: WorldLandmark[] = [
    {
      id: 'lava_vein',
      name: 'Magma Fissure',
      whisper: 'Deep volcanic heat feeds the royal forges',
      px: 0.052, py: 0.545, radius: 0.050,
      accent: '#fb923c', lightAccent: '#ea580c', hover: 0, flare: 0
    },
    {
      id: 'mushroom_grove',
      name: 'Luminous Fungal Grove',
      whisper: 'Glowing spores drift through the humid depths',
      px: 0.515, py: 0.455, radius: 0.044,
      accent: '#c084fc', lightAccent: '#7e22ce', hover: 0, flare: 0
    },
    {
      id: 'crystal_cavern',
      name: 'Runic Quartz Vein',
      whisper: 'Hums with ancient subterranean magic',
      px: 0.585, py: 0.305, radius: 0.046,
      accent: '#38bdf8', lightAccent: '#0284c7', hover: 0, flare: 0
    },
    {
      id: 'guardian_statues',
      name: 'Twin Sentinel Statues',
      whisper: 'Carved dwarven kings guarding the great viaduct',
      px: 0.57, py: 0.65, radius: 0.048,
      accent: '#fbbf24', lightAccent: '#b45309', hover: 0, flare: 0
    },
    {
      id: 'ore_railway',
      name: 'Royal Ore Railway',
      whisper: 'Express gold ore train dispatched to Nidavellir',
      px: 0.64, py: 0.795, radius: 0.052,
      accent: '#f59e0b', lightAccent: '#b45309', hover: 0, flare: 0
    },
    {
      id: 'canal_bridge',
      name: 'Brightwater Footbridge',
      whisper: 'Stone crossing above the glowing lower canal',
      px: 0.835, py: 0.79, radius: 0.048,
      accent: '#2dd4bf', lightAccent: '#0f766e', hover: 0, flare: 0
    },
    {
      id: 'waterwheel_sluice',
      name: 'Canal Sluice Gate',
      whisper: 'Torrent opened — Althjof\'s Great Wheel surges!',
      px: 0.692, py: 0.432, radius: 0.042,
      accent: '#38bdf8', lightAccent: '#0e7490', hover: 0, flare: 0
    },
    {
      id: 'quarry_mine',
      name: 'Quarry Rim Railway',
      whisper: 'Ore cart surges along the upper quarry rim',
      px: 0.932, py: 0.215, radius: 0.046,
      accent: '#fbbf24', lightAccent: '#b45309', hover: 0, flare: 0
    }
  ];

  private wheelBoost: number = 0;
  private forgeFlare: number = 0;
  private quarryBoost: number = 0;

  private ripples: MapRipple[] = [];
  private burstParticles: BurstParticle[] = [];
  private activeToast: WorldToast | null = null;
  private lastDrawTime: number = 0;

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
    this.initWorld3D();
    this.bindEvents();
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

  /** Effective world camera offset (pan + gentle 1x parallax drift) */
  private getCameraOffset(): { zoom: number; panX: number; panY: number } {
    const parallaxFactor = Math.max(0, 1 - (this.camZoom - 1) * 3.5);
    return {
      zoom: this.camZoom,
      panX: this.camPanX + this.parallaxX * parallaxFactor,
      panY: this.camPanY + this.parallaxY * parallaxFactor
    };
  }

  private screenToWorld(sx: number, sy: number, w: number, h: number): { x: number; y: number } {
    const { zoom, panX, panY } = this.getCameraOffset();
    const cx = w * 0.5;
    const cy = h * 0.5;
    return {
      x: cx + (sx - cx - panX) / zoom,
      y: cy + (sy - cy - panY) / zoom
    };
  }

  private worldToScreen(wx: number, wy: number, w: number, h: number): { x: number; y: number } {
    const { zoom, panX, panY } = this.getCameraOffset();
    const cx = w * 0.5;
    const cy = h * 0.5;
    return {
      x: cx + panX + (wx - cx) * zoom,
      y: cy + panY + (wy - cy) * zoom
    };
  }

  private screenToMapNorm(sx: number, sy: number, w: number, h: number): { px: number; py: number } {
    const world = this.screenToWorld(sx, sy, w, h);
    const { dx, dy, dw, dh } = this.getMapTransform(w, h);
    return {
      px: (world.x - dx) / dw,
      py: (world.y - dy) / dh
    };
  }

  private clampTargetPan(w: number, h: number) {
    const { dw, dh } = this.getMapTransform(w, h);
    const maxPanX = Math.max(0, dw * 0.5 * this.targetZoom - w * 0.5);
    const maxPanY = Math.max(0, dh * 0.5 * this.targetZoom - h * 0.5);
    this.targetPanX = Math.max(-maxPanX, Math.min(maxPanX, this.targetPanX));
    this.targetPanY = Math.max(-maxPanY, Math.min(maxPanY, this.targetPanY));
  }

  private zoomAtPoint(newZoom: number, pivotScreenX: number, pivotScreenY: number, w: number, h: number) {
    const clampedZoom = Math.max(1, Math.min(2.2, newZoom));
    const cx = w * 0.5;
    const cy = h * 0.5;
    const wx = cx + (pivotScreenX - cx - this.targetPanX) / this.targetZoom;
    const wy = cy + (pivotScreenY - cy - this.targetPanY) / this.targetZoom;
    this.targetZoom = clampedZoom;
    this.targetPanX = pivotScreenX - cx - (wx - cx) * clampedZoom;
    this.targetPanY = pivotScreenY - cy - (wy - cy) * clampedZoom;
    this.clampTargetPan(w, h);
  }

  private resetCamera() {
    this.targetZoom = 1;
    this.targetPanX = 0;
    this.targetPanY = 0;
  }

  private focusOnLocation(loc: LocationNode, w: number, h: number, zoomLevel: number = 1.48) {
    const pos = this.getNodeScreenPos(loc, w, h);
    const cx = w * 0.5;
    const cy = h * 0.5;
    this.targetZoom = Math.max(1, Math.min(2.2, zoomLevel));
    // Shift slightly right so the focused node never hides behind the bottom-left briefing card
    const desiredScreenX = w * 0.56;
    const desiredScreenY = h * 0.48;
    this.targetPanX = desiredScreenX - cx - (pos.x - cx) * this.targetZoom;
    this.targetPanY = desiredScreenY - cy - (pos.y - cy) * this.targetZoom;
    this.clampTargetPan(w, h);
    this.inspectedCity = loc;
  }

  private static distToPolyline(px: number, py: number, points: ReadonlyArray<[number, number]>): number {
    let best = Infinity;
    for (let i = 0; i < points.length - 1; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[i + 1];
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      const proj = lenSq > 0 ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq)) : 0;
      const cx = x1 + proj * dx;
      const cy = y1 + proj * dy;
      const d = Math.hypot(px - cx, py - cy);
      if (d < best) best = d;
    }
    return best;
  }

  private isPointOnWater(px: number, py: number): boolean {
    return (
      MapMenu.distToPolyline(px, py, WATER_LINES_2D[0]) < 0.026 ||
      MapMenu.distToPolyline(px, py, WATER_LINES_2D[1]) < 0.016
    );
  }

  private spawnRipple(px: number, py: number, color: string, maxRadius: number = 34, rings: number = 2) {
    this.ripples.push({ px, py, age: 0, maxAge: 0.95, maxRadius, color, rings });
    if (this.ripples.length > 24) this.ripples.shift();
  }

  private spawnBurst(px: number, py: number, count: number, colors: string[], speedScale: number = 1, upwardBias: number = -0.00055, glow: boolean = true) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.00035 + Math.random() * 0.0011) * speedScale;
      this.burstParticles.push({
        px: px + (Math.random() - 0.5) * 0.012,
        py: py + (Math.random() - 0.5) * 0.012,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd + upwardBias,
        size: 1.6 + Math.random() * 2.8,
        age: 0,
        maxAge: 0.7 + Math.random() * 0.85,
        color: colors[Math.floor(Math.random() * colors.length)],
        glow
      });
    }
    if (this.burstParticles.length > 140) {
      this.burstParticles.splice(0, this.burstParticles.length - 140);
    }
  }

  private triggerLandmark(lm: WorldLandmark) {
    lm.flare = 1;
    const sfx = SoundManager.getInstance();

    switch (lm.id) {
      case 'lava_vein':
        sfx.playShoot('fire');
        this.forgeFlare = Math.min(1, this.forgeFlare + 0.75);
        this.spawnRipple(lm.px, lm.py, '#fb923c', 44, 2);
        this.spawnBurst(lm.px, lm.py, 22, ['#ff5722', '#ff9100', '#ffd54f'], 1.25, -0.0009, true);
        break;
      case 'mushroom_grove':
        sfx.playSun();
        this.spawnRipple(lm.px, lm.py, '#c084fc', 38, 2);
        this.spawnBurst(lm.px, lm.py, 20, ['#38bdf8', '#c084fc', '#e9d5ff', '#67e8f9'], 0.85, -0.0007, true);
        break;
      case 'crystal_cavern':
        sfx.playSun();
        this.spawnRipple(lm.px, lm.py, '#38bdf8', 52, 3);
        this.spawnBurst(lm.px, lm.py, 22, ['#e0f2fe', '#7dd3fc', '#38bdf8', '#a5f3fc'], 1.1, -0.00045, true);
        break;
      case 'guardian_statues':
        sfx.playArmorHit(true);
        this.spawnRipple(lm.px, lm.py, '#fbbf24', 44, 2);
        this.spawnBurst(lm.px, lm.py, 18, ['#fef08a', '#fbbf24', '#f59e0b'], 0.95, -0.00065, true);
        break;
      case 'ore_railway':
        sfx.playArmorHit(false);
        this.forgeFlare = 1;
        this.world3d?.dispatchTrain();
        this.spawnRipple(lm.px, lm.py, '#fbbf24', 38, 2);
        this.spawnBurst(lm.px, lm.py, 16, ['#fef08a', '#f59e0b', '#fb923c'], 0.9, -0.0004, true);
        break;
      case 'canal_bridge':
        sfx.playShoot('ice');
        this.spawnRipple(lm.px, lm.py + 0.02, '#38bdf8', 46, 3);
        this.spawnBurst(lm.px, lm.py + 0.02, 16, ['#e0f2fe', '#67e8f9', '#2dd4bf'], 0.9, -0.00055, false);
        break;
      case 'waterwheel_sluice': {
        sfx.playShoot('ice');
        this.wheelBoost = 1;
        const wheel = this.world3d?.anchors.wheel ?? [0.655, 0.46];
        this.spawnRipple(wheel[0], wheel[1] + 0.03, '#67e8f9', 50, 3);
        this.spawnBurst(wheel[0], wheel[1] + 0.02, 20, ['#ffffff', '#bae6fd', '#38bdf8'], 1.1, -0.00075, false);
        break;
      }
      case 'quarry_mine':
        sfx.playArmorHit(true);
        this.quarryBoost = 1;
        this.spawnRipple(lm.px, lm.py, '#fbbf24', 42, 2);
        this.spawnBurst(lm.px, lm.py, 18, ['#fef08a', '#fbbf24', '#ea580c'], 0.95, -0.0006, true);
        break;
    }

    this.activeToast = {
      px: lm.px,
      py: lm.py,
      title: lm.name,
      subtitle: lm.whisper,
      accent: lm.accent,
      lightAccent: lm.lightAccent,
      age: 0,
      maxAge: 3.1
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
    // Hovering any stronghold (unlocked or locked) inspects its briefing / sealed preview in the docked panel
    if (this.hoveredCity) {
      return this.hoveredCity;
    }
    // Hovering a banner progress pip previews that chapter immediately
    if (this.hoveredBannerPipIdx >= 0 && this.bannerPipHits[this.hoveredBannerPipIdx]) {
      return this.bannerPipHits[this.hoveredBannerPipIdx].loc;
    }
    // If hovering over the active unlocked story card, maintain focus
    if (this.hoveredCard && this.activeCardRect && !this.activeCardRect.loc.locked) {
      return this.activeCardRect.loc;
    }
    // If the user explicitly focused a stronghold via a banner pip, keep showing it until reset
    if (this.inspectedCity) {
      return this.inspectedCity;
    }
    // Default when no location is hovered: present the highest unlocked playable chapter
    return this.getFrontierCity();
  }

  /** Boot (or reuse) the shared real-time 3D world; it forges itself incrementally over a few frames. */
  private initWorld3D() {
    this.world3d = SvartalfheimWorld3D.get(this.locations.map(l => [l.px, l.py] as [number, number]));
    this.worldAnchorsApplied = false;
  }

  /** Glue interactive landmarks to the real 3D geometry once the world has finished building. */
  private applyWorldAnchors() {
    if (!this.world3d || !this.world3d.ready || this.worldAnchorsApplied) return;
    this.worldAnchorsApplied = true;
    const anchorFor: Partial<Record<WorldLandmark['id'], string>> = {
      lava_vein: 'lava',
      mushroom_grove: 'mushroom',
      crystal_cavern: 'crystal',
      guardian_statues: 'statues',
      canal_bridge: 'canalBridge',
      waterwheel_sluice: 'sluice',
      quarry_mine: 'quarryRail'
    };
    for (const lm of this.landmarks) {
      const key = anchorFor[lm.id];
      const a = key ? this.world3d.anchors[key] : undefined;
      if (a) { lm.px = a[0]; lm.py = a[1]; }
    }
  }

  onThemeChanged = () => {
    // The 3D world cross-fades lighting, fog & water every frame from themeLightWeight.
    this.clearRenderCaches();
  };

  loadBackgrounds() {
    if (!this.world3d) this.initWorld3D();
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

  /** Crisp vector padlock glyph (replaces flat yellow OS emoji & giant center padlock) */
  private static drawMiniPadlockIcon(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    scale: number,
    strokeColor: string,
    fillColor: string
  ) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Shackle
    ctx.beginPath();
    ctx.arc(0, -2.4, 3.0, Math.PI, 0);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.65;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Lock body
    ctx.fillStyle = fillColor;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(-4.6, -1.8, 9.2, 7.6, 1.8);
    ctx.fill();
    ctx.stroke();

    // Keyhole dot
    ctx.fillStyle = strokeColor;
    ctx.beginPath();
    ctx.arc(0, 1.4, 1.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-0.55, 1.6, 1.1, 2.2);

    ctx.restore();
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
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (w > 0 && h > 0) this.clampTargetPan(w, h);
  };

  bindEvents() {
    this.canvas.addEventListener('mousemove', this.onMouseMove);
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    this.canvas.addEventListener('dblclick', this.onDoubleClick);
    this.canvas.addEventListener('click', this.onClick);
    this.canvas.addEventListener('mouseleave', this.onMouseLeave);
    window.addEventListener('mousemove', this.onWindowMouseMove);
    window.addEventListener('mouseup', this.onWindowMouseUp);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('resize', this.updateReturnBtnClearance);
    window.addEventListener('languagechange', this.updateReturnBtnClearance);
    window.addEventListener('ragnarok-theme-changed', this.onThemeChanged);
  }

  unbindEvents() {
    this.canvas.removeEventListener('mousemove', this.onMouseMove);
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.canvas.removeEventListener('dblclick', this.onDoubleClick);
    this.canvas.removeEventListener('click', this.onClick);
    this.canvas.removeEventListener('mouseleave', this.onMouseLeave);
    window.removeEventListener('mousemove', this.onWindowMouseMove);
    window.removeEventListener('mouseup', this.onWindowMouseUp);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('resize', this.updateReturnBtnClearance);
    window.removeEventListener('languagechange', this.updateReturnBtnClearance);
    window.removeEventListener('ragnarok-theme-changed', this.onThemeChanged);
  }

  onKeyDown = (e: KeyboardEvent) => {
    const foreignModal = document.getElementById('foreign-worlds-modal');
    if (foreignModal && !foreignModal.classList.contains('hidden')) return;
    const settingsModal = document.getElementById('settings-modal');
    if (settingsModal && !settingsModal.classList.contains('hidden')) return;
    const defenderModal = document.getElementById('defender-modal');
    if (defenderModal && !defenderModal.classList.contains('hidden')) return;

    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;

    if (e.key === 'Escape') {
      if (this.targetZoom > 1.04 || Math.abs(this.targetPanX) > 4 || Math.abs(this.targetPanY) > 4) {
        SoundManager.getInstance().playClick();
        this.resetCamera();
        this.inspectedCity = null;
        return;
      }
      if (this.onReturn) {
        SoundManager.getInstance().playClick();
        this.onReturn();
      }
      return;
    }

    if (w <= 0 || h <= 0) return;
    if (e.key === '+' || e.key === '=') {
      this.zoomAtPoint(this.targetZoom + 0.3, w * 0.5, h * 0.5, w, h);
    } else if (e.key === '-' || e.key === '_') {
      this.zoomAtPoint(this.targetZoom - 0.3, w * 0.5, h * 0.5, w, h);
    } else if (e.key === '0' || e.key === 'r' || e.key === 'R') {
      this.resetCamera();
      this.inspectedCity = null;
    } else if (this.targetZoom > 1.02) {
      const step = 75;
      if (e.key === 'ArrowLeft') { this.targetPanX += step; this.clampTargetPan(w, h); }
      else if (e.key === 'ArrowRight') { this.targetPanX -= step; this.clampTargetPan(w, h); }
      else if (e.key === 'ArrowUp') { this.targetPanY += step; this.clampTargetPan(w, h); }
      else if (e.key === 'ArrowDown') { this.targetPanY -= step; this.clampTargetPan(w, h); }
    }
  };

  onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (w <= 0 || h <= 0) return;
    const factor = e.deltaY < 0 ? 1.16 : 1 / 1.16;
    this.zoomAtPoint(this.targetZoom * factor, e.offsetX, e.offsetY, w, h);
    if (this.targetZoom <= 1.01) {
      this.inspectedCity = null;
    }
  };

  onMouseDown = (e: MouseEvent) => {
    if (e.button !== 0) return;
    const mx = e.offsetX;
    const my = e.offsetY;

    // Do not start a pan drag when clicking fixed screen-space HUD controls or unlocked card
    if (this.zoomControlRects) {
      const b = this.zoomControlRects.bar;
      if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) return;
    }
    if (this.activeCardRect && !this.activeCardRect.loc.locked) {
      const c = this.activeCardRect;
      if (mx >= c.x && mx <= c.x + c.w && my >= c.y && my <= c.y + c.h) return;
    }

    this.isDragging = true;
    this.dragMoved = false;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.dragOriginPanX = this.targetPanX;
    this.dragOriginPanY = this.targetPanY;
  };

  onWindowMouseMove = (e: MouseEvent) => {
    if (!this.isDragging) return;
    const dx = e.clientX - this.dragStartX;
    const dy = e.clientY - this.dragStartY;
    if (!this.dragMoved && Math.hypot(dx, dy) > 5) {
      this.dragMoved = true;
      this.canvas.style.cursor = 'grabbing';
    }
    if (this.dragMoved) {
      const w = this.canvas.clientWidth;
      const h = this.canvas.clientHeight;
      if (w > 0 && h > 0) {
        this.targetPanX = this.dragOriginPanX + dx;
        this.targetPanY = this.dragOriginPanY + dy;
        this.clampTargetPan(w, h);
      }
    }
  };

  onWindowMouseUp = () => {
    if (!this.isDragging) return;
    if (this.dragMoved) {
      this.suppressNextClick = true;
      setTimeout(() => { this.suppressNextClick = false; }, 40);
    }
    this.isDragging = false;
    this.dragMoved = false;
  };

  onDoubleClick = (e: MouseEvent) => {
    const mx = e.offsetX;
    const my = e.offsetY;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (w <= 0 || h <= 0) return;

    // Ignore double-click on fixed HUD controls or nodes
    if (this.hoveredCity || this.hoveredCard || this.hoveredZoomBtn || this.hoveredBannerPipIdx >= 0) return;

    SoundManager.getInstance().playClick();
    if (this.targetZoom < 1.35) {
      this.zoomAtPoint(1.65, mx, my, w, h);
    } else {
      this.resetCamera();
      this.inspectedCity = null;
    }
  };

  onMouseLeave = () => {
    this.hoveredCity = null;
    this.hoveredCard = false;
    this.hoveredReturn = false;
    this.hoveredLandmark = null;
    this.hoveredBannerPipIdx = -1;
    this.hoveredZoomBtn = null;
    this.pointerInside = false;
    this.lastHoveredCityId = null;
    if (!this.isDragging) {
      this.canvas.style.cursor = 'default';
    }
  };

  private hitTestScreenHUD(mx: number, my: number): boolean {
    this.hoveredZoomBtn = null;
    this.hoveredBannerPipIdx = -1;

    // 1. Bottom-right map zoom controls
    if (this.zoomControlRects) {
      const { out, reset, in: zin } = this.zoomControlRects;
      if (mx >= out.x && mx <= out.x + out.w && my >= out.y && my <= out.y + out.h) {
        this.hoveredZoomBtn = 'out';
        this.canvas.style.cursor = this.targetZoom > 1.02 ? 'pointer' : 'default';
        return true;
      }
      if (mx >= reset.x && mx <= reset.x + reset.w && my >= reset.y && my <= reset.y + reset.h) {
        this.hoveredZoomBtn = 'reset';
        this.canvas.style.cursor = this.targetZoom > 1.02 ? 'pointer' : 'default';
        return true;
      }
      if (mx >= zin.x && mx <= zin.x + zin.w && my >= zin.y && my <= zin.y + zin.h) {
        this.hoveredZoomBtn = 'in';
        this.canvas.style.cursor = this.targetZoom < 2.18 ? 'pointer' : 'default';
        return true;
      }
    }

    // 2. Top realm banner stronghold progress pips
    for (let i = 0; i < this.bannerPipHits.length; i++) {
      const pip = this.bannerPipHits[i];
      if (Math.hypot(mx - pip.x, my - pip.y) <= pip.r + 4) {
        this.hoveredBannerPipIdx = i;
        this.canvas.style.cursor = 'pointer';
        return true;
      }
    }

    // 3. Docked unlocked briefing card
    if (this.activeCardRect && !this.activeCardRect.loc.locked) {
      const { x, y, w: cw, h: ch } = this.activeCardRect;
      if (mx >= x && mx <= x + cw && my >= y && my <= y + ch) {
        this.hoveredCard = true;
        this.canvas.style.cursor = 'pointer';
        return true;
      }
    }

    return false;
  }

  onMouseMove = (e: MouseEvent) => {
    const mx = e.offsetX;
    const my = e.offsetY;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (w <= 0 || h <= 0) return;

    this.pointerScreenX = mx;
    this.pointerScreenY = my;
    this.pointerInside = true;

    if (this.isDragging && this.dragMoved) {
      this.canvas.style.cursor = 'grabbing';
      return;
    }

    this.hoveredCity = null;
    this.hoveredCard = false;
    this.hoveredReturn = false;
    this.hoveredLandmark = null;
    this.canvas.style.cursor = this.camZoom > 1.02 ? 'grab' : 'default';

    // 1. Check fixed screen-space HUD (zoom controls, banner pips, briefing card)
    if (this.hitTestScreenHUD(mx, my)) {
      this.lastHoveredCityId = null;
      return;
    }

    // Convert cursor into world-space coordinates for map nodes & interactive scenery
    const world = this.screenToWorld(mx, my, w, h);

    // 2. Check hover on unlocked location nodes
    for (const loc of this.locations) {
      if (loc.locked) continue;
      const pos = this.getNodeScreenPos(loc, w, h);
      if (Math.hypot(world.x - pos.x, world.y - pos.y) < loc.radius * 1.55) {
        this.hoveredCity = loc;
        this.canvas.style.cursor = 'pointer';
        break;
      }
    }

    // 3. Check hover on locked location nodes
    if (!this.hoveredCity) {
      for (const loc of this.locations) {
        if (!loc.locked) continue;
        const pos = this.getNodeScreenPos(loc, w, h);
        if (Math.hypot(world.x - pos.x, world.y - pos.y) < loc.radius * 1.45) {
          this.hoveredCity = loc;
          this.canvas.style.cursor = 'not-allowed';
          break;
        }
      }
    }

    // 4. Check hover on interactive painted world landmarks
    if (!this.hoveredCity) {
      const { dw, dh } = this.getMapTransform(w, h);
      const norm = this.screenToMapNorm(mx, my, w, h);
      for (const lm of this.landmarks) {
        const lmPt = this.projectMapPoint(lm.px, lm.py, w, h);
        const hitR = lm.radius * Math.min(dw, dh);
        if (Math.hypot(world.x - lmPt.x, world.y - lmPt.y) <= hitR) {
          this.hoveredLandmark = lm;
          this.canvas.style.cursor = 'pointer';
          break;
        }
      }
      if (!this.hoveredLandmark && this.isPointOnWater(norm.px, norm.py)) {
        this.canvas.style.cursor = this.camZoom > 1.02 ? 'grab' : 'pointer';
      }
    }

    // Audio chime on node hover change
    if (this.hoveredCity && this.hoveredCity.id !== this.lastHoveredCityId) {
      SoundManager.getInstance().playClick();
    }
    this.lastHoveredCityId = this.hoveredCity ? this.hoveredCity.id : null;
  };

  onClick = (e?: MouseEvent) => {
    if (this.suppressNextClick) return;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (w <= 0 || h <= 0) return;

    const mx = e ? e.offsetX : this.pointerScreenX;
    const my = e ? e.offsetY : this.pointerScreenY;

    // 1. Check bottom-right zoom controls
    if (this.zoomControlRects) {
      const { out, reset, in: zin } = this.zoomControlRects;
      if (mx >= out.x && mx <= out.x + out.w && my >= out.y && my <= out.y + out.h) {
        if (this.targetZoom > 1.02) {
          SoundManager.getInstance().playClick();
          this.zoomAtPoint(this.targetZoom - 0.35, w * 0.5, h * 0.5, w, h);
          if (this.targetZoom <= 1.02) this.inspectedCity = null;
        }
        return;
      }
      if (mx >= reset.x && mx <= reset.x + reset.w && my >= reset.y && my <= reset.y + reset.h) {
        if (this.targetZoom > 1.02 || Math.abs(this.targetPanX) > 2 || Math.abs(this.targetPanY) > 2) {
          SoundManager.getInstance().playClick();
          this.resetCamera();
          this.inspectedCity = null;
        }
        return;
      }
      if (mx >= zin.x && mx <= zin.x + zin.w && my >= zin.y && my <= zin.y + zin.h) {
        if (this.targetZoom < 2.18) {
          SoundManager.getInstance().playClick();
          this.zoomAtPoint(this.targetZoom + 0.35, w * 0.5, h * 0.5, w, h);
        }
        return;
      }
    }

    // 2. Check top realm banner stronghold progress pips (focus camera on stronghold!)
    for (let i = 0; i < this.bannerPipHits.length; i++) {
      const pip = this.bannerPipHits[i];
      if (Math.hypot(mx - pip.x, my - pip.y) <= pip.r + 5) {
        SoundManager.getInstance().playClick();
        this.focusOnLocation(pip.loc, w, h, 1.48);
        this.spawnRipple(pip.loc.px, pip.loc.py, pip.loc.gemColor, 44, 2);
        return;
      }
    }

    // 3. Check docked unlocked story briefing card CTA
    if (this.activeCardRect && !this.activeCardRect.loc.locked) {
      const { x, y, w: cw, h: ch, loc: cardLoc } = this.activeCardRect;
      if (mx >= x && mx <= x + cw && my >= y && my <= y + ch) {
        SoundManager.getInstance().playClick();
        this.onSelectCity(cardLoc.id);
        return;
      }
    }

    // 4. World-space hit test for strongholds
    const world = this.screenToWorld(mx, my, w, h);
    let targetCity: LocationNode | null = null;
    for (const loc of this.locations) {
      if (loc.locked) continue;
      const pos = this.getNodeScreenPos(loc, w, h);
      if (Math.hypot(world.x - pos.x, world.y - pos.y) < loc.radius * 1.55) {
        targetCity = loc;
        break;
      }
    }
    if (!targetCity) {
      for (const loc of this.locations) {
        if (!loc.locked) continue;
        const pos = this.getNodeScreenPos(loc, w, h);
        if (Math.hypot(world.x - pos.x, world.y - pos.y) < loc.radius * 1.45) {
          targetCity = loc;
          break;
        }
      }
    }

    if (targetCity) {
      if (targetCity.locked) {
        SoundManager.getInstance().playLocked();
        targetCity.shake = 12;
        const prereq = this.getPrerequisiteCity(targetCity);
        if (prereq) {
          this.prerequisiteHighlightId = prereq.id;
          this.prerequisiteHighlightTimer = 2.2;
          this.spawnRipple(prereq.px, prereq.py, '#fbbf24', 52, 2);
        }
        return;
      }
      SoundManager.getInstance().playClick();
      this.onSelectCity(targetCity.id);
      return;
    }

    // 5. Interactive painted world landmarks (lava, mushrooms, crystals, sentinel statues, railway, bridge)
    const { dw, dh } = this.getMapTransform(w, h);
    for (const lm of this.landmarks) {
      const lmPt = this.projectMapPoint(lm.px, lm.py, w, h);
      const hitR = lm.radius * Math.min(dw, dh);
      if (Math.hypot(world.x - lmPt.x, world.y - lmPt.y) <= hitR) {
        this.triggerLandmark(lm);
        return;
      }
    }

    // 6. Clicking anywhere on the glowing canal/river creates cyan water ripples + droplets; clicking stone gives subtle tap dust
    const norm = this.screenToMapNorm(mx, my, w, h);
    if (this.isPointOnWater(norm.px, norm.py)) {
      SoundManager.getInstance().playShoot('ice');
      this.spawnRipple(norm.px, norm.py, '#38bdf8', 42, 3);
      this.spawnBurst(norm.px, norm.py, 10, ['#e0f2fe', '#7dd3fc', '#38bdf8'], 0.75, -0.00045, false);
    } else {
      this.spawnRipple(norm.px, norm.py, '#fbbf24', 24, 1);
      this.spawnBurst(norm.px, norm.py, 6, ['#fef08a', '#d6b67c'], 0.55, -0.00025, false);
    }
    this.inspectedCity = null;
  };

  start() {
    this.isActive = true;
    this.isPaused = false;
    this.resetCamera();
    this.camZoom = 1;
    this.camPanX = 0;
    this.camPanY = 0;
    this.inspectedCity = null;
    this.activeToast = null;
    this.lastDrawTime = 0;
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
    const dt = this.lastDrawTime > 0 ? Math.min(0.05, Math.max(0.001, time - this.lastDrawTime)) : 0.016;
    this.lastDrawTime = time;

    const isLight = document.body.dataset.activeTheme === 'light';
    const targetWeight = isLight ? 1 : 0;
    this.themeLightWeight += (targetWeight - this.themeLightWeight) * 0.08;
    this.themeLightWeight = Math.max(0, Math.min(1, this.themeLightWeight));

    // Smoothly interpolate interactive camera zoom, pan & subtle 1x parallax drift
    const camLerp = 1 - Math.exp(-dt * 11);
    this.camZoom += (this.targetZoom - this.camZoom) * camLerp;
    if (Math.abs(this.targetZoom - this.camZoom) < 0.0008) this.camZoom = this.targetZoom;
    this.camPanX += (this.targetPanX - this.camPanX) * camLerp;
    this.camPanY += (this.targetPanY - this.camPanY) * camLerp;
    if (Math.abs(this.targetPanX - this.camPanX) < 0.15) this.camPanX = this.targetPanX;
    if (Math.abs(this.targetPanY - this.camPanY) < 0.15) this.camPanY = this.targetPanY;

    const targetParX = this.pointerInside && w > 0 ? ((0.5 - this.pointerScreenX / w) * 10) : 0;
    const targetParY = this.pointerInside && h > 0 ? ((0.5 - this.pointerScreenY / h) * 8) : 0;
    const parLerp = 1 - Math.exp(-dt * 4.5);
    this.parallaxX += (targetParX - this.parallaxX) * parLerp;
    this.parallaxY += (targetParY - this.parallaxY) * parLerp;

    if (this.prerequisiteHighlightTimer > 0) {
      this.prerequisiteHighlightTimer = Math.max(0, this.prerequisiteHighlightTimer - dt);
      if (this.prerequisiteHighlightTimer === 0) this.prerequisiteHighlightId = null;
    }

    // Update interactive world landmark hover/flare values & machinery surge decay
    for (const lm of this.landmarks) {
      const targetH = this.hoveredLandmark === lm ? 1 : 0;
      lm.hover += (targetH - lm.hover) * Math.min(1, dt * 10);
      if (lm.flare > 0) lm.flare = Math.max(0, lm.flare - dt * 0.85);
    }
    if (this.wheelBoost > 0) this.wheelBoost = Math.max(0, this.wheelBoost - dt * 0.35);
    if (this.forgeFlare > 0) this.forgeFlare = Math.max(0, this.forgeFlare - dt * 0.45);
    if (this.quarryBoost > 0) this.quarryBoost = Math.max(0, this.quarryBoost - dt * 0.40);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);

    // ── ENTER WORLD CAMERA (SMOOTH ZOOM, PAN & PARALLAX) ──
    const cam = this.getCameraOffset();
    const cx = w * 0.5;
    const cy = h * 0.5;
    const { dx: mapDx, dy: mapDy, dw: mapDw, dh: mapDh } = this.getMapTransform(w, h);
    const tau = Math.PI * 2;

    // ── 1. REAL-TIME 3D SVARTALFHEIM WORLD (camera-locked to every 2D overlay) ──
    if (!this.world3d) this.initWorld3D();
    const worldFrame = this.world3d
      ? this.world3d.render(
        { w, h, dpr, mapDw, zoom: cam.zoom, panX: cam.panX, panY: cam.panY, time, dt, light: this.themeLightWeight },
        {
          lavaFlare: this.landmarks[0]?.flare || 0,
          mushroomFlare: this.landmarks[1]?.flare || 0,
          crystalFlare: this.landmarks[2]?.flare || 0,
          statueFlare: this.landmarks[3]?.flare || 0,
          bridgeFlare: this.landmarks[5]?.flare || 0,
          wheelBoost: this.wheelBoost,
          forgeFlare: this.forgeFlare,
          quarryBoost: this.quarryBoost
        }
      )
      : null;
    const reveal = worldFrame && this.world3d ? this.world3d.reveal : 0;
    if (reveal < 1) this.drawWorldBackdrop(ctx, w, h, time, isLight, !this.world3d || this.world3d.ready);
    if (worldFrame && reveal > 0) {
      ctx.save();
      ctx.globalAlpha = reveal;
      ctx.drawImage(worldFrame, 0, 0, w, h);
      ctx.restore();
    }
    this.applyWorldAnchors();

    ctx.save();
    ctx.translate(cx + cam.panX, cy + cam.panY);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cx, -cy);

    // Subtle warm cursor lantern illuminating the cavern in Dark mode
    if (!isLight && this.pointerInside && !this.hoveredCard && !this.hoveredZoomBtn && this.hoveredBannerPipIdx < 0) {
      const gateSprite = MapMenu.getSoftGlowSprite('gate', 'rgba(251, 191, 36, 1)', 'rgba(217, 119, 6, 0.34)', 0.55);
      const worldCursor = this.screenToWorld(this.pointerScreenX, this.pointerScreenY, w, h);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.08;
      ctx.drawImage(gateSprite, worldCursor.x - 110, worldCursor.y - 110, 220, 220);
      ctx.restore();
    }

    // ── 5A. INTERACTIVE LANDMARK DISCOVERY GLINTS, RIPPLES & BURST PARTICLES ──
    this.drawLandmarkIndicators(ctx, w, h, time, isLight);
    this.drawRipples(ctx, mapDx, mapDy, mapDw, mapDh, dt);
    this.drawBurstParticles(ctx, mapDx, mapDy, mapDw, mapDh, dt);

    // ── 5B. DWARVEN CAMPAIGN WAYPOINT TRAIL ──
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

      // Extra golden highlight beacon when player clicks a locked node whose prerequisite is this stronghold
      if (this.prerequisiteHighlightId === loc.id && this.prerequisiteHighlightTimer > 0) {
        const pAlpha = Math.min(1, this.prerequisiteHighlightTimer) * (Math.sin(time * 9) * 0.25 + 0.75);
        ctx.save();
        ctx.beginPath();
        ctx.arc(lx, ly, r + 14 + Math.sin(time * 7) * 4, 0, tau);
        ctx.strokeStyle = isLight ? `rgba(217, 119, 6, ${0.85 * pAlpha})` : `rgba(253, 224, 71, ${0.9 * pAlpha})`;
        ctx.lineWidth = 3.2;
        ctx.stroke();
        ctx.restore();
      }

      // 6A. Grounded Isometric Stone Pedestal on terrain
      this.drawGroundedPedestal(ctx, lx, ly, r, loc, time, isLight);

      // 6B. Elevated 3D Crest Standard with Bespoke Handcrafted Vectors
      this.drawElevatedCrest(ctx, lx, ly, r, loc, time, isLight, isFrontier);

      // 6C. Integrated Dwarven Stone Name Plaque (edge-clamped inside viewport when at 1x)
      this.drawNamePlaque(ctx, lx, ly, r, loc, isLight, w, h);
    }

    // ── EXIT WORLD CAMERA TRANSFORM -> SCREEN-SPACE HUD OVERLAYS ──
    ctx.restore();

    // Screen-space cavern edge vignette & top HUD scrim (cached once per size/theme)
    this.drawScreenAtmosphere(ctx, w, h, isLight);

    // ── 6D. FLOATING INTERACTIVE LANDMARK WHISPER CALLOUT (SCREEN-SPACE CLAMPED) ──
    this.drawWorldToast(ctx, w, h, dt, isLight);

    // ── 7. DOCKED STORY BRIEFING / SEALED PREVIEW CARD (BOTTOM-LEFT SANCTUARY) ──
    const activeLoc = this.getActiveInspectedCity();
    if (activeLoc) {
      this.drawMissionIntelCard(ctx, activeLoc, w, h, isLight, time);
    } else {
      this.activeCardRect = null;
    }

    // ── 8. MAJESTIC DWARVEN REALM TITLE BANNER (WITH CLICKABLE STRONGHOLD PIPS) ──
    this.drawRealmBanner(ctx, w, isLight);

    // ── 9. COMPACT BOTTOM-RIGHT MAP ZOOM & RESET CONTROLS ──
    this.drawMapControls(ctx, w, h, isLight);
  }


  /** Cavern backdrop shown while the 3D world forges (and as a fallback without WebGL). */
  private drawWorldBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, isLight: boolean, loaded: boolean) {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.55, 0, w * 0.5, h * 0.55, Math.hypot(w, h) * 0.6);
    g.addColorStop(0, isLight ? '#cdb48c' : '#1a1714');
    g.addColorStop(1, isLight ? '#8f7653' : '#070605');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    if (loaded) return;
    // Gentle breathing forge-glow while the world is being built
    const glow = MapMenu.getSoftGlowSprite('gate', 'rgba(251, 191, 36, 1)', 'rgba(217, 119, 6, 0.34)', 0.55);
    ctx.save();
    ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
    ctx.globalAlpha = (isLight ? 0.12 : 0.1) * (0.7 + Math.sin(time * 2.4) * 0.3);
    const r = Math.min(w, h) * 0.45;
    ctx.drawImage(glow, w * 0.5 - r, h * 0.55 - r, r * 2, r * 2);
    ctx.restore();
  }

  private drawLandmarkIndicators(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, isLight: boolean) {
    const tau = Math.PI * 2;
    for (const lm of this.landmarks) {
      const pt = this.projectMapPoint(lm.px, lm.py, w, h);
      const accent = isLight ? lm.lightAccent : lm.accent;
      const idlePulse = Math.sin(time * 2.4 + lm.px * 14) * 0.5 + 0.5;

      // Subtle ambient shimmer dot so curious players notice interactive scenery without clutter
      ctx.save();
      const baseAlpha = (0.28 + idlePulse * 0.25) + lm.hover * 0.52 + lm.flare * 0.4;
      ctx.globalAlpha = Math.min(1, baseAlpha);

      if (lm.hover > 0.04 || lm.flare > 0.05) {
        const ringR = 13 + lm.hover * 7 + lm.flare * 8;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, ringR, 0, tau);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Small 4-point discovery spark diamond
      const s = 3.2 + idlePulse * 1.4 + lm.hover * 2.2;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y - s);
      ctx.lineTo(pt.x + s * 0.6, pt.y);
      ctx.lineTo(pt.x, pt.y + s);
      ctx.lineTo(pt.x - s * 0.6, pt.y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  private drawRipples(
    ctx: CanvasRenderingContext2D,
    mapDx: number,
    mapDy: number,
    mapDw: number,
    mapDh: number,
    dt: number
  ) {
    if (this.ripples.length === 0) return;
    const tau = Math.PI * 2;
    ctx.save();
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.age += dt;
      if (r.age >= r.maxAge) {
        this.ripples.splice(i, 1);
        continue;
      }
      const p = r.age / r.maxAge;
      const sx = mapDx + r.px * mapDw;
      const sy = mapDy + r.py * mapDh;
      for (let k = 0; k < r.rings; k++) {
        const kp = p - k * 0.16;
        if (kp <= 0 || kp >= 1) continue;
        const ease = 1 - (1 - kp) * (1 - kp);
        const rad = 4 + ease * r.maxRadius;
        ctx.globalAlpha = (1 - kp) * 0.72;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = Math.max(0.8, (1 - kp) * 2.2);
        ctx.beginPath();
        ctx.ellipse(sx, sy, rad, rad * 0.56, 0, 0, tau);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawBurstParticles(
    ctx: CanvasRenderingContext2D,
    mapDx: number,
    mapDy: number,
    mapDw: number,
    mapDh: number,
    dt: number
  ) {
    if (this.burstParticles.length === 0) return;
    const tau = Math.PI * 2;
    const step = dt * 60;
    ctx.save();
    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const p = this.burstParticles[i];
      p.age += dt;
      if (p.age >= p.maxAge) {
        this.burstParticles.splice(i, 1);
        continue;
      }
      p.px += p.vx * step;
      p.py += p.vy * step;
      p.vx *= 0.97;
      p.vy *= 0.97;
      const alpha = 1 - p.age / p.maxAge;
      const sx = mapDx + p.px * mapDw;
      const sy = mapDy + p.py * mapDh;
      if (p.glow) {
        const sprite = MapMenu.getEmberSprite(p.color);
        const dr = p.size * 3.0;
        ctx.globalAlpha = alpha * 0.88;
        ctx.drawImage(sprite, sx - dr, sy - dr, dr * 2, dr * 2);
      } else {
        ctx.globalAlpha = alpha * 0.85;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(sx, sy, p.size, 0, tau);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawWorldToast(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number, isLight: boolean) {
    const toast = this.activeToast;
    if (!toast) return;
    toast.age += dt;
    if (toast.age >= toast.maxAge) {
      this.activeToast = null;
      return;
    }

    const fadeIn = Math.min(1, toast.age / 0.18);
    const fadeOut = Math.min(1, (toast.maxAge - toast.age) / 0.45);
    const alpha = Math.min(fadeIn, fadeOut);
    const worldPt = this.projectMapPoint(toast.px, toast.py, w, h);
    const scr = this.worldToScreen(worldPt.x, worldPt.y, w, h);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 12px "Outfit", "Inter", sans-serif';
    const titleW = ctx.measureText(toast.title).width;
    ctx.font = '500 10.5px "Outfit", "Inter", sans-serif';
    const subW = ctx.measureText(toast.subtitle).width;

    const boxW = Math.ceil(Math.max(titleW, subW) + 26);
    const boxH = 42;
    const lift = (1 - fadeIn) * 8;
    const bx = Math.max(16, Math.min(w - boxW - 16, scr.x - boxW * 0.5));
    const by = Math.max(76, Math.min(h - boxH - 64, scr.y - boxH - 22 + lift));

    ctx.fillStyle = isLight ? 'rgba(255, 253, 246, 0.96)' : 'rgba(18, 13, 10, 0.94)';
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 9);
    ctx.fill();

    ctx.strokeStyle = isLight ? toast.lightAccent : toast.accent;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isLight ? toast.lightAccent : toast.accent;
    ctx.font = '700 12px "Outfit", "Inter", sans-serif';
    ctx.fillText(toast.title, bx + boxW * 0.5, by + 15);

    ctx.fillStyle = isLight ? '#451a03' : '#e7dcc8';
    ctx.font = '500 10.5px "Outfit", "Inter", sans-serif';
    ctx.fillText(toast.subtitle, bx + boxW * 0.5, by + 30);
    ctx.restore();
  }

  private drawMapControls(ctx: CanvasRenderingContext2D, w: number, h: number, isLight: boolean) {
    const barW = 132;
    const barH = 34;
    const bx = w - barW - 18;
    const by = h - barH - 18;
    const btnW = 34;
    const resetW = barW - btnW * 2;

    this.zoomControlRects = {
      bar: { x: bx, y: by, w: barW, h: barH },
      out: { x: bx, y: by, w: btnW, h: barH },
      reset: { x: bx + btnW, y: by, w: resetW, h: barH },
      in: { x: bx + btnW + resetW, y: by, w: btnW, h: barH }
    };

    const zoomPct = `${Math.round(this.camZoom * 100)}%`;
    const canZoomOut = this.targetZoom > 1.02;
    const canZoomIn = this.targetZoom < 2.18;

    ctx.save();
    // Forged dwarven pill container
    ctx.fillStyle = isLight ? 'rgba(255, 253, 246, 0.95)' : 'rgba(18, 13, 10, 0.94)';
    ctx.beginPath();
    ctx.roundRect(bx, by, barW, barH, 10);
    ctx.fill();

    ctx.strokeStyle = isLight ? 'rgba(180, 83, 9, 0.62)' : 'rgba(212, 175, 55, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Hover highlight fill on hovered sub-button
    if (this.hoveredZoomBtn) {
      const hr = this.zoomControlRects[this.hoveredZoomBtn];
      const active =
        (this.hoveredZoomBtn === 'out' && canZoomOut) ||
        (this.hoveredZoomBtn === 'reset' && canZoomOut) ||
        (this.hoveredZoomBtn === 'in' && canZoomIn);
      if (active) {
        ctx.fillStyle = isLight ? 'rgba(217, 119, 6, 0.16)' : 'rgba(251, 191, 36, 0.16)';
        ctx.beginPath();
        ctx.roundRect(hr.x + 2, hr.y + 2, hr.w - 4, hr.h - 4, 7);
        ctx.fill();
      }
    }

    // Subtle vertical dividers
    ctx.strokeStyle = isLight ? 'rgba(180, 83, 9, 0.25)' : 'rgba(212, 175, 55, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bx + btnW, by + 6);
    ctx.lineTo(bx + btnW, by + barH - 6);
    ctx.moveTo(bx + btnW + resetW, by + 6);
    ctx.lineTo(bx + btnW + resetW, by + barH - 6);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Zoom out (−)
    ctx.font = '700 16px "Outfit", sans-serif';
    ctx.fillStyle = canZoomOut
      ? (isLight ? '#78350f' : '#fef08a')
      : (isLight ? 'rgba(120, 53, 15, 0.32)' : 'rgba(214, 182, 124, 0.32)');
    ctx.fillText('−', bx + btnW * 0.5, by + barH * 0.5);

    // Live Zoom % / Reset
    ctx.font = '600 11.5px "Outfit", sans-serif';
    ctx.fillStyle = canZoomOut
      ? (isLight ? '#92400e' : '#fde68a')
      : (isLight ? '#57361a' : '#d6b67c');
    ctx.fillText(zoomPct, bx + btnW + resetW * 0.5, by + barH * 0.5 + 0.5);

    // Zoom in (+)
    ctx.font = '700 16px "Outfit", sans-serif';
    ctx.fillStyle = canZoomIn
      ? (isLight ? '#78350f' : '#fef08a')
      : (isLight ? 'rgba(120, 53, 15, 0.32)' : 'rgba(214, 182, 124, 0.32)');
    ctx.fillText('+', bx + btnW + resetW + btnW * 0.5, by + barH * 0.5);

    ctx.restore();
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
      'althjofs-wheel->andvaris-falls':   { cpx: 0.54, cpy: 0.67 },
      'andvaris-falls->ivaldis-workshop': { cpx: 0.51, cpy: 0.52 },
      'ivaldis-workshop->jarnsmida-quarry': { cpx: 0.63, cpy: 0.19 },
      'jarnsmida-quarry->dvalins-depths': { cpx: 0.93, cpy: 0.40 },
      'dvalins-depths->sindris-forge':    { cpx: 0.83, cpy: 0.72 },
      'sindris-forge->nidavellir':        { cpx: 0.45, cpy: 0.60 }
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

      // Offset slightly toward ground plinth level (+8px Y) so path connects pedestals cleanly
      const sy0 = p0.y + 8;
      const sy1 = p1.y + 8;
      const sy2 = p2.y + 8;

      const isUnlockedPath = !fromLoc.locked && !toLoc.locked;
      const isNextUnlockPath = !fromLoc.locked && toLoc.locked;
      const isEndpointHovered = this.hoveredCity === fromLoc || this.hoveredCity === toLoc;

      // 1. High-contrast cartographic backing casing so trails read clearly over both glowing rivers & rock
      ctx.save();
      ctx.setLineDash([]);
      ctx.strokeStyle = isUnlockedPath
        ? (isLight ? 'rgba(69, 26, 3, 0.42)' : 'rgba(8, 5, 3, 0.72)')
        : isNextUnlockPath
          ? (isLight ? 'rgba(69, 26, 3, 0.34)' : 'rgba(8, 5, 3, 0.65)')
          : (isLight ? `rgba(69, 26, 3, ${isEndpointHovered ? 0.34 : 0.22})` : `rgba(8, 5, 3, ${isEndpointHovered ? 0.62 : 0.46})`);
      ctx.lineWidth = isUnlockedPath ? 6.2 : isNextUnlockPath ? 5.2 : (isEndpointHovered ? 4.8 : 4.0);
      ctx.beginPath();
      ctx.moveTo(p0.x, sy0);
      ctx.quadraticCurveTo(p1.x, sy1, p2.x, sy2);
      ctx.stroke();
      ctx.restore();

      // 2. Forged Dwarven Waypoint Dash Line (layered soft glow, zero shadowBlur)
      ctx.save();
      if (isUnlockedPath) {
        ctx.setLineDash([9, 7]);
        ctx.lineDashOffset = -time * 16;
        ctx.beginPath();
        ctx.moveTo(p0.x, sy0);
        ctx.quadraticCurveTo(p1.x, sy1, p2.x, sy2);
        ctx.strokeStyle = isLight ? 'rgba(217, 119, 6, 0.34)' : 'rgba(251, 191, 36, 0.38)';
        ctx.lineWidth = isLight ? 6.4 : 7.8;
        ctx.stroke();
        ctx.strokeStyle = isLight ? '#b45309' : '#fbbf24';
        ctx.lineWidth = 2.7;
        ctx.stroke();
      } else if (isNextUnlockPath) {
        const nextPulse = Math.sin(time * 2.4) * 0.14 + 0.86;
        ctx.setLineDash([7, 8]);
        ctx.lineDashOffset = -time * 10;
        ctx.beginPath();
        ctx.moveTo(p0.x, sy0);
        ctx.quadraticCurveTo(p1.x, sy1, p2.x, sy2);
        ctx.strokeStyle = isLight
          ? `rgba(217, 119, 6, ${(isEndpointHovered ? 0.34 : 0.22) * nextPulse})`
          : `rgba(251, 191, 36, ${(isEndpointHovered ? 0.36 : 0.24) * nextPulse})`;
        ctx.lineWidth = isEndpointHovered ? 6.2 : 5.0;
        ctx.stroke();
        ctx.strokeStyle = isLight
          ? `rgba(180, 83, 9, ${(isEndpointHovered ? 0.92 : 0.76) * nextPulse})`
          : `rgba(251, 191, 36, ${(isEndpointHovered ? 0.90 : 0.70) * nextPulse})`;
        ctx.lineWidth = isEndpointHovered ? 2.6 : 2.2;
        ctx.stroke();
      } else {
        ctx.setLineDash([5, 8]);
        ctx.strokeStyle = isLight
          ? `rgba(104, 46, 12, ${isEndpointHovered ? 0.84 : 0.62})`
          : `rgba(231, 213, 185, ${isEndpointHovered ? 0.76 : 0.46})`;
        ctx.lineWidth = isEndpointHovered ? 2.4 : 2.0;
        ctx.beginPath();
        ctx.moveTo(p0.x, sy0);
        ctx.quadraticCurveTo(p1.x, sy1, p2.x, sy2);
        ctx.stroke();
      }
      ctx.restore();

      // 3. Subtle midpoint directional chevron marker along each campaign route segment
      {
        const mx = 0.25 * p0.x + 0.5 * p1.x + 0.25 * p2.x;
        const my = 0.25 * sy0 + 0.5 * sy1 + 0.25 * sy2;
        const tx = (p2.x - p0.x) * 0.5;
        const ty = (sy2 - sy0) * 0.5;
        const angle = Math.atan2(ty, tx);
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(angle);
        ctx.fillStyle = isUnlockedPath
          ? (isLight ? '#b45309' : '#fde047')
          : isNextUnlockPath
            ? (isLight ? '#b45309' : '#fbbf24')
            : (isLight ? `rgba(104, 46, 12, ${isEndpointHovered ? 0.88 : 0.64})` : `rgba(231, 213, 185, ${isEndpointHovered ? 0.82 : 0.50})`);
        ctx.strokeStyle = isLight ? 'rgba(255, 251, 235, 0.72)' : 'rgba(8, 5, 3, 0.80)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(5.0, 0);
        ctx.lineTo(-3.2, -3.6);
        ctx.lineTo(-1.4, 0);
        ctx.lineTo(-3.2, 3.6);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();
        ctx.restore();
      }

      // 4. Animated traveling forge-spark mote along unlocked & next-frontier campaign routes
      if (isUnlockedPath || isNextUnlockPath) {
        const speed = isUnlockedPath ? 0.36 : 0.24;
        const sparkT = ((time * speed + i * 0.27) % 1);
        const inv = 1 - sparkT;
        const sx = inv * inv * p0.x + 2 * inv * sparkT * p1.x + sparkT * sparkT * p2.x;
        const sy = inv * inv * sy0 + 2 * inv * sparkT * sy1 + sparkT * sparkT * sy2;
        const sparkSprite = MapMenu.getEmberSprite(isLight ? '#ea580c' : '#fef08a');
        ctx.save();
        ctx.globalAlpha = isUnlockedPath ? 0.95 : 0.65;
        ctx.drawImage(sparkSprite, sx - 9, sy - 9, 18, 18);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  private drawRealmBanner(ctx: CanvasRenderingContext2D, w: number, isLight: boolean) {
    const dpr = getEffectiveDpr();
    const realmSub = t('realm_svartalfheim');
    const worldTitle = t('world_svartalfheim');
    const totalCount = this.locations.length;
    const unlockedCount = this.locations.filter(l => !l.locked).length;
    const progressLabel = t('strongholds_unsealed')
      .replace('{unlocked}', String(unlockedCount))
      .replace('{total}', String(totalCount));
    const key = `${w}|${dpr}|${isLight ? 1 : 0}|${this.returnBtnClearance}|${realmSub}|${worldTitle}|${progressLabel}`;

    if (!this.cachedBanner || this.cachedBanner.key !== key) {
      // Reserve safe horizontal clearance for #return-from-map-btn (left) and .top-action-buttons (right)
      const leftSafe = this.returnBtnClearance;
      const rightSafe = Math.max(leftSafe + 280, w - 144);
      const maxSafeW = rightSafe - leftSafe;
      const bannerW = Math.min(500, Math.max(280, Math.min(maxSafeW, w - 340)));
      const bannerH = 52;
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

      // Banner drop shadow & forged dwarven slab backing (baked once with full shadowBlur)
      bctx.shadowColor = isLight ? 'rgba(120, 53, 15, 0.24)' : 'rgba(0, 0, 0, 0.82)';
      bctx.shadowBlur = 16;
      bctx.shadowOffsetY = 4;
      const slabGrad = bctx.createLinearGradient(bx, by, bx, by + bannerH);
      if (isLight) {
        slabGrad.addColorStop(0, 'rgba(255, 254, 248, 0.97)');
        slabGrad.addColorStop(1, 'rgba(254, 243, 199, 0.96)');
      } else {
        slabGrad.addColorStop(0, 'rgba(28, 21, 16, 0.96)');
        slabGrad.addColorStop(1, 'rgba(14, 10, 8, 0.97)');
      }
      bctx.fillStyle = slabGrad;
      bctx.beginPath();
      bctx.roundRect(bx, by, bannerW, bannerH, 12);
      bctx.fill();
      bctx.shadowBlur = 0;
      bctx.shadowOffsetY = 0;

      // Gold / Bronze filigree outer border + subtle inner hairline
      bctx.strokeStyle = isLight ? '#b45309' : '#d4af37';
      bctx.lineWidth = 1.6;
      bctx.stroke();

      bctx.strokeStyle = isLight ? 'rgba(180, 83, 9, 0.24)' : 'rgba(253, 224, 71, 0.20)';
      bctx.lineWidth = 0.9;
      bctx.beginPath();
      bctx.roundRect(bx + 3.5, by + 3.5, bannerW - 7, bannerH - 7, 9);
      bctx.stroke();

      // Corner Dwarven brass rivets
      bctx.fillStyle = isLight ? '#b45309' : '#f59e0b';
      for (const rx of [bx + 9, bx + bannerW - 9]) {
        for (const ry of [by + 9, by + bannerH - 9]) {
          bctx.beginPath();
          bctx.arc(rx, ry, 1.5, 0, Math.PI * 2);
          bctx.fill();
        }
      }

      const showProgress = bannerW >= 360;
      const titleAreaX = showProgress ? bx + 20 : bx + bannerW * 0.5;
      const titleMaxW = showProgress ? bannerW * 0.54 : bannerW - 36;

      // Left / Center: Mixed-case Stronghold Realm Title & Subtitle
      bctx.textAlign = showProgress ? 'left' : 'center';
      bctx.textBaseline = 'middle';
      bctx.fillStyle = isLight ? '#1c1917' : '#fef08a';
      bctx.font = '700 17px "Outfit", "Inter", sans-serif';
      bctx.fillText(worldTitle, titleAreaX, by + 20, titleMaxW);

      bctx.fillStyle = isLight ? '#92400e' : '#d6b67c';
      bctx.font = '600 11px "Outfit", "Inter", sans-serif';
      bctx.fillText(realmSub, titleAreaX, by + 37, titleMaxW);

      // Right: Campaign Progress Indicator (Strongholds Unsealed + 7 Pips)
      if (showProgress) {
        const rightEdge = bx + bannerW - 20;
        bctx.textAlign = 'right';
        bctx.fillStyle = isLight ? '#78350f' : '#fde68a';
        bctx.font = '600 11px "Outfit", "Inter", sans-serif';
        bctx.fillText(progressLabel, rightEdge, by + 19, bannerW * 0.4);

        const pipSpacing = 12;
        const pipsTotalW = (totalCount - 1) * pipSpacing;
        const pipStartX = rightEdge - pipsTotalW - 4;
        const pipY = by + 36;
        for (let p = 0; p < totalCount; p++) {
          const px = pipStartX + p * pipSpacing;
          const isLit = p < unlockedCount;
          bctx.beginPath();
          bctx.arc(px, pipY, isLit ? 3.4 : 2.6, 0, Math.PI * 2);
          if (isLit) {
            bctx.fillStyle = isLight ? '#d97706' : '#fbbf24';
            bctx.fill();
            bctx.strokeStyle = isLight ? '#78350f' : '#fef08a';
            bctx.lineWidth = 1;
            bctx.stroke();
          } else {
            bctx.fillStyle = isLight ? 'rgba(120, 53, 15, 0.22)' : 'rgba(214, 182, 124, 0.22)';
            bctx.fill();
            bctx.strokeStyle = isLight ? 'rgba(120, 53, 15, 0.45)' : 'rgba(214, 182, 124, 0.42)';
            bctx.lineWidth = 0.9;
            bctx.stroke();
          }
        }
      }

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

    // Record interactive screen-space hit targets for the 7 stronghold progress pips & draw hover ring
    const bannerX = cb.x + cb.pad;
    const bannerY = cb.y + cb.pad;
    const bannerW = cb.w - cb.pad * 2;
    this.bannerPipHits = [];
    if (bannerW >= 360) {
      const rightEdge = bannerX + bannerW - 20;
      const pipSpacing = 12;
      const pipsTotalW = (totalCount - 1) * pipSpacing;
      const pipStartX = rightEdge - pipsTotalW - 4;
      const pipY = bannerY + 36;
      for (let p = 0; p < totalCount; p++) {
        const loc = this.locations[p];
        if (!loc) continue;
        const px = pipStartX + p * pipSpacing;
        this.bannerPipHits.push({ x: px, y: pipY, r: 5.5, loc });
        if (this.hoveredBannerPipIdx === p || this.inspectedCity === loc) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(px, pipY, 6, 0, Math.PI * 2);
          ctx.strokeStyle = isLight ? '#b45309' : '#fef08a';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.restore();
        }
      }
    }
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

    // 2. Outer Heavy Dwarven Medallion Frame (radiant brass for unlocked, weathered bronze-iron for locked)
    sctx.beginPath();
    sctx.arc(half, half, r + 4, 0, Math.PI * 2);
    sctx.fillStyle = loc.locked
      ? (isLight ? '#dfd0b8' : '#191411')
      : (isLight ? '#f3e5c7' : '#241911');
    sctx.fill();
    sctx.strokeStyle = loc.locked
      ? (isLight ? '#9a7b56' : '#8a7253')
      : (isLight ? '#b45309' : '#e5be53');
    sctx.lineWidth = loc.locked ? 2.0 : 2.6;
    sctx.shadowColor = loc.locked
      ? (isLight ? 'rgba(69, 26, 3, 0.25)' : 'rgba(0, 0, 0, 0.7)')
      : activeGemColor;
    sctx.shadowBlur = isFrontier && !loc.locked ? 13 : (loc.locked ? 4 : 8);
    sctx.stroke();
    sctx.shadowBlur = 0;

    // Decorative Dwarven Rivets / Corner Clamps at 8 points
    sctx.fillStyle = loc.locked
      ? (isLight ? '#8c6d4a' : '#9c8364')
      : (isLight ? '#b45309' : '#fbbf24');
    for (let rv = 0; rv < 8; rv++) {
      const rva = (rv * Math.PI * 2) / 8;
      const rvx = half + Math.cos(rva) * (r + 4);
      const rvy = half + Math.sin(rva) * (r + 4);
      sctx.beginPath();
      sctx.arc(rvx, rvy, loc.locked ? 1.5 : 1.9, 0, Math.PI * 2);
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
    if (loc.locked) sctx.globalAlpha = 0.88;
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
    if (loc.locked) {
      // Gentle weathered veil keeps handcrafted crest artwork clearly visible while subduing locked nodes
      sctx.globalAlpha = 1;
      sctx.fillStyle = isLight ? 'rgba(69, 39, 14, 0.14)' : 'rgba(12, 9, 7, 0.30)';
      sctx.fillRect(0, 0, size, size);
    }
    sctx.restore();

    const entry = { canvas: off, size, hasStaticInterior };
    this.cachedCrestBaseSprites.set(key, entry);
    return entry;
  }

  private getWaypointBadgeSprite(text: string, locked: boolean, isLight: boolean, dpr: number) {
    const key = `${text}|${locked ? 1 : 0}|${isLight ? 1 : 0}|${dpr}`;
    const existing = this.cachedBadgeSprites.get(key);
    if (existing) return existing;

    this.ctx.save();
    this.ctx.font = '600 9.5px "Outfit", "Inter", sans-serif';
    const textW = Math.ceil(this.ctx.measureText(text).width);
    this.ctx.restore();

    const iconSlot = locked ? 12 : 0;
    const badgeW = Math.max(52, textW + 14 + iconSlot);
    const badgeH = 18;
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
      bctx.fillStyle = isLight ? 'rgba(255, 252, 242, 0.95)' : 'rgba(22, 16, 12, 0.94)';
      bctx.beginPath();
      bctx.roundRect(-badgeW * 0.5, -badgeH * 0.5, badgeW, badgeH, 9);
      bctx.fill();
      bctx.strokeStyle = isLight ? 'rgba(146, 64, 14, 0.62)' : 'rgba(180, 142, 82, 0.72)';
      bctx.lineWidth = 1.15;
      bctx.stroke();

      const contentW = iconSlot + textW;
      const startX = -contentW * 0.5;
      MapMenu.drawMiniPadlockIcon(
        bctx,
        startX + 4.5,
        0.4,
        0.72,
        isLight ? '#92400e' : '#e5c17b',
        isLight ? '#f59e0b' : '#785626'
      );

      bctx.font = '600 9.5px "Outfit", "Inter", sans-serif';
      bctx.textAlign = 'left';
      bctx.textBaseline = 'middle';
      bctx.fillStyle = isLight ? '#78350f' : '#e7d5b5';
      bctx.fillText(text, startX + iconSlot, 0.5);
    } else {
      bctx.fillStyle = isLight ? 'rgba(236, 253, 245, 0.96)' : 'rgba(12, 28, 22, 0.95)';
      bctx.beginPath();
      bctx.roundRect(-badgeW * 0.5, -badgeH * 0.5, badgeW, badgeH, 9);
      bctx.fill();
      bctx.strokeStyle = isLight ? '#0f766e' : '#2dd4bf';
      bctx.lineWidth = 1.2;
      bctx.stroke();

      bctx.font = '600 9.5px "Outfit", "Inter", sans-serif';
      bctx.textAlign = 'center';
      bctx.textBaseline = 'middle';
      bctx.fillStyle = isLight ? '#115e59' : '#99f6e4';
      bctx.fillText(text, 0, 0.5);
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

    // Visual hierarchy: active playable strongholds stand prominently; locked nodes stay sleek & refined
    const nodeScale = loc.locked ? (0.86 + loc.hover * 0.10) : (1.0 + loc.hover * 0.06);
    const visualR = r * nodeScale;

    // Vertical tactile floating lift on hover and idle
    const floatY = -loc.hover * 9 + Math.sin(time * 2.2 + loc.px * 10) * (loc.locked ? 1.6 : 2.6);
    const cy = ly + floatY;

    // Intermediate contact shadow between floating crest and plinth
    ctx.beginPath();
    ctx.ellipse(lx, ly + 3 + loc.hover * 2, (visualR - 2) * 1.05, (visualR - 2) * 0.35, 0, 0, Math.PI * 2);
    ctx.fillStyle = isLight ? 'rgba(69, 26, 3, 0.28)' : 'rgba(0, 0, 0, 0.42)';
    ctx.fill();

    // Soft ambient beacon ring on the active playable Frontier stronghold so the player's eye locks right onto it
    if (isFrontier && !loc.locked) {
      const frontierPulse = Math.sin(time * 2.8) * 0.18 + 0.82;
      ctx.save();
      ctx.translate(lx, cy);
      ctx.rotate(time * 0.25);
      ctx.beginPath();
      ctx.arc(0, 0, visualR + 10, 0, Math.PI * 2);
      ctx.strokeStyle = isLight
        ? `rgba(180, 83, 9, ${0.42 * frontierPulse})`
        : `rgba(251, 191, 36, ${0.48 * frontierPulse})`;
      ctx.setLineDash([6, 8]);
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    // 1. Rotating Elder Futhark Reticle on Hover + Soft Outer Hover Halo (zero shadowBlur)
    if (loc.hover > 0.05) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(lx, cy, visualR + 4, 0, Math.PI * 2);
      ctx.strokeStyle = loc.locked ? (isLight ? '#b45309' : '#d4af37') : activeGemColor;
      ctx.globalAlpha = loc.hover * (loc.locked ? 0.24 : 0.34);
      ctx.lineWidth = 9 + loc.hover * 5;
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(lx, cy);
      ctx.rotate(time * 0.65);
      const reticleR = visualR + 14 + loc.hover * 4;
      ctx.beginPath();
      ctx.arc(0, 0, reticleR, 0, Math.PI * 2);
      ctx.strokeStyle = loc.locked ? (isLight ? '#b45309' : '#d6b67c') : activeGemColor;
      ctx.globalAlpha = loc.hover * 0.85;
      ctx.setLineDash([7, 10]);
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Outer runic markers: LOKA for locked, Elder Futhark for active
      const runeSymbols = loc.locked ? ['ᛚ','ᛟ','ᚲ','ᚨ','ᛚ','ᛟ','ᚲ','ᚨ'] : ['ᚠ','ᚢ','ᚦ','ᚨ','ᚱ','ᚲ','ᚷ','ᚹ'];
      ctx.font = 'bold 9.5px "Segoe UI Historic", "Segoe UI Symbol", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.setLineDash([]);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = isLight ? 'rgba(255, 251, 235, 0.9)' : 'rgba(10, 6, 4, 0.85)';
      ctx.fillStyle = loc.locked ? (isLight ? '#92400e' : '#e5c17b') : activeGemColor;
      for (let ri = 0; ri < runeSymbols.length; ri++) {
        const ra = (ri * Math.PI * 2) / runeSymbols.length;
        const rx = Math.cos(ra) * (reticleR + 7);
        const ry = Math.sin(ra) * (reticleR + 7);
        ctx.strokeText(runeSymbols[ri], rx, ry);
        ctx.fillText(runeSymbols[ri], rx, ry);
      }
      ctx.restore();
    }

    // 2 & 3. Cached Outer Heavy Dwarven Medallion Frame + Core Gradient (+ static interior), scaled cleanly
    ctx.save();
    ctx.translate(lx, cy);
    ctx.scale(nodeScale, nodeScale);

    const crestBase = this.getCrestBaseSprite(loc, r, isLight, isFrontier, dpr);
    ctx.drawImage(crestBase.canvas, -crestBase.size * 0.5, -crestBase.size * 0.5, crestBase.size, crestBase.size);

    if (!crestBase.hasStaticInterior) {
      if (loc.locked) {
        ctx.globalAlpha = 0.72;
      }

      switch (loc.id) {
        case 'sindris-forge':
          this.drawSindriForgeCrest(ctx, 0, 0, r, time, loc.hover, isLight);
          break;
        case 'andvaris-falls':
          this.drawAndvariFallsCrest(ctx, 0, 0, r, time, loc.hover, isLight);
          break;
        case 'althjofs-wheel':
          this.drawAlthjofsWheelCrest(ctx, 0, 0, r, time, loc.hover, isLight);
          break;
        case 'dvalins-depths':
          this.drawDvalinsDepthsCrest(ctx, 0, 0, r, time, loc.hover, isLight);
          break;
        case 'ivaldis-workshop':
          this.drawIvaldiWorkshopCrest(ctx, 0, 0, r, time, loc.hover, isLight);
          break;
        default:
          break;
      }

      if (loc.locked) {
        ctx.globalAlpha = 1.0;
      }
    }

    // Inner gold / weathered bronze hairline bezel ring
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = loc.locked
      ? (isLight ? '#8c6d4a' : '#9c8364')
      : (isLight ? '#92400e' : '#e5be53');
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.restore();

    // 4. Waypoint Beacon: Frontier diamond, Secured badge, or sleek vector-lock Level badge
    if (loc.locked) {
      const lockY = cy - visualR - 14;
      const badge = this.getWaypointBadgeSprite(`${t('level_abbr')} ${loc.level}`, true, isLight, dpr);
      ctx.drawImage(badge.canvas, lx - badge.w * 0.5, lockY - badge.h * 0.5, badge.w, badge.h);
    } else if (isFrontier) {
      // Active Campaign Frontier Beacon: Pulsing Golden Battle Diamond
      const beaconY = cy - visualR - 15;
      const beaconPulse = Math.sin(time * 3.5 + loc.px * 8) * 0.25 + 0.75;
      ctx.save();
      ctx.translate(lx, beaconY);
      ctx.scale(1 + loc.hover * 0.25, 1 + loc.hover * 0.25);

      // Glow halo
      ctx.beginPath();
      ctx.arc(0, 0, 10 * beaconPulse, 0, Math.PI * 2);
      ctx.fillStyle = isLight
        ? `rgba(217, 119, 6, ${0.38 * beaconPulse + loc.hover * 0.28})`
        : `rgba(245, 158, 11, ${0.48 * beaconPulse + loc.hover * 0.3})`;
      ctx.fill();

      // Golden Diamond
      ctx.beginPath();
      ctx.moveTo(0, -7.5);
      ctx.lineTo(6.5, 0);
      ctx.lineTo(0, 7.5);
      ctx.lineTo(-6.5, 0);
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
      const badgeY = cy - visualR - 14;
      const badge = this.getWaypointBadgeSprite(`✦ ${t('level_abbr')} ${loc.level}`, false, isLight, dpr);
      ctx.drawImage(badge.canvas, lx - badge.w * 0.5, badgeY - badge.h * 0.5, badge.w, badge.h);
    }

    ctx.restore();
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
    this.ctx.font = '700 12.5px "Outfit", "Inter", sans-serif';
    const nameW = this.ctx.measureText(locName).width;
    this.ctx.font = '600 9.5px "Outfit", "Inter", sans-serif';
    const subW = this.ctx.measureText(subText).width;
    this.ctx.restore();

    const plaqueW = Math.max(122, Math.ceil(Math.max(nameW, subW) + 26));
    const plaqueH = 34;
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
    pctx.fillStyle = isLight ? 'rgba(120, 53, 15, 0.22)' : 'rgba(0, 0, 0, 0.68)';
    pctx.beginPath();
    pctx.roundRect(px + 1.5, py + 2, plaqueW, plaqueH, 7);
    pctx.fill();

    // Plaque Backing Slate (distinct contrast between playable unlocked vs muted locked stone)
    pctx.beginPath();
    pctx.roundRect(px, py, plaqueW, plaqueH, 7);
    const pGrad = pctx.createLinearGradient(px, py, px, py + plaqueH);
    if (isLight) {
      if (loc.locked) {
        pGrad.addColorStop(0, 'rgba(255, 253, 245, 0.94)');
        pGrad.addColorStop(1, 'rgba(247, 234, 206, 0.95)');
      } else {
        pGrad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
        pGrad.addColorStop(1, 'rgba(254, 243, 199, 0.99)');
      }
    } else {
      if (loc.locked) {
        pGrad.addColorStop(0, 'rgba(24, 19, 15, 0.92)');
        pGrad.addColorStop(1, 'rgba(13, 10, 8, 0.95)');
      } else {
        pGrad.addColorStop(0, 'rgba(34, 24, 16, 0.96)');
        pGrad.addColorStop(1, 'rgba(15, 10, 7, 0.98)');
      }
    }
    pctx.fillStyle = pGrad;
    pctx.fill();

    pctx.strokeStyle = isLight
      ? (loc.locked ? 'rgba(146, 64, 14, 0.50)' : '#d97706')
      : (loc.locked ? 'rgba(166, 134, 86, 0.55)' : '#e5be53');
    pctx.lineWidth = loc.locked ? 1.15 : 1.45;
    pctx.stroke();

    pctx.fillStyle = isLight
      ? (loc.locked ? 'rgba(146, 64, 14, 0.55)' : '#b45309')
      : (loc.locked ? 'rgba(180, 142, 82, 0.65)' : '#fbbf24');
    for (const rx of [px + 5.5, px + plaqueW - 5.5]) {
      for (const ry of [py + 5.5, py + plaqueH - 5.5]) {
        pctx.beginPath();
        pctx.arc(rx, ry, 1.15, 0, Math.PI * 2);
        pctx.fill();
      }
    }

    pctx.textAlign = 'center';
    pctx.textBaseline = 'middle';
    pctx.fillStyle = isLight
      ? (loc.locked ? '#57361a' : '#1c1917')
      : (loc.locked ? '#e7dcc8' : '#fef08a');
    pctx.font = '700 12.5px "Outfit", "Inter", sans-serif';
    if (!isLight) {
      pctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
      pctx.shadowBlur = 3;
    }
    pctx.fillText(locName, centerX, py + 12);

    pctx.fillStyle = isLight
      ? (loc.locked ? '#92400e' : '#0f766e')
      : (loc.locked ? '#bfa783' : '#5eead4');
    pctx.font = '600 9.5px "Outfit", "Inter", sans-serif';
    pctx.shadowBlur = 0;
    pctx.fillText(subText, centerX, py + 24.5);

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
      ? `${this.getLocalizedChapter(loc)} · ${t('locked')}`
      : `✦ ${t('level')} ${loc.level} · ${t('unlocked')}`;
    const sprite = this.getNamePlaqueSprite(loc, locName, subText, isLight, getEffectiveDpr());
    const plaqueW = sprite.plaqueW;
    const plaqueH = sprite.plaqueH;
    const px = Math.max(12, Math.min(canvasW - plaqueW - 12, lx - plaqueW * 0.5));
    const py = Math.max(12, Math.min(canvasH - plaqueH - 10, ly + (loc.locked ? 22 : 26)));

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
    ctx.beginPath();
    ctx.roundRect(-plaqueW * 0.5, -plaqueH * 0.5, plaqueW, plaqueH, 7);
    ctx.strokeStyle = loc.locked
      ? (isLight ? `rgba(146, 64, 14, ${0.28 * loc.hover})` : `rgba(198, 162, 102, ${0.32 * loc.hover})`)
      : (isLight ? `rgba(217, 119, 6, ${0.35 * loc.hover})` : `rgba(212, 175, 55, ${0.42 * loc.hover})`);
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.strokeStyle = loc.locked
      ? (isLight ? '#92400e' : '#d6b67c')
      : (isLight ? '#b45309' : '#fde047');
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  // ── DOCKED STORY CHAPTER BRIEFING / SEALED STRONGHOLD CARD (BOTTOM-LEFT SANCTUARY, CACHED BODY) ──
  drawMissionIntelCard(ctx: CanvasRenderingContext2D, loc: LocationNode, w: number, h: number, isLight: boolean, time: number) {
    const dpr = getEffectiveDpr();
    const cardW = Math.round(Math.min(390, Math.max(296, Math.min(w * 0.285, w - 40))));
    const locName = this.getLocalizedLocName(loc);
    const locChapter = this.getLocalizedChapter(loc);
    const locDesc = this.getLocalizedDesc(loc);
    const locObjective = this.getLocalizedObjective(loc);
    const locSubtitle = this.getLocalizedSubtitle(loc);
    const locThreat = this.getLocalizedThreat(loc);
    const mandateTitle = t('defense_mandate');
    const levelLabel = t('level');
    const prevCity = loc.locked ? this.getPrerequisiteCity(loc) : null;
    const sealedMsg = loc.locked
      ? (prevCity
          ? t('sealed_prerequisite').replace('{city}', this.getLocalizedLocName(prevCity))
          : t('locked'))
      : '';

    const cardKey = `${loc.id}|${loc.locked ? 1 : 0}|${cardW}|${dpr}|${isLight ? 1 : 0}|${locName}|${locChapter}|${locDesc}|${locObjective}|${locSubtitle}|${locThreat}|${mandateTitle}|${levelLabel}|${sealedMsg}`;
    if (!this.cachedCard || this.cachedCard.key !== cardKey) {
      const activeGemColor = isLight ? (loc.lightGemColor || '#b45309') : loc.gemColor;
      const pad = 32;

      ctx.save();
      ctx.font = '12px "Outfit", "Inter", sans-serif';
      const textH = this.measureWrappedTextHeight(ctx, locDesc, cardW - 40, 16.5, 6);
      ctx.font = '500 11px "Outfit", "Inter", sans-serif';
      const objH = loc.locked
        ? 0
        : this.measureWrappedTextHeight(ctx, locObjective, cardW - 56, 15, 0);
      ctx.restore();

      const headerTopOffset = 78;
      const boxH = loc.locked ? 0 : Math.max(44, 26 + objH);
      const footerH = 38;
      const cardH = loc.locked
        ? Math.ceil(Math.max(198, headerTopOffset + textH + 14 + footerH + 16))
        : Math.ceil(Math.max(264, headerTopOffset + textH + 10 + boxH + 12 + footerH + 16));

      const off = document.createElement('canvas');
      off.width = Math.max(1, Math.ceil((cardW + pad * 2) * dpr));
      off.height = Math.max(1, Math.ceil((cardH + pad * 2) * dpr));
      const cctx = off.getContext('2d')!;
      cctx.scale(dpr, dpr);

      const cx = pad;
      const cy = pad;

      // 1. Deep Atmospheric Drop Shadow (baked once)
      cctx.shadowColor = isLight ? 'rgba(120, 53, 15, 0.28)' : 'rgba(0, 0, 0, 0.88)';
      cctx.shadowBlur = 22;
      cctx.shadowOffsetX = 0;
      cctx.shadowOffsetY = 6;
      cctx.fillStyle = isLight ? '#fefce8' : 'rgba(10, 8, 7, 0.96)';
      cctx.beginPath();
      cctx.roundRect(cx, cy, cardW, cardH, 14);
      cctx.fill();
      cctx.shadowBlur = 0;
      cctx.shadowOffsetY = 0;

      // 2. Card Background Slab: Obsidian Granite or Sunlit Antique Parchment
      const cardGrad = cctx.createLinearGradient(cx, cy, cx, cy + cardH);
      if (isLight) {
        if (loc.locked) {
          cardGrad.addColorStop(0, 'rgba(255, 253, 246, 0.97)');
          cardGrad.addColorStop(1, 'rgba(246, 232, 202, 0.97)');
        } else {
          cardGrad.addColorStop(0, 'rgba(255, 254, 248, 0.98)');
          cardGrad.addColorStop(0.55, 'rgba(254, 246, 214, 0.98)');
          cardGrad.addColorStop(1, 'rgba(253, 232, 180, 0.98)');
        }
      } else {
        if (loc.locked) {
          cardGrad.addColorStop(0, 'rgba(24, 19, 16, 0.96)');
          cardGrad.addColorStop(1, 'rgba(12, 9, 7, 0.97)');
        } else {
          cardGrad.addColorStop(0, 'rgba(28, 21, 16, 0.96)');
          cardGrad.addColorStop(0.6, 'rgba(18, 13, 10, 0.97)');
          cardGrad.addColorStop(1, 'rgba(11, 8, 6, 0.98)');
        }
      }
      cctx.fillStyle = cardGrad;
      cctx.beginPath();
      cctx.roundRect(cx, cy, cardW, cardH, 14);
      cctx.fill();

      // 3. Forged Dwarven Border + Inner Filigree Hairline
      const borderColor = loc.locked
        ? (isLight ? 'rgba(146, 64, 14, 0.58)' : 'rgba(180, 142, 82, 0.65)')
        : (isLight ? '#b45309' : '#d4af37');
      cctx.lineWidth = 1.8;
      cctx.strokeStyle = borderColor;
      if (!loc.locked) {
        cctx.shadowColor = activeGemColor || borderColor;
        cctx.shadowBlur = 9;
      }
      cctx.stroke();
      cctx.shadowBlur = 0;

      cctx.lineWidth = 0.85;
      cctx.strokeStyle = isLight ? 'rgba(180, 83, 9, 0.24)' : 'rgba(212, 175, 55, 0.24)';
      cctx.beginPath();
      cctx.roundRect(cx + 5, cy + 5, cardW - 10, cardH - 10, 10);
      cctx.stroke();

      // Subtle forged corner rivets
      cctx.fillStyle = loc.locked
        ? (isLight ? 'rgba(146, 64, 14, 0.55)' : 'rgba(198, 162, 102, 0.65)')
        : (isLight ? '#b45309' : '#f59e0b');
      for (const rx of [cx + 11, cx + cardW - 11]) {
        for (const ry of [cy + 11, cy + cardH - 11]) {
          cctx.beginPath();
          cctx.arc(rx, ry, 1.5, 0, Math.PI * 2);
          cctx.fill();
        }
      }

      // 4A. Top Eyebrow Row (Mixed-case Outfit, no all-caps)
      cctx.textAlign = 'left';
      cctx.textBaseline = 'middle';
      cctx.fillStyle = loc.locked
        ? (isLight ? '#92400e' : '#cbb082')
        : (isLight ? '#b45309' : '#fbbf24');
      cctx.font = '700 11px "Outfit", "Inter", sans-serif';
      cctx.fillText(`✦ ${locChapter}`, cx + 20, cy + 21);

      const threatColors: Record<LocationNode['threat'], { dark: string; light: string }> = {
        Normal:    { dark: '#2dd4bf', light: '#0f766e' },
        Hard:      { dark: '#fbbf24', light: '#b45309' },
        Extreme:   { dark: '#fb923c', light: '#c2410c' },
        Nightmare: { dark: '#f87171', light: '#b91c1c' }
      };
      const threatTint = threatColors[loc.threat] || threatColors.Normal;
      const pillLabel = `${levelLabel} ${loc.level} · ${locThreat}`;
      cctx.font = '600 10px "Outfit", "Inter", sans-serif';
      const pillW = cctx.measureText(pillLabel).width + 16;
      const pillX = cx + cardW - 20 - pillW;
      const pillY = cy + 12;
      cctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.78)' : 'rgba(255, 255, 255, 0.06)';
      cctx.beginPath();
      cctx.roundRect(pillX, pillY, pillW, 18, 9);
      cctx.fill();
      cctx.strokeStyle = isLight ? threatTint.light : threatTint.dark;
      cctx.lineWidth = 0.95;
      cctx.stroke();
      cctx.textAlign = 'center';
      cctx.fillStyle = isLight ? threatTint.light : threatTint.dark;
      cctx.fillText(pillLabel, pillX + pillW * 0.5, pillY + 9.5);

      // 4B. Stronghold Title Row (Mixed-case Bold Outfit)
      cctx.textAlign = 'left';
      cctx.textBaseline = 'alphabetic';
      const maxTitleW = cardW - 40;
      let titleFontSize = 20;
      cctx.font = `700 ${titleFontSize}px "Outfit", "Inter", sans-serif`;
      while (titleFontSize > 14 && cctx.measureText(locName).width > maxTitleW) {
        titleFontSize -= 0.5;
        cctx.font = `700 ${titleFontSize}px "Outfit", "Inter", sans-serif`;
      }
      cctx.fillStyle = isLight ? '#1c1917' : '#ffffff';
      cctx.fillText(locName, cx + 20, cy + 45);

      // 4C. Subtitle Line
      cctx.fillStyle = isLight ? '#78350f' : 'rgba(253, 230, 138, 0.78)';
      cctx.font = '500 11px "Outfit", "Inter", sans-serif';
      cctx.fillText(locSubtitle, cx + 20, cy + 60, maxTitleW);

      // 5. Clean Gold Divider Line
      const divY = cy + 68;
      const divGrad = cctx.createLinearGradient(cx + 20, divY, cx + cardW - 20, divY);
      divGrad.addColorStop(0, 'rgba(212, 175, 55, 0.08)');
      divGrad.addColorStop(0.5, isLight ? 'rgba(180, 83, 9, 0.55)' : 'rgba(212, 175, 55, 0.65)');
      divGrad.addColorStop(1, 'rgba(212, 175, 55, 0.08)');
      cctx.strokeStyle = divGrad;
      cctx.lineWidth = 1;
      cctx.beginPath();
      cctx.moveTo(cx + 20, divY);
      cctx.lineTo(cx + cardW - 20, divY);
      cctx.stroke();

      // 6. Lore Narrative
      cctx.textAlign = 'left';
      cctx.fillStyle = isLight ? '#451a03' : '#f3e7d3';
      cctx.font = '12px "Outfit", "Inter", sans-serif';
      const textEndY = this.drawWrappedText(cctx, locDesc, cx + 20, cy + headerTopOffset + 4, cardW - 40, 16.5, 6);

      const boxRelY = (textEndY - cy) + 10;

      if (!loc.locked) {
        // 7A. Unlocked: Carved Dwarven Mandate Plaque
        const boxW = cardW - 36;
        const boxX = cx + 18;
        const boxY = cy + boxRelY;

        cctx.fillStyle = isLight ? 'rgba(217, 119, 6, 0.12)' : 'rgba(245, 158, 11, 0.09)';
        cctx.beginPath();
        cctx.roundRect(boxX, boxY, boxW, boxH, 8);
        cctx.fill();

        cctx.strokeStyle = isLight ? 'rgba(180, 83, 9, 0.38)' : 'rgba(245, 158, 11, 0.34)';
        cctx.lineWidth = 1;
        cctx.stroke();

        cctx.fillStyle = isLight ? '#92400e' : '#fde047';
        cctx.font = '700 10.5px "Outfit", "Inter", sans-serif';
        cctx.fillText(`✦ ${mandateTitle}`, boxX + 12, boxY + 16);

        cctx.fillStyle = isLight ? '#292524' : '#e2e8f0';
        cctx.font = '500 11px "Outfit", "Inter", sans-serif';
        this.drawWrappedText(cctx, locObjective, boxX + 12, boxY + 31, boxW - 24, 14.5, 0);
      } else {
        // 7B. Locked: Sealed Stronghold Prerequisite Banner
        const sealW = cardW - 36;
        const sealX = cx + 18;
        const sealY = cy + boxRelY + 2;
        const sealH = footerH;

        cctx.fillStyle = isLight ? 'rgba(146, 64, 14, 0.10)' : 'rgba(180, 142, 82, 0.10)';
        cctx.beginPath();
        cctx.roundRect(sealX, sealY, sealW, sealH, 8);
        cctx.fill();

        cctx.strokeStyle = isLight ? 'rgba(146, 64, 14, 0.38)' : 'rgba(180, 142, 82, 0.40)';
        cctx.lineWidth = 1;
        cctx.stroke();

        cctx.font = '600 11.5px "Outfit", "Inter", sans-serif';
        const msgW = Math.min(sealW - 44, cctx.measureText(sealedMsg).width);
        const totalW = 18 + msgW;
        const startX = sealX + (sealW - totalW) * 0.5;
        MapMenu.drawMiniPadlockIcon(
          cctx,
          startX + 6,
          sealY + sealH * 0.5 + 0.5,
          0.9,
          isLight ? '#92400e' : '#e5c17b',
          isLight ? '#d97706' : '#785626'
        );
        cctx.textAlign = 'left';
        cctx.textBaseline = 'middle';
        cctx.fillStyle = isLight ? '#78350f' : '#e7d5b5';
        cctx.fillText(sealedMsg, startX + 18, sealY + sealH * 0.5 + 0.5, sealW - 42);
      }

      this.cachedCard = { canvas: off, key: cardKey, cardW, cardH, boxY: boxRelY, boxH, pad };
    }

    const cc = this.cachedCard;
    const cardH = cc.cardH;

    // Dock cleanly in the open bottom-left sanctuary (zero overlap with all 7 nodes, plaques & central viaduct!)
    const cardX = 20;
    const cardY = Math.max(76, h - cardH - 18);

    // Save hit test bounds for clicking / hovering the card (only clickable when unlocked)
    this.activeCardRect = loc.locked ? null : { x: cardX, y: cardY, w: cardW, h: cardH, loc };

    // Blit pre-baked card body in a single drawImage call
    ctx.drawImage(cc.canvas, cardX - cc.pad, cardY - cc.pad, cardW + cc.pad * 2, cardH + cc.pad * 2);

    // 8. Action Footer (Unlocked only): Pulsing Call-to-Arms Button
    if (!loc.locked) {
      ctx.save();
      const btnW = cardW - 36;
      const btnH = 38;
      const btnX = cardX + 18;
      const btnY = cardY + cc.boxY + cc.boxH + 12;

      const pulse = Math.sin(time * 3.5) * 0.25 + 0.75;
      const isBtnHovered = this.hoveredCard;

      const btnGrad = ctx.createLinearGradient(btnX, btnY, btnX, btnY + btnH);
      if (isLight) {
        btnGrad.addColorStop(0, isBtnHovered ? '#f59e0b' : '#d97706');
        btnGrad.addColorStop(1, isBtnHovered ? '#b45309' : '#92400e');
      } else {
        btnGrad.addColorStop(0, isBtnHovered ? 'rgba(217, 119, 6, 0.85)' : `rgba(180, 83, 9, ${0.42 + pulse * 0.14})`);
        btnGrad.addColorStop(1, isBtnHovered ? 'rgba(120, 53, 15, 0.92)' : `rgba(92, 38, 8, ${0.52 + pulse * 0.14})`);
      }
      ctx.fillStyle = btnGrad;
      ctx.beginPath();
      ctx.roundRect(btnX, btnY, btnW, btnH, 8);
      ctx.fill();

      // Soft outer border glow halo
      ctx.strokeStyle = isLight
        ? `rgba(180, 83, 9, ${isBtnHovered ? 0.34 : 0.18 * pulse})`
        : (isBtnHovered ? 'rgba(253, 224, 71, 0.42)' : `rgba(212, 175, 55, ${0.28 * pulse})`);
      ctx.lineWidth = isBtnHovered ? 6.5 : 4.2;
      ctx.stroke();

      ctx.strokeStyle = isLight
        ? (isBtnHovered ? '#78350f' : '#92400e')
        : (isBtnHovered ? '#fef08a' : '#e5be53');
      ctx.lineWidth = isBtnHovered ? 1.9 : 1.4;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isLight ? '#ffffff' : (isBtnHovered ? '#ffffff' : '#fef08a');
      ctx.font = '700 13.5px "Outfit", "Inter", sans-serif';
      ctx.fillText(t('commence_defense'), btnX + btnW * 0.5, btnY + btnH * 0.5 + 0.5);

      ctx.restore();
    }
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
