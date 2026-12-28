// Compiled only by scripts/character-preview.mjs. The local reviewer supplies
// inert data and fixed slots, never a renderer or application event handlers.
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Button,
  DeskCompanion,
  defaultCompanionVariant,
  FluidCursor,
  ElementSeal,
  Icon,
  IconButton,
  Input,
  Segmented,
  Select,
  ThemeProvider,
  notifyCompanion,
  useMediaQuery,
  type CompanionAction,
  type CompanionAtlas,
  type CompanionDragEffect,
  type CompanionSkin,
  type CompanionTrack,
  type CompanionVariant,
  type ThemePack,
} from '@loie-ui/react'
import { IDLE_ACTIONS, REACTION_ACTIONS, REPERTOIRE_ACTIONS, SHOW_ACTIONS } from '@loie-ui/characters'
import { hasPerformance, playerGroups } from '../../examples/personal-workbench/action-labels'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'
import './style.css'

type Copy = [string, string]
type Replies = Record<'hello' | 'disabled' | 'invalid' | 'saved', Copy>
type Scene = 'day' | 'dusk'
interface LocalCard {
  rights: 'private-preview' | 'CC-BY-NC-SA-4.0'
  schemaVersion: 1 | 2
  name: Copy
  subtitle: Copy
  description: Copy
  traits: Copy[]
  scenes: Record<Scene, Copy>
  replies: Replies
  armorReplies: Replies
  media: string[]
  motion?: Partial<
    Record<CompanionVariant, Partial<Record<keyof CompanionTrack, Omit<CompanionAtlas, 'src'>>>>
  >
}
declare const __AURELIA_CREDIT__: string
declare const __AURELIA_CARD__: LocalCard
declare const __AURELIA_THEME__: ThemePack
const card = __AURELIA_CARD__
const theme = __AURELIA_THEME__
const credit = __AURELIA_CREDIT__
const shareAlike = card.rights === 'CC-BY-NC-SA-4.0'
const has = (slot: string) => card.media.includes(slot)
const params = new URLSearchParams(location.search)
const extraActions = [...REPERTOIRE_ACTIONS, ...IDLE_ACTIONS, ...REACTION_ACTIONS, ...SHOW_ACTIONS]

// Paths belong to this host. The validated local data can only describe a
// known action's timing and grid. Never accept a URL or executable animation.
function localMotion(variant: CompanionVariant) {
  const source = card.motion?.[variant]
  if (card.schemaVersion !== 2 || !source?.idle) return
  const result: CompanionTrack = {}
  for (const clip of [
    'idle',
    'hello',
    'guard',
    'equip',
    'peek',
    'lift',
    'tug',
    'sleep',
    'saved',
    'invalid',
    'disabled',
    ...extraActions,
  ] as const) {
    const grid = source[clip]
    if (grid) result[clip] = { ...grid, src: './pack/motion/' + variant + '-' + clip + '.png' }
  }
  return result
}
const motion = { chibi: localMotion('chibi'), classic: localMotion('classic') }
const portraits = {
  chibi: './pack/media/chibi.png',
  classic: './pack/media/classic.png',
  motion,
}

function Stationery() {
  return (
    <svg className="stationery" viewBox="0 0 98 46" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1.2">
        <circle cx="71" cy="23" r="21" />
        <circle cx="71" cy="23" r="17" strokeDasharray="1 3" />
        <path d="M1 16Q13 11 25 16T49 16T73 16M1 23Q13 18 25 23T49 23T73 23M1 30Q13 25 25 30T49 30T73 30" />
      </g>
    </svg>
  )
}

function Studio() {
  const [lang, setLang] = useState<0 | 1>(params.get('lang') === 'en' ? 1 : 0)
  const [scene, setScene] = useState<Scene>(params.get('scene') === 'dusk' ? 'dusk' : 'day')
  const [dark, setDark] = useState(params.get('mode') === 'dark')
  const [variant, setVariant] = useState<CompanionVariant>(() => {
    const requested = params.get('look')
    return requested === 'chibi' || requested === 'classic'
      ? requested
      : defaultCompanionVariant({ ...portraits, name: card.name[0] })
  })
  const [armor, setArmor] = useState(has('mecha') && params.get('armor') === 'on')
  const [host, setHost] = useState<HTMLFormElement | null>(null)
  const [floating, setFloating] = useState(params.get('float') === 'on')
  const [dragEffect, setDragEffect] = useState<CompanionDragEffect>('auto')
  const [enabled, setEnabled] = useState(true)
  const [moving, setMoving] = useState(params.get('motion') !== 'off')
  const serial = useRef(0)
  const [selection, chooseAction] = useState('')
  const [request, play] = useState<CompanionAction>()
  const [sleeping, setSleeping] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [draft, setDraft] = useState('')
  const [saved, setSaved] = useState('')
  const [invalid, setInvalid] = useState(false)
  const [typed, setTyped] = useState(false)
  const [original, setOriginal] = useState(false)
  const [size, setSize] = useState<'small' | 'medium' | 'large'>('medium')
  const t = (zh: string, en: string) => (lang ? en : zh)
  const read = (label: Copy) => label[lang]
  const lines = (replies: Replies) => ({
    hello: read(replies.hello),
    invalid: read(replies.invalid),
    disabled: read(replies.disabled),
    saved: read(replies.saved),
  })
  const skin: CompanionSkin = {
    ...portraits,
    name: read(card.name),
    mecha: has('mecha') ? './pack/media/mecha.png' : undefined,
    mechaChibi: has('mecha-chibi') ? './pack/media/mecha-chibi.png' : undefined,
    replies: lines(card.replies),
    armorReplies: lines(card.armorReplies),
  }
  const [shortName, nickname] = read(card.name).split(' · ')
  const signature = card.name[1].split(' · ')[0]
  // Bilingual names can already contain their Latin signature. Give a
  // translated nickname the headline when it would otherwise disappear.
  const who =
    !lang && shortName === signature && nickname && /\p{Script=Han}/u.test(nickname)
      ? nickname
      : shortName
  const showSignature = !lang && !who.toLowerCase().includes(signature.toLowerCase())
  const print = params.has('postcard')
  useEffect(() => {
    document.documentElement.lang = lang ? 'en-US' : 'zh-CN'
    document.title = card.name[lang] + '  ·  ' + card.subtitle[lang]
  }, [lang])
  useEffect(() => {
    if (!floating) return
    // Return to the inline lane on a transition to a compact viewport.
    // A user can explicitly undock again after resizing.
    const mq = matchMedia('(min-width: 1260px) and (min-height: 630px)')
    const sync = () => {
      if (!mq.matches) setFloating(false)
    }
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [floating])
  const advance = () => setScene(scene === 'day' ? 'dusk' : 'day')
  const enable = () => {
    setFloating(false)
    setSleeping(false)
    setCollapsed(false)
    play(undefined)
    setEnabled(!enabled)
  }
  const sceneName = read(card.scenes[scene])
  const canDisplay = has('chibi')
  const track = motion[variant]
  // Keep old portraits unchanged. Offer only existing host-named actions
  // on the current proportion, never arbitrary keys from a draft.
  const available =
    track && extraActions.some((key) => track[key])
      ? playerGroups.flatMap((g) =>
          g.items
            .filter(({ name }) => hasPerformance(track, name))
            .map(({ name, zh, en }) => ({ value: name, label: t(zh, en) })),
        )
      : []
  const chosen = available.find(({ value }) => value === selection) ?? available[0]
  const showChoice = enabled && moving && !reduced && !armor && !!chosen
  const canCarry = !!(moving && !reduced && !armor && motion[variant]?.lift && motion[variant]?.tug)
  const canPeek = !!(moving && !reduced && !armor && motion[variant]?.peek)
  const tip = !floating
    ? motion[variant] && reduced
      ? t('已跟随系统减少动效。', 'Reduced motion follows your device.')
      : canCarry
        ? t(
            '轻点打招呼，选「悬浮」后可以牵手或提袖。',
            'Tap to say hello. Choose Float to hold hands or lift a sleeve.',
          )
        : t('轻点立绘，和我打个招呼吧。', 'Tap the portrait to say hello.')
    : [
        canCarry && dragEffect === 'auto'
          ? t(
              '从左半边拖动牵手，从右半边拖动提袖。',
              'Drag the left half to hold hands, the right half to lift a sleeve.',
            )
          : t('拖动桌宠，或用方向键移动。', 'Drag or use the arrow keys to move.'),
        canPeek
          ? t(
              '拖到下角趴窗，直接拖出或轻点回来。',
              'Drop in a bottom corner to peek. Drag out or tap to return.',
            )
          : '',
      ]
        .join(' ')
        .trim()
  return (
    <ThemeProvider
      className="character-studio"
      pack={original ? undefined : theme}
      theme="amber"
      size={size}
      mode={dark ? 'dark' : 'light'}
      locale={lang ? 'en-US' : 'zh-CN'}
      data-scene={scene}
      data-print={print}
      data-motion-assets={Boolean(motion[variant])}
      data-pinned={floating && enabled}
    >
      {!print && <FluidCursor />}
      {!print && (
        <header className="studio-menu">
          <div className="studio-mark">
            <ElementSeal size={38} />
            <div>
              <b>{read(theme.labels as Copy)}</b>
              <small>LOIE UI / {t('私人角色册', 'PRIVATE COLLECTION')}</small>
            </div>
          </div>
          <div className="studio-tools">
            <Button
              size="small"
              aria-label={t('切换到英文', 'Switch to Chinese')}
              variant="ghost"
              icon={<Icon name="globe" size={16} />}
              onClick={() => setLang(lang ? 0 : 1)}
            >
              {t('EN', '中文')}
            </Button>
            <IconButton
              name={dark ? 'sun' : 'moon'}
              label={dark ? t('浅色模式', 'Light mode') : t('深色模式', 'Dark mode')}
              onClick={() => setDark(!dark)}
            />
          </div>
        </header>
      )}
      <article className="letterbook">
        <figure className="memory">
          {has('day') ? (
            <img
              className="memory-photo"
              key={scene}
              src={scene === 'day' ? './pack/media/day.png' : './pack/media/dusk.png'}
              alt={who + ' · ' + sceneName}
            />
          ) : (
            <ElementSeal size={132} />
          )}
          <div className="photo-border" aria-hidden="true" />
          <figcaption>
            <div className="memory-caption">
              <small>MEMORY &nbsp; / &nbsp; {scene === 'day' ? '01' : '02'}</small>
              <strong>{sceneName}</strong>
            </div>
            {!print && has('day') && (
              <div className="memory-actions">
                {(['day', 'dusk'] as const).map((s) => (
                  <button
                    type="button"
                    key={s}
                    onClick={() => setScene(s)}
                    aria-pressed={s === scene}
                    aria-label={read(card.scenes[s])}
                    title={read(card.scenes[s])}
                  >
                    <img src={s === 'day' ? './pack/media/day.png' : './pack/media/dusk.png'} alt="" />
                  </button>
                ))}
                <IconButton name="right" label={t('下一张', 'Next memory')} onClick={advance} />
              </div>
            )}
          </figcaption>
        </figure>
        <section className="letter">
          <div className="letter-header">
            <div>
              <div className="postmark">
                <Icon name="mail" size={16} />
                {t('一封给你的信', 'A LETTER FOR YOU')}
              </div>
              <h1>
                <span>{who}</span>
                {showSignature && <i>{signature}</i>}
              </h1>
            </div>
            <div className="stamp-wrap">
              <Stationery />
              <div className="stamp">
                <ElementSeal size={41} />
              </div>
            </div>
          </div>
          <div className="letter-rule" aria-hidden="true">
            <span />
            <Icon name="spark" size={16} />
            <span />
          </div>
          <section className="love-note">
            <h2>{read(card.subtitle)}</h2>
            <p>{read(card.description)}</p>
          </section>
          <div className="qualities">
            {card.traits.map((v, i) => (
              <span key={i}>{read(v)}</span>
            ))}
          </div>
          {print ? (
            <div className="byline">
              <ElementSeal size={37} />
              {read(theme.labels as Copy)}
              <i>{'     ' + who}</i>
              {credit && <bdi>{credit}</bdi>}
              {shareAlike && <span>CC BY-NC-SA 4.0</span>}
            </div>
          ) : (
            <>
              {canDisplay && (
                <section className="portrait-lab" data-open={enabled} data-dock={floating}>
                  <div className="portrait-options">
                    <h3>{t('陪伴模式', 'Companion')}</h3>
                    {enabled && (
                      <>
                        <Segmented
                          aria-label={t('桌宠比例', 'Proportions')}
                          value={variant}
                          onChange={(value) => setVariant(value as CompanionVariant)}
                          options={[
                            { value: 'chibi', label: t('Q 版', 'Chibi') },
                            { value: 'classic', label: t('正常比例', 'Classic') },
                          ]}
                        />
                        {floating && canCarry && (
                          <div className="portrait-hold">
                            <span>{t('拖拽姿态', 'Drag pose')}</span>
                            <Segmented
                              aria-label={t('拖拽姿态', 'Drag pose')}
                              value={dragEffect}
                              onChange={(v) => setDragEffect(v as CompanionDragEffect)}
                              options={[
                                { label: t('自动', 'Auto'), value: 'auto' },
                                { label: t('牵手', 'Hand'), value: 'lift' },
                                { label: t('提袖', 'Sleeve'), value: 'tug' },
                              ]}
                            />
                          </div>
                        )}
                        <p>{tip}</p>
                        {showChoice && (
                          <div className="portrait-play">
                            <Select
                              size="small"
                              aria-label={t('预览动作', 'Preview action')}
                              options={available}
                              value={chosen.value}
                              onChange={chooseAction}
                            />
                            <Button
                              size="small"
                              disabled={sleeping || collapsed}
                              onClick={() => play({ name: chosen.value, requestId: ++serial.current })}
                            >
                              {t('点播', 'Play once')}
                            </Button>
                          </div>
                        )}
                      </>
                    )}
                    <div className="pet-actions">
                      {enabled && motion[variant] && !reduced && (
                        <Button
                          variant="text"
                          size="small"
                          aria-label={
                            moving ? t('暂停动作', 'Pause motion') : t('播放动作', 'Play motion')
                          }
                          icon={<Icon name={moving ? 'pause' : 'play'} size={15} />}
                          onClick={() => setMoving(!moving)}
                        >
                          {moving ? t('暂停', 'Pause') : t('播放', 'Play')}
                        </Button>
                      )}
                      {enabled && (
                        <Button
                          variant="text"
                          size="small"
                          className="pin"
                          aria-label={floating ? t('放回卡片', 'Dock') : t('悬浮桌宠', 'Float')}
                          icon={<Icon name={floating ? 'shrink' : 'pin'} size={15} />}
                          onClick={() => setFloating(!floating)}
                        >
                          {floating ? t('放回', 'Dock') : t('悬浮', 'Float')}
                        </Button>
                      )}
                      <Button
                        variant="text"
                        size="small"
                        icon={<Icon name={enabled ? 'eye-off' : 'eye'} size={15} />}
                        aria-label={enabled ? t('关闭桌宠', 'Hide') : t('开启桌宠', 'Show')}
                        aria-pressed={enabled}
                        onClick={enable}
                      >
                        {enabled ? t('关闭', 'Hide') : t('开启桌宠', 'Show')}
                      </Button>
                    </div>
                  </div>
                  {enabled && (
                    <DeskCompanion
                      skin={skin}
                      dragEffect={canCarry ? dragEffect : 'auto'}
                      motion={moving}
                      idleRotation={moving}
                      action={showChoice ? request : undefined}
                      onActionEnd={({ requestId }) =>
                        play((current) => (current?.requestId === requestId ? undefined : current))
                      }
                      onSleepChange={setSleeping}
                      onCollapsedChange={setCollapsed}
                      mode={floating ? 'floating' : 'inline'}
                      variant={variant}
                      scope={host}
                      mecha={armor}
                      onMechaChange={setArmor}
                    />
                  )}
                </section>
              )}
              <form
                className="reply"
                ref={setHost}
                onSubmit={(event) => {
                  event.preventDefault()
                  const value = draft.trim()
                  if (!value) {
                    setInvalid(true)
                    notifyCompanion(event.currentTarget, 'invalid')
                    return
                  }
                  setSaved(value)
                  setInvalid(false)
                  setTyped(false)
                  notifyCompanion(event.currentTarget, 'saved')
                }}
              >
                <label htmlFor="postcard-answer">
                  {t('写给', 'Note for ')}
                  {who}
                </label>
                <div className="reply-row">
                  <Input
                    id="postcard-answer"
                    value={draft}
                    maxLength={64}
                    aria-describedby="result"
                    autoComplete="off"
                    placeholder={t('下次，我们一起去……', 'Next time, let’s…')}
                    required
                    invalid={invalid}
                    onChange={(e) => {
                      setDraft(e.target.value)
                      setInvalid(false)
                      setTyped(true)
                    }}
                    onInvalid={(e) => {
                      e.preventDefault()
                      setInvalid(true)
                      e.currentTarget.focus()
                    }}
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    icon={<Icon name="bookmark" size={17} />}
                    disabled={!!saved && !typed}
                  >
                    {t('留在卡片', 'Keep note')}
                  </Button>
                </div>
                <p id="result" role="status" data-invalid={invalid}>
                  {invalid
                    ? t('先写下一句话吧。', 'Write a message first.')
                    : saved
                      ? t('已留在本页 · ', 'On this page · ') + saved
                      : t('仅本页保留，刷新后清空。', 'This page only. Refreshing clears the note.')}
                </p>
              </form>
            </>
          )}
        </section>
      </article>
      {!print && (
        <footer className="studio-meta">
          <Button
            size="small"
            variant="text"
            icon={<Icon name="palette" size={15} />}
            aria-pressed={original}
            onClick={() => setOriginal(!original)}
          >
            {original ? t('恢复角色配色', 'Restore colors') : t('试用琥珀配色', 'Try Amber colors')}
          </Button>
          <Segmented
            aria-label={t('控件尺寸', 'Control size')}
            value={size}
            onChange={(v) => setSize(v as typeof size)}
            options={[
              { value: 'small', label: t('小', 'S') },
              { value: 'medium', label: t('中', 'M') },
              { value: 'large', label: t('大', 'L') },
            ]}
          />
          <span className="studio-credit">
            {credit && <bdi>{credit} · </bdi>}
            {shareAlike ? (
              <a
                href="https://creativecommons.org/licenses/by-nc-sa/4.0/"
                rel="noopener noreferrer"
                target="_blank"
              >
                CC BY-NC-SA 4.0
              </a>
            ) : (
              t('仅限本地预览', 'Private preview only')
            )}
          </span>
        </footer>
      )}
    </ThemeProvider>
  )
}
createRoot(document.getElementById('root')!).render(<Studio />)
