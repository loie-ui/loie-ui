import { themeArtwork } from '@loie-ui/react'
import { useState } from 'react'
import { Button, ElementSeal, Empty, Input, useTheme } from '@loie-ui/react'

type Copy = [string, string]
type Post = {
  id: number
  author: Copy
  title: Copy
  body: Copy
  likes: number
  replies: Copy[]
  image?: string
}

const posts: Post[] = [
  {
    id: 1,
    author: ['小满', 'Mira'],
    title: ['收集一百种风吹过的声音', 'One hundred sounds of wind'],
    body: [
      '今天录到了风穿过晾衣绳的声音，像一把小提琴。你那边的风听起来像什么？',
      'This morning the wind played my washing line like a violin. What does it sound like where you live?',
    ],
    likes: 28,
    replies: [['我家窗前的竹帘，沙沙的。', 'The bamboo blinds rustling outside my window.']],
    image: 'lyre',
  },
  {
    id: 2,
    author: ['阿松', 'Pine'],
    title: ['周六去画风车', 'Windmill sketch walk'],
    body: [
      '九点在石桥碰面。带上画本和午餐，画完一起交换明信片。',
      'Meet at the stone bridge at nine. Bring a sketchbook and lunch. We can swap postcards afterwards.',
    ],
    likes: 16,
    replies: [],
    image: 'clover',
  },
  {
    id: 3,
    author: ['雁南', 'Yana'],
    title: ['一本会旅行的笔记本', 'A notebook on the move'],
    body: [
      '我在封底画了路线图，每个人画一站，再交给下一个人。现在已经走到海边了！',
      'I drew a map inside the back cover. Each person adds a stop and passes the book along. It has already reached the sea!',
    ],
    likes: 9,
    replies: [],
    image: 'sakura',
  },
]

export function Community() {
  const { t, theme, resolvedMode } = useTheme()
  const copyText = ([zh, en]: Copy) => (zh === en ? zh : t(zh, en))
  const [feed, setFeed] = useState(posts)
  const [likes, setLikes] = useState<number[]>([])
  const [shelf, setShelf] = useState('all')
  const [query, setQuery] = useState('')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [discussion, setDiscussion] = useState<number>()
  const [replies, setReplies] = useState<Record<number, string>>({})
  const mine = feed.filter((item) => item.id > posts.length)
  const shelves = [
    { id: 'all', title: t('广场', 'Feed'), posts: feed },
    { id: 'liked', title: t('我喜欢的', 'Liked'), posts: feed.filter((p) => likes.includes(p.id)) },
    { id: 'mine', title: t('我的帖子', 'My posts'), posts: mine },
  ]
  const current = shelves.find((x) => x.id === shelf)!
  const visible = current.posts.filter((p) =>
    [...p.title, ...p.body, ...p.author].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
  )
  return (
    <section className="ax ax-community">
      <header
        className="ax-banner"
        style={{ backgroundImage: 'url(' + themeArtwork(theme, resolvedMode) + ')' }}
      >
        <h2>{t('草地来信', 'Meadow post')}</h2>
        <p>{t('留下今天最想分享的一件事。', 'What caught your eye today?')}</p>
      </header>
      <div className="ax-community-grid">
        <form
          className="ax-panel ax-fields ax-post"
          onSubmit={(e) => {
            e.preventDefault()
            if (!title.trim() || !body.trim()) return
            const newPost: Post = {
              id: feed.length + 1,
              title: [title.trim(), title.trim()],
              body: [body.trim(), body.trim()],
              author: ['我', 'You'],
              likes: 0,
              replies: [],
            }
            setFeed([newPost, ...feed])
            setTitle('')
            setBody('')
            setShelf('mine')
            setQuery('')
          }}
        >
          <ElementSeal size={48} />
          <h3>{t('写一封来信', 'Write a post')}</h3>
          <label>
            {t('标题', 'Title')}
            <Input required maxLength={70} value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label>
            {t('正文', 'Message')}
            <textarea
              required
              maxLength={600}
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          </label>
          <Button type="submit" variant="primary" disabled={!title.trim() || !body.trim()}>
            {t('发布到广场', 'Post to feed')}
          </Button>
          <small>
            {t(
              '仅在当前示例中可见，离开后清空。',
              'Visible in this demo only. Posts clear when you leave.',
            )}
          </small>
        </form>
        <div>
          <div className="ax-tools">
            <div className="ax-tabs">
              {shelves.map((section) => (
                <button
                  key={section.id}
                  type="button"
                  aria-pressed={shelf === section.id}
                  onClick={() => {
                    setShelf(section.id)
                    setQuery('')
                  }}
                >
                  {section.title} <small>{section.posts.length}</small>
                </button>
              ))}
            </div>
            <div className="ax-search">
              <Input
                aria-label={t('搜索帖子', 'Search posts')}
                value={query}
                placeholder={t('搜索帖子', 'Search posts')}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
          {!visible.length && <Empty description={t('没有匹配的帖子', 'No matching posts')} />}
          {visible.map((post) => {
            const liked = likes.includes(post.id),
              opened = discussion === post.id,
              reply = replies[post.id] || ''
            return (
              <article key={post.id} className="ax-panel ax-feed">
                <div className="ax-feed-content">
                  <div>
                    <small className="ax-byline">{t(...post.author)}</small>
                    <h3>{copyText(post.title)}</h3>
                    <p>{copyText(post.body)}</p>
                  </div>
                  {post.image && <img src={'./art/' + post.image + '.svg'} alt="" loading="lazy" />}
                </div>
                <div className="ax-tabs">
                  <button
                    type="button"
                    aria-pressed={liked}
                    onClick={() =>
                      setLikes(liked ? likes.filter((x) => x !== post.id) : [...likes, post.id])
                    }
                  >
                    <span aria-hidden="true">{liked ? '♥' : '♡'}</span> {t('喜欢', 'Like')}{' '}
                    {post.likes + Number(liked)}
                  </button>
                  <button
                    type="button"
                    aria-expanded={opened}
                    onClick={() => setDiscussion(opened ? undefined : post.id)}
                  >
                    {t('回复', 'Replies')} {post.replies.length}
                  </button>
                </div>
                {opened && (
                  <section className="ax-discussion">
                    {post.replies.map((copy, i) => (
                      <p key={i}>{copyText(copy)}</p>
                    ))}
                    <form
                      className="ax-row"
                      onSubmit={(e) => {
                        e.preventDefault()
                        const text = reply.trim()
                        if (!text) return
                        setFeed(
                          feed.map((p) =>
                            p.id === post.id ? { ...p, replies: [...p.replies, [text, text]] } : p,
                          ),
                        )
                        setReplies({ ...replies, [post.id]: '' })
                      }}
                    >
                      <Input
                        aria-label={t('写回复', 'Write a reply')}
                        maxLength={200}
                        value={reply}
                        onChange={(e) => setReplies({ ...replies, [post.id]: e.target.value })}
                        placeholder={t('写回复', 'Write a reply')}
                      />
                      <Button type="submit" variant="primary" disabled={!reply.trim()}>
                        {t('发送', 'Send')}
                      </Button>
                    </form>
                  </section>
                )}
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export default Community
