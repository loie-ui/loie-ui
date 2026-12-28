import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  Button,
  DeskCompanion,
  defaultCompanionVariant,
  Icon,
  Segmented,
  Select,
  Switch,
  useMediaQuery,
  useTheme,
  type CompanionAction,
  type CompanionActionResult,
  type CompanionPixelSkin,
  type CompanionSkin,
  type CompanionVariant,
} from '@loie-ui/react'
import { IDLE_ACTIONS, REACTION_ACTIONS, REPERTOIRE_ACTIONS, SHOW_ACTIONS } from '@loie-ui/characters'
import { hasPerformance, playerGroups } from './action-labels'
import './PackActions.css'

interface PackCompanionProps {
  /** Only host-owned previews may use local paths. Imports require the verified pixels and explicit consent. */
  skin: CompanionPixelSkin | (CompanionSkin & { id: string })
  variant?: CompanionVariant
  motion?: boolean
  /** The host has opened a modal above the player. Keep the controls and the user’s place. */
  covered?: boolean
  scope?: HTMLElement | null
  /** A host-owned action dialog uses the verified slots below. It can draw
   * higher-resolution equivalents without accepting a second action list. */
  viewer?: {
    presentation: CompanionPixelSkin | CompanionSkin
    rotate: boolean
    onRotate: (value: boolean) => void
  }
}

type Run = { request: CompanionAction; status?: CompanionActionResult['status'] }
const manualSlots = [...REPERTOIRE_ACTIONS, ...IDLE_ACTIONS, ...REACTION_ACTIONS, ...SHOW_ACTIONS]

export function playableGroups(
  track?: NonNullable<CompanionPixelSkin['motion'] | CompanionSkin['motion']>[CompanionVariant],
) {
  if (!track?.idle || !manualSlots.some((name) => track[name])) return []
  // The host owns all labels. A pack can only provide known indexed clips.
  return playerGroups
    .map((group) => ({
      ...group,
      items: group.items.filter(({ name }) => hasPerformance(track, name)),
    }))
    .filter((group) => group.items.length)
}

export function PackCompanion(props: PackCompanionProps) {
  const variant = props.variant ?? defaultCompanionVariant(props.skin)
  // Rotation is the viewer's choice. A change of proportions must cancel
  // the previous performance without re-enabling automatic gestures.
  const [rotate, setRotate] = useState(true)
  return (
    <Player
      key={props.skin.id + '/' + variant}
      {...props}
      variant={variant}
      rotate={props.viewer?.rotate ?? rotate}
      setRotate={props.viewer?.onRotate ?? setRotate}
    />
  )
}

function Player({
  skin,
  variant,
  motion,
  covered,
  scope,
  viewer,
  rotate,
  setRotate,
}: PackCompanionProps & {
  variant: CompanionVariant
  rotate: boolean
  setRotate: (enabled: boolean) => void
}) {
  const { t } = useTheme()
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)', true)
  const allowed = motion === true && !reduced
  const track = allowed ? skin.motion?.[variant] : undefined
  const groups = useMemo(() => playableGroups(track), [track])
  const count = groups.reduce((n, group) => n + group.items.length, 0)
  const [expanded, setExpanded] = useState(false)
  const [selected, setSelected] = useState('')
  const [paused, setPaused] = useState(false)
  const [choice, setChoice] = useState('')
  const [collapsed, setCollapsed] = useState(false)
  const [sleeping, setSleeping] = useState(false)
  const [armored, setArmored] = useState(false)
  const [run, setRun] = useState<Run>()
  const serial = useRef(0)
  const portrait = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const controls = useId()
  const focused = useRef(false)
  const active = groups.find(({ id }) => id === selected) ?? groups[0]
  const selectedItem = active?.items.find(({ name }) => name === choice) ?? active?.items[0]
  const hasDaily = groups.some((group) => group.id === 'daily')
  const last = run && groups.flatMap((g) => g.items).find((item) => item.name === run.request.name)
  const visible = count > 0 && !collapsed
  const blocked = !visible || sleeping || armored
  const label = (item: { zh: string; en: string }) => t(item.zh, item.en)

  useEffect(() => {
    if (!count) {
      setExpanded(false)
      setRun(undefined)
      setPaused(false)
      setSelected('')
    }
    if (visible || !focused.current) return
    focused.current = false
    const node = portrait.current
    if (node && node.ownerDocument.activeElement === node.ownerDocument.body)
      node.querySelector('button')?.focus({ preventScroll: true })
  }, [visible, count])

  function play(name: string) {
    if (blocked || !track || !hasPerformance(track, name)) return
    // A short viewport may show only the controls. Reveal the target on
    // explicit playback, never when the user is just scrolling the page.
    portrait.current?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
    setPaused(false)
    setRun({ request: { name, requestId: ++serial.current } })
  }
  function finish({ requestId, name, status }: CompanionActionResult) {
    // A rapid switch interrupts the earlier request, even for the same clip.
    setRun((current) =>
      current &&
      !current.status &&
      current.request.requestId === requestId &&
      current.request.name === name
        ? { ...current, status }
        : current,
    )
  }
  function status() {
    if (sleeping) return t('轻点角色唤醒', 'Tap to wake up')
    if (armored) return t('解除机甲后可点播', 'Remove armor to play')
    if (paused) return t('已暂停', 'Paused')
    if (run?.status === 'interrupted') return t('播放中断，可重播', 'Interrupted. Replay to restart.')
    if (run?.status === 'unavailable') return t('暂时无法播放', 'Unavailable')
    if (!last) return t('选一个动作', 'Choose an action')
    return label(last) + (run?.status === 'finished' ? t('已播完', ' finished') : '')
  }

  return (
    <>
      <div ref={portrait} className="loie-pack-portrait">
        <DeskCompanion
          skin={viewer?.presentation ?? skin}
          variant={variant}
          collapsible={!viewer}
          mode="inline"
          scope={scope}
          motion={allowed && (!covered || count > 0)}
          idleRotation={allowed && hasDaily && rotate}
          action={!blocked && last && !run?.status ? run?.request : undefined}
          playbackPaused={covered || (visible && paused)}
          onActionEnd={finish}
          onCollapsedChange={setCollapsed}
          onSleepChange={setSleeping}
          onMechaChange={setArmored}
        />
      </div>
      {visible && (
        <div
          className="loie-pack-actions"
          onFocusCapture={() => {
            focused.current = true
          }}
          onBlurCapture={(event) => {
            if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget))
              focused.current = false
          }}
          onKeyDown={(event) => {
            if (viewer || event.key !== 'Escape' || !expanded || event.defaultPrevented) return
            event.preventDefault()
            event.stopPropagation()
            setExpanded(false)
            toggle.current?.focus({ preventScroll: true })
          }}
        >
          {!viewer && (
            <Button
              ref={toggle}
              variant="soft"
              size="small"
              className="loie-pack-actions-toggle"
              aria-label={t('动作点播', 'Actions')}
              aria-description={t(count + ' 个可用动作', count + ' actions available')}
              aria-expanded={expanded}
              aria-controls={expanded ? controls : undefined}
              onClick={() => setExpanded((open) => !open)}
            >
              <Icon name={paused ? 'pause' : 'spark'} size={15} />
              {t('动作点播', 'Actions')} <span>{count}</span>
              <Icon name={expanded ? 'up' : 'down'} size={14} />
            </Button>
          )}
          {(viewer || expanded) && (
            <div id={controls} className="loie-pack-controls">
              {hasDaily && (
                <Switch size="small" checked={rotate} onChange={setRotate}>
                  {t('随机待机', 'Random idle')}
                </Switch>
              )}
              <div className="loie-pack-transport">
                <Button
                  size="small"
                  variant="text"
                  disabled={blocked}
                  icon={<Icon name={paused ? 'play' : 'pause'} size={14} />}
                  onClick={() => setPaused((value) => !value)}
                >
                  {paused ? t('继续', 'Resume') : t('暂停', 'Pause')}
                </Button>
                <Button
                  variant="text"
                  size="small"
                  icon={<Icon name="refresh" size={14} />}
                  disabled={blocked || !last}
                  onClick={() => last && play(last.name)}
                >
                  {t('重播', 'Replay')}
                </Button>
              </div>
              <Segmented
                aria-label={t('动作分组', 'Action group')}
                value={active.id}
                onChange={setSelected}
                options={groups.map((group) => ({ value: group.id, label: label(group) }))}
              />
              {active.items.length > 6 ? (
                <div className="loie-pack-pick">
                  <Select
                    aria-label={label(active)}
                    size="small"
                    value={selectedItem.name}
                    options={active.items.map((item) => ({ label: label(item), value: item.name }))}
                    onChange={setChoice}
                  />
                  <Button
                    size="small"
                    variant="soft"
                    disabled={blocked}
                    onClick={() => play(selectedItem.name)}
                  >
                    {t('播放动作', 'Play action')}
                  </Button>
                </div>
              ) : (
                <div className="loie-pack-moves" role="group" aria-label={label(active)}>
                  {active.items.map((item) => (
                    <Button
                      key={item.name}
                      data-move={item.name}
                      aria-current={last === item || undefined}
                      size="small"
                      variant={last === item ? 'soft' : 'outline'}
                      disabled={blocked}
                      onClick={() => play(item.name)}
                    >
                      {label(item)}
                    </Button>
                  ))}
                </div>
              )}
              <p role="status" aria-atomic="true">
                {status()}
              </p>
            </div>
          )}
        </div>
      )}
    </>
  )
}
