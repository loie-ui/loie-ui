/**
 * Run with npx tsx tests/special/check-render.ts from a checkout.
 * This is a structural smoke test of the 37 local examples in isolation.
 * An optional first argument is an installed chrome-headless-shell executable.
 */
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { mkdir, mkdtemp, rm, writeFile, copyFile } from 'node:fs/promises'
import { resolve, basename, join } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
import { themeNames } from '../../packages/themes/src/index'
import { examples } from '../../packages/ui/src/special/examples'
import { dataExamples } from '../../packages/ui/src/data-demos'

const cases = { ...examples, ...dataExamples }
const entry = `
  import {createRoot} from "react-dom/client";
  import {ThemeProvider} from "./packages/ui/src/provider";
  import {${Object.keys(examples).join(',')}} from "./packages/ui/src/special";
  import {${Object.keys(dataExamples).join(',')}} from "./packages/ui/src/data";
  const root=createRoot(document.querySelector("#root"));
  window.paint=(theme,mode,locale)=>{
    root.render(<ThemeProvider theme={theme} mode={mode} locale={locale}><main>
      ${Object.entries(cases)
        .map(([name, item]) => '<article data-case="' + name + '">' + item.code + '</article>')
        .join('\n')}
    </main></ThemeProvider>);
  }
`
const exe = process.argv[2]
if (exe && !/^chrome-headless-shell(\.exe)?$/.test(basename(exe)))
  throw Error('Only an isolated chrome-headless-shell binary can be specified.')
const work = await mkdtemp(join(tmpdir(), 'au-components-'))
const profile = join(work, 'profile')
const owned = () =>
  process.platform === 'win32'
    ? []
    : execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' })
        .split('\n')
        .filter((line) => line.includes('--user-data-dir=' + profile))
        .map((line) => line.trim().split(/\s+/)[0])
try {
  const css = ['../../themes/src/style.css', 'base.css', 'special/style.css', 'data.css'].map((name) =>
    pathToFileURL(resolve('packages/ui/src', name)).toString(),
  )
  await writeFile(
    join(work, 'index.html'),
    `<!doctype html><html><head><meta charset="utf-8">
    ${css.map((url) => '<link rel="stylesheet" href="' + url + '">').join('')}
    <style>*{box-sizing:border-box}body{margin:0;font:15px system-ui}
    main{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));padding:12px;background:var(--au-bg)}
    article[data-case]{min-width:0;padding:12px;border:1px solid var(--au-line);background:var(--au-surface);color:var(--au-text)}
    </style></head><body><div id="root"></div><script src="./app.js"></script></body></html>`,
  )
  await mkdir(join(work, 'art'))
  await copyFile('site/public/art/lyre.png', join(work, 'art/lyre.png'))
  await build({
    stdin: { contents: entry, loader: 'tsx', resolveDir: process.cwd() },
    outfile: join(work, 'app.js'),
    bundle: true,
    jsx: 'automatic',
    define: { 'process.env.NODE_ENV': '"production"' },
  })
  const context = await chromium.launchPersistentContext(profile, {
    reducedMotion: 'reduce',
    headless: true,
    executablePath: exe,
    offline: true,
  })
  try {
    console.log({ started: new Date().toISOString(), work, pids: owned(), transport: 'pipe' })
    const errors: string[] = []
    const page = context.pages()[0]
    page.setDefaultTimeout(4000)
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('requestfailed', (req) => errors.push(req.url()))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await page.goto(pathToFileURL(join(work, 'index.html')).href)
    let runs = 0
    for (const theme of themeNames)
      for (const mode of ['light', 'dark'])
        for (const locale of ['en-US', 'zh-CN'])
          for (const width of [320, 1300]) {
            await page.setViewportSize({ width, height: 840 })
            await page.evaluate(
              ([theme, mode, locale]) =>
                (
                  window as Window & { paint: (theme: string, mode: string, locale: string) => void }
                ).paint(theme, mode, locale),
              [theme, mode, locale],
            )
            await page.waitForSelector(
              '[data-theme="' + theme + '"][data-mode="' + mode + '"][lang="' + locale + '"]',
            )
            const info = await page.locator('article[data-case]').evaluateAll((nodes) => ({
              count: nodes.length,
              overflow: nodes
                .filter((n) => n.clientWidth + 1 < n.scrollWidth || !n.clientHeight)
                .map((n) => n.getAttribute('data-case')),
            }))
            if (info.count !== 37 || info.overflow.length)
              errors.push(JSON.stringify({ theme, mode, locale, width, info }))
            if (
              process.env.AU_REVIEW_SCREENSHOTS &&
              ((theme === 'clover' && mode === 'light') || (theme === 'sakura' && mode === 'dark')) &&
              locale === 'en-US' &&
              width === 1300
            )
              await page.screenshot({
                path: join(process.env.AU_REVIEW_SCREENSHOTS, theme + '.png'),
                fullPage: true,
              })
            runs++
          }
    await page.locator('[data-case=Image] button').first().click()
    await page.waitForSelector('[data-case=Image] dialog[open]')
    await page.keyboard.press('Escape')
    await page.waitForSelector('[data-case=Image] dialog[open]', { state: 'detached' })
    console.log({ runs, components: Object.keys(cases).length, errors: [...new Set(errors)] })
    if (errors.length) process.exitCode = 1
  } finally {
    await context.close()
  }
} finally {
  await new Promise((resolve) => setTimeout(resolve, 500))
  const after = owned()
  await new Promise((resolve) => setTimeout(resolve, 900))
  const later = owned()
  if (after.length || later.length) {
    console.error('Browser session still running. Profile retained in ' + profile)
    process.exitCode = 1
  } else await rm(work, { recursive: true, force: true })
}
