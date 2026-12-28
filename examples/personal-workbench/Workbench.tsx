import { useCallback, useEffect, useId, useRef, useState } from 'react'
import {
  Button,
  Checkbox,
  ElementSeal,
  Icon,
  IconButton,
  Input,
  Progress,
  Segmented,
  useTheme,
} from '@loie-ui/react'
import './workbench.css'

type Task = { id: number; title: string; done: boolean }
type StorageState = 'loading' | 'ready' | 'unreadable' | 'unsaved' | 'temporary' | 'conflict'
const key = 'loie.personal-workbench.tasks.v1'
const titleLimit = 160

function decode(raw: string | null): Task[] {
  if (raw === null) return []
  const list: unknown = JSON.parse(raw)
  if (!Array.isArray(list)) throw new Error('Invalid task list')
  const ids = new Set<number>()
  return list.map((record) => {
    const { id, title, done } = record ?? {}
    if (
      !Number.isSafeInteger(id) ||
      id < 1 ||
      ids.has(id) ||
      typeof title !== 'string' ||
      !title.trim() ||
      title.length > titleLimit ||
      typeof done !== 'boolean'
    )
      throw new Error('Invalid task')
    ids.add(id)
    return { id, title, done }
  })
}

// Read after hydration. Only a deliberate edit or retry may write the list.
function useTaskList() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [previous, setPrevious] = useState<Task[] | null>(null)
  const [storage, setStorage] = useState<StorageState>('loading')
  const snapshot = useRef<string | null>(null)
  const load = useCallback(() => {
    try {
      const raw = window.localStorage.getItem(key)
      setTasks(decode(raw))
      snapshot.current = raw
      setStorage('ready')
    } catch {
      setStorage('unreadable')
    }
  }, [])
  useEffect(load, [load])

  function save(next: Task[]) {
    if (storage !== 'ready' && storage !== 'unsaved') return
    try {
      // Another tab may have saved since this page opened.
      if (window.localStorage.getItem(key) !== snapshot.current) {
        setStorage('conflict')
        return
      }
      const encoded = JSON.stringify(next)
      window.localStorage.setItem(key, encoded)
      snapshot.current = encoded
      setStorage('ready')
    } catch {
      setStorage('unsaved')
    }
  }
  function change(next: Task[], undo = false) {
    setPrevious(undo ? null : tasks)
    setTasks(next)
    save(next)
  }
  return {
    tasks,
    storage,
    change,
    load,
    startTemporary: () => setStorage('temporary'),
    retry: () => save(tasks),
    undo: previous && (() => change(previous, true)),
  }
}

export default function Workbench() {
  const { t, number } = useTheme()
  const { tasks, storage, change, load, startTemporary, retry, undo } = useTaskList()
  const [draft, setDraft] = useState('')
  const [filter, setFilter] = useState('all')
  const titleId = useId()
  const field = useRef<HTMLInputElement>(null)
  const undoButton = useRef<HTMLButtonElement>(null)
  const leavingRow = useRef(false)
  const completed = tasks.filter((task) => task.done).length
  const visible = tasks.filter((task) => filter === 'all' || task.done === (filter === 'done'))
  const ready = storage !== 'loading' && storage !== 'unreadable'

  useEffect(() => {
    if (leavingRow.current) undoButton.current?.focus({ preventScroll: true })
    leavingRow.current = false
  }, [tasks])

  return (
    <section className="loie-tasks" aria-labelledby={titleId}>
      <header className="loie-task-heading">
        <ElementSeal size={42} />
        <h1 id={titleId}>{t('我的待办', 'My tasks')}</h1>
        {tasks.length > 0 && (
          <span role="status">
            {number(completed)} / {number(tasks.length)} {t('已完成', 'done')}
          </span>
        )}
      </header>
      {tasks.length > 0 && <Progress percent={(100 * completed) / tasks.length} showInfo={false} />}
      {storage === 'loading' && <p role="status">{t('正在读取待办…', 'Loading tasks…')}</p>}
      {storage === 'unreadable' && (
        <div className="loie-task-error" role="alert">
          <p>
            {t(
              '无法读取本机待办，原记录未改动。',
              'Could not read your tasks. Stored data is unchanged.',
            )}
          </p>
          <Button onClick={load}>{t('重新读取', 'Retry')}</Button>
          <Button onClick={startTemporary}>{t('仅在本页使用', 'Use this tab only')}</Button>
        </div>
      )}
      {ready && (
        <>
          <form
            className="loie-task-entry"
            onSubmit={(event) => {
              event.preventDefault()
              const title = draft.trim()
              if (!title) return
              const ids = new Set(tasks.map((task) => task.id))
              let id = tasks.length + 1
              while (ids.has(id)) id++
              change([{ id, title, done: false }, ...tasks])
              setDraft('')
              if (filter === 'done') setFilter('all')
              field.current?.focus()
            }}
          >
            <Input
              ref={field}
              aria-label={t('新待办', 'New task')}
              placeholder={t('接下来要做什么？', 'What needs doing?')}
              maxLength={titleLimit}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <Button type="submit" variant="primary" disabled={!draft.trim()} icon={<Icon name="plus" />}>
              {t('添加', 'Add')}
            </Button>
          </form>
          {storage === 'unsaved' && (
            <div className="loie-task-error" role="alert">
              <p>
                {t(
                  '未能保存更改，刷新后会丢失。',
                  'Changes could not be saved. Refreshing will discard them.',
                )}
              </p>
              <Button onClick={retry}>{t('重试保存', 'Retry saving')}</Button>
            </div>
          )}
          {storage === 'conflict' && (
            <p role="alert" className="loie-task-error">
              {t(
                '其他页面改动了清单。本页已停止写入，请先复制需要保留的内容再刷新。',
                'The list changed in another tab. Saving is paused. Copy your changes before refreshing.',
              )}
            </p>
          )}
          <div className="loie-task-tools">
            <Segmented
              aria-label={t('按完成状态筛选', 'Filter by status')}
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: t('全部', 'All') },
                { value: 'open', label: t('未完成', 'Open') },
                { value: 'done', label: t('已完成', 'Done') },
              ]}
            />
            <Button
              variant="text"
              ref={undoButton}
              className="loie-task-undo"
              aria-label={t('撤销', 'Undo')}
              title={t('撤销', 'Undo')}
              disabled={!undo}
              icon={<Icon name="undo" />}
              onClick={() => {
                undo?.()
                field.current?.focus()
              }}
            >
              <span>{t('撤销', 'Undo')}</span>
            </Button>
          </div>
          {visible.length ? (
            <ul className="loie-task-list">
              {visible.map(({ id, title, done }) => (
                <li key={id} data-done={done}>
                  <Checkbox
                    checked={done}
                    onChange={(event) => {
                      const checked = event.target.checked
                      leavingRow.current = filter !== 'all'
                      change(tasks.map((task) => (task.id === id ? { ...task, done: checked } : task)))
                    }}
                  >
                    <bdi>{title}</bdi>
                  </Checkbox>
                  <IconButton
                    name="trash"
                    label={t('删除', 'Delete') + ' ' + title}
                    onClick={() => {
                      leavingRow.current = true
                      change(tasks.filter((task) => task.id !== id))
                    }}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="loie-task-empty" role="status">
              {tasks.length === 0
                ? t(
                    '还没有待办。写下第一件想做的事吧。',
                    'Your list is empty. Add your first task above.',
                  )
                : filter === 'done'
                  ? t('还没有已完成的待办。', 'No completed tasks yet.')
                  : t('全部完成了。', 'All tasks are done.')}
            </p>
          )}
          {storage === 'ready' && (
            <small>{t('清单保存在此浏览器。', 'Tasks are saved in this browser.')}</small>
          )}
          {storage === 'temporary' && (
            <small role="status">
              {t('仅在本页使用，刷新后会丢失。', 'Temporary list. Refreshing will discard it.')}
            </small>
          )}
        </>
      )}
    </section>
  )
}
