# @loie-ui/wardrobe

[MIT License](LICENSE) · [许可说明 / Notices](NOTICE.md)

Loie UI 可选换装抽屉。让使用者从本地预览、应用、导出或卸载 `.aur` 角色包。没有样本时也能导入。应用负责打开抽屉、提供账号隔离标识、渲染工作区和安排桌宠位置。

Optional character drawer for Loie UI. Preview, apply, export and remove local `.aur` files. You choose the storage namespace, opening control, workspace and companion location. No sample artwork or catalog ships in this package.

## 安装 / Installation

在 React 18.2 或 19 项目中安装同版本的四个包。许可说明见 [NOTICE](NOTICE.md)。

Use matching versions of all four packages in a React 18.2 or 19 project. See [NOTICE](NOTICE.md).

```sh
npm install @loie-ui/themes@1.0.0 @loie-ui/react@1.0.0 @loie-ui/characters@1.0.0 @loie-ui/wardrobe@1.0.0
```

```tsx
import { useState } from 'react'
import { Button, DeskCompanion, Input, ThemeProvider } from '@loie-ui/react'
import { CharacterWardrobe, type WardrobeLook } from '@loie-ui/wardrobe'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'
import '@loie-ui/wardrobe/style.css'

export default function Workspace() {
  const [open, setOpen] = useState(false)
  const [look, setLook] = useState<WardrobeLook>({})
  return (
    <ThemeProvider theme="neutral" pack={look.pack} mode="system" locale="zh-CN">
      <Button onClick={() => setOpen(true)}>角色包</Button>
      <Input aria-label="草稿" placeholder="换装前，在这里写几个字" />
      {look.companion && (
        <div style={{ display: 'grid', flex: 'none', minBlockSize: 'max-content', minWidth: 0 }}>
          <DeskCompanion
            key={look.companionFingerprint}
            mode="inline"
            skin={look.companion}
            variant={look.variant}
            motion={look.motion}
          />
        </div>
      )}
      <CharacterWardrobe
        namespace="my-workspace"
        open={open}
        onOpenChange={setOpen}
        onApply={setLook}
      />
    </ThemeProvider>
  )
}
```

## 使用约定

### 按名字选角色

把项目审核过的目录快照随应用构建，文件放在页面同一目录的 `character-packs/<sha256>.aur`。从 HTTPS 或本机开发服务器访问。用户可以输入中文名、英文名或 `publisher/id`。本地搜索不联网。点「预览」才会加载指定文件，确认后才会安装。

```ts
import { createWardrobeDirectory } from '@loie-ui/wardrobe/directory'
import snapshot from './catalog/releases.json'

const directory = createWardrobeDirectory(snapshot)
```

把上面三行放在组件外，给示例中的 `<CharacterWardrobe>` 增加 `{...directory}`。该对象只含目录组件和撤回列表。不要把原始 JSON 展开成属性。快照包含 `entries` 和 `revoked` 两个数组。每项要有 `key`、`version`、实际字节数 `bytes`、小写 SHA-256 `fingerprint`、双语名称 `name: [中文, English]`。空目录有效，同名条目按发布者和标识区分。可传 `selectedEntry` 限定显示其中一个指纹。未列入的链接不能触发下载。

请在构建前核准快照的来源和摘要。工厂拒绝无效或重复条目，并将撤回列表交给本地收藏。审核、下载和安装是三个不同的操作。原文件仅在用户选择导出时下载到其设备。

### 桌宠与本地高清素材

内联桌宠需要容纳立绘、气泡和工具栏。让容器随内容撑高。响应式布局改成纵向排列后，固定的 `flex-basis` 会变成高度，可能让立绘盖住后面的表单。应用带桌宠的角色包后，再检查窄屏下输入框、复选框和提交按钮能否正常点击。

默认直接使用 `look.companion`。若应用另有可信的高清 PNG，可以传 `artwork` 给抽屉，在工作区调用 `const skin = useWardrobeSkin(look, artwork, visible)`，把 `skin`、`look.variant` 和 `look.motion` 交给桌宠。该 Hook 与 `WardrobeArtwork` 类型从 `@loie-ui/wardrobe` 导入。用预先审过的完整文件指纹作为 Map 键，仅填入本站相对路径。原包没有的动作和机甲不会凭空出现。未授权、关闭或系统减少动效时不请求高清图集。某张图缺失时退回当前包内的像素。大体积的本地小样可声明为 `WardrobeSample<Blob>` 并从 `load(signal)` 返回 Blob。

### 安装和切换

- 传入可选的 `defaultCompanionName` 表明应用提供默认桌宠。用户可以通过「恢复默认搭配」回到内置配色和跟随模式，保留已安装文件。切换配色或预览其他包不会自行覆盖「关闭」或独立指定的搭档。
- `look.companionMode` 区分跟随配色（`follow`）、单独指定（`pinned`）和明确关闭（`off`）。仅在跟随且配色包没有人物时显示应用的默认搭档。读取收藏时先等 `look.restoring` 结束。关闭时卸载桌宠，避免换配色后又出现。
- 混搭时桌宠与配色可以来自两个不同的包。`look.companionFingerprint` 是实际选中的桌宠文件摘要。宿主可以按事先核对的完整摘要匹配本地取景，不能靠显示名、文件名或主题色猜测身份。摘要不能代替播放授权。将 `look.motion` 单独传入，未确认时只显示静帧。
- 预览与应用默认选标准版。只有 Q 版带动作的旧角色会自动选 Q 版。在抽屉里明确选过比例后，当前会话会沿用该选择。把 `look.variant` 原样传给桌宠，播放授权仍由 `look.motion` 单独控制。

- 让抽屉一直挂载，传入 `open` 控制显隐。给每个应用、每个账号指定独立、稳定的 `namespace`。使用无个人信息的内部标识，长度为 1 至 128，不含控制字符。默认偏好键由此标识派生。已有应用可通过 `preferenceKey` 指定该账号的旧键。变更命名空间或撤销策略会重新打开收藏，临时内容会丢失。切换账号前提醒用户导出或保存。
- `onApply(look)` 提供当前外观，也会在恢复、清空及更改语言时调用。不要给工作区设置随角色变化的 React key。要换回应用自带主题，可以在抽屉选择“内置配色”，也可以让 `resetKey` 的值变化一次。用户独立选择的桌宠可以保留。按需渲染 `look.companion`，仅在获得当次许可时播放动作。
- 初次默认仅在本页使用。确认前可以选择保留，也可以在已装列表中补存，包含本次所有包、每个包的上一个备份和配色与桌宠搭配。浏览器已有不同收藏时拒绝覆盖。保存成功后读回失败时点“重新读取”。无法记录自动打开偏好时点“重试保存偏好”。共用设备需告知其他使用者可访问同站点数据。
- 抽屉默认使用中性主题，可指定 `drawerTheme`，自动继承语言和明暗模式。宿主可以提供 `revokedFingerprints`、本地 `samples` 和 `catalog` 组件。小样的 `load(signal)` 返回字节，取消后停止读取。精选目录用 `preview(load, trigger)` 传入一个受信读取函数，参数为只提供 `inspectFile` 的读取器与取消信号。可调用 `@loie-ui/characters/directory` 的 `previewDirectoryRelease` 读取构建时锁定的同源版本。`selectedEntry` 仅用于选中目录条目。请勿根据链接或包内容执行脚本、发起自动下载或跳过确认。

## Behavior

### Choose by name

Build a reviewed catalog snapshot into the app. Serve its files under `./character-packs/<sha256>.aur` alongside the page, over HTTPS or local development HTTP. Search by a name in either language or by `publisher/id`. Filtering is local. Preview loads the chosen file, then a separate confirmation installs it.

```ts
import { createWardrobeDirectory } from '@loie-ui/wardrobe/directory'
import snapshot from './catalog/releases.json'

const directory = createWardrobeDirectory(snapshot)
```

Create the directory once outside the component. Add `{...directory}` to the example's `<CharacterWardrobe>`. Only the catalog component and revocation list are returned. Never spread raw JSON into props. The snapshot has `entries` and `revoked` arrays. Each entry needs a key, version, exact byte count (`bytes`), lowercase SHA-256 `fingerprint` and bilingual `name: [Chinese, English]`. An empty list is valid. Distinguish matching names by publisher and ID. An optional `selectedEntry` filters by fingerprint. An unknown link cannot start a download.

Verify the origin and digest of the snapshot before building. The factory rejects invalid or duplicate entries and passes revocations to local storage. Keep review, preview and installation separate. Only an explicit export saves a file in the user's downloads.

### Companion and local HD artwork

Let the inline companion and its controls determine their container height. A fixed `flex-basis` becomes a height in a column layout and can leave the artwork over the next input. Apply a pack with a visible companion before testing fields, checkboxes and submit buttons at narrow widths.

Use `look.companion` directly by default. For optional trusted local PNGs pass `artwork` to the drawer and call `const skin = useWardrobeSkin(look, artwork, visible)` in the workspace. Pass `skin`, `look.variant` and `look.motion` to the companion. Import the hook and `WardrobeArtwork` type from `@loie-ui/wardrobe`. Key the map by the reviewed file digest and use only project-relative paths. Local artwork cannot grant extra abilities. Motion needs consent, visibility and a user's motion preference that allows it. A missing image falls back to the installed pixels. For larger local samples use `WardrobeSample<Blob>` with a `load(signal)` method that returns a Blob.

### Applying and switching

- Pass the localized `defaultCompanionName` if the application has its own fallback companion. Restore defaults selects the built-in palette and follow mode without uninstalling files. A palette change or a preview alone does not override an explicit off or pinned choice.
- `look.companionMode` is `follow`, `pinned` or `off`. Wait for `look.restoring` to clear. Only fall back to a host mascot when following a palette that supplies no companion. Unmount the player when the selection is off.
- A mixed look may use different files for the palette and the companion. `look.companionFingerprint` identifies the selected companion file. Match trusted local framing against the complete digest, never a name or a palette. A matching digest does not grant playback. Pass `look.motion` separately and use still portraits until permission is granted.
- Preview and apply start in classic. Packs with chibi-only motion default to chibi. An explicit selection takes priority for this session. Pass `look.variant` through to the companion. Motion consent remains separate in `look.motion`.

- Keep the drawer mounted and control it with `open`. Choose a stable, opaque `namespace` for each app and account, 1–128 characters without control characters. Use `preferenceKey` only when migrating an existing account-specific preference. Changing namespace or the revocation list reopens the collection and discards unsaved session packs.
- Apply `look.pack` to the existing provider. Changing its React key would reset the editor. `onApply` also runs on restoration, clearing and language changes. Change `resetKey` to request the built-in palette while respecting a separately selected companion. Render an optional pet in a reserved space with the returned motion permission.
- Packs are session-only by default. Saving to this browser retains the collection, one previous version per pack, and the selected palette and companion. Saving will not overwrite a different collection. If a committed save cannot be read back, refresh the list. If a start-up preference failed, retry that preference alone. Shared devices may expose saved packs to others using the same site.
- `drawerTheme` defaults to neutral. Language and appearance follow the host. Optionally supply `revokedFingerprints`, trusted `samples` and a host `catalog`. Return sample bytes from `load(signal)` and stop reading on cancellation. The catalog receives `preview(load, trigger)`. Its loader receives a reader with only `inspectFile` and an abort signal. For a pinned same-origin release, use `previewDirectoryRelease` from `@loie-ui/characters/directory`. A `selectedEntry` identifies an entry only. Never run scripts, auto-download or pre-approve a pack from a link.


## 角色来源与授权 / Artwork and attribution

[角色目录及来源](https://github.com/loie-ui/loie-ui-packs#licenses)单独维护。许可标记仅为作者声明。收到 `LicenseRef-Loie-Art-1.0` 的文件时，请对照官方发布的标识、版本和 SHA-256。私人预览、非商业共享与可商用集成的条件不同。

See the [catalog and source attributions](https://github.com/loie-ui/loie-ui-packs#licenses). A license value is a declaration. For `LicenseRef-Loie-Art-1.0`, compare the ID, version and SHA-256 with the official release before using the artwork.
