import { useEffect, useLayoutEffect, useRef } from 'react'
import {
  createPlayer,
  sheetKey,
  validSheet,
  type ClipSource,
  type CompanionAtlas,
  type CompanionTrack,
  type ManualRun,
  type Playback,
  type RenderTrack,
} from './atlas'
import {
  idleMotionNames,
  reactionMotionNames,
  motionNames,
  routineMotionNames,
  type MotionName,
} from './media'
import { createIdleBag, idleInterval, type IdleRotation } from './rotation'
import type { CompanionVariant } from './index'

/** Trusted host sheets for the built-in companion only. Custom skins never consult this set. */
export type CompanionActionSet = Partial<
  Record<CompanionVariant, Readonly<Record<string, CompanionAtlas>>>
>
export interface CompanionAction {
  name: string
  /** Replace the ID to replay a completed action. */
  requestId: string | number
}
export interface CompanionActionResult extends CompanionAction {
  status: 'finished' | 'interrupted' | 'unavailable'
}

const autoSlots = [
  'idle',
  'hello',
  'saved',
  'invalid',
  'disabled',
  'typing',
  'peek',
  'lift',
  'tug',
  'sleep',
  ...reactionMotionNames,
  ...idleMotionNames,
] as const
const field = (object: unknown, name: string): unknown =>
  object && typeof object === 'object' ? Object.getOwnPropertyDescriptor(object, name)?.value : undefined

function readRequest(input?: CompanionAction) {
  if (!input) return
  const name = field(input, 'name'),
    requestId = field(input, 'requestId')
  if (
    typeof name === 'string' &&
    (typeof requestId === 'string' || (typeof requestId === 'number' && Number.isFinite(requestId)))
  )
    return { name, requestId }
}
// Only fixed slots and the requested key are inspected. A catalogue may contain
// many entries, but no other action is loaded, spread or serialized.
function hostTrack(source: unknown) {
  const track: CompanionTrack = Object.create(null)
  for (const name of autoSlots) {
    const sheet = validSheet(field(source, name), true)
    if (sheet) track[name] = sheet
  }
  return track
}
export function hasSlot(
  set: CompanionActionSet | undefined,
  variant: CompanionVariant,
  name: MotionName,
) {
  return !!validSheet(field(field(set, variant), name), true)
}
function chosenSheet(
  name: string,
  skinTrack: RenderTrack | undefined,
  source: unknown,
): ClipSource | undefined {
  if (!name || name.length > 96 || ['__proto__', 'prototype', 'constructor'].includes(name)) return
  if (skinTrack) {
    if (motionNames.includes(name as MotionName)) return skinTrack[name as MotionName]
    return
  }
  return validSheet(field(source, name), true)
}
function sameSheet(a: ClipSource, b: ClipSource) {
  if (a.frames !== b.frames || a.fps !== b.fps) return false
  if ('indices' in a || 'indices' in b)
    return (
      'indices' in a &&
      'indices' in b &&
      a.indices === b.indices &&
      a.palette === b.palette &&
      a.width === b.width &&
      a.height === b.height
    )
  return a.src === b.src && a.columns === b.columns && a.rows === b.rows
}
type Program = Pick<ManualRun, 'name' | 'sheets'>
// Only the host's fixed alias can build a sequence. Validate every slot and
// the total duration before the first image is allowed onto the network.
function programFor(
  name: string,
  skinTrack: RenderTrack | undefined,
  source: unknown,
): Program | undefined {
  const sheets: ClipSource[] = []
  let duration = 0
  for (const slot of name === 'routine' ? routineMotionNames : [name]) {
    const sheet = chosenSheet(slot, skinTrack, source)
    if (!sheet) return
    const backup = 'src' in sheet ? sheet.backup : undefined
    duration += Math.max(sheet.frames / sheet.fps, backup ? backup.frames / backup.fps : 0)
    if (duration > 60 + 1e-9) return
    sheets.push(sheet)
  }
  return { name, sheets }
}
function sameProgram(a: Program, b: Program) {
  return (
    a.name === b.name &&
    a.sheets.length === b.sheets.length &&
    a.sheets.every((sheet, index) => sameSheet(sheet, b.sheets[index]))
  )
}

interface Scene extends Playback {
  scope?: HTMLElement | null
  variant: CompanionVariant
  actionSet?: CompanionActionSet
  action?: CompanionAction
  onActionEnd?: (result: CompanionActionResult) => void
  skinTrack?: RenderTrack
  /** One player per set of sheets, shared by regular and armored poses. */
  atlasKey: string
  /** Request origin, stable while temporarily offscreen. */
  owner: string
  ready: boolean
  visible: boolean
  eligible: boolean
  onManualStart: () => void
  onPeekFailure: () => void
  idleRotation?: IdleRotation
  sensitive?: object
}

function createSession() {
  let player: ReturnType<typeof createPlayer> | undefined
  let target: HTMLCanvasElement | null = null
  let key: string | undefined
  let last: CompanionAction | undefined
  let previousNotice: Scene['notice'] = null
  let job: { request: CompanionAction; owner: string; run?: ManualRun } | undefined
  let report: Scene['onActionEnd']
  let bag: ReturnType<typeof createIdleBag> | undefined
  let bagKey: string | undefined
  let held: object | undefined
  let scope: HTMLElement | null = null

  function release() {
    player?.dispose()
    player = undefined
    target = null
    key = undefined
  }
  function finish(status: CompanionActionResult['status']) {
    if (!job) return
    const { request } = job
    job = undefined
    report?.({ ...request, status })
  }
  return {
    update(canvas: HTMLCanvasElement | null, scene: Scene) {
      const {
        action,
        variant,
        actionSet,
        onActionEnd,
        eligible,
        owner,
        visible,
        skinTrack,
        atlasKey,
        notice,
        mecha,
        sleep,
        peek,
        grip,
        dragging,
        paused,
        sensitive,
      } = scene
      report = onActionEnd
      const request = readRequest(action)
      const changedScope = scope !== (scene.scope ?? null)
      scope = scene.scope ?? null
      const fresh = last?.requestId !== request?.requestId || last?.name !== request?.name
      last = request
      const blocked =
        !eligible ||
        mecha ||
        sleep ||
        peek ||
        dragging ||
        !!sensitive ||
        (notice && notice !== previousNotice)
      previousNotice = notice
      const source = canvas && !skinTrack ? field(actionSet, variant) : undefined
      const track = skinTrack ?? (source ? hostTrack(source) : undefined)
      const nextKey = skinTrack
        ? atlasKey
        : owner + '|' + (track ? sheetKey(track as CompanionTrack) : '')
      const replaced = canvas !== target || key !== nextKey || changedScope
      const program =
        canvas && request && (fresh || job) ? programFor(request.name, skinTrack, source) : undefined
      if (
        job &&
        (fresh ||
          blocked ||
          job.owner !== owner ||
          changedScope ||
          (job.run && (replaced || !program || !sameProgram(job.run, program))))
      )
        // A dormant request has not started yet. In particular, the first
        // intersection may reveal that a skin has no action slots.
        finish(!job.run && !fresh && !changedScope && job.owner === owner ? 'unavailable' : 'interrupted')
      if (fresh && request) {
        job = { request, owner }
        if (blocked) finish('unavailable')
      }
      // Keep a new offscreen request dormant until the first intersection.
      // A request which already started was interrupted above, never replay it.
      if (!canvas || !track) {
        release()
        if (visible) finish('unavailable')
        return
      }
      if (replaced || !player) {
        release()
        target = canvas
        key = nextKey
        if (bagKey !== nextKey) {
          bagKey = nextKey
          bag = createIdleBag(track)
          held = undefined
        }
        player = createPlayer(canvas, track, scene.onPeekFailure, !skinTrack, bag)
      }
      if (job && !job.run) {
        if (!program) finish('unavailable')
        else {
          scene.onManualStart()
          job.run = { ...program, end: finish }
        }
      }
      player.update({
        mecha,
        sleep,
        peek,
        grip,
        dragging,
        notice,
        paused,
        manual: job?.run,
        interval: idleInterval(scene.idleRotation),
        waiting: scene.waiting,
        password: sensitive
          ? {
              resume: held === sensitive,
              hold: () => {
                held = sensitive
              },
            }
          : undefined,
      })
    },
    dispose() {
      release()
      job = undefined
      report = undefined
      scope = null
    },
  }
}

const useDOMEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** Commands outlive the conditional canvas, but never the mounted companion. */
export function usePerformance(scene: Scene) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const session = useRef<ReturnType<typeof createSession> | null>(null)
  useDOMEffect(() => {
    if (!scene.ready || (!session.current && !canvas.current && !scene.action)) return
    session.current ??= createSession()
    session.current.update(canvas.current, scene)
  })
  useDOMEffect(
    () => () => {
      session.current?.dispose()
      session.current = null
    },
    [],
  )
  return canvas
}
