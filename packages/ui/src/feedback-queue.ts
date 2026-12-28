import type { ReactElement } from 'react'
import type { AlertProps } from './feedback'

export interface NotificationOptions extends AlertProps {
  /** Supplying an existing key replaces that notice without changing its position. */
  key?: string
  /** Defaults to a corner notification. Use toast for a centred update. */
  kind?: 'notification' | 'toast'
  /** Milliseconds, or zero to keep the notice until dismissed. */
  duration?: number
}
export type NotificationUpdate = Partial<Omit<NotificationOptions, 'key'>>

export interface UseNotificationOptions {
  /** Includes notices waiting for room. Defaults to 5. Finite values are truncated and clamped to 1–100. */
  maxCount?: number
}

export interface NotificationApi {
  /** Render once inside the intended ThemeProvider. */
  readonly holder: ReactElement
  /** Returns the supplied key or a generated key owned by this hook. */
  open(options: NotificationOptions): string
  /** Patch an existing notice. Unknown keys are ignored. */
  update(key: string, patch: NotificationUpdate): void
  close(key: string): void
  closeAll(): void
}

interface Entry {
  key: string
  serial: number
  options: Omit<NotificationOptions, 'key'>
}

const limit = (n: number) => (Number.isFinite(n) ? Math.max(1, Math.min(100, Math.trunc(n))) : 5)

// One store per hook. Only its holder subscribes, so updates from a stream
// don't rerender the calling workspace. Timers live in the rendered notices.
export function createNoticeQueue(prefix: string, maxCount: number) {
  let capacity = limit(maxCount)
  let entries: Entry[] = []
  let serial = 0
  let active = true
  const listeners = new Set<() => void>()

  function publish(next: Entry[], removed: Entry[] = []) {
    // Commit before notifying: an onClose handler can safely reuse the key.
    entries = next
    listeners.forEach((notify) => notify())
    for (const entry of removed) entry.options.onClose?.()
  }

  function trim(next: Entry[]) {
    const extra = next.length - capacity
    if (extra > 0) publish(next.slice(extra), next.slice(0, extra))
    else publish(next)
  }

  function open({ key, ...options }: NotificationOptions) {
    if (key === undefined) {
      do {
        key = prefix + '-' + ++serial
      } while (entries.some((entry) => entry.key === key))
    }
    if (!active) return key
    const existing = entries.find((entry) => entry.key === key)
    if (existing) publish(entries.map((entry) => (entry === existing ? { ...entry, options } : entry)))
    else trim([...entries, { key, serial: ++serial, options }])
    return key
  }

  function update(key: string, patch: NotificationUpdate) {
    const old = entries.find((entry) => entry.key === key)
    if (active && old) open({ ...old.options, ...patch, key })
  }

  function dismiss(key: string, instance?: number) {
    const old = entries.find((entry) => entry.key === key)
    if (!active || !old || (instance !== undefined && old.serial !== instance)) return
    publish(
      entries.filter((entry) => entry !== old),
      [old],
    )
  }

  return {
    commands: {
      open,
      update,
      close: (key: string) => dismiss(key),
      closeAll: () => {
        if (active && entries.length) publish([], entries)
      },
    },
    dismiss,
    read: () => entries,
    subscribe(notify: () => void) {
      listeners.add(notify)
      return () => {
        listeners.delete(notify)
      }
    },
    resize(count: number) {
      capacity = limit(count)
      if (entries.length > capacity) trim(entries)
    },
    mount() {
      active = true
      return () => {
        active = false
        // Disposing the owner is not a user dismissal.
        if (entries.length) publish([])
      }
    },
  }
}
