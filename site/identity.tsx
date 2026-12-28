import { useTheme } from '@loie-ui/react'

/** Use the approved ribbon and button artwork on both light and dark surfaces. */
export function LoieMark() {
  const { resolvedMode } = useTheme()
  return (
    <picture className="loie-mark" aria-hidden="true">
      <source media="(max-width:410px)" srcSet="./branding/loie-mini.svg" />
      <img
        alt=""
        width={44}
        height={44}
        src={'./branding/loie' + (resolvedMode === 'dark' ? '-dark' : '') + '.svg'}
      />
    </picture>
  )
}
