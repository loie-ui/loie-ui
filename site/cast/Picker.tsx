import { useState, type CSSProperties } from 'react'
import { Icon, Input, Modal, useTheme } from '@loie-ui/react'
import { featured, labelOf, primary, roles, shortName, sourceOf, useCast, type Role } from './roles'
import './style.css'

const groups = [
  ['all', '全部', 'All'],
  ['motion', '有动作', 'Animated'],
  ['element', '原神', 'Genshin'],
  ['rail', '星穹铁道', 'Star Rail'],
  ['ai', 'AI 拟人', 'AI'],
  ['other', '动画', 'Anime'],
] as const
const aliases: Record<string, string> = {
  'firefly-jk': '流莹 firefly liuying sam 萨姆',
  'ayaka-jk': '神里凌华 凌华 ayaka 绫华 linghua',
  ganyu: '甘雨 ganyu',
  klee: 'keli',
  raiden: '雷神 影 leishen',
  venti: '巴巴托斯 barbatos 风神 wendi',
  zhongli: '帝君 岩神',
  deepseek: '大肥鱼 深度求索 鲸鱼',
  'baiyuekui-tee': '白月魁 健身服 运动服 短裤',
  baiyuekui: '白月魁 健身服 运动服 短裤',
  asuka: 'EVA 明日香',
  menma: '面码 未闻花名',
  nahida: '纳西妲 草神',
  furina: '芙宁娜 水神',
  qwen: '通义 千问',
  gpt: 'chatgpt 龙娘',
  glm: '智谱',
}
export function Avatar({ role, priority = false }: { role: Role; priority?: boolean }) {
  return (
    <span
      className="cast-avatar"
      style={{ '--cast-tint': role.manifest.appearance.light.soft } as CSSProperties}
    >
      <img
        src={sourceOf(role, 'avatar')}
        alt=""
        width="146"
        height="146"
        draggable={false}
        loading={priority ? 'eager' : 'lazy'}
      />
    </span>
  )
}

export function CastStrip() {
  const { selected, choose, browse, off, fixed } = useCast()
  const { locale, t } = useTheme()
  const en = locale === 'en-US'
  const extra = selected && !selected.star ? selected : undefined
  return (
    <div
      className="cast-strip"
      data-corner-clear=""
      role="group"
      aria-label={t('切换角色', 'Switch character')}
    >
      {featured.map((role) => (
        <button
          type="button"
          key={role.id}
          data-cast={role.id}
          aria-pressed={selected === role}
          title={labelOf(role, en)}
          aria-label={labelOf(role, en)}
          onClick={() => choose(role)}
        >
          <Avatar role={role} priority />
          <span>{shortName(role, en)}</span>
        </button>
      ))}
      <button
        type="button"
        className="cast-all"
        onClick={browse}
        aria-haspopup="dialog"
        aria-label={t('查看全部 24 位角色', 'Browse all 24 characters')}
      >
        {extra ? (
          <span className="cast-more-face">
            <Avatar role={extra} priority />
            <i>
              <Icon name="grid" size={12} />
            </i>
          </span>
        ) : (
          <span className="cast-grid-icon">
            <Icon name="grid" size={21} />
          </span>
        )}
        <span>{t('全部', 'All 24')}</span>
      </button>
      {selected && (
        <span className="cast-phone-name" aria-live="polite">
          {labelOf(selected, en)}
        </span>
      )}
      {(off || fixed) && (
        <small className="cast-fixed">
          {off
            ? t('桌宠已关闭，可在角色包里开启。', 'Companion off. Enable in Packs.')
            : t('桌宠已固定，可在角色包里恢复跟随。', 'Companion pinned. Change in Packs.')}
        </small>
      )}
    </div>
  )
}

function matches(r: Role, group: string, term: string) {
  if (group !== 'all' && (group === 'motion' ? !r.animated : r.group !== group)) return false
  const pool = [
    r.id,
    ...r.name,
    ...r.manifest.name,
    aliases[r.id] ?? '',
    r.group === 'element'
      ? '原神 genshin'
      : r.group === 'rail'
        ? '星穹铁道 star rail'
        : r.group === 'ai'
          ? 'AI 拟人'
          : '',
  ]
    .join(' ')
    .toLowerCase()
  return term
    .trim()
    .toLowerCase()
    .split(/\s+/u)
    .every((word) => pool.includes(word))
}

// A grid of full PNGs can queue dozens of requests before an idle sheet.
// Keep the thumbnail index stable through searches, filters and translations.
const positions = new Map(roles.slice(1).map((role, index) => [role.id, index]))
function PreviewFace({ role, style }: { role: Role; style: 'classic' | 'chibi' }) {
  const cell = positions.get(role.id)
  const first = cell === undefined
  const src = './cast/' + (first ? 'xiaobaici-sheet-' : 'visitor-sheet-') + style + '.webp'
  const position = first
    ? undefined
    : {
        width: '600%',
        height: '400%',
        left: -100 * (cell % 6) + '%',
        top: -100 * Math.floor(cell / 6) + '%',
      }
  return (
    <span className="cast-face" aria-hidden="true">
      <span className="cast-cell">
        <img
          src={src}
          alt=""
          width={first ? 320 : 1920}
          height={first ? 320 : 1280}
          style={position}
          fetchPriority="low"
          decoding="async"
          draggable={false}
        />
      </span>
    </span>
  )
}

export function CastPicker({ close, install }: { close: () => void; install: () => void }) {
  const { selected, choose, changeStyle, style: currentStyle, fixed, off } = useCast()
  const [style, pickStyle] = useState(currentStyle)
  const { locale, t } = useTheme()
  const en = locale === 'en-US'
  const [term, setTerm] = useState('')
  const [filter, setFilter] = useState('all')
  const shown = roles.filter((r) => matches(r, filter, term))
  return (
    <Modal
      open
      width={850}
      title={t('选择角色', 'Choose a character')}
      onOpenChange={(v) => {
        if (!v) close()
      }}
      className="cast-picker"
      footer={
        <div className="cast-bottom">
          <span>{t('点头像，在官网试用。', 'Choose a portrait to try it here.')}</span>
          <button className="cast-manage" type="button" onClick={install}>
            {t('管理与下载角色包', 'Manage and download packs')} <Icon name="arrow" size={15} />
          </button>
        </div>
      }
    >
      <div className="cast-search">
        <Input
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          type="search"
          maxLength={60}
          aria-label={t('搜索角色', 'Find a character')}
          placeholder={t('搜索名字、作品或别名', 'Name, series or nickname')}
        />
        <div role="group" aria-label={t('桌宠比例', 'Companion style')} className="cast-style">
          {(['classic', 'chibi'] as const).map((id) => (
            <button type="button" key={id} aria-pressed={style === id} onClick={() => pickStyle(id)}>
              {id === 'classic' ? t('标准版', 'Classic') : t('Q 版', 'Chibi')}
            </button>
          ))}
        </div>
      </div>
      <div role="group" className="cast-groups" aria-label={t('筛选角色', 'Filter characters')}>
        {groups.map(([id, cn, us]) => (
          <button type="button" key={id} aria-pressed={id === filter} onClick={() => setFilter(id)}>
            {t(cn, us)}
          </button>
        ))}
      </div>
      {(off || fixed) && (
        <p>
          {t(
            '当前桌宠已关闭或固定，换角色时会保留这项偏好。',
            'Your companion is off or pinned. That choice will be kept.',
          )}
        </p>
      )}
      {shown.length ? (
        <div className="cast-list">
          {shown.map((role) => {
            const label = labelOf(role, en)
            const status = role.animated ? t('有动作', 'Animated') : t('静态', 'Still')
            return (
              <button
                type="button"
                className="cast-pick"
                key={role.id}
                title={label + ' · ' + status}
                data-id={role.id}
                aria-label={label + ' · ' + status}
                aria-pressed={role === selected}
                onClick={() => {
                  changeStyle(style)
                  choose(role)
                  close()
                }}
                style={{ '--cast-tone': role.manifest.appearance.light.soft } as CSSProperties}
              >
                <PreviewFace role={role} style={style} />
                <span className="cast-name">{label}</span>
                <span className="cast-hint" title={role.hint[Number(en)]}>
                  {role.hint[Number(en)]}
                </span>
                <small>
                  <Icon name={role.animated ? 'play' : 'image'} size={12} />
                  {status}
                </small>
                {selected === role && (
                  <i aria-hidden="true">
                    <Icon name="check" size={14} />
                  </i>
                )}
              </button>
            )
          })}
        </div>
      ) : (
        <p className="cast-empty" role="status">
          {t('没有匹配的角色，试试其他名字。', 'No matching character. Try another name.')}
        </p>
      )}
      <p className="cast-rights">
        {t(
          '小白瓷适用专项许可。其他角色是非官方同人，仅限非商业使用。',
          'Xiaobaici has separate terms. Other characters are unofficial, noncommercial fan works.',
        )}{' '}
        <a
          href="https://github.com/loie-ui/loie-ui-packs/blob/v1.1.0/CREDITS.md"
          target="_blank"
          rel="noopener noreferrer"
        >
          {t('署名与来源', 'Credits')}
        </a>
      </p>
    </Modal>
  )
}

// A fixed square cut from the existing full-resolution portrait keeps the
// head and accessories in frame without stretching or copying its pixels.
export function CastPortrait({ role }: { role: Role }) {
  const { locale } = useTheme()
  const [fallback, setFallback] = useState(false)
  const [width, height, left, top] = role.fit
  if (role === primary) return null
  return (
    <div className="cast-hero-frame">
      <img
        className="welcome-portrait cast-portrait"
        alt={labelOf(role, locale === 'en-US')}
        draggable={false}
        fetchPriority="high"
        src={fallback ? './cast/' + role.id + '-classic.png' : sourceOf(role, 'hero')}
        onError={() => setFallback(true)}
        style={
          fallback
            ? undefined
            : { width: width + '%', height: height + '%', left: left + '%', top: top + '%' }
        }
      />
    </div>
  )
}
