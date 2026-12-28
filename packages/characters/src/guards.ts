import { CharacterPackError } from './types'

export function requirePack(valid: unknown, code: string, field: string, message: string): asserts valid {
  if (!valid) throw new CharacterPackError(code, field, message)
}

// Rebuild only plain, enumerable data properties. Encoding a host-side object
// must not accidentally evaluate getters or a user-defined toJSON method.
export function record(
  input: unknown,
  allowed: readonly string[],
  field: string,
  sparse = false,
): Record<string, unknown> {
  requirePack(typeof input === 'object' && input !== null, 'FIELDS', field, 'Expected an object')
  const proto = Object.getPrototypeOf(input)
  const keys = Reflect.ownKeys(input)
  requirePack(
    (proto === Object.prototype || proto === null) && (sparse || keys.length === allowed.length),
    'FIELDS',
    field,
    'Unexpected object shape',
  )
  const values: Record<string, unknown> = Object.create(null)
  for (const key of keys) {
    const entry = Object.getOwnPropertyDescriptor(input, key)
    requirePack(
      typeof key === 'string' &&
        allowed.includes(key) &&
        entry?.enumerable &&
        Object.hasOwn(entry, 'value'),
      'FIELDS',
      field,
      'Unknown or invalid property',
    )
    values[key] = entry.value
  }
  return values
}

export function array(input: unknown, max: number, field: string) {
  requirePack(
    Array.isArray(input) && input.length <= max && Reflect.ownKeys(input).length === input.length + 1,
    'ARRAY',
    field,
    'Expected a bounded list',
  )
  const values: unknown[] = []
  for (let i = 0; i < input.length; i++) {
    const entry = Object.getOwnPropertyDescriptor(input, i)
    requirePack(
      entry?.enumerable && Object.hasOwn(entry, 'value'),
      'ARRAY',
      field,
      'Expected a dense list',
    )
    values.push(entry.value)
  }
  return values
}

export function choice<const T extends string>(input: unknown, allowed: readonly T[], field: string): T {
  const value = allowed.find((item) => item === input)
  requirePack(value !== undefined, 'ENUM', field, 'Unsupported value')
  return value
}
