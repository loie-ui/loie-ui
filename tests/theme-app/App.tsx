// Copied into a temporary consumer project after the theme CLI has generated its local imports.
import { createRoot } from 'react-dom/client'
import {
  Button,
  Card,
  DialogueBox,
  ElementSeal,
  FluidCursor,
  Input,
  Sender,
  Switch,
  ThemeProvider,
  VirtualList,
  themeNames,
  useTheme,
} from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'
import pack from './aurelia-themes/alpine-rail/generated/theme'
import './aurelia-themes/alpine-rail/generated/style.css'

function Ticket() {
  const { resolvedMode, themeId, t } = useTheme()
  const title = t(...pack.labels)
  return (
    <Card title={title} data-pack={themeId}>
      <Button variant="primary" icon={<ElementSeal label={title} size={24} />}>
        {t('预订', 'Reserve')}
      </Button>
      <Input aria-label={t('车站', 'Station')} />
      <Switch defaultChecked>{t('直达', 'Direct')}</Switch>
      <VirtualList
        height={44}
        items={['A1', 'A2']}
        itemKey={(item) => item}
        renderItem={(item) => item}
      />
      <img
        style={{ width: '100%' }}
        alt={title}
        src={
          './aurelia-themes/alpine-rail/generated/' + (resolvedMode === 'dark' ? 'night' : 'day') + '.svg'
        }
      />
    </Card>
  )
}

// A theme must resolve its own surface geometry even under a different
// provider. Keep this matrix off the page used for focus and pointer checks.
function MaterialMatrix() {
  const names = [undefined, ...themeNames]
  return (['light', 'dark'] as const).map((mode) =>
    names.flatMap((inner) =>
      names.map((outer) => {
        const sample = (
          <ThemeProvider {...(inner ? { theme: inner } : { pack })} mode={mode}>
            <Sender />
            <DialogueBox speaker="Guide">A message</DialogueBox>
          </ThemeProvider>
        )
        const key = [mode, inner ?? pack.id, outer ?? 'standalone'].join('/')
        return (
          <article key={key} data-material={key}>
            {outer ? (
              <ThemeProvider theme={outer} mode={mode}>
                {sample}
              </ThemeProvider>
            ) : (
              sample
            )}
          </article>
        )
      }),
    ),
  )
}

const tickets = (
  <>
    <ThemeProvider id="system" pack={pack} mode="system" size="small" locale="zh-CN">
      <FluidCursor />
      <Ticket />
      <ThemeProvider id="inherited" mode="dark" tokens={{ radius: '9px' }}>
        <Button variant="primary">下一站</Button>
      </ThemeProvider>
      <ThemeProvider id="nested" theme="tide" mode="light">
        <Button variant="primary" icon={<ElementSeal />}>
          码头
        </Button>
      </ThemeProvider>
    </ThemeProvider>
    <ThemeProvider id="fixed" pack={pack} mode="dark" size="large" locale="en-US" dir="rtl">
      <Ticket />
    </ThemeProvider>
  </>
)
createRoot(document.querySelector('main')!).render(
  location.hash === '#materials' ? <MaterialMatrix /> : tickets,
)
