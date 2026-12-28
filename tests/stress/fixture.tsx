import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import {
  Modal,
  Drawer,
  Popover,
  ThemeProvider,
  themeNames,
  themes,
  List,
  ShowChoices,
} from '@loie-ui/react'
import { AIMessage, StreamingMarkdown, Markdown } from '@loie-ui/markdown'
import '../../packages/themes/src/style.css'
import '../../packages/ui/src/base.css'
import '../../packages/ui/src/navigation.css'
import '../../packages/ui/src/feedback.css'
import '../../packages/ui/src/data.css'
import '../../packages/ui/src/table/style.css'
import '../../packages/ui/src/special/style.css'
import '../../packages/ui/src/choices.css'
import '../../packages/ui/src/motion.css'
import '../../packages/ui/src/controls.css'
import '../../packages/ui/src/picker.css'
import '../../packages/markdown/src/style.css'

const host = document.querySelector('main')!
const root = createRoot(host)
const q = (selector: string) => document.querySelector<HTMLElement>(selector)!
const count = (selector: string) => document.querySelectorAll(selector).length
const before = q('#before')
const render = (node: ReactNode) => flushSync(() => root.render(node))
const reset = () => render(null)
const pause = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms))
const frame = () => new Promise(requestAnimationFrame)
async function settle(ready: () => boolean) {
  const start = performance.now()
  while (!ready() && performance.now() - start < 1000) await frame()
}
const check = (ok: unknown, why: string) => {
  if (!ok) throw Error(why)
}
const times = (samples: number[]) => {
  const sorted = [...samples].sort((a, b) => a - b)
  return {
    n: sorted.length,
    medianMs: sorted[Math.ceil(sorted.length / 2) - 1],
    p95Ms: sorted[Math.ceil(0.95 * sorted.length) - 1],
    maxMs: sorted.at(-1),
  }
}
// Count actual native intervals without changing the clock or retaining callbacks.
const timers = new Set<number>()
const browser: Window = window
const nativeSet = browser.setInterval.bind(browser)
const nativeClear = browser.clearInterval.bind(browser)
browser.setInterval = ((...args: Parameters<Window['setInterval']>) => {
  const id = nativeSet(...args)
  timers.add(id)
  return id
}) as Window['setInterval']
browser.clearInterval = (id?: number) => {
  if (id != null) timers.delete(id)
  nativeClear(id)
}

function layers(depth: number, i = 0, change?: (n: number) => void) {
  const theme = themeNames[i % themeNames.length]
  const mode = Math.floor(i / themeNames.length) % 2 ? 'dark' : 'light'
  render(
    <ThemeProvider theme={theme} mode={mode} locale={i % 2 ? 'zh-CN' : 'en-US'}>
      <Modal
        title="Outer"
        open={depth >= 1}
        onOpenChange={(open) => {
          if (!open) change?.(0)
        }}
      >
        <button id="outer">Open drawer</button>
        <Drawer
          title="Inner"
          open={depth >= 2}
          onOpenChange={(open) => {
            if (!open) change?.(1)
          }}
        >
          <Popover
            title="Detail"
            content="Additional info"
            open={depth >= 3}
            onOpenChange={(open) => {
              if (!open) change?.(2)
            }}
          >
            <button id="inner">Show</button>
          </Popover>
        </Drawer>
      </Modal>
    </ThemeProvider>,
  )
  return { theme, mode } as const
}
function openBoth(i = 0, change?: (n: number) => void) {
  before.focus()
  layers(1, i, change)
  q('#outer').focus()
  layers(2, i, change)
  q('#inner').focus()
  layers(3, i, change)
}
const options = [
  { value: 'a', label: 'First' },
  { value: 'b', label: 'Second' },
]
const leases: WeakRef<() => void>[] = []
const stress = {
  reset,
  async simultaneous() {
    before.focus()
    layers(2)
    await settle(() => count('dialog[open]') === 2)
    await frame()
    const inner = q('.au-drawer')
    const r = inner.getBoundingClientRect()
    const front = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('dialog')
    const focused = document.activeElement?.closest('dialog')
    check(
      count('dialog[open]') === 2 && front === inner && focused === inner,
      'Simultaneous open: dialogs=' +
        count('dialog[open]') +
        ' front=' +
        front?.className +
        ' focus=' +
        focused?.className,
    )
    return 'Inner drawer is interactive'
  },
  async simultaneousPopover() {
    before.focus()
    layers(3)
    await settle(() => count('dialog[open]') === 2 && count('.au-bubble:popover-open') === 1)
    await frame()
    const bubble = q('.au-bubble:popover-open')
    check(!!bubble, 'Missing inner Popover')
    const r = bubble.getBoundingClientRect()
    const front = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
    check(
      bubble.contains(front) && document.activeElement === bubble,
      'Popover covered: front=' + front?.className + ', focus=' + document.activeElement?.className,
    )
    return 'Inner popover is interactive'
  },
  nested() {
    const change = (n: number) => queueMicrotask(() => layers(n, 0, change))
    openBoth(0, change)
  },
  async dialogs() {
    const samples = []
    const appearances = new Set<string>()
    const loops = Math.max(100, themeNames.length * 2)
    for (let i = 0; i < loops; i++) {
      const t = performance.now()
      openBoth(i)
      const { theme, mode } = layers(3, i + 1)
      const bubble = q('.au-bubble:popover-open')
      check(
        count('dialog[open]') === 2 && bubble && document.activeElement === bubble,
        'Nested open ' + i,
      )
      check(
        getComputedStyle(bubble).getPropertyValue('--au-primary').trim() === themes[theme][mode].primary,
        'Wrong theme ' + i,
      )
      appearances.add(theme + ':' + mode)
      check(getComputedStyle(document.documentElement).overflow === 'hidden', 'Scroll lock ' + i)
      window.dispatchEvent(new Event('resize'))
      window.dispatchEvent(new Event('scroll'))
      layers(2, i + 1)
      layers(1, i + 1)
      layers(0, i + 1)
      check(
        !count('dialog[open],:popover-open') && document.activeElement === before,
        'Focus or residual layer ' + i,
      )
      check(getComputedStyle(document.documentElement).overflow !== 'hidden', 'Residual lock ' + i)
      samples.push(performance.now() - t)
      if (i % 5 === 4) await frame()
    }
    check(appearances.size === themeNames.length * 2, 'Incomplete theme and mode coverage')
    return {
      loops,
      themes: themeNames.length,
      modes: 2,
      combinations: appearances.size,
      cycle: times(samples),
    }
  },
  async choices() {
    let submitted = 0
    const calls: string[][] = []
    let accept!: () => void, reject!: () => void
    render(
      <form>
        <ShowChoices
          question="Choose"
          options={options}
          onSubmittedChange={() => submitted++}
          onSubmit={(answer) => {
            calls.push(answer)
            return new Promise<void>((ok, no) => {
              accept = ok
              reject = no
            })
          }}
        />
      </form>,
    )
    function burst() {
      const buttons = host.querySelectorAll('button')
      for (let i = 0; i < 100; i++) buttons[i % 2].click()
    }
    burst()
    await frame()
    check(
      calls.length === 1 && submitted === 0 && count('button.au-choice-card:disabled') === 2,
      'Duplicate or unlocked pending submit',
    )
    reject()
    await settle(() => count('[role=alert]') === 1)
    check(count('[role=alert]') === 1, 'Rejected answer cannot retry')
    burst()
    await frame()
    host.querySelector('form')!.reset()
    await settle(() => count('button.au-choice-card:disabled') === 0)
    accept()
    await frame()
    check(calls.length === 2 && submitted === 0 && !count('[role=status]'), 'Stale response after reset')
    burst()
    await frame()
    accept()
    await settle(() => count('[role=status]') === 1)
    check(
      calls.length === 3 &&
        calls.every((a) => a.length === 1 && a[0] === 'a') &&
        submitted === 1 &&
        count('[role=status]') === 1,
      'Wrong submitted answer',
    )
    return { clickAttempts: 300, submissions: calls.length, rejected: 1, reset: 1, confirmed: submitted }
  },
  longList() {
    const items = Array.from({ length: 5000 }, (_, i) => i + ' · 中英混排 ' + '👩‍💻'.repeat(4))
    const load = [],
      unload = []
    for (const theme of themeNames) {
      let t = performance.now()
      render(
        <ThemeProvider theme={theme}>
          <List items={items} renderItem={(s) => s} />
        </ThemeProvider>,
      )
      void host.offsetHeight
      load.push(performance.now() - t)
      check(
        count('li') === items.length && q('li:last-child').textContent === items.at(-1),
        'Missing list data',
      )
      t = performance.now()
      reset()
      void host.offsetHeight
      unload.push(performance.now() - t)
      check(!host.childElementCount, 'Retained list DOM')
    }
    return { rows: items.length, themes: load.length, mount: times(load), unmount: times(unload) }
  },
  async markdown() {
    const part = '### 标题 👩‍💻\n\n正文 **粗体** 和 `code`\n\n'
    const samples = []
    let text = ''
    for (let i = 0; i < 100; i++) {
      if (i % 10 === 0) await frame()
      text += part.repeat(10)
      const t = performance.now()
      render(<StreamingMarkdown content={text} instant streaming />)
      void host.offsetHeight
      samples.push(performance.now() - t)
    }
    render(<StreamingMarkdown content={text} instant />)
    check(
      count('h3') === 1000 && count('strong') === 1000 && count('code') === 1000,
      'Missing markdown tokens',
    )
    const source =
      '[Guide][ref]\r\n\r\n[ref]: https://example.invalid\r\n\r\n~~~ts\r\nconst  x = 1\r\n\r\n# literal\r\n~~~'
    render(<Markdown content={source} />)
    check(
      q('a')?.textContent === 'Guide' && q('pre code')?.textContent === 'const  x = 1\n\n# literal\n',
      'Lost reference or code whitespace',
    )
    render(<Markdown content="" />)
    check(!host.textContent, 'Empty markdown retained content')
    return { utf16Units: text.length, headings: 1000, updates: times(samples) }
  },
  async stream() {
    let text = '',
      completed = 0
    const valid = new Set([''])
    const graphemes = ['甲', '👩🏽‍💻', 'e\u0301', '🇨🇳', '👨‍👩‍👧‍👦', '尾']
    for (const g of graphemes) {
      text += g
      valid.add(text)
    }
    for (let i = 1; i <= text.length; i++) {
      render(<StreamingMarkdown content={text.slice(0, i)} streaming instant />)
      check(
        valid.has(host.textContent ?? ''),
        'Split grapheme at ' + i + ' ' + JSON.stringify(host.textContent),
      )
    }
    check(host.textContent === text.slice(0, -1), 'Incomplete grapheme buffer did not progress')
    render(<StreamingMarkdown content={text} instant />)
    check(host.textContent === text, 'Final grapheme lost')
    reset()
    const data = '流式增量测试'.repeat(30)
    let progress = 0
    const onComplete = () => completed++
    const start = performance.now()
    for (let i = 1; i <= data.length; i++) {
      render(<AIMessage content={data.slice(0, i)} streaming speed={300} onComplete={onComplete} />)
      if (i % 6 === 0) await pause(6)
      progress = q('.au-md').textContent!.length
      check(data.startsWith(q('.au-md').textContent!), 'Inconsistent prefix ' + i)
    }
    check(progress > 0 && progress < data.length, 'No progressive output')
    render(<AIMessage content={data} speed={300} onComplete={onComplete} />)
    while (!completed && performance.now() - start < 4000) await frame()
    const duration = performance.now() - start
    check(
      completed === 1 && q('.au-md').textContent === data && !timers.size,
      'Failed drain or timer leak',
    )
    return {
      splitBoundaries: text.length,
      updates: data.length,
      progress,
      completed,
      durationMs: duration,
    }
  },
  async backlog() {
    const content = '增量'.repeat(10000) + '👩‍💻'
    let completed = 0
    const onComplete = () => completed++
    const start = performance.now()
    render(<AIMessage content={content} streaming speed={Number.NaN} onComplete={onComplete} />)
    await settle(() => q('.au-md')?.textContent?.length === 20000)
    check(
      q('.au-md').textContent === content.slice(0, 20000) && !completed,
      'Large backlog did not catch up',
    )
    render(<AIMessage content={content} speed={Number.NaN} onComplete={onComplete} />)
    await settle(() => completed === 1)
    check(
      q('.au-md').textContent === content && completed === 1 && !timers.size,
      'Large backlog did not finish correctly',
    )
    return { utf16Units: content.length, completed, durationMs: performance.now() - start }
  },
  async interrupt() {
    const completed: number[] = []
    const loops = 300
    for (let i = 0; i < loops; i++) {
      const props = {
        content: i + '旧消息'.repeat(50),
        messageId: i,
        speed: 300,
        streaming: true,
        onComplete: () => completed.push(i),
      }
      render(<AIMessage {...props} />)
      check(!q('.au-md').textContent && timers.size === 1, 'Old content or missing timer ' + i)
      if (i % 25 === 0) await pause(50)
      const frozen = q('.au-md').textContent
      render(<AIMessage {...props} paused />)
      check(!timers.size && q('.au-md').textContent === frozen, 'Pause failed ' + i)
      render(<AIMessage {...props} />)
    }
    render(
      <AIMessage
        messageId="final"
        content="新消息"
        streaming
        instant
        onComplete={() => completed.push(-1)}
      />,
    )
    render(<AIMessage messageId="final" content="新消息" instant onComplete={() => completed.push(-1)} />)
    await pause(70)
    check(
      q('.au-md').textContent === '新消息' &&
        completed.length === 1 &&
        completed[0] === -1 &&
        !timers.size,
      'Wrong completion after interruption ' + completed,
    )
    return { interruptions: loops, paused: loops, completed: completed.length }
  },
  async cycles(n: number) {
    leases.length = 0
    for (let i = 0; i < n; i++) {
      openBoth(i)
      reset()
      const onComplete = () => {
        throw Error('Unexpected completion ' + i)
      }
      leases.push(new WeakRef(onComplete))
      render(
        <ThemeProvider theme={themeNames[i % themeNames.length]} mode="system">
          <List items={Array.from({ length: 500 }, (_, j) => j)} renderItem={(n) => 'Row ' + n} />
          <AIMessage streaming content={'中'.repeat(20000)} onComplete={onComplete} />
          <Markdown content={'### title\n\nmore\n\n'.repeat(60)} />
          <form>
            <ShowChoices question="Choose" options={options} />
          </form>
        </ThemeProvider>,
      )
      void host.offsetHeight
      check(timers.size === 1 && count('li') === 500 && count('h3') === 60, 'Missing memory workload')
      reset()
      if (i % 5 === 4) await frame()
    }
    // Advance the persistent React root past the previous tree before sampling.
    render(<span />)
    reset()
    await frame()
  },
  inspect() {
    return {
      retainedCallbacks: leases.filter((ref) => ref.deref()).length,
      intervals: timers.size,
      openLayers: count('dialog[open],:popover-open'),
      liveElements: count('*'),
      mountedElements: host.childElementCount,
    }
  },
}
Object.assign(window, { stress })
