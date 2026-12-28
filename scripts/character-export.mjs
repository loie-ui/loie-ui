#!/usr/bin/env node
/**
 * Build an inert .aur file from a trusted local character draft. Run the
 * existing authoring checker on a private snapshot, then export only the
 * allowlisted palette, explicit portrait pixels and optional indexed clips.
 */
import {
  closeSync,
  constants,
  fstatSync,
  linkSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readFileSync,
  readdirSync,
  readSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { basename, dirname, isAbsolute, join, parse, relative, resolve, sep } from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { setTimeout as pause } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { fitMotionFrames, indexClip } from './character-indexed.mjs'
import {
  carryActions,
  idleActions,
  legacyActions,
  motionActions,
  reactionActions,
  repertoireActions,
  routineActions,
  showActions,
} from '../skills/aurelia-character/scripts/actions.mjs'

const root = realpathSync(fileURLToPath(new URL('../', import.meta.url)))
const outputRoot = join(root, 'artifacts')
const usage =
  'node scripts/character-export.mjs <trusted-pack-dir> artifacts/<name>.aur [--publisher local] [--author "Creator name"] [--version 1.0.0] [--motif wing|leaf|spark|wave] [--portraits [--portrait-edge 256..512] [--motion [--legacy-motion]]]\n--legacy-motion exports container 2 and lists omitted carry, repertoire and ambient clips.\nCC-BY-NC-SA-4.0 drafts require --author.'
const MiB = 1024 * 1024
const variants = ['chibi', 'classic']
const slots = [...variants, 'mecha', 'mecha-chibi']
const motionFiles = new Set(
  variants.flatMap((style) => motionActions.map((action) => style + '-' + action + '.png')),
)
const keys = [
  'bg',
  'surface',
  'text',
  'muted',
  'line',
  'soft',
  'primary',
  'on-primary',
  'success',
  'danger',
  'focus',
  'accent',
  'gold',
]

class ExportError extends Error {
  constructor(code, field, message) {
    super(message)
    this.code = code
    this.field = field
  }
}
function requireRule(ok, code, field, message) {
  if (!ok) throw new ExportError(code, field, message)
}
function argumentsForExport() {
  let args
  try {
    args = parseArgs({
      allowPositionals: true,
      tokens: true,
      options: {
        publisher: { type: 'string', default: 'local' },
        author: { type: 'string' },
        version: { type: 'string' },
        motif: { type: 'string', default: 'spark' },
        portraits: { type: 'boolean', default: false },
        'portrait-edge': { type: 'string' },
        motion: { type: 'boolean', default: false },
        'legacy-motion': { type: 'boolean', default: false },
      },
    })
  } catch {
    throw new ExportError('USAGE', 'arguments', usage)
  }
  const flags = args.tokens.filter((t) => t.kind === 'option').map((t) => t.name)
  requireRule(
    new Set(flags).size === flags.length &&
      args.positionals.length === 2 &&
      (!args.values.motion || args.values.portraits) &&
      (!args.values['legacy-motion'] || args.values.motion),
    'USAGE',
    'arguments',
    usage,
  )
  const edge = args.values['portrait-edge']
  requireRule(
    edge === undefined ||
      (args.values.portraits && /^[0-9]{3}$/.test(edge) && Number(edge) >= 256 && Number(edge) <= 512),
    'USAGE',
    'portrait-edge',
    usage,
  )
  const [source, destination] = args.positionals
  requireRule(source && destination, 'USAGE', 'arguments', usage)
  const target = resolve(destination)
  const rel = relative(outputRoot, target)
  requireRule(
    !isAbsolute(rel) &&
      !destination.split(/[\\/]/).includes('..') &&
      rel
        .split(sep)
        .every((part, i, all) =>
          i === all.length - 1
            ? /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}\.aur$/.test(part)
            : /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(part),
        ),
    'DESTINATION',
    'output',
    'Use a safe .aur filename within the project artifacts folder',
  )
  const input = resolve(source)
  // macOS exposes temporary folders under /var and /tmp via system aliases.
  const location = process.platform === 'darwin' ? input.replace(/^\/(tmp|var)\//, '/private/$1/') : input
  const into = relative(location, target)
  requireRule(
    into && (into.startsWith('..' + sep) || isAbsolute(into)),
    'DESTINATION',
    'output',
    'Write outside the source',
  )
  return { ...args.values, input: location, target, portraitEdge: Number(edge ?? 512) }
}

function directory(path, create = false) {
  const base = parse(path).root
  let current = base
  for (const segment of relative(base, path).split(sep)) {
    current = join(current, segment)
    if (create && !lstatSync(current, { throwIfNoEntry: false })) mkdirSync(current, { mode: 0o700 })
    requireRule(
      lstatSync(current, { throwIfNoEntry: false })?.isDirectory(),
      'DIRECTORY',
      create ? 'output' : 'source',
      'Only regular local directories are allowed',
    )
  }
  requireRule(
    realpathSync(path) === path,
    'DIRECTORY',
    create ? 'output' : 'source',
    'Unexpected directory alias',
  )
}
function file(path, limit, field) {
  const stat = lstatSync(path, { throwIfNoEntry: false })
  requireRule(
    stat?.isFile() && stat.nlink === 1,
    'FILE',
    field,
    'Expected one regular file with no links',
  )
  requireRule(stat.size <= limit, 'LIMIT', field, 'File or snapshot exceeds the local budget')
  const fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0))
  try {
    const current = fstatSync(fd)
    requireRule(
      current.dev === stat.dev &&
        current.ino === stat.ino &&
        current.size === stat.size &&
        current.isFile(),
      'CHANGED',
      field,
      'File changed since preflight',
    )
    const bytes = Buffer.alloc(current.size)
    let offset = 0
    while (offset < bytes.length) {
      const n = readSync(fd, bytes, offset, bytes.length - offset, null)
      requireRule(n, 'CHANGED', field, 'File changed during read')
      offset += n
    }
    const end = fstatSync(fd)
    requireRule(
      end.size === stat.size && end.mtimeMs === stat.mtimeMs,
      'CHANGED',
      field,
      'File changed during read',
    )
    return bytes
  } finally {
    closeSync(fd)
  }
}

// Work exclusively from the same snapshot the checker saw. Neither a live
// directory nor a filename in JSON is used to load a browser resource.
function snapshot(source, folder) {
  directory(source)
  const top = readdirSync(source)
  requireRule(
    top.every((item) => ['card.json', 'theme.json', 'media', 'motion'].includes(item)),
    'EXTRA_FILE',
    'source',
    'Unexpected entry',
  )
  mkdirSync(folder, { mode: 0o700 })
  let remaining = 48 * MiB
  function copy(name, limit) {
    const bytes = file(join(source, name), Math.min(limit, remaining), name)
    remaining -= bytes.length
    writeFileSync(join(folder, name), bytes, { flag: 'wx', mode: 0o600 })
  }
  for (const name of ['card.json', 'theme.json']) copy(name, 65536)
  for (const group of ['media', 'motion']) {
    if (!top.includes(group)) continue
    const parent = join(source, group)
    directory(parent)
    const entries = readdirSync(parent)
    requireRule(
      group === 'media'
        ? entries.length <= 6 && entries.every((f) => /^[a-z-]{1,48}\.png$/.test(f))
        : entries.length <= motionFiles.size && entries.every((f) => motionFiles.has(f)),
      'EXTRA_FILE',
      group,
      'Unexpected image entry',
    )
    mkdirSync(join(folder, group), { mode: 0o700 })
    for (const entry of entries) copy(join(group, entry), 12 * MiB)
  }
  const result = spawnSync(
    process.execPath,
    [join(root, 'skills/aurelia-character/scripts/check.mjs'), folder],
    { encoding: 'utf8', maxBuffer: 128 * 1024, timeout: 30000 },
  )
  let report
  try {
    report = JSON.parse(result.stdout)
  } catch {
    throw new ExportError('PREFLIGHT', 'source', 'Local check did not complete')
  }
  requireRule(
    result.status === 0 &&
      report.ok &&
      report.status === 'complete' &&
      report.scope === 'trusted-local' &&
      report.missing?.length === 0 &&
      report.theme?.review === 'pass',
    report.code || 'PREFLIGHT',
    report.field || 'source',
    report.message || 'Expected a complete trusted local source',
  )
  return report
}

// Runs in a blank offline context. PNG input is passed directly as bytes;
// no file URL, page script, HTTP server or author code participates.
async function pixels({ data, width, height, clip, size, portraitEdge }) {
  const encoded = atob(data)
  const png = new Uint8Array(encoded.length)
  for (let i = 0; i < png.length; i++) png[i] = encoded.charCodeAt(i)
  const image = await createImageBitmap(new Blob([png], { type: 'image/png' }))
  try {
    if (image.width !== width || image.height !== height) return { error: 'DIMENSIONS' }
    // A smaller export cap only affects still portraits. The motion planner
    // accounts for those actual bytes and assigns each clip its own size.
    const scale = Math.min(1, portraitEdge / Math.max(width, height))
    const w = size?.width ?? Math.max(1, Math.round(width * scale))
    const h = size?.height ?? Math.max(1, Math.round(height * scale))
    const canvas = new OffscreenCanvas(w, h)
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    if (clip) {
      // Crop to a separate backing canvas before resampling. Interpolation
      // is then physically unable to sample pixels from an adjacent cell.
      const { frames, columns, frameWidth: sw, frameHeight: sh } = clip
      const source = new OffscreenCanvas(sw, sh)
      const crop = source.getContext('2d')
      crop.imageSmoothingEnabled = false
      const rgba = new Uint8ClampedArray(w * h * 4 * frames)
      for (let i = 0; i < frames; i++) {
        crop.clearRect(0, 0, sw, sh)
        crop.drawImage(image, (i % columns) * sw, Math.floor(i / columns) * sh, sw, sh, 0, 0, sw, sh)
        ctx.clearRect(0, 0, w, h)
        ctx.drawImage(source, 0, 0, w, h)
        rgba.set(ctx.getImageData(0, 0, w, h).data, i * w * h * 4)
      }
      return { width: w, height: h, frames, rgba }
    }
    ctx.drawImage(image, 0, 0, w, h)
    const rgba = ctx.getImageData(0, 0, w, h).data
    let empty = false,
      visible = false
    for (let i = 0; i < rgba.length; i += 4) {
      if (rgba[i + 3]) visible = true
      else {
        empty = true
        // Never carry RGB values hidden under completely transparent pixels.
        rgba.fill(0, i, i + 3)
      }
    }
    if (!visible || !empty) return { error: 'ALPHA' }
    return { width: w, height: h, rgba }
  } finally {
    image.close()
  }
}

// Serialize just the final pixels or indices. The larger intermediate RGBA
// buffer stays inside the offline decoder and is released after each sheet.
function transfer(output) {
  if (output.error) return output
  const { width, height, rgba, palette, indices } = output
  function base64(bytes) {
    let raw = ''
    for (let i = 0; i < bytes.length; i += 16384)
      raw += String.fromCharCode(...bytes.subarray(i, i + 16384))
    return btoa(raw)
  }
  return rgba
    ? { width, height, data: base64(rgba) }
    : { width, height, palette: base64(palette), indices: base64(indices) }
}

async function convert(page, folder, info, size, portraitEdge) {
  const { width, height, slot } = info
  const name = size
    ? join('motion', info.variant + '-' + info.action + '.png')
    : join('media', slot + '.png')
  const data = readFileSync(join(folder, name)).toString('base64')
  const frame = await page.evaluateHandle(pixels, {
    data,
    width,
    height,
    clip: size ? info : undefined,
    size,
    portraitEdge,
  })
  try {
    if (!size) return await page.evaluate(transfer, frame)
    const indexed = await page.evaluateHandle(indexClip, frame)
    try {
      return await page.evaluate(transfer, indexed)
    } finally {
      await indexed.dispose()
    }
  } finally {
    await frame.dispose()
  }
}

// The complete snapshot has already passed preflight. Pick the wire profile
// and the byte budget together, after the explicit compatibility filter.
function motionProfile(source, codec, legacy) {
  const omitted = []
  const clips = source.filter(({ variant, action }) => {
    if (!legacy || legacyActions.includes(action)) return true
    omitted.push(variant + '.' + action)
    return false
  })
  requireRule(clips.length, 'NO_MOTION', 'motion', 'Expected a complete local v2 draft with motion')
  const carry = clips.some(({ action }) => carryActions.includes(action))
  const extended = clips.some(({ action }) => repertoireActions.includes(action))
  const ambient = clips.some(
    ({ action }) =>
      idleActions.includes(action) || reactionActions.includes(action) || showActions.includes(action),
  )
  const minor = ambient ? 4 : extended ? 3 : carry ? 2 : 1
  const header = [
    undefined,
    codec.MOTION_HEADER_BYTES,
    codec.CARRY_HEADER_BYTES,
    codec.REPERTOIRE_HEADER_BYTES,
    codec.AMBIENT_HEADER_BYTES,
  ][minor]
  const matches = (actual, expected) =>
    actual?.length === expected.length && actual.every((name, i) => name === expected[i])
  requireRule(
    header === [0, 140, 164, 392, 896][minor] &&
      codec.MOTION_PALETTE_BYTES === 1024 &&
      (!extended || matches(codec.REPERTOIRE_ACTIONS, repertoireActions)) &&
      (!ambient ||
        (matches(codec.IDLE_ACTIONS, idleActions) &&
          matches(codec.REACTION_ACTIONS, reactionActions) &&
          matches(codec.SHOW_ACTIONS, showActions) &&
          matches(codec.ROUTINE_ACTIONS, routineActions))),
    'BUILD',
    'codec',
    'Rebuild @loie-ui/characters with support for the selected motion profile',
  )
  const capabilities = ['motion.v1']
  if (carry) capabilities.push('carry.v1')
  if (extended) capabilities.push('repertoire.v1')
  if (ambient) capabilities.push('ambient.v1')
  return { clips, omitted, header, capabilities, minor }
}

function motionPlan({ clips, header }, inputs, manifest, codec) {
  const remaining =
    codec.MAX_PACK_BYTES -
    header -
    Buffer.byteLength(JSON.stringify(manifest)) -
    codec.MOTION_PALETTE_BYTES * clips.length -
    Object.values(inputs).reduce((n, image) => n + image.pixels.byteLength, 0)
  const plan = fitMotionFrames(clips, remaining)
  requireRule(
    plan,
    'MOTION_SIZE',
    'motion',
    'Cannot fit proportional 32–256 px cells into the portable budget',
  )
  return plan
}

function alive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch (cause) {
    if (cause.code === 'ESRCH') return false
    throw cause
  }
}
function processes() {
  if (process.platform === 'win32') return []
  const pairs = execFileSync('ps', ['-axo', 'pid=,ppid='], { encoding: 'utf8' })
    .trim()
    .split('\n')
    .map((line) => line.trim().split(/\s+/).map(Number))
  const owned = new Set([process.pid])
  for (const parent of owned) for (const [pid, ppid] of pairs) if (ppid === parent) owned.add(pid)
  owned.delete(process.pid)
  return [...owned].filter(alive)
}
async function artwork(folder, report, profile, manifest, codec, animation, portraitEdge) {
  const inputs = report.media.filter((info) => slots.includes(info.slot))
  requireRule(
    inputs.length === 2 || inputs.length === 4,
    'NO_PORTRAITS',
    'media',
    'Use paired chibi and classic portraits or omit --portraits',
  )
  const executablePath = process.env.AU_HEADLESS_SHELL
  requireRule(
    !executablePath ||
      /^(?:chrome-headless-shell|headless_shell)(\.exe)?$/.test(basename(realpathSync(executablePath))),
    'BROWSER',
    'executable',
    'Use only an isolated Playwright Headless Shell',
  )
  const { chromium } = await import('playwright')
  let ctx,
    pids = [],
    interrupted = false
  function halt() {
    interrupted = true
    void ctx?.close().catch(() => {})
  }
  process.once('SIGTERM', halt)
  process.once('SIGINT', halt)
  try {
    console.error(
      JSON.stringify({
        event: 'start',
        time: new Date().toISOString(),
        pid: process.pid,
        profile,
        connection: 'pipe',
      }),
    )
    ctx = await chromium.launchPersistentContext(profile, {
      executablePath,
      headless: true,
      offline: true,
      javaScriptEnabled: false,
      serviceWorkers: 'block',
      acceptDownloads: false,
      handleSIGINT: false,
      handleSIGTERM: false,
      timeout: 15000,
    })
    pids = processes()
    console.error(JSON.stringify({ event: 'decode', version: ctx.browser().version(), pids }))
    let requests = 0
    await ctx.route('**/*', (route) => {
      requests++
      return route.abort()
    })
    const page = ctx.pages()[0]
    const assets = {}
    async function render(info, size) {
      const { slot } = info
      requireRule(
        !interrupted && page.url() === 'about:blank',
        'BROWSER',
        'media',
        'Unexpected page or cancellation',
      )
      let timer
      try {
        const raw = await Promise.race([
          convert(page, folder, info, size, portraitEdge),
          new Promise((_, reject) => {
            timer = setTimeout(
              () => reject(new ExportError('DECODE_TIMEOUT', slot, 'PNG decode timed out')),
              size ? 30000 : 15000,
            )
          }),
        ])
        if (raw.error === 'EMPTY_FRAME')
          throw new ExportError('EMPTY_FRAME', info.action, 'Every motion frame needs visible pixels')
        requireRule(
          !raw.error,
          raw.error,
          slot,
          raw.error === 'DIMENSIONS'
            ? 'Decoded dimensions differ from the verified PNG header'
            : 'Portrait must have transparent and visible pixels',
        )
        if (size)
          return {
            width: raw.width,
            height: raw.height,
            frames: info.frames,
            fps: info.fps,
            palette: new Uint8Array(Buffer.from(raw.palette, 'base64')),
            indices: new Uint8Array(Buffer.from(raw.indices, 'base64')),
          }
        return {
          width: raw.width,
          height: raw.height,
          pixels: new Uint8Array(Buffer.from(raw.data, 'base64')),
        }
      } catch (cause) {
        if (cause instanceof ExportError) throw cause
        throw new ExportError('DECODE', slot, 'Failed to decode artwork')
      } finally {
        clearTimeout(timer)
      }
    }
    for (const input of inputs) assets[input.slot] = await render(input)
    const motion = {}
    if (animation) {
      const plan = motionPlan(animation, assets, manifest, codec)
      for (const [index, clip] of animation.clips.entries()) {
        const target = (motion[clip.variant] ??= {})
        target[clip.action] = await render(clip, plan[index])
      }
    }
    requireRule(
      !interrupted && !requests,
      'BROWSER',
      'media',
      'Unexpected outbound resource or cancellation',
    )
    return animation ? { assets, motion } : { assets }
  } finally {
    try {
      if (ctx) {
        try {
          pids = [...new Set([...pids, ...processes()])]
        } finally {
          await ctx.close()
        }
        let left
        for (const ms of [200, 450]) {
          await pause(ms)
          left = pids.filter(alive)
          console.error(JSON.stringify({ event: 'closed', remaining: left }))
        }
        requireRule(!left.length, 'CLEANUP', 'browser', 'Isolated browser process still present')
      }
      requireRule(!interrupted, 'CANCELLED', 'browser', 'Export cancelled')
    } finally {
      process.removeListener('SIGTERM', halt)
      process.removeListener('SIGINT', halt)
    }
  }
}

function publish(target, bytes) {
  directory(dirname(target), true)
  const staging = mkdtempSync(join(dirname(target), '.aur-stage-'))
  try {
    const fileName = join(staging, 'pack.aur')
    writeFileSync(fileName, bytes, { flag: 'wx', mode: 0o600 })
    // A same-filesystem link publishes complete bytes only and never replaces
    // an existing file. A retry accepts an identical regular file.
    try {
      linkSync(fileName, target)
      return 'created'
    } catch (cause) {
      if (cause.code !== 'EEXIST') throw cause
      const existing = lstatSync(target)
      requireRule(
        existing.isFile() &&
          existing.size === bytes.byteLength &&
          file(target, bytes.byteLength, 'output').equals(bytes),
        'EXISTS',
        'output',
        'Choose a different output name',
      )
      return 'unchanged'
    }
  } finally {
    rmSync(staging, { recursive: true, force: true })
  }
}

async function run() {
  const opts = argumentsForExport()
  const codec = await import('../packages/characters/dist/index.js').catch(() => {
    throw new ExportError('BUILD', 'codec', 'Build @loie-ui/characters before exporting')
  })
  const scratch = mkdtempSync(join(tmpdir(), 'au-local-export-'))
  try {
    const folder = join(scratch, 'snapshot')
    const report = snapshot(opts.input, folder)
    if (report.rights === 'CC-BY-NC-SA-4.0')
      requireRule(
        opts.author?.trim() && !/^local\s+author$/i.test(opts.author.normalize('NFKC').trim()),
        'AUTHOR',
        'author',
        'Use --author to credit the creator of this CC-BY-NC-SA-4.0 draft',
      )
    const animation = opts.motion
      ? motionProfile(report.motion ?? [], codec, opts['legacy-motion'])
      : undefined
    const theme = JSON.parse(readFileSync(join(folder, 'theme.json'), 'utf8'))
    const palette = (mode) => Object.fromEntries(keys.map((key) => [key, theme[mode][key]]))
    const manifest = {
      format: 'aurelia.character',
      schema: { major: 1, minor: 0 },
      publisher: opts.publisher,
      id: report.id,
      version: opts.version ?? report.version,
      name: theme.labels,
      author: opts.author ?? 'Local Author',
      license: report.rights,
      required: ['palette.v1'],
      optional: [],
      appearance: {
        light: palette('light'),
        dark: palette('dark'),
        radiusPx: parseInt(theme.light.radius, 10),
        motif: opts.motif,
      },
    }
    // Reject unsupported portable names, colors and switches before starting
    // the optional decoder. Do not silently rewrite a local author's values.
    const paletteBytes = codec.encodeCharacterPack({ manifest, assets: {} })
    let bytes = paletteBytes
    if (opts.portraits) {
      const portable = codec.decodeCharacterPack(paletteBytes).manifest
      portable.optional.push('portrait.v1')
      if (report.media.some((image) => image.slot === 'mecha')) portable.optional.push('armor.v1')
      if (animation) {
        portable.schema.minor = animation.minor
        portable.optional.push(...animation.capabilities)
      }
      const data = await artwork(
        folder,
        report,
        join(scratch, 'browser'),
        portable,
        codec,
        animation,
        opts.portraitEdge,
      )
      bytes = codec.encodeCharacterPack({ manifest: portable, ...data })
    }
    const decoded = codec.decodeCharacterPack(bytes)
    const fingerprint = await codec.fingerprintCharacterPack(bytes)
    const status = publish(opts.target, bytes)
    return {
      ok: true,
      status,
      key: manifest.publisher + '/' + manifest.id,
      version: manifest.version,
      container: bytes[7],
      ...(opts['legacy-motion'] ? { omitted: animation.omitted } : {}),
      profile: opts.motion ? 'motion' : opts.portraits ? 'portraits' : 'palette',
      ...(opts.portraits ? { portraitEdge: opts.portraitEdge } : {}),
      versionNote:
        'Different content or export profiles under one ID require different versions. Use --version to select a new content version.',
      license: manifest.license,
      motif: manifest.appearance.motif,
      bytes: bytes.byteLength,
      fingerprint,
      assets: Object.entries(decoded.assets).map(([slot, { width, height }]) => ({
        slot,
        width,
        height,
      })),
      ...(decoded.motion
        ? {
            motion: Object.entries(decoded.motion).flatMap(([variant, clips]) =>
              Object.entries(clips).map(([action, { width, height, frames, fps }]) => ({
                variant,
                action,
                width,
                height,
                frames,
                fps,
              })),
            ),
          }
        : {}),
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true })
  }
}

if (process.argv[2] === '--help') console.log(usage)
else
  try {
    console.log(JSON.stringify(await run()))
  } catch (cause) {
    const known = cause instanceof ExportError || cause.name === 'CharacterPackError'
    const reason = known
      ? { code: cause.code, field: cause.field, message: cause.message }
      : {
          code: 'EXPORT',
          field: 'source',
          message: 'Check local files, write access and the optional Playwright Headless Shell',
        }
    console.log(JSON.stringify({ ok: false, ...reason }))
    process.exitCode = 1
  }
