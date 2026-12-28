import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import {
  Button,
  Calendar,
  DatePicker,
  Empty,
  Field,
  Icon,
  IconButton,
  Input,
  Modal,
  Segmented,
  Select,
  TimePicker,
  useTheme,
} from '@loie-ui/react'
import './schedule.css'

type Copy = string | [string, string]
interface Entry {
  id: number
  title: Copy
  place: Copy
  group: string
  date: string
  start: string
  end: string
}

const pad = (n: number) => String(n).padStart(2, '0')
const time = (n: number) => pad(Math.floor(n / 60)) + ':' + pad(n % 60)
const minutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3))
const duration = (item: Entry) => minutes(item.end) - minutes(item.start)
const range = (item: Pick<Entry, 'start' | 'end'>) => item.start + '–' + item.end
const firstDate = '0001-01-01'
const lastDate = '9999-12-31'

// Use the device's local day. UTC below is solely for arithmetic on civil dates.
function today() {
  const d = new Date()
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-')
}
function shift(day: string, delta: number) {
  const d = new Date(day)
  d.setUTCDate(d.getUTCDate() + delta)
  return d.getUTCFullYear() < 1 || d.getUTCFullYear() > 9999 ? '' : d.toISOString().slice(0, 10)
}
const monday = (day: string) => shift(day, -((new Date(day).getUTCDay() + 6) % 7))

function sample(start: string) {
  const rows: [number, string, string, string, Copy, Copy?][] = [
    [-6, '10:00', '11:00', 'team', ['选题讨论', 'Story ideas'], ['线上', 'Online']],
    [-4, '13:00', '15:00', 'focus', ['整理素材', 'Sort footage']],
    [0, '09:00', '10:00', 'team', ['周例会', 'Team sync'], ['松间会议室', 'Pine room']],
    [0, '13:30', '15:30', 'focus', ['封面草图', 'Cover sketches'], ['工作室', 'Studio']],
    [1, '10:00', '11:30', 'focus', ['撰写专栏', 'Write column']],
    [1, '12:30', '13:30', 'personal', ['和小满午餐', 'Lunch with Man'], ['街角咖啡', 'Corner Café']],
    [1, '16:00', '17:00', 'team', ['初稿评审', 'Draft review'], ['线上', 'Online']],
    [2, '09:30', '11:30', 'team', ['作者访谈', 'Interview'], ['一号录音棚', 'Studio 1']],
    [2, '14:00', '16:00', 'focus', ['访谈剪辑', 'Edit recording'], ['剪辑室', 'Edit suite']],
    [3, '09:00', '10:00', 'personal', ['游泳', 'Swim'], ['市体育馆', 'City pool']],
    [3, '11:00', '12:00', 'team', ['排版校对', 'Layout review']],
    [3, '15:00', '17:30', 'focus', ['插画上色', 'Illustration'], ['工作室', 'Studio']],
    [4, '10:30', '12:00', 'focus', ['新刊终校', 'Proofreading']],
    [4, '14:30', '15:30', 'team', ['印前确认', 'Print check'], ['印刷厂', 'Print shop']],
    [5, '10:00', '12:00', 'personal', ['陶艺课', 'Pottery class'], ['北岸工坊', 'North studio']],
    [5, '15:30', '17:00', 'personal', ['逛旧书市集', 'Book market'], ['河畔公园', 'Riverside park']],
    [6, '09:30', '11:00', 'personal', ['沿河骑行', 'Bike ride'], ['南桥', 'South bridge']],
    [6, '14:00', '15:30', 'focus', ['阅读笔记', 'Reading notes']],
    [7, '09:00', '10:00', 'team', ['周例会', 'Team sync'], ['松间会议室', 'Pine room']],
    [9, '14:00', '16:00', 'focus', ['下期策划', 'Issue planning']],
  ]
  return rows.map(([offset, startTime, end, group, title, place = ''], index): Entry => ({
    id: index + 1,
    date: shift(start, offset),
    group,
    title,
    place,
    start: startTime,
    end,
  }))
}

// A calendar belongs to one person. A group filter never frees occupied time.
function available(entries: Entry[], date: string, from: number, length: number, except?: number) {
  let start = from
  for (const item of entries
    .filter((e) => e.date === date && e.id !== except)
    .sort((a, b) => minutes(a.start) - minutes(b.start))) {
    if (start + length <= minutes(item.start)) break
    start = Math.max(start, minutes(item.end))
  }
  return start + length <= 1439 ? { start: time(start), end: time(start + length) } : null
}

// Share one scale across all seven columns. Stretch only the intervals needed
// to keep even consecutive short events readable and independently clickable.
function axis(entries: Entry[]) {
  const first = Math.floor(Math.min(540, ...entries.map((e) => minutes(e.start))) / 60)
  const last = Math.ceil(Math.max(1080, ...entries.map((e) => minutes(e.end))) / 60)
  const ticks = Array.from({ length: last - first + 1 }, (_, i) => (first + i) * 60)
  const points = new Set(ticks)
  const starts = new Map<number, number>()
  for (const item of entries) {
    const a = minutes(item.start),
      b = minutes(item.end)
    points.add(a)
    points.add(b)
    starts.set(b, Math.max(a, starts.get(b) ?? 0))
  }
  const positions = new Map<number, number>()
  let y = 0,
    previous = ticks[0]
  for (const m of [...points].sort((a, b) => a - b)) {
    y += ((m - previous) / 60) * 4.35
    const start = starts.get(m)
    if (start !== undefined) y = Math.max(y, positions.get(start)! + 3.6)
    positions.set(m, y)
    previous = m
  }
  const position = (m: number) => positions.get(m)! + 'em'
  return {
    ticks: ticks.slice(0, -1),
    height: y + 'em',
    position,
    block: (a: number, b: number) =>
      ({
        '--ls-y': position(a),
        '--ls-h': positions.get(b)! - positions.get(a)! + 'em',
      }) as CSSProperties,
  }
}

function useScheduleLabels() {
  const { t, locale, date, dir } = useTheme()
  const groups = [
    { value: 'team', label: t('团队', 'Team') },
    { value: 'focus', label: t('专注', 'Focus') },
    { value: 'personal', label: t('个人', 'Personal') },
  ]
  const text = (value: Copy) => (typeof value === 'string' ? value : t(...value))
  const format = (day: string, options: Intl.DateTimeFormatOptions) =>
    date(new Date(day), { ...options, timeZone: 'UTC', calendar: 'gregory' })
  const count = (n: number) => t(n + ' 项日程', n + (n === 1 ? ' event' : ' events'))
  const length = (m: number) =>
    [m >= 60 ? Math.floor(m / 60) + t(' 小时', 'h') : '', m % 60 ? (m % 60) + t(' 分钟', 'm') : '']
      .filter(Boolean)
      .join(' ') || t('0 小时', '0h')
  return { t, locale, dir, groups, text, format, count, length }
}

function Editor({
  entry,
  entries,
  close,
  save,
  remove,
}: {
  entry: Entry
  entries: Entry[]
  close: () => void
  save: (value: Entry) => void
  remove: () => void
}) {
  const { t, groups, text, length } = useScheduleLabels()
  const [draft, setDraft] = useState(entry)
  const [attempted, setAttempted] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const form = useId()
  const title = useRef<HTMLInputElement>(null)
  useEffect(() => {
    title.current?.focus()
  }, [])
  const patch = (values: Partial<Entry>) => setDraft((old) => ({ ...old, ...values }))
  const validDate = draft.date.length === 10 && draft.date >= firstDate && draft.date <= lastDate
  const validTime = !!draft.start && !!draft.end && draft.start < draft.end
  const conflict =
    validDate &&
    validTime &&
    entries.find(
      (item) =>
        item.id !== entry.id &&
        item.date === draft.date &&
        draft.start < item.end &&
        draft.end > item.start,
    )
  const suggestion =
    conflict && available(entries, draft.date, minutes(draft.start), duration(draft), draft.id)
  const empty = !text(draft.title).trim()
  return (
    <Modal
      open
      className="ls-editor"
      width={502}
      maskClosable={false}
      title={entry.id ? t('编辑日程', 'Edit event') : t('新建日程', 'New event')}
      onCancel={close}
      footer={
        <>
          {!!entry.id && (
            <IconButton
              className="ls-delete"
              name="trash"
              tone="danger"
              label={t('删除日程', 'Delete event')}
              onClick={() => setConfirm(true)}
            />
          )}
          <Button className="ls-cancel" onClick={close}>
            {t('取消', 'Cancel')}
          </Button>
          <Button className="ls-save" form={form} type="submit" variant="primary" disabled={!!conflict}>
            {t('保存', 'Save')}
          </Button>
        </>
      }
    >
      <form
        id={form}
        className="ls-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          setAttempted(true)
          if (empty) title.current?.focus()
          else if (!validDate) e.currentTarget.querySelector<HTMLInputElement>('[name="date"]')?.focus()
          else if (!validTime)
            e.currentTarget
              .querySelector<HTMLInputElement>(draft.start ? '[name="end"]' : '[name="start"]')
              ?.focus()
          else if (!conflict)
            save({
              ...draft,
              title: typeof draft.title === 'string' ? draft.title.trim() : draft.title,
              place: typeof draft.place === 'string' ? draft.place.trim() : draft.place,
            })
        }}
      >
        <Field
          label={t('标题', 'Title')}
          required
          error={attempted && empty && t('请输入日程标题', 'Enter an event title')}
        >
          <Input
            name="title"
            ref={title}
            maxLength={100}
            autoComplete="off"
            placeholder={t('安排什么？', 'What’s planned?')}
            value={text(draft.title)}
            onChange={(e) => patch({ title: e.target.value })}
          />
        </Field>
        <div className="ls-pair">
          <Field
            label={t('日期', 'Date')}
            required
            error={attempted && !validDate && t('请选择有效日期', 'Choose a valid date')}
          >
            <DatePicker
              name="date"
              min={firstDate}
              max={lastDate}
              value={draft.date}
              onChange={(date) => patch({ date })}
            />
          </Field>
          <Field label={t('分组', 'Calendar')}>
            <Select
              name="group"
              options={groups}
              value={draft.group}
              onChange={(group) => patch({ group })}
            />
          </Field>
        </div>
        <div className="ls-pair ls-times">
          <Field label={t('开始', 'Start')} required>
            <TimePicker name="start" value={draft.start} onChange={(start) => patch({ start })} />
          </Field>
          <Field label={t('结束', 'End')} required>
            <TimePicker name="end" value={draft.end} onChange={(end) => patch({ end })} />
          </Field>
        </div>
        {conflict ? (
          <div className="ls-conflict" role="alert">
            <Icon name="alert" size={17} />
            <div>
              {t('时间冲突', 'Time conflict')} · {range(conflict)} {text(conflict.title)}
              {suggestion ? (
                <Button className="ls-suggest" variant="link" onClick={() => patch(suggestion)}>
                  {t('改到 ', 'Move to ') + range(suggestion)}
                </Button>
              ) : (
                <div>
                  {t(
                    '当天剩余时间不足，请改期或缩短时长。',
                    'No later opening today. Change the date or duration.',
                  )}
                </div>
              )}
            </div>
          </div>
        ) : validTime ? (
          <div className="ls-duration">
            <Icon name="clock" size={15} />
            {length(duration(draft))}
          </div>
        ) : (
          <div role="alert" className="ls-time-error">
            {t(
              '请填写同一天内的起止时间，结束须晚于开始。',
              'The end time must be later on the same day.',
            )}
          </div>
        )}
        <Field label={t('地点', 'Location')}>
          <Input
            name="place"
            maxLength={100}
            value={text(draft.place)}
            placeholder={t('选填', 'Optional')}
            onChange={(e) => patch({ place: e.target.value })}
          />
        </Field>
      </form>
      {confirm && (
        <Modal
          open
          className="ls-warning"
          width={380}
          title={t('删除这项日程？', 'Delete this event?')}
          onCancel={() => setConfirm(false)}
          footer={
            <>
              <Button onClick={() => setConfirm(false)}>{t('取消', 'Cancel')}</Button>
              <Button className="ls-confirm" variant="danger" onClick={remove}>
                {t('删除', 'Delete')}
              </Button>
            </>
          }
        >
          <b>{text(entry.title)}</b>
          <br />
          {entry.date} · {range(entry)}
        </Modal>
      )}
    </Modal>
  )
}

export default function Schedule() {
  const { t, locale, dir, groups, text, format, count, length } = useScheduleLabels()
  const [now, setNow] = useState(today)
  const [selected, select] = useState(now)
  const [monthReset, resetMonth] = useState(0)
  const [entries, setEntries] = useState(() => sample(monday(now)))
  const [filter, setFilter] = useState('all')
  const [view, setView] = useState('week')
  const [editing, edit] = useState<Entry | null>(null)
  const [jump, setJump] = useState(false)
  const createButton = useRef<HTMLButtonElement>(null)
  const board = useRef<HTMLDivElement>(null)
  const pendingFocus = useRef<number | null>(null)
  const nextId = useRef(entries.length + 1)
  const heading = useId()
  useEffect(() => {
    const timer = setInterval(() => setNow(today()), 60000)
    return () => clearInterval(timer)
  }, [])
  // A saved event may have moved to a different day or beyond the visible hours.
  useEffect(() => {
    const id = pendingFocus.current
    if (id === null) return
    pendingFocus.current = null
    const card = board.current?.querySelector<HTMLButtonElement>('.ls-event[data-id="' + id + '"]')
    if (card?.getClientRects().length) card.focus()
    else createButton.current?.focus()
  }, [entries])
  const start = monday(selected)
  const days = Array.from({ length: 7 }, (_, i) => shift(start, i)).filter(Boolean)
  const last = days[days.length - 1]
  const week = entries
    .filter((item) => item.date >= start && item.date <= last)
    .sort((a, b) => minutes(a.start) - minutes(b.start))
  const shown = week.filter((item) => filter === 'all' || item.group === filter)
  const scale = axis(shown)
  const label = t(
    format(start, { year: 'numeric', month: 'long', day: 'numeric' }) +
      ' – ' +
      format(last, {
        year: start.slice(0, 4) === last.slice(0, 4) ? undefined : 'numeric',
        month: start.slice(0, 7) === last.slice(0, 7) ? undefined : 'long',
        day: 'numeric',
      }),
    new Intl.DateTimeFormat(locale, {
      calendar: 'gregory',
      timeZone: 'UTC',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).formatRange(new Date(start), new Date(last)),
  )
  const summary = (items: Entry[]) => items.reduce((sum, item) => sum + duration(item), 0)
  const total = summary(week)
  const next = shift(selected, 7) || (last < lastDate ? lastDate : '')
  const previous = shift(selected, -7)
  const create = (date: string, hour?: number) => {
    const slot =
      hour === undefined ? (available(entries, date, 540, 60) ?? available(entries, date, 0, 60)) : null
    const from = hour ?? 540
    edit({
      id: 0,
      title: '',
      place: '',
      date,
      group: filter === 'all' ? 'team' : filter,
      start: slot?.start ?? time(from),
      end: slot?.end ?? time(Math.min(from + 60, 1439)),
    })
  }
  const save = (item: Entry) => {
    const id = item.id || nextId.current++
    pendingFocus.current = id
    if (item.id) setEntries(entries.map((e) => (e.id === id ? item : e)))
    else setEntries([...entries, { ...item, id }])
    if (filter !== 'all' && item.group !== filter) setFilter('all')
    select(item.date)
    edit(null)
  }
  const empty = (date?: string) => (
    <Empty
      className="ls-empty"
      description={
        filter === 'all'
          ? date
            ? t('这一天还没有安排', 'No events this day')
            : t('本周还没有安排', 'No events this week')
          : t('此分组暂无日程', 'No matching events')
      }
    >
      {filter !== 'all' ? (
        <Button onClick={() => setFilter('all')}>{t('显示全部', 'Show all')}</Button>
      ) : (
        <Button icon={<Icon name="plus" />} onClick={() => create(date ?? selected)}>
          {t('添加日程', 'Add event')}
        </Button>
      )}
    </Empty>
  )
  return (
    <section className="ls-schedule" aria-labelledby={heading} data-view={view}>
      <header className="ls-header">
        <div className="ls-title">
          <h1 id={heading}>{t('日程安排', 'Calendar')}</h1>
          <button type="button" className="ls-range" aria-haspopup="dialog" onClick={() => setJump(true)}>
            <span aria-live="polite">{label}</span>
            <Icon name="down" size={15} />
          </button>
        </div>
        <div className="ls-nav">
          <IconButton
            className="ls-prev"
            label={t('上一周', 'Previous week')}
            name={dir === 'rtl' ? 'right' : 'left'}
            disabled={!previous}
            onClick={() => select(previous)}
          />
          <Button
            className="ls-today"
            onClick={() => {
              select(today())
              // The calendar can browse a different month without changing
              // the selected day. Today must reset that independent cursor.
              resetMonth((n) => n + 1)
            }}
          >
            {t('今天', 'Today')}
          </Button>
          <IconButton
            className="ls-next"
            label={t('下一周', 'Next week')}
            name={dir === 'rtl' ? 'left' : 'right'}
            disabled={!next}
            onClick={() => select(next)}
          />
        </div>
        <Segmented
          className="ls-view"
          value={view}
          onChange={setView}
          options={[
            { value: 'week', label: t('周视图', 'Week') },
            { value: 'agenda', label: t('列表', 'Agenda') },
          ]}
        />
        <Button
          ref={createButton}
          className="ls-create"
          variant="primary"
          aria-label={t('新建日程', 'New event')}
          icon={<Icon name="plus" />}
          onClick={() => create(selected)}
        >
          <span>{t('新建日程', 'New event')}</span>
          <span>{t('新建', 'New')}</span>
        </Button>
      </header>
      <div className="ls-workspace">
        <aside className="ls-rail">
          <Calendar
            key={monthReset}
            className="ls-month"
            value={selected}
            onChange={select}
            firstDayOfWeek={1}
          />
          <div className="ls-summary">
            <div>
              <b>{t('本周安排', 'This week')}</b>
              <span>
                {count(week.length)} · {length(total)}
              </span>
            </div>
            <div className="ls-bar" aria-hidden="true">
              {groups.map((g) => (
                <i
                  key={g.value}
                  data-group={g.value}
                  style={{ flex: summary(week.filter((item) => item.group === g.value)) }}
                />
              ))}
            </div>
          </div>
          <div role="group" aria-label={t('分组筛选', 'Filter calendars')} className="ls-filters">
            {[{ value: 'all', label: t('全部', 'All') }, ...groups].map((g) => {
              const n =
                g.value === 'all' ? week.length : week.filter((item) => item.group === g.value).length
              return (
                <button
                  type="button"
                  key={g.value}
                  className="ls-filter"
                  data-group={g.value}
                  aria-pressed={filter === g.value}
                  onClick={() => setFilter(g.value)}
                >
                  {g.value === 'all' ? <Icon name="grid" size={15} /> : <i />}
                  {g.label}
                  <span>{n}</span>
                </button>
              )
            })}
          </div>
        </aside>
        <div ref={board} className="ls-board">
          <div className="ls-dates">
            <span className="ls-zone">{t('本地', 'Local')}</span>
            {days.map((day) => {
              const items = shown.filter((item) => item.date === day)
              return (
                <button
                  className="ls-day"
                  key={day}
                  type="button"
                  data-date={day}
                  aria-label={format(day, { dateStyle: 'full' }) + ' · ' + count(items.length)}
                  aria-pressed={day === selected}
                  aria-current={day === now ? 'date' : undefined}
                  onClick={() => select(day)}
                >
                  <span>{format(day, { weekday: 'short' })}</span>
                  <strong>{Number(day.slice(8))}</strong>
                  <span className="ls-dots" aria-hidden="true">
                    {groups.map(
                      (g) =>
                        items.some((item) => item.group === g.value) && (
                          <i data-group={g.value} key={g.value} />
                        ),
                    )}
                  </span>
                </button>
              )
            })}
          </div>
          {!shown.length ? (
            empty()
          ) : (
            <div className="ls-body" style={{ '--ls-height': scale.height } as CSSProperties}>
              <div className="ls-hours" aria-hidden="true">
                {scale.ticks.map((m) => (
                  <span key={m} style={{ top: scale.position(m) }}>
                    {time(m)}
                  </span>
                ))}
              </div>
              {days.map((day) => {
                const items = shown.filter((item) => item.date === day)
                const dayName = format(day, { month: 'short', day: 'numeric', weekday: 'short' })
                return (
                  <div
                    className="ls-column"
                    key={day}
                    data-active={day === selected}
                    data-empty={!items.length}
                    data-date={day}
                  >
                    <div className="ls-day-title">
                      <b>{dayName}</b>
                      <span>{length(summary(items))}</span>
                      <IconButton
                        name="plus"
                        label={t('添加日程', 'Add event') + ' · ' + dayName}
                        onClick={() => create(day)}
                      />
                    </div>
                    <div className="ls-slots">
                      {scale.ticks.map((m) => (
                        <button
                          key={m}
                          className="ls-slot"
                          type="button"
                          style={scale.block(m, m + 60)}
                          aria-label={t('新建日程', 'New event') + ' · ' + dayName + ' ' + time(m)}
                          tabIndex={-1}
                          onClick={() => create(day, m)}
                        >
                          <Icon name="plus" size={16} />
                        </button>
                      ))}
                    </div>
                    {items.map((item) => {
                      const group = groups.find((g) => g.value === item.group)!.label
                      const place = text(item.place)
                      const description = [dayName, range(item), text(item.title), group, place]
                        .filter(Boolean)
                        .join(' · ')
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className="ls-event"
                          data-id={item.id}
                          data-group={item.group}
                          data-long={duration(item) >= 90}
                          style={scale.block(minutes(item.start), minutes(item.end))}
                          aria-label={description}
                          title={description}
                          aria-haspopup="dialog"
                          onClick={() => edit(item)}
                        >
                          <strong>{text(item.title)}</strong>
                          <span className="ls-clock" dir="ltr">
                            {range(item)}
                          </span>
                          {place && (
                            <span className="ls-place">
                              <Icon name="location" size={13} />
                              <span>{place}</span>
                            </span>
                          )}
                          <span className="ls-group">{group}</span>
                        </button>
                      )
                    })}
                    {!items.length && day === selected && (
                      <div className="ls-day-empty">{empty(day)}</div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
      {jump && (
        <Modal
          open
          title={t('跳转到日期', 'Go to date')}
          className="ls-jump"
          width={390}
          onCancel={() => setJump(false)}
          footer={null}
        >
          <Calendar
            value={selected}
            firstDayOfWeek={1}
            onChange={(day) => {
              select(day)
              setJump(false)
            }}
          />
        </Modal>
      )}
      {editing && (
        <Editor
          entry={editing}
          entries={entries}
          close={() => edit(null)}
          save={save}
          remove={() => {
            pendingFocus.current = 0
            setEntries(entries.filter((item) => item.id !== editing.id))
            edit(null)
          }}
        />
      )}
    </section>
  )
}
