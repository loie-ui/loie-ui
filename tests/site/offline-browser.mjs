// Browse the actual offline build. No network, shared profile, clipboard or server.
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
import { setTimeout as pause } from 'node:timers/promises'
import { chromium } from 'playwright'

const target = pathToFileURL(resolve('artifacts/preview/index.html')).href
const executablePath = process.env.AU_HEADLESS_SHELL
if (executablePath)
  assert.match(basename(executablePath), /^(chrome-headless-shell|headless_shell)(\.exe)?$/)
// Callers saving an audit can supply a result object. Keep it useful even
// when an assertion fails before the test finishes.
export async function withOfflineSite(test, trace = {}) {
  trace.cleanup = []
  const profile = await mkdtemp(join(tmpdir(), 'loie-offline-'))
  const owned = () =>
    process.platform === 'win32'
      ? []
      : execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' })
          .split('\n')
          .filter((line) => line.includes('--user-data-dir=' + profile))
          .map((line) => parseInt(line.trim()))
  let context
  try {
    context = await chromium.launchPersistentContext(profile, {
      executablePath,
      headless: true,
      offline: true,
      serviceWorkers: 'block',
      viewport: { width: 1440, height: 900 },
    })
    const page = context.pages()[0]
    trace.browser = {
      started: new Date().toISOString(),
      profile,
      pids: owned(),
      version: context.browser().version(),
      transport: 'pipe',
    }
    console.log('Isolated offline browser', trace.browser)
    const errors = (trace.errors ??= [])
    page.on('pageerror', (e) => errors.push(e.message))
    context.on('request', (r) => {
      if (!/^(file:|blob:|data:)/.test(r.url())) errors.push(r.url())
    })
    page.setDefaultTimeout(4500)
    await test(page, target)
    assert.deepEqual(errors, [])
  } finally {
    try {
      await context?.close()
    } finally {
      for (const wait of [250, 520]) {
        await pause(wait)
        trace.cleanup.push(owned())
      }
      if (!trace.cleanup.at(-1).length) await rm(profile, { recursive: true, force: true })
      console.log('Remaining browser PIDs', trace.cleanup)
      assert.deepEqual(trace.cleanup, [[], []])
    }
  }
}
