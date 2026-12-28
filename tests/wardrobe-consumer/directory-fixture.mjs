// This module runs inside the temporary consumer. Even the sample encoder
// resolves through the installed package's public exports.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { encodeCharacterPack } from '@loie-ui/characters'

function palette(bg, text) {
  return {
    bg,
    surface: bg,
    soft: bg,
    text,
    muted: text,
    line: text,
    primary: text,
    'on-primary': bg,
    gold: text,
    accent: text,
    focus: text,
    danger: text,
    success: text,
  }
}

function sample(id, name, ink, companion = false) {
  const publisher = 'example'
  const version = '1.0.0'
  const pixels = Uint8Array.of(30, 78, 112, 255, 0, 0, 0, 0, 0, 0, 0, 0, 38, 91, 81, 255)
  const portrait = { width: 2, height: 2, pixels }
  const file = encodeCharacterPack({
    manifest: {
      format: 'aurelia.character',
      schema: { major: 1, minor: 0 },
      id,
      name,
      publisher,
      version,
      author: 'Example',
      license: 'CC0-1.0',
      required: ['palette.v1'],
      optional: companion ? ['portrait.v1'] : [],
      appearance: {
        light: palette('#ffffff', ink),
        dark: palette('#171f25', '#ffffff'),
        radiusPx: 12,
        motif: 'leaf',
      },
    },
    assets: companion ? { chibi: portrait, classic: portrait } : {},
  })
  const fingerprint = createHash('sha256').update(file).digest('hex')
  return {
    entry: { key: publisher + '/' + id, version, name, bytes: file.length, fingerprint },
    file,
    ink,
  }
}

export const pet = sample('forest', ['青松', 'Pine Grove'], '#214d33', true)
export const color = sample('sunset', ['晚霞', 'Evening Glow'], '#7a3022')
// A different, valid pack with the same key, title, release and byte count.
// A length check or a check of the label alone would accept it.
export const changed = sample('sunset', color.entry.name, '#693129')
assert.equal(changed.file.length, color.file.length)
assert.notEqual(changed.entry.fingerprint, color.entry.fingerprint)
