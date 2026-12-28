/** Whole file, including the fixed header, JSON manifest and raw pixels. */
export const MAX_PACK_BYTES = 16 * 1024 * 1024

export interface ColorPalette {
  bg: string
  surface: string
  text: string
  muted: string
  line: string
  soft: string
  primary: string
  'on-primary': string
  success: string
  danger: string
  focus: string
  accent: string
  gold: string
}

/** Publisher and license are declarations by the author, not verified claims. */
export interface CharacterManifest {
  format: 'aurelia.character'
  schema: { major: 1; minor: number }
  publisher: string
  id: string
  version: string
  /** Display names in Chinese and English, in that order. */
  name: [string, string]
  author: string
  license:
    'private-preview' | 'MIT' | 'CC0-1.0' | 'CC-BY-4.0' | 'CC-BY-NC-SA-4.0' | 'LicenseRef-Loie-Art-1.0'
  required: string[]
  optional: string[]
  appearance: {
    light: ColorPalette
    dark: ColorPalette
    radiusPx: number
    motif: 'wing' | 'leaf' | 'spark' | 'wave'
  }
}

export type PixelSlot = 'chibi' | 'classic' | 'mecha' | 'mecha-chibi'

export interface PixelAsset {
  width: number
  height: number
  /** Unpremultiplied sRGB RGBA8 in row-major order, with no padding. */
  pixels: Uint8Array
}

/** Fixed v4 extension order, once for chibi and then once for classic. */
export const REPERTOIRE_ACTIONS = Object.freeze([
  'typing',
  'nod',
  'bow',
  'heart',
  'peace',
  'wink',
  'think',
  'write',
  'read',
  'point',
  'send',
  'applause',
  'idea',
  'surprise',
  'headphones',
  'stretch',
  'tea',
  'yawn',
  'dance',
] as const)

/** Additional v5 slots, in wire order. The idle loop remains the separate 'idle' slot. */
export const IDLE_ACTIONS = Object.freeze([
  'ribbon',
  'hair',
  'tie',
  'cuffs',
  'button',
  'breeze',
  'skyline',
  'balance',
  'sway',
  'shoes',
  'daydream',
  'drowsy',
  'shiver',
  'fan',
  'hands',
  'listen',
  'petal',
  'bird',
  'painting',
  'bubbles',
] as const)

/** Host-selected visual feedback only. No values or event payloads cross the wire. */
export const REACTION_ACTIONS = Object.freeze([
  'password',
  'error',
  'warning',
  'success',
  'info',
  'loading',
  'empty',
  'copied',
  'upload',
  'download',
] as const)

/** Independent pixel clips. Only the host can choose to play them together. */
export const ROUTINE_ACTIONS = Object.freeze([
  'routine01',
  'routine02',
  'routine03',
  'routine04',
  'routine05',
  'routine06',
  'routine07',
  'routine08',
  'routine09',
  'routine10',
] as const)

/** Last v5 block, first for chibi and then for classic. */
export const SHOW_ACTIONS = Object.freeze(['hearing', 'sidestep', ...ROUTINE_ACTIONS] as const)

export type MotionName =
  | 'idle'
  | 'hello'
  | 'guard'
  | 'saved'
  | 'invalid'
  | 'disabled'
  | 'equip'
  | 'sleep'
  | 'peek'
  | 'lift'
  | 'tug'
  | (typeof REPERTOIRE_ACTIONS)[number]
  | (typeof IDLE_ACTIONS)[number]
  | (typeof REACTION_ACTIONS)[number]
  | (typeof SHOW_ACTIONS)[number]

/** Frame-major rows of palette indices. Each frame occupies width * height bytes. */
export interface IndexedClip {
  width: number
  height: number
  frames: number
  fps: number
  /** Exactly 256 straight-alpha RGBA8 entries, with zero RGB in transparent entries. */
  palette: Uint8Array
  indices: Uint8Array
}

export type CharacterMotion = Partial<
  Record<'chibi' | 'classic', Partial<Record<MotionName, IndexedClip>>>
>

export interface CharacterContent {
  manifest: CharacterManifest
  assets: Partial<Record<PixelSlot, PixelAsset>>
  /** Omit for static art. Present clips select the smallest compatible container from 2 through 5. */
  motion?: CharacterMotion
}

/** Stable diagnostic fields are safe for a host to localize. */
export class CharacterPackError extends Error {
  constructor(
    readonly code: string,
    readonly field: string,
    message: string,
  ) {
    super(message)
    this.name = 'CharacterPackError'
  }
}
