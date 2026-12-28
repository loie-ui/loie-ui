import { readFile, writeFile } from 'node:fs/promises'
import { offlineShell } from './offline-shell.mjs'
const out = 'artifacts/preview'
const { entries } = JSON.parse(await readFile('site/wardrobe/releases.json', 'utf8'))
const html = await offlineShell(out, entries)
await writeFile(out + '/index.html', html)
console.log('Offline demo · ' + out + '/index.html')
// Stable standalone links for local file viewers that drop URL fragments.
const index = await readFile(out + '/index.html', 'utf8')
await writeFile(
  out + '/characters.html',
  index.replace('<body ', '<body data-route="themes" data-packs="open" '),
)
const { themes } = JSON.parse(await readFile('packages/ui/ai/manifest.json', 'utf8'))
for (const [name, route] of Object.entries({
  journal: 'home',
  charts: 'charts',
  templates: 'templates',
  analytics: 'templates/analytics',
  playground: 'templates/playground',
  kanban: 'templates/kanban',
  schedule: 'templates/schedule',
  assets: 'templates/assets',
  pets: 'pets',
  chat: 'templates/copilot',
  lab: 'themes',
  buttons: 'components/Button',
  markdown: 'ai',
  workbench: 'components/Table',
  personal: 'workbench',
  components: 'components',
  choices: 'components/ShowChoices',
})) {
  await writeFile(
    out + '/' + name + '.html',
    index.replace('<body ', '<body data-route="' + route + '" '),
  )
}
for (const theme of themes) {
  await writeFile(
    out + '/theme-' + theme + '.html',
    index.replace('<body ', '<body data-theme="' + theme + '" '),
  )
}
