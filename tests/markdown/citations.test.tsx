import { act, cleanup, render } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, it, expect, vi } from 'vitest'
import {
  Markdown,
  StreamingMarkdown,
  AIMessage,
  type InlineCitation,
  type CitationSource,
} from '@loie-ui/markdown'

const sources = {
  'book.1': { title: 'Trail guide', href: 'https://example.org/guide', excerpt: 'Chapter one' },
  地图: { title: '路线地图' },
} as const satisfies Record<string, CitationSource>
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('keeps unknown IDs literal and resolves a trusted source arriving later without replay', () => {
  const text = 'Bridge [[cite:book.1]] [[cite:missing]]\n\nForest [[cite:地图]]'
  const complete = vi.fn()
  const v = render(<AIMessage content={text} streaming instant onComplete={complete} />)
  expect(v.container.querySelector('.au-md p')?.textContent).toBe(
    'Bridge [[cite:book.1]] [[cite:missing]]',
  )
  v.rerender(<AIMessage content={text} instant onComplete={complete} />)
  expect(complete).toHaveBeenCalledTimes(1)
  v.rerender(<AIMessage content={text} sources={sources} instant onComplete={complete} />)
  expect(v.getByRole('link').getAttribute('href')).toBe('https://example.org/guide')
  expect(v.getByTitle('Chapter one').textContent).toBe('Trail guide')
  expect(v.container.textContent).toContain('[[cite:missing]]')
  expect(v.container.textContent).toContain('路线地图')
  expect(complete).toHaveBeenCalledTimes(1)
  v.rerender(<AIMessage content={text} sources={{}} instant onComplete={complete} />)
  expect(v.queryByRole('link')).toBeNull()
  expect(v.container.textContent).toContain('[[cite:book.1]]')
})
it('recognizes every complete repeated marker and ignores inherited dictionary properties', () => {
  const raw = '**[[cite:book.1]]** [[cite:book.1]][[cite:book.1]] [[cite:constructor]] [[cite:__proto__]]'
  const v = render(<Markdown content={raw} sources={sources} />)
  expect(v.getAllByRole('link')).toHaveLength(3)
  expect(v.container.querySelector('strong .au-md-cite')?.textContent).toBe('Trail guide')
  expect(v.container.textContent).toContain('[[cite:constructor]] [[cite:__proto__]]')
})
it('shows the unfinished marker verbatim and never calls the renderer early, including during replay', () => {
  const marker = '[[cite:book.1]]'
  const renderCitation = vi.fn((info: InlineCitation) => <small>ref {info.id}</small>)
  const frame = (n: number, id: number) => (
    <StreamingMarkdown
      content={marker.slice(0, n) + ' '}
      sources={sources}
      renderCitation={renderCitation}
      messageId={id}
      streaming
      instant
    />
  )
  const v = render(frame(0, 1))
  for (const id of [1, 2]) {
    renderCitation.mockClear()
    for (let n = 1; n < marker.length; n++) {
      v.rerender(frame(n, id))
      expect(v.container.textContent).toBe(marker.slice(0, n))
      expect(renderCitation).not.toHaveBeenCalled()
    }
    v.rerender(frame(marker.length, id))
    expect(renderCitation).toHaveBeenCalledWith({ id: 'book.1', ...sources['book.1'] })
    expect(v.container.textContent).toBe('ref book.1')
  }
})
it('does not interpret markers in code blocks, inline code, escaped markers, existing links or alt text', () => {
  const text = [
    '~~~md',
    '[[cite:book.1]]',
    '~~~',
    '',
    '`[[cite:book.1]]`',
    '',
    '\\[[cite:book.1]]',
    '',
    '[Inside [[cite:book.1]]](https://example.org)',
    '',
    '![[[cite:book.1]]](https://example.org/image.png)',
  ].join('\n')
  const v = render(<Markdown content={text} sources={sources} />)
  expect(v.getAllByRole('link')).toHaveLength(1)
  expect(v.container.querySelector('.au-md-cite')).toBeNull()
  expect(v.container.querySelectorAll('code')).toHaveLength(2)
  expect(v.container.querySelector('pre code')?.textContent).toBe('[[cite:book.1]]\n')
  expect(v.container.textContent).not.toContain('Trail guide')
})
it('renders host metadata as text and filters links even before a custom citation callback', () => {
  const request = vi.fn()
  vi.stubGlobal('fetch', request)
  const untrusted = {
    x: { title: '<img src="x">', href: 'data:text/plain,test' },
    y: { title: 'Alias', href: 'https://reader@host.invalid/' },
  }
  const raw = '[[cite:x]] [[cite:y]]'
  const v = render(<Markdown content={raw} sources={untrusted} />)
  expect(v.container.querySelectorAll('img,a,video,iframe')).toHaveLength(0)
  expect(v.container.textContent).toContain('<img src="x">')
  const custom = vi.fn((ref: InlineCitation) => <b>{ref.id}</b>)
  v.rerender(<Markdown content={raw} sources={untrusted} renderCitation={custom} />)
  for (const [ref] of custom.mock.calls) expect(ref.href).toBeUndefined()
  v.rerender(
    <Markdown content="[[cite:book.1]]" sources={sources} renderCitation={custom} disableLinks />,
  )
  expect(custom.mock.calls.at(-1)?.[0].href).toBeUndefined()
  expect(request).not.toHaveBeenCalled()
  const html = renderToStaticMarkup(<Markdown content="[[cite:book.1]]" sources={sources} disableLinks />)
  expect(html).toContain('Trail guide')
  expect(html).not.toContain('https://example.org')
})
it('streams and replays raw fragments without treating a partial marker as a real reference', () => {
  vi.useFakeTimers()
  try {
    const finished = vi.fn()
    const display = (id: string, content: string, streaming = true) => (
      <AIMessage
        content={content}
        messageId={id}
        sources={sources}
        streaming={streaming}
        onComplete={finished}
        speed={300}
      />
    )
    const v = render(display('first', 'Read'))
    for (const [index, id] of ['first', 'second'].entries()) {
      for (const text of ['Read [[ci', 'Read [[cite:bo', 'Read [[cite:book.1]']) {
        v.rerender(display(id, text))
        act(() => vi.advanceTimersByTime(250))
        expect(v.queryByRole('link')).toBeNull()
        expect(v.container.querySelector('.au-md')?.textContent).toBe(text.slice(0, -1))
      }
      v.rerender(display(id, 'Read [[cite:book.1]]', false))
      act(() => vi.advanceTimersByTime(250))
      expect(v.getByRole('link').textContent).toBe('Trail guide')
      expect(finished).toHaveBeenCalledTimes(index + 1)
    }
  } finally {
    vi.useRealTimers()
  }
})
