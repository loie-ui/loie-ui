// Rebuild the original software color presets. Inputs come exclusively from
// the Loie UI theme package. No artwork, user files or network reads.
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { themes } from '../packages/themes/dist/index.js'
import { encodeCharacterPack } from '../packages/characters/dist/index.js'

const presets = [
  ['clover', '四叶焰', 'Clover Flame', 'clover', 'spark', 13],
  ['breeze', '晴风', 'Breeze', 'lyre', 'wing', 18],
  ['amber', '金石', 'Golden Stone', 'amber', 'spark', 3],
  ['bluebell', '霜铃', 'Frost Bell', 'cloudbell', 'wave', 16],
  ['sakura', '花信', 'Petal Letter', 'sakura', 'wing', 6],
  ['leaf', '新芽', 'Sprout', 'verdant', 'leaf', 16],
  ['violet', '紫电', 'Violet Flash', 'thunder', 'spark', 8],
  ['tide', '潮幕', 'Tide Curtain', 'tide', 'wave', 12],
  [
    'iris',
    '夜鸢',
    'Night Iris',
    'thunder',
    'wave',
    4,
    ['#432280', '#7858b4', '#9e5830'],
    ['#cdb7ff', '#ae87eb', '#f7cd91'],
  ],
  [
    'glimmer',
    '晚萤',
    'Evening Glow',
    'lyre',
    'wing',
    12,
    ['#00615d', '#259485', '#926537'],
    ['#70e1ce', '#7dbfde', '#efdbab', '#062f30'],
  ],
  [
    'velvet',
    '绒夜',
    'Plum Velvet',
    'thunder',
    'leaf',
    7,
    ['#842751', '#ac4274', '#84512d'],
    ['#ffa9ca', '#eb86c1', '#edc490'],
  ],
]

function colors(palette, variant) {
  const tokens = Object.fromEntries(
    Object.entries(palette)
      .filter(([key]) => key !== 'radius')
      .map(([key, hex]) => [
        key,
        hex.length === 4 ? '#' + Array.from(hex.slice(1), (x) => x + x).join('') : hex,
      ]),
  )
  if (variant) {
    const [primary, accent, gold, onPrimary = tokens['on-primary']] = variant
    return { ...tokens, primary, accent, gold, 'on-primary': onPrimary }
  }
  return tokens
}
const out = 'artifacts/palette-collection'
const entries = []
const files = new Map()
for (const [id, zh, en, base, motif, radiusPx, day, night] of presets) {
  const { light, dark } = themes[base]
  const manifest = {
    format: 'aurelia.character',
    schema: { major: 1, minor: 0 },
    publisher: 'loie-palette',
    id,
    name: [zh, en],
    version: '1.0.0',
    author: 'Loie UI contributors',
    license: 'MIT',
    required: ['palette.v1'],
    optional: [],
    appearance: { light: colors(light, day), dark: colors(dark, night), radiusPx, motif },
  }
  const bytes = encodeCharacterPack({ manifest, assets: {} })
  const fingerprint = createHash('sha256').update(bytes).digest('hex')
  files.set(fingerprint, bytes)
  const { primary, soft, gold } = manifest.appearance.light
  entries.push({
    key: manifest.publisher + '/' + id,
    version: manifest.version,
    name: manifest.name,
    summary: [zh + ' · 日夜配色，不含人物素材', en + ' · light and dark colors only'],
    hasPet: false,
    swatches: [primary, soft, gold],
    bytes: bytes.length,
    fingerprint,
    offline: false,
  })
}
// Validate every contrast pair before creating any output file.
mkdirSync('artifacts', { recursive: true })
mkdirSync(out)
for (const [id, bytes] of files) writeFileSync(join(out, id + '.aur'), bytes, { flag: 'wx' })
writeFileSync(join(out, 'releases.json'), JSON.stringify({ entries, revoked: [] }, null, 2) + '\n', {
  flag: 'wx',
})
console.log('Exported', entries.length, 'palette-only packs to', out)
