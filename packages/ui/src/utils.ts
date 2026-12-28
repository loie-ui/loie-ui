import { useState } from 'react'
export function useValue<T>(
  value: T | undefined,
  initial: T,
  onChange?: (v: T) => void,
): [T, (v: T) => void] {
  const [local, setLocal] = useState(initial)
  return [
    value === undefined ? local : value,
    (v: T) => {
      if (value === undefined) setLocal(v)
      onChange?.(v)
    },
  ]
}
export const cx = (...xs: (string | false | undefined | null)[]) => xs.filter(Boolean).join(' ')
export type Control<T> = { value?: T; defaultValue?: T; onChange?: (value: T) => void }
export type Option = { label: string; value: string; disabled?: boolean }
