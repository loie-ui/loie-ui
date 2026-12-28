import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Button, Icon, Select, ThemeProvider } from '@loie-ui/react'
import type { Mode } from '@loie-ui/themes'
import { CharacterWardrobe, type WardrobeLook } from '@loie-ui/wardrobe'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'
import '@loie-ui/wardrobe/style.css'
import './standalone.css'
import './with-packs.css'
import Workbench from './Workbench'
import { PackCompanion } from './PackActions'

function App() {
  const [english, setEnglish] = useState(false)
  const [mode, setMode] = useState<Mode>('system')
  const [open, setOpen] = useState(false)
  const [look, setLook] = useState<WardrobeLook>({})
  const [reset, setReset] = useState(0)
  const [taskScope, setTaskScope] = useState<HTMLDivElement | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const t = (zh: string, en: string) => (english ? en : zh)
  const locale = t('zh-CN', 'en-US')
  const title = t('我的待办', 'My tasks')
  useEffect(() => {
    document.documentElement.lang = locale
    document.title = title
  }, [locale, title])

  return (
    <ThemeProvider theme="neutral" pack={look.pack} mode={mode} locale={locale} className="loie-task-app">
      <main className="loie-pack-workspace">
        <div className="loie-pack-desk">
          <div className="loie-task-preferences" role="group" aria-label={t('外观设置', 'Appearance')}>
            <Button
              ref={trigger}
              variant="primary"
              icon={<Icon name="palette" />}
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              {t('角色包', 'Character packs')}
            </Button>
            <Select
              aria-label={t('明暗模式', 'Color mode')}
              value={mode}
              options={[
                { value: 'system', label: t('跟随系统', 'System') },
                { value: 'light', label: t('浅色', 'Light') },
                { value: 'dark', label: t('深色', 'Dark') },
              ]}
              onChange={(value) => {
                if (value === 'system' || value === 'light' || value === 'dark') setMode(value)
              }}
            />
            <Button icon={<Icon name="globe" />} onClick={() => setEnglish(!english)}>
              {t('English', '中文')}
            </Button>
          </div>
          <div className="loie-pack-summary">
            <span role="status">
              {t('当前配色', 'Palette')} ·{' '}
              <bdi>{look.pack ? t(...look.pack.labels) : t('中性', 'Neutral')}</bdi>
            </span>
            {look.pack ? (
              <Button
                variant="text"
                size="small"
                onClick={() => {
                  setReset((previous) => previous + 1)
                  trigger.current?.focus()
                }}
              >
                {t('恢复中性配色', 'Use neutral colors')}
              </Button>
            ) : (
              <span>
                {t(
                  '从本机导入 .aur 文件，先预览再使用。',
                  'Preview a local .aur file before applying it.',
                )}
              </span>
            )}
          </div>
          {/* Keep the same editor mounted across palette and companion changes. */}
          <div ref={setTaskScope}>
            <Workbench />
          </div>
        </div>
        {look.companion && (
          <aside className="loie-pack-companion" aria-label={t('桌宠', 'Companion')}>
            <PackCompanion
              scope={taskScope}
              skin={look.companion}
              variant={look.variant}
              motion={look.motion}
            />
          </aside>
        )}
      </main>
      <CharacterWardrobe
        namespace="loie-personal-workbench"
        open={open}
        onOpenChange={setOpen}
        onApply={setLook}
        resetKey={reset}
      />
    </ThemeProvider>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
