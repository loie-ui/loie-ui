/** Visible, clipped action bounds in viewport coordinates. */
export interface ActionRegion {
  top: number
  end: number
  right: number
}

/** Regions are sorted from the bottom up. A move over one button can land
 * on another, so fit the entire column in a single pass. */
export function actionClearance(
  regions: readonly ActionRegion[],
  left: number,
  height: number,
  bottom: number,
  rise = 0,
) {
  for (const area of regions) {
    if (area.right <= left || area.end <= bottom - rise - height - 6 || area.top >= bottom - rise + 6)
      continue
    rise = Math.max(rise, Math.ceil(bottom - area.top + 8))
  }
  return rise
}

/** The person just released the companion over a control. Snap to the
 * closest clear position on the same side. Never move the page or cursor. */
export function nearestFreeTop(
  regions: readonly ActionRegion[],
  preferred: number,
  height: number,
  top: number,
  bottom: number,
): number | undefined {
  const floor = Math.ceil(top)
  let ceiling = Math.floor(bottom)
  let chosen: number | undefined
  function offer(start: number) {
    const low = Math.max(floor, Math.ceil(start))
    const high = Math.floor(ceiling - height)
    if (high < low) return
    const fit = Math.max(low, Math.min(high, preferred))
    if (chosen === undefined || Math.abs(fit - preferred) < Math.abs(chosen - preferred)) chosen = fit
  }
  for (const region of regions) {
    offer(region.end + 8)
    ceiling = Math.min(ceiling, region.top - 8)
    if (ceiling < floor + height) break
  }
  offer(floor)
  return chosen
}
