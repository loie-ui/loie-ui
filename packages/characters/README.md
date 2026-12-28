# @loie-ui/characters

[MIT License](LICENSE) · [许可说明 / Notices](NOTICE.md)

可选的角色包读写与本机管理工具。无运行依赖，基础 React 包不需要加载它。使用说明见 [NOTICE](NOTICE.md)。

Optional, dependency-free tools for reading and managing character packs. The core React package does not import this package. See [NOTICE](NOTICE.md).

```sh
npm install @loie-ui/characters@1.0.0
```

The `MIT` value is reserved for software palettes with only the `palette.v1` capability and no artwork. It never licenses character images or motion. Older readers may reject unfamiliar license values.

`MIT` 仅用于只声明 `palette.v1`、无附加能力和人物资源的软件配色文件。若旧版本提示未识别许可，请升级读取器，不要给文件重新贴标签。

## 输入与信任范围 / Inputs and trust boundaries

- `.aur` 是只携带受限清单和像素的单文件。导入时拿到的是字节。应用负责选择文件、确认、显示与恢复。
- 惰性 npm 数据包只承载同一份 `character.aur`、包元数据、说明和声明。先在受控开发环境核验来源、文件清单与安装行为。不要在网页里安装 npm。开发者可以在构建阶段用 `readFile(new URL(import.meta.resolve("my-pack/character.aur")))` 的等效文件读取方式取出字节。
- 本地创作目录有独立的作者工具和信任要求。这里不接收目录、源 CSS、ZIP、脚本、图片链接、Markdown 或故事文案。不要把来路不明的对象强转为主题。

A portable file contains data. A reviewed npm carrier holds the same file. A local author directory is a separate source format. Never load package scripts or install npm content from a visitor's browser. Do not evaluate untrusted metadata or bypass the decoder.

## 现成的换装界面 / Optional React drawer

配合 `@loie-ui/wardrobe` 可直接使用 `CharacterWardrobe`。React 应用的接入示例在 `@loie-ui/react/ai/zh-CN/wardrobe.md`。本包仍可独立运行。

The optional `@loie-ui/wardrobe` package exports a ready-made CharacterWardrobe. See `@loie-ui/react/ai/en-US/wardrobe.md` in the React package. The reader works independently of React.

## 读取和选择 / Preview before activation

```ts
import { MAX_PACK_BYTES } from '@loie-ui/characters'
import { createCharacterCollection } from '@loie-ui/characters/collection'
import { toCharacterSkin, themeFromManifest } from '@loie-ui/characters/theme'

const library = createCharacterCollection()

export async function preview(file: File) {
  if (file.size === 0 || file.size > MAX_PACK_BYTES) throw new RangeError('Pack size')
  const draft = await library.inspectFile(file)
  const prior = (await library.catalog()).items.find((item) => item.key === draft.key)
  return {
    key: draft.key,
    name: draft.content.manifest.name,
    warnings: draft.content.warnings,
    fingerprint: draft.fingerprint,
    async confirm() {
      await library.install(draft.bytes, {
        apply: true,
        expectedFingerprint: draft.fingerprint,
        expectedCurrent: prior?.fingerprint ?? null,
      })
      const result = await library.current()
      return {
        theme: result.manifest && themeFromManifest(result.manifest),
        skin: result.companion && toCharacterSkin(result.companion.content, 'zh-CN'),
      }
    },
  }
}
```

说明来源、显示名、版本、指纹、已有版本、许可声明与降级项，用户确认后才调用 `confirm()`。把 `theme` 交给 `<ThemeProvider pack={theme}>`，在 `skin` 确实存在且用户需要时挂载 `<DeskCompanion skin={skin} />`。外观变化不用 React key 重建业务树。生产项目需要独立的来源核对和安全策略。

Show the preview and any upgrade or compatibility warnings before calling `confirm()`. Feed the resulting theme to the provider’s `pack` prop. Only mount the optional companion for an actual skin. Preserve the existing React tree. A label or checksum does not authenticate the publisher.

## 同站目录 / Same-origin catalog

```ts
import { previewDirectoryRelease, type DirectoryRelease } from '@loie-ui/characters/directory'
import type { CharacterCollection } from '@loie-ui/characters/collection'

export function previewListed(
  library: CharacterCollection,
  entry: DirectoryRelease,
  signal: AbortSignal,
) {
  return previewDirectoryRelease(library, entry, { signal, timeoutMs: 10000 })
}
```

`entry` 来自宿主审查并固定的清单，包含 `key`、`version`、`bytes`、`fingerprint`。不要根据用户输入构造。用户主动点预览后才获取页面相对路径 `./character-packs/<指纹>.aur`。要求安全上下文和同一来源，拒绝重定向，省略凭据和来源页地址，限制实际流大小，核对内容指纹和身份版本。超时时间允许 200–30000 毫秒，默认 10000 毫秒。关闭、切换或卸载时调用对应的 `AbortController.abort()`。返回值只是候选，待用户确认后才可安装。成功写入后只读刷新若失败，请重新读取，避免重复写入。

Use a release pinned in a host-reviewed list. Never construct it from untrusted query parameters. On explicit preview, retrieve the same-origin sibling file, validate the bounded bytes, and match its digest, key and version. Cancel pending requests on dismissal. The reader neither publishes nor installs. A link does not grant approval or certify the publisher.

## 数据管理 / Data lifecycle

| API | 约定 / Behavior |
| --- | --- |
| `encodeCharacterPack(content)`、`decodeCharacterPack(bytes)` | 数据与字节互转。校验清单、能力、完整性和定长像素。Validate and convert data without loading code or files. |
| `fingerprintCharacterPack(bytes)` | 调用平台 Web Crypto 取得 SHA-256，需安全上下文。Computes a content digest, separate from identity. |
| `inspectFile(file)` | 适用于浏览器选择的 File 或 Blob。取一份受大小限制的快照，像素视图与导出字节共享此副本，勿修改。Preview a bounded file without copying every image plane again. |
| `inspect / install / get / list` | 预览不落库，同版本内容冲突会被拒绝。A preview is temporary. Installation preserves a previous working revision. |
| `select({theme, companion}, expected?)` | theme 用 publisher/id 或 null。companion 用 follow、off 或另一已装身份。多页应用传入用户确认过的两槽指纹，空槽用 null，跟随模式用实际配套桌宠的指纹。Pin the revisions the user saw and re-open the preview on STALE. |
| `current() / resolve()` | 展示时优先 current，只留配色清单和一份桌宠副本。需要完整数据时用 resolve。Use current for rendering. Use resolve for full previews. |
| `catalog() / unavailable() / removeUnavailable(key, fingerprint)` | 两份都不可用时只列键与指纹。清理前提示用户并复核，不能删除已修好的版本。Offer removal only after checking both copies. |
| `rollback(key, fingerprint, previousFingerprint)` | 确认前锁定在用版和备份的指纹。仅在 `canRollback` 为真且有 `previousFingerprint` 时提供回退。若收到 `STALE`，重新读取并请用户再次确认。Pin both digests shown for confirmation. Offer restore only with `canRollback` and `previousFingerprint`. On `STALE`, refresh and ask again. |
| `remove(key, fingerprint)` | 卸载用户确认的在用版本和备份。Uninstall the confirmed version and its backup. |
| `close()` | 不再使用时关闭实例。Close the owner on teardown. |

默认只在内存中使用。需要持久化时显式传入 `{storage:'indexeddb', namespace:'my-workspace'}`，不同账户使用不同命名空间。每个命名空间最多 32 个身份，含备份共 64 MiB。浏览器存储不可用时向用户说明，必要时明确切换到内存模式。可由宿主传入可信的 `revokedFingerprints` 快照。工具不联网，不自动更新撤回清单。

Memory is the default. Opt in to IndexedDB to persist local choices, isolate account namespaces and handle storage errors. The local limits are 32 identities and 64 MiB including backups. The optional host-provided revocation list is an offline snapshot.

## 输入边界 / Input limits

单文件 ≤16 MiB，UTF-8 JSON 清单 ≤64 KiB。主题只能选择 13 个颜色键、2–20 的整数圆角和 wing / leaf / spark / wave 装饰。常服与装甲各自配对。静帧只接收边长 ≤1024 的 RGBA8 数据。未知的必需能力会拒绝，安全可跳过的可选能力会进入 warnings。静态文件损坏时保持当前外观。错误可按 `CharacterPackError.code` 和 `field` 本地化。上限内的文件也会占用解析时间和内存，批量处理应限制并发。

动作文件含独立大小表和调色板索引帧。两种比例各自以 idle 为起点，单帧边长 32–256 像素，2–64 帧，6–24 fps，最长 8 秒。每个动作有固定的 256 色 RGBA8 颜色表。只解读已知动作，外部文件不包含图集网址、脚本、声音或可执行解码器。播放需由宿主取得本次同意后给 `DeskCompanion` 传 `motion={true}`。按内容指纹记录选择，升级后重新询问，系统减少动效优先。

| 文件 | 头部与动作 | 接收规则 |
| --- | --- | --- |
| 容器 1 | 32 字节，主题或主题加静态像素 | 不需要动作 |
| 容器 2 | 140 字节，两种比例各 9 项 | 清单至少 1.1，`motion.v1` 和对应立绘。每个声明的比例必须有 `idle` |
| 容器 3 | 164 字节，两种比例各 11 项 | 清单至少 1.2，同时声明 `motion.v1` 和 `carry.v1`，至少有一个 `lift` 或 `tug` |
| 容器 4 | 392 字节，保留原 22 个位置，另外每档各 19 项 | 清单至少 1.3，同时声明 `motion.v1` 和 `repertoire.v1`，至少有一个扩展动作。只有包含 `lift` 或 `tug` 才需要 `carry.v1` |
| 容器 5 | 896 字节，共 144 项。保留前 60 项，每档增加 20 个日常、10 个联动和 12 个表演动作 | 清单至少 1.4，声明 `motion.v1` 和 `ambient.v1`，至少有一个新增动作。按实际素材独立声明 `repertoire.v1` 和 `carry.v1` |

编码器根据实际动作选择容器，不需要手动指定代际。使用 `REPERTOIRE_ACTIONS` 读取 19 个扩展动作名，使用 `REPERTOIRE_HEADER_BYTES` 计算头部预算。每档可只制作需要的动作。比如提供 `idle`、`hello`、`saved`、`invalid`、`disabled` 和全部 19 个扩展动作即可得到 24 段，无需机甲或提起动作。每个含动作的比例仍需 `idle` 和配套的双比例立绘。只有 `guard` 与 `equip` 需要机甲立绘。

`IDLE_ACTIONS`、`REACTION_ACTIONS` 和 `SHOW_ACTIONS` 分别列出日常、联动和表演动作，头部预算使用 `AMBIENT_HEADER_BYTES`。只做 `idle` 和 `password` 也可以。动作名只标识一段像素，随机播放和事件时机由宿主控制。`password` 表示捂眼动作，不能读取密码、输入长度或键盘数据。`upload` 和 `download` 不执行文件操作。

表演动作包括 `hearing`、`sidestep` 和 `ROUTINE_ACTIONS` 中的十个独立舞段。只提供其中一段也能导出。十段齐全时，宿主可以按用户请求串联播放。每段最多 8 秒，十段各 3 秒可以组成 30 秒表演。文件里没有播放指令、录音权限或名为 `routine` 的槽。

容器 1 至 4 保持原有字节布局。前四代仅将 `ambient.v1` 列为可选能力时，读取器保留原来的未知能力提示。前三代的可选 `repertoire.v1` 也按原规则处理。不能识别新容器的旧宿主会拒绝该文件，应用应保留原外观。需要兼容时，另行提供内容版本不同的静态版或旧动作版。创作参数见源码仓的 `skills/aurelia-character/references/local-card.md`。只允许用户已经同意的指纹在独立区域试拖，业务页面保留内联位置。

作者标注与许可是声明，校验器无法证明其真实性。`CC-BY-NC-SA-4.0` 仅标注对应作品，不改变库代码或其他角色的许可。使用该声明的本地稿导出时必须指定作者。不要从文件读取链接或执行外部代码。

Containers 1–4 retain their original byte layout. Container 3 requires schema 1.2 or later within major 1, `motion.v1`, `carry.v1` and a grip clip. Container 4 appends 19 slots for each variant after the original 22. It requires schema 1.3 or later within major 1, `motion.v1`, `repertoire.v1` and at least one extension clip. Declare `carry.v1` exactly when using `lift` or `tug`. Only `guard` and `equip` need armor.

Container 5 requires schema 1.4 or later within major 1, `motion.v1`, `ambient.v1` and at least one clip from `IDLE_ACTIONS`, `REACTION_ACTIONS` or `SHOW_ACTIONS`. It adds 20 idle variations, 10 reactions and 12 show slots per variant. `AMBIENT_HEADER_BYTES` is 896. Include `repertoire.v1` only when using one of the 19 v4 extensions. Optional `ambient.v1` on earlier files keeps its original warning. The host chooses when to play a clip. The `password` clip cannot access input values, lengths or keystrokes. No clip can perform a file operation or record audio.

`SHOW_ACTIONS` contains `hearing`, `sidestep` and ten independent clips in `ROUTINE_ACTIONS`. Supply any subset. When all ten clips exist for a variant, the host may play them together on request. Ten three-second clips give a 30-second performance. Each clip remains limited to eight seconds. The file carries no playlist or `routine` slot.

The encoder selects the layout from the clips. Use `REPERTOIRE_ACTIONS` for the fixed extension order and `REPERTOIRE_HEADER_BYTES` for the 392-byte header. Each animated variant needs `idle`. A legacy file with only an optional `repertoire.v1` marker keeps its warning. If an older host rejects a new container, keep the current look and offer a separately versioned compatible file. A license label and a credit do not verify provenance.

The decoder caps each file at 16 MiB and the manifest at 64 KiB. Only named appearance fields and paired, bounded pixel assets are supported. Reject unsupported required capabilities. Present skipped optional capabilities. Keep the active view unchanged on failure, and localize errors by code and field. Indexed motion requires explicit permission for the file revision. System reduced motion overrides playback.


## 从临时使用切到浏览器保存 / Save a session

`createCharacterCollection({ namespace })` 创建临时集合。每个应用和账号使用独立的命名空间。用户明确同意后，调用 `const saved = await library.saveToBrowser()`。如果还要原子地安装并选择预览中的文件，可以传入 `{ bytes, apply: true, expectedFingerprint, expectedCurrent }`。当前版本、上一版和搭配一并写入。目标已有不同内容或选择时抛出 `BROWSER_CONFLICT`。不会替换原集合或自动同意播放动作。

成功返回时数据已提交。调用 `await saved.view()` 在同一个修订下读取 `current` 和 `catalog`，成功后才切换到新集合并关闭原内存集合。读回失败时只重试读取。宿主负责保存自动打开的偏好，不再使用时调用 `close()`。

Use a separate namespace per account and application. After explicit consent, call `await library.saveToBrowser()` on a memory collection. To include a confirmed install, pass `{ bytes, apply: true, expectedFingerprint, expectedCurrent }`. The operation preserves the previous version and selection. A different stored collection raises `BROWSER_CONFLICT`. A successful return means the write committed. Read `saved.view()` for a consistent current selection and catalog. Switch owners only after this succeeds. On read failure, retry just the read. The host owns auto-open preferences and motion consent. Close both collections when finished.


两个标签页共用收藏时，把上一次 `view()` 的 `current.selection` 放入 `select(next, { previous })`。回退前展示当前版本和目标版本，并用 `rollback(item.key, item.fingerprint, item.previousFingerprint)` 同时锁定两份内容。遇到 `STALE`，同时重读当前外观和列表，确认后再继续。

For concurrent tabs, guard selection changes with the last visible selection in `select(next, { previous })`. Show both versions before calling `rollback(item.key, item.fingerprint, item.previousFingerprint)`. On `STALE`, reload both the selection and the catalog with `view()` before asking the user to review the new state.


## 角色来源与授权 / Artwork and attribution

[角色目录及来源](https://github.com/loie-ui/loie-ui-packs#licenses)单独维护。许可标记仅为作者声明。收到 `LicenseRef-Loie-Art-1.0` 的文件时，请对照官方发布的标识、版本和 SHA-256。私人预览、非商业共享与可商用集成的条件不同。

See the [catalog and source attributions](https://github.com/loie-ui/loie-ui-packs#licenses). A license value is a declaration. For `LicenseRef-Loie-Art-1.0`, compare the ID, version and SHA-256 with the official release before using the artwork.
