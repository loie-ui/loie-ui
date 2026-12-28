import { readFileSync, readdirSync } from 'node:fs'
import ts from 'typescript'
import { expect, it } from 'vitest'
import { characterDocs, characterErrors } from '../../scripts/character-guide'
import { propHelp, type PropHelp } from '../../scripts/prop-docs'

interface PublishedProp extends PropHelp {
  name: string
  required: boolean
  default?: string
  type: string
}
interface Entry {
  name: string
  props: PublishedProp[]
}
const read = (file: string) => readFileSync('packages/ui/ai/' + file, 'utf8')
const manifest = JSON.parse(read('manifest.json'))
const context = JSON.parse(read('context.json'))
const entries: Entry[] = [manifest.provider, ...manifest.components]
function prop(component: string, name: string) {
  const found = entries.find((c) => c.name === component)?.props.find((p) => p.name === name)
  if (!found) throw new Error('Missing public prop ' + component + '.' + name)
  return found
}

it('ships matching descriptions and defaults in both languages for every displayed prop', () => {
  const missing = []
  for (const entry of entries) {
    const zh = read('zh-CN/' + entry.name + '.md')
    const en = read('en-US/' + entry.name + '.md')
    for (const field of entry.props) {
      const label = entry.name + '.' + field.name
      const chinese = field.descZh,
        english = field.descEn
      const row = '| `' + field.name + '` | '
      if (
        !chinese ||
        !english ||
        !/[\u4e00-\u9fff]/.test(chinese) ||
        !/[a-zA-Z]/.test(english) ||
        !field.defaultKind ||
        !zh.includes(row) ||
        !en.includes(row) ||
        !zh.includes(chinese) ||
        !en.includes(english) ||
        (field.required && field.defaultKind !== 'required') ||
        (field.defaultKind === 'literal' && !field.default) ||
        (['derived', 'inherited', 'uncontrolled'].includes(field.defaultKind) &&
          (!field.defaultZh ||
            !field.defaultEn ||
            !zh.includes(field.defaultZh) ||
            !en.includes(field.defaultEn)))
      )
        missing.push(label)
    }
  }
  expect(missing).toEqual([])
})

it('keeps controlled omission separate from literals, native events and UI state', () => {
  expect(prop('ThemeProvider', 'theme')).toMatchObject({ default: "'neutral'", defaultKind: 'inherited' })
  expect(prop('Card', 'ornament')).toMatchObject({
    defaultKind: 'derived',
    defaultZh: expect.stringContaining('neutral'),
  })
  expect(prop('Card', 'ornament').default).toBeUndefined()
  expect(prop('Table', 'sort').descZh).toContain('null')
  expect(prop('Table', 'height').defaultEn).toContain('480')
  expect(prop('ShowChoices', 'submitted').defaultKind).toBe('uncontrolled')
  expect(prop('ShowChoices', 'allowReselect').default).toBe('true')
  expect(prop('ToolApproval', 'result').descZh).toContain('null')
  expect(prop('ToolApproval', 'result').default).toBeUndefined()
  expect(prop('Radio', 'onChange').descEn).toContain('checked')
  expect(prop('Input', 'onChange').descEn).toContain('event.currentTarget.value')
  expect(prop('TextArea', 'rows')).toMatchObject({ default: '4', defaultKind: 'literal' })
  expect(prop('OtpInput', 'pattern').defaultEn).toContain('length')
  expect(prop('Checkbox', 'size').descZh).toContain('数字不能')
  expect(prop('PasswordInput', 'size').descEn).toContain('character width')
  expect(prop('Switch', 'onChange').type).toContain('boolean')
  expect(prop('Switch', 'onChange').descEn).not.toContain('event.currentTarget')
  expect(prop('Toast', 'duration').default).toBe('3000')
  expect(prop('Notification', 'duration').default).toBe('5500')
  expect(prop('Tabs', 'loading').default).toBe('false')
  for (const name of ['Select', 'TreeSelect']) {
    expect(prop(name, 'onChange').type).toContain('string[]')
    expect(prop(name, 'maxCount').descEn).toContain('multiple')
    expect(prop(name, 'maxTagCount').default).toBe('3')
    expect(prop(name, 'mode').default).toBe("'single'")
  }
  expect(propHelp('Tabs', 'loading', { initializer: 'true' }).default).toBe('true')
  expect(() => propHelp('FuturePicker', 'unmappedAction')).toThrow('FuturePicker.unmappedAction')
})

it('links the optional reader, guides and recovery table from the installed AI entry points', () => {
  const index = JSON.parse(read(characterDocs.errors))
  expect(manifest.characterPacks).toEqual(characterDocs)
  expect(index.errors).toEqual(characterErrors)
  expect(index.package).toBe('@loie-ui/characters')
  expect(context.guides).toEqual(manifest.guides)
  expect(context.references.characters).toEqual(Object.values(characterDocs.guides))
  expect(context.references.characterErrors).toBe(characterDocs.errors)
  for (const [locale, file] of Object.entries(characterDocs.guides)) {
    const guide = read(file)
    expect(read('llms.txt')).toContain('./' + file)
    expect(read(locale + '/ThemeProvider.md')).toContain('./characters.md')
    expect(guide).toContain('expectedFingerprint')
    expect(guide).toContain('expectedCurrent')
    expect(guide).toContain('themeFromManifest')
    expect(guide).toContain('toCharacterSkin')
    for (const item of characterErrors) {
      expect(guide).toContain('`' + item.code + '`')
      expect(guide).toContain(locale === 'zh-CN' ? item.recoveryZh : item.recoveryEn)
    }
  }
})

it('maps all emitted pack error codes exactly once without leaking website-only states', () => {
  const codes = new Set<string>()
  const dir = 'packages/characters/src/'
  for (const file of readdirSync(dir).filter((s) => s.endsWith('.ts'))) {
    const source = ts.createSourceFile(
      file,
      readFileSync(dir + file, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
    )
    function visit(node: ts.Node) {
      if (ts.isCallExpression(node) || ts.isNewExpression(node)) {
        const name = node.expression.getText(source)
        if (
          ['requirePack', 'CharacterPackError', 'CharacterCollectionError', 'fail', 'error'].includes(
            name,
          )
        ) {
          const code = node.arguments?.[name === 'requirePack' ? 1 : 0]
          if (code && ts.isStringLiteral(code)) codes.add(code.text)
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(source)
  }
  expect(characterErrors.map((e) => e.code).sort()).toEqual([...codes].sort())
})

it('separates the optional drawer from the core notification hook and links bilingual samples', () => {
  expect(context.hooks).toContain('useNotification')
  expect(manifest.hookTypes.useNotification).toEqual(
    expect.arrayContaining([
      'NotificationApi',
      'NotificationUpdate',
      'NotificationOptions',
      'UseNotificationOptions',
      'AlertProps',
    ]),
  )
  for (const name of manifest.hookTypes.useNotification)
    expect(manifest.types[name].declaration).toBeTruthy()
  expect(manifest.layeredStyles).toEqual(['@loie-ui/react/layered.css', '@loie-ui/themes/layered.css'])
  expect(manifest.optionalPackages['@loie-ui/wardrobe']).toEqual(['CharacterWardrobe', 'useWardrobeSkin'])
  expect(manifest.optionalEntrypoints['@loie-ui/wardrobe/directory']).toEqual(['createWardrobeDirectory'])
  expect(context.components).not.toContain('CharacterWardrobe')
  expect(context.optionalPackages).toContain('@loie-ui/wardrobe')
  for (const locale of ['zh-CN', 'en-US']) {
    const drawer = locale + '/wardrobe.md'
    const notice = locale + '/useNotification.md'
    expect(context.references.CharacterWardrobe).toContain(drawer)
    expect(context.references.createWardrobeDirectory).toContain(drawer)
    expect(context.references.useWardrobeSkin).toContain(drawer)
    expect(read(drawer)).toContain("from '@loie-ui/wardrobe/directory'")
    expect(read(drawer)).toContain('createWardrobeDirectory(snapshot)')
    expect(read(drawer)).toContain('useWardrobeSkin(look, artwork, visible)')
    expect(context.references.useNotification).toContain(notice)
    expect(read(drawer)).toContain("from '@loie-ui/wardrobe'")
    expect(read(drawer)).toContain("import '@loie-ui/wardrobe/style.css'")
    expect(read(locale + '/characters.md')).toContain('./wardrobe.md')
    expect(read(locale + '/Toast.md')).toContain('./useNotification.md')
    expect(read(notice)).toContain('update(key,')
  }
})
