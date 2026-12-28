import type { CSSProperties, ReactNode } from 'react'
export { useValue as useChoice } from '../utils'

export interface SpecialtyProps {
  /** Additional styling hook. */
  className?: string
  style?: CSSProperties
  id?: string
}

export interface ChoiceItem {
  id: string
  title: string
  description?: ReactNode
  icon?: ReactNode
  disabled?: boolean
}

export function classes(base: string, props: SpecialtyProps) {
  return {
    className: ['au-x', base, props.className].filter(Boolean).join(' '),
    style: props.style,
    id: props.id,
  }
}

export function safeUrl(raw?: string) {
  if (!raw || !raw.trim()) return undefined
  try {
    const { protocol } = new URL(raw, 'https://example.invalid/')
    return protocol === 'https:' || protocol === 'http:' ? raw : undefined
  } catch {
    return undefined
  }
}

export const percent = (value: number, max: number) =>
  max > 0 && Number.isFinite(value) ? Math.min(100, Math.max(0, (value / max) * 100)) : 0
