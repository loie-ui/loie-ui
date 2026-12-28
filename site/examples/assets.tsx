import { useEffect, useRef, useState } from 'react'
import {
  Button,
  Checkbox,
  Icon,
  IconButton,
  Input,
  Modal,
  SearchInput,
  Select,
  useNotification,
  useTheme,
  type IconName,
} from '@loie-ui/react'
import './assets.css'

type Asset = {
  id: string
  name: string
  title: [string, string]
  scene: 'day' | 'night' | 'local'
  width: number
  height: number
  bytes: number
  starred: boolean
  tags: string[]
  file?: Blob
}

// The built-in gallery uses local, code-generated color studies. User imports still require PNG.
const scenes: [string, string, string, string[], number, number][] = [
  ['sakura', '樱花海岸', 'Blossom coast', ['海岸', '花木'], 10569, 10569],
  ['verdant', '林间秘境', 'Forest haven', ['山林', '花木'], 10569, 10569],
  ['amber', '琥珀群山', 'Amber peaks', ['山林', '建筑'], 10569, 10569],
  ['tide', '潮汐宫殿', 'Tidal palace', ['建筑', '海岸'], 10569, 10569],
  ['clover', '风车牧场', 'Windmill fields', ['旅行', '花木'], 10569, 10569],
  ['thunder', '紫藤水榭', 'Wisteria bay', ['建筑', '海岸'], 10569, 10569],
  ['lyre', '风琴河谷', 'Lyre valley', ['旅行', '山林'], 10569, 10569],
  ['cloudbell', '云上铃音', 'Cloud chimes', ['山林', '花木'], 10569, 10569],
]
const translations = new Map([
  ['海岸', 'Coast'],
  ['花木', 'Botanical'],
  ['山林', 'Wilderness'],
  ['建筑', 'Architecture'],
  ['旅行', 'Travel'],
])

function catalogue(): Asset[] {
  return [false, true].flatMap((reverse) =>
    scenes.map(([key, zh, en, tags, daySize, nightSize], i): Asset => {
      const night = (i % 2 === 1) !== reverse
      const id = key + (night ? '-night' : '')
      return {
        id,
        name: id + '.svg',
        title: [zh, en],
        scene: night ? 'night' : 'day',
        width: 2172,
        height: 724,
        bytes: night ? nightSize : daySize,
        starred: ['sakura', 'thunder-night', 'tide'].includes(id),
        tags,
      }
    }),
  )
}

function fileSize(bytes: number) {
  return bytes < 1024 * 1024 ? Math.ceil(bytes / 1024) + ' KiB' : (bytes / 1048576).toFixed(2) + ' MiB'
}

// Check the same immutable snapshot that will be decoded. Reject animation, oversized
// images and trailing data before handing a file to the browser's PNG decoder.
const localLimit = 4
async function inspectPng(file: File) {
  if (
    file.type !== 'image/png' ||
    !/\.png$/i.test(file.name) ||
    file.size > 5 * 1048576 ||
    file.size < 45
  )
    return
  const data = await file.arrayBuffer()
  const view = new DataView(data)
  if (
    view.getUint32(0) !== 0x89504e47 ||
    view.getUint32(4) !== 0x0d0a1a0a ||
    view.getUint32(8) !== 13 ||
    view.getUint32(12) !== 0x49484452
  )
    return
  const width = view.getUint32(16),
    height = view.getUint32(20)
  if (!width || !height || width > 4096 || height > 4096 || width * height > 4_000_000) return
  let end = false
  for (let offset = 33; offset <= data.byteLength - 12;) {
    const size = view.getUint32(offset)
    const kind = view.getUint32(offset + 4)
    if (kind === 0x6163544c || kind === 0x49484452) return // acTL or a second IHDR
    offset += size + 12
    if (kind === 0x49454e44) {
      // IEND
      end = size === 0 && offset === data.byteLength
      break
    }
  }
  if (!end) return
  const snapshot = new Blob([data], { type: 'image/png' })
  const pixels = await createImageBitmap(snapshot)
  try {
    if (pixels.width === width && pixels.height === height) return { file: snapshot, width, height }
  } finally {
    pixels.close()
  }
}

function Picture({ item, thumb = false }: { item: Asset; thumb?: boolean }) {
  const { t } = useTheme()
  const image = useRef<HTMLImageElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!item.file || !image.current || failed) return
    const url = URL.createObjectURL(item.file)
    image.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [item.file, failed])
  if (failed) return <span className="lx-as-missing">{t('无法显示图片', 'Preview unavailable')}</span>
  return (
    <img
      ref={image}
      src={item.file ? undefined : './art/' + item.name}
      decoding="async"
      loading={thumb ? 'lazy' : 'eager'}
      onError={() => setFailed(true)}
      alt={thumb ? '' : t(...item.title)}
    />
  )
}

type Filter = { value: string; label: string; icon: IconName; test: (item: Asset) => boolean }

export default function Assets() {
  const { t } = useTheme()
  const notices = useNotification({ maxCount: 1 })
  const [items, setItems] = useState(catalogue)
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [list, setList] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const [preview, setPreview] = useState<string>()
  const [zoom, setZoom] = useState(false)
  const [tagDraft, setTagDraft] = useState<string>()
  const [reading, setReading] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  const root = useRef<HTMLElement>(null)
  const restore = useRef<number | undefined>(undefined)
  const request = useRef(0)
  useEffect(
    () => () => {
      request.current++
    },
    [],
  )

  const tagText = (key: string) => {
    const en = translations.get(key)
    return en ? t(key, en) : key
  }
  const tags = [...new Set(items.flatMap((item) => item.tags))]
  const day = t('日景', 'Day'),
    night = t('夜景', 'Night')
  const views: Filter[] = [
    { value: 'all', label: t('全部素材', 'All assets'), icon: 'layers', test: () => true },
    { value: 'starred', label: t('我的收藏', 'Starred'), icon: 'star', test: (item) => item.starred },
    {
      value: 'local',
      label: t('本机添加', 'Local files'),
      icon: 'monitor',
      test: (item) => item.scene === 'local',
    },
    { value: 'day', label: day, icon: 'sun', test: (item) => item.scene === 'day' },
    { value: 'night', label: night, icon: 'moon', test: (item) => item.scene === 'night' },
    ...tags.map((tag): Filter => ({
      value: 'tag:' + tag,
      label: tagText(tag),
      icon: 'tag',
      test: (item) => item.tags.includes(tag),
    })),
  ]
  const active = views.find((view) => view.value === filter) ?? views[0]
  const words = query.trim().toLowerCase().split(/\s+/)
  const visible = items.filter((item) => {
    const haystack = [
      ...item.title,
      item.name,
      item.scene,
      item.scene === 'night' ? '夜景' : item.scene === 'day' ? '日景' : '本机',
      ...item.tags,
      ...item.tags.map((key) => translations.get(key)),
    ]
      .join(' ')
      .toLowerCase()
    return active.test(item) && words.every((word) => haystack.includes(word))
  })
  const checked = visible.filter((item) => selected.includes(item.id))
  const allStarred = checked.every((item) => item.starred)
  const current = items.find((item) => item.id === preview)
  const position = visible.findIndex((item) => item.id === preview)
  const localCount = items.filter((item) => item.scene === 'local').length
  const full = localCount >= localLimit
  // Removing or filtering out the original trigger leaves the dialog with no
  // element to restore. Keep the user's position in the remaining results.
  useEffect(() => {
    const position = restore.current
    const area = root.current
    if (position == null || !area) return
    restore.current = undefined
    const doc = area.ownerDocument
    if (doc.activeElement !== doc.body) return
    const cards = area.querySelectorAll<HTMLButtonElement>('.lx-as-thumb')
    const target =
      cards[Math.min(position, cards.length - 1)] ??
      area.querySelector<HTMLInputElement>('.lx-as-header input[type="search"]')
    target?.focus()
  }, [items, preview, tagDraft])
  const title = (item: Asset) =>
    t(...item.title) + (item.scene === 'local' ? '' : ' · ' + (item.scene === 'night' ? night : day))
  const starLabel = (on: boolean) => (on ? t('取消收藏', 'Unstar') : t('收藏', 'Star'))
  const search = t('搜索名称、文件或标签', 'Search files or tags')
  const limit = t(
    '最多 4 张本机静态 PNG。单张不超过 5 MiB、单边 4096 像素、共 400 万像素。',
    'Up to 4 local still PNGs. Each file must be at most 5 MiB, 4096 px per side and 4 megapixels.',
  )

  function changeFilter(value: string) {
    setFilter(value)
    setSelected([])
  }
  function select(id: string, on: boolean) {
    setSelected((before) => (on ? [...before, id] : before.filter((entry) => entry !== id)))
  }
  function reset() {
    changeFilter('all')
    setQuery('')
  }
  function star(targets: Asset[], on: boolean) {
    setItems((before) => before.map((item) => (targets.includes(item) ? { ...item, starred: on } : item)))
    if (filter === 'starred' && !on) {
      restore.current = Math.max(0, visible.indexOf(targets[0]))
      setSelected(selected.filter((id) => !targets.some((item) => item.id === id)))
    }
  }
  function show(id?: string) {
    setPreview(id)
    setZoom(false)
  }
  const draft = tagDraft?.trim() ?? ''
  const tagKey =
    [...translations.keys(), ...tags].find((key) =>
      [key, translations.get(key)].some((name) => name?.toLowerCase() === draft.toLowerCase()),
    ) ?? draft
  const hasTag = checked.length > 0 && checked.every((item) => item.tags.includes(tagKey))
  function saveTag() {
    if (!tagKey || !checked.length) return
    const next = items.map((item) => {
      if (!checked.includes(item)) return item
      const values = new Set(item.tags)
      if (hasTag) values.delete(tagKey)
      else values.add(tagKey)
      return { ...item, tags: [...values] }
    })
    setItems(next)
    if (hasTag) {
      restore.current = Math.max(0, visible.indexOf(checked[0]))
      if (!next.some((item) => item.tags.includes(tagKey)) && filter === 'tag:' + tagKey) setFilter('all')
      setSelected([])
    }
    setTagDraft(undefined)
    notices.open({
      kind: 'toast',
      type: 'success',
      message:
        (hasTag ? t('已移除标签 ', 'Removed tag ') : t('已添加标签 ', 'Added tag ')) + tagText(tagKey),
    })
  }
  async function addLocal(file: File) {
    if (full || reading) return
    const ticket = ++request.current
    setReading(true)
    setInvalid(false)
    const info = await inspectPng(file).catch(() => undefined)
    if (ticket !== request.current) return
    setReading(false)
    if (!info) return setInvalid(true)
    const label = file.name.slice(0, -4) || file.name
    const item: Asset = {
      ...info,
      id: 'local-' + ticket,
      name: file.name,
      title: [label, label],
      scene: 'local',
      bytes: file.size,
      tags: [],
      starred: false,
    }
    // A decode can finish after a person selects more files or opens the tag
    // editor. Append the result without overwriting newer selections or filters.
    setItems((before) => [item, ...before])
    notices.open({
      kind: 'toast',
      type: 'success',
      message: t('已添加到本机素材', 'Added to local files'),
    })
  }
  function removeLocal(item: Asset) {
    if (!item.file) return
    restore.current = Math.max(0, visible.indexOf(item))
    const remaining = items.filter((entry) => entry !== item)
    setItems(remaining)
    if (filter.startsWith('tag:') && !remaining.some(active.test)) setFilter('all')
    select(item.id, false)
    show()
  }

  return (
    <section ref={root} className="lx-assets">
      {notices.holder}
      <header className="lx-as-header">
        <div>
          <h1>{t('素材管理', 'Asset library')}</h1>
          <p>{t('文件不上传，离开本页后清空。', 'No uploads. Changes clear when you leave.')}</p>
        </div>
        <SearchInput
          aria-label={search}
          placeholder={search}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setSelected([])
          }}
        />
        <Button
          variant="primary"
          icon={<Icon name="plus" />}
          loading={reading}
          disabled={full}
          title={limit}
          onClick={() => picker.current?.click()}
        >
          {full ? t('已添加 4 张', '4 files added') : t('添加 PNG', 'Add PNG')}
        </Button>
        <input
          ref={picker}
          hidden
          disabled={reading || full}
          type="file"
          accept="image/png,.png"
          aria-label={t('选择本机 PNG', 'Choose local PNG')}
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) void addLocal(file)
          }}
        />
      </header>
      {invalid && (
        <div className="lx-as-error" role="alert">
          <span>
            {t('未能添加图片。', 'Could not add this image. ')}
            {limit}
          </span>
          <IconButton label={t('关闭提示', 'Dismiss')} name="close" onClick={() => setInvalid(false)} />
        </div>
      )}
      <div className="lx-as-workspace">
        <nav className="lx-as-rail" aria-label={t('素材分类', 'Collections')}>
          {views.map((view, index) => (
            <div key={view.value}>
              {index === 3 && <h2>{t('光线', 'Lighting')}</h2>}
              {index === 5 && <h2>{t('标签', 'Tags')}</h2>}
              <button
                type="button"
                aria-pressed={active.value === view.value}
                onClick={() => changeFilter(view.value)}
              >
                <Icon name={view.icon} size={17} />
                <span>{view.label}</span>
                <small>{items.filter(view.test).length}</small>
              </button>
            </div>
          ))}
        </nav>
        <div className="lx-as-mobile">
          <Select
            aria-label={t('素材分类', 'Collections')}
            value={active.value}
            onChange={changeFilter}
            options={views.map((view) => ({
              value: view.value,
              label: view.label + ' · ' + items.filter(view.test).length,
            }))}
          />
        </div>
        <div className="lx-as-results">
          <div className="lx-as-tools">
            <Checkbox
              aria-label={t('全选当前结果', 'Select all results')}
              disabled={!visible.length}
              checked={!!visible.length && checked.length === visible.length}
              indeterminate={checked.length > 0 && checked.length < visible.length}
              onChange={(event) =>
                setSelected(event.target.checked ? visible.map((item) => item.id) : [])
              }
            >
              <span role="status">
                {checked.length
                  ? t('已选 ' + checked.length + ' 项', checked.length + ' selected')
                  : t(
                      '共 ' + visible.length + ' 项',
                      visible.length + (visible.length === 1 ? ' asset' : ' assets'),
                    )}
              </span>
            </Checkbox>
            {checked.length > 0 && (
              <div className="lx-as-actions">
                <Button
                  variant="soft"
                  icon={<Icon name="tag" size={16} />}
                  aria-haspopup="dialog"
                  onClick={() => setTagDraft('')}
                >
                  {t('编辑标签', 'Edit tags')}
                </Button>
                <Button
                  variant="ghost"
                  icon={<Icon name="star" size={16} />}
                  onClick={() => star(checked, !allStarred)}
                >
                  {starLabel(allStarred)}
                </Button>
                <IconButton
                  label={t('取消选择', 'Clear selection')}
                  name="close"
                  onClick={() => setSelected([])}
                />
              </div>
            )}
            <div className="lx-as-layout" role="group" aria-label={t('视图', 'View')}>
              <IconButton
                label={t('网格视图', 'Grid view')}
                name="grid"
                aria-pressed={!list}
                onClick={() => setList(false)}
              />
              <IconButton
                label={t('列表视图', 'List view')}
                name="list"
                aria-pressed={list}
                onClick={() => setList(true)}
              />
            </div>
          </div>
          {!visible.length && (
            <div className="lx-as-empty">
              <Icon name="image" size={38} />
              <strong>{t('没有匹配的素材', 'No matching assets')}</strong>
              <Button onClick={reset}>{t('查看全部素材', 'Show all assets')}</Button>
            </div>
          )}
          <div className="lx-as-files" data-list={list}>
            {visible.map((item) => (
              <article key={item.id} className="lx-as-file" data-checked={selected.includes(item.id)}>
                <button
                  type="button"
                  className="lx-as-thumb"
                  aria-haspopup="dialog"
                  aria-label={t('预览 ', 'Preview ') + title(item)}
                  onClick={() => show(item.id)}
                >
                  <Picture item={item} thumb />
                </button>
                <Checkbox
                  aria-label={t('选择 ', 'Select ') + item.name}
                  checked={selected.includes(item.id)}
                  onChange={(event) => select(item.id, event.target.checked)}
                />
                <div className="lx-as-label">
                  <strong title={title(item)}>{title(item)}</strong>
                  <small title={item.name}>{item.name}</small>
                </div>
                <span className="lx-as-tags">{item.tags.map(tagText).join(' · ')}</span>
                <small className="lx-as-size">{fileSize(item.bytes)}</small>
                <IconButton
                  label={starLabel(item.starred) + ' ' + item.name}
                  className="lx-as-star"
                  name="star"
                  aria-pressed={item.starred}
                  onClick={() => star([item], !item.starred)}
                />
              </article>
            ))}
          </div>
        </div>
      </div>

      <Modal
        title={t('编辑标签', 'Edit tags')}
        open={tagDraft !== undefined}
        onCancel={() => setTagDraft(undefined)}
        footer={null}
      >
        <form
          className="lx-as-editor"
          onSubmit={(event) => {
            event.preventDefault()
            saveTag()
          }}
        >
          <label>
            {t('标签名称', 'Tag name')}
            <Input
              placeholder={t('输入或选择一个标签', 'Type or choose a tag')}
              maxLength={24}
              value={tagDraft ?? ''}
              onChange={(event) => setTagDraft(event.target.value)}
            />
          </label>
          <div className="lx-as-choices">
            {tags.map((tag) => (
              <Button
                variant={tagKey === tag ? 'soft' : 'outline'}
                key={tag}
                aria-pressed={tagKey === tag}
                onClick={() => setTagDraft(tagText(tag))}
              >
                {tagText(tag)}
              </Button>
            ))}
          </div>
          <Button
            type="submit"
            variant="soft"
            tone={hasTag ? 'danger' : 'default'}
            disabled={!tagKey || !checked.length}
          >
            {hasTag
              ? t('从 ' + checked.length + ' 项移除标签', 'Remove from ' + checked.length)
              : t('为 ' + checked.length + ' 项添加标签', 'Add to ' + checked.length)}
          </Button>
        </form>
      </Modal>
      <Modal
        title={current ? title(current) : ''}
        width="min(94vw, 1240px)"
        open={!!current}
        className="lx-as-preview"
        onCancel={() => show()}
        footer={null}
      >
        {current && (
          <>
            <div
              className="lx-as-viewport"
              key={current.id}
              data-zoom={zoom}
              tabIndex={zoom ? 0 : undefined}
            >
              <Picture item={current} />
            </div>
            <div className="lx-as-meta">
              <strong>{current.name}</strong>
              <span>
                {current.width} × {current.height} px · {fileSize(current.bytes)}
              </span>
              <span>{current.tags.map(tagText).join(' · ')}</span>
            </div>
            <div className="lx-as-controls">
              <Button
                variant="outline"
                icon={<Icon name={zoom ? 'shrink' : 'expand'} size={16} />}
                onClick={() => setZoom(!zoom)}
              >
                {zoom ? t('适应窗口', 'Fit to view') : '100%'}
              </Button>
              <Checkbox
                checked={selected.includes(current.id)}
                onChange={(event) => select(current.id, event.target.checked)}
              >
                {t('选择', 'Select')}
              </Checkbox>
              {current.file && (
                <Button variant="text" tone="danger" onClick={() => removeLocal(current)}>
                  {t('移出本页', 'Remove from page')}
                </Button>
              )}
              <div className="lx-as-pager">
                <IconButton
                  name="left"
                  label={t('上一张', 'Previous image')}
                  disabled={visible.length < 2}
                  onClick={() => show(visible[(position - 1 + visible.length) % visible.length].id)}
                />
                <span aria-live="polite">
                  {position + 1} / {visible.length}
                </span>
                <IconButton
                  name="right"
                  label={t('下一张', 'Next image')}
                  disabled={visible.length < 2}
                  onClick={() => show(visible[(position + 1) % visible.length].id)}
                />
              </div>
            </div>
          </>
        )}
      </Modal>
    </section>
  )
}
