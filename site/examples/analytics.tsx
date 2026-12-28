import { useMemo, useState } from 'react'
import {
  Button,
  Drawer,
  Icon,
  Progress,
  Segmented,
  Select,
  Switch,
  Table,
  useMediaQuery,
  useTheme,
  type Column,
  type IconName,
} from '@loie-ui/react'
import { AreaChart, DonutChart } from '@loie-ui/charts'
import '@loie-ui/charts/style.css'
import './analytics.css'

const models = ['Orion Mini', 'Orion Pro', 'Lyra 2']
type Task = { id: string; label: [string, string]; icon: IconName }
type Metric = 'requests' | 'tokens' | 'latency' | 'failed'
const tasks: (Task & { volume: number; input: number; output: number })[] = [
  { id: 'chat', label: ['对话问答', 'Chat'], icon: 'chat', volume: 580, input: 382, output: 173 },
  {
    id: 'summary',
    label: ['文档摘要', 'Summaries'],
    icon: 'file',
    volume: 344,
    input: 1470,
    output: 238,
  },
  {
    id: 'extract',
    label: ['数据提取', 'Extraction'],
    icon: 'database',
    volume: 208,
    input: 763,
    output: 116,
  },
  {
    id: 'review',
    label: ['代码审查', 'Code review'],
    icon: 'code',
    volume: 147,
    input: 1273,
    output: 428,
  },
]
const metrics: { id: Metric; label: [string, string]; icon: IconName }[] = [
  { id: 'requests', label: ['调用次数', 'Requests'], icon: 'streaming' },
  { id: 'tokens', label: ['Token 用量', 'Tokens'], icon: 'token' },
  { id: 'latency', label: ['平均时延', 'Avg. latency'], icon: 'clock' },
  { id: 'failed', label: ['失败次数', 'Failures'], icon: 'alert' },
]

// One local sample per UTC date, model and task. Replace these aggregates with your own data.
function sample() {
  const demand = [
    93, 108, 98, 120, 143, 126, 85, 67, 92, 118, 102, 91, 132, 80, 76, 102, 116, 78, 92, 118, 97, 76, 121,
    140, 110, 134, 91, 144, 167, 147,
  ]
  return Array.from({ length: 60 }, (_, day) => {
    const date = new Date(Date.UTC(2026, 9, 28 + day)).toISOString().slice(0, 10)
    const traffic = day < 30 ? demand[(day + 2) % 30] * 0.78 : demand[day - 30]
    return tasks.flatMap((task, t) =>
      models.map((model, m) => {
        const wave = Math.sin(day * 1.41 + t + 2 * m)
        const requests = Math.round(
          task.volume * traffic * (m === t % 3 ? 0.0055 : 0.00225) * (1 + wave * 0.19),
        )
        const limited = Math.floor(requests * (traffic > 150 ? 0.023 : 0.008) * (1 + wave))
        const timeout = Math.floor(requests * (m + 1) * 0.006 * (1 - wave))
        const completed = requests - limited - timeout
        const input = Math.round(completed * task.input * (1 + wave * 0.12))
        const cached = Math.round(input * (0.22 + m * 0.06 + wave * 0.08))
        return {
          date,
          task: task.id,
          model,
          requests,
          limited,
          timeout,
          cached,
          uncached: input - cached,
          output: Math.round(completed * task.output * (1 - wave * 0.14)),
          elapsedMs: Math.round(
            completed * (306 + t * 90 + m * 148 + wave * 120) + limited * 24 + timeout * 5000,
          ),
        }
      }),
    )
  })
}
type RecordSet = ReturnType<typeof sample>[number]

function totals(rows: RecordSet) {
  const sum = (key: Exclude<keyof RecordSet[number], 'model' | 'task' | 'date'>) =>
    rows.reduce((n, row) => n + row[key], 0)
  const requests = sum('requests')
  const uncached = sum('uncached')
  const cached = sum('cached')
  const output = sum('output')
  const limited = sum('limited')
  const timeout = sum('timeout')
  const failed = limited + timeout
  return {
    requests,
    uncached,
    cached,
    output,
    limited,
    timeout,
    failed,
    tokens: uncached + cached + output,
    latency: requests ? Math.round(sum('elapsedMs') / requests) : 0,
    failureRate: requests ? failed / requests : 0,
  }
}
type Summary = ReturnType<typeof totals>
type TaskRow = Summary & Task

function download(rows: RecordSet) {
  const file = new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = `usage-${rows[0].date}-${rows.at(-1)!.date}.json`
  try {
    link.click()
  } finally {
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
}

function MetricStrip({
  current,
  previous,
  metric,
  onChange,
}: {
  current: Summary
  previous: Summary
  metric: Metric
  onChange: (id: Metric) => void
}) {
  const { t, number } = useTheme()
  return (
    <div className="lx-an-metrics lx-an-panel" role="group" aria-label={t('趋势指标', 'Trend metric')}>
      {metrics.map(({ id, label, icon }) => {
        const change = previous[id] ? (current[id] - previous[id]) / previous[id] : null
        const tone =
          (id === 'failed' || id === 'latency') && change ? (change > 0 ? 'danger' : 'success') : 'ink'
        return (
          <button key={id} type="button" aria-pressed={metric === id} onClick={() => onChange(id)}>
            <span>
              <Icon name={icon} size={17} />
              {t(...label)}
            </span>
            <strong>
              {number(current[id])}
              {id === 'latency' && <small> ms</small>}
            </strong>
            <span>
              <b data-tone={tone}>
                {change === null
                  ? '—'
                  : number(change, {
                      style: 'percent',
                      signDisplay: 'exceptZero',
                      maximumFractionDigits: 1,
                    })}
              </b>
              {t('较上期', 'vs previous')}
            </span>
          </button>
        )
      })}
    </div>
  )
}

type Day = Summary & { date: string }
function Trend({
  series,
  baseline,
  metric,
  picked,
  onPick,
  compare,
  onCompare,
}: {
  series: Day[]
  baseline: Day[]
  metric: Metric
  picked: string
  onPick: (date: string) => void
  compare: boolean
  onCompare: (next: boolean) => void
}) {
  const { t, number, date } = useTheme()
  const name = t(...metrics.find((m) => m.id === metric)!.label)
  const short = (value: string) =>
    date(Date.parse(value), { month: 'numeric', day: 'numeric', timeZone: 'UTC' })
  // Positions in the two series correspond to different calendar dates.
  const periods = compare ? [series, baseline] : [series]
  const selected = Math.max(...periods.map((period) => period.findIndex((day) => day.date === picked)))
  const values = periods.map((period, i) => ({
    name: i === 0 ? t('本期', 'Current') : t('上期', 'Previous'),
    data: period.map((day) => day[metric]),
    pointNames: period.map((day) => short(day.date)),
  }))
  const value = (n: number) => number(n) + (metric === 'latency' ? ' ms' : '')
  return (
    <section className="lx-an-trend lx-an-panel">
      <header className="lx-an-row">
        <h2>
          {name}
          {t('趋势', ' by day')}
        </h2>
        <Switch checked={compare} onChange={onCompare}>
          {t('对比上期', 'Compare periods')}
        </Switch>
      </header>
      <AreaChart
        aria-label={t('按日期查看任务明细', 'View tasks by date')}
        height={262}
        categories={series.map((day) => short(day.date))}
        series={values}
        formatValue={value}
        selectedIndex={selected}
        selectedSeriesIndex={
          selected === -1 ? undefined : periods.findIndex((period) => period[selected]?.date === picked)
        }
        onSelect={({ index, seriesIndex }) => {
          const next = periods[seriesIndex]?.[index]?.date
          if (next) onPick(next === picked ? '' : next)
        }}
      />
      <p className="lx-an-caption" aria-live="polite">
        {picked
          ? t('已按日筛选任务明细', 'Task details filtered to') + ' ' + short(picked)
          : t(
              '点击图表或用左右键选日，按回车查看当天任务。',
              'Click a day or use the arrow keys and Enter to filter tasks.',
            )}
      </p>
    </section>
  )
}

function TokenMix({ data }: { data: Summary }) {
  const { t, number } = useTheme()
  const slices = [
    { label: t('未缓存输入', 'Uncached input'), count: data.uncached },
    { label: t('缓存输入', 'Cached input'), count: data.cached },
    { label: t('输出', 'Output'), count: data.output },
  ]
  const share = (count: number) => (data.tokens ? count / data.tokens : 0)
  return (
    <section className="lx-an-mix lx-an-panel">
      <h2>{t('Token 构成', 'Token breakdown')}</h2>
      <DonutChart
        className="lx-an-ring"
        aria-label={t('Token 构成', 'Token breakdown')}
        height={202}
        centerValue={number(data.tokens, { notation: 'compact', maximumFractionDigits: 1 })}
        centerLabel={t('总用量', 'Total tokens')}
        data={slices.map(({ label, count }) => ({ name: label, value: count }))}
      />
      <dl>
        {slices.map(({ label, count }, i) => (
          <div key={i}>
            <dt>{label}</dt>
            <dd>{number(count)}</dd>
            <dd>{number(share(count), { style: 'percent', maximumFractionDigits: 1 })}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function TaskDetail({ row, scope, rows }: { row: TaskRow; scope: string; rows: RecordSet }) {
  const { t, number } = useTheme()
  const byModel = models
    .map((name) => ({
      name,
      ...totals(rows.filter((item) => item.task === row.id && item.model === name)),
    }))
    .filter((item) => item.requests > 0)
  return (
    <div className="lx-an-detail">
      <p>{scope}</p>
      <dl>
        <div>
          <dt>{t('成功次数', 'Successful')}</dt>
          <dd>{number(row.requests - row.failed)}</dd>
        </div>
        <div>
          <dt>{t('失败次数', 'Failures')}</dt>
          <dd>{number(row.failed)}</dd>
        </div>
        <div>
          <dt>{t('平均时延', 'Avg. latency')}</dt>
          <dd>{number(row.latency)} ms</dd>
        </div>
        <div>
          <dt>{t('Token 用量', 'Tokens')}</dt>
          <dd>{number(row.tokens)}</dd>
        </div>
      </dl>
      <h3>{t('各模型用量', 'Usage by model')}</h3>
      {byModel.map((model) => (
        <div key={model.name} className="lx-an-model">
          <Progress
            label={model.name + ' · ' + number(model.requests) + t(' 次调用', ' requests')}
            percent={(model.requests / row.requests) * 100}
          />
          <p>
            {number(model.tokens)} tokens · {number(model.latency)} ms · {t('失败 ', 'Failures ')}
            {number(model.failed)}
          </p>
        </div>
      ))}
      <h3>{t('失败原因', 'Failure reasons')}</h3>
      {row.failed === 0 ? (
        <p>{t('所选范围无失败调用。', 'No failed requests in this selection.')}</p>
      ) : (
        <>
          <div className="lx-an-row">
            <span>{t('请求超时', 'Timeout')}</span>
            <b>{number(row.timeout)}</b>
          </div>
          <div className="lx-an-row">
            <span>{t('触发限流', 'Rate limit')}</span>
            <b>{number(row.limited)}</b>
          </div>
        </>
      )}
    </div>
  )
}

export default function Analytics() {
  const { t, date, number } = useTheme()
  const narrow = useMediaQuery('(max-width: 600px)')
  const [sampleDays] = useState(sample)
  const [days, setDays] = useState(14)
  const [model, setModel] = useState('')
  const [metric, setMetric] = useState<Metric>('requests')
  const [picked, setPicked] = useState('')
  const [compare, setCompare] = useState(true)
  const [detail, setDetail] = useState('')
  const data = useMemo(() => {
    const selected = sampleDays
      .slice(-days * 2)
      .map((rows) => (model ? rows.filter((r) => r.model === model) : rows))
    const series = selected.map((rows) => ({ date: rows[0].date, ...totals(rows) }))
    const records = selected.slice(days).flat()
    return {
      records,
      bothPeriods: selected.flat(),
      series: series.slice(days),
      baseline: series.slice(0, days),
      current: totals(records),
      previous: totals(selected.slice(0, days).flat()),
    }
  }, [sampleDays, model, days])

  const { rows, tasksByUsage } = useMemo(() => {
    const rows = picked ? data.bothPeriods.filter((item) => item.date === picked) : data.records
    const tasksByUsage = tasks
      .map(({ id, label, icon }) => ({
        id,
        label,
        icon,
        ...totals(rows.filter((row) => row.task === id)),
      }))
      .sort((a, b) => b.requests - a.requests)
    return { rows, tasksByUsage }
  }, [data, picked])
  const active = tasksByUsage.find((row) => row.id === detail)
  const format = (iso: string, year = false) =>
    date(Date.parse(iso), {
      year: year ? 'numeric' : undefined,
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    })
  const range = format(data.series[0].date, true) + ' – ' + format(data.series.at(-1)!.date) + ' UTC'
  const columns: Column<TaskRow>[] = [
    {
      key: 'task',
      title: t('任务', 'Task'),
      width: narrow ? 154 : 206,
      fixed: 'left',
      render: (_, row) => (
        <button
          type="button"
          className="lx-an-open"
          aria-haspopup="dialog"
          onClick={() => setDetail(row.id)}
        >
          {!narrow && <Icon name={row.icon} size={17} />}
          {t(...row.label)}
          <Icon name="right" size={14} />
        </button>
      ),
    },
    {
      dataIndex: 'requests',
      title: t('调用次数', 'Requests'),
      align: 'right',
      width: narrow ? 124 : 148,
      sorter: true,
      render: (n) => number(n),
    },
    {
      dataIndex: 'tokens',
      title: t('Token 用量', 'Tokens'),
      align: 'right',
      width: 170,
      sorter: true,
      render: (n) => number(n),
    },
    {
      dataIndex: 'latency',
      title: t('平均时延', 'Avg. latency'),
      align: 'right',
      width: 160,
      sorter: true,
      render: (n) => number(n) + ' ms',
    },
    {
      dataIndex: 'failed',
      title: t('失败次数', 'Failures'),
      align: 'right',
      width: 128,
      sorter: true,
      render: (n) => number(n),
    },
    {
      dataIndex: 'failureRate',
      title: t('失败率', 'Failure rate'),
      align: 'right',
      width: 152,
      sorter: true,
      render: (n) => number(n, { style: 'percent', minimumFractionDigits: 2 }),
    },
  ]
  return (
    <section className="lx-analytics">
      <header className="lx-an-row">
        <div>
          <h1>{t('模型用量分析', 'Model usage')}</h1>
          <p>
            {t('模拟数据', 'Sample data')} · {range}
          </p>
        </div>
        <div className="lx-an-filters">
          <Select
            aria-label={t('按模型筛选', 'Filter by model')}
            value={model}
            onChange={setModel}
            options={[
              { value: '', label: t('全部模型', 'All models') },
              ...models.map((value) => ({ label: value, value })),
            ]}
          />
          <Segmented
            aria-label={t('统计周期', 'Reporting period')}
            value={String(days)}
            options={[7, 14, 30].map((n) => ({ value: String(n), label: t(n + ' 天', n + ' days') }))}
            onChange={(value) => {
              setDays(Number(value))
              if (picked && picked < sampleDays.at(-Number(value) * (compare ? 2 : 1))![0].date)
                setPicked('')
            }}
          />
        </div>
      </header>
      <MetricStrip {...data} metric={metric} onChange={setMetric} />
      <div className="lx-an-plots">
        <Trend
          series={data.series}
          baseline={data.baseline}
          metric={metric}
          picked={picked}
          onPick={setPicked}
          compare={compare}
          onCompare={(next) => {
            if (!next && picked && picked < data.series[0].date) setPicked('')
            setCompare(next)
          }}
        />
        <TokenMix data={data.current} />
      </div>
      <section className="lx-an-table lx-an-panel">
        <header className="lx-an-row">
          <h2>{t('任务明细', 'Task details')}</h2>
          <div className="lx-an-filters">
            <Select
              aria-label={t('明细日期', 'Detail date')}
              value={picked}
              onChange={setPicked}
              options={[
                { value: '', label: t('本期全部日期', 'All current dates') },
                ...data.series.map(({ date }) => ({ value: date, label: format(date) })),
                ...(compare
                  ? data.baseline.map(({ date }) => ({
                      value: date,
                      label: t('上期', 'Previous') + ' · ' + format(date),
                    }))
                  : []),
              ]}
            />
            <Button icon={<Icon name="download" size={16} />} onClick={() => download(rows)}>
              {t('导出 JSON', 'Export JSON')}
            </Button>
          </div>
        </header>
        <Table
          aria-label={t('任务明细', 'Task details')}
          columns={columns}
          dataSource={tasksByUsage}
          rowKey="id"
          activeRowKey={detail}
        />
      </section>
      <Drawer
        title={active && t(...active.label)}
        width={432}
        open={!!active}
        onClose={() => setDetail('')}
      >
        {active && (
          <TaskDetail row={active} rows={rows} scope={picked ? format(picked, true) + ' UTC' : range} />
        )}
      </Drawer>
    </section>
  )
}
