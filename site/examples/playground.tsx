import { useId, useRef, useState } from 'react'
import {
  Button,
  CopyButton,
  Dropdown,
  Icon,
  Input,
  Segmented,
  TextArea,
  useChatStream,
  useTheme,
  type ChatStreamConnection,
  type ChatStreamSnapshot,
} from '@loie-ui/react'
import './playground.css'

const keys = ['topic', 'detail', 'action'] as const
type Variable = (typeof keys)[number]
type Version = 'A' | 'B'
type Draft = Record<Variable | Version, string>
type Translate = ReturnType<typeof useTheme>['t']

function invitation(t: Translate): Draft {
  return {
    topic: t('海边观星夜', 'Stargazing by the sea'),
    detail: t('8 月 17 日晚 8 点，白沙湾灯塔', 'August 17 at 8 pm, White Bay lighthouse'),
    action: t('周五前回复参加人数', 'Reply by Friday with your group size'),
    A: t(
      '为「{{topic}}」写一条简短的活动通知。\n\n时间地点为{{detail}}。\n请读者{{action}}。',
      'Write a brief announcement for {{topic}}.\n\nWhen and where — {{detail}}.\nEnd with “{{action}}”.',
    ),
    B: t(
      '想象你在邀请一位老友参加「{{topic}}」。先用一句话描写海风和星空，再约好见面的时间和地点（{{detail}}）。\n\n用「{{action}}」收尾，全文不超过 80 字。',
      'Invite an old friend to {{topic}}. Open with a line about the breeze and the stars. Give the meeting details ({{detail}}).\n\nClose with “{{action}}”. Stay under 80 words.',
    ),
  }
}

function release(t: Translate): Draft {
  return {
    topic: t('离线手记', 'Offline journals'),
    detail: t('断网时可编辑，联网后手动同步', 'Edit offline and sync manually when online'),
    action: t('打开设置，启用离线模式', 'Turn on offline mode in Settings'),
    A: t(
      '为「{{topic}}」写一条版本更新说明。\n\n新功能：{{detail}}。\n使用方法：{{action}}。',
      'Write a release note for {{topic}}.\n\nFeature — {{detail}}.\nHow to start — {{action}}.',
    ),
    B: t(
      '以旅途中突然断网为开头，介绍「{{topic}}」。向第一次使用的人说明「{{detail}}」意味着什么。\n\n用一句话引导操作（{{action}}），避免技术术语。',
      'Start with a lost connection on a trip. Introduce {{topic}}. Explain what “{{detail}}” means to a new user.\n\nGive one step ({{action}}) in plain language.',
    ),
  }
}

// One pass over the template only. Values are literal text, even when they contain braces or HTML.
function expand(prompt: string, draft: Draft, t: Translate) {
  let error = prompt.trim() ? '' : t('请填写提示词。', 'Enter a prompt.')
  const used = new Set<Variable>()
  const parts = prompt.split(/(\{\{[^{}]*\}\})/).map((part, i) => {
    if (i % 2 === 0) {
      if (/\{\{|\}\}/.test(part)) error = t('请检查变量的双花括号。', 'Check the double braces.')
      return part
    }
    const name = keys.find((key) => key === part.slice(2, -2).trim())
    if (!name) {
      error = t('请使用共享变量中的名称。', 'Use a variable from the shared inputs.')
      return part
    }
    used.add(name)
    return draft[name]
  })
  return { parts, text: parts.join(''), used, error }
}

// This transport replays the assembled prompt locally. Stop and unmount both dispose the timer.
function replay(text: string, stream: ChatStreamConnection) {
  const letters = Array.from(text)
  const step = Math.ceil(letters.length / 36)
  let sequence = 0
  let offset = 0
  const tick = () => {
    if (stream.signal.aborted) return
    stream.push(++sequence, letters.slice(offset, offset + step).join(''))
    offset += step
    if (offset >= letters.length) stream.finish(sequence)
  }
  const timer = setInterval(tick, 65)
  tick()
  return () => clearInterval(timer)
}

function useExperiment(example: Draft) {
  const { t } = useTheme()
  const a = useChatStream()
  const b = useChatStream()
  const serial = useRef(0)
  // Untouched examples follow the UI language. The first edit or run pins the source text.
  const [work, setWork] = useState<{ draft: Draft; previous: Draft }>()
  const { draft, previous } = work ?? { draft: example, previous: example }
  const current = { A: expand(draft.A, draft, t), B: expand(draft.B, draft, t) }
  const missing = keys.filter(
    (key) => !draft[key].trim() && (current.A.used.has(key) || current.B.used.has(key)),
  )
  const invalid = Boolean(missing.length || current.A.error || current.B.error)
  const busy = a.snapshot?.phase === 'streaming' || b.snapshot?.phase === 'streaming'
  const changed = (['A', 'B', ...keys] as const).some((key) => draft[key] !== previous[key])

  function run() {
    if (invalid || busy) return
    setWork({ draft, previous: draft })
    const id = ++serial.current
    a.start({ messageId: 'A-' + id, connect: (stream) => replay(current.A.text, stream) })
    b.start({ messageId: 'B-' + id, connect: (stream) => replay(current.B.text, stream) })
  }
  function stop() {
    a.stop()
    b.stop()
  }
  function edit(key: keyof Draft, value: string) {
    setWork({ draft: { ...draft, [key]: value }, previous })
  }
  return {
    draft,
    previous,
    current,
    missing,
    invalid,
    busy,
    changed,
    run,
    stop,
    edit,
    restore: () => setWork({ draft: previous, previous }),
    results: { A: a.snapshot, B: b.snapshot },
  }
}

function status(snapshot: ChatStreamSnapshot | null, t: Translate) {
  switch (snapshot?.phase) {
    case 'done':
      return t('已完成', 'Complete')
    case 'streaming':
      return t('输出中', 'Streaming')
    case 'stopped':
      return t('已停止', 'Stopped')
    case 'failed':
    case 'interrupted':
      return t('未完成，请重试', 'Incomplete, retry')
    default:
      return t('示例', 'Sample')
  }
}

function Variant({ version, lab }: { version: Version; lab: ReturnType<typeof useExperiment> }) {
  const { t, number } = useTheme()
  const id = useId()
  const editor = useRef<HTMLTextAreaElement>(null)
  const [selection, setSelection] = useState(0)
  const prompt = lab.draft[version]
  const { error, used } = lab.current[version]
  const previous = expand(lab.previous[version], lab.previous, t)
  const stale =
    prompt !== lab.previous[version] ||
    keys.some((key) => previous.used.has(key) && lab.draft[key] !== lab.previous[key])
  const snapshot = lab.results[version]
  const content = snapshot?.content ?? previous.text
  function insert(token: string) {
    const field = editor.current
    if (!field) return
    const retained = field.value.length - (field.selectionEnd - field.selectionStart)
    if (retained + token.length > field.maxLength) return
    field.setRangeText(token, field.selectionStart, field.selectionEnd, 'end')
    setSelection(0)
    lab.edit(version, field.value)
    // The menu first returns focus to its trigger. Continue editing at the inserted variable.
    queueMicrotask(() => {
      if (field.isConnected) field.focus()
    })
  }
  let offset = 0
  return (
    <section className="loie-lab-variant" data-version={version} aria-labelledby={id}>
      <div className="loie-lab-heading">
        <h3 id={id}>
          <span className="loie-lab-letter">{version}</span>
          <label htmlFor={id + '-input'}>
            {version === 'A' ? t('基准提示词', 'Baseline prompt') : t('对照提示词', 'Variant prompt')}
          </label>
        </h3>
        <Dropdown
          aria-label={t('插入变量到提示词 ', 'Insert variable into prompt ') + version}
          trigger={t('插入变量', 'Insert variable')}
          className="loie-lab-insert"
          value=""
          items={keys.map((key) => {
            const token = '{{' + key + '}}'
            return {
              label: token,
              value: token,
              disabled: prompt.length - selection + token.length > 600,
            }
          })}
          onChange={insert}
        />
      </div>
      <TextArea
        ref={editor}
        id={id + '-input'}
        data-lab-prompt={version}
        dir="auto"
        rows={5}
        value={prompt}
        maxLength={600}
        onSelect={({ currentTarget: field }) => setSelection(field.selectionEnd - field.selectionStart)}
        onChange={(event) => lab.edit(version, event.currentTarget.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? id + '-error' : undefined}
      />
      <div className="loie-lab-count">
        <span>
          <span className="loie-lab-bars" aria-hidden>
            {keys.map((key) => (
              <i key={key} data-used={used.has(key)} />
            ))}
          </span>
          {t('已用变量', 'Inputs used')} {number(used.size)} / 3
        </span>
        <span dir="ltr">{number(prompt.length)} / 600</span>
      </div>
      {error && (
        <small id={id + '-error'} role="alert">
          {error}
        </small>
      )}
      <div className="loie-lab-result">
        <div className="loie-lab-heading">
          <h4>
            <Icon name="terminal" size={17} />
            {t('完整提示词', 'Final prompt')}
            <span role="status" data-lab-state={snapshot?.phase ?? 'sample'}>
              {status(snapshot, t)}
              {stale && t(' · 待更新', ' · Out of date')}
            </span>
          </h4>
          <CopyButton
            key={snapshot?.messageId ?? 'sample'}
            text={content}
            variant="ghost"
            disabled={!content || snapshot?.phase === 'streaming'}
          />
        </div>
        <p dir="auto" data-lab-output={version} aria-busy={snapshot?.phase === 'streaming'}>
          {previous.parts.map((part, i) => {
            const visible = content.slice(offset, offset + part.length)
            offset += part.length
            return i % 2 && visible ? <mark key={i}>{visible}</mark> : visible
          })}
        </p>
      </div>
    </section>
  )
}

export default function Playground() {
  const { t } = useTheme()
  const [preset, setPreset] = useState('invitation')
  const invite = useExperiment(invitation(t))
  const update = useExperiment(release(t))
  const event = preset === 'invitation'
  const lab = event ? invite : update
  const labels = event
    ? [t('活动名称', 'Event'), t('时间与地点', 'Time and place'), t('报名方式', 'RSVP')]
    : [t('功能名称', 'Feature'), t('功能说明', 'Details'), t('使用方法', 'First step')]
  return (
    <section
      className="loie-lab"
      onKeyDown={(e) => {
        if (e.defaultPrevented || e.repeat || e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229)
          return
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
          e.preventDefault()
          lab.run()
        }
        if (e.key === 'Escape' && lab.busy) {
          e.preventDefault()
          lab.stop()
        }
      }}
    >
      <header className="loie-lab-header">
        <div>
          <h2>{t('提示词实验室', 'Prompt lab')}</h2>
          <p>
            {t(
              '将同一组变量填入两版提示词，在本机模拟流式输出。',
              'Compare two prompts with the same inputs. Streaming is simulated locally.',
            )}
          </p>
        </div>
        <Segmented
          aria-label={t('选择示例', 'Choose a sample')}
          value={preset}
          options={[
            { value: 'invitation', label: t('活动邀请', 'Invitation') },
            { value: 'release', label: t('版本更新', 'Release notes') },
          ]}
          onChange={(value) => {
            if (value === preset) return
            lab.stop()
            setPreset(value)
          }}
        />
      </header>
      <div className="loie-lab-board">
        <aside className="loie-lab-inputs">
          <div className="loie-lab-heading">
            <h3>
              <Icon name="fine-tune" />
              {t('共享变量', 'Shared inputs')}
            </h3>
            <Button
              size="small"
              variant="ghost"
              disabled={!lab.changed || lab.busy}
              onClick={lab.restore}
              icon={<Icon name="undo" size={15} />}
            >
              {t('撤销修改', 'Revert edits')}
            </Button>
          </div>
          <div className="loie-lab-fields">
            {keys.map((key, i) => (
              <label key={key}>
                <span>
                  {labels[i]} <code>{'{{' + key + '}}'}</code>
                </span>
                {i === 0 ? (
                  <Input
                    data-lab-var={key}
                    maxLength={96}
                    value={lab.draft[key]}
                    aria-invalid={lab.missing.includes(key)}
                    onChange={(e) => lab.edit(key, e.currentTarget.value)}
                  />
                ) : (
                  <TextArea
                    data-lab-var={key}
                    rows={2}
                    maxLength={96}
                    value={lab.draft[key]}
                    aria-invalid={lab.missing.includes(key)}
                    onChange={(e) => lab.edit(key, e.currentTarget.value)}
                  />
                )}
                {lab.missing.includes(key) && (
                  <small role="alert">
                    {t('此变量已被引用，请填入内容。', 'This variable is in use. Enter a value.')}
                  </small>
                )}
              </label>
            ))}
          </div>
          <div className="loie-lab-actions">
            <Button
              data-lab-run=""
              variant="primary"
              tone={lab.busy ? 'danger' : 'default'}
              disabled={!lab.busy && lab.invalid}
              onClick={lab.busy ? lab.stop : lab.run}
              icon={<Icon name={lab.busy ? 'stop' : 'play'} size={17} />}
              aria-keyshortcuts={lab.busy ? 'Escape' : 'Control+Enter Meta+Enter'}
              block
            >
              {lab.busy ? t('停止输出', 'Stop') : t('运行 A / B', 'Run A / B')}
            </Button>
            <small>
              <Icon name="lock" size={14} />
              {t('不调用模型，离开后清空', 'No model calls. Cleared on exit.')}
            </small>
          </div>
        </aside>
        <Variant key={preset + '-A'} version="A" lab={lab} />
        <Variant key={preset + '-B'} version="B" lab={lab} />
      </div>
      <div className="loie-lab-keys">
        <span>{t('在实验室内', 'In the lab')}</span>
        <span>
          <kbd>Ctrl / ⌘ + Enter</kbd> {t('运行', 'Run')}
        </span>
        <span>
          <kbd>Esc</kbd> {t('停止', 'Stop')}
        </span>
      </div>
    </section>
  )
}
