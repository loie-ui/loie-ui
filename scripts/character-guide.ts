import type { CharacterCollectionErrorCode } from '../packages/characters/src/collection'
import { MAX_PACK_BYTES } from '../packages/characters/src/types'

type Advice = readonly [zh: string, en: string, recoveryZh: string, recoveryEn: string]

// These are consumer-facing reader and library codes. The website also has
// local interaction states, which must not be described as package errors.
const fileErrors: Record<string, Advice> = {
  MAGIC: [
    '文件头或容器版本无法识别。',
    'Unknown file header or container version.',
    '确认选择了 .aur，并向作者核对适用的读取器版本。',
    'Select the .aur file and check the reader version with the author.',
  ],
  FORMAT: [
    '清单格式标识不匹配。',
    'Unexpected manifest format.',
    '使用兼容的角色包导出器重新导出。',
    'Export with a compatible character pack writer.',
  ],
  SCHEMA: [
    '清单版本不支持当前内容。',
    'Unsupported manifest schema for this content.',
    '检查读取器与所需功能对应的版本。',
    'Check the reader and the schema required for the features in use.',
  ],
  CHECKSUM: [
    '文件校验和不匹配。',
    'The checksum does not match.',
    '停止导入，从可信来源重新获取文件。',
    'Stop the import and obtain a fresh copy from a trusted source.',
  ],
  LENGTH: [
    '文件被截断或含多余字节。',
    'Truncated file or extra bytes.',
    '核对完整文件长度并重新下载。',
    'Check the file length and download the complete file.',
  ],
  SIZE: [
    '文件、清单或缓冲区超出允许范围。',
    'Invalid file, manifest or buffer size.',
    '单文件最多 16 MiB。减小资源并使用非共享缓冲区。',
    'Keep each file within 16 MiB. Reduce assets and use an unshared buffer.',
  ],
  CRYPTO: [
    '当前环境无法完成摘要校验。',
    'The environment could not verify the digest.',
    '保留原文件，检查安全上下文和摘要能力。换站点后可能需要重新导入。',
    'Keep the file and check secure context and digest support. Changing origin may require a fresh import.',
  ],
  UTF8: [
    '清单不是有效的 UTF-8。',
    'Manifest is not valid UTF-8.',
    '使用 UTF-8 重新导出。',
    'Export the manifest as UTF-8.',
  ],
  JSON: [
    '清单中的 JSON 不合法或使用了不支持的值。',
    'Malformed JSON or unsupported JSON value.',
    '检查清单结构并重新导出。',
    'Check the manifest structure and export again.',
  ],
  DEPTH: [
    '清单嵌套层级过多。',
    'The manifest is nested too deeply.',
    '按当前清单结构移除多余层级。',
    'Remove nesting outside the supported schema.',
  ],
  DUPLICATE: [
    '清单存在重复字段。',
    'The manifest contains duplicate fields.',
    '同一对象中每个字段只保留一个。',
    'Keep each property once per object.',
  ],
  FIELDS: [
    '对象含未知、缺少或无效字段。',
    'Unexpected, missing or invalid field.',
    '检查 field 指向的对象，只传允许的数据属性。',
    'Check the object at field and use only supported data properties.',
  ],
  ARRAY: [
    '列表格式或长度不符。',
    'Invalid list shape or length.',
    '检查条目数和空缺索引。',
    'Check the number of entries and remove array holes.',
  ],
  ENUM: [
    '选项值超出允许范围。',
    'Unsupported option.',
    '使用当前类型列出的值。',
    'Use a value from the current type.',
  ],
  ID: [
    '发布方或包标识不合法。',
    'Invalid publisher or pack ID.',
    '检查标识格式和保留名称。',
    'Check identifier format and reserved names.',
  ],
  VERSION: [
    '内容版本格式不正确。',
    'Invalid content version.',
    '使用三段数字版本，例如 1.0.0。',
    'Use a three-part numeric version such as 1.0.0.',
  ],
  TEXT: [
    '显示文本不符合字符、长度或语言要求。',
    'Invalid display characters, length or language pair.',
    '按字段限制修正文本和双语名称。',
    'Correct the field text and bilingual names.',
  ],
  REQUIRED: [
    '读取器不认识某个必需能力。',
    'A required capability is unknown.',
    '升级读取器，或请作者导出兼容版本。',
    'Upgrade the reader or request a compatible export.',
  ],
  CAPABILITY: [
    '功能声明缺失、重复或与资源不符。',
    'Capability declarations are missing, duplicated or inconsistent.',
    '核对 required、optional 与实际资源。',
    'Compare required and optional capabilities with the actual assets.',
  ],
  SLOTS: [
    '立绘或动作的资源槽与声明不一致。',
    'Asset slots disagree with the declared features.',
    '检查两种比例的配对资源及其依赖。',
    'Check paired assets for both variants and their dependencies.',
  ],
  COLOR: [
    '色值格式无效。',
    'Invalid colour format.',
    '使用六位十六进制颜色 #RRGGBB。',
    'Use six-digit hexadecimal colours in #RRGGBB form.',
  ],
  CONTRAST: [
    '色对对比度不足。',
    'Insufficient colour contrast.',
    '调整对应前景和底色，普通文字至少 4.5∶1，焦点至少 3∶1。',
    'Adjust both colours. Meet 4.5:1 for normal text and 3:1 for focus.',
  ],
  POLARITY: [
    '正文亮暗方向与模式不匹配。',
    'Text polarity does not match the mode.',
    '浅色模式用深字，深色模式用浅字。',
    'Use darker text for light mode and lighter text for dark mode.',
  ],
  VIVID_PAIR: [
    '高饱和红蓝色搭配影响阅读。',
    'Saturated red and blue compete for attention.',
    '降低饱和度，检查实际文字与背景。',
    'Reduce saturation and inspect the rendered text and background.',
  ],
  RADIUS: [
    '基础圆角超出范围。',
    'Radius is outside the supported range.',
    '使用 2 至 20 的整数像素值。',
    'Use an integer between 2 and 20 pixels.',
  ],
  DIMENSIONS: [
    '图像或动作尺寸不合规。',
    'Invalid image or clip dimensions.',
    '核对当前读取器的宽、高和像素预算。',
    'Check width, height and total pixels against the reader limits.',
  ],
  PIXELS: [
    '像素数据不符合声明。',
    'Invalid pixel data.',
    '核对 RGBA 通道和字节长度。',
    'Check RGBA channels and byte length.',
  ],
  TRANSPARENT: [
    '立绘或动作帧完全透明。',
    'A portrait or frame is fully transparent.',
    '检查每一帧都有可见内容。',
    'Verify that every frame has visible content.',
  ],
  MOTION_IDLE: [
    '动作轨道缺少待机片段。',
    'A motion track is missing its idle clip.',
    '给每条轨道提供 idle，或移除空轨道。',
    'Provide idle for every track or remove empty tracks.',
  ],
  MOTION_TIMING: [
    '动作帧数或帧率不合规。',
    'Invalid frame count or playback rate.',
    '按动作限制调整 frames 和 fps。',
    'Adjust frames and fps to the clip limits.',
  ],
  MOTION_PALETTE: [
    '动作调色板结构不合法。',
    'Invalid motion palette.',
    '核对调色板格式和透明色项。',
    'Check palette layout and the transparent entry.',
  ],
  MOTION_INDICES: [
    '索引帧数据长度不正确。',
    'Invalid indexed frame data.',
    '核对帧数、宽高与索引数据。',
    'Check frame count, dimensions and indices.',
  ],
}
const collectionErrors: Record<CharacterCollectionErrorCode, Advice> = {
  STORAGE_UNAVAILABLE: [
    '本地存储不可用。',
    'Storage is unavailable.',
    '检查浏览器权限和可用空间，保留原件再重读。',
    'Check permissions and free space. Keep the original file and retry reading.',
  ],
  STORAGE_INVALID: [
    '存储选项或本地目录无效。',
    'Invalid storage options or catalog.',
    '核对存储选项。仅从内存集合转存，目录损坏时保留原件并检查备份。',
    'Check the storage options. Transfer only from memory. For an invalid catalog, preserve the originals and check backups.',
  ],
  BROWSER_CONFLICT: [
    '浏览器已有不同的角色包、备份或搭配，未覆盖。',
    'The browser already holds different packs, backups or selections. Nothing was replaced.',
    '保留当前页面，可先导出本次使用的包，再单独核对浏览器中的记录。',
    'Keep this page open. Export the session packs and review the browser collection separately.',
  ],
  LIMIT: [
    '本地仓库或待处理数据达到限制。',
    'A collection or pending input limit was reached.',
    '等待当前操作完成，核对总容量和包数。',
    'Wait for current work to finish and check collection size and count.',
  ],
  STALE: [
    '预览之后内容或所选版本已变。',
    'Content or selection changed since preview.',
    '重新读取、预览，再请用户确认。',
    'Reload the catalog and preview again before asking for confirmation.',
  ],
  VERSION_CONFLICT: [
    '同一版本已有不同内容。',
    'The installed version has different bytes.',
    '核对来源和摘要，请作者发布新版本。',
    'Compare source and digest. Request a new release from the author.',
  ],
  DOWNGRADE: [
    '安装目标早于已装版本。',
    'The requested version is older than the installed one.',
    '检查是否有可回退版本，向用户确认。',
    'Check whether rollback is available and ask before reverting.',
  ],
  NOT_FOUND: [
    '请求的记录不存在。',
    'The requested record is missing.',
    '重新读取清单并核对 publisher/id。',
    'Reload the list and verify publisher/id.',
  ],
  NO_COMPANION: [
    '所选包没有可用桌宠。',
    'This pack has no usable companion.',
    '改为仅配色、关闭桌宠或选择另一份立绘。',
    'Use colours only, disable the companion or choose another skin.',
  ],
  NO_ROLLBACK: [
    '没有可用的上一版本。',
    'There is no usable previous version.',
    '保留当前版本，核实其他备份。',
    'Keep the current version and verify other backups.',
  ],
  REVOKED: [
    '该摘要已被宿主停用。',
    'The host has revoked this digest.',
    '停止应用，向发布方取得获准的新版本。',
    'Stop activation and request an approved release.',
  ],
  CLOSED: [
    '本地集合已关闭。',
    'The collection is closed.',
    '由宿主为新会话重新创建集合。',
    'Create a collection for the new session.',
  ],
}
const directoryErrors: Record<string, Advice> = {
  CANCELLED: [
    '本次预览已取消。',
    'The preview was cancelled.',
    '保留原主题，等待用户再次操作。',
    'Keep the current theme and wait for another request.',
  ],
  DIRECTORY_ENTRY: [
    '目录条目或超时配置不合法。',
    'Invalid catalog entry or timeout.',
    '核对固定版本、字节数、指纹和超时时间。',
    'Check release, bytes, fingerprint and timeout.',
  ],
  DIRECTORY_CONTEXT: [
    '当前环境不支持同源目录预览。',
    'The current origin cannot preview catalog files.',
    '检查安全上下文与同源部署。',
    'Check secure context and same-origin hosting.',
  ],
  DIRECTORY_UNAVAILABLE: [
    '站点未提供可用的包文件。',
    'Pack unavailable from this site.',
    '核对部署和响应状态，保留现有主题。',
    'Check deployment and response status. Keep the current theme.',
  ],
  DIRECTORY_LENGTH: [
    '下载长度和目录记录不同。',
    'Downloaded size differs from the catalog.',
    '停止导入并核对目录与文件。',
    'Stop the import and compare the catalog with the file.',
  ],
  DIRECTORY_TIMEOUT: [
    '读取目录文件超时。',
    'Catalog download timed out.',
    '检查网络，在用户要求时重试预览。',
    'Check connectivity. Retry the preview on request.',
  ],
  DIRECTORY_CHANGED: [
    '下载内容与固定版本不一致。',
    'Downloaded content does not match the pinned release.',
    '停止安装，重新核实目录和摘要。',
    'Stop installation and verify the catalog and digest.',
  ],
}
export const characterErrors = Object.entries({
  file: fileErrors,
  collection: collectionErrors,
  directory: directoryErrors,
}).flatMap(([source, entries]) =>
  Object.entries(entries).map(([code, [descZh, descEn, recoveryZh, recoveryEn]]) => ({
    code,
    source,
    descZh,
    descEn,
    recoveryZh,
    recoveryEn,
  })),
)

export const characterDocs = {
  guides: { 'zh-CN': 'zh-CN/characters.md', 'en-US': 'en-US/characters.md' },
  errors: 'character-errors.json',
  maxPackBytes: MAX_PACK_BYTES,
}

export const characterExample = `import { ThemeProvider, DeskCompanion } from '@loie-ui/react'
import { createCharacterCollection, type CharacterCollection } from '@loie-ui/characters/collection'
import { themeFromManifest, toCharacterSkin } from '@loie-ui/characters/theme'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function createLibrary(accountNamespace: string) {
  return createCharacterCollection({ storage: 'memory', namespace: accountNamespace })
}

export async function prepareInstall(library: CharacterCollection, file: File) {
  const preview = await library.inspectFile(file)
  const { items, unavailable } = await library.catalog()
  if (unavailable.some(item => item.key === preview.key)) {
    throw new Error('Review the unavailable copy first')
  }
  const previous = items.find(item => item.key === preview.key)
  return {
    key: preview.key,
    version: preview.content.manifest.version,
    warnings: preview.content.warnings,
    fingerprint: preview.fingerprint,
    confirm: () => library.install(preview.bytes, {
      expectedFingerprint: preview.fingerprint,
      expectedCurrent: previous?.fingerprint ?? null,
      apply: true
    })
  }
}

type Look = Awaited<ReturnType<CharacterCollection['current']>>
export function Workspace({look, children}: {look: Look, children: React.ReactNode}) {
  const pack = look.manifest && themeFromManifest(look.manifest)
  const skin = look.companion && toCharacterSkin(look.companion.content)
  return <ThemeProvider pack={pack}>
    {children}
    {skin && <DeskCompanion skin={skin} />}
  </ThemeProvider>
}`

export function characterGuide(zh: boolean) {
  const t = (cn: string, en: string) => (zh ? cn : en)
  const tick = String.fromCharCode(96)
  const code = (v: string) => tick + v + tick
  const fence = tick.repeat(3)
  return [
    '# ' + t('导入角色包与处理错误', 'Import character packs and recover from errors'),
    t(
      '在已有 React 工程另外安装匹配版本的 @loie-ui/characters。只用内置主题时不必安装。角色包只携带外观和素材，不能改变交互、权限或业务数据。',
      'Add a compatible @loie-ui/characters package to the React project. Built-in themes work without it. A pack supplies visuals and assets. Keep interactions, permissions and business data in the host.',
    ),
    t(
      '需要现成的换装界面时，请直接使用可选的 [CharacterWardrobe](./wardrobe.md)。以下示例适用于自行设计界面的应用。',
      'Use the optional [CharacterWardrobe](./wardrobe.md) for a ready-made interface. The following example is for apps building their own controls.',
    ),
    t('## 从预览到应用', '## Preview and apply'),
    t(
      '1. 为当前会话创建一次集合。将用户选择的 .aur（最多 16 MiB）交给 prepareInstall。先显示返回的身份、版本、指纹和兼容警告。不要把文件内容转成 CSS、React 属性或可执行代码。',
      '1. Create one collection per session. Pass a user-selected .aur file (up to 16 MiB) to prepareInstall. Display identity, version, fingerprint and compatibility warnings. Never interpret pack bytes as CSS, React props or executable code.',
    ),
    t(
      '2. 用户明确确认后调用返回的 confirm()，然后用 await library.current() 取得 look。安装失败时保留当前界面。若安装已成功而重读失败，只重读，不重复安装。',
      '2. Invoke the returned confirm() on explicit confirmation, then read look with await library.current(). Keep the existing UI on failure. If installation succeeded but reading failed, retry the read only.',
    ),
    t(
      '3. 把 look 传给 Workspace，保留原工作区和草稿。不用包 ID 做应用的 key。桌宠可以跟随、独立选择或关闭，只有配色时不会挂载。卸载时调用 library.close()。',
      '3. Pass look to Workspace without replacing the existing workspace or its drafts. Keep the app key stable. A companion can follow, be selected independently or stay off. Colour-only packs mount no pet. Call library.close() when the owner unmounts.',
    ),
    fence + 'tsx\n' + characterExample + '\n' + fence,
    t('## 保留本次搭配', '## Keep this session’s look'),
    t(
      '内存集合刷新后丢弃。用宿主分配的独立账户命名空间创建集合。用户选择本机保存后，调用 `const saved = await library.saveToBrowser()` 一次写入已装包、回退副本和搭配。若还要同时安装已确认的候选，把 bytes、apply、expectedFingerprint 和 expectedCurrent 一起传入 saveToBrowser，省去单独的 install。浏览器已有不同内容时保留两边，由用户决定如何处理。',
      'Memory collections are lost on reload. Use a separate host-assigned namespace per account. On explicit consent, call `const saved = await library.saveToBrowser()` to save the installed packs, backups and selection together. To include a confirmed preview in this transaction, pass bytes, apply, expectedFingerprint and expectedCurrent to saveToBrowser and skip the separate install. If the browser collection differs, keep both and let the user choose.',
    ),
    t(
      '写入后调用 `await saved.view()` 同时取得 current 和 catalog。读取成功再切换集合并关闭原内存集合。读取失败时保留本页，只重试读取。是否自动恢复由宿主记录。下次用相同命名空间和 indexeddb 打开，播放动作需重新同意。已装列表没读到时显示“暂时读不到”，不可直接当成空列表。',
      'After saving, call `await saved.view()` for current and catalog from one revision. Switch collections and close the original only after a successful read. If it fails, keep this page and retry only the read. The host remembers whether to restore the collection with the same namespace and indexeddb on reload. Ask again before playing motion. Report an unreadable catalog separately from an empty one.',
    ),
    t(
      '仅当记录的 `canRollback` 为真且有 `previousFingerprint` 时提供回退。显示在用版本和备份版本，同时记下这条记录的身份和两个指纹。用户确认后，用刚才记下的值调用 `rollback(key, fingerprint, previousFingerprint)`。遇到 `STALE` 时，重新读取并请用户再次确认。',
      'Offer restore only when the record has both `canRollback` and `previousFingerprint`. Show the active and backup versions and capture the key and both digests from that record. After confirmation, call `rollback(key, fingerprint, previousFingerprint)` with those captured values. On `STALE`, refresh and ask for confirmation again.',
    ),
    t(
      '只读解析可用 decodeCharacterPack。已审查的同源目录可用 @loie-ui/characters/directory 的 previewDirectoryRelease。指纹可用于比对内容，不能证明作者身份或许可。',
      'For parsing alone, use decodeCharacterPack. For reviewed entries on the same origin, use previewDirectoryRelease from @loie-ui/characters/directory. A digest identifies content. Verify the publisher and licence separately.',
    ),
    t('## 错误与恢复', '## Errors and recovery'),
    t(
      '按异常的 code 选择提示。CharacterPackError 还提供 field。对用户展示原因与下一步，把原始错误码留在诊断详情。未知错误保留当前工作区，并提示用户核对来源和版本。',
      'Choose a message by error.code. CharacterPackError also provides field. Show the cause and next step to users. Keep raw codes in diagnostics. On unknown errors, preserve the workspace and ask the user to check the source and version.',
    ),
    '[character-errors.json](../character-errors.json) · [ThemeProvider](./ThemeProvider.md) · [DeskCompanion](./DeskCompanion.md)',
    ...(['file', 'collection', 'directory'] as const).map((source, i) =>
      [
        '### ' +
          t(
            ['文件与配色', '本地集合', '同源目录'][i],
            ['File and palette', 'Local collection', 'Same-origin catalog'][i],
          ),
        '',
        t('| 错误码 | 原因 | 如何处理 |', '| Code | Cause | Recovery |'),
        '| --- | --- | --- |',
        ...characterErrors
          .filter((e) => e.source === source)
          .map(
            (e) =>
              '| ' +
              code(e.code) +
              ' | ' +
              t(e.descZh, e.descEn) +
              ' | ' +
              t(e.recoveryZh, e.recoveryEn) +
              ' |',
          ),
      ].join('\n'),
    ),
  ].join('\n\n')
}
