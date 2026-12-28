// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  AttachmentList,
  Calendar,
  ChatBubble,
  Citation,
  ConversationList,
  Empty,
  JournalEntry,
  MessageFeedback,
  Sender,
  Statistic,
  Table,
  ThemeProvider,
  TokenMeter,
  ToolCall,
  themes,
  useI18n,
  type Column,
} from '@loie-ui/react'

afterEach(cleanup)

describe('Locale boundaries in the public React API', () => {
  it('renders two independent themes and languages in the same document', () => {
    const view = render(
      <>
        <ThemeProvider data-testid="zh" theme="clover" mode="light" locale="zh-CN">
          <Sender />
          <Empty />
        </ThemeProvider>
        <ThemeProvider data-testid="en" theme="sakura" mode="dark" locale="en-US">
          <Sender />
          <Empty />
        </ThemeProvider>
      </>,
    )
    const left = view.getByTestId('zh')
    const right = view.getByTestId('en')
    expect(left.lang).toBe('zh-CN')
    expect(right.lang).toBe('en-US')
    expect(left.style.getPropertyValue('--au-primary')).toBe(themes.clover.light.primary)
    expect(right.style.getPropertyValue('--au-primary')).toBe(themes.sakura.dark.primary)
    expect(within(left).getByText('暂无数据')).toBeTruthy()
    expect(within(right).getByText('No data')).toBeTruthy()
    const zh = within(left).getByRole('textbox', { name: '消息内容' })
    const en = within(right).getByRole('textbox', { name: 'Message' }) as HTMLTextAreaElement
    fireEvent.change(zh, { target: { value: '已填写' } })
    expect(en.value).toBe('')
    expect((within(left).getByRole('button', { name: '发送' }) as HTMLButtonElement).disabled).toBe(false)
    expect((within(right).getByRole('button', { name: 'Send' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('keeps the draft, selection range, focus and active conversation during live locale and theme changes', () => {
    const send = vi.fn()
    function App({ english }: { english: boolean }) {
      return (
        <ThemeProvider locale={english ? 'en-US' : 'zh-CN'} theme={english ? 'lyre' : 'amber'}>
          <ConversationList
            items={[
              { id: 'lake', title: 'Lake' },
              { id: 'hill', title: 'Hill' },
            ]}
          />
          <Sender onSend={send} />
        </ThemeProvider>
      )
    }
    const view = render(<App english={false} />)
    fireEvent.click(view.getByRole('button', { name: 'Hill' }))
    const box = view.getByRole('textbox', { name: '消息内容' }) as HTMLTextAreaElement
    box.focus()
    fireEvent.change(box, { target: { value: '地图 / carte' } })
    box.setSelectionRange(1, 4)
    view.rerender(<App english />)
    const current = view.getByRole('textbox', { name: 'Message' }) as HTMLTextAreaElement
    expect(current.value).toBe('地图 / carte')
    expect(document.activeElement).toBe(current)
    expect([current.selectionStart, current.selectionEnd]).toEqual([1, 4])
    expect(current.placeholder).toBe('Write a message…')
    expect(view.getByRole('navigation', { name: 'Conversations' })).toBeTruthy()
    expect(view.getByRole('button', { name: 'Hill' }).getAttribute('aria-current')).toBe('true')
    expect(send).not.toHaveBeenCalled()
    fireEvent.click(view.getByRole('button', { name: 'Send' }))
    expect(send.mock.calls).toEqual([['地图 / carte']])
  })

  it('inherits same-language labels, overrides one key and starts fresh for another language', () => {
    const view = render(
      <ThemeProvider
        locale="fr-FR"
        theme="cloudbell"
        messages={{ Message: 'Brouillon', Send: 'Envoyer' }}
        tokens={{ line: '#345678' }}
      >
        <ThemeProvider data-testid="local" theme="lyre" messages={{ Send: 'Publier' }}>
          <Sender />
        </ThemeProvider>
        <ThemeProvider data-testid="other" locale="zh-Hans-CN" messages={{ Message: '内容' }}>
          <Sender />
        </ThemeProvider>
        <section data-testid="after">
          <Sender />
        </section>
      </ThemeProvider>,
    )
    const local = view.getByTestId('local')
    const other = view.getByTestId('other')
    expect(local.lang).toBe('fr-FR')
    expect(local.style.getPropertyValue('--au-line')).toBe('#345678')
    expect(local.style.getPropertyValue('--au-primary')).toBe(themes.lyre.light.primary)
    expect(within(local).getByRole('textbox', { name: 'Brouillon' })).toBeTruthy()
    expect(within(local).getByRole('button', { name: 'Publier' })).toBeTruthy()
    expect(within(other).getByRole('textbox', { name: '内容' })).toBeTruthy()
    expect(within(other).getByRole('button', { name: '发送' })).toBeTruthy()
    expect(within(view.getByTestId('after')).getByRole('button', { name: 'Envoyer' })).toBeTruthy()
  })

  it('localizes date labels and currency while keeping a calendar day stable across time zones', () => {
    const timestamp = Date.UTC(2028, 1, 29)
    const currency = { style: 'currency', currency: 'EUR' } as const
    function LocalizedField() {
      const { date, number } = useI18n()
      return (
        <output>
          {date(timestamp, { dateStyle: 'long', timeZone: 'America/Los_Angeles' })} ·{' '}
          {number(12345.67, currency)}
        </output>
      )
    }
    const fixture = (locale: string) => (
      <ThemeProvider locale={locale}>
        <LocalizedField />
        <JournalEntry title="Day" date="2028-02-29">
          Notes
        </JournalEntry>
        <Statistic title="EUR" value={12345.67} formatOptions={currency} />
        <Calendar defaultValue="2028-02-29" />
      </ThemeProvider>
    )
    const view = render(fixture('zh-CN'))
    for (const locale of ['zh-CN', 'en-US', 'de-DE', 'fr-FR']) {
      view.rerender(fixture(locale))
      const money = new Intl.NumberFormat(locale, currency).format(12345.67)
      const localDay = new Intl.DateTimeFormat(locale, {
        dateStyle: 'long',
        timeZone: 'America/Los_Angeles',
      }).format(timestamp)
      const journalDay = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(
        timestamp,
      )
      const dayLabel = new Intl.DateTimeFormat(locale, {
        dateStyle: 'full',
        timeZone: 'UTC',
        calendar: 'gregory',
      }).format(timestamp)
      expect(view.getByRole('status').textContent).toBe(localDay + ' · ' + money)
      expect(view.getByRole('definition').textContent).toBe(money)
      expect(view.getByRole('article').textContent).toContain(journalDay)
      expect(view.getByRole('button', { name: dayLabel, pressed: true })).toBeTruthy()
    }
  })
})

describe('Translated accessible controls', () => {
  it('accepts custom labels for AI controls and keeps untranslated strings in English', () => {
    const messages = {
      Assistant: 'Assistante',
      Generating: 'Génération',
      Message: 'Question',
      'Stop generation': 'Arrêter',
      'Remove attachment': 'Retirer',
      'Rate response': 'Noter',
      Helpful: 'Utile',
      'Not helpful': 'Inutile',
      'Open source': 'Voir la source',
      'Context tokens': 'Contexte',
      Retry: 'Réessayer',
    }
    const remove = vi.fn(),
      stop = vi.fn(),
      retry = vi.fn()
    const view = render(
      <ThemeProvider locale="fr-FR" messages={messages}>
        <ChatBubble streaming>Bonjour</ChatBubble>
        <Sender busy onStop={stop} />
        <AttachmentList items={[{ id: 'doc', name: 'manuel.pdf', size: 1536 }]} onRemove={remove} />
        <MessageFeedback />
        <Citation index={1} href="/manuel" title="Manuel" defaultOpen>
          Index
        </Citation>
        <TokenMeter used={12345} limit={21000} />
        <ToolCall name="lookup" status="error" onRetry={retry} defaultOpen />
      </ThemeProvider>,
    )
    expect(view.getByText('Assistante')).toBeTruthy()
    expect(view.getByRole('status', { name: 'Génération' })).toBeTruthy()
    expect(view.getByRole('textbox', { name: 'Question' }).getAttribute('placeholder')).toBe(
      'Write a message…',
    )
    fireEvent.click(view.getByRole('button', { name: 'Arrêter' }))
    fireEvent.click(view.getByRole('button', { name: 'Retirer manuel.pdf' }))
    fireEvent.click(view.getByRole('button', { name: 'Réessayer' }))
    expect(stop).toHaveBeenCalledTimes(1)
    expect(remove).toHaveBeenCalledWith('doc')
    expect(retry).toHaveBeenCalledTimes(1)
    expect(view.getByRole('link', { name: 'Voir la source' }).getAttribute('href')).toBe('/manuel')
    const rating = within(view.getByRole('group', { name: 'Noter' }))
    fireEvent.click(rating.getByRole('button', { name: 'Utile' }))
    expect(rating.getByRole('button', { name: 'Utile', pressed: true })).toBeTruthy()
    expect(rating.getByRole('button', { name: 'Inutile', pressed: false })).toBeTruthy()
    const n = new Intl.NumberFormat('fr-FR')
    expect(view.getByRole('progressbar', { name: 'Contexte' }).getAttribute('aria-valuetext')).toBe(
      n.format(12345) + ' / ' + n.format(21000),
    )
  })

  it('translates table actions, record totals and page labels with local numerals in an RTL region', () => {
    const locale = 'ar-EG-u-nu-arab'
    const n = new Intl.NumberFormat(locale)
    const messages = {
      'Data table': 'الجدول',
      'Table pages': 'الصفحات',
      'Page {page}': 'الصفحة {page}',
      '{count} records': 'السجلات {count}',
      'Previous page': 'السابقة',
      'Next page': 'التالية',
      'Select row': 'حدد',
      'Select current page': 'حدد الصفحة',
      Sort: 'ترتيب',
      Filter: 'تصفية',
      All: 'الكل',
    }
    const data = Array.from({ length: 1200 }, (_, i) => ({ id: 'R' + (i + 1), name: 'N' + (i + 1) }))
    const view = render(
      <ThemeProvider data-testid="rtl" locale={locale} dir="rtl" messages={messages}>
        <Table
          dataSource={data}
          rowSelection={{}}
          pagination={{ pageSize: 2 }}
          columns={[
            { title: 'اسم', dataIndex: 'name', sorter: true, filters: [{ text: 'N3', value: 'N3' }] },
          ]}
        />
      </ThemeProvider>,
    )
    expect(view.getByTestId('rtl').dir).toBe('rtl')
    expect(view.getByRole('table', { name: 'الجدول' })).toBeTruthy()
    expect(view.getByRole('checkbox', { name: 'حدد الصفحة' })).toBeTruthy()
    expect(view.getByRole('button', { name: 'ترتيب اسم' })).toBeTruthy()
    const nav = within(view.getByRole('navigation', { name: 'الصفحات' }))
    expect(nav.getByText('السجلات ' + n.format(1200))).toBeTruthy()
    expect((nav.getByRole('button', { name: 'السابقة' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(nav.getByRole('button', { name: 'التالية' }))
    expect(nav.getByRole('button', { name: 'الصفحة ' + n.format(2), current: 'page' })).toBeTruthy()
    fireEvent.click(view.getByRole('checkbox', { name: 'حدد R3' }))
    const filter = view.getByRole('combobox', { name: 'تصفية اسم' })
    const match = within(filter).getByRole('option', { name: 'N3' }) as HTMLOptionElement
    fireEvent.change(filter, { target: { value: match.value } })
    expect(nav.getByText('السجلات ' + n.format(1))).toBeTruthy()
    expect(view.getByRole('checkbox', { name: 'حدد R3', checked: true })).toBeTruthy()
  })

  it('re-sorts by locale without losing the selected row or changing application-owned text', () => {
    const names = ['Zebra', 'Älg', 'Aster']
    const rows = names.map((name) => ({ id: name, name }))
    const columns: Column<(typeof rows)[number]>[] = [{ title: 'Label', dataIndex: 'name', sorter: true }]
    const fixture = (locale: string) => (
      <ThemeProvider locale={locale}>
        <Table dataSource={rows} rowSelection={{}} columns={columns} />
      </ThemeProvider>
    )
    const view = render(fixture('de-DE'))
    fireEvent.click(view.getByRole('button', { name: 'Sort Label' }))
    fireEvent.click(view.getByRole('checkbox', { name: 'Select row Älg' }))
    for (const locale of ['de-DE', 'sv-SE']) {
      view.rerender(fixture(locale))
      const actual = view
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
        .filter(Boolean)
      expect(actual).toEqual([...names].sort(new Intl.Collator(locale, { numeric: true }).compare))
      expect(view.getByRole('checkbox', { name: 'Select row Älg', checked: true })).toBeTruthy()
    }
    view.rerender(fixture('zh-CN'))
    expect(view.getByRole('checkbox', { name: '选择行 Älg', checked: true })).toBeTruthy()
    expect(view.getByRole('button', { name: '排序 Label' })).toBeTruthy()
  })
})
