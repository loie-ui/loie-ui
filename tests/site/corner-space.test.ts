import { describe, it, expect } from 'vitest'
import { actionClearance, nearestFreeTop } from '../../site/corner-space'
import { companionPlacement, verifiedFrame, isFramePair } from '../../site/wardrobe/companion'
import framing from '../../site/wardrobe/framing.json'
import type { WardrobeLook } from '@loie-ui/wardrobe'

describe('Site companion controls', () => {
  it('pairs each host portrait with its own verified full frame only', () => {
    const files = Object.entries(framing)
    expect(new Set(files.flat()).size).toBe(2 * files.length)
    for (const [half, full] of files) {
      expect(verifiedFrame(half)).toBe('half')
      expect(verifiedFrame(full)).toBe('full')
      expect(isFramePair(half, full)).toBe(true)
      expect(isFramePair(full, half)).toBe(false)
      expect(isFramePair(half, files.find(([key]) => key !== half)![1])).toBe(false)
    }
  })
  it('checks the whole button and the next control rather than a single hit point', () => {
    const end = [
      { top: 661, end: 695, right: 391 },
      { top: 515, end: 646, right: 399 },
      { top: 342, end: 519, right: 290 },
    ]
    expect(actionClearance(end, 330, 118, 770)).toBe(263)
    expect(actionClearance(end, 400, 118, 770)).toBe(0)
    expect(actionClearance(end, 330, 118, 770, 270)).toBe(270)
  })
  it('returns the nearest valid same-side position, preserving exact coordinates when safe', () => {
    const regions = [
      { top: 522, end: 652, right: 430 },
      { top: 400, end: 562, right: 430 },
      { top: 239, end: 284, right: 430 },
    ]
    expect(nearestFreeTop(regions, 504, 80, 95, 744)).toBe(660)
    expect(nearestFreeTop(regions, 390, 80, 95, 744)).toBe(312)
    expect(nearestFreeTop(regions, 199, 80, 95, 744)).toBe(151)
    expect(nearestFreeTop(regions, 113, 80, 95, 744)).toBe(113)
    expect(nearestFreeTop(regions, 213, 140, 130, 687)).toBeUndefined()
  })
  it('never puts the drag handle in a reserved region across overlapping and fractional controls', () => {
    for (let count = 0; count < 22; count++) {
      const regions = Array.from({ length: count }, (_, i) => {
        const top = 31.5 + ((i * 107 + count * 11) % 735)
        return { top, end: top + 23 + (i % 5) * 8.2, right: 428 }
      }).sort((a, b) => b.end - a.end)
      for (let top = 18; top <= 687; top += 23) {
        const valid = (point: number) =>
          regions.every((r) => point >= r.end + 8 || point + 93 <= r.top - 8)
        const available = Array.from({ length: 601 }, (_, i) => i + 73).filter(valid)
        const choice = nearestFreeTop(regions, top, 93, 73, 766)
        if (!available.length) expect(choice).toBeUndefined()
        else {
          expect(valid(choice!)).toBe(true)
          expect(Math.abs(top - choice!)).toBe(Math.min(...available.map((y) => Math.abs(top - y))))
        }
      }
    }
  })
  it('looks up reviewed file digests only, isolates unrecognized imports and respects explicit off', () => {
    const known = Object.keys(framing)[0]
    const look: WardrobeLook = {
      companion: { kind: 'pixels', id: 'copy-half', name: 'Copy' } as WardrobeLook['companion'],
      companionMode: 'pinned',
    }
    expect(verifiedFrame('__proto__')).toBe('original')
    expect(verifiedFrame('copy-half')).toBe('original')
    expect(companionPlacement(look, 'components', 'Input')).toBe('lane')
    expect(companionPlacement({ ...look, companionFingerprint: known }, 'components', 'Input')).toBe(
      'corner',
    )
    expect(companionPlacement({ ...look, companionMode: 'off' }, 'welcome')).toBe('none')
    expect(companionPlacement({ ...look, restoring: true }, 'welcome')).toBe('none')
    expect(companionPlacement({ companionMode: 'pinned' }, 'welcome')).toBe('none')
    expect(companionPlacement({ companionMode: 'follow' }, 'welcome')).toBe('default')
    expect(companionPlacement({}, 'components', 'DeskCompanion')).toBe('none')
    expect(companionPlacement({}, 'pets')).toBe('none')
  })
})
