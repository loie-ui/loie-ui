import { useEffect, useRef, useState } from 'react'
import { Button, CopyButton, Icon, Input, useTheme } from '@loie-ui/react'
import { bundled, releases, type Release } from './releases'

export { reviewEntry } from './releases'

export function Directory({
  disabled,
  shared,
  onReview,
}: {
  disabled: boolean
  shared?: string
  onReview: (item: Release, trigger: HTMLButtonElement) => void
}) {
  const { t, locale } = useTheme()
  const en = locale === 'en-US'
  const [term, setTerm] = useState('')
  const [onlyShare, setOnly] = useState(Boolean(shared))
  const search = useRef<HTMLInputElement>(null)
  const focusSearch = useRef(false)
  useEffect(() => {
    if (focusSearch.current && !onlyShare) {
      focusSearch.current = false
      search.current?.focus()
    }
  }, [onlyShare])
  const [sharing, share] = useState<string>()
  const selected = onlyShare && shared
  const available = selected ? releases.filter((r) => r.fingerprint === selected) : releases
  const q = term.trim().toLowerCase()
  const found = available.filter((item) =>
    [...item.name, ...item.summary, item.key].join(' ').toLowerCase().includes(q),
  )
  const local = bundled || location.protocol === 'file:'
  return (
    <section className="wardrobe-directory" aria-label={t('精选目录', 'Curated catalog')}>
      <p>
        {local
          ? t('离线副本。预览后可导出单个文件。', 'Offline copy. Preview a pack to export its file.')
          : t(
              '点预览才会从本站获取文件。链接只指向这一版外观。',
              'Preview to fetch a file from this site. Each link points to one edition.',
            )}
      </p>
      {selected ? (
        <div className="wardrobe-list-title">
          <strong role="status">
            {available.length
              ? t('来自分享链接', 'Shared edition')
              : t('这个版本已下架或链接无效', 'This edition is unavailable or the link is invalid')}
          </strong>
          <Button
            type="button"
            variant="text"
            size="small"
            disabled={disabled}
            onClick={() => {
              focusSearch.current = true
              setOnly(false)
            }}
          >
            {t('查看全部', 'See all')}
          </Button>
        </div>
      ) : (
        <Input
          ref={search}
          readOnly={disabled}
          aria-label={t('搜索精选角色包', 'Search curated packs')}
          maxLength={80}
          placeholder={t('搜索名称或风格', 'Name or style')}
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
      )}
      {found.map((item) => {
        const name = item.name[Number(en)]
        const address = local ? '' : location.origin + location.pathname + '#/themes/' + item.fingerprint
        return (
          <article className="wardrobe-entry" key={item.fingerprint}>
            <div className="wardrobe-list-title">
              <strong>{name}</strong>
              <span className="wardrobe-swatches" aria-hidden="true">
                {item.swatches.map((s) => (
                  <i key={s} style={{ backgroundColor: s }} />
                ))}
              </span>
            </div>
            <p>{item.summary[Number(en)]}</p>
            <div className="wardrobe-entry-actions">
              <small>
                {item.version} · {Math.ceil(item.bytes / 1024)} KiB ·{' '}
                {item.hasPet ? t('含桌宠', 'With pet') : t('仅配色', 'Colors')}
              </small>
              <Button
                disabled={disabled}
                size="small"
                aria-label={t('预览', 'Preview ') + name}
                onClick={(e) => onReview(item, e.currentTarget)}
              >
                {t('预览', 'Preview')}
              </Button>
              {address && (
                <Button
                  variant="text"
                  size="small"
                  aria-label={t('分享', 'Share ') + name}
                  aria-expanded={sharing === address}
                  icon={<Icon name="link" size={15} />}
                  onClick={() => share(sharing === address ? undefined : address)}
                >
                  {t('分享', 'Share')}
                </Button>
              )}
            </div>
            {address && sharing === address && (
              <div className="wardrobe-link">
                <Input
                  size="small"
                  readOnly
                  value={address}
                  onFocus={(e) => e.target.select()}
                  aria-label={t('分享链接', 'Share link')}
                />
                <CopyButton text={address} />
              </div>
            )}
          </article>
        )
      })}
      {!found.length && !selected && (
        <p role="status">
          {t('没找到匹配项，换个关键词试试。', 'No matching packs. Try another search.')}
        </p>
      )}
    </section>
  )
}
