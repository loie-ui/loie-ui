import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type AriaAttributes,
  type CSSProperties,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react'
import { Button } from './base'
import { Icon } from './icon'
import { Checkbox, Input } from './forms'
import { useFormReset } from './form-reset'
import { useTheme, type ComponentSize } from './provider'
import { cx, type Option } from './utils'

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'> {
  size?: ComponentSize
}
export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio(
  { children, className, size, checked, ...props },
  ref,
) {
  const theme = useTheme()
  return (
    <label data-size={size ?? theme.size} className={cx('au-check', 'au-radio', className)}>
      <input
        {...props}
        type="radio"
        checked={checked}
        ref={(node) => {
          if (node && checked !== undefined && node.defaultChecked !== checked) {
            node.checked = checked
            node.defaultChecked = checked
          }
          if (typeof ref === 'function') return ref(node)
          if (ref) (ref as { current: HTMLInputElement | null }).current = node
        }}
      />
      {children}
    </label>
  )
})

export interface ChoiceOption extends Option {
  icon?: ReactNode
  description?: string
}

interface ChoiceBase extends Pick<
  AriaAttributes,
  'aria-label' | 'aria-labelledby' | 'aria-describedby' | 'aria-invalid'
> {
  options: readonly ChoiceOption[]
  /** In single mode the array contains at most one value. */
  value?: readonly string[]
  defaultValue?: readonly string[]
  onChange?: (values: string[]) => void
  max?: number
  required?: boolean
  disabled?: boolean
  name?: string
  id?: string
  form?: string
  className?: string
  style?: CSSProperties
  size?: ComponentSize
}
export interface CheckboxGroupProps extends ChoiceBase {
  label?: ReactNode
  showSelectAll?: boolean
}
export interface ChoiceGroupProps extends ChoiceBase {
  label?: ReactNode
  multiple?: boolean
}
export interface ShowChoicesProps extends ChoiceBase {
  question: ReactNode
  /** The host is submitting a retry outside this card. Releasing it never confirms a choice. */
  busy?: boolean
  multiple?: boolean
  allowOther?: boolean
  otherPlaceholder?: string
  submitLabel?: ReactNode
  /**
   * Set this when the parent records the answer. The card then stays locked
   * after an answer until this turns true, however long that takes.
   */
  submitted?: boolean
  defaultSubmitted?: boolean
  onSubmittedChange?: (submitted: boolean) => void
  /** Offer another attempt after the handler has settled without confirmation for five seconds. */
  allowReselect?: boolean
  /** Invalidate the host's pending reply when the user explicitly reopens an unconfirmed question. */
  onReselect?: () => void
  /**
   * Reject, throw or return false when the answer was not accepted. The draft
   * is kept and the question can be answered again.
   */
  onSubmit?: (values: string[]) => void | boolean | Promise<void | boolean>
}

const cap = (multiple: boolean, max: number | undefined) =>
  !multiple ? 1 : max == null || !Number.isFinite(max) ? Infinity : Math.max(1, Math.floor(max))
const pick = (values: readonly string[], enabled: readonly ChoiceOption[], limit: number) =>
  Array.from(new Set(values.filter((v) => enabled.some((o) => o.value === v)))).slice(0, limit)
const toggle = (values: string[], key: string) =>
  values.includes(key) ? values.filter((v) => v !== key) : [...values, key]

function useReset(formId: string | undefined, restore: () => void) {
  const host = useRef<HTMLFieldSetElement>(null)
  useFormReset(host, restore, formId)
  return host
}
function Label({ option }: { option: ChoiceOption }) {
  return (
    <>
      {option.icon != null && (
        <span aria-hidden className="au-choice-icon">
          {option.icon}
        </span>
      )}
      <span className="au-choice-copy">
        <strong>{option.label}</strong>
        {option.description && <small>{option.description}</small>}
      </span>
    </>
  )
}

function OptionsGroup({
  cards = false,
  label,
  multiple = true,
  showSelectAll = false,
  options,
  value,
  defaultValue = [],
  max,
  onChange,
  size,
  form,
  name,
  required,
  disabled,
  className,
  ...aria
}: ChoiceGroupProps & Pick<CheckboxGroupProps, 'showSelectAll'> & { cards?: boolean }) {
  const { t, number, dir, size: baseSize } = useTheme()
  const [local, setLocal] = useState(defaultValue)
  const host = useReset(form, () => {
    if (value === undefined) setLocal(defaultValue)
  })
  const uid = useId()
  const limit = cap(multiple, max)
  const enabled = options.filter((o) => !o.disabled)
  const selected = pick(value ?? local, enabled, limit)
  const resetTo = pick(value ?? defaultValue, enabled, limit)
  const isFull = selected.length >= limit
  const all = enabled.length > 0 && selected.length === enabled.length
  // Unnamed native radios do not share a keyboard group. Rove focus locally
  // instead of introducing a synthetic name into a consuming form.
  const standalone = !multiple && !name
  const tabStop = selected[0] ?? enabled[0]?.value
  const update = (next: string[]) => {
    if (disabled || next.length > limit) return
    if (value === undefined) setLocal(next)
    onChange?.(next.slice())
  }
  const emptyMessage = t('请至少选择一项', 'Choose at least one option')
  const canSelectAll = enabled.length <= limit
  const selectAvailable = () => {
    if (all || isFull) update([])
    else update([...new Set([...selected, ...enabled.map((o) => o.value)])].slice(0, limit))
  }
  return (
    <fieldset
      {...aria}
      className={cx('au-choices', className)}
      data-size={size ?? baseSize}
      ref={host}
      form={form}
      disabled={disabled}
    >
      {label != null && <legend id={uid}>{label}</legend>}
      {(showSelectAll || (multiple && Number.isFinite(limit))) && (
        <div className="au-choice-toolbar">
          {showSelectAll && (
            <Checkbox
              checked={all}
              indeterminate={!all && selected.length > 0}
              disabled={!enabled.length || disabled}
              form={form}
              onChange={selectAvailable}
            >
              {canSelectAll
                ? t('全选', 'Select all')
                : isFull
                  ? t('清除选择', 'Clear selection')
                  : t('选至上限', 'Fill to limit')}
            </Checkbox>
          )}
          {multiple && Number.isFinite(limit) && (
            <small aria-live="polite">
              {t('已选', 'Selected')} {number(selected.length)} / {number(limit)}
            </small>
          )}
        </div>
      )}
      <div
        className={cards ? 'au-choice-grid' : 'au-choice-stack'}
        role={standalone ? 'radiogroup' : undefined}
        aria-labelledby={
          standalone ? (aria['aria-labelledby'] ?? (label != null ? uid : undefined)) : undefined
        }
        aria-label={standalone ? aria['aria-label'] : undefined}
        aria-required={standalone ? required : undefined}
      >
        {options.map((option) => {
          const checked = selected.includes(option.value)
          const off = disabled || option.disabled || (!checked && multiple && isFull)
          return (
            <label
              className={cx('au-choice-row', cards && 'au-choice-card')}
              key={option.value}
              data-selected={checked}
              data-disabled={!!off}
            >
              <input
                type={multiple ? 'checkbox' : 'radio'}
                form={form}
                value={option.value}
                name={name}
                tabIndex={standalone ? (tabStop === option.value ? 0 : -1) : undefined}
                onKeyDown={
                  standalone
                    ? (event) => {
                        if (event.altKey || event.metaKey || event.ctrlKey) return
                        const direction: Record<string, number> = {
                          ArrowUp: -1,
                          ArrowDown: 1,
                          ArrowLeft: dir === 'rtl' ? 1 : -1,
                          ArrowRight: dir === 'rtl' ? -1 : 1,
                        }
                        if (
                          !Object.hasOwn(direction, event.key) &&
                          event.key !== 'Home' &&
                          event.key !== 'End'
                        )
                          return
                        event.preventDefault()
                        const buttons = Array.from(
                          host.current?.querySelectorAll<HTMLInputElement>(
                            '.au-choice-row > input[type=radio]:enabled',
                          ) ?? [],
                        )
                        const index = buttons.indexOf(event.currentTarget)
                        if (index < 0) return
                        const next =
                          event.key === 'Home'
                            ? 0
                            : event.key === 'End'
                              ? buttons.length - 1
                              : (index + direction[event.key] + buttons.length) % buttons.length
                        buttons[next].focus()
                        if (!buttons[next].checked) buttons[next].click()
                      }
                    : undefined
                }
                checked={checked}
                ref={(el) => {
                  if (!el) return
                  const initial = resetTo.includes(option.value)
                  if (el.defaultChecked !== initial) {
                    el.checked = checked
                    el.defaultChecked = initial
                  }
                  el.setCustomValidity(
                    required && !selected.length && enabled[0] === option ? emptyMessage : '',
                  )
                }}
                required={!multiple && !!name && required}
                disabled={off}
                onChange={() => update(multiple ? toggle(selected, option.value) : [option.value])}
              />
              <Label option={option} />
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
export function CheckboxGroup(props: CheckboxGroupProps) {
  return <OptionsGroup {...props} multiple />
}
export function ChoiceGroup({ multiple = false, ...props }: ChoiceGroupProps) {
  return <OptionsGroup cards {...props} multiple={multiple} />
}

export function ShowChoices({
  question,
  busy: hostBusy = false,
  options,
  value,
  defaultValue = [],
  onChange,
  onSubmit,
  submitted,
  defaultSubmitted = false,
  onSubmittedChange,
  allowReselect = true,
  onReselect,
  allowOther = false,
  otherPlaceholder,
  submitLabel,
  multiple = false,
  max,
  required = true,
  disabled,
  className,
  size,
  name,
  form,
  ...aria
}: ShowChoicesProps) {
  const { t, number, size: baseSize } = useTheme()
  const currentSize = size ?? baseSize
  const [local, setLocal] = useState(defaultValue)
  const [sent, setSent] = useState(defaultSubmitted)
  // The handler is running, or it is done and a controlled parent still has to
  // confirm through `submitted`. A second answer must not get through in either.
  const [stage, setStage] = useState<'sending' | 'sent' | null>(null)
  const busy = hostBusy || stage !== null
  const [overdue, setOverdue] = useState(false)
  const [error, setError] = useState(false)
  const [showValidation, setShowValidation] = useState(false)
  const validationId = useId()
  const [reply, setReply] = useState<string[] | null>(null)
  const delivered = submitted ?? sent
  const current = value ?? local
  const enabled = options.filter((o) => !o.disabled)
  const limit = cap(multiple, max)
  const known = pick(current, enabled, limit)
  // A partially typed free answer can equal an option ID. Never silently
  // turn this into an option selection while the user is typing.
  const [collision, setCollision] = useState<string | null>(null)
  const typed = current.find((v) => !options.some((o) => o.value === v)) ?? ''
  const other = allowOther ? (collision ?? typed) : ''
  const includesOther = other.trim().length > 0
  const pending = useRef(false),
    revision = useRef(0)
  const release = useCallback(() => {
    pending.current = false
    setStage(null)
  }, [])
  const summary = useRef<HTMLDivElement>(null)
  const otherInput = useRef<HTMLInputElement | null>(null)
  const wasSent = useRef(delivered)
  const host = useReset(form, () => {
    // Resetting a form cannot cancel a write that the host has not confirmed.
    if (hostBusy || (!allowReselect && pending.current)) return
    if (value === undefined) setLocal(defaultValue)
    if (submitted === undefined) setSent(defaultSubmitted)
    setError(false)
    setShowValidation(false)
    setReply(null)
    setCollision(null)
    revision.current++
    release()
  })
  useEffect(
    () => () => {
      revision.current++
    },
    [],
  )
  useEffect(() => {
    if (delivered === wasSent.current) return
    wasSent.current = delivered
    if (delivered) {
      // A late receipt must not steal focus from another field.
      const doc = host.current?.ownerDocument
      if (doc && (doc.activeElement === doc.body || host.current?.contains(doc.activeElement)))
        summary.current?.focus({ preventScroll: true })
    } else {
      // A reset also discards an earlier answer that is still being sent.
      revision.current++
      setReply(null)
    }
    release()
  }, [delivered, release, host])
  const refocus = useRef(false)
  useEffect(() => {
    setOverdue(false)
    if (stage) {
      const timer = setTimeout(() => setOverdue(true), 5000)
      return () => clearTimeout(timer)
    }
    if (refocus.current)
      host.current
        ?.querySelector<HTMLElement>(
          '.au-choice-card:enabled, .au-choice-card input:enabled, .au-other-row input:enabled',
        )
        ?.focus({ preventScroll: true })
    refocus.current = false
  }, [stage, host])
  // Silence is not a failure, so time alone never unlocks the card. The reader
  // may still decide to answer again instead of being stuck.
  const unconfirmed = !hostBusy && allowReselect && overdue && stage === 'sent'
  const again = () => {
    if (!unconfirmed || disabled || delivered || !pending.current) return
    refocus.current = true
    revision.current++
    setReply(null)
    release()
    onReselect?.()
  }
  const update = (next: string[]) => {
    if (hostBusy || disabled || delivered || pending.current) return
    setError(false)
    setShowValidation(false)
    setCollision(null)
    if (value === undefined) setLocal(next)
    onChange?.(next.slice())
  }
  const invalid = includesOther && options.some((o) => o.value === other.trim())
  const answer =
    includesOther && !invalid && (multiple ? known.length < limit : true)
      ? [...(multiple ? known : []), other.trim()]
      : known
  const count = answer.length
  const limited = count >= limit
  const locked = disabled || busy || delivered
  async function submit(next: string[]) {
    if (locked || pending.current || next.length > limit || (required && !next.length)) return
    const ticket = ++revision.current
    pending.current = true
    setError(false)
    setStage('sending')
    let accepted: void | boolean
    try {
      const result = onSubmit?.(next.slice())
      accepted = typeof result === 'object' ? await result : result
    } catch {
      if (ticket === revision.current) {
        release()
        setError(true)
      }
      return
    }
    if (ticket !== revision.current) return
    if (accepted === false) return release()
    setReply(next.slice())
    if (submitted === undefined) setSent(true)
    // Without a listener nobody could ever confirm, as in a static preview.
    else if (!onSubmit && !onSubmittedChange) return release()
    // Neither a plain return nor a settled promise proves that the parent has
    // recorded the answer. It may be about to, so only `submitted` counts.
    else if (!wasSent.current) setStage('sent')
    onSubmittedChange?.(true)
  }
  const saved = value && submitted !== undefined ? value : (reply ?? value ?? defaultValue)
  const values = delivered ? saved : answer
  const needsAnswer =
    !delivered &&
    (!multiple || !enabled.length) &&
    required &&
    !answer.length &&
    !invalid &&
    !disabled &&
    (enabled.length > 0 || allowOther)
  const requiredMessage = t('请选择一个回答', 'Choose an answer')
  const collisionMessage = t('请直接选择已有选项', 'Choose the existing option instead')
  const otherHint = t('其他', 'Other')
  const chooseOther = () => {
    if (!invalid && includesOther) void submit(answer)
    else otherInput.current?.focus()
  }
  return (
    <fieldset
      {...aria}
      className={cx('au-choices', 'au-question', className)}
      data-size={currentSize}
      ref={host}
      form={form}
      disabled={disabled}
      aria-busy={busy && !delivered}
      aria-invalid={needsAnswer && showValidation ? true : aria['aria-invalid']}
      aria-describedby={
        needsAnswer && showValidation
          ? [aria['aria-describedby'], validationId].filter(Boolean).join(' ')
          : aria['aria-describedby']
      }
    >
      <legend>{question}</legend>
      {/* Action buttons do not participate in HTML validation. This unnamed
          sentinel contributes no form data and redirects focus to the prompt. */}
      {needsAnswer && (
        <input
          hidden
          type="checkbox"
          tabIndex={-1}
          form={form}
          required
          onInvalid={(event) => {
            event.preventDefault()
            setShowValidation(true)
            host.current
              ?.querySelector<HTMLElement>('.au-choice-card:enabled, .au-other-row input:enabled')
              ?.focus()
          }}
        />
      )}
      {needsAnswer && showValidation && (
        <small id={validationId} role="alert">
          {requiredMessage}
        </small>
      )}
      {name &&
        values.map((v) => (
          <input type="hidden" key={v} name={name} value={v} form={form} disabled={disabled} />
        ))}
      {delivered ? (
        <div tabIndex={-1} ref={summary} role="status" className="au-answer">
          <Icon name="check" size={17} />
          <span>{t('已回答', 'Answered')}</span>
          <strong>
            {saved.map((v) => options.find((o) => o.value === v)?.label ?? v).join(t('、', ', ')) ||
              t('已跳过', 'Skipped')}
          </strong>
        </div>
      ) : (
        <>
          <div className="au-choice-toolbar">
            <small aria-live="polite">
              {unconfirmed
                ? t(
                    '还没收到结果。重新选择会再提交一次。',
                    'No result yet. Choosing again sends another answer.',
                  )
                : overdue
                  ? t('还在等待结果…', 'Still waiting for a result…')
                  : busy
                    ? t('正在提交…', 'Sending…')
                    : multiple
                      ? t('可多选，确认后提交', 'Select one or more, then confirm')
                      : t('点选即可回答', 'Choose one to answer')}
            </small>
            {unconfirmed && (
              <Button size="small" variant="text" onClick={again}>
                {t('重新选择', 'Choose again')}
              </Button>
            )}
            {multiple && Number.isFinite(limit) && (
              <small aria-live="polite">
                {t('已选', 'Selected')} {number(count)} / {number(limit)}
              </small>
            )}
          </div>
          <div className="au-choice-grid">
            {options.map((option) => {
              const checked = known.includes(option.value)
              const off = !!(locked || option.disabled || (multiple && limited && !checked))
              return multiple ? (
                <label
                  key={option.value}
                  className="au-choice-card au-choice-row"
                  data-selected={checked}
                  data-disabled={off}
                >
                  <input
                    type="checkbox"
                    form={form}
                    value={option.value}
                    checked={checked}
                    disabled={off}
                    ref={(el) => {
                      if (el) {
                        el.defaultChecked =
                          value !== undefined || (!allowReselect && busy)
                            ? checked
                            : defaultValue.includes(option.value)
                        el.setCustomValidity(
                          !count && required && option === enabled[0]
                            ? t('请选择一个回答', 'Choose an answer')
                            : '',
                        )
                      }
                    }}
                    onChange={() =>
                      update([
                        ...toggle(known, option.value),
                        ...(includesOther && !invalid ? [other] : []),
                      ])
                    }
                  />
                  <Label option={option} />
                </label>
              ) : (
                <button
                  key={option.value}
                  type="button"
                  className="au-choice-card au-choice-row"
                  disabled={off}
                  data-selected={checked}
                  data-disabled={off}
                  aria-pressed={checked}
                  onClick={() => {
                    update([option.value])
                    void submit([option.value])
                  }}
                >
                  <Label option={option} />
                  <Icon size={16} name="arrow" />
                </button>
              )
            })}
          </div>
          {allowOther && (
            <div className="au-other-row">
              <Input
                ref={(node) => {
                  otherInput.current = node
                  node?.setCustomValidity(invalid ? collisionMessage : '')
                }}
                value={other}
                aria-label={otherHint}
                placeholder={otherPlaceholder ?? t('其他，请输入', 'Other, please specify')}
                onChange={(e) => {
                  const text = e.currentTarget.value
                  if (text.trim() && options.some((option) => option.value === text.trim())) {
                    setCollision(text)
                    return
                  }
                  update([...(multiple ? known : []), ...(text ? [text] : [])])
                }}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229)
                    return
                  e.preventDefault()
                  chooseOther()
                }}
                disabled={locked || (multiple && known.length >= limit)}
                aria-invalid={invalid || undefined}
              />
              {!multiple && (
                <Button
                  size={currentSize}
                  disabled={!includesOther || invalid || locked}
                  onClick={chooseOther}
                >
                  {t('发送', 'Send')}
                </Button>
              )}
            </div>
          )}
          {invalid && <small role="alert">{collisionMessage}</small>}
          {error && <small role="alert">{t('提交失败，请重试', 'Submission failed. Try again.')}</small>}
          {multiple && (
            <Button
              size={currentSize}
              variant="primary"
              loading={busy}
              disabled={locked || invalid || (required && !count)}
              onClick={() => void submit(answer)}
            >
              {submitLabel ?? t('确认选择', 'Confirm selection')}
            </Button>
          )}
        </>
      )}
    </fieldset>
  )
}
