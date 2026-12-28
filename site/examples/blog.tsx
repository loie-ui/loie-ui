import { useState } from 'react'
import { Button, ElementSeal, Empty, Input, useTheme } from '@loie-ui/react'

type Pair = [string, string]
const entries: Array<{
  id: string
  image: string
  date: string
  title: Pair
  place: Pair
  text: Pair[]
}> = [
  {
    id: 'wind',
    image: 'lyre',
    date: '2026-06-18',
    title: ['风经过城墙的时候', 'When the wind crossed the wall'],
    place: ['风起之丘', 'Windward Hill'],
    text: [
      [
        '站在河岸看钟楼，能比听到钟声早一点知道整点到了。鸽子先从尖顶飞出去，绕了个弯，声音才过桥。',
        'From the riverbank I could tell the hour just before the bell rang. Pigeons lifted from the steeple, banked once, and then the sound reached my side of the bridge.',
      ],
      [
        '卖梨的老人把秤拴在树枝上。风一吹，秤盘就晃。他说这时候不能称，得等一小会儿。',
        'A pear seller hung his scales from a branch. The pans rocked every time the wind stirred. “Give it a moment,” he said.',
      ],
      [
        '我在桥边等了两阵风，买了三只梨，沿着城墙走到了背阴面。',
        'I waited through two gusts, bought three pears and walked along the shaded side of the wall.',
      ],
    ],
  },
  {
    id: 'meadow',
    image: 'clover',
    date: '2026-06-16',
    title: ['没有门牌的邮局', 'A post office without a number'],
    place: ['三叶草原', 'Clover Fields'],
    text: [
      [
        '村子里只有一间屋子把门刷成了红色。寄信人把信塞进门缝，隔天就有人骑车把它们捎到镇上。',
        'Only one house in the village had a red door. Letters slipped through the gap and rode into town by bicycle the following morning.',
      ],
      [
        '房主借给我一支蓝铅笔。我在明信片背面画了窗外的风车，右下角留了一点地方贴邮票。',
        'The owner lent me a blue pencil. I drew the windmill outside on the back of a postcard and left a small corner for the stamp.',
      ],
    ],
  },
  {
    id: 'shore',
    image: 'sakura',
    date: '2026-06-12',
    title: ['海边的末班车', 'The last bus by the sea'],
    place: ['白帆海岸', 'White Sail Bay'],
    text: [
      [
        '车站对面是一排樱树。我坐在长椅上等车，听见远处操场传来的哨声。',
        'Across from the bus stop stood a row of cherry trees. As I waited, I heard a whistle from the school field.',
      ],
      [
        '末班车终于转过弯。司机停下来，说今天可以晚开两分钟，好让大家看完这场日落。',
        'The last bus turned the corner. The driver gave us two more minutes to watch the sun disappear.',
      ],
    ],
  },
  {
    id: 'bell',
    image: 'cloudbell',
    date: '2026-06-09',
    title: ['山路上的铜铃', 'Bells on the mountain road'],
    place: ['雪岭', 'Snow Ridge'],
    text: [
      [
        '每过一道弯，铃声就近一点。第七个弯之后，雾里出现了第一匹驮马。',
        'At each bend the bells came closer. After the seventh, a packhorse appeared in the mist.',
      ],
      [
        '领路人指着远处的屋檐说，今晚就住在那儿。到门口时，屋里的人已经在摆碗筷了。',
        'Our guide pointed out the roof where we would spend the night. As we arrived, someone was already laying the table.',
      ],
    ],
  },
]

export function Blog() {
  const { t, locale } = useTheme()
  const [filter, setFilter] = useState('')
  const [bookmarks, setBookmarks] = useState<string[]>([])
  const [savedOnly, setSavedOnly] = useState(false)
  const [current, setCurrent] = useState<string>(entries[0].id)
  const list = entries.filter(
    (e) =>
      (!savedOnly || bookmarks.includes(e.id)) &&
      [...e.place, ...e.title, ...e.text.flat()]
        .join(' ')
        .toLowerCase()
        .includes(filter.toLowerCase().trim()),
  )
  const article = list.find((e) => e.id === current) || list[0]
  const index = list.indexOf(article)
  const marked = article && bookmarks.includes(article.id)
  const date = (iso: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(iso))
  return (
    <section className="ax ax-blog">
      <header className="ax-heading">
        <ElementSeal size={58} />
        <div>
          <h2>{t('顺风寄来的信', 'Letters on the wind')}</h2>
          <p>{t('青禾的旅行随笔', 'A travel diary by Rowan')}</p>
        </div>
      </header>
      <div className="ax-rail">
        <aside className="ax-panel">
          <Input
            aria-label={t('搜索随笔', 'Search essays')}
            value={filter}
            placeholder={t('搜索随笔', 'Search essays')}
            onChange={(e) => setFilter(e.target.value)}
          />
          <div className="ax-tabs">
            <button type="button" aria-pressed={!savedOnly} onClick={() => setSavedOnly(false)}>
              {t('全部', 'All')} {entries.length}
            </button>
            <button type="button" aria-pressed={savedOnly} onClick={() => setSavedOnly(true)}>
              {t('书签', 'Saved')} {bookmarks.length}
            </button>
          </div>
          <nav aria-label={t('文章目录', 'Entries')} className="ax-menu">
            {list.map((item) => (
              <button
                type="button"
                key={item.id}
                aria-current={item.id === article.id ? 'page' : undefined}
                onClick={() => setCurrent(item.id)}
              >
                <time dateTime={item.date}>{date(item.date)}</time>
                <strong>{t(...item.title)}</strong>
              </button>
            ))}
          </nav>
        </aside>
        {article ? (
          <article className="ax-page ax-panel">
            <img src={'./art/' + article.image + '.svg'} alt="" />
            <div className="ax-prose">
              <div className="ax-tools">
                <span className="ax-byline">
                  {t(...article.place)} · <time dateTime={article.date}>{date(article.date)}</time>
                </span>
                <Button
                  variant="outline"
                  aria-pressed={marked}
                  onClick={() =>
                    setBookmarks(
                      marked ? bookmarks.filter((x) => x !== article.id) : [...bookmarks, article.id],
                    )
                  }
                >
                  {marked ? t('移除书签', 'Remove bookmark') : t('加入书签', 'Bookmark')}
                </Button>
              </div>
              <h3>{t(...article.title)}</h3>
              {article.text.map(([zh, en], i) => (
                <p key={i}>{t(zh, en)}</p>
              ))}
              <div className="ax-tools">
                <Button
                  variant="ghost"
                  disabled={index === 0}
                  onClick={() => setCurrent(list[index - 1].id)}
                >
                  ← {t('上一篇', 'Previous')}
                </Button>
                <small>
                  {index + 1} / {list.length}
                </small>
                <Button
                  variant="ghost"
                  disabled={index + 1 >= list.length}
                  onClick={() => setCurrent(list[index + 1].id)}
                >
                  {t('下一篇', 'Next')} →
                </Button>
              </div>
            </div>
          </article>
        ) : (
          <div className="ax-panel ax-blank">
            <Empty description={t('没有找到随笔', 'No essays found')} />
            <Button
              onClick={() => {
                setSavedOnly(false)
                setFilter('')
              }}
            >
              {t('查看全部', 'View all')}
            </Button>
          </div>
        )}
      </div>
    </section>
  )
}
export default Blog
