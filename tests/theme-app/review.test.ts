// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(new URL('../../skills/aurelia-theme/scripts/theme.mjs', import.meta.url))
const id = 'paper-garden'
let cwd: string
let source: string
let spec: { light: Record<string, string>; dark: Record<string, string> }
function run(command: string) {
  return spawnSync(process.execPath, [cli, command, id, '--app'], {
    cwd,
    encoding: 'utf8',
    timeout: 10000,
  })
}
function review(status: number) {
  const input = JSON.stringify(spec)
  writeFileSync(source, input)
  const result = run('review')
  expect(result.status, result.stderr).toBe(status)
  expect(readFileSync(source, 'utf8')).toBe(input)
  expect(existsSync(join(cwd, 'aurelia-themes', id, 'generated'))).toBe(false)
  return JSON.parse(result.stdout)
}

beforeEach(() => {
  cwd = mkdtempSync(join(tmpdir(), 'au-palette-'))
  source = join(cwd, 'aurelia-themes', id, 'theme.json')
  const init = run('init')
  expect(init.status, init.stderr).toBe(0)
  spec = JSON.parse(readFileSync(source, 'utf8'))
})
afterEach(() => {
  rmSync(cwd, { recursive: true, force: true })
})

describe('local authoring review', () => {
  it('reports all distinct light and dark pairs without compiling a theme', () => {
    const report = review(0)
    expect(report).toMatchObject({ id, scope: 'palette-only', status: 'pass', issues: [] })
    const pairs = report.checks.map((row: { mode: string; fields: string[] }) =>
      [row.mode, ...row.fields].join('.'),
    )
    expect(pairs).toHaveLength(32)
    expect(new Set(pairs).size).toBe(32)
    expect(pairs).toContain('dark.focus.soft')
    expect(pairs).toContain('light.on-primary.primary')
  })
  it('detects black on black, a low-contrast focus ring and an unreadable error in one run', () => {
    Object.assign(spec.dark, { bg: '#000000', text: '#000000', focus: '#000000', danger: '#000000' })
    const report = review(1)
    for (const field of ['text', 'focus', 'danger']) {
      expect(report.issues).toContainEqual({
        severity: 'error',
        code: 'LOW_CONTRAST',
        mode: 'dark',
        fields: [field, 'bg'],
      })
      expect(report.checks).toContainEqual({
        mode: 'dark',
        fields: [field, 'bg'],
        ratio: 1,
        minimum: field === 'focus' ? 3 : 4.5,
      })
    }
  })
  it('rejects borderline text before rounding even when a two-digit display says 4.50', () => {
    spec.light.primary = '#767588'
    spec.light['on-primary'] = '#ffffff'
    const result = review(1)
    const ratio = result.checks.find(
      (row: { mode: string; fields: string[] }) => row.mode === 'light' && row.fields[0] === 'on-primary',
    ).ratio
    expect(ratio).toBeLessThan(4.5)
    expect(ratio.toFixed(2)).toBe('4.50')
  })
  it('distinguishes inverted modes from low contrast', () => {
    spec.dark = { ...spec.light }
    const result = review(1)
    expect(result.issues.map((item: { code: string }) => item.code)).toEqual(
      Array(4).fill('MODE_POLARITY'),
    )
    expect(run('check').status).toBe(0)
  })
  it('flags vivid red and blue separately from brightness and preserves the legacy check', () => {
    spec.light.primary = '#00005a'
    spec.light['on-primary'] = '#ff3030'
    const result = review(2)
    expect(result.issues).toEqual([
      {
        severity: 'warning',
        code: 'RED_BLUE_TEXT',
        mode: 'light',
        fields: ['on-primary', 'primary'],
      },
    ])
    expect(run('check').status).toBe(0)
  })
  it('reviews legacy geometry but rejects unsupported units and oversized input', () => {
    spec.light.radius = '0px'
    spec.dark.radius = '28px'
    expect(review(2).issues.map((item: { code: string }) => item.code)).toEqual([
      'RADIUS_RANGE',
      'RADIUS_RANGE',
      'RADIUS_DRIFT',
    ])
    expect(run('check').status).toBe(0)
    for (const value of ['-1px', '999px', '1em', '12.5px']) {
      spec.light.radius = value
      writeFileSync(source, JSON.stringify(spec))
      expect(run('review').status).toBe(1)
    }
    spec.light.radius = '2px'
    spec.dark.radius = '20px'
    expect(review(2).issues).toHaveLength(1)
  })
})

it.each(['neutral', 'style', 'layered', 'extensions'])(
  'keeps the built-in %s name separate from authored stylesheets',
  (name) => {
    const result = spawnSync(process.execPath, [cli, 'init', name, '--app'], { cwd, encoding: 'utf8' })
    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('unique lowercase theme id')
    expect(existsSync(join(cwd, 'aurelia-themes', name))).toBe(false)
  },
)
