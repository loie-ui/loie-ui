import { useEffect, useRef, useState } from 'react'
import { Icon } from '../icon'
import { useTheme } from '../provider'
import { motionNames, type MotionName } from './media'

/** A host-validated, unpremultiplied RGBA8 plane in row-major order. */
export interface CompanionPixelPortrait {
  width: number
  height: number
  pixels: Uint8Array
}

/** Host-validated indexed animation, with no padding or external image source. */
export interface CompanionIndexedClip {
  /** Width and height of a single frame, each 32–256 px. */
  width: number
  height: number
  /** 2–64 frames at 6–24 frames per second, up to 8 seconds. */
  frames: number
  fps: number
  /** 256 RGBA8 entries, including alpha at every index. */
  palette: Uint8Array
  /** Row-major pixel indices, consecutive frames, one byte per pixel. */
  indices: Uint8Array
}

/** Host-validated pixels only. No file paths, custom replies or event handlers. */
export interface CompanionPixelSkin {
  kind: 'pixels'
  /** Keep bytes immutable and change this ID when replacing any portrait or clip. */
  id: string
  name: string
  chibi: CompanionPixelPortrait
  classic: CompanionPixelPortrait
  mecha?: CompanionPixelPortrait
  mechaChibi?: CompanionPixelPortrait
  /** Static by default. The host must explicitly enable motion. */
  motion?: Partial<Record<'chibi' | 'classic', Partial<Record<MotionName, CompanionIndexedClip>>>>
}

// The host validates the package. Read just the own data properties of the
// resulting view. Do not spread the source into React props or serialize it.
function field(input: unknown, key: string): unknown {
  if (input && typeof input === 'object') return Object.getOwnPropertyDescriptor(input, key)?.value
}
export function isPixelSkin(input: unknown): input is CompanionPixelSkin {
  return field(input, 'kind') === 'pixels'
}

// Read the actual typed-array slots, including for views with a byte offset.
// A host object with a shadowed length getter must not execute in the player.
const typedArray = Object.getPrototypeOf(Uint8Array.prototype)
const kindOf = Object.getOwnPropertyDescriptor(typedArray, Symbol.toStringTag)!.get!
const lengthOf = Object.getOwnPropertyDescriptor(typedArray, 'length')!.get!
function bytes(value: unknown, size: number): value is Uint8Array {
  return ArrayBuffer.isView(value) && kindOf.call(value) === 'Uint8Array' && lengthOf.call(value) === size
}

const integer = (n: unknown, min: number, max: number): n is number =>
  typeof n === 'number' && Number.isSafeInteger(n) && n >= min && n <= max
function plane(input: unknown) {
  const width = field(input, 'width')
  const height = field(input, 'height')
  const pixels = field(input, 'pixels')
  if (integer(width, 1, 1024) && integer(height, 1, 1024) && bytes(pixels, width * height * 4)) {
    return { width, height, pixels }
  }
}

export function selectPixels(skin: CompanionPixelSkin, small: boolean) {
  const id = field(skin, 'id')
  const name = field(skin, 'name')
  const identity = typeof id === 'string' ? id.trim() : ''
  const base = identity ? plane(field(skin, small ? 'chibi' : 'classic')) : undefined
  const armor = base && plane(field(skin, small ? 'mechaChibi' : 'mecha'))
  return {
    identity,
    name: typeof name === 'string' ? name.trim() : '',
    base,
    armor: armor?.pixels === base?.pixels ? undefined : armor,
  }
}

function indexedClip(clip: unknown): CompanionIndexedClip | undefined {
  if (!clip) return
  const width = field(clip, 'width'),
    height = field(clip, 'height')
  const frames = field(clip, 'frames'),
    fps = field(clip, 'fps')
  const palette = field(clip, 'palette'),
    indices = field(clip, 'indices')
  if (
    integer(width, 32, 256) &&
    integer(height, 32, 256) &&
    integer(frames, 2, 64) &&
    integer(fps, 6, 24) &&
    frames <= fps * 8 &&
    bytes(palette, 1024) &&
    bytes(indices, width * height * frames)
  )
    return { width, height, frames, fps, palette, indices }
}

// An indexed track always requires idle. Checking that one descriptor lets
// us pick a proportion before motion consent without decoding any frames.
export function hasIndexedIdle(skin: CompanionPixelSkin, variant: 'chibi' | 'classic') {
  return !!indexedClip(field(field(field(skin, 'motion'), variant), 'idle'))
}

export function indexedTrack(skin: CompanionPixelSkin, variant: 'chibi' | 'classic') {
  const source = field(field(skin, 'motion'), variant)
  if (!source) return
  const track: Partial<Record<MotionName, CompanionIndexedClip>> = Object.create(null)
  for (const name of motionNames) {
    const clip = indexedClip(field(source, name))
    if (clip) track[name] = clip
  }
  return track.idle ? track : undefined
}

// Read and write packed RGBA words in the same native byte order. Copy the
// tiny palette to aligned storage once per clip, even for unaligned input views.
// Only the current frame is expanded. Equal-sized clips reuse its ImageData.
export function indexedPainter() {
  let buffer:
    { image: ImageData; output: Uint32Array; table: Uint32Array; palette?: Uint8Array } | undefined
  return {
    paint(ctx: CanvasRenderingContext2D, clip: CompanionIndexedClip, frame: number) {
      const { width, height, frames, palette, indices } = clip
      const count = width * height
      if (!bytes(indices, count * frames) || !bytes(palette, 1024)) throw new Error('Detached pixel data')
      if (!buffer || buffer.image.width !== width || buffer.image.height !== height) {
        const image = ctx.createImageData(width, height)
        buffer = {
          image,
          output: new Uint32Array(image.data.buffer, image.data.byteOffset, count),
          table: new Uint32Array(256),
        }
      }
      if (buffer.palette !== palette) {
        new Uint8Array(buffer.table.buffer).set(palette)
        buffer.palette = palette
      }
      const { image, output, table } = buffer
      const start = frame * count
      for (let pixel = 0; pixel < count; pixel++) output[pixel] = table[indices[start + pixel]]
      ctx.putImageData(image, 0, 0)
    },
    clear() {
      buffer = undefined
    },
  }
}

export function MissingPortrait() {
  const { t } = useTheme()
  return (
    <span className="au-companion-fallback" aria-hidden="true">
      <Icon name="spark" size={26} />
      {t('暂无立绘', 'No portrait')}
    </span>
  )
}

export function PixelPortrait({ source, visible }: { source: CompanionPixelPortrait; visible: boolean }) {
  const { width, height, pixels } = source
  const canvas = useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!visible) return
    const surface = canvas.current!
    function clear() {
      surface.width = surface.height = 0
    }
    try {
      const context = surface.getContext('2d')
      if (!context || !bytes(pixels, width * height * 4)) throw new Error('Unavailable portrait')
      const image = context.createImageData(width, height)
      image.data.set(pixels)
      surface.width = width
      surface.height = height
      context.putImageData(image, 0, 0)
      setFailed(false)
    } catch {
      clear()
      setFailed(true)
    }
    return clear
  }, [width, height, pixels, visible])
  return (
    <>
      <canvas
        className="au-companion-pixels au-companion-portrait"
        width={0}
        height={0}
        ref={canvas}
        hidden={failed}
        aria-hidden="true"
      />
      {failed && <MissingPortrait />}
    </>
  )
}
