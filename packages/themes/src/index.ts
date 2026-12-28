import { extensionNames, extensionData } from './extensions'

const illustratedThemes = [
  'clover',
  'lyre',
  'amber',
  'cloudbell',
  'sakura',
  'verdant',
  'thunder',
  'tide',
] as const
// Keep the historical picker order. Neutral is a built-in, not a character.
export const builtinThemeNames = [...illustratedThemes, 'neutral'] as const
export const themeNames = [...illustratedThemes, ...extensionNames, 'neutral'] as const
export type BuiltinThemeName = (typeof builtinThemeNames)[number]
export type ThemeName = (typeof themeNames)[number]
export type Mode = 'light' | 'dark' | 'system'
export type Palette = {
  primary: string
  text: string
  muted: string
  bg: string
  surface: string
  line: string
  soft: string
  gold: string
  radius: string
  'on-primary': string
  success: string
  danger: string
  focus: string
  accent: string
}
function colors(
  primary: string,
  text: string,
  muted: string,
  bg: string,
  surface: string,
  line: string,
  soft: string,
  gold: string,
  radius: string,
  accent: string,
  dark = false,
  onPrimary = '#fff',
): Palette {
  return {
    primary,
    text,
    muted,
    bg,
    surface,
    line,
    soft,
    gold,
    radius,
    accent,
    'on-primary': onPrimary,
    success: dark ? '#c0e592' : '#41661b',
    danger: dark ? '#ffa4a4' : '#ac243b',
    focus: dark ? '#94d6ff' : '#0868b2',
  }
}
export interface ThemePack {
  id: string
  /** Predefined shape from a validated character manifest. No CSS or drawing instructions. */
  motif?: 'wave' | 'wing' | 'spark' | 'leaf'
  labels: readonly [string, string]
  light: Palette
  dark: Palette
  gem: readonly [string, string, string]
  frame: string
  glyph: string
  nib: string
  charm: string
  trail: readonly [number, number, number]
  effect: 'leaf' | 'feather' | 'ginkgo' | 'crystal' | 'petal' | 'bubble' | 'firefly'
  art?: 'svg' | 'png'
}
export const themePacks: Readonly<Record<string, ThemePack | undefined>> = extensionData
export function themeArtwork(id: ThemeName, mode: 'light' | 'dark' = 'light') {
  if (id === 'neutral') return './art/neutral' + (mode === 'dark' ? '-night' : '') + '.svg'
  const pack = themePacks[id]
  if (pack) return './art/extensions/' + id + '/' + (mode === 'dark' ? 'night' : 'day') + '.' + pack.art
  return './art/' + id + (mode === 'dark' ? '-night' : '') + '.svg'
}

const baseThemes: Record<BuiltinThemeName, { light: Palette; dark: Palette }> = {
  neutral: {
    light: {
      primary: '#2754aa',
      text: '#17283d',
      muted: '#475d73',
      bg: '#f3f6fa',
      surface: '#ffffff',
      line: '#8191a6',
      soft: '#e1ebfa',
      gold: '#586e89',
      radius: '8px',
      accent: '#345ea9',
      'on-primary': '#ffffff',
      success: '#156340',
      danger: '#a52638',
      focus: '#1b52b8',
    },
    dark: {
      primary: '#9ebfff',
      text: '#eaf0fa',
      muted: '#b5c2da',
      bg: '#101721',
      surface: '#192433',
      line: '#6e809b',
      soft: '#253854',
      gold: '#adc1e0',
      radius: '8px',
      accent: '#96b9f4',
      'on-primary': '#14253d',
      success: '#7bdbb1',
      danger: '#ffabb7',
      focus: '#a9c8ff',
    },
  },
  clover: {
    light: colors(
      '#b52b22',
      '#371e14',
      '#775748',
      '#fff4e6',
      '#fffaf2',
      '#c89e81',
      '#ffdfd3',
      '#a76a26',
      '13px',
      '#e66541',
    ),
    dark: colors(
      '#b82a22',
      '#fff1df',
      '#e0bfab',
      '#1b1010',
      '#2b1917',
      '#91634d',
      '#522420',
      '#e2b069',
      '13px',
      '#fc8660',
      true,
    ),
  },
  lyre: {
    light: colors(
      '#006b59',
      '#133831',
      '#436861',
      '#eaf8f3',
      '#fbfffb',
      '#8bb6a8',
      '#d0f4e8',
      '#9c7628',
      '18px',
      '#00a38a',
    ),
    dark: colors(
      '#006d58',
      '#e9fff7',
      '#abd2c7',
      '#071e1d',
      '#0c2928',
      '#50877b',
      '#094a42',
      '#ecca77',
      '18px',
      '#50d2af',
      true,
    ),
  },
  amber: {
    light: colors(
      '#78380e',
      '#2d1a0d',
      '#775640',
      '#f6ecda',
      '#fffaf0',
      '#bc9466',
      '#f9e4bf',
      '#94601c',
      '3px',
      '#d58612',
    ),
    dark: colors(
      '#f7bc51',
      '#fff2dc',
      '#d0bda4',
      '#100f11',
      '#1d1917',
      '#82633c',
      '#46311d',
      '#f4bf65',
      '3px',
      '#ffbd44',
      true,
      '#241701',
    ),
  },
  cloudbell: {
    light: colors(
      '#394b9e',
      '#1a2445',
      '#52628c',
      '#edf1ff',
      '#f9fbff',
      '#a2b0d6',
      '#dce7ff',
      '#ac7f32',
      '16px',
      '#758bd6',
    ),
    dark: colors(
      '#4355bc',
      '#f2f5ff',
      '#c3c9eb',
      '#0d1228',
      '#161e40',
      '#6676a9',
      '#28376a',
      '#ebc67b',
      '16px',
      '#9dbaff',
      true,
    ),
  },
  sakura: {
    light: colors(
      '#224996',
      '#152449',
      '#506280',
      '#eef5ff',
      '#fefeff',
      '#99b0de',
      '#e0ebff',
      '#b87337',
      '6px',
      '#ce426d',
    ),
    dark: colors(
      '#2155bb',
      '#f4f7ff',
      '#b6c6e6',
      '#0a1126',
      '#111d38',
      '#607fae',
      '#203867',
      '#edc580',
      '6px',
      '#ff94b1',
      true,
    ),
  },
  verdant: {
    light: colors(
      '#32651f',
      '#202f16',
      '#526440',
      '#f2f6df',
      '#fffff5',
      '#a1b681',
      '#e4f2c3',
      '#865b17',
      '16px',
      '#639329',
    ),
    dark: colors(
      '#a8d961',
      '#f2fadc',
      '#c3d4a8',
      '#101c13',
      '#1c2c1e',
      '#6b8a58',
      '#30472b',
      '#ecd48a',
      '16px',
      '#a9d962',
      true,
      '#16290b',
    ),
  },
  thunder: {
    light: colors(
      '#5a3499',
      '#281d43',
      '#67587e',
      '#f2edfc',
      '#fdfaff',
      '#b4a0d9',
      '#eadfff',
      '#8b5a27',
      '8px',
      '#8554cf',
    ),
    dark: colors(
      '#c4a3ff',
      '#f7f1ff',
      '#d0bee9',
      '#130f29',
      '#231c41',
      '#8066b1',
      '#3e2c67',
      '#fed29a',
      '8px',
      '#c39cff',
      true,
      '#281047',
    ),
  },
  tide: {
    light: colors(
      '#10518d',
      '#0f2b47',
      '#485f79',
      '#e7f5fc',
      '#f9fdff',
      '#88aec6',
      '#d4ecfa',
      '#805914',
      '12px',
      '#0176ad',
    ),
    dark: colors(
      '#69cef5',
      '#ebfaff',
      '#abcde3',
      '#06152a',
      '#092342',
      '#457fa1',
      '#103e63',
      '#f5d690',
      '12px',
      '#5ac9fb',
      true,
      '#07213f',
    ),
  },
}
const baseLabels: Record<BuiltinThemeName, [string, string]> = {
  neutral: ['中性', 'Neutral'],
  clover: ['四叶绯红', 'Clover'],
  lyre: ['风吟青羽', 'Lyre'],
  amber: ['玄岩琥珀', 'Amber'],
  cloudbell: ['云海清铃', 'Cloudbell'],
  sakura: ['樱色来信', 'Sakura'],
  verdant: ['森境新芽', 'Verdant'],
  thunder: ['霆光紫翎', 'Thunder'],
  tide: ['潮汐剧场', 'Tide'],
}

// Pair the compiler's typed names with total maps. The theme definitions stay
// outside the UI entrypoint, which never needs to know individual pack IDs.
export const themes: Record<ThemeName, { light: Palette; dark: Palette }> = Object.assign(
  {},
  baseThemes,
  Object.fromEntries(
    Object.entries(themePacks).map(([id, p]) => [id, { light: p!.light, dark: p!.dark }]),
  ),
) as Record<ThemeName, { light: Palette; dark: Palette }>
export const themeLabels: Record<ThemeName, [string, string]> = {
  ...baseLabels,
  ...Object.fromEntries(Object.entries(themePacks).map(([id, p]) => [id, [...p!.labels]])),
} as Record<ThemeName, [string, string]>
