import { useState } from 'react'
import type { CompanionGrip } from './drag'

interface CompanionArtProps {
  variant: 'chibi' | 'classic'
  action: 'idle' | 'wave' | 'surprise' | 'typing' | 'celebrate' | 'drag' | 'sleep' | 'peek'
  visible: boolean
  paused: boolean
  grip?: CompanionGrip
}

function poseFor({ variant, action, grip, paused }: CompanionArtProps) {
  // Only the chibi set includes alternate drawings. Never change proportions
  // during a reaction, a drag or a return from the corner.
  if (variant === 'classic') return 'classic'
  if (action === 'sleep' || action === 'peek') return action
  if (action === 'drag') return grip === 'lift' ? 'wave' : 'chibi'
  if (paused) return 'chibi'
  if (action === 'surprise') return 'question'
  return action === 'idle' ? 'chibi' : action
}

/** Never fetch art before first visibility. Keep an already displayed still
 * when scrolled away so printing or capturing the full page has no gaps. */
export function CompanionArt(props: CompanionArtProps) {
  const { action, grip, paused, variant, visible } = props
  const current = visible ? poseFor(props) : undefined
  const resting = action === 'idle' || action === 'sleep' ? current : undefined
  const [still, setStill] = useState(resting)
  // Remember only stable poses in this render. Deferring the snapshot to an
  // effect committed a second update after every visible style switch.
  if (resting && resting !== still) setStill(resting)
  const pose = current ?? still
  return (
    <span
      className="au-ca"
      aria-hidden="true"
      data-variant={variant}
      data-action={action}
      data-pose={pose}
      data-grip={grip}
      data-paused={paused}
    >
      {pose && <span className="au-loie-portrait" />}
      {pose && !grip && <span className="au-loie-accent" />}
    </span>
  )
}
