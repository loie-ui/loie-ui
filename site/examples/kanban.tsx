import { useEffect, useId, useRef, useState } from 'react'
import {
  Avatar,
  Button,
  DatePicker,
  Dropdown,
  Field,
  Icon,
  IconButton,
  Input,
  Modal,
  Progress,
  Select,
  TextArea,
  useTheme,
} from '@loie-ui/react'
import './kanban.css'

type Copy = string | [string, string]
interface Task {
  id: number
  title: Copy
  notes: Copy
  lane: string
  priority: string
  owner: string
  due: string
  cover: string
}

function day(offset = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}

function sample() {
  const rows: [number, Copy, string, string, string, number, string?, Copy?][] = [
    [
      31,
      ['约访最后一位守塔人', 'Interview the last keeper'],
      'todo',
      'high',
      'lin',
      2,
      '',
      ['先确认上岛的船期，再约录音时间。', 'Check the ferry timetable before booking the recording.'],
    ],
    [32, ['整理沿岸的声音地图', 'Map the sounds of the coast'], 'todo', 'normal', 'kai', 4],
    [33, ['核对摄影师署名', 'Check photo credits'], 'todo', 'low', '', 6],
    [28, ['绘制海岬封面', 'Illustrate the headland cover'], 'doing', 'high', 'yu', 0, 'cape'],
    [
      29,
      ['精简卷首语', 'Trim the editor’s letter'],
      'doing',
      'normal',
      'lin',
      1,
      '',
      ['保留开头的潮汐记录。', 'Keep the opening tide log.'],
    ],
    [30, ['确定首印数量', 'Set the print run'], 'doing', 'low', 'jo', 5],
    [
      24,
      ['校对潮汐时刻表', 'Proofread the tide tables'],
      'review',
      'high',
      'kai',
      -1,
      '',
      ['逐站核对当地时间和计量单位。', 'Verify local times and units for each port.'],
    ],
    [26, ['确认折页航线图', 'Approve the foldout route map'], 'review', 'normal', 'yu', 2, 'sail'],
    [21, ['敲定本期选题', 'Finalize the story list'], 'done', 'normal', 'lin', -5],
    [22, ['签收印刷色样', 'Sign off on the color proofs'], 'done', 'high', 'jo', -3],
  ]
  return rows.map(([id, title, lane, priority, owner, offset, cover = '', notes = '']): Task => ({
    id,
    title,
    lane,
    priority,
    owner,
    due: day(offset),
    cover,
    notes,
  }))
}

function useLabels() {
  const { t } = useTheme()
  const lanes = [
    { value: 'todo', label: t('待办', 'To do') },
    { value: 'doing', label: t('进行中', 'In progress') },
    { value: 'review', label: t('待审核', 'In review') },
    { value: 'done', label: t('已完成', 'Done') },
  ]
  const priorities = [
    { value: 'high', label: t('高优先级', 'High') },
    { value: 'normal', label: t('普通', 'Normal') },
    { value: 'low', label: t('低优先级', 'Low') },
  ]
  const people = [
    { value: '', label: t('未分配', 'Unassigned') },
    { value: 'lin', label: t('林遥', 'Lin Yao') },
    { value: 'yu', label: t('余青', 'Yu Qing') },
    { value: 'kai', label: t('陈凯', 'Kai Chen') },
    { value: 'jo', label: t('乔安', 'Jo An') },
  ]
  return {
    t,
    lanes,
    people,
    priorities,
    text: (copy: Copy) => (typeof copy === 'string' ? copy : t(...copy)),
  }
}

// Two optional, local vector covers. They carry no text or task state.
function Cover({ name }: { name: string }) {
  return (
    <svg
      className="lk-cover"
      viewBox="0 0 320 108"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {name === 'cape' ? (
        <>
          <path fill="#c0e2e8" d="M0 0H320V108H0Z" />
          <circle fill="#fff6d4" cx="208" cy="44" r="33" />
          <path fill="#80bbca" d="M0 60H235L261 51 292 47 320 38V108H0Z" />
          <path fill="#267992" d="M0 62H320V108H0Z" />
          <path
            fill="none"
            stroke="#f8f4cb"
            strokeWidth="1.6"
            d="M168 65h75m-58 4h37m-29 5h44m-34 6h22m-41 8h24M263 72h57M102 93h42"
          />
          <path fill="#f9f6e4" d="M88 26h10l4 35H84Z" />
          <path fill="#c84939" d="M84 27v-4h18v4Zm1-10 8-6 8 6Zm2 16h12l1 7H86Zm-2 15h16l1 7H84Z" />
          <path fill="#163c51" d="M88 18h10v5H88ZM0 32l27 7 43 15 38 3 26 11 8 11 27 11 14 18H0Z" />
          <path fill="#406f6e" d="M0 32l27 7 43 15 38 3 26 11-46-5-27 15-35-20L0 62Z" />
          <path
            fill="none"
            stroke="#25546a"
            strokeWidth="1.8"
            d="M132 22q6-1 10 4 2-7 10-8m-1 16q5-1 8 3 2-5 8-6"
          />
        </>
      ) : (
        <>
          <path fill="#ffdead" d="M0 0H320V108H0Z" />
          <circle fill="#ef744e" cx="88" cy="53" r="38" />
          <path fill="#d57252" d="M0 47l34 6 25 14 67-6 25 9 114-6 25-11 30-2V108H0Z" />
          <path fill="#843e48" d="M0 63l45 3 57 19 176-19 42-21V108H0Z" />
          <path fill="#293851" d="M0 73H320V108H0Z" />
          <path fill="#fff4d8" d="M207 10v61h-40ZM211 29v42h25Zm-48 46h77l-12 8h-56Z" />
          <path
            fill="none"
            stroke="#edab73"
            strokeWidth="1.7"
            d="M20 76h129m-95 4h42m-30 5h64m-84 5h31m13 0h12M30 96h60m-15 6h36m52-14h63m-36 6h32m35-12h63"
          />
        </>
      )}
    </svg>
  )
}

function TaskEditor({
  task,
  onSave,
  onDelete,
  onClose,
}: {
  task: Task
  onSave: (task: Task) => void
  onDelete: () => void
  onClose: () => void
}) {
  const { t, lanes, people, priorities, text } = useLabels()
  const [draft, setDraft] = useState(task)
  const [error, setError] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const title = useRef<HTMLInputElement>(null)
  const form = useId()
  useEffect(() => {
    title.current?.focus()
  }, [])
  const covers = [
    { value: '', label: t('无封面', 'No cover') },
    { value: 'cape', label: t('灯塔', 'Lighthouse') },
    { value: 'sail', label: t('帆船', 'Sailboat') },
  ]
  return (
    <Modal
      open
      className="lk-editor"
      width={556}
      maskClosable={false}
      title={task.id ? t('编辑任务', 'Edit task') + ' · CO-' + task.id : t('新建任务', 'New task')}
      onCancel={onClose}
      footer={
        <>
          {!!task.id && (
            <IconButton
              name="trash"
              tone="danger"
              className="lk-delete"
              label={t('删除任务', 'Delete task')}
              title={t('删除任务', 'Delete task')}
              onClick={() => setConfirm(true)}
            />
          )}
          <Button variant="ghost" onClick={onClose}>
            {t('取消', 'Cancel')}
          </Button>
          <Button variant="primary" form={form} type="submit">
            {t('保存', 'Save')}
          </Button>
        </>
      }
    >
      <form
        className="lk-form"
        id={form}
        onSubmit={(event) => {
          event.preventDefault()
          const titleText = text(draft.title).trim()
          if (!titleText) {
            setError(true)
            title.current?.focus()
            return
          }
          const next = {
            ...draft,
            title: titleText === text(task.title) ? task.title : titleText,
            notes: text(draft.notes) === text(task.notes) ? task.notes : draft.notes,
          }
          if ((Object.keys(task) as (keyof Task)[]).every((key) => task[key] === next[key])) onClose()
          else onSave(next)
        }}
      >
        <Field
          label={t('任务标题', 'Task title')}
          required
          error={error && t('请填写任务标题', 'Enter a task title')}
        >
          <Input
            name="title"
            ref={title}
            maxLength={120}
            value={text(draft.title)}
            onInvalid={(e) => {
              e.preventDefault()
              setError(true)
              title.current?.focus()
            }}
            onChange={(e) => {
              setDraft({ ...draft, title: e.target.value })
              setError(false)
            }}
          />
        </Field>
        <Field label={t('备注', 'Notes')}>
          <TextArea
            name="notes"
            rows={3}
            maxLength={1200}
            value={text(draft.notes)}
            onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
          />
        </Field>
        <div className="lk-options">
          <Field label={t('状态', 'Status')}>
            <Select
              name="lane"
              value={draft.lane}
              options={lanes}
              onChange={(lane) => setDraft({ ...draft, lane })}
            />
          </Field>
          <Field label={t('优先级', 'Priority')}>
            <Select
              name="priority"
              value={draft.priority}
              options={priorities}
              onChange={(priority) => setDraft({ ...draft, priority })}
            />
          </Field>
          <Field label={t('负责人', 'Assignee')}>
            <Select
              name="owner"
              value={draft.owner}
              options={people}
              onChange={(owner) => setDraft({ ...draft, owner })}
            />
          </Field>
          <Field label={t('截止日期', 'Due date')}>
            <DatePicker
              name="due"
              max="9999-12-31"
              value={draft.due}
              onChange={(due) => setDraft({ ...draft, due })}
            />
          </Field>
          <Field label={t('卡片封面', 'Card cover')}>
            <Select
              name="cover"
              value={draft.cover}
              options={covers}
              onChange={(cover) => setDraft({ ...draft, cover })}
            />
          </Field>
          {draft.cover && <Cover name={draft.cover} />}
        </div>
      </form>
      <Modal
        open={confirm}
        title={t('删除任务？', 'Delete task?')}
        onCancel={() => setConfirm(false)}
        okText={t('删除', 'Delete')}
        onOk={onDelete}
      >
        {text(task.title)}
      </Modal>
    </Modal>
  )
}

export default function Kanban() {
  const { date, number, size } = useTheme()
  const { t, lanes, people, priorities, text } = useLabels()
  const [tasks, setTasks] = useState(sample)
  const [past, setPast] = useState<Task[][]>([])
  const [future, setFuture] = useState<Task[][]>([])
  const [editing, setEditing] = useState<Task | null>(null)
  const [query, setQuery] = useState('')
  const [owner, setOwner] = useState('all')
  const [priority, setPriority] = useState('')
  const [drag, setDrag] = useState<Task | null>(null)
  const [over, setOver] = useState('')
  const [notice, setNotice] = useState<Copy>('')
  const nextId = useRef(Math.max(...tasks.map((task) => task.id)) + 1)
  const focus = useRef('')
  const root = useRef<HTMLElement>(null)
  const today = day()
  const done = tasks.filter((task) => task.lane === 'done').length
  const filtering = query.trim() || owner !== 'all' || priority
  const matches = (task: Task) =>
    (owner === 'all' || owner === task.owner) &&
    (!priority || priority === task.priority) &&
    ['CO-' + task.id, task.title, task.notes]
      .flat()
      .join(' ')
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  const visible = tasks.filter(matches)

  // Moving between columns remounts a card. Return focus after the dialog or menu has closed.
  useEffect(() => {
    if (focus.current) root.current?.querySelector<HTMLElement>(focus.current)?.focus()
    focus.current = ''
  }, [tasks])

  function clearFilters() {
    setQuery('')
    setOwner('all')
    setPriority('')
  }
  function create(lane: string) {
    setEditing({
      id: 0,
      title: '',
      notes: '',
      lane,
      priority: priority || 'normal',
      owner: owner === 'all' ? '' : owner,
      due: '',
      cover: '',
    })
  }
  function commit(next: Task[], message: Copy) {
    setPast([...past.slice(-29), tasks])
    setFuture([])
    setTasks(next)
    setNotice(message)
    setEditing(null)
  }
  function save(task: Task) {
    const existing = tasks.find((item) => item.id === task.id)
    const saved = existing ? task : { ...task, id: nextId.current++ }
    const moved = existing && existing.lane !== saved.lane
    const next =
      !existing || moved
        ? [saved, ...tasks.filter((item) => item.id !== saved.id)]
        : tasks.map((item) => (item === existing ? saved : item))
    if (!matches(saved)) clearFilters()
    focus.current = '[data-task="' + saved.id + '"] .lk-open'
    commit(
      next,
      !existing
        ? ['已新建任务', 'Task created']
        : moved
          ? ['已移动任务', 'Task moved']
          : ['已保存修改', 'Changes saved'],
    )
  }
  function stopDrag() {
    setOver('')
    setDrag(null)
  }
  return (
    <section className="lk-board" ref={root} aria-label={t('项目看板', 'Project board')}>
      <header className="lk-head">
        <div>
          <div className="lk-issue">
            <svg
              width="26"
              height="17"
              viewBox="0 0 26 17"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M1 5q6-6 12-2t12-2M1 10q6-6 12-2t12-2M1 15q6-6 12-2t12-2" />
            </svg>
            FOLIO / 04
          </div>
          <h1>{t('海岸线特刊', 'The Coast Issue')}</h1>
        </div>
        <div className="lk-progress">
          <span>
            {t('已完成', 'Completed')}{' '}
            <b>
              {number(done)} / {number(tasks.length)}
            </b>
          </span>
          <Progress showInfo={false} percent={tasks.length ? (done * 100) / tasks.length : 0} />
        </div>
        <Button
          className="lk-create"
          variant="primary"
          icon={<Icon name="plus" />}
          onClick={() => create('todo')}
        >
          {t('新建任务', 'New task')}
        </Button>
      </header>
      <div className="lk-tools">
        <div className="lk-filters">
          <div className="lk-search">
            <Icon name="search" size={17} />
            <Input
              type="search"
              aria-label={t('搜索任务', 'Search tasks')}
              placeholder={t('搜索任务或编号', 'Search tasks or ID')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Select
            aria-label={t('按负责人筛选', 'Filter by assignee')}
            value={owner}
            onChange={setOwner}
            options={[{ value: 'all', label: t('全部成员', 'All assignees') }, ...people]}
          />
          <Select
            aria-label={t('按优先级筛选', 'Filter by priority')}
            value={priority}
            onChange={setPriority}
            options={[{ value: '', label: t('全部优先级', 'All priorities') }, ...priorities]}
          />
        </div>
        <div className="lk-history">
          <span role="status">
            {filtering ? t('匹配 ', 'Showing ') + number(visible.length) : text(notice)}
          </span>
          {filtering && (
            <Button
              className="lk-clear"
              variant="text"
              onClick={() => {
                clearFilters()
                root.current?.querySelector<HTMLInputElement>('input[type="search"]')?.focus()
              }}
            >
              {t('清除筛选', 'Clear filters')}
            </Button>
          )}
          <IconButton
            className="lk-undo"
            name="undo"
            label={t('撤销', 'Undo')}
            title={t('撤销', 'Undo')}
            disabled={!past.length}
            onClick={() => {
              setFuture([tasks, ...future])
              setTasks(past[past.length - 1])
              setPast(past.slice(0, -1))
              setNotice(['已撤销', 'Undone'])
              if (past.length === 1) focus.current = '.lk-redo'
            }}
          />
          <IconButton
            className="lk-redo"
            name="redo"
            label={t('重做', 'Redo')}
            title={t('重做', 'Redo')}
            disabled={!future.length}
            onClick={() => {
              setPast([...past, tasks])
              setTasks(future[0])
              setFuture(future.slice(1))
              setNotice(['已重做', 'Redone'])
              if (future.length === 1) focus.current = '.lk-undo'
            }}
          />
        </div>
      </div>

      {filtering && !visible.length ? (
        <p className="lk-empty">{t('没有符合条件的任务', 'No matching tasks')}</p>
      ) : (
        <div className="lk-lanes">
          {lanes.map((lane) => {
            const cards = visible.filter((task) => task.lane === lane.value)
            const addLabel = t('新建任务 · ', 'New task · ') + lane.label
            return (
              <section
                key={lane.value}
                className="lk-lane"
                data-lane={lane.value}
                aria-label={lane.label}
                data-drop={over === lane.value}
                onDragOver={(e) => {
                  if (!drag || drag.lane === lane.value) return
                  e.preventDefault()
                  e.dataTransfer.dropEffect = 'move'
                  setOver(lane.value)
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver('')
                }}
                onDrop={(e) => {
                  if (!drag) return
                  e.preventDefault()
                  if (drag.lane !== lane.value) save({ ...drag, lane: lane.value })
                  stopDrag()
                }}
              >
                <header>
                  <span className="lk-phase" aria-hidden="true">
                    {lane.value === 'done' && <Icon name="check" size={12} strokeWidth={3} />}
                  </span>
                  <h2>{lane.label}</h2>
                  <span>{number(cards.length)}</span>
                  <IconButton
                    name="plus"
                    label={addLabel}
                    title={addLabel}
                    onClick={() => create(lane.value)}
                  />
                </header>
                {!cards.length && (
                  <button type="button" className="lk-add" onClick={() => create(lane.value)}>
                    <Icon name="plus" size={16} />
                    {t('添加任务', 'Add task')}
                  </button>
                )}
                {cards.map((task) => {
                  const person = people.find((item) => item.value === task.owner)!.label
                  const urgency = priorities.find((item) => item.value === task.priority)!.label
                  const overdue = !!task.due && task.due < today && task.lane !== 'done'
                  const due = task.due && new Date(task.due + 'T12:00:00')
                  const move = t('移动任务 ', 'Move task ') + 'CO-' + task.id
                  return (
                    <article
                      key={task.id}
                      className="lk-card"
                      data-task={task.id}
                      draggable
                      data-dragging={drag?.id === task.id}
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = 'move'
                        e.dataTransfer.setData('application/x-loie-task', String(task.id))
                        setDrag(task)
                      }}
                      onDragEnd={stopDrag}
                    >
                      {task.cover && <Cover name={task.cover} />}
                      <div className="lk-meta">
                        <span>CO-{task.id}</span>
                        <span className="lk-priority" data-priority={task.priority}>
                          <i aria-hidden="true" />
                          {urgency}
                        </span>
                        <Dropdown
                          className="lk-move"
                          aria-label={move}
                          trigger={<span title={move}>{t('移动', 'Move')}</span>}
                          value={task.lane}
                          items={lanes}
                          onChange={(lane) => {
                            if (lane !== task.lane) save({ ...task, lane })
                          }}
                        />
                      </div>
                      <button
                        type="button"
                        className="lk-open"
                        aria-haspopup="dialog"
                        onClick={() => setEditing(task)}
                      >
                        {text(task.title)}
                      </button>
                      {task.notes && <p>{text(task.notes)}</p>}
                      <div className="lk-bottom">
                        <span className="lk-person" data-person={task.owner}>
                          <Avatar name={person} size={{ small: 24, medium: 27, large: 30 }[size]}>
                            {!task.owner ? <Icon name="user" size={14} /> : undefined}
                          </Avatar>
                          {person}
                        </span>
                        {due && (
                          <time
                            dateTime={task.due}
                            title={date(due, { dateStyle: 'long' })}
                            data-overdue={overdue}
                          >
                            <Icon name={overdue ? 'alert' : 'calendar'} size={15} />
                            {overdue && t('逾期 ', 'Late ')}
                            {task.due === today
                              ? t('今天', 'Today')
                              : date(due, { month: 'short', day: 'numeric' })}
                          </time>
                        )}
                      </div>
                    </article>
                  )
                })}
              </section>
            )
          })}
        </div>
      )}
      <small className="lk-note">
        {t('示例数据仅保留至离开本页。', 'Changes to this sample reset when you leave the page.')}
      </small>
      {editing && (
        <TaskEditor
          task={editing}
          onSave={save}
          onClose={() => setEditing(null)}
          onDelete={() => {
            focus.current = '.lk-undo'
            commit(
              tasks.filter((task) => task.id !== editing.id),
              ['已删除任务', 'Task deleted'],
            )
          }}
        />
      )}
    </section>
  )
}
