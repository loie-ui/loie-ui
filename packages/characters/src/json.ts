import { requirePack } from './guards'
import { CharacterPackError } from './types'

// JSON.parse discards earlier duplicate keys and rounds fractional numbers.
// Bound the structure and reject ambiguity before handing syntax to the
// platform parser. Only small unsigned decimal integers occur in v1.
function preflight(text: string) {
  const stack: Array<Set<string> | null> = []
  let tokens = 0
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === ' ' || c === '\r' || c === '\n' || c === '\t') continue
    requirePack(++tokens <= 512, 'SIZE', 'manifest', 'Too many JSON tokens')
    if (c === '[' || c === '{') {
      requirePack(stack.length < 8, 'DEPTH', 'manifest', 'The manifest is nested too deeply')
      stack.push(c === '{' ? new Set() : null)
    } else if (c === '}' || c === ']') {
      stack.pop()
    } else if (c === '"') {
      const start = i
      for (i++; i < text.length && text[i] !== '"'; i++) if (text[i] === '\\') i++
      let j = i + 1
      while (j < text.length && /\s/.test(text[j])) j++
      if (text[j] === ':') {
        const keys = stack.at(-1)
        requirePack(keys, 'JSON', 'manifest', 'Expected an object member')
        const key = JSON.parse(text.slice(start, i + 1))
        requirePack(!keys.has(key), 'DUPLICATE', 'manifest', 'Duplicate manifest property')
        keys.add(key)
      }
    } else if (c >= '0' && c <= '9') {
      const start = i
      while (text[i + 1] >= '0' && text[i + 1] <= '9') i++
      requirePack(i - start < 5, 'JSON', 'manifest', 'Expected a small unsigned integer')
    } else if (c !== ',' && c !== ':') {
      throw new CharacterPackError('JSON', 'manifest', 'Unexpected token in the v1 manifest')
    }
  }
}

export function readJSON(bytes: Uint8Array): unknown {
  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
  } catch {
    throw new CharacterPackError('UTF8', 'manifest', 'Invalid UTF-8')
  }
  requirePack(
    text.charCodeAt(0) !== 0xfeff,
    'UTF8',
    'manifest',
    'A leading byte order mark is not supported',
  )
  try {
    preflight(text)
    return JSON.parse(text)
  } catch (e) {
    if (e instanceof CharacterPackError) throw e
    throw new CharacterPackError('JSON', 'manifest', 'Malformed JSON')
  }
}
