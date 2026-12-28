import { memo, useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Icon } from '../icon'
import { useTheme } from '../provider'
import { cx, useValue } from '../utils'
import { CompanionArt } from './CompanionArt'
import { defaultCompanionVariant } from './variant'
import { feedbackEvents, type Reaction } from './events'
import { useCompanionSignals, useSensitiveFocus } from './scope'
import { AtlasLayer, validTrack, sheetKey, withPixelBackup, type CompanionTrack } from './atlas'
import type { IdleRotation } from './rotation'
import { extendedMotionNames, portraitPath, sameProjectBase } from './media'
import {
  hasSlot,
  usePerformance,
  type CompanionAction,
  type CompanionActionResult,
  type CompanionActionSet,
} from './performance'
import { useCompanionDrag, type CompanionDragEffect } from './drag'
import {
  isPixelSkin,
  indexedTrack,
  selectPixels,
  MissingPortrait,
  PixelPortrait,
  type CompanionPixelPortrait,
  type CompanionPixelSkin,
} from './pixels'

export { notifyCompanion, type CompanionEvent } from './events'
export { defaultCompanionVariant }
export type { CompanionAtlas, CompanionTrack } from './atlas'
export type { CompanionIndexedClip, CompanionPixelPortrait, CompanionPixelSkin } from './pixels'
export type { MotionName } from './media'
export type { CompanionAction, CompanionActionResult, CompanionActionSet } from './performance'
export type { CompanionDragEffect, CompanionGrip } from './drag'
export type CompanionVariant = 'chibi' | 'classic'

/** Trusted host data. Use localized plain text and local, single-frame PNG assets. */
export interface CompanionSkin {
  name: string
  chibi: string
  classic: string
  /** Armor portrait for the classic variant. */
  mecha?: string
  /** Armor portrait for the chibi variant. */
  mechaChibi?: string
  replies?: Partial<Record<Reaction, string>>
  armorReplies?: Partial<Record<Reaction, string>>
  /** Optional local PNG sprite sheets, independently selected per proportion. */
  motion?: Partial<Record<CompanionVariant, CompanionTrack>>
  /** Same revision's validated image planes, used if a local PNG is missing.
   * With a fallback, motion always requires explicit consent. */
  pixelFallback?: CompanionPixelSkin
}

export interface DeskCompanionProps {
  /** Prefer classic unless only the chibi style is usable or animated. Explicit choices always win. */
  variant?: CompanionVariant
  /** Inline by default, so it never covers page controls. Floating is opt-in. */
  mode?: 'floating' | 'inline'
  /** Auto picks hand on the left and sleeve on the right. Only uses
   * supplied poses. None keeps plain repositioning and corner placement. */
  dragEffect?: CompanionDragEffect
  /** Trusted local PNG skin or a host-validated RGBA view. */
  skin?: CompanionSkin | CompanionPixelSkin
  /** Pixel skins require explicit true. Local PNG and built-in art default to motion. Reduced motion always wins. */
  motion?: boolean
  /** Local action sheets for Spark. Ignored completely when skin is supplied. */
  actionSet?: CompanionActionSet
  /** Play once. A skin with extended actions can only play its own validated clips. */
  action?: CompanionAction
  onActionEnd?: (result: CompanionActionResult) => void
  /** Freeze the current performance frame without losing its playhead. */
  playbackPaused?: boolean
  /** Opt into varied idle clips. Delays in ms, defaulting to 15000–35000. */
  idleRotation?: IdleRotation
  /** The only element whose validation, disabled controls and messages are observed. */
  scope?: HTMLElement | null
  /** Only available on skins that supply a separate armor portrait for this variant. */
  mecha?: boolean
  defaultMecha?: boolean
  onMechaChange?: (mecha: boolean) => void
  /** Set false to keep the companion expanded and omit minimize controls. */
  collapsible?: boolean
  defaultCollapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
  onSleepChange?: (sleeping: boolean) => void
  className?: string
}

const Illustration = memo(CompanionArt)
const reactionPose: Partial<Record<Reaction | 'typing', 'wave' | 'surprise' | 'typing' | 'celebrate'>> = {
  typing: 'typing',
  hello: 'wave',
  saved: 'celebrate',
  invalid: 'surprise',
  disabled: 'surprise',
} as const

function text(value?: string) {
  return typeof value === 'string' ? value.trim() : ''
}

function StaticPortrait({
  src,
  backup,
  visible,
}: {
  src?: string
  backup?: CompanionPixelPortrait
  visible: boolean
}) {
  const [available, setAvailable] = useState<boolean | null>(null)
  useEffect(() => {
    if (!src) return
    // Defer src until after hydration. A foreign <base> must not redirect a
    // relative asset or make the server renderer emit a speculative preload.
    setAvailable(sameProjectBase(document))
  }, [src])
  if (!src || available === false)
    return backup ? <PixelPortrait source={backup} visible={visible} /> : <MissingPortrait />
  if (available === null) return null
  return (
    <img
      className="au-companion-portrait"
      src={src}
      alt=""
      draggable={false}
      referrerPolicy="no-referrer"
      onError={() => setAvailable(false)}
    />
  )
}

function useActivity(root: RefObject<HTMLElement | null>) {
  const [visibility, setVisible] = useState<boolean>()
  const [reduced, setReduced] = useState<boolean>()
  useEffect(() => {
    const element = root.current!
    const doc = element.ownerDocument
    const win = doc.defaultView ?? window
    const motion = win.matchMedia?.('(prefers-reduced-motion: reduce)')
    const syncMotion = () => setReduced(motion?.matches ?? false)
    const canObserve = typeof win.IntersectionObserver !== 'undefined'
    let inView: boolean | undefined = canObserve ? undefined : true
    function syncVisibility() {
      setVisible(!doc.hidden && inView)
    }
    const observer = canObserve
      ? new win.IntersectionObserver((entries) => {
          inView = entries.at(-1)?.isIntersecting ?? false
          syncVisibility()
        })
      : null
    observer?.observe(element)
    doc.addEventListener('visibilitychange', syncVisibility)
    motion?.addEventListener('change', syncMotion)
    syncVisibility()
    syncMotion()
    return () => {
      observer?.disconnect()
      doc.removeEventListener('visibilitychange', syncVisibility)
      motion?.removeEventListener('change', syncMotion)
    }
  }, [root])
  return {
    visible: visibility ?? false,
    observed: visibility !== undefined,
    reduced: reduced ?? true,
    ready: reduced !== undefined,
  }
}

// Optional controls can disappear on a skin or motion preference change.
// Transfer focus only when removing the actual focused control.
function useOptionalControl(target: RefObject<HTMLButtonElement | null>) {
  const attached = useRef<HTMLButtonElement | null>(null)
  return useCallback(
    (node: HTMLButtonElement | null) => {
      const last = attached.current
      if (!node && last && last.ownerDocument.activeElement === last)
        target.current?.focus({ preventScroll: true })
      attached.current = node
    },
    [target],
  )
}

export function DeskCompanion({
  variant: preferredVariant,
  mode = 'inline',
  dragEffect = 'auto',
  skin,
  motion: preference,
  actionSet,
  action: requested,
  onActionEnd,
  playbackPaused = false,
  idleRotation,
  scope,
  mecha: controlled,
  defaultMecha = false,
  onMechaChange,
  collapsible = true,
  defaultCollapsed = false,
  onCollapsedChange,
  onSleepChange,
  className,
}: DeskCompanionProps) {
  const { t } = useTheme()
  const variant = useMemo(
    () => preferredVariant ?? defaultCompanionVariant(skin, actionSet),
    [preferredVariant, skin, actionSet],
  )
  const [equipped, setMecha] = useValue(controlled, defaultMecha, onMechaChange)
  const [minimized, setMinimized] = useState(defaultCollapsed && collapsible)
  const collapsed = collapsible && minimized
  const [peekKey, setPeekKey] = useState<string | null>(null)
  const quitPeek = useCallback(() => setPeekKey(null), [])
  const badge = useRef<HTMLButtonElement>(null)
  const transferFocus = useRef(false)
  const [sleep, setSleep] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const figure = useRef<HTMLButtonElement>(null)
  const bindEquipment = useOptionalControl(figure)
  const bindPeek = useOptionalControl(figure)
  const floating = mode === 'floating'
  const { visible, observed, reduced, ready } = useActivity(root)
  const active = visible && !collapsed && !sleep
  const custom = skin !== undefined
  const pixel = isPixelSkin(skin)
  const local = pixel ? undefined : skin
  const fallback: unknown = local && Object.getOwnPropertyDescriptor(local, 'pixelFallback')?.value
  const backup = isPixelSkin(fallback) ? fallback : undefined
  const motion = pixel || backup ? preference === true : (preference ?? true)
  const paused = !active || reduced || !motion
  const planes = pixel ? selectPixels(skin, variant === 'chibi') : undefined
  const reserve = backup && selectPixels(backup, variant === 'chibi')
  const name = custom
    ? planes?.name || text(local?.name) || t('桌宠', 'Desk companion')
    : t('星点', 'Spark')
  const portrait = portraitPath(variant === 'chibi' ? local?.chibi : local?.classic)
  const armor = portraitPath(variant === 'chibi' ? local?.mechaChibi : local?.mecha)
  const canEquip = planes
    ? !!planes.armor
    : !!(portrait && ((armor && portrait !== armor) || reserve?.armor))
  const mecha = canEquip && equipped
  const plane = mecha ? planes?.armor : planes?.base
  const image = mecha ? armor : portrait
  const allowTrack = visible && !collapsed && motion && !reduced
  const sheets = (image || reserve?.base) && allowTrack ? validTrack(local?.motion?.[variant]) : undefined
  const track =
    pixel && plane && allowTrack
      ? indexedTrack(skin, variant)
      : withPixelBackup(
          sheets,
          backup && reserve?.base && allowTrack ? indexedTrack(backup, variant) : undefined,
        )
  const skinTrack = track && extendedMotionNames.some((name) => track[name]) ? track : undefined
  const host = !custom ? actionSet : undefined
  const performance = allowTrack && !!(host || skinTrack)
  const reply = (event: Reaction) =>
    (mecha && text(local?.armorReplies?.[event])) || text(local?.replies?.[event])
  // A host may recreate the same skin on every keystroke. Reset only when
  // its effective identity changes, without remounting the controls or form.
  const id = planes
    ? 'pixels:' + variant + ':' + Number(mecha) + ':' + planes.identity
    : custom
      ? JSON.stringify([
          name,
          variant,
          image,
          mecha,
          reserve?.identity,
          reply('hello'),
          reply('invalid'),
          reply('disabled'),
          reply('saved'),
          ...feedbackEvents.map(reply),
        ])
      : 'loie:' + variant
  const atlasKey = planes
    ? 'indexed:' + variant + ':' + planes.identity
    : sheets || reserve
      ? [variant, portrait, armor, reserve?.identity, sheets && sheetKey(sheets)].join('|')
      : ''
  const canPeek = !!(floating && active && !mecha && (custom ? track?.peek : !paused))
  const peekIdentity = canPeek ? id + atlasKey : null
  const atCorner = canPeek && peekKey === peekIdentity
  const finishDrop = useCallback(
    (corner: boolean) => setPeekKey(corner ? peekIdentity : null),
    [peekIdentity],
  )
  const canCarry = floating && !paused && !mecha && dragEffect !== 'none'
  const lift = canCarry && (!custom || !!track?.lift)
  const tug = canCarry && (!custom || !!track?.tug)
  const canDrag = floating && !collapsed && visible
  const { dragging, grip, moved } = useCompanionDrag(root, figure, {
    enabled: canDrag,
    effect: dragEffect,
    variant,
    lift,
    tug,
    identity: id + atlasKey,
    onDrop: canPeek ? finishDrop : undefined,
  })
  // Keep the original dock until the user commits a drop. A cancelled
  // pull returns to the same corner without a new press or a greeting.
  const peeking = atCorner && !dragging
  const available = active && !peeking && !dragging
  const typing =
    !paused &&
    !mecha &&
    (custom ? !!skinTrack?.typing : host ? hasSlot(host, variant, 'typing') : variant === 'chibi')
  const password =
    !mecha && motion && !reduced && (custom ? !!skinTrack?.password : hasSlot(host, variant, 'password'))
  const focus = useSensitiveFocus(scope, available && (typing || password))
  const sensitive = available && password && focus ? focus.token : undefined
  const feedback = available && !sensitive
  const supported =
    scope && feedback
      ? '|' +
        feedbackEvents
          .filter(
            (event) =>
              reply(event) ||
              (!paused && !mecha && (custom ? !!skinTrack?.[event] : hasSlot(host, variant, event))),
          )
          .join('|') +
        '|'
      : ''
  const { notice, queue } = useCompanionSignals(
    scope,
    observed,
    feedback,
    id,
    typing && !focus,
    supported,
    !requested && !collapsed && !sleep && !mecha,
  )
  const reaction = feedback && notice?.id === id ? notice.reaction : null
  const performanceCanvas = usePerformance({
    scope,
    variant,
    action: requested,
    actionSet: host,
    onActionEnd,
    skinTrack,
    atlasKey,
    owner: pixel ? atlasKey : id,
    ready,
    visible,
    eligible:
      !collapsed &&
      !reduced &&
      motion &&
      (!!host || (custom && (pixel ? !!planes?.base : !!portrait) && (!visible || !!skinTrack))),
    peek: peeking,
    grip,
    dragging,
    sleep,
    mecha,
    notice: reaction ? notice : null,
    paused: playbackPaused,
    idleRotation,
    sensitive,
    waiting: () => queue.current?.hasPending() ?? false,
    onManualStart: () => queue.current?.beginManual(),
    onPeekFailure: quitPeek,
  })
  const controls = useRef({ collapsed, sleep })
  useEffect(() => {
    const previous = controls.current
    controls.current = { collapsed, sleep }
    if (previous.collapsed !== collapsed) onCollapsedChange?.(collapsed)
    if (previous.sleep !== sleep) onSleepChange?.(sleep)
  }, [collapsed, sleep, onCollapsedChange, onSleepChange])
  const shortcut = collapsible && !collapsed
  const quick = floating && !canPeek
  function toggleFold(detail: number) {
    // Move focus after an actual pointer click or keyboard activation, but
    // do not steal it when a host triggers a programmatic click from a form.
    transferFocus.current = detail > 0 || !!root.current?.contains(document.activeElement)
    quitPeek()
    setMinimized(!collapsed)
  }
  function togglePeek() {
    transferFocus.current = true
    setPeekKey(peeking ? null : peekIdentity)
  }
  useEffect(() => {
    if (!collapsible) setMinimized(false)
    if (peekKey !== null && !atCorner) quitPeek()
    if (transferFocus.current) {
      transferFocus.current = false
      const target = collapsed ? badge.current : figure.current
      target?.focus({ preventScroll: true })
    }
  }, [collapsible, collapsed, peekKey, atCorner, quitPeek])

  const wave = peeking
    ? t('恢复悬浮', 'Resume floating')
    : sleep
      ? t('唤醒', 'Wake up')
      : t('打招呼', 'Say hello')
  const transform = mecha ? t('解除机甲', 'Remove armor') : t('变身机甲', 'Suit up')
  const peek = t('贴边探头', 'Peek over edge')
  const dragHint = [
    lift && tug && dragEffect === 'auto'
      ? t(
          '拖左半边牵手，右半边提袖。',
          'Drag the left half to hold hands or the right half to lift a sleeve.',
        )
      : t('拖动调整位置。', 'Drag to reposition.'),
    canPeek && t('拖到下角趴窗。', 'Drop in a bottom corner to peek.'),
    t('方向键移动，Esc 取消拖动。', 'Arrow keys move, Escape cancels.'),
  ]
    .filter(Boolean)
    .join(' ')
  const rest = sleep ? t('唤醒', 'Wake up') : t('休眠', 'Rest')
  const fold = custom
    ? collapsed
      ? t('展开桌宠', 'Show companion')
      : t('收起桌宠', 'Minimize companion')
    : collapsed
      ? t('展开星点', 'Show Spark')
      : t('收起星点', 'Minimize Spark')
  const action = peeking
    ? 'peek'
    : sleep
      ? 'sleep'
      : dragging
        ? 'drag'
        : reaction && !custom && !paused
          ? (reactionPose[reaction] ?? 'idle')
          : 'idle'
  const message =
    reaction === 'invalid'
      ? t('检查一下输入吧', 'Check your input')
      : reaction === 'disabled'
        ? t('暂时不能用哦', 'Unavailable for now')
        : reaction === 'saved'
          ? t('保存好啦！', 'Saved!')
          : reaction === 'hello'
            ? t('见到你真好！', 'Hello there!')
            : ''
  const speech = reaction && reaction !== 'typing' ? reply(reaction) || message : ''
  return (
    <div
      ref={root}
      role="group"
      aria-label={name}
      className={cx('au-companion', className)}
      data-placement={mode}
      data-loie={!custom || undefined}
      data-peek={peeking || undefined}
      data-peek-available={canPeek || undefined}
      onKeyDown={(event) => {
        if (peeking && event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          togglePeek()
        }
      }}
      data-static={(custom && !track) || undefined}
      data-atlas={track ? true : undefined}
      data-variant={variant}
      data-action={action}
      data-dragging={dragging || undefined}
      data-grip={grip}
      data-reaction={reaction ?? undefined}
      data-mecha={mecha}
      data-paused={paused || (performance && playbackPaused)}
      data-collapsed={collapsed}
      onMouseDown={(event) => event.preventDefault()}
    >
      {!collapsed && (
        <button
          className="au-companion-figure"
          type="button"
          ref={figure}
          aria-label={wave}
          aria-description={
            peeking
              ? t(
                  '直接拖出，或轻点、按回车或 Esc 恢复悬浮',
                  'Drag out, tap, or press Enter or Escape to return',
                )
              : floating
                ? dragHint
                : undefined
          }
          data-au-cursor={floating ? 'grab' : 'pointer'}
          onPointerDown={(event) => {
            // A mouse and a touch pointer can both be primary. While the
            // drag listener owns the gesture, only it may reset the flag.
            if (!canDrag && event.isPrimary && event.button === 0) moved.current = false
          }}
          onClick={(event) => {
            if (event.detail && moved.current) {
              event.stopPropagation()
              return
            }
            if (peeking) {
              event.stopPropagation()
              togglePeek()
              return
            }
            if (sleep) setSleep(false)
            else queue.current?.offer('hello')
          }}
        >
          <span className="au-companion-body">
            {performance && (
              <canvas
                ref={performanceCanvas}
                className={cx(
                  'au-companion-atlas au-companion-performance',
                  pixel && 'au-companion-indexed',
                )}
                width={0}
                height={0}
                aria-hidden="true"
              />
            )}
            {track && !skinTrack && (
              <AtlasLayer
                key={atlasKey}
                peek={peeking}
                grip={grip}
                onPeekFailure={quitPeek}
                track={track}
                mecha={mecha}
                sleep={sleep}
                notice={reaction && notice?.reaction !== 'typing' ? notice : null}
              />
            )}
            {planes ? (
              plane ? (
                <PixelPortrait key={id} source={plane} visible={visible} />
              ) : (
                <MissingPortrait />
              )
            ) : custom ? (
              <StaticPortrait
                key={image}
                src={image}
                visible={visible}
                backup={mecha ? reserve?.armor : reserve?.base}
              />
            ) : (
              <Illustration
                key={id}
                variant={variant}
                grip={grip}
                action={action === 'drag' && !grip ? 'idle' : action}
                visible={visible}
                paused={paused || (performance && playbackPaused)}
              />
            )}
          </span>
          <span className="au-companion-cord" aria-hidden="true" />
          <span className="au-companion-grip" aria-hidden="true" />
          {reaction && speech && !dragging && (
            <span key={reaction} className="au-companion-speech" aria-hidden="true">
              <Icon
                name={
                  reaction === 'invalid' || reaction === 'error' || reaction === 'warning'
                    ? 'alert'
                    : reaction === 'disabled'
                      ? 'lock'
                      : reaction === 'saved' || reaction === 'success'
                        ? 'check'
                        : 'spark'
                }
                size={15}
              />
              {custom ? <span>{speech}</span> : speech}
            </span>
          )}
        </button>
      )}
      {shortcut && (
        <button
          type="button"
          className="au-companion-minimize"
          title={fold}
          aria-label={quick ? t('快速收起', 'Quick minimize') : fold}
          aria-expanded
          onClick={(event) => {
            event.stopPropagation()
            toggleFold(event.detail)
          }}
        >
          <Icon name="minus" size={17} />
        </button>
      )}
      {!peeking && (
        <div className="au-companion-controls">
          {!collapsed && (
            <>
              {canPeek && (
                <button
                  ref={bindPeek}
                  type="button"
                  aria-label={peek}
                  title={peek}
                  onClick={(event) => {
                    event.stopPropagation()
                    togglePeek()
                  }}
                >
                  <Icon name="eye" />
                </button>
              )}
              {canEquip && (
                <button
                  ref={bindEquipment}
                  type="button"
                  title={transform}
                  aria-label={transform}
                  aria-pressed={mecha}
                  onClick={() => setMecha(!mecha)}
                >
                  <Icon name={mecha ? 'heart' : 'robot'} />
                  {!floating && <span>{transform}</span>}
                </button>
              )}
              <button
                type="button"
                title={rest}
                aria-label={rest}
                aria-pressed={sleep}
                onClick={() => setSleep(!sleep)}
              >
                <Icon name={sleep ? 'sun' : 'moon'} />
                {!floating && <span>{rest}</span>}
              </button>
            </>
          )}
          {collapsible && (collapsed || quick) && (
            <button
              ref={badge}
              type="button"
              title={fold}
              aria-label={fold}
              aria-expanded={!collapsed}
              onClick={(event) => {
                event.stopPropagation()
                toggleFold(event.detail)
              }}
            >
              <Icon name={collapsed ? 'heart' : 'minus'} size={collapsed ? 22 : 18} />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
