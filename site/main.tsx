import { useRef, useState, useEffect, useLayoutEffect, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Button,
  Card,
  Checkbox,
  CodeBlock,
  CopyButton,
  ElementSeal,
  Empty,
  Icon,
  RadioGroup,
  SearchInput,
  Space,
  Switch,
  Tag,
  ThemeProvider,
  iconNames,
  iconCatalog,
  FluidCursor,
  type IconGroup,
  Select,
  type ComponentSize,
  themeNames,
  themeLabels,
  useTheme,
  type ThemeName,
  type Mode,
} from '@loie-ui/react'
import { LoieMark } from './identity'
import { SiteCompanion } from './site-companion'
import {
  CastContext,
  useCast,
  demoSkin,
  entryFor,
  primary,
  roleForFile,
  rolePalette,
  roleTheme,
  sealRole,
  type Role,
  type SiteLook,
} from './cast/roles'
import { Avatar, CastPicker, CastStrip } from './cast/Picker'
import { companionPlacement } from './wardrobe/companion'
import { templates, type TemplateId } from './template-index'
import { exampleSource } from './code-samples'
import { Heading } from './heading'
import { AgentStart } from './agent-start'
import { useOfflineDownloads } from './offline-downloads'
import { PackNote } from './pack-note'
import { CursorDemo, QuestionDemo } from './patterns'

import type { JournalSession } from './journal'
import { Welcome, WelcomeNavigation } from './welcome'
import { InstalledPet } from './wardrobe/InstalledPet'
import { ActionDialog, useActionViewer } from './wardrobe/ActionDialog'
import type { WardrobeLook } from '@loie-ui/wardrobe'
import '../packages/ui/src/base.css'
import '../packages/ui/src/data.css'
import '../packages/ui/src/navigation.css'
import '../packages/ui/src/feedback.css'
import '../packages/ui/src/special/style.css'
import '../packages/ui/src/table/style.css'
import '../packages/themes/src/style.css'
import '../packages/ui/src/motion.css'
import '../packages/ui/src/controls.css'
import '../packages/ui/src/picker.css'
import './site.css'
import '../packages/ui/src/choices.css'
import '../packages/ui/src/cursor.css'
import '../packages/ui/src/workflow.css'
import '../packages/ui/src/enterprise.css'
import '../packages/ui/src/companion/art.css'
import '../packages/ui/src/companion/companion.css'
import './polish.css'
import './loie.css'
import './welcome.css'
import { RepositoryLink } from './repository-link'

const Docs = lazy(() => import('./docs'))
// Keep existing bookmarks and local drafts usable without a public navigation item.
const Journal = lazy(() => import('./journal').then(({ Journal }) => ({ default: Journal })))
const Templates = lazy(() => import('./template-catalog'))
const ChartGallery = lazy(() => import('./chart-gallery'))

const StreamDemo = lazy(() => import('./stream-demo').then((m) => ({ default: m.StreamDemo })))
const Pets = lazy(() => import('./pets'))
const Wardrobe = lazy(() => import('./wardrobe'))
type Settings = {
  character?: string
  matchPalette?: boolean
  size: ComponentSize
  theme?: ThemeName
  mode: Mode
  locale: 'en-US' | 'zh-CN'
}
type Update = (patch: Partial<Settings>) => void
const appearance = ['light', 'dark', 'system'] as const
const preferenceKey = 'aurelia.prefs.v1'
function load(): Settings {
  let settings: Partial<Settings> = {}
  try {
    settings = JSON.parse(localStorage.getItem(preferenceKey) ?? '{}') ?? {}
  } catch {
    /* Preferences are optional in private browsing. */
  }
  return {
    size: settings.size === 'small' || settings.size === 'large' ? settings.size : 'medium',
    theme: settings.theme && themeNames.includes(settings.theme) ? settings.theme : undefined,
    character: entryFor(settings.character)?.id,
    matchPalette: settings.matchPalette === true,
    mode: settings.mode && appearance.includes(settings.mode) ? settings.mode : 'light',
    locale: settings.locale === 'en-US' ? 'en-US' : 'zh-CN',
  }
}
const labels: Record<string, [string, string]> = {
  components: ['组件', 'Components'],
  charts: ['图表', 'Charts'],
  themes: ['主题', 'Themes'],
  templates: ['模板', 'Templates'],
  ai: ['AI 开发', 'AI guide'],
  pets: ['桌宠', 'Pets'],
}
const useRoute = () => {
  // Keep #/home and the standalone theme previews on the original journal.
  const read = () =>
    location.hash.split('?')[0].replace(/^#\/?/, '') ||
    document.body.dataset.route ||
    (document.body.dataset.theme ? 'home' : 'welcome')
  const [route, set] = useState(read)
  useEffect(() => {
    const onChange = () => {
      const next = read()
      if (next !== route) {
        set(next)
        window.scrollTo(0, 0)
      }
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [route])
  const [section, name] = route.split('/')
  if (section === 'welcome' && (name === 'companions' || name === 'switch')) return [section, name]
  return section === 'home' || section === 'workbench' || Object.hasOwn(labels, section)
    ? [section, name]
    : ['welcome']
}
function Header({
  route,
  update,
  openPacks,
  openActions,
}: {
  route: string
  update: Update
  openPacks: () => void
  openActions?: () => void
}) {
  const { themeId, size, mode, t, locale } = useTheme()
  const { selected: currentRole } = useCast()
  const welcome = route === 'welcome'
  const hasActions = Boolean(openActions)
  const switcher = useRef<HTMLDivElement>(null)
  // Move this strip only. scrollIntoView would also scroll the document when
  // returning to an editor or moving focus inside a dialog.
  useLayoutEffect(() => {
    const strip = switcher.current
    if (!strip) return
    const edges = () => {
      strip.toggleAttribute('data-more-left', strip.scrollLeft > 1)
      strip.toggleAttribute(
        'data-more-right',
        strip.scrollWidth - strip.clientWidth - strip.scrollLeft > 1,
      )
    }
    function reveal() {
      const active = strip!.querySelector<HTMLButtonElement>('[aria-pressed=true]')
      if (active) {
        const outer = strip!.getBoundingClientRect()
        const inner = active.getBoundingClientRect()
        const diff =
          inner.left < outer.left + 10
            ? inner.left - outer.left - 10
            : inner.right > outer.right - 10
              ? inner.right - outer.right + 10
              : 0
        if (diff) strip!.scrollLeft += diff
      }
      edges()
    }
    reveal()
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(reveal)
    observer?.observe(strip)
    strip.addEventListener('scroll', edges, { passive: true })
    return () => {
      strip.removeEventListener('scroll', edges)
      observer?.disconnect()
    }
  }, [welcome, themeId, locale, size, hasActions])
  const links = (
    <nav aria-label={t('主导航', 'Main')}>
      {Object.entries(labels).map(([key, value]) => (
        <a href={'#/' + key} key={key} aria-current={route === key ? 'page' : undefined}>
          {t(...value)}
        </a>
      ))}
    </nav>
  )
  return (
    <header className={welcome ? 'welcome-top' : 'top'}>
      <a
        className="brand"
        aria-label="Loie UI"
        href="#/welcome"
        aria-current={welcome ? 'page' : undefined}
      >
        <LoieMark />
        <span>
          Loie <i>UI</i>
        </span>
      </a>
      {welcome ? <WelcomeNavigation>{links}</WelcomeNavigation> : links}
      <div className="settings">
        {!welcome && (
          <div ref={switcher} className="seals" role="group" aria-label={t('主题切换', 'Change theme')}>
            {themeNames.map((key) => (
              <button
                key={key}
                type="button"
                title={
                  sealRole(key)
                    ? t(...themeLabels[key]) + ' · ' + sealRole(key)!.name[Number(locale === 'en-US')]
                    : t(...themeLabels[key])
                }
                aria-label={t(...themeLabels[key])}
                aria-pressed={themeId === key}
                onClick={() => update({ theme: key })}
              >
                <ElementSeal theme={key} size={31} />
              </button>
            ))}
          </div>
        )}
        <button
          type="button"
          className="open-packs"
          aria-haspopup="dialog"
          title={
            t('角色包', 'Character packs') +
            (currentRole ? ' · ' + currentRole.name[Number(locale === 'en-US')] : '')
          }
          aria-label={t('角色包', 'Character packs')}
          onClick={openPacks}
        >
          <span className="menu-avatar">
            {currentRole && currentRole !== primary ? (
              <Avatar role={currentRole} priority />
            ) : (
              <Icon name="palette" size={18} />
            )}
          </span>
          <span>{t('角色包', 'Packs')}</span>
        </button>
        {openActions && (
          <button
            className="site-open-actions"
            type="button"
            aria-label={t('动作点播', 'Companion actions')}
            title={t('动作点播', 'Companion actions')}
            aria-haspopup="dialog"
            onClick={openActions}
          >
            <Icon name="play" size={16} />
            <span>{t('动作', 'Actions')}</span>
          </button>
        )}
        <button
          className="lang"
          type="button"
          aria-label={locale === 'en-US' ? '切换到中文' : 'Switch to English'}
          onClick={() => update({ locale: locale === 'en-US' ? 'zh-CN' : 'en-US' })}
        >
          <Icon name="globe" />
          {locale === 'zh-CN' ? 'EN' : '中文'}
        </button>
        <div className="density-control" title={t('全局尺寸', 'Control size')}>
          <span>{size === 'small' ? 'S' : size === 'large' ? 'L' : 'M'}</span>
          <Select
            size="small"
            value={size}
            options={[
              { value: 'small', label: t('小号', 'Small') },
              { value: 'medium', label: t('中号', 'Medium') },
              { value: 'large', label: t('大号', 'Large') },
            ]}
            aria-label={t('全局尺寸', 'Control size')}
            onChange={(v) => update({ size: v as ComponentSize })}
          />
          <Icon name="down" size={13} />
        </div>
        <div className="appearance">
          <Icon name={mode === 'light' ? 'sun' : mode === 'dark' ? 'moon' : 'system'} size={20} />
          <Select
            aria-label={t('明暗模式', 'Appearance')}
            value={mode}
            options={[
              { value: 'light', label: t('浅色', 'Light') },
              { value: 'dark', label: t('深色', 'Dark') },
              { value: 'system', label: t('跟随系统', 'System') },
            ]}
            onChange={(v) => update({ mode: v as Mode })}
          />
          <Icon name="down" size={13} />
        </div>
        <RepositoryLink />
      </div>
    </header>
  )
}
function Themes({ update, openPacks }: { update: Update; openPacks: () => void }) {
  const { theme, themeId, mode, size, locale, t, tokens, pack } = useTheme()
  const [color, setColor] = useState('')
  const [quill, setQuill] = useState(false)
  const [keyword, set] = useState('')
  const [iconGroup, filterGroup] = useState<IconGroup | 'all'>('all')
  const groups: Record<IconGroup | 'all', string> = {
    all: t('全部', 'All'),
    ai: 'AI',
    media: t('媒体', 'Media'),
    actions: t('操作', 'Actions'),
    navigation: t('导航', 'Navigation'),
    data: t('数据', 'Data'),
    general: t('通用', 'General'),
  }
  const matches = iconNames.filter((k) => {
    const meta = iconCatalog[k]
    return (
      (iconGroup === 'all' || meta.group === iconGroup) &&
      [k, meta.zh, meta.en, ...meta.keywords].some((text) =>
        text.toLowerCase().includes(keyword.trim().toLowerCase()),
      )
    )
  })
  const swatches = tokens
  const code = exampleSource({
    theme,
    mode,
    size,
    locale,
    quill,
    primary: color,
    onPrimary: color ? contrast(color) : undefined,
    external: themeId !== theme,
  })
  return (
    <main className="page">
      <Heading
        title={t('主题实验室', 'Theme studio')}
        subtitle={t(
          '选角色换整套外观，或用徽章试试对应的桌宠。',
          'Choose a character or try the companion paired with each seal.',
        )}
      />
      <CastStrip />
      <div className="pack-shortcut">
        <Button variant="soft" icon={<Icon name="palette" />} onClick={openPacks}>
          {t('管理角色包', 'Manage character packs')}
        </Button>
        <span>
          {themeId !== theme && pack
            ? t(...pack.labels)
            : t('本地试用、混搭和导出', 'Preview, mix and export locally')}
        </span>
      </div>
      <div className="theme-options">
        {themeNames.map((k) => (
          <button
            type="button"
            key={k}
            aria-pressed={k === themeId}
            onClick={() => {
              update({ theme: k })
              setColor('')
            }}
          >
            <ElementSeal size={54} theme={k} />
            <b>{t(...themeLabels[k])}</b>
            {sealRole(k) && (
              <span className="cast-theme-name">{sealRole(k)!.name[Number(locale === 'en-US')]}</span>
            )}
            <small>{k}</small>
          </button>
        ))}
      </div>
      <div className="studio">
        <Card title={t('定制主题', 'Customize')} ornament={false}>
          <RadioGroup
            aria-label={t('模式', 'Mode')}
            value={mode}
            onChange={(m) => update({ mode: m as Mode })}
            options={appearance.map((m, i) => ({
              value: m,
              label: t(['浅色', '深色', '跟随系统'][i], ['Light', 'Dark', 'System'][i]),
            }))}
          />
          <div style={{ marginTop: 18 }}>
            <RadioGroup
              aria-label={t('全局尺寸', 'Control size')}
              value={size}
              options={[
                { value: 'small', label: t('小号', 'Small') },
                { value: 'medium', label: t('中号', 'Medium') },
                { value: 'large', label: t('大号', 'Large') },
              ]}
              onChange={(v) => update({ size: v as ComponentSize })}
            />
          </div>
          <div className="ink">
            <label>
              {t('主色', 'Primary')}
              <input
                type="color"
                value={color || swatches.primary}
                onChange={(e) => setColor(e.target.value)}
              />
            </label>
            <Button size="small" onClick={() => setColor('')}>
              {t('重置', 'Reset')}
            </Button>
          </div>
          <div style={{ marginBottom: 12 }}>
            <Switch checked={quill} onChange={setQuill}>
              {t('预览羽毛笔指针', 'Preview quill cursor')}
            </Switch>
          </div>
          <ThemeProvider
            data-cursor={quill ? 'quill' : undefined}
            tokens={color ? { primary: color, 'on-primary': contrast(color) } : {}}
          >
            <Card title={t('即时预览', 'Preview')}>
              <Space>
                <Button variant="primary">{t('保存', 'Save')}</Button>
                <Tag>{t('标签', 'Tag')}</Tag>
                <Switch defaultChecked>{t('提醒', 'Alerts')}</Switch>
                <Checkbox defaultChecked>{t('选中', 'Checked')}</Checkbox>
              </Space>
            </Card>
          </ThemeProvider>
        </Card>
        <CodeBlock code={code} language="tsx" />
      </div>
      <PackNote external={themeId !== theme} />
      <h2>{t('设计变量', 'Design tokens')}</h2>
      <div className="tokens">
        {Object.entries(swatches).map(([k, v]) => (
          <div key={k}>
            <i
              style={{
                background: v.startsWith('#') ? v : swatches.soft,
                borderRadius: k === 'radius' ? v : 4,
              }}
            />
            <span>
              --au-{k}
              <small>{v}</small>
            </span>
            <CopyButton text={'var(--au-' + k + ')'} />
          </div>
        ))}
      </div>
      <h2>
        {t('图标', 'Icons')} · {iconNames.length}
      </h2>
      <div className="icon-tools">
        <SearchInput
          aria-label={t('搜索图标', 'Find icon')}
          placeholder={t('搜索图标，例如 模型、RAG、语音', 'Search icons, e.g. model, RAG, audio')}
          value={keyword}
          onChange={(e) => set(e.target.value)}
        />
        <div className="icon-groups">
          {(Object.keys(groups) as (keyof typeof groups)[]).map((g) => (
            <Button
              key={g}
              size="small"
              aria-pressed={g === iconGroup}
              variant={g === iconGroup ? 'primary' : 'outline'}
              onClick={() => filterGroup(g)}
            >
              {groups[g]} ·{' '}
              {g === 'all'
                ? iconNames.length
                : iconNames.filter((k) => iconCatalog[k].group === g).length}
            </Button>
          ))}
        </div>
        <small aria-live="polite">
          {t('已显示', 'Showing')} {matches.length} / {iconNames.length}
        </small>
      </div>
      {matches.length === 0 && (
        <Empty description={t('没有匹配的图标', 'No matching icons')}>
          <Button
            onClick={() => {
              set('')
              filterGroup('all')
            }}
          >
            {t('清除', 'Clear')}
          </Button>
        </Empty>
      )}
      <div className="icons">
        {matches.map((k) => (
          <div key={k}>
            <Icon name={k} size={27} />
            <b>{k}</b>
            <small>{t(iconCatalog[k].zh, iconCatalog[k].en)}</small>
            <CopyButton text={'<Icon name="' + k + '" />'} />
          </div>
        ))}
      </div>
      <CursorDemo />
    </main>
  )
}
function contrast(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((n) => (n <= 0.04045 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4)))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#171111' : '#ffffff'
}
function AgentGuide({ openPacks }: { openPacks: () => void }) {
  const { t, locale } = useTheme()
  return (
    <main className="page">
      <Heading
        title={t('AI 开发', 'AI development')}
        subtitle={t(
          '选一个要做的功能，把提示词复制给编码助手。也可以直接下载 React 示例。',
          'Choose a task, copy the prompt to your coding assistant or download a React example.',
        )}
      />
      <AgentStart openPacks={openPacks} />
      <h2>{t('接入资料', 'Developer resources')}</h2>
      <div className="recipe-links">
        <a href="./ai/SKILL.md" download>
          SKILL.md ↓
        </a>
        <a href="./ai/llms.txt">llms.txt ↗</a>
        <a href="./ai/context.json" download>
          context.json ↓
        </a>
        <a href="./ai/manifest.json" download>
          manifest.json ↓
        </a>
        <a href="#/components/ToolApproval">
          {t('工具审批 · 等待服务端确认', 'Tool approvals · server confirmation')} ↗
        </a>
        <a href="#/components/Table">
          {t('远端表格 · 分页和竞态', 'Remote table · paging and stale results')} ↗
        </a>
        <a href="#/charts">{t('图表组件', 'Chart components')} ↗</a>
        <a href="./ai/charts.md" download>
          {t('下载图表指南', 'Download chart guide')} ↓
        </a>
        <a href="./ai/recipes.json">{t('应用配方索引', 'Application recipes')} ↗</a>
        <a href="./templates/manifest.json" download>
          {t('下载模板清单', 'Download template index')} ↓
        </a>
      </div>
      <h2>{t('流式 Markdown', 'Streaming Markdown')}</h2>
      <p>
        {t(
          '此演示使用单独的 @loie-ui/markdown 包，在本地模拟分块输入。支持未闭合代码、表格与多语言字符。',
          'This local demo uses the optional @loie-ui/markdown package with simulated chunks, partial fences, tables and Unicode text.',
        )}
      </p>
      <Suspense fallback={<p role="status">{t('加载中', 'Loading')}</p>}>
        <StreamDemo />
      </Suspense>
      <p>
        <a href="./ai/markdown.md">{t('独立包 API 和接入说明', 'Optional package reference')} ↗</a>
      </p>
      <h2>{t('断流恢复与审批', 'Resuming a stream and checking decisions')}</h2>
      <p>
        {t(
          '打开工单助手，在“模拟设置”勾选“模拟中途断流”，再点“建议如何排查？”。选择“继续接收”会保留已收到的文字。需要从头开始时选“重新生成”。',
          'Open the ticket copilot, enable “Interrupt next stream” under Simulate and choose “Suggest next steps”. Resume keeps the received text. Regenerate starts a new answer.',
        )}
      </p>
      <div className="recipe-links">
        <a href="#/templates/copilot">{t('试用工单助手', 'Try the ticket copilot')} ↗</a>
        <a href={'./ai/' + locale + '/useChatStream.md'}>
          {t('接入 useChatStream', 'Integrate useChatStream')} ↗
        </a>
        <a download href="./templates/read-chat-stream.ts">
          {t('下载 SSE 与 NDJSON 读取示例', 'Download the SSE and NDJSON reader')} ↓
        </a>
      </div>
      <h2>{t('交互问答', 'Interactive choices')}</h2>
      <QuestionDemo />
      <h2>{t('角色包接入', 'Character pack integration')}</h2>
      <p>
        {t(
          '角色包负责配色和桌宠。可以在已有表单里填好内容，再切换角色，检查输入和选中项是否还在。',
          'A pack changes colors and the companion. Fill out an existing form, switch characters and check your draft and selections.',
        )}
      </p>
      <div className="recipe-links">
        <a href={'./ai/' + locale + '/wardrobe.md'}>
          {t('给工作台加换装抽屉', 'Add the character drawer')} ↗
        </a>
        <a href={'./ai/' + locale + '/characters.md'}>
          {t('导入、撤销和迁移', 'Import, undo and migrate')} ↗
        </a>
        <a href="./ai/character-errors.json">{t('错误码与恢复建议', 'Errors and recovery')} ↗</a>
        <a href="#/workbench">{t('个人工作台', 'Personal workspace')} ↗</a>
      </div>
      <h2>{t('开发参考', 'References')}</h2>
      <div className="directory-grid">
        {['ThemeProvider', 'i18n', 'themes', 'Table', 'Sender', 'ToolCall', 'useNotification'].map(
          (key) => (
            <a key={key} href={'./ai/' + locale + '/' + key + '.md'}>
              <strong>{key}</strong>
              <small>Markdown ↗</small>
            </a>
          ),
        )}
      </div>
      <p>
        {t(
          'AI 组件处理消息、引用与交互。知识库示例在浏览器内检索文本，无需密钥。',
          'The AI components handle messages and actions. The knowledge base searches local text in the browser without an API key.',
        )}
      </p>
    </main>
  )
}
// Pack motifs can only select reviewed local scenery. Third-party artwork cannot supply a path.
const scenery = { wing: 'glowpost', leaf: 'verdant', wave: 'tide', spark: 'amber' } as const
function galleryTheme(look: WardrobeLook) {
  return look.pack?.motif ? scenery[look.pack.motif] : undefined
}

function Shell() {
  const [prefs, set] = useState(() => {
    const initial = load()
    const requested =
      new URLSearchParams(location.hash.split('?')[1]).get('theme') ?? document.body.dataset.theme
    if (requested && themeNames.includes(requested as ThemeName)) {
      initial.theme = requested as ThemeName
      initial.character = sealRole(initial.theme)?.id
      initial.matchPalette = false
    }
    return initial
  })
  const [route, name] = useRoute()
  // Preview the suggested palette without changing stored preferences. An
  // explicitly chosen theme (including neutral) always takes precedence.
  const preview =
    route === 'templates' && name && Object.hasOwn(templates, name)
      ? templates[name as TemplateId]
      : undefined
  const journal = useRef<JournalSession | null>(null)
  // A shared link identifies one compiled catalog entry. It cannot name
  // a network address, pre-approve a download, or change the active theme.
  const shared =
    route === 'themes' && name ? (/^[0-9a-f]{64}$/.test(name) ? name : 'unavailable') : undefined
  const [stage, setStage] = useState<HTMLDivElement | null>(null)
  useOfflineDownloads(stage)
  useLayoutEffect(() => {
    document.documentElement.removeAttribute('data-loie-boot-dark')
  }, [])
  const [packOpen, setPackOpen] = useState(!!shared || document.body.dataset.packs === 'open')
  const [packReset, resetPack] = useState(0)
  const [loaded, setLoaded] = useState(() => {
    try {
      return packOpen || localStorage.getItem('aurelia.local-characters.v1') === 'yes'
    } catch {
      return packOpen
    }
  })
  const [installed, setLook] = useState<WardrobeLook>(() => (loaded ? { restoring: true } : {}))
  const [browsing, setBrowsing] = useState(false)
  const [style, changeStyle] = useState<'classic' | 'chibi'>('classic')
  // Only the site's own illustrations can run in a demo. The installer
  // independently verifies a file and asks for its own motion consent.
  const selected = installed.pack || installed.restoring ? undefined : entryFor(prefs.character)
  const fixed = installed.companionMode === 'pinned'
  const off = installed.companionMode === 'off'
  const previewRole = selected && !installed.companion && !fixed && !off ? selected : undefined
  const active = installed.companion
    ? roleForFile(installed.companionFingerprint)
    : (selected ?? (installed.pack ? undefined : primary))
  const presented = previewRole && demoSkin(previewRole, prefs.locale === 'en-US')
  const look: SiteLook =
    presented && previewRole
      ? {
          ...installed,
          demo: presented,
          variant: style,
          companionFingerprint: previewRole.half,
          motion: previewRole.animated,
        }
      : installed
  const covered = packOpen || browsing
  const placement = companionPlacement(look, route, name)
  const companion = placement === 'lane' ? look.companion : undefined
  const viewer = useActionViewer(
    look,
    (route === 'pets' || placement === 'corner' || (!!look.demo && placement === 'default')) && !covered,
    route + '/' + (name ?? ''),
  )
  const openPacks = () => {
    setLoaded(true)
    setPackOpen(true)
  }
  useEffect(() => {
    if (shared) {
      setLoaded(true)
      setPackOpen(true)
    }
  }, [shared])
  const choose = (role: Role) => {
    setPackOpen(false)
    if (loaded) resetPack((n) => n + 1)
    set((old) => ({
      ...old,
      theme: roleTheme(role) ?? 'neutral',
      character: role.id,
      matchPalette: true,
    }))
  }
  const update = (patch: Partial<Settings>) => {
    if (patch.theme && loaded) resetPack((n) => n + 1)
    set((old) =>
      patch.theme
        ? { ...old, ...patch, character: sealRole(patch.theme)?.id, matchPalette: false }
        : { ...old, ...patch },
    )
  }
  const apply = (next: WardrobeLook) => {
    setLook(next)
    // Resetting an installed look always brings back the original mascot.
    if (next.pack && !next.restoring) {
      set((prev) => (prev.character ? { ...prev, character: undefined, matchPalette: false } : prev))
    }
  }
  const appearancePack = look.pack ?? (selected && prefs.matchPalette ? rolePalette(selected) : undefined)
  useEffect(() => {
    document.documentElement.lang = prefs.locale
    const pageTitle =
      route === 'welcome'
        ? ['可换装的 React 组件库', 'Customizable React components']
        : route === 'workbench'
          ? ['个人工作台', 'My workspace']
          : (preview?.title ?? labels[route] ?? ['手记', 'Journal'])
    document.title = pageTitle[prefs.locale === 'zh-CN' ? 0 : 1] + ' · Loie UI'
    try {
      localStorage.setItem(preferenceKey, JSON.stringify(prefs))
    } catch {
      /* Preferences are optional in private browsing. */
    }
  }, [prefs, route, preview])
  return (
    <ThemeProvider
      locale={prefs.locale}
      mode={prefs.mode}
      size={prefs.size}
      theme={galleryTheme(look) ?? prefs.theme ?? preview?.theme ?? 'clover'}
      pack={appearancePack}
      className="site-root"
    >
      <CastContext.Provider
        value={{
          selected: active,
          choose,
          browse: () => setBrowsing(true),
          style,
          changeStyle,
          fixed,
          off,
        }}
      >
        <FluidCursor />
        <Header
          route={route === 'workbench' ? 'templates' : route}
          update={update}
          openPacks={openPacks}
          openActions={viewer.show}
        />
        <div className="site-stage" ref={setStage}>
          {route === 'welcome' ? (
            <Welcome
              linked={name === 'companions'}
              switching={name === 'switch'}
              setTheme={(theme) => update({ theme })}
              openPacks={openPacks}
              look={look}
              covered={covered || viewer.open}
            />
          ) : route === 'pets' ? (
            <Suspense fallback={<p role="status">…</p>}>
              <Pets look={look} covered={covered || viewer.open} manage={openPacks} />
            </Suspense>
          ) : route === 'components' ? (
            <Suspense fallback={<p role="status">…</p>}>
              <Docs name={name} />
            </Suspense>
          ) : route === 'charts' ? (
            <Suspense fallback={<p role="status">…</p>}>
              <ChartGallery />
            </Suspense>
          ) : route === 'themes' ? (
            <Themes update={update} openPacks={openPacks} />
          ) : route === 'templates' || route === 'workbench' ? (
            <Suspense fallback={<p role="status">…</p>}>
              <Templates name={route === 'workbench' ? 'workbench' : name} />
            </Suspense>
          ) : route === 'ai' ? (
            <AgentGuide openPacks={openPacks} />
          ) : (
            <Suspense fallback={<p role="status">…</p>}>
              <Journal session={journal} />
            </Suspense>
          )}
          {companion && (
            <InstalledPet
              key={companion.id}
              skin={companion}
              scope={stage}
              covered={covered}
              variant={look.variant}
              motion={look.motion}
            />
          )}
        </div>
        {(placement === 'default' || placement === 'corner') && (
          <SiteCompanion
            stage={stage}
            route={route + '/' + (name ?? '')}
            modalOpen={covered || viewer.open}
            rotate={viewer.rotate}
            look={look}
          />
        )}
        {browsing && (
          <CastPicker
            close={() => setBrowsing(false)}
            install={() => {
              setBrowsing(false)
              openPacks()
            }}
          />
        )}
        {viewer.open && <ActionDialog look={look} viewer={viewer} />}
        {loaded && (
          <Suspense fallback={null}>
            <Wardrobe
              shared={shared}
              open={packOpen}
              onOpenChange={setPackOpen}
              reset={packReset}
              onApply={apply}
            />
          </Suspense>
        )}
      </CastContext.Provider>
    </ThemeProvider>
  )
}
createRoot(document.getElementById('root')!).render(<Shell />)
