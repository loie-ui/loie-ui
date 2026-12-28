import { useId, useRef, type ReactNode } from 'react'
import { useFormReset } from '../form-reset'
import {
  ArrowRight,
  Bookmark,
  Book,
  CircleCheck,
  Gift,
  Lock,
  Map as MapIcon,
  Shield,
  Star,
} from './glyphs'
import { useTheme } from '../provider'
import { ElementSeal } from '../seal'
import { classes, percent, safeUrl, useChoice, type ChoiceItem, type SpecialtyProps } from './shared'

export type Rarity = 1 | 2 | 3 | 4 | 5

// Native reset reads defaultChecked synchronously, even for controlled fields.
// Keep each input's baseline current without changing the live selection.
function resetBaseline(checked: boolean, initial: boolean) {
  return (input: HTMLInputElement | null) => {
    if (input && input.defaultChecked !== initial) {
      // Mark the checked state as explicitly set before changing its default.
      input.checked = checked
      input.defaultChecked = initial
    }
  }
}

function useFormChoice<T, E extends HTMLElement = HTMLFieldSetElement>(
  value: T | undefined,
  initial: T,
  onChange?: (next: T) => void,
) {
  const [current, set] = useChoice(value, initial)
  const root = useRef<E>(null)
  const controlled = value !== undefined
  useFormReset(root, () => set(initial), undefined, !controlled)
  function select(next: T) {
    set(next)
    onChange?.(next)
  }
  return [current, select, root, controlled ? value : initial] as const
}

function Stars({ level }: { level: Rarity }) {
  const { t } = useTheme()
  return (
    <span
      className="au-x-stars"
      role="img"
      aria-label={t(level + ' 星', level + (level === 1 ? ' star' : ' stars'))}
    >
      {Array.from({ length: level }, (_, i) => (
        <Star key={i} size={12} fill="currentColor" />
      ))}
    </span>
  )
}

export interface QuestStep extends ChoiceItem {
  done?: boolean
}
export interface QuestCardProps extends SpecialtyProps {
  title: string
  steps: readonly QuestStep[]
  /** Checked step IDs. If omitted, the initial selection comes from steps[].done. */
  value?: string[]
  onChange?: (ids: string[]) => void
}

export function QuestCard({ title, steps, value, onChange, ...rest }: QuestCardProps) {
  const [done, choose, root, baseline] = useFormChoice<string[], HTMLElement>(
    value,
    steps.filter((step) => step.done).map((step) => step.id),
    onChange,
  )
  const { locale } = useTheme()
  const count = steps.filter((step) => done.includes(step.id)).length
  return (
    <section {...classes('au-x-panel au-x-quest', rest)} aria-label={title} ref={root}>
      <div className="au-x-pair">
        <h3>
          <MapIcon />
          {title}
        </h3>
        <span>
          {count.toLocaleString(locale)} / {steps.length.toLocaleString(locale)}
        </span>
      </div>
      <progress aria-label={title} value={count} max={steps.length || 1} />
      {steps.map((step) => (
        <label key={step.id}>
          <input
            type="checkbox"
            ref={resetBaseline(done.includes(step.id), baseline.includes(step.id))}
            disabled={step.disabled}
            checked={done.includes(step.id)}
            onChange={(e) =>
              choose(e.currentTarget.checked ? [...done, step.id] : done.filter((id) => id !== step.id))
            }
          />
          <span>
            {step.title}
            {step.description != null && <small>{step.description}</small>}
          </span>
        </label>
      ))}
    </section>
  )
}

export interface InventoryItem {
  id: string
  name: string
  count?: number
  icon?: ReactNode
  rarity?: Rarity
  disabled?: boolean
  description?: ReactNode
}
export interface InventoryGridProps extends SpecialtyProps {
  items: readonly InventoryItem[]
  value?: string
  defaultValue?: string
  onChange?: (id: string) => void
  label?: string
}

export function InventoryGrid({
  items,
  value,
  defaultValue = '',
  onChange,
  label,
  ...rest
}: InventoryGridProps) {
  const { t, locale } = useTheme()
  const [active, choose] = useChoice(value, defaultValue, onChange)
  const selected = items.find((item) => item.id === active)
  return (
    <div {...classes('au-x-inventory', rest)} role="group" aria-label={label ?? t('背包', 'Inventory')}>
      <div className="au-x-slots">
        {items.map((item) => (
          <button
            type="button"
            data-tier={item.rarity}
            key={item.id}
            disabled={item.disabled}
            aria-pressed={active === item.id}
            onClick={() => choose(item.id)}
          >
            {item.icon ?? <ElementSeal size={34} />}
            <strong>{item.name}</strong>
            {item.rarity && <Stars level={item.rarity} />}
            {item.count != null && <small>× {item.count.toLocaleString(locale)}</small>}
          </button>
        ))}
      </div>
      {!items.length && t('背包空空如也', 'Your inventory is empty')}
      {selected?.description != null && (
        <div role="status" className="au-x-body">
          {selected.description}
        </div>
      )}
    </div>
  )
}

export interface CollectibleCardProps extends SpecialtyProps {
  title: string
  description?: ReactNode
  image?: string
  imageAlt?: string
  rarity?: Rarity
  bookmarked?: boolean
  defaultBookmarked?: boolean
  onBookmark?: (bookmarked: boolean) => void
}

export function CollectibleCard({
  title,
  description,
  image,
  imageAlt = '',
  rarity,
  bookmarked,
  defaultBookmarked = false,
  onBookmark,
  ...rest
}: CollectibleCardProps) {
  const { t } = useTheme()
  const [marked, setMarked] = useChoice(bookmarked, defaultBookmarked, onBookmark)
  const src = safeUrl(image)
  return (
    <article {...classes('au-x-panel au-x-collect', rest)} data-tier={rarity}>
      <div className="au-x-plate">
        {src ? <img src={src} loading="lazy" alt={imageAlt} /> : <ElementSeal size={92} />}
      </div>
      <div className="au-x-pair">
        <h3>{title}</h3>
        <button
          className="au-x-icon"
          type="button"
          aria-pressed={marked}
          aria-label={t('收藏', 'Bookmark') + ' ' + title}
          onClick={() => setMarked(!marked)}
        >
          <Bookmark size={18} fill={marked ? 'currentColor' : 'none'} />
        </button>
      </div>
      {rarity && <Stars level={rarity} />}
      {description != null && <div className="au-x-body">{description}</div>}
    </article>
  )
}

export interface StatItem {
  label: string
  value: number | string
  max?: number
  unit?: string
}
export interface StatPanelProps extends SpecialtyProps {
  items: readonly StatItem[]
  title?: string
}
export function StatPanel({ title, items, ...rest }: StatPanelProps) {
  const { t, locale } = useTheme()
  return (
    <section {...classes('au-x-panel au-x-stats', rest)}>
      <h3>
        <Shield />
        {title ?? t('属性', 'Attributes')}
      </h3>
      <dl>
        {items.map(({ label, value, max, unit }, i) => (
          <div key={i}>
            <dt>{label}</dt>
            <dd>
              {typeof value === 'number' ? value.toLocaleString(locale) : value}
              {unit}
            </dd>
            {max != null && max > 0 && typeof value === 'number' && (
              <dd className="au-x-stat-track">
                <progress aria-label={label} value={Math.max(0, Math.min(max, value))} max={max} />
              </dd>
            )}
          </div>
        ))}
      </dl>
    </section>
  )
}

export interface AchievementBadgeProps extends SpecialtyProps {
  title: string
  description?: ReactNode
  unlocked?: boolean
  icon?: ReactNode
}
export function AchievementBadge({
  title,
  description,
  unlocked = false,
  icon,
  ...rest
}: AchievementBadgeProps) {
  const { t } = useTheme()
  return (
    <article {...classes('au-x-panel au-x-badge', rest)} data-unlocked={unlocked}>
      <div className="au-x-medal">
        {icon ?? (unlocked ? <ElementSeal size={48} /> : <Lock size={21} />)}
      </div>
      <div>
        <small>{unlocked ? t('已解锁', 'Unlocked') : t('未解锁', 'Locked')}</small>
        <h3>{title}</h3>
        {description != null && <div className="au-x-body">{description}</div>}
      </div>
    </article>
  )
}

export interface DialogueBoxProps extends SpecialtyProps {
  speaker: string
  children: ReactNode
  options?: readonly ChoiceItem[]
  onSelect?: (id: string) => void
}
export function DialogueBox({ speaker, children, options = [], onSelect, ...rest }: DialogueBoxProps) {
  const { t } = useTheme()
  return (
    <section {...classes('au-x-panel au-x-dialogue', rest)} aria-label={t('对话', 'Dialogue')}>
      <h3>
        <ElementSeal size={26} />
        {speaker}
      </h3>
      <div className="au-x-body" aria-live="polite">
        {children}
      </div>
      {options.length > 0 && (
        <div className="au-x-list" role="group" aria-label={t('选择回应', 'Choose a response')}>
          {options.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={item.disabled}
              onClick={() => onSelect?.(item.id)}
            >
              {item.icon ?? <ArrowRight size={15} />}
              <span>
                {item.title}
                {item.description != null && <small>{item.description}</small>}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

export interface RewardItem extends ChoiceItem {
  threshold: number
}
export interface RewardTrackProps extends SpecialtyProps {
  progress: number
  items: readonly RewardItem[]
  claimed?: string[]
  defaultClaimed?: string[]
  onClaim?: (id: string) => void
}
export function RewardTrack({
  progress,
  items,
  claimed,
  defaultClaimed = [],
  onClaim,
  ...rest
}: RewardTrackProps) {
  const { t, locale } = useTheme()
  const [taken, setTaken] = useChoice(claimed, defaultClaimed)
  return (
    <ol {...classes('au-x-track', rest)} aria-label={t('阶段奖励', 'Rewards')}>
      {items.map((item) => {
        const done = taken.includes(item.id)
        const eligible = progress >= item.threshold
        const state = done
          ? t('已领取', 'Claimed')
          : eligible
            ? t('领取', 'Claim')
            : t('未解锁', 'Locked')
        return (
          <li key={item.id} data-state={done ? 'done' : eligible ? 'ready' : 'locked'}>
            <small>{item.threshold.toLocaleString(locale)}</small>
            {item.icon ??
              (done ? <CircleCheck size={24} /> : eligible ? <Gift size={24} /> : <Lock size={24} />)}
            <strong>{item.title}</strong>
            {item.description}
            <button
              type="button"
              disabled={done || !eligible || item.disabled}
              className="au-x-action"
              aria-label={state + ' ' + item.title}
              onClick={() => {
                setTaken([...taken, item.id])
                onClaim?.(item.id)
              }}
            >
              {state}
            </button>
          </li>
        )
      })}
    </ol>
  )
}

export interface SkillItem extends ChoiceItem {
  /** IDs of prerequisites. Omitted prerequisites make this a root skill. */
  requires?: readonly string[]
}
export interface SkillTreeProps extends SpecialtyProps {
  items: readonly SkillItem[]
  value?: string[]
  defaultValue?: string[]
  onChange?: (ids: string[]) => void
}
export function SkillTree({ items, value, defaultValue = [], onChange, ...rest }: SkillTreeProps) {
  const { t } = useTheme()
  const [active, choose] = useChoice(value, defaultValue, onChange)
  const labels = new Map(items.map((item) => [item.id, item.title]))
  return (
    <ol {...classes('au-x-skills', rest)} aria-label={t('技能树', 'Skill tree')}>
      {items.map((item) => {
        const enabled = active.includes(item.id)
        const missing = (item.requires ?? []).filter((id) => !active.includes(id))
        const dependent = items.some(
          (skill) => active.includes(skill.id) && skill.requires?.includes(item.id),
        )
        return (
          <li key={item.id} data-active={enabled}>
            <button
              type="button"
              aria-pressed={enabled}
              disabled={item.disabled || (enabled ? dependent : missing.length > 0)}
              onClick={() =>
                choose(enabled ? active.filter((id) => id !== item.id) : [...active, item.id])
              }
            >
              {item.icon ?? (enabled ? <CircleCheck /> : missing.length ? <Lock /> : <Star />)}
              <span>
                {item.title}
                {item.description != null && <small>{item.description}</small>}
                {missing.length > 0 && (
                  <small>
                    {t('前置技能', 'Requires')} ·{' '}
                    {missing.map((id) => labels.get(id) ?? id).join(t('、', ', '))}
                  </small>
                )}
                {enabled && dependent && (
                  <small>{t('先取消后续技能', 'Remove dependent skills first')}</small>
                )}
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}

export interface PartyPickerProps extends SpecialtyProps {
  items: readonly ChoiceItem[]
  limit?: number
  value?: string[]
  defaultValue?: string[]
  onChange?: (ids: string[]) => void
}
export function PartyPicker({
  items,
  limit = 4,
  value,
  defaultValue = [],
  onChange,
  ...rest
}: PartyPickerProps) {
  const { t, locale } = useTheme()
  const [members, choose, root, baseline] = useFormChoice(value, defaultValue, onChange)
  const capacity = Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : items.length
  const available = members.filter((id) => items.some((item) => item.id === id))
  return (
    <fieldset {...classes('au-x-panel au-x-party', rest)} ref={root}>
      <legend>
        {t('队伍', 'Party')} · {available.length.toLocaleString(locale)} /{' '}
        {capacity.toLocaleString(locale)}
      </legend>
      <div className="au-x-slots">
        {items.map((item) => {
          const selected = members.includes(item.id)
          return (
            <label key={item.id} data-selected={selected}>
              {item.icon ?? <ElementSeal size={28} />}
              <span>{item.title}</span>
              <input
                type="checkbox"
                ref={resetBaseline(selected, baseline.includes(item.id))}
                checked={selected}
                disabled={item.disabled || (!selected && available.length >= capacity)}
                onChange={(e) =>
                  choose(
                    e.currentTarget.checked
                      ? [...available, item.id]
                      : available.filter((id) => id !== item.id),
                  )
                }
              />
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export interface RarityFilterProps extends SpecialtyProps {
  /** 0 means all tiers. */
  value?: 0 | Rarity
  defaultValue?: 0 | Rarity
  onChange?: (value: 0 | Rarity) => void
  name?: string
}
export function RarityFilter({ value, defaultValue = 0, onChange, name, ...rest }: RarityFilterProps) {
  const { t } = useTheme()
  const id = useId()
  const [tier, choose, root, baseline] = useFormChoice(value, defaultValue, onChange)
  return (
    <fieldset {...classes('au-x-rarity', rest)} ref={root}>
      <legend>{t('稀有度', 'Rarity')}</legend>
      <div>
        {([0, 1, 2, 3, 4, 5] as const).map((level) => (
          <label key={level} data-selected={tier === level}>
            <input
              type="radio"
              ref={resetBaseline(tier === level, baseline === level)}
              name={name ?? id}
              value={level}
              checked={tier === level}
              onChange={() => choose(level)}
            />
            {level === 0 ? t('全部', 'All') : <Stars level={level} />}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export interface LevelProgressProps extends SpecialtyProps {
  level: number
  value: number
  max: number
  label?: string
}
export function LevelProgress({ level, value, max, label, ...rest }: LevelProgressProps) {
  const { t, locale } = useTheme()
  const text = label ?? t('经验', 'Experience')
  const tally = value.toLocaleString(locale) + ' / ' + max.toLocaleString(locale)
  return (
    <div {...classes('au-x-panel au-x-level', rest)}>
      <div className="au-x-medal">
        <small>{t('等级', 'Level')}</small>
        <strong>{level.toLocaleString(locale)}</strong>
      </div>
      <div className="au-x-meter">
        <div className="au-x-pair">
          <span>{text}</span>
          <span>{tally}</span>
        </div>
        <progress aria-label={text} value={percent(value, max)} max={100} aria-valuetext={tally} />
      </div>
    </div>
  )
}

export interface JournalEntryProps extends SpecialtyProps {
  title: string
  /** A calendar day (YYYY-MM-DD), an ISO timestamp or a Date. */
  date: string | Date
  children: ReactNode
  location?: string
}
export function JournalEntry({ title, date, children, location, ...rest }: JournalEntryProps) {
  const { locale } = useTheme()
  const calendarDay = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
  const instant = typeof date === 'string' ? new Date(date) : date
  const valid = Number.isFinite(instant.getTime())
  return (
    <article {...classes('au-x-panel au-x-journal', rest)}>
      <header>
        <Book size={17} />
        {valid ? (
          <time dateTime={calendarDay ? date : instant.toISOString()}>
            {instant.toLocaleDateString(locale, { dateStyle: 'medium', timeZone: 'UTC' })}
          </time>
        ) : (
          <span>{String(date)}</span>
        )}
        {location && <span>· {location}</span>}
      </header>
      <h3>{title}</h3>
      <div className="au-x-body">{children}</div>
    </article>
  )
}
