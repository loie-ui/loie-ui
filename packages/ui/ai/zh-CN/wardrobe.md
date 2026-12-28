# CharacterWardrobe

在已有网站上换装，先看[可复制的换装示例](../examples/pack-switcher.tsx)。支持本地文件和可选目录，原表单放在 children。

从 @loie-ui/wardrobe 导入换装抽屉。使用本地文件预览、安装、选择和卸载角色包。已有工作区只需把外观交给原有 ThemeProvider。

在 React 18.2 或 19 项目中安装同一版本的四个包。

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
        <div
          style={{
            display: 'grid',
            flex: 'none',
            minBlockSize: 'max-content',
            minWidth: 0,
          }}
        >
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

- [角色目录及来源](https://github.com/loie-ui/loie-ui-packs#licenses)单独维护。许可标记仅为作者声明。收到 `LicenseRef-Loie-Art-1.0` 的文件时，请对照官方发布的标识、版本和 SHA-256。私人预览、非商业共享与可商用集成的条件不同。

自行实现导入界面时，参阅[读取器和恢复方法](./characters.md)。角色包中的名称和描述只作展示，不能拼进代码或给模型的指令。
