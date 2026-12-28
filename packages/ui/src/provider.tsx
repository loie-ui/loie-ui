import {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
  type CSSProperties,
  type HTMLAttributes,
} from 'react'
import {
  themes,
  themePacks,
  type ThemePack,
  type ThemeName,
  type Mode,
  type Palette,
} from '@loie-ui/themes'
import { legible } from './legible'
export {
  themeNames,
  themePacks,
  themeArtwork,
  type ThemePack,
  themeLabels,
  themes,
  type ThemeName,
  type Mode,
  type Palette,
} from '@loie-ui/themes'
export type ComponentSize = 'small' | 'medium' | 'large'
export type LocaleCode = 'zh-CN' | 'en-US' | (string & {})
export interface ThemeProviderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'translate'> {
  size?: ComponentSize
  theme?: ThemeName
  /** Generated local pack. Takes precedence over theme. */
  pack?: ThemePack
  mode?: Mode
  locale?: LocaleCode
  tokens?: Partial<Palette>
  messages?: Readonly<Record<string, string>>
}
const prefersDark = '(prefers-color-scheme: dark)'
const screens = new WeakMap<Window, MediaQueryList>()
function getScreen() {
  if (typeof window === 'undefined' || !window.matchMedia) return
  let query = screens.get(window)
  if (!query) {
    query = window.matchMedia(prefersDark)
    screens.set(window, query)
  }
  return query
}
function listen(change: () => void) {
  const query = getScreen()
  query?.addEventListener('change', change)
  return () => query?.removeEventListener('change', change)
}
const noop = () => () => {}
const readDark = () => getScreen()?.matches ?? false
const light = () => false
function createTheme(
  theme: ThemeName,
  mode: Mode,
  dark: boolean,
  locale: LocaleCode,
  messages: Readonly<Record<string, string>>,
  overrides: Partial<Palette>,
  dir: string,
  size: ComponentSize = 'medium',
  pack?: ThemePack,
) {
  const resolvedMode = mode === 'system' ? (dark ? 'dark' : 'light') : mode
  // A generic two-string tuple also accepts ...option.label when an as-const
  // options list produces a union of distinct bilingual label pairs.
  const t: <Pair extends [zh: string, en: string]>(...pair: Pair) => string = (zh, en) =>
    Object.hasOwn(messages, en) && typeof messages[en] === 'string'
      ? messages[en]
      : /^zh\b/i.test(locale)
        ? zh
        : en
  const number = (value: number, options?: Intl.NumberFormatOptions) =>
    new Intl.NumberFormat(locale, options).format(value)
  const date = (value: Date | number, options?: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, options).format(value)
  const design = pack ?? themePacks[theme]
  // Only host-owned presets can supply decoration. The actual pack still
  // owns its palette, labels and identity, even if a material is shared.
  const material: 'wave' | 'wing' | undefined =
    design?.motif === 'wave' || (!design && theme === 'tide')
      ? 'wave'
      : (design?.motif === 'wing' || design === themePacks.glowpost) && themePacks.glowpost
        ? 'wing'
        : undefined
  const emblem = material === 'wave' ? undefined : material === 'wing' ? themePacks.glowpost : design
  const tokens = { ...(design ?? themes[theme])[resolvedMode], ...overrides }
  return {
    theme,
    pack: design,
    themeId: design?.id ?? theme,
    material,
    emblem,
    size,
    mode,
    resolvedMode,
    locale,
    dir,
    tokens,
    messages,
    overrides,
    t,
    number,
    date,
  }
}
const Context = createContext(createTheme('neutral', 'light', false, 'zh-CN', {}, {}, 'ltr'))
export const useTheme = () => useContext(Context)
export const useI18n = useTheme
export function ThemeProvider({
  theme,
  pack,
  size,
  mode,
  locale,
  messages,
  tokens,
  dir,
  className = '',
  style,
  children,
  ...rest
}: ThemeProviderProps) {
  const p = useTheme()
  const m = mode ?? p.mode
  const dark = useSyncExternalStore(
    m === 'system' ? listen : noop,
    m === 'system' ? readDark : light,
    light,
  )
  const value = useMemo(
    () =>
      createTheme(
        theme ?? p.theme,
        m,
        dark,
        locale ?? p.locale,
        { ...(locale && locale !== p.locale ? {} : p.messages), ...messages },
        { ...p.overrides, ...tokens },
        dir ?? p.dir,
        size ?? p.size,
        pack ?? (theme === undefined ? p.pack : undefined),
      ),
    [theme, p, m, dark, locale, messages, tokens, dir, size, pack],
  )
  const vars = useMemo(
    () =>
      ({
        ...Object.fromEntries(Object.entries(value.tokens).map(([k, v]) => ['--au-' + k, v])),
        ...legible(value.tokens, value.resolvedMode),
      }) as CSSProperties,
    [value],
  )
  return (
    <Context.Provider value={value}>
      <div
        {...rest}
        lang={value.locale}
        dir={value.dir}
        className={'au-root ' + className}
        data-theme={value.themeId}
        data-au-material={value.material}
        data-au-nib={value.emblem?.nib}
        data-au-trail={value.emblem?.trail.join(',')}
        data-au-light={value.pack?.light.primary}
        data-mode={value.resolvedMode}
        data-size={value.size}
        style={{ ...vars, ...style }}
      >
        {children}
      </div>
    </Context.Provider>
  )
}
