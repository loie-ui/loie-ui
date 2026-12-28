#!/usr/bin/env node
// Read-only preflight for a known author's local draft. This is not an
// importer for third-party content. Never use the draft itself as code.
import { spawnSync } from 'node:child_process'
import {
  closeSync,
  constants,
  copyFileSync,
  fstatSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readdirSync,
  readFileSync,
  readSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inspectPng } from './png.mjs'
import { motionActions } from './actions.mjs'

const themeTools = fileURLToPath(new URL('../../aurelia-theme/scripts/', import.meta.url))
const scope = 'trusted-local'
const MiB = 1024 * 1024
const scenes = ['day', 'dusk']
const variants = ['chibi', 'classic']
const groups = [scenes, variants, ['mecha', 'mecha-chibi']]
const events = ['hello', 'invalid', 'disabled', 'saved']

class Rejection extends Error {
  constructor(code, field, message, details) {
    super(message)
    this.report = { code, field, message, ...details }
  }
}
function requireRule(ok, code, field, message) {
  if (!ok) throw new Rejection(code, field, message)
}
function exactKeys(value, keys, field) {
  requireRule(
    value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      Object.keys(value).length === keys.length &&
      keys.every((key) => Object.hasOwn(value, key)),
    'FIELDS',
    field,
    'Expected exactly these fields: ' + keys.join(', '),
  )
}

// Text is displayed literally. Reject control characters, direction overrides,
// markup and link-like values. These labels never go to an interpreter.
const unsafeText =
  /[\p{Cc}\p{Cs}\p{Bidi_Control}\p{Zl}\p{Zp}<>]|\/\/|\b(?:www\.|(?:https?|data|file|mailto|javascript|blob|ftp):)|\b(?:[a-z0-9-]+\.)+[a-z]{2,}\b/iu
function pair(value, field, zh, en = zh) {
  requireRule(Array.isArray(value) && value.length === 2, 'PAIR', field, 'Expected [Chinese, English]')
  value.forEach((text, i) => {
    const limit = i ? en : zh
    requireRule(
      typeof text === 'string' &&
        /[^\s\p{Cf}]/u.test(text) &&
        [...text].length <= limit &&
        !unsafeText.test(text),
      'TEXT',
      field + '[' + i + ']',
      'Use nonempty plain text up to ' + limit + ' code points',
    )
  })
}
function validateCard(card) {
  requireRule(
    card?.format === 'aurelia.character.local' && [1, 2].includes(card.schemaVersion),
    'VERSION',
    'schemaVersion',
    'Expected aurelia.character.local schema 1 or 2',
  )
  exactKeys(
    card,
    [
      'format',
      'schemaVersion',
      'id',
      'version',
      'rights',
      'name',
      'subtitle',
      'description',
      'traits',
      'scenes',
      'replies',
      'armorReplies',
      'media',
      ...(card.schemaVersion === 2 ? ['motion'] : []),
    ],
    'card.json',
  )
  requireRule(
    card.rights === 'private-preview' || card.rights === 'CC-BY-NC-SA-4.0',
    'RIGHTS',
    'rights',
    'Expected private-preview or CC-BY-NC-SA-4.0',
  )
  requireRule(
    typeof card.id === 'string' && /^[a-z][a-z0-9-]{1,29}$/.test(card.id),
    'ID',
    'id',
    'Invalid local theme ID',
  )
  requireRule(
    typeof card.version === 'string' && /^\d+\.\d+\.\d+$/.test(card.version),
    'VERSION',
    'version',
    'Expected three nonnegative integers',
  )
  pair(card.name, 'name', 36)
  pair(card.subtitle, 'subtitle', 60)
  pair(card.description, 'description', 240)
  requireRule(
    Array.isArray(card.traits) && card.traits.length === 3,
    'TRAITS',
    'traits',
    'Expected three traits',
  )
  card.traits.forEach((trait, i) => pair(trait, 'traits[' + i + ']', 24))
  exactKeys(card.scenes, scenes, 'scenes')
  for (const key of scenes) pair(card.scenes[key], 'scenes.' + key, 36)
  for (const set of ['replies', 'armorReplies']) {
    exactKeys(card[set], events, set)
    for (const key of events) pair(card[set][key], set + '.' + key, 24, 56)
  }
  const slots = groups.flat()
  requireRule(
    Array.isArray(card.media) &&
      card.media.length <= slots.length &&
      new Set(card.media).size === card.media.length &&
      card.media.every((slot) => slots.includes(slot)),
    'MEDIA',
    'media',
    'Expected unique known image slots',
  )
  const has = (slot) => card.media.includes(slot)
  for (const [a, b] of groups)
    requireRule(has(a) === has(b), 'MEDIA', 'media', 'Declare both ' + a + ' and ' + b + ', or neither')
  requireRule(
    !has('mecha') || has('classic'),
    'MEDIA',
    'media',
    'Armor also needs both regular portraits',
  )
}

function sparseKeys(value, allowed, field) {
  requireRule(
    value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      Object.keys(value).length &&
      Object.keys(value).every((key) => allowed.includes(key)),
    'MOTION_KEYS',
    field,
    'Expected one or more of: ' + allowed.join(', '),
  )
}

// A v2 draft can animate one proportion while leaving the other static.
// Resolve filenames only after validating both levels of the closed vocabulary.
function motionSheets({ media, motion }) {
  requireRule(
    variants.every((slot) => media.includes(slot)),
    'MOTION_MEDIA',
    'media',
    'Motion requires both regular portraits',
  )
  sparseKeys(motion, variants, 'motion')
  const sheets = []
  for (const [variant, clips] of Object.entries(motion)) {
    const prefix = 'motion.' + variant
    sparseKeys(clips, motionActions, prefix)
    requireRule(Object.hasOwn(clips, 'idle'), 'MOTION_IDLE', prefix, 'Missing idle clip')
    for (const [action, clip] of Object.entries(clips)) {
      const field = prefix + '.' + action
      if (action === 'equip' || action === 'guard') {
        const armor = variant === 'chibi' ? 'mecha-chibi' : 'mecha'
        requireRule(media.includes(armor), 'MOTION_MEDIA', field, 'Missing portrait: ' + armor)
      }
      exactKeys(clip, ['columns', 'rows', 'frames', 'fps'], field)
      const { columns, rows, frames, fps } = clip
      requireRule(
        Object.values(clip).every(Number.isSafeInteger) &&
          columns >= 1 &&
          columns <= 10 &&
          rows >= 1 &&
          rows <= 10 &&
          frames >= 2 &&
          frames <= 64 &&
          frames <= columns * rows &&
          frames > columns * (rows - 1) &&
          fps >= 6 &&
          fps <= 24 &&
          frames <= fps * 8,
        'MOTION_VALUES',
        field,
        'Use 1–10 columns and rows, 2–64 frames filling into the last row, 6–24 fps and at most 8 seconds',
      )
      sheets.push({ variant, action, columns, rows, frames, fps })
    }
  }
  return sheets
}

const sheetName = ({ variant, action }) => variant + '-' + action + '.png'

function checkGrid(sheet, image, sizes) {
  const { width, height, slot, alpha, bytes } = image
  const frameWidth = width / sheet.columns
  const frameHeight = height / sheet.rows
  requireRule(
    [frameWidth, frameHeight].every((n) => Number.isInteger(n) && n >= 32 && n <= 512),
    'MOTION_GRID',
    slot,
    'Atlas dimensions must divide into whole cells of 32–512 px per side',
  )
  const previous = sizes.get(sheet.variant)
  requireRule(
    !previous || (frameWidth === previous.frameWidth && frameHeight === previous.frameHeight),
    'MOTION_SIZE',
    slot,
    'All clips for this proportion must use the same frame size',
  )
  sizes.set(sheet.variant, { frameWidth, frameHeight })
  return { ...sheet, width, height, frameWidth, frameHeight, alpha, bytes }
}

function readJSON(bytes, field) {
  let value, text
  try {
    text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
    value = JSON.parse(text)
  } catch {
    throw new Rejection('JSON', field, 'Expected valid UTF-8 JSON')
  }
  // JSON.parse keeps only the last repeated member. Check the same validated
  // input for repeated keys, including keys written with Unicode escapes.
  const objects = []
  for (const [token, key, colon] of text.matchAll(/("(?:[^"\\]|\\.)*")\s*(:?)|[{}]/g)) {
    if (token === '{') objects.push(new Set())
    else if (token === '}') objects.pop()
    else if (colon) {
      const members = objects.at(-1)
      const name = JSON.parse(key)
      requireRule(!members.has(name), 'DUPLICATE_KEY', field, 'Duplicate JSON member')
      members.add(name)
    }
  }
  return value
}

function checkTheme(theme, id) {
  const sample = JSON.parse(readFileSync(join(themeTools, 'sample.json'), 'utf8'))
  exactKeys(theme, Object.keys(sample), 'theme.json')
  requireRule(theme.id === id, 'ID', 'theme.id', 'Theme ID must match card ID')
  pair(theme.labels, 'theme.labels', 36)
  for (const mode of ['light', 'dark']) exactKeys(theme[mode], Object.keys(sample[mode]), 'theme.' + mode)
  const root = mkdtempSync(join(tmpdir(), 'aurelia-character-'))
  try {
    const dir = join(root, 'aurelia-themes', id)
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'theme.json'), JSON.stringify(theme))
    copyFileSync(join(themeTools, 'sample.css'), join(dir, 'details.css'))
    const run = (command) => {
      const result = spawnSync(process.execPath, [join(themeTools, 'theme.mjs'), command, id, '--app'], {
        cwd: root,
        encoding: 'utf8',
        timeout: 10000,
        maxBuffer: 128 * 1024,
      })
      if (result.error || result.status === null)
        throw new Rejection(
          result.error?.code === 'ETIMEDOUT' ? 'THEME_TIMEOUT' : 'THEME_TOOL',
          'theme.json',
          'Theme tool did not finish: ' + command,
        )
      let output
      if (result.stdout) {
        try {
          output = JSON.parse(result.stdout)
        } catch {
          throw new Rejection('THEME_TOOL', 'theme.json', 'Invalid theme tool report: ' + command)
        }
      }
      if (result.status !== 0) {
        const message = result.stderr?.match(/^Error: (.+)$/m)?.[1]
        if (command === 'review' && output) {
          throw new Rejection(
            result.status === 2 ? 'THEME_WARNING' : 'THEME_REVIEW',
            'theme.json',
            'Local previews require a passing review without warnings',
            { issues: output.issues },
          )
        }
        throw new Rejection('THEME_CHECK', 'theme.json', message || 'Theme tool failed: ' + command)
      }
      return output
    }
    const review = run('review')
    requireRule(
      review?.id === id &&
        review.status === 'pass' &&
        review.issues?.length === 0 &&
        Array.isArray(review.checks) &&
        review.checks.length === 32 &&
        review.checks.every((pair) => Number.isFinite(pair.ratio) && pair.ratio >= pair.minimum),
      'THEME_REVIEW',
      'theme.json',
      'Incomplete or inconsistent palette review',
    )
    const check = run('check')
    requireRule(
      check?.command === 'check' && check.mode === 'app' && check.packs?.[0]?.id === id,
      'THEME_CHECK',
      'theme.json',
      'Unexpected source check result',
    )
    const minima = {}
    for (const { mode, fields, ratio } of review.checks) {
      const key = fields[0]
      const colors = (minima[mode] ??= {})
      if (!colors[key] || ratio < colors[key].ratio) colors[key] = { against: fields[1], ratio }
    }
    return { check: 'pass', review: review.status, pairs: review.checks.length, minima }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

function directory(path, allowed, field) {
  requireRule(
    lstatSync(path, { throwIfNoEntry: false })?.isDirectory(),
    'DIRECTORY',
    field,
    'Expected a local directory, no symlinks',
  )
  const entries = readdirSync(path)
  requireRule(
    entries.every((item) => allowed.includes(item)),
    'EXTRA_FILE',
    field,
    'Unexpected directory entry',
  )
  return entries
}

function readSource(folder, name, stat) {
  const fd = openSync(join(folder, name), constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0))
  try {
    const current = fstatSync(fd)
    requireRule(
      current.isFile() &&
        current.ino === stat.ino &&
        current.dev === stat.dev &&
        current.size === stat.size,
      'CHANGED',
      name,
      'File changed since preflight',
    )
    const bytes = Buffer.alloc(stat.size)
    let offset = 0
    while (offset < bytes.length) {
      const n = readSync(fd, bytes, offset, bytes.length - offset, null)
      requireRule(n, 'CHANGED', name, 'File changed while reading')
      offset += n
    }
    requireRule(fstatSync(fd).mtimeMs === stat.mtimeMs, 'CHANGED', name, 'File changed while reading')
    return bytes
  } finally {
    closeSync(fd)
  }
}

function check(folder, draft) {
  const entries = directory(folder, ['card.json', 'theme.json', 'media', 'motion'], 'root')
  let totalBytes = 0,
    totalPixels = 0
  const files = new Map()
  function measure(name, limit) {
    const stat = lstatSync(join(folder, name), { throwIfNoEntry: false })
    requireRule(stat?.isFile(), 'FILE', name, 'Expected a regular file, no symlinks')
    requireRule(stat.size <= limit, 'FILE_SIZE', name, 'File exceeds ' + limit + ' bytes')
    totalBytes += stat.size
    requireRule(totalBytes <= 48 * MiB, 'TOTAL_BYTES', name, 'Pack exceeds 48 MiB')
    files.set(name, stat)
  }
  measure('card.json', 65536)
  measure('theme.json', 65536)
  const read = (name) => readSource(folder, name, files.get(name))
  const card = readJSON(read('card.json'), 'card.json')
  validateCard(card)
  const animated = card.schemaVersion === 2
  requireRule(
    animated || !entries.includes('motion'),
    'EXTRA_FILE',
    'root',
    'Schema 1 has no motion directory',
  )
  const sheets = animated ? motionSheets(card) : []
  const theme = readJSON(read('theme.json'), 'theme.json')
  // Both folders share one budget. Measure all assets before allocating any image buffers.
  for (const kind of ['media', 'motion']) {
    if (!entries.includes(kind)) continue
    const allowed = kind === 'media' ? card.media.map((slot) => slot + '.png') : sheets.map(sheetName)
    for (const name of directory(join(folder, kind), allowed, kind)) measure(kind + '/' + name, 12 * MiB)
  }
  const media = [],
    motion = [],
    missing = []
  function inspect(name, slot) {
    if (!files.has(name)) {
      missing.push(slot)
      return
    }
    const image = inspectPng(read(name), slot, requireRule)
    totalPixels += image.width * image.height
    requireRule(totalPixels <= 32_000_000, 'TOTAL_PIXELS', slot, 'Pack exceeds 32000000 pixels')
    return image
  }
  for (const slot of card.media) {
    const image = inspect('media/' + slot + '.png', slot)
    if (image) media.push(image)
  }
  const sizes = new Map()
  for (const sheet of sheets) {
    const name = 'motion/' + sheetName(sheet)
    const image = inspect(name, name)
    if (image) motion.push(checkGrid(sheet, image, sizes))
  }
  if (missing.length && !draft)
    throw new Rejection(
      'MISSING_MEDIA',
      missing[0].startsWith('motion/') ? 'motion' : 'media',
      'Missing declared artwork',
      { missing },
    )
  return {
    ok: true,
    status: draft ? 'draft' : 'complete',
    scope,
    id: card.id,
    version: card.version,
    rights: card.rights,
    media,
    ...(animated ? { motion } : {}),
    missing,
    totalBytes,
    totalPixels,
    theme: checkTheme(theme, card.id),
  }
}

try {
  const [folder, option, ...rest] = process.argv.slice(2)
  requireRule(
    folder && !folder.startsWith('--') && (option === undefined || option === '--draft') && !rest.length,
    'USAGE',
    'arguments',
    'Usage: node check.mjs <folder> [--draft]',
  )
  console.log(JSON.stringify(check(resolve(folder), option === '--draft')))
} catch (error) {
  const reason =
    error instanceof Rejection
      ? error.report
      : {
          code: 'IO',
          field: 'root',
          message: 'Check local file access and the sibling aurelia-theme scripts',
        }
  console.log(JSON.stringify({ ok: false, status: 'rejected', scope, ...reason }))
  process.exitCode = 1
}
