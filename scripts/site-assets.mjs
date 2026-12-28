import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
await mkdir('site/public/ai', { recursive: true })
await cp('packages/ui/ai', 'site/public/ai', { recursive: true })
await cp('skills/loie-ui/SKILL.md', 'site/public/ai/SKILL.md')
await cp('site/examples', 'site/public/templates', { recursive: true })
// A small source-only download alongside the separate, installable starter.
for (const file of ['Workbench.tsx', 'workbench.css']) {
  await cp('examples/personal-workbench/' + file, 'site/public/templates/personal/' + file)
}

// Package guides live together on the site. Keep their individual notices
// resolvable without changing the relative links inside installed packages.
await cp('LICENSE', 'site/public/ai/LICENSE')
for (const id of ['characters', 'markdown', 'charts']) {
  const guide = await readFile('packages/' + id + '/README.md', 'utf8')
  const notice = id + '-notice.md'
  await writeFile('site/public/ai/' + id + '.md', guide.replaceAll('](NOTICE.md)', '](' + notice + ')'))
  await cp('packages/' + id + '/NOTICE.md', 'site/public/ai/' + notice)
}

for (const file of [
  'copilot.tsx',
  'copilot-session.ts',
  'read-chat-stream.ts',
  'copilot.css',
  'remote-table.tsx',
  'remote-table.css',
  'stream-demo.tsx',
]) {
  const code = await readFile('site/' + file, 'utf8')
  await writeFile(
    'site/public/templates/' + file,
    code.replaceAll('../packages/markdown/src/style.css', '@loie-ui/markdown/style.css'),
  )
}
// The root index is one directory above the packaged AI documentation.
const index = await readFile('packages/ui/ai/llms.txt', 'utf8')
await writeFile('site/public/llms.txt', index.replaceAll('](./', '](./ai/'))

await cp('skills/aurelia-theme', 'site/public/ai/aurelia-theme', { recursive: true })
await cp('skills/aurelia-character', 'site/public/ai/aurelia-character', { recursive: true })
