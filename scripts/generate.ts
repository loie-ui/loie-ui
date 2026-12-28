import {
  motionNames,
  idleMotionNames,
  reactionMotionNames,
  routineMotionNames,
  showMotionNames,
} from '../packages/ui/src/companion/media'
import { feedbackEvents } from '../packages/ui/src/companion/events'
import { companionExamples } from '../packages/ui/src/companion-demos'
import { recipes, bindings } from './recipes'
import { enterpriseExamples } from '../packages/ui/src/enterprise-demos'
/** Build static TSX examples and agent documentation from the public entrypoint. */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join, relative, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { typeText } from './type-text'
import { propHelp, type PropHelp } from './prop-docs'
import { companionGuide } from './companion-guide'
import { wardrobeGuide } from './wardrobe-guide'
import { noticeGuide } from './notice-guide'
import { characterDocs, characterErrors, characterGuide } from './character-guide'
import { format } from 'prettier'
import { workflowExamples } from '../packages/ui/src/workflow-demos'
import { choiceExamples } from '../packages/ui/src/choice-demos'
import { coreExamples } from '../packages/ui/src/core-demos'
import { navigationExamples } from '../packages/ui/src/navigation-demos'
import { dataExamples } from '../packages/ui/src/data-demos'
import { feedbackExamples } from '../packages/ui/src/feedback-demos'
import { examples } from '../packages/ui/src/special/examples'
import { iconNames, iconCatalog } from '../packages/ui/src/icon'
import { themeNames, themeLabels, themes } from '../packages/themes/src/index'
import { chartPresets } from '../packages/charts/src/types'

const root = fileURLToPath(new URL('../', import.meta.url))
const out = join(root, 'packages/ui/ai')
const pkg = JSON.parse(readFileSync(join(root, 'packages/ui/package.json'), 'utf8'))
const style = pkg.name + '/style.css'
const entry = join(root, 'packages/ui/src/index.ts')
const config = ts.readConfigFile(join(root, 'tsconfig.json'), ts.sys.readFile)
if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'))
const { options } = ts.parseJsonConfigFileContent(config.config, ts.sys, root)
const program = ts.createProgram([entry], options)
const checker = program.getTypeChecker()
const file = program.getSourceFile(entry)!
const publicValues = checker.getExportsOfModule(checker.getSymbolAtLocation(file)!)
const components = new Map(
  publicValues
    .filter(
      (symbol) =>
        /^[A-Z]/.test(symbol.name) &&
        checker.getTypeOfSymbolAtLocation(symbol, file).getCallSignatures().length,
    )
    .map((symbol) => [symbol.name, symbol]),
)
const groups = ['base', 'layout', 'navigation', 'forms', 'data', 'feedback', 'ai', 'fantasy']
type Demo = { group: string; en: string; zh: string; descEn: string; descZh: string; code: string }
type Prop = PropHelp & {
  name: string
  type: string
  required: boolean
  default?: string
  native?: boolean
}
type Detail = { name: string; props: Prop[]; hasNativeProps: boolean; types: string[] }
const demos = new Map<string, Demo>()
for (const dict of [
  coreExamples,
  companionExamples,
  enterpriseExamples,
  choiceExamples,
  workflowExamples,
  navigationExamples,
  dataExamples,
  feedbackExamples,
  examples,
] as Record<string, Demo>[]) {
  for (const [name, demo] of Object.entries(dict)) {
    if (demos.has(name)) throw new Error('Duplicate example ' + name)
    if (!components.has(name)) throw new Error('Unknown component ' + name)
    if (
      !groups.includes(demo.group) ||
      !demo.code ||
      !demo.en ||
      !demo.zh ||
      !demo.descEn ||
      !demo.descZh
    )
      throw new Error('Incomplete example ' + name)
    demos.set(name, demo)
  }
}
const missing = [...components.keys()].filter((k) => k !== 'ThemeProvider' && !demos.has(k))
if (missing.length || demos.size < 124 || demos.has('ThemeProvider'))
  throw new Error(
    `Expected at least 124 examples excluding ThemeProvider. Found ${demos.size}. Missing ${missing.join(', ')}`,
  )

// forwardRef exposes a call signature in React's declaration file but its defaults
// remain on the render callback. Inspect destructuring instead of guessing.
function destructuredDefaults(symbol: ts.Symbol) {
  const actual = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
  let node: ts.Node | undefined = actual.valueDeclaration
  if (node && ts.isVariableDeclaration(node)) node = node.initializer
  if (node && ts.isCallExpression(node)) node = node.arguments[0]
  const defaults = new Map<string, string>()
  if (!node || !ts.isFunctionLike(node)) return defaults
  const parameter = node.parameters[0]?.name
  if (!parameter || !ts.isObjectBindingPattern(parameter)) return defaults
  for (const field of parameter.elements) {
    const key = field.propertyName ?? field.name
    if (!field.initializer || !(ts.isIdentifier(key) || ts.isStringLiteral(key))) continue
    const text = field.initializer.getText()
    if (text.length <= 80 && !text.includes('\n')) defaults.set(key.text, text)
  }
  return defaults
}

const common = new Set([
  'id',
  'className',
  'style',
  'title',
  'tabIndex',
  'aria-label',
  'aria-describedby',
  'aria-labelledby',
  'aria-invalid',
  'onClick',
  'onKeyDown',
  'onFocus',
  'onBlur',
  'children',
  'ref',
])
const inputs = new Set([
  'Input',
  'InputNumber',
  'TextArea',
  'SearchInput',
  'PasswordInput',
  'Checkbox',
  'Radio',
  'Select',
  'MultiSelect',
  'Slider',
  'DatePicker',
  'TimePicker',
  'ColorPicker',
  'TreeSelect',
  'Switch',
  'OtpInput',
  'AutoComplete',
])
const formProps = new Set([
  'value',
  'defaultValue',
  'onChange',
  'type',
  'disabled',
  'name',
  'required',
  'readOnly',
  'placeholder',
  'autoFocus',
  'autoComplete',
  'min',
  'max',
  'minLength',
  'maxLength',
  'step',
  'checked',
  'defaultChecked',
  'rows',
  'pattern',
  'multiple',
  'inputMode',
  'form',
])
function showNative(name: string, key: string) {
  // React shares InputHTMLAttributes across input types. An attribute being
  // accepted by TS does not mean the browser uses it for a radio or checkbox.
  if (['Radio', 'Switch', 'Checkbox'].includes(name))
    return (
      common.has(key) ||
      [
        'value',
        'checked',
        'defaultChecked',
        'onChange',
        'name',
        'form',
        'required',
        'disabled',
        'autoFocus',
      ].includes(key)
    )
  if (name !== 'Input' && ['checked', 'defaultChecked'].includes(key)) return false
  if (name !== 'Input' && name !== 'TextArea' && ['multiple', 'rows'].includes(key)) return false
  if (
    ['SearchInput', 'PasswordInput', 'AutoComplete', 'OtpInput'].includes(name) &&
    ['max', 'min', 'step'].includes(key)
  )
    return false
  if (
    ['InputNumber', 'DatePicker', 'TimePicker', 'ColorPicker', 'Slider'].includes(name) &&
    ['pattern', 'maxLength', 'minLength', 'placeholder'].includes(key)
  )
    return false
  if (['ColorPicker', 'Slider'].includes(name) && ['readOnly', 'required'].includes(key)) return false
  if (name === 'ColorPicker' && ['max', 'min', 'step'].includes(key)) return false
  if (inputs.has(name) && ['children', 'checked', 'defaultChecked'].includes(key))
    return name === 'Input' && key !== 'children'
  if (!inputs.has(name) && ['defaultChecked', 'defaultValue'].includes(key)) return false
  if (common.has(key)) return true
  if (inputs.has(name)) return formProps.has(key)
  if (name === 'Form')
    return ['onSubmit', 'onReset', 'noValidate', 'action', 'method', 'name'].includes(key)
  if (name === 'Link') return ['href', 'target', 'rel', 'download'].includes(key)
  if (name === 'ThemeProvider') return key === 'dir'
  return (
    name !== 'ButtonGroup' &&
    name.endsWith('Button') &&
    ['disabled', 'type', 'form', 'name', 'value', 'autoFocus', 'aria-pressed', 'aria-expanded'].includes(
      key,
    )
  )
}
const definitions = new Map<string, string>()
for (const sf of program.getSourceFiles()) {
  if (
    sf.isDeclarationFile ||
    !/^packages\/(ui|themes)\/src\//.test(relative(root, sf.fileName).replaceAll('\\', '/'))
  )
    continue
  for (const node of sf.statements) {
    if (!ts.isTypeAliasDeclaration(node) && !ts.isInterfaceDeclaration(node)) continue
    if (/Props$/.test(node.name.text) && node.name.text !== 'AlertProps') continue
    definitions.set(node.name.text, node.getText().replace(/^export /, ''))
  }
}
definitions.set(
  'MotionName',
  'type MotionName = ' + motionNames.map((s) => JSON.stringify(s)).join(' | '),
)
definitions.set(
  'CompanionEvent',
  'type CompanionEvent = ' +
    ['invalid', 'disabled', 'saved', ...feedbackEvents].map((s) => JSON.stringify(s)).join(' | '),
)
definitions.set('IconName', 'type IconName = ' + iconNames.map((s) => JSON.stringify(s)).join(' | '))
definitions.set('ThemeName', 'type ThemeName = ' + themeNames.map((s) => JSON.stringify(s)).join(' | '))
const types: Record<string, { declaration: string; exported: boolean }> = {}
function related(props: Pick<Prop, 'type'>[]) {
  const names = new Set<string>()
  function scan(text: string) {
    for (const name of text.match(/\b[A-Z]\w*/g) ?? []) {
      if (names.has(name) || !definitions.has(name)) continue
      names.add(name)
      const declaration = definitions.get(name)!
      types[name] = { declaration, exported: publicValues.some((s) => s.name === name) }
      scan(declaration)
    }
  }
  for (const prop of props) scan(prop.type)
  return [...names]
}
const flags = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope
// TypeScript exposes only shared properties on a union. Retain the joint
// signature for value and onChange, but include branch-only props such as
// Select.maxCount. Their branch requirement is explained in the prop copy.
function fieldsOf(type: ts.Type) {
  const shared = checker.getPropertiesOfType(type)
  if (!type.isUnion()) return shared
  const fields = new Map(shared.map((p) => [p.name, p]))
  for (const branch of type.types)
    for (const p of checker.getPropertiesOfType(branch)) if (!fields.has(p.name)) fields.set(p.name, p)
  return [...fields.values()]
}
function describe(name: string): Detail {
  const symbol = components.get(name)!
  const defaults = destructuredDefaults(symbol)
  const signature = checker.getTypeOfSymbolAtLocation(symbol, file).getCallSignatures()[0]
  const param = signature.parameters[0]
  const props: Prop[] = []
  let hasNativeProps = false
  if (param)
    for (const p of fieldsOf(checker.getTypeOfSymbolAtLocation(param, file))) {
      const key = p.name
      const native = p.declarations?.every((d) => d.getSourceFile().isDeclarationFile) ?? false
      const required = !(p.flags & ts.SymbolFlags.Optional)
      if (native) hasNativeProps = true
      if (native && !required && !showNative(name, key)) continue
      const fieldType = checker.getTypeOfSymbolAtLocation(p, file)
      let type = typeText(checker, fieldType, file, flags)
      if (!required) type = type.replace(/ \| undefined$/, '')
      if (type === 'Booleanish') type = 'boolean | "true" | "false"'
      if ((name === 'Icon' || name === 'IconButton') && key === 'name') type = 'IconName'
      const jsdoc = native
        ? undefined
        : ts.displayPartsToString(p.getDocumentationComment(checker)).replace(/\s+/g, ' ').trim()
      props.push({
        name: key,
        type,
        required,
        ...propHelp(name, key, { native, required, initializer: defaults.get(key), jsdoc }),
        ...(native ? { native } : {}),
      })
    }
  props.sort((a, b) => Number(b.required) - Number(a.required) || Number(!!a.native) - Number(!!b.native))
  return { name, props, hasNativeProps, types: related(props) }
}

function usedComponents(name: string, code: string) {
  const ast = ts.createSourceFile(
    name + '.tsx',
    `const node = (${code})`,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  )
  const imports = new Set<string>()
  function visit(node: ts.Node) {
    if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) {
      const tag = node.tagName.getText(ast)
      if (/^[A-Z]/.test(tag)) {
        if (!components.has(tag)) throw new Error(name + ' uses an unknown JSX component ' + tag)
        imports.add(tag)
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(ast)
  if (!imports.has(name)) throw new Error(name + ' is missing from its example')
  return [...imports]
}
const provider = describe('ThemeProvider')
const catalog = Array.from(demos, ([name, d]) => ({
  ...describe(name),
  ...d,
  imports: usedComponents(name, d.code),
  docs: { 'zh-CN': `zh-CN/${name}.md`, 'en-US': `en-US/${name}.md` },
})).sort((a, b) => groups.indexOf(a.group) - groups.indexOf(b.group))
const json = (data: unknown) => JSON.stringify(data, null, 2)
const componentImports = [...new Set(catalog.flatMap((item) => item.imports))].sort()
const siteSource = `// Generated by scripts/generate.ts. Edit the component demos in packages/ui/src.
import type { ReactNode } from 'react'
import { ${componentImports.join(', ')} } from '${pkg.name}'

export type CatalogEntry = {
  name:string
  zh:string
  en:string
  descZh:string
  descEn:string
  group:string
  code:string
  imports:string[]
  props:{name:string; type:string; required:boolean; default?:string; native?:boolean; descZh:string; descEn:string; defaultKind:string; defaultZh?:string; defaultEn?:string}[]
  demo:()=>ReactNode
}

export const catalog: CatalogEntry[] = [
${catalog.map(({ types: _types, hasNativeProps: _native, docs: _docs, ...item }) => json(item).slice(0, -2) + ',\n  "demo": () => (' + item.code + ')\n},').join('\n')}
]
`
// Check JSX in memory before updating any downstream file.
const path = join(root, 'site/generated/catalog.tsx')

const files = new Map<string, string>()
function emit(fileName: string, body: string) {
  if (/\/Users\/|[A-Z]:\\\\Users\\\\|\/home\/[^/]+\//.test(body))
    throw new Error('Private path in ' + fileName)
  files.set(fileName, body.trimEnd() + '\n')
}
emit(path, siteSource)
const hooks = [
  'useTheme',
  'useI18n',
  'useBreakpoint',
  'useMediaQuery',
  'useChatStream',
  'useNotification',
]
const guides = [
  'ThemeProvider',
  'themes',
  'i18n',
  'useChatStream',
  'useNotification',
  'companion-actions',
  'characters',
  'wardrobe',
]
const streamHelpers = ['readChatStream']
for (const name of streamHelpers)
  if (!publicValues.some((symbol) => symbol.name === name))
    throw new Error('Missing stream helper ' + name)
const streamTypes = related([{ type: 'ChatStreamRequest' }])
const noticeTypes = related([{ type: 'NotificationApi' }, { type: 'UseNotificationOptions' }])
for (const hook of hooks)
  if (!publicValues.some((symbol) => symbol.name === hook)) throw new Error('Unknown hook ' + hook)
for (const recipe of recipes) {
  if ('hooks' in recipe)
    for (const hook of recipe.hooks ?? [])
      if (!hooks.includes(hook)) throw new Error('Unknown recipe hook ' + hook)
  for (const key of recipe.uses)
    if (!components.has(key)) throw new Error('Recipe component missing ' + key)
  for (const filename of recipe.files) {
    const text = readFileSync(join(root, 'site', filename), 'utf8').replaceAll(
      '../packages/markdown/src/style.css',
      '@loie-ui/markdown/style.css',
    )
    emit(join(out, 'examples', filename), text)
  }
}
emit(join(out, 'recipes.json'), json({ version: pkg.version, base: './examples/', recipes }))
const characters = JSON.parse(readFileSync(join(root, 'packages/characters/package.json'), 'utf8'))
emit(
  join(out, characterDocs.errors),
  json({
    schemaVersion: 1,
    package: characters.name,
    version: characters.version,
    errors: characterErrors,
  }),
)
emit(
  join(out, 'context.json'),
  json({
    version: pkg.version,
    package: pkg.name,
    themes: themeNames,
    sizes: ['small', 'medium', 'large'],
    iconNames,
    locales: ['zh-CN', 'en-US'],
    components: catalog.map((c) => c.name),
    chartPresets,
    hooks,
    streamHelpers,
    guides,
    references: {
      companionActions: ['zh-CN/companion-actions.md', 'en-US/companion-actions.md'],
      CharacterWardrobe: ['zh-CN/wardrobe.md', 'en-US/wardrobe.md'],
      createWardrobeDirectory: ['zh-CN/wardrobe.md', 'en-US/wardrobe.md'],
      useWardrobeSkin: ['zh-CN/wardrobe.md', 'en-US/wardrobe.md'],
      charts: 'node_modules/@loie-ui/charts/README.md',
      characters: Object.values(characterDocs.guides),
      characterErrors: characterDocs.errors,
      useNotification: ['zh-CN/useNotification.md', 'en-US/useNotification.md'],
      useChatStream: ['zh-CN/useChatStream.md', 'en-US/useChatStream.md'],
      readChatStream: ['zh-CN/useChatStream.md', 'en-US/useChatStream.md'],
      AIMessage: 'node_modules/@loie-ui/markdown/README.md',
      StreamingMarkdown: 'node_modules/@loie-ui/markdown/README.md',
      useTypewriter: 'node_modules/@loie-ui/markdown/README.md',
    },
    bindings,
    optionalPackages: [
      '@loie-ui/markdown',
      '@loie-ui/characters',
      '@loie-ui/wardrobe',
      '@loie-ui/charts',
    ],
  }),
)

// Export literal translation pairs for maintainers adding languages. Dynamic phrases stay in code.
const pairs = new Map<string, Set<string>>()
for (const unit of program.getSourceFiles()) {
  if (!unit.fileName.startsWith(join(root, 'packages/ui/src')) || unit.isDeclarationFile) continue
  function collect(node: ts.Node) {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 't') {
      const [cn, en] = node.arguments
      if (cn && en && ts.isStringLiteralLike(cn) && ts.isStringLiteralLike(en)) {
        const labels = pairs.get(en.text) ?? new Set<string>()
        labels.add(cn.text)
        pairs.set(en.text, labels)
      }
    }
    ts.forEachChild(node, collect)
  }
  collect(unit)
}
const translations = Object.fromEntries(
  [...pairs].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, zh]) => [k, [...zh]]),
)
emit(join(out, 'messages.json'), json(translations))
emit(
  join(out, 'manifest.json'),
  json({
    schemaVersion: 1,
    name: pkg.name,
    version: pkg.version,
    style,
    styles: [style, '@loie-ui/themes/style.css'],
    layeredStyles: ['@loie-ui/react/layered.css', '@loie-ui/themes/layered.css'],
    hookTypes: { useChatStream: streamTypes, useNotification: noticeTypes },
    groups,
    componentCount: catalog.length,
    components: catalog.map((c) => ({ ...c, binding: bindings[c.name] })),
    chartPresets,
    recipes: 'recipes.json',
    optionalEntrypoints: {
      '@loie-ui/wardrobe/directory': ['createWardrobeDirectory'],
    },
    optionalPackages: {
      '@loie-ui/charts': [
        'LineChart',
        'AreaChart',
        'BarChart',
        'PieChart',
        'DonutChart',
        'ScatterChart',
        'RadarChart',
        'GaugeChart',
        'chartPresets',
      ],
      '@loie-ui/markdown': ['AIMessage', 'Markdown', 'StreamingMarkdown', 'useTypewriter'],
      '@loie-ui/wardrobe': ['CharacterWardrobe', 'useWardrobeSkin'],
      '@loie-ui/characters': [
        'decodeCharacterPack',
        'encodeCharacterPack',
        'fingerprintCharacterPack',
        'MAX_PACK_BYTES',
        'REPERTOIRE_ACTIONS',
        'REPERTOIRE_HEADER_BYTES',
        'IDLE_ACTIONS',
        'REACTION_ACTIONS',
        'AMBIENT_HEADER_BYTES',
        'SHOW_ACTIONS',
        'ROUTINE_ACTIONS',
      ],
      '@loie-ui/characters/collection': ['createCharacterCollection'],
      '@loie-ui/characters/directory': ['previewDirectoryRelease'],
      '@loie-ui/characters/theme': ['toCharacterTheme', 'themeFromManifest', 'toCharacterSkin'],
    },
    provider,
    types,
    themes: themeNames,
    themeLabels,
    modes: ['light', 'dark', 'system'],
    palette: themes,
    locales: ['zh-CN', 'en-US'],
    hooks,
    streamHelpers,
    iconNames,
    iconCatalog,
    sizes: ['small', 'medium', 'large'],
    companionActions: {
      slots: motionNames,
      idlePool: idleMotionNames,
      reactionSlots: reactionMotionNames,
      showSlots: showMotionNames,
      sequences: { routine: { clips: routineMotionNames, maxSeconds: 60, manual: true } },
      scopeEvents: ['invalid', 'disabled', 'saved', ...feedbackEvents],
      focusOnly: ['password'],
      references: ['zh-CN/companion-actions.md', 'en-US/companion-actions.md'],
    },
    messageReference: 'messages.json',
    guides,
    characterPacks: characterDocs,
  }),
)

const tick = String.fromCharCode(96)
const inline = (text: string) => tick + text.replaceAll('|', '\\|').replaceAll('\n', ' ') + tick
const block = (src: string, language = 'tsx') =>
  tick.repeat(3) + language + '\n' + src.trim() + '\n' + tick.repeat(3)
const tableCode = `import { Table, ThemeProvider, type Column } from '${pkg.name}'
import '${style}'
import '@loie-ui/themes/style.css'

type Row = { id: number, label: string, count: number, zone: string }
const rows: Row[] = Array.from({ length: 10000 }, (_, id) => ({
  id, label: 'Item ' + id, count: id % 101, zone: id % 2 ? 'A' : 'B'
}))
const columns: Column<Row>[] = [
  { title: 'ID', dataIndex: 'id', fixed: 'left', width: 88 },
  { title: 'Name', dataIndex: 'label', width: 210 },
  { title: 'Area', dataIndex: 'zone', filters: [{text:'A',value:'A'}, {text:'B',value:'B'}] },
  { title: 'Stock', dataIndex: 'count', sorter: true, align: 'right' },
]

export function Stock() {
  return <ThemeProvider theme="amber" locale="en-US">
    <Table columns={columns} dataSource={rows} rowKey="id"
      virtual height={440} rowHeight={40} overscan={4}
      rowSelection={{ defaultSelectedRowKeys: [2] }} />
  </ThemeProvider>
}`
const streamCode = `import { useChatStream, Button, type ChatStreamRequest } from '${pkg.name}'

export function Reply({ request }: { request: Pick<ChatStreamRequest, 'messageId' | 'connect'> }) {
  const { snapshot, start, stop } = useChatStream()
  const busy = snapshot?.phase === 'streaming'
  const canResume = snapshot?.phase === 'interrupted' && request.messageId === snapshot.messageId
  return <section>
    <p>{snapshot?.content}</p>
    {busy ? <Button onClick={stop}>Stop</Button> :
      canResume ? <Button onClick={() => start({ ...request, resume: snapshot })}>Resume</Button> :
      <Button disabled={snapshot?.messageId === request.messageId} onClick={() => start(request)}>Read reply</Button>}
  </section>
}`
const providerCode = `import { ThemeProvider, Button } from '${pkg.name}'
import '${style}'
import '@loie-ui/themes/style.css'

export function Preferences() {
  return <ThemeProvider theme="lyre" mode="system" locale="en-US">
    <Button variant="primary">Save</Button>
    <ThemeProvider theme="amber" tokens={{ radius: '8px' }}>
      <Button>Preview</Button>
    </ThemeProvider>
  </ThemeProvider>
}`
const intlCode = `import { ThemeProvider, useI18n, Button } from '${pkg.name}'
import '${style}'
import '@loie-ui/themes/style.css'

function Total() {
  const { t, number, date } = useI18n()
  const price = number(19.5, { style: 'currency', currency: 'EUR' })
  const day = date(Date.UTC(2026, 5, 19), { dateStyle: 'medium', timeZone: 'UTC' })
  return <Button>{t('购买', 'Buy')} · {price} · {day}</Button>
}

export function Shop() {
  return <ThemeProvider locale="fr-FR" messages={{ Buy: 'Acheter' }}>
    <Total />
  </ThemeProvider>
}`
const themesCode = `import { ThemeProvider, useTheme, ElementSeal, themeNames } from '${pkg.name}'
import '${style}'
import '@loie-ui/themes/style.css'

function Sample() {
  const { theme, resolvedMode, tokens } = useTheme()
  return <div style={{ background: tokens.surface, color: tokens.text }}>
    <ElementSeal /> {theme} · {resolvedMode}
  </div>
}

export function Preview() {
  return themeNames.map(theme =>
    <ThemeProvider key={theme} theme={theme} mode="system"><Sample /></ThemeProvider>
  )
}`

for (const locale of ['zh-CN', 'en-US'] as const) {
  const zh = locale === 'zh-CN'
  const t = (cn: string, en: string) => (zh ? cn : en)
  const write = (name: string, body: string) => emit(join(out, locale, name + '.md'), body)
  write('companion-actions', companionGuide(zh))
  write('characters', characterGuide(zh))
  write('wardrobe', wardrobeGuide(zh))
  write(
    'useNotification',
    [
      noticeGuide(zh),
      t('## 相关类型', '## Related types'),
      block(noticeTypes.map((key) => types[key].declaration).join('\n\n'), 'ts'),
    ].join('\n\n'),
  )
  function propTable(info: Detail) {
    if (!info.props.length)
      return t('## 属性\n\n此组件无需传入属性。', '## Props\n\nThis component takes no props.')
    const cell = (v: string) => v.replaceAll('|', '\\|').replaceAll('\n', ' ')
    const props = info.props.map((p) => {
      const initial =
        p.defaultZh && p.defaultEn
          ? cell(t(p.defaultZh, p.defaultEn))
          : p.default == null
            ? '—'
            : inline(p.default)
      return `| ${inline(p.name)} | ${inline(p.type)} | ${p.required ? t('是', 'Yes') : t('否', 'No')} | ${initial} | ${cell(t(p.descZh, p.descEn))} |`
    })
    const note = info.hasNativeProps
      ? t(
          '表中列出自定义属性和常用原生属性。完整类型请查看随包发布的声明文件。',
          'The table includes custom props and common native attributes. See the bundled declarations for the full type.',
        )
      : ''
    return [
      t('## 属性', '## Props'),
      note,
      [
        t(
          '| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |',
          '| Name | Type | Required | Default or omission | Description |',
        ),
        '| --- | --- | --- | --- | --- |',
        ...props,
      ].join('\n'),
      info.types.length ? t('### 相关类型', '### Related types') : '',
      info.types.length
        ? t(
            '以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。',
            'These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.',
          )
        : '',
      info.types.length ? block(info.types.map((key) => types[key].declaration).join('\n\n'), 'ts') : '',
    ]
      .filter(Boolean)
      .join('\n\n')
  }
  const notes: Record<string, string> = {
    base: t(
      '用有意义的文字标识操作。图标和色彩只能作为辅助线索。',
      'Label actions in words. Use icons and color as additional cues.',
    ),
    layout: t(
      '使用长标题和窄屏测试换行。避免依赖固定内容高度。',
      'Check wrapping with long labels and narrow screens. Avoid fixed content heights.',
    ),
    navigation: t(
      '保留键盘焦点与当前项标记。切换语言时保持选项标识稳定。',
      'Keep keyboard focus and the current item visible. Keep option identifiers stable when translating labels.',
    ),
    forms: t(
      '为输入控件关联可见标签。提交表单时给原生字段设置 name。',
      'Associate controls with visible labels. Set name on native fields submitted with a form.',
    ),
    data: t(
      '同时检查空数据、长文本和不同区域的数值格式。',
      'Check empty data, long copy and localized number formats.',
    ),
    feedback: t(
      '确认提示有可读的文字，并检查键盘焦点和关闭行为。',
      'Provide a text alternative to visual feedback. Check keyboard focus and dismissal behavior.',
    ),
    ai: t(
      '组件只处理界面交互。检索、模型调用、权限和存储由应用负责。',
      'The component handles presentation and interaction. Implement retrieval, model calls, access control and persistence in the application.',
    ),
    fantasy: t(
      '业务状态由应用管理。插图需使用可分发的资源。',
      'Keep business state in your app. Use artwork that you may redistribute.',
    ),
  }
  for (const item of catalog) {
    const source = `import { ${[...new Set(['ThemeProvider', ...item.imports])].join(', ')} } from '${pkg.name}'
import '${style}'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="${locale}">
      ${item.code}
    </ThemeProvider>
  )
}`
    const tips = [notes[item.group]]
    if (item.name === 'DeskCompanion')
      tips.push(
        t(
          '点播动作请参阅 [动作接入](./companion-actions.md)。[角色包导入](./characters.md)需要单独确认是否播放，不在界面启动时自动授权。',
          'For on-demand playback see [Companion actions](./companion-actions.md). [Character packs](./characters.md) need separate permission before playing.',
        ),
      )
    if (item.name === 'Notification' || item.name === 'Toast')
      tips.push(
        t(
          '需要按键更新或关闭通知时，参阅 [useNotification](./useNotification.md)。',
          'See [useNotification](./useNotification.md) to update and dismiss notices by key.',
        ),
      )
    if (['ChatTranscript', 'Sender', 'ToolApproval', 'ToolCall'].includes(item.name))
      tips.push(
        '[useChatStream](./useChatStream.md) · [' +
          t('工单示例', 'Ticket example') +
          '](../examples/copilot.tsx)',
      )
    if (item.name === 'ChatTranscript')
      tips.push(
        t(
          '切换会话时以会话编号作为 React key。只更新正文时沿用原消息 ID。historyPageSize 是渐进展开，已经出现的行会保留，长期运行时仍要由应用限制历史条数。',
          'Key the transcript by conversation ID and reuse message IDs while streaming. historyPageSize limits the initial rows and reveals older pages. It keeps mounted rows. Bound retained history in long-running apps.',
        ),
      )
    if (['Select', 'MultiSelect', 'TreeSelect', 'Cascader'].includes(item.name))
      tips.push(
        t(
          'Select 和 TreeSelect 传 mode="multiple" 使用字符串数组多选。单选和树选择的值必须全局唯一，级联选择要求同级唯一。普通无分组、无描述、无自定义渲染的平面选项超过 200 条后默认启用固定行高虚拟化。通过 virtual={false} 保留完整原生选项。',
          'Select and TreeSelect support mode="multiple" with string arrays and require unique values. Cascader requires unique sibling values. Plain flat lists over 200 entries use fixed-height virtualization unless virtual is false. Rich and grouped options retain full rendering.',
        ),
      )
    if (item.name === 'Button')
      tips.push(
        t(
          '使用 tone 传达状态，使用 variant 表达操作优先级。disabled 会拦截操作。提交按钮使用 type="submit"，不是 type="primary"。',
          'Set tone for meaning and variant for emphasis. Pass disabled to block actions. Use type="submit" for form submission.',
        ),
      )

    if (item.name === 'Grid') {
      tips.push(
        t(
          '移动优先。xs 从 0 开始，sm、md、lg、xl、xxl 的最小宽度依次为 576、768、992、1200、1600 CSS 像素。未设置的断点沿用较小断点。useBreakpoint() 默认服务端返回 xs。useMediaQuery(query, initial) 支持自定义媒体查询。',
          'Mobile first. xs starts at 0. Minimum viewport widths for sm, md, lg, xl and xxl are 576, 768, 992, 1200 and 1600 CSS px. Missing values inherit from smaller breakpoints. useBreakpoint() returns xs during SSR by default. useMediaQuery(query, initial) accepts a custom media query.',
        ),
      )
    }
    if (
      item.props.some((p) => p.name === 'onChange') &&
      item.props.some((p) => p.name === 'defaultValue' && !p.native)
    ) {
      tips.push(
        t(
          '受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。',
          'For controlled usage update the value in onChange. Use defaultValue to set only an initial value.',
        ),
      )
    }
    if (item.name === 'Modal' || item.name === 'Drawer') {
      tips.push(
        t(
          '受控模式同时设置 open 与 onOpenChange={setOpen}。如果关闭后触发按钮已被筛选移除，请将焦点移到仍可见的搜索框或列表。',
          'For a controlled dialog, bind open and onOpenChange={setOpen}. If filtering removes the trigger, restore focus to a persistent search field or list after closing.',
        ),
      )
    }
    if (item.name === 'Image')
      tips.push(
        t(
          '将示例的相对图片路径替换为你项目中的资源。',
          'Replace the relative image URL with a local project asset.',
        ),
      )
    if (item.name === 'Table')
      tips.push(
        t(
          '跨服务端分页时由应用保存 selectedRowKeys。回调记录只包含当前 dataSource 中可解析的对象。用户调整排序时 onSortChange 返回列标识和排序方向，取消排序为 null。',
          'Manage selectedRowKeys in the app across server pages. Records in the callback include only keys available in dataSource. onSortChange receives the column key and the direction or null to clear sorting.',
        ),
      )
    if (item.name === 'Table')
      tips.push(
        t(
          '使用稳定且唯一的 rowKey。选中状态由 rowSelection 管理，当前记录使用 activeRowKey。分页时表头只勾选当前页符合条件的记录。',
          'Use a unique, stable rowKey. Keep rowSelection separate from activeRowKey. With pagination the header selects eligible records on the current page.',
        ),
        t(
          '虚拟滚动按固定像素行高计算窗口。提供数值列宽，长文本截断或移至详情区域。不要在渲染期间重复创建大数据数组。',
          'Virtual windows use fixed pixel heights. Set numeric column widths and truncate long cells or provide a detail view. Keep large arrays stable between renders.',
        ),
        t(
          '服务端模式设置 remote、pagination.total，监听 onQueryChange 统一发起请求。传入 sort 和 filters 同步查询，防止旧响应覆盖新页。窄屏优先保留 priority 较大的列，hidden 强制隐藏。',
          'Set remote, pagination.total, sort and filters for server data. Issue requests once through onQueryChange and reject stale responses. Larger column priority wins on narrow screens. Set hidden to omit a column.',
        ),
        t(
          '大数据量示例中的条数仅用于演示，性能应在目标设备和真实数据下验证。',
          'The example row count is illustrative. Measure performance on target hardware with representative data.',
        ),
      )
    write(
      item.name,
      [
        '# ' + item.name + ' · ' + t(item.zh, item.en),
        t(item.descZh, item.descEn),
        t('## 使用示例', '## Usage'),
        block(source),
        propTable(item),
        t('## 使用建议', '## Notes'),
        tips.map((note) => '- ' + note).join('\n'),
        item.name === 'Table'
          ? t('## 固定列与虚拟滚动', '## Pinned columns and virtualization') + '\n\n' + block(tableCode)
          : '',
        '[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [' +
          t('主题', 'Themes') +
          '](./themes.md)',
      ]
        .filter(Boolean)
        .join('\n\n'),
    )
  }
  write(
    'useChatStream',
    [
      '# useChatStream',
      t(
        '已有服务时先看[流式回复、停止和选择](../examples/stream-and-choose.tsx)。只需要单条回复时可以直接复用，按你的协议实现连接和提交。Sender 的 maxLength 已带字数显示。仅在服务确认当前操作后标记已回答。若约定返回确认编号，空编号或编号不匹配时要让用户看到提示和重试入口。提示应在原来的滚动区域内可见。检查时先看当前位置，再操作重试。',
        'For an existing service start with [stream, stop and choose](../examples/stream-and-choose.tsx). Supply your transport and choice handlers. Sender already shows the count when maxLength is set. Confirm a choice only on a matching service result. If a required receipt is missing or mismatched, show the notice and retry action within the visible scroll area. Check visibility before any further interaction.',
      ),
      t(
        '在同一会话面板里控制一条回复。宿主负责连接、身份、消息编号和持久化。这个 Hook 只接收文本，不会执行回复中的指令。',
        'Control one live response per pane. The host owns transport, identity, message IDs and persistence. The hook accepts text and never executes model output.',
      ),
      block(streamCode),
      t('## 续传与重新生成', '## Resume and regenerate'),
      t(
        'start 接受请求时返回 true。空编号、无效断点、已有活跃连接或组件卸载后返回 false。开始一条全新回答时由应用生成新 messageId。继续接收只适用于 interrupted，使用原 messageId 和原回复快照。只有服务端支持按序号回放时才提供这个入口。',
        'start returns true for an accepted request and false for an empty ID, invalid checkpoint, busy pane or unmounted component. Supply a fresh messageId for a new answer. Resume an interrupted snapshot with its original ID only if the service supports replay by sequence.',
      ),
      t(
        'connect 获得 signal 和 after。传输层从 after + 1 开始以非空增量调用 push，首段编号为 1。重复的编号会忽略，缺段时保留连续前缀并停止。finish 接收服务端确认的末段编号。没有结束帧的异步返回和连接异常视为断流，无正文时进入 failed。停止与结束时立即提交最后一段，其余更新按绘制帧合并。',
        'connect receives signal and after. Call push with nonempty deltas starting at after + 1. The first sequence is 1. Replays are ignored. Gaps stop the reader and preserve the contiguous prefix. Call finish with the confirmed final sequence. Early EOF or disconnection interrupts a partial answer and fails an empty one. Normal updates are coalesced per animation frame. Stop and finish flush immediately.',
      ),
      t(
        'stop 保留文字并标为 stopped。reset 清空本地快照。结束、停止、重置和卸载都会中止 signal 以释放读取器。根据 phase 判断结果。回调式连接可返回清理函数。异步读取应把 signal 交给 fetch。maxLength 的单位是 UTF-16 码元。用 onChange 按工单保存快照，身份切换时清除外部缓存。',
        'stop retains text and marks it stopped. reset clears the local snapshot. All terminal states, reset and unmount abort the signal to release the reader. Check phase for the actual outcome. A callback transport may return a disposer. Pass signal to fetch in an async reader. maxLength counts UTF-16 code units. Store per-ticket snapshots in onChange and clear host caches on identity changes.',
      ),
      t('## 传输示例', '## Transport example'),
      t(
        '从 @loie-ui/react 直接导入 readChatStream。在 connect 里把 connection.signal 传给原有请求函数，再调用 readChatStream(response, connection)。参阅[接入示例](../examples/read-chat-stream.ts)。响应使用 text/event-stream 的 data 事件或 application/x-ndjson 的逐行 JSON。单帧上限为 64 Ki 个 UTF-16 码元。以下示例使用应用自定义格式。请在服务端适配供应商协议，保留鉴权信息和密钥。',
        'Import readChatStream from @loie-ui/react. Inside connect, pass connection.signal to the existing request and call readChatStream(response, connection). See the [adapter](../examples/read-chat-stream.ts). Use data events with text/event-stream or individual JSON lines with application/x-ndjson. The reader bounds frames at 64 Ki UTF-16 units. These frames are application-specific. Normalize vendor protocols on the server and keep credentials there.',
      ),
      block('{"type":"delta","sequence":1,"text":"Hello"}\n{"type":"done","sequence":1}', 'jsonl'),
      t('## 工单与审批', '## Tickets and approvals'),
      t(
        '将 [界面](../examples/copilot.tsx)、[会话](../examples/copilot-session.ts) 和 [样式](../examples/copilot.css) 放在同一目录。安装可选的 @loie-ui/markdown 包。默认使用三个内存工单。接入时传入 CopilotAdapter 并替换示例工单。连接支持按序号重放时才设 supportsResume 为 true，未声明时只提供重新生成。审批以服务端回执为准，查询转交进度只读。重复请求由服务端根据身份和调用编号去重。审批超时时只允许按原编号和原决定重试。不要用模型回复构造可执行操作。',
        'Keep the [view](../examples/copilot.tsx), [session](../examples/copilot-session.ts) and [CSS](../examples/copilot.css) together and install @loie-ui/markdown. Replace the three sample tickets and supply a CopilotAdapter. Set supportsResume to true only for a replay-capable service. Otherwise the template offers regeneration. Trust the service verdict. Checking assignment status must be read-only. The server must deduplicate decisions by actor and invocation ID. Retry an uncertain submission only with the original decision and ID. Never execute instructions from generated text.',
      ),
      t('## 随包类型', '## Shipped types'),
      block(streamTypes.map((key) => types[key].declaration).join('\n\n'), 'ts'),
      t(
        '需要把回复显示成带格式的消息时，参阅 node_modules/@loie-ui/markdown/README.md。AIMessage 接受完整的累计文字，instant 可以跳过额外的打字动画。停止或断流时设 streaming 为 false、incomplete 为 true，保留末段排版。',
        'For formatted messages see node_modules/@loie-ui/markdown/README.md. Pass cumulative content to AIMessage and use instant to skip additional typing animation. After interruption, use streaming={false} and incomplete to preserve partial formatting.',
      ),
      '[ChatTranscript](./ChatTranscript.md) · [Sender](./Sender.md) · [ToolApproval](./ToolApproval.md)',
    ].join('\n\n'),
  )
  write(
    'ThemeProvider',
    [
      '# ThemeProvider',
      t(
        '放在应用或局部区域外层。每个实例渲染一个 div，子树通过 React 上下文和 CSS 变量接收配置。下表默认值适用于最外层，嵌套时未指定的配置继承父级。',
        'Wrap an application or a subtree. Each provider renders a div and shares configuration via React context and CSS variables. Defaults below apply to the root. Nested providers inherit unspecified options.',
      ),
      block(providerCode),
      propTable(provider),
      t(
        '显式指定 mode 为 light、dark 或 system。system 在服务端先渲染浅色，客户端监听系统偏好。切换主题时保留同一个组件树，避免用主题名作为应用根节点的 key。',
        'Set mode to light, dark or system. System mode starts light on the server and listens for client preference changes. Preserve the tree when switching themes. Using the active theme as the root key resets local state.',
      ),
      t(
        '通过 tokens 覆盖颜色和圆角。通过 messages 补充译文。手动挂载在作用域外的浮层需要传递主题样式。',
        'Override colors and radii with tokens. Add translations with messages. If a custom portal renders outside the provider, carry theme styles to its container.',
      ),
      '[i18n](./i18n.md) · [' +
        t('主题', 'Themes') +
        '](./themes.md) · [' +
        t('导入角色包', 'Import character packs') +
        '](./characters.md)',
    ].join('\n\n'),
  )
  write(
    'i18n',
    [
      '# ' + t('国际化', 'Internationalization'),
      t(
        '内置简体中文和英语。locale 使用有效的 BCP 47 语言标签。zh 开头的中文区域使用中文文案，其他区域默认使用英文。应用传入的标题、示例数据和选项标签由调用方翻译。',
        'Built-in copy is available in Simplified Chinese and English. Supply a valid BCP 47 locale. Chinese locales use Chinese copy and other locales fall back to English. Translate application labels, options and sample data yourself.',
      ),
      block(intlCode),
      t(
        '[固定文案对照表](../messages.json)按英文键列出对应中文。复制英文键，在 messages 中填入目标语言字符串。含动态参数的文案与系统控件不在静态表中。',
        'The [literal message index](../messages.json) maps English keys to Chinese variants. Use each key with a translated string in messages. Dynamic labels and native picker text are excluded.',
      ),
      t(
        'useI18n() 与 useTheme() 返回相同上下文。t(中文, 英文) 先查找 messages 中完全匹配的英文键，再选择语言。相同语言下内层可以覆盖同名翻译。切换到另一语言的子树不继承外层译文。',
        'useI18n() and useTheme() share a context. t(chinese, english) checks messages for the exact English string before selecting the locale fallback. Providers sharing a locale can override matching keys. A nested locale change starts with a separate message dictionary.',
      ),
      t(
        'number(value, options) 与 date(dateOrMillis, options) 使用 Intl。金额需显式指定货币。服务端和客户端应使用相同的时区选项。原生日期面板和文件选择器的语言由浏览器和系统决定。',
        'number(value, options) and date(dateOrMillis, options) use Intl. Specify a currency for monetary values. Align time zones on the server and client. Browsers and the operating system control the language of native picker dialogs.',
      ),
      t(
        '需要从右到左排版时显式传入 dir="rtl"。应单独验证各个自定义组件的焦点、固定列与键盘操作。',
        'Pass dir="rtl" explicitly for right-to-left layouts. Test focus, fixed columns and keyboard handling separately for each custom control.',
      ),
      '[ThemeProvider](./ThemeProvider.md)',
    ].join('\n\n'),
  )
  write(
    'themes',
    [
      '# ' + t('主题与设计变量', 'Themes and design tokens'),
      t(
        '最外层 ThemeProvider 未指定主题时使用 neutral。嵌套时继承上层。使用 theme 显式选择内置外观，使用 pack 应用已验证的角色包。useTheme() 返回实际的 themeId、mode、resolvedMode、locale、dir、tokens 和国际化方法。[导入与错误处理](./characters.md)',
        'The root ThemeProvider defaults to neutral. Nested providers inherit their parent. Use theme for a registered appearance or pack for a validated character theme. useTheme() exposes the effective themeId, mode, resolvedMode, locale, dir, tokens and localization helpers. [Import and error recovery](./characters.md)',
      ),
      block(themesCode),
      [
        t('| 主题 | 名称 | 浅色主色 | 深色主色 |', '| Theme | Label | Light primary | Dark primary |'),
        '| --- | --- | --- | --- |',
        ...themeNames.map(
          (name) =>
            `| ${inline(name)} | ${t(...themeLabels[name])} | ${inline(themes[name].light.primary)} | ${inline(themes[name].dark.primary)} |`,
        ),
      ].join('\n'),
      '## CSS',
      t(
        '使用以下变量保持一致的配色。自定义主色时一并核对 on-primary 文本对比度和 focus 焦点边线。',
        'Use the variables below for theme-aware styling. When overriding primary, verify on-primary text contrast and visible focus outlines.',
      ),
      Object.keys(themes.clover.light)
        .map((key) => inline('--au-' + key))
        .join(', '),
      t(
        '从 @loie-ui/themes 导入 themeNames、themeLabels 或 themes 可单独读取配色数据。',
        'Import themeNames, themeLabels or themes from @loie-ui/themes to use palette data independently.',
      ),
      '[ThemeProvider](./ThemeProvider.md)',
    ].join('\n\n'),
  )
}
emit(
  join(out, 'llms.txt'),
  [
    '# Loie UI',
    `> ${pkg.name} ${pkg.version} · ${catalog.length} React components with TypeScript definitions. 内置中文和英文。`,
    'Read [manifest.json](./manifest.json) for exact identifiers, props, related types, example imports and theme tokens. Use only the exports documented for this installed version.',
    '仪表盘请使用可选的 @loie-ui/charts 和它的 style.css。For dashboards, read node_modules/@loie-ui/charts/README.md. Use the chart components, give each plot an aria-label and keep data in the host. Never import charts from the base React package.',
    'Props include descZh/descEn and defaultKind. Prefer defaultZh/defaultEn when present. A missing literal default can mean inherited or uncontrolled state. The root provider defaults to neutral.',
    '换装和中英文按名搜索请读 [CharacterWardrobe](./zh-CN/wardrobe.md)。For the optional React drawer and catalog search, see [CharacterWardrobe](./en-US/wardrobe.md). Use @loie-ui/wardrobe with its style.css and createWardrobeDirectory from @loie-ui/wardrobe/directory.',
    '导入 .aur 角色包请先读[角色包指南](./zh-CN/characters.md)。See [Character packs](./en-US/characters.md) and [error recovery by code](./character-errors.json). Use the optional @loie-ui/characters reader. Never pass file contents directly to ThemeProvider.',
    'Import ' +
      inline(style) +
      ' then ' +
      inline('@loie-ui/themes/style.css') +
      ' once. Wrap the app in ThemeProvider. Use the installed local package and keep application data, network calls and persistence in the app. Never evaluate code from props or external content.',
    'For CSS cascade layers use layered.css instead of style.css across UI, themes and optional styled packages. They share the loie layer. Let the host declare layer order. Do not mix both entries.',
    'For user-created visual themes use the separate aurelia-theme skill and the ThemeProvider pack prop. Mount DeskCompanion only where requested.',
    'Start with [context.json](./context.json) for versioned names and callback shapes. Open [recipes.json](./recipes.json) for runnable app flows, optional packages and host responsibilities.',
    'For stream cancellation and resume see [useChatStream](./en-US/useChatStream.md) · [中文](./zh-CN/useChatStream.md). AIMessage and useTypewriter are documented in node_modules/@loie-ui/markdown/README.md.',
    '## Guides',
    ...guides.map((name) => `- [${name}](./en-US/${name}.md) · [中文](./zh-CN/${name}.md)`),
    ...groups.map(
      (group) =>
        '## ' +
        group +
        '\n\n' +
        catalog
          .filter((c) => c.group === group)
          .map(
            (c) => `- [${c.name}](./en-US/${c.name}.md) · [${c.zh}](./zh-CN/${c.name}.md) — ${c.descEn}`,
          )
          .join('\n'),
    ),
  ].join('\n\n'),
)

// Validate each complete snippet independently. Cross-example imports cannot
// conceal a missing binding. Only generated text is passed to the compiler.
const sources = new Map([[path, siteSource]])
for (const [filename, content] of files) {
  if (!filename.endsWith('.md')) continue
  let formatted = content
  let index = 0
  const fence = tick.repeat(3)
  const chunks = content.split(fence)
  for (let i = 1; i < chunks.length; i += 2) {
    if (!chunks[i].startsWith('tsx\n')) continue
    const snippet = await format(chunks[i].slice(4), {
      parser: 'typescript',
      singleQuote: true,
      semi: false,
      printWidth: 90,
    })
    formatted = formatted.replace(fence + chunks[i] + fence, fence + 'tsx\n' + snippet + fence)
    sources.set(filename + '.' + String(index) + '.tsx', snippet)
    index += 1
  }
  files.set(filename, formatted)
}
const host = ts.createCompilerHost(options)
const read = host.readFile.bind(host)
host.readFile = (fileName) => sources.get(normalize(fileName)) ?? read(fileName)
const validation = ts.createProgram([...sources.keys()], options, host)
for (const target of sources.keys()) {
  const demoFile = validation.getSourceFile(target)
  if (!demoFile) throw new Error('Missing generated module ' + target)
  const errors = [
    ...validation.getSyntacticDiagnostics(demoFile),
    ...validation.getSemanticDiagnostics(demoFile),
  ]
  if (errors.length) throw new Error(ts.formatDiagnosticsWithColorAndContext(errors, host))
}
for (const [target, content] of files) {
  mkdirSync(dirname(target), { recursive: true })
  if (!existsSync(target) || readFileSync(target, 'utf8') !== content) writeFileSync(target, content)
}
console.log(
  `Generated and type-checked ${catalog.length} component examples and ${Array.from(files.keys()).filter((f) => f.endsWith('.md')).length} bilingual component and guide pages (${sources.size - 1} standalone TSX snippets).`,
)
