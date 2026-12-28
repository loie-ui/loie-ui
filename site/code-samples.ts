import type { ComponentSize, Mode, ThemeName } from '@loie-ui/react'

type Settings = {
  theme: ThemeName
  mode: Mode
  locale: string
  size: ComponentSize
  external: boolean
  primary?: string
  onPrimary?: string
  quill?: boolean
}

// Use only application settings and catalog source. An imported file may
// contain arbitrary display names, which must never become TSX or instructions.
export function exampleSource(s: Settings, example?: { imports: string[]; code: string }) {
  const imports = [...new Set(['ThemeProvider', ...(example?.imports ?? ['Button'])])]
  const settings = [
    s.quill ? 'data-cursor="quill"' : '',
    s.primary
      ? 'tokens={{primary:' +
        JSON.stringify(s.primary) +
        ', "on-primary":' +
        JSON.stringify(s.onPrimary) +
        '}}'
      : '',
    s.external ? 'pack={pack}' : 'theme=' + JSON.stringify(s.theme),
    'size=' + JSON.stringify(s.size),
    'mode=' + JSON.stringify(s.mode),
    'locale=' + JSON.stringify(s.locale),
  ]
    .filter(Boolean)
    .join(' ')
  const element =
    example?.code ??
    '<Button variant="primary">' + (s.locale === 'en-US' ? 'New entry' : '新建手记') + '</Button>'
  const extra = s.external
    ? `import { useMemo } from 'react'
import { decodeCharacterPack } from '@loie-ui/characters'
import { toCharacterTheme } from '@loie-ui/characters/theme'
`
    : ''
  const input = s.external ? '{ bytes }: { bytes: Uint8Array }' : ''
  const theme = s.external
    ? `  const pack = useMemo(() => {
    try {
      return toCharacterTheme(decodeCharacterPack(bytes))
    } catch {
      return undefined
    }
  }, [bytes])
`
    : ''
  const alert = s.external
    ? '      {!pack && <p role="alert">' +
      (s.locale === 'en-US' ? 'Check the pack file and version.' : '请检查角色包文件和版本。') +
      '</p>}\n'
    : ''
  return `${extra}import { ${imports.join(', ')} } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export default function ${example ? 'Example' : 'App'}(${input}) {
${theme}  return (
    <ThemeProvider ${settings}>
${alert}      ${element}
    </ThemeProvider>
  )
}`
}
