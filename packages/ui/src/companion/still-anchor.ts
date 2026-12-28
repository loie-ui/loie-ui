import type { CompanionGrip } from './drag'

// Only for the built-in CSS fallback. Match the diameter and the 8% top inset
// in art.css. Imported tracks use their own cell geometry in carryAnchor.
export function stillAnchor(grip: CompanionGrip, small: boolean, { width, height }: DOMRect) {
  const diameter = width * (small ? 0.85 : 0.72)
  return {
    x: width / 2 + diameter * (grip === 'lift' ? -0.22 : 0.34),
    y: height * 0.54 + diameter * (grip === 'lift' ? -0.28 : 0.12),
  }
}
