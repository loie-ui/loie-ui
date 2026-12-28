import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, renderHook, cleanup } from '@testing-library/react'
import { useWardrobeSkin, type WardrobeArtwork, type WardrobeLook } from '@loie-ui/wardrobe'
import type { CompanionAtlas, CompanionIndexedClip, CompanionPixelSkin } from '@loie-ui/react'

const pin = 'a'.repeat(64)
const second = 'b'.repeat(64)
const still = { width: 1, height: 1, pixels: new Uint8Array([1, 2, 3, 255]) }
const clip: CompanionIndexedClip = {
  width: 32,
  height: 32,
  frames: 2,
  fps: 9,
  indices: new Uint8Array(2048),
  palette: new Uint8Array(1024),
}
const pet: CompanionPixelSkin = {
  kind: 'pixels',
  name: 'Sample',
  id: 'example/private@1.0.0',
  chibi: still,
  classic: still,
  motion: { classic: { idle: clip, password: clip }, chibi: { idle: clip } },
}
const atlas = (name: string): CompanionAtlas => ({
  src: './art/' + name + '.png',
  columns: 2,
  rows: 1,
  frames: 2,
  fps: 12,
})
const entry = {
  classic: './art/c.png',
  chibi: './art/q.png',
  mecha: './art/extra.png',
  motion: {
    classic: { idle: atlas('idle'), guard: atlas('guard'), password: atlas('pw') },
    chibi: { idle: atlas('qid') },
  },
}
const art: WardrobeArtwork = new Map([[pin, entry]])
const approved: WardrobeLook = {
  companionMode: 'follow',
  companion: pet,
  companionFingerprint: pin,
  variant: 'classic',
  motion: true,
}
const images: Probe[] = []
class Probe {
  src = ''
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  naturalWidth = 384
  naturalHeight = 384
  constructor() {
    images.push(this)
  }
}

beforeEach(() => {
  vi.stubGlobal('Image', Probe)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  document.querySelector('base[data-test]')?.remove()
  expect(images.every((img) => !img.src && !img.onload && !img.onerror)).toBe(true)
  images.length = 0
})

it('only checks a matching, active, approved revision and ignores a stale completion', () => {
  const hook = renderHook(
    ({ look, active }: { look: WardrobeLook; active: boolean }) => useWardrobeSkin(look, art, active),
    { initialProps: { look: { ...approved, motion: false }, active: true } },
  )
  const show = (look: WardrobeLook, active = true) => hook.rerender({ look, active })
  expect(hook.result.current).toBe(pet)
  show({ ...approved, companionFingerprint: second })
  show(approved, false)
  expect(hook.result.current).toBe(pet)
  show({ ...approved, restoring: true })
  expect(hook.result.current).toBeUndefined()
  show({ ...approved, companionMode: 'off' })
  expect(hook.result.current).toBeUndefined()
  expect(images).toHaveLength(0)
  show(approved)
  expect(images).toHaveLength(1)
  const late = images[0].onload!
  show({ ...approved, variant: 'chibi' })
  expect(images[0].src).toBe('')
  expect(images[1].src).toMatch(/q\.png$/)
  act(late)
  expect(hook.result.current).toBe(pet)
  act(() => images[1].onload!())
  expect(hook.result.current).toMatchObject({ chibi: entry.chibi, pixelFallback: pet })
  show({ ...approved, motion: false })
  expect(hook.result.current).toBe(pet)
})

it('a trusted host cannot give this revision an extra form or an unsupported action', () => {
  const hook = renderHook(() => useWardrobeSkin(approved, art))
  act(() => images[0].onload!())
  const value = hook.result.current
  expect(value?.motion?.classic?.password).toEqual(atlas('pw'))
  expect(value?.motion?.classic?.guard).toBeUndefined()
  expect(value?.mecha).toBeUndefined()
  expect(value).toMatchObject({ pixelFallback: pet })
})

it.each(['remote', 'dot segments', 'unreviewed base', 'missing', 'oversize', 'reduce'])(
  'uses only approved pack pixels for %s',
  (reason) => {
    const local = { ...entry }
    if (reason === 'remote') local.classic = 'https://invalid.test/c.png'
    if (reason === 'dot segments') local.classic = './art/../c.png'
    if (reason === 'unreviewed base') {
      const base = document.createElement('base')
      base.href = 'https://invalid.test/site/'
      base.dataset.test = 'true'
      document.head.append(base)
    }
    if (reason === 'reduce')
      vi.stubGlobal('matchMedia', () => ({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }))
    const map = new Map([[pin, local]])
    const hook = renderHook(() => useWardrobeSkin(approved, map))
    if (reason === 'oversize') {
      images[0].naturalWidth = 1025
      act(() => images[0].onload!())
    } else if (reason === 'missing') act(() => images[0].onerror!())
    else expect(images).toHaveLength(0)
    expect(hook.result.current).toBe(pet)
  },
)
