import { useState, type ReactNode } from 'react'
import { CodeBlock, Icon, Modal, useTheme } from '@loie-ui/react'
import {
  AreaChart,
  BarChart,
  DonutChart,
  GaugeChart,
  LineChart,
  PieChart,
  RadarChart,
  ScatterChart,
  chartPresets,
  type ChartPreset,
  type ScatterPoint,
} from '@loie-ui/charts'
import '@loie-ui/charts/style.css'
import './chart-gallery.css'

const names: Record<ChartPreset, [string, string]> = {
  theme: ['跟随主题', 'Theme'],
  cute: ['可爱', 'Cute'],
  geek: ['极客', 'Geek'],
  minimal: ['极简', 'Minimal'],
  ink: ['水墨', 'Ink'],
  retro: ['复古', 'Retro'],
}
const sources = [
  [178, 206, 285, 244, 296, 184, 158],
  [86, 109, 98, 146, 177, 112, 96],
  [56, 61, 75, 58, 81, 52, 50],
]
const sum = (v: number[]) => v.reduce((a, b) => a + b, 0)
const byDay = sources[0].map((_, i) => sum(sources.map((s) => s[i])))
const replyTimes = [1.6, 1.3, 1.9, 2.1, 1.8, 1.4, 1.2]
const chatPoints: ScatterPoint[] = [
  [62, 0.7],
  [150, 1.2],
  [300, 1.4],
  [374, 1.3],
  [460, 1.9],
  [596, 1.6],
  [715, 2.3],
  [827, 2.1],
  [868, 2.5],
  [973, 3.1],
  [1054, 3.4],
  [1195, 2.8],
  [1200, 3.5],
  [1300, 4.2],
]
const toolPoints: ScatterPoint[] = [
  [72, 1.1],
  [115, 1.6],
  [231, 1.9],
  [283, 1.6],
  [357, 2.5],
  [525, 3.3],
  [568, 2.9],
  [635, 3.6],
  [680, 3.1],
  [805, 4.2],
  [990, 4.5],
  [1188, 4.1],
  [1258, 5.2],
]
const types = [
  'AreaChart',
  'DonutChart',
  'BarChart',
  'LineChart',
  'ScatterChart',
  'RadarChart',
  'PieChart',
  'GaugeChart',
] as const
type ExampleName = (typeof types)[number]

// Examples and copyable snippets read the same objects. Only the literal,
// local dataset goes into the example code, never the selected pack's metadata.
function source(name: ExampleName, props: object) {
  const attributes = Object.entries(props)
    .map(([key, v]) => '    ' + key + '={' + JSON.stringify(v) + '}')
    .join('\n')
  return (
    'import { ' +
    name +
    " } from '@loie-ui/charts'\nimport '@loie-ui/charts/style.css'\n\nexport default function Example() {\n  return (\n    <" +
    name +
    '\n' +
    attributes +
    '\n    />\n  )\n}'
  )
}

export default function ChartGallery() {
  const { t, number } = useTheme()
  const [preset, change] = useState<ChartPreset>('theme')
  const [day, choose] = useState(-1)
  const [example, setExample] = useState<ExampleName>()
  const labels = t('周一 周二 周三 周四 周五 周六 周日', 'Mon Tue Wed Thu Fri Sat Sun').split(' ')
  const focus = day === -1 ? t('本周', 'This week') : labels[day]
  const channels = [t('网页', 'Web'), t('移动端', 'Mobile'), t('接口', 'API')]
  const conversations = sources.map((values, index) => ({
    name: channels[index],
    value: day < 0 ? sum(values) : values[day],
  }))
  const total = sum(conversations.map((v) => v.value))
  const common = { preset, height: 250 }
  const area = {
    ...common,
    'aria-label': t('选择日期查看会话来源', 'Select a day to see conversation sources'),
    categories: labels,
    series: [
      { name: t('本周', 'This week'), data: byDay },
      { name: t('上周', 'Last week'), data: [280, 320, 346, 298, 362, 240, 219] },
    ],
  }
  const donut = {
    ...common,
    'aria-label': t('会话来源', 'Conversation sources'),
    data: conversations,
    centerValue: number(total),
    centerLabel: focus,
  }
  const bar = {
    ...common,
    'aria-label': t('工具调用次数', 'Tool runs'),
    categories: labels,
    series: [
      { name: t('搜索', 'Search'), data: [97, 154, 169, 120, 179, 95, 104] },
      { name: t('写作', 'Writing'), data: [61, 108, 91, 126, 139, 86, 55] },
    ],
  }
  const line = {
    ...common,
    'aria-label': t('首次回复时间（秒）', 'Time to first reply (s)'),
    categories: labels,
    series: [{ name: t('秒', 'Seconds'), data: replyTimes }],
    legend: false,
  }
  const scatter = {
    ...common,
    'aria-label': t('输入长度与耗时', 'Input length and latency'),
    series: [
      { name: t('对话', 'Chat'), data: chatPoints },
      { name: t('工具', 'Tools'), data: toolPoints },
    ],
  }
  const radar = {
    ...common,
    'aria-label': t('模型表现', 'Model scores'),
    indicators: [
      t('推理', 'Logic'),
      t('速度', 'Speed'),
      t('检索', 'Search'),
      t('代码', 'Code'),
      t('写作', 'Writing'),
    ].map((name) => ({ name, max: 100 })),
    series: [
      { name: 'Lyra', data: [84, 66, 79, 93, 75] },
      { name: 'Orion', data: [69, 94, 86, 68, 92] },
    ],
  }
  const pie = {
    ...common,
    'aria-label': t('用户反馈', 'Feedback'),
    data: [
      { name: t('有帮助', 'Helpful'), value: 378 },
      { name: t('一般', 'Neutral'), value: 95 },
      { name: t('需改进', 'Needs work'), value: 40 },
    ],
  }
  const gauge = { ...common, 'aria-label': t('任务完成率', 'Completion rate'), value: 94.6, unit: '%' }
  const examples: Record<
    ExampleName,
    { title: string; data: object; chart: ReactNode; caption?: ReactNode }
  > = {
    AreaChart: {
      title: t('每日会话', 'Daily conversations'),
      data: area,
      chart: (
        <AreaChart
          {...area}
          selectedIndex={day}
          onSelect={(point) => choose((previous) => (previous === point.index ? -1 : point.index))}
        />
      ),
      caption: (
        <div className="lc-day-choice">
          <span>{t('选择一天，查看会话来源', 'Choose a day to see its sources')}</span>
          <button type="button" onClick={() => choose(-1)} disabled={day === -1}>
            {t('查看整周', 'Full week')}
          </button>
        </div>
      ),
    },
    DonutChart: {
      title: donut['aria-label'],
      data: donut,
      chart: <DonutChart {...donut} />,
      caption: (
        <p aria-live="polite" data-summary={day}>
          {focus} · {number(total)} {t('次会话', 'conversations')}
        </p>
      ),
    },
    BarChart: { title: bar['aria-label'], data: bar, chart: <BarChart {...bar} /> },
    LineChart: {
      title: line['aria-label'],
      data: line,
      chart: <LineChart {...line} formatValue={(v) => number(v) + ' s'} />,
    },
    ScatterChart: {
      title: scatter['aria-label'],
      data: scatter,
      chart: <ScatterChart {...scatter} />,
      caption: <p>{t('横轴为输入 Token 数，纵轴为秒。', 'Input tokens on X, seconds on Y.')}</p>,
    },
    RadarChart: {
      title: radar['aria-label'],
      data: radar,
      chart: <RadarChart {...radar} />,
      caption: <p>{t('各项满分 100 分。', 'Scores out of 100.')}</p>,
    },
    PieChart: { title: pie['aria-label'], data: pie, chart: <PieChart {...pie} /> },
    GaugeChart: { title: gauge['aria-label'], data: gauge, chart: <GaugeChart {...gauge} /> },
  }
  return (
    <main className="page lc-page">
      <div className="lc-heading">
        <div>
          <h1>{t('数据图表', 'Charts')}</h1>
          <p>{t('基于 Apache ECharts · 本地示例数据', 'Apache ECharts · Sample data')}</p>
        </div>
        <a href="#/templates/analytics">
          {t('打开用量分析模板', 'Open usage template')} <Icon name="arrow" size={17} />
        </a>
      </div>
      <div className="lc-presets" role="group" aria-label={t('图表风格', 'Chart styles')}>
        {chartPresets.map((key) => (
          <button
            type="button"
            key={key}
            data-preset={key}
            aria-pressed={key === preset}
            onClick={() => change(key)}
          >
            <span className="lc-marks" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            {t(...names[key])}
          </button>
        ))}
      </div>
      <div className="lc-scenes">
        {types.map((key) => {
          const { title, chart, caption } = examples[key]
          return (
            <article className="lc-card" key={key} data-example={key}>
              <header>
                <h2>{title}</h2>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => setExample(key)}
                  aria-label={t('查看代码', 'View code') + ' · ' + key}
                >
                  {key}
                  <Icon name="code" size={16} />
                </button>
              </header>
              {chart}
              {caption}
            </article>
          )
        })}
      </div>
      <Modal
        title={example ?? ''}
        open={!!example}
        onCancel={() => setExample(undefined)}
        width="min(94vw,760px)"
        footer={null}
      >
        {example && (
          <div className="lc-source">
            <p>
              {t(
                '在现有 ThemeProvider 下使用。图表与样式由可选的 @loie-ui/charts 包提供。',
                'Use inside a ThemeProvider. Install the optional @loie-ui/charts package for charts and styles.',
              )}
            </p>
            <CodeBlock language="tsx" code={source(example, examples[example].data)} />
            <a href="./ai/charts.md" download>
              {t('下载图表 API', 'Download chart API')} <Icon name="download" size={16} />
            </a>
          </div>
        )}
      </Modal>
    </main>
  )
}
