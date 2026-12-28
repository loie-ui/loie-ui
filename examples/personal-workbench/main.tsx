import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Button, Icon, Select, ThemeProvider } from '@loie-ui/react'
import { themeLabels, themeNames, type Mode, type ThemeName } from '@loie-ui/themes'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'
import './standalone.css'
import Workbench from './Workbench'

function App() {
  const [theme, setTheme] = useState<ThemeName>('neutral')
  const [mode, setMode] = useState<Mode>('system')
  const [english, setEnglish] = useState(false)
  const locale = english ? 'en-US' : 'zh-CN'
  useEffect(() => {
    document.documentElement.lang = locale
    document.title = english ? 'My tasks' : '我的待办'
  }, [english, locale])

  return (
    <ThemeProvider theme={theme} mode={mode} locale={locale} className="loie-task-app">
      <main>
        <div
          className="loie-task-preferences"
          role="group"
          aria-label={english ? 'Appearance' : '外观设置'}
        >
          <Select
            aria-label={english ? 'Theme' : '主题'}
            value={theme}
            options={themeNames.map((value) => ({ value, label: themeLabels[value][english ? 1 : 0] }))}
            onChange={(next) => {
              const match = themeNames.find((name) => name === next)
              if (match) setTheme(match)
            }}
          />
          <Select
            aria-label={english ? 'Color mode' : '明暗模式'}
            value={mode}
            options={[
              { value: 'system', label: english ? 'System' : '跟随系统' },
              { value: 'light', label: english ? 'Light' : '浅色' },
              { value: 'dark', label: english ? 'Dark' : '深色' },
            ]}
            onChange={(next) => {
              if (next === 'system' || next === 'light' || next === 'dark') setMode(next)
            }}
          />
          <Button icon={<Icon name="globe" />} onClick={() => setEnglish(!english)}>
            {english ? '中文' : 'English'}
          </Button>
        </div>
        <Workbench />
      </main>
    </ThemeProvider>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
