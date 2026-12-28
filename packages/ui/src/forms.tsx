import {
  cloneElement,
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type AriaAttributes,
  type RefObject,
  type ForwardedRef,
  type FormHTMLAttributes,
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react'
export * from './picker'
import { Button, IconButton } from './base'
import { notifyCompanionFrom } from './companion/events'
import { useFormReset } from './form-reset'
import { Icon } from './icon'
import { useTheme } from './provider'
import { cx, type Control, type Option } from './utils'

function useControlRef<T extends HTMLElement>(ref: ForwardedRef<T>) {
  const field = useRef<T | null>(null)
  const assign = useCallback(
    (el: T | null) => {
      field.current = el
      if (typeof ref === 'function') {
        const dispose: unknown = ref(el)
        if (typeof dispose === 'function')
          return () => {
            field.current = null
            dispose()
          }
      } else if (ref) (ref as { current: T | null }).current = el
    },
    [ref],
  )

  return [field, assign] as const
}
// Reset uses defaultChecked/defaultSelected, even on controlled inputs.
// Mirror the latest controlled value without changing uncontrolled defaults.
function useCheckedDefault(ref: RefObject<HTMLInputElement | null>, checked?: boolean) {
  useEffect(() => {
    if (ref.current && checked !== undefined) ref.current.defaultChecked = checked
  }, [checked, ref])
}
function useRadioDefaults(ref: RefObject<HTMLElement | null>, baseline: string | undefined) {
  useEffect(() => {
    ref.current?.querySelectorAll<HTMLInputElement>('input[type=radio]').forEach((r) => {
      // Even when the React value stays unchanged, a disabled default must not
      // become checked again on reset and satisfy a required group.
      const initial = r.value === baseline
      if (r.defaultChecked !== initial) r.defaultChecked = initial
    })
  })
}
type Compound = Pick<
  AriaAttributes,
  'aria-label' | 'aria-labelledby' | 'aria-describedby' | 'aria-invalid'
> & {
  id?: string
  name?: string
  form?: string
  disabled?: boolean
  required?: boolean
  className?: string
}

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: 'small' | 'medium' | 'large' | number
  invalid?: boolean
}
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { invalid, className, size, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      size={typeof size === 'number' ? size : undefined}
      data-size={typeof size === 'string' ? size : undefined}
      aria-invalid={invalid}
      {...props}
      className={cx('au-input', className)}
    />
  )
})
export const TextArea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function TextArea({ className, ...p }, ref) {
    return <textarea rows={4} ref={ref} {...p} className={cx('au-input', className)} />
  },
)
export function PasswordInput({ className, ...p }: Omit<InputProps, 'type'>) {
  const [show, set] = useState(false),
    { t } = useTheme(),
    ref = useRef<HTMLInputElement>(null)
  useFormReset(ref, () => set(false), p.form)
  return (
    <span data-au-sensitive="" className={cx('au-inline-input', className)}>
      <Input ref={ref} autoComplete="current-password" {...p} type={show ? 'text' : 'password'} />
      <IconButton
        disabled={p.disabled}
        name="eye"
        aria-pressed={show}
        label={show ? t('隐藏密码', 'Hide password') : t('显示密码', 'Show password')}
        onClick={() => set(!show)}
      />
    </span>
  )
}
export function SearchInput({
  onSearch,
  className,
  onKeyDown,
  ...p
}: Omit<InputProps, 'type'> & { onSearch?: (value: string) => void }) {
  const ref = useRef<HTMLInputElement>(null),
    { t } = useTheme()
  return (
    <span className={cx('au-inline-input au-search', className)}>
      <IconButton
        disabled={p.disabled}
        name="search"
        label={t('搜索', 'Search')}
        onClick={() => {
          ref.current?.focus()
          onSearch?.(ref.current?.value ?? '')
        }}
      />
      <Input
        type="search"
        aria-label={t('搜索', 'Search')}
        {...p}
        ref={ref}
        onKeyDown={(e) => {
          onKeyDown?.(e)
          if (
            e.key === 'Enter' &&
            !e.nativeEvent.isComposing &&
            e.nativeEvent.keyCode !== 229 &&
            onSearch &&
            !e.defaultPrevented
          ) {
            e.preventDefault()
            onSearch(e.currentTarget.value)
          }
        }}
      />
    </span>
  )
}
type Bound<T> = Omit<InputProps, 'type' | 'value' | 'defaultValue' | 'onChange' | 'children'> & Control<T>
export function InputNumber({ value, defaultValue, onChange, ...props }: Bound<number | null>) {
  return (
    <Input
      {...props}
      type="number"
      value={value === undefined ? undefined : (value ?? '')}
      defaultValue={value === undefined ? (defaultValue ?? undefined) : undefined}
      onChange={(e) => {
        const n = e.currentTarget.valueAsNumber
        onChange?.(Number.isFinite(n) ? n : null)
      }}
    />
  )
}
export const Checkbox = forwardRef<
  HTMLInputElement,
  Omit<InputProps, 'type'> & { indeterminate?: boolean }
>(function Checkbox({ indeterminate, invalid, children, className, onChange, size, ...props }, ref) {
  const [field, assign] = useControlRef(ref)
  useCheckedDefault(field, props.checked)
  const update = () => {
    if (field.current) field.current.indeterminate = !!indeterminate
  }
  useEffect(update, [indeterminate, field])
  useFormReset(field, update, props.form)
  return (
    <label className={cx('au-check', className)} data-size={size}>
      <input
        aria-invalid={invalid}
        {...props}
        ref={assign}
        type="checkbox"
        aria-checked={indeterminate ? 'mixed' : props['aria-checked']}
        onChange={(e) => {
          if (indeterminate) e.currentTarget.indeterminate = true
          onChange?.(e)
        }}
      />
      {children}
    </label>
  )
})
type Options = Compound & { options: readonly Option[] }
export function RadioGroup({
  value,
  defaultValue,
  onChange,
  name,
  disabled,
  required,
  form,
  options,
  className,
  ...p
}: Options & Control<string>) {
  const id = useId(),
    ref = useRef<HTMLDivElement>(null)
  const [v, setLocal] = useState(defaultValue)
  const current = value ?? v
  useFormReset(ref, () => setLocal(defaultValue), form)
  useRadioDefaults(ref, options.find((o) => o.value === (value ?? defaultValue) && !o.disabled)?.value)
  return (
    <div
      role="radiogroup"
      {...p}
      ref={ref}
      aria-required={required}
      className={cx('au-radios', className)}
    >
      {options.map((o) => (
        <label className="au-check" key={o.value}>
          <input
            type="radio"
            form={form}
            required={required}
            name={name ?? id}
            checked={!o.disabled && o.value === current}
            value={o.value}
            onChange={() => {
              if (value === undefined) setLocal(o.value)
              onChange?.(o.value)
            }}
            disabled={disabled || o.disabled}
          />
          {o.label}
        </label>
      ))}
    </div>
  )
}
export function Switch({
  checked,
  defaultChecked = false,
  onChange,
  children,
  className,
  invalid,
  size,
  ...p
}: Omit<InputProps, 'onChange' | 'type'> & {
  onChange?: (v: boolean) => void
}) {
  const ref = useRef<HTMLInputElement>(null)
  useCheckedDefault(ref, checked)
  return (
    <label data-size={size} className={cx('au-check', className)}>
      <input
        aria-invalid={invalid}
        {...p}
        type="checkbox"
        ref={ref}
        className="au-switch"
        role="switch"
        checked={checked}
        defaultChecked={checked === undefined ? defaultChecked : undefined}
        onChange={(e) => onChange?.(e.target.checked)}
      />
      {children}
    </label>
  )
}
export function AutoComplete({
  options,
  defaultValue,
  value,
  onChange,
  ...p
}: Bound<string> & { options: readonly string[] }) {
  const id = useId()
  return (
    <>
      <Input
        {...p}
        list={id}
        autoComplete="off"
        value={value}
        defaultValue={value === undefined ? defaultValue : undefined}
        onChange={(e) => onChange?.(e.target.value)}
      />
      <datalist id={id}>
        {options.map((o) => (
          <option value={o} key={o} />
        ))}
      </datalist>
    </>
  )
}
export function Slider({
  value,
  defaultValue,
  onChange,
  min = 0,
  max = 100,
  className,
  invalid,
  size,
  ...p
}: Bound<number>) {
  return (
    <input
      aria-invalid={invalid}
      {...p}
      className={cx('au-slider', className)}
      data-size={size}
      min={min}
      max={max}
      value={value}
      defaultValue={value === undefined ? (defaultValue ?? Number(min)) : undefined}
      type="range"
      onChange={(e) => onChange?.(e.target.valueAsNumber)}
    />
  )
}
export function Rate({
  value,
  defaultValue = 0,
  onChange,
  max = 5,
  disabled,
  name,
  form,
  required,
  className,
  'aria-label': label,
  ...p
}: Control<number> & Compound & { max?: number }) {
  const [local, setLocal] = useState(defaultValue),
    { t, number } = useTheme(),
    id = useId(),
    ref = useRef<HTMLSpanElement>(null)
  const v = value ?? local
  useFormReset(ref, () => setLocal(defaultValue), form)
  useRadioDefaults(ref, String(value ?? defaultValue))
  return (
    <span
      {...p}
      ref={ref}
      className={cx('au-rate', className)}
      role="radiogroup"
      aria-required={required}
      aria-label={label ?? t('评分', 'Rating')}
    >
      {Array.from({ length: Math.min(50, Math.max(1, max)) }, (_, i) => (
        <label key={i}>
          <input
            type="radio"
            form={form}
            required={required}
            disabled={disabled}
            checked={v === i + 1}
            onChange={() => {
              if (value === undefined) setLocal(i + 1)
              onChange?.(i + 1)
            }}
            name={name ?? id}
            value={i + 1}
            aria-label={number(i + 1)}
          />
          <Icon size={23} name="star" fill={i < v ? 'currentColor' : 'none'} />
        </label>
      ))}
    </span>
  )
}
function NativePicker({
  type,
  value,
  defaultValue,
  onChange,
  ...p
}: Bound<string> & { type: 'date' | 'time' | 'color' }) {
  return (
    <Input
      {...p}
      type={type}
      value={value}
      defaultValue={value === undefined ? defaultValue : undefined}
      onChange={(e) => onChange?.(e.target.value)}
    />
  )
}
export function DatePicker(p: Bound<string>) {
  return <NativePicker {...p} type="date" />
}
export function TimePicker(p: Bound<string>) {
  return <NativePicker {...p} type="time" />
}
export function ColorPicker(p: Bound<string>) {
  return <NativePicker {...p} type="color" />
}
export type DateRangePickerProps = Control<[string, string]> &
  Omit<Compound, 'name'> & {
    name?: string | readonly [string, string]
    min?: string
    max?: string
  }
export function DateRangePicker({
  value,
  defaultValue,
  onChange,
  min,
  max,
  disabled,
  id,
  name,
  required,
  form,
  className,
  ...aria
}: DateRangePickerProps) {
  const [local, setLocal] = useState<[string, string]>(defaultValue ?? ['', '']),
    { t } = useTheme(),
    ref = useRef<HTMLSpanElement>(null)
  useFormReset(ref, () => setLocal(defaultValue ?? ['', '']), form)
  const v = value ?? local
  function change(next: [string, string]) {
    if (value === undefined) setLocal(next)
    onChange?.(next)
  }
  const names = typeof name === 'string' ? [name, name] : name
  const maxStart = v[1] && (!max || v[1] < max) ? v[1] : max
  const minEnd = v[0] && (!min || v[0] > min) ? v[0] : min
  const shared = {
    form,
    disabled,
    required,
    'aria-describedby': aria['aria-describedby'],
    'aria-invalid': aria['aria-invalid'],
  }
  return (
    <span role="group" ref={ref} {...aria} className={cx('au-range', className)}>
      <DatePicker
        {...shared}
        id={id}
        name={names?.[0]}
        aria-label={t('开始日期', 'Start date')}
        min={min}
        max={maxStart}
        value={v[0]}
        onChange={(s) => change([s, v[1]])}
      />
      –
      <DatePicker
        {...shared}
        name={names?.[1]}
        aria-label={t('结束日期', 'End date')}
        min={minEnd}
        max={max}
        value={v[1]}
        onChange={(s) => change([v[0], s])}
      />
    </span>
  )
}
// 5000000 and 5 * 1024 * 1024 both read as 5 MB, the way people write a limit.
function readableSize(
  bytes: number,
  number: (value: number, options?: Intl.NumberFormatOptions) => string,
) {
  const base = bytes % 1024 ? 1000 : 1024
  let step = 0
  while (bytes >= base && step < 3) {
    bytes /= base
    step++
  }
  return number(bytes, { maximumFractionDigits: 1 }) + ' ' + ['B', 'KB', 'MB', 'GB'][step]
}
export function Upload({
  accept,
  multiple,
  disabled,
  name,
  onChange,
  children,
  maxSize,
  onReject,
  form,
  className,
  id,
  required,
  ...aria
}: Compound & {
  accept?: string
  multiple?: boolean
  onChange?: (files: File[]) => void
  children?: ReactNode
  /** Largest size of one file in bytes. A larger file refuses the whole selection and says so. */
  maxSize?: number
  /** Called for each file above maxSize. */
  onReject?: (f: File) => void
}) {
  const { t, number } = useTheme(),
    [files, set] = useState<File[]>([]),
    [refused, refuse] = useState<{ names: string[]; total: number; cleared: boolean } | null>(null),
    attempts = useRef(0),
    ref = useRef<HTMLInputElement>(null),
    notice = useId()
  useFormReset(
    ref,
    () => {
      set([])
      refuse(null)
    },
    form,
  )
  const more = refused ? refused.names.length - 3 : 0
  return (
    <div className={cx('au-upload', className)}>
      <input
        id={id}
        form={form}
        required={required}
        type="file"
        tabIndex={-1}
        aria-label={t('选择文件', 'Choose files')}
        {...aria}
        style={{
          position: 'absolute',
          width: 1,
          height: 1,
          opacity: 0,
          pointerEvents: 'none',
        }}
        name={name}
        ref={ref}
        disabled={disabled}
        accept={accept}
        multiple={multiple}
        onChange={(e) => {
          const input = e.currentTarget
          const chosen = Array.from(input.files ?? [])
          const large = chosen.filter((f) => maxSize != null && f.size > maxSize)
          attempts.current++
          if (large.length) {
            notifyCompanionFrom(input, 'warning')
            input.value = ''
            set([])
            refuse({
              names: large.map((f) => f.name),
              total: chosen.length,
              cleared: files.length > 0,
            })
            for (const f of large) onReject?.(f)
            onChange?.([])
            return
          }
          refuse(null)
          set(chosen)
          onChange?.(chosen)
        }}
      />
      <Button
        {...aria}
        aria-describedby={
          [aria['aria-describedby'], refused && notice].filter(Boolean).join(' ') || undefined
        }
        icon={<Icon name="upload" />}
        disabled={disabled}
        onClick={() => ref.current?.click()}
      >
        {children ?? t('选择文件', 'Choose files')}
      </Button>
      <span aria-live="polite">{files.map((f) => f.name).join(', ')}</span>
      {files.length > 0 && (
        <IconButton
          name="close"
          disabled={disabled}
          label={t('清空文件', 'Clear files')}
          onClick={() => {
            if (ref.current) ref.current.value = ''
            set([])
            onChange?.([])
          }}
        />
      )}
      {refused && maxSize != null && (
        // A new key, so that repeating the same choice is announced again.
        <p role="alert" id={notice} key={attempts.current}>
          {refused.names.slice(0, 3).join(t('、', ', '))}
          {more > 0
            ? t(' 和另外 ', ' and ') + number(more) + t(' 个文件都超过 ', ' more are over ')
            : refused.names.length > 1
              ? t(' 都超过 ', ' are over ')
              : t(' 超过 ', ' is over ')}
          {readableSize(maxSize, number)}
          {refused.total > 1
            ? t('，这次选的 ', '. None of the ') +
              number(refused.total) +
              t(' 个文件都没有选上，请重新选择。', ' files were added. Choose again.')
            : t('，没有选上，请换一个文件。', '. It was not added. Choose another file.')}
          {refused.cleared && t('之前选的也已清空。', ' The earlier selection was cleared.')}
        </p>
      )}
    </div>
  )
}
export function Form({
  onFinish,
  onSubmit,
  className,
  ...p
}: FormHTMLAttributes<HTMLFormElement> & {
  onFinish?: (data: FormData) => void
}) {
  return (
    <form
      {...p}
      className={cx('au-form', className)}
      onSubmit={(e) => {
        onSubmit?.(e)
        if (onFinish && !e.defaultPrevented) {
          e.preventDefault()
          onFinish(new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter ?? undefined))
        }
      }}
    />
  )
}
export function Field({
  label,
  children,
  error,
  hint,
  required,
}: {
  label: ReactNode
  children: ReactElement<Compound>
  error?: ReactNode
  hint?: ReactNode
  required?: boolean
}) {
  const uid = useId(),
    id = children.props.id ?? uid,
    labelId = uid + '-label'
  const marker = required ?? children.props.required
  const described =
    [children.props['aria-describedby'], error || hint ? uid + '-msg' : null].filter(Boolean).join(' ') ||
    undefined
  return (
    <div className="au-field">
      <label id={labelId} htmlFor={id}>
        {label}
        {marker && <span aria-hidden="true"> *</span>}
      </label>
      {cloneElement(children, {
        id,
        required: marker,
        'aria-labelledby':
          children.props['aria-labelledby'] ?? (children.props['aria-label'] ? undefined : labelId),
        'aria-invalid': error ? true : children.props['aria-invalid'],
        'aria-describedby': described,
      })}
      {(error || hint) && (
        <small id={uid + '-msg'} role={error ? 'alert' : undefined}>
          {error || hint}
        </small>
      )}
    </div>
  )
}
export function Transfer({
  options,
  value,
  defaultValue,
  onChange,
  disabled,
  form,
  name,
  id,
  required,
  className,
  ...aria
}: Options & Control<string[]>) {
  const [local, setLocal] = useState<string[]>(defaultValue ?? []),
    { t, dir } = useTheme()
  const [from, pickFrom] = useState<string[]>([]),
    [to, pickTo] = useState<string[]>([])
  const ref = useRef<HTMLDivElement>(null),
    choices = useRef<HTMLSelectElement>(null)
  useFormReset(
    ref,
    () => {
      setLocal(defaultValue ?? [])
      pickFrom([])
      pickTo([])
    },
    form,
  )
  const v = value ?? local
  function change(next: string[]) {
    if (value === undefined) setLocal(next)
    onChange?.(next)
  }
  const movable = new Set(options.filter((o) => !o.disabled).map((o) => o.value)),
    picked = new Set(v)
  const left = from.filter((k) => !picked.has(k) && movable.has(k)),
    right = to.filter((k) => picked.has(k) && movable.has(k))
  const submitted = Array.from(picked).filter((k) => movable.has(k))
  useEffect(() => {
    choices.current?.setCustomValidity(
      required && !submitted.length ? t('请至少选择一项', 'Select at least one item') : '',
    )
  }, [t, required, submitted.length])
  return (
    <div {...aria} role="group" ref={ref} className={cx('au-transfer', className)}>
      <select
        id={id}
        ref={choices}
        multiple
        form={form}
        className="au-input au-multiple"
        aria-label={t('可选', 'Available')}
        aria-describedby={aria['aria-describedby']}
        aria-invalid={aria['aria-invalid']}
        aria-required={required}
        disabled={disabled}
        value={left}
        onChange={(e) => pickFrom(Array.from(e.currentTarget.selectedOptions, (o) => o.value))}
      >
        {options
          .filter((o) => !picked.has(o.value))
          .map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          ))}
      </select>
      <div>
        <IconButton
          name={dir === 'rtl' ? 'left' : 'right'}
          label={t('移入', 'Add selected')}
          disabled={disabled || !left.length}
          onClick={() => {
            change(v.concat(left))
            pickFrom([])
          }}
        />
        <IconButton
          name={dir === 'rtl' ? 'right' : 'left'}
          label={t('移出', 'Remove selected')}
          disabled={disabled || !right.length}
          onClick={() => {
            change(v.filter((k) => !right.includes(k)))
            pickTo([])
          }}
        />
      </div>
      <select
        multiple
        className="au-input au-multiple"
        aria-label={t('已选', 'Selected')}
        form={form}
        disabled={disabled}
        value={right}
        onChange={(e) => pickTo(Array.from(e.currentTarget.selectedOptions, (o) => o.value))}
      >
        {options
          .filter((o) => picked.has(o.value))
          .map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          ))}
      </select>
      {name &&
        submitted.map((k) => (
          <input type="hidden" name={name} key={k} value={k} disabled={disabled} form={form} />
        ))}
    </div>
  )
}
export function OtpInput({
  value,
  defaultValue,
  onChange,
  length = 6,
  onComplete,
  className,
  ...p
}: Bound<string> & { length?: number; onComplete?: (code: string) => void }) {
  const { t } = useTheme(),
    ref = useRef<HTMLInputElement>(null)
  const [local, setLocal] = useState(defaultValue ?? '')
  useFormReset(ref, () => setLocal(defaultValue ?? ''), p.form)
  const v = value ?? local
  length = Number.isFinite(length) ? Math.max(1, Math.floor(length)) : 6
  return (
    <Input
      ref={ref}
      aria-label={t('验证码', 'Verification code')}
      autoComplete="one-time-code"
      inputMode="numeric"
      {...p}
      pattern={'[0-9]{' + length + '}'}
      className={cx('au-otp', className)}
      value={v}
      onChange={(e) => {
        const code = e.target.value.replace(/[^0-9]/g, '').slice(0, length)
        if (value === undefined) setLocal(code)
        onChange?.(code)
        if (code.length === length && code !== v) onComplete?.(code)
      }}
    />
  )
}
