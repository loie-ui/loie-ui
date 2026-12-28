import { useEffect, useRef } from 'react'
import type { Reaction } from './events'
import type { CompanionGrip } from './drag'
import {
  idleMotionNames,
  motionNames,
  portraitPath,
  routineMotionNames,
  sameProjectBase,
  type MotionName,
} from './media'
import type { createIdleBag, IdleAction, IdleInterval } from './rotation'
import { indexedPainter, type CompanionIndexedClip } from './pixels'

/** Local still PNG, or WebP in an actionSet. Equal cells run left to right, top to bottom. */
export interface CompanionAtlas {
  src: string
  columns: number
  rows: number
  frames: number
  fps: number
}
export type CompanionTrack = Partial<Record<MotionName, CompanionAtlas>>
// Backups are attached only after both inputs have been checked. An
// imported pixel pack still has no way to supply a URL or a callback.
type LocalClip = CompanionAtlas & { backup?: CompanionIndexedClip }
export type ClipSource = LocalClip | CompanionIndexedClip
export type RenderTrack = Partial<Record<MotionName, ClipSource>>

export function withPixelBackup(
  local: CompanionTrack | undefined,
  pixels?: Partial<Record<MotionName, CompanionIndexedClip>>,
): RenderTrack | undefined {
  if (!pixels) return local
  const track: RenderTrack = Object.create(null)
  for (const key of motionNames) {
    const png = local?.[key],
      backup = pixels[key]
    if (png && backup) track[key] = { ...png, backup }
    else if (png || backup) track[key] = png ?? backup
  }
  return track
}

// This identity builder is for normalized local PNG metadata only. Byte
// streams instead use their host's immutable skin ID and proportion.
export function sheetKey(track: CompanionTrack) {
  return motionNames
    .map((name) => {
      const sheet = track[name]
      return sheet ? [name, sheet.src, sheet.columns, sheet.rows, sheet.frames, sheet.fps].join(':') : ''
    })
    .join('|')
}

// Copy only the fixed slots and primitives. Ignore an unsupported action without
// invalidating the other clips or the independent still portrait.
export function validSheet(atlas: unknown, webp = false): CompanionAtlas | undefined {
  if (!atlas || typeof atlas !== 'object') return
  const field = (key: string) => Object.getOwnPropertyDescriptor(atlas, key)?.value
  const src = field('src'),
    columns = field('columns'),
    rows = field('rows'),
    frames = field('frames'),
    fps = field('fps')
  if (
    typeof src === 'string' &&
    (portraitPath(src) || (webp && /^\.\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.webp$/.test(src))) &&
    [columns, rows, frames, fps].every(Number.isSafeInteger) &&
    columns >= 1 &&
    columns <= 10 &&
    rows >= 1 &&
    rows <= 10 &&
    frames >= 2 &&
    frames <= 64 &&
    frames <= columns * rows &&
    frames > (rows - 1) * columns &&
    fps >= 6 &&
    fps <= 24 &&
    frames <= fps * 8
  )
    return { src, columns, rows, frames, fps }
}

export function validTrack(input?: CompanionTrack) {
  if (!input) return
  const track: CompanionTrack = Object.create(null)
  for (const key of motionNames) {
    const atlas = validSheet(Object.getOwnPropertyDescriptor(input, key)?.value)
    if (atlas) track[key] = atlas
  }
  if (Object.keys(track).length) return track
}

// The trusted authoring pipeline checks PNG bytes before serving files. Check
// browser-reported dimensions again before allocating the single-cell canvas.
function cellSize(atlas: CompanionAtlas, image: HTMLImageElement) {
  const { naturalWidth: width, naturalHeight: height } = image
  if (width > 4096 || height > 4096 || width * height > 8388608) return
  const w = width / atlas.columns
  const h = height / atlas.rows
  if (![w, h].every((n) => Number.isInteger(n) && n >= 32 && n <= 512)) return
  return { w, h }
}

export interface ManualRun {
  name: string
  sheets: readonly ClipSource[]
  end: (status: 'finished' | 'unavailable') => void
}
export type Playback = {
  grip?: CompanionGrip
  peek: boolean
  mecha: boolean
  sleep: boolean
  notice: { reaction: Reaction | 'typing' } | null
  manual?: ManualRun
  dragging?: boolean
  paused?: boolean
  interval?: IdleInterval
  waiting?: () => boolean
  password?: { resume: boolean; hold: () => void }
}

export function createPlayer(
  canvas: HTMLCanvasElement,
  track: RenderTrack,
  onPeekFailure: () => void,
  builtIn = false,
  bag?: ReturnType<typeof createIdleBag>,
) {
  const cache = new Map<string, HTMLImageElement>()
  // A missing local asset gets one attempt per mounted player. Never retry a
  // failed PNG on each idle cycle or while a password field holds focus.
  const unavailable = new Set<string>()
  function usable(source?: ClipSource) {
    return source && 'src' in source && source.backup && unavailable.has(source.src)
      ? source.backup
      : source
  }
  const indexed = indexedPainter()
  let pending:
    | {
        image: HTMLImageElement
        clip: string
        feedback: boolean
        deadline: ReturnType<typeof setTimeout>
      }
    | undefined
  let inRoutine = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let current: Playback | undefined
  let frame = 0
  let generation = 0
  let freeze: ((paused: boolean) => void) | undefined
  let quiet: ReturnType<typeof setTimeout> | undefined
  let resting = false
  let daily: IdleAction | undefined

  function cancelWait() {
    clearTimeout(quiet)
    quiet = undefined
  }
  function schedule() {
    const interval = current?.interval
    if (
      !resting ||
      !bag?.size ||
      !interval ||
      !current ||
      current.manual ||
      current.paused ||
      current.mecha ||
      current.sleep ||
      current.peek ||
      current.dragging ||
      current.notice ||
      current.password
    ) {
      cancelWait()
      return
    }
    if (quiet !== undefined) return
    const [min, max] = interval
    quiet = setTimeout(
      () => {
        quiet = undefined
        if (!resting || !current || current.waiting?.()) return
        const action = bag.draw()
        if (action) play(action)
      },
      min + Math.floor(Math.random() * (max - min + 1)),
    )
  }

  function release(image: HTMLImageElement) {
    image.onload = image.onerror = null
    // These images are detached. Removing the attribute kept the image
    // alive on Chromium 158 even after the player was gone. Clear the
    // source instead, after unhooking callbacks on an in-flight decode.
    image.src = ''
  }
  function dropCache() {
    cache.forEach(release)
    cache.clear()
    indexed.clear()
  }
  function releasePending() {
    if (pending) {
      clearTimeout(pending.deadline)
      release(pending.image)
    }
    pending = undefined
  }
  function stop(continueRoutine = false) {
    cancelWait()
    resting = false
    daily = undefined
    generation++
    freeze = undefined
    clearTimeout(timer)
    releasePending()
    if (inRoutine && !continueRoutine) dropCache()
    inRoutine = false
  }
  function blank() {
    delete canvas.dataset.clip
    canvas.width = canvas.height = 0
  }
  function fallback() {
    const failed = daily
    stop()
    dropCache()
    blank()
    if (failed) {
      bag?.discard(failed)
      play('idle')
    } else if (current?.manual) {
      const manual = current.manual
      current.manual = undefined
      if (manual.name !== 'idle') play('idle')
      else {
        resting = true
        schedule()
      }
      manual.end('unavailable')
    } else if (current?.peek && !builtIn) onPeekFailure()
    else if (current) {
      // A valid still can be the resting state when no idle atlas is supplied.
      resting = true
      schedule()
    }
  }

  // A single transfer shares the two-entry budget with all decoded images.
  // Its timeout is independent from the clock of a currently playing segment.
  function load(
    atlas: CompanionAtlas,
    name: string,
    feedback: boolean,
    onDecoded: (image: HTMLImageElement) => void,
    onFailure: () => void = fallback,
  ) {
    if (!sameProjectBase(canvas.ownerDocument)) return onFailure()
    const cached = cache.get(atlas.src)
    if (cached) {
      cache.delete(atlas.src)
      cache.set(atlas.src, cached)
      if (!cellSize(atlas, cached)) return onFailure()
      onDecoded(cached)
      return
    }
    if (cache.size >= 2) {
      const oldest = cache.keys().next().value!
      release(cache.get(oldest)!)
      cache.delete(oldest)
    }
    const image =
      canvas.ownerDocument === document ? new Image() : canvas.ownerDocument.createElement('img')
    const token = generation
    const fail = () => {
      if (token === generation && pending?.image === image) onFailure()
    }
    const ready = () => {
      if (token !== generation || pending?.image !== image) return
      if (!sameProjectBase(canvas.ownerDocument)) return fail()
      clearTimeout(pending.deadline)
      pending = undefined
      cache.set(atlas.src, image)
      onDecoded(image)
    }
    pending = { image, clip: name, feedback, deadline: setTimeout(fail, 15000) }
    image.referrerPolicy = 'no-referrer'
    image.decoding = 'async'
    image.onerror = fail
    image.onload = () => {
      if (token !== generation || pending?.image !== image) return
      image.onload = image.onerror = null
      if (!cellSize(atlas, image)) return fail()
      if (image.decode) image.decode().then(ready, fail)
      else ready()
    }
    image.src = atlas.src
  }

  // Only the first segment enters through the portrait fallback. Keep the
  // previous canvas intact on every subsequent cut, even over a slow decode.
  function play(clip: MotionName, manual?: ManualRun, part = 0) {
    const previousRoutine = inRoutine
    stop(part > 0)
    inRoutine = manual?.name === 'routine'
    if (!manual && idleMotionNames.includes(clip as IdleAction)) daily = clip as IdleAction
    if (!part && (previousRoutine || builtIn || manual)) blank()
    const atlas = usable(manual ? manual.sheets[part] : track[clip])
    if (!atlas) return fallback()
    const name = inRoutine ? routineMotionNames[part] : (manual?.name ?? clip)
    const following = usable(manual?.sheets[part + 1])
    if (inRoutine) {
      // Retire the preceding sheet now, even if the last part has no successor.
      for (const [src, image] of cache) {
        if ('src' in atlas && src === atlas.src) continue
        release(image)
        cache.delete(src)
      }
    }
    const token = generation
    const reverse = !manual && clip === 'equip' && !current?.mecha
    const loop =
      !manual &&
      (clip === 'idle' || clip === 'guard' || clip === 'peek' || clip === 'lift' || clip === 'tug')
    const still = !manual && clip === 'sleep'
    const cover = !manual && clip === 'password' ? current?.password : undefined
    const initial =
      clip === 'equip' && canvas.dataset.clip === 'equip'
        ? frame
        : reverse || still || cover?.resume
          ? atlas.frames - 1
          : 0

    const start = (
      w: number,
      h: number,
      paint: (ctx: CanvasRenderingContext2D, frame: number) => void,
    ) => {
      if (generation !== token) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return fallback()
      let startTime = performance.now()
      let pausedAt: number | undefined
      let warming = false
      let waiting = false
      const tick = () => {
        if (generation !== token) return
        const elapsed = performance.now() - startTime
        const step = Math.floor((elapsed * atlas.fps) / 1000)
        const next = cover
          ? Math.min(initial + step, atlas.frames - 1)
          : initial + (reverse ? -step : step)
        if (!loop && (next < 0 || next >= atlas.frames)) {
          if (following) {
            if (pending) {
              waiting = true
              if (frame !== atlas.frames - 1) {
                frame = atlas.frames - 1
                try {
                  paint(ctx, frame)
                } catch {
                  fallback()
                }
              }
            } else play(clip, manual, part + 1)
            return
          }
          if (manual && current) current.manual = undefined
          play(current?.mecha ? 'guard' : 'idle')
          manual?.end('finished')
          return
        }
        frame = next % atlas.frames
        try {
          if (canvas.width !== w) canvas.width = w
          if (canvas.height !== h) canvas.height = h
          paint(ctx, frame)
        } catch {
          fallback()
          return
        }
        if (canvas.dataset.clip !== name) canvas.dataset.clip = name
        if (!manual && clip === 'idle' && !resting) {
          resting = true
          schedule()
        }
        if (cover && frame === atlas.frames - 1) {
          cover.hold()
          freeze = undefined
          return
        }
        if (still) {
          dropCache()
          freeze = undefined
          return
        }
        if (current?.paused) {
          pausedAt = performance.now()
          return
        }
        if (following && !warming && !('indices' in following)) {
          warming = true
          const continueSequence = () => {
            if (waiting && !current?.paused) play(clip, manual, part + 1)
          }
          load(following, routineMotionNames[part + 1], false, continueSequence, () => {
            if (!following.backup) return fallback()
            unavailable.add(following.src)
            releasePending()
            continueSequence()
          })
          if (generation !== token) return
        }
        // Deadlines are relative to the first frame. Skip missed frames under
        // load instead of adding drift or polling at display refresh rate.
        const delay = Math.ceil(((step + 1) * 1000) / atlas.fps - (performance.now() - startTime))
        timer = setTimeout(tick, Math.max(1, delay))
      }
      freeze = (paused) => {
        if (paused && pausedAt === undefined) {
          clearTimeout(timer)
          pausedAt = performance.now()
        } else if (!paused && pausedAt !== undefined) {
          startTime += performance.now() - pausedAt
          pausedAt = undefined
          tick()
        }
      }
      tick()
    }

    // Indexed frames operate exclusively on host-validated bytes. This
    // branch cannot enter the PNG loader or evaluate a URL.
    if ('indices' in atlas) {
      start(atlas.width, atlas.height, (ctx, frame) => indexed.paint(ctx, atlas, frame))
      return
    }
    const startImage = (image: HTMLImageElement) => {
      const cell = cellSize(atlas, image)
      if (!cell) return fallback()
      const { w, h } = cell
      start(w, h, (ctx, frame) => {
        ctx.clearRect(0, 0, w, h)
        ctx.drawImage(
          image,
          (frame % atlas.columns) * w,
          Math.floor(frame / atlas.columns) * h,
          w,
          h,
          0,
          0,
          w,
          h,
        )
      })
    }
    const feedback = !manual && !loop && !still && !cover && !daily && clip !== 'equip'
    load(atlas, name, feedback, startImage, () => {
      if (!atlas.backup) return fallback()
      unavailable.add(atlas.src)
      play(clip, manual, part)
    })
  }

  return {
    update(next: Playback) {
      const previous = current
      current = next
      if (
        previous?.interval?.[0] !== next.interval?.[0] ||
        previous?.interval?.[1] !== next.interval?.[1]
      )
        cancelWait()
      if (previous?.password && !next.password) blank()
      const base = next.mecha ? 'guard' : 'idle'
      if (next.password) {
        if (!previous?.password) play('password')
      } else if (next.manual) {
        if (next.manual !== previous?.manual) play('idle', next.manual)
      } else if (next.peek) {
        if (!previous?.peek) {
          dropCache()
          play('peek')
        }
      } else if (next.sleep) {
        if (!previous?.sleep || previous.mecha !== next.mecha) {
          dropCache()
          if (next.mecha) fallback()
          else play('sleep')
        }
      } else if (next.grip && !next.mecha && track[next.grip]) {
        if (next.grip !== previous?.grip) play(next.grip)
      } else if (next.dragging) {
        if (!previous?.dragging) fallback()
      } else if (
        !previous ||
        previous.sleep ||
        previous.peek ||
        previous.grip ||
        previous.dragging ||
        previous.password
      ) {
        // Mounting, waking or resuming visibility is never an equip action.
        play(base)
      } else if (next.mecha !== previous.mecha) {
        // A second toggle before the first transition decoded has nothing
        // to reverse, even if the original idle frame was still loading.
        play(track.equip && pending?.clip !== 'equip' && canvas.dataset.clip !== base ? 'equip' : base)
      } else if (!next.notice && pending?.feedback) {
        // A pending greeting is stale once its notice expires. An already
        // playing clip can still complete, even if it is longer than the text.
        play(base)
      } else if (!next.mecha && next.notice && previous.notice !== next.notice) {
        const event = next.notice.reaction
        if (track[event]) play(event)
        else if (builtIn) fallback()
        else if (event === 'saved' && track.hello) play('hello')
        else if ((pending?.clip ?? canvas.dataset.clip) !== base) play(base)
      } else if (
        previous.manual ||
        (daily && !next.interval) ||
        (builtIn && previous.notice && !next.notice && !canvas.dataset.clip && !pending)
      ) {
        play(base)
      }
      if (previous?.paused !== next.paused) freeze?.(!!next.paused)
      if (bag) schedule()
    },
    dispose() {
      current = undefined
      fallback()
    },
  }
}

/** The owner keys this layer by validated track and portrait identity. Only
 * clip-level changes cross the React boundary. Frame drawing stays local. */
export function AtlasLayer({
  track,
  grip,
  mecha,
  sleep,
  notice,
  peek,
  onPeekFailure,
}: Playback & { track: RenderTrack; onPeekFailure: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const player = useRef<ReturnType<typeof createPlayer> | null>(null)
  const initial = useRef(track)
  useEffect(() => {
    const instance = createPlayer(canvas.current!, initial.current, onPeekFailure)
    player.current = instance
    return () => {
      instance.dispose()
      player.current = null
    }
  }, [onPeekFailure])
  useEffect(() => {
    player.current?.update({ mecha, sleep, notice, peek, grip })
  }, [mecha, sleep, notice, peek, grip])
  const indexed = track.idle && 'indices' in track.idle
  return (
    <canvas
      className={indexed ? 'au-companion-atlas au-companion-indexed' : 'au-companion-atlas'}
      ref={canvas}
      width={0}
      height={0}
      aria-hidden="true"
    />
  )
}
