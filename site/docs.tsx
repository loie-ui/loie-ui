import { useState } from 'react'
import { version as kitVersion } from '../packages/ui/package.json'
import { Button, Card, CodeBlock, Empty, SearchInput, useTheme } from '@loie-ui/react'
import { catalog } from './generated/catalog'
import { ExtraDemo, CursorDemo } from './patterns'
import { Heading } from './heading'
import { ApiReference } from './api-reference'
import { exampleSource } from './code-samples'
import { PackNote } from './pack-note'

const groups: Record<string, [string, string]> = {
  base: ['基础', 'General'],
  layout: ['布局', 'Layout'],
  navigation: ['导航', 'Navigation'],
  forms: ['数据录入', 'Forms'],
  data: ['数据展示', 'Data'],
  feedback: ['操作反馈', 'Feedback'],
  ai: ['AI 应用', 'AI'],
  fantasy: ['特色', 'Adventure'],
}
export default function Docs({ name }: { name?: string }) {
  const { locale, t, theme, themeId, mode, size } = useTheme()
  const [filter, set] = useState('')
  const matches = catalog.filter((c) =>
    [c.name, c.zh, c.en].some((text) => text.toLowerCase().includes(filter.trim().toLowerCase())),
  )
  const item = catalog.find((c) => c.name === name)
  const external = themeId !== theme
  const code = exampleSource({ theme, mode, locale, size, external }, item)
  const [registry, setRegistry] = useState(true)
  const packageNames = external ? ['themes', 'react', 'characters'] : ['themes', 'react']
  const install = packageNames
    .map((id) =>
      registry ? '@loie-ui/' + id + '@' + kitVersion : './loie-ui-' + id + '-' + kitVersion + '.tgz',
    )
    .join(' ')
  return (
    <main className="guide">
      <aside>
        <a href="#/components" className="index-title" onClick={() => set('')}>
          {t('组件总览', 'Components')} <small>{catalog.length}</small>
        </a>
        <SearchInput
          aria-label={t('搜索组件', 'Search components')}
          value={filter}
          onChange={(e) => set(e.target.value)}
          placeholder={t('中文或组件名', 'Search by name')}
        />
        <div className="directory">
          {!matches.length && (
            <Empty description={t('没有匹配的组件', 'No matching components')}>
              <Button size="small" onClick={() => set('')}>
                {t('清空', 'Clear')}
              </Button>
            </Empty>
          )}
          {Object.entries(groups).map(([group, label]) => {
            const rows = matches.filter((c) => c.group === group)
            return rows.length ? (
              <section key={group}>
                <b>
                  {t(...label)} <small>{rows.length}</small>
                </b>
                {rows.map((c) => (
                  <a
                    key={c.name}
                    href={'#/components/' + c.name}
                    aria-current={name === c.name ? 'page' : undefined}
                  >
                    {c.name}
                    {locale === 'zh-CN' && <small>{c.zh}</small>}
                  </a>
                ))}
              </section>
            ) : null
          })}
        </div>
      </aside>
      {item ? (
        <article className="details" key={item.name}>
          <div className="crumbs">
            <a href="#/components">{t('组件', 'Components')}</a> / {t(...groups[item.group])}
          </div>
          <h1>
            {item.name} {item.name !== t(item.zh, item.en) && <small>{t(item.zh, item.en)}</small>}
          </h1>
          <p>{t(item.descZh, item.descEn)}</p>
          <Card className="live">{item.name === 'FluidCursor' ? <CursorDemo /> : <item.demo />}</Card>
          <ExtraDemo name={item.name} />
          {item.name === 'DeskCompanion' && (
            <p>
              <a href="#/pets">{t('试用桌宠与表单联动', 'Try the companion and form reactions')} ↗</a>
              {' · '}
              <a href={'./ai/' + locale + '/companion-actions.md'}>
                {t('给自己的页面接入动作', 'Add actions to your app')} ↗
              </a>
            </p>
          )}
          <PackNote external={external} />
          <CodeBlock language="tsx" code={code} />
          {['Notification', 'Toast'].includes(item.name) && (
            <p>
              <a href={'./ai/' + locale + '/useNotification.md'}>
                {t('用 useNotification 更新和关闭通知', 'Update and close notices with useNotification')}{' '}
                ↗
              </a>
            </p>
          )}
          <ApiReference item={item} />
          <a
            className="footlink"
            href={'./ai/' + locale + '/' + item.name + '.md'}
            target="_blank"
            rel="noreferrer"
          >
            {t('打开 Markdown 参考', 'Read the Markdown reference')} ↗
          </a>
        </article>
      ) : (
        <article className="details">
          <Heading
            title={t('组件总览', 'Components')}
            subtitle={t(
              '八个分类，' + catalog.length + ' 个组件',
              catalog.length + ' components in eight categories',
            )}
          />
          <h2>{t('开始使用', 'Getting started')}</h2>
          <p className="getting-started-links">
            <a href="#/workbench">{t('试用个人工作台', 'Try the personal workspace')} ↗</a>
            <a href="#/ai">{t('交给 AI 接入', 'Set up with AI')} ↗</a>
            <a href="#/charts">{t('可选图表组件', 'Optional charts')} ↗</a>
            <a href="https://github.com/loie-ui/loie-ui-packs" target="_blank" rel="noopener noreferrer">
              {t('角色下载与许可', 'Character downloads and terms')} ↗
            </a>
            <a href="https://github.com/loie-ui/loie-ui" target="_blank" rel="noopener noreferrer">
              GitHub ↗
            </a>
          </p>
          <div className="getting-started-links">
            <Button
              type="button"
              aria-pressed={!registry}
              variant={!registry ? 'primary' : 'outline'}
              onClick={() => setRegistry(false)}
            >
              {t('本地安装包', 'Local archives')}
            </Button>
            <Button
              type="button"
              aria-pressed={registry}
              variant={registry ? 'primary' : 'outline'}
              onClick={() => setRegistry(true)}
            >
              npm
            </Button>
          </div>
          <p>
            {registry
              ? t(
                  '在已有 React 18.2 或 19 项目的根目录执行，按需安装可选扩展。',
                  'Run this in a React 18.2 or 19 project. Add extensions only when needed.',
                )
              : t(
                  '先把同一版本的安装包复制到 React 工程里。离线网页不含安装包。',
                  'Copy the matching package archives to your React project first. This offline site does not include them.',
                )}
          </p>
          <CodeBlock language="shell" code={'npm install ' + install} />
          <CodeBlock language="tsx" code={code} />
          <PackNote external={external} />
          {Object.entries(groups).map(([g, title]) => {
            const list = matches.filter((c) => c.group === g)
            return list.length ? (
              <section key={g}>
                <h2>
                  {t(...title)} · {list.length}
                </h2>
                <div className="directory-grid">
                  {list.map((c) => (
                    <a key={c.name} href={'#/components/' + c.name}>
                      <strong>{c.name}</strong>
                      <small>{t(c.zh, c.en)}</small>
                    </a>
                  ))}
                </div>
              </section>
            ) : null
          })}
        </article>
      )}
    </main>
  )
}
