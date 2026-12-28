import { themeArtwork } from '@loie-ui/react'
import { Panorama } from './panorama'
import { useEffect, useRef, useState, type Key } from 'react'
import {
  Button,
  ButtonGroup,
  Card,
  TextArea,
  Empty,
  Field,
  Form,
  Icon,
  IconButton,
  Input,
  SearchInput,
  Select,
  Switch,
  Table,
  Tag,
  Toast,
  useTheme,
  type Column,
  type TableSort,
} from '@loie-ui/react'
const places = [
  ['草原', 'Meadow'],
  ['森林', 'Forest'],
  ['海岸', 'Coast'],
  ['雪山', 'Summit'],
  ['山谷', 'Valley'],
] as const
const names = [
  ['风起之丘', 'Windrise hill'],
  ['雾中小径', 'Misty trail'],
  ['海边来信', 'Letters from the coast'],
  ['山间星夜', 'Starlit peaks'],
  ['山谷回声', 'An echo'],
  ['午后的风车', 'Afternoon windmill'],
  ['林中夜话', 'Forest at dusk'],
  ['灯塔日落', 'Lighthouse at sunset'],
  ['冰川之下', 'Beneath the ice'],
  ['金色清晨', 'Golden morning'],
  ['远方的花海', 'Wildflowers'],
  ['鸟鸣时分', 'Dawn chorus'],
]
type Entry = {
  id: string
  zh: string
  en: string
  place: number
  stamp: string
  published: boolean
  body?: string
}
const storage = 'aurelia.demo.journal.v1'
const seed: Entry[] = names.map(([zh, en], i) => ({
  id: 'seed' + i,
  zh,
  en,
  place: i % 5,
  stamp: new Date(Date.UTC(2026, 5, [18, 16, 12, 9, 7, 5, 2, -1, -4, -8, -9, -11][i])).toISOString(),
  published: i % 3 !== 1,
}))
const heroFor = ['clover', 'lyre-night', 'sakura', 'cloudbell-night', 'amber']
function readRecords(): Entry[] {
  try {
    const data = JSON.parse(localStorage.getItem(storage) ?? 'null')
    if (
      Array.isArray(data) &&
      data.every(
        (item) =>
          item &&
          typeof item.id === 'string' &&
          typeof item.zh === 'string' &&
          typeof item.en === 'string' &&
          (item.body == null || typeof item.body === 'string') &&
          Number.isInteger(item.place) &&
          places[item.place] &&
          Number.isFinite(Date.parse(item.stamp)),
      )
    )
      return data
  } catch {
    /* Invalid or blocked local storage falls back to sample entries. */
  }
  return seed
}
// Route changes unmount the demo (including its listeners and animation).
// Keep the editing session in this tab's React tree only. Saving remains explicit.
export type JournalSession = {
  draft?: Entry
  title: string | null
  query: string
  region: string
  page: number
  grid: boolean
  selected: Key[]
  sort: TableSort | null
  sortLocale: string
}
export function Journal({ session }: { session: { current: JournalSession | null } }) {
  const { t, theme, resolvedMode, date, locale, size } = useTheme()
  const [initial] = useState(() => session.current)
  const [entries, setEntries] = useState(readRecords)
  const [query, setQuery] = useState(initial?.query ?? ''),
    [region, setRegion] = useState(initial?.region ?? ''),
    [page, setPage] = useState(initial?.page ?? 1)
  const [grid, setGrid] = useState(initial?.grid ?? false),
    [selected, setSelected] = useState<Key[]>(
      initial?.selected ?? [entries[1]?.id ?? entries[0]?.id].filter(Boolean),
    )
  const [draft, setDraft] = useState<Entry | undefined>(
      initial ? initial.draft : (entries[1] ?? entries[0]),
    ),
    [title, setTitle] = useState<string | null>(initial?.title ?? null)
  const [sort, setSort] = useState<TableSort | null>(initial?.sort ?? null)
  const [sortLocale, setSortLocale] = useState(initial?.sortLocale ?? locale)
  useEffect(() => {
    session.current = { query, region, page, grid, selected, draft, title, sort, sortLocale }
  }, [session, query, region, page, grid, selected, draft, title, sort, sortLocale])
  const [notice, setNotice] = useState<{ key: number; error: boolean } | null>(null)
  const [invalid, setInvalid] = useState(false),
    input = useRef<HTMLInputElement>(null)
  const label = (r: Entry) => t(r.zh, r.en)
  const location = (i: number) => t(places[i][0], places[i][1])
  const options = places.map((_, i) => ({ value: String(i), label: location(i) }))
  const filtered = entries.filter(
    (e) =>
      (!region || region === String(e.place)) &&
      [e.zh, e.en, e.body ?? '', ...places[e.place]].some((v) =>
        v.toLocaleLowerCase(locale).includes(query.trim().toLocaleLowerCase(locale)),
      ),
  )
  const start = (entry?: Entry) => {
    setDraft(
      entry
        ? { ...entry }
        : {
            id: '',
            zh: '',
            en: '',
            stamp: new Date().toISOString(),
            place: Number(region),
            published: false,
          },
    )
    setTitle(null)
    setInvalid(false)
    if (!entry || matchMedia('(max-width: 800px)').matches)
      requestAnimationFrame(() => {
        input.current?.focus()
        input.current?.scrollIntoView({ block: 'center' })
      })
  }
  const cancel = () => {
    setDraft(undefined)
    setTitle(null)
    setInvalid(false)
  }
  function save() {
    if (!draft) return
    const text = (title ?? label(draft)).trim()
    if (!text) {
      setInvalid(true)
      input.current?.focus()
      return
    }
    const next = {
      ...draft,
      id: draft.id || 'local-' + Date.now(),
      ...(title == null ? {} : { zh: text, en: text }),
    }
    const rows = draft.id ? entries.map((r) => (r.id === draft.id ? next : r)) : [next, ...entries]
    try {
      localStorage.setItem(storage, JSON.stringify(rows))
    } catch {
      setNotice({ key: Date.now(), error: true })
      return
    }
    setEntries(rows)
    setDraft(next)
    setTitle(null)
    setNotice({ key: Date.now(), error: false })
    if (!draft.id || query || region) {
      setQuery('')
      setRegion('')
      setPage(1)
    }
  }
  // Scaled copies of the banners, 144 and 288 pixels high. A list row shows 48.
  const cover = (r: Entry, _height: 144 | 288 = 144) => './art/' + heroFor[r.place] + '.svg'
  const state = (r: Entry) => (
    <Tag color={r.published ? 'success' : 'var(--au-muted)'}>
      <Icon size={14} name={r.published ? 'check' : 'edit'} />
      {r.published ? t('已发布', 'Published') : t('草稿', 'Draft')}
    </Tag>
  )
  const formatted = (r: Entry) =>
    date(new Date(r.stamp), { month: '2-digit', day: '2-digit', timeZone: 'UTC' })
  // A sort is a user action. Changing display language should not move an edited row to another page.
  const sortTitle = (r: Entry) => (sortLocale === 'zh-CN' ? r.zh : r.en)
  const sortPlace = (r: Entry) => places[r.place][sortLocale === 'zh-CN' ? 0 : 1]
  const columns: Column<Entry>[] = [
    {
      key: 'title',
      title: t('名称', 'Name'),
      width: locale === 'en-US' ? 248 : 216,
      sorter: (a, b) => sortTitle(a).localeCompare(sortTitle(b), sortLocale),
      render: (_, r) => (
        <button type="button" className="entry-name" title={label(r)} onClick={() => start(r)}>
          <img loading="lazy" src={cover(r)} alt="" />
          <span>{label(r)}</span>
        </button>
      ),
    },
    {
      title: t('地点', 'Location'),
      dataIndex: 'place',
      width: 102,
      sorter: (a, b) => sortPlace(a).localeCompare(sortPlace(b), sortLocale),
      render: (_, r) => location(r.place),
    },
    {
      title: t('日期', 'Date'),
      dataIndex: 'stamp',
      width: 86,
      sorter: true,
      render: (_, r) => formatted(r),
    },
    { title: t('状态', 'Status'), dataIndex: 'published', width: 122, render: (_, r) => state(r) },
  ]
  const hero = themeArtwork(theme, resolvedMode)
  return (
    <main className="journal">
      <div className="masthead">
        <Panorama src={hero} />
        <div className="mast-copy">
          <a className="journal-kicker" href="#/components">
            {t('Loie UI · React 组件库', 'Loie UI · React components')}
            <Icon name="arrow" size={14} />
          </a>
          <h1>
            {t('旅途档案', 'Field journal')}
            <svg aria-hidden viewBox="0 0 250 26" fill="none">
              <path
                d="M8 20C56 -10 200 45 236 5M6 22Q18 13 48 15"
                stroke="currentColor"
                strokeWidth="1.7"
              />
              <path d="M235 1L238 6L245 8L238 10L235 16L232 10L226 8L232 6Z" fill="currentColor" />
            </svg>
          </h1>
          <div className="journal-launch">
            <Button
              size="large"
              variant="primary"
              onClick={() => start()}
              icon={<Icon name="plus" size={22} />}
            >
              {t('新建手记', 'New entry')}
            </Button>
            <a href="#/workbench">
              {t('个人工作台', 'My workspace')} <Icon name="arrow" size={17} />
            </a>
          </div>
        </div>
      </div>
      <div className={'journal-grid' + (!draft ? ' journal-wide' : '')}>
        <Card className="journal-list">
          <div className="journal-tools">
            <SearchInput
              value={query}
              aria-label={t('搜索手记', 'Search entries')}
              placeholder={t('搜索手记', 'Search entries')}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(1)
              }}
            />
            <Select
              aria-label={t('筛选地点', 'Filter location')}
              options={[{ value: '', label: t('全部地点', 'All locations') }, ...options]}
              value={region}
              onChange={(v) => {
                setRegion(v)
                setPage(1)
              }}
            />
            <ButtonGroup aria-label={t('查看方式', 'View')}>
              <IconButton
                name="list"
                label={t('列表', 'List')}
                variant={grid ? 'ghost' : 'primary'}
                aria-pressed={!grid}
                onClick={() => setGrid(false)}
              />
              <IconButton
                label={t('网格', 'Grid')}
                name="grid"
                variant={grid ? 'primary' : 'ghost'}
                aria-pressed={grid}
                onClick={() => setGrid(true)}
              />
            </ButtonGroup>
          </div>
          {!grid ? (
            <Table
              aria-label={t('手记', 'Entries')}
              columns={columns}
              sort={sort}
              onSortChange={(key, order) => {
                setSortLocale(locale)
                setSort(order ? { key, order } : null)
              }}
              dataSource={filtered}
              rowKey="id"
              rowHeight={size === 'small' ? 54 : size === 'large' ? 78 : 66}
              activeRowKey={draft?.id}
              onRowClick={(row) => start(row)}
              rowSelection={{ selectedRowKeys: selected, onChange: setSelected }}
              pagination={{ current: page, pageSize: 4, onChange: setPage }}
            />
          ) : filtered.length ? (
            <div className="journal-tiles">
              {filtered.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  aria-pressed={row.id === draft?.id}
                  onClick={() => start(row)}
                >
                  <img alt="" loading="lazy" src={cover(row, 288)} />
                  <b>{label(row)}</b>
                  <small>
                    {location(row.place)} · {formatted(row)}
                  </small>
                </button>
              ))}
            </div>
          ) : (
            <Empty />
          )}
        </Card>
        {draft && (
          <Card
            className="journal-editor"
            title={draft.id ? t('编辑手记', 'Edit entry') : t('新建手记', 'New entry')}
            extra={<IconButton name="close" label={t('关闭编辑器', 'Close editor')} onClick={cancel} />}
          >
            <Form onFinish={save}>
              <Field
                label={t('标题', 'Title')}
                error={invalid ? t('请输入标题', 'A title is required') : undefined}
              >
                <Input
                  ref={input}
                  maxLength={72}
                  value={title ?? label(draft)}
                  onChange={(e) => {
                    setTitle(e.target.value)
                    setInvalid(false)
                  }}
                />
              </Field>
              <Field label={t('地点', 'Location')}>
                <Select
                  options={options}
                  value={String(draft.place)}
                  onChange={(v) => setDraft({ ...draft, place: Number(v) })}
                />
              </Field>
              <Field label={t('正文', 'Notes')}>
                <TextArea
                  value={draft.body ?? ''}
                  onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                  maxLength={5000}
                  rows={2}
                  placeholder={t('写下旅途中的片刻…', 'A moment from this journey…')}
                />
              </Field>
              <div className="publish-toggle">
                <span>{t('公开可见', 'Public')}</span>
                <Switch
                  aria-label={t('公开可见', 'Public')}
                  checked={draft.published}
                  onChange={(v) => setDraft({ ...draft, published: v })}
                />
              </div>
              <div className="journal-actions">
                <Button onClick={cancel}>{t('取消', 'Cancel')}</Button>
                <Button variant="primary" type="submit">
                  {t('保存', 'Save')}
                </Button>
              </div>
            </Form>
          </Card>
        )}
      </div>
      <div className="journal-note">
        <span>
          {t('交互示例 · 手记仅存于本浏览器', 'Interactive example · Entries stay in this browser')}
        </span>
        <a href="#/components/Table">
          {t('查看表格组件', 'Explore Table')} <Icon size={16} name="arrow" />
        </a>
      </div>
      {notice && (
        <Toast
          key={notice.key}
          open
          type={notice.error ? 'error' : 'success'}
          message={
            notice.error
              ? t('无法写入本地存储', 'Local storage unavailable')
              : t('手记已保存到本机', 'Saved locally')
          }
          onClose={() => setNotice(null)}
          onOpenChange={(v) => {
            if (!v) setNotice(null)
          }}
        />
      )}
    </main>
  )
}
