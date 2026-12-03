import { getDifficultyLevel, getNextUnlockedCity } from '@/config'
import { getRealmCurrencyName } from '@/data'
import { t } from '@/i18n'
import type { GameState } from '@/types'

interface RealmCrestMeta {
  title: string
  subtitle: string
  runes: string
  color: string
  lightColor: string
}

const REALM_CREST_INFO: Record<string, RealmCrestMeta> = {
  jotunheim: {
    title: 'Jötunheim',
    subtitle: 'Realm of the Frost Giants',
    runes: 'ᚦ ᛟ ᛏ ᚢ ᚾ ᚺ ᛖ ᛁ ᛗ',
    color: '#00e5ff',
    lightColor: '#0284c7',
  },
  asgard: {
    title: 'Asgard',
    subtitle: 'Realm of the Aesir Gods',
    runes: 'ᚨ ᛊ ᚷ ᚨ ᚱ ᛞ',
    color: '#ffd54f',
    lightColor: '#b45309',
  },
  helheim: {
    title: 'Helheim',
    subtitle: 'Realm of the Dead',
    runes: 'ᚺ ᛖ ᛚ ᚺ ᛖ ᛁ ᛗ',
    color: '#607d8b',
    lightColor: '#475569',
  },
  vanaheim: {
    title: 'Vanaheim',
    subtitle: 'Realm of the Vanir Gods',
    runes: 'ᚹ ᚨ ᚾ ᚨ ᚺ ᛖ ᛁ ᛗ',
    color: '#66bb6a',
    lightColor: '#15803d',
  },
  midgard: {
    title: 'Midgard',
    subtitle: 'Realm of Mortals',
    runes: 'ᛗ ᛁ ᛞ ᚷ ᚨ ᚱ ᛞ',
    color: '#81c784',
    lightColor: '#0369a1',
  },
  alfheim: {
    title: 'Alfheim',
    subtitle: 'Realm of Light Elves',
    runes: 'ᛉ ᛚ ᚠ ᚺ ᛖ ᛁ ᛗ',
    color: '#ff80ab',
    lightColor: '#be185d',
  },
  svartalfheim: {
    title: 'Svartalfheim',
    subtitle: 'Realm of Dwarves',
    runes: 'ᚲ ᚹ ᚨ ᚱ ᛏ ᚨ ᛚ ᚠ',
    color: '#ffb300',
    lightColor: '#c2410c',
  },
  niflheim: {
    title: 'Niflheim',
    subtitle: 'Realm of Ice and Mist',
    runes: 'ᛁ ᚠ ᛚ ᚺ ᛖ ᛁ ᛗ',
    color: '#b2ebf2',
    lightColor: '#0e7490',
  },
  muspelheim: {
    title: 'Muspelheim',
    subtitle: 'Realm of Fire',
    runes: 'ᛊ ᚢ ᛊ ᛈ ᛖ ᛚ ᚺ',
    color: '#ff3d00',
    lightColor: '#b91c1c',
  },
}

const DWARVEN_CITY_META: Record<
  string,
  { chapterKey: string; runes: string; color: string; lightColor: string }
> = {
  'althjofs-wheel': {
    chapterKey: 'prologue',
    runes: 'ᚨ ᛚ ᛏ   ·   ᚲ ᚨ ᚾ ᚨ ᛚ',
    color: '#14b8a6',
    lightColor: '#0f766e',
  },
  'andvaris-falls': {
    chapterKey: 'chapter_ii',
    runes: 'ᚨ ᚾ ᛞ ᚹ ᚨ ᚱ ᛁ ᛊ   ·   ᚠ ᚨ ᛚ ᛚ',
    color: '#38bdf8',
    lightColor: '#0284c7',
  },
  'ivaldis-workshop': {
    chapterKey: 'chapter_iii',
    runes: 'ᛁ ᚹ ᚨ ᛚ ᛞ ᛁ   ·   ᛊ ᛗ ᛁ ᛞ',
    color: '#f59e0b',
    lightColor: '#b45309',
  },
  'jarnsmida-quarry': {
    chapterKey: 'chapter_iv',
    runes: 'ᛃ ᚨ ᚱ ᚾ ᛊ ᛗ ᛁ ᛞ ᚨ',
    color: '#fb923c',
    lightColor: '#c2410c',
  },
  'dvalins-depths': {
    chapterKey: 'chapter_v',
    runes: 'ᛞ ᚹ ᚨ ᛚ ᛁ ᚾ ᛊ   ·   ᛞ ᛖ ᛈ',
    color: '#c084fc',
    lightColor: '#7e22ce',
  },
  'sindris-forge': {
    chapterKey: 'chapter_vi',
    runes: 'ᛊ ᛁ ᚾ ᛞ ᚱ ᛁ ᛊ   ·   ᚠ ᛟ ᚱ ᚷ ᛖ',
    color: '#f97316',
    lightColor: '#c2410c',
  },
  nidavellir: {
    chapterKey: 'chapter_vii',
    runes: 'ᚾ ᛁ ᛞ ᚨ ᚹ ᛖ ᛚ ᛚ ᛁ ᚱ',
    color: '#ffaa00',
    lightColor: '#b45309',
  },
}

export function drawRealmEntranceIntro(
  ctx: CanvasRenderingContext2D,
  opts: {
    realmEntranceTimer: number
    width: number
    height: number
    realm: string
    city?: string
  },
): void {
  const { realmEntranceTimer, width: w, height: h, realm, city } = opts
  if (realmEntranceTimer <= 0) {
    return
  }

  const progress = (2.8 - realmEntranceTimer) / 2.8
  const isLight = typeof document !== 'undefined' && document.body?.dataset.activeTheme === 'light'

  let alpha = 1.0
  if (progress < 0.2) {
    alpha = progress / 0.2
  } else if (progress > 0.7) {
    alpha = (1 - progress) / 0.3
  }

  ctx.save()
  if (progress < 0.35) {
    const flashAlpha = (1 - progress / 0.35) * 0.75
    const fGrad = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.85)
    fGrad.addColorStop(0, `rgba(255, 255, 255, ${flashAlpha})`)
    fGrad.addColorStop(
      0.4,
      isLight
        ? `rgba(56, 189, 248, ${flashAlpha * 0.45})`
        : `rgba(0, 229, 255, ${flashAlpha * 0.65})`,
    )
    fGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = fGrad
    ctx.fillRect(0, 0, w, h)
  }

  const info: RealmCrestMeta = { ...(REALM_CREST_INFO[realm] || REALM_CREST_INFO.midgard) }
  if (city) {
    const locKey = `loc_${city.replace(/-/g, '_')}_name`
    const subKey = `loc_${city.replace(/-/g, '_')}_sub`
    const transName = t(locKey)
    const transSub = t(subKey)
    const resolvedName =
      transName !== locKey
        ? transName
        : city.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    const resolvedSub = transSub !== subKey ? transSub : info.subtitle

    const dMeta = DWARVEN_CITY_META[city]
    if (dMeta) {
      const chapLabel = t(dMeta.chapterKey)
      info.title = resolvedName
      info.subtitle = `${chapLabel} · ${resolvedSub}`
      info.runes = dMeta.runes
      info.color = dMeta.color
      info.lightColor = dMeta.lightColor
    } else {
      info.title = `${info.title} · ${resolvedName}`
    }
  }

  const accentColor = isLight ? info.lightColor : info.color
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha))
  const cx = w / 2 + 100
  const cy = h / 2 - 30

  ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(0, 0, 0, 0.45)'
  ctx.beginPath()
  ctx.roundRect(cx - 246, cy - 68, 492, 140, 18)
  ctx.fill()

  ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.94)' : 'rgba(10, 14, 20, 0.90)'
  ctx.beginPath()
  ctx.roundRect(cx - 240, cy - 65, 480, 130, 14)
  ctx.fill()
  ctx.save()
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha)) * (isLight ? 0.2 : 0.34)
  ctx.strokeStyle = accentColor
  ctx.lineWidth = 10
  ctx.stroke()
  ctx.restore()
  ctx.strokeStyle = accentColor
  ctx.lineWidth = 2.5
  ctx.stroke()

  ctx.fillStyle = accentColor
  ctx.font = 'bold 16px serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(info.runes, cx, cy - 35)

  ctx.fillStyle = isLight ? '#0f172a' : '#ffffff'
  ctx.font = 'bold 30px "Outfit", "Inter", sans-serif'
  ctx.fillText(`✦ ${info.title} ✦`, cx, cy + 2)

  ctx.fillStyle = isLight ? '#475569' : 'rgba(220, 235, 250, 0.9)'
  ctx.font = '700 12px "Outfit", "Inter", sans-serif'
  ctx.letterSpacing = '2px'
  ctx.fillText(info.subtitle, cx, cy + 36)

  ctx.restore()
}

export function drawVictoryDefeatOverlays(
  ctx: CanvasRenderingContext2D,
  opts: {
    gameState: GameState
    width: number
    height: number
    realm: string
    city?: string
    currentWave: number
    zombiesKilled: number
  },
): void {
  const { gameState, width: w, height: h, realm, city, currentWave, zombiesKilled } = opts
  if (gameState === 'playing') {
    return
  }

  const cx = w / 2
  const cy = h / 2
  const isLight = typeof document !== 'undefined' && document.body?.dataset.activeTheme === 'light'

  ctx.save()
  if (gameState === 'defeat') {
    const defGrad = ctx.createRadialGradient(cx, cy, 50, cx, cy, w * 0.7)
    if (isLight) {
      defGrad.addColorStop(0, 'rgba(224, 242, 254, 0.78)')
      defGrad.addColorStop(1, 'rgba(30, 41, 59, 0.72)')
    } else {
      defGrad.addColorStop(0, 'rgba(18, 28, 44, 0.88)')
      defGrad.addColorStop(1, 'rgba(4, 10, 20, 0.96)')
    }
    ctx.fillStyle = defGrad
    ctx.fillRect(0, 0, w, h)

    ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.97)' : 'rgba(12, 19, 30, 0.96)'
    ctx.strokeStyle = isLight ? '#0284c7' : '#38bdf8'
    ctx.lineWidth = 3
    ctx.shadowColor = isLight ? 'rgba(2, 132, 199, 0.35)' : 'rgba(56, 189, 248, 0.55)'
    ctx.shadowBlur = 35
    ctx.beginPath()
    ctx.roundRect(cx - 220, cy - 140, 440, 260, 16)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = isLight ? '#0369a1' : '#7dd3fc'
    ctx.font = 'bold 15px serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowBlur = 0
    ctx.fillText('ᚠ ᛁ ᛗ ᛒ ᚢ ᛚ ᚹ ᛁ ᚾ ᛏ ᛖ ᚱ   ·   ᚱ ᚨ ᚷ ᚾ ᚨ ᚱ ᛟ ᚲ', cx, cy - 105)

    const defeatTitle = t('defeat_title')
    ctx.fillStyle = isLight ? '#0f172a' : '#f8fafc'
    let titleSize = 24
    ctx.font = `bold ${titleSize}px "Outfit", "Inter", sans-serif`
    while (titleSize > 16 && ctx.measureText(defeatTitle).width > 404) {
      titleSize -= 0.5
      ctx.font = `bold ${titleSize}px "Outfit", "Inter", sans-serif`
    }
    if (!isLight) {
      ctx.shadowColor = '#0284c7'
      ctx.shadowBlur = 18
    } else {
      ctx.shadowBlur = 0
    }
    ctx.fillText(defeatTitle, cx, cy - 65)

    const subLine = t('defeat_winter_sub')
    const statsLine = t('defeat_stats')
      .replace('{waves}', Math.max(1, currentWave).toString())
      .replace('{kills}', zombiesKilled.toString())

    ctx.fillStyle = isLight ? '#334155' : 'rgba(203, 228, 245, 0.9)'
    ctx.shadowBlur = 0
    let subSize = 13
    ctx.font = `500 ${subSize}px "Outfit", sans-serif`
    while (subSize > 10.5 && ctx.measureText(subLine).width > 406) {
      subSize -= 0.5
      ctx.font = `500 ${subSize}px "Outfit", sans-serif`
    }
    ctx.fillText(subLine, cx, cy - 26)

    ctx.fillStyle = isLight ? '#0369a1' : '#bae6fd'
    ctx.font = 'bold 13px "Outfit", sans-serif'
    ctx.fillText(statsLine, cx, cy - 3)

    const diffId = getDifficultyLevel()
    const diffKey =
      diffId === 'extra_hard'
        ? 'difficultyExtraHard'
        : diffId === 'hard'
          ? 'difficultyHard'
          : diffId === 'easy'
            ? 'difficultyEasy'
            : 'difficultyNormal'
    const diffLine = t('difficultyBadge').replace('{difficulty}', t(diffKey))
    ctx.fillStyle = isLight ? '#475569' : 'rgba(148, 163, 184, 0.95)'
    ctx.font = '600 12px "Outfit", sans-serif'
    ctx.fillText(diffLine, cx, cy + 17)

    ctx.fillStyle = isLight ? '#dc2626' : 'rgba(183, 28, 28, 0.85)'
    ctx.strokeStyle = isLight ? '#b91c1c' : '#ff5252'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.roundRect(cx - 140, cy + 40, 130, 45, 8)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 13px "Outfit", sans-serif'
    ctx.fillText('↺ Retry', cx - 75, cy + 62)

    const defeatReturnLabel = realm === 'svartalfheim' && city ? t('return_to_map') : '« Realms'
    ctx.fillStyle = isLight ? '#f1f5f9' : 'rgba(38, 50, 56, 0.85)'
    ctx.strokeStyle = isLight ? '#0284c7' : 'rgba(212, 175, 55, 0.6)'
    ctx.beginPath()
    ctx.roundRect(cx + 10, cy + 40, 130, 45, 8)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = isLight ? '#0f172a' : '#e0e0e0'
    ctx.fillText(defeatReturnLabel, cx + 75, cy + 62)
  } else if (gameState === 'victory') {
    const vicGrad = ctx.createRadialGradient(cx, cy, 50, cx, cy, w * 0.7)
    if (isLight) {
      vicGrad.addColorStop(0, 'rgba(254, 243, 199, 0.75)')
      vicGrad.addColorStop(1, 'rgba(6, 78, 59, 0.6)')
    } else {
      vicGrad.addColorStop(0, 'rgba(20, 35, 20, 0.85)')
      vicGrad.addColorStop(1, 'rgba(4, 12, 6, 0.95)')
    }
    ctx.fillStyle = vicGrad
    ctx.fillRect(0, 0, w, h)

    ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.97)' : 'rgba(15, 24, 20, 0.96)'
    ctx.strokeStyle = isLight ? '#d97706' : '#ffd54f'
    ctx.lineWidth = 3
    ctx.shadowColor = isLight ? 'rgba(217, 119, 6, 0.35)' : '#ffb300'
    ctx.shadowBlur = 35
    ctx.beginPath()
    ctx.roundRect(cx - 220, cy - 140, 440, 260, 16)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = isLight ? '#b45309' : '#ffd54f'
    ctx.font = 'bold 16px serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('ᚹ ᛁ ᚲ ᛏ ᛟ ᚱ ᛁ   ·   ᛊ ᛖ ᚲ ᚢ ᚱ ᛖ', cx, cy - 105)

    ctx.fillStyle = isLight ? '#065f46' : '#ffffff'
    ctx.font = 'bold 26px "Outfit", "Inter", sans-serif'
    if (!isLight) {
      ctx.shadowColor = '#ffd54f'
      ctx.shadowBlur = 20
    } else {
      ctx.shadowBlur = 0
    }
    ctx.fillText('✦ Realm Secured ✦', cx, cy - 65)

    const currencyLabel = getRealmCurrencyName(realm)
    ctx.fillStyle = isLight ? '#334155' : 'rgba(200, 240, 210, 0.85)'
    ctx.font = '500 13px "Outfit", sans-serif'
    ctx.shadowBlur = 0
    ctx.fillText("All invading waves have been repelled by Odin's defense!", cx, cy - 25)
    ctx.fillText(
      `Victory Bonus: +500 ${currencyLabel} · Total Defeated: ${zombiesKilled}`,
      cx,
      cy - 5,
    )

    const nextUnlockedCity = realm === 'svartalfheim' && city ? getNextUnlockedCity(city) : null
    const victoryLeftLabel = nextUnlockedCity ? '✦ Next Level' : `↺ ${t('play_again')}`
    ctx.fillStyle = isLight ? '#15803d' : 'rgba(46, 125, 50, 0.85)'
    ctx.strokeStyle = isLight ? '#166534' : '#81c784'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.roundRect(cx - 140, cy + 40, 130, 45, 8)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    let leftBtnFontSize = 13
    ctx.font = `bold ${leftBtnFontSize}px "Outfit", sans-serif`
    while (leftBtnFontSize > 10.5 && ctx.measureText(victoryLeftLabel).width > 116) {
      leftBtnFontSize -= 0.5
      ctx.font = `bold ${leftBtnFontSize}px "Outfit", sans-serif`
    }
    ctx.fillText(victoryLeftLabel, cx - 75, cy + 62)

    const victoryReturnLabel = realm === 'svartalfheim' && city ? t('return_to_map') : '« Realms'
    ctx.fillStyle = isLight ? '#f1f5f9' : 'rgba(38, 50, 56, 0.85)'
    ctx.strokeStyle = isLight ? '#0284c7' : 'rgba(212, 175, 55, 0.6)'
    ctx.beginPath()
    ctx.roundRect(cx + 10, cy + 40, 130, 45, 8)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = isLight ? '#0f172a' : '#e0e0e0'
    ctx.fillText(victoryReturnLabel, cx + 75, cy + 62)
  }

  ctx.restore()
}
