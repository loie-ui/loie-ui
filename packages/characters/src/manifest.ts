import { palette } from './colors'
import { array, choice, record, requirePack } from './guards'
import type { CharacterManifest, PixelSlot } from './types'
import type { motionFeatures } from './motion'

const known = new Set(['palette.v1', 'portrait.v1', 'armor.v1', 'motion.v1', 'carry.v1'])
const reserved = new Set(['constructor', 'prototype', '__proto__'])

function identifier(input: unknown, field: string) {
  requirePack(
    typeof input === 'string' &&
      input.length <= 48 &&
      /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(input) &&
      !reserved.has(input),
    'ID',
    field,
    'Use a lowercase identifier with optional internal hyphens',
  )
  return input
}

function label(input: unknown, field: string, max: number) {
  // Keep localized names readable. Test their compatibility form too, so
  // full-width punctuation and invisible marks do not smuggle in URL syntax.
  requirePack(
    typeof input === 'string' &&
      input.length <= max * 2 &&
      [...input].length <= max &&
      input.trim() === input &&
      !/[\p{C}\p{Default_Ignorable_Code_Point}]/u.test(input) &&
      /^[\p{L}\p{N}][\p{L}\p{M}\p{N} '’·、_-]*$/u.test(input.normalize('NFKC')),
    'TEXT',
    field,
    'Expected short plain display text',
  )
  // Some letters expand to more than one code point even under NFC. An
  // accepted display name must remain within its budget after a round trip.
  const normalized = input.normalize('NFC')
  requirePack([...normalized].length <= max, 'TEXT', field, 'Normalized display text is too long')
  return normalized
}

function capabilities(input: unknown, field: string) {
  return array(input, 16, field).map((item, i) => {
    requirePack(
      typeof item === 'string' &&
        item.length <= 64 &&
        /^[a-z][a-z0-9-]*(?:\.[a-z][a-z0-9-]*)*\.v[1-9][0-9]{0,3}$/.test(item) &&
        !item.split('.').some((token) => reserved.has(token)),
      'CAPABILITY',
      field + '.' + i,
      'Expected a versioned capability name',
    )
    return item
  })
}

function appearance(input: unknown): CharacterManifest['appearance'] {
  const obj = record(input, ['light', 'dark', 'radiusPx', 'motif'], 'appearance')
  const radius = obj.radiusPx
  requirePack(
    typeof radius === 'number' && Number.isInteger(radius) && radius >= 2 && radius <= 20,
    'RADIUS',
    'appearance.radiusPx',
    'Expected an integer radius of 2 to 20 pixels',
  )
  return {
    light: palette(obj.light, 'light'),
    dark: palette(obj.dark, 'dark'),
    radiusPx: radius,
    motif: choice(obj.motif, ['wing', 'leaf', 'spark', 'wave'], 'appearance.motif'),
  }
}

export function checkManifest(
  input: unknown,
  slots: ReadonlySet<PixelSlot>,
  {
    motion: hasMotion,
    carry: hasCarry,
    repertoire: hasRepertoire,
    ambient: hasAmbient,
  }: ReturnType<typeof motionFeatures>,
) {
  const obj = record(
    input,
    [
      'format',
      'schema',
      'publisher',
      'id',
      'version',
      'name',
      'author',
      'license',
      'required',
      'optional',
      'appearance',
    ],
    'manifest',
  )
  requirePack(obj.format === 'aurelia.character', 'FORMAT', 'format', 'Unexpected character format')
  const schema = record(obj.schema, ['major', 'minor'], 'schema')
  // Newer minor versions are readable only if every field is still closed
  // and all required capabilities are understood by this reader.
  requirePack(
    schema.major === 1 &&
      typeof schema.minor === 'number' &&
      Number.isInteger(schema.minor) &&
      schema.minor >= 0 &&
      schema.minor <= 65535,
    'SCHEMA',
    'schema',
    'Unsupported format version',
  )
  const required = capabilities(obj.required, 'required')
  const optional = capabilities(obj.optional, 'optional')
  const all = new Set([...required, ...optional])
  requirePack(
    all.size === required.length + optional.length,
    'CAPABILITY',
    'required',
    'Duplicate capability',
  )
  requirePack(required.includes('palette.v1'), 'CAPABILITY', 'required', 'palette.v1 is required')
  // A previous generation may already mention a future optional capability.
  // Preserve that warning on legacy files, but validate every v5 marker.
  const supported = (item: string) =>
    known.has(item) ||
    ((hasRepertoire || hasAmbient) && item === 'repertoire.v1') ||
    (hasAmbient && item === 'ambient.v1')
  for (const [index, item] of required.entries())
    requirePack(supported(item), 'REQUIRED', 'required.' + index, 'Unsupported required capability')

  const portrait = all.has('portrait.v1'),
    armor = all.has('armor.v1')
  requirePack(!armor || portrait, 'SLOTS', 'assets', 'Armor requires both portraits')
  requirePack(
    all.has('motion.v1') === hasMotion && (!hasMotion || portrait),
    'CAPABILITY',
    'motion',
    'Motion requires motion.v1 and a pair of portraits',
  )
  requirePack(
    !hasMotion || schema.minor >= 1,
    'SCHEMA',
    'schema.minor',
    'Motion requires schema 1.1 or later',
  )
  requirePack(
    all.has('carry.v1') === hasCarry && (!hasCarry || hasMotion),
    'CAPABILITY',
    'motion',
    'carry.v1 requires motion.v1 and at least one lift or tug clip',
  )
  requirePack(
    !hasCarry || schema.minor >= 2,
    'SCHEMA',
    'schema.minor',
    'Carry clips require schema 1.2 or later',
  )
  requirePack(
    (!hasRepertoire && !hasAmbient) || (hasMotion && all.has('repertoire.v1') === hasRepertoire),
    'CAPABILITY',
    'motion',
    'Declare repertoire.v1 exactly when a repertoire clip is present',
  )
  requirePack(
    !hasRepertoire || schema.minor >= 3,
    'SCHEMA',
    'schema.minor',
    'Extended clips require schema 1.3 or later',
  )
  requirePack(
    !hasAmbient || (hasMotion && all.has('ambient.v1')),
    'CAPABILITY',
    'motion',
    'Ambient clips require both motion.v1 and ambient.v1',
  )
  requirePack(
    !hasAmbient || schema.minor >= 4,
    'SCHEMA',
    'schema.minor',
    'Ambient clips require schema 1.4 or later',
  )
  for (const key of ['chibi', 'classic', 'mecha', 'mecha-chibi'] as const) {
    const expected = key === 'chibi' || key === 'classic' ? portrait : armor
    requirePack(
      slots.has(key) === expected,
      'SLOTS',
      'assets.' + key,
      'Asset slots must match their declared capabilities',
    )
  }

  requirePack(
    typeof obj.version === 'string' &&
      obj.version.length <= 29 &&
      /^(?:0|[1-9][0-9]{0,8})(?:\.(?:0|[1-9][0-9]{0,8})){2}$/.test(obj.version),
    'VERSION',
    'version',
    'Expected a three-part decimal content version',
  )
  const name = array(obj.name, 2, 'name')
  requirePack(name.length === 2, 'TEXT', 'name', 'Expected Chinese and English names')
  const manifest: CharacterManifest = {
    format: 'aurelia.character',
    schema: { major: 1, minor: schema.minor },
    publisher: identifier(obj.publisher, 'publisher'),
    id: identifier(obj.id, 'id'),
    version: obj.version,
    name: [label(name[0], 'name.0', 36), label(name[1], 'name.1', 36)],
    author: label(obj.author, 'author', 64),
    license: choice(
      obj.license,
      ['private-preview', 'MIT', 'CC0-1.0', 'CC-BY-4.0', 'CC-BY-NC-SA-4.0', 'LicenseRef-Loie-Art-1.0'],
      'license',
    ),
    required,
    optional,
    appearance: appearance(obj.appearance),
  }
  // MIT covers the original palette data only. Never infer artwork permissions
  // from a software license, including on a file with extra capabilities.
  if (manifest.license === 'MIT') {
    requirePack(
      slots.size === 0 && required.length === 1 && optional.length === 0,
      'FIELDS',
      'license',
      'The MIT declaration is for palette-only packs',
    )
  }
  // Keep the original names available to a localized host, never evaluate a
  // feature by looking up a property dynamically from the author-supplied name.
  return { manifest, warnings: optional.filter((item) => !supported(item)) }
}
