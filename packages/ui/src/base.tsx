import { atBreakpoint, breakpoints, type Breakpoint, type ResponsiveValue } from './responsive'
import {
  forwardRef,
  useState,
  useEffect,
  useRef,
  type HTMLAttributes,
  type ButtonHTMLAttributes,
  type AnchorHTMLAttributes,
  type ReactNode,
  type CSSProperties,
} from 'react'
import { cx, useValue } from './utils'
import { Icon, type IconName } from './icon'
import { useTheme } from './provider'
import { Charm, ElementSeal } from './seal'
import { useCompanionSignal } from './companion-signals'
import { notifyCompanionFrom } from './companion/events'

// Keep the common, non-loading Button path free of observers and effects.
function BusyIndicator({ label }: { label: string }) {
  const ref = useCompanionSignal<HTMLSpanElement>('loading')
  return <span ref={ref} className="au-spinner" role="status" aria-label={label} />
}
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'outline' | 'ghost' | 'danger' | 'solid' | 'soft' | 'dashed' | 'text' | 'link'
  tone?: 'default' | 'success' | 'warning' | 'danger' | 'info'
  size?: 'small' | 'medium' | 'large'
  loading?: boolean
  icon?: ReactNode
  block?: boolean
}
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    tone,
    variant = 'outline',
    size,
    block,
    loading,
    disabled,
    icon,
    className,
    type = 'button',
    children,
    ...rest
  },
  ref,
) {
  const { t, size: defaultSize } = useTheme()
  return (
    <button
      type={type}
      {...rest}
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      data-tone={tone ?? (variant === 'danger' ? 'danger' : 'default')}
      data-variant={variant}
      className={cx(
        'au-button',
        'au-' + (variant === 'solid' || variant === 'danger' ? 'primary' : variant),
        'au-' + (size ?? defaultSize),
        block && 'au-block',
        children == null && 'au-icon-only',
        className,
      )}
    >
      {loading ? <BusyIndicator label={t('加载中', 'Loading')} /> : icon}
      {children}
    </button>
  )
})
export function IconButton({
  name,
  label,
  ...rest
}: Omit<ButtonProps, 'name' | 'icon' | 'children'> & { name: IconName; label: string }) {
  return <Button variant="ghost" {...rest} aria-label={label} icon={<Icon name={name} />} />
}
export function ToggleButton({
  pressed,
  defaultPressed = false,
  onPressedChange,
  onClick,
  ...props
}: ButtonProps & {
  pressed?: boolean
  defaultPressed?: boolean
  onPressedChange?: (pressed: boolean) => void
}) {
  const [active, set] = useValue(pressed, defaultPressed, onPressedChange)
  return (
    <Button
      variant={active ? 'primary' : 'outline'}
      {...props}
      aria-pressed={active}
      onClick={(e) => {
        onClick?.(e)
        if (!e.defaultPrevented) set(!active)
      }}
    />
  )
}
export function CopyButton({
  text,
  onCopy,
  onError,
  children,
  onClick,
  ...props
}: Omit<ButtonProps, 'onCopy' | 'onError'> & {
  text: string
  onCopy?: () => void
  onError?: (error: unknown) => void
}) {
  const { t } = useTheme(),
    [state, set] = useState(0)
  useEffect(() => {
    if (state) {
      const id = setTimeout(() => set(0), 1800)
      return () => clearTimeout(id)
    }
  }, [state])
  return (
    <Button
      size="small"
      icon={<Icon name={state === 1 ? 'check' : 'copy'} size={15} />}
      {...props}
      aria-live="polite"
      onClick={async (event) => {
        onClick?.(event)
        if (event.defaultPrevented) return
        const source = event.currentTarget
        try {
          await navigator.clipboard.writeText(text)
        } catch (e) {
          set(2)
          if (source.isConnected) notifyCompanionFrom(source, 'error')
          onError?.(e)
          return
        }
        set(1)
        if (source.isConnected) notifyCompanionFrom(source, 'copied')
        onCopy?.()
      }}
    >
      {state === 1
        ? t('已复制', 'Copied')
        : state === 2
          ? t('复制失败', 'Copy failed')
          : (children ?? t('复制', 'Copy'))}
    </Button>
  )
}
type Box = HTMLAttributes<HTMLDivElement>
export function ButtonGroup({ className, ...p }: Box) {
  return <div role="group" {...p} className={cx('au-button-group', className)} />
}
export function Typography({
  as: Tag = 'p',
  muted,
  className,
  ...props
}: HTMLAttributes<HTMLElement> & {
  as?: 'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'span' | 'small' | 'strong' | 'blockquote'
  muted?: boolean
}) {
  return <Tag className={cx('au-type', muted && 'au-muted', className)} {...props} />
}
export function Link({ className, target, rel, ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      {...props}
      target={target}
      rel={rel ?? (target === '_blank' ? 'noopener noreferrer' : undefined)}
      className={cx('au-link', className)}
    />
  )
}
export function Kbd({ keys }: { keys: string[] }) {
  return (
    <span className="au-keys">
      {keys.map((key, i) => (
        <kbd key={i}>{key}</kbd>
      ))}
    </span>
  )
}
export interface CardProps extends Omit<Box, 'title'> {
  title?: ReactNode
  extra?: ReactNode
  footer?: ReactNode
  ornament?: boolean
}
export function Card({ title, extra, footer, children, ornament, className, ...p }: CardProps) {
  const { themeId } = useTheme()
  const decorated = ornament ?? themeId !== 'neutral'
  return (
    <div {...p} data-ornament={decorated} className={cx('au-card', className)}>
      {decorated && <i aria-hidden className="au-corners" />}
      {(title != null || extra != null) && (
        <header className="au-card-title">
          {title != null && <h3>{title}</h3>}
          {decorated && <Charm />}
          {extra}
        </header>
      )}
      {children}
      {footer != null && <footer>{footer}</footer>}
    </div>
  )
}
export function Tag({
  color,
  children,
  className,
  onClose,
  style,
  ...p
}: HTMLAttributes<HTMLSpanElement> & { color?: string; onClose?: () => void }) {
  const { t } = useTheme()
  return (
    <span
      {...p}
      className={cx('au-tag', className)}
      style={
        {
          ...style,
          '--au-tag':
            color === 'primary'
              ? 'var(--au-ink)'
              : color === 'success' || color === 'danger'
                ? 'var(--au-' + color + ')'
                : color,
        } as CSSProperties
      }
    >
      {children}
      {onClose && <IconButton label={t('移除', 'Remove')} size="small" name="close" onClick={onClose} />}
    </span>
  )
}
export function Empty({ description, children, className, ...p }: Box & { description?: ReactNode }) {
  const { t } = useTheme()
  const ref = useCompanionSignal<HTMLDivElement>('empty')
  return (
    <div ref={ref} {...p} className={cx('au-empty', className)}>
      <ElementSeal size={46} />
      <p>{description ?? t('暂无数据', 'No data')}</p>
      {children}
    </div>
  )
}
type Layout = Box & { gap?: CSSProperties['gap'] }
export function Flex({
  direction,
  align,
  justify,
  wrap,
  gap = 12,
  style,
  ...p
}: Layout & {
  direction?: CSSProperties['flexDirection']
  align?: CSSProperties['alignItems']
  justify?: CSSProperties['justifyContent']
  wrap?: boolean
}) {
  return (
    <div
      {...p}
      style={{
        display: 'flex',
        flexDirection: direction,
        alignItems: align,
        justifyContent: justify,
        flexWrap: wrap ? 'wrap' : undefined,
        gap,
        ...style,
      }}
    />
  )
}
type Tracks = number | string
export type GridProps = Layout & { columns?: Tracks | ResponsiveValue<Tracks> }
const tracks = (columns: Tracks) =>
  typeof columns === 'number' ? 'repeat(' + Math.max(1, Math.floor(columns)) + ',minmax(0,1fr))' : columns
export function Grid({ columns = 2, gap = 16, style, className, ...p }: GridProps) {
  // Breakpoints travel as variables and a media query picks one. The server
  // response and the first paint then already have the right column count.
  const responsive = typeof columns === 'object'
  const template = responsive
    ? Object.fromEntries(
        (Object.keys(breakpoints) as Breakpoint[]).map((bp) => [
          '--au-cols-' + bp,
          tracks(atBreakpoint(columns, bp, 1)),
        ]),
      )
    : { gridTemplateColumns: tracks(columns) }
  return (
    <div
      {...p}
      className={cx(responsive && 'au-grid', className) || undefined}
      style={{ display: 'grid', ...template, gap, ...style }}
    />
  )
}
export function Stack({ gap = 12, ...p }: Layout) {
  return <Flex gap={gap} direction="column" {...p} />
}
export function Space({ gap = 8, style, ...p }: Layout) {
  return <Flex wrap align="center" gap={gap} style={{ display: 'inline-flex', ...style }} {...p} />
}
export function Divider({ children, vertical, className, ...p }: Box & { vertical?: boolean }) {
  return (
    <div
      {...p}
      role="separator"
      aria-orientation={vertical ? 'vertical' : 'horizontal'}
      className={cx('au-divider', vertical && 'au-vertical', className)}
    >
      {children}
    </div>
  )
}
export function Container({
  maxWidth = 1200,
  style,
  ...p
}: Box & { maxWidth?: CSSProperties['maxWidth'] }) {
  return <div {...p} style={{ maxWidth, paddingInline: 16, marginInline: 'auto', ...style }} />
}
export function AspectRatio({ ratio = 16 / 9, style, ...p }: Box & { ratio?: number }) {
  return <div {...p} style={{ aspectRatio: ratio, overflow: 'hidden', ...style }} />
}
export function Splitter({
  first,
  second,
  value,
  defaultValue = 42,
  onChange,
  min = 10,
  max = 90,
}: {
  first: ReactNode
  second: ReactNode
  value?: number
  defaultValue?: number
  onChange?: (v: number) => void
  min?: number
  max?: number
}) {
  const [pos, set] = useValue(value, defaultValue, onChange),
    ref = useRef<HTMLDivElement>(null),
    { t, dir } = useTheme()
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v)))
  return (
    <div
      className="au-splitter"
      ref={ref}
      style={{ gridTemplateColumns: clamp(pos) + 'fr 12px ' + (100 - clamp(pos)) + 'fr' }}
    >
      <div>{first}</div>
      <span
        tabIndex={0}
        role="separator"
        aria-label={t('调整分栏', 'Resize panels')}
        aria-orientation="vertical"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={clamp(pos)}
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
          const b = ref.current!.getBoundingClientRect()
          set(clamp(((dir === 'rtl' ? b.right - e.clientX : e.clientX - b.left) / b.width) * 100))
        }}
        onKeyDown={(e) => {
          if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
            e.preventDefault()
            set(
              e.key === 'Home'
                ? min
                : e.key === 'End'
                  ? max
                  : clamp(pos + (e.key === 'ArrowRight' ? 1 : -1) * (dir === 'rtl' ? -2 : 2)),
            )
          }
        }}
      />
      <div>{second}</div>
    </div>
  )
}
