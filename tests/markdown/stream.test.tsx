import { act, render, cleanup, fireEvent } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { ThemeProvider } from '@loie-ui/react'
import { AIMessage, Markdown, StreamingMarkdown, useTypewriter } from '@loie-ui/markdown'
import { StreamDemo } from '../../site/stream-demo'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))

it('renders actual Markdown tokens, keeps lists and blank lines inside fenced code, copies source', async () => {
  const writeText = vi.fn(async () => {})
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  const text = [
    '## Demo',
    '',
    '3. First',
    '4. Second',
    '',
    '> **Now** ~~old~~ *new*',
    '',
    '| Name | Cost |',
    '| --- | ---: |',
    '| Pen | 3 |',
    '',
    '```tsx',
    '<Tag>Test</Tag>',
    '',
    '# not a title',
    '```',
  ].join('\n')
  const v = render(
    <ThemeProvider locale="en-US">
      <Markdown content={text} />
    </ThemeProvider>,
  )
  expect(v.getByRole('heading').textContent).toBe('Demo')
  expect(v.getByRole('list').getAttribute('start')).toBe('3')
  expect(v.getAllByRole('listitem')).toHaveLength(2)
  expect(v.container.querySelector('blockquote strong')?.textContent).toBe('Now')
  expect(v.container.querySelector('blockquote s')?.textContent).toBe('old')
  expect(v.container.querySelector('blockquote em')?.textContent).toBe('new')
  expect(v.getAllByRole('cell')[1].style.textAlign).toBe('right')
  const source = '<Tag>Test</Tag>\n\n# not a title\n'
  expect(v.container.querySelector('pre code')?.textContent).toBe(source)
  await act(async () => {
    fireEvent.click(v.getByRole('button', { name: 'Copy' }))
  })
  expect(writeText).toHaveBeenCalledWith(source)
})
it('renders plain HTML as text, never embeds remote images, and limits links to explicit web addresses', () => {
  const examples = [
    '<i data-hidden="no">literal</i>',
    '![Artwork](https://example.org/image.png)',
    '[Mail](mailto:hello@example.org)',
    '[File](file:///etc/hosts)',
    '[Relative](./hidden)',
    '[Protocol](//example.org/path)',
    '[Cred](https://user@site.test)',
    '[Valid](https://example.org/learn)',
  ].join('\n\n')
  const v = render(<Markdown content={examples} />)
  expect(v.container.querySelectorAll('i,img,iframe,script,video,object')).toHaveLength(0)
  expect(v.container.textContent).toContain('Artwork')
  expect(v.container.textContent).toContain('<i data-hidden="no">literal</i>')
  expect(v.getAllByRole('link')).toHaveLength(1)
  expect(v.getByRole('link').getAttribute('rel')).toContain('noreferrer')
  v.rerender(<Markdown content={examples} disableLinks />)
  expect(v.queryByRole('link')).toBeNull()
})
it('renders unfinished emphasis without persisting repairs and keeps reference links', () => {
  const v = render(<StreamingMarkdown content="**Wind " streaming instant />)
  expect(v.container.querySelector('strong')?.textContent).toBe('Wind')
  v.rerender(<StreamingMarkdown content="**Wind" instant />)
  expect(v.container.querySelector('strong')).toBeNull()
  expect(v.container.textContent).toBe('**Wind')
  v.rerender(<Markdown content={'[Learn][r]\n\n[r]: https://example.org'} />)
  expect(v.getByRole('link').textContent).toBe('Learn')
})
it('protects incomplete links and preserves stable code blocks while the trailing run grows', () => {
  const earlier = '```ts\nconst x = 1\n```\n\n'
  const v = render(<StreamingMarkdown content={earlier + '[Guide](https://exampl'} streaming instant />)
  const code = v.container.querySelector('code')
  expect(v.queryByRole('link')).toBeNull()
  v.rerender(
    <StreamingMarkdown content={earlier + '[Guide](https://example.org)\n\nNew'} streaming instant />,
  )
  expect(v.container.querySelector('code')).toBe(code)
  expect(v.getByRole('link').getAttribute('href')).toBe('https://example.org/')
})
it('buffers the last grapheme across surrogate, ZWJ, combining and CJK chunk boundaries', () => {
  vi.useFakeTimers()
  const complete = vi.fn()
  const chunks = ['文', '\ud83d', '\udc69', '\u200d', '\ud83d', '\udcbb', 'e', '\u0301', '雪']
  let source = ''
  const view = (streaming: boolean) => (
    <StreamingMarkdown content={source} streaming={streaming} speed={20} onComplete={complete} />
  )
  const v = render(view(true))
  for (const part of chunks) {
    source += part
    v.rerender(view(true))
    wait(130)
    expect(['', '文', '文👩‍💻', '文👩‍💻é']).toContain(v.container.textContent)
  }
  expect(complete).not.toHaveBeenCalled()
  v.rerender(view(false))
  wait(130)
  expect(v.container.textContent).toBe('文👩‍💻é雪')
  expect(complete).toHaveBeenCalledTimes(1)
  v.rerender(view(false))
  wait(1000)
  expect(complete).toHaveBeenCalledTimes(1)
})
it('drains rapid chunks without starvation and releases the interval on pause, new message, fast forward and unmount', () => {
  vi.useFakeTimers()
  const v = render(<AIMessage content="" streaming />)
  for (let n = 1; n <= 20; n++) {
    v.rerender(<AIMessage content={'x'.repeat(n)} streaming speed={20} />)
    wait(10)
  }
  const count = v.container.querySelector('.au-md')!.textContent!.length
  expect(count).toBeGreaterThan(0)
  expect(count).toBeLessThan(20)
  v.rerender(<AIMessage content={'x'.repeat(200)} streaming paused />)
  wait(200)
  expect(v.container.querySelector('.au-md')!.textContent?.length).toBe(count)
  expect(vi.getTimerCount()).toBe(0)
  v.rerender(<AIMessage content="Fresh reply" streaming messageId="new" speed={20} />)
  expect(v.container.querySelector('.au-md')!.textContent).toBe('')
  wait(50)
  expect(v.container.querySelector('.au-md')!.textContent).toBe('F')
  v.rerender(<AIMessage content="Fresh reply" messageId="new" instant />)
  expect(v.container.querySelector('.au-md')!.textContent).toBe('Fresh reply')
  expect(v.getByRole('article').getAttribute('aria-busy')).toBe('false')
  expect(vi.getTimerCount()).toBe(0)
  v.rerender(<AIMessage content="Another message" streaming messageId="next" />)
  expect(vi.getTimerCount()).toBe(1)
  v.unmount()
  expect(vi.getTimerCount()).toBe(0)
})
it('does not replay a static message on the server and honors reduced motion for a streaming response', () => {
  vi.useFakeTimers()
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  expect(renderToStaticMarkup(<AIMessage content="**Ready**" />)).toContain('<strong>Ready</strong>')
  const v = render(<AIMessage content="Instant! " streaming />)
  expect(v.container.querySelector('.au-md')!.textContent).toBe('Instant!')
  expect(vi.getTimerCount()).toBe(0)
})
it('bounds a large backlog and responds to source replacement', () => {
  vi.useFakeTimers()
  function Probe({ text }: { text: string }) {
    return <div>{useTypewriter(text, { streaming: true }).text}</div>
  }
  const v = render(<Probe text={'ok'.repeat(5000)} />)
  wait(64)
  expect(v.container.textContent?.length).toBe(9999)
  v.rerender(<Probe text="🌊water" />)
  wait(46)
  expect(v.container.textContent?.startsWith('🌊')).toBe(true)
})
it('demo supports play, pause, resume, stop, replay, and skip', () => {
  vi.useFakeTimers()
  const v = render(
    <ThemeProvider locale="en-US">
      <StreamDemo />
    </ThemeProvider>,
  )
  const press = (name: string) => fireEvent.click(v.getByRole('button', { name }))
  press('Play stream')
  wait(145)
  wait(120)
  const text = () => v.container.querySelector('.au-md')?.textContent
  const paused = text()
  expect(paused?.length).toBeGreaterThan(0)
  press('Pause')
  wait(500)
  expect(text()).toBe(paused)
  press('Resume')
  wait(450)
  wait(150)
  expect(text()?.length).toBeGreaterThan(paused!.length)
  press('Stop')
  const after = text()
  wait(1000)
  expect(text()).toBe(after)
  press('Replay')
  expect(text()).toBe('')
  press('Show all')
  expect(v.getByRole('table')).toBeTruthy()
  expect(v.container.querySelector('pre')!.textContent).toContain('const todo')
})

it('formats interrupted emphasis without announcing an active stream or changing the source', () => {
  const partial = '先看**任'
  const v = render(<AIMessage content={partial} messageId="a" streaming instant />)
  expect(v.container.querySelector('.au-md')?.textContent).toBe('先看')
  v.rerender(<AIMessage content={partial} messageId="a" incomplete instant />)
  expect(v.container.querySelector('.au-md')?.textContent).toBe('先看任')
  expect(v.container.querySelector('strong')?.textContent).toBe('任')
  expect(v.container.querySelector('[aria-busy="true"],.au-x-caret')).toBeNull()
  v.rerender(<AIMessage content={partial + '务详情**，确认是否跳过。'} messageId="a" instant />)
  expect(v.container.querySelector('strong')?.textContent).toBe('任务详情')
  v.rerender(<AIMessage content={partial} messageId="a" instant />)
  expect(v.container.querySelector('.au-md')?.textContent).toBe(partial)
})

it('never strips escapes or code from partial output and keeps unfinished links inactive', () => {
  const v = render(<StreamingMarkdown content={'细节\\*\\*'} incomplete />)
  expect(v.container.textContent).toBe('细节**')
  v.rerender(<StreamingMarkdown content={'~~~txt\n先看**任'} incomplete />)
  expect(v.container.querySelector('code')?.textContent).toContain('先看**任')
  expect(v.getByRole('button').hasAttribute('disabled')).toBe(true)
  v.rerender(<StreamingMarkdown content="先看**标题**" incomplete />)
  expect(v.container.querySelector('strong')?.textContent).toBe('标题')
  v.rerender(<StreamingMarkdown content="2 ** 3" incomplete />)
  expect(v.container.textContent).toBe('2 ** 3')
  v.rerender(<StreamingMarkdown content="[资料](https://example" incomplete />)
  expect(v.queryByRole('link')).toBeNull()
})

it('does not retract a displayed grapheme when reconnecting to the same incomplete answer', () => {
  const original = '原文👩‍💻'
  const v = render(<StreamingMarkdown messageId="old" content={original} incomplete instant />)
  v.rerender(<StreamingMarkdown messageId="old" content={original} streaming instant />)
  expect(v.container.textContent).toBe(original)
  v.rerender(<StreamingMarkdown messageId="old" content={original + '续'} streaming instant />)
  expect(v.container.textContent).toBe(original)
  v.rerender(<StreamingMarkdown messageId="new" content={original} streaming instant />)
  expect(v.container.textContent).toBe('原文')
})

it('leaves partial indented code untouched, including inside a block quote', () => {
  const code = 'print("**foo")'
  const v = render(<StreamingMarkdown content={'    ' + code} incomplete instant />)
  expect(v.container.querySelector('pre code')?.textContent).toBe(code + '\n')
  expect(v.getByRole('button').hasAttribute('disabled')).toBe(true)
  v.rerender(<StreamingMarkdown content={'>     ' + code} incomplete instant />)
  expect(v.container.querySelector('blockquote code')?.textContent).toBe(code + '\n')
})

it('resolves nested reference definitions across blocks', () => {
  const source = '[Guide][r]\n\n> [r]: https://example.org/guide\n\nAfter'
  const v = render(<Markdown content={source} />)
  expect(v.getByRole('link').getAttribute('href')).toBe('https://example.org/guide')
  v.rerender(<Markdown content={source} disableLinks />)
  expect(v.queryByRole('link')).toBeNull()
  expect(v.container.textContent).toContain('Guide')
})

it('keeps the demo copy action disabled when stopping inside a code fence', () => {
  vi.useFakeTimers()
  const v = render(<StreamDemo />)
  const press = (name: string) => fireEvent.click(v.getByRole('button', { name }))
  const copy = () => v.container.querySelector<HTMLButtonElement>('.au-md-code button')
  press('播放流式回复')
  wait(140 * 14)
  press('停止')
  const source = v.container.querySelector('pre code')?.textContent ?? ''
  expect(source).toContain('const todo')
  expect(source).not.toContain('item.required')
  expect(copy()?.disabled).toBe(true)
  press('重新播放')
  press('显示全文')
  expect(copy()?.disabled).toBe(false)
})
