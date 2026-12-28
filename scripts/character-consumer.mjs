/**
 * After npm run build:lib and npm run pack:local. Compare the same payload
 * from two clean applications. No registry traffic, workspace aliases or
 * installation of archives picked by the user.
 */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFile, cp, lstat, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const json = async (file) => JSON.parse(await readFile(file, 'utf8'))
const lock = (await json(join(root, 'package-lock.json'))).packages
const npmPath = process.env.npm_execpath
function npm(cwd, args) {
  const options = [
    ...args,
    '--offline',
    '--ignore-scripts',
    '--workspaces=false',
    '--no-fund',
    '--no-audit',
  ]
  return execFileSync(npmPath ? process.execPath : 'npm', npmPath ? [npmPath, ...options] : options, {
    cwd,
    timeout: 90000,
    encoding: 'utf8',
    maxBuffer: 2 ** 22,
    shell: !npmPath && process.platform === 'win32',
  })
}
function node(cwd, args) {
  return execFileSync(process.execPath, args, { cwd, timeout: 90000, encoding: 'utf8' })
}

async function verifiedPackages(work) {
  const packages = new Map()
  for (const [folder, name] of [
    ['characters', 'characters'],
    ['themes', 'themes'],
    ['ui', 'react'],
  ]) {
    const source = join(root, 'packages', folder)
    const meta = await json(join(source, 'package.json'))
    assert.equal(meta.name, '@loie-ui/' + name)
    const filename = 'loie-ui-' + name + '-' + meta.version + '.tgz'
    const sourceFile = join(root, 'artifacts', filename)
    const stat = await lstat(sourceFile)
    assert(stat.isFile() && stat.size <= 16 * 1024 * 1024, 'Expected a local archive for ' + name)
    // Check the unsigned file against a freshly packed trusted workspace,
    // before it can become an install input. A stale or foreign archive stops here.
    const [current] = JSON.parse(npm(source, ['pack', '--dry-run', '--json']))
    const bytes = await readFile(sourceFile)
    assert.equal(current.filename, filename)
    assert.equal(
      'sha512-' + createHash('sha512').update(bytes).digest('base64'),
      current.integrity,
      'Rebuild and repack ' + name + ' with this npm version before consuming',
    )
    await writeFile(join(work, filename), bytes, { flag: 'wx' })
    packages.set(meta.name, filename)
  }
  return packages
}

function exampleClip(red) {
  const palette = new Uint8Array(1024)
  palette.set([red, 130, 150, 255], 4)
  const indices = new Uint8Array(32 * 32 * 2)
  // A tiny square moves horizontally. No files or model output are needed.
  for (const frame of [0, 1]) {
    for (let y = 12; y < 20; y++) {
      const x = frame * 8 + 8
      indices.fill(1, frame * 1024 + 32 * y + x, frame * 1024 + 32 * y + x + 8)
    }
  }
  return { width: 32, height: 32, frames: 2, fps: 6, palette, indices }
}

async function makeCarrier(work, container) {
  const author = join(work, 'author-' + container)
  await mkdir(join(author, 'scripts'), { recursive: true })
  await writeFile(join(author, 'package.json'), '{"private":true,"type":"module"}')
  await copyFile(join(root, 'scripts/character-data.mjs'), join(author, 'scripts/character-data.mjs'))
  await cp(join(root, 'packages/characters/dist'), join(author, 'packages/characters/dist'), {
    recursive: true,
  })
  const { encodeCharacterPack } = await import('../packages/characters/dist/index.js')
  const { light, dark } = await json(join(root, 'skills/aurelia-theme/scripts/sample.json'))
  delete light.radius
  delete dark.radius
  const pixel = (v) => ({ width: 1, height: 1, pixels: Uint8Array.of(v, 130, 150, 255) })
  const content = {
    manifest: {
      format: 'aurelia.character',
      schema: { major: 1, minor: 0 },
      publisher: 'examples',
      id: 'paper-boat',
      version: '1.0.0',
      name: ['纸船', 'Paper Boat'],
      author: 'Aurelia',
      license: 'private-preview',
      required: ['palette.v1'],
      optional: ['portrait.v1', 'trim.future.v2'],
      appearance: { light, dark, motif: 'wave', radiusPx: 12 },
    },
    assets: { chibi: pixel(31), classic: pixel(42) },
  }
  if (container >= 2) {
    content.manifest.schema.minor = container - 1
    content.manifest.version = '1.' + (container - 1) + '.0'
    content.manifest.optional.push('motion.v1')
    content.motion = {
      chibi: { idle: exampleClip(11), hello: exampleClip(22) },
      classic: { idle: exampleClip(33), peek: exampleClip(44) },
    }
    if (container >= 3) {
      content.manifest.optional.push('carry.v1')
      content.motion.chibi.lift = exampleClip(55)
      content.motion.classic.tug = exampleClip(66)
    }
    if (container >= 4) {
      content.manifest.optional.push('repertoire.v1')
      content.motion.chibi.heart = exampleClip(77)
      content.motion.classic.dance = exampleClip(88)
    }
    if (container === 5) {
      content.manifest.optional.push('ambient.v1')
      content.motion.chibi.ribbon = exampleClip(91)
      content.motion.chibi.password = exampleClip(92)
      content.motion.classic.bubbles = exampleClip(93)
      content.motion.classic.download = exampleClip(94)
      content.motion.chibi.hearing = exampleClip(95)
      content.motion.chibi.routine01 = exampleClip(96)
      content.motion.classic.sidestep = exampleClip(97)
      content.motion.classic.routine10 = exampleClip(98)
    }
  }
  const bytes = encodeCharacterPack(content)
  assert.equal(bytes[7], container)
  const digest = createHash('sha256').update(bytes).digest('hex')
  await writeFile(join(author, 'paper.aur'), bytes)
  const result = JSON.parse(node(author, ['scripts/character-data.mjs', 'paper.aur', 'artifacts/data']))
  const name = '@loie-ui/local-examples--paper-boat'
  const version = content.manifest.version
  const filename = 'loie-ui-local-examples--paper-boat-' + version + '.tgz'
  assert.equal(result.sha256, digest)
  assert.equal(result.version, version)
  assert.equal(result.name, name)
  assert.equal(result.filename, filename)
  assert.deepEqual(result.files, ['NOTICE.md', 'README.md', 'character.aur', 'package.json'])
  assert.deepEqual(result.warnings, ['trim.future.v2'])
  await copyFile(join(author, 'artifacts/data', filename), join(work, filename))
  return { name, filename, digest, bytes, version, container }
}

const app = `
import oldTheme from './consumer-0.3.js'
import {decodeCharacterPack, REPERTOIRE_ACTIONS, IDLE_ACTIONS, REACTION_ACTIONS, SHOW_ACTIONS, type CharacterContent, type IndexedClip, type MotionName} from '@loie-ui/characters'
import {createCharacterCollection, type CharacterSummary} from '@loie-ui/characters/collection'
import {previewDirectoryRelease, type DirectoryRelease} from '@loie-ui/characters/directory'
import {toCharacterSkin,toCharacterTheme} from '@loie-ui/characters/theme'
import {ThemeProvider,Button,DeskCompanion,Sender,defaultCompanionVariant,type ThemePack,type DeskCompanionProps,type CompanionIndexedClip,type CompanionVariant} from '@loie-ui/react'

export const collection=createCharacterCollection({storage:'memory'})
export function prepareRestore({key, fingerprint, previousFingerprint, canRollback}: CharacterSummary) {
 if(!canRollback || !previousFingerprint) throw new Error('No verified backup')
 return () => collection.rollback(key, fingerprint, previousFingerprint)
}
export const reviewRelease=(release:DirectoryRelease)=>previewDirectoryRelease(collection,release)
export function Legacy(){
 return <ThemeProvider pack={oldTheme}><Sender defaultValue="frozen draft" /></ThemeProvider>
}
export function Preview({bytes,locale,motion=false,variant}:{bytes:Uint8Array,locale:'zh-CN'|'en-US',motion?:boolean,variant?:CompanionVariant}){
 const validated:CharacterContent=decodeCharacterPack(bytes)
 const pack:ThemePack=toCharacterTheme(validated)
 const skin:DeskCompanionProps['skin']=toCharacterSkin(validated,locale)
 const style=variant??defaultCompanionVariant(skin)
 const move=style==='classic'?'dance':'heart'
 const actions:MotionName[]=['peek','lift','tug',...REPERTOIRE_ACTIONS,...IDLE_ACTIONS,...REACTION_ACTIONS,...SHOW_ACTIONS]
 for(const variant of ['chibi','classic'] as const) for(const action of actions) {
   const source:IndexedClip|undefined=validated.motion?.[variant]?.[action]
   const clip:CompanionIndexedClip|undefined=source
   if(clip && skin?.motion?.[variant]?.[action]?.frames!==clip.frames) throw Error('Missing clip')
 }
 return <ThemeProvider pack={pack} mode="dark" locale={locale}>
   <Button variant="primary">Keep</Button>
   {skin && <DeskCompanion mode="inline" skin={skin} variant={variant} motion={motion}
     action={skin.motion?.[style]?.[move] ? {name:move,requestId:1} : undefined}
     playbackPaused={false} onActionEnd={result=>void result.status}/>}
 </ThemeProvider>
}
`
const probe = `
import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {createElement,version} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {decodeCharacterPack,encodeCharacterPack,fingerprintCharacterPack,AMBIENT_HEADER_BYTES,SHOW_ACTIONS,ROUTINE_ACTIONS} from '@loie-ui/characters'
import {toCharacterTheme,toCharacterSkin} from '@loie-ui/characters/theme'
import {Preview,Legacy,collection,reviewRelease,prepareRestore} from './build/app.js'
const legacy=renderToStaticMarkup(createElement(Legacy))
assert.ok(legacy.includes('data-theme="glowpost"') && legacy.includes('frozen draft'))
const [channel,digest,revision,container]=process.argv.slice(2)
const animated=Number(container)>=2
const name='@loie-ui/local-examples--paper-boat'
let path=new URL('./paper.aur',import.meta.url)
if(channel==='npm'){
  // Resolve data only. Never import() an entry module from an artwork package.
  path=new URL(import.meta.resolve(name+'/character.aur'))
  const folder=new URL('./',path)
  assert.deepEqual((await readdir(folder)).sort(),['NOTICE.md','README.md','character.aur','package.json'])
  const pkg=JSON.parse(await readFile(new URL('package.json',folder),'utf8'))
  assert.deepEqual(pkg,{
    name,version:revision,private:true,license:'UNLICENSED',
    files:['character.aur','NOTICE.md','README.md'],
    exports:{'./character.aur':'./character.aur'},aurelia:{sha256:digest}
  })
  assert.throws(()=>import.meta.resolve(name),{code:'ERR_PACKAGE_PATH_NOT_EXPORTED'})
}
const bytes=new Uint8Array(await readFile(path))
assert.equal(await fingerprintCharacterPack(bytes),digest)
assert.equal(bytes[7],Number(container))
const data=decodeCharacterPack(bytes)
assert.equal(data.manifest.version,revision)
assert.deepEqual(data.warnings,['trim.future.v2'])
assert.deepEqual(encodeCharacterPack(data),bytes)
assert.equal(data.assets.chibi.pixels[0],31)
assert.equal(data.assets.classic.pixels[0],42)
const skin=toCharacterSkin(data)
assert.equal(skin.kind,'pixels')
if(animated){
  assert.equal(data.manifest.schema.minor,Number(container)-1)
  assert.equal(data.manifest.optional.includes('carry.v1'),Number(container)>=3)
  assert.equal(data.manifest.optional.includes('repertoire.v1'),Number(container)>=4)
  assert.equal(skin.motion.chibi.heart?.palette[4],Number(container)>=4?77:undefined)
  assert.equal(skin.motion.classic.dance?.palette[4],Number(container)>=4?88:undefined)
  assert.equal(data.manifest.optional.includes('ambient.v1'),container==='5')
  assert.equal(skin.motion.chibi.ribbon?.palette[4],container==='5'?91:undefined)
  assert.equal(skin.motion.chibi.password?.palette[4],container==='5'?92:undefined)
  assert.equal(skin.motion.classic.bubbles?.palette[4],container==='5'?93:undefined)
  assert.equal(skin.motion.classic.download?.palette[4],container==='5'?94:undefined)
  assert.equal(AMBIENT_HEADER_BYTES,896)
  assert.deepEqual(SHOW_ACTIONS,['hearing','sidestep',...ROUTINE_ACTIONS])
  assert.equal(skin.motion.chibi.hearing?.palette[4],container==='5'?95:undefined)
  assert.equal(skin.motion.chibi.routine01?.palette[4],container==='5'?96:undefined)
  assert.equal(skin.motion.classic.sidestep?.palette[4],container==='5'?97:undefined)
  assert.equal(skin.motion.classic.routine10?.palette[4],container==='5'?98:undefined)
  assert.equal(skin.motion.classic.routine01,undefined)
  assert.equal(skin.motion.chibi.routine10,undefined)
  if(Number(container)>=3){
    assert.equal(skin.motion.chibi.lift.palette[4],55)
    assert.equal(skin.motion.classic.tug.palette[4],66)
  }else{
    assert.equal(skin.motion.chibi.lift,undefined)
    assert.equal(skin.motion.classic.tug,undefined)
  }
  assert.equal(skin.motion.chibi.tug,undefined)
  assert.equal(skin.motion.classic.lift,undefined)
  assert.equal(skin.motion.chibi.hello.palette[4],22)
  assert.equal(skin.motion.classic.peek.palette[4],44)
  const idle=skin.motion.classic.idle
  assert.equal(idle.indices.length,2048)
  assert.equal(idle.indices[12*32+8],1)
  assert.equal(idle.indices[1024+12*32+8],0)
  assert.equal(idle.indices[1024+12*32+16],1)
  assert.deepEqual(skin.motion,data.motion)
}else{
  assert.equal(data.manifest.schema.minor,0)
  assert.equal(Object.hasOwn(data,'motion'),false)
  assert.equal(skin.motion,undefined)
}
const html={}
for(const locale of ['zh-CN','en-US']){
 const output=renderToStaticMarkup(createElement(Preview,{bytes,locale,motion:animated}))
 assert(output.includes('lang="'+locale+'"'))
 assert(output.includes('data-theme="'+toCharacterTheme(data).id+'"'))
 assert(output.includes('au-companion-pixels'))
 assert(output.includes('data-variant="classic"'))
 assert(renderToStaticMarkup(createElement(Preview,{bytes,locale,motion:animated,variant:'chibi'})).includes('data-variant="chibi"'))
 assert(!output.includes('au-companion-atlas') && !output.includes('src='))
 assert(output.includes(locale==='zh-CN'?'纸船':'Paper Boat'))
 assert(output.includes('Keep'))
 html[locale]=output
}
try{
 const checked=await collection.inspect(bytes)
 await assert.rejects(reviewRelease({key:checked.key,version:checked.content.manifest.version,bytes:bytes.length,fingerprint:checked.fingerprint}),{code:'DIRECTORY_CONTEXT'})
 assert.equal(checked.fingerprint,digest)
 assert.equal((await collection.list()).length,0)
 await collection.install(bytes,{apply:true,expectedCurrent:null,expectedFingerprint:digest})
 const bad=bytes.slice()
 bad[bad.length-1]^=1
 await assert.rejects(collection.install(bad),{code:'CHECKSUM'})
 const active=await collection.resolve()
 assert.equal(active.theme.fingerprint,digest)
 assert.equal(active.companion.fingerprint,digest)
 assert.deepEqual(active.companion.bytes,bytes)
 assert.deepEqual(active.companion.content.motion,data.motion)
 // A newer release can take the place of the backup while the user is
 // confirming a restore. Pin both digests from the original catalog row.
 const upgrade=(version)=>collection.install(encodeCharacterPack({...data,manifest:{...data.manifest,version}}))
 const second=await upgrade('2.0.0')
 const restoreFirst=prepareRestore(second)
 const third=await upgrade('3.0.0')
 await prepareRestore(third)()
 await assert.rejects(restoreFirst(),{code:'STALE'})
 const [current]=await collection.list()
 assert.equal(current.fingerprint,second.fingerprint)
 assert.equal(current.previousFingerprint,third.fingerprint)
 assert.equal((await prepareRestore(current)()).fingerprint,third.fingerprint)
 const plain=decodeCharacterPack(encodeCharacterPack({manifest:{...data.manifest,optional:[]},assets:{}}))
 assert.equal(toCharacterSkin(plain),undefined)
 assert.equal(toCharacterTheme(plain).dark.radius,'12px')
}finally{collection.close()}
console.log(JSON.stringify({version,digest,data,html}))
`

async function consume(work, packages, carrier, channel) {
  const appDir = join(work, channel + '-' + carrier.container)
  await mkdir(appDir)
  const dependencies = {}
  for (const name of ['typescript', 'react', 'react-dom', '@types/react', '@types/react-dom'])
    dependencies[name] = lock['node_modules/' + name].version
  if (process.env.AURELIA_REACT_MAJOR === '18') {
    dependencies.react = dependencies['react-dom'] = '18.2.0'
    dependencies['@types/react'] = dependencies['@types/react-dom'] = '18'
  }
  for (const [name, filename] of packages) dependencies[name] = 'file:../' + filename
  if (channel === 'npm') dependencies[carrier.name] = 'file:../' + carrier.filename
  else await writeFile(join(appDir, 'paper.aur'), carrier.bytes)
  await writeFile(
    join(appDir, 'package.json'),
    JSON.stringify({ name: 'au-consume-' + channel, private: true, type: 'module', dependencies }),
  )
  npm(appDir, ['install', '--no-package-lock'])
  await writeFile(join(appDir, 'app.tsx'), app)
  await copyFile(join(root, 'tests/portable/fixtures/consumer-0.3.ts'), join(appDir, 'consumer-0.3.ts'))
  await writeFile(join(appDir, 'probe.mjs'), probe)
  const args = [
    'node_modules/typescript/bin/tsc',
    'app.tsx',
    '--target',
    'ES2022',
    '--strict',
    '--jsx',
    'react-jsx',
  ]
  try {
    node(appDir, [...args, '--module', 'ESNext', '--moduleResolution', 'Bundler', '--noEmit'])
    node(appDir, [...args, '--module', 'NodeNext', '--moduleResolution', 'NodeNext', '--outDir', 'build'])
  } catch (error) {
    console.error(error.stdout)
    throw error
  }
  const result = JSON.parse(
    node(appDir, ['probe.mjs', channel, carrier.digest, carrier.version, String(carrier.container)]),
  )
  console.log(
    'PASS',
    'v' + carrier.container,
    channel,
    '· Node',
    process.version,
    'React',
    result.version,
    '· Bundler, NodeNext, bilingual SSR, failed update kept prior bytes, stale restore refused',
  )
  return result
}

const work = await mkdtemp(join(tmpdir(), 'aurelia-data-consumer-'))
try {
  const packages = await verifiedPackages(work)
  for (const container of [1, 2, 3, 4, 5]) {
    const carrier = await makeCarrier(work, container)
    const file = await consume(work, packages, carrier, 'file')
    const installed = await consume(work, packages, carrier, 'npm')
    assert.deepEqual(installed, file)
    console.log('PASS v' + container, 'single file and inert npm payload agree · SHA-256', carrier.digest)
  }
} finally {
  await rm(work, { recursive: true, force: true })
}
