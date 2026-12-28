// Trusted local sources only. Test the compiled package with synthetic PNG
// fixtures and an offline, isolated Chromium Headless Shell for --portraits.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  existsSync,
  rmSync,
  writeFileSync,
  symlinkSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { crc32, deflateSync } from 'node:zlib'
import {
  decodeCharacterPack,
  fingerprintCharacterPack,
  MAX_PACK_BYTES,
  REPERTOIRE_ACTIONS,
  REPERTOIRE_HEADER_BYTES,
  AMBIENT_HEADER_BYTES,
  IDLE_ACTIONS,
  REACTION_ACTIONS,
  SHOW_ACTIONS,
  ROUTINE_ACTIONS,
} from '../../packages/characters/dist/index.js'
import { fitMotionFrames, indexClip } from '../../scripts/character-indexed.mjs'
import { createCharacterCollection } from '../../packages/characters/dist/collection.js'

const home = fileURLToPath(new URL('../../', import.meta.url))
const cli = join(home, 'scripts/character-export.mjs')
const marker = 'PrivateOnlyMarker'
const template = JSON.parse(readFileSync(join(home, 'skills/aurelia-theme/scripts/sample.json'), 'utf8'))
const theme = { ...template, id: 'paper-cove' }
const conversation = {
  hello: [marker, marker],
  saved: [marker, marker],
  invalid: [marker, marker],
  disabled: [marker, marker],
}
const example = {
  format: 'aurelia.character.local',
  schemaVersion: 1,
  id: theme.id,
  version: '0.4.0',
  rights: 'private-preview',
  name: [marker, marker],
  subtitle: [marker, marker],
  description: [marker, marker],
  traits: [
    [marker, marker],
    [marker, marker],
    [marker, marker],
  ],
  scenes: { day: [marker, marker], dusk: [marker, marker] },
  replies: conversation,
  armorReplies: conversation,
  media: [],
}

function chunk(type, payload) {
  const complete = Buffer.alloc(12 + payload.length)
  complete.writeUInt32BE(payload.length)
  complete.write(type, 4)
  payload.copy(complete, 8)
  complete.writeUInt32BE(crc32(complete.subarray(4, -4)), complete.length - 4)
  return complete
}
function picture(w = 12, h = 6, kind = 'mixed', cellW = 0, cellH = 0) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(w)
  header.writeUInt32BE(h, 4)
  header[8] = 8
  header[9] = 6
  const rows = Buffer.alloc(h * (w * 4 + 1))
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const offset = y * (w * 4 + 1) + 1 + x * 4
      rows[offset] = 215
      rows[offset + 1] = 141
      rows[offset + 2] = 89
      rows[offset + 3] =
        kind === 'transparent' ? 0 : kind === 'opaque' ? 255 : x < w / 3 ? 0 : x < (2 * w) / 3 ? 127 : 255
      if (kind === 'grid') {
        const frame = Math.floor(y / cellH) * (w / cellW) + Math.floor(x / cellW)
        rows.writeUInt32BE([0xff0000ff, 0x00ff00ff, 0x0000ffff, 0xff00ffff][frame % 4], offset)
      }
      if (kind === 'gradient') {
        rows[offset] = ((x % cellW) * 255) / cellW
        rows[offset + 1] = ((y % cellH) * 255) / cellH
        rows[offset + 2] = 112
        rows[offset + 3] = x % cellW < 4 ? 0 : 255
      }
    }
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', header),
    chunk('tEXt', Buffer.from('Comment\0' + marker)),
    chunk('IDAT', kind === 'invalid' ? Buffer.from('fixture') : deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const scratch = mkdtempSync(join(tmpdir(), 'ak-source-'))
const src = join(scratch, 'input data')
const decoderTmp = join(scratch, 'temp')
const artifacts = join(home, 'artifacts')
let output

function create(card) {
  rmSync(src, { force: true, recursive: true })
  mkdirSync(src)
  writeFileSync(join(src, 'card.json'), JSON.stringify(card))
  writeFileSync(join(src, 'theme.json'), JSON.stringify(theme))
  if (card.media.length) mkdirSync(join(src, 'media'))
  for (const slot of card.media) {
    const png = slot === 'classic' ? picture(400, 800) : slot === 'mecha' ? picture(640, 320) : picture()
    writeFileSync(join(src, 'media', slot + '.png'), png)
  }
  if (card.motion) {
    mkdirSync(join(src, 'motion'))
    for (const variant of Object.keys(card.motion)) {
      writeFileSync(join(src, 'motion', variant + '-idle.png'), picture(64, 32))
    }
  }
}
function run(dest, args = [], code, source = src) {
  const wantsBrowser =
    args.includes('--portraits') &&
    !['USAGE', 'NO_PORTRAITS', 'NO_MOTION', 'MISSING_MEDIA', 'EXTRA_FILE', 'AUTHOR'].includes(code)
  const env = { ...process.env, TMPDIR: decoderTmp, TEMP: decoderTmp, TMP: decoderTmp }
  if (!wantsBrowser) env.AU_HEADLESS_SHELL = join(scratch, 'nonexistent-browser')
  const result = spawnSync(process.execPath, [cli, source, dest, ...args], {
    cwd: home,
    encoding: 'utf8',
    env,
    timeout: 70000,
  })
  if (result.stderr) process.stderr.write(result.stderr)
  assert.equal(result.error, undefined)
  assert.equal(result.status, code ? 1 : 0, result.stdout)
  const report = JSON.parse(result.stdout)
  assert.equal(report.ok, !code)
  if (code) assert.equal(report.code, code, result.stdout)
  if (!wantsBrowser) assert.equal(result.stderr, '')
  if (wantsBrowser) {
    const lines = result.stderr
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line))
    assert.equal(lines[0].event, 'start')
    assert.equal(lines[1].event, 'decode')
    assert.equal(lines[0].connection, 'pipe')
    assert.equal(existsSync(lines[0].profile), false)
    assert.equal(lines.filter((line) => line.event === 'closed' && line.remaining.length === 0).length, 2)
  }
  assert.deepEqual(readdirSync(decoderTmp), [])
  return report
}
async function read(name, report, license = 'private-preview') {
  const bytes = readFileSync(name)
  for (const excluded of [
    marker,
    scratch,
    'card.json',
    'theme.json',
    'asset.png',
    'day.png',
    'dusk.png',
    report.motion ? 'motion/' : 'motion',
    'replies',
    '__proto__',
    theme.frame,
    theme.glyph,
  ]) {
    assert.ok(!bytes.includes(excluded), 'Unexpected source information in .aur')
  }
  assert.equal(bytes.includes(Buffer.from('89504e470d0a1a0a', 'hex')), false)
  assert.equal(report.fingerprint, await fingerprintCharacterPack(bytes))
  assert.equal(report.bytes, bytes.length)
  assert.equal(report.container, bytes[7])
  const pack = decodeCharacterPack(bytes)
  const header = [undefined, 32, 140, 164, 392, 896][report.container]
  const staticBytes = Object.values(pack.assets).reduce((n, image) => n + image.pixels.length, 0)
  const motionBytes = (report.motion ?? []).reduce(
    (n, clip) => n + 1024 + clip.width * clip.height * clip.frames,
    0,
  )
  assert.equal(
    header + Buffer.byteLength(JSON.stringify(pack.manifest)) + staticBytes + motionBytes,
    bytes.length,
  )
  assert.equal(report.license, license)
  assert.equal(pack.manifest.license, license)
  assert.equal(pack.manifest.id, theme.id)
  assert.deepEqual(pack.manifest.name, theme.labels)
  assert.equal(pack.manifest.appearance.radiusPx, 12)
  assert.equal(pack.manifest.appearance.light.text, theme.light.text)
  assert.deepEqual(pack.warnings, [])
  return pack
}
function mapped(clip, i) {
  const start = clip.indices[i] * 4
  return [...clip.palette.subarray(start, start + 4)]
}
function verifyQuantizer() {
  const width = 96,
    height = 96,
    frames = 3,
    area = width * height
  const rgba = new Uint8ClampedArray(area * frames * 4)
  for (let i = 0; i < area * frames; i++) {
    const x = i % width,
      y = Math.floor(i / width) % height
    const a = Math.min(255, Math.max(0, Math.round((43 - Math.hypot(x - 48, y - 48)) * 22)))
    rgba.set([x * 2, 32 + y * 2, 64 + (x + y) * 0.75, a], i * 4)
  }
  const input = { width, height, frames, rgba }
  const clip = indexClip(input)
  assert.deepEqual(clip, indexClip(input))
  assert.deepEqual([...clip.palette.slice(0, 4)], [0, 0, 0, 0])
  assert.deepEqual(clip.indices.slice(0, area), clip.indices.slice(area, area * 2))
  let error = 0,
    n = 0
  for (let i = 0; i < area; i++) {
    const a = rgba[i * 4 + 3]
    if (!a) {
      assert.equal(clip.indices[i], 0)
      continue
    }
    const result = mapped(clip, i)
    if (a === 255) assert.equal(result[3], 255)
    else assert.ok(result[3] > 0 && result[3] < 255)
    for (let k = 0; k < 3; k++) error += ((result[k] * result[3] - rgba[i * 4 + k] * a) / 255) ** 2
    error += (result[3] - a) ** 2
    n += 4
  }
  const rmse = Math.sqrt(error / n)
  assert.ok(rmse < 8, 'Excessive visible color or alpha error: ' + rmse)
  assert.equal(
    fitMotionFrames([{ frameWidth: 32, frameHeight: 512, frames: 2 }], MAX_PACK_BYTES),
    undefined,
  )
  assert.equal(fitMotionFrames([{ frameWidth: 32, frameHeight: 32, frames: 2 }], 2047), undefined)
  assert.deepEqual(fitMotionFrames([{ frameWidth: 32, frameHeight: 32, frames: 2 }], 2048), [
    { width: 32, height: 32 },
  ])
  console.log(
    'PASS deterministic multi-frame quantization, synthetic premultiplied RGBA RMSE',
    rmse.toFixed(2),
  )
}
try {
  mkdirSync(decoderTmp)
  mkdirSync(artifacts, { recursive: true })
  output = mkdtempSync(join(artifacts, 'au-export-test-'))
  console.log(new Date().toISOString(), process.pid, scratch, output)
  verifyQuantizer()
  const basic = join(output, 'palette.aur')
  create(example)
  const report = run(basic)
  const palette = await read(basic, report)
  assert.equal(report.container, 1)
  assert.deepEqual(palette.assets, {})
  assert.equal(palette.manifest.publisher, 'local')
  assert.equal(palette.manifest.author, 'Local Author')
  assert.equal(palette.manifest.appearance.motif, 'spark')
  assert.equal(run(basic).status, 'unchanged')
  const snapshot = readFileSync(basic)
  run(basic, ['--publisher', 'other'], 'EXISTS')
  assert.deepEqual(readFileSync(basic), snapshot)
  run(join(output, 'empty.aur'), ['--portraits'], 'NO_PORTRAITS')
  run(join(output, 'empty.aur'), ['--motion'], 'USAGE')
  run(join(output, 'empty.aur'), ['--portraits', '--motion'], 'NO_MOTION')
  for (const flags of [
    ['--legacy-motion'],
    ['--motion', '--legacy-motion'],
    ['--portraits', '--legacy-motion'],
    ['--portraits', '--motion', '--legacy-motion', '--legacy-motion'],
  ])
    run(join(output, 'empty.aur'), flags, 'USAGE')
  run(join(output, 'empty.aur'), ['--portraits', '--motion', '--legacy-motion'], 'NO_MOTION')
  const invalidTarget = join(scratch, 'outside.aur')
  run(invalidTarget, [], 'DESTINATION')
  assert.equal(existsSync(invalidTarget), false)
  run(join(output, 'input.aur.js'), [], 'DESTINATION')
  run(join(output, 'unsafe.aur'), ['--draft'], 'USAGE')
  run(join(output, 'unsafe.aur'), ['--publisher', 'other', '--publisher', 'third'], 'USAGE')
  run(join(output, 'unsafe.aur'), ['--author', 'https://example.invalid/'], 'TEXT')
  run(join(output, 'unsafe.aur'), ['--motif', 'unknown'], 'ENUM')
  if (process.platform !== 'win32') {
    const redirect = join(output, 'redirect')
    symlinkSync(scratch, redirect, 'dir')
    run(join(redirect, 'outside.aur'), [], 'DIRECTORY')
    assert.equal(existsSync(invalidTarget), false)
    const alias = join(output, 'alias.aur')
    symlinkSync(basic, alias)
    run(alias, [], 'EXISTS')
    const inputAlias = join(scratch, 'alias-input')
    symlinkSync(src, inputAlias, 'dir')
    run(join(output, 'unsafe.aur'), [], 'DIRECTORY', inputAlias)
    assert.deepEqual(readFileSync(basic), snapshot)
  }
  console.log('PASS palette-only, no browser, idempotence, no replacement or path escape')
  const names = ['chibi', 'classic']
  const withPet = join(output, 'with-pet.aur')
  create({ ...example, media: names })
  const pet = await read(withPet, run(withPet, ['--portraits']))
  assert.deepEqual(pet.manifest.optional, ['portrait.v1'])
  assert.deepEqual(Object.keys(pet.assets), names)
  assert.deepEqual([pet.assets.chibi.width, pet.assets.chibi.height], [12, 6])
  assert.deepEqual([pet.assets.classic.width, pet.assets.classic.height], [256, 512])
  assert.deepEqual([...pet.assets.chibi.pixels.slice(0, 4)], [0, 0, 0, 0])
  assert.equal(pet.assets.chibi.pixels[6 * 4 + 3], 127)
  assert.equal(pet.assets.chibi.pixels[10 * 4 + 3], 255)
  console.log('PASS v1 static paired portraits, actual transparency, no upscaling, 512px cap')
  for (const flags of [
    ['--portrait-edge', '384'],
    ['--portraits', '--portrait-edge', '256', '--portrait-edge', '512'],
    ...['255', '513', '0480', '480.5', '5e2', 'abc', '0'].map((value) => [
      '--portraits',
      '--portrait-edge',
      value,
    ]),
  ])
    run(join(output, 'invalid-edge.aur'), flags, 'USAGE')
  for (const edge of [256, 480, 512]) {
    const dest = join(output, 'portrait-' + edge + '.aur')
    const report = run(dest, ['--portraits', '--portrait-edge', String(edge)])
    assert.equal(report.portraitEdge, edge)
    const resized = await read(dest, report)
    assert.deepEqual([resized.assets.classic.width, resized.assets.classic.height], [edge / 2, edge])
    assert.deepEqual([resized.assets.chibi.width, resized.assets.chibi.height], [12, 6])
    if (edge === 512) assert.deepEqual(readFileSync(dest), readFileSync(withPet))
    else assert.ok(readFileSync(dest).length < readFileSync(withPet).length)
  }
  console.log('PASS bounded portrait cap, no upscaling and default byte compatibility')
  const animated = {
    ...example,
    schemaVersion: 2,
    media: ['day', 'dusk', ...names, 'mecha', 'mecha-chibi'],
    motion: { chibi: { idle: { columns: 2, rows: 1, frames: 2, fps: 6 } } },
  }
  create(animated)
  const all = join(output, 'nested', 'with-armor.aur')
  const v2 = await read(
    all,
    run(all, ['--publisher', 'studio', '--author', 'Aurelia Studio', '--motif', 'wing', '--portraits']),
  )
  assert.equal(v2.manifest.publisher, 'studio')
  assert.equal(v2.manifest.author, 'Aurelia Studio')
  assert.equal(v2.manifest.appearance.motif, 'wing')
  assert.deepEqual(v2.manifest.optional, ['portrait.v1', 'armor.v1'])
  assert.equal(v2.motion, undefined)
  assert.deepEqual(Object.keys(v2.assets), ['chibi', 'classic', 'mecha', 'mecha-chibi'])
  assert.deepEqual([v2.assets.mecha.width, v2.assets.mecha.height], [512, 256])
  assert.equal(run(basic).status, 'unchanged')
  assert.deepEqual(readFileSync(basic), snapshot)
  console.log(
    'PASS v2 full source produces the same pure palette, optionally four portraits, no photo or atlas',
  )
  const rejected = join(output, 'rejected.aur')
  const motionFile = join(output, 'motion.aur')
  const motionFlags = ['--portraits', '--motion', '--version', '0.5.0']
  const grid = { columns: 2, rows: 2, frames: 3, fps: 9 }
  create({ ...animated, motion: { chibi: { idle: grid, peek: grid }, classic: { idle: grid } } })
  for (const name of ['chibi-idle', 'chibi-peek', 'classic-idle'])
    writeFileSync(join(src, 'motion', name + '.png'), picture(1024, 512, 'grid', 512, 256))
  const motionReport = run(motionFile, motionFlags)
  assert.equal(motionReport.container, 2)
  assert.equal(motionReport.profile, 'motion')
  assert.equal(motionReport.version, '0.5.0')
  const library = createCharacterCollection()
  try {
    await library.install(snapshot, { apply: true })
    const upgraded = await library.install(readFileSync(motionFile), {
      apply: true,
      expectedCurrent: report.fingerprint,
    })
    assert.equal(upgraded.previousVersion, report.version)
    assert.ok((await library.resolve()).companion.content.motion)
    await library.rollback(upgraded.key, upgraded.fingerprint)
    assert.equal((await library.resolve()).theme.fingerprint, report.fingerprint)
  } finally {
    library.close()
  }
  const moving = await read(motionFile, motionReport)
  assert.deepEqual(moving.manifest.schema, { major: 1, minor: 1 })
  assert.deepEqual(moving.manifest.optional, ['portrait.v1', 'armor.v1', 'motion.v1'])
  assert.equal(motionReport.motion.length, 3)
  for (const clip of [moving.motion.chibi.idle, moving.motion.chibi.peek, moving.motion.classic.idle]) {
    assert.equal(clip.width, 256)
    assert.equal(clip.height, 128)
    assert.equal(clip.fps, 9)
    assert.equal(clip.frames, 3)
    assert.equal(clip.palette.length, 1024)
    assert.equal(clip.indices.length, 256 * 128 * 3)
    assert.deepEqual([...clip.palette.slice(0, 4)], [0, 0, 0, 0])
    const stride = clip.width * clip.height
    for (let frame = 0; frame < 3; frame++) {
      assert.equal(new Set(clip.indices.subarray(frame * stride, (frame + 1) * stride)).size, 1)
      assert.deepEqual(
        mapped(clip, frame * stride),
        [
          [255, 0, 0, 255],
          [0, 255, 0, 255],
          [0, 0, 255, 255],
        ][frame],
      )
    }
  }
  assert.equal(run(motionFile, motionFlags).status, 'unchanged')
  writeFileSync(join(src, 'motion/chibi-idle.png'), picture(1024, 512, 'transparent'))
  run(rejected, motionFlags, 'EMPTY_FRAME')
  assert.equal(existsSync(rejected), false)
  console.log('PASS v2 motion, no neighboring pixel bleed or unused cells, empty frames rejected')
  // Both new clips are independently optional. Excluding them must produce
  // precisely the earlier v2 bytes, even if the authoring draft has changed.
  const legacyFlags = [...motionFlags, '--legacy-motion']
  create({
    ...animated,
    motion: { chibi: { idle: grid, peek: grid, lift: grid }, classic: { idle: grid, tug: grid } },
  })
  for (const name of ['chibi-idle', 'chibi-peek', 'classic-idle'])
    writeFileSync(join(src, 'motion', name + '.png'), picture(1024, 512, 'grid', 512, 256))
  run(rejected, legacyFlags, 'MISSING_MEDIA')
  assert.equal(existsSync(rejected), false)
  for (const name of ['chibi-lift', 'classic-tug'])
    writeFileSync(join(src, 'motion', name + '.png'), picture(1024, 512, 'gradient', 512, 256))
  assert.equal(run(basic).status, 'unchanged')
  const staticOnly = join(output, 'carry-static.aur')
  const portraitReport = run(staticOnly, ['--portraits'])
  assert.equal(portraitReport.container, 1)
  assert.equal((await read(staticOnly, portraitReport)).motion, undefined)
  const legacy = run(motionFile, legacyFlags)
  assert.equal(legacy.status, 'unchanged')
  assert.equal(legacy.container, 2)
  assert.deepEqual(legacy.omitted, ['chibi.lift', 'classic.tug'])
  assert.equal(legacy.fingerprint, motionReport.fingerprint)
  const carryFile = join(output, 'carry.aur')
  const carryFlags = ['--portraits', '--motion', '--version', '0.6.0']
  const carryReport = run(carryFile, carryFlags)
  const carry = await read(carryFile, carryReport)
  assert.equal(carryReport.container, 3)
  assert.equal(carry.manifest.version, '0.6.0')
  assert.deepEqual(carry.manifest.schema, { major: 1, minor: 2 })
  assert.deepEqual(carry.manifest.optional, ['portrait.v1', 'armor.v1', 'motion.v1', 'carry.v1'])
  assert.equal(carryReport.motion.length, 5)
  assert.equal(carry.motion.chibi.tug, undefined)
  assert.equal(carry.motion.classic.lift, undefined)
  for (const clip of [carry.motion.chibi.lift, carry.motion.classic.tug]) {
    assert.equal(clip.frames, 3)
    assert.equal(clip.fps, 9)
    assert.equal(clip.indices.length, 256 * 128 * 3)
    assert.ok(new Set(clip.indices).size > 200)
  }
  run(motionFile, carryFlags, 'EXISTS')
  assert.equal(await fingerprintCharacterPack(readFileSync(motionFile)), motionReport.fingerprint)
  writeFileSync(join(src, 'motion/classic-tug.png'), picture(1024, 512, 'transparent'))
  assert.equal(run(rejected, carryFlags, 'EMPTY_FRAME').field, 'tug')
  assert.equal(existsSync(rejected), false)
  for (const [variant, action] of [
    ['chibi', 'lift'],
    ['classic', 'tug'],
  ]) {
    const two = { columns: 2, rows: 1, frames: 2, fps: 6 }
    create({ ...animated, media: names, motion: { [variant]: { idle: two, [action]: two } } })
    writeFileSync(join(src, 'motion', variant + '-' + action + '.png'), picture(64, 32, 'grid', 32, 32))
    const out = join(output, action + '.aur')
    const single = run(out, carryFlags)
    const decoded = await read(out, single)
    assert.equal(single.container, 3)
    assert.deepEqual(decoded.manifest.optional, ['portrait.v1', 'motion.v1', 'carry.v1'])
    assert.deepEqual(Object.keys(decoded.motion), [variant])
    assert.deepEqual(Object.keys(decoded.motion[variant]), ['idle', action])
    assert.deepEqual(mapped(decoded.motion[variant][action], 32 * 32), [0, 255, 0, 255])
  }
  console.log('PASS independent carry clips, opt-in profile, v3 export and byte-identical v2 fallback')
  const track = Object.fromEntries(
    ['idle', 'hello', 'guard', 'saved', 'invalid', 'disabled', 'equip', 'sleep'].map((name, i) => {
      const frames = [48, 48, 40, 36, 19, 16, 11, 4][i]
      return [name, { frames, columns: 8, rows: Math.ceil(frames / 8), fps: 12 }]
    }),
  )
  create({ ...animated, motion: { chibi: track, classic: track } })
  for (const [name, clip] of Object.entries(track)) {
    const sheet = picture(clip.columns * 168, clip.rows * 224, 'gradient', 168, 224)
    for (const variant of ['chibi', 'classic'])
      writeFileSync(join(src, 'motion', variant + '-' + name + '.png'), sheet)
  }
  const large = join(output, 'both.aur')
  const full = run(large, motionFlags)
  const content = await read(large, full)
  assert.ok(full.bytes <= MAX_PACK_BYTES && full.bytes > MAX_PACK_BYTES * 0.96)
  assert.equal(full.motion.length, 16)
  assert.equal(
    full.motion.reduce((n, clip) => n + clip.frames, 0),
    444,
  )
  const first = content.motion.classic.idle
  assert.ok(first.width < 168 && first.height < 224)
  for (const clip of full.motion) {
    assert.equal(clip.width, first.width)
    assert.equal(clip.height, first.height)
    assert.ok(Math.abs(clip.width / clip.height - 0.75) < 0.006)
  }
  assert.ok(new Set(first.indices).size > 200)
  console.log('PASS 444 frames from two independent proportions', first.width, first.height, full.bytes)
  const completeTrack = {
    ...track,
    peek: { columns: 8, rows: 1, frames: 8, fps: 12 },
    lift: { columns: 8, rows: 3, frames: 24, fps: 12 },
    tug: { columns: 8, rows: 3, frames: 18, fps: 12 },
  }
  writeFileSync(
    join(src, 'card.json'),
    JSON.stringify({ ...animated, motion: { chibi: completeTrack, classic: completeTrack } }),
  )
  for (const name of ['peek', 'lift', 'tug']) {
    const clip = completeTrack[name]
    const sheet = picture(clip.columns * 168, clip.rows * 224, 'gradient', 168, 224)
    for (const variant of names) writeFileSync(join(src, 'motion', variant + '-' + name + '.png'), sheet)
  }
  const allClips = join(output, 'all-clips.aur')
  const allReport = run(allClips, carryFlags)
  const allContent = await read(allClips, allReport)
  const oldClips = join(output, 'old-clips.aur')
  const oldReport = run(oldClips, legacyFlags)
  const oldContent = await read(oldClips, oldReport)
  assert.equal(allReport.container, 3)
  assert.equal(oldReport.container, 2)
  assert.deepEqual(oldContent.manifest.optional, moving.manifest.optional)
  assert.deepEqual(oldContent.manifest.schema, moving.manifest.schema)
  assert.deepEqual(oldReport.omitted, ['chibi.lift', 'chibi.tug', 'classic.lift', 'classic.tug'])
  for (const [result, frameCount, clipCount] of [
    [allReport, 544, 22],
    [oldReport, 460, 18],
  ]) {
    assert.ok(result.bytes <= MAX_PACK_BYTES && result.bytes > MAX_PACK_BYTES * 0.96)
    assert.equal(result.motion.length, clipCount)
    assert.equal(
      result.motion.reduce((n, clip) => n + clip.frames, 0),
      frameCount,
    )
  }
  for (const variant of names) {
    const current = allContent.motion[variant]
    const previous = oldContent.motion[variant]
    assert.equal(current.lift.frames, 24)
    assert.equal(current.tug.frames, 18)
    assert.equal(previous.lift, undefined)
    assert.equal(previous.tug, undefined)
    assert.equal(previous.peek.frames, current.peek.frames)
    assert.ok(previous.idle.width > current.idle.width)
    assert.ok(previous.idle.height > current.idle.height)
  }
  console.log('PASS 22 clips, 544 frames in v3 and 460 in legacy v2', allReport.bytes, oldReport.bytes)

  // Append in reverse order. The wire format still uses the codec's fixed
  // order for the new slots, regardless of JSON key order in a local draft.
  const extension = Object.fromEntries(
    [...REPERTOIRE_ACTIONS]
      .reverse()
      .map((name, i) => [name, { columns: 2, rows: 1, frames: 2, fps: 6 + i }]),
  )
  const expanded = { ...completeTrack, ...extension }
  writeFileSync(
    join(src, 'card.json'),
    JSON.stringify({ ...animated, motion: { chibi: expanded, classic: expanded } }),
  )
  // Even a compatibility export must validate all declared source sheets.
  run(rejected, legacyFlags, 'MISSING_MEDIA')
  assert.equal(existsSync(rejected), false)
  const sheet = picture(336, 224, 'grid', 168, 224)
  for (const variant of names) {
    for (const action of REPERTOIRE_ACTIONS)
      writeFileSync(join(src, 'motion', variant + '-' + action + '.png'), sheet)
  }
  const extra = join(src, 'motion', 'chibi-other.png')
  writeFileSync(extra, sheet)
  run(rejected, legacyFlags, 'EXTRA_FILE')
  rmSync(extra)
  const v4Flags = ['--portraits', '--motion', '--version', '0.7.0']
  const extendedFile = join(output, 'extended.aur')
  const extendedReport = run(extendedFile, v4Flags)
  const extended = await read(extendedFile, extendedReport)
  assert.equal(REPERTOIRE_HEADER_BYTES, 392)
  assert.equal(extendedReport.container, 4)
  assert.deepEqual(extended.manifest.schema, { major: 1, minor: 3 })
  assert.deepEqual(extended.manifest.optional, [
    'portrait.v1',
    'armor.v1',
    'motion.v1',
    'carry.v1',
    'repertoire.v1',
  ])
  assert.equal(extendedReport.motion.length, 60)
  assert.ok(extendedReport.bytes <= MAX_PACK_BYTES && extendedReport.bytes > MAX_PACK_BYTES * 0.96)
  for (const variant of names) {
    const clips = extended.motion[variant]
    assert.deepEqual(Object.keys(clips).slice(11), REPERTOIRE_ACTIONS)
    for (const name of REPERTOIRE_ACTIONS) {
      const entry = clips[name]
      assert.equal(entry.fps, extension[name].fps)
      assert.equal(entry.width, clips.idle.width)
      assert.equal(entry.height, clips.idle.height)
      assert.deepEqual(mapped(entry, entry.width * entry.height), [0, 255, 0, 255])
    }
  }
  const reduced = run(oldClips, legacyFlags)
  assert.equal(reduced.container, 2)
  assert.equal(reduced.status, 'unchanged')
  assert.equal(reduced.fingerprint, oldReport.fingerprint)
  assert.deepEqual(
    reduced.omitted,
    names.flatMap((v) => ['lift', 'tug', ...Object.keys(extension)].map((k) => v + '.' + k)),
  )
  console.log('PASS 60 v4 slots, fixed order and byte-identical legacy export', extendedReport.bytes)
  const ambientNames = [...IDLE_ACTIONS, ...REACTION_ACTIONS, ...SHOW_ACTIONS]
  const ambientExtra = Object.fromEntries(
    [...ambientNames]
      .reverse()
      .map((action, i) => [action, { columns: 2, rows: 1, frames: 2, fps: 6 + (i % 19) }]),
  )
  const allSlots = { ...expanded, ...ambientExtra }
  writeFileSync(
    join(src, 'card.json'),
    JSON.stringify({ ...animated, motion: { chibi: allSlots, classic: allSlots } }),
  )
  run(rejected, legacyFlags, 'MISSING_MEDIA')
  assert.equal(existsSync(rejected), false)
  for (const variant of names)
    for (const action of ambientNames)
      writeFileSync(join(src, 'motion', variant + '-' + action + '.png'), sheet)
  const v5Flags = ['--portraits', '--motion', '--version', '0.8.0']
  const v5File = join(output, 'ambient-full.aur')
  const v5Report = run(v5File, v5Flags)
  const v5Content = await read(v5File, v5Report)
  assert.equal(AMBIENT_HEADER_BYTES, 896)
  assert.equal(v5Report.container, 5)
  assert.deepEqual(v5Content.manifest.schema, { major: 1, minor: 4 })
  assert.deepEqual(v5Content.manifest.optional, [...extended.manifest.optional, 'ambient.v1'])
  assert.equal(v5Report.motion.length, 144)
  assert.ok(v5Report.bytes <= MAX_PACK_BYTES && v5Report.bytes > MAX_PACK_BYTES * 0.96)
  for (const variant of names) {
    const clips = v5Content.motion[variant]
    assert.deepEqual(Object.keys(clips), [...Object.keys(extended.motion[variant]), ...ambientNames])
    for (const name of ambientNames) {
      assert.equal(clips[name].fps, ambientExtra[name].fps)
      assert.equal(clips[name].width, clips.idle.width)
      assert.equal(clips[name].height, clips.idle.height)
      assert.deepEqual(mapped(clips[name], clips[name].width * clips[name].height), [0, 255, 0, 255])
    }
  }
  const oldFromV5 = run(oldClips, legacyFlags)
  assert.equal(oldFromV5.container, 2)
  assert.equal(oldFromV5.status, 'unchanged')
  assert.equal(oldFromV5.fingerprint, oldReport.fingerprint)
  assert.deepEqual(
    oldFromV5.omitted,
    names.flatMap((v) =>
      ['lift', 'tug', ...Object.keys(extension), ...Object.keys(ambientExtra)].map((k) => v + '.' + k),
    ),
  )
  console.log('PASS 144 v5 slots, 126 named omissions and exact v2 downgrade', v5Report.bytes)
  const rights = 'CC-BY-NC-SA-4.0'
  const author = '小舟 · Paper Garden'
  create({ ...example, rights: 'CC-BY-4.0' })
  run(rejected, ['--author', author], 'RIGHTS')
  create({ ...example, rights })
  run(rejected, [], 'AUTHOR')
  for (const placeholder of ['', ' ', 'Local Author', 'local   AUTHOR'])
    run(rejected, ['--author', placeholder], 'AUTHOR')
  run(rejected, ['--author', 'https://example.invalid/'], 'TEXT')
  run(rejected, ['--author', author, '--license', 'CC0-1.0'], 'USAGE')
  assert.equal(existsSync(rejected), false)
  const two = { columns: 2, rows: 1, frames: 2, fps: 6 }
  create({ ...animated, rights, media: names, motion: { chibi: { idle: two, lift: two } } })
  writeFileSync(join(src, 'motion/chibi-lift.png'), picture(64, 32))
  run(rejected, motionFlags, 'AUTHOR')
  assert.equal(existsSync(rejected), false)
  for (const [container, flags] of [
    [1, []],
    [2, legacyFlags],
    [3, motionFlags],
  ]) {
    const out = join(output, 'attributed-' + container + '.aur')
    const report = run(out, [...flags, '--author', author])
    const content = await read(out, report, rights)
    assert.equal(report.container, container)
    assert.equal(content.manifest.author, author)
  }
  const ordinary = Object.fromEntries(
    ['idle', 'hello', 'saved', 'invalid', 'disabled', ...REPERTOIRE_ACTIONS].map((name) => [name, two]),
  )
  create({ ...animated, rights, media: names, motion: { chibi: ordinary, classic: ordinary } })
  for (const variant of names) {
    for (const action of Object.keys(ordinary))
      writeFileSync(join(src, 'motion', variant + '-' + action + '.png'), picture(64, 32, 'grid', 32, 32))
  }
  run(rejected, v4Flags, 'AUTHOR')
  run(rejected, legacyFlags, 'AUTHOR')
  const nonArmoredFile = join(output, 'attributed-4.aur')
  const nonArmoredReport = run(nonArmoredFile, [...v4Flags, '--author', author])
  const nonArmored = await read(nonArmoredFile, nonArmoredReport, rights)
  assert.equal(nonArmoredReport.container, 4)
  assert.equal(nonArmored.manifest.author, author)
  assert.equal(nonArmoredReport.motion.length, 48)
  assert.deepEqual(Object.keys(nonArmored.assets), names)
  assert.deepEqual(nonArmored.manifest.optional, ['portrait.v1', 'motion.v1', 'repertoire.v1'])
  const oldFile = join(output, 'attributed-legacy.aur')
  const old = run(oldFile, [...legacyFlags, '--author', author])
  const compatible = await read(oldFile, old, rights)
  assert.equal(old.container, 2)
  assert.equal(old.motion.length, 10)
  assert.deepEqual(compatible.manifest.optional, ['portrait.v1', 'motion.v1'])
  assert.deepEqual(
    old.omitted,
    names.flatMap((v) => REPERTOIRE_ACTIONS.map((k) => v + '.' + k)),
  )
  console.log('PASS 24 actions per style without armor or grips, attribution across all four containers')
  const everyday = { ...ordinary, ...ambientExtra }
  writeFileSync(
    join(src, 'card.json'),
    JSON.stringify({ ...animated, rights, media: names, motion: { chibi: everyday, classic: everyday } }),
  )
  for (const variant of names)
    for (const name of ambientNames)
      writeFileSync(join(src, 'motion', variant + '-' + name + '.png'), picture(64, 32, 'grid', 32, 32))
  run(rejected, v5Flags, 'AUTHOR')
  const dailyPath = join(output, 'attributed-5.aur')
  const dailyResult = run(dailyPath, [...v5Flags, '--author', author])
  const daily = await read(dailyPath, dailyResult, rights)
  assert.equal(dailyResult.container, 5)
  assert.equal(daily.manifest.author, author)
  assert.equal(dailyResult.motion.length, 132)
  assert.deepEqual(daily.manifest.optional, ['portrait.v1', 'motion.v1', 'repertoire.v1', 'ambient.v1'])
  assert.deepEqual(Object.keys(daily.assets), names)
  const compatibleDaily = run(oldFile, [...legacyFlags, '--author', author])
  assert.equal(compatibleDaily.status, 'unchanged')
  assert.equal(compatibleDaily.fingerprint, old.fingerprint)
  assert.equal(compatibleDaily.omitted.length, 122)
  console.log('PASS 66 clips per style without armor or grips and unchanged v2 attribution')

  // One extension also selects v4 when the second style has no motion.
  create({ ...animated, media: names, motion: { classic: { idle: two, dance: two } } })
  const dance = join(src, 'motion/classic-dance.png')
  writeFileSync(dance, picture(64, 32, 'transparent'))
  assert.equal(run(rejected, v4Flags, 'EMPTY_FRAME').field, 'dance')
  assert.equal(existsSync(rejected), false)
  writeFileSync(dance, picture(64, 32, 'grid', 32, 32))
  const sparseFile = join(output, 'one-dance.aur')
  const sparseReport = run(sparseFile, v4Flags)
  const sparse = await read(sparseFile, sparseReport)
  assert.equal(sparseReport.container, 4)
  assert.deepEqual(sparse.manifest.schema, { major: 1, minor: 3 })
  assert.deepEqual(sparse.manifest.optional, ['portrait.v1', 'motion.v1', 'repertoire.v1'])
  assert.equal(sparse.motion.chibi, undefined)
  assert.deepEqual(Object.keys(sparse.motion.classic), ['idle', 'dance'])
  console.log('PASS a single classic extension selects v4, rejects empty frames and leaves chibi static')
  for (const [variant, action] of [
    ['chibi', 'ribbon'],
    ['classic', 'password'],
    ['chibi', 'sidestep'],
    ['classic', 'routine10'],
  ]) {
    create({ ...animated, media: names, motion: { [variant]: { idle: two, [action]: two } } })
    const source = join(src, 'motion', variant + '-' + action + '.png')
    writeFileSync(source, picture(64, 32, 'transparent'))
    assert.equal(run(rejected, v5Flags, 'EMPTY_FRAME').field, action)
    assert.equal(existsSync(rejected), false)
    writeFileSync(source, picture(64, 32, 'grid', 32, 32))
    const path = join(output, 'ambient-' + action + '.aur')
    const result = run(path, v5Flags)
    const pack = await read(path, result)
    assert.equal(result.container, 5)
    assert.deepEqual(pack.manifest.optional, ['portrait.v1', 'motion.v1', 'ambient.v1'])
    assert.deepEqual(Object.keys(pack.motion), [variant])
    assert.deepEqual(Object.keys(pack.motion[variant]), ['idle', action])
    const legacy = run(join(output, 'legacy-' + action + '.aur'), legacyFlags)
    assert.equal(legacy.container, 2)
    assert.deepEqual(legacy.omitted, [variant + '.' + action])
  }
  console.log(
    'PASS individual idle, reaction, step and routine clips, empty-frame rejection and explicit omissions',
  )

  // Only the host can assemble a routine. Ten 3-second sources must remain
  // independent, even if the local draft lists them in the opposite order.
  const segments = Object.fromEntries(
    [...ROUTINE_ACTIONS].reverse().map((name) => [name, { columns: 6, rows: 3, frames: 18, fps: 6 }]),
  )
  create({ ...animated, media: names, motion: { classic: { idle: two, ...segments } } })
  for (const name of ROUTINE_ACTIONS)
    writeFileSync(join(src, 'motion', 'classic-' + name + '.png'), picture(192, 96, 'grid', 32, 32))
  const routinePath = join(output, 'ten-segments.aur')
  const routineReport = run(routinePath, v5Flags)
  assert.equal(routineReport.container, 5)
  const routine = await read(routinePath, routineReport)
  assert.deepEqual(routine.manifest.optional, ['portrait.v1', 'motion.v1', 'ambient.v1'])
  assert.deepEqual(Object.keys(routine.motion.classic), ['idle', ...ROUTINE_ACTIONS])
  let seconds = 0
  for (const name of ROUTINE_ACTIONS) {
    const segment = routine.motion.classic[name]
    assert.equal(segment.frames / segment.fps, 3)
    seconds += segment.frames / segment.fps
  }
  assert.equal(seconds, 30)
  const routineLegacyPath = join(output, 'ten-segments-legacy.aur')
  const routineLegacy = run(routineLegacyPath, legacyFlags)
  assert.equal(routineLegacy.container, 2)
  assert.deepEqual(
    routineLegacy.omitted,
    Object.keys(segments).map((name) => 'classic.' + name),
  )
  const idleOnly = await read(routineLegacyPath, routineLegacy)
  assert.deepEqual(Object.keys(idleOnly.motion.classic), ['idle'])
  console.log('PASS ten separate 3 s clips, no playlist and ten named omissions in v2')

  create(animated)
  rmSync(join(src, 'motion/chibi-idle.png'))
  run(rejected, [], 'MISSING_MEDIA')
  create({ ...example, media: names })
  writeFileSync(join(src, 'details.css'), '')
  run(rejected, [], 'EXTRA_FILE')
  create({ ...example, media: names })
  if (process.platform !== 'win32') {
    rmSync(join(src, 'media/classic.png'))
    symlinkSync(join(src, 'media/chibi.png'), join(src, 'media/classic.png'))
    run(rejected, [], 'FILE')
  }
  create({ ...example, media: names })
  for (const kind of ['opaque', 'transparent', 'invalid']) {
    writeFileSync(join(src, 'media/chibi.png'), picture(12, 6, kind))
    run(rejected, ['--portraits'], kind === 'invalid' ? 'DECODE' : 'ALPHA')
    assert.equal(existsSync(rejected), false)
  }
  assert.ok(!readdirSync(output).some((name) => name.startsWith('.aur-stage-')))
  console.log(
    'PASS incomplete drafts, extra files, links, opaque, fully clear and undecodable portraits rejected',
  )
} finally {
  if (output) rmSync(output, { recursive: true, force: true })
  rmSync(scratch, { recursive: true, force: true })
}
