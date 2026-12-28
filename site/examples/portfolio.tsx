import { useState } from 'react'
import { Button, ElementSeal, Modal, useTheme } from '@loie-ui/react'

type Piece = {
  image: string
  title: [string, string]
  note: [string, string]
  collection: 'landscape' | 'still'
}
const works: Piece[] = [
  {
    image: 'sakura',
    title: ['海边的铃声', 'After the bell'],
    collection: 'landscape',
    note: [
      '校门到海边只有三百米。沿着栏杆看过去，樱花的粉色慢慢让给了海水的蓝。',
      'The sea lies just three hundred metres from school. Follow the rail and the pink of the blossom gives way to the blue of the water.',
    ],
  },
  {
    image: 'cloudbell',
    title: ['雪线以上', 'Above the snowline'],
    collection: 'still',
    note: [
      '红绳从画面的一端垂下，给铜铃和雪山留出呼吸的空间。',
      'A vermilion thread breaks the cold palette and leaves the brass bell room against the mountains.',
    ],
  },
  {
    image: 'amber',
    title: ['琥珀拾光', 'Caught in amber'],
    collection: 'still',
    note: ['用硬朗的棱角接住傍晚最温暖的一束光。', 'Sharp edges hold the warmest light of the evening.'],
  },
  {
    image: 'lyre',
    title: ['一封寄往山谷的信', 'A letter to the valley'],
    collection: 'landscape',
    note: [
      '沿着河流的颜色，寻找远处教堂的尖顶。',
      'The colour of the river leads the eye to the spires in the distance.',
    ],
  },
  {
    image: 'clover',
    title: ['出发前一刻', 'Packed for the road'],
    collection: 'still',
    note: [
      '旅行还没开始，红背包里已经装满了想象。',
      'The trip has yet to begin and the red backpack is full of possibilities.',
    ],
  },
]
export function Portfolio() {
  const { t } = useTheme()
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState<number | null>(null)
  const list = works.filter((item) => filter === 'all' || filter === item.collection)
  const label = (key: string) =>
    key === 'landscape' ? t('风景', 'Places') : key === 'still' ? t('静物', 'Objects') : t('全部', 'All')
  const piece = selected === null ? undefined : list[selected]
  return (
    <section className="ax ax-portfolio">
      <header className="ax-tools">
        <div className="ax-heading">
          <ElementSeal size={58} />
          <div>
            <h2>{t('晴空画室', 'Skyroom Studio')}</h2>
            <p>{t('数字插画选集', 'Selected digital illustrations')}</p>
          </div>
        </div>
        <div className="ax-tabs">
          {['all', 'landscape', 'still'].map((tab) => (
            <button type="button" key={tab} aria-pressed={filter === tab} onClick={() => setFilter(tab)}>
              {label(tab)}
            </button>
          ))}
        </div>
      </header>
      <div className="ax-gallery">
        {list.map((item, i) => (
          <button
            type="button"
            className="ax-art"
            key={item.image}
            onClick={() => setSelected(i)}
            aria-haspopup="dialog"
          >
            <img src={'./art/' + item.image + '.svg'} alt="" />
            <span>
              <strong>{t(...item.title)}</strong>
              <small>{label(item.collection)} ↗</small>
            </span>
          </button>
        ))}
      </div>
      <Modal
        width="min(92vw, 1024px)"
        title={piece ? t(...piece.title) : ''}
        open={!!piece}
        onCancel={() => setSelected(null)}
        footer={null}
      >
        {piece && selected !== null && (
          <div className="ax ax-work" aria-live="polite">
            <img src={'./art/' + piece.image + '.svg'} alt={t(...piece.title)} />
            <p>{t(...piece.note)}</p>
            <div className="ax-tools">
              <Button
                variant="outline"
                onClick={() => setSelected((selected + list.length - 1) % list.length)}
              >
                ← {t('上一幅', 'Previous')}
              </Button>
              <small>
                {selected + 1} / {list.length}
              </small>
              <Button variant="outline" onClick={() => setSelected((selected + 1) % list.length)}>
                {t('下一幅', 'Next')} →
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  )
}
export default Portfolio
