import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { pathToFileURL } from 'node:url'

// Keep CSS URLs intact so an eager fetch of any unused drawing is observable.
export const artAssets = {
  loader: { '.webp': 'file' },
  assetNames: 'loie/[name]',
}

export async function openFixture(page, profile, bundle, body, errors, extras = []) {
  const dir = join(profile, 'fixture')
  await mkdir(join(dir, 'loie'), { recursive: true })
  const seen = new Set()
  const files = new Set()
  // file: photographs can render but make a drawn canvas unreadable. Serve
  // the synthetic sheet and page from one intercepted, offline test origin.
  const origin = 'https://loie-fixture.invalid/'
  const localURL = (file) =>
    extras.length ? new URL(file, origin).href : pathToFileURL(join(dir, file)).href
  for (const file of [...bundle.outputFiles, ...extras]) {
    if (!file.path.endsWith('.webp')) continue
    const path = join(dir, 'loie', basename(file.path))
    await writeFile(path, file.contents)
    files.add(localURL('loie/' + basename(file.path)))
  }
  const css = bundle.outputFiles.find((file) => file.path.endsWith('.css')).text
  const html = join(dir, 'view.html')
  await writeFile(html, '<!doctype html><meta charset="utf-8"><style>' + css + '</style>' + body)
  const local = localURL('view.html')
  if (extras.length)
    await page.route(origin + '**', (route) => {
      const url = route.request().url()
      if (url === local) return route.fulfill({ path: html, contentType: 'text/html; charset=utf-8' })
      if (files.has(url))
        return route.fulfill({ path: join(dir, 'loie', basename(url)), contentType: 'image/webp' })
      return route.abort()
    })
  page.on('request', (request) => {
    const url = request.url()
    if (url === local || url.startsWith('data:')) return
    if (files.has(url)) seen.add(basename(url, '.webp'))
    else errors.push('Unexpected asset ' + url)
  })
  page.on('requestfailed', (request) => errors.push('Asset unavailable ' + request.url()))
  await page.goto(local)
  return seen
}

export async function checkPose(pet, pose) {
  const target = pet.locator('.au-ca[data-pose="' + pose + '"] .au-loie-portrait')
  await target.waitFor()
  const metrics = await target.evaluate((node) => {
    const styles = getComputedStyle(node)
    const box = node.getBoundingClientRect()
    return {
      color: styles.backgroundColor,
      image: styles.backgroundImage,
      size: Math.min(box.width, box.height),
      eye: getComputedStyle(node, '::before').content,
    }
  })
  assert.doesNotMatch(
    metrics.image,
    /(?:url|image-set)\s*\(/i,
    'The built-in shape must not request a portrait file',
  )
  assert.match(metrics.image, /^radial-gradient\(/, 'The built-in face is painted by CSS')
  assert.ok(
    metrics.color !== 'transparent' && metrics.color !== 'rgba(0, 0, 0, 0)',
    pose + ' needs a visible fill',
  )
  assert.ok(metrics.size > 12 && metrics.eye !== 'none', 'The companion must be drawn at ' + pose)
}
