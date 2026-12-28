import { useEffect, useRef, type RefObject } from 'react'

/** Keep composite controls aligned with their owning native form, including form="id". */
export function useFormReset(
  ref: RefObject<HTMLElement | null>,
  reset: () => void,
  formId?: string,
  enabled = true,
) {
  const latest = useRef(reset)
  useEffect(() => {
    latest.current = reset
  })
  useEffect(() => {
    const field = ref.current
    if (!field || !enabled) return
    const doc = field.ownerDocument
    const form =
      'form' in field ? field.form : formId ? doc.getElementById(formId) : field.closest('form')
    if (!doc.defaultView || !(form instanceof doc.defaultView.HTMLFormElement)) return
    let active = true
    const timers = new Set<ReturnType<typeof setTimeout>>()
    const listener = (event: Event) => {
      const restore = () => {
        if (active && !event.defaultPrevented) latest.current()
      }
      queueMicrotask(() => {
        if (!active || event.defaultPrevented) return
        // A scripted reset has finished by this point. A reset button can run
        // microtasks *between* listeners, before a React onReset cancels it.
        if (event.eventPhase === Event.NONE) return restore()
        const timer = setTimeout(() => {
          timers.delete(timer)
          restore()
        }, 0)
        timers.add(timer)
      })
    }
    form.addEventListener('reset', listener)
    return () => {
      active = false
      form.removeEventListener('reset', listener)
      timers.forEach((timer) => clearTimeout(timer))
    }
  }, [ref, formId, enabled])
}
