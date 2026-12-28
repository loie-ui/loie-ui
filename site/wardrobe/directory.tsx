import { useEffect, useRef, useState } from 'react'
import { Button, CopyButton, Icon, Input, useTheme } from '@loie-ui/react'
import { bundled, hasCatalog, releases, type Release } from './releases'
import { roleForFile, useCast } from '../cast/roles'
import { Avatar } from '../cast/Picker'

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
  const cast = useCast()
  const [frame, setFrame] = useState<'half' | 'full'>('half')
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
  const visible =
    hasCatalog && !selected
      ? available.filter((item) => roleForFile(item.fingerprint)?.[frame] === item.fingerprint)
      : available
  const found = visible.filter((item) => {
    const role = roleForFile(item.fingerprint)
    const words = [
      ...item.name,
      ...item.summary,
      item.key,
      ...(role?.name ?? []),
      ...(role?.hint ?? []),
      role?.id === 'firefly-jk'
        ? '流莹 萨姆'
        : role?.id === 'ayaka-jk'
          ? '凌华'
          : role?.id === 'raiden'
            ? '雷神'
            : role?.id === 'deepseek'
              ? '大肥鱼 鲸鱼'
              : '',
    ]
    return words.join(' ').toLowerCase().includes(q)
  })
  const local = bundled || location.protocol === 'file:'
  return (
    <section className="wardrobe-directory" aria-label={t('精选目录', 'Curated catalog')}>
      <p>
        {hasCatalog
          ? t(
              '点「试用」切换官网角色。「预览」会读取选中的文件，确认后再安装。',
              'Try a character here, or preview its file before installing.',
            )
          : local
            ? t('离线副本。预览后可导出单个文件。', 'Offline copy. Preview a pack to export its file.')
            : t(
                '点预览才会从本站获取文件。链接只指向这一版外观。',
                'Preview to fetch a file from this site. Each link points to one edition.',
              )}
      </p>
      {hasCatalog && !selected && (
        <div className="cast-editions" role="group" aria-label={t('选择取景', 'Choose framing')}>
          {(['half', 'full'] as const).map((key) => (
            <button
              key={key}
              type="button"
              disabled={disabled}
              aria-pressed={frame === key}
              onClick={() => setFrame(key)}
            >
              {key === 'half' ? t('半身', 'Half portrait') : t('全身', 'Full portrait')}
            </button>
          ))}
          <span>
            {t('共', '')}
            {found.length}
            {t(' 套造型', ' looks')}
          </span>
        </div>
      )}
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
        const role = hasCatalog ? roleForFile(item.fingerprint) : undefined
        const hd = role && item.fingerprint === role.half && ['xiaobaici', 'deepseek'].includes(role.id)
        const address = local ? '' : location.origin + location.pathname + '#/themes/' + item.fingerprint
        return (
          <article className="wardrobe-entry" key={item.fingerprint} data-identity={role?.id}>
            <div className="wardrobe-list-title">
              {role && <Avatar role={role} />}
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
                {item.version} · {(item.bytes / 1048576).toFixed(1)} MiB ·{' '}
                {item.hasPet ? t('含桌宠', 'With pet') : t('仅配色', 'Colors')}
              </small>
              {role && item.fingerprint === role.half && (
                <Button
                  size="small"
                  disabled={disabled}
                  aria-label={t('在官网试用', 'Try ') + name}
                  onClick={() => cast.choose(role)}
                >
                  {t('试用', 'Try')}
                </Button>
              )}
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
            {role && (
              <div className="cast-files">
                <a
                  href={'./character-packs/' + item.fingerprint + '.aur'}
                  download={role.id + (role.half === item.fingerprint ? '-half' : '') + '.aur'}
                >
                  {t('下载 .aur', 'Download .aur')}
                </a>
                {hd && (
                  <a
                    href={
                      'https://github.com/loie-ui/loie-ui-packs/releases/download/v1.1.0/' +
                      role.id +
                      '-half-hd.zip'
                    }
                  >
                    {t('高清图集 ZIP', 'HD sheets ZIP')}
                  </a>
                )}
                <a
                  href={
                    'https://github.com/loie-ui/loie-ui-packs/blob/v1.1.0/CREDITS.md#' +
                    (role.id === 'xiaobaici'
                      ? 'xiaobaici'
                      : role.id === 'deepseek'
                        ? 'deepseek'
                        : 'fan-works')
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  {t('来源与条款', 'Credits')}
                </a>
              </div>
            )}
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
