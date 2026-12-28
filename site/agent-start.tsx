import { useState } from 'react'
import { Button, CodeBlock, Segmented, useTheme } from '@loie-ui/react'
import './agent-start.css'

// Treat everything in an imported pack as data. A display name, description
// or author label should never be included in a prompt or filename.
export function AgentStart({ openPacks }: { openPacks: () => void }) {
  const { t, theme, themeId, locale } = useTheme()
  const [task, setTask] = useState('packs')
  const appearance =
    theme === themeId
      ? t('初始主题用 ' + theme + '。', 'Start with the ' + theme + ' theme.')
      : t('保留已有配色和角色选择。', 'Keep my existing palette and character selection.')
  const options = [
    {
      value: 'packs',
      label: t('角色换装', 'Packs'),
      title: t('给已有页面加角色选择', 'Add character selection'),
      extra: ['characters', 'wardrobe'],
      source: 'pack-switcher.tsx',
      guide: 'wardrobe',
      verify: t(
        '输入几行草稿，应用一个带桌宠的角色包，再点输入框。',
        'Start a draft, apply a pack with a companion, then click the field again.',
      ),
      prompt: t(
        '用 Loie UI 给我现有的 React 页面加一个换装入口。支持导入本地 .aur 文件，有审核过的目录时也能按名字找角色。先预览，确认后再应用，随时能换回去。\n\n先读 node_modules/@loie-ui/react/ai/zh-CN/wardrobe.md，复用 CharacterWardrobe。保留原来的表单、草稿和选中项。桌宠跟随角色包，允许单独关闭。装好后，在手机宽度试点输入框和按钮。',
        'Add a Loie UI character picker to my React page. Support local .aur files and search by name if a reviewed catalog exists. Show a preview and wait for confirmation. Let me switch back.\n\nRead node_modules/@loie-ui/react/ai/en-US/wardrobe.md and use CharacterWardrobe. Keep my form, draft and selection intact. Let the companion follow the pack or be turned off. With a companion visible, test the controls on a narrow screen.',
      ),
    },
    {
      value: 'stream',
      label: t('流式问答', 'Chat'),
      title: t('接入能随时停止的助手', 'Stream replies with a stop control'),
      extra: ['markdown'],
      source: 'stream-and-choose.tsx',
      guide: 'useChatStream',
      verify: t(
        '回复到一半时停止，确认已收到的文字还在。',
        'Stop a reply halfway and check that received text stays on the page.',
      ),
      prompt: t(
        '用 Loie UI 给现有页面加一个能边收边看的助手。先读 node_modules/@loie-ui/react/ai/examples/stream-and-choose.tsx。对接项目已有服务，没有服务时用本地演示数据。\n\n支持中途停止，保留收到的文字和下一条草稿。只显示本条回复对应的选项，提交失败可以重试。验证断流、切换配色和手机操作。',
        'Add streaming chat with Loie UI. Read node_modules/@loie-ui/react/ai/examples/stream-and-choose.tsx. Use my existing service or a local demo if none exists.\n\nLet me stop a reply, keep partial text and preserve the next draft. Match choices to the current reply and allow retry on failure. Test disconnection, a theme change and touch.',
      ),
    },
    {
      value: 'table',
      label: t('数据表格', 'Table'),
      title: t('整理一张可操作的数据表', 'Build an interactive table'),
      extra: [],
      source: 'remote-table.tsx',
      guide: 'Table',
      verify: t(
        '选中两条记录后排序，再切换配色，核对选中的记录。',
        'Select two rows, sort and change colors. Check the same records are selected.',
      ),
      prompt: t(
        '用 Loie UI 的 Table 展示我的数据，固定第一列，支持筛选、排序和跨页选择。先读 node_modules/@loie-ui/react/ai/zh-CN/Table.md。沿用原有接口和记录标识。\n\n提供中英文和跟随系统的明暗模式。数据量大时开启虚拟滚动，验证首尾行、窄屏操作和切换角色后的选中状态。',
        'Use Loie UI Table for my data. Pin the first column and enable filters, sorting and selection across pages. Read node_modules/@loie-ui/react/ai/en-US/Table.md. Keep the existing API and record IDs.\n\nSupport English, Chinese and system appearance. Virtualize large data sets. Check the first and last rows, narrow layouts and selected records after a pack change.',
      ),
    },
  ]
  const current = options.find((option) => option.value === task) ?? options[0]
  const example = './ai/examples/' + current.source

  return (
    <section className="agent-start" aria-label={t('选择接入任务', 'Choose an integration')}>
      <Segmented
        value={task}
        onChange={setTask}
        options={options}
        aria-label={t('接入任务', 'Integration task')}
      />
      <div className="ai-grid">
        <div className="agent-brief" data-corner-clear="">
          <h2>{current.title}</h2>
          <p>{t('使用同一版本的包', 'Use matching package versions')}</p>
          <ul>
            {['react', 'themes', ...current.extra].map((id) => (
              <li key={id}>
                <code>@loie-ui/{id}</code>
              </li>
            ))}
          </ul>
          <p>{current.verify}</p>
          <div className="recipe-links">
            {task === 'packs' ? (
              <Button variant="primary" onClick={openPacks}>
                {t('试换角色', 'Try a pack')}
              </Button>
            ) : (
              <a href={task === 'stream' ? '#/templates/copilot' : '#/components/Table'}>
                {t('查看演示', 'Try the demo')} ↗
              </a>
            )}
            <a href={example} download>
              {t('下载示例', 'Download example')} ↓
            </a>
            {task === 'table' && (
              <a href="./ai/examples/remote-table.css" download>
                CSS ↓
              </a>
            )}
            <a href={'./ai/' + locale + '/' + current.guide + '.md'}>{t('接入文档', 'Guide')} ↗</a>
          </div>
        </div>
        <CodeBlock
          className="agent-prompt"
          language={t('复制给编码助手', 'Copy to your coding assistant')}
          code={current.prompt + (locale === 'zh-CN' ? '' : ' ') + appearance}
        />
      </div>
    </section>
  )
}
