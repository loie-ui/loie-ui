import { useCallback, useEffect, useMemo, useRef, useState, type Key } from 'react'
import { Button, Modal, Switch, Table, useTheme, type Column, type TableQuery } from '@loie-ui/react'
import './remote-table.css'

const states = {
  open: ['待处理', 'Open'],
  active: ['处理中', 'Active'],
  closed: ['已完成', 'Closed'],
} as const
const teams = {
  support: ['客户服务', 'Support'],
  operations: ['运营', 'Operations'],
  product: ['产品', 'Product'],
} as const
const subjects = [
  ['设备预约时间冲突', 'Booking conflict'],
  ['导出记录缺少附件', 'Missing export attachment'],
  ['同步团队成员', 'Sync team members'],
  ['更新巡检周期', 'Inspection schedule'],
  ['核对库存差异', 'Inventory discrepancy'],
  ['申请工作区权限', 'Workspace access'],
  ['调整发货时间', 'Dispatch schedule'],
  ['核验统计数据', 'Verify report totals'],
] as const

type Ticket = {
  id: string
  topic: (typeof subjects)[number]
  team: keyof typeof teams
  status: keyof typeof states
  minutes: number
}
const allRows: Ticket[] = Array.from({ length: 53 }, (_, i) => ({
  id: 'T-' + (401 + i),
  topic: subjects[(i * 5) % subjects.length],
  team: (['operations', 'support', 'product'] as const)[Math.floor(i / 3) % 3],
  status: (['open', 'active', 'closed'] as const)[i % 3],
  minutes: 5 + ((i * 97) % 283),
}))
const pageSize = 6
type Page = { rows: Ticket[]; total: number }

// The simulated endpoint owns filtering, sorting and paging. The table sees
// only this response and never receives the other pages.
function getPage(q: TableQuery): Page {
  const matches = allRows.filter(
    (row) =>
      (!q.filters.team || row.team === q.filters.team) &&
      (!q.filters.status || row.status === q.filters.status),
  )
  const sort = q.sort
  if (sort)
    matches.sort(
      (a, b) =>
        (sort.order === 'ascend' ? 1 : -1) *
        (sort.key === 'minutes' ? a.minutes - b.minutes : a.id.localeCompare(b.id)),
    )
  const offset =
    (Math.min(q.current, Math.max(1, Math.ceil(matches.length / q.pageSize))) - 1) * q.pageSize
  return { rows: matches.slice(offset, offset + q.pageSize), total: matches.length }
}

function readTickets(
  query: TableQuery,
  signal: AbortSignal,
  latency: number,
  fail: boolean,
): Promise<Page> {
  return new Promise((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer)
      reject(new DOMException('Cancelled', 'AbortError'))
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop)
      if (fail) reject(new Error('Simulated outage'))
      else resolve(getPage(query))
    }, latency)
    signal.addEventListener('abort', stop, { once: true })
    if (signal.aborted) stop()
  })
}
const prefix = () => window.location.hash.split('?')[0] || '#/components/Table'
function fromURL(): TableQuery {
  const params = new URLSearchParams(
    typeof window === 'undefined' ? '' : window.location.hash.split('?')[1],
  )
  const status = params.get('rtStatus'),
    team = params.get('rtTeam')
  const key = params.get('rtSort'),
    order = params.get('rtOrder')
  const filters = {
    ...(status && Object.hasOwn(states, status) ? { status } : {}),
    ...(team && Object.hasOwn(teams, team) ? { team } : {}),
  }
  const page = Number(params.get('rtPage') ?? 3)
  return {
    current: Number.isSafeInteger(page) && page > 0 ? Math.min(page, 10000) : 1,
    pageSize,
    filters,
    sort:
      (key === 'minutes' || key === 'id') && (order === 'ascend' || order === 'descend')
        ? { key, order }
        : null,
  }
}
function writeURL(q: TableQuery) {
  const params = new URLSearchParams(window.location.hash.split('?')[1])
  params.set('rtPage', String(q.current))
  const values = {
    rtSort: q.sort?.key,
    rtOrder: q.sort?.order,
    rtTeam: q.filters.team,
    rtStatus: q.filters.status,
  }
  for (const [key, value] of Object.entries(values)) {
    if (value == null) params.delete(key)
    else params.set(key, String(value))
  }
  const hash = prefix() + '?' + params.toString()
  if (window.location.hash !== hash) window.history.pushState(window.history.state, '', hash)
}

type Attempt = { query: TableQuery; fail: boolean }
type Result = { attempt: Attempt; page: Page } | { attempt: Attempt; error: 'failed' | 'cancelled' }

export function RemoteTableDemo() {
  const { t, number } = useTheme()
  const [attempt, setAttempt] = useState<Attempt>(() => ({ query: fromURL(), fail: false }))
  const [result, setResult] = useState<Result | null>(null)
  const [slow, setSlow] = useState(false)
  const [selection, setSelection] = useState<Key[]>([])
  const [detail, setDetail] = useState<Ticket | null>(null)
  const controller = useRef<AbortController | null>(null)
  const latency = useRef(360)
  const query = attempt.query
  const waiting = result?.attempt !== attempt
  const page = !waiting && result && 'page' in result ? result.page : null
  const error = !waiting && result && 'error' in result ? result.error : null
  const text = useCallback((pair: readonly [string, string]) => t(pair[0], pair[1]),[t])
  const statusName = (s: Ticket['status']) => text(states[s])
  const teamName = (s: Ticket['team']) => text(teams[s])
  useEffect(() => {
    const route = prefix()
    const back = () => {
      if (prefix() !== route) return
      setDetail(null)
      setAttempt({ query: fromURL(), fail: false })
    }
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [])
  useEffect(() => {
    const active = new AbortController()
    controller.current = active
    readTickets(attempt.query, active.signal, latency.current, attempt.fail).then(
      (page) => {
        if (!active.signal.aborted && controller.current === active) setResult({ attempt, page })
      },
      () => {
        if (!active.signal.aborted && controller.current === active)
          setResult({ attempt, error: 'failed' })
      },
    )
    return () => {
      active.abort()
      if (controller.current === active) controller.current = null
    }
  }, [attempt])
  const columns = useMemo<Column<Ticket>[]>(
    () => [
      {
        title: t('单号', 'ID'),
        dataIndex: 'id',
        width: 72,
        fixed: 'left',
        sorter: true,
        render: (id) => <strong className="art-id">{id}</strong>,
      },
      {
        title: t('工单主题', 'Subject'),
        dataIndex: 'topic',
        width: 205,
        priority: 3,
        render: (topic) => <span title={text(topic)}>{text(topic)}</span>,
      },
      {
        title: t('团队', 'Team'),
        dataIndex: 'team',
        width: 124,
        priority: 1,
        filters: Object.entries(teams).map(([value, pair]) => ({ value, text: text(pair) })),
        render: (team) => text(teams[team]),
      },
      {
        title: t('等待时长', 'Wait'),
        dataIndex: 'minutes',
        priority: 2,
        width: 112,
        sorter: true,
        align: 'right',
        render: (minutes) => number(minutes) + t(' 分钟', ' min'),
      },
      {
        title: t('状态', 'State'),
        dataIndex: 'status',
        width: 88,
        filters: Object.entries(states).map(([value, pair]) => ({ value, text: text(pair) })),
        render: (status) => (
          <span className="art-state" data-status={status}>
            {text(states[status])}
          </span>
        ),
      },
      {
        title: t('操作', 'Action'),
        ariaLabel: t('操作', 'Action'),
        key: 'view',
        width: 50,
        fixed: 'right',
        align: 'center',
        render: (_, row) => (
          <button
            className="art-view"
            type="button"
            aria-label={t('查看工单', 'Open ticket') + ' ' + row.id}
            onClick={() => setDetail(row)}
          >
            {t('查看', 'View')}
          </button>
        ),
      },
    ],
    [t, number,text],
  )
  function request(next: TableQuery) {
    setDetail(null)
    writeURL(next)
    setAttempt({ query: next, fail: false })
  }
  function cancel() {
    controller.current?.abort()
    setResult({ attempt, error: 'cancelled' })
  }
  return (
    <section className="au-remote-demo" aria-label={t('远端工单示例', 'Remote tickets demo')}>
      <header className="art-bar">
        <div>
          <h3>{t('工单队列', 'Ticket queue')}</h3>
          <p>
            {t(
              '本地模拟接口，每页只返回 6 条。翻页、排序或筛选后可用浏览器后退恢复。',
              'Local API simulation. Each request returns up to six rows. Use Back to restore a previous query.',
            )}
          </p>
        </div>
        <div className="art-tools">
          <Switch
            checked={slow}
            onChange={(value) => {
              setSlow(value)
              latency.current = value ? 1800 : 360
            }}
          >
            {t('慢请求', 'Slow requests')}
          </Switch>
          <Button size="small" onClick={() => setAttempt({ query, fail: true })}>
            {t('模拟失败', 'Simulate error')}
          </Button>
          {waiting ? (
            <Button size="small" onClick={cancel}>
              {t('取消请求', 'Cancel request')}
            </Button>
          ) : (
            <Button size="small" onClick={() => setAttempt({ query, fail: false })}>
              {t('刷新', 'Refresh')}
            </Button>
          )}
        </div>
      </header>
      <div className="art-summary">
        <span>
          {t('跨页已选', 'Selected across pages')} <b>{number(selection.length)}</b>
        </span>
        {!!selection.length && (
          <button type="button" onClick={() => setSelection([])}>
            {t('清空选择', 'Clear selection')}
          </button>
        )}
        <button type="button" onClick={() => request({ current: 1, pageSize, sort: null, filters: {} })}>
          {t('重置查询', 'Reset query')}
        </button>
      </div>
      <Table
        columns={columns}
        dataSource={page?.rows ?? []}
        rowKey="id"
        aria-label={t('工单', 'Tickets')}
        remote
        sort={query.sort}
        filters={query.filters}
        loading={waiting}
        pagination={{ current: query.current, pageSize, total: page?.total }}
        rowSelection={{ selectedRowKeys: selection, onChange: setSelection }}
        onQueryChange={request}
        activeRowKey={detail?.id}
        emptyText={
          error ? (
            <div className="art-error" role={error === 'failed' ? 'alert' : 'status'}>
              <span>
                {error === 'failed'
                  ? t('未能读取工单，请重试。', 'Could not load tickets. Try again.')
                  : t('请求已取消。', 'Request cancelled.')}
              </span>
              <Button size="small" onClick={() => setAttempt({ query, fail: false })}>
                {t('重试', 'Retry')}
              </Button>
            </div>
          ) : (
            t('没有匹配的工单', 'No matching tickets')
          )
        }
      />
      <Modal title={detail?.id} open={!!detail} onCancel={() => setDetail(null)} footer={null}>
        {detail && (
          <dl className="art-detail">
            <dt>{t('工单主题', 'Subject')}</dt>
            <dd>{text(detail.topic)}</dd>
            <dt>{t('团队', 'Team')}</dt>
            <dd>{teamName(detail.team)}</dd>
            <dt>{t('状态', 'State')}</dt>
            <dd>{statusName(detail.status)}</dd>
            <dt>{t('等待时长', 'Wait')}</dt>
            <dd>
              {number(detail.minutes)}
              {t(' 分钟', ' min')}
            </dd>
          </dl>
        )}
      </Modal>
    </section>
  )
}
