// Run with npx tsx tests/icons/check.tsx. Independent, offline Chromium only.
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { execFileSync } from 'node:child_process'
import { resolve, basename, join } from 'node:path'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
import { iconNames } from '../../packages/ui/src/icon'
const executablePath = process.env.AU_HEADLESS_SHELL
if (executablePath)
  assert.match(basename(executablePath), /^(chrome-headless-shell|headless_shell)(\.exe)?$/)
const out = resolve('artifacts/icons')
const js = await build({
  stdin: {
    loader: 'tsx',
    resolveDir: process.cwd(),
    contents: `
 import {createRoot} from 'react-dom/client'
 import {iconNames, Icon} from './packages/ui/src/icon'
 createRoot(document.body).render(<>{iconNames.map(name=><div key={name}><Icon name={name} size={28}/><Icon name={name} size={16}/><span>{name}</span></div>)}</>)
 `,
  },
  bundle: true,
  write: false,
  jsx: 'automatic',
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
})
const profile = await mkdtemp(join(tmpdir(), 'aurelia-icon-'))
let browser
try {
  console.log(new Date().toISOString(), profile, process.pid, 'pipe only')
  browser = await chromium.launchPersistentContext(profile, {
    headless: true,
    offline: true,
    executablePath,
    viewport: { width: 1300, height: 1150 },
  })
  const page = browser.pages()[0]
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.setContent(
    '<!DOCTYPE html><style>body{display:grid;grid-template-columns:repeat(10,1fr);color:#372415;background:#efddbf;grid-gap:1px;font:12px system-ui}div{display:flex;justify-content:center;align-items:center;gap:9px;flex-wrap:wrap;padding:8px 0;background:#fffaf1}span{flex:0 0 100%;text-align:center}</style>',
  )
  await page.addScriptTag({ content: js.outputFiles[0].text })
  await page.waitForFunction((n) => document.querySelectorAll('span').length === n, iconNames.length)
  const report = await page.evaluate(() => {
    const errors: string[] = []
    const masks = new Map<string, string>()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 96
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    ctx.scale(4, 4)
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    for (const path of document.querySelectorAll('div > svg:first-child path')) {
      const svg = path.parentElement!
      const key = svg.parentElement!.querySelector('span')!.textContent!
      const width = Number(svg.getAttribute('stroke-width')),
        r = width / 2
      const box = (path as SVGPathElement).getBBox()
      if (
        Math.min(box.x - r, box.y - r, 24 - box.x - box.width - r, 24 - box.y - box.height - r) < -0.001
      )
        errors.push('edge ' + key + ' ' + JSON.stringify(box))
      ctx.clearRect(0, 0, 24, 24)
      ctx.lineWidth = width
      ctx.stroke(new Path2D(path.getAttribute('d')!))
      const pixels = ctx.getImageData(0, 0, 96, 96).data
      const mask = []
      for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 127) mask.push(i)
      if (mask.length < 100) errors.push('empty ' + key)
      const id = mask.join(',')
      if (masks.has(id)) errors.push('duplicate ' + key + ' ' + masks.get(id))
      masks.set(id, key)
    }
    return { count: masks.size, errors }
  })
  await mkdir(out, { recursive: true })
  await page.screenshot({ path: join(out, 'icons.png'), fullPage: true })
  console.log(report)
  assert.deepEqual([...errors, ...report.errors], [])
  assert.equal(report.count, iconNames.length)
} finally {
  await browser?.close()
  if (process.platform !== 'win32')
    for (let i = 0; i < 2; i++) {
      await new Promise((r) => setTimeout(r, 600))
      assert(
        !execFileSync('ps', ['-axo', 'command='], { encoding: 'utf8' }).includes(
          '--user-data-dir=' + profile,
        ),
      )
    }
  await rm(profile, { recursive: true, force: true })
}
