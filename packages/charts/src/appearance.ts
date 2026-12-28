import type { ComponentSize, Palette } from '@loie-ui/react'
import type { ChartPreset } from './types.js'

type Colors = readonly [paper: string, text: string, muted: string, ...series: string[]]

// Each palette is foreground-on-paper, including the tooltip and the chart's empty state.
const palettes: Record<Exclude<ChartPreset, 'theme'>, { light: Colors; dark: Colors }> = {
  cute: {
    light: [
      '#fff6fa',
      '#55294b',
      '#795467',
      '#c5387c',
      '#525bc8',
      '#138780',
      '#b55a27',
      '#9144a0',
      '#497f20',
    ],
    dark: [
      '#301d35',
      '#ffeaf5',
      '#e8bfd6',
      '#ff94c1',
      '#9ec5ff',
      '#77edd0',
      '#ffbf83',
      '#d8a3ff',
      '#c4ed79',
    ],
  },
  geek: {
    light: [
      '#f0f9fc',
      '#082d41',
      '#365568',
      '#007b86',
      '#7941cf',
      '#bf4b22',
      '#356ac1',
      '#317807',
      '#bf2271',
    ],
    dark: [
      '#091928',
      '#e1fbff',
      '#99becb',
      '#45ebde',
      '#b798ff',
      '#ff955a',
      '#68bfff',
      '#b9ff59',
      '#ff78c2',
    ],
  },
  minimal: {
    light: [
      '#ffffff',
      '#16181d',
      '#545961',
      '#1e232d',
      '#717983',
      '#2858af',
      '#875121',
      '#347266',
      '#854e82',
    ],
    dark: [
      '#171819',
      '#f7f7f7',
      '#b7bbc0',
      '#f5f6f7',
      '#959ca5',
      '#8eb8ff',
      '#eeb775',
      '#80d6bd',
      '#e8ace4',
    ],
  },
  ink: {
    light: [
      '#faf8f1',
      '#1f2e29',
      '#535f59',
      '#243e3b',
      '#b24430',
      '#68827a',
      '#876725',
      '#4a647c',
      '#734057',
    ],
    dark: [
      '#182421',
      '#f3efe1',
      '#b8c4b6',
      '#e6e1cb',
      '#ff8773',
      '#8eb4a5',
      '#dbc077',
      '#9fbfd7',
      '#e599b5',
    ],
  },
  retro: {
    light: [
      '#fff3d8',
      '#3e3026',
      '#705446',
      '#b03d21',
      '#116b6d',
      '#a56d09',
      '#47417d',
      '#677121',
      '#952d57',
    ],
    dark: [
      '#31261f',
      '#fff4d3',
      '#e7c39c',
      '#ff8057',
      '#66d5cb',
      '#ffc54c',
      '#beb7ff',
      '#c7d866',
      '#ff85af',
    ],
  },
}

const sans = 'system-ui, "PingFang SC", sans-serif'
const mono = 'ui-monospace, "SFMono-Regular", Consolas, monospace'
const serif = 'Georgia, "Songti SC", "STSong", serif'
const looks = {
  theme: { font: sans, symbol: 'circle', line: 2.5, smooth: 0.2, radius: 5, rule: 'dashed' },
  cute: {
    font: 'ui-rounded, "Hiragino Maru Gothic ProN", ' + sans,
    symbol: 'emptyCircle',
    line: 3.5,
    smooth: 0.36,
    radius: 14,
    rule: 'dotted',
  },
  geek: { font: mono, symbol: 'rect', line: 2, smooth: 0, radius: 0, rule: 'solid' },
  minimal: { font: sans, symbol: 'circle', line: 2, smooth: 0, radius: 1, rule: 'solid' },
  ink: { font: serif, symbol: 'circle', line: 3, smooth: 0.33, radius: 2, rule: 'dashed' },
  retro: {
    font: '"Courier New", ' + mono,
    symbol: 'diamond',
    line: 3,
    smooth: 0,
    radius: 2,
    rule: 'dotted',
  },
} as const

// Normalize only opaque, literal colours. Parsing is the same on the server
// and client, without asking CSS or a canvas to resolve arbitrary input.
function opaque(value: string) {
  if (typeof value !== 'string' || value.length > 64) return
  const source = value.trim()
  if (/^#[\da-f]{6}$/i.test(source)) return source.toLowerCase()
  if (/^#[\da-f]{3}$/i.test(source)) return source.replace(/[\da-f]/gi, '$&$&').toLowerCase()
  const rgb =
    /^rgba?\(\s*(\d{1,3})(?:\s*,\s*|\s+)(\d{1,3})(?:\s*,\s*|\s+)(\d{1,3})(?:\s*[,/]\s*1(?:\.0+)?)?\s*\)$/i.exec(
      source,
    )
  if (!rgb) return
  const channels = rgb.slice(1).map(Number)
  if (channels.some((v) => v > 255)) return
  return '#' + channels.map((v) => v.toString(16).padStart(2, '0')).join('')
}

function luminance(color: string) {
  const channel = (i: number) => {
    const c = Number.parseInt(color.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
}

function themeColors(tokens: Palette, dark: boolean): Colors {
  const { primary, accent, gold, success, danger, focus } = tokens
  const surface = opaque(tokens.surface) ?? palettes.minimal[dark ? 'dark' : 'light'][0]
  const text = opaque(tokens.text)
  const muted = opaque(tokens.muted)
  const background = luminance(surface)
  const readable = (value: string, ratio: number) => {
    const front = luminance(value)
    return (Math.max(front, background) + 0.05) / (Math.min(front, background) + 0.05) >= ratio
  }
  const ink = text && readable(text, 4.5) ? text : background > 0.179 ? '#000000' : '#ffffff'
  const colors = [
    primary,
    gold,
    success,
    danger,
    focus,
    accent,
    ...palettes.geek[dark ? 'dark' : 'light'].slice(3),
  ]
  const series = [
    ...new Set(colors.map(opaque).filter((color): color is string => !!color && readable(color, 3))),
  ]
  return [surface, ink, muted && readable(muted, 4.5) ? muted : ink, ...(series.length ? series : [ink])]
}

export function appearance(preset: ChartPreset, tokens: Palette, dark: boolean, size: ComponentSize) {
  const [paper, text, muted, ...colors] =
    preset === 'theme' ? themeColors(tokens, dark) : palettes[preset][dark ? 'dark' : 'light']
  const look = looks[preset]
  return {
    ...look,
    preset,
    dark,
    paper,
    text,
    muted,
    colors,
    radius:
      preset === 'theme' ? Math.min(12, Math.max(0, (parseFloat(tokens.radius) || 0) / 2)) : look.radius,
    fontSize: size === 'small' ? 11 : size === 'large' ? 14 : 12,
    color: (index: number) => colors[index % colors.length],
  }
}

export type Appearance = ReturnType<typeof appearance>
