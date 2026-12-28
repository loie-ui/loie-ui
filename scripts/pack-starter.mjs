// Both starter projects use local packages. Users supply their own packs.
import assert from 'node:assert/strict'
import { writePreview } from './starter-preview.mjs'
import { execFileSync } from 'node:child_process'
import {
  chmod,
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rename,
  rm,
  utimes,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const source = join(root, 'examples', 'personal-workbench')
const output = join(root, 'artifacts')
const baseFiles = [
  'index.html',
  'main.tsx',
  'package.json',
  'README.md',
  'README.en.md',
  'standalone.css',
  'tsconfig.json',
  'vite.config.ts',
  'Workbench.tsx',
  'workbench.css',
]
const read = async (path) => JSON.parse(await readFile(path, 'utf8'))
const run = (cwd, filename, args) =>
  execFileSync(filename, args, {
    cwd,
    stdio: 'inherit',
    timeout: 120000,
    env: { ...process.env, COPYFILE_DISABLE: '1' },
  })
const windows = process.platform === 'win32'
const verify = process.argv.includes('--verify')
const scratch = await mkdtemp(join(tmpdir(), 'loie-starter-'))
async function bundle(enhanced) {
  const dir = enhanced ? 'workbench-with-packs' : 'personal-workbench'
  const files = [...baseFiles]
  const target = enhanced ? 'loie-ui-workbench-with-packs.zip' : 'loie-ui-starter.zip'
  const stage = join(scratch, dir)
  const zip = join(scratch, target)
  await mkdir(stage)
  const replace = new Map(
    enhanced
      ? [
          ['main.tsx', 'with-packs.tsx'],
          ['README.md', 'with-packs.zh.md'],
          ['README.en.md', 'with-packs.en.md'],
        ]
      : [],
  )
  if (enhanced) {
    files.push('with-packs.css', 'PackActions.tsx', 'PackActions.css', 'action-labels.ts')
  }
  for (const file of files) {
    await copyFile(join(source, replace.get(file) ?? file), join(stage, file))
  }
  const spec = await read(join(stage, 'package.json'))
  for (const pkg of ['ui', 'themes', ...(enhanced ? ['characters', 'wardrobe'] : [])]) {
    const { name, version } = await read(join(root, 'packages', pkg, 'package.json'))
    const filename = name.slice(1).replace('/', '-') + '-' + version + '.tgz'
    if (pkg === 'characters' || pkg === 'wardrobe') spec.dependencies[name] = 'file:./' + filename
    else assert.equal(spec.dependencies[name], 'file:./' + filename)
    await copyFile(join(scratch, filename), join(stage, filename))
    files.push(filename)
  }
  if (enhanced) {
    spec.name = 'loie-workbench-with-packs'
    await writeFile(join(stage, 'package.json'), JSON.stringify(spec, null, 2) + '\n')
  }
  await writePreview(source, stage, enhanced)
  files.push('preview.html')
  // zip -X still writes local modification times. Normalize only our staging
  // copies, never the user's source files. Use a local timestamp because the
  // ZIP date fields have no timezone.
  const stamp = new Date(2000, 0, 1, 12)
  for (const file of files) {
    const path = join(stage, file)
    if (!windows) await chmod(path, file.endsWith('.aur') ? 0o600 : 0o644)
    await utimes(path, stamp, stamp)
  }
  await utimes(stage, stamp, stamp)
  if (windows) run(scratch, 'tar', ['-a', '-cf', zip, dir])
  else run(scratch, 'zip', ['-qX', zip, ...files.map((name) => dir + '/' + name)])
  if (verify) {
    const check = join(scratch, 'unpacked-' + dir)
    await mkdir(check)
    if (windows) run(check, 'tar', ['-xf', zip])
    else run(check, 'unzip', ['-q', zip])
    const cwd = join(check, dir)
    assert.deepEqual(await readdir(check), [dir])
    assert.deepEqual((await readdir(cwd)).sort(), files.sort())
    for (const file of files)
      assert.deepEqual(await readFile(join(cwd, file)), await readFile(join(stage, file)))
    const npm = (args) => {
      if (process.env.npm_execpath) run(cwd, process.execPath, [process.env.npm_execpath, ...args])
      else run(cwd, 'npm', args)
    }
    npm([
      'install',
      '--workspaces=false',
      '--prefer-offline',
      '--no-audit',
      '--no-fund',
      '--ignore-scripts',
    ])
    npm(['run', 'build'])
    const built = await readFile(join(cwd, 'dist', 'index.html'), 'utf8')
    assert.match(built, /src="\.\/assets\//)
    assert.match(built, /href="\.\/assets\//)
    console.log('Verified the extracted ZIP in an independent project at', cwd)
  }
  return target
}

let out
try {
  // The pre-release version can stay the same across different builds.
  run(root, process.execPath, ['scripts/pack.mjs', '--out-dir', scratch])
  const targets = [await bundle(false), await bundle(true)]
  await mkdir(output, { recursive: true })
  out = await mkdtemp(join(output, '.starter-'))
  const previews = [
    ['personal-workbench/preview.html', 'starter-previews/tasks.html'],
    ['workbench-with-packs/preview.html', 'starter-previews/wardrobe.html'],
  ]
  await mkdir(join(out, 'starter-previews'))
  await mkdir(join(output, 'starter-previews'), { recursive: true })
  for (const [file, target] of [...targets.map((file) => [file, file]), ...previews]) {
    await copyFile(join(scratch, file), join(out, target))
    await rename(join(out, target), join(output, target))
    console.log('artifacts/' + target)
  }
} finally {
  if (out) await rm(out, { recursive: true, force: true })
  await rm(scratch, { recursive: true, force: true })
}
