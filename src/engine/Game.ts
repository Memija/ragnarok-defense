import { Grid } from './Grid';
import { Defender } from '../entities/Defender';
import { Attacker } from '../entities/Attacker';
import { Projectile } from '../entities/Projectile';
import { PeaShooter } from '../units/PeaShooter';
import { SunFlower } from '../units/SunFlower';
import { BasicZombie } from '../units/BasicZombie';
import { WallNut } from '../units/WallNut';
import { CherryBomb } from '../units/CherryBomb';
import { ConeheadZombie } from '../units/ConeheadZombie';
import { BucketheadZombie } from '../units/BucketheadZombie';
import { ParticleSystem } from './ParticleSystem';
import { Chomper } from '../units/Chomper';
import { PotatoMine } from '../units/PotatoMine';
import { SnowPea } from '../units/SnowPea';
import { Repeater } from '../units/Repeater';
import { SnowProjectile } from '../entities/SnowProjectile';
import { Valkyrie } from '../units/Valkyrie';
import { Torchwood } from '../units/Torchwood';
import { FirePea } from '../units/FirePea';
import { KernelPult } from '../units/KernelPult';
import { Einherjar } from '../units/Einherjar';
import { Butter } from '../units/Butter';
import { Troll } from '../units/Troll';
import { SmallTroll } from '../units/SmallTroll';
import { FenrirRaider } from '../units/FenrirRaider';
import { BerserkerDraugr } from '../units/BerserkerDraugr';
import { ShieldwallDraugr } from '../units/ShieldwallDraugr';
import { FlameDrake } from '../units/FlameDrake';
import { DraugrJarl } from '../units/DraugrJarl';
import { JotunnFrostbreaker } from '../units/JotunnFrostbreaker';
import { MagmaJuggernaut } from '../units/MagmaJuggernaut';
import { SoundManager } from './SoundManager';
import { getSavedLoadout, CITY_LEVELS, getDefenderInfo, isCurrencyProducer, isDefenderAllowedInRealm, type DefenderInfo } from './DefenderRegistry';
import { DEFENDER_ICONS, scopeSvgIds } from './DefenderIcons';
import { getRealmCurrency, getRealmCurrencyName } from './Currency';
import { getStartingCurrencyForLevel, getDefaultStartingCurrency, getInfiniteResourcesForLevel, getEffectiveDpr, getNextUnlockedCity, getDifficultyLevel, getDifficultyProfile } from './GameConfig';
import { EntitySpriteCache } from './EntitySpriteCache';
import { t } from '../i18n';

interface WeatherParticle {
  x: number; y: number; vx: number; vy: number;
  size: number; alpha: number; angle: number; vAngle: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
  scale: number;
  life: number;
  maxLife: number;
  vy: number;
  isCritical?: boolean;
}

type WaveKind = 'scout' | 'standard' | 'major' | 'final';
type EnemyUnitKind =
  | 'basic'
  | 'small_troll'
  | 'fenrir_wolf'
  | 'conehead'
  | 'berserker'
  | 'shieldbearer'
  | 'flame_drake'
  | 'buckethead'
  | 'troll'
  | 'draugr_jarl'
  | 'frost_giant'
  | 'magma_juggernaut';

interface WaveSpec {
  waveNumber: number;
  count: number;
  kind: WaveKind;
}

interface ResourceAssessment {
  isInfinite: boolean;
  deployedCost: number;
  producerCount: number;
  effectiveWealth: number;
  resourcePressure: number;
  winterDepth: number;
  empowerment: number;
}

interface QueuedWaveSpawn {
  row: number;
  unitKind: EnemyUnitKind;
  delayMs: number;
  warned?: boolean;
}

interface IncomingLaneWarning {
  row: number;
  timer: number;
  maxTimer: number;
  isHeavy: boolean;
}

type BattleDebrisKind =
  | 'bronze_cone'
  | 'iron_bucket'
  | 'tower_shield'
  | 'frost_helm'
  | 'jarl_crown'
  | 'sword'
  | 'mace'
  | 'axe'
  | 'dane_axe'
  | 'ice_maul'
  | 'spear'
  | 'club'
  | 'crag_stone'
  | 'magma_slag';

interface BattleDebris {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  groundY: number;
  bounced: boolean;
  life: number;
  maxLife: number;
  kind: BattleDebrisKind;
}

interface DyingEnemyVisual {
  attacker: Attacker;
  timer: number;
  duration: number;
  soulX: number;
  soulY: number;
  soulColor: string;
}

export class Game {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  grid: Grid;
  lastTime: number = 0;
  animationId: number = 0;
  realm: string = 'midgard';
  city?: string;
  isPaused: boolean = false;
  
  get width(): number {
    return this.grid ? this.grid.width : (this.canvas.clientWidth || 900);
  }

  get height(): number {
    return this.grid ? this.grid.height : (this.canvas.clientHeight || 500);
  }
  
  sun: number = getDefaultStartingCurrency(1);
  level: number = 1;
  selectedUnit: string | null = null;
  selectedDefenders: string[] = [];
  onPrepareNextLevel?: (realm: string, nextCity: string | undefined, nextLevel: number, previousSquad: string[]) => void;
  
  defenders: Defender[] = [];
  attackers: Attacker[] = [];
  dyingEnemies: DyingEnemyVisual[] = [];
  battleDebris: BattleDebris[] = [];
  projectiles: Projectile[] = [];
  valkyries: Valkyrie[] = [];
  valkyrieAvailable: boolean[] = [];
  odinCommandTimer: number = 0;
  
  particles: ParticleSystem = new ParticleSystem();
  weatherParticles: WeatherParticle[] = [];
  floatingTexts: FloatingText[] = [];
  floatingTextPool: FloatingText[] = [];
  attackersByRow: Attacker[][] = [[], [], [], [], []];
  defendersByRow: Defender[][] = [[], [], [], [], []];

  private cachedBgGradient: CanvasGradient | null = null;
  private cachedBgWidth: number = 0;
  private cachedBgHeight: number = 0;
  private cachedBgRealm: string = '';
  private cachedBgCity?: string;
  private cachedBgTheme: string = '';

  // Cached Castle Wall Offscreen Canvas
  private cachedCastleCanvas: HTMLCanvasElement | null = null;
  private cachedCastleDpr: number = 0;
  private cachedCastleRealm: string = '';
  private cachedCastleCity?: string;
  private cachedCastleWidth: number = 0;
  private cachedCastleHeight: number = 0;
  private cachedCastleTheme: string = '';

  // Cached Atmosphere Offscreen Canvases & Sprites
  private isLightTheme: boolean = false;
  private cachedAtmosBackCanvas: HTMLCanvasElement | null = null;
  private cachedAtmosFrontCanvas: HTMLCanvasElement | null = null;
  private cachedWaterwheelCanvas: HTMLCanvasElement | null = null;
  private cachedWaterwheelRadius: number = 0;
  private cachedPinionCanvas: HTMLCanvasElement | null = null;
  private cachedPinionRadius: number = 0;
  private cachedAtmosKey: string = '';
  private cachedMoteSprites: Map<string, HTMLCanvasElement> = new Map();
  private cachedFloaterStamps: Map<string, { canvas: HTMLCanvasElement; w: number; h: number }> = new Map();
  private cachedGlowSprites: Map<string, HTMLCanvasElement> = new Map();
  private cachedStreamSprites: Map<string, HTMLCanvasElement> = new Map();
  private cachedRamReadyCanvas: HTMLCanvasElement | null = null;
  private cachedRamSpentCanvas: HTMLCanvasElement | null = null;
  private cachedRamKey: string = '';
  private cachedFrostVignette: HTMLCanvasElement | null = null;
  private cachedPreviewKey: string = '';
  private cachedPreviewInfo: DefenderInfo | undefined = undefined;
  private sidebarUnitCardEls: HTMLElement[] = [];
  private static readonly MOTE_SPRITE_LOGICAL = 24;
  private static readonly PREVIEW_RUNES = ['ᚱ', 'ᚨ', 'ᚷ', 'ᚾ', 'ᚨ', 'ᚱ'] as const;
  private static readonly DASH_8_8 = [8, 8];

  // Screen shake FX
  shakeTimer: number = 0;
  shakeMagnitude: number = 0;

  // Grid hover & summoning preview
  hoverCell: { row: number; col: number } | null = null;
  mouseX: number = -1000;
  mouseY: number = -1000;

  // Wave call & warning banner state
  waveBannerTimer: number = 0;
  waveBannerMaxTimer: number = 3.2;
  waveBannerHeader: string = '';
  waveBannerText: string = '';
  waveBannerKind: WaveKind = 'standard';
  activeBannerWaveSpec: WaveSpec | null = null;
  waveAnnounced: boolean = false;

  // Endless Fimbulwinter & resource-adaptive wave director
  wavePlan: WaveSpec[] = [];
  currentWaveSpec: WaveSpec | null = null;
  currentWave: number = 0;
  pendingWaveSpawns: QueuedWaveSpawn[] = [];
  nextSpawnTimer: number = 0;
  interWaveTimer: number = 0;
  interWaveDuration: number = 0;
  lastSpawnRow: number = -1;
  laneWarnings: IncomingLaneWarning[] = [];
  ordnanceHeat: number = 0;
  totalOrdnanceCast: number = 0;
  peakResourcePower: number = 0;

  // Game state & statistics
  gameState: 'playing' | 'victory' | 'defeat' = 'playing';
  zombiesSpawned: number = 0;
  zombiesKilled: number = 0;
  
  // Cinematic Bifrost entrance transition
  realmEntranceTimer: number = 2.8;

  spawnGraceTimer: number = 32000;
  ambientCurrencyTimer: number = 4500;
  ambientCurrencyInterval: number = 8500;
  
  constructor(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    realm: string = 'midgard',
    city?: string,
    selectedDefenders?: string[],
    level?: number,
    onPrepareNextLevel?: (realm: string, nextCity: string | undefined, nextLevel: number, previousSquad: string[]) => void
  ) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.realm = realm;
    this.city = city;
    if (level !== undefined) {
      this.level = level;
    } else if (city && CITY_LEVELS[city]) {
      this.level = CITY_LEVELS[city];
    } else {
      this.level = 1;
    }
    this.sun = getStartingCurrencyForLevel(this.level);
    this.onPrepareNextLevel = onPrepareNextLevel;
    const initialSquad = selectedDefenders && selectedDefenders.length > 0
      ? [...selectedDefenders]
      : getSavedLoadout(this.level, this.realm);
    this.selectedDefenders = initialSquad.filter(id => isDefenderAllowedInRealm(id, this.realm));
    if (this.selectedDefenders.length === 0) {
      this.selectedDefenders = getSavedLoadout(this.level, this.realm);
    }

    const cssW = canvas.clientWidth || (canvas.width / getEffectiveDpr());
    const cssH = canvas.clientHeight || (canvas.height / getEffectiveDpr());
    this.isLightTheme = typeof document !== 'undefined' && document.body?.dataset.activeTheme === 'light';
    this.grid = new Grid(cssW, cssH, realm, city);

    this.initWaveDirector();
    this.ambientCurrencyTimer = 4500;

    for (let r = 0; r < this.grid.rows; r++) {
      this.valkyrieAvailable.push(true);
    }

    this.initWeather();
    this.bindEvents();
    this.updateRealmHeader();
    this.renderSidebar();
    this.updateUI();
  }

  private isDwarvenWaterwayCity(): boolean {
    return this.realm === 'svartalfheim' && (this.city === 'althjofs-wheel' || this.city === 'andvaris-falls');
  }

  private getAlthjofMillLayout(w: number, h: number, gridX: number) {
    const spanW = Math.max(320, w - gridX);
    const wheelR = Math.max(82, Math.min(148, Math.min(h * 0.33, spanW * 0.19)));
    const wheelX = gridX + spanW * 0.56;
    const wheelY = h * 0.49;
    const pinionR = Math.round(wheelR * 0.34);
    const meshAng = -Math.PI * 0.76;
    const pinionX = wheelX + Math.cos(meshAng) * (wheelR + pinionR - 6);
    const pinionY = wheelY + Math.sin(meshAng) * (wheelR + pinionR - 6);
    return { spanW, wheelR, wheelX, wheelY, pinionR, pinionX, pinionY };
  }

  private isDwarvenForgeCity(): boolean {
    return this.realm === 'svartalfheim' && !this.isDwarvenWaterwayCity();
  }

  private getDwarvenWallRunes(): string[] {
    switch (this.city) {
      case 'ivaldis-workshop':
        return ['ᛁ', 'ᚹ', 'ᚨ', 'ᛚ', 'ᛞ', 'ᛁ', 'ᛊ', 'ᛟ', 'ᚱ'];
      case 'jarnsmida-quarry':
        return ['ᛃ', 'ᚨ', 'ᚱ', 'ᚾ', 'ᛊ', 'ᛗ', 'ᛁ', 'ᛞ', 'ᚨ'];
      case 'dvalins-depths':
        return ['ᛞ', 'ᚹ', 'ᚨ', 'ᛚ', 'ᛁ', 'ᚾ', 'ᛞ', 'ᛖ', 'ᛈ'];
      case 'sindris-forge':
        return ['ᛊ', 'ᛁ', 'ᚾ', 'ᛞ', 'ᚱ', 'ᛁ', 'ᚠ', 'ᛟ', 'ᚱ'];
      default:
        return ['ᚾ', 'ᛁ', 'ᛞ', 'ᚨ', 'ᚹ', 'ᛖ', 'ᛚ', 'ᛚ', 'ᛁ', 'ᚱ'];
    }
  }

  initWeather() {
    this.weatherParticles = [];
    const count = this.realm === 'jotunheim' ? 160 : 80;
    for (let i = 0; i < count; i++) {
      this.weatherParticles.push(this.createWeatherParticle(true));
    }
  }

  setWeatherParticleProps(p: WeatherParticle, randomY = false): void {
    const w = this.width;
    const h = this.height;
    
    if (this.realm === 'jotunheim' || this.realm === 'niflheim') {
      p.x = Math.random() * w;
      p.y = randomY ? Math.random() * h : -10;
      p.vx = -3.0 - Math.random() * 5.0;
      p.vy = 1.5 + Math.random() * 3.5;
      p.size = 1.5 + Math.random() * 3.8;
      p.alpha = 0.4 + Math.random() * 0.55;
      p.angle = Math.random() * Math.PI * 2;
      p.vAngle = (Math.random() - 0.5) * 0.09;
    } else if (this.realm === 'asgard') {
      p.x = Math.random() * w;
      p.y = randomY ? Math.random() * h : h + 10;
      p.vx = (Math.random() - 0.5) * 0.8;
      p.vy = -0.6 - Math.random() * 1.2;
      p.size = 2.0 + Math.random() * 3.0;
      p.alpha = 0.3 + Math.random() * 0.5;
      p.angle = Math.random() * Math.PI * 2;
      p.vAngle = (Math.random() - 0.5) * 0.03;
    } else if (this.realm === 'helheim') {
      p.x = Math.random() * w;
      p.y = randomY ? Math.random() * h : h + 10;
      p.vx = (Math.random() - 0.5) * 0.5;
      p.vy = -0.5 - Math.random() * 1.5;
      p.size = 1.5 + Math.random() * 2.5;
      p.alpha = 0.2 + Math.random() * 0.4;
      p.angle = Math.random() * Math.PI * 2;
      p.vAngle = (Math.random() - 0.5) * 0.02;
    } else if (this.isDwarvenWaterwayCity()) {
      p.x = Math.random() * w;
      p.y = randomY ? Math.random() * h : h + 10;
      p.vx = (Math.random() - 0.5) * 1.8;
      p.vy = -0.8 - Math.random() * 2.2;
      p.size = 1.6 + Math.random() * 3.0;
      p.alpha = 0.25 + Math.random() * 0.45;
      p.angle = Math.random() * Math.PI * 2;
      p.vAngle = (Math.random() - 0.5) * 0.04;
    } else if (this.realm === 'muspelheim' || this.realm === 'svartalfheim') {
      p.x = Math.random() * w;
      p.y = randomY ? Math.random() * h : h + 10;
      p.vx = (Math.random() - 0.5) * 1.5;
      p.vy = -1.2 - Math.random() * 3.5;
      p.size = 1.8 + Math.random() * 3.2;
      p.alpha = 0.4 + Math.random() * 0.5;
      p.angle = Math.random() * Math.PI * 2;
      p.vAngle = (Math.random() - 0.5) * 0.05;
    } else if (this.realm === 'vanaheim' || this.realm === 'alfheim') {
      p.x = Math.random() * w;
      p.y = randomY ? Math.random() * h : -10;
      p.vx = 0.8 + Math.random() * 1.5;
      p.vy = 0.8 + Math.random() * 1.5;
      p.size = 2.5 + Math.random() * 4.0;
      p.alpha = 0.4 + Math.random() * 0.5;
      p.angle = Math.random() * Math.PI * 2;
      p.vAngle = (Math.random() - 0.5) * 0.06;
    } else {
      p.x = Math.random() * w;
      p.y = randomY ? Math.random() * h : -10;
      p.vx = 0.5 + Math.random() * 1.0;
      p.vy = 0.6 + Math.random() * 1.0;
      p.size = 1.5 + Math.random() * 2.5;
      p.alpha = 0.3 + Math.random() * 0.4;
      p.angle = Math.random() * Math.PI * 2;
      p.vAngle = (Math.random() - 0.5) * 0.04;
    }
  }

  createWeatherParticle(randomY = false): WeatherParticle {
    const p: WeatherParticle = { x: 0, y: 0, vx: 0, vy: 0, size: 0, alpha: 0, angle: 0, vAngle: 0 };
    this.setWeatherParticleProps(p, randomY);
    return p;
  }

  updateUI() {
    const isInfinite = getInfiniteResourcesForLevel(this.level);
    const isLight = typeof document !== 'undefined' && document.body?.dataset.activeTheme === 'light';
    const currency = getRealmCurrency(this.realm);
    const activeColor = isLight ? currency.lightColor : currency.color;
    const activeGlow = isLight ? currency.lightGlowColor : currency.glowColor;
    const sunCountEl = document.getElementById('sun-count');
    if (sunCountEl) {
      if (isInfinite) {
        sunCountEl.textContent = '∞';
        sunCountEl.classList.add('is-infinite-val');
      } else {
        sunCountEl.textContent = this.sun.toString();
        sunCountEl.classList.remove('is-infinite-val');
      }
      sunCountEl.style.color = activeColor;
      sunCountEl.style.textShadow = isLight ? `0 1px 4px ${activeGlow}` : `0 0 10px ${activeGlow}`;
    }
    const levelDisplay = document.getElementById('level-display');
    if (levelDisplay) {
      levelDisplay.textContent = this.level.toString();
    }
    
    for (let i = 0; i < this.sidebarUnitCardEls.length; i++) {
      const el = this.sidebarUnitCardEls[i];
      const cost = parseInt(el.dataset.cost || '0', 10);
      if (!isInfinite && this.sun < cost) {
        el.classList.add('unavailable');
        if (el.classList.contains('selected')) {
          el.classList.remove('selected');
          this.selectedUnit = null;
        }
      } else {
        el.classList.remove('unavailable');
      }
    }
  }

  addFloatingText(x: number, y: number, text: string, color: string, isCritical: boolean = false) {
    const ft = this.floatingTextPool.pop() || {
      x: 0,
      y: 0,
      text: '',
      color: '',
      alpha: 1.0,
      scale: 1.0,
      life: 0,
      maxLife: 0,
      vy: 0,
      isCritical: false
    };
    ft.x = x;
    ft.y = y;
    ft.text = text;
    ft.color = color;
    ft.alpha = 1.0;
    ft.scale = isCritical ? 1.4 : 1.0;
    ft.life = 0;
    ft.maxLife = isCritical ? 1200 : 900;
    ft.vy = isCritical ? -1.8 : -1.2;
    ft.isCritical = isCritical;
    this.floatingTexts.push(ft);
  }

  triggerScreenShake(duration: number, magnitude: number) {
    this.shakeTimer = duration;
    this.shakeMagnitude = magnitude;
  }

  triggerWaveBanner(text: string = '⚔️ Incoming Horde of Invaders ⚔️', kind: WaveKind = 'major') {
    this.activeBannerWaveSpec = null;
    this.waveBannerKind = kind;
    this.waveBannerHeader = 'ᚱ ᚨ ᚷ ᚾ ᚨ ᚱ ᛟ ᚲ   ·   ᚹ ᚨ ᚱ ᚾ ᛁ ᚾ ᚷ';
    this.waveBannerText = text;
    this.waveBannerMaxTimer = 3.5;
    this.waveBannerTimer = 3.5;
    if (kind === 'major' || kind === 'final') {
      this.triggerScreenShake(800, 8);
      SoundManager.getInstance().playWave();
    } else {
      SoundManager.getInstance().playScoutHorn();
    }
  }

  private refreshWaveBannerStrings(spec: WaveSpec) {
    const isMajorOrFinal = spec.kind === 'major' || spec.kind === 'final';
    const headerTemplate = isMajorOrFinal ? t('wave_warning_header') : t('wave_header');
    this.waveBannerHeader = headerTemplate
      .replace('{current}', spec.waveNumber.toString());

    if (spec.kind === 'scout') {
      this.waveBannerText = t('wave_scout_call');
    } else if (spec.kind === 'major') {
      this.waveBannerText = t('wave_major_call');
    } else if (spec.kind === 'final') {
      this.waveBannerText = t('wave_final_call');
    } else {
      this.waveBannerText = t('wave_standard_call').replace('{count}', spec.count.toString());
    }
  }

  private announceWave(spec: WaveSpec) {
    this.activeBannerWaveSpec = spec;
    this.waveBannerKind = spec.kind;
    this.refreshWaveBannerStrings(spec);
    const isMajorOrFinal = spec.kind === 'major' || spec.kind === 'final';
    this.waveBannerMaxTimer = isMajorOrFinal ? 3.8 : 3.1;
    this.waveBannerTimer = this.waveBannerMaxTimer;

    if (isMajorOrFinal) {
      this.waveAnnounced = true;
      this.triggerScreenShake(spec.kind === 'final' ? 850 : 600, spec.kind === 'final' ? 8 : 6);
      SoundManager.getInstance().playWave();
    } else {
      SoundManager.getInstance().playScoutHorn();
    }
  }

  handleKeyDown = (e: KeyboardEvent) => {
    if (this.isPaused) return;
    const activeEl = document.activeElement;
    if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) return;

    const key = e.key.toUpperCase();
    const unitCards = this.sidebarUnitCardEls.filter(el => !el.classList.contains('shovel-card'));
    
    // Numeric hotkeys 1-9, 0
    if (/^[1-9]$/.test(key)) {
      const idx = parseInt(key, 10) - 1;
      if (idx < unitCards.length) {
        unitCards[idx].click();
      }
    } else if (key === '0') {
      if (unitCards.length >= 10) {
        unitCards[9].click();
      }
    } else if (key === 'D') {
      // Shovel hotkey
      const shovelCard = this.sidebarUnitCardEls.find(el => el.classList.contains('shovel-card'));
      if (shovelCard) shovelCard.click();
    } else if (key === 'ESCAPE') {
      // Deselect unit
      for (let i = 0; i < this.sidebarUnitCardEls.length; i++) {
        this.sidebarUnitCardEls[i].classList.remove('selected');
      }
      this.selectedUnit = null;
    }
  };

  pause() {
    this.isPaused = true;
    cancelAnimationFrame(this.animationId);
  }

  resume() {
    this.isPaused = false;
    this.lastTime = performance.now();
    cancelAnimationFrame(this.animationId);
    this.animationId = requestAnimationFrame(this.loop);
    this.draw();
    SoundManager.getInstance().resumeContext();
  }

  renderSidebar() {
    const container = document.getElementById('unit-selection');
    if (!container) return;
    container.innerHTML = '';

    const currency = getRealmCurrency(this.realm);

    this.selectedDefenders.forEach((unitId, idx) => {
      const info = getDefenderInfo(unitId, this.realm);
      if (!info) return;
      const isCurrency = isCurrencyProducer(info);
      const currencyName = getRealmCurrencyName(this.realm);
      const hotkey = idx < 9 ? (idx + 1).toString() : idx === 9 ? '0' : '';
      const card = document.createElement('div');
      card.className = `unit-card ${isCurrency ? 'is-currency-producer' : ''}`;
      card.dataset.unit = unitId;
      card.dataset.cost = info.cost.toString();
      card.dataset.tooltip = info.tooltip;

      card.innerHTML = `
        <span class="hotkey-badge">${hotkey}</span>
        ${isCurrency ? `<span class="unit-currency-badge" title="${info.name}: +25 ${currency.symbol} ${currencyName}">🪙</span>` : ''}
        <div class="card-art">
          <span class="icon">${info.icon}</span>
        </div>
        <div class="unit-name">${info.name}</div>
        <div class="cost"><span class="currency-icon">${currency.symbol}</span> ${info.cost}</div>
      `;
      container.appendChild(card);
    });

    // Demolish / Dig shovel card docked at bottom
    const shovelCard = document.createElement('div');
    shovelCard.className = 'unit-card shovel-card';
    shovelCard.dataset.unit = 'shovel';
    shovelCard.dataset.cost = '0';
    shovelCard.dataset.tooltip = t('demolish_tooltip') || 'Demolish: Clear a defender to free up battlefield space';
    shovelCard.innerHTML = `
      <span class="hotkey-badge">D</span>
      <div class="card-art">
        <span class="icon">${scopeSvgIds(DEFENDER_ICONS.shovel)}</span>
      </div>
      <div class="cost shovel-cost" data-i18n="remove">${t('remove')}</div>
    `;

    const shovelDock = document.getElementById('sidebar-shovel-dock');
    if (shovelDock) {
      shovelDock.innerHTML = '';
      shovelDock.appendChild(shovelCard);
    } else {
      container.appendChild(shovelCard);
    }

    this.bindUnitCardEvents();
    this.updateUI();
  }

  private handleSidebarClick = (e: MouseEvent) => {
    if (this.isPaused) return;
    const card = (e.target as HTMLElement | null)?.closest<HTMLElement>('.unit-card');
    if (!card || card.classList.contains('unavailable')) return;

    SoundManager.getInstance().playClick();
    if (card.classList.contains('selected')) {
      card.classList.remove('selected');
      this.selectedUnit = null;
    } else {
      for (let i = 0; i < this.sidebarUnitCardEls.length; i++) {
        this.sidebarUnitCardEls[i].classList.remove('selected');
      }
      card.classList.add('selected');
      this.selectedUnit = card.dataset.unit || null;
    }
  };

  bindUnitCardEvents() {
    this.sidebarUnitCardEls = Array.from(document.querySelectorAll<HTMLElement>('#sidebar .unit-card'));
  }

  startNextBattle(nextCity: string | undefined, nextLevel: number, defenders: string[]) {
    this.city = nextCity;
    this.level = nextLevel;
    this.selectedDefenders = [...defenders];
    this.restartBattle();
  }

  bindEvents() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('languagechange', this.handleLanguageChange);

    const sidebar = document.getElementById('sidebar');
    sidebar?.addEventListener('click', this.handleSidebarClick);

    this.canvas.addEventListener('mousemove', this.handleMouseMove);
    this.canvas.addEventListener('mouseleave', this.handleMouseLeave);
    this.canvas.addEventListener('click', this.handleCanvasClick);

    window.addEventListener('infiniteresourcessettingchanged', this.handleInfiniteResourcesSettingChange);
    window.addEventListener('levelconfigchanged', this.handleInfiniteResourcesSettingChange);
    window.addEventListener('difficultysettingchanged', this.handleDifficultySettingChange);
    window.addEventListener('ragnarok-theme-changed', this.handleThemeChange);
  }

  handleThemeChange = () => {
    this.isLightTheme = typeof document !== 'undefined' && document.body?.dataset.activeTheme === 'light';
    this.updateRealmHeader();
    this.updateUI();
    if (this.isPaused) {
      this.draw();
    }
  };

  handleMouseMove = (e: MouseEvent) => {
    this.mouseX = e.offsetX;
    this.mouseY = e.offsetY;

    const cell = this.grid.getCellFromCoordinates(this.mouseX, this.mouseY);
    this.hoverCell = cell ? { row: cell.row, col: cell.col } : null;
  };

  handleMouseLeave = () => {
    this.hoverCell = null;
    this.mouseX = -1000;
    this.mouseY = -1000;
  };

  handleCanvasClick = (e: MouseEvent) => {
    if (this.isPaused && this.gameState === 'playing') return;
    const x = e.offsetX;
    const y = e.offsetY;

    // Handle Victory / Defeat Button Clicks
    if (this.gameState === 'defeat' || this.gameState === 'victory') {
      const cx = this.width / 2;
      const cy = this.height / 2;
      // Retry / Next button bounds: cx - 140, cy + 40, w 130, h 45
      if (x >= cx - 140 && x <= cx - 10 && y >= cy + 40 && y <= cy + 85) {
        SoundManager.getInstance().playClick();
        if (this.gameState === 'victory') {
          const nextUnlockedCity = (this.realm === 'svartalfheim' && this.city)
            ? getNextUnlockedCity(this.city)
            : null;
          if (nextUnlockedCity) {
            const nextLevel = CITY_LEVELS[nextUnlockedCity] || (this.level + 1);
            if (this.onPrepareNextLevel) {
              this.onPrepareNextLevel(this.realm, nextUnlockedCity, nextLevel, [...this.selectedDefenders]);
              return;
            }
            this.startNextBattle(nextUnlockedCity, nextLevel, this.selectedDefenders);
            return;
          }
          this.restartBattle();
          return;
        }
        this.restartBattle();
        return;
      }
      // Return button bounds: cx + 10, cy + 40, w 130, h 45
      if (x >= cx + 10 && x <= cx + 140 && y >= cy + 40 && y <= cy + 85) {
        SoundManager.getInstance().playClick();
        const returnBtn = document.getElementById('return-menu-btn');
        if (returnBtn) returnBtn.click();
        return;
      }
    }

    const cell = this.grid.getCellFromCoordinates(x, y);
    if (cell && this.selectedUnit) {
      this.placeUnit(cell.row, cell.col, this.selectedUnit);
      return;
    }

    // Interactive Easter-egg: clicking the Master Dwarven Engineer in the tower triggers a command salute
    if (!this.selectedUnit && this.gameState === 'playing' && this.isDwarvenWaterwayCity()) {
      const wallW = this.grid.startX;
      const h = this.height;
      const bastionLeft = Math.max(76, Math.round(wallW * 0.28));
      const bastionRight = wallW - 58;
      const bastionW = Math.max(56, bastionRight - bastionLeft);
      const bastionCenterX = Math.round((bastionLeft + bastionRight) / 2);
      const embW = Math.min(76, bastionW);
      const balconyFloorY = Math.round(h * 0.28);
      const embTopY = Math.max(38, balconyFloorY - 85);
      if (
        x >= bastionCenterX - embW * 0.5 - 8 &&
        x <= bastionCenterX + embW * 0.5 + 8 &&
        y >= embTopY - 8 &&
        y <= balconyFloorY + 12
      ) {
        this.odinCommandTimer = 1350;
        SoundManager.getInstance().playClick();
      }
    }
  };

  handleInfiniteResourcesSettingChange = () => {
    this.updateUI();
    if (this.gameState === 'playing') {
      const isInf = getInfiniteResourcesForLevel(this.level);
      if (isInf) {
        const infGrace = this.getInitialSpawnGraceMs();
        if (this.spawnGraceTimer > infGrace) {
          this.spawnGraceTimer = infGrace;
        }
        const maxInter = Math.round(15000 * getDifficultyProfile().interWaveMultiplier);
        if (this.interWaveTimer > maxInter) {
          this.interWaveTimer = maxInter;
        }
      }
    }
  };

  handleDifficultySettingChange = () => {
    if (this.gameState === 'playing') {
      if (this.spawnGraceTimer > 0) {
        const maxGrace = this.getInitialSpawnGraceMs();
        if (this.spawnGraceTimer > maxGrace) {
          this.spawnGraceTimer = maxGrace;
        }
      }
      if (this.interWaveTimer > 0 && this.pendingWaveSpawns.length === 0) {
        const maxInter = this.computeInterWaveDelayMs(this.currentWave);
        if (this.interWaveTimer > maxInter) {
          this.interWaveTimer = maxInter;
        }
      }
    }
    if (this.isPaused) {
      this.draw();
    }
  };

  handleLanguageChange = () => {
    this.renderSidebar();
    this.updateRealmHeader();
    this.updateUI();
    if (this.waveBannerTimer > 0 && this.activeBannerWaveSpec) {
      this.refreshWaveBannerStrings(this.activeBannerWaveSpec);
    }
  };

  updateRealmHeader() {
    const realmNames: Record<string, { name: string; icon: string }> = {
      asgard:       { name: 'Asgard',       icon: '⚡' },
      alfheim:      { name: 'Alfheim',      icon: '✨' },
      vanaheim:     { name: 'Vanaheim',     icon: '🌿' },
      svartalfheim: { name: 'Svartalfheim', icon: '⚒️' },
      midgard:      { name: 'Midgard',      icon: '🌱' },
      jotunheim:    { name: 'Jötunheim',    icon: '❄️' },
      niflheim:     { name: 'Niflheim',     icon: '🌫️' },
      muspelheim:   { name: 'Muspelheim',   icon: '🔥' },
      helheim:      { name: 'Helheim',      icon: '💀' }
    };
    const info = realmNames[this.realm] || realmNames.midgard;
    const realmNameEl = document.getElementById('realm-name');
    const realmIconEl = document.getElementById('realm-icon');
    let displayName = info.name;
    if (this.city) {
      const cityKey = `loc_${this.city.replace(/-/g, '_')}_name`;
      const transCity = t(cityKey);
      const cityFormatted = transCity !== cityKey ? transCity : this.city.replace('-', ' ').replace(/\b\w/g, c => c.toUpperCase());
      const worldKey = `world_${this.realm}`;
      const transWorld = t(worldKey);
      const worldName = transWorld !== worldKey ? transWorld : info.name;
      displayName = `${worldName} - ${cityFormatted}`;
    }
    if (realmNameEl) realmNameEl.textContent = displayName;
    if (realmIconEl) realmIconEl.textContent = info.icon;

    // Update Upper HUD resource counter for the active world's currency
    const isLight = typeof document !== 'undefined' && document.body?.dataset.activeTheme === 'light';
    const currency = getRealmCurrency(this.realm);
    const activeColor = isLight ? currency.lightColor : currency.color;
    const activeGlow = isLight ? currency.lightGlowColor : currency.glowColor;
    const currencyName = getRealmCurrencyName(this.realm);
    const resourceCounter = document.getElementById('resource-counter');
    if (resourceCounter) {
      const labelEl = resourceCounter.querySelector('.stat-label');
      if (labelEl) {
        labelEl.textContent = currencyName;
      }
      const iconEl = resourceCounter.querySelector('.sol-icon, .currency-icon');
      if (iconEl) {
        iconEl.textContent = currency.symbol;
      }
      const talismanEl = resourceCounter.querySelector('.sol-talisman') as HTMLElement;
      if (talismanEl) {
        talismanEl.style.setProperty('--talisman-color', activeColor);
        talismanEl.style.setProperty('--talisman-glow', activeGlow);
        talismanEl.style.borderColor = activeColor;
        talismanEl.style.boxShadow = isLight ? `0 2px 8px ${activeGlow}` : `0 0 14px ${activeGlow}`;
      }
      const valEl = document.getElementById('sun-count');
      if (valEl) {
        valEl.style.color = activeColor;
        valEl.style.textShadow = isLight ? `0 1px 4px ${activeGlow}` : `0 0 10px ${activeGlow}`;
      }
    }
  }

  public computeOrdnanceDamage(baseDamage: number): number {
    const profile = getDifficultyProfile();
    const assessment = this.getResourceAssessment();
    const dampen = 1 + (this.ordnanceHeat * 0.55 + Math.max(0, assessment.winterDepth - 1.2) * 0.28) * profile.ordnanceDampenScale;
    return Math.max(45, Math.round(baseDamage / dampen));
  }

  public registerOrdnanceCast(heatAmount: number): void {
    const profile = getDifficultyProfile();
    this.ordnanceHeat += heatAmount * profile.ordnanceDampenScale;
    this.totalOrdnanceCast += 1;
    if (this.interWaveTimer > 4500 && this.ordnanceHeat >= 3.2) {
      this.interWaveTimer = Math.max(4500, this.interWaveTimer - Math.round(2400 * profile.ordnanceDampenScale));
    }
  }

  private getWinterOnsetWave(): number {
    const profile = getDifficultyProfile();
    const clampedLevel = Math.max(1, Math.min(10, this.level));
    return Math.min(8, 5 + Math.floor(clampedLevel / 3)) + profile.winterOnsetWaveOffset;
  }

  private evaluateWinterDepthCurve(scaledWave: number): number {
    if (scaledWave <= 1) return 0;
    if (scaledWave <= 2) return (scaledWave - 1) * 0.25;
    if (scaledWave <= 3) return 0.25 + (scaledWave - 2) * 0.30;
    if (scaledWave <= 4) return 0.55 + (scaledWave - 3) * 0.40;
    return 0.95 + (scaledWave - 4) * 0.72 + Math.pow(scaledWave - 4, 1.58) * 0.3;
  }

  private getResourceAssessment(forWave?: number): ResourceAssessment {
    const profile = getDifficultyProfile();
    const wave = Math.max(1, forWave ?? Math.max(1, this.currentWave));
    const isInfinite = getInfiniteResourcesForLevel(this.level);

    let deployedCost = 0;
    let producerCount = 0;
    for (let i = 0; i < this.defenders.length; i++) {
      const d = this.defenders[i];
      if (!d.markedForDeletion) {
        deployedCost += d.cost;
        if (d instanceof SunFlower) {
          producerCount++;
        }
      }
    }

    const defaultStart = getDefaultStartingCurrency(this.level);
    const configuredStart = getStartingCurrencyForLevel(this.level);
    let effectiveWealth: number;
    let resourcePressure: number;

    if (isInfinite) {
      effectiveWealth = 9999 + deployedCost + this.totalOrdnanceCast * 150;
      this.peakResourcePower = Math.max(this.peakResourcePower, deployedCost);
      const effectiveDeployed = Math.max(deployedCost, this.peakResourcePower * 0.85);
      resourcePressure =
        (1.45 +
          effectiveDeployed / 1050 +
          this.ordnanceHeat * 0.45 +
          this.totalOrdnanceCast * 0.14) *
        profile.resourcePressureScale;
    } else {
      const liveWealth = this.sun + deployedCost + producerCount * 95 + this.totalOrdnanceCast * 75;
      this.peakResourcePower = Math.max(this.peakResourcePower, liveWealth);
      effectiveWealth = Math.max(liveWealth, this.peakResourcePower * 0.85, configuredStart);
      const expectedWealth = defaultStart + (wave - 1) * 145;
      if (effectiveWealth >= expectedWealth) {
        const surplus = (effectiveWealth - expectedWealth) / Math.max(200, defaultStart * 1.3);
        resourcePressure = (Math.pow(surplus, 0.78) * 0.85 + this.ordnanceHeat * 0.32) * profile.resourcePressureScale;
      } else {
        const deficitRatio = (expectedWealth - effectiveWealth) / Math.max(200, expectedWealth);
        resourcePressure = -Math.min(0.25, deficitRatio * 0.3) + this.ordnanceHeat * 0.25 * profile.resourcePressureScale;
      }
    }

    const scaledWave = 1 + (wave - 1) * profile.winterRampSpeed;
    let winterDepth = this.evaluateWinterDepthCurve(scaledWave);

    if (isInfinite || resourcePressure >= 2.2) {
      winterDepth += (wave - 1) * (isInfinite ? 0.55 : 0.26) * profile.winterRampSpeed;
    }

    const posPressure = Math.max(0, resourcePressure);
    const empowerment =
      (posPressure * 0.48 +
        winterDepth * 0.56 +
        Math.max(0, winterDepth - 1.4) * posPressure * 0.22) *
      profile.empowermentScale;

    return {
      isInfinite,
      deployedCost,
      producerCount,
      effectiveWealth,
      resourcePressure,
      winterDepth,
      empowerment
    };
  }

  private getInitialSpawnGraceMs(): number {
    const profile = getDifficultyProfile();
    const isInf = getInfiniteResourcesForLevel(this.level);
    if (isInf) {
      return Math.round(14000 * profile.graceMultiplier);
    }
    const baseGrace = Math.max(25000, 32000 - (this.level - 1) * 750);
    const defaultStart = getDefaultStartingCurrency(this.level);
    const actualStart = Math.max(this.sun, getStartingCurrencyForLevel(this.level));
    if (actualStart > defaultStart * 1.25) {
      const wealthRatio = actualStart / Math.max(100, defaultStart);
      const adjusted = Math.max(15000, Math.round(baseGrace / (1 + (wealthRatio - 1) * 0.22)));
      return Math.round(adjusted * profile.graceMultiplier);
    }
    return Math.round(baseGrace * profile.graceMultiplier);
  }

  private generateWaveSpec(waveNumber: number): WaveSpec {
    const profile = getDifficultyProfile();
    const clampedLevel = Math.max(1, Math.min(10, this.level));
    const onsetWave = this.getWinterOnsetWave();
    const assessment = this.getResourceAssessment(waveNumber);
    const stepGrowth = 3 + Math.floor(clampedLevel / 4);

    let baseline = 3 + Math.ceil(clampedLevel * 0.8);
    if (waveNumber === 2) {
      baseline += Math.max(2, stepGrowth - 1);
    } else if (waveNumber > 2) {
      baseline += (waveNumber - 1) * stepGrowth + Math.max(0, waveNumber - 4) * 3;
    }

    let kind: WaveKind = 'standard';
    if (waveNumber > onsetWave) {
      kind = (waveNumber - onsetWave) % 2 === 1 ? 'final' : 'major';
    } else if (waveNumber === onsetWave) {
      kind = 'major';
    } else if (waveNumber >= profile.earlyMajorMinWave && (assessment.isInfinite || assessment.resourcePressure >= 2.6) && waveNumber % 2 === 1) {
      kind = 'major';
    }

    const resourceCountMult = 1 + Math.min(2.35, Math.max(-0.18, assessment.resourcePressure * 0.27));
    const kindMult = kind === 'final' ? 1.32 : kind === 'major' ? 1.18 : 1.0;
    const count = Math.min(96, Math.max(3, Math.round(baseline * resourceCountMult * kindMult * profile.waveCountScale)));

    return { waveNumber, count, kind };
  }

  private initWaveDirector(): void {
    this.wavePlan = [];
    this.currentWaveSpec = null;
    this.currentWave = 0;
    this.pendingWaveSpawns = [];
    this.nextSpawnTimer = 0;
    this.interWaveTimer = 0;
    this.interWaveDuration = 0;
    this.lastSpawnRow = -1;
    this.laneWarnings = [];
    this.waveBannerTimer = 0;
    this.activeBannerWaveSpec = null;
    this.waveAnnounced = false;
    this.zombiesSpawned = 0;
    this.ordnanceHeat = 0;
    this.totalOrdnanceCast = 0;
    this.peakResourcePower = 0;
    this.spawnGraceTimer = this.getInitialSpawnGraceMs();
  }

  private computeSalvoSize(spec: WaveSpec): number {
    const profile = getDifficultyProfile();
    const assessment = this.getResourceAssessment(spec.waveNumber);
    const extraPressure = assessment.resourcePressure >= 3.2 || assessment.winterDepth >= 3.0 ? 1 : 0;
    const cap = profile.maxSalvoSize;
    if (spec.kind === 'final') {
      return Math.min(cap, 3 + Math.floor(Math.random() * 3) + extraPressure);
    }
    if (spec.kind === 'major') {
      return Math.min(cap, 3 + Math.floor(Math.random() * 2) + extraPressure);
    }
    if (cap <= 3 && spec.waveNumber <= 2 && !assessment.isInfinite && assessment.resourcePressure < 1.0) {
      return spec.count >= 6 && Math.random() > 0.5 ? 2 : 1;
    }
    if (spec.waveNumber === 1 && !assessment.isInfinite && assessment.resourcePressure < 1.0) {
      return Math.min(cap, spec.count >= 8 && Math.random() > 0.5 ? 3 : 2);
    }
    return Math.min(cap, 2 + extraPressure + (spec.count >= 12 && Math.random() > 0.4 ? 1 : 0));
  }

  private computeIntraSalvoGapMs(spec: WaveSpec): number {
    const profile = getDifficultyProfile();
    const assessment = this.getResourceAssessment(spec.waveNumber);
    const haste = 1 + Math.min(0.85, assessment.empowerment * 0.08);
    if (spec.kind === 'final') {
      return ((280 + Math.random() * 320) / haste) * profile.spawnGapMultiplier;
    }
    if (spec.kind === 'major') {
      return ((340 + Math.random() * 380) / haste) * profile.spawnGapMultiplier;
    }
    return ((440 + Math.random() * 440) / haste) * profile.spawnGapMultiplier;
  }

  private computeInterSalvoGapMs(spec: WaveSpec): number {
    const profile = getDifficultyProfile();
    const assessment = this.getResourceAssessment(spec.waveNumber);
    const haste = 1 + Math.min(1.4, assessment.empowerment * 0.12);
    const gapMult = profile.spawnGapMultiplier;
    if (spec.kind === 'final') {
      return Math.max(780, (2050 + Math.random() * 600) / haste) * gapMult;
    }
    if (spec.kind === 'major') {
      return Math.max(900, (2450 + Math.random() * 700) / haste) * gapMult;
    }
    if (spec.waveNumber === 1) {
      return Math.max(1500, (4300 + Math.random() * 850) / haste) * gapMult;
    }
    if (spec.waveNumber === 2) {
      return Math.max(1350, (3800 + Math.random() * 800) / haste) * gapMult;
    }
    const base = Math.max(2400, 3500 - spec.waveNumber * 120);
    return Math.max(1050, (base + Math.random() * 700) / haste) * gapMult;
  }

  private computeInterWaveDelayMs(completedWave: number): number {
    const profile = getDifficultyProfile();
    const assessment = this.getResourceAssessment(completedWave + 1);
    const onsetWave = this.getWinterOnsetWave();
    const compress = 1 + Math.min(1.6, Math.max(0, assessment.empowerment - 0.5) * 0.16);
    const mult = profile.interWaveMultiplier;
    if (completedWave >= onsetWave) {
      return Math.round(Math.max(13000, Math.round(34000 / compress)) * mult);
    }
    if (completedWave === 1) return Math.round(Math.max(18000, Math.round(42000 / compress)) * mult);
    if (completedWave === 2) return Math.round(Math.max(17000, Math.round(40000 / compress)) * mult);
    const base = Math.max(33000, 39000 - (this.level - 1) * 400);
    return Math.round(Math.max(15000, Math.round(base / compress)) * mult);
  }

  private computeStragglerDelayMs(completedWave: number): number {
    const profile = getDifficultyProfile();
    const assessment = this.getResourceAssessment(completedWave + 1);
    const compress = 1 + Math.min(1.5, Math.max(0, assessment.empowerment - 0.5) * 0.18);
    return Math.round(Math.max(9000, Math.round(23000 / compress)) * profile.interWaveMultiplier);
  }

  private computePostClearDelayMs(completedWave: number): number {
    const profile = getDifficultyProfile();
    const assessment = this.getResourceAssessment(completedWave + 1);
    const onsetWave = this.getWinterOnsetWave();
    const compress = 1 + Math.min(1.8, Math.max(0, assessment.empowerment - 0.4) * 0.2);
    const mult = profile.interWaveMultiplier;
    if (completedWave >= onsetWave) {
      return Math.round(Math.max(4500, Math.round(11500 / compress)) * mult);
    }
    if (completedWave <= 2) return Math.round(Math.max(7000, Math.round(14500 / compress)) * mult);
    return Math.round(Math.max(5500, Math.round(12500 / compress)) * mult);
  }

  private isHeavyEnemyKind(kind: EnemyUnitKind): boolean {
    return (
      kind === 'buckethead' ||
      kind === 'troll' ||
      kind === 'shieldbearer' ||
      kind === 'flame_drake' ||
      kind === 'draugr_jarl' ||
      kind === 'frost_giant' ||
      kind === 'magma_juggernaut'
    );
  }

  private pickSpawnRowsForWave(count: number): number[] {
    const numRows = Math.max(1, this.grid ? this.grid.rows : 5);
    const chosen: number[] = [];
    let prevRow = this.lastSpawnRow;

    while (chosen.length < count) {
      const bag: number[] = [];
      for (let r = 0; r < numRows; r++) {
        bag.push(r);
      }
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = bag[i];
        bag[i] = bag[j];
        bag[j] = tmp;
      }
      if (numRows > 1 && bag[0] === prevRow) {
        const swapIdx = 1 + Math.floor(Math.random() * (numRows - 1));
        const tmp = bag[0];
        bag[0] = bag[swapIdx];
        bag[swapIdx] = tmp;
      }
      for (let i = 0; i < bag.length && chosen.length < count; i++) {
        chosen.push(bag[i]);
        prevRow = bag[i];
      }
    }

    if (chosen.length > 0) {
      this.lastSpawnRow = chosen[chosen.length - 1];
    }
    return chosen;
  }

  private pickEnemyUnitForWave(spec: WaveSpec, spawnIndex: number): EnemyUnitKind {
    const profile = getDifficultyProfile();
    const { waveNumber, count, kind } = spec;
    const assessment = this.getResourceAssessment(waveNumber);
    const onsetWave = this.getWinterOnsetWave();
    const pacedWave = Math.max(1, Math.round(1 + (waveNumber - 1) * profile.rosterEscalationSpeed));
    const effectiveWave = pacedWave + Math.floor(Math.max(0, assessment.resourcePressure) * 0.85);
    const effectiveStage =
      this.level +
      Math.floor(assessment.winterDepth * 1.15) +
      Math.floor(Math.max(0, assessment.resourcePressure) * 0.95);
    const isLateClimax =
      kind === 'final' ||
      waveNumber >= onsetWave ||
      (kind === 'major' && effectiveStage >= 4) ||
      assessment.empowerment >= 2.4;
    const spawnRatio = count > 1 ? spawnIndex / (count - 1) : 1;
    const rand = Math.random();

    // Thematic frost roster in Jotunheim & Niflheim, featuring Rime-Jötunn Frostbreakers & Draugr Jarls
    if (this.realm === 'jotunheim' || this.realm === 'niflheim') {
      if (effectiveWave <= 2) {
        return 'small_troll';
      }
      if (effectiveWave === 3 && !isLateClimax) {
        if (spawnRatio >= 0.65 && rand > 0.35) {
          return rand > 0.62 ? 'fenrir_wolf' : 'conehead';
        }
        return 'small_troll';
      }
      if (!isLateClimax) {
        if (kind === 'major' && spawnIndex === Math.floor(count / 2)) {
          if (effectiveStage >= 4) return 'frost_giant';
          if (effectiveStage >= 3) return 'troll';
          return 'shieldbearer';
        }
        if (spawnRatio >= 0.72 && rand > 0.45) {
          if (effectiveStage >= 3 && rand > 0.62) return 'frost_giant';
          return rand > 0.45 ? 'troll' : 'draugr_jarl';
        }
        if (effectiveStage >= 3 || kind === 'major') {
          if (effectiveStage >= 3 && rand > 0.86) return 'draugr_jarl';
          if (rand > 0.72) return 'shieldbearer';
          if (rand > 0.55) return 'berserker';
          if (rand > 0.36) return 'fenrir_wolf';
          if (rand > 0.20) return 'conehead';
          return 'small_troll';
        }
        if (rand > 0.66) return 'fenrir_wolf';
        if (rand > 0.36) return 'conehead';
        return 'small_troll';
      }
      if (spawnIndex === Math.floor(count / 2)) {
        return effectiveStage >= 4 ? 'frost_giant' : 'troll';
      }
      if (rand > 0.78) return 'frost_giant';
      if (rand > 0.62) return 'troll';
      if (rand > 0.48) return 'draugr_jarl';
      if (effectiveStage >= 5 && rand > 0.36) return 'flame_drake';
      if (rand > 0.25) return 'shieldbearer';
      if (rand > 0.14) return 'berserker';
      return 'fenrir_wolf';
    }

    // Thematic fire roster in Muspelheim, introducing Magma Juggernauts, Flame Drakes & Jarls
    if (this.realm === 'muspelheim') {
      if (effectiveWave <= 2) {
        return 'basic';
      }
      if (effectiveWave === 3 && !isLateClimax) {
        return (spawnRatio >= 0.65 && rand > 0.40) ? 'fenrir_wolf' : 'basic';
      }
      if (!isLateClimax) {
        if (kind === 'major' && spawnIndex === Math.floor(count / 2)) {
          return effectiveStage >= 3 ? 'magma_juggernaut' : 'flame_drake';
        }
        if (effectiveStage >= 3 && spawnRatio >= 0.75 && rand > 0.58) {
          return 'magma_juggernaut';
        }
        if (spawnRatio >= 0.48 && rand > 0.55) {
          return rand > 0.75 ? 'draugr_jarl' : 'flame_drake';
        }
        if (rand > 0.68) return 'berserker';
        if (rand > 0.50) return 'shieldbearer';
        if (rand > 0.30) return 'fenrir_wolf';
        return 'basic';
      }
      if (spawnIndex === Math.floor(count / 2)) {
        return 'magma_juggernaut';
      }
      if (rand > 0.78) return 'magma_juggernaut';
      if (rand > 0.64) return 'frost_giant';
      if (rand > 0.44) return 'flame_drake';
      if (rand > 0.30) return 'draugr_jarl';
      if (rand > 0.18) return 'berserker';
      return 'shieldbearer';
    }

    // Early setup waves when resources & winter depth are still low
    if (effectiveWave <= 2 && !isLateClimax) {
      if (assessment.resourcePressure >= 1.2 && spawnRatio >= 0.55) {
        return rand > 0.5 ? 'conehead' : 'fenrir_wolf';
      }
      return 'basic';
    }

    if (effectiveWave === 3 && !isLateClimax) {
      if (spawnRatio >= 0.62) {
        if (effectiveStage >= 2 && rand > 0.58) return 'fenrir_wolf';
        if (effectiveStage >= 3 && rand > 0.45) return 'conehead';
        if (rand > 0.40) return 'small_troll';
      }
      return 'basic';
    }

    if (effectiveWave === 4 && !isLateClimax) {
      if (spawnRatio >= 0.70) {
        if (effectiveStage >= 3 && rand > 0.52) return 'shieldbearer';
        if (effectiveStage >= 2 && rand > 0.34) return 'conehead';
        if (rand > 0.42) return 'fenrir_wolf';
      }
      if (spawnRatio >= 0.48 && rand > 0.52) {
        return rand > 0.5 ? 'berserker' : 'small_troll';
      }
      return 'basic';
    }

    // Mid-game escalating waves prior to full Fimbulwinter climax
    if (!isLateClimax) {
      if (kind === 'major' && spawnIndex === Math.floor(count / 2)) {
        if (effectiveStage >= 6) return 'magma_juggernaut';
        if (effectiveStage >= 5) return 'frost_giant';
        if (effectiveStage >= 4) return 'draugr_jarl';
        if (effectiveStage >= 3) return 'shieldbearer';
        return 'conehead';
      }
      if (effectiveStage >= 4 && spawnRatio >= 0.75 && rand > 0.42) {
        if (effectiveStage >= 6 && rand > 0.70) return 'magma_juggernaut';
        if (effectiveStage >= 5 && rand > 0.62) return 'frost_giant';
        if (rand > 0.50) return 'draugr_jarl';
        return effectiveStage >= 5 && rand > 0.45 ? 'flame_drake' : 'troll';
      }
      if (effectiveStage >= 3 && spawnRatio >= 0.45 && rand > 0.70) {
        return rand > 0.65 ? 'draugr_jarl' : 'buckethead';
      }
      if (effectiveStage >= 2 && rand > 0.76) return 'shieldbearer';
      if (effectiveStage >= 2 && rand > 0.62) return 'berserker';
      if (effectiveStage >= 2 && rand > 0.48) return 'conehead';
      if (rand > 0.34) return 'fenrir_wolf';
      if (rand > 0.18) return 'small_troll';
      return 'basic';
    }

    // Fimbulwinter Climax & Endless Winter Waves — combined-arms heavy & aerial onslaught
    if (spawnIndex === Math.floor(count / 2)) {
      if (effectiveStage >= 6) return waveNumber % 2 === 0 ? 'magma_juggernaut' : 'frost_giant';
      if (effectiveStage >= 4) return kind === 'final' ? 'frost_giant' : 'draugr_jarl';
      return 'troll';
    }

    if (effectiveStage <= 3) {
      if (rand > 0.84) return 'draugr_jarl';
      if (rand > 0.70) return 'troll';
      if (rand > 0.54) return 'buckethead';
      if (rand > 0.38) return 'shieldbearer';
      if (rand > 0.24) return 'berserker';
      if (rand > 0.12) return 'fenrir_wolf';
      return 'conehead';
    }

    const juggCut = Math.max(0.80, 0.91 - (effectiveStage - 5) * 0.02);
    const frostCut = Math.max(0.64, 0.79 - (effectiveStage - 4) * 0.025);
    if (effectiveStage >= 5 && rand > juggCut) return 'magma_juggernaut';
    if (rand > frostCut) return 'frost_giant';
    if (rand > 0.55) return 'draugr_jarl';
    if (rand > 0.40) return 'flame_drake';
    if (rand > 0.29) return 'troll';
    if (rand > 0.19) return 'buckethead';
    if (rand > 0.10) return 'shieldbearer';
    return rand > 0.45 ? 'berserker' : 'fenrir_wolf';
  }

  private resolveDynamicEnemyKind(baseKind: EnemyUnitKind, assessment: ResourceAssessment): EnemyUnitKind {
    // If the player's live resource/tower deployment surged after the wave was queued, promote light spawns on the fly
    const e = assessment.empowerment;
    if (e < 1.8) return baseKind;
    const isLight = baseKind === 'basic' || baseKind === 'small_troll' || baseKind === 'conehead';
    if (!isLight) return baseKind;

    const promoteChance = Math.min(0.92, (e - 1.5) * 0.24);
    if (Math.random() > promoteChance) return baseKind;

    const r = Math.random();
    if (e >= 4.2) {
      if (r > 0.76) return 'frost_giant';
      if (r > 0.54) return 'magma_juggernaut';
      if (r > 0.34) return 'flame_drake';
      if (r > 0.16) return 'draugr_jarl';
      return 'troll';
    }
    if (r > 0.75) return 'draugr_jarl';
    if (r > 0.50) return 'flame_drake';
    if (r > 0.25) return 'buckethead';
    return 'shieldbearer';
  }

  private applyFimbulwinterScaling(attacker: Attacker, assessment: ResourceAssessment): void {
    const profile = getDifficultyProfile();
    const e = Math.max(0, assessment.empowerment);
    const hasBaseScale =
      profile.enemyHpMult !== 1 ||
      profile.enemyDamageMult !== 1 ||
      profile.enemySpeedMult !== 1;
    if (e <= 0.05 && !hasBaseScale) return;

    const empowerActive = e > 0.05;
    const hpMult = profile.enemyHpMult * (empowerActive ? (1 + e * 0.55 + Math.pow(Math.max(0, e - 1.15), 1.75) * 0.4) : 1);
    const dmgMult = profile.enemyDamageMult * (empowerActive ? (1 + e * 0.36 + Math.pow(Math.max(0, e - 1.4), 1.45) * 0.34) : 1);
    const speedMult = profile.enemySpeedMult * (empowerActive ? (1 + Math.min(1.4, e * 0.095)) : 1);
    const rateDiv = empowerActive ? (1 + Math.min(0.9, e * 0.085)) : 1;

    attacker.maxHealth = Math.max(10, Math.round(attacker.maxHealth * hpMult));
    attacker.health = attacker.maxHealth;
    attacker.trailHealth = attacker.maxHealth;
    if (attacker.armorThreshold > 0) {
      attacker.armorThreshold = Math.max(1, Math.round(attacker.armorThreshold * hpMult));
    }

    attacker.damage = Math.max(1, Math.round(attacker.damage * dmgMult));
    attacker.speed = attacker.speed * speedMult;
    if (empowerActive) {
      attacker.attackRate = Math.max(460, Math.round(attacker.attackRate / rateDiv));
      attacker.frostResistance = Math.min(0.95, attacker.frostResistance + e * 0.1);
      attacker.stunResistance = Math.min(0.95, attacker.stunResistance + e * 0.11);
      attacker.winterTier = e >= 5.5 ? 3 : e >= 2.6 ? 2 : e >= 1.1 ? 1 : 0;
    }
  }

  private addIncomingLaneWarning(row: number, durationMs: number, isHeavy: boolean): void {
    const existing = this.laneWarnings.find(w => w.row === row);
    if (existing) {
      existing.timer = Math.max(existing.timer, durationMs);
      existing.maxTimer = Math.max(existing.maxTimer, durationMs);
      existing.isHeavy = existing.isHeavy || isHeavy;
      return;
    }
    this.laneWarnings.push({
      row,
      timer: durationMs,
      maxTimer: durationMs,
      isHeavy
    });
  }

  private startNextWave(): void {
    const nextWaveNum = this.currentWave + 1;
    const spec = this.generateWaveSpec(nextWaveNum);
    this.currentWave = spec.waveNumber;
    this.currentWaveSpec = spec;
    this.wavePlan.push(spec);
    this.announceWave(spec);

    const rows = this.pickSpawnRowsForWave(spec.count);
    const leadInMs = (spec.kind === 'major' || spec.kind === 'final') ? 3000 : 2400;
    this.pendingWaveSpawns = [];

    let remainingInSalvo = this.computeSalvoSize(spec);
    for (let i = 0; i < spec.count; i++) {
      const unitKind = this.pickEnemyUnitForWave(spec, i);
      let delayMs: number;
      if (i === 0) {
        delayMs = leadInMs;
        remainingInSalvo--;
      } else if (remainingInSalvo > 0) {
        delayMs = this.computeIntraSalvoGapMs(spec);
        remainingInSalvo--;
      } else {
        delayMs = this.computeInterSalvoGapMs(spec);
        remainingInSalvo = this.computeSalvoSize(spec) - 1;
      }

      this.pendingWaveSpawns.push({
        row: rows[i],
        unitKind,
        delayMs,
        warned: false
      });
    }

    if (this.pendingWaveSpawns.length > 0) {
      this.nextSpawnTimer = this.pendingWaveSpawns[0].delayMs;
    }
  }

  private spawnQueuedEnemy(spawn: QueuedWaveSpawn): void {
    this.zombiesSpawned++;
    const assessment = this.getResourceAssessment();
    const unitKind = this.resolveDynamicEnemyKind(spawn.unitKind, assessment);
    if (this.isHeavyEnemyKind(unitKind)) {
      const existingWarn = this.laneWarnings.find(w => w.row === spawn.row);
      if (existingWarn) existingWarn.isHeavy = true;
    }

    const laneJitterY = (Math.random() - 0.5) * 8;
    const spawnY = (spawn.row + 0.5) * this.grid.cellHeight - 45 + laneJitterY;
    const spawnX = this.width + 10 + Math.random() * 18;
    let spawned: Attacker;

    switch (unitKind) {
      case 'magma_juggernaut':
        spawned = new MagmaJuggernaut(spawnX, spawnY, spawn.row);
        break;
      case 'frost_giant':
        spawned = new JotunnFrostbreaker(spawnX, spawnY, spawn.row);
        break;
      case 'draugr_jarl':
        spawned = new DraugrJarl(spawnX, spawnY, spawn.row);
        break;
      case 'troll':
        spawned = new Troll(spawnX, spawnY - 10, spawn.row);
        break;
      case 'flame_drake':
        spawned = new FlameDrake(spawnX, spawnY, spawn.row);
        break;
      case 'buckethead':
        spawned = new BucketheadZombie(spawnX, spawnY, spawn.row);
        break;
      case 'shieldbearer':
        spawned = new ShieldwallDraugr(spawnX, spawnY, spawn.row);
        break;
      case 'berserker':
        spawned = new BerserkerDraugr(spawnX, spawnY, spawn.row);
        break;
      case 'conehead':
        spawned = new ConeheadZombie(spawnX, spawnY, spawn.row);
        break;
      case 'fenrir_wolf':
        spawned = new FenrirRaider(spawnX, spawnY, spawn.row);
        break;
      case 'small_troll':
        spawned = new SmallTroll(spawnX, spawnY + 5, spawn.row);
        break;
      case 'basic':
      default:
        spawned = new BasicZombie(spawnX, spawnY, spawn.row);
        break;
    }

    this.applyFimbulwinterScaling(spawned, assessment);
    this.attackers.push(spawned);
  }

  restartBattle() {
    this.gameState = 'playing';
    this.zombiesKilled = 0;
    this.ambientCurrencyTimer = 4500;
    this.defenders = [];
    this.attackers = [];
    this.dyingEnemies = [];
    this.battleDebris = [];
    this.projectiles = [];
    this.valkyries = [];
    this.particles.clear();
    for (let i = 0; i < this.floatingTexts.length; i++) {
      this.floatingTextPool.push(this.floatingTexts[i]);
    }
    this.floatingTexts.length = 0;
    if (typeof document !== 'undefined') {
      document.body.className = this.city ? `theme-${this.realm} location-${this.city}` : `theme-${this.realm}`;
    }
    this.grid = new Grid(this.width, this.height, this.realm, this.city);
    this.sun = getStartingCurrencyForLevel(this.level);
    this.initWaveDirector();
    this.cachedBgGradient = null;
    this.cachedCastleCanvas = null;
    this.cachedAtmosKey = '';
    this.cachedAtmosBackCanvas = null;
    this.cachedAtmosFrontCanvas = null;
    this.cachedWaterwheelCanvas = null;
    this.cachedPinionCanvas = null;
    this.initWeather();
    for (let r = 0; r < this.grid.rows; r++) {
      this.valkyrieAvailable[r] = true;
    }
    this.realmEntranceTimer = 2.8;
    this.updateRealmHeader();
    this.renderSidebar();
    this.updateUI();
  }

  placeUnit(row: number, col: number, unitType: string) {
    const occupantIndex = this.defenders.findIndex(d => d.row === row && d.col === col);
    const isOccupied = occupantIndex !== -1;

    if (unitType === 'shovel') {
      if (isOccupied) {
        const d = this.defenders[occupantIndex];
        this.particles.emit(d.x + d.width/2, d.y + d.height/2, '#795548', 20, 5, 4, 300);
        this.defenders.splice(occupantIndex, 1);
        SoundManager.getInstance().playExplosion();
        this.deselectUnit();
      }
      return;
    }

    if (isOccupied) return;

    let unit: Defender | null = null;
    const x = this.grid.startX + col * this.grid.cellWidth + (this.grid.cellWidth - 60) / 2;
    const y = row * this.grid.cellHeight + (this.grid.cellHeight - 80) / 2;
    const isInf = getInfiniteResourcesForLevel(this.level);

    if (unitType === 'peashooter' && (isInf || this.sun >= 100)) {
      unit = new PeaShooter(x, y, row, col);
    } else if ((unitType === 'sunflower' || unitType.startsWith('sunflower_')) && (isInf || this.sun >= 50)) {
      const flowerRealm = unitType.startsWith('sunflower_') ? unitType.replace('sunflower_', '') : this.realm;
      unit = new SunFlower(x, y, row, col, flowerRealm);
    } else if (unitType === 'wallnut' && (isInf || this.sun >= 50)) {
      unit = new WallNut(x, y, row, col);
    } else if (unitType === 'torchwood' && (isInf || this.sun >= 175)) {
      unit = new Torchwood(x, y, row, col);
    } else if (unitType === 'cherrybomb' && (isInf || this.sun >= 150)) {
      unit = new CherryBomb(x, y, row, col);
    } else if (unitType === 'chomper' && (isInf || this.sun >= 150)) {
      unit = new Chomper(x, y, row, col);
    } else if (unitType === 'potatomine' && (isInf || this.sun >= 25)) {
      unit = new PotatoMine(x, y, row, col);
    } else if (unitType === 'snowpea' && (isInf || this.sun >= 175)) {
      unit = new SnowPea(x, y, row, col);
    } else if (unitType === 'repeater' && (isInf || this.sun >= 200)) {
      unit = new Repeater(x, y, row, col);
    } else if (unitType === 'kernelpult' && (isInf || this.sun >= 100)) {
      unit = new KernelPult(x, y, row, col);
    } else if (unitType === 'einherjar' && (isInf || this.sun >= 225)) {
      unit = new Einherjar(x, y, row, col);
    } else if (unitType === 'jalapeno' && (isInf || this.sun >= 125)) {
      if (!isInf) {
        this.sun -= 125;
      }
      this.updateUI();
      this.triggerScreenShake(450, 12);
      SoundManager.getInstance().playExplosion();
      const dragonDamage = this.computeOrdnanceDamage(1000);
      this.registerOrdnanceCast(1.15);
      const isDampened = dragonDamage < 650;
      const rowAttackers = this.attackersByRow[row];
      if (rowAttackers) {
        for (let zi = 0; zi < rowAttackers.length; zi++) {
          const z = rowAttackers[zi];
          z.takeDamage(dragonDamage);
          this.handleEnemyArmorBreak(z);
          this.addFloatingText(
            z.x + z.width / 2,
            z.y,
            isDampened ? `-${dragonDamage} ❄️` : `-${dragonDamage} 🔥`,
            isDampened ? '#7dd3fc' : '#ff5722',
            true
          );
        }
      }
      for (let i = 0; i < this.width; i += 40) {
        this.particles.emit(i, y + 20, '#ff5722', 15, 6, 5, 500);
        this.particles.emit(i, y + 20, '#ffeb3b', 10, 4, 3, 400);
      }
      this.deselectUnit();
      return; 
    }

    if (unit) {
      this.defenders.push(unit);
      if (!isInf) {
        this.sun -= unit.cost;
      }
      this.updateUI();
      SoundManager.getInstance().playPlant();
      this.particles.emit(x + 30, y + 40, '#ffd54f', 15, 4, 3, 400);

      this.deselectUnit();
    }
  }

  deselectUnit() {
    const unitCards = document.querySelectorAll('.unit-card');
    unitCards.forEach(c => c.classList.remove('selected'));
    this.selectedUnit = null;
  }

  updateRowBuckets() {
    const numRows = this.grid ? this.grid.rows : 5;
    while (this.attackersByRow.length < numRows) {
      this.attackersByRow.push([]);
    }
    while (this.defendersByRow.length < numRows) {
      this.defendersByRow.push([]);
    }
    for (let r = 0; r < numRows; r++) {
      this.attackersByRow[r].length = 0;
      this.defendersByRow[r].length = 0;
    }
    const aLen = this.attackers.length;
    for (let i = 0; i < aLen; i++) {
      const a = this.attackers[i];
      if (a.row >= 0 && a.row < numRows) {
        this.attackersByRow[a.row].push(a);
      }
    }
    const dLen = this.defenders.length;
    for (let i = 0; i < dLen; i++) {
      const d = this.defenders[i];
      if (!d.markedForDeletion && d.row >= 0 && d.row < numRows) {
        this.defendersByRow[d.row].push(d);
      }
    }
  }

  updateAttackerRowBuckets() {
    this.updateRowBuckets();
  }

  hasAttackerInRow(row: number, minX: number): boolean {
    const list = this.attackersByRow[row];
    if (!list || list.length === 0) return false;
    for (let i = 0; i < list.length; i++) {
      if (!list[i].markedForDeletion && list[i].x > minX) return true;
    }
    return false;
  }

  private spawnBattleDebris(
    x: number,
    y: number,
    groundY: number,
    kind: BattleDebrisKind,
    vx?: number,
    vy?: number
  ) {
    if (this.battleDebris.length > 36) {
      this.battleDebris.shift();
    }
    this.battleDebris.push({
      x,
      y,
      vx: vx !== undefined ? vx : 1.8 + Math.random() * 2.6,
      vy: vy !== undefined ? vy : -(4.2 + Math.random() * 2.4),
      rot: (Math.random() - 0.5) * 0.4,
      vRot: (Math.random() > 0.3 ? 1 : -1) * (0.14 + Math.random() * 0.14),
      groundY,
      bounced: false,
      life: 0,
      maxLife: 1050 + Math.random() * 250,
      kind
    });
  }

  public handleEnemyArmorBreak(zombie: Attacker) {
    if (!zombie.justBrokeArmor) return;
    zombie.justBrokeArmor = false;
    const zcx = zombie.x + zombie.width * 0.5;
    const headY = zombie.y + 18;
    const groundY = zombie.y + zombie.height - 6;

    SoundManager.getInstance().playArmorBreak();
    if (zombie.armorStyle === 'iron_bucket') {
      this.spawnBattleDebris(zcx, headY, groundY, 'iron_bucket', 2.4 + Math.random() * 2.2, -5.2);
      this.particles.emit(zcx, headY, '#cbd5e1', 12, 5, 3, 380);
      this.particles.emit(zcx, headY, '#fbbf24', 6, 4, 2, 260);
    } else if (zombie.armorStyle === 'bronze_cone') {
      this.spawnBattleDebris(zcx, headY - 8, groundY, 'bronze_cone', 2.6 + Math.random() * 2.4, -5.6);
      this.particles.emit(zcx, headY - 6, '#f59e0b', 12, 5, 3, 380);
      this.particles.emit(zcx, headY - 6, '#fef08a', 6, 4, 2, 260);
    } else if (zombie.armorStyle === 'tower_shield') {
      zombie.mass = 1.1;
      this.spawnBattleDebris(zcx - 10, zombie.y + 42, groundY, 'tower_shield', 2.2 + Math.random() * 2.0, -4.8);
      this.particles.emit(zcx - 10, zombie.y + 42, '#0f766e', 12, 5, 3, 380);
      this.particles.emit(zcx - 10, zombie.y + 42, '#38bdf8', 8, 4.5, 2.5, 300);
    } else if (zombie.armorStyle === 'frost_helm') {
      this.spawnBattleDebris(zcx - 4, headY - 2, groundY, 'frost_helm', 2.5 + Math.random() * 2.2, -5.4);
      this.particles.emit(zcx - 4, headY, '#bae6fd', 14, 5.2, 3.2, 400);
      this.particles.emit(zcx - 4, headY, '#38bdf8', 8, 4.5, 2.5, 320);
    } else if (zombie.armorStyle === 'runic_plate') {
      this.spawnBattleDebris(zcx - 2, headY - 2, groundY, 'jarl_crown', 2.6 + Math.random() * 2.2, -5.4);
      this.particles.emit(zcx, zombie.y + 38, '#fbbf24', 14, 5.2, 3.2, 400);
      this.particles.emit(zcx, zombie.y + 38, '#94a3b8', 8, 4.5, 2.5, 320);
    }
  }

  checkCollisions(deltaTime: number) {
    for (let pi = 0; pi < this.projectiles.length; pi++) {
      const proj = this.projectiles[pi];
      if (proj.markedForDeletion) continue;
      const rowZombies = this.attackersByRow[proj.row];
      if (!rowZombies || rowZombies.length === 0) continue;

      for (let zi = 0; zi < rowZombies.length; zi++) {
        const zombie = rowZombies[zi];
        if (zombie.markedForDeletion) continue;

        if (proj.x < zombie.x + zombie.width &&
            proj.x + proj.width > zombie.x) {
          const hitArmored = zombie.hasArmor();
          const isFire = proj instanceof FirePea;
          const isButter = proj instanceof Butter;
          const isIce = proj instanceof SnowProjectile;
          const finalDamage = zombie.modifyProjectileDamage(proj.damage, isFire, isButter, isIce);
          zombie.takeDamage(finalDamage);

          if (hitArmored) {
            const isHeavyMetal =
              zombie.armorStyle === 'iron_bucket' ||
              zombie.armorStyle === 'tower_shield' ||
              zombie.armorStyle === 'frost_helm' ||
              zombie.armorStyle === 'runic_plate';
            SoundManager.getInstance().playArmorHit(isHeavyMetal);
            const sparkColor = zombie.armorStyle === 'tower_shield'
              ? (isFire ? '#fb923c' : '#38bdf8')
              : zombie.armorStyle === 'frost_helm'
              ? (isFire ? '#fb923c' : '#bae6fd')
              : zombie.armorStyle === 'runic_plate'
              ? '#fde047'
              : zombie.armorStyle === 'iron_bucket'
              ? '#e2e8f0'
              : '#fbbf24';
            this.particles.emit(proj.x + proj.width, proj.y + proj.height * 0.5, sparkColor, 5, 4, 2, 220);
          } else {
            SoundManager.getInstance().playHit();
          }

          this.handleEnemyArmorBreak(zombie);

          if (zombie.justEnraged) {
            zombie.justEnraged = false;
            SoundManager.getInstance().playBerserkRoar();
            this.particles.emit(zombie.x + zombie.width * 0.5, zombie.y + 34, '#ef4444', 14, 4.8, 3, 360, -0.02);
            this.particles.emit(zombie.x + zombie.width * 0.5, zombie.y + 34, '#fb923c', 8, 3.8, 2.4, 300, -0.03);
            this.addFloatingText(zombie.x + zombie.width / 2, zombie.y - 16, 'RAGE! 🔥', '#fb923c', true);
          }

          let damageColor = '#ffffff';
          if (isIce) {
            const chillMs = Math.round(5000 * (1 - zombie.frostResistance));
            if (chillMs > 0) {
              zombie.slowTimer = Math.max(zombie.slowTimer, chillMs);
            }
            damageColor = '#81d4fa';
            this.particles.emit(
              proj.x + proj.width,
              proj.y + proj.height / 2,
              zombie.frostResistance > 0 ? '#e2e8f0' : '#81d4fa',
              6,
              3,
              2,
              200
            );
          } else if (isFire) {
            zombie.slowTimer = 0;
            damageColor = '#ff9800';
            this.particles.emit(proj.x + proj.width, proj.y + proj.height/2, '#ff9800', 8, 4, 3, 300);
          } else if (isButter) {
            const stunned = zombie.applyStun(4000);
            damageColor = stunned ? '#ffeb3b' : '#cbd5e1';
            this.particles.emit(
              proj.x + proj.width,
              proj.y + proj.height / 2,
              stunned ? '#ffeb3b' : '#cbd5e1',
              stunned ? 8 : 5,
              4,
              3,
              stunned ? 300 : 200
            );
          } else if (zombie.enemyKind === 'troll' || zombie.enemyKind === 'small_troll') {
            this.particles.emit(proj.x + proj.width, proj.y + proj.height/2, '#94a3b8', 5, 3.2, 2.2, 220);
          } else if (zombie.enemyKind === 'frost_giant') {
            this.particles.emit(proj.x + proj.width, proj.y + proj.height/2, '#bae6fd', 5, 3.2, 2.2, 220);
          } else if (zombie.enemyKind === 'flame_drake' || zombie.enemyKind === 'magma_juggernaut') {
            this.particles.emit(proj.x + proj.width, proj.y + proj.height/2, '#fb923c', 5, 3.2, 2.2, 220);
          } else if (zombie.enemyKind === 'draugr_jarl') {
            this.particles.emit(proj.x + proj.width, proj.y + proj.height/2, '#fbbf24', 5, 3.2, 2.2, 220);
          } else {
            this.particles.emit(proj.x + proj.width, proj.y + proj.height/2, '#38bdf8', 5, 3, 2, 200);
          }
          
          this.addFloatingText(zombie.x + zombie.width / 2, zombie.y - 4, `-${finalDamage}`, damageColor);
          proj.markedForDeletion = true;
          break; 
        }
      }
    }

    for (const zombie of this.attackers) {
      let isEating = false;

      // Fortress breach defense check
      if (zombie.x < this.grid.startX) {
        if (this.valkyrieAvailable[zombie.row]) {
          this.valkyrieAvailable[zombie.row] = false;
          this.valkyries.push(new Valkyrie(this.grid.startX - 35, (zombie.row + 0.5) * this.grid.cellHeight - 37.5, zombie.row, this.realm, this.city));
          this.odinCommandTimer = 1350;
          this.triggerScreenShake(300, 6);
          SoundManager.getInstance().playWave();
        } else if (zombie.x < this.grid.startX - 70 && this.gameState === 'playing') {
          // Fortress breached!
          this.gameState = 'defeat';
          this.triggerScreenShake(1000, 15);
          SoundManager.getInstance().playDefeat();
        }
      }

      for (const valk of this.valkyries) {
        if (zombie.row === valk.row && zombie.x < valk.x + valk.width && zombie.x + zombie.width > valk.x) {
          zombie.takeDamage(1000);
          if (this.isDwarvenWaterwayCity()) {
            this.addFloatingText(zombie.x + zombie.width/2, zombie.y - 10, '-1000 🌊', '#2dd4bf', true);
            this.particles.emit(zombie.x, zombie.y + zombie.height/2, '#2dd4bf', 12, 5, 4, 300);
            this.particles.emit(zombie.x, zombie.y + zombie.height/2, '#e0f2fe', 8, 3, 2, 200);
          } else if (this.isDwarvenForgeCity()) {
            this.addFloatingText(zombie.x + zombie.width/2, zombie.y - 10, '-1000 🔥', '#ff8c00', true);
            this.particles.emit(zombie.x, zombie.y + zombie.height/2, '#ff3d00', 10, 5, 4, 300);
          } else {
            this.addFloatingText(zombie.x + zombie.width/2, zombie.y - 10, '-1000 ⚡', '#ffd54f', true);
            this.particles.emit(zombie.x, zombie.y + zombie.height/2, '#ffb300', 10, 5, 4, 300);
          }
        }
      }

      const rowDefs = this.defendersByRow[zombie.row];
      if (rowDefs) {
        let targetDefender: Defender | null = null;

        for (let di = 0; di < rowDefs.length; di++) {
          const defender = rowDefs[di];
          if (defender.markedForDeletion) continue;

          // Winged Flame Drakes glide directly over buried Potato Mines
          if (zombie.isFlying && defender instanceof PotatoMine) continue;

          const directContact =
            zombie.x < defender.x + defender.width &&
            zombie.x + zombie.width > defender.x;
          const reachContact =
            zombie.attackReach > 0 &&
            zombie.x - zombie.attackReach < defender.x + defender.width &&
            zombie.x + zombie.width > defender.x;

          if (!directContact && !reachContact) continue;

          if (directContact && !zombie.isFlying && defender instanceof PotatoMine && defender.isArmed) {
            defender.markedForDeletion = true;
            const mineDamage = this.computeOrdnanceDamage(1800);
            this.registerOrdnanceCast(0.25);
            this.particles.emitExplosion(defender.x + defender.width / 2, defender.y + defender.height / 2);
            this.triggerScreenShake(400, 10);
            SoundManager.getInstance().playExplosion();
            this.addFloatingText(
              defender.x + defender.width / 2,
              defender.y - 10,
              `-${mineDamage} 💥`,
              mineDamage < 1100 ? '#7dd3fc' : '#ff5722',
              true
            );
            const rowAttackers = this.attackersByRow[defender.row];
            if (rowAttackers) {
              for (let zi = 0; zi < rowAttackers.length; zi++) {
                const z = rowAttackers[zi];
                if (!z.isFlying && Math.abs(z.x - defender.x) < 80) {
                  if (mineDamage >= z.health) {
                    z.overkilled = true;
                  }
                  z.takeDamage(mineDamage);
                  this.handleEnemyArmorBreak(z);
                }
              }
            }
            continue;
          }

          if (
            directContact &&
            !zombie.isFlying &&
            defender instanceof Chomper &&
            !defender.isDigesting &&
            zombie.x - defender.x < defender.range &&
            zombie.x - defender.x > -20
          ) {
            if (zombie.maxHealth > 950 || zombie.winterTier >= 2) {
              zombie.takeDamage(600);
              this.handleEnemyArmorBreak(zombie);
              defender.isDigesting = true;
              defender.digestTimer = Math.max(0, defender.digestDuration - 6500);
              this.addFloatingText(defender.x + defender.width, defender.y - 10, 'Crunch! -600 🦷', '#ab47bc', true);
              this.particles.emit(defender.x + defender.width, defender.y + defender.height / 2, '#ab47bc', 16, 5, 4, 300);
              if (zombie.markedForDeletion) {
                targetDefender = null;
                break;
              }
            } else {
              zombie.swallowed = true;
              zombie.markedForDeletion = true;
              defender.isDigesting = true;
              defender.digestTimer = 0;
              this.addFloatingText(defender.x + defender.width, defender.y - 10, 'Crunch! 🦷', '#ab47bc', true);
              this.particles.emit(defender.x + defender.width, defender.y + defender.height / 2, '#ab47bc', 20, 5, 4, 300);
              targetDefender = null;
              break;
            }
          }

          if (!targetDefender || defender.x > targetDefender.x) {
            targetDefender = defender;
          }
        }

        if (!zombie.markedForDeletion && targetDefender) {
          isEating = true;
          const atkRate = zombie.getEffectiveAttackRate();
          if (!zombie.isStunned) {
            const effectiveDt = zombie.isSlowed ? deltaTime * 0.5 : deltaTime;
            zombie.attackTimer += effectiveDt;
            if (zombie.attackTimer >= atkRate) {
              zombie.attackTimer -= atkRate;
              zombie.onMeleeStrike();
              targetDefender.takeDamage(zombie.damage);
              SoundManager.getInstance().playEnemyAttack(zombie.attackStyle);

              const hitX = targetDefender.x + targetDefender.width * 0.65;
              const hitY = targetDefender.y + targetDefender.height * 0.48;
              if (zombie.attackStyle === 'heavy') {
                if (this.shakeTimer <= 0) {
                  const shakeMag = zombie.enemyKind === 'magma_juggernaut' ? 4 : 3;
                  this.triggerScreenShake(140, shakeMag);
                }
                const groundCol =
                  zombie.enemyKind === 'frost_giant'
                    ? '#bae6fd'
                    : zombie.enemyKind === 'magma_juggernaut'
                    ? '#44403c'
                    : '#94a3b8';
                const sparkCol =
                  zombie.enemyKind === 'frost_giant'
                    ? '#38bdf8'
                    : zombie.enemyKind === 'magma_juggernaut'
                    ? '#f97316'
                    : zombie.enemyKind === 'draugr_jarl' && zombie.enraged
                    ? '#ef4444'
                    : '#fbbf24';
                this.particles.emit(hitX, targetDefender.y + targetDefender.height - 6, groundCol, 8, 4, 3, 320);
                this.particles.emit(hitX, hitY, sparkCol, 6, 3.5, 2.4, 240);
              } else if (zombie.attackStyle === 'fire_breath') {
                this.particles.emit(hitX, hitY, '#fb923c', 9, 4.2, 3, 280, -0.03);
                this.particles.emit(hitX, hitY, '#fef08a', 5, 3, 2, 210, -0.02);
              } else if (zombie.attackStyle === 'bite') {
                this.particles.emit(hitX, hitY, '#5eead4', 6, 3.6, 2.2, 200);
                this.particles.emit(hitX, hitY, '#ef4444', 4, 2.6, 2, 220);
              } else {
                const sparkCol = zombie.attackStyle === 'blade' ? '#e0f2fe' : '#fde047';
                this.particles.emit(hitX, hitY, sparkCol, 5, 3, 2, 200);
                this.particles.emit(hitX, hitY, '#ef4444', 3, 2.2, 2, 220);
              }
            }
          }
        }
      }
      if (!zombie.markedForDeletion) {
        zombie.isEating = isEating;
        if (!isEating) {
          zombie.attackTimer = Math.min(zombie.attackTimer, zombie.getEffectiveAttackRate() * 0.4);
        }
      }
    }
  }

  update(deltaTime: number) {
    if (this.realmEntranceTimer > 0) {
      this.realmEntranceTimer -= deltaTime / 1000;
      if (this.realmEntranceTimer < 0) this.realmEntranceTimer = 0;
    }

    if (this.waveBannerTimer > 0) {
      this.waveBannerTimer -= deltaTime / 1000;
      if (this.waveBannerTimer < 0) this.waveBannerTimer = 0;
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer -= deltaTime;
      if (this.shakeTimer < 0) this.shakeTimer = 0;
    }

    if (this.odinCommandTimer > 0) {
      this.odinCommandTimer -= deltaTime;
    }

    const dtScale = deltaTime / 16.667;

    // Update floating texts (O(1) swap-and-pop with object pool)
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life += deltaTime;
      ft.y += ft.vy * dtScale;
      ft.alpha = Math.max(0, 1 - ft.life / ft.maxLife);
      if (ft.life >= ft.maxLife) {
        const last = this.floatingTexts.pop();
        if (i < this.floatingTexts.length && last) {
          this.floatingTexts[i] = last;
        }
        this.floatingTextPool.push(ft);
      }
    }

    // Update dynamic weather particles
    const w = this.width;
    const h = this.height;
    for (let i = 0; i < this.weatherParticles.length; i++) {
      const p = this.weatherParticles[i];
      p.x += p.vx * dtScale;
      p.y += p.vy * dtScale;
      p.angle += p.vAngle * dtScale;

      if (p.x < -20 || p.x > w + 20 || p.y < -20 || p.y > h + 20) {
        this.setWeatherParticleProps(p, false);
      }
    }

    // Update incoming lane call warnings
    for (let i = this.laneWarnings.length - 1; i >= 0; i--) {
      this.laneWarnings[i].timer -= deltaTime;
      if (this.laneWarnings[i].timer <= 0) {
        this.laneWarnings.splice(i, 1);
      }
    }

    if (this.gameState === 'playing') {
      if (this.ordnanceHeat > 0) {
        this.ordnanceHeat = Math.max(0, this.ordnanceHeat - deltaTime * 0.00004);
      }

      if (this.realmEntranceTimer <= 0) {
        if (!getInfiniteResourcesForLevel(this.level)) {
          this.ambientCurrencyTimer += deltaTime;
          if (this.ambientCurrencyTimer >= this.ambientCurrencyInterval) {
            this.ambientCurrencyTimer -= this.ambientCurrencyInterval;
            this.sun += 25;
            this.updateUI();
            const currency = getRealmCurrency(this.realm);
            const dropX = this.grid.startX + (0.15 + Math.random() * 0.55) * Math.max(120, this.width - this.grid.startX);
            const dropY = Math.max(48, this.height * 0.16 + Math.random() * (this.height * 0.25));
            this.addFloatingText(dropX, dropY, `+25 ${currency.symbol}`, currency.color, true);
            this.particles.emit(dropX, dropY, currency.particleColor, 12, 3.5, 2.5, 380);
            SoundManager.getInstance().playSun();
          }
        }

        // Endless Fimbulwinter wave director: winter deepens every wave with no final victory
        if (this.spawnGraceTimer > 0) {
          this.spawnGraceTimer -= deltaTime;
          if (this.spawnGraceTimer <= 0) {
            this.spawnGraceTimer = 0;
            this.startNextWave();
          }
        } else if (this.pendingWaveSpawns.length > 0) {
          this.nextSpawnTimer -= deltaTime;

          let timeUntilSpawn = this.nextSpawnTimer;
          for (let i = 0; i < this.pendingWaveSpawns.length; i++) {
            if (i > 0) {
              timeUntilSpawn += this.pendingWaveSpawns[i].delayMs;
            }
            if (timeUntilSpawn > 1900) break;
            const upcoming = this.pendingWaveSpawns[i];
            if (!upcoming.warned) {
              upcoming.warned = true;
              this.addIncomingLaneWarning(
                upcoming.row,
                Math.max(950, timeUntilSpawn + 350),
                this.isHeavyEnemyKind(upcoming.unitKind)
              );
            }
          }

          while (this.pendingWaveSpawns.length > 0 && this.nextSpawnTimer <= 0) {
            const ready = this.pendingWaveSpawns.shift()!;
            this.spawnQueuedEnemy(ready);

            if (this.pendingWaveSpawns.length > 0) {
              this.nextSpawnTimer += this.pendingWaveSpawns[0].delayMs;
            } else {
              this.interWaveDuration = this.computeInterWaveDelayMs(this.currentWave);
              this.interWaveTimer = this.interWaveDuration;
            }
          }
        } else {
          if (this.attackers.length === 0) {
            this.interWaveTimer = Math.min(
              this.interWaveTimer,
              this.computePostClearDelayMs(this.currentWave)
            );
          } else {
            const completedSpec = this.currentWaveSpec;
            const stragglerCap = completedSpec ? Math.max(1, Math.floor(completedSpec.count * 0.15)) : 1;
            const elapsedInterWave = this.interWaveDuration - this.interWaveTimer;
            if (elapsedInterWave >= 16000 && this.attackers.length <= stragglerCap) {
              this.interWaveTimer = Math.min(
                this.interWaveTimer,
                this.computeStragglerDelayMs(this.currentWave)
              );
            }
          }
          this.interWaveTimer -= deltaTime;
          if (this.interWaveTimer <= 0) {
            this.interWaveTimer = 0;
            this.startNextWave();
          }
        }
      }
    }

    this.updateRowBuckets();
    const numDef = this.defenders.length;
    for (let i = 0; i < numDef; i++) this.defenders[i].update(deltaTime, this);
    const numAtt = this.attackers.length;
    for (let i = 0; i < numAtt; i++) this.attackers[i].update(deltaTime, this);
    const numProj = this.projectiles.length;
    for (let i = 0; i < numProj; i++) this.projectiles[i].update(deltaTime, this);
    const numValk = this.valkyries.length;
    for (let i = 0; i < numValk; i++) this.valkyries[i].update(deltaTime, this);
    this.particles.update(deltaTime);

    // Update tumbling helmets, weapons, & crag-stone battle debris
    const debrisTimeScale = deltaTime / 16;
    for (let i = this.battleDebris.length - 1; i >= 0; i--) {
      const db = this.battleDebris[i];
      db.life += deltaTime;
      db.x += db.vx * debrisTimeScale;
      db.vy += 0.28 * debrisTimeScale;
      db.y += db.vy * debrisTimeScale;
      db.rot += db.vRot * debrisTimeScale;
      if (db.y >= db.groundY) {
        db.y = db.groundY;
        if (!db.bounced) {
          db.bounced = true;
          db.vy = -Math.abs(db.vy) * 0.42;
          db.vx *= 0.62;
          db.vRot *= 0.55;
        } else {
          db.vy = 0;
          db.vx *= 0.85;
          db.vRot *= 0.8;
        }
      }
      if (db.life >= db.maxLife) {
        this.battleDebris.splice(i, 1);
      }
    }

    // Update non-blocking defeated enemy topple & soul-banishment sequences
    for (let i = this.dyingEnemies.length - 1; i >= 0; i--) {
      const de = this.dyingEnemies[i];
      de.timer += deltaTime;
      const p = Math.min(1, de.timer / de.duration);
      const ease = 1 - Math.pow(1 - p, 2.4);
      const att = de.attacker;
      if (att.overkilled) {
        att.scaleX = 1 + ease * 0.22;
        att.scaleY = 1 - ease * 0.28;
        att.offsetY = ease * 10;
      } else {
        att.rotation = ease * 1.38;
        att.offsetX = ease * 16;
        att.offsetY = ease * 22;
        att.recoilX = 0;
      }
      de.soulY -= (deltaTime / 16) * 0.95;
      if (de.timer >= de.duration) {
        this.dyingEnemies.splice(i, 1);
      }
    }
    
    this.checkCollisions(deltaTime);

    let anyDefDel = false;
    for (let i = 0; i < this.defenders.length; i++) {
      if (this.defenders[i].markedForDeletion) { anyDefDel = true; break; }
    }
    if (anyDefDel) {
      let writeIdx = 0;
      for (let i = 0; i < this.defenders.length; i++) {
        const d = this.defenders[i];
        if (d.markedForDeletion) {
          this.particles.emit(d.x + d.width * 0.5, d.y + d.height * 0.5, '#4caf50', 20, 5, 4, 400);
        } else {
          this.defenders[writeIdx++] = d;
        }
      }
      this.defenders.length = writeIdx;
    }

    let anyAttDel = false;
    for (let i = 0; i < this.attackers.length; i++) {
      if (this.attackers[i].markedForDeletion) { anyAttDel = true; break; }
    }
    if (anyAttDel) {
      let writeIdx = 0;
      for (let i = 0; i < this.attackers.length; i++) {
        const a = this.attackers[i];
        if (!a.markedForDeletion) {
          this.attackers[writeIdx++] = a;
          continue;
        }
        this.zombiesKilled++;
          if (!a.swallowed) {
            const acx = a.x + a.width * 0.5;
            const acy = a.y + a.height * 0.5;
            const groundY = a.y + a.height - 5;
            const isHeavy =
              a.enemyKind === 'troll' ||
              a.enemyKind === 'buckethead' ||
              a.enemyKind === 'shieldbearer' ||
              a.enemyKind === 'flame_drake' ||
              a.enemyKind === 'draugr_jarl' ||
              a.enemyKind === 'frost_giant' ||
              a.enemyKind === 'magma_juggernaut';
            SoundManager.getInstance().playEnemyDeath(isHeavy);

            if (a.enemyKind === 'magma_juggernaut') {
              if (this.shakeTimer <= 0) {
                this.triggerScreenShake(210, 5);
              }
              this.particles.emit(acx, acy, '#292524', 18, 5.6, 4.5, 540);
              this.particles.emit(acx, acy, '#f97316', 14, 5.0, 3.6, 480, -0.02);
              this.particles.emit(acx, acy - 6, '#fef08a', 10, 4.2, 2.6, 440, -0.03);
              this.spawnBattleDebris(acx - 10, acy, groundY, 'magma_slag', -2.4, -4.8);
              this.spawnBattleDebris(acx + 10, acy - 6, groundY, 'magma_slag', 2.8, -5.2);
            } else if (a.enemyKind === 'frost_giant') {
              if (this.shakeTimer <= 0) {
                this.triggerScreenShake(190, 4.5);
              }
              this.particles.emit(acx, acy, '#0284c7', 16, 5.4, 4.2, 520);
              this.particles.emit(acx, acy, '#bae6fd', 14, 4.8, 3.4, 460);
              this.particles.emit(acx, acy - 6, '#f0f9ff', 8, 4.0, 2.5, 440, -0.02);
              this.spawnBattleDebris(acx - 10, acy, groundY, 'ice_maul', -2.2, -4.6);
              this.spawnBattleDebris(acx + 9, acy - 5, groundY, 'crag_stone', 2.6, -4.9);
            } else if (a.enemyKind === 'draugr_jarl') {
              if (this.shakeTimer <= 0) {
                this.triggerScreenShake(150, 3.5);
              }
              this.particles.emit(acx, acy, '#991b1b', 14, 5.0, 3.6, 460);
              this.particles.emit(acx, acy, '#fbbf24', 12, 4.6, 3.0, 480, -0.02);
              this.particles.emit(acx, acy - 8, '#ef4444', 10, 3.8, 2.5, 460, -0.03);
              this.spawnBattleDebris(acx - 10, acy - 2, groundY, 'dane_axe', -2.3, -4.8);
            } else if (a.enemyKind === 'troll') {
              if (this.shakeTimer <= 0) {
                this.triggerScreenShake(180, 4);
              }
              this.particles.emit(acx, acy, '#64748b', 18, 5.5, 4.5, 520);
              this.particles.emit(acx, acy, '#65a30d', 8, 4, 3, 420);
              this.particles.emit(acx, acy, '#fbbf24', 10, 4.5, 2.5, 460, -0.02);
              this.spawnBattleDebris(acx - 8, acy, groundY, 'crag_stone', -2.2, -4.5);
              this.spawnBattleDebris(acx + 10, acy - 6, groundY, 'crag_stone', 2.8, -5.0);
            } else if (a.enemyKind === 'flame_drake') {
              this.particles.emit(acx, acy, '#292524', 14, 5.2, 4.0, 460);
              this.particles.emit(acx, acy, '#fb923c', 12, 4.8, 3.2, 420, -0.03);
              this.particles.emit(acx, acy - 6, '#fef08a', 8, 3.5, 2.4, 380, -0.04);
              this.spawnBattleDebris(acx - 6, acy, groundY + 8, 'crag_stone', -1.8, -4.0);
            } else if (a.enemyKind === 'fenrir_wolf') {
              this.particles.emit(acx, acy, '#334155', 12, 4.8, 3.2, 380);
              this.particles.emit(acx, acy - 4, '#5eead4', 10, 3.8, 2.4, 440, -0.03);
            } else if (a.enemyKind === 'berserker') {
              this.particles.emit(acx, acy, '#78350f', 12, 4.8, 3.4, 420);
              this.particles.emit(acx, acy - 8, '#ef4444', 12, 3.8, 2.6, 480, -0.03);
              this.spawnBattleDebris(acx - 10, acy, groundY, 'axe', -2.4, -4.6);
              this.spawnBattleDebris(acx + 6, acy - 4, groundY, 'axe', 2.1, -4.8);
            } else if (a.enemyKind === 'small_troll') {
              this.particles.emit(acx, acy, '#475569', 12, 4.5, 3.5, 420);
              this.particles.emit(acx, acy, '#a3e635', 6, 3.5, 2.5, 360);
              this.spawnBattleDebris(acx - 6, acy, groundY, 'club', -1.8, -4.2);
            } else {
              const soulCol = a.enemyKind === 'buckethead'
                ? '#f87171'
                : a.enemyKind === 'conehead'
                ? '#fbbf24'
                : '#38bdf8';
              this.particles.emit(acx, acy, '#64748b', 12, 4.8, 3.2, 420);
              this.particles.emit(acx, acy - 8, soulCol, 10, 3.2, 2.5, 500, -0.03);
              const weaponKind: BattleDebrisKind = a.enemyKind === 'buckethead'
                ? 'axe'
                : a.enemyKind === 'conehead'
                ? 'mace'
                : a.enemyKind === 'shieldbearer'
                ? 'spear'
                : 'sword';
              this.spawnBattleDebris(acx - 8, acy, groundY, weaponKind, -1.6 + Math.random() * 1.4, -4.4);
            }

            if (a.overkilled) {
              this.particles.emit(acx, acy, '#1e293b', 14, 6, 4, 480);
            }

            // Prepare entity for visual death sequence (suppress health bar & hit flash)
            a.flashTimer = 0;
            a.lastDamageTimer = 0;
            a.isStunned = false;
            if (this.dyingEnemies.length >= 18) {
              this.dyingEnemies.shift();
            }
            const wispColor = a.enemyKind === 'buckethead' || a.enemyKind === 'berserker'
              ? '#f87171'
              : a.enemyKind === 'flame_drake' || a.enemyKind === 'magma_juggernaut'
              ? '#fb923c'
              : a.enemyKind === 'frost_giant'
              ? '#7dd3fc'
              : a.enemyKind === 'draugr_jarl'
              ? '#f59e0b'
              : a.enemyKind === 'fenrir_wolf'
              ? '#5eead4'
              : a.enemyKind === 'conehead' || a.enemyKind === 'troll'
              ? '#fbbf24'
              : a.enemyKind === 'small_troll'
              ? '#bef264'
              : '#38bdf8';
            this.dyingEnemies.push({
              attacker: a,
              timer: 0,
              duration: a.overkilled ? 320 : 480,
              soulX: acx,
              soulY: a.y + 16,
              soulColor: wispColor
            });
          }
      }
      this.attackers.length = writeIdx;
    }

    let anyProjDel = false;
    for (let i = 0; i < this.projectiles.length; i++) {
      if (this.projectiles[i].markedForDeletion) { anyProjDel = true; break; }
    }
    if (anyProjDel) {
      let writeIdx = 0;
      for (let i = 0; i < this.projectiles.length; i++) {
        if (!this.projectiles[i].markedForDeletion) {
          this.projectiles[writeIdx++] = this.projectiles[i];
        }
      }
      this.projectiles.length = writeIdx;
    }

    let anyValkDel = false;
    for (let i = 0; i < this.valkyries.length; i++) {
      if (this.valkyries[i].markedForDeletion) { anyValkDel = true; break; }
    }
    if (anyValkDel) {
      let writeIdx = 0;
      for (let i = 0; i < this.valkyries.length; i++) {
        if (!this.valkyries[i].markedForDeletion) {
          this.valkyries[writeIdx++] = this.valkyries[i];
        }
      }
      this.valkyries.length = writeIdx;
    }
  }

  private buildCastleCache(dpr: number, wallW: number, height: number) {
    const offscreen = document.createElement('canvas');
    offscreen.width = Math.ceil(wallW * dpr);
    offscreen.height = Math.ceil(height * dpr);
    const ctx = offscreen.getContext('2d');
    if (!ctx) return;

    ctx.scale(dpr, dpr);
    ctx.save();
    const isLight = this.isLightTheme;

    // Procedural stone masonry fortification wall
    const wallGrad = ctx.createLinearGradient(0, 0, wallW, 0);
    if (isLight) {
      if (this.realm === 'jotunheim' || this.realm === 'niflheim' || this.realm === 'helheim') {
        wallGrad.addColorStop(0, '#e0f2fe');
        wallGrad.addColorStop(0.7, '#bae6fd');
        wallGrad.addColorStop(1, '#93c5fd');
      } else if (this.realm === 'asgard' || this.realm === 'alfheim') {
        wallGrad.addColorStop(0, '#fef9c3');
        wallGrad.addColorStop(0.7, '#fde68a');
        wallGrad.addColorStop(1, '#fcd34d');
      } else if (this.isDwarvenWaterwayCity()) {
        if (this.city === 'andvaris-falls') {
          wallGrad.addColorStop(0, '#e0f2fe');
          wallGrad.addColorStop(0.4, '#bae6fd');
          wallGrad.addColorStop(0.75, '#7dd3fc');
          wallGrad.addColorStop(1, '#38bdf8');
        } else {
          // Althjof's Wheel (Light Mode): Dressed Nordic limestone & damp canal slate
          wallGrad.addColorStop(0, '#f1f5f9');
          wallGrad.addColorStop(0.45, '#e2e8f0');
          wallGrad.addColorStop(0.8, '#cbd5e1');
          wallGrad.addColorStop(1, '#94a3b8');
        }
      } else if (this.isDwarvenForgeCity()) {
        wallGrad.addColorStop(0, '#fef3c7');
        wallGrad.addColorStop(0.5, '#fde68a');
        wallGrad.addColorStop(0.85, '#fcd34d');
        wallGrad.addColorStop(1, '#fbbf24');
      } else if (this.realm === 'muspelheim') {
        wallGrad.addColorStop(0, '#ffedd5');
        wallGrad.addColorStop(0.7, '#fed7aa');
        wallGrad.addColorStop(1, '#fdba74');
      } else {
        wallGrad.addColorStop(0, '#f1f5f9');
        wallGrad.addColorStop(0.7, '#e2e8f0');
        wallGrad.addColorStop(1, '#cbd5e1');
      }
    } else {
      if (this.realm === 'jotunheim' || this.realm === 'niflheim' || this.realm === 'helheim') {
        wallGrad.addColorStop(0, '#102030');
        wallGrad.addColorStop(0.7, '#1b334a');
        wallGrad.addColorStop(1, '#2c4d68');
      } else if (this.realm === 'asgard' || this.realm === 'alfheim') {
        wallGrad.addColorStop(0, '#3a2d12');
        wallGrad.addColorStop(0.7, '#5c481e');
        wallGrad.addColorStop(1, '#8c6d2d');
      } else if (this.isDwarvenWaterwayCity()) {
        // Althjof's Wheel & Andvari's Falls: Damp subterranean dwarven river masonry
        wallGrad.addColorStop(0, '#0c151a');
        wallGrad.addColorStop(0.4, '#152229');
        wallGrad.addColorStop(0.75, '#1c2d36');
        wallGrad.addColorStop(1, '#243b47');
      } else if (this.isDwarvenForgeCity()) {
        // Dwarven Forge / Mine / Citadel Strongholds: charcoal with warm amber seams
        wallGrad.addColorStop(0, '#1a1510');
        wallGrad.addColorStop(0.5, '#2e2618');
        wallGrad.addColorStop(0.85, '#3a301e');
        wallGrad.addColorStop(1, '#4a3c24');
      } else if (this.realm === 'muspelheim') {
        wallGrad.addColorStop(0, '#21100c');
        wallGrad.addColorStop(0.7, '#381c15');
        wallGrad.addColorStop(1, '#542b20');
      } else {
        wallGrad.addColorStop(0, '#263238');
        wallGrad.addColorStop(0.7, '#37474f');
        wallGrad.addColorStop(1, '#455a64');
      }
    }
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, wallW, height);

    // Stone brick patterns
    if (!this.isDwarvenWaterwayCity()) {
      ctx.strokeStyle = isLight ? 'rgba(0, 0, 0, 0.12)' : 'rgba(0, 0, 0, 0.35)';
      ctx.lineWidth = 1.5;
      const brickH = 32;
      for (let y = 0; y < height; y += brickH) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(wallW, y);
        ctx.stroke();
        const rowIdx = Math.floor(y / brickH);
        const shift = (rowIdx % 2) * 35;
        for (let x = shift; x < wallW; x += 70) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + brickH);
          ctx.stroke();
        }
      }
    }

    // Realm-specific wall overlay / frost / icicles / runes / static architecture
    if (this.isDwarvenWaterwayCity()) {
      const h = height;
      ctx.save();

      // ── 1. SUBTERRANEAN BASALT ASHLAR MASONRY & MINERAL SEEPAGE ──
      const courses = [42, 36, 46, 38, 44, 40, 48, 38, 44, 42, 46, 38, 44];
      let curY = 0;
      let cIdx = 0;
      while (curY < h) {
        const cH = courses[cIdx % courses.length];
        const nextY = Math.min(h, curY + cH);

        // Course bed joint (recessed mortar groove)
        ctx.fillStyle = isLight ? 'rgba(0, 0, 0, 0.12)' : 'rgba(2, 6, 8, 0.75)';
        ctx.fillRect(0, nextY - 2, wallW, 3);

        // Top stone edge bevel highlight (mineral sheen)
        ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.45)' : 'rgba(45, 212, 191, 0.08)';
        ctx.fillRect(0, curY, wallW, 2);

        // Vertical head joints between individual blocks
        const blockW = 68 + ((cIdx * 31) % 24);
        const shift = ((cIdx % 2) * (blockW * 0.5)) % blockW;
        for (let bx = shift; bx < wallW; bx += blockW) {
          ctx.fillStyle = isLight ? 'rgba(0, 0, 0, 0.10)' : 'rgba(2, 6, 8, 0.65)';
          ctx.fillRect(bx - 1, curY, 2, cH);
          ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.35)' : 'rgba(45, 212, 191, 0.05)';
          ctx.fillRect(bx + 1, curY, 1, cH);
        }

        curY = nextY;
        cIdx++;
      }

      // Water Seepage & Mineral Stain Gradient on stone
      const seepGrad = ctx.createLinearGradient(wallW, 0, 0, 0);
      seepGrad.addColorStop(0, isLight ? 'rgba(20, 184, 166, 0.14)' : 'rgba(20, 184, 166, 0.22)');
      seepGrad.addColorStop(0.5, isLight ? 'rgba(13, 148, 136, 0.06)' : 'rgba(13, 148, 136, 0.10)');
      seepGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = seepGrad;
      ctx.fillRect(0, 0, wallW, h);

      // Slender vertical water trickle streaks trickling down basalt
      const trickleX = [wallW * 0.32, wallW * 0.54, wallW * 0.74, wallW * 0.88];
      for (let ti = 0; ti < trickleX.length; ti++) {
        const tx = trickleX[ti];
        const tLen = h * (0.35 + 0.3 * Math.sin(ti * 1.9 + 1.2));
        const tGrad = ctx.createLinearGradient(tx, 0, tx, tLen);
        tGrad.addColorStop(0, 'rgba(45, 212, 191, 0.16)');
        tGrad.addColorStop(0.6, 'rgba(20, 184, 166, 0.08)');
        tGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = tGrad;
        ctx.fillRect(tx - 1.5, 0, 3, tLen);
      }

      // ── 2. INNER BASTION SEAM & SUBTERRANEAN GLOW ──
      const quayWidth = 60;
      const quayLeft = wallW - quayWidth;
      const seamShadow = ctx.createLinearGradient(quayLeft - 10, 0, quayLeft + 4, 0);
      seamShadow.addColorStop(0, 'rgba(0, 0, 0, 0)');
      seamShadow.addColorStop(0.7, isLight ? 'rgba(15, 23, 42, 0.18)' : 'rgba(2, 6, 8, 0.75)');
      seamShadow.addColorStop(1, 'rgba(20, 184, 166, 0.18)');
      ctx.fillStyle = seamShadow;
      ctx.fillRect(quayLeft - 10, 0, 14, h);

      // ── BASTION INTERIOR BOUNDS ──
      const bastionLeft = Math.max(76, Math.round(wallW * 0.28));
      const bastionRight = wallW - 58;
      const bastionW = Math.max(56, bastionRight - bastionLeft);
      const bastionCenterX = Math.round((bastionLeft + bastionRight) / 2);
      const wingW = bastionLeft - 8;
      const wingCenterX = Math.round(wingW / 2) + 2;
      const balconyFloorY = Math.round(h * 0.28);
      const embTopY = Math.max(38, balconyFloorY - 85);
      const gateTop = Math.round(balconyFloorY + 34);
      const gateH = Math.max(120, h - gateTop - 28);
      const gateW = Math.min(84, bastionW + 4);
      const gateX = bastionCenterX - gateW / 2;

      // ── 2b. UPPER CAVERN VAULT CORNICE & DWARVEN BRONZE FRIEZE (0 to quayLeft) ──
      const corniceGrad = ctx.createLinearGradient(0, 0, 0, 24);
      if (isLight) {
        corniceGrad.addColorStop(0, '#94a3b8');
        corniceGrad.addColorStop(0.6, '#cbd5e1');
        corniceGrad.addColorStop(1, 'rgba(203, 213, 225, 0)');
      } else {
        corniceGrad.addColorStop(0, '#030709');
        corniceGrad.addColorStop(0.6, '#0a161c');
        corniceGrad.addColorStop(1, 'rgba(10, 22, 28, 0)');
      }
      ctx.fillStyle = corniceGrad;
      ctx.fillRect(0, 0, quayLeft, 24);

      // Overhanging stone corbel teeth & bronze frieze bar along top of wall
      ctx.fillStyle = isLight ? '#64748b' : '#081318';
      ctx.fillRect(0, 0, quayLeft, 12);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(0, 12, quayLeft, 3.5);
      ctx.fillStyle = '#14b8a6';
      ctx.fillRect(0, 15.5, quayLeft, 1.5);
      for (let cx = 10; cx < quayLeft - 12; cx += 22) {
        ctx.fillStyle = isLight ? '#94a3b8' : '#0d1d24';
        ctx.fillRect(cx, 17, 12, 6);
        ctx.strokeStyle = '#0f766e';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx, 17, 12, 6);
      }

      // ── 2c. FAR-LEFT DWARVEN HYDRO-FORGE WING & SLUICE WINCH TOWER (0 to bastionLeft) ──
      // Structural Basalt & Bronze Dividing Pilaster between Left Wing and Central Bastion
      const pilasterX = bastionLeft - 8;
      const pilasterGrad = ctx.createLinearGradient(pilasterX, 0, pilasterX + 8, 0);
      if (isLight) {
        pilasterGrad.addColorStop(0, '#94a3b8');
        pilasterGrad.addColorStop(0.5, '#cbd5e1');
        pilasterGrad.addColorStop(1, '#64748b');
      } else {
        pilasterGrad.addColorStop(0, '#050c0f');
        pilasterGrad.addColorStop(0.5, '#12252e');
        pilasterGrad.addColorStop(1, '#04090c');
      }
      ctx.fillStyle = pilasterGrad;
      ctx.fillRect(pilasterX, 16, 7, h - 16);
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(pilasterX + 2.5, 16, 2, h - 16);

      // Bronze clamp rings along the dividing pilaster
      for (let py = 48; py < h - 30; py += 68) {
        ctx.fillStyle = '#b45309';
        ctx.fillRect(pilasterX - 1, py, 9, 5);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 0.9;
        ctx.strokeRect(pilasterX - 1, py, 9, 5);
      }

      // (A) Upper Dwarven Guild Crest & Ancestral Medallion (Top of Left Wing)
      const crestY = Math.max(58, embTopY + 18);
      const crestR = Math.min(24, Math.floor(wingW * 0.36));
      ctx.save();
      ctx.translate(wingCenterX, crestY);
      // Octagonal basalt & bronze plaque
      ctx.fillStyle = isLight ? '#cbd5e1' : '#071217';
      ctx.beginPath();
      for (let oi = 0; oi < 8; oi++) {
        const ang = (oi * Math.PI) / 4 + Math.PI / 8;
        const ox = Math.cos(ang) * crestR;
        const oy = Math.sin(ang) * crestR;
        if (oi === 0) ctx.moveTo(ox, oy);
        else ctx.lineTo(ox, oy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Inner teal runic ring
      ctx.strokeStyle = '#14b8a6';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, crestR - 5, 0, Math.PI * 2);
      ctx.stroke();

      if (this.city === 'althjofs-wheel') {
        // Ornate 8-Spoke Gilded Brass Waterwheel & Master Artisan Hammer Crest
        const emblemR = Math.max(9, crestR - 9);
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, emblemR, 0, Math.PI * 2);
        ctx.stroke();

        for (let sp = 0; sp < 8; sp++) {
          const sa = (sp * Math.PI) / 4;
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(sa) * emblemR, Math.sin(sa) * emblemR);
          ctx.stroke();

          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(Math.cos(sa) * (emblemR + 0.5) - 1.5, Math.sin(sa) * (emblemR + 0.5) - 1.5, 3, 3);
        }

        // Crossed Artisan Hammer Handle & Head over Hub
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-1.4, -6, 2.8, 13);
        ctx.fillRect(-5.5, -7, 11, 4);
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(-5.5, -7, 11, 4);

        ctx.fillStyle = '#2dd4bf';
        ctx.shadowColor = '#14b8a6';
        ctx.shadowBlur = 5;
        ctx.beginPath();
        ctx.arc(0, -5, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else {
        // Embossed Dwarven Great-Hammer & Waterwheel Emblem
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-2, -10, 4, 21); // Hammer shaft
        ctx.beginPath();
        ctx.moveTo(-11, -11);
        ctx.lineTo(11, -11);
        ctx.lineTo(9, -4);
        ctx.lineTo(-9, -4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Glowing teal center rune gem
        ctx.fillStyle = '#2dd4bf';
        ctx.shadowColor = '#14b8a6';
        ctx.shadowBlur = 5;
        ctx.beginPath();
        ctx.arc(0, -7.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.restore();

      // (B) Mid-Wall Subterranean Hydro-Boiler Furnace Alcove (Left Wing)
      const boilerW = Math.min(48, wingW - 12);
      const boilerX = wingCenterX - boilerW / 2;
      const boilerBotY = balconyFloorY + 18;
      const boilerTopY = boilerBotY - 58;

      // Overhead copper steam-pressure pipe connecting Boiler to Central Bastion & Artillery Manifold
      ctx.fillStyle = '#78350f';
      ctx.fillRect(wingCenterX - 3, boilerTopY - 22, 6, 24);
      ctx.fillRect(wingCenterX - 3, boilerTopY - 22, quayLeft - wingCenterX + 3, 5);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(wingCenterX - 1.5, boilerTopY - 21, 3, 22);
      ctx.fillRect(wingCenterX - 1.5, boilerTopY - 20.5, quayLeft - wingCenterX + 1.5, 2.5);

      // Boiler Furnace Arched Recess
      ctx.fillStyle = isLight ? '#475569' : '#04080b';
      ctx.beginPath();
      ctx.moveTo(boilerX, boilerTopY + boilerW / 2);
      ctx.arc(wingCenterX, boilerTopY + boilerW / 2, boilerW / 2, Math.PI, 0);
      ctx.lineTo(boilerX + boilerW, boilerBotY);
      ctx.lineTo(boilerX, boilerBotY);
      ctx.closePath();
      ctx.fill();

      // Molten amber forge-coal glow inside boiler
      const boilerGlow = ctx.createRadialGradient(wingCenterX, boilerBotY - 12, 2, wingCenterX, boilerBotY - 14, boilerW * 0.65);
      boilerGlow.addColorStop(0, 'rgba(251, 191, 36, 0.85)');
      boilerGlow.addColorStop(0.45, 'rgba(234, 88, 12, 0.55)');
      boilerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = boilerGlow;
      ctx.fill();

      // Copper Boiler Dome Hood & Riveted Arch Rim
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(wingCenterX, boilerTopY + boilerW / 2, boilerW / 2, Math.PI, 0);
      ctx.stroke();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Heavy Iron Furnace Grate Bars over glowing coals
      ctx.strokeStyle = isLight ? '#1e293b' : '#0f172a';
      ctx.lineWidth = 2.4;
      for (let gb = -2; gb <= 2; gb++) {
        const gbx = wingCenterX + gb * (boilerW * 0.17);
        ctx.beginPath();
        ctx.moveTo(gbx, boilerTopY + boilerW * 0.42);
        ctx.lineTo(gbx, boilerBotY - 2);
        ctx.stroke();
      }
      // Horizontal bronze crossbar & stone hearth sill
      ctx.fillStyle = '#92400e';
      ctx.fillRect(boilerX + 2, boilerBotY - 18, boilerW - 4, 4);
      ctx.fillStyle = isLight ? '#94a3b8' : '#0b181f';
      ctx.fillRect(boilerX - 3, boilerBotY - 3, boilerW + 6, 7);
      ctx.strokeStyle = '#14b8a6';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(boilerX - 3, boilerBotY - 3, boilerW + 6, 7);

      // (C) Lower Floodgate Counterweight Winch & Gear-Train Alcove (Left Wing)
      const winchW = Math.min(50, wingW - 10);
      const winchX = wingCenterX - winchW / 2;
      const winchTopY = gateTop + 8;
      const winchH = Math.max(105, gateH - 18);

      // Recessed Gear-Bay Chamber
      ctx.fillStyle = isLight ? '#64748b' : '#03070a';
      ctx.beginPath();
      ctx.roundRect(winchX, winchTopY, winchW, winchH, 6);
      ctx.fill();
      ctx.strokeStyle = '#0f766e';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Vertical Aquamarine Hydraulic Pressure Cylinder inside Winch Bay
      const cylX = winchX + 10;
      const cylGrad = ctx.createLinearGradient(cylX - 5, 0, cylX + 5, 0);
      cylGrad.addColorStop(0, '#0f766e');
      cylGrad.addColorStop(0.5, '#5eead4');
      cylGrad.addColorStop(1, '#115e59');
      ctx.fillStyle = cylGrad;
      ctx.fillRect(cylX - 4, winchTopY + 12, 8, winchH - 24);
      // Brass cylinder collars
      ctx.fillStyle = '#b45309';
      for (let cy = winchTopY + 12; cy <= winchTopY + winchH - 16; cy += 26) {
        ctx.fillRect(cylX - 6, cy, 12, 4);
      }

      // Taut Iron Hoist Chain connecting Winch Bay over Upper Pulley Sheaf to the Sluice Floodgate
      const pulleyY = gateTop + 14;
      ctx.strokeStyle = isLight ? '#334155' : '#64748b';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([4, 2]);
      ctx.beginPath();
      ctx.moveTo(wingCenterX + 8, winchTopY + winchH - 28);
      ctx.lineTo(wingCenterX + 8, pulleyY);
      ctx.lineTo(gateX + 12, pulleyY);
      ctx.lineTo(gateX + 12, gateTop + 42);
      ctx.stroke();
      ctx.setLineDash([]);

      // Upper Bronze Pulley Wheel
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.arc(wingCenterX + 8, pulleyY, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Suspended Heavy Basalt & Bronze Counterweight Block
      const cwX = wingCenterX + 1;
      const cwY = winchTopY + winchH - 36;
      ctx.fillStyle = isLight ? '#475569' : '#0f1f26';
      ctx.fillRect(cwX, cwY, 15, 22);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(cwX, cwY, 15, 22);
      ctx.fillStyle = '#2dd4bf';
      ctx.font = 'bold 9px serif';
      ctx.textAlign = 'center';
      ctx.fillText('ᚢ', cwX + 7.5, cwY + 14);

      // ── 3. FORTIFIED STONE BALCONY & DWARVEN SENTRY EMBRASURE ──
      const embW = Math.min(76, bastionW);
      const embX = bastionCenterX - embW / 2;

      // Hanging Dwarven Clan Banners beneath the Balcony Corbels
      const bannerPositions = [embX + 10, embX + embW - 22];
      for (let bi = 0; bi < bannerPositions.length; bi++) {
        const bx = bannerPositions[bi];
        const byTop = balconyFloorY + 4;
        ctx.fillStyle = '#0f2930';
        ctx.beginPath();
        ctx.moveTo(bx, byTop);
        ctx.lineTo(bx + 12, byTop);
        ctx.lineTo(bx + 12, byTop + 22);
        ctx.lineTo(bx + 6, byTop + 28);
        ctx.lineTo(bx, byTop + 22);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#2dd4bf';
        ctx.font = 'bold 8px serif';
        ctx.textAlign = 'center';
        ctx.fillText(bi === 0 ? 'ᛟ' : 'ᛏ', bx + 6, byTop + 16);
      }

      // Carved Stone Corbel Brackets
      ctx.fillStyle = isLight ? '#94a3b8' : '#060d10';
      const corbels = [embX + 8, bastionCenterX, embX + embW - 8];
      for (const cx of corbels) {
        ctx.beginPath();
        ctx.moveTo(cx - 7, balconyFloorY);
        ctx.lineTo(cx + 7, balconyFloorY);
        ctx.lineTo(cx + 4, balconyFloorY + 22);
        ctx.lineTo(cx - 4, balconyFloorY + 22);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#0f766e';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Outer Dressed Stone Arch Surround around Embrasure
      ctx.fillStyle = isLight ? '#cbd5e1' : '#0b181f';
      ctx.beginPath();
      ctx.moveTo(embX - 5, embTopY + embW / 2);
      ctx.arc(bastionCenterX, embTopY + embW / 2, embW / 2 + 5, Math.PI, 0);
      ctx.lineTo(embX + embW + 5, balconyFloorY);
      ctx.lineTo(embX - 5, balconyFloorY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Arched Embrasure Window into Mountain Foundries
      ctx.fillStyle = isLight ? '#64748b' : '#03070a';
      ctx.beginPath();
      ctx.moveTo(embX, embTopY + embW / 2);
      ctx.arc(bastionCenterX, embTopY + embW / 2, embW / 2, Math.PI, 0);
      ctx.lineTo(embX + embW, balconyFloorY);
      ctx.lineTo(embX, balconyFloorY);
      ctx.closePath();
      ctx.fill();

      // Soft interior forge warmth
      const innerForge = ctx.createRadialGradient(bastionCenterX, embTopY + 45, 4, bastionCenterX, embTopY + 45, embW * 0.65);
      innerForge.addColorStop(0, 'rgba(245, 158, 11, 0.42)');
      innerForge.addColorStop(0.65, 'rgba(13, 148, 136, 0.16)');
      innerForge.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = innerForge;
      ctx.fill();

      // Heavy Bronze Arch Ring
      ctx.strokeStyle = '#0f766e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bastionCenterX, embTopY + embW / 2, embW / 2, Math.PI, 0);
      ctx.stroke();

      // Embrasure Arch Keystone with Rune ᛟ
      ctx.fillStyle = isLight ? '#cbd5e1' : '#14252e';
      ctx.beginPath();
      ctx.moveTo(bastionCenterX - 8, embTopY - 4);
      ctx.lineTo(bastionCenterX + 8, embTopY - 4);
      ctx.lineTo(bastionCenterX + 6, embTopY + 15);
      ctx.lineTo(bastionCenterX - 6, embTopY + 15);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#14b8a6';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#2dd4bf';
      ctx.shadowColor = '#14b8a6';
      ctx.shadowBlur = 5;
      ctx.font = 'bold 9px serif';
      ctx.textAlign = 'center';
      ctx.fillText('ᛟ', bastionCenterX, embTopY + 10);
      ctx.shadowBlur = 0;

      // (Sentry / Master Canal Engineer is rendered dynamically in drawCastle() for live animation)

      // Front Stone & Bronze Parapet Wall
      const parapetTop = balconyFloorY - 14;
      const parapetGrad = ctx.createLinearGradient(embX - 2, parapetTop, embX + embW + 2, balconyFloorY);
      if (isLight) {
        parapetGrad.addColorStop(0, '#e2e8f0');
        parapetGrad.addColorStop(0.5, '#cbd5e1');
        parapetGrad.addColorStop(1, '#94a3b8');
      } else {
        parapetGrad.addColorStop(0, '#0c181e');
        parapetGrad.addColorStop(0.5, '#152a33');
        parapetGrad.addColorStop(1, '#081216');
      }
      ctx.fillStyle = parapetGrad;
      ctx.beginPath();
      ctx.roundRect(embX - 4, parapetTop, embW + 8, balconyFloorY - parapetTop + 4, 3);
      ctx.fill();
      ctx.strokeStyle = '#0f766e';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Decorative Bronze Parapet Shields along Balcony Front
      for (const sx of [embX + 14, bastionCenterX, embX + embW - 14]) {
        ctx.fillStyle = '#92400e';
        ctx.beginPath();
        ctx.arc(sx, parapetTop + 8, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Bronze Coping Rail on parapet
      ctx.fillStyle = '#14b8a6';
      ctx.fillRect(embX - 6, parapetTop - 2, embW + 12, 4);

      // ── 4. ARCHITECTURAL CANAL SLUICE ARCH & HEAVY FLOODGATE ──
      // Heavy Dressed Arch Keystone & Voussoirs
      ctx.fillStyle = isLight ? '#cbd5e1' : '#0a161c';
      ctx.beginPath();
      ctx.moveTo(gateX - 6, gateTop + 24);
      ctx.arc(bastionCenterX, gateTop + 24, gateW / 2 + 6, Math.PI, 0);
      ctx.lineTo(gateX + gateW + 6, gateTop + gateH);
      ctx.lineTo(gateX - 6, gateTop + gateH);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0f766e';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Bronze clamp-irons along sluice jambs
      ctx.fillStyle = '#b45309';
      for (let jy = gateTop + 36; jy < gateTop + gateH - 16; jy += 32) {
        ctx.fillRect(gateX - 8, jy, 6, 4);
        ctx.fillRect(gateX + gateW + 2, jy, 6, 4);
      }

      // Deep Culvert Void
      ctx.fillStyle = isLight ? '#475569' : '#020507';
      ctx.beginPath();
      ctx.moveTo(gateX, gateTop + 24);
      ctx.arc(bastionCenterX, gateTop + 24, gateW / 2, Math.PI, 0);
      ctx.lineTo(gateX + gateW, gateTop + gateH);
      ctx.lineTo(gateX, gateTop + gateH);
      ctx.closePath();
      ctx.fill();

      // Sluice Arch Keystone with Rune ᚨ
      ctx.fillStyle = isLight ? '#cbd5e1' : '#162830';
      ctx.beginPath();
      ctx.moveTo(bastionCenterX - 10, gateTop - 4);
      ctx.lineTo(bastionCenterX + 10, gateTop - 4);
      ctx.lineTo(bastionCenterX + 7, gateTop + 20);
      ctx.lineTo(bastionCenterX - 7, gateTop + 20);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#14b8a6';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#2dd4bf';
      ctx.shadowColor = '#14b8a6';
      ctx.shadowBlur = 8;
      ctx.font = 'bold 12px serif';
      ctx.textAlign = 'center';
      ctx.fillText('ᚨ', bastionCenterX, gateTop + 14);
      ctx.shadowBlur = 0;

      // Heavy Iron Portcullis Bars
      ctx.strokeStyle = isLight ? '#334155' : '#1e293b';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'square';
      const numBars = Math.max(3, Math.floor(gateW / 18));
      for (let bar = 0; bar < numBars; bar++) {
        const bx = gateX + 8 + bar * ((gateW - 16) / Math.max(1, numBars - 1));
        ctx.beginPath();
        ctx.moveTo(bx, gateTop + 24);
        ctx.lineTo(bx, gateTop + gateH - 8);
        ctx.stroke();
      }

      // Horizontal Reinforced Bronze Girders with Rivets
      for (let rail = 0; rail < 3; rail++) {
        const ry = gateTop + 45 + rail * (gateH * 0.26);
        ctx.fillStyle = isLight ? '#0f766e' : '#0f272e';
        ctx.fillRect(gateX + 2, ry - 4, gateW - 4, 8);
        ctx.strokeStyle = '#0f766e';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(gateX + 2, ry - 4, gateW - 4, 8);

        ctx.fillStyle = '#14b8a6';
        ctx.shadowColor = '#2dd4bf';
        ctx.shadowBlur = 3;
        for (let rv = 0; rv < numBars; rv++) {
          const rvx = gateX + 8 + rv * ((gateW - 16) / Math.max(1, numBars - 1));
          ctx.beginPath();
          ctx.arc(rvx, ry, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
      }

      // Churning Water Surging Through Sluice Spillway Base
      const spillTop = gateTop + gateH - 32;
      const spillGrad = ctx.createLinearGradient(bastionCenterX, spillTop, bastionCenterX, gateTop + gateH);
      spillGrad.addColorStop(0, 'rgba(13, 148, 136, 0.35)');
      spillGrad.addColorStop(0.5, 'rgba(20, 184, 166, 0.65)');
      spillGrad.addColorStop(1, 'rgba(153, 246, 228, 0.85)');
      ctx.fillStyle = spillGrad;
      ctx.fillRect(gateX + 2, spillTop, gateW - 4, 32);

      // Heavy Stone Culvert Base Threshold
      ctx.fillStyle = isLight ? '#94a3b8' : '#081216';
      ctx.fillRect(gateX - 4, gateTop + gateH - 6, gateW + 8, 10);
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(gateX - 4, gateTop + gateH - 6, gateW + 8, 2);

      if (this.city === 'althjofs-wheel') {
        // Dwarven Dredged-Gold Riffle Sluice Box catching Nidavellir aurum nuggets
        const riffleY = gateTop + gateH - 9;
        ctx.fillStyle = '#78350f';
        ctx.fillRect(gateX + 4, riffleY, gateW - 8, 7);
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 1;
        ctx.strokeRect(gateX + 4, riffleY, gateW - 8, 7);

        for (let rf = 1; rf <= 4; rf++) {
          const rx = gateX + 4 + (rf * (gateW - 8)) / 5;
          ctx.fillStyle = '#b45309';
          ctx.fillRect(rx - 1, riffleY + 1, 2, 5);
        }
        const goldOffsets = [0.22, 0.48, 0.68, 0.82];
        for (const gf of goldOffsets) {
          const gx = gateX + 6 + (gateW - 12) * gf;
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(gx, riffleY + 3.8, 2.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef9c3';
          ctx.fillRect(gx - 0.8, riffleY + 2.6, 1.4, 1.4);
        }
      }

      // Lantern static metal brackets and cages
      const lanterns = [
        { x: bastionLeft - 4, y: Math.max(42, embTopY + 10) },
        { x: bastionLeft - 4, y: Math.min(h - 55, gateTop + 45) }
      ];
      for (let li = 0; li < lanterns.length; li++) {
        const lt = lanterns[li];
        ctx.fillStyle = isLight ? '#64748b' : '#1e293b';
        ctx.fillRect(lt.x - 14, lt.y - 3, 14, 6);
        ctx.fillRect(lt.x - 3, lt.y - 14, 4, 14);

        ctx.fillStyle = isLight ? '#cbd5e1' : '#081216';
        ctx.beginPath();
        ctx.roundRect(lt.x - 10, lt.y - 24, 18, 18, 3);
        ctx.fill();
        ctx.strokeStyle = '#14b8a6';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // ── 5. FORTIFIED DWARVEN ARTILLERY QUAY & CASEMATE BULWARK (Right Defensive Edge) ──
      const rows = this.grid.rows;
      const wallX = this.grid.startX;
      const qX = wallX - 60;

      // Semi-translucent basalt quay overlay so underlying ashlar masonry remains visible
      const quayGrad = ctx.createLinearGradient(qX, 0, wallX, 0);
      if (isLight) {
        quayGrad.addColorStop(0, 'rgba(226, 232, 240, 0.82)');
        quayGrad.addColorStop(0.5, 'rgba(203, 213, 225, 0.88)');
        quayGrad.addColorStop(1, 'rgba(148, 163, 184, 0.92)');
      } else {
        quayGrad.addColorStop(0, 'rgba(9, 21, 26, 0.78)');
        quayGrad.addColorStop(0.5, 'rgba(16, 34, 41, 0.85)');
        quayGrad.addColorStop(1, 'rgba(7, 16, 20, 0.92)');
      }
      ctx.fillStyle = quayGrad;
      ctx.fillRect(qX, 0, 60, h);

      // Stepped inner parapet molding & bronze trim along quay left edge (wallX - 60)
      ctx.fillStyle = isLight ? '#64748b' : '#050c0f';
      ctx.fillRect(qX - 2, 0, 4, h);
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(qX + 1, 0, 1.5, h);

      // Dressed stone block courses & vertical joints specifically across the 60px defensive quay
      const qCourseH = 28;
      for (let qy = 0, qi = 0; qy < h; qy += qCourseH, qi++) {
        ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(2, 6, 8, 0.72)';
        ctx.fillRect(qX + 2, qy, 46, 2);
        ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.45)' : 'rgba(45, 212, 191, 0.08)';
        ctx.fillRect(qX + 2, qy + 2, 46, 1);

        const vJointX = qX + 18 + ((qi % 2) * 16);
        ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(2, 6, 8, 0.65)';
        ctx.fillRect(vJointX, qy, 2, qCourseH);
      }

      // Recessed Octagonal Gun-Bay Casemate Alcoves for each lane's defender launcher
      const casemateRunes = ['ᚲ', 'ᚨ', 'ᚾ', 'ᚨ', 'ᛚ'];
      for (let r = 0; r < rows; r++) {
        const by = (r + 0.5) * this.grid.cellHeight;
        const bayH = Math.min(64, this.grid.cellHeight * 0.68);
        const bayTop = by - bayH / 2;
        const bayLeft = wallX - 48;
        const bayW = 36;

        // Deep recessed basalt casemate bay
        ctx.fillStyle = isLight ? '#cbd5e1' : '#040a0e';
        ctx.beginPath();
        ctx.moveTo(bayLeft + 6, bayTop);
        ctx.lineTo(bayLeft + bayW, bayTop);
        ctx.lineTo(bayLeft + bayW, bayTop + bayH);
        ctx.lineTo(bayLeft + 6, bayTop + bayH);
        ctx.lineTo(bayLeft, bayTop + bayH - 6);
        ctx.lineTo(bayLeft, bayTop + 6);
        ctx.closePath();
        ctx.fill();

        // Inner hydraulic reservoir glow inside casemate
        const bayGlow = ctx.createRadialGradient(wallX - 28, by, 3, wallX - 28, by, 26);
        bayGlow.addColorStop(0, 'rgba(20, 184, 166, 0.28)');
        bayGlow.addColorStop(0.6, 'rgba(13, 148, 136, 0.10)');
        bayGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = bayGlow;
        ctx.fill();

        // Beveled bronze casemate frame & corner gussets
        ctx.strokeStyle = isLight ? '#0d9488' : '#0f766e';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Top & bottom bronze anchor plates with gold rivets
        ctx.fillStyle = '#78350f';
        ctx.fillRect(bayLeft + 8, bayTop - 2, bayW - 10, 4);
        ctx.fillRect(bayLeft + 8, bayTop + bayH - 2, bayW - 10, 4);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(bayLeft + 11, bayTop - 1, 3, 2);
        ctx.fillRect(bayLeft + bayW - 7, bayTop - 1, 3, 2);
        ctx.fillRect(bayLeft + 11, bayTop + bayH - 1, 3, 2);
        ctx.fillRect(bayLeft + bayW - 7, bayTop + bayH - 1, 3, 2);
      }

      // Fortified Stone Buttress Piers & Runic Partition Corbels between lanes
      for (let r = 0; r <= rows; r++) {
        const ly = r * this.grid.cellHeight;
        // Heavy stone divider pier
        const pierGrad = ctx.createLinearGradient(qX, ly - 8, wallX, ly + 8);
        if (isLight) {
          pierGrad.addColorStop(0, '#94a3b8');
          pierGrad.addColorStop(0.5, '#cbd5e1');
          pierGrad.addColorStop(1, '#64748b');
        } else {
          pierGrad.addColorStop(0, '#071116');
          pierGrad.addColorStop(0.5, '#132830');
          pierGrad.addColorStop(1, '#050c10');
        }
        ctx.fillStyle = pierGrad;
        ctx.beginPath();
        ctx.moveTo(qX - 3, ly - 7);
        ctx.lineTo(wallX, ly - 5);
        ctx.lineTo(wallX, ly + 5);
        ctx.lineTo(qX - 3, ly + 7);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#0f766e';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Bronze-capped bastion buttress nose protruding into the canal edge
        ctx.fillStyle = '#b45309';
        ctx.fillRect(wallX - 16, ly - 4, 16, 8);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1;
        ctx.strokeRect(wallX - 16, ly - 4, 16, 8);

        // Glowing teal ward-gem set into each lane divider pier
        ctx.fillStyle = '#2dd4bf';
        ctx.shadowColor = '#14b8a6';
        ctx.shadowBlur = 4;
        ctx.beginPath();
        ctx.arc(wallX - 24, ly, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        if (r < rows) {
          // Carved dwarven ward rune on the upper casemate lintel
          ctx.fillStyle = 'rgba(45, 212, 191, 0.65)';
          ctx.font = 'bold 9px serif';
          ctx.textAlign = 'center';
          ctx.fillText(casemateRunes[r % casemateRunes.length], wallX - 38, ly + 13);
        }
      }

      // Twin Hydraulic Pressure Manifold & Runic Aquamarine Conduit behind stations
      const pipeX = wallX - 53;
      // Secondary runic water-pressure tube
      ctx.fillStyle = '#042f2e';
      ctx.fillRect(pipeX - 6, 0, 3, h);
      ctx.fillStyle = 'rgba(45, 212, 191, 0.7)';
      ctx.fillRect(pipeX - 5.5, 0, 1.8, h);

      // Primary heavy copper/bronze hydraulic manifold
      ctx.fillStyle = '#451a03';
      ctx.fillRect(pipeX - 2, 0, 6, h);
      const pipeG = ctx.createLinearGradient(pipeX - 2, 0, pipeX + 4, 0);
      pipeG.addColorStop(0, '#92400e');
      pipeG.addColorStop(0.45, '#f59e0b');
      pipeG.addColorStop(0.8, '#b45309');
      pipeG.addColorStop(1, '#451a03');
      ctx.fillStyle = pipeG;
      ctx.fillRect(pipeX - 1.5, 0, 5, h);

      for (let r = 0; r < rows; r++) {
        const by = (r + 0.5) * this.grid.cellHeight;
        // Heavy iron pipe clamps
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(pipeX - 8, by - 26, 14, 4);
        ctx.fillRect(pipeX - 8, by + 22, 14, 4);
        ctx.strokeStyle = '#14b8a6';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(pipeX - 8, by - 26, 14, 4);
        ctx.strokeRect(pipeX - 8, by + 22, 14, 4);

        // Twin branch feed pipes into the turret mount
        ctx.fillStyle = pipeG;
        ctx.fillRect(pipeX + 3, by - 8, 12, 4);
        ctx.fillRect(pipeX + 3, by + 4, 12, 4);
        // Brass junction valve box
        ctx.fillStyle = '#b45309';
        ctx.fillRect(pipeX - 3, by - 10, 7, 20);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1;
        ctx.strokeRect(pipeX - 3, by - 10, 7, 20);
      }

      // ── 6. HEAVY DWARVEN BRONZE BORDER BEAM & CRENELLATED CANAL COPING (wallX - 12 to wallX) ──
      ctx.fillStyle = isLight ? '#0d9488' : '#061014';
      ctx.fillRect(wallX - 12, 0, 12, h);
      const beamG = ctx.createLinearGradient(wallX - 12, 0, wallX, 0);
      if (isLight) {
        beamG.addColorStop(0, '#0f766e');
        beamG.addColorStop(0.35, '#2dd4bf');
        beamG.addColorStop(0.7, '#0d9488');
        beamG.addColorStop(1, '#115e59');
      } else {
        beamG.addColorStop(0, '#071318');
        beamG.addColorStop(0.35, '#14b8a6');
        beamG.addColorStop(0.7, '#0f766e');
        beamG.addColorStop(1, '#040b0e');
      }
      ctx.fillStyle = beamG;
      ctx.fillRect(wallX - 11, 0, 11, h);

      // Bronze battlement merlon plates flanking each launcher port along the border beam
      for (let r = 0; r < rows; r++) {
        const by = (r + 0.5) * this.grid.cellHeight;
        const merlonPositions = [by - 28, by + 16];
        for (const my of merlonPositions) {
          ctx.fillStyle = isLight ? '#cbd5e1' : '#0c1c24';
          ctx.fillRect(wallX - 13, my, 13, 12);
          ctx.strokeStyle = '#d97706';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(wallX - 13, my, 13, 12);
        }
      }

      // Glowing water-ward teal rivets along the front defensive border beam
      ctx.fillStyle = '#2dd4bf';
      ctx.shadowColor = '#2dd4bf';
      ctx.shadowBlur = 5;
      for (let ri = 0; ri < Math.floor(h / 24); ri++) {
        ctx.beginPath();
        ctx.arc(wallX - 5.5, 12 + ri * 24, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      if (this.city === 'althjofs-wheel') {
        // Overhead Mill-Drive Line-Shaft Receiver Pillow-Block on Bastion Edge
        const { pinionY } = this.getAlthjofMillLayout(this.width, h, wallX);
        ctx.fillStyle = isLight ? '#475569' : '#09141a';
        ctx.beginPath();
        ctx.roundRect(wallX - 24, pinionY - 12, 24, 24, 4);
        ctx.fill();
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Connecting horizontal bronze bevel-drive conduit into the main hydraulic manifold
        ctx.fillStyle = '#92400e';
        ctx.fillRect(pipeX, pinionY - 2.5, Math.max(0, wallX - 24 - pipeX), 5);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(pipeX, pinionY - 1.5, Math.max(0, wallX - 24 - pipeX), 2);
      }

      ctx.restore();
    } else if (this.isDwarvenForgeCity()) {
      ctx.save();
      // Warm amber forge-glow seeping through the stone
      const forgeSeep = ctx.createLinearGradient(wallW - 10, 0, 0, 0);
      forgeSeep.addColorStop(0, 'rgba(200,120,20,0.22)');
      forgeSeep.addColorStop(0.4, 'rgba(160,90,10,0.10)');
      forgeSeep.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = forgeSeep;
      ctx.fillRect(0, 0, wallW, height);

      // Dwarven iron-riveted border beam
      ctx.fillStyle = isLight ? '#92400e' : '#2a2218';
      ctx.fillRect(wallW - 10, 0, 10, height);
      ctx.fillStyle = '#c8a050';
      ctx.shadowColor = '#ffa000';
      ctx.shadowBlur = 4;
      for (let ri = 0; ri < Math.floor(height / 28); ri++) {
        ctx.beginPath();
        ctx.arc(wallW - 5, 14 + ri * 28, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      // Torch brackets
      const torchX = wallW - 30;
      const torchPositions = [50, height * 0.28, height * 0.54, height * 0.80];
      for (let ti = 0; ti < torchPositions.length; ti++) {
        const ty = torchPositions[ti];
        ctx.fillStyle = isLight ? '#78350f' : '#3a3028';
        ctx.fillRect(torchX - 30, ty - 4, 30, 8);
        ctx.fillRect(torchX - 5, ty - 16, 6, 16);
      }

      // Portcullis gate surround
      const gateTop = height * 0.30;
      const gateH   = height * 0.40;
      const gateX   = 150;
      const gateW2  = 80;
      ctx.fillStyle = isLight ? '#cbd5e1' : '#1e1812';
      ctx.beginPath();
      ctx.moveTo(gateX, gateTop + 28);
      ctx.arc(gateX + gateW2 / 2, gateTop + 28, gateW2 / 2, Math.PI, 0);
      ctx.lineTo(gateX + gateW2, gateTop + gateH);
      ctx.lineTo(gateX, gateTop + gateH);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = isLight ? '#d97706' : '#4a3c24';
      ctx.beginPath();
      ctx.moveTo(gateX + gateW2 / 2 - 10, gateTop);
      ctx.lineTo(gateX + gateW2 / 2 + 10, gateTop);
      ctx.lineTo(gateX + gateW2 / 2 + 6, gateTop + 22);
      ctx.lineTo(gateX + gateW2 / 2 - 6, gateTop + 22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = isLight ? '#78350f' : '#2e2820';
      ctx.lineWidth = 5;
      ctx.lineCap = 'square';
      for (let bar = 0; bar < 4; bar++) {
        const bx = gateX + 10 + bar * 20;
        ctx.beginPath();
        ctx.moveTo(bx, gateTop + 28);
        ctx.lineTo(bx, gateTop + gateH);
        ctx.stroke();
      }
      ctx.lineWidth = 3;
      for (let rail = 0; rail < 3; rail++) {
        const ry2 = gateTop + 50 + rail * (gateH * 0.28);
        ctx.beginPath();
        ctx.moveTo(gateX + 4, ry2);
        ctx.lineTo(gateX + gateW2 - 4, ry2);
        ctx.stroke();
      }

      // Stone battlement wall & crenellations
      const wallX = this.grid.startX;
      ctx.fillStyle = isLight ? '#e2e8f0' : '#1e241c';
      ctx.beginPath();
      ctx.moveTo(wallX - 60, 0); ctx.lineTo(wallX, 0); 
      ctx.lineTo(wallX, height); ctx.lineTo(wallX - 60, height); 
      ctx.fill();
      const railGrad = ctx.createLinearGradient(wallX - 60, 0, wallX, 0);
      if (isLight) {
        railGrad.addColorStop(0, '#e2e8f0');
        railGrad.addColorStop(0.5, '#cbd5e1');
        railGrad.addColorStop(1, '#94a3b8');
      } else {
        railGrad.addColorStop(0, '#3a4a35');
        railGrad.addColorStop(0.5, '#6a7860');
        railGrad.addColorStop(1, '#2a3525');
      }
      ctx.fillStyle = railGrad;
      ctx.fillRect(wallX - 60, 0, 60, height);
      for (let y = 0; y < height; y += 45) {
        ctx.fillStyle = isLight ? '#94a3b8' : '#1e241c';
        ctx.fillRect(wallX - 40, y, 40, 20);
        ctx.fillStyle = isLight ? '#cbd5e1' : '#4a5545';
        ctx.fillRect(wallX - 43, y, 43, 6);
      }

      ctx.restore();
    } else if (this.realm === 'jotunheim') {
      ctx.save();
      const frostGrad = ctx.createLinearGradient(0, 0, wallW, 0);
      frostGrad.addColorStop(0, 'rgba(0, 229, 255, 0.15)');
      frostGrad.addColorStop(1, 'rgba(129, 212, 250, 0.40)');
      ctx.fillStyle = frostGrad;
      ctx.fillRect(0, 0, wallW, height);

      ctx.fillStyle = isLight ? 'rgba(186, 230, 253, 0.85)' : 'rgba(224, 247, 250, 0.90)';
      ctx.shadowColor = isLight ? 'rgba(2, 132, 199, 0.4)' : '#00e5ff';
      ctx.shadowBlur = 10;
      const icicleCount = Math.max(3, Math.floor((wallW - 30) / 20));
      for (let i = 0; i < icicleCount; i++) {
        const ix = 15 + i * 20;
        const iLen = 22 + (i % 5) * 14;
        ctx.beginPath();
        ctx.moveTo(ix - 7, 0);
        ctx.lineTo(ix + 7, 0);
        ctx.lineTo(ix, iLen);
        ctx.closePath();
        ctx.fill();
        if (isLight) {
          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      const jRunes = ['ᛃ', 'ᛟ', 'ᛏ', 'ᚢ', 'ᚾ', 'ᚺ', 'ᛖ'];
      ctx.font = 'bold 20px serif';
      ctx.fillStyle = isLight ? '#0284c7' : '#e0f7fa';
      ctx.shadowColor = isLight ? 'rgba(2, 132, 199, 0.35)' : '#00e5ff';
      ctx.shadowBlur = 14;
      for (let i = 0; i < jRunes.length; i++) {
        ctx.fillText(jRunes[i], wallW - 28, 60 + i * 65);
      }
      ctx.restore();
    } else if (this.realm === 'asgard') {
      ctx.fillStyle = 'rgba(255, 215, 0, 0.18)';
      ctx.fillRect(0, 0, wallW, height);
      const aRunes = ['ᚨ', 'ᛊ', 'ᚷ', 'ᚨ', 'ᚱ', 'ᛞ'];
      ctx.font = 'bold 20px serif';
      ctx.fillStyle = isLight ? '#b45309' : '#fff9c4';
      ctx.shadowColor = isLight ? 'rgba(217, 119, 6, 0.4)' : '#ffd54f';
      ctx.shadowBlur = 14;
      for (let i = 0; i < aRunes.length; i++) {
        ctx.fillText(aRunes[i], wallW - 28, 70 + i * 70);
      }
    }

    if (this.realm !== 'svartalfheim') {
      // Outer Fortress Border Beam - Realm-Adaptive with Frost / Element Accents
      const beamColor =
        this.realm === 'jotunheim' || this.realm === 'niflheim' ? '#38bdf8' :
        this.realm === 'helheim' || this.realm === 'muspelheim' ? '#ef4444' :
        this.realm === 'vanaheim' || this.realm === 'midgard' ? '#4ade80' :
        '#38bdf8'; // Asgard / Celestial Frost

      const beamHighlight =
        this.realm === 'jotunheim' || this.realm === 'niflheim' ? '#bae6fd' :
        this.realm === 'helheim' || this.realm === 'muspelheim' ? '#fecaca' :
        this.realm === 'vanaheim' || this.realm === 'midgard' ? '#bbf7d0' :
        '#bae6fd';

      ctx.fillStyle = beamColor; 
      ctx.fillRect(wallW - 8, 0, 8, height);
      ctx.fillStyle = beamHighlight;
      ctx.fillRect(wallW - 3, 0, 3, height);

      // Watchtower Window / Arched Stone Embrasure
      const winW = Math.min(130, Math.max(80, wallW - 40));
      const winX = (wallW - 8 - winW) / 2;
      const winArchR = winW / 2;

      // Outer stone arch framing
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(winX, 30 + winArchR);
      ctx.arc(winX + winArchR, 30 + winArchR, winArchR, Math.PI, 0);
      ctx.lineTo(winX + winW, 220);
      ctx.lineTo(winX, 220);
      ctx.closePath();

      const frameGrad = ctx.createLinearGradient(winX, 30, winX + winW, 220);
      if (isLight) {
        frameGrad.addColorStop(0, '#f8fafc');
        frameGrad.addColorStop(0.5, '#e2e8f0');
        frameGrad.addColorStop(1, '#cbd5e1');
      } else {
        frameGrad.addColorStop(0, '#1c2529');
        frameGrad.addColorStop(1, '#0e171b');
      }
      ctx.fillStyle = frameGrad;
      ctx.fill();
      ctx.strokeStyle = isLight ? '#94a3b8' : '#0a1014';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Window Sill
      ctx.fillStyle = isLight ? '#cbd5e1' : '#142026';
      ctx.fillRect(winX - 4, 218, winW + 8, 6);
      ctx.strokeStyle = isLight ? '#94a3b8' : '#0a1014';
      ctx.lineWidth = 1;
      ctx.strokeRect(winX - 4, 218, winW + 8, 6);

      // Inner illuminated warm chamber
      const innerW = winW - 24;
      const innerX = winX + 12;
      const innerArchR = innerW / 2;
      ctx.beginPath();
      ctx.moveTo(innerX, 45 + innerArchR);
      ctx.arc(innerX + innerArchR, 45 + innerArchR, innerArchR, Math.PI, 0);
      ctx.lineTo(innerX + innerW, 205);
      ctx.lineTo(innerX, 205);
      ctx.closePath();

      const innerGrad = ctx.createLinearGradient(innerX, 45, innerX, 205);
      if (isLight) {
        innerGrad.addColorStop(0, '#fffbeb');
        innerGrad.addColorStop(0.35, '#fef3c7');
        innerGrad.addColorStop(1, '#fde68a');
      } else {
        innerGrad.addColorStop(0, '#ffcc80');
        innerGrad.addColorStop(0.5, '#ffb74d');
        innerGrad.addColorStop(1, '#f57c00');
      }
      ctx.fillStyle = innerGrad;
      ctx.shadowBlur = isLight ? 12 : 24;
      ctx.shadowColor = isLight ? 'rgba(245, 158, 11, 0.45)' : '#ffb74d';
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = isLight ? '#f59e0b' : '#b45309';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();

      // Thor
      ctx.save();
      ctx.translate(winX - 15, 0); 
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.beginPath(); ctx.ellipse(70, 160, 25, 8, 0, 0, Math.PI*2); ctx.fill();

      const capeGrad = ctx.createLinearGradient(50, 110, 100, 170);
      capeGrad.addColorStop(0, '#b71c1c');
      capeGrad.addColorStop(1, '#7f0000');
      ctx.fillStyle = capeGrad;
      ctx.beginPath();
      ctx.moveTo(55, 110);
      ctx.quadraticCurveTo(40, 140, 45, 170);
      ctx.lineTo(105, 170);
      ctx.quadraticCurveTo(90, 140, 85, 110);
      ctx.fill();

      const armorGrad = ctx.createLinearGradient(60, 110, 90, 150);
      armorGrad.addColorStop(0, '#cfd8dc');
      armorGrad.addColorStop(1, '#78909c');
      ctx.fillStyle = armorGrad;
      ctx.beginPath();
      ctx.moveTo(60, 110);
      ctx.lineTo(90, 110);
      ctx.lineTo(85, 150);
      ctx.lineTo(65, 150);
      ctx.fill();
      
      ctx.fillStyle = '#81d4fa';
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#81d4fa';
      ctx.beginPath(); ctx.arc(70, 120, 4, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(80, 120, 4, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(70, 135, 4, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(80, 135, 4, 0, Math.PI*2); ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#ffccbc';
      ctx.beginPath(); ctx.arc(75, 95, 14, 0, Math.PI*2); ctx.fill();

      ctx.fillStyle = '#e0f7fa';
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#00bcd4';
      ctx.beginPath(); ctx.arc(82, 92, 3, 0, Math.PI*2); ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#fbc02d';
      ctx.beginPath(); ctx.arc(75, 95, 15, Math.PI, -0.2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(60, 95); ctx.quadraticCurveTo(55, 110, 65, 120); ctx.quadraticCurveTo(70, 105, 75, 95); ctx.fill();

      ctx.strokeStyle = '#ffccbc';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(75, 115); ctx.lineTo(95, 120); ctx.lineTo(100, 130); ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#42a5f5'; 
      ctx.beginPath();
      ctx.moveTo(90, 125); ctx.lineTo(110, 120); ctx.lineTo(115, 140); ctx.lineTo(95, 145); ctx.fill();
      ctx.shadowBlur = 0;
      
      ctx.fillStyle = '#546e7a';
      ctx.fillRect(35, 125, 20, 14);
      ctx.fillStyle = '#3e2723';
      ctx.fillRect(42, 110, 6, 20);
      ctx.strokeStyle = '#81d4fa';
      ctx.lineWidth = 1;
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#81d4fa';
      ctx.strokeRect(35, 125, 20, 14);
      ctx.shadowBlur = 0;
      ctx.restore();

      // Atreus
      ctx.save();
      ctx.translate(winX - 15, 0);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath(); ctx.ellipse(45, 160, 15, 5, 0, 0, Math.PI*2); ctx.fill();

      const tunicGrad = ctx.createLinearGradient(40, 120, 50, 150);
      tunicGrad.addColorStop(0, '#8d6e63');
      tunicGrad.addColorStop(1, '#5d4037');
      ctx.fillStyle = tunicGrad;
      ctx.beginPath();
      ctx.moveTo(35, 120); ctx.lineTo(55, 120); ctx.lineTo(50, 160); ctx.lineTo(40, 160); ctx.fill();

      ctx.strokeStyle = '#3e2723';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(35, 120); ctx.lineTo(50, 140); ctx.stroke();

      ctx.fillStyle = '#ffccbc';
      ctx.beginPath(); ctx.arc(45, 108, 10, 0, Math.PI*2); ctx.fill();

      ctx.fillStyle = '#4e342e';
      ctx.beginPath(); ctx.arc(45, 105, 10, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.moveTo(35, 105); ctx.lineTo(40, 112); ctx.lineTo(45, 105); ctx.fill();

      ctx.strokeStyle = '#d32f2f';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(42, 105); ctx.lineTo(48, 115); ctx.stroke();

      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(49, 108, 1.5, 0, Math.PI*2); ctx.fill();

      ctx.strokeStyle = '#a1887f';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(25, 110); ctx.quadraticCurveTo(15, 130, 25, 160); ctx.stroke();
      
      ctx.strokeStyle = '#eeeeee';
      ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.moveTo(25, 110); ctx.lineTo(25, 160); ctx.stroke();

      ctx.strokeStyle = '#ffccbc';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(45, 125); ctx.lineTo(30, 135); ctx.stroke();
      ctx.restore();

      // Odin's command balcony / Grand Battlements
      const balW = Math.min(145, Math.max(90, wallW - 24));
      const balX = (wallW - 8 - balW) / 2;

      ctx.save();
      // Stone Balcony Body
      const balGrad = ctx.createLinearGradient(balX, 250, balX + balW, 450);
      if (isLight) {
        balGrad.addColorStop(0, '#ffffff');
        balGrad.addColorStop(0.35, '#f1f5f9');
        balGrad.addColorStop(0.75, '#e2e8f0');
        balGrad.addColorStop(1, '#cbd5e1');
      } else {
        balGrad.addColorStop(0, '#263238');
        balGrad.addColorStop(0.5, '#1e293b');
        balGrad.addColorStop(1, '#0f172a');
      }
      ctx.fillStyle = balGrad;
      ctx.beginPath();
      ctx.moveTo(balX, 250); 
      ctx.lineTo(balX + balW, 250); 
      ctx.lineTo(balX + balW - 12, 450); 
      ctx.lineTo(balX + 12, 450); 
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = isLight ? '#94a3b8' : '#0a1014';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Stone corbels supporting balcony
      for (let ci = 0; ci < 4; ci++) {
        const cx = balX + 18 + ci * ((balW - 36) / 3);
        ctx.fillStyle = isLight ? '#cbd5e1' : '#142026';
        ctx.beginPath();
        ctx.moveTo(cx - 5, 450);
        ctx.lineTo(cx + 5, 450);
        ctx.lineTo(cx, 465);
        ctx.closePath();
        ctx.fill();
      }

      // Ornate Gold / Bronze Balustrade Railing
      const railGrad = ctx.createLinearGradient(balX, 245, balX + balW, 253);
      railGrad.addColorStop(0, '#d97706');
      railGrad.addColorStop(0.5, '#f59e0b');
      railGrad.addColorStop(1, '#b45309');
      ctx.fillStyle = railGrad;
      ctx.beginPath();
      ctx.roundRect(balX - 3, 245, balW + 6, 8, 2);
      ctx.fill();
      ctx.strokeStyle = isLight ? '#92400e' : '#ffd54f';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Balustrade decorative slots
      ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.12)' : 'rgba(0,0,0,0.4)';
      ctx.lineWidth = 2;
      for (let bi = 1; bi < 6; bi++) {
        const bx = balX + bi * (balW / 6);
        ctx.beginPath();
        ctx.moveTo(bx, 257);
        ctx.lineTo(bx, 280);
        ctx.stroke();
      }
      ctx.restore();

      // Odin body
      ctx.save();
      const odinShift = (balX + balW / 2) - 245;
      ctx.translate(odinShift, 0);

      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.beginPath(); ctx.ellipse(245, 410, 30, 10, 0, 0, Math.PI*2); ctx.fill();
      
      const odinCape = ctx.createLinearGradient(200, 300, 250, 420);
      odinCape.addColorStop(0, '#b71c1c');
      odinCape.addColorStop(1, '#4a148c'); 
      ctx.fillStyle = odinCape;
      ctx.beginPath();
      ctx.moveTo(245, 290); ctx.quadraticCurveTo(195, 350, 205, 420); ctx.lineTo(270, 420); ctx.fill();

      const odinArmor = ctx.createLinearGradient(220, 300, 260, 380);
      odinArmor.addColorStop(0, '#ffe082');
      odinArmor.addColorStop(0.5, '#ffca28');
      odinArmor.addColorStop(1, '#ff8f00');
      ctx.fillStyle = odinArmor;
      ctx.beginPath();
      ctx.moveTo(225, 290); ctx.lineTo(265, 290); ctx.lineTo(270, 340); ctx.lineTo(245, 390); ctx.lineTo(220, 340); ctx.fill();
      
      ctx.fillStyle = '#fff9c4';
      ctx.font = '16px serif';
      ctx.fillText('ᛟ', 238, 330);

      ctx.fillStyle = '#ffccbc'; 
      ctx.beginPath(); ctx.arc(245, 275, 16, 0, Math.PI * 2); ctx.fill();
      
      ctx.fillStyle = '#f5f5f5';
      ctx.beginPath();
      ctx.moveTo(230, 275); ctx.quadraticCurveTo(220, 320, 245, 340); ctx.quadraticCurveTo(270, 320, 260, 275); ctx.fill();
      
      ctx.strokeStyle = '#ffca28'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(230, 270); ctx.lineTo(260, 265); ctx.stroke();
      ctx.fillStyle = '#212121';
      ctx.beginPath(); ctx.arc(240, 268, 5, 0, Math.PI*2); ctx.fill();

      ctx.fillStyle = odinArmor;
      ctx.beginPath(); ctx.arc(245, 270, 17, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#ffffff'; 
      ctx.shadowBlur = 5; ctx.shadowColor = '#fff';
      ctx.beginPath(); ctx.moveTo(228, 265); ctx.quadraticCurveTo(205, 240, 210, 210); ctx.quadraticCurveTo(224, 230, 235, 255); ctx.fill();
      ctx.beginPath(); ctx.moveTo(262, 265); ctx.quadraticCurveTo(285, 240, 280, 210); ctx.quadraticCurveTo(266, 230, 255, 255); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();
    }

    ctx.restore();

    this.cachedCastleCanvas = offscreen;
    this.cachedCastleDpr = dpr;
    this.cachedCastleRealm = this.realm;
    this.cachedCastleCity = this.city;
    this.cachedCastleWidth = wallW;
    this.cachedCastleHeight = height;
    this.cachedCastleTheme = isLight ? 'light' : 'dark';
  }

  drawCastle() {
    const ctx = this.ctx;
    ctx.save();
    
    const wallW = this.grid.startX;
    const dpr = getEffectiveDpr();
    const isLight = this.isLightTheme;
    const currentTheme = isLight ? 'light' : 'dark';

    // Fast-path: draw cached static masonry and fortification architecture
    if (
      !this.cachedCastleCanvas ||
      this.cachedCastleTheme !== currentTheme ||
      this.cachedCastleDpr !== dpr ||
      this.cachedCastleRealm !== this.realm ||
      this.cachedCastleCity !== this.city ||
      this.cachedCastleWidth !== wallW ||
      this.cachedCastleHeight !== this.height
    ) {
      this.buildCastleCache(dpr, wallW, this.height);
    }

    if (this.cachedCastleCanvas) {
      ctx.drawImage(this.cachedCastleCanvas, 0, 0, wallW, this.height);
    }

    // ── DYNAMIC ANIMATED OVERLAYS & CONTROLS ──
    const time = performance.now() / 1000;
    const TAU = Math.PI * 2;
    const h = this.height;

    if (this.isDwarvenWaterwayCity()) {
      ctx.save();
      const bastionLeft = Math.max(76, Math.round(wallW * 0.28));
      const bastionRight = wallW - 58;
      const bastionW = Math.max(56, bastionRight - bastionLeft);
      const bastionCenterX = Math.round((bastionLeft + bastionRight) / 2);
      const wingW = bastionLeft - 8;
      const wingCenterX = Math.round(wingW / 2) + 2;
      const balconyFloorY = Math.round(h * 0.28);
      const embTopY = Math.max(38, balconyFloorY - 85);
      const gateTop = Math.round(balconyFloorY + 34);
      const gateH = Math.max(120, h - gateTop - 28);
      const gateW = Math.min(84, bastionW + 4);
      const gateX = bastionCenterX - gateW / 2;
      const spillTop = gateTop + gateH - 32;

      // 1. Dynamic Hydro-Boiler Furnace Ember Pulse & Sparks (Left Wing)
      const boilerBotY = balconyFloorY + 18;
      const boilerFlicker = 0.75 + Math.sin(time * 7.2) * 0.25;
      const emberHalo = ctx.createRadialGradient(wingCenterX, boilerBotY - 12, 2, wingCenterX, boilerBotY - 14, 24 * boilerFlicker);
      emberHalo.addColorStop(0, `rgba(254, 240, 138, ${0.55 * boilerFlicker})`);
      emberHalo.addColorStop(0.5, `rgba(249, 115, 22, ${0.28 * boilerFlicker})`);
      emberHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = emberHalo;
      ctx.beginPath();
      ctx.arc(wingCenterX, boilerBotY - 12, 24 * boilerFlicker, 0, Math.PI * 2);
      ctx.fill();

      // 2. Interlocking Rotating Spoked Bronze Cogwheels inside Floodgate Winch Bay (Left Wing)
      const winchTopY = gateTop + 8;
      const gears = this.city === 'althjofs-wheel'
        ? [
            { x: wingCenterX + 5, y: winchTopY + 26, r: 12, teeth: 8, speed: 1.35, color: '#d97706', rim: '#fbbf24' },
            { x: wingCenterX - 7, y: winchTopY + 45, r: 9.5, teeth: 7, speed: -1.71, color: '#b45309', rim: '#f59e0b' },
            { x: wingCenterX + 5, y: winchTopY + 62, r: 8, teeth: 6, speed: 2.0, color: '#d97706', rim: '#fde68a' },
          ]
        : [
            { x: wingCenterX + 4, y: winchTopY + 28, r: 11, teeth: 8, speed: 1.1, color: '#d97706', rim: '#f59e0b' },
            { x: wingCenterX - 6, y: winchTopY + 46, r: 8.5, teeth: 6, speed: -1.45, color: '#b45309', rim: '#f59e0b' },
          ];
      for (const g of gears) {
        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.rotate((time * g.speed) % TAU);

        // Gear teeth
        ctx.fillStyle = g.color;
        for (let ti = 0; ti < g.teeth; ti++) {
          const ta = (ti * TAU) / g.teeth;
          ctx.save();
          ctx.rotate(ta);
          ctx.fillRect(g.r - 1.5, -2.2, 4, 4.4);
          ctx.restore();
        }

        // Rotating 4-spoke brass crossbar web (makes rotation crisp and unmistakable)
        ctx.strokeStyle = g.rim;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-(g.r - 2), 0);
        ctx.lineTo(g.r - 2, 0);
        ctx.moveTo(0, -(g.r - 2));
        ctx.lineTo(0, g.r - 2);
        ctx.stroke();

        // Outer gear rim
        ctx.beginPath();
        ctx.arc(0, 0, g.r - 1, 0, TAU);
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = g.rim;
        ctx.stroke();

        // Central axle hub & keyway pin
        ctx.fillStyle = '#081319';
        ctx.beginPath();
        ctx.arc(0, 0, 3.6, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#2dd4bf';
        ctx.beginPath();
        ctx.arc(0, 0, 2, 0, TAU);
        ctx.fill();
        ctx.restore();
      }

      // Rotating spokes on the Upper Bronze Hoist Pulley Sheave
      const pulleyY = gateTop + 14;
      ctx.save();
      ctx.translate(wingCenterX + 8, pulleyY);
      ctx.rotate((time * 1.6) % TAU);
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-4.5, 0);
      ctx.lineTo(4.5, 0);
      ctx.moveTo(0, -4.5);
      ctx.lineTo(0, 4.5);
      ctx.stroke();
      ctx.restore();

      // 2b. Living Master Dwarven Engineer in the Tower Embrasure
      const embW = Math.min(76, bastionW);
      this.drawWaterwayTowerDwarf(ctx, bastionCenterX, balconyFloorY, embW, time);

      // 3. Churning water ripple lines & foam at Sluice Spillway
      ctx.strokeStyle = 'rgba(240, 253, 250, 0.85)';
      ctx.lineWidth = 1.4;
      for (let wLine = 0; wLine < 3; wLine++) {
        const wY = spillTop + 8 + wLine * 8;
        const wPhase = time * 4.5 + wLine * 1.8;
        ctx.beginPath();
        ctx.moveTo(gateX + 4, wY);
        for (let wx = gateX + 4; wx <= gateX + gateW - 4; wx += 6) {
          ctx.lineTo(wx, wY + Math.sin(wx * 0.2 + wPhase) * 2.2);
        }
        ctx.stroke();
      }

      if (this.city === 'althjofs-wheel') {
        // Twinkling dredged gold glints in the sluice riffle trough
        const riffleY = gateTop + gateH - 5.5;
        const glintOffsets = [0.22, 0.48, 0.68, 0.82];
        for (let gi = 0; gi < glintOffsets.length; gi++) {
          const glAlpha = Math.max(0, Math.sin(time * 3.4 + gi * 1.9));
          if (glAlpha > 0.2) {
            const gx = gateX + 6 + (gateW - 12) * glintOffsets[gi];
            ctx.fillStyle = `rgba(254, 249, 195, ${(glAlpha * 0.9).toFixed(2)})`;
            ctx.fillRect(gx - 2.2, riffleY - 0.6, 4.4, 1.2);
            ctx.fillRect(gx - 0.6, riffleY - 2.2, 1.2, 4.4);
          }
        }

        // Spinning Mill-Drive Receiver Bevel Gear on Bastion Wall Edge
        const { wheelR, pinionR, pinionY } = this.getAlthjofMillLayout(this.width, h, wallW);
        const rx = wallW - 12;
        const bevelRot = (-time * 0.52 * (wheelR / Math.max(18, pinionR))) % TAU;
        ctx.save();
        ctx.translate(rx, pinionY);
        ctx.rotate(bevelRot);
        ctx.fillStyle = '#d97706';
        for (let bt = 0; bt < 8; bt++) {
          const ba = (bt * Math.PI) / 4;
          ctx.save();
          ctx.rotate(ba);
          ctx.fillRect(7.5, -1.8, 3.6, 3.6);
          ctx.restore();
        }
        ctx.beginPath();
        ctx.arc(0, 0, 8.2, 0, TAU);
        ctx.fillStyle = '#451a03';
        ctx.fill();
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-7, 0);
        ctx.lineTo(7, 0);
        ctx.moveTo(0, -7);
        ctx.lineTo(0, 7);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 8.2, 0, TAU);
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#fbbf24';
        ctx.stroke();
        ctx.fillStyle = '#2dd4bf';
        ctx.beginPath();
        ctx.arc(0, 0, 2.5, 0, TAU);
        ctx.fill();
        ctx.restore();
      }

      // 4. Water-ward wall lanterns (cached radial halo sprite, zero per-frame gradients)
      const lanterns = [
        { x: bastionLeft - 4, y: Math.max(42, embTopY + 10) },
        { x: bastionLeft - 4, y: Math.min(h - 55, gateTop + 45) }
      ];
      const tealHalo = this.getRadialHaloSprite('teal-lantern', 'rgba(45, 212, 191, 0.42)', 'rgba(13, 148, 136, 0.15)', 0.5);
      for (let li = 0; li < lanterns.length; li++) {
        const lt = lanterns[li];
        const lFlicker = Math.sin(time * 6.8 + li * 2.5) * 0.2 + 0.8;
        const hr = 34 * lFlicker;
        ctx.globalAlpha = lFlicker;
        ctx.drawImage(tealHalo, lt.x - 1 - hr, lt.y - 15 - hr, hr * 2, hr * 2);
        ctx.globalAlpha = 1;

        ctx.fillStyle = `rgba(204, 251, 241, ${0.9 * lFlicker})`;
        ctx.beginPath();
        ctx.arc(lt.x - 1, lt.y - 15, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Carved Canal Water Runes Glow (zero shadowBlur)
      const aRunes = ['ᚨ', 'ᛚ', 'ᛏ', '·', 'ᚲ', 'ᚨ', 'ᚾ', 'ᚨ', 'ᛚ'];
      ctx.font = 'bold 13px serif';
      ctx.textAlign = 'center';
      const runeGlow = 0.55 + Math.sin(time * 1.8) * 0.25;
      ctx.fillStyle = `rgba(45, 212, 191, ${runeGlow})`;
      const runeYStart = gateTop + 30;
      const runeSpacing = Math.min(26, (gateH - 60) / aRunes.length);
      const runeX = bastionLeft + 10;
      for (let ri = 0; ri < aRunes.length; ri++) {
        ctx.fillText(aRunes[ri], runeX, runeYStart + ri * runeSpacing);
      }
      ctx.restore();

      // Hydraulic Defensive Canal Ram Launchers (Lane Defenses — cached sprites!)
      this.ensureRamLauncherSprites(dpr, isLight);
      const rows = this.grid.rows;
      const wallX = this.grid.startX;
      let hoveredLauncherRow: number | null = null;
      if (this.mouseX >= wallX - 65 && this.mouseX <= wallX + 35 && this.mouseY >= 0 && this.mouseY < h) {
        hoveredLauncherRow = Math.floor(this.mouseY / this.grid.cellHeight);
        if (hoveredLauncherRow < 0 || hoveredLauncherRow >= rows) hoveredLauncherRow = null;
      }

      for (let r = 0; r < rows; r++) {
        const by = (r + 0.5) * this.grid.cellHeight;
        const isReady = this.valkyrieAvailable[r];
        const isHovered = hoveredLauncherRow === r;

        // Base Turret Sponson Plate & Toothed Bronze Gear Ring
        ctx.fillStyle = isLight ? '#f1f5f9' : '#081319';
        ctx.beginPath();
        ctx.ellipse(wallX - 30, by, 23, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isReady ? '#0f766e' : (isLight ? '#94a3b8' : '#1e293b');
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Radial bronze gear teeth around turret ring (slewing smoothly with turret tracking)
        const sponsonSpin = isReady ? (time * 0.55 * (r % 2 === 0 ? 1 : -1)) % TAU : 0;
        ctx.fillStyle = isReady ? '#b45309' : (isLight ? '#94a3b8' : '#334155');
        for (let gt = 0; gt < 8; gt++) {
          const ga = (gt * Math.PI) / 4 + sponsonSpin;
          const gx = wallX - 30 + Math.cos(ga) * 19;
          const gy = by + Math.sin(ga) * 13.5;
          ctx.fillRect(gx - 1.5, gy - 1.5, 3, 3);
        }

        ctx.strokeStyle = isReady ? '#d97706' : (isLight ? '#cbd5e1' : '#475569');
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(wallX - 30, by, 18, 12.5, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Glowing runic embrasure chevron on the canal border beam
        ctx.fillStyle = isReady ? 'rgba(45, 212, 191, 0.85)' : (isLight ? 'rgba(148, 163, 184, 0.4)' : 'rgba(71, 85, 105, 0.3)');
        ctx.beginPath();
        ctx.moveTo(wallX - 15, by - 7);
        ctx.lineTo(wallX - 6, by);
        ctx.lineTo(wallX - 15, by + 7);
        ctx.lineTo(wallX - 11.5, by);
        ctx.closePath();
        ctx.fill();

        ctx.save();
        ctx.translate(wallX - 28, by);

        const trackAngle = isReady ? Math.sin(time * 0.9 + r * 1.4) * 0.06 : 0;
        ctx.rotate(trackAngle);

        if (isReady) {
          const beamGlow = 0.25 + Math.sin(time * 3.5 + r) * 0.12;
          ctx.strokeStyle = `rgba(45, 212, 191, ${(beamGlow * 1.15).toFixed(2)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(16, 0);
          ctx.lineTo(74, 0);
          ctx.stroke();

          if (this.cachedRamReadyCanvas) {
            ctx.drawImage(this.cachedRamReadyCanvas, -28, -32, 92, 64);
          }

          // Spinning Dwarven Pressure Turbine Vanes (tiny dynamic accent)
          ctx.save();
          ctx.translate(-6, 0);
          ctx.rotate((time * 5.0 + r * 1.5) % TAU);
          ctx.fillStyle = '#2dd4bf';
          for (let vi = 0; vi < 4; vi++) {
            const va = (vi * Math.PI) / 2;
            ctx.fillRect(Math.cos(va) * 2, Math.sin(va) * 2, 4.2, 1.8);
          }
          ctx.restore();

          // Live Pressure Gauge Needle
          const needleAng = Math.PI * 0.75 + Math.sin(time * 6.5 + r * 1.8) * 0.35;
          ctx.strokeStyle = '#2dd4bf';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(-8, -18);
          ctx.lineTo(-8 + Math.cos(needleAng) * 3.8, -18 + Math.sin(needleAng) * 3.8);
          ctx.stroke();
        } else {
          if (this.cachedRamSpentCanvas) {
            ctx.drawImage(this.cachedRamSpentCanvas, -28, -28, 56, 56);
          }

          for (let di = 0; di < 3; di++) {
            const dPhase = (time * 1.5 + di * 0.4 + r) % 1;
            ctx.fillStyle = `rgba(224, 242, 254, ${(1 - dPhase) * 0.45})`;
            ctx.beginPath();
            ctx.arc(8 + dPhase * 16, (di - 1) * 3 - dPhase * 4, 2 + dPhase * 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore();

        if (isHovered) {
          ctx.beginPath();
          ctx.ellipse(wallX - 28, by, 26, 20, 0, 0, Math.PI * 2);
          ctx.strokeStyle = isReady ? 'rgba(20, 184, 166, 0.32)' : 'rgba(100, 116, 139, 0.25)';
          ctx.lineWidth = 6;
          ctx.stroke();
          ctx.strokeStyle = isReady ? '#2dd4bf' : (isLight ? '#64748b' : '#94a3b8');
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      if (hoveredLauncherRow !== null) {
        const hR = hoveredLauncherRow;
        const by = (hR + 0.5) * this.grid.cellHeight;
        const isReady = this.valkyrieAvailable[hR];

        ctx.save();
        const tipX = wallX + 18;
        const tipY = Math.max(20, Math.min(h - 55, by - 22));
        const headerText = isReady ? t('emergency_defense_title_ready') : t('emergency_defense_title_discharged');
        const descText = isReady ? t('emergency_defense_status_armed') : t('emergency_defense_status_spent');

        ctx.font = 'bold 11px sans-serif';
        const headW = ctx.measureText(headerText).width;
        ctx.font = '10px sans-serif';
        const descW = ctx.measureText(descText).width;
        const tipW = Math.max(195, Math.ceil(Math.max(headW, descW) + 20));
        const tipH = 44;

        ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.roundRect(tipX - 2, tipY + 2, tipW + 4, tipH + 4, 8);
        ctx.fill();

        ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.98)' : 'rgba(7, 18, 24, 0.95)';
        ctx.beginPath();
        ctx.roundRect(tipX, tipY, tipW, tipH, 6);
        ctx.fill();
        ctx.strokeStyle = isReady ? 'rgba(45, 212, 191, 0.30)' : 'rgba(100, 116, 139, 0.22)';
        ctx.lineWidth = 4.5;
        ctx.stroke();
        ctx.strokeStyle = isReady ? '#14b8a6' : (isLight ? '#cbd5e1' : '#64748b');
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = isReady ? (isLight ? '#0f766e' : '#2dd4bf') : (isLight ? '#475569' : '#94a3b8');
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(headerText, tipX + 8, tipY + 7);

        ctx.fillStyle = isReady ? (isLight ? '#134e4a' : '#ccfbf1') : (isLight ? '#334155' : '#cbd5e1');
        ctx.font = '10px sans-serif';
        ctx.fillText(descText, tipX + 8, tipY + 24);

        ctx.restore();
      }
    } else if (this.isDwarvenForgeCity()) {
      ctx.save();
      // Wall torches with animated flicker (cached radial halo, zero shadowBlur)
      const torchX = wallW - 30;
      const torchPositions = [50, this.height * 0.28, this.height * 0.54, this.height * 0.80];
      const torchHalo = this.getRadialHaloSprite('forge-torch', 'rgba(255, 160, 30, 0.45)', 'rgba(200, 100, 10, 0.18)', 0.5);
      for (let ti = 0; ti < torchPositions.length; ti++) {
        const ty = torchPositions[ti];
        const flicker = Math.sin(time * 7.0 + ti * 2.3) * 0.3 + 0.7;
        const flicker2 = Math.sin(time * 11.0 + ti * 1.7) * 0.15 + 0.85;
        const hr = 55 * flicker;

        ctx.globalAlpha = flicker * flicker2;
        ctx.drawImage(torchHalo, torchX - hr, ty - 20 - hr, hr * 2, hr * 2);
        ctx.globalAlpha = 1;

        ctx.save();
        ctx.translate(torchX, ty - 20);
        const flameGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, 10 * flicker);
        flameGrad.addColorStop(0, `rgba(255,240,160,${0.95 * flicker2})`);
        flameGrad.addColorStop(0.4, `rgba(255,140,20,${0.80 * flicker})`);
        flameGrad.addColorStop(1, 'rgba(180,40,0,0)');
        ctx.fillStyle = flameGrad;
        ctx.beginPath();
        ctx.moveTo(0, -10 * flicker);
        ctx.bezierCurveTo(5 * flicker2, -4, 6, 4, 0, 7);
        ctx.bezierCurveTo(-6, 4, -5 * flicker2, -4, 0, -10 * flicker);
        ctx.fill();
        ctx.restore();
      }

      // Dwarven stronghold runes carved into the stone, glowing amber/bronze (zero shadowBlur)
      const nRunes = this.getDwarvenWallRunes();
      ctx.font = 'bold 18px serif';
      const runeGlow = 0.55 + Math.sin(time * 1.4) * 0.2;
      ctx.fillStyle = isLight ? `rgba(180, 83, 9, ${Math.min(0.95, runeGlow + 0.22)})` : `rgba(220,160,40,${runeGlow})`;
      for (let ri = 0; ri < nRunes.length; ri++) {
        ctx.fillText(nRunes[ri], wallW - 85, 55 + ri * 58);
      }

      // Warm light pulsing from behind gate
      const gateTop = this.height * 0.30;
      const gateH   = this.height * 0.40;
      const gateX   = 150;
      const gateW2  = 80;
      const gateGlowSprite = this.getRadialHaloSprite('forge-gate', 'rgba(255, 180, 40, 0.38)', 'rgba(255, 140, 20, 0.14)', 0.5);
      const gr = gateW2 * 0.7;
      ctx.globalAlpha = 0.8 + Math.sin(time * 1.8) * 0.2;
      ctx.drawImage(gateGlowSprite, gateX + gateW2 / 2 - gr, gateTop + gateH * 0.6 - gr, gr * 2, gr * 2);
      ctx.globalAlpha = 1;

      // Forge smoke wisps rising along the wall top
      ctx.save();
      for (let sp = 0; sp < 5; sp++) {
        const st = ((time * 0.22 + sp * 0.24) % 1);
        const sx = 60 + sp * 58;
        const sy = -st * 50;
        const salpha = (1 - st) * 0.18;
        ctx.beginPath();
        ctx.arc(sx + Math.sin(st * 5 + sp) * 8, sy, 6 + st * 14, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(80,65,45,${salpha})`;
        ctx.fill();
      }
      ctx.restore();

      // Draw 5 ballistae, one for each row
      const wallX = this.grid.startX;
      for (let r = 0; r < 5; r++) {
        const by = (r + 0.5) * this.grid.cellHeight;
        const isReady = this.valkyrieAvailable[r];
        
        ctx.fillStyle = isLight ? (isReady ? '#78350f' : '#94a3b8') : (isReady ? '#2c3528' : '#1a1f18');
        ctx.beginPath(); ctx.ellipse(wallX - 25, by + 15, 20, 10, 0, 0, Math.PI*2); ctx.fill();
        
        ctx.save();
        ctx.translate(wallX - 25, by);
        ctx.rotate(isReady ? Math.sin(time * 0.8 + r) * 0.15 : 0);
        
        ctx.fillStyle = isLight ? '#451a03' : '#151a14';
        ctx.fillRect(-10, -35, 20, 60);
        
        ctx.fillStyle = isLight ? (isReady ? '#d97706' : '#64748b') : (isReady ? '#6a7860' : '#475569');
        ctx.fillRect(-12, -20, 24, 6);
        ctx.fillRect(-12, 5, 24, 6);
        
        ctx.strokeStyle = isLight ? (isReady ? '#92400e' : '#475569') : (isReady ? '#5a6850' : '#334155');
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (isReady) {
          ctx.moveTo(-35, -10);
          ctx.quadraticCurveTo(0, -25, 35, -10);
        } else {
          ctx.moveTo(-25, -25);
          ctx.quadraticCurveTo(0, -35, 25, -25);
        }
        ctx.stroke();
        
        if (isReady) {
          ctx.fillStyle = isLight
            ? `rgba(2, 132, 199, ${0.75 + Math.sin(time * 2 + r) * 0.25})`
            : `rgba(180,220,255,${0.6 + Math.sin(time * 2 + r) * 0.3})`;
          ctx.font = 'bold 12px serif'; ctx.textAlign = 'center';
          ctx.fillText('ᛏ', 0, -5);
          
          ctx.fillStyle = isLight ? '#0284c7' : '#a0d0ff';
          ctx.beginPath();
          ctx.moveTo(-2, -15); ctx.lineTo(2, -15); ctx.lineTo(0, -50); ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(100, 116, 139, 0.4)';
          ctx.beginPath();
          ctx.arc(0, -30, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    } else if (this.realm !== 'svartalfheim') {
      // Dynamic Odin Spear Pose on Command (soft radial halo, zero shadowBlur)
      const balW = Math.min(145, Math.max(90, wallW - 24));
      const balX = (wallW - 8 - balW) / 2;
      const odinShift = (balX + balW / 2) - 245;
      const spearHalo = this.getRadialHaloSprite('odin-spear', 'rgba(0, 229, 255, 0.48)', 'rgba(56, 189, 248, 0.16)', 0.5);

      ctx.save();
      ctx.translate(odinShift, 0);
      ctx.strokeStyle = '#5d4037';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (this.odinCommandTimer > 0) {
        ctx.moveTo(255, 330); ctx.lineTo(295, 190); ctx.stroke();
        ctx.drawImage(spearHalo, 300 - 30, 185 - 30, 60, 60);
        ctx.fillStyle = isLight ? '#0284c7' : '#e0f7fa';
        ctx.beginPath(); ctx.moveTo(290, 200); ctx.lineTo(310, 150); ctx.lineTo(300, 210); ctx.fill();
        ctx.strokeStyle = '#ffca28'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(250, 290); ctx.lineTo(275, 260); ctx.stroke();
      } else {
        ctx.moveTo(262, 250); ctx.lineTo(262, 410); ctx.stroke();
        ctx.drawImage(spearHalo, 262 - 22, 225 - 22, 44, 44);
        ctx.fillStyle = isLight ? '#0284c7' : '#e0f7fa';
        ctx.beginPath(); ctx.moveTo(256, 250); ctx.lineTo(262, 200); ctx.lineTo(268, 250); ctx.fill();
        ctx.strokeStyle = '#ffca28'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(250, 290); ctx.lineTo(262, 320); ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  private getRadialHaloSprite(key: string, innerColor: string, midColor: string, midStop: number): HTMLCanvasElement {
    let sprite = this.cachedGlowSprites.get(key);
    if (sprite) return sprite;
    sprite = document.createElement('canvas');
    sprite.width = 64;
    sprite.height = 64;
    const sctx = sprite.getContext('2d')!;
    const grad = sctx.createRadialGradient(32, 32, 1, 32, 32, 32);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(midStop, midColor);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 64, 64);
    this.cachedGlowSprites.set(key, sprite);
    return sprite;
  }

  private getCanalStreamSprite(isLight: boolean, variant: number): HTMLCanvasElement {
    const key = `${isLight ? 1 : 0}|${variant}`;
    let sprite = this.cachedStreamSprites.get(key);
    if (sprite) return sprite;
    const w = 128;
    const h = 16;
    sprite = document.createElement('canvas');
    sprite.width = w;
    sprite.height = h;
    const sctx = sprite.getContext('2d')!;
    const wGrad = sctx.createLinearGradient(0, 0, w, 0);
    wGrad.addColorStop(0, 'rgba(20, 184, 166, 0)');
    wGrad.addColorStop(0.35, isLight ? 'rgba(13, 148, 136, 0.34)' : `rgba(45, 212, 191, ${0.30 + variant * 0.10})`);
    wGrad.addColorStop(0.75, isLight ? 'rgba(2, 132, 199, 0.38)' : `rgba(94, 234, 212, ${0.42 + variant * 0.12})`);
    wGrad.addColorStop(1, 'rgba(20, 184, 166, 0)');
    sctx.strokeStyle = wGrad;
    sctx.lineWidth = 1.6 + variant * 0.7;
    sctx.lineCap = 'round';
    sctx.beginPath();
    sctx.moveTo(2, 8);
    sctx.quadraticCurveTo(w * 0.5, variant === 1 ? 12 : 4, w - 2, 8);
    sctx.stroke();
    this.cachedStreamSprites.set(key, sprite);
    return sprite;
  }

  private ensureRamLauncherSprites(dpr: number, isLight: boolean) {
    const key = `${dpr}|${isLight ? 1 : 0}`;
    if (this.cachedRamReadyCanvas && this.cachedRamSpentCanvas && this.cachedRamKey === key) return;

    // 1. Armed Dwarven Hydraulic Ram Launcher sprite (logical 92x64, origin at (28, 32))
    const readyCanvas = document.createElement('canvas');
    readyCanvas.width = Math.ceil(92 * dpr);
    readyCanvas.height = Math.ceil(64 * dpr);
    const rctx = readyCanvas.getContext('2d')!;
    rctx.scale(dpr, dpr);
    rctx.translate(28, 32);

    rctx.fillStyle = isLight ? '#ffffff' : '#11222b';
    rctx.beginPath();
    rctx.roundRect(-17, -12, 23, 24, 4);
    rctx.fill();
    rctx.strokeStyle = '#14b8a6';
    rctx.lineWidth = 1.5;
    rctx.stroke();

    rctx.fillStyle = '#78350f';
    rctx.beginPath();
    rctx.moveTo(2, -14);
    rctx.lineTo(10, -11);
    rctx.lineTo(10, 11);
    rctx.lineTo(2, 14);
    rctx.closePath();
    rctx.fill();
    rctx.strokeStyle = '#f59e0b';
    rctx.lineWidth = 1;
    rctx.stroke();

    // Turbine outer rim
    rctx.strokeStyle = '#d97706';
    rctx.lineWidth = 1.8;
    rctx.beginPath();
    rctx.arc(-6, 0, 7.5, 0, Math.PI * 2);
    rctx.stroke();

    // Twin Hydraulic Recoil Cylinders
    rctx.fillStyle = '#b45309';
    rctx.fillRect(-13, -16, 17, 4.5);
    rctx.fillRect(-13, 11.5, 17, 4.5);
    rctx.fillStyle = '#f59e0b';
    rctx.fillRect(-11, -15, 13, 2.8);
    rctx.fillRect(-11, 12.2, 13, 2.8);

    // Main Burnished Bronze Cannon Barrel
    const barrelGrad = rctx.createLinearGradient(0, -9, 0, 9);
    barrelGrad.addColorStop(0, '#d97706');
    barrelGrad.addColorStop(0.4, '#fbbf24');
    barrelGrad.addColorStop(1, '#78350f');
    rctx.fillStyle = barrelGrad;
    rctx.beginPath();
    rctx.roundRect(0, -8.5, 22, 17, 2);
    rctx.fill();

    rctx.fillStyle = '#0f766e';
    rctx.fillRect(6, -9.5, 3.5, 19);
    rctx.fillRect(14.5, -9.5, 3.5, 19);
    rctx.fillStyle = '#2dd4bf';
    rctx.fillRect(7, -8.5, 1.5, 17);
    rctx.fillRect(15.5, -8.5, 1.5, 17);

    rctx.fillStyle = '#b45309';
    rctx.beginPath();
    rctx.roundRect(20, -10.5, 6, 21, 2);
    rctx.fill();
    rctx.strokeStyle = '#fbbf24';
    rctx.lineWidth = 1.2;
    rctx.stroke();

    // Dwarven Runic Harpoon / Canal Ram Prow
    rctx.fillStyle = '#0f172a';
    rctx.fillRect(18, -3, 20, 6);
    const spearHeadX = 38;
    rctx.beginPath();
    rctx.moveTo(spearHeadX, -6.5);
    rctx.lineTo(spearHeadX + 11, 0);
    rctx.lineTo(spearHeadX, 6.5);
    rctx.lineTo(spearHeadX + 3, 0);
    rctx.closePath();
    rctx.moveTo(spearHeadX - 4, -8.5);
    rctx.lineTo(spearHeadX + 4, -4);
    rctx.lineTo(spearHeadX - 2, -3);
    rctx.closePath();
    rctx.moveTo(spearHeadX - 4, 8.5);
    rctx.lineTo(spearHeadX + 4, 4);
    rctx.lineTo(spearHeadX - 2, 3);
    rctx.closePath();
    rctx.strokeStyle = 'rgba(20, 184, 166, 0.35)';
    rctx.lineWidth = 4.5;
    rctx.stroke();
    rctx.fillStyle = '#2dd4bf';
    rctx.fill();

    const sFoam = rctx.createRadialGradient(26, 0, 1, 26, 0, 14);
    sFoam.addColorStop(0, 'rgba(240, 253, 250, 0.9)');
    sFoam.addColorStop(0.5, 'rgba(45, 212, 191, 0.6)');
    sFoam.addColorStop(1, 'rgba(14, 165, 233, 0)');
    rctx.fillStyle = sFoam;
    rctx.beginPath();
    rctx.ellipse(26, 0, 8, 14, 0, 0, Math.PI * 2);
    rctx.fill();

    // Gauge Dial Body
    rctx.fillStyle = '#1c1917';
    rctx.beginPath();
    rctx.arc(-8, -18, 5, 0, Math.PI * 2);
    rctx.fill();
    rctx.strokeStyle = '#f59e0b';
    rctx.lineWidth = 1.2;
    rctx.stroke();

    rctx.fillStyle = '#2dd4bf';
    rctx.font = 'bold 9px serif';
    rctx.textAlign = 'center';
    rctx.textBaseline = 'middle';
    rctx.fillText('ᛏ', -6, 0);

    // 2. Discharged Launcher sprite (logical 56x56, origin at (28, 28))
    const spentCanvas = document.createElement('canvas');
    spentCanvas.width = Math.ceil(56 * dpr);
    spentCanvas.height = Math.ceil(56 * dpr);
    const sctx = spentCanvas.getContext('2d')!;
    sctx.scale(dpr, dpr);
    sctx.translate(28, 28);

    sctx.fillStyle = isLight ? '#f1f5f9' : '#0f172a';
    sctx.beginPath();
    sctx.roundRect(-22, -9, 28, 18, 3);
    sctx.fill();
    sctx.strokeStyle = isLight ? '#cbd5e1' : '#334155';
    sctx.lineWidth = 1.4;
    sctx.stroke();

    sctx.fillStyle = isLight ? '#cbd5e1' : '#020608';
    sctx.beginPath();
    sctx.ellipse(6, 0, 4, 7, 0, 0, Math.PI * 2);
    sctx.fill();
    sctx.strokeStyle = isLight ? '#94a3b8' : '#475569';
    sctx.lineWidth = 1.5;
    sctx.stroke();

    sctx.fillStyle = isLight ? '#f1f5f9' : '#0f172a';
    sctx.beginPath();
    sctx.arc(-14, -14, 4.5, 0, Math.PI * 2);
    sctx.fill();
    sctx.strokeStyle = isLight ? '#cbd5e1' : '#475569';
    sctx.lineWidth = 1;
    sctx.stroke();
    sctx.strokeStyle = '#ef4444';
    sctx.lineWidth = 1;
    sctx.beginPath();
    sctx.moveTo(-14, -14);
    sctx.lineTo(-17, -14);
    sctx.stroke();

    sctx.fillStyle = isLight ? '#94a3b8' : '#64748b';
    sctx.font = 'bold 8px sans-serif';
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.fillText('✕', -8, 0);

    this.cachedRamReadyCanvas = readyCanvas;
    this.cachedRamSpentCanvas = spentCanvas;
    this.cachedRamKey = key;
  }

  private drawWaterwayTowerDwarf(
    ctx: CanvasRenderingContext2D,
    bastionCenterX: number,
    balconyFloorY: number,
    embW: number,
    time: number
  ) {
    const TAU = Math.PI * 2;
    const parapetTop = balconyFloorY - 14;
    const baseX = bastionCenterX;
    const baseY = parapetTop;

    // Inspect live battlefield state so the Engineer reacts to real combat events
    let closestX = Infinity;
    let closestCenterY = balconyFloorY;
    for (let i = 0; i < this.attackers.length; i++) {
      const a = this.attackers[i];
      if (!a.markedForDeletion && a.health > 0 && a.x < closestX) {
        closestX = a.x;
        closestCenterY = a.y + a.height * 0.5;
      }
    }
    const hasEnemies = closestX < Infinity;
    const isDanger = hasEnemies && closestX < this.grid.startX + this.grid.cellWidth * 2.4;

    type DwarfAction = 'victory' | 'defeat' | 'command' | 'horn' | 'danger_crank' | 'crank' | 'spyglass' | 'hammer_tune';
    let action: DwarfAction;
    const cycle = time % 12.0;

    if (this.gameState === 'victory') {
      action = 'victory';
    } else if (this.gameState === 'defeat') {
      action = 'defeat';
    } else if (this.odinCommandTimer > 0) {
      action = 'command';
    } else if (this.waveBannerTimer > 0) {
      action = 'horn';
    } else if (isDanger) {
      action = 'danger_crank';
    } else if (cycle < 5.2) {
      action = 'crank';
    } else if (cycle < 8.8) {
      action = 'spyglass';
    } else {
      action = 'hammer_tune';
    }

    // Compute torso posture, head tilt, valve spin, and gaze target
    let leanX = 0;
    let bobY = Math.sin(time * 2.6) * 0.9;
    let headTilt = 0;
    let gazeX = 1.2;
    let gazeY = 0;
    let wheelAngle = (time * 1.1) % TAU;
    let browFierce = false;

    if (action === 'crank') {
      wheelAngle = (time * 2.2) % TAU;
      leanX = Math.sin(wheelAngle) * 2.4 - 1.5;
      bobY = Math.cos(wheelAngle * 2) * 1.2;
      headTilt = Math.sin(wheelAngle) * 0.05;
      gazeX = 1.0 + Math.sin(time * 1.1) * 0.6;
    } else if (action === 'danger_crank') {
      wheelAngle = (time * 5.8) % TAU;
      leanX = 2.5 + Math.sin(wheelAngle) * 2.2;
      bobY = 1.2 + Math.cos(wheelAngle * 2) * 1.4;
      headTilt = 0.06;
      gazeX = 1.8;
      gazeY = Math.max(-1.2, Math.min(1.5, (closestCenterY - baseY) * 0.008));
      browFierce = true;
    } else if (action === 'spyglass') {
      wheelAngle = (5.2 * 2.2 + (cycle - 5.2) * 0.35) % TAU;
      leanX = 2.8;
      bobY = Math.sin(time * 2.0) * 0.6;
      const aimAngle = hasEnemies
        ? Math.max(-0.28, Math.min(0.34, Math.atan2(closestCenterY - (baseY - 15), Math.max(120, closestX - baseX))))
        : Math.sin((cycle - 5.2) * 1.75) * 0.22;
      headTilt = aimAngle * 0.45;
      gazeX = 1.8;
      gazeY = aimAngle * 3.0;
    } else if (action === 'hammer_tune') {
      wheelAngle = (5.2 * 2.2 + 3.6 * 0.35) % TAU;
      leanX = 4.2;
      bobY = Math.sin(time * 3.0) * 0.8;
      headTilt = 0.10;
      gazeX = 1.6;
      gazeY = 0.8;
    } else if (action === 'horn') {
      leanX = 1.5;
      bobY = -1.2 + Math.sin(time * 5.0) * 0.7;
      headTilt = -0.18;
      gazeX = 1.6;
      gazeY = -0.8;
    } else if (action === 'command') {
      wheelAngle = (time * 6.5) % TAU;
      leanX = 2.2;
      bobY = -2.2;
      headTilt = -0.06;
      gazeX = 1.8;
      browFierce = true;
    } else if (action === 'victory') {
      leanX = Math.sin(time * 3.2) * 2.0;
      bobY = -Math.abs(Math.sin(time * 6.4)) * 4.8;
      headTilt = Math.sin(time * 6.4) * 0.08;
      gazeX = 0.8;
    } else if (action === 'defeat') {
      leanX = 0;
      bobY = 3.5;
      headTilt = 0.24;
      gazeX = 0;
      gazeY = 1.5;
    }

    const bodyX = baseX + leanX;
    const bodyY = baseY + bobY;
    const valveX = baseX - 4;
    const valveY = parapetTop + 1.5;
    const valveR = 9.2;
    const couplingX = baseX + 18;
    const couplingY = parapetTop - 2.5;

    // ── PART 1: UPPER TORSO, BEARD, FACE & WINGED HELM (Clipped cleanly behind the parapet rail) ──
    ctx.save();
    ctx.beginPath();
    ctx.rect(baseX - embW * 0.5 - 16, 0, embW + 32, parapetTop - 1.5);
    ctx.clip();

    ctx.save();
    ctx.translate(bodyX, bodyY);

    // Armored Chainmail Hauberk & Bronze Shoulder Pauldrons
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(-15, -17, 30, 24, 5);
    ctx.fill();

    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(-13.5, -11, 5.5, 0, TAU);
    ctx.arc(13.5, -11, 5.5, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Burnished Dwarven Bronze Breastplate & Runic Baldric
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.roundRect(-10, -15, 20, 20, 3);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Swaying Braided Red-Gold Beard (with twin side-plaits & gold clasps)
    const beardSway = Math.sin(time * 2.8) * 1.1 - leanX * 0.25 + (action === 'command' ? 1.8 : 0);
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.moveTo(-10.5, -13);
    ctx.quadraticCurveTo(-13 + beardSway * 0.5, 4, beardSway, 11);
    ctx.quadraticCurveTo(13 + beardSway * 0.5, 4, 10.5, -13);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.moveTo(-6, -11);
    ctx.quadraticCurveTo(-5 + beardSway * 0.6, 2, beardSway, 9);
    ctx.quadraticCurveTo(5 + beardSway * 0.6, 2, 6, -11);
    ctx.closePath();
    ctx.fill();

    // Golden beard braid rings
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-3.8 + beardSway * 0.5, 0.5, 7.6, 2.2);
    ctx.fillRect(-2.6 + beardSway * 0.8, 5.2, 5.2, 2.0);

    // Head & Winged Dwarven Master-Artisan Helm
    ctx.save();
    ctx.translate(0, -16);
    ctx.rotate(headTilt);

    // Face & Puffed Cheeks (when blowing the war-horn)
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, TAU);
    if (action === 'horn') {
      ctx.arc(5.5, 2.2, 4.2, 0, TAU);
    }
    ctx.fill();

    // Expressive Eyes & Blinking Eyelids
    const isBlinking = action === 'defeat' || (time % 4.1) > 3.95;
    if (isBlinking) {
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-4.8, -1.2);
      ctx.lineTo(-1.8, -1.2);
      ctx.moveTo(1.8, -1.2);
      ctx.lineTo(4.8, -1.2);
      ctx.stroke();
    } else if (action === 'command') {
      // Charged Aquamarine Runic Gaze during Emergency Torrent Command
      ctx.fillStyle = '#5eead4';
      ctx.beginPath();
      ctx.arc(-3.0 + gazeX * 0.5, -1.5, 1.7, 0, TAU);
      ctx.arc(3.2 + gazeX * 0.5, -1.5, 1.7, 0, TAU);
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-3.2, -1.5, 1.8, 0, TAU);
      ctx.arc(3.2, -1.5, 1.8, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-3.2 + gazeX * 0.55, -1.5 + gazeY * 0.4, 1.05, 0, TAU);
      ctx.arc(3.2 + gazeX * 0.55, -1.5 + gazeY * 0.4, 1.05, 0, TAU);
      ctx.fill();
    }

    // Expressive Red-Gold Eyebrows
    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (browFierce) {
      ctx.moveTo(-5.5, -4.2);
      ctx.lineTo(-1.5, -2.8);
      ctx.moveTo(5.5, -4.2);
      ctx.lineTo(1.5, -2.8);
    } else {
      ctx.moveTo(-5.2, -3.6);
      ctx.lineTo(-1.6, -3.8);
      ctx.moveTo(1.6, -3.8);
      ctx.lineTo(5.2, -3.6);
    }
    ctx.stroke();

    // Dwarven Nose
    ctx.fillStyle = '#fdba74';
    ctx.beginPath();
    ctx.arc(0.8, 1.2, 3.2, 0, TAU);
    ctx.fill();

    // Steel-and-Bronze Master Artisan Helm with Nasal Crest & Side-Wings
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, -3, 9.6, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = '#d97706';
    ctx.fillRect(-10.2, -4.2, 20.4, 3);
    ctx.fillRect(-1.5, -9.5, 3, 8.5);
    ctx.beginPath();
    ctx.moveTo(-9, -3.5);
    ctx.lineTo(-15, -9.5);
    ctx.lineTo(-12.5, -5.5);
    ctx.lineTo(-15.5, -6.5);
    ctx.lineTo(-8.5, -2);
    ctx.moveTo(9, -3.5);
    ctx.lineTo(15, -9.5);
    ctx.lineTo(12.5, -5.5);
    ctx.lineTo(15.5, -6.5);
    ctx.lineTo(8.5, -2);
    ctx.fill();

    // Aquamarine Helm Brow Gem
    ctx.fillStyle = action === 'command' ? '#99f6e4' : '#2dd4bf';
    ctx.beginPath();
    ctx.arc(0, -3, 1.8, 0, TAU);
    ctx.fill();

    ctx.restore(); // Exit head
    ctx.restore(); // Exit torso
    ctx.restore(); // Exit parapet clip

    // ── PART 2: PARAPET VALVE MECHANISM, ARMS, GAUNTLETS & INTERACTIVE PROPS (Over Parapet Rail) ──
    ctx.save();

    // (A) Parapet-Mounted Bronze Pressure Coupling & Steam Relief Whistle (Right side of balcony)
    ctx.fillStyle = '#78350f';
    ctx.fillRect(couplingX - 4, couplingY, 8, 5);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(couplingX - 5, couplingY - 1.5, 10, 2.2);

    // Pressurized steam plume venting during Emergency Command or Danger Crank
    if (action === 'command' || action === 'danger_crank') {
      const puffCount = action === 'command' ? 5 : 3;
      for (let pi = 0; pi < puffCount; pi++) {
        const pPhase = ((time * (action === 'command' ? 3.4 : 2.4) + pi * 0.22) % 1);
        const px = couplingX + Math.sin(pPhase * 5 + pi) * 4 + pPhase * 5;
        const py = couplingY - 3 - pPhase * (action === 'command' ? 28 : 16);
        const pr = 2.5 + pPhase * (action === 'command' ? 6.5 : 4.2);
        ctx.fillStyle = `rgba(204, 251, 241, ${((1 - pPhase) * (action === 'command' ? 0.72 : 0.45)).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, TAU);
        ctx.fill();
      }
    }

    // (B) Parapet-Mounted Brass Hydraulic Sluice Control Wheel
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(valveX - 2.5, parapetTop - 3, 5, 8);
    ctx.save();
    ctx.translate(valveX, valveY);
    ctx.rotate(wheelAngle);
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.6;
    for (let vs = 0; vs < 6; vs++) {
      const va = (vs * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(va) * (valveR + 2), Math.sin(va) * (valveR + 2));
      ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(Math.cos(va) * (valveR + 2.2), Math.sin(va) * (valveR + 2.2), 1.4, 0, TAU);
      ctx.fill();
    }
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, valveR, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#2dd4bf';
    ctx.beginPath();
    ctx.arc(0, 0, 2.4, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Helper to draw an articulated chainmail sleeve + bronze gauntlet from shoulder to hand
    const lShoulderX = bodyX - 12.5;
    const lShoulderY = bodyY - 10;
    const rShoulderX = bodyX + 12.5;
    const rShoulderY = bodyY - 10;

    const drawArm = (sx: number, sy: number, hx: number, hy: number, elbowOutX: number) => {
      const mx = (sx + hx) * 0.5 + elbowOutX;
      const my = (sy + hy) * 0.5 + 2.5;
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 5.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(mx, my, hx, hy);
      ctx.stroke();

      // Bronze gauntlet cuff & fist
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.arc(hx, hy, 3.6, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1;
      ctx.stroke();
    };

    // (C) Action-Specific Limb Kinematics & Dwarven Tools
    if (action === 'crank' || action === 'danger_crank') {
      // Both gauntlets orbit opposite handles of the spinning hydraulic valve wheel!
      const lx = valveX + Math.cos(wheelAngle + Math.PI) * valveR;
      const ly = valveY + Math.sin(wheelAngle + Math.PI) * valveR * 0.78;
      const rx = valveX + Math.cos(wheelAngle) * valveR;
      const ry = valveY + Math.sin(wheelAngle) * valveR * 0.78;
      drawArm(lShoulderX, lShoulderY, lx, ly, -3.5);
      drawArm(rShoulderX, rShoulderY, rx, ry, 3.5);

      if (action === 'danger_crank') {
        // Urgent pulsing pressure-alert badge beside helm
        const alertAlpha = 0.65 + Math.sin(time * 12) * 0.35;
        ctx.fillStyle = `rgba(251, 191, 36, ${alertAlpha.toFixed(2)})`;
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', bodyX + 17, bodyY - 22);
      }
    } else if (action === 'spyglass') {
      // Left gauntlet steadies the valve wheel; right gauntlet holds an extendable Brass Spyglass to his eye!
      drawArm(lShoulderX, lShoulderY, valveX - 5, parapetTop - 1, -3);

      const aimAngle = hasEnemies
        ? Math.max(-0.28, Math.min(0.34, Math.atan2(closestCenterY - (bodyY - 17), Math.max(120, closestX - bodyX))))
        : Math.sin((cycle - 5.2) * 1.75) * 0.22;
      const eyeX = bodyX + 3.5;
      const eyeY = bodyY - 17;
      const handX = eyeX + Math.cos(aimAngle) * 11;
      const handY = eyeY + Math.sin(aimAngle) * 11 + 1.5;
      drawArm(rShoulderX, rShoulderY, handX, handY, 5);

      // 3-Stage Stepped Burnished Brass Dwarven Spyglass
      ctx.save();
      ctx.translate(eyeX, eyeY);
      ctx.rotate(aimAngle);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(0, -1.8, 9, 3.6);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(8, -2.4, 9, 4.8);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(16, -3.1, 8, 6.2);
      // Glowing Aquamarine Crystal Objective Lens & Specular Glint
      ctx.fillStyle = '#5eead4';
      ctx.beginPath();
      ctx.ellipse(24.2, 0, 1.6, 2.8, 0, 0, TAU);
      ctx.fill();
      const glint = 0.5 + Math.sin(time * 6.0) * 0.5;
      ctx.fillStyle = `rgba(255, 255, 255, ${glint.toFixed(2)})`;
      ctx.fillRect(24, -3.8, 1.6, 7.6);
      ctx.restore();
    } else if (action === 'hammer_tune') {
      // Left hand steadies the valve rim; right arm swings his Dwarven Artisan Hammer onto the bronze coupling!
      drawArm(lShoulderX, lShoulderY, valveX + 2, parapetTop - 1, -3);

      const subT = ((cycle - 8.8) * 2.4) % 1;
      // Smooth wind-up (0..0.30), crisp snap down (0.30..0.42), rebound & hold (0.42..1.0)
      let hammerSwing: number;
      if (subT < 0.30) {
        hammerSwing = -0.85 * (subT / 0.30);
      } else if (subT < 0.42) {
        const k = (subT - 0.30) / 0.12;
        hammerSwing = -0.85 + 1.30 * (k * k);
      } else {
        const r = (subT - 0.42) / 0.58;
        hammerSwing = 0.45 * (1 - r);
      }

      const handX = bodyX + 10 + Math.sin(hammerSwing) * 4;
      const handY = parapetTop - 7 + Math.sin(hammerSwing) * 5;
      drawArm(rShoulderX, rShoulderY, handX, handY, 5);

      ctx.save();
      ctx.translate(handX, handY);
      ctx.rotate(hammerSwing - 0.35);
      // Oak handle
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-1.5, -13, 3, 15);
      // Forged bronze & steel artisan hammerhead
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.roundRect(-6, -16, 12, 5.5, 1.2);
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.restore();

      // Golden-orange metal sparks flying off the bronze coupling at hammer impact!
      if (subT >= 0.39 && subT <= 0.66) {
        const sp = (subT - 0.39) / 0.27;
        for (let si = 0; si < 4; si++) {
          const sAng = -Math.PI * 0.85 + si * 0.48;
          const sx = couplingX + Math.cos(sAng) * (3 + sp * 13);
          const sy = couplingY - 1 + Math.sin(sAng) * (3 + sp * 11) + sp * sp * 6;
          ctx.fillStyle = `rgba(254, 240, 138, ${(1 - sp).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 1.5 * (1 - sp * 0.5), 0, TAU);
          ctx.fill();
        }
      }
    } else if (action === 'horn') {
      // Blowing a Curved Brass-and-Ivory Dwarven War-Horn when a wave approaches!
      drawArm(lShoulderX, lShoulderY, valveX - 4, parapetTop - 1, -3);

      const mouthX = bodyX + 5;
      const mouthY = bodyY - 13;
      const hornHandX = mouthX + 9;
      const hornHandY = mouthY - 3;
      drawArm(rShoulderX, rShoulderY, hornHandX, hornHandY, 5);

      ctx.save();
      ctx.translate(mouthX, mouthY);
      ctx.rotate(-0.22);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(10, 2, 18, -7);
      ctx.stroke();
      // Flared bronze horn bell
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.moveTo(15, -4.5);
      ctx.lineTo(22, -12.5);
      ctx.lineTo(23.5, -5.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Expanding runic soundwave arcs rippling from the horn bell
      for (let wi = 0; wi < 3; wi++) {
        const wProg = ((time * 2.2 + wi * 0.33) % 1);
        const wr = 5 + wProg * 15;
        ctx.strokeStyle = `rgba(94, 234, 212, ${((1 - wProg) * 0.85).toFixed(2)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(21, -9, wr, -0.75, 0.35);
        ctx.stroke();
      }
      ctx.restore();
    } else if (action === 'command') {
      // Heroic Emergency Torrent Command: raises glowing Aquamarine-Runic Forge Hammer high overhead!
      drawArm(lShoulderX, lShoulderY, valveX, valveY - 2, -4);

      const raisePulse = Math.sin(time * 9.0) * 1.5;
      const rHandX = bodyX + 15;
      const rHandY = bodyY - 27 + raisePulse;
      drawArm(rShoulderX, rShoulderY, rHandX, rHandY, 5);

      ctx.save();
      ctx.translate(rHandX, rHandY);
      ctx.rotate(0.18);
      // Handle
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-1.8, -14, 3.6, 17);
      // Glowing Runic Hammerhead
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.roundRect(-7.5, -19, 15, 7.5, 1.5);
      ctx.fill();
      ctx.strokeStyle = '#5eead4';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // Radiant teal command aura around raised hammer (zero shadowBlur)
      const hGlow = ctx.createRadialGradient(0, -15, 1, 0, -15, 16);
      hGlow.addColorStop(0, 'rgba(153, 246, 228, 0.65)');
      hGlow.addColorStop(0.55, 'rgba(20, 184, 166, 0.24)');
      hGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = hGlow;
      ctx.beginPath();
      ctx.arc(0, -15, 16, 0, TAU);
      ctx.fill();
      ctx.restore();
    } else if (action === 'victory') {
      // Victory Cheer: raises Foaming Mead Tankard in left hand & Artisan Hammer in right hand!
      const cheerLift = Math.sin(time * 6.4) * 3.0;
      const lHandX = bodyX - 15;
      const lHandY = bodyY - 23 - cheerLift;
      const rHandX = bodyX + 15;
      const rHandY = bodyY - 25 + cheerLift;
      drawArm(lShoulderX, lShoulderY, lHandX, lHandY, -4);
      drawArm(rShoulderX, rShoulderY, rHandX, rHandY, 4);

      // Foaming Oak & Brass Mead Tankard
      ctx.save();
      ctx.translate(lHandX, lHandY - 5);
      ctx.rotate(-0.15);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-4, -5, 8, 9);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-4.3, -3.5, 8.6, 1.5);
      ctx.fillRect(-4.3, 1.5, 8.6, 1.5);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-2, -5.5, 2.2, 0, TAU);
      ctx.arc(1.5, -6, 2.5, 0, TAU);
      ctx.fill();
      ctx.restore();

      // Raised Artisan Hammer
      ctx.save();
      ctx.translate(rHandX, rHandY);
      ctx.rotate(0.2);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-1.5, -13, 3, 15);
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.roundRect(-6.5, -17, 13, 6, 1.2);
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    } else {
      // Defeat: both gauntlets resting heavily on the parapet coping rail
      drawArm(lShoulderX, lShoulderY, bodyX - 8, parapetTop - 1, -3);
      drawArm(rShoulderX, rShoulderY, bodyX + 8, parapetTop - 1, 3);
    }

    ctx.restore();
  }

  private getMoteSprite(
    fillColor: string,
    shadowColor: string,
    blur: number,
    isEllipse: boolean = false
  ): HTMLCanvasElement {
    const key = `${fillColor}|${shadowColor}|${blur}|${isEllipse ? 1 : 0}`;
    const existing = this.cachedMoteSprites.get(key);
    if (existing) return existing;

    const logicalSize = Game.MOTE_SPRITE_LOGICAL;
    const half = logicalSize * 0.5;
    const c = document.createElement('canvas');
    c.width = logicalSize;
    c.height = logicalSize;
    const sctx = c.getContext('2d')!;
    sctx.fillStyle = fillColor;
    sctx.shadowColor = shadowColor;
    sctx.shadowBlur = Math.min(blur, 6);
    sctx.beginPath();
    if (isEllipse) {
      sctx.ellipse(half, half, 5.8, 2.9, 0, 0, Math.PI * 2);
    } else {
      sctx.arc(half, half, 4, 0, Math.PI * 2);
    }
    sctx.fill();
    this.cachedMoteSprites.set(key, c);
    return c;
  }

  private buildAlthjofWheelSprite(dpr: number, wheelR: number, isLight: boolean): HTMLCanvasElement {
    const half = Math.ceil(wheelR + 28);
    const size = half * 2;
    const c = document.createElement('canvas');
    c.width = Math.ceil(size * dpr);
    c.height = Math.ceil(size * dpr);
    const ctx = c.getContext('2d')!;
    ctx.scale(dpr, dpr);
    ctx.translate(half, half);

    // 1. Angled Overshot Copper-and-Oak Water Buckets around Outer Shroud (16 buckets)
    const numBuckets = 16;
    for (let bIdx = 0; bIdx < numBuckets; bIdx++) {
      const bAng = (bIdx * Math.PI * 2) / numBuckets;
      ctx.save();
      ctx.rotate(bAng);

      // Curved oak & copper bucket scoop extending past outer shroud
      ctx.fillStyle = isLight ? '#78350f' : '#451a03';
      ctx.beginPath();
      ctx.moveTo(wheelR - 14, -4);
      ctx.lineTo(wheelR + 13, -7);
      ctx.quadraticCurveTo(wheelR + 17, 2, wheelR + 9, 9);
      ctx.lineTo(wheelR - 14, 5);
      ctx.closePath();
      ctx.fill();

      // Burnished bronze bucket lip & water-sheen trim
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(wheelR - 10, -5);
      ctx.lineTo(wheelR + 13, -7);
      ctx.quadraticCurveTo(wheelR + 16, 1, wheelR + 9, 8.5);
      ctx.stroke();

      // Residual turquoise water film inside bucket cup
      ctx.fillStyle = 'rgba(45, 212, 191, 0.55)';
      ctx.beginPath();
      ctx.arc(wheelR + 4, 1.5, 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // 2. Heavy Radial Oak Timber Spokes & Iron Tension Cross-Braces
    for (let sIdx = 0; sIdx < numBuckets; sIdx++) {
      const sAng = (sIdx * Math.PI * 2) / numBuckets;
      const isPrimary = sIdx % 2 === 0;
      ctx.save();
      ctx.rotate(sAng);

      if (isPrimary) {
        // Diagonal wrought-iron brace rods to adjacent rim joints
        ctx.strokeStyle = isLight ? '#475569' : '#1e293b';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(wheelR * 0.28, 0);
        ctx.lineTo(Math.cos(Math.PI / 8) * (wheelR - 14), Math.sin(Math.PI / 8) * (wheelR - 14));
        ctx.moveTo(wheelR * 0.28, 0);
        ctx.lineTo(Math.cos(-Math.PI / 8) * (wheelR - 14), Math.sin(-Math.PI / 8) * (wheelR - 14));
        ctx.stroke();

        // Heavy seasoned oak main spoke beam
        const spokeGrad = ctx.createLinearGradient(0, -5, 0, 5);
        spokeGrad.addColorStop(0, '#92400e');
        spokeGrad.addColorStop(0.5, '#b45309');
        spokeGrad.addColorStop(1, '#451a03');
        ctx.fillStyle = spokeGrad;
        ctx.fillRect(0, -5, wheelR - 10, 10);

        // Bronze clamp bands on main spoke
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(wheelR * 0.36, -6, 4, 12);
        ctx.fillRect(wheelR * 0.72, -6, 4, 12);
      } else {
        // Secondary bronze-shod rib spoke
        ctx.fillStyle = isLight ? '#64748b' : '#16262e';
        ctx.fillRect(wheelR * 0.24, -2.5, wheelR - wheelR * 0.24 - 10, 5);
      }
      ctx.restore();
    }

    // 3. Concentric Toothed Forged-Brass Ring Gear (wheelR * 0.56)
    const gearRingR = wheelR * 0.56;
    const ringTeeth = 24;
    ctx.fillStyle = '#d97706';
    for (let gt = 0; gt < ringTeeth; gt++) {
      const ga = (gt * Math.PI * 2) / ringTeeth;
      ctx.save();
      ctx.rotate(ga);
      ctx.fillRect(gearRingR - 2, -2.5, 6.5, 5);
      ctx.restore();
    }
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, gearRingR - 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, gearRingR - 3, 0, Math.PI * 2);
    ctx.stroke();

    // 4. Outer Forged Bronze & Dark-Oak Shroud Rim + Runic Ward Band
    ctx.strokeStyle = isLight ? '#334155' : '#09151b';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(0, 0, wheelR - 6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, wheelR + 1, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, wheelR + 2, 0, Math.PI * 2);
    ctx.stroke();

    // Glowing Aquamarine Runic Stabilization Ring
    ctx.strokeStyle = '#14b8a6';
    ctx.lineWidth = 2.6;
    ctx.shadowColor = '#2dd4bf';
    ctx.shadowBlur = 7;
    ctx.beginPath();
    ctx.arc(0, 0, wheelR - 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // 16 Carved Runes along the Shroud ("ALTHJOFS · WHEEL ·")
    const wheelRunes = ['ᚨ', 'ᛚ', 'ᛏ', 'ᚺ', 'ᛃ', 'ᛟ', 'ᚠ', 'ᛊ', '·', 'ᚹ', 'ᚺ', 'ᛖ', 'ᛖ', 'ᛚ', 'ᚲ', 'ᚱ'];
    ctx.font = `bold ${Math.max(8, Math.round(wheelR * 0.085))}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#99f6e4';
    ctx.shadowColor = '#14b8a6';
    ctx.shadowBlur = 5;
    for (let ri = 0; ri < 16; ri++) {
      const rAng = (ri * Math.PI * 2) / 16 + Math.PI / 16;
      ctx.save();
      ctx.rotate(rAng);
      ctx.translate(wheelR - 6, 0);
      ctx.rotate(Math.PI / 2);
      ctx.fillText(wheelRunes[ri], 0, 0);
      ctx.restore();
    }
    ctx.shadowBlur = 0;

    // Bronze Rivets along Shroud Plates
    ctx.fillStyle = '#fde047';
    for (let rv = 0; rv < 16; rv++) {
      const ra = (rv * Math.PI * 2) / 16;
      ctx.beginPath();
      ctx.arc(Math.cos(ra) * (wheelR - 6), Math.sin(ra) * (wheelR - 6), 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Monumental Central Gilded Bronze & Aquamarine Axle Hub
    const hubR = Math.max(24, wheelR * 0.24);
    const hubGrad = ctx.createRadialGradient(-4, -4, 3, 0, 0, hubR);
    hubGrad.addColorStop(0, '#fbbf24');
    hubGrad.addColorStop(0.55, '#b45309');
    hubGrad.addColorStop(1, '#451a03');
    ctx.fillStyle = hubGrad;
    ctx.beginPath();
    ctx.arc(0, 0, hubR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Inner Recessed Basalt & Teal Ward Core
    ctx.fillStyle = '#042f2e';
    ctx.beginPath();
    ctx.arc(0, 0, hubR * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2dd4bf';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#99f6e4';
    ctx.shadowColor = '#14b8a6';
    ctx.shadowBlur = 8;
    ctx.font = `bold ${Math.max(12, Math.round(hubR * 0.55))}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ᛟ', 0, 1);
    ctx.shadowBlur = 0;

    this.cachedWaterwheelRadius = half;
    return c;
  }

  private buildMillPinionSprite(dpr: number, pinionR: number, isLight: boolean): HTMLCanvasElement {
    const half = Math.ceil(pinionR + 14);
    const size = half * 2;
    const c = document.createElement('canvas');
    c.width = Math.ceil(size * dpr);
    c.height = Math.ceil(size * dpr);
    const ctx = c.getContext('2d')!;
    ctx.scale(dpr, dpr);
    ctx.translate(half, half);

    const numTeeth = 14;
    ctx.fillStyle = '#d97706';
    for (let tIdx = 0; tIdx < numTeeth; tIdx++) {
      const ta = (tIdx * Math.PI * 2) / numTeeth;
      ctx.save();
      ctx.rotate(ta);
      ctx.beginPath();
      ctx.moveTo(pinionR - 3, -4.2);
      ctx.lineTo(pinionR + 7, -2.6);
      ctx.lineTo(pinionR + 7, 2.6);
      ctx.lineTo(pinionR - 3, 4.2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.restore();
    }

    // Spoked brass web
    for (let sp = 0; sp < 6; sp++) {
      ctx.save();
      ctx.rotate((sp * Math.PI) / 3);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(0, -3.5, pinionR - 4, 7);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(4, -1.2, pinionR - 10, 2.4);
      ctx.restore();
    }

    // Outer brass rim
    ctx.strokeStyle = isLight ? '#92400e' : '#78350f';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, pinionR - 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, pinionR - 2, 0, Math.PI * 2);
    ctx.stroke();

    // Central bearing cap
    ctx.fillStyle = '#0f2930';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(9, pinionR * 0.30), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2dd4bf';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = '#5eead4';
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();

    this.cachedPinionRadius = half;
    return c;
  }

  private buildWaterwheelSprite(dpr: number, wheelR: number, isLight: boolean): HTMLCanvasElement {
    const half = Math.ceil(wheelR + 24);
    const size = half * 2;
    const c = document.createElement('canvas');
    c.width = Math.ceil(size * dpr);
    c.height = Math.ceil(size * dpr);
    const ctx = c.getContext('2d')!;
    ctx.scale(dpr, dpr);
    ctx.translate(half, half);

    // Outer Aged Canal Bronze Rim
    ctx.strokeStyle = isLight ? '#475569' : '#0a1a20';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(0, 0, wheelR, 0, Math.PI * 2);
    ctx.stroke();

    // Polished Bronze & Teal Tread band with runes
    ctx.strokeStyle = '#14b8a6';
    ctx.lineWidth = 3.5;
    ctx.shadowColor = '#2dd4bf';
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Inner basalt timber rim
    ctx.strokeStyle = isLight ? '#0f766e' : '#042f2e';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, 0, wheelR - 12, 0, Math.PI * 2);
    ctx.stroke();

    // Runic inscriptions along the bronze rim
    const rimRunes = ['ᚨ', 'ᛚ', 'ᛏ', 'ᛗ', 'ᚲ', 'ᚱ', 'ᚦ', 'ᛟ'];
    ctx.font = 'bold 9.5px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#5eead4';
    ctx.shadowColor = '#14b8a6';
    ctx.shadowBlur = 6;
    for (let ri = 0; ri < 8; ri++) {
      const rAng = (ri * Math.PI * 2) / 8;
      ctx.fillText(rimRunes[ri], Math.cos(rAng) * (wheelR - 6), Math.sin(rAng) * (wheelR - 6));
    }
    ctx.shadowBlur = 0;

    // 16 Bucket Paddles & Radial Spoke Beams
    const numPaddles = 16;
    for (let pIdx = 0; pIdx < numPaddles; pIdx++) {
      const pAng = (pIdx * Math.PI * 2) / numPaddles;
      ctx.save();
      ctx.rotate(pAng);

      ctx.fillStyle = isLight
        ? (pIdx % 2 === 0 ? '#64748b' : '#475569')
        : (pIdx % 2 === 0 ? '#111c22' : '#0b1317');
      ctx.fillRect(-4, 0, 8, wheelR - 10);

      ctx.fillStyle = '#0d9488';
      ctx.fillRect(-6, wheelR * 0.55 - 3, 12, 6);

      ctx.fillStyle = '#0f766e';
      ctx.beginPath();
      ctx.roundRect(wheelR - 14, -6, 26, 12, 3);
      ctx.fill();
      ctx.strokeStyle = '#5eead4';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.restore();
    }

    // Central Bronze Axle Hub
    ctx.fillStyle = isLight ? '#475569' : '#081014';
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#14b8a6';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Center Gear Teeth
    ctx.fillStyle = '#0d9488';
    for (let g = 0; g < 10; g++) {
      const ga = (g * Math.PI * 2) / 10;
      ctx.fillRect(Math.cos(ga) * 28 - 4, Math.sin(ga) * 28 - 4, 8, 8);
    }

    // Center Core Cap
    ctx.fillStyle = isLight ? '#0f766e' : '#042f2e';
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5eead4';
    ctx.shadowColor = '#14b8a6';
    ctx.shadowBlur = 8;
    ctx.font = 'bold 12px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ᛱ', 0, 1);
    ctx.shadowBlur = 0;

    this.cachedWaterwheelRadius = half;
    return c;
  }

  private ensureWaterwayAtmosCache(dpr: number, w: number, h: number, gridX: number, isLight: boolean) {
    const isAlthjof = this.city === 'althjofs-wheel';
    const key = `ww2|${dpr}|${w}|${h}|${gridX}|${this.city || ''}|${isLight ? 1 : 0}`;
    if (
      this.cachedAtmosKey === key &&
      this.cachedAtmosBackCanvas &&
      this.cachedAtmosFrontCanvas &&
      this.cachedWaterwheelCanvas &&
      (!isAlthjof || this.cachedPinionCanvas)
    ) {
      return;
    }
    this.cachedAtmosKey = key;

    if (isAlthjof) {
      // ══════════════════════════════════════════════════════════════════════════
      // ALTHJOF'S WHEEL: FULL-BASIN SUBTERRANEAN WATERMILL, FOUNDRY ARCHES & 5-LANE LOCKS
      // ══════════════════════════════════════════════════════════════════════════
      const { spanW, wheelR, wheelX, wheelY, pinionR, pinionX, pinionY } = this.getAlthjofMillLayout(w, h, gridX);

      // 1. Back Canvas: Full-Height Subterranean Canal Basin, Nidavellir Foundry Vaults, Yggdrasil Roots & Mill Cradle
      const back = document.createElement('canvas');
      back.width = Math.ceil(w * dpr);
      back.height = Math.ceil(h * dpr);
      const bctx = back.getContext('2d')!;
      bctx.scale(dpr, dpr);

      // Base subterranean lagoon / basalt cavern wash spanning ALL 5 lanes (0 to h)
      const basinGrad = bctx.createLinearGradient(gridX, 0, w, h);
      if (isLight) {
        basinGrad.addColorStop(0, '#dbeafe');
        basinGrad.addColorStop(0.35, '#ccfbf1');
        basinGrad.addColorStop(0.7, '#99f6e4');
        basinGrad.addColorStop(1, '#bae6fd');
      } else {
        basinGrad.addColorStop(0, '#06151b');
        basinGrad.addColorStop(0.35, '#07222b');
        basinGrad.addColorStop(0.7, '#051a22');
        basinGrad.addColorStop(1, '#030e14');
      }
      bctx.fillStyle = basinGrad;
      bctx.fillRect(gridX, 0, spanW, h);

      // Recessed Subterranean Dwarven Foundry Arcade (3 Grand Arches powering Nidavellir in the cavern rear)
      const archCenters = [gridX + spanW * 0.22, gridX + spanW * 0.56, gridX + spanW * 0.85];
      const archHalfW = Math.min(92, spanW * 0.115);
      const archSpringY = h * 0.24;
      const archBaseY = h * 0.88;
      for (let ai = 0; ai < archCenters.length; ai++) {
        const ax = archCenters[ai];
        // Stone pier surround
        bctx.fillStyle = isLight ? 'rgba(148, 163, 184, 0.34)' : 'rgba(10, 24, 31, 0.72)';
        bctx.beginPath();
        bctx.moveTo(ax - archHalfW - 10, archSpringY);
        bctx.arc(ax, archSpringY, archHalfW + 10, Math.PI, 0);
        bctx.lineTo(ax + archHalfW + 10, archBaseY);
        bctx.lineTo(ax - archHalfW - 10, archBaseY);
        bctx.closePath();
        bctx.fill();

        // Deep cavern foundry recess
        bctx.fillStyle = isLight ? 'rgba(100, 116, 139, 0.20)' : 'rgba(2, 8, 12, 0.78)';
        bctx.beginPath();
        bctx.moveTo(ax - archHalfW, archSpringY);
        bctx.arc(ax, archSpringY, archHalfW, Math.PI, 0);
        bctx.lineTo(ax + archHalfW, archBaseY);
        bctx.lineTo(ax - archHalfW, archBaseY);
        bctx.closePath();
        bctx.fill();

        // Distant warm Nidavellir foundry hearth glow deep inside each cavern arch
        const fGlow = bctx.createRadialGradient(ax, archSpringY + 24, 4, ax, archSpringY + 28, archHalfW * 0.95);
        fGlow.addColorStop(0, isLight ? 'rgba(245, 158, 11, 0.22)' : 'rgba(245, 158, 11, 0.19)');
        fGlow.addColorStop(0.55, isLight ? 'rgba(20, 184, 166, 0.14)' : 'rgba(20, 184, 166, 0.12)');
        fGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        bctx.fillStyle = fGlow;
        bctx.fill();

        // Bronze arch ring & keystone
        bctx.strokeStyle = isLight ? 'rgba(180, 83, 9, 0.32)' : 'rgba(217, 119, 6, 0.28)';
        bctx.lineWidth = 2;
        bctx.beginPath();
        bctx.arc(ax, archSpringY, archHalfW, Math.PI, 0);
        bctx.stroke();
      }

      // 5-Lane Subterranean Canal Sluice Raceways (Ensures every single lane 0..4 sits over rich flowing canal water)
      const rows = this.grid.rows;
      const cellH = this.grid.cellHeight;
      for (let r = 0; r < rows; r++) {
        const laneTop = r * cellH;
        const laneCenter = laneTop + cellH * 0.5;
        const chGrad = bctx.createLinearGradient(gridX, laneTop, gridX, laneTop + cellH);
        if (isLight) {
          chGrad.addColorStop(0, 'rgba(13, 148, 136, 0.24)');
          chGrad.addColorStop(0.22, 'rgba(94, 234, 212, 0.36)');
          chGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.28)');
          chGrad.addColorStop(0.78, 'rgba(94, 234, 212, 0.36)');
          chGrad.addColorStop(1, 'rgba(13, 148, 136, 0.24)');
        } else {
          chGrad.addColorStop(0, 'rgba(6, 32, 38, 0.72)');
          chGrad.addColorStop(0.22, 'rgba(15, 78, 88, 0.58)');
          chGrad.addColorStop(0.5, 'rgba(11, 56, 68, 0.48)');
          chGrad.addColorStop(0.78, 'rgba(15, 78, 88, 0.58)');
          chGrad.addColorStop(1, 'rgba(6, 32, 38, 0.72)');
        }
        bctx.fillStyle = chGrad;
        bctx.fillRect(gridX, laneTop, spanW, cellH);

        // Submerged basalt lock-weir ribs beneath alternating columns
        for (let c = 1; c < this.grid.cols; c += 2) {
          const ribX = gridX + c * this.grid.cellWidth;
          bctx.fillStyle = isLight ? 'rgba(15, 118, 110, 0.10)' : 'rgba(4, 18, 24, 0.45)';
          bctx.fillRect(ribX - 5, laneCenter - cellH * 0.38, 10, cellH * 0.76);
        }
      }

      // Glowing open-water sluice seams along the 6 horizontal lane boundaries
      for (let r = 0; r <= rows; r++) {
        const ly = r * cellH;
        const seamG = bctx.createLinearGradient(gridX, ly - 10, gridX, ly + 10);
        seamG.addColorStop(0, 'rgba(20, 184, 166, 0)');
        seamG.addColorStop(0.5, isLight ? 'rgba(20, 184, 166, 0.35)' : 'rgba(45, 212, 191, 0.28)');
        seamG.addColorStop(1, 'rgba(20, 184, 166, 0)');
        bctx.fillStyle = seamG;
        bctx.fillRect(gridX, ly - 10, spanW, 20);
      }

      // Heavy Stepped Basalt & Bronze Wheelhouse A-Frame Cradle Pedestals
      const cradleBotY = Math.min(h - 10, wheelY + wheelR + 26);
      bctx.fillStyle = isLight ? 'rgba(100, 116, 139, 0.48)' : 'rgba(6, 16, 22, 0.88)';
      bctx.beginPath();
      bctx.moveTo(wheelX - 18, wheelY);
      bctx.lineTo(wheelX + 18, wheelY);
      bctx.lineTo(wheelX + wheelR * 0.52, cradleBotY);
      bctx.lineTo(wheelX - wheelR * 0.52, cradleBotY);
      bctx.closePath();
      bctx.fill();
      bctx.strokeStyle = isLight ? 'rgba(180, 83, 9, 0.45)' : 'rgba(217, 119, 6, 0.42)';
      bctx.lineWidth = 2;
      bctx.stroke();

      // Pinion Support Pedestal & Overhead Bronze Line-Shaft into the Left Mill-Bastion
      const pinionPedH = Math.max(40, cradleBotY - pinionY);
      bctx.fillStyle = isLight ? 'rgba(100, 116, 139, 0.44)' : 'rgba(7, 18, 24, 0.84)';
      bctx.fillRect(pinionX - 10, pinionY, 20, pinionPedH);
      bctx.strokeStyle = 'rgba(20, 184, 166, 0.35)';
      bctx.lineWidth = 1.4;
      bctx.strokeRect(pinionX - 10, pinionY, 20, pinionPedH);

      // Horizontal Forged Bronze Power Transmission Shaft (pinionX -> gridX)
      const shaftG = bctx.createLinearGradient(0, pinionY - 5, 0, pinionY + 5);
      shaftG.addColorStop(0, '#78350f');
      shaftG.addColorStop(0.4, '#fbbf24');
      shaftG.addColorStop(0.75, '#b45309');
      shaftG.addColorStop(1, '#451a03');
      bctx.fillStyle = shaftG;
      bctx.fillRect(gridX, pinionY - 4.5, Math.max(0, pinionX - gridX), 9);

      // Overhead Stone & Bronze Bearing Hangers supporting the Power Shaft
      const shaftLen = Math.max(0, pinionX - gridX);
      const hangerCount = Math.max(2, Math.floor(shaftLen / 130));
      for (let hi = 1; hi <= hangerCount; hi++) {
        const hx = gridX + (shaftLen * hi) / (hangerCount + 1);
        bctx.fillStyle = isLight ? '#94a3b8' : '#0b1820';
        bctx.fillRect(hx - 5, 0, 10, pinionY + 8);
        bctx.fillStyle = '#d97706';
        bctx.fillRect(hx - 7, pinionY - 7, 14, 14);
        bctx.strokeStyle = '#fde68a';
        bctx.lineWidth = 1;
        bctx.strokeRect(hx - 7, pinionY - 7, 14, 14);
      }

      // Elevated Oak & Bronze Overshot Aqueduct Mill-Flume (Right Cavern Spring -> Top-Right of Great Wheel)
      const flumeEndX = wheelX + wheelR * 0.14;
      const flumeY = Math.max(18, wheelY - wheelR - 20);
      bctx.fillStyle = isLight ? '#78350f' : '#3b1806';
      bctx.fillRect(flumeEndX, flumeY, w - flumeEndX, 15);
      bctx.fillStyle = '#d97706';
      bctx.fillRect(flumeEndX, flumeY, w - flumeEndX, 3);
      bctx.fillRect(flumeEndX, flumeY + 12, w - flumeEndX, 3);
      // Bronze flume straps
      for (let fx = flumeEndX + 16; fx < w - 20; fx += 44) {
        bctx.fillStyle = '#b45309';
        bctx.fillRect(fx, flumeY - 1, 5, 17);
      }
      // Pressurized turquoise water crest visible along top of flume
      bctx.fillStyle = 'rgba(94, 234, 212, 0.78)';
      bctx.fillRect(flumeEndX - 4, flumeY - 3, w - flumeEndX + 4, 4);

      // Lower Dredged-Gold Sluice Trough at Tailrace Base (Echoing MapMenu Crest!)
      const sluiceX = wheelX - wheelR * 0.85;
      const sluiceW = wheelR * 1.65;
      const sluiceY = Math.min(h - 24, wheelY + wheelR + 4);
      bctx.fillStyle = isLight ? 'rgba(120, 53, 15, 0.65)' : 'rgba(69, 26, 3, 0.78)';
      bctx.beginPath();
      bctx.roundRect(sluiceX, sluiceY, sluiceW, 13, 3);
      bctx.fill();
      bctx.strokeStyle = 'rgba(217, 119, 6, 0.62)';
      bctx.lineWidth = 1.4;
      bctx.stroke();
      for (let sr = 1; sr <= 6; sr++) {
        const srx = sluiceX + (sluiceW * sr) / 7;
        bctx.fillStyle = '#b45309';
        bctx.fillRect(srx - 1.5, sluiceY + 2, 3, 9);
        if (sr % 2 === 1) {
          bctx.fillStyle = '#ffd700';
          bctx.beginPath();
          bctx.arc(srx + 7, sluiceY + 7, 2.4, 0, Math.PI * 2);
          bctx.fill();
        }
      }

      // Upper Cavern Basalt Vault Crown, Gnarled Yggdrasil Roots & Stalactites
      bctx.fillStyle = isLight ? 'rgba(148, 163, 184, 0.65)' : '#050c10';
      bctx.beginPath();
      bctx.moveTo(gridX, 0);
      bctx.lineTo(gridX, h * 0.09);
      bctx.quadraticCurveTo(gridX + spanW * 0.22, h * 0.14, gridX + spanW * 0.42, h * 0.07);
      bctx.quadraticCurveTo(gridX + spanW * 0.62, h * 0.15, gridX + spanW * 0.80, h * 0.08);
      bctx.quadraticCurveTo(gridX + spanW * 0.92, h * 0.13, w, h * 0.07);
      bctx.lineTo(w, 0);
      bctx.closePath();
      bctx.fill();

      // Ancient Gnarled Roots of Yggdrasil weaving across the Subterranean Vault Ceiling
      bctx.lineCap = 'round';
      const rootPaths = [
        { x0: gridX + spanW * 0.06, y0: 4, cx1: gridX + spanW * 0.18, cy1: h * 0.13, x1: gridX + spanW * 0.31, y1: h * 0.05, w: 7 },
        { x0: gridX + spanW * 0.36, y0: 2, cx1: gridX + spanW * 0.50, cy1: h * 0.12, x1: gridX + spanW * 0.66, y1: h * 0.04, w: 6.5 },
        { x0: gridX + spanW * 0.68, y0: 3, cx1: gridX + spanW * 0.80, cy1: h * 0.11, x1: w - 18, y1: h * 0.05, w: 6 },
      ];
      for (const rp of rootPaths) {
        bctx.strokeStyle = isLight ? '#78350f' : '#2c180c';
        bctx.lineWidth = rp.w;
        bctx.beginPath();
        bctx.moveTo(rp.x0, rp.y0);
        bctx.quadraticCurveTo(rp.cx1, rp.cy1, rp.x1, rp.y1);
        bctx.stroke();

        // Warm golden Yggdrasil sap filament along root bark
        bctx.strokeStyle = isLight ? 'rgba(217, 119, 6, 0.55)' : 'rgba(245, 158, 11, 0.38)';
        bctx.lineWidth = 1.4;
        bctx.beginPath();
        bctx.moveTo(rp.x0 + 6, rp.y0 + 1);
        bctx.quadraticCurveTo(rp.cx1, rp.cy1 - 1.5, rp.x1 - 6, rp.y1);
        bctx.stroke();
      }

      // Faceted Basalt Stalactite Cones along Vault Crown
      const stalactites = [
        { x: gridX + spanW * 0.16, len: 36, w: 13 },
        { x: gridX + spanW * 0.28, len: 52, w: 16 },
        { x: gridX + spanW * 0.47, len: 42, w: 14 },
        { x: gridX + spanW * 0.62, len: 56, w: 17 },
        { x: gridX + spanW * 0.77, len: 38, w: 13 },
        { x: gridX + spanW * 0.90, len: 48, w: 15 },
      ];
      for (const st of stalactites) {
        bctx.fillStyle = isLight ? '#64748b' : '#09151c';
        bctx.beginPath();
        bctx.moveTo(st.x - st.w * 0.5, 0);
        bctx.lineTo(st.x + st.w * 0.5, 0);
        bctx.lineTo(st.x, st.len);
        bctx.closePath();
        bctx.fill();
        bctx.fillStyle = isLight ? '#94a3b8' : '#122631';
        bctx.beginPath();
        bctx.moveTo(st.x, 0);
        bctx.lineTo(st.x + st.w * 0.5, 0);
        bctx.lineTo(st.x, st.len);
        bctx.closePath();
        bctx.fill();
      }

      this.cachedAtmosBackCanvas = back;

      // 2. Colossal Artisan Great Wheel & Meshed Brass Mill-Drive Pinion Sprites
      this.cachedWaterwheelCanvas = this.buildAlthjofWheelSprite(dpr, wheelR, isLight);
      this.cachedPinionCanvas = this.buildMillPinionSprite(dpr, pinionR, isLight);

      // 3. Slim 5-Lane Outer River-Gate Threshold (width 46px on far-right edge — keeps Col 8 wide open!)
      const stripW = 46;
      const stripLeft = w - stripW;
      const front = document.createElement('canvas');
      front.width = Math.ceil(stripW * dpr);
      front.height = Math.ceil(h * dpr);
      const fctx = front.getContext('2d')!;
      fctx.scale(dpr, dpr);
      fctx.translate(-stripLeft, 0);

      const gateWallW = 22;
      const gateWallX = w - gateWallW;

      // Soft upstream shadow cast onto canal edge
      const castG = fctx.createLinearGradient(gateWallX - 18, 0, gateWallX, 0);
      castG.addColorStop(0, 'rgba(0, 0, 0, 0)');
      castG.addColorStop(1, isLight ? 'rgba(15, 23, 42, 0.18)' : 'rgba(2, 6, 8, 0.65)');
      fctx.fillStyle = castG;
      fctx.fillRect(gateWallX - 18, 0, 18, h);

      // Individual Arched Dwarven River-Gate Sluice Portals for ALL 5 Lanes (r = 0..4)
      for (let r = 0; r < rows; r++) {
        const rowTop = r * cellH;
        const rowBot = rowTop + cellH;
        const portalTop = rowTop + 7;
        const portalBot = rowBot - 7;
        const portalH = Math.max(24, portalBot - portalTop);

        // Dark outer waterway tunnel throat
        fctx.fillStyle = isLight ? '#1e3a46' : '#02070a';
        fctx.fillRect(gateWallX + 2, portalTop, gateWallW - 2, portalH);

        // Churning turquoise surge floor inside each lane portal
        const surgeG = fctx.createLinearGradient(gateWallX, portalBot - 18, gateWallX, portalBot);
        surgeG.addColorStop(0, 'rgba(20, 184, 166, 0.10)');
        surgeG.addColorStop(0.55, 'rgba(45, 212, 191, 0.52)');
        surgeG.addColorStop(1, 'rgba(204, 251, 241, 0.82)');
        fctx.fillStyle = surgeG;
        fctx.fillRect(gateWallX + 2, portalBot - 18, gateWallW - 2, 18);

        // Raised Forged-Iron Portcullis Fangs at top of each lane's river gate
        fctx.fillStyle = isLight ? '#334155' : '#1e293b';
        for (let pf = 0; pf < 3; pf++) {
          const pfx = gateWallX + 5 + pf * 5.5;
          fctx.beginPath();
          fctx.moveTo(pfx - 1.6, portalTop);
          fctx.lineTo(pfx + 1.6, portalTop);
          fctx.lineTo(pfx + 1.6, portalTop + 10);
          fctx.lineTo(pfx, portalTop + 14);
          fctx.lineTo(pfx - 1.6, portalTop + 10);
          fctx.closePath();
          fctx.fill();
        }

        // Dressed Basalt & Bronze Portal Arch Lintel Header
        fctx.fillStyle = isLight ? '#cbd5e1' : '#0c1c24';
        fctx.fillRect(gateWallX - 2, portalTop - 2, gateWallW + 2, 7);
        fctx.strokeStyle = '#d97706';
        fctx.lineWidth = 1.1;
        fctx.strokeRect(gateWallX - 2, portalTop - 2, gateWallW + 2, 7);

        // Vertical Bronze Jamb Trim along Outer Threshold
        fctx.fillStyle = '#0f766e';
        fctx.fillRect(gateWallX, portalTop + 5, 3.5, portalH - 5);
        fctx.fillStyle = '#2dd4bf';
        fctx.fillRect(gateWallX + 1, portalTop + 7, 1.3, portalH - 9);
      }

      // Projecting Cutwater Basalt & Bronze Lock-Piers between every lane (r = 0..5)
      for (let r = 0; r <= rows; r++) {
        const ly = r * cellH;
        const pierTop = Math.max(0, ly - 7);
        const pierBot = Math.min(h, ly + 7);
        const pierMid = (pierTop + pierBot) * 0.5;

        fctx.fillStyle = isLight ? '#94a3b8' : '#09171e';
        fctx.beginPath();
        fctx.moveTo(gateWallX - 9, pierMid);
        fctx.lineTo(gateWallX - 3, pierTop);
        fctx.lineTo(w, pierTop);
        fctx.lineTo(w, pierBot);
        fctx.lineTo(gateWallX - 3, pierBot);
        fctx.closePath();
        fctx.fill();
        fctx.strokeStyle = '#14b8a6';
        fctx.lineWidth = 1.2;
        fctx.stroke();

        // Forged Bronze Cutwater Nose Cap
        fctx.fillStyle = '#b45309';
        fctx.fillRect(gateWallX - 4, pierMid - 3.5, 11, 7);
        fctx.strokeStyle = '#fbbf24';
        fctx.lineWidth = 0.9;
        fctx.strokeRect(gateWallX - 4, pierMid - 3.5, 11, 7);

        // Glowing Turquoise Ward-Gem on Pier
        fctx.fillStyle = '#5eead4';
        fctx.beginPath();
        fctx.arc(gateWallX + 12, pierMid, 2.2, 0, Math.PI * 2);
        fctx.fill();
      }

      this.cachedAtmosFrontCanvas = front;
      return;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // ANDVARI'S FALLS: SUBTERRANEAN WATERFALL CAVERN & RAPIDS
    // ══════════════════════════════════════════════════════════════════════════
    // 1. Back Canvas: Sky + River base + Cavern Ceiling + Static Stalactite Cones
    const back = document.createElement('canvas');
    back.width = Math.ceil(w * dpr);
    back.height = Math.ceil(h * dpr);
    const bctx = back.getContext('2d')!;
    bctx.scale(dpr, dpr);

    const skyGrad = bctx.createLinearGradient(gridX, 0, w, h * 0.7);
    if (isLight) {
      if (this.city === 'andvaris-falls') {
        skyGrad.addColorStop(0, '#f0f9ff');
        skyGrad.addColorStop(0.35, '#e0f2fe');
        skyGrad.addColorStop(0.75, '#bae6fd');
        skyGrad.addColorStop(1, '#7dd3fc');
      } else {
        skyGrad.addColorStop(0, '#f0fdfa');
        skyGrad.addColorStop(0.35, '#e6fffa');
        skyGrad.addColorStop(0.75, '#ccfbf1');
        skyGrad.addColorStop(1, '#99f6e4');
      }
    } else {
      skyGrad.addColorStop(0, '#0a161b');
      skyGrad.addColorStop(0.35, '#071015');
      skyGrad.addColorStop(0.75, '#04090c');
      skyGrad.addColorStop(1, '#020507');
    }
    bctx.fillStyle = skyGrad;
    bctx.fillRect(gridX, 0, w - gridX, h);

    const riverTopY = h * 0.28;
    const riverBotY = h * 0.78;
    const riverGrad = bctx.createLinearGradient(gridX, riverTopY, gridX, riverBotY);
    if (isLight) {
      riverGrad.addColorStop(0, '#e0f2fe');
      riverGrad.addColorStop(0.3, '#bae6fd');
      riverGrad.addColorStop(0.65, '#7dd3fc');
      riverGrad.addColorStop(1, '#38bdf8');
    } else {
      riverGrad.addColorStop(0, '#04171d');
      riverGrad.addColorStop(0.3, '#0b323c');
      riverGrad.addColorStop(0.65, '#07242c');
      riverGrad.addColorStop(1, '#031116');
    }
    bctx.fillStyle = riverGrad;
    bctx.fillRect(gridX, riverTopY, w - gridX, riverBotY - riverTopY);

    bctx.fillStyle = isLight ? '#cbd5e1' : '#060d10';
    bctx.beginPath();
    bctx.moveTo(gridX, 0);
    bctx.lineTo(gridX, h * 0.16);
    bctx.quadraticCurveTo(w * 0.45, h * 0.22, w * 0.55, h * 0.14);
    bctx.quadraticCurveTo(w * 0.68, h * 0.25, w * 0.82, h * 0.16);
    bctx.quadraticCurveTo(w * 0.92, h * 0.20, w, h * 0.12);
    bctx.lineTo(w, 0);
    bctx.closePath();
    bctx.fill();

    const stalactites = [
      { x: w * 0.38, len: 45, w: 14 },
      { x: w * 0.44, len: 65, w: 18 },
      { x: w * 0.52, len: 38, w: 12 },
      { x: w * 0.61, len: 75, w: 20 },
      { x: w * 0.69, len: 50, w: 15 },
      { x: w * 0.80, len: 80, w: 22 },
      { x: w * 0.89, len: 42, w: 14 },
      { x: w * 0.96, len: 60, w: 16 },
    ];
    bctx.fillStyle = isLight ? '#94a3b8' : '#0a1317';
    bctx.beginPath();
    for (let si = 0; si < stalactites.length; si++) {
      const st = stalactites[si];
      bctx.moveTo(st.x - st.w * 0.5, 0);
      bctx.lineTo(st.x + st.w * 0.5, 0);
      bctx.lineTo(st.x, st.len);
      bctx.closePath();
    }
    bctx.fill();
    this.cachedAtmosBackCanvas = back;

    // 2. Rotating Waterwheel Sprite
    const wheelR = Math.min(85, (riverBotY - riverTopY) * 0.50);
    this.cachedWaterwheelCanvas = this.buildWaterwheelSprite(dpr, wheelR, isLight);
    this.cachedPinionCanvas = null;

    // 3. Right Embankment Wall & River Gate Strip (width 88px on right edge)
    const stripW = 88;
    const stripLeft = w - stripW;
    const front = document.createElement('canvas');
    front.width = Math.ceil(stripW * dpr);
    front.height = Math.ceil(h * dpr);
    const fctx = front.getContext('2d')!;
    fctx.scale(dpr, dpr);
    fctx.translate(-stripLeft, 0);

    const rWallW = 56;
    const rWallX = w - rWallW;

    const rCastShadow = fctx.createLinearGradient(rWallX - 24, 0, rWallX, 0);
    rCastShadow.addColorStop(0, 'rgba(0, 0, 0, 0)');
    rCastShadow.addColorStop(1, isLight ? 'rgba(15, 23, 42, 0.22)' : 'rgba(2, 6, 8, 0.72)');
    fctx.fillStyle = rCastShadow;
    fctx.fillRect(rWallX - 24, 0, 24, h);

    const rWallGrad = fctx.createLinearGradient(rWallX, 0, w, 0);
    if (isLight) {
      rWallGrad.addColorStop(0, '#e2e8f0');
      rWallGrad.addColorStop(0.45, '#cbd5e1');
      rWallGrad.addColorStop(1, '#94a3b8');
    } else {
      rWallGrad.addColorStop(0, '#0b161b');
      rWallGrad.addColorStop(0.45, '#122229');
      rWallGrad.addColorStop(1, '#070f13');
    }
    fctx.fillStyle = rWallGrad;
    fctx.fillRect(rWallX, 0, rWallW, h);

    const rCourses = [34, 30, 36, 32, 34, 28, 36];
    let rCurY = 0;
    let rCIdx = 0;
    while (rCurY < h) {
      const cH = rCourses[rCIdx % rCourses.length];
      const nextY = Math.min(h, rCurY + cH);
      fctx.fillStyle = isLight ? 'rgba(0, 0, 0, 0.14)' : 'rgba(2, 6, 8, 0.75)';
      fctx.fillRect(rWallX, nextY - 2, rWallW, 2.5);
      fctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.45)' : 'rgba(45, 212, 191, 0.09)';
      fctx.fillRect(rWallX, rCurY, rWallW, 1.5);
      const vJointX = rWallX + 18 + ((rCIdx % 2) * 18);
      fctx.fillStyle = isLight ? 'rgba(0, 0, 0, 0.12)' : 'rgba(2, 6, 8, 0.65)';
      fctx.fillRect(vJointX, rCurY, 2, cH);
      fctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.35)' : 'rgba(45, 212, 191, 0.06)';
      fctx.fillRect(vJointX + 2, rCurY, 1, cH);
      rCurY = nextY;
      rCIdx++;
    }

    const rSeepGrad = fctx.createLinearGradient(rWallX, 0, w, 0);
    rSeepGrad.addColorStop(0, isLight ? 'rgba(20, 184, 166, 0.18)' : 'rgba(20, 184, 166, 0.24)');
    rSeepGrad.addColorStop(0.6, isLight ? 'rgba(13, 148, 136, 0.06)' : 'rgba(13, 148, 136, 0.09)');
    rSeepGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    fctx.fillStyle = rSeepGrad;
    fctx.fillRect(rWallX, 0, rWallW, h);

    fctx.fillStyle = isLight ? '#0d9488' : '#061014';
    fctx.fillRect(rWallX, 0, 11, h);
    const rBeamG = fctx.createLinearGradient(rWallX, 0, rWallX + 10, 0);
    if (isLight) {
      rBeamG.addColorStop(0, '#115e59');
      rBeamG.addColorStop(0.35, '#2dd4bf');
      rBeamG.addColorStop(0.75, '#0d9488');
      rBeamG.addColorStop(1, '#0f766e');
    } else {
      rBeamG.addColorStop(0, '#040b0e');
      rBeamG.addColorStop(0.35, '#14b8a6');
      rBeamG.addColorStop(0.75, '#0f766e');
      rBeamG.addColorStop(1, '#081419');
    }
    fctx.fillStyle = rBeamG;
    fctx.fillRect(rWallX, 0, 10, h);

    for (let r = 0; r <= this.grid.rows; r++) {
      const ly = r * this.grid.cellHeight;
      fctx.fillStyle = isLight ? '#94a3b8' : '#0a181f';
      fctx.beginPath();
      fctx.moveTo(rWallX - 4, ly - 5);
      fctx.lineTo(w, ly - 6);
      fctx.lineTo(w, ly + 6);
      fctx.lineTo(rWallX - 4, ly + 5);
      fctx.closePath();
      fctx.fill();
      fctx.strokeStyle = '#0f766e';
      fctx.lineWidth = 1.2;
      fctx.stroke();

      fctx.fillStyle = '#b45309';
      fctx.fillRect(rWallX - 4, ly - 3.5, 14, 7);
      fctx.strokeStyle = '#f59e0b';
      fctx.lineWidth = 1;
      fctx.strokeRect(rWallX - 4, ly - 3.5, 14, 7);
    }

    fctx.fillStyle = '#2dd4bf';
    fctx.shadowColor = '#2dd4bf';
    fctx.shadowBlur = 4;
    fctx.beginPath();
    for (let ri = 0; ri < Math.floor(h / 26); ri++) {
      const ry = 13 + ri * 26;
      fctx.moveTo(rWallX + 7.3, ry);
      fctx.arc(rWallX + 5, ry, 2.3, 0, Math.PI * 2);
    }
    fctx.fill();
    fctx.shadowBlur = 0;

    const rEmbW = 28;
    const rEmbX = rWallX + 18;
    const rEmbTop = Math.max(24, h * 0.05);
    const rEmbFloor = Math.max(72, h * 0.16);
    fctx.fillStyle = isLight ? '#475569' : '#03070a';
    fctx.beginPath();
    fctx.moveTo(rEmbX, rEmbTop + rEmbW / 2);
    fctx.arc(rEmbX + rEmbW / 2, rEmbTop + rEmbW / 2, rEmbW / 2, Math.PI, 0);
    fctx.lineTo(rEmbX + rEmbW, rEmbFloor);
    fctx.lineTo(rEmbX, rEmbFloor);
    fctx.closePath();
    fctx.fill();
    const rForgeGlow = fctx.createRadialGradient(rEmbX + rEmbW / 2, rEmbTop + 24, 2, rEmbX + rEmbW / 2, rEmbTop + 24, rEmbW * 0.75);
    rForgeGlow.addColorStop(0, 'rgba(245, 158, 11, 0.42)');
    rForgeGlow.addColorStop(0.6, 'rgba(20, 184, 166, 0.15)');
    rForgeGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    fctx.fillStyle = rForgeGlow;
    fctx.fill();
    fctx.strokeStyle = '#0f766e';
    fctx.lineWidth = 2;
    fctx.stroke();
    fctx.fillStyle = '#b45309';
    fctx.fillRect(rEmbX - 3, rEmbFloor - 4, rEmbW + 6, 5);
    fctx.fillStyle = '#14b8a6';
    fctx.fillRect(rEmbX - 4, rEmbFloor - 5, rEmbW + 8, 2);

    const rGateTop = h * 0.23;
    const rGateH = h * 0.56;
    const rGateW = 40;
    const rGateX = rWallX + 12;
    const rGateCenterX = rGateX + rGateW / 2;

    fctx.fillStyle = isLight ? '#cbd5e1' : '#0a161c';
    fctx.beginPath();
    fctx.moveTo(rGateX - 4, rGateTop + 22);
    fctx.arc(rGateCenterX, rGateTop + 22, rGateW / 2 + 4, Math.PI, 0);
    fctx.lineTo(rGateX + rGateW + 4, rGateTop + rGateH);
    fctx.lineTo(rGateX - 4, rGateTop + rGateH);
    fctx.closePath();
    fctx.fill();
    fctx.strokeStyle = '#0f766e';
    fctx.lineWidth = 2;
    fctx.stroke();

    fctx.fillStyle = isLight ? '#334155' : '#020507';
    fctx.beginPath();
    fctx.moveTo(rGateX, rGateTop + 22);
    fctx.arc(rGateCenterX, rGateTop + 22, rGateW / 2, Math.PI, 0);
    fctx.lineTo(rGateX + rGateW, rGateTop + rGateH);
    fctx.lineTo(rGateX, rGateTop + rGateH);
    fctx.closePath();
    fctx.fill();

    fctx.fillStyle = isLight ? '#e2e8f0' : '#162830';
    fctx.beginPath();
    fctx.moveTo(rGateCenterX - 8, rGateTop - 3);
    fctx.lineTo(rGateCenterX + 8, rGateTop - 3);
    fctx.lineTo(rGateCenterX + 6, rGateTop + 17);
    fctx.lineTo(rGateCenterX - 6, rGateTop + 17);
    fctx.closePath();
    fctx.fill();
    fctx.strokeStyle = '#14b8a6';
    fctx.lineWidth = 1.3;
    fctx.stroke();
    fctx.fillStyle = '#2dd4bf';
    fctx.shadowColor = '#14b8a6';
    fctx.shadowBlur = 7;
    fctx.font = 'bold 11px serif';
    fctx.textAlign = 'center';
    fctx.fillText('ᚦ', rGateCenterX, rGateTop + 12);
    fctx.shadowBlur = 0;

    fctx.strokeStyle = isLight ? '#475569' : '#1e293b';
    fctx.lineWidth = 3.2;
    const rNumBars = 3;
    fctx.beginPath();
    for (let bar = 0; bar < rNumBars; bar++) {
      const bx = rGateX + 8 + bar * 12;
      fctx.moveTo(bx, rGateTop + 20);
      fctx.lineTo(bx, rGateTop + rGateH - 6);
    }
    fctx.stroke();

    for (let rail = 0; rail < 3; rail++) {
      const ry = rGateTop + 42 + rail * (rGateH * 0.25);
      fctx.fillStyle = isLight ? '#0f766e' : '#0f272e';
      fctx.fillRect(rGateX + 2, ry - 3.5, rGateW - 4, 7);
      fctx.strokeStyle = '#14b8a6';
      fctx.lineWidth = 1;
      fctx.strokeRect(rGateX + 2, ry - 3.5, rGateW - 4, 7);

      fctx.fillStyle = '#2dd4bf';
      fctx.beginPath();
      for (let rv = 0; rv < rNumBars; rv++) {
        const rvx = rGateX + 8 + rv * 12;
        fctx.moveTo(rvx + 1.6, ry);
        fctx.arc(rvx, ry, 1.6, 0, Math.PI * 2);
      }
      fctx.fill();
    }

    const rSpillTop = rGateTop + rGateH - 30;
    const rGateWater = fctx.createLinearGradient(rGateX, rSpillTop, rGateX, rGateTop + rGateH);
    rGateWater.addColorStop(0, 'rgba(13, 148, 136, 0.35)');
    rGateWater.addColorStop(0.5, 'rgba(45, 212, 191, 0.65)');
    rGateWater.addColorStop(1, 'rgba(204, 251, 241, 0.88)');
    fctx.fillStyle = rGateWater;
    fctx.fillRect(rGateX + 2, rSpillTop, rGateW - 4, 30);

    fctx.fillStyle = isLight ? '#94a3b8' : '#081216';
    fctx.fillRect(rGateX - 4, rGateTop + rGateH - 5, rGateW + 8, 9);
    fctx.fillStyle = '#14b8a6';
    fctx.fillRect(rGateX - 4, rGateTop + rGateH - 5, rGateW + 8, 2);

    const rLanternYs = [Math.max(44, h * 0.19), Math.min(h - 36, rGateTop + rGateH + 34)];
    for (let li = 0; li < rLanternYs.length; li++) {
      const lx = rWallX + 18;
      const ly = rLanternYs[li];
      fctx.fillStyle = isLight ? '#475569' : '#1e293b';
      fctx.fillRect(lx - 4, ly - 3, 14, 5);
      fctx.fillRect(lx - 1, ly - 12, 4, 12);
      fctx.fillStyle = isLight ? '#cbd5e1' : '#081216';
      fctx.beginPath();
      fctx.roundRect(lx - 7, ly - 22, 16, 17, 3);
      fctx.fill();
      fctx.strokeStyle = '#14b8a6';
      fctx.lineWidth = 1.4;
      fctx.stroke();
    }

    this.cachedAtmosFrontCanvas = front;
  }

  private drawRightThreshold() {
    if (!this.isDwarvenWaterwayCity()) return;
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const time = performance.now() / 1000;

    ctx.save();
    if (this.city === 'althjofs-wheel') {
      if (this.cachedAtmosFrontCanvas) {
        ctx.drawImage(this.cachedAtmosFrontCanvas, w - 46, 0, 46, h);
      }

      const gateWallX = w - 22;
      const rows = this.grid.rows;
      const cellH = this.grid.cellHeight;

      // Animated whitewater surge ripples pouring inward from each of the 5 River-Gate Sluice Portals
      ctx.strokeStyle = 'rgba(240, 253, 250, 0.80)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let r = 0; r < rows; r++) {
        const portalBot = (r + 1) * cellH - 7;
        for (let wl = 0; wl < 2; wl++) {
          const wy = portalBot - 11 + wl * 6;
          const phase = -time * 5.0 + r * 1.3 + wl * 1.7;
          ctx.moveTo(gateWallX - 6, wy);
          for (let wx = gateWallX - 6; wx <= w - 2; wx += 5) {
            ctx.lineTo(wx, wy + Math.sin(wx * 0.25 + phase) * 1.6);
          }
        }
      }
      ctx.stroke();

      // Breathing ward-lantern halos on the 6 cutwater lock-piers (cached halo sprite, zero gradients)
      const pierHalo = this.getRadialHaloSprite('pier-lantern', 'rgba(94, 234, 212, 0.42)', 'rgba(20, 184, 166, 0.16)', 0.55);
      for (let r = 0; r <= rows; r++) {
        const ly = Math.max(7, Math.min(h - 7, r * cellH));
        const pulse = 0.78 + Math.sin(time * 3.8 + r * 1.4) * 0.22;
        const hr = 16 * pulse;
        ctx.globalAlpha = pulse;
        ctx.drawImage(pierHalo, gateWallX + 12 - hr, ly - hr, hr * 2, hr * 2);
      }
      ctx.globalAlpha = 1;
    } else {
      const rWallW = 56;
      const rWallX = w - rWallW;
      const rGateTop = h * 0.23;
      const rGateH = h * 0.56;
      const rGateW = 40;
      const rGateX = rWallX + 12;
      const rSpillTop = rGateTop + rGateH - 30;

      if (this.cachedAtmosFrontCanvas) {
        ctx.drawImage(this.cachedAtmosFrontCanvas, w - 88, 0, 88, h);
      }

      const rGateRunes = ['ᚦ', 'ᚢ', 'ᚱ', 'ᛋ'];
      const rRuneGlow = 0.5 + Math.sin(time * 2.0 + 1.1) * 0.25;
      ctx.fillStyle = `rgba(45, 212, 191, ${rRuneGlow})`;
      ctx.font = 'bold 10px serif';
      ctx.textAlign = 'center';
      for (let ri = 0; ri < rGateRunes.length; ri++) {
        ctx.fillText(rGateRunes[ri], rWallX + 5.5, rGateTop + 48 + ri * 38);
      }

      ctx.strokeStyle = 'rgba(240, 253, 250, 0.85)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let wLine = 0; wLine < 3; wLine++) {
        const wY = rSpillTop + 7 + wLine * 8;
        const wPhase = -time * 4.5 + wLine * 1.6;
        ctx.moveTo(rGateX + 3, wY);
        for (let wx = rGateX + 3; wx <= rGateX + rGateW - 3; wx += 5) {
          ctx.lineTo(wx, wY + Math.sin(wx * 0.22 + wPhase) * 2.0);
        }
      }
      ctx.stroke();

      const rLanternYs = [Math.max(44, h * 0.19), Math.min(h - 36, rGateTop + rGateH + 34)];
      const rHaloSprite = this.getRadialHaloSprite('teal-lantern', 'rgba(45, 212, 191, 0.42)', 'rgba(13, 148, 136, 0.15)', 0.5);
      for (let li = 0; li < rLanternYs.length; li++) {
        const lx = rWallX + 18;
        const ly = rLanternYs[li];
        const rFlicker = Math.sin(time * 6.4 + li * 2.3 + 1.0) * 0.18 + 0.82;
        const hr = 30 * rFlicker;
        ctx.globalAlpha = rFlicker;
        ctx.drawImage(rHaloSprite, lx + 1 - hr, ly - 13 - hr, hr * 2, hr * 2);
        ctx.globalAlpha = 1;

        ctx.fillStyle = `rgba(204, 251, 241, ${0.92 * rFlicker})`;
        ctx.beginPath();
        ctx.arc(lx + 1, ly - 13, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Draw 100% Procedural Animated Living Realm Environments
  drawAtmosphere() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const time = performance.now() / 1000;
    const TAU = Math.PI * 2;
    const gridX = this.grid.startX;
    const isLight = this.isLightTheme;

    // === ALTHJOF'S WHEEL & ANDVARI'S FALLS: SUBTERRANEAN DWARVEN WATERWAYS & CANAL RAPIDS ===
    if (this.isDwarvenWaterwayCity()) {
      ctx.save();
      const dpr = getEffectiveDpr();
      this.ensureWaterwayAtmosCache(dpr, w, h, gridX, isLight);
      if (this.cachedAtmosBackCanvas) {
        ctx.drawImage(this.cachedAtmosBackCanvas, 0, 0, w, h);
      }

      if (this.city === 'althjofs-wheel') {
        const { spanW, wheelR, wheelX, wheelY, pinionR, pinionX, pinionY } = this.getAlthjofMillLayout(w, h, gridX);

        // 1. Flowing Canal Currents across ALL 5 Lanes (cached stream sprites — zero per-frame gradients!)
        for (let wi = 0; wi < 18; wi++) {
          const laneIdx = wi % this.grid.rows;
          const laneY = laneIdx * this.grid.cellHeight;
          const wy = laneY + 12 + ((wi * 29) % Math.max(16, this.grid.cellHeight - 24));
          const streamT = 1 - ((time * (0.28 + (wi % 3) * 0.06) + wi * 0.19) % 1);
          const wxStart = gridX + streamT * Math.max(40, spanW - 90);
          const wLen = 65 + (wi % 4) * 28;
          const streamSprite = this.getCanalStreamSprite(isLight, wi % 3);
          const waveShift = Math.sin(time * 3.2 + wi) * 2.2;
          ctx.drawImage(streamSprite, wxStart, wy - 8 + waveShift, wLen, 16);
        }

        // 2. Bioluminescent Crystal Tips along Vault Stalactites
        const crystalStalactites = [
          { x: gridX + spanW * 0.16, len: 36, idx: 0 },
          { x: gridX + spanW * 0.28, len: 52, idx: 1 },
          { x: gridX + spanW * 0.47, len: 42, idx: 2 },
          { x: gridX + spanW * 0.62, len: 56, idx: 3 },
          { x: gridX + spanW * 0.77, len: 38, idx: 4 },
          { x: gridX + spanW * 0.90, len: 48, idx: 5 },
        ];
        for (let ci = 0; ci < crystalStalactites.length; ci++) {
          const st = crystalStalactites[ci];
          const cPulse = Math.sin(time * 2.1 + st.idx * 1.4) * 0.24 + 0.76;
          ctx.fillStyle = `rgba(20, 184, 166, ${(0.24 * cPulse).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(st.x, st.len + 6, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(94, 234, 212, ${(0.82 * cPulse).toFixed(2)})`;
          ctx.beginPath();
          ctx.moveTo(st.x, st.len - 2);
          ctx.lineTo(st.x + 3.5, st.len + 8);
          ctx.lineTo(st.x, st.len + 13);
          ctx.lineTo(st.x - 3.5, st.len + 8);
          ctx.closePath();
          ctx.fill();
        }

        // 3. THE COLOSSAL GREAT WATERWHEEL OF ALTHJOF & MESHED MILL-DRIVE COG TRAIN
        const rawWheelRot = time * 0.52;
        const wheelRot = rawWheelRot % TAU;
        const pinionRot = (-rawWheelRot * (wheelR / Math.max(18, pinionR))) % TAU;
        const idlerScale = 0.62;
        const idlerR = Math.max(14, pinionR * idlerScale);
        const idlerRot = (rawWheelRot * (wheelR / idlerR)) % TAU;
        ctx.save();
        ctx.globalAlpha = isLight ? 0.58 : 0.68;

        // Animated torque shimmer rings traveling leftward along the Bronze Overhead Power Shaft
        const shaftSpan = Math.max(0, pinionX - gridX);
        if (shaftSpan > 20) {
          ctx.fillStyle = 'rgba(254, 240, 138, 0.68)';
          for (let sb = 0; sb < 4; sb++) {
            const sFrac = 1 - ((time * 0.65 + sb * 0.25) % 1);
            const sx = gridX + sFrac * shaftSpan;
            ctx.fillRect(sx - 4, pinionY - 3, 8, 2);
          }
        }

        // Meshed Forged Brass Mill-Drive Pinion Cog & Secondary Reduction Cog
        if (this.cachedPinionCanvas) {
          const pr = this.cachedPinionRadius;

          // Secondary meshed reduction cog on the pinion pedestal
          ctx.save();
          ctx.translate(pinionX - pinionR * 0.34, pinionY + pinionR + idlerR - 5);
          ctx.rotate(idlerRot);
          const ir = pr * idlerScale;
          ctx.drawImage(this.cachedPinionCanvas, -ir, -ir, ir * 2, ir * 2);
          ctx.restore();

          // Primary counter-rotating mill-drive pinion cog
          ctx.save();
          ctx.translate(pinionX, pinionY);
          ctx.rotate(pinionRot);
          ctx.drawImage(this.cachedPinionCanvas, -pr, -pr, pr * 2, pr * 2);
          ctx.restore();
        }

        // Ambient cavern shadow behind Great Wheel
        ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.10)' : 'rgba(0, 0, 0, 0.55)';
        ctx.beginPath();
        ctx.arc(wheelX + 5, wheelY + 6, wheelR + 10, 0, Math.PI * 2);
        ctx.fill();

        // Rotating Colossal 16-Bucket Great Wheel
        ctx.save();
        ctx.translate(wheelX, wheelY);
        ctx.rotate(wheelRot);
        if (this.cachedWaterwheelCanvas) {
          const wr = this.cachedWaterwheelRadius;
          ctx.drawImage(this.cachedWaterwheelCanvas, -wr, -wr, wr * 2, wr * 2);
        }
        ctx.restore();

        // Roaring Overshot Mill-Flume Cataract pouring onto Top-Right Buckets (driving clockwise rotation!)
        const flumeEndX = wheelX + wheelR * 0.14;
        const flumeY = Math.max(18, wheelY - wheelR - 20);
        const pourImpactY = wheelY - wheelR * 0.86;
        const pourGrad = ctx.createLinearGradient(flumeEndX, flumeY + 8, flumeEndX + 18, pourImpactY + 18);
        pourGrad.addColorStop(0, 'rgba(240, 253, 250, 0.96)');
        pourGrad.addColorStop(0.45, 'rgba(94, 234, 212, 0.88)');
        pourGrad.addColorStop(1, 'rgba(14, 165, 233, 0.72)');
        ctx.fillStyle = pourGrad;
        ctx.beginPath();
        ctx.moveTo(flumeEndX + 14, flumeY + 11);
        ctx.quadraticCurveTo(flumeEndX + 2, flumeY + 24, wheelX + wheelR * 0.24, pourImpactY + 12);
        ctx.lineTo(wheelX + wheelR * 0.38, pourImpactY + 18);
        ctx.quadraticCurveTo(flumeEndX + 16, flumeY + 26, flumeEndX + 26, flumeY + 11);
        ctx.closePath();
        ctx.fill();

        // Overshot impact splash droplets
        for (let si = 0; si < 6; si++) {
          const sPhase = ((time * 3.6 + si * 0.18) % 1);
          const spX = wheelX + wheelR * 0.28 + Math.cos(si * 1.9) * 20 * sPhase;
          const spY = pourImpactY + 12 - sPhase * 15 + sPhase * sPhase * 22;
          ctx.fillStyle = `rgba(240, 253, 250, ${((1 - sPhase) * 0.88).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(spX, spY, 2 + (1 - sPhase) * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Cascading water ribbons & droplets spilling off the descending right-side buckets
        for (let wDrop = 0; wDrop < 11; wDrop++) {
          const dropPhase = ((time * 2.1 + wDrop * 0.27) % 1);
          const arcAng = -0.55 + dropPhase * 1.65;
          const dropX = wheelX + Math.cos(arcAng) * (wheelR + 6) + Math.sin(wDrop * 2.4) * 5;
          const dropY = wheelY + Math.sin(arcAng) * (wheelR + 6) + dropPhase * 18;
          ctx.fillStyle = `rgba(204, 251, 241, ${((1 - dropPhase * 0.75) * 0.82).toFixed(2)})`;
          ctx.beginPath();
          ctx.ellipse(dropX, dropY, 2.2, 4.5 + dropPhase * 4, 0.15, 0, Math.PI * 2);
          ctx.fill();
        }

        // Churning Whitewater Tailrace Foam Pool & Twinkling Dredged Gold Sparkles (cached halo sprite)
        const foamBaseY = wheelY + wheelR + 2;
        const foamSprite = this.getRadialHaloSprite('tailrace-foam', 'rgba(255, 255, 255, 0.92)', 'rgba(153, 246, 228, 0.65)', 0.45);
        ctx.drawImage(foamSprite, wheelX + 10 - wheelR * 0.88, foamBaseY - 22, wheelR * 1.76, 44);

        const sluiceX = wheelX - wheelR * 0.85;
        const sluiceW = wheelR * 1.65;
        const sluiceY = Math.min(h - 24, wheelY + wheelR + 4);
        for (let gi = 1; gi <= 5; gi += 2) {
          const gPulse = Math.max(0, Math.sin(time * 3.1 + gi * 2.1));
          if (gPulse > 0.25) {
            const gx = sluiceX + (sluiceW * gi) / 7 + 7;
            ctx.fillStyle = `rgba(254, 240, 138, ${(gPulse * 0.95).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(gx, sluiceY + 7, 2.8 * gPulse, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore(); // Exit wheel powerhouse layer

        // 4. Cool Subterranean Canal Mist Banks (cached radial mist sprite — zero per-frame radial gradients)
        const mistSprite = this.getRadialHaloSprite(
          isLight ? 'canal-mist-light' : 'canal-mist-dark',
          isLight ? 'rgba(20, 184, 166, 0.08)' : 'rgba(45, 212, 191, 0.10)',
          isLight ? 'rgba(14, 165, 233, 0.03)' : 'rgba(20, 184, 166, 0.04)',
          0.55
        );
        for (let f = 0; f < 3; f++) {
          const fX = gridX + ((time * 20 + f * 290) % spanW);
          const fY = h * (0.28 + f * 0.28);
          ctx.drawImage(mistSprite, fX - 175, fY - 60, 350, 120);
        }

        // 5. Dual-Tone Cave Motes: grouped by sprite (0 texture swaps, tight 24px sprite, no lighter blend-switch)
        const spraySprite = this.getMoteSprite(isLight ? '#0d9488' : '#5eead4', '#14b8a6', 6);
        const goldSprite = this.getMoteSprite(isLight ? '#d97706' : '#fde047', '#f59e0b', 6);
        const moteScale = Game.MOTE_SPRITE_LOGICAL * 0.25;
        const sprayAlphaScale = isLight ? 0.55 : 0.82;
        const goldAlphaScale = isLight ? 0.55 : 0.78;
        const wLen = this.weatherParticles.length;
        for (let i = 0; i < wLen; i++) {
          if (i % 5 === 0) continue;
          const p = this.weatherParticles[i];
          ctx.globalAlpha = p.alpha * sprayAlphaScale;
          const drawSz = p.size * moteScale;
          ctx.drawImage(spraySprite, p.x - drawSz * 0.5, p.y - drawSz * 0.5, drawSz, drawSz);
        }
        for (let i = 0; i < wLen; i += 5) {
          const p = this.weatherParticles[i];
          ctx.globalAlpha = p.alpha * goldAlphaScale;
          const drawSz = p.size * moteScale;
          ctx.drawImage(goldSprite, p.x - drawSz * 0.5, p.y - drawSz * 0.5, drawSz, drawSz);
        }
        ctx.globalAlpha = 1;

        ctx.restore();
      } else {
        const riverTopY = h * 0.28;
        const riverBotY = h * 0.78;

        // Animated Water Torrents & Current Flow Lines
        ctx.save();
        for (let wi = 0; wi < 14; wi++) {
          const streamT = ((time * 0.8 + wi * 0.23) % 1);
          const wy = riverTopY + 16 + (wi * 22) % (riverBotY - riverTopY - 32);
          const wxStart = gridX + streamT * (w - gridX);
          const wLen = 70 + (wi % 5) * 35;
          const wGrad = ctx.createLinearGradient(wxStart, wy, wxStart + wLen, wy);
          wGrad.addColorStop(0, 'rgba(20, 184, 166, 0)');
          wGrad.addColorStop(0.4, `rgba(45, 212, 191, ${0.35 + (wi % 3) * 0.12})`);
          wGrad.addColorStop(0.8, `rgba(56, 189, 248, ${0.45 + (wi % 3) * 0.15})`);
          wGrad.addColorStop(1, 'rgba(20, 184, 166, 0)');
          ctx.strokeStyle = wGrad;
          ctx.lineWidth = 1.8 + (wi % 3) * 0.8;
          ctx.beginPath();
          ctx.moveTo(wxStart, wy);
          ctx.quadraticCurveTo(wxStart + wLen * 0.5, wy + Math.sin(time * 3 + wi) * 5, wxStart + wLen, wy);
          ctx.stroke();
        }
        ctx.restore();

        const crystalStalactites = [
          { x: w * 0.38, len: 45, idx: 0 },
          { x: w * 0.44, len: 65, idx: 1 },
          { x: w * 0.61, len: 75, idx: 3 },
          { x: w * 0.80, len: 80, idx: 5 },
          { x: w * 0.89, len: 42, idx: 6 },
          { x: w * 0.96, len: 60, idx: 7 },
        ];
        for (let ci = 0; ci < crystalStalactites.length; ci++) {
          const st = crystalStalactites[ci];
          const cPulse = Math.sin(time * 2.2 + st.idx * 1.5) * 0.25 + 0.75;
          ctx.fillStyle = `rgba(20, 184, 166, ${0.22 * cPulse})`;
          ctx.beginPath();
          ctx.arc(st.x, st.len + 7, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(45, 212, 191, ${0.8 * cPulse})`;
          ctx.beginPath();
          ctx.moveTo(st.x, st.len - 3);
          ctx.lineTo(st.x + 4, st.len + 10);
          ctx.lineTo(st.x, st.len + 16);
          ctx.lineTo(st.x - 4, st.len + 10);
          ctx.closePath();
          ctx.fill();
        }

        const bY = riverTopY - 14;
        ctx.fillStyle = isLight ? '#94a3b8' : '#0a151b';
        ctx.fillRect(this.grid.startX, bY, w - this.grid.startX, 14);
        ctx.fillStyle = '#14b8a6';
        ctx.fillRect(this.grid.startX, bY - 2, w - this.grid.startX, 2.5);

        for (let pi = 0; pi < 3; pi++) {
          const px = w * (0.46 + pi * 0.20);
          ctx.fillStyle = isLight ? '#cbd5e1' : '#071216';
          ctx.fillRect(px - 14, bY + 14, 28, riverBotY - bY - 14);
          ctx.strokeStyle = isLight ? '#0d9488' : '#115e59';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(px - 14, bY + 14, 28, riverBotY - bY - 14);

          ctx.fillStyle = '#0f766e';
          ctx.fillRect(px - 16, bY + 12, 32, 5);

          ctx.fillStyle = isLight ? '#64748b' : '#03080a';
          ctx.beginPath();
          ctx.arc(px, riverBotY - 30, 10, Math.PI, 0);
          ctx.rect(px - 10, riverBotY - 30, 20, 30);
          ctx.fill();

          const pFoamGrad = ctx.createRadialGradient(px, riverBotY - 2, 2, px, riverBotY - 2, 22);
          pFoamGrad.addColorStop(0, 'rgba(224, 242, 254, 0.75)');
          pFoamGrad.addColorStop(0.5, 'rgba(45, 212, 191, 0.4)');
          pFoamGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
          ctx.fillStyle = pFoamGrad;
          ctx.beginPath();
          ctx.ellipse(px, riverBotY - 2, 24, 7, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        const wheelX = w * 0.90;
        const wheelY = riverTopY + (riverBotY - riverTopY) * 0.42;
        const wheelR = Math.min(85, (riverBotY - riverTopY) * 0.50);
        const wheelRot = (time * 0.48) % TAU;
        ctx.save();
        ctx.globalAlpha = 0.42;

        const chuteX = wheelX - wheelR * 0.42;
        const chuteY = bY + 12;
        ctx.fillStyle = isLight ? '#94a3b8' : '#081419';
        ctx.fillRect(chuteX - 30, chuteY, 50, 16);
        ctx.strokeStyle = '#14b8a6';
        ctx.lineWidth = 2;
        ctx.strokeRect(chuteX - 30, chuteY, 50, 16);

        const pourGrad = ctx.createLinearGradient(chuteX + 15, chuteY, chuteX + 26, wheelY - wheelR * 0.72);
        pourGrad.addColorStop(0, 'rgba(240, 253, 250, 0.95)');
        pourGrad.addColorStop(0.4, 'rgba(45, 212, 191, 0.85)');
        pourGrad.addColorStop(1, 'rgba(14, 165, 233, 0.75)');
        ctx.fillStyle = pourGrad;
        ctx.beginPath();
        ctx.moveTo(chuteX + 18, chuteY + 12);
        ctx.quadraticCurveTo(chuteX + 28, chuteY + 28, chuteX + 32, wheelY - wheelR * 0.70);
        ctx.lineTo(chuteX + 18, wheelY - wheelR * 0.70);
        ctx.quadraticCurveTo(chuteX + 16, chuteY + 28, chuteX + 8, chuteY + 12);
        ctx.closePath();
        ctx.fill();

        for (let si = 0; si < 5; si++) {
          const sPhase = ((time * 3.8 + si * 0.25) % 1);
          const spX = chuteX + 25 + Math.sin(si * 2.3) * 18 * sPhase;
          const spY = wheelY - wheelR * 0.70 - sPhase * 16 + (sPhase * sPhase) * 20;
          ctx.fillStyle = `rgba(240, 253, 250, ${(1 - sPhase) * 0.9})`;
          ctx.beginPath();
          ctx.arc(spX, spY, 2 + (1 - sPhase) * 2, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.save();
        ctx.translate(wheelX, wheelY);
        ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(0, 0, 0, 0.65)';
        ctx.beginPath();
        ctx.arc(6, 6, wheelR + 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(wheelRot);
        if (this.cachedWaterwheelCanvas) {
          const wr = this.cachedWaterwheelRadius;
          ctx.drawImage(this.cachedWaterwheelCanvas, -wr, -wr, wr * 2, wr * 2);
        }
        ctx.restore();

        const foamBaseY = wheelY + wheelR - 4;
        const foamGrad = ctx.createRadialGradient(wheelX, foamBaseY, 12, wheelX, foamBaseY, wheelR * 0.92);
        foamGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        foamGrad.addColorStop(0.3, 'rgba(153, 246, 228, 0.8)');
        foamGrad.addColorStop(0.65, 'rgba(45, 212, 191, 0.4)');
        foamGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = foamGrad;
        ctx.beginPath();
        ctx.ellipse(wheelX, foamBaseY, wheelR * 0.92, 30, 0, 0, Math.PI * 2);
        ctx.fill();

        for (let wDrop = 0; wDrop < 9; wDrop++) {
          const dropPhase = ((time * 2.2 + wDrop * 0.35) % 1);
          const dropX = wheelX - wheelR * 0.55 + Math.sin(wDrop * 2) * 28;
          const dropY = wheelY - wheelR * 0.2 + dropPhase * (wheelR * 0.98);
          ctx.fillStyle = `rgba(224, 242, 254, ${(1 - dropPhase) * 0.85})`;
          ctx.beginPath();
          ctx.arc(dropX, dropY, 2.5 + dropPhase * 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        for (let f = 0; f < 3; f++) {
          const fX = gridX + ((time * 22 + f * 260) % (w - gridX));
          const fY = riverBotY - 18 + f * 10;
          const fogG = ctx.createRadialGradient(fX, fY, 0, fX, fY, 180);
          fogG.addColorStop(0, 'rgba(45, 212, 191, 0.12)');
          fogG.addColorStop(0.5, 'rgba(20, 184, 166, 0.05)');
          fogG.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = fogG;
          ctx.fillRect(fX - 180, fY - 60, 360, 120);
        }

        const sprayLargeSprite = this.getMoteSprite('#a5f3fc', '#14b8a6', 6);
        const spraySmallSprite = this.getMoteSprite('#2dd4bf', '#14b8a6', 6);
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < this.weatherParticles.length; i++) {
          const p = this.weatherParticles[i];
          const isLarge = p.size > 2.6;
          const sprite = isLarge ? sprayLargeSprite : spraySmallSprite;
          ctx.globalAlpha = isLarge ? p.alpha * 0.65 : p.alpha * 0.85;
          const drawSz = Game.MOTE_SPRITE_LOGICAL * (p.size / 4);
          ctx.drawImage(sprite, p.x - drawSz * 0.5, p.y - drawSz * 0.5, drawSz, drawSz);
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';

        ctx.restore();
      }

    // === SVARTALFHEIM FORGE / MINE / CITADEL STRONGHOLDS: UNDERGROUND CAVERN, FORGE GLOW, CLIFFS, EMBERS ===
    } else if (this.isDwarvenForgeCity()) {
      ctx.save();

      // ── 1. SKY: gorge atmosphere ──
      const skyGrad = ctx.createLinearGradient(gridX, 0, w, h * 0.55);
      if (isLight) {
        skyGrad.addColorStop(0,   '#fef9c3');
        skyGrad.addColorStop(0.4, '#fef3c7');
        skyGrad.addColorStop(1,   '#fde68a');
      } else {
        skyGrad.addColorStop(0,   '#202e20');
        skyGrad.addColorStop(0.4, '#131c13');
        skyGrad.addColorStop(1,   '#080c08');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(gridX, 0, w - gridX, h);

      // ── 2. SUBTLE GOD RAYS — 2 soft golden shafts only ──
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let ri = 0; ri < 2; ri++) {
        const rayPulse = 0.018 + Math.sin(time * 0.35 + ri * 2.0) * 0.008;
        const rayGrad = ctx.createLinearGradient(gridX, 0, w, h);
        rayGrad.addColorStop(0,   `rgba(230,210,150,${rayPulse})`);
        rayGrad.addColorStop(0.6, `rgba(180,160,100,${rayPulse * 0.3})`);
        rayGrad.addColorStop(1,   'rgba(0,0,0,0)');
        ctx.fillStyle = rayGrad;
        const rx0 = gridX + 30 + ri * 220;
        const rw2 = 55 + ri * 30;
        ctx.beginPath();
        ctx.moveTo(rx0 - rw2, 0);
        ctx.lineTo(rx0 + rw2, 0);
        ctx.lineTo(rx0 + rw2 * 1.8 + w * 0.3, h);
        ctx.lineTo(rx0 - rw2 * 0.5 + w * 0.3, h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.restore();

      // ── 3. WATERFALLS drawn first so they show behind cliffs ──
      const falls = [
        {x: w * 0.415, topY: 0,         botY: h * 0.96, width: 22},
        {x: w * 0.635, topY: 0,         botY: h * 0.96, width: 18},
        {x: w * 0.855, topY: 0,         botY: h * 0.96, width: 14},
      ];
      for (let fi = 0; fi < falls.length; fi++) {
        const fl = falls[fi];
        const fallH = fl.botY - fl.topY;
        const wobble = Math.sin(time * 1.2 + fi) * 4;
        // Main ribbon — bright and opaque
        const wfGrad = ctx.createLinearGradient(fl.x, fl.topY, fl.x, fl.botY);
        wfGrad.addColorStop(0,   'rgba(220,240,255,0.90)');
        wfGrad.addColorStop(0.3, 'rgba(190,220,248,0.80)');
        wfGrad.addColorStop(0.7, 'rgba(160,200,235,0.65)');
        wfGrad.addColorStop(1,   'rgba(140,185,220,0.30)');
        ctx.fillStyle = wfGrad;
        ctx.beginPath();
        ctx.moveTo(fl.x - fl.width * 0.5 + wobble, fl.topY);
        ctx.quadraticCurveTo(fl.x - fl.width * 0.3, fl.topY + fallH * 0.5, fl.x - fl.width * 0.5 - wobble, fl.botY);
        ctx.lineTo(fl.x + fl.width * 0.5 - wobble, fl.botY);
        ctx.quadraticCurveTo(fl.x + fl.width * 0.3, fl.topY + fallH * 0.5, fl.x + fl.width * 0.5 + wobble, fl.topY);
        ctx.closePath();
        ctx.fill();
        // Bright white core streak
        const streakAlpha = 0.70 + Math.sin(time * 2.2 + fi) * 0.15;
        const streakGrad = ctx.createLinearGradient(fl.x, fl.topY, fl.x, fl.botY * 0.85);
        streakGrad.addColorStop(0,   `rgba(255,255,255,${streakAlpha})`);
        streakGrad.addColorStop(0.5, `rgba(230,245,255,${streakAlpha * 0.6})`);
        streakGrad.addColorStop(1,   'rgba(210,235,255,0)');
        ctx.fillStyle = streakGrad;
        ctx.fillRect(fl.x - 3, fl.topY, 6, fallH * 0.85);
        // Large mist pool at base
        const mistPulse = 0.35 + Math.sin(time * 0.9 + fi * 1.5) * 0.08;
        const mistGrad = ctx.createRadialGradient(fl.x, fl.botY, 0, fl.x, fl.botY, fl.width * 5.5);
        mistGrad.addColorStop(0,   `rgba(210,228,245,${mistPulse})`);
        mistGrad.addColorStop(0.5, `rgba(180,205,230,${mistPulse * 0.5})`);
        mistGrad.addColorStop(1,   'rgba(0,0,0,0)');
        ctx.fillStyle = mistGrad;
        ctx.beginPath(); ctx.ellipse(fl.x, fl.botY, fl.width * 5.5, fl.width * 2.2, 0, 0, Math.PI * 2); ctx.fill();
        // Rising mist wisps
        for (let mv = 0; mv < 5; mv++) {
          const mt = ((time * 0.25 + fi * 0.3 + mv * 0.22) % 1);
          const mx2 = fl.x + Math.sin(mt * 4 + mv) * fl.width * 2;
          const my2 = fl.botY - mt * 75;
          ctx.beginPath(); ctx.arc(mx2, my2, 8 + mt * 22, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(190,215,235,${(1 - mt) * 0.28})`; ctx.fill();
        }
      }

      // ── 4. BACKGROUND CLIFF SILHOUETTES (3 depth layers, mossy grey-green) ──
      // Layer 3 — most distant
      ctx.fillStyle = isLight ? '#cbd5e1' : '#1a2218';
      ctx.beginPath();
      ctx.moveTo(gridX, h);
      ctx.lineTo(gridX, h * 0.55);
      ctx.quadraticCurveTo(w * 0.42, h * 0.38, w * 0.55, h * 0.48);
      ctx.quadraticCurveTo(w * 0.65, h * 0.34, w * 0.75, h * 0.42);
      ctx.quadraticCurveTo(w * 0.85, h * 0.28, w, h * 0.36);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      // Layer 2 — mid-distance
      ctx.fillStyle = isLight ? '#94a3b8' : '#121810';
      ctx.beginPath();
      ctx.moveTo(gridX, h);
      ctx.lineTo(gridX, h * 0.62);
      ctx.quadraticCurveTo(w * 0.38, h * 0.44, w * 0.48, h * 0.54);
      ctx.quadraticCurveTo(w * 0.58, h * 0.38, w * 0.68, h * 0.50);
      ctx.quadraticCurveTo(w * 0.80, h * 0.30, w * 0.90, h * 0.44);
      ctx.lineTo(w, h * 0.42);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      // Layer 1 — closest
      ctx.fillStyle = isLight ? '#64748b' : '#0b100a';
      ctx.beginPath();
      ctx.moveTo(gridX, h);
      ctx.lineTo(gridX, h * 0.72);
      ctx.quadraticCurveTo(w * 0.36, h * 0.58, w * 0.44, h * 0.66);
      ctx.quadraticCurveTo(w * 0.53, h * 0.50, w * 0.62, h * 0.62);
      ctx.quadraticCurveTo(w * 0.74, h * 0.44, w * 0.84, h * 0.58);
      ctx.quadraticCurveTo(w * 0.93, h * 0.38, w, h * 0.52);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // ── 5. CLIFF FACE MOSS STREAKS ──
      const mossPositions = [w*0.39, w*0.51, w*0.63, w*0.76, w*0.88];
      for (let mi = 0; mi < mossPositions.length; mi++) {
        const mx = mossPositions[mi];
        const mossGrad = ctx.createLinearGradient(mx, h * 0.4, mx, h * 0.82);
        mossGrad.addColorStop(0,   'rgba(28,45,12,0)');
        mossGrad.addColorStop(0.3, `rgba(22,38,8,${0.45 + (mi % 3) * 0.10})`);
        mossGrad.addColorStop(1,   'rgba(12,20,4,0)');
        ctx.fillStyle = mossGrad;
        ctx.beginPath();
        ctx.ellipse(mx, h * 0.62, 8 + (mi % 3) * 4, h * 0.20, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // ── 5. FOREST SILHOUETTE — fir trees on clifftops ──
      ctx.fillStyle = isLight ? '#14532d' : '#0c0e06';
      const treeBases: {x: number, y: number, s: number}[] = [
        {x: w*0.38, y: h*0.44, s: 1.0}, {x: w*0.41, y: h*0.42, s: 1.3},
        {x: w*0.44, y: h*0.40, s: 0.9}, {x: w*0.56, y: h*0.30, s: 1.1},
        {x: w*0.60, y: h*0.28, s: 1.4}, {x: w*0.64, y: h*0.31, s: 0.8},
        {x: w*0.75, y: h*0.25, s: 1.2}, {x: w*0.79, y: h*0.23, s: 1.0},
        {x: w*0.83, y: h*0.25, s: 0.9}, {x: w*0.90, y: h*0.32, s: 1.1},
        {x: w*0.94, y: h*0.30, s: 0.8},
      ];
      for (const tr of treeBases) {
        const th2 = 26 * tr.s, tw2 = 9 * tr.s;
        ctx.beginPath();
        ctx.moveTo(tr.x, tr.y - th2);
        ctx.lineTo(tr.x - tw2, tr.y);
        ctx.lineTo(tr.x + tw2, tr.y);
        ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(tr.x, tr.y - th2 * 0.6);
        ctx.lineTo(tr.x - tw2 * 1.3, tr.y + th2 * 0.15);
        ctx.lineTo(tr.x + tw2 * 1.3, tr.y + th2 * 0.15);
        ctx.closePath(); ctx.fill();
      }

      // ── 6. DWARVEN STONE AQUEDUCT BRIDGE ──
      // Bridge deck
      ctx.fillStyle = isLight ? '#92400e' : '#2a1e0c';
      ctx.beginPath();
      ctx.moveTo(w * 0.48, h * 0.50);
      ctx.lineTo(w * 0.48, h * 0.52);
      ctx.lineTo(w * 0.74, h * 0.47);
      ctx.lineTo(w * 0.74, h * 0.45);
      ctx.closePath();
      ctx.fill();
      // Arch spans beneath bridge
      for (let ai = 0; ai < 3; ai++) {
        const ax = w * (0.51 + ai * 0.075);
        const ay = h * (0.500 - ai * 0.005);
        ctx.fillStyle = isLight ? '#b45309' : '#1c1408';
        ctx.beginPath();
        ctx.arc(ax, ay, 12, Math.PI, 0);
        ctx.rect(ax - 12, ay, 24, 18);
        ctx.fill();
      }
      // Bronze railing accents
      ctx.strokeStyle = `rgba(160,100,20,${0.60 + Math.sin(time * 0.5) * 0.10})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(w * 0.48, h * 0.50);
      ctx.lineTo(w * 0.74, h * 0.45);
      ctx.stroke();
      // Stone pillars holding bridge
      ctx.fillStyle = isLight ? '#92400e' : '#1a1208';
      ctx.fillRect(w * 0.548 - 5, h * 0.50, 10, h * 0.18);
      ctx.fillRect(w * 0.623 - 5, h * 0.47, 10, h * 0.20);

      // ── 7. FORGE-CAVE GLOW OPENINGS in the cliff face ──
      const caves = [
        {x: w * 0.46, y: h * 0.58, r: 22},
        {x: w * 0.70, y: h * 0.50, r: 18},
        {x: w * 0.88, y: h * 0.45, r: 14},
      ];
      for (let ci = 0; ci < caves.length; ci++) {
        const cv = caves[ci];
        const cavePulse = Math.sin(time * 1.8 + ci * 1.4) * 0.12 + 0.88;
        // Amber glow halo
        const caveGlow = ctx.createRadialGradient(cv.x, cv.y, 0, cv.x, cv.y, cv.r * 2.8 * cavePulse);
        caveGlow.addColorStop(0,   `rgba(255,200,60,${0.50 * cavePulse})`);
        caveGlow.addColorStop(0.4, `rgba(220,110,10,${0.22 * cavePulse})`);
        caveGlow.addColorStop(1,   'rgba(0,0,0,0)');
        ctx.fillStyle = caveGlow;
        ctx.beginPath(); ctx.arc(cv.x, cv.y, cv.r * 2.8, 0, Math.PI * 2); ctx.fill();
        // Cave mouth (dark arch)
        ctx.fillStyle = isLight ? '#451a03' : '#060402';
        ctx.beginPath();
        ctx.arc(cv.x, cv.y, cv.r * cavePulse, Math.PI, 0);
        ctx.rect(cv.x - cv.r, cv.y, cv.r * 2, cv.r * 0.8);
        ctx.fill();
        // Bright inner forge core
        ctx.fillStyle = `rgba(255,240,120,${0.75 * cavePulse})`;
        ctx.beginPath(); ctx.ellipse(cv.x, cv.y, cv.r * 0.45, cv.r * 0.30, 0, 0, Math.PI * 2); ctx.fill();
        // Smoke drifting up
        for (let ss = 0; ss < 3; ss++) {
          const st = ((time * 0.18 + ci * 0.35 + ss * 0.28) % 1);
          const salpha = (1 - st) * 0.18;
          ctx.beginPath();
          ctx.arc(cv.x + Math.sin(st * 3.5 + ss) * 7, cv.y - st * 60 - 10, 5 + st * 14, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(50,38,18,${salpha})`;
          ctx.fill();
        }
      }

      // ── 8. GROUND FOG at the base of the gorge — cool blue-grey ──
      const fogGrad = ctx.createLinearGradient(gridX, h * 0.80, gridX, h);
      fogGrad.addColorStop(0,   'rgba(0,0,0,0)');
      fogGrad.addColorStop(0.4, 'rgba(100,130,120,0.10)');
      fogGrad.addColorStop(1,   'rgba(80,115,110,0.28)');
      ctx.fillStyle = fogGrad;
      ctx.fillRect(gridX, h * 0.80, w - gridX, h * 0.20);

      // ── 9. FORGE CAVE EMBER SPARKS (Pre-baked Sprite, 0 shadowBlur) ──
      const emberSprite = this.getMoteSprite(
        isLight ? '#d97706' : '#ffc850',
        isLight ? '#d97706' : '#ffaa00',
        isLight ? 4 : 5
      );
      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
      for (let i = 0; i < this.weatherParticles.length; i++) {
        const p = this.weatherParticles[i];
        const sparkAlpha = p.alpha * (0.35 + Math.sin(time * 2.5 + p.x * 0.01) * 0.20);
        ctx.globalAlpha = isLight ? Math.min(0.9, sparkAlpha * 0.9) : Math.min(1, sparkAlpha * 0.5);
        const drawSz = Game.MOTE_SPRITE_LOGICAL * ((p.size * 0.7) / 4);
        ctx.drawImage(emberSprite, p.x - drawSz * 0.5, p.y - drawSz * 0.5, drawSz, drawSz);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';

      ctx.restore();


    // === JÖTUNHEIM: AURORA BOREALIS, 3-TIER FROST MOUNTAINS, BLIZZARD ===

    } else if (this.realm === 'jotunheim') {
      ctx.save();

      // 1. Dynamic Aurora Borealis (Waving polar lights)
      ctx.globalCompositeOperation = 'lighter';
      for (let a = 0; a < 3; a++) {
        const aGrad = ctx.createLinearGradient(gridX, 0, w, h * 0.5);
        const aAlpha = 0.18 + Math.sin(time * 0.6 + a * 1.8) * 0.08;
        aGrad.addColorStop(0, `rgba(0, 229, 255, ${aAlpha})`);
        aGrad.addColorStop(0.5, `rgba(105, 240, 174, ${aAlpha * 0.8})`);
        aGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aGrad;
        ctx.beginPath();
        ctx.moveTo(gridX, 0);
        for (let x = gridX; x <= w; x += 30) {
          const waveY = h * 0.15 + Math.sin(time * 1.2 + x * 0.008 + a) * 45 + Math.cos(time * 0.8 + x * 0.015) * 20;
          ctx.lineTo(x, waveY);
        }
        ctx.lineTo(w, 0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';

      // 2. Far Mountain Range (Icy peaks)
      ctx.fillStyle = isLight ? '#bfdbfe' : '#081829';
      ctx.beginPath();
      ctx.moveTo(gridX, h);
      ctx.lineTo(gridX + 50, h * 0.40);
      ctx.lineTo(gridX + 170, h * 0.65);
      ctx.lineTo(gridX + 310, h * 0.28);
      ctx.lineTo(gridX + 470, h * 0.55);
      ctx.lineTo(gridX + 600, h * 0.20);
      ctx.lineTo(w, h * 0.45);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // 3. Mid Mountain Range (Snow-capped glaciers)
      ctx.fillStyle = isLight ? '#93c5fd' : '#10273f';
      ctx.beginPath();
      ctx.moveTo(gridX, h);
      ctx.lineTo(gridX + 110, h * 0.48);
      ctx.lineTo(gridX + 230, h * 0.72);
      ctx.lineTo(gridX + 390, h * 0.38);
      ctx.lineTo(gridX + 540, h * 0.65);
      ctx.lineTo(w, h * 0.42);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Snow Glaciers on Peaks
      ctx.fillStyle = 'rgba(224, 247, 250, 0.75)';
      ctx.beginPath();
      ctx.moveTo(gridX + 390, h * 0.38);
      ctx.lineTo(gridX + 360, h * 0.50);
      ctx.lineTo(gridX + 420, h * 0.50);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(gridX + 110, h * 0.48);
      ctx.lineTo(gridX + 90, h * 0.56);
      ctx.lineTo(gridX + 130, h * 0.56);
      ctx.closePath();
      ctx.fill();

      // 4. Rolling Frost Mist Banks across the battlefield
      for (let i = 0; i < 3; i++) {
        const fogX = gridX + ((time * 35 + i * 260) % (w - gridX));
        const fogY = h * (0.35 + i * 0.22);
        const fGrad = ctx.createRadialGradient(fogX, fogY, 0, fogX, fogY, 200);
        fGrad.addColorStop(0, 'rgba(178, 235, 242, 0.16)');
        fGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = fGrad;
        ctx.fillRect(fogX - 200, fogY - 100, 400, 200);
      }

      // 5. Blizzard Snow Particles (Pre-baked Ellipse Sprite, 0 shadowBlur)
      const snowSprite = this.getMoteSprite(
        isLight ? '#0284c7' : '#e1f5fe',
        isLight ? '#38bdf8' : '#00e5ff',
        5,
        true
      );
      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
      for (let i = 0; i < this.weatherParticles.length; i++) {
        const p = this.weatherParticles[i];
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.globalAlpha = isLight ? p.alpha * 0.7 : p.alpha;
        const drawSz = Game.MOTE_SPRITE_LOGICAL * (p.size / 4);
        ctx.drawImage(snowSprite, -drawSz * 0.5, -drawSz * 0.5, drawSz, drawSz);
        ctx.restore();
      }
      ctx.restore();
    } else if (this.realm === 'asgard') {
      // Golden divine light beams & celestial feathers
      ctx.save();
      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
      for (let i = 0; i < 5; i++) {
        const shaftX = 380 + i * 130 + Math.sin(time * 0.4 + i) * 25;
        const sg = ctx.createLinearGradient(shaftX, 0, shaftX, h);
        sg.addColorStop(0, isLight ? 'rgba(245, 158, 11, 0.14)' : 'rgba(255, 235, 180, 0.18)');
        sg.addColorStop(0.6, isLight ? 'rgba(251, 191, 36, 0.05)' : 'rgba(255, 213, 79, 0.06)');
        sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = sg;
        ctx.fillRect(shaftX - 40, 0, 80, h);
      }
      const asgardSprite = this.getMoteSprite(isLight ? '#d97706' : '#ffe082', isLight ? '#f59e0b' : '#ffd54f', 8);
      for (let i = 0; i < this.weatherParticles.length; i++) {
        const p = this.weatherParticles[i];
        ctx.globalAlpha = isLight ? p.alpha * 0.8 : p.alpha;
        const drawSz = Game.MOTE_SPRITE_LOGICAL * (p.size / 4);
        ctx.drawImage(asgardSprite, p.x - drawSz * 0.5, p.y - drawSz * 0.5, drawSz, drawSz);
      }
      ctx.restore();
    } else if (this.realm === 'helheim') {
      // Ghostly pale blue-grey souls
      ctx.save();
      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
      const helSprite = this.getMoteSprite(isLight ? '#64748b' : '#90a4ae', isLight ? '#475569' : '#607d8b', 8);
      for (let i = 0; i < this.weatherParticles.length; i++) {
        const p = this.weatherParticles[i];
        ctx.globalAlpha = isLight ? p.alpha * 0.75 : p.alpha;
        const drawSz = Game.MOTE_SPRITE_LOGICAL * (p.size / 4);
        ctx.drawImage(helSprite, p.x - drawSz * 0.5, p.y - drawSz * 0.5, drawSz, drawSz);
      }
      ctx.restore();
    } else if (this.realm === 'muspelheim' || this.realm === 'svartalfheim') {
      // Burning underworld embers / forge sparks
      ctx.save();
      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
      const fill = this.realm === 'svartalfheim'
        ? (isLight ? '#d97706' : '#ffb300')
        : (isLight ? '#dc2626' : '#ff7043');
      const shadow = this.realm === 'svartalfheim'
        ? (isLight ? '#d97706' : '#ff8f00')
        : (isLight ? '#dc2626' : '#ff5722');
      const sparkSprite = this.getMoteSprite(fill, shadow, 10);
      for (let i = 0; i < this.weatherParticles.length; i++) {
        const p = this.weatherParticles[i];
        ctx.globalAlpha = isLight ? p.alpha * 0.85 : p.alpha;
        const drawSz = Game.MOTE_SPRITE_LOGICAL * (p.size / 4);
        ctx.drawImage(sparkSprite, p.x - drawSz * 0.5, p.y - drawSz * 0.5, drawSz, drawSz);
      }
      ctx.restore();
    } else if (this.realm === 'vanaheim' || this.realm === 'alfheim') {
      // Bioluminescent floating spores or magical light motes
      ctx.save();
      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
      const fill = this.realm === 'alfheim'
        ? (isLight ? '#db2777' : '#ff80ab')
        : (isLight ? '#16a34a' : '#81c784');
      const shadow = this.realm === 'alfheim'
        ? (isLight ? '#ec4899' : '#ff4081')
        : (isLight ? '#22c55e' : '#66bb6a');
      const sporeSprite = this.getMoteSprite(fill, shadow, 8);
      for (let i = 0; i < this.weatherParticles.length; i++) {
        const p = this.weatherParticles[i];
        ctx.globalAlpha = isLight ? p.alpha * 0.8 : p.alpha;
        const drawSz = Game.MOTE_SPRITE_LOGICAL * (p.size / 4);
        ctx.drawImage(sporeSprite, p.x - drawSz * 0.5, p.y - drawSz * 0.5, drawSz, drawSz);
      }
      ctx.restore();
    }
  }

  // Cinematic God of War Bifrost Realm Travel Entrance Sequence
  drawRealmEntranceIntro() {
    if (this.realmEntranceTimer <= 0) return;

    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const entranceTimer = this.realmEntranceTimer;
    const progress = (2.8 - entranceTimer) / 2.8;
    const isLight = typeof document !== 'undefined' && document.body?.dataset.activeTheme === 'light';

    let alpha = 1.0;
    if (progress < 0.2) alpha = progress / 0.2;
    else if (progress > 0.7) alpha = (1 - progress) / 0.3;

    ctx.save();
    // 1. Radiant Bifrost Flash
    if (progress < 0.35) {
      const flashAlpha = (1 - progress / 0.35) * 0.75;
      const fGrad = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.85);
      fGrad.addColorStop(0, `rgba(255, 255, 255, ${flashAlpha})`);
      fGrad.addColorStop(0.4, isLight ? `rgba(56, 189, 248, ${flashAlpha * 0.45})` : `rgba(0, 229, 255, ${flashAlpha * 0.65})`);
      fGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = fGrad;
      ctx.fillRect(0, 0, w, h);
    }

    // 2. God of War Realm Crest Announcement
    const realmInfo: Record<string, { title: string; subtitle: string; runes: string; color: string; lightColor: string }> = {
      jotunheim:    { title: 'Jötunheim',    subtitle: 'Realm of the Frost Giants', runes: 'ᚦ ᛟ ᛏ ᚢ ᚾ ᚺ ᛖ ᛁ ᛗ', color: '#00e5ff', lightColor: '#0284c7' },
      asgard:       { title: 'Asgard',       subtitle: 'Realm of the Aesir Gods',   runes: 'ᚨ ᛊ ᚷ ᚨ ᚱ ᛞ',       color: '#ffd54f', lightColor: '#b45309' },
      helheim:      { title: 'Helheim',      subtitle: 'Realm of the Dead',         runes: 'ᚺ ᛖ ᛚ ᚺ ᛖ ᛁ ᛗ',       color: '#607d8b', lightColor: '#475569' },
      vanaheim:     { title: 'Vanaheim',     subtitle: 'Realm of the Vanir Gods',   runes: 'ᚹ ᚨ ᚾ ᚨ ᚺ ᛖ ᛁ ᛗ', color: '#66bb6a', lightColor: '#15803d' },
      midgard:      { title: 'Midgard',      subtitle: 'Realm of Mortals',          runes: 'ᛗ ᛁ ᛞ ᚷ ᚨ ᚱ ᛞ',       color: '#81c784', lightColor: '#0369a1' },
      alfheim:      { title: 'Alfheim',      subtitle: 'Realm of Light Elves',      runes: 'ᛉ ᛚ ᚠ ᚺ ᛖ ᛁ ᛗ',       color: '#ff80ab', lightColor: '#be185d' },
      svartalfheim: { title: 'Svartalfheim', subtitle: 'Realm of Dwarves',          runes: 'ᚲ ᚹ ᚨ ᚱ ᛏ ᚨ ᛚ ᚠ', color: '#ffb300', lightColor: '#c2410c' },
      niflheim:     { title: 'Niflheim',     subtitle: 'Realm of Ice and Mist',     runes: 'ᛁ ᚠ ᛚ ᚺ ᛖ ᛁ ᛗ',       color: '#b2ebf2', lightColor: '#0e7490' },
      muspelheim:   { title: 'Muspelheim',   subtitle: 'Realm of Fire',             runes: 'ᛊ ᚢ ᛊ ᛈ ᛖ ᛚ ᚺ',       color: '#ff3d00', lightColor: '#b91c1c' }
    };

    let info = realmInfo[this.realm] || realmInfo.midgard;
    
    // Copy info to avoid mutating the shared object
    info = { ...info };
    if (this.city) {
      const locKey = `loc_${this.city.replace(/-/g, '_')}_name`;
      const subKey = `loc_${this.city.replace(/-/g, '_')}_sub`;
      const transName = t(locKey);
      const transSub = t(subKey);
      const resolvedName = transName !== locKey ? transName : this.city.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
      const resolvedSub = transSub !== subKey ? transSub : info.subtitle;

      const dwarvenCityMeta: Record<string, { chapterKey: string; runes: string; color: string; lightColor: string }> = {
        'althjofs-wheel':   { chapterKey: 'prologue',    runes: 'ᚨ ᛚ ᛏ   ·   ᚲ ᚨ ᚾ ᚨ ᛚ',   color: '#14b8a6', lightColor: '#0f766e' },
        'andvaris-falls':   { chapterKey: 'chapter_ii',  runes: 'ᚨ ᚾ ᛞ ᚹ ᚨ ᚱ ᛁ ᛊ   ·   ᚠ ᚨ ᛚ ᛚ', color: '#38bdf8', lightColor: '#0284c7' },
        'ivaldis-workshop': { chapterKey: 'chapter_iii', runes: 'ᛁ ᚹ ᚨ ᛚ ᛞ ᛁ   ·   ᛊ ᛗ ᛁ ᛞ',     color: '#f59e0b', lightColor: '#b45309' },
        'jarnsmida-quarry': { chapterKey: 'chapter_iv',  runes: 'ᛃ ᚨ ᚱ ᚾ ᛊ ᛗ ᛁ ᛞ ᚨ',             color: '#fb923c', lightColor: '#c2410c' },
        'dvalins-depths':   { chapterKey: 'chapter_v',   runes: 'ᛞ ᚹ ᚨ ᛚ ᛁ ᚾ ᛊ   ·   ᛞ ᛖ ᛈ',     color: '#c084fc', lightColor: '#7e22ce' },
        'sindris-forge':    { chapterKey: 'chapter_vi',  runes: 'ᛊ ᛁ ᚾ ᛞ ᚱ ᛁ ᛊ   ·   ᚠ ᛟ ᚱ ᚷ ᛖ', color: '#f97316', lightColor: '#c2410c' },
        'nidavellir':       { chapterKey: 'chapter_vii', runes: 'ᚾ ᛁ ᛞ ᚨ ᚹ ᛖ ᛚ ᛚ ᛁ ᚱ',           color: '#ffaa00', lightColor: '#b45309' },
      };

      const dMeta = dwarvenCityMeta[this.city];
      if (dMeta) {
        const chapLabel = t(dMeta.chapterKey);
        info.title      = resolvedName;
        info.subtitle   = `${chapLabel} · ${resolvedSub}`;
        info.runes      = dMeta.runes;
        info.color      = dMeta.color;
        info.lightColor = dMeta.lightColor;
      } else {
        info.title = `${info.title} · ${resolvedName}`;
      }
    }

    const accentColor = isLight ? info.lightColor : info.color;

    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    const cx = w / 2 + 100;
    const cy = h / 2 - 30;

    // Glowing ornamental banner box (layered soft glow, zero shadowBlur)
    ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.roundRect(cx - 246, cy - 68, 492, 140, 18);
    ctx.fill();

    ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.94)' : 'rgba(10, 14, 20, 0.90)';
    ctx.beginPath();
    ctx.roundRect(cx - 240, cy - 65, 480, 130, 14);
    ctx.fill();
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha)) * (isLight ? 0.20 : 0.34);
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Elder Futhark Runes
    ctx.fillStyle = accentColor;
    ctx.font = 'bold 16px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(info.runes, cx, cy - 35);

    // Realm Title
    ctx.fillStyle = isLight ? '#0f172a' : '#ffffff';
    ctx.font = 'bold 30px "Outfit", "Inter", sans-serif';
    ctx.fillText(`✦ ${info.title} ✦`, cx, cy + 2);

    // Subtitle
    ctx.fillStyle = isLight ? '#475569' : 'rgba(220, 235, 250, 0.9)';
    ctx.font = '700 12px "Outfit", "Inter", sans-serif';
    ctx.letterSpacing = '2px';
    ctx.fillText(info.subtitle, cx, cy + 36);

    ctx.restore();
  }

  drawSummoningPreview() {
    if (!this.selectedUnit || !this.hoverCell) return;
    const ctx = this.ctx;
    const { row, col } = this.hoverCell;
    const cellW = this.grid.cellWidth;
    const cellH = this.grid.cellHeight;
    const cx = this.grid.startX + col * cellW;
    const cy = row * cellH;

    const occupant = this.defenders.find(d => d.row === row && d.col === col);
    const isOccupied = !!occupant;
    const now = performance.now() / 1000;
    const isLight = this.isLightTheme;

    ctx.save();

    if (this.selectedUnit === 'shovel') {
      if (isOccupied) {
        // Demolition reticle around defender (layered glow, zero shadowBlur)
        ctx.strokeStyle = isLight ? 'rgba(220, 38, 38, 0.28)' : 'rgba(255, 23, 68, 0.32)';
        ctx.lineWidth = 7.5;
        ctx.strokeRect(cx + 8, cy + 8, cellW - 16, cellH - 16);
        ctx.strokeStyle = isLight ? '#dc2626' : '#ff3d00';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(cx + 8, cy + 8, cellW - 16, cellH - 16);
        
        // Corner demolition notches
        const cornerSize = 14;
        ctx.fillStyle = isLight ? '#dc2626' : '#ff3d00';
        ctx.fillRect(cx + 4, cy + 4, cornerSize, 3);
        ctx.fillRect(cx + 4, cy + 4, 3, cornerSize);
        ctx.fillRect(cx + cellW - 4 - cornerSize, cy + 4, cornerSize, 3);
        ctx.fillRect(cx + cellW - 7, cy + 4, 3, cornerSize);
        ctx.fillRect(cx + 4, cy + cellH - 7, cornerSize, 3);
        ctx.fillRect(cx + 4, cy + cellH - 4 - cornerSize, 3, cornerSize);
        ctx.fillRect(cx + cellW - 4 - cornerSize, cy + cellH - 7, cornerSize, 3);
        ctx.fillRect(cx + cellW - 7, cy + cellH - 4 - cornerSize, 3, cornerSize);

        // DEMOLISH text badge
        ctx.fillStyle = isLight ? 'rgba(254, 242, 242, 0.96)' : 'rgba(20, 10, 10, 0.9)';
        ctx.strokeStyle = isLight ? '#dc2626' : '#ff3d00';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(cx + cellW / 2 - 45, cy - 14, 90, 22, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isLight ? '#b91c1c' : '#ff5252';
        ctx.font = 'bold 10px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`⛏️ ${t('remove') || 'Demolish'}`, cx + cellW / 2, cy - 3);
      }
    } else if (isOccupied) {
      // Red Ward Barrier - Placement Blocked (layered glow, zero shadowBlur)
      ctx.fillStyle = isLight ? 'rgba(254, 226, 226, 0.45)' : 'rgba(211, 47, 47, 0.2)';
      ctx.beginPath();
      ctx.roundRect(cx + 6, cy + 6, cellW - 12, cellH - 12, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(211, 47, 47, 0.28)';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = isLight ? 'rgba(220, 38, 38, 0.85)' : 'rgba(255, 82, 82, 0.8)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = isLight ? '#b91c1c' : '#ff5252';
      ctx.font = 'bold 11px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`⛔ ${t('occupied')}`, cx + cellW / 2, cy + cellH / 2);
    } else {
      // Valid Placement: Glowing Norse Rune Circle (layered glow, zero shadowBlur)
      const langKey = (typeof document !== 'undefined' && document.body?.dataset.lang) || 'en';
      const pKey = `${this.selectedUnit}|${this.realm}|${langKey}`;
      if (this.cachedPreviewKey !== pKey) {
        this.cachedPreviewKey = pKey;
        this.cachedPreviewInfo = getDefenderInfo(this.selectedUnit, this.realm, false);
      }
      const defenderInfo = this.cachedPreviewInfo;
      const isTower = defenderInfo?.category !== 'plants';
      const pulse = (Math.sin(now * 4) + 1) / 2;

      const ringColor = isTower
        ? (isLight ? `rgba(2, 132, 199, ${0.7 + pulse * 0.3})` : `rgba(56, 189, 248, ${0.6 + pulse * 0.4})`)
        : (isLight ? `rgba(22, 163, 74, ${0.7 + pulse * 0.3})` : `rgba(129, 199, 132, ${0.6 + pulse * 0.4})`);

      // Outer tile highlight
      ctx.fillStyle = isTower
        ? (isLight ? `rgba(2, 132, 199, ${0.08 + pulse * 0.06})` : `rgba(56, 189, 248, ${0.12 + pulse * 0.08})`)
        : (isLight ? `rgba(22, 163, 74, ${0.08 + pulse * 0.06})` : `rgba(76, 175, 80, ${0.12 + pulse * 0.08})`);
      ctx.beginPath();
      ctx.roundRect(cx + 6, cy + 6, cellW - 12, cellH - 12, 10);
      ctx.fill();
      ctx.strokeStyle = isTower
        ? `rgba(56, 189, 248, ${(0.20 + pulse * 0.16).toFixed(2)})`
        : `rgba(74, 222, 128, ${(0.20 + pulse * 0.16).toFixed(2)})`;
      ctx.lineWidth = 7 + pulse * 3;
      ctx.stroke();
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Rotating Runic Circle on Tile Floor
      const centerX = cx + cellW / 2;
      const centerY = cy + cellH / 2;
      const radius = 32;

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate((now * 0.8) % (Math.PI * 2));
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.strokeStyle = isTower
        ? (isLight ? 'rgba(2, 132, 199, 0.75)' : 'rgba(56, 189, 248, 0.75)')
        : (isLight ? 'rgba(180, 83, 9, 0.75)' : 'rgba(212, 175, 55, 0.7)');
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Elder Futhark compass runes
      ctx.fillStyle = isLight
        ? (isTower ? '#0369a1' : '#854d0e')
        : (isTower ? 'rgba(224, 242, 254, 0.9)' : 'rgba(255, 215, 0, 0.85)');
      ctx.font = 'bold 11px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let idx = 0; idx < Game.PREVIEW_RUNES.length; idx++) {
        const angle = (idx * Math.PI) / 3;
        ctx.fillText(Game.PREVIEW_RUNES[idx], Math.cos(angle) * (radius - 8), Math.sin(angle) * (radius - 8));
      }
      ctx.restore();

      // Attack Trajectory Guide Arrow down the row
      if (!this.selectedUnit.startsWith('sunflower') && this.selectedUnit !== 'wallnut' && this.selectedUnit !== 'potatomine') {
        ctx.save();
        ctx.strokeStyle = isTower
          ? (isLight ? 'rgba(2, 132, 199, 0.45)' : 'rgba(56, 189, 248, 0.4)')
          : (isLight ? 'rgba(22, 163, 74, 0.4)' : 'rgba(129, 199, 132, 0.35)');
        ctx.lineWidth = 2;
        ctx.setLineDash(Game.DASH_8_8);
        ctx.beginPath();
        ctx.moveTo(centerX + 30, centerY);
        ctx.lineTo(this.width - 20, centerY);
        ctx.stroke();
        ctx.restore();
      }

      // Ethereal Ghost Silhouette of Defender / Tower Name
      ctx.globalAlpha = 0.85 + pulse * 0.15;
      ctx.fillStyle = isLight
        ? (isTower ? '#0369a1' : '#15803d')
        : (isTower ? '#38bdf8' : '#81c784');
      ctx.font = 'bold 12px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const unitName = defenderInfo ? defenderInfo.name : (this.selectedUnit.charAt(0).toUpperCase() + this.selectedUnit.slice(1));
      const actionTemplate = isTower ? (t('action_build') || '✦ Build {name} ✦') : (t('action_plant') || '✦ Plant {name} ✦');
      const actionLabel = actionTemplate.replace('{name}', unitName);
      ctx.fillText(actionLabel, centerX, cy + cellH - 12);
    }

    ctx.restore();
  }

  drawStatusAilments() {
    const ctx = this.ctx;
    const now = performance.now() / 1000;

    for (let ai = 0; ai < this.attackers.length; ai++) {
      const zombie = this.attackers[ai];
      if (!zombie.isSlowed && !zombie.isStunned) continue;
      const zcx = zombie.x + zombie.width * 0.5;
      const zcy = zombie.y + zombie.height * 0.5;

      // 1. Slowed / Frozen Effect: Batched frost spikes & motes
      if (zombie.isSlowed) {
        const baseY = zombie.y + zombie.height;
        ctx.save();
        ctx.fillStyle = 'rgba(0, 229, 255, 0.85)';
        ctx.beginPath();
        for (let idx = 0; idx < 3; idx++) {
          const offset = (idx - 1) * 15;
          const spikeH = 8 + (idx % 2) * 5;
          ctx.moveTo(zcx + offset - 4, baseY);
          ctx.lineTo(zcx + offset, baseY - spikeH);
          ctx.lineTo(zcx + offset + 4, baseY);
          ctx.closePath();
        }
        ctx.fill();

        ctx.fillStyle = '#84ffff';
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
          const fx = zcx + Math.sin(now * 3 + i * 2) * 20;
          const fy = zcy + Math.cos(now * 3 + i * 2) * 25;
          ctx.moveTo(fx + 2, fy);
          ctx.arc(fx, fy, 2, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.restore();
      }

      // 2. Stunned / Buttered: Spinning stars above head
      if (zombie.isStunned) {
        ctx.save();
        ctx.fillStyle = '#fff59d';
        ctx.fillRect(zcx - 10, zombie.y - 12, 20, 10);
        ctx.strokeStyle = '#fbc02d';
        ctx.lineWidth = 1;
        ctx.strokeRect(zcx - 10, zombie.y - 12, 20, 10);

        ctx.fillStyle = '#ffd700';
        ctx.font = 'bold 12px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < 3; i++) {
          const angle = now * 4 + (i * Math.PI * 2) / 3;
          ctx.fillText('★', zcx + Math.cos(angle) * 16, zombie.y - 18 + Math.sin(angle) * 6);
        }
        ctx.restore();
      }
    }
  }

  drawDyingEnemies() {
    if (this.dyingEnemies.length === 0) return;
    const ctx = this.ctx;
    for (let i = 0; i < this.dyingEnemies.length; i++) {
      const de = this.dyingEnemies[i];
      const p = Math.min(1, de.timer / de.duration);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p * 0.94);
      de.attacker.draw(ctx);
      ctx.restore();

      // Rising Norse soul-wisp banishment mote (pre-baked sprite, zero shadowBlur)
      const wispAlpha = Math.max(0, (1 - p) * 0.85);
      if (wispAlpha > 0.02) {
        const sprite = this.getMoteSprite(de.soulColor, de.soulColor, 10);
        const driftX = de.soulX + Math.sin(de.timer * 0.018) * 5;
        const sz = Game.MOTE_SPRITE_LOGICAL * (3.6 * (1 - p * 0.4)) / 4;
        ctx.save();
        ctx.globalAlpha = wispAlpha;
        ctx.drawImage(sprite, driftX - sz * 0.5, de.soulY - sz * 0.5, sz, sz);
        ctx.restore();
      }
    }
  }

  drawBattleDebris() {
    if (this.battleDebris.length === 0) return;
    const ctx = this.ctx;
    for (let i = 0; i < this.battleDebris.length; i++) {
      const db = this.battleDebris[i];
      const alpha = Math.max(0, 1 - Math.max(0, (db.life - db.maxLife * 0.65) / (db.maxLife * 0.35)));
      if (alpha <= 0.01) continue;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(db.x, db.y);
      ctx.rotate(db.rot);
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1.2;

      switch (db.kind) {
        case 'frost_helm': {
          ctx.fillStyle = '#7dd3fc';
          ctx.beginPath();
          ctx.roundRect(-9, -7, 18, 14, 3);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#f0f9ff';
          ctx.beginPath();
          ctx.moveTo(-9, -4);
          ctx.lineTo(-14, -10);
          ctx.lineTo(-6, -7);
          ctx.moveTo(9, -4);
          ctx.lineTo(14, -10);
          ctx.lineTo(6, -7);
          ctx.closePath();
          ctx.fill();
          break;
        }
        case 'jarl_crown': {
          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.roundRect(-8, -5, 16, 10, 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.moveTo(-8, -4);
          ctx.lineTo(-5, -10);
          ctx.lineTo(0, -5);
          ctx.lineTo(5, -10);
          ctx.lineTo(8, -4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          break;
        }
        case 'dane_axe': {
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(-12, 8);
          ctx.lineTo(10, -10);
          ctx.stroke();
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.arc(8, -8, 8, 0.2, 2.5);
          ctx.lineTo(6, -7);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          break;
        }
        case 'ice_maul': {
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-11, 7);
          ctx.lineTo(6, -6);
          ctx.stroke();
          ctx.fillStyle = '#7dd3fc';
          ctx.beginPath();
          ctx.roundRect(1, -12, 12, 9, 2);
          ctx.fill();
          ctx.stroke();
          break;
        }
        case 'magma_slag': {
          ctx.fillStyle = '#292524';
          ctx.beginPath();
          ctx.moveTo(-7, -4);
          ctx.lineTo(2, -7);
          ctx.lineTo(8, 0);
          ctx.lineTo(2, 7);
          ctx.lineTo(-7, 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'tower_shield': {
          ctx.fillStyle = '#0f766e';
          ctx.beginPath();
          ctx.roundRect(-7, -14, 14, 28, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#d97706';
          ctx.beginPath();
          ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'iron_bucket': {
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.roundRect(-8, -7, 16, 14, 2);
          ctx.fill();
          ctx.stroke();
          break;
        }
        case 'bronze_cone': {
          ctx.fillStyle = '#d97706';
          ctx.beginPath();
          ctx.moveTo(0, -10);
          ctx.lineTo(8, 7);
          ctx.lineTo(-8, 7);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          break;
        }
        case 'spear': {
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(-14, 0);
          ctx.lineTo(10, 0);
          ctx.stroke();
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.moveTo(-14, -3);
          ctx.lineTo(-22, 0);
          ctx.lineTo(-14, 3);
          ctx.closePath();
          ctx.fill();
          break;
        }
        case 'axe': {
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(-8, 6);
          ctx.lineTo(6, -6);
          ctx.stroke();
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath();
          ctx.arc(5, -5, 5.5, 0.3, 2.5);
          ctx.lineTo(4, -5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          break;
        }
        case 'mace': {
          ctx.strokeStyle = '#57534e';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-8, 5);
          ctx.lineTo(5, -5);
          ctx.stroke();
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(6, -6, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          break;
        }
        case 'club': {
          ctx.fillStyle = '#78350f';
          ctx.beginPath();
          ctx.roundRect(-10, -3.5, 20, 7, 3);
          ctx.fill();
          ctx.stroke();
          break;
        }
        case 'crag_stone': {
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.moveTo(-6, -4);
          ctx.lineTo(2, -6);
          ctx.lineTo(7, 1);
          ctx.lineTo(1, 6);
          ctx.lineTo(-6, 3);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          break;
        }
        case 'sword':
        default: {
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(-11, -1.8, 16, 3.6);
          ctx.fillStyle = '#d97706';
          ctx.fillRect(4, -4.5, 2.5, 9);
          break;
        }
      }
      ctx.restore();
    }
  }

  private getFloaterStamp(ft: FloatingText, isLight: boolean): { canvas: HTMLCanvasElement; w: number; h: number } {
    const dpr = getEffectiveDpr();
    const critFlag = ft.isCritical ? 1 : 0;
    const key = `${dpr}|${isLight ? 1 : 0}|${critFlag}|${ft.color}|${ft.text}`;
    const cached = this.cachedFloaterStamps.get(key);
    if (cached) return cached;

    if (this.cachedFloaterStamps.size >= 96) {
      const oldestKey = this.cachedFloaterStamps.keys().next().value;
      if (oldestKey !== undefined) this.cachedFloaterStamps.delete(oldestKey);
    }

    const font = ft.isCritical
      ? 'bold 20px "Outfit", sans-serif'
      : 'bold 15px "Outfit", sans-serif';
    const blur = ft.isCritical ? 16 : 8;
    const pad = blur + 8;

    this.ctx.save();
    this.ctx.font = font;
    const textW = Math.ceil(this.ctx.measureText(ft.text).width);
    this.ctx.restore();

    const w = Math.max(24, textW + pad * 2);
    const h = (ft.isCritical ? 26 : 20) + pad * 2;
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * dpr);
    c.height = Math.ceil(h * dpr);
    const sctx = c.getContext('2d')!;
    sctx.scale(dpr, dpr);

    const isWhiteText = ft.color.toLowerCase() === '#ffffff' || ft.color.toLowerCase() === '#fff';
    const fillColor = (isLight && isWhiteText) ? '#0f172a' : ft.color;
    sctx.font = font;
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.strokeStyle = (isLight && isWhiteText) ? 'rgba(255, 255, 255, 0.92)' : 'rgba(0, 0, 0, 0.85)';
    sctx.shadowColor = (isLight && isWhiteText) ? 'rgba(255, 255, 255, 0.8)' : ft.color;
    sctx.shadowBlur = blur;
    sctx.fillStyle = fillColor;
    sctx.lineWidth = ft.isCritical ? 4 : 2.5;
    sctx.strokeText(ft.text, w * 0.5, h * 0.5);
    sctx.shadowBlur = 0;
    sctx.fillText(ft.text, w * 0.5, h * 0.5);

    const entry = { canvas: c, w, h };
    this.cachedFloaterStamps.set(key, entry);
    return entry;
  }

  drawFloatingTexts() {
    if (this.floatingTexts.length === 0) return;
    const ctx = this.ctx;
    const isLight = this.isLightTheme;
    ctx.save();
    for (let i = 0; i < this.floatingTexts.length; i++) {
      const ft = this.floatingTexts[i];
      if (ft.alpha <= 0.01) continue;
      const stamp = this.getFloaterStamp(ft, isLight);
      ctx.globalAlpha = ft.alpha;
      ctx.drawImage(stamp.canvas, ft.x - stamp.w * 0.5, ft.y - stamp.h * 0.5, stamp.w, stamp.h);
    }
    ctx.restore();
  }

  drawIncomingLaneWarnings() {
    if (this.gameState !== 'playing' || this.laneWarnings.length === 0 || !this.grid) return;
    const ctx = this.ctx;
    const w = this.width;
    const now = performance.now();
    const isLight = typeof document !== 'undefined' && document.body?.dataset.activeTheme === 'light';

    ctx.save();
    for (let i = 0; i < this.laneWarnings.length; i++) {
      const warning = this.laneWarnings[i];
      if (warning.row < 0 || warning.row >= this.grid.rows) continue;

      const rowTop = warning.row * this.grid.cellHeight;
      const rowH = this.grid.cellHeight;
      const cy = rowTop + rowH * 0.5;
      const elapsed = Math.max(0, warning.maxTimer - warning.timer);
      const fadeIn = Math.min(1, elapsed / 220);
      const fadeOut = Math.min(1, warning.timer / 320);
      const alpha = Math.max(0, Math.min(1, fadeIn * fadeOut));
      const pulse = 0.7 + 0.3 * Math.sin(now * 0.011 + warning.row);

      ctx.save();
      ctx.globalAlpha = alpha;

      // Subtle incoming lane edge wash
      const bandW = 78;
      const bandGrad = ctx.createLinearGradient(w - bandW, cy, w, cy);
      bandGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      if (warning.isHeavy) {
        bandGrad.addColorStop(1, isLight ? `rgba(220, 38, 38, ${0.22 * pulse})` : `rgba(239, 68, 68, ${0.3 * pulse})`);
      } else {
        bandGrad.addColorStop(1, isLight ? `rgba(217, 119, 6, ${0.2 * pulse})` : `rgba(245, 158, 11, ${0.26 * pulse})`);
      }
      ctx.fillStyle = bandGrad;
      ctx.fillRect(w - bandW, rowTop + 4, bandW, Math.max(12, rowH - 8));

      // Norse watchman lane-call badge
      const bx = w - 26 + Math.sin(now * 0.012) * 2.5;
      const borderColor = warning.isHeavy
        ? (isLight ? '#dc2626' : '#ff5252')
        : (isLight ? '#d97706' : '#fbbf24');

      ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.94)' : 'rgba(15, 23, 36, 0.92)';
      ctx.beginPath();
      ctx.roundRect(bx - 20, cy - 14, 40, 28, 8);
      ctx.fill();
      ctx.strokeStyle = warning.isHeavy
        ? `rgba(239, 68, 68, ${(0.28 * pulse).toFixed(2)})`
        : `rgba(245, 158, 11, ${(0.28 * pulse).toFixed(2)})`;
      ctx.lineWidth = 6.5;
      ctx.stroke();
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = borderColor;
      ctx.font = 'bold 13px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(warning.isHeavy ? '« ⚠' : '« ⚔', bx, cy + 0.5);

      ctx.restore();
    }
    ctx.restore();
  }

  drawWaveBanner() {
    if (this.waveBannerTimer <= 0) return;
    const ctx = this.ctx;
    const w = this.width;
    const cx = this.grid ? (this.grid.startX + (this.width - this.grid.startX) / 2) : (w / 2);
    const isMajorOrFinal = this.waveBannerKind === 'major' || this.waveBannerKind === 'final';
    const maxTimer = Math.max(0.6, this.waveBannerMaxTimer);
    const elapsed = Math.max(0, maxTimer - this.waveBannerTimer);
    const fadeIn = Math.min(1, elapsed / 0.25);
    const fadeOut = Math.min(1, this.waveBannerTimer / 0.55);
    const alpha = Math.max(0, Math.min(1, fadeIn * fadeOut));
    const cy = 56 - (1 - fadeIn) * 10;
    const availableW = this.grid ? Math.max(300, w - this.grid.startX - 36) : Math.max(300, w - 36);
    const boxW = Math.min(540, availableW);
    const boxH = 64;
    const isLight = this.isLightTheme;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Alert / Wave Call Tablet (layered outer glow, zero shadowBlur)
    ctx.beginPath();
    ctx.roundRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH, 12);
    if (isMajorOrFinal) {
      ctx.fillStyle = isLight ? 'rgba(255, 241, 242, 0.96)' : 'rgba(25, 10, 10, 0.92)';
      ctx.fill();
      ctx.strokeStyle = isLight ? 'rgba(220, 38, 38, 0.22)' : 'rgba(255, 23, 68, 0.34)';
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.strokeStyle = isLight ? '#dc2626' : '#ff3d00';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      ctx.fillStyle = isLight ? 'rgba(255, 251, 235, 0.96)' : 'rgba(14, 22, 34, 0.92)';
      ctx.fill();
      ctx.strokeStyle = isLight ? 'rgba(217, 119, 6, 0.20)' : 'rgba(245, 158, 11, 0.28)';
      ctx.lineWidth = 8.5;
      ctx.stroke();
      ctx.strokeStyle = isLight ? '#d97706' : '#f59e0b';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    // Runic wave counter header
    const headerText = this.waveBannerHeader || 'ᚱ ᚨ ᚷ ᚾ ᚨ ᚱ ᛟ ᚲ   ·   ᚹ ᚨ ᚱ ᚾ ᛁ ᚾ ᚷ';
    ctx.fillStyle = isMajorOrFinal
      ? (isLight ? '#b91c1c' : '#ff6b6b')
      : (isLight ? '#b45309' : '#fbbf24');
    ctx.font = 'bold 11.5px "Outfit", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(headerText, cx, cy - 14);

    // Main Wave Callout Text (auto-fitted to tablet width)
    ctx.fillStyle = isMajorOrFinal
      ? (isLight ? '#7f1d1d' : '#ffffff')
      : (isLight ? '#0f172a' : '#f8fafc');
    let fontSize = isMajorOrFinal ? 17.5 : 16.5;
    ctx.font = `bold ${fontSize}px "Outfit", sans-serif`;
    while (fontSize > 11.5 && ctx.measureText(this.waveBannerText).width > boxW - 36) {
      fontSize -= 0.5;
      ctx.font = `bold ${fontSize}px "Outfit", sans-serif`;
    }
    ctx.fillText(this.waveBannerText, cx, cy + 11);

    ctx.restore();
  }

  drawVictoryDefeatOverlays() {
    if (this.gameState === 'playing') return;
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const cx = w / 2;
    const cy = h / 2;
    const isLight = typeof document !== 'undefined' && document.body?.dataset.activeTheme === 'light';

    ctx.save();

    if (this.gameState === 'defeat') {
      // Icy Fimbulwinter & Blood-Runes Defeat Backdrop
      const defGrad = ctx.createRadialGradient(cx, cy, 50, cx, cy, w * 0.7);
      if (isLight) {
        defGrad.addColorStop(0, 'rgba(224, 242, 254, 0.78)');
        defGrad.addColorStop(1, 'rgba(30, 41, 59, 0.72)');
      } else {
        defGrad.addColorStop(0, 'rgba(18, 28, 44, 0.88)');
        defGrad.addColorStop(1, 'rgba(4, 10, 20, 0.96)');
      }
      ctx.fillStyle = defGrad;
      ctx.fillRect(0, 0, w, h);

      // Carved Norse Stone Tablet
      ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.97)' : 'rgba(12, 19, 30, 0.96)';
      ctx.strokeStyle = isLight ? '#0284c7' : '#38bdf8';
      ctx.lineWidth = 3;
      ctx.shadowColor = isLight ? 'rgba(2, 132, 199, 0.35)' : 'rgba(56, 189, 248, 0.55)';
      ctx.shadowBlur = 35;
      ctx.beginPath();
      ctx.roundRect(cx - 220, cy - 140, 440, 260, 16);
      ctx.fill();
      ctx.stroke();

      // Fimbulwinter Runes
      ctx.fillStyle = isLight ? '#0369a1' : '#7dd3fc';
      ctx.font = 'bold 15px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowBlur = 0;
      ctx.fillText('ᚠ ᛁ ᛗ ᛒ ᚢ ᛚ ᚹ ᛁ ᚾ ᛏ ᛖ ᚱ   ·   ᚱ ᚨ ᚷ ᚾ ᚨ ᚱ ᛟ ᚲ', cx, cy - 105);

      // Main Title (auto-fitted to 404px inner width)
      const defeatTitle = t('defeat_title');
      ctx.fillStyle = isLight ? '#0f172a' : '#f8fafc';
      let titleSize = 24;
      ctx.font = `bold ${titleSize}px "Outfit", "Inter", sans-serif`;
      while (titleSize > 16 && ctx.measureText(defeatTitle).width > 404) {
        titleSize -= 0.5;
        ctx.font = `bold ${titleSize}px "Outfit", "Inter", sans-serif`;
      }
      if (!isLight) {
        ctx.shadowColor = '#0284c7';
        ctx.shadowBlur = 18;
      } else {
        ctx.shadowBlur = 0;
      }
      ctx.fillText(defeatTitle, cx, cy - 65);

      // Description & Survival Stats (auto-fitted)
      const subLine = t('defeat_winter_sub');
      const statsLine = t('defeat_stats')
        .replace('{waves}', Math.max(1, this.currentWave).toString())
        .replace('{kills}', this.zombiesKilled.toString());

      ctx.fillStyle = isLight ? '#334155' : 'rgba(203, 228, 245, 0.9)';
      ctx.shadowBlur = 0;
      let subSize = 13;
      ctx.font = `500 ${subSize}px "Outfit", sans-serif`;
      while (subSize > 10.5 && ctx.measureText(subLine).width > 406) {
        subSize -= 0.5;
        ctx.font = `500 ${subSize}px "Outfit", sans-serif`;
      }
      ctx.fillText(subLine, cx, cy - 26);

      ctx.fillStyle = isLight ? '#0369a1' : '#bae6fd';
      ctx.font = 'bold 13px "Outfit", sans-serif';
      ctx.fillText(statsLine, cx, cy - 3);

      const diffId = getDifficultyLevel();
      const diffKey = diffId === 'extra_hard'
        ? 'difficultyExtraHard'
        : diffId === 'hard'
        ? 'difficultyHard'
        : diffId === 'easy'
        ? 'difficultyEasy'
        : 'difficultyNormal';
      const diffLine = t('difficultyBadge').replace('{difficulty}', t(diffKey));
      ctx.fillStyle = isLight ? '#475569' : 'rgba(148, 163, 184, 0.95)';
      ctx.font = '600 12px "Outfit", sans-serif';
      ctx.fillText(diffLine, cx, cy + 17);

      // Buttons
      // 1. Retry Button (Left)
      ctx.fillStyle = isLight ? '#dc2626' : 'rgba(183, 28, 28, 0.85)';
      ctx.strokeStyle = isLight ? '#b91c1c' : '#ff5252';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(cx - 140, cy + 40, 130, 45, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px "Outfit", sans-serif';
      ctx.fillText('↺ Retry', cx - 75, cy + 62);

      // 2. Realms / Realm Map Button (Right)
      const defeatReturnLabel = (this.realm === 'svartalfheim' && this.city) ? t('return_to_map') : '« Realms';
      ctx.fillStyle = isLight ? '#f1f5f9' : 'rgba(38, 50, 56, 0.85)';
      ctx.strokeStyle = isLight ? '#0284c7' : 'rgba(212, 175, 55, 0.6)';
      ctx.beginPath();
      ctx.roundRect(cx + 10, cy + 40, 130, 45, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isLight ? '#0f172a' : '#e0e0e0';
      ctx.fillText(defeatReturnLabel, cx + 75, cy + 62);

    } else if (this.gameState === 'victory') {
      // Victory: Golden Celestial Bifrost Backdrop
      const vicGrad = ctx.createRadialGradient(cx, cy, 50, cx, cy, w * 0.7);
      if (isLight) {
        vicGrad.addColorStop(0, 'rgba(254, 243, 199, 0.75)');
        vicGrad.addColorStop(1, 'rgba(6, 78, 59, 0.6)');
      } else {
        vicGrad.addColorStop(0, 'rgba(20, 35, 20, 0.85)');
        vicGrad.addColorStop(1, 'rgba(4, 12, 6, 0.95)');
      }
      ctx.fillStyle = vicGrad;
      ctx.fillRect(0, 0, w, h);

      // Carved Norse Stone Tablet
      ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.97)' : 'rgba(15, 24, 20, 0.96)';
      ctx.strokeStyle = isLight ? '#d97706' : '#ffd54f';
      ctx.lineWidth = 3;
      ctx.shadowColor = isLight ? 'rgba(217, 119, 6, 0.35)' : '#ffb300';
      ctx.shadowBlur = 35;
      ctx.beginPath();
      ctx.roundRect(cx - 220, cy - 140, 440, 260, 16);
      ctx.fill();
      ctx.stroke();

      // Golden Runes
      ctx.fillStyle = isLight ? '#b45309' : '#ffd54f';
      ctx.font = 'bold 16px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ᚹ ᛁ ᚲ ᛏ ᛟ ᚱ ᛁ   ·   ᛊ ᛖ ᚲ ᚢ ᚱ ᛖ', cx, cy - 105);

      // Main Title
      ctx.fillStyle = isLight ? '#065f46' : '#ffffff';
      ctx.font = 'bold 26px "Outfit", "Inter", sans-serif';
      if (!isLight) {
        ctx.shadowColor = '#ffd54f';
        ctx.shadowBlur = 20;
      } else {
        ctx.shadowBlur = 0;
      }
      ctx.fillText('✦ Realm Secured ✦', cx, cy - 65);

      // Description
      const currencyLabel = getRealmCurrencyName(this.realm);
      ctx.fillStyle = isLight ? '#334155' : 'rgba(200, 240, 210, 0.85)';
      ctx.font = '500 13px "Outfit", sans-serif';
      ctx.shadowBlur = 0;
      ctx.fillText('All invading waves have been repelled by Odin\'s defense!', cx, cy - 25);
      ctx.fillText(`Victory Bonus: +500 ${currencyLabel} · Total Defeated: ${this.zombiesKilled}`, cx, cy - 5);

      // Buttons
      // 1. Next Level (if unlocked) or Play Again Button (Left)
      const nextUnlockedCity = (this.realm === 'svartalfheim' && this.city)
        ? getNextUnlockedCity(this.city)
        : null;
      const victoryLeftLabel = nextUnlockedCity ? '✦ Next Level' : `↺ ${t('play_again')}`;
      ctx.fillStyle = isLight ? '#15803d' : 'rgba(46, 125, 50, 0.85)';
      ctx.strokeStyle = isLight ? '#166534' : '#81c784';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(cx - 140, cy + 40, 130, 45, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      let leftBtnFontSize = 13;
      ctx.font = `bold ${leftBtnFontSize}px "Outfit", sans-serif`;
      while (leftBtnFontSize > 10.5 && ctx.measureText(victoryLeftLabel).width > 116) {
        leftBtnFontSize -= 0.5;
        ctx.font = `bold ${leftBtnFontSize}px "Outfit", sans-serif`;
      }
      ctx.fillText(victoryLeftLabel, cx - 75, cy + 62);

      // 2. Realms / Realm Map Button (Right)
      const victoryReturnLabel = (this.realm === 'svartalfheim' && this.city) ? t('return_to_map') : '« Realms';
      ctx.fillStyle = isLight ? '#f1f5f9' : 'rgba(38, 50, 56, 0.85)';
      ctx.strokeStyle = isLight ? '#0284c7' : 'rgba(212, 175, 55, 0.6)';
      ctx.beginPath();
      ctx.roundRect(cx + 10, cy + 40, 130, 45, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isLight ? '#0f172a' : '#e0e0e0';
      ctx.fillText(victoryReturnLabel, cx + 75, cy + 62);
    }

    ctx.restore();
  }

  private getFrostVignetteSprite(): HTMLCanvasElement {
    if (this.cachedFrostVignette) return this.cachedFrostVignette;
    const s = 160;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const vctx = c.getContext('2d')!;
    const half = s * 0.5;
    // Inner radius 76px leaves the central 108x108 square 100% transparent so drawFimbulwinterFrost can skip blitting it!
    const frostGrad = vctx.createRadialGradient(half, half, 76, half, half, Math.hypot(half, half));
    frostGrad.addColorStop(0, 'rgba(186, 230, 253, 0)');
    frostGrad.addColorStop(0.55, 'rgba(125, 211, 252, 0.14)');
    frostGrad.addColorStop(1, 'rgba(14, 116, 144, 0.34)');
    vctx.fillStyle = frostGrad;
    vctx.fillRect(0, 0, s, s);
    this.cachedFrostVignette = c;
    return c;
  }

  private drawFimbulwinterFrost(): void {
    const assessment = this.getResourceAssessment();
    const intensity = Math.min(1, Math.max(0, (assessment.empowerment - 0.75) / 4.5));
    if (intensity <= 0.02) return;

    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.save();

    // Creeping glacial rime vignette: draw ONLY the 4 non-overlapping border slices (skipping the 100%-transparent center!)
    const vig = this.getFrostVignetteSprite();
    const s = 160;
    const edgeSrc = 26; // inside [26..134]x[26..134], radial distance <= 76.3 -> alpha is 0
    const midSrc = s - edgeSrc * 2;
    const edgeW = Math.ceil((w * edgeSrc) / s);
    const edgeH = Math.ceil((h * edgeSrc) / s);
    const midH = Math.max(0, h - edgeH * 2);
    ctx.globalAlpha = intensity;
    ctx.drawImage(vig, 0, 0, s, edgeSrc, 0, 0, w, edgeH);
    ctx.drawImage(vig, 0, s - edgeSrc, s, edgeSrc, 0, h - edgeH, w, edgeH);
    if (midH > 0) {
      ctx.drawImage(vig, 0, edgeSrc, edgeSrc, midSrc, 0, edgeH, edgeW, midH);
      ctx.drawImage(vig, s - edgeSrc, edgeSrc, edgeSrc, midSrc, w - edgeW, edgeH, edgeW, midH);
    }
    ctx.globalAlpha = 1;

    // Driving leftward Fimbulwinter blizzard streaks as winter deepens
    if (intensity >= 0.18) {
      const now = this.lastTime || 0;
      const streakCount = Math.min(28, Math.floor(8 + intensity * 22));
      ctx.strokeStyle = `rgba(224, 242, 254, ${(0.12 + intensity * 0.26).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < streakCount; i++) {
        const seed = i * 137.5;
        const speed = 0.42 + (i % 5) * 0.11 + intensity * 0.35;
        const rawX = (w + 120) - ((now * speed + seed * 19) % (w + 180));
        const rawY = ((seed * 43 + now * (0.06 + (i % 3) * 0.02)) % (h + 40)) - 20;
        const len = 18 + (i % 4) * 9 + intensity * 22;
        ctx.moveTo(rawX, rawY);
        ctx.lineTo(rawX - len, rawY + len * 0.16);
      }
      ctx.stroke();
    }

    ctx.restore();
  }

  draw() {
    const ctx = this.ctx;
    
    // Apply Screen Shake if active
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      shakeX = (Math.random() - 0.5) * this.shakeMagnitude;
      shakeY = (Math.random() - 0.5) * this.shakeMagnitude;
      ctx.save();
      ctx.translate(shakeX, shakeY);
    }

    // Dynamic realm base backdrop (skipped when opaque atmosphere + castle already cover 100% of viewport)
    if (this.shakeTimer > 0 || (!this.isDwarvenWaterwayCity() && !this.isDwarvenForgeCity())) {
      ctx.fillStyle = this.getBgGradient(ctx);
      ctx.fillRect(0, 0, this.width, this.height);
    }
    
    // Draw living realm weather, mountains, and atmospheric lighting
    this.drawAtmosphere();

    this.grid.draw(ctx, this.isLightTheme);
    this.drawRightThreshold();
    this.drawCastle();
    
    for (let i = 0; i < this.valkyries.length; i++) this.valkyries[i].draw(ctx);
    for (let i = 0; i < this.defenders.length; i++) this.defenders[i].draw(ctx);
    this.drawDyingEnemies();
    for (let i = 0; i < this.attackers.length; i++) this.attackers[i].draw(ctx);
    this.drawBattleDebris();
    this.drawStatusAilments();
    for (let i = 0; i < this.projectiles.length; i++) this.projectiles[i].draw(ctx);
    this.particles.draw(ctx);
    this.drawFimbulwinterFrost();

    // Draw summoning hologram and grid hover previews
    this.drawSummoningPreview();

    // Draw floating combat numbers & Sol floaters
    this.drawFloatingTexts();

    // Draw cinematic Bifrost entrance sequence
    this.drawRealmEntranceIntro();

    // Draw incoming enemy lane call markers & wave alert banner
    this.drawIncomingLaneWarnings();
    this.drawWaveBanner();

    // Draw victory / defeat overlays
    this.drawVictoryDefeatOverlays();

    if (this.shakeTimer > 0) {
      ctx.restore();
    }
  }

  getBgGradient(ctx: CanvasRenderingContext2D): CanvasGradient {
    const isLight = this.isLightTheme;
    const currentTheme = isLight ? 'light' : 'dark';
    if (
      this.cachedBgGradient &&
      this.cachedBgTheme === currentTheme &&
      this.cachedBgWidth === this.width &&
      this.cachedBgHeight === this.height &&
      this.cachedBgRealm === this.realm &&
      this.cachedBgCity === this.city
    ) {
      return this.cachedBgGradient;
    }

    const bgGradient = ctx.createRadialGradient(
      this.width / 2, this.height / 2, 0,
      this.width / 2, this.height / 2, this.width
    );
    if (isLight) {
      if (this.realm === 'asgard') {
        bgGradient.addColorStop(0, '#fef9c3');
        bgGradient.addColorStop(1, '#fde68a');
      } else if (this.realm === 'helheim') {
        bgGradient.addColorStop(0, '#f1f5f9');
        bgGradient.addColorStop(1, '#cbd5e1');
      } else if (this.realm === 'vanaheim') {
        bgGradient.addColorStop(0, '#ecfdf5');
        bgGradient.addColorStop(1, '#a7f3d0');
      } else if (this.realm === 'jotunheim') {
        bgGradient.addColorStop(0, '#f0f9ff');
        bgGradient.addColorStop(1, '#bae6fd');
      } else if (this.isDwarvenWaterwayCity()) {
        if (this.city === 'andvaris-falls') {
          bgGradient.addColorStop(0, '#f0f9ff');
          bgGradient.addColorStop(0.5, '#e0f2fe');
          bgGradient.addColorStop(1, '#bae6fd');
        } else {
          bgGradient.addColorStop(0, '#f0fdfa');
          bgGradient.addColorStop(0.5, '#ccfbf1');
          bgGradient.addColorStop(1, '#99f6e4');
        }
      } else if (this.isDwarvenForgeCity()) {
        bgGradient.addColorStop(0, '#fffbeb');
        bgGradient.addColorStop(0.6, '#fef3c7');
        bgGradient.addColorStop(1, '#fde68a');
      } else if (this.realm === 'muspelheim') {
        bgGradient.addColorStop(0, '#fff7ed');
        bgGradient.addColorStop(1, '#fed7aa');
      } else {
        bgGradient.addColorStop(0, '#f8fafc');
        bgGradient.addColorStop(1, '#e2e8f0');
      }
    } else {
      if (this.realm === 'asgard') {
        bgGradient.addColorStop(0, '#2e2410');
        bgGradient.addColorStop(1, '#0e0b04');
      } else if (this.realm === 'helheim') {
        bgGradient.addColorStop(0, '#192730');
        bgGradient.addColorStop(1, '#05080a');
      } else if (this.realm === 'vanaheim') {
        bgGradient.addColorStop(0, '#152d1d');
        bgGradient.addColorStop(1, '#051108');
      } else if (this.realm === 'jotunheim') {
        bgGradient.addColorStop(0, '#0c2338');
        bgGradient.addColorStop(1, '#030b13');
      } else if (this.isDwarvenWaterwayCity()) {
        bgGradient.addColorStop(0, '#0d191d');
        bgGradient.addColorStop(0.5, '#081013');
        bgGradient.addColorStop(1, '#030608');
      } else if (this.isDwarvenForgeCity()) {
        bgGradient.addColorStop(0, '#1a2218');
        bgGradient.addColorStop(0.6, '#101610');
        bgGradient.addColorStop(1, '#070c07');
      } else {
        bgGradient.addColorStop(0, '#1b2838');
        bgGradient.addColorStop(1, '#0b131c');
      }
    }

    this.cachedBgGradient = bgGradient;
    this.cachedBgWidth = this.width;
    this.cachedBgHeight = this.height;
    this.cachedBgRealm = this.realm;
    this.cachedBgCity = this.city;
    this.cachedBgTheme = currentTheme;
    return bgGradient;
  }

  loop = (timestamp: number) => {
    if (this.isPaused) return;
    const deltaTime = timestamp - this.lastTime;
    this.lastTime = timestamp;

    this.update(Math.min(deltaTime, 100));
    this.draw();

    if (!this.isPaused) {
      this.animationId = requestAnimationFrame(this.loop);
    }
  }

  start() {
    this.isPaused = false;
    this.lastTime = performance.now();
    cancelAnimationFrame(this.animationId);
    this.animationId = requestAnimationFrame(this.loop);
  }
  
  resize(width: number, height: number) {
    this.grid = new Grid(width, height, this.realm, this.city);
    this.cachedBgGradient = null;
    this.cachedCastleCanvas = null;
    this.cachedAtmosKey = '';
    this.cachedAtmosBackCanvas = null;
    this.cachedAtmosFrontCanvas = null;
    this.cachedWaterwheelCanvas = null;
    this.cachedPinionCanvas = null;
    this.cachedRamReadyCanvas = null;
    this.cachedRamSpentCanvas = null;
    this.cachedRamKey = '';
    EntitySpriteCache.clear();
  }
  
  stop() {
    this.isPaused = true;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('languagechange', this.handleLanguageChange);
    window.removeEventListener('infiniteresourcessettingchanged', this.handleInfiniteResourcesSettingChange);
    window.removeEventListener('levelconfigchanged', this.handleInfiniteResourcesSettingChange);
    window.removeEventListener('difficultysettingchanged', this.handleDifficultySettingChange);
    window.removeEventListener('ragnarok-theme-changed', this.handleThemeChange);
    const sidebar = document.getElementById('sidebar');
    sidebar?.removeEventListener('click', this.handleSidebarClick);
    this.canvas.removeEventListener('mousemove', this.handleMouseMove);
    this.canvas.removeEventListener('mouseleave', this.handleMouseLeave);
    this.canvas.removeEventListener('click', this.handleCanvasClick);
    this.particles.clear();
    this.cachedCastleCanvas = null;
    this.cachedAtmosBackCanvas = null;
    this.cachedAtmosFrontCanvas = null;
    this.cachedWaterwheelCanvas = null;
    this.cachedPinionCanvas = null;
    this.cachedRamReadyCanvas = null;
    this.cachedRamSpentCanvas = null;
    this.cachedRamKey = '';
    this.cachedFrostVignette = null;
    this.cachedGlowSprites.clear();
    this.cachedStreamSprites.clear();
    this.cachedFloaterStamps.clear();
    this.cachedMoteSprites.clear();
    this.sidebarUnitCardEls = [];
    EntitySpriteCache.clear();
    cancelAnimationFrame(this.animationId);
  }
}
