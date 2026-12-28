import { themeArtwork } from '@loie-ui/react'
import { useEffect, useRef, useState } from 'react'
import {
  Button,
  ChatBubble,
  Citation,
  ElementSeal,
  MessageFeedback,
  PromptList,
  Sender,
  useTheme,
} from '@loie-ui/react'

type Pair = [string, string]
interface Passage {
  title: Pair
  question: Pair
  body: Pair
  keywords: string[]
}

const sources: Passage[] = [
  {
    title: ['读者手册 · 开放时间', 'Reader guide · Hours'],
    question: ['书房周末几点开放？', 'When do you open on weekends?'],
    body: [
      '山野书房周二至周五 10:00–18:00 开放，周末 09:00–20:00 开放，周一闭馆。',
      'The reading room opens 10:00–18:00 Tuesday to Friday and 09:00–20:00 on weekends. It is closed on Mondays.',
    ],
    keywords: [
      '开放',
      '几点',
      '营业',
      '开门',
      '时间',
      '周末',
      '平日',
      '周一',
      '闭馆',
      'hours',
      'open',
      'opening',
      'weekend',
      'weekends',
      'saturday',
      'sunday',
      'weekday',
      'monday',
      'close',
      'closed',
    ],
  },
  {
    title: ['读者手册 · 借阅', 'Reader guide · Loans'],
    question: ['我可以续借几次？', 'Can I renew a loan?'],
    body: [
      '每张读者证最多借五本书，借期 21 天。若无人预约这本书，可在到期前续借一次，延长 14 天。',
      'You can borrow up to five books for 21 days. If nobody has reserved the book, renew it once before it is due for another 14 days.',
    ],
    keywords: [
      '借阅',
      '借书',
      '借几本',
      '借多久',
      '借期',
      '续借',
      '还书',
      '逾期',
      'loan',
      'loans',
      'borrow',
      'borrowed',
      'renew',
      'renewal',
      'return',
      'books',
      'due',
    ],
  },
  {
    title: ['设施使用 · 自习室', 'Facilities · Study rooms'],
    question: ['怎么预约自习室？', 'How do I book a study room?'],
    body: [
      '自习室可提前七天在服务台预约。每次最多使用两小时，开始后十五分钟内未签到，座位会自动释放。',
      'Reserve a study room at the front desk up to seven days ahead. Sessions last up to two hours. Seats are released if you do not check in within fifteen minutes.',
    ],
    keywords: [
      '自习',
      '预约',
      '座位',
      '订座',
      '房间',
      '签到',
      'study',
      'rooms',
      'seat',
      'seats',
      'reserve',
      'booking',
      'reservation',
      'desk',
    ],
  },
  {
    title: ['交通指引 · 到馆路线', 'Directions · Getting here'],
    question: ['从车站怎么走？', 'How do I get there from the station?'],
    body: [
      '从车站北口沿溪流步行约八分钟，在第一座石桥右转。自行车架在书房东门。',
      'Follow the stream from the north exit of the station for eight minutes. Turn right at the first stone bridge. Bike racks are at the east entrance.',
    ],
    keywords: [
      '路线',
      '怎么走',
      '交通',
      '位置',
      '地址',
      '车站',
      '自行车',
      '停车',
      'station',
      'directions',
      'bike',
      'bikes',
      'cycling',
      'address',
      'location',
      'walk',
      'parking',
    ],
  },
]

// The bilingual keyword index is deliberately local. Unmatched prompts never invent a source.
export function findSources(prompt: string) {
  const query = prompt.normalize('NFKC').toLowerCase()
  const words = new Set(query.split(/[^a-z]+/))
  return sources
    .map(({ keywords }, index) => ({
      index,
      score: keywords.filter((key) => (/^[a-z]/.test(key) ? words.has(key) : query.includes(key))).length,
    }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((hit) => hit.index)
}

type Turn = { text: Pair; hits: number[] }

export function Knowledge() {
  const { t, theme, resolvedMode } = useTheme()
  const messageText = ([zh, en]: Pair) => (zh === en ? zh : t(zh, en))
  const [turns, setTurns] = useState<Turn[]>([])
  const log = useRef<HTMLDivElement>(null)
  const [draft, setDraft] = useState('')
  useEffect(() => {
    const last = log.current?.lastElementChild
    if (log.current && last instanceof HTMLElement)
      log.current.scrollTop = turns.length ? last.offsetTop : 0
  }, [turns])
  function ask(message: Pair) {
    if (!message[0].trim()) return
    const hits = findSources(messageText(message))
    setTurns((previous) => [...previous, { text: message, hits }])
    setDraft('')
  }
  return (
    <section className="ax ax-knowledge">
      <header
        className="ax-banner"
        style={{ backgroundImage: 'url(' + themeArtwork(theme, resolvedMode) + ')' }}
      >
        <h2>{t('山野书房', 'Hillside Library')}</h2>
        <p>{t('本地检索 · 原文摘录 · 无需联网', 'Local search · Source excerpts · Offline')}</p>
      </header>
      <div className="ax-rail">
        <aside className="ax-panel">
          <h3>{t('参考资料', 'Source library')}</h3>
          <p className="ax-muted">
            {t(
              '可用中文或英文提问。此示例通过关键词查找本地资料，不调用大模型。',
              'Ask in Chinese or English. This example searches local documents by keyword without a language model.',
            )}
          </p>
          {sources.map((source, i) => (
            <Citation key={i} index={i + 1} title={t(...source.title)}>
              {t(...source.body)}
            </Citation>
          ))}
        </aside>
        <div className="ax-panel ax-chat">
          <div className="ax-tools">
            <h3>{t('咨询台', 'Ask the librarian')}</h3>
            <Button
              variant="ghost"
              disabled={!turns.length && !draft}
              onClick={() => {
                setTurns([])
                setDraft('')
              }}
            >
              {t('清空对话', 'Clear chat')}
            </Button>
          </div>
          <div role="log" aria-label={t('对话记录', 'Transcript')} className="ax-log" ref={log}>
            {turns.length === 0 && (
              <>
                <ChatBubble role="assistant" avatar={<ElementSeal size={38} />}>
                  {t(
                    '你好。想了解开放时间、借书、预约还是交通？',
                    'Welcome! I can help with opening hours, loans, reservations and directions.',
                  )}
                </ChatBubble>
                <PromptList
                  items={sources.map((source, i) => ({ id: String(i), title: t(...source.question) }))}
                  onSelect={(id) => ask(sources[Number(id)].question)}
                />
              </>
            )}
            {turns.map((turn, index) => (
              <div className="ax-turn" key={index}>
                <ChatBubble role="user">{messageText(turn.text)}</ChatBubble>
                <ChatBubble role="assistant" footer={turn.hits.length ? <MessageFeedback /> : undefined}>
                  {turn.hits.length
                    ? turn.hits.map((hit) => {
                        const source = sources[hit]
                        return (
                          <div key={hit}>
                            <p>{t(...source.body)}</p>
                            <Citation index={hit + 1} title={t(...source.title)}>
                              <strong>
                                {t('原文', 'Original')} · {t(...source.title)}
                              </strong>
                              <p>{t(...source.body)}</p>
                            </Citation>
                          </div>
                        )
                      })
                    : t(
                        '馆内资料中没有匹配的内容。请试试“续借”或“周末”。',
                        'I could not find a matching passage. Try “renew” or “weekend”.',
                      )}
                </ChatBubble>
              </div>
            ))}
          </div>
          <Sender
            value={draft}
            onChange={setDraft}
            maxLength={300}
            onSend={(text) => ask([text, text])}
            placeholder={t('提问，例如“周末开门吗？”', 'Ask a question about the library…')}
          />
        </div>
      </div>
    </section>
  )
}
export default Knowledge
