// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { spawnSync } from 'node:child_process'
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  truncateSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { crc32, deflateSync } from 'node:zlib'
import {
  IDLE_ACTIONS,
  REACTION_ACTIONS,
  REPERTOIRE_ACTIONS,
  ROUTINE_ACTIONS,
  SHOW_ACTIONS,
} from '../../packages/characters/src/types'
import {
  idleActions,
  reactionActions,
  repertoireActions,
  motionActions,
  showActions,
  routineActions,
} from '../../skills/aurelia-character/scripts/actions.mjs'

const cli = fileURLToPath(new URL('../../skills/aurelia-character/scripts/check.mjs', import.meta.url))
const example = new URL('../../skills/aurelia-theme/scripts/sample.json', import.meta.url)
const reply = {
  hello: ['午安', 'Good afternoon'],
  invalid: ['还差一项', 'Check the marked field'],
  disabled: ['暂不可用', 'Unavailable'],
  saved: ['已保存', 'Saved'],
}
function makeCard(media: string[] = []) {
  return {
    format: 'aurelia.character.local',
    schemaVersion: 1,
    id: 'paper-garden',
    version: '0.1.0',
    rights: 'private-preview',
    name: ['纸花园', 'Paper Garden'],
    subtitle: ['风与叶', 'Leaves and wind'],
    description: ['一片柔软的叶子', 'A soft leaf'],
    traits: [
      ['柔软', 'Soft'],
      ['安静', 'Calm'],
      ['沉稳', 'Steady'],
    ],
    scenes: { day: ['白昼', 'Day'], dusk: ['黄昏', 'Dusk'] },
    replies: structuredClone(reply),
    armorReplies: structuredClone(reply),
    media,
  }
}
const all = ['day', 'dusk', 'chibi', 'classic', 'mecha', 'mecha-chibi']
let root: string
let dir: string
let scratch: string

function pngChunk(key: string, data: Buffer) {
  const part = Buffer.alloc(12 + data.length)
  part.writeUInt32BE(data.length)
  part.write(key, 4)
  data.copy(part, 8)
  part.writeUInt32BE(crc32(part.subarray(4, -4)), part.length - 4)
  return part
}
// Encode small blank fixtures. Oversized error fixtures use only a changed
// header, so testing pre-decode limits never needs a large bitmap.
function pixel(width = 1, height = 1, alpha = true, extra = Buffer.alloc(0), gray = false) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = alpha ? (gray ? 4 : 6) : 2
  const row = 1 + width * (alpha ? (gray ? 2 : 4) : 3)
  const bytes = width * height <= 1024 * 1024 ? row * height : 5
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    pngChunk('IHDR', header),
    extra,
    pngChunk('IDAT', deflateSync(Buffer.alloc(bytes))),
    pngChunk('IEND', Buffer.alloc(0)),
  ])
}
function card(data: ReturnType<typeof makeCard> & { motion?: unknown } = makeCard()) {
  writeFileSync(join(dir, 'card.json'), JSON.stringify(data))
}
function theme() {
  return { ...JSON.parse(readFileSync(example, 'utf8')), id: 'paper-garden' }
}
function saveTheme(spec = theme()) {
  writeFileSync(join(dir, 'theme.json'), JSON.stringify(spec))
}
function image(name: string, data = pixel()) {
  mkdirSync(join(dir, 'media'), { recursive: true })
  writeFileSync(join(dir, 'media', name + '.png'), data)
}
const clip = { columns: 2, rows: 1, frames: 2, fps: 6 }
function animated(motion: unknown = { chibi: { idle: clip } }, slots = ['chibi', 'classic']) {
  card({ ...makeCard(slots), schemaVersion: 2, motion })
}
function atlas(name: string, data = pixel(64, 32)) {
  mkdirSync(join(dir, 'motion'), { recursive: true })
  writeFileSync(join(dir, 'motion', name + '.png'), data)
}
function run(code?: string, draft = false, entry = cli) {
  const result = spawnSync(process.execPath, [entry, dir, ...(draft ? ['--draft'] : [])], {
    cwd: root,
    encoding: 'utf8',
    timeout: 10000,
    env: { ...process.env, TMPDIR: scratch, TEMP: scratch, TMP: scratch },
  })
  expect(result.error).toBeUndefined()
  expect(result.stderr).toBe('')
  expect(result.status, result.stdout).toBe(code ? 1 : 0)
  const report = JSON.parse(result.stdout)
  expect(report).toMatchObject(
    code
      ? { ok: false, status: 'rejected', code }
      : { ok: true, status: draft ? 'draft' : 'complete', scope: 'trusted-local' },
  )
  expect(readdirSync(scratch)).toEqual([])
  return report
}
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'au-character-test-'))
  dir = join(root, 'author input')
  scratch = join(root, 'scratch')
  mkdirSync(dir)
  mkdirSync(scratch)
  card()
  saveTheme()
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

describe('trusted local character preflight', () => {
  it('checks the two local theme commands without writing to the source', () => {
    const spec = makeCard()
    spec.replies.hello[0] = '🌿'.repeat(24)
    spec.description[1] = 'Notes: "paper" and { leaves }'
    card(spec)
    const result = run()
    expect(result).not.toHaveProperty('motion')
    expect(result).toMatchObject({
      id: spec.id,
      version: spec.version,
      rights: 'private-preview',
      media: [],
      missing: [],
      totalPixels: 0,
      theme: { check: 'pass', review: 'pass', pairs: 32 },
    })
    expect(readdirSync(dir).sort()).toEqual(['card.json', 'theme.json'])
    for (const mode of ['light', 'dark']) {
      const minima = result.theme.minima[mode]
      expect(minima.text.ratio).toBeGreaterThanOrEqual(4.5)
      expect(minima.focus.ratio).toBeGreaterThanOrEqual(3)
      expect(minima['on-primary'].against).toBe('primary')
    }
    expect(readFileSync(join(dir, 'card.json'), 'utf8')).toBe(JSON.stringify(spec))
    expect(readFileSync(join(dir, 'theme.json'), 'utf8')).toBe(JSON.stringify(theme()))
  })
  it('allows missing declared slots only when explicitly drafting, always checks existing images', () => {
    card(makeCard(all))
    expect(run('MISSING_MEDIA').missing).toEqual(all)
    expect(run(undefined, true).missing).toEqual(all)
    image('day', pixel(1, 1, false))
    expect(run(undefined, true).missing).toEqual(all.slice(1))
    image('classic', pixel(1, 1, false))
    run('PNG_ALPHA', true)
    for (const slot of all.slice(1)) image(slot)
    const result = run()
    expect(result.missing).toEqual([])
    expect(result.totalPixels).toBe(6)
    expect(result.media[0]).toMatchObject({ slot: 'day', width: 1, height: 1, alpha: false })
    expect(result.media[5]).toMatchObject({ slot: 'mecha-chibi', alpha: true })
  })
  it('requires declared pairs, a baseline for armor, distinct names and exact paths', () => {
    for (const slots of [['day'], ['classic'], ['mecha', 'mecha-chibi'], ['day', 'day'], ['other']]) {
      card(makeCard(slots))
      run('MEDIA', true)
    }
    card()
    image('day')
    run('EXTRA_FILE', true)
  })
  it('rejects unexpected files even in a draft and forbids directory entries in place of files', () => {
    const extra = join(dir, 'notes.txt')
    writeFileSync(extra, 'Notes')
    run('EXTRA_FILE', true)
    rmSync(extra)
    card(makeCard(['chibi', 'classic']))
    mkdirSync(join(dir, 'media', 'chibi.png'), { recursive: true })
    run('FILE', true)
  })
  it.skipIf(process.platform === 'win32')('rejects symlinks before reading their targets', () => {
    card(makeCard(['day', 'dusk']))
    mkdirSync(join(dir, 'media'))
    symlinkSync(join(dir, 'theme.json'), join(dir, 'media', 'day.png'))
    run('FILE', true)
    rmSync(join(dir, 'media'), { recursive: true })
    symlinkSync(scratch, join(dir, 'media'))
    run('DIRECTORY', true)
  })
  it('accepts the named noncommercial share-alike declaration without admitting other rights or extra fields', () => {
    const rights = 'CC-BY-NC-SA-4.0'
    card({ ...makeCard(), rights })
    expect(run().rights).toBe(rights)
    expect(run(undefined, true).rights).toBe(rights)
    for (const value of ['CC0-1.0', 'CC-BY-4.0', rights + ' ', 'cc-by-nc-sa-4.0', [rights]]) {
      writeFileSync(join(dir, 'card.json'), JSON.stringify({ ...makeCard(), rights: value }))
      run('RIGHTS')
    }
    writeFileSync(
      join(dir, 'card.json'),
      JSON.stringify({ ...makeCard(), rights, license: 'private-preview' }),
    )
    run('FIELDS')
  })
  it('rejects unsupported versions, public status, unknown fields and duplicate JSON keys', () => {
    card({ ...makeCard(), version: '1.0' })
    run('VERSION')
    card({ ...makeCard(), schemaVersion: 3 })
    run('VERSION')
    card({ ...makeCard(), rights: 'public' })
    run('RIGHTS')
    card({ ...makeCard(), scenes: { day: ['day'], dusk: ['dusk'], ...{ extra: [] } } })
    run('FIELDS')
    const repeated = JSON.stringify(makeCard()).replace('"day":', '"d\\u0061y":[],"day":')
    writeFileSync(join(dir, 'card.json'), repeated)
    run('DUPLICATE_KEY')
    writeFileSync(join(dir, 'card.json'), Buffer.from([0xff]))
    run('JSON')
  })
  it('counts code points and limits both languages to nonempty plain text', () => {
    for (const value of [
      ' ',
      '中文\n',
      '\u202e文字',
      '<em>',
      'https://example.invalid',
      '🌿'.repeat(25),
    ]) {
      const spec = makeCard()
      spec.armorReplies.saved[0] = value
      card(spec)
      expect(run('TEXT').field).toBe('armorReplies.saved[0]')
    }
    const spec = makeCard()
    spec.replies.hello[1] = 'r'.repeat(57)
    card(spec)
    run('TEXT')
  })
  it('rejects a mismatched id, structural defects and unresolved theme review warnings', () => {
    saveTheme({ ...theme(), id: 'garden' })
    run('ID')
    saveTheme({ ...theme(), glyph: 'M10' })
    run('THEME_CHECK')
    const spec = theme()
    spec.dark.radius = '28px'
    saveTheme(spec)
    expect(run('THEME_WARNING').issues[0].severity).toBe('warning')
    spec.dark.text = spec.dark.bg
    saveTheme(spec)
    expect(run('THEME_REVIEW').issues[0].severity).toBe('error')
  })
  it('checks dimensions, PNG framing, stillness, CRC and the end of the stream', () => {
    card(makeCard(['day', 'dusk']))
    for (const data of [pixel(0), pixel(4097), pixel(4096, 2049)]) {
      image('day', data)
      run('PNG_DIMENSIONS', true)
    }
    const broken = pixel()
    broken[broken.length - 1] ^= 1
    for (const data of [
      pixel().subarray(0, 14),
      pixel().subarray(0, -12),
      Buffer.concat([pixel(), Buffer.alloc(1)]),
      pixel(1, 1, true, pngChunk('acTL', Buffer.alloc(8))),
      broken,
    ]) {
      image('day', data)
      run('PNG_FORMAT', true)
    }
  })
  it('checks the aggregate limit before opening any of the PNG files', () => {
    card(makeCard(all))
    for (const slot of all.slice(0, 4)) {
      image(slot)
      truncateSync(join(dir, 'media', slot + '.png'), 12 * 1024 * 1024)
    }
    run('TOTAL_BYTES', true)
  })
  it('bounds file sizes and aggregate pixels before decoding', () => {
    card(makeCard(all))
    for (const slot of all) image(slot, pixel(4096, 2048))
    run('TOTAL_PIXELS')
    truncateSync(join(dir, 'media/day.png'), 12 * 1024 * 1024 + 1)
    run('FILE_SIZE', true)
    truncateSync(join(dir, 'theme.json'), 65537)
    expect(run('FILE_SIZE').field).toBe('theme.json')
  })
})

describe('local motion sheets', () => {
  it('keeps the idle, reaction and show blocks in codec order in a standalone skill', () => {
    expect(idleActions).toEqual(IDLE_ACTIONS)
    expect(reactionActions).toEqual(REACTION_ACTIONS)
    expect(showActions).toEqual(SHOW_ACTIONS)
    expect(routineActions).toEqual(ROUTINE_ACTIONS)
    expect(motionActions).toHaveLength(72)
    expect(new Set(motionActions).size).toBe(72)
    for (const name of ['aurelia-character', 'aurelia-theme'])
      cpSync(new URL('../../skills/' + name + '/scripts', import.meta.url), join(root, name, 'scripts'), {
        recursive: true,
      })
    const track = Object.fromEntries(motionActions.map((name: string) => [name, clip]))
    const slots = ['chibi', 'classic', 'mecha', 'mecha-chibi']
    animated({ chibi: track, classic: track }, slots)
    for (const slot of slots) image(slot)
    for (const variant of ['chibi', 'classic'])
      for (const name of motionActions) atlas(variant + '-' + name)
    const report = run(undefined, false, join(root, 'aurelia-character/scripts/check.mjs'))
    expect(report.motion).toHaveLength(144)
    expect(report.missing).toEqual([])
    expect(report.totalPixels).toBe(4 + 144 * 64 * 32)
  })

  it('accepts a single ambient track and never treats reaction names as input or action handlers', () => {
    animated({ classic: { password: clip } })
    expect(run('MOTION_IDLE', true).field).toBe('motion.classic')
    for (const field of ['value', 'selector', 'onFocus', 'url', 'trigger', 'delay']) {
      animated({ classic: { idle: clip, password: { ...clip, [field]: 'not allowed' } } })
      expect(run('FIELDS', true).field).toBe('motion.classic.password')
    }
    animated({ chibi: { idle: clip, randomIdle: clip } })
    expect(run('MOTION_KEYS', true).field).toBe('motion.chibi')
    animated({ classic: { idle: clip, password: clip, bird: clip } })
    image('chibi')
    image('classic')
    atlas('classic-idle')
    atlas('classic-password')
    expect(run('MISSING_MEDIA').missing).toEqual(['motion/classic-bird.png'])
    atlas('classic-bird', pixel(64, 34))
    expect(run('MOTION_SIZE', true).field).toBe('motion/classic-bird.png')
    atlas('classic-bird')
    expect(run().motion.map((v: { action: string }) => v.action)).toEqual(['idle', 'password', 'bird'])
  })

  it('validates any one show segment without accepting playback instructions or bypassing timing limits', () => {
    for (const action of ['routine', 'routine1', 'routine00', 'routine11', 'sequence', 'after']) {
      animated({ classic: { idle: clip, [action]: clip } })
      expect(run('MOTION_KEYS', true).field).toBe('motion.classic')
    }
    animated({ classic: { idle: clip, routine02: { ...clip, next: 'routine01' } } })
    expect(run('FIELDS', true).field).toBe('motion.classic.routine02')
    animated({ classic: { idle: clip, routine02: { columns: 7, rows: 7, frames: 49, fps: 6 } } })
    expect(run('MOTION_VALUES', true).field).toBe('motion.classic.routine02')
    animated({ classic: { idle: clip, routine02: clip } })
    image('chibi')
    image('classic')
    atlas('classic-idle')
    atlas('classic-routine02')
    expect(run().motion.map((v: { action: string }) => v.action)).toEqual(['idle', 'routine02'])
  })

  it('accepts the complete repertoire without armor in a standalone pair of skills', () => {
    expect(repertoireActions).toEqual(REPERTOIRE_ACTIONS)
    for (const name of ['aurelia-character', 'aurelia-theme']) {
      cpSync(new URL('../../skills/' + name + '/scripts', import.meta.url), join(root, name, 'scripts'), {
        recursive: true,
      })
    }
    const actions = ['idle', 'hello', 'invalid', 'disabled', 'saved', ...REPERTOIRE_ACTIONS]
    const track = Object.fromEntries(actions.map((name) => [name, clip]))
    animated({ chibi: track, classic: track })
    for (const variant of ['chibi', 'classic']) {
      image(variant)
      for (const action of actions) atlas(variant + '-' + action)
    }
    const report = run(undefined, false, join(root, 'aurelia-character/scripts/check.mjs'))
    expect(report.motion).toHaveLength(48)
    expect(report.totalPixels).toBe(2 + 48 * 64 * 32)
    expect(report.missing).toEqual([])
    expect(report.media.map((item: { slot: string }) => item.slot)).toEqual(['chibi', 'classic'])
  })

  it('keeps the local repertoire closed and checks extended sheets against their own idle', () => {
    animated({ classic: { typing: clip } })
    expect(run('MOTION_IDLE', true).field).toBe('motion.classic')
    animated({ chibi: { idle: clip, dance: { ...clip, src: 'dance.png' } } })
    expect(run('FIELDS', true).field).toBe('motion.chibi.dance')
    animated({ chibi: { idle: clip, applause: { ...clip, fps: 25 } } })
    expect(run('MOTION_VALUES', true).field).toBe('motion.chibi.applause')
    animated({ chibi: { idle: clip, customDance: clip } })
    expect(run('MOTION_KEYS', true).field).toBe('motion.chibi')
    animated({ chibi: { idle: clip, heart: clip } })
    image('chibi')
    image('classic')
    atlas('chibi-idle')
    expect(run('MISSING_MEDIA').missing).toEqual(['motion/chibi-heart.png'])
    atlas('chibi-heart', pixel(64, 33))
    expect(run('MOTION_SIZE', true).field).toBe('motion/chibi-heart.png')
  })

  it('preserves strict v1 data and requires an explicit v2 motion declaration', () => {
    card({ ...makeCard(), motion: { chibi: { idle: clip } } })
    run('FIELDS')
    card({ ...makeCard(), schemaVersion: 2 })
    run('FIELDS')
    card()
    mkdirSync(join(dir, 'motion'))
    run('EXTRA_FILE', true)
  })

  it('accepts one animated proportion, keeps fallback portraits and reports every asset', () => {
    const idle = { columns: 8, rows: 8, frames: 64, fps: 8 }
    const hello = { columns: 2, rows: 2, frames: 3, fps: 24 }
    animated({ classic: { idle, hello } })
    image('chibi')
    image('classic')
    const first = pixel(256, 384, true, Buffer.alloc(0), true)
    const second = pixel(64, 96)
    atlas('classic-idle', first)
    atlas('classic-hello', second)
    const result = run()
    expect(result.media.map((item: { slot: string }) => item.slot)).toEqual(['chibi', 'classic'])
    expect(result.motion).toEqual([
      {
        variant: 'classic',
        action: 'idle',
        ...idle,
        width: 256,
        height: 384,
        frameWidth: 32,
        frameHeight: 48,
        alpha: true,
        bytes: first.length,
      },
      {
        variant: 'classic',
        action: 'hello',
        ...hello,
        width: 64,
        height: 96,
        frameWidth: 32,
        frameHeight: 48,
        alpha: true,
        bytes: second.length,
      },
    ])
    expect(result.totalPixels).toBe(256 * 384 + 64 * 96 + 2)
    const jsonBytes = ['card.json', 'theme.json'].reduce(
      (n, file) => n + readFileSync(join(dir, file)).length,
      0,
    )
    expect(result.totalBytes).toBe(jsonBytes + 2 * pixel().length + first.length + second.length)
    expect(result.theme.minima.dark.focus.ratio).toBeGreaterThanOrEqual(3)
  })

  it('allows all named actions and independent frame sizes for both proportions', () => {
    const actions = [
      'idle',
      'hello',
      'equip',
      'guard',
      'saved',
      'invalid',
      'disabled',
      'sleep',
      'peek',
      'lift',
      'tug',
    ]
    animated(
      {
        chibi: Object.fromEntries(actions.map((action) => [action, clip])),
        classic: { idle: { ...clip, columns: 1, rows: 2 } },
      },
      all,
    )
    for (const slot of all) image(slot)
    for (const action of actions) atlas('chibi-' + action)
    atlas('classic-idle', pixel(512, 1024))
    const result = run()
    expect(result.motion).toHaveLength(12)
    expect(result.media).toHaveLength(6)
    expect(result.motion.at(-1)).toMatchObject({ frameWidth: 512, frameHeight: 512 })
    expect(result.missing).toEqual([])
  })

  it.each(['lift', 'tug'])(
    'permits %s alone with a matching idle and validates its own grid',
    (action) => {
      animated({ chibi: { idle: clip }, classic: { [action]: clip } })
      expect(run('MOTION_IDLE', true).field).toBe('motion.classic')
      animated({ classic: { idle: clip, [action]: { ...clip, src: 'extra.png' } } })
      expect(run('FIELDS', true).field).toBe('motion.classic.' + action)
      animated({ classic: { idle: clip, [action]: { ...clip, fps: 25 } } })
      expect(run('MOTION_VALUES', true).field).toBe('motion.classic.' + action)
      animated({ classic: { idle: clip, [action]: clip } })
      image('chibi')
      image('classic')
      atlas('classic-idle')
      const file = 'classic-' + action
      expect(run('MISSING_MEDIA').missing).toEqual(['motion/' + file + '.png'])
      atlas(file, pixel(64, 33))
      expect(run('MOTION_SIZE').field).toBe('motion/' + file + '.png')
      atlas(file)
      const complete = run()
      expect(complete.motion.map((entry: { action: string }) => entry.action)).toEqual(['idle', action])
      expect(complete.totalPixels).toBe(2 + 2 * 64 * 32)
    },
  )

  it.each([
    ['lift', 'tug'],
    ['typing', 'dance'],
  ])('charges %s and %s to the same budget as their idle and portraits', (first, second) => {
    const grid = { columns: 8, rows: 4, frames: 32, fps: 8 }
    animated({ chibi: { idle: grid, [first]: grid, [second]: grid } })
    image('chibi', pixel(4096, 2048))
    image('classic')
    const files = ['idle', first, second].map((action) => 'chibi-' + action)
    for (const name of files) atlas(name, pixel(4096, 2048))
    expect(run('TOTAL_PIXELS').field).toBe('motion/chibi-' + second + '.png')
    for (const file of ['media/chibi', ...files.map((name) => 'motion/' + name)])
      truncateSync(join(dir, file + '.png'), 12 * 1024 * 1024)
    run('TOTAL_BYTES')
  })

  it('rejects unknown variants, unknown actions, custom paths and missing fallback data', () => {
    for (const value of [
      null,
      [],
      {},
      { third: { idle: clip } },
      { chibi: [] },
      { classic: { other: clip } },
    ]) {
      animated(value)
      run('MOTION_KEYS', true)
    }
    animated({ chibi: { idle: clip }, classic: { hello: clip } })
    run('MOTION_IDLE', true)
    animated({ chibi: { idle: { ...clip, src: 'custom.png' } } })
    run('FIELDS', true)
    animated({ chibi: { idle: clip } }, ['day', 'dusk'])
    run('MOTION_MEDIA', true)
    for (const action of ['equip', 'guard']) {
      animated({ classic: { idle: clip, [action]: clip } })
      run('MOTION_MEDIA', true)
    }
  })

  it('rejects fractional or unsafe values, empty last rows and clips over eight seconds', () => {
    for (const changes of [
      { columns: 0 },
      { columns: 11 },
      { columns: 2.5 },
      { rows: -1 },
      { rows: 11 },
      { frames: 1 },
      { frames: 3 },
      { frames: 2, rows: 2 },
      { frames: 65, columns: 10, rows: 7, fps: 12 },
      { rows: 5, columns: 10, frames: 49, fps: 6 },
      { fps: '12' },
      { fps: 5 },
      { fps: 25 },
      { fps: Number.MAX_SAFE_INTEGER + 1 },
    ]) {
      animated({ chibi: { idle: { ...clip, ...changes } } })
      expect(run('MOTION_VALUES', true).field).toBe('motion.chibi.idle')
    }
  })

  it('reports missing files and still checks existing clips when idle is missing from a draft', () => {
    animated({ chibi: { idle: clip, hello: clip, saved: clip } })
    image('classic')
    atlas('chibi-saved')
    atlas('chibi-hello', pixel(66, 32))
    run('MOTION_SIZE', true)
    atlas('chibi-hello')
    const report = run(undefined, true)
    expect(report.motion).toHaveLength(2)
    expect(report.missing).toEqual(['chibi', 'motion/chibi-idle.png'])
    expect(run('MISSING_MEDIA').missing).toEqual(report.missing)
    image('chibi')
    expect(run('MISSING_MEDIA').field).toBe('motion')
  })

  it('rejects truncated, animated, opaque, indivisible and out-of-range motion atlases', () => {
    animated()
    atlas('chibi-idle', pixel(64, 32).subarray(0, -12))
    run('PNG_FORMAT', true)
    atlas('chibi-idle', pixel(64, 32, true, pngChunk('acTL', Buffer.alloc(8))))
    run('PNG_FORMAT', true)
    atlas('chibi-idle', pixel(64, 32, false))
    run('PNG_ALPHA', true)
    for (const [width, height] of [
      [65, 32],
      [62, 32],
      [64, 31],
      [1026, 32],
      [64, 513],
    ]) {
      atlas('chibi-idle', pixel(width, height))
      run('MOTION_GRID', true)
    }
    animated({ chibi: { idle: { ...clip, rows: 2, frames: 4 } } })
    atlas('chibi-idle', pixel(64, 65))
    run('MOTION_GRID', true)
    atlas('chibi-idle', pixel(4097, 32))
    run('PNG_DIMENSIONS', true)
  })

  it('rejects undeclared or misnamed resources even in draft mode', () => {
    animated()
    atlas('chibi-idle')
    atlas('chibi-equip')
    run('EXTRA_FILE', true)
    rmSync(join(dir, 'motion'), { recursive: true })
    atlas('classic-idle')
    run('EXTRA_FILE', true)
    rmSync(join(dir, 'motion'), { recursive: true })
    image('chibi-idle')
    run('EXTRA_FILE', true)
  })

  it.skipIf(process.platform === 'win32')('rejects symlinked motion folders and files', () => {
    animated()
    symlinkSync(scratch, join(dir, 'motion'))
    run('DIRECTORY', true)
    rmSync(join(dir, 'motion'))
    mkdirSync(join(dir, 'motion'))
    symlinkSync(join(dir, 'card.json'), join(dir, 'motion', 'chibi-idle.png'))
    run('FILE', true)
  })

  it('charges portrait and motion bytes and pixels to a shared budget', () => {
    const sheet = { columns: 8, rows: 4, frames: 32, fps: 12 }
    animated({ chibi: { idle: sheet, saved: sheet } })
    for (const name of ['chibi', 'classic']) image(name, pixel(4096, 2048))
    for (const name of ['chibi-idle', 'chibi-saved']) atlas(name, pixel(4096, 2048))
    expect(run('TOTAL_PIXELS').field).toBe('motion/chibi-saved.png')
    for (const file of ['media/chibi', 'media/classic', 'motion/chibi-idle', 'motion/chibi-saved'])
      truncateSync(join(dir, file + '.png'), 12 * 1024 * 1024)
    run('TOTAL_BYTES')
    truncateSync(join(dir, 'motion/chibi-idle.png'), 12 * 1024 * 1024 + 1)
    run('FILE_SIZE')
  })
})
