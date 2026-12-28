#!/usr/bin/env node
/**
 * Local-only compiler. Authoring input is data, never imported or executed.
 * Writes derived files only after validating the complete set of packs.
 */
import {
  existsSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  lstatSync,
  mkdirSync,
  renameSync,
} from 'node:fs'
import { join, resolve, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { landscape } from './landscape.mjs'
import { contrastRatio, reviewAppearance } from './palette.mjs'

const root = process.cwd()
const repository =
  existsSync('packages/themes/src/index.ts') &&
  existsSync('packages/ui/src/provider.tsx') &&
  !process.argv.includes('--app')
const base = resolve(repository ? 'theme-packs' : 'aurelia-themes')
const template = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'sample.json'), 'utf8'),
)
const reserved = new Set([
  'clover',
  'lyre',
  'amber',
  'cloudbell',
  'sakura',
  'verdant',
  'thunder',
  'tide',
  'neutral',
  'index',
  'style',
  'layered',
  'extensions',
  'constructor',
  'prototype',
])
const requireRule = (ok, message) => {
  if (!ok) throw Error(message)
}
function plainPath(file) {
  const rel = relative(root, file)
  requireRule(rel && !rel.startsWith('..'), 'Expected project-relative path')
  for (let cursor = file; cursor !== root; cursor = dirname(cursor)) {
    let stat
    try {
      stat = lstatSync(cursor)
    } catch (e) {
      if (e.code === 'ENOENT') continue
      throw e
    }
    requireRule(!stat.isSymbolicLink(), 'Symlink not allowed: ' + cursor)
  }
  return file
}
function put(file, body) {
  plainPath(file)
  if (existsSync(file) && readFileSync(file).equals(Buffer.from(body))) return
  mkdirSync(dirname(file), { recursive: true })
  const temp = plainPath(file + '.pending-' + process.pid)
  writeFileSync(temp, body, { flag: 'wx' })
  renameSync(temp, file)
}
function validID(id) {
  requireRule(
    typeof id === 'string' && /^[a-z][a-z0-9-]{1,29}$/.test(id) && !reserved.has(id),
    'Choose a unique lowercase theme id (2–30 characters)',
  )
}
const hex = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
function verifyPaletteShape(c, name) {
  requireRule(
    c && Object.keys(c).sort().join() === Object.keys(template.light).sort().join(),
    name + ' needs all palette keys from sample.json and no others',
  )
  for (const [k, v] of Object.entries(c)) {
    requireRule(
      k === 'radius' ? typeof v === 'string' && /^(?:[0-9]|1[0-9]|2[0-8])px$/.test(v) : hex(v),
      name + '.' + k + ' invalid',
    )
  }
}
function verifyPalette(c, name) {
  verifyPaletteShape(c, name)
  for (const [fg, bg] of [
    ['text', 'surface'],
    ['text', 'bg'],
    ['muted', 'surface'],
    ['on-primary', 'primary'],
    ['text', 'soft'],
  ]) {
    const ratio = contrastRatio(c[fg], c[bg])
    requireRule(ratio >= 4.5, name + ' ' + fg + '/' + bg + ' contrast ' + ratio + ' must reach 4.5')
  }
}
// Check command arity before SVG or Canvas can silently discard broken shapes.
// This authoring format deliberately accepts only ordinary decimal path commands.
function validatePath(d, label) {
  const arity = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 }
  const tokens = d.match(/[a-zA-Z]|[+-]?(?:[0-9]+(?:[.][0-9]*)?|[.][0-9]+)/g) ?? []
  requireRule(
    d.replace(/[ ,+\-0-9a-zA-Z.]/g, '') === '' && !/[.][.]/.test(d),
    label + ' has invalid coordinates',
  )
  let i = 0,
    drawn = false
  while (i < tokens.length) {
    const cmd = tokens[i++].toUpperCase()
    const start = i,
      n = arity[cmd]
    requireRule(n !== undefined, label + ' unknown path command ' + cmd)
    while (i < tokens.length && Number.isFinite(Number(tokens[i]))) {
      requireRule(Math.abs(Number(tokens[i])) <= 512, label + ' coordinates exceed the drawing space')
      i++
    }
    const count = i - start
    requireRule(
      n === 0 ? count === 0 : count >= n && count % n === 0,
      label + ' wrong coordinate count for ' + cmd,
    )
    if (cmd === 'A')
      for (let j = start; j < i; j += 7) {
        requireRule(
          ['0', '1'].includes(tokens[j + 3]) && ['0', '1'].includes(tokens[j + 4]),
          label + ' invalid arc flags',
        )
      }
    if ((cmd !== 'M' && cmd !== 'Z') || (cmd === 'M' && count > 2)) drawn = true
  }
  requireRule(drawn, label + ' path has no visible segments')
}
function readPack(id) {
  validID(id)
  const dir = plainPath(join(base, id))
  const file = (name) => plainPath(join(dir, name))
  const spec = JSON.parse(readFileSync(file('theme.json'), 'utf8'))
  requireRule(spec.id === id, id + ' must match the folder name')
  requireRule(
    Object.keys(template).sort().join() === Object.keys(spec).sort().join(),
    id + ' must have exactly the fields in sample.json',
  )
  requireRule(
    Array.isArray(spec.labels) &&
      spec.labels.length === 2 &&
      spec.labels.every(
        (l) => typeof l === 'string' && l.trim().length > 0 && l.length <= 36 && !/[<>]/.test(l),
      ),
    id + ' needs [Chinese, English] labels',
  )
  requireRule(
    spec.gem?.length === 3 && Array.isArray(spec.gem) && spec.gem.every(hex),
    id + ' needs three gem colors',
  )
  requireRule(
    ['leaf', 'feather', 'ginkgo', 'crystal', 'petal', 'bubble', 'firefly'].includes(spec.effect),
    'Unknown accent effect',
  )
  for (const field of ['frame', 'glyph', 'nib', 'charm']) {
    const path = spec[field]
    requireRule(
      typeof path === 'string' &&
        path.length <= 4096 &&
        /^M[MLHVCSQTAZmlhvcsqtaz0-9., +-]+$/.test(path) &&
        /[0-9]/.test(path),
      id + ' invalid SVG path ' + field,
    )
    validatePath(path, id + '.' + field)
  }
  requireRule(
    Array.isArray(spec.trail) &&
      spec.trail.length === 3 &&
      spec.trail.every(Number.isFinite) &&
      spec.trail[0] >= 90 &&
      spec.trail[0] <= 210 &&
      Math.abs(spec.trail[1]) <= 7 &&
      Number.isInteger(spec.trail[2]) &&
      spec.trail[2] >= 0 &&
      spec.trail[2] <= 6,
    id + ' trail must be [90..210, -7..7, 0..6]',
  )
  for (const mode of ['light', 'dark']) verifyPalette(spec[mode], id + '.' + mode)
  const raw = readFileSync(file('details.css'), 'utf8').trim()
  // CSS is a reviewed project source, not an untrusted runtime upload.
  requireRule(raw.includes('.au-button') && raw.includes('.au-card'), id + ' style the button and card')
  requireRule(
    !/@|url\s*\(|[<>\\]|!important|:global|position\s*:\s*fixed|cursor\s*:\s*none/i.test(raw),
    id + ' use scoped local declarations only, without imports, URLs or positioning over the page',
  )
  let depth = 0
  for (const char of raw) {
    if (char === '{') depth++
    if (char === '}') depth--
    requireRule(depth >= 0 && depth <= 1, id + ' unbalanced CSS or nested rules')
  }
  requireRule(depth === 0, 'Incomplete style block in ' + id)
  // The document scrollbar cannot inherit variables from a child root.
  // Emit the same guarded full-page rule as the built-in themes.
  // Host-approved material aliases belong to this repository only. Standalone
  // authors can never attach their styles to other authors' imported files.
  const owner =
    repository && id === 'glowpost'
      ? '.au-root:is([data-theme="glowpost"],[data-au-material="wing"])'
      : '.au-root[data-theme="' + id + '"]'
  const rails =
    '@media (forced-colors:none){ html:root:has(>body>' +
    owner +
    ':only-of-type,>body>:is(#root,#app)>' +
    owner +
    ':only-child){--au-rail:' +
    spec.light.primary +
    ';--au-bed:' +
    spec.light.soft +
    ';--au-trim:' +
    spec.light.gold +
    ';--au-end:' +
    spec.light.radius +
    ';} }\n'
  const css = rails + '@scope (' + owner + ') to (.au-root) {\n' + raw + '\n}\n'
  const both = ['day.png', 'night.png'].map((f) => existsSync(file(f)))
  requireRule(both[0] === both[1], id + ' supply both day.png and night.png, or neither')
  const extension = both[0] ? 'png' : 'svg'
  const images = ['light', 'dark'].map((mode, i) => {
    if (extension === 'svg') return landscape(spec, mode)
    const bytes = readFileSync(file(i ? 'night.png' : 'day.png'))
    requireRule(
      bytes.length > 32 && bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a',
      id + ' invalid PNG',
    )
    const w = bytes.readUInt32BE(16),
      h = bytes.readUInt32BE(20)
    requireRule(
      w >= 1440 && w / h >= 2.65 && w / h <= 3.25,
      id + ' artwork must be about 3:1 and 1440px wide or more',
    )
    return bytes
  })
  return { spec, css, images, extension }
}
function collect() {
  plainPath(base)
  if (!existsSync(base)) return []
  return readdirSync(base, { withFileTypes: true })
    .filter((entry) => !entry.name.startsWith('.') && entry.isDirectory())
    .map((d) => d.name)
    .sort()
    .map(readPack)
}
function sync(packs) {
  for (const { spec, css, images, extension } of packs) {
    const dest = repository
      ? join(root, 'site/public/art/extensions', spec.id)
      : join(base, spec.id, 'generated')
    if (!repository) {
      put(
        join(dest, 'theme.ts'),
        "// Generated from theme.json.\nimport type { ThemePack } from '@loie-ui/react'\nexport default " +
          JSON.stringify(spec, null, 2) +
          ' satisfies ThemePack\n',
      )
      put(join(dest, 'style.css'), css)
    }
    for (const [i, image] of images.entries())
      put(join(dest, (i ? 'night' : 'day') + '.' + extension), image)
  }
  if (!repository) return
  const src = join(root, 'packages/themes/src')
  const record = Object.fromEntries(
    packs.map(({ spec, extension }) => [spec.id, { ...spec, art: extension }]),
  )
  const banner = '// Generated by aurelia-theme from theme-packs. Edit the source pack instead.\n'
  put(
    join(src, 'extensions.ts'),
    banner +
      'export const extensionNames = ' +
      JSON.stringify(packs.map((p) => p.spec.id)) +
      ' as const\nexport const extensionData = ' +
      JSON.stringify(record, null, 2) +
      ' as const\n',
  )
  put(join(src, 'extensions.css'), '/* Generated theme scopes. */\n' + packs.map((p) => p.css).join('\n'))
  for (const { spec, css } of packs) put(join(src, 'generated', spec.id + '.css'), css)
}
const [command, id] = process.argv.slice(2).filter((s) => s !== '--app')
if (command === 'init') {
  validID(id)
  const dir = plainPath(join(base, id))
  requireRule(!existsSync(dir), 'Refusing to replace an existing pack: ' + dir)
  mkdirSync(base, { recursive: true })
  mkdirSync(dir)
  const source = dirname(fileURLToPath(import.meta.url))
  put(join(dir, 'theme.json'), JSON.stringify({ ...template, id }, null, 2) + '\n')
  put(join(dir, 'details.css'), readFileSync(join(source, 'sample.css')))
  console.log('Created ' + relative(root, dir))
} else if (command === 'review') {
  // Review one trusted source without loading its CSS or artwork. An author
  // should see all color conflicts even if the normal check would stop early.
  validID(id)
  const file = plainPath(join(base, id, 'theme.json'))
  const spec = JSON.parse(readFileSync(file, 'utf8'))
  requireRule(spec.id === id, id + ' must match the folder name')
  for (const mode of ['light', 'dark']) verifyPaletteShape(spec[mode], id + '.' + mode)
  const result = reviewAppearance(spec)
  console.log(JSON.stringify(result, null, 2))
  process.exitCode = result.status === 'fail' ? 1 : result.status === 'review' ? 2 : 0
} else if (command === 'sync' || command === 'check') {
  const packs = collect()
  if (id)
    requireRule(
      packs.some((p) => p.spec.id === id),
      'Unknown pack ' + id,
    )
  if (command === 'sync') sync(packs)
  console.log(
    JSON.stringify({
      mode: repository ? 'workspace' : 'app',
      command,
      packs: packs.map((p) => ({ id: p.spec.id, art: p.extension })),
    }),
  )
} else {
  console.log(
    'Usage: node <skill>/scripts/theme.mjs init <id> | review <id> | check [id] | sync [id] [--app]',
  )
  if (command !== 'help') process.exitCode = 2
}
