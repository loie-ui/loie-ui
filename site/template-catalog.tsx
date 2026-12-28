import { lazy, Suspense, useState } from 'react'
import { Button, CopyButton, Icon, Modal, SearchInput, useTheme } from '@loie-ui/react'
import { groups, templateIds, templates, templateHref, type TemplateId } from './template-index'
import './examples/style.css'
import './template-catalog.css'

// Use static module specifiers. Names from the URL never become import paths.
const screens = {
  playground: lazy(() => import('./examples/playground')),
  analytics: lazy(() => import('./examples/analytics')),
  kanban: lazy(() => import('./examples/kanban')),
  schedule: lazy(() => import('./examples/schedule')),
  assets: lazy(() => import('./examples/assets')),
  community: lazy(() => import('./examples/community')),
  inventory: lazy(() => import('./examples/inventory')),
  blog: lazy(() => import('./examples/blog')),
  portfolio: lazy(() => import('./examples/portfolio')),
  knowledge: lazy(() => import('./examples/knowledge')),
  workbench: lazy(() => import('../examples/personal-workbench/Workbench')),
  copilot: lazy(() => import('./copilot')),
} satisfies Record<TemplateId, unknown>

type Group = keyof typeof groups
const groupIds = Object.keys(groups) as Group[]
const hasTemplate = (id: string | undefined): id is TemplateId => !!id && Object.hasOwn(screens, id)

function SourceLinks({ id }: { id: TemplateId }) {
  const { t, theme, themeId } = useTheme()
  const [open, setOpen] = useState(false)
  const meta = templates[id]
  // Only repository-owned strings go into the prompt. Imported pack metadata,
  // user data and URL parameters must never become instructions for an agent.
  const packages = ['@loie-ui/react', '@loie-ui/themes']
  if (id === 'copilot') packages.push('@loie-ui/markdown')
  if (id === 'analytics') packages.push('@loie-ui/charts')
  const files = meta.files.map((path) => path.split('/').at(-1)).join(', ')
  const palette = theme === themeId ? theme : 'neutral'
  const prompt = t(
    '请把 Loie UI 的「' +
      meta.title[0] +
      '」模板接到当前 React 项目。先检查已有依赖和包内 ai/manifest.json，按本地版本的公开 API 使用 ' +
      packages.join('、') +
      '，导入对应的 style.css。若还缺本地包，请说明需要的文件，不要猜测 npm 版本。\n\n将我提供的 ' +
      files +
      ' 放在同一目录，保留模板的交互。复用现有 ThemeProvider 或在应用入口设置 theme="' +
      palette +
      '"。切换主题和中英文时保留输入、筛选与选择，检查窄屏与键盘操作。先用示例数据，不连接生产服务。',
    'Integrate the Loie UI “' +
      meta.title[1] +
      '” template into my React project. Check the installed versions and the local AI manifest. Use the public APIs of ' +
      packages.join(', ') +
      ' and import their style.css files. If a local package is missing, ask for the file instead of guessing a published version.\n\nKeep ' +
      files +
      ' together. Reuse the existing ThemeProvider, or set theme="' +
      palette +
      '" at the app root. Keep the template interactions, selections and drafts intact across palette and language changes. Check narrow screens and keyboard use. Use demo data and leave production services disconnected.',
  )
  const art = ['assets', 'blog', 'portfolio', 'community', 'knowledge'].includes(id)
  const extra = art
    ? t(
        '示例配图从 ./art/ 加载。请改为项目有权使用的本地素材，并一并核对图片路径。',
        'The sample references ./art/. Substitute your own authorized assets and check their paths.',
      )
    : ''
  const message = extra ? prompt + '\n\n' + extra : prompt
  return (
    <div className="appbar template-bar">
      <a href="#/templates">
        <Icon name="left" size={16} />
        {t('全部模板', 'All templates')}
      </a>
      <div className="template-files">
        {meta.files.map((path) => (
          <a
            key={path}
            href={'./templates/' + path}
            download
            title={path}
            aria-label={t('下载 ', 'Download ') + path}
          >
            <Icon name="download" size={15} />
            {path.endsWith('.css') ? 'CSS' : path.endsWith('.tsx') ? 'TSX' : 'TS'}
          </a>
        ))}
        <button
          type="button"
          className="template-prompt"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
        >
          <Icon name="spark" size={17} />
          {t('交给 AI', 'Use with AI')}
        </button>
      </div>
      <Modal
        title={t('接入', 'Set up') + ' · ' + t(...meta.title)}
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        width="min(92vw, 620px)"
      >
        <div className="template-howto">
          <p>
            {t(
              '先下载源文件，再把文件和下方提示词一起交给编码助手。',
              'Download the source files, then give them to your coding assistant with this prompt.',
            )}
          </p>
          <div className="template-file-names">
            {meta.files.map((path) => (
              <a key={path} href={'./templates/' + path} download>
                {path.split('/').at(-1)} <Icon name="download" size={14} />
              </a>
            ))}
          </div>
          <p className="template-instruction" tabIndex={0}>
            {message}
          </p>
          <div>
            <a href="#/ai">{t('AI 接入指南', 'AI integration guide')}</a>
            <CopyButton text={message} variant="primary">
              {t('复制提示词', 'Copy prompt')}
            </CopyButton>
          </div>
        </div>
      </Modal>
    </div>
  )
}

function TemplatePreview({ id }: { id: TemplateId }) {
  const { locale, resolvedMode } = useTheme()
  const src = './template-previews/' + id + '-' + locale + '-' + resolvedMode + '.webp'
  const [failed, setFailed] = useState('')
  return (
    <div className="template-preview" aria-hidden="true">
      {failed === src ? (
        <Icon name="grid" size={42} />
      ) : (
        <img
          src={src}
          loading="lazy"
          decoding="async"
          alt=""
          width={1344}
          height={756}
          onError={() => setFailed(src)}
        />
      )}
    </div>
  )
}

export default function TemplateCatalog({ name }: { name?: string }) {
  const { t } = useTheme()
  const [group, setGroup] = useState<Group>('all')
  const [needle, setNeedle] = useState('')
  if (hasTemplate(name)) {
    const App = screens[name]
    return (
      <main className="example" data-template={name}>
        <SourceLinks key={name} id={name} />
        <Suspense fallback={<p role="status">{t('正在打开模板…', 'Opening template…')}</p>}>
          <App />
        </Suspense>
      </main>
    )
  }
  const match = needle.toLowerCase().trim()
  const cards = templateIds.filter((id) => {
    const item = templates[id]
    return (
      (group === 'all' || item.group === group) &&
      [id, ...item.title, ...item.summary, ...groups[item.group]].some((text) =>
        text.toLowerCase().includes(match),
      )
    )
  })
  return (
    <main className="page template-catalog">
      <header className="template-title">
        <h1>{t('应用模板', 'Templates')}</h1>
        <SearchInput
          aria-label={t('搜索模板', 'Search templates')}
          value={needle}
          placeholder={t('搜索模板', 'Search templates')}
          onChange={(e) => setNeedle(e.currentTarget.value)}
        />
      </header>
      <div className="template-groups" role="group" aria-label={t('模板分类', 'Categories')}>
        {groupIds.map((key) => (
          <button
            key={key}
            type="button"
            data-group={key}
            aria-pressed={group === key}
            onClick={() => setGroup(key)}
          >
            {t(groups[key][0], groups[key][1])}
          </button>
        ))}
        <small role="status">
          {t(cards.length + ' 套', cards.length + (cards.length === 1 ? ' template' : ' templates'))}
        </small>
      </div>
      <div className="template-list">
        {cards.map((id) => {
          const entry = templates[id]
          return (
            <a key={id} href={templateHref(id)} data-template={id}>
              <TemplatePreview id={id} />
              <div className="template-desc">
                <h2>
                  {t(...entry.title)} <Icon name="arrow" size={18} />
                </h2>
                <p>{t(...entry.summary)}</p>
              </div>
            </a>
          )
        })}
      </div>
      {cards.length === 0 && (
        <div className="template-reset">
          <p>{t('没有匹配的模板', 'No matching templates')}</p>
          <Button
            onClick={() => {
              setGroup('all')
              setNeedle('')
            }}
          >
            {t('显示全部', 'Show all')}
          </Button>
        </div>
      )}
    </main>
  )
}
