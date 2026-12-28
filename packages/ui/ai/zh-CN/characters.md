# 导入角色包与处理错误

在已有 React 工程另外安装匹配版本的 @loie-ui/characters。只用内置主题时不必安装。角色包只携带外观和素材，不能改变交互、权限或业务数据。

需要现成的换装界面时，请直接使用可选的 [CharacterWardrobe](./wardrobe.md)。以下示例适用于自行设计界面的应用。

## 从预览到应用

1. 为当前会话创建一次集合。将用户选择的 .aur（最多 16 MiB）交给 prepareInstall。先显示返回的身份、版本、指纹和兼容警告。不要把文件内容转成 CSS、React 属性或可执行代码。

2. 用户明确确认后调用返回的 confirm()，然后用 await library.current() 取得 look。安装失败时保留当前界面。若安装已成功而重读失败，只重读，不重复安装。

3. 把 look 传给 Workspace，保留原工作区和草稿。不用包 ID 做应用的 key。桌宠可以跟随、独立选择或关闭，只有配色时不会挂载。卸载时调用 library.close()。

```tsx
import { ThemeProvider, DeskCompanion } from '@loie-ui/react'
import {
  createCharacterCollection,
  type CharacterCollection,
} from '@loie-ui/characters/collection'
import { themeFromManifest, toCharacterSkin } from '@loie-ui/characters/theme'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function createLibrary(accountNamespace: string) {
  return createCharacterCollection({ storage: 'memory', namespace: accountNamespace })
}

export async function prepareInstall(library: CharacterCollection, file: File) {
  const preview = await library.inspectFile(file)
  const { items, unavailable } = await library.catalog()
  if (unavailable.some((item) => item.key === preview.key)) {
    throw new Error('Review the unavailable copy first')
  }
  const previous = items.find((item) => item.key === preview.key)
  return {
    key: preview.key,
    version: preview.content.manifest.version,
    warnings: preview.content.warnings,
    fingerprint: preview.fingerprint,
    confirm: () =>
      library.install(preview.bytes, {
        expectedFingerprint: preview.fingerprint,
        expectedCurrent: previous?.fingerprint ?? null,
        apply: true,
      }),
  }
}

type Look = Awaited<ReturnType<CharacterCollection['current']>>
export function Workspace({ look, children }: { look: Look; children: React.ReactNode }) {
  const pack = look.manifest && themeFromManifest(look.manifest)
  const skin = look.companion && toCharacterSkin(look.companion.content)
  return (
    <ThemeProvider pack={pack}>
      {children}
      {skin && <DeskCompanion skin={skin} />}
    </ThemeProvider>
  )
}
```

## 保留本次搭配

内存集合刷新后丢弃。用宿主分配的独立账户命名空间创建集合。用户选择本机保存后，调用 `const saved = await library.saveToBrowser()` 一次写入已装包、回退副本和搭配。若还要同时安装已确认的候选，把 bytes、apply、expectedFingerprint 和 expectedCurrent 一起传入 saveToBrowser，省去单独的 install。浏览器已有不同内容时保留两边，由用户决定如何处理。

写入后调用 `await saved.view()` 同时取得 current 和 catalog。读取成功再切换集合并关闭原内存集合。读取失败时保留本页，只重试读取。是否自动恢复由宿主记录。下次用相同命名空间和 indexeddb 打开，播放动作需重新同意。已装列表没读到时显示“暂时读不到”，不可直接当成空列表。

仅当记录的 `canRollback` 为真且有 `previousFingerprint` 时提供回退。显示在用版本和备份版本，同时记下这条记录的身份和两个指纹。用户确认后，用刚才记下的值调用 `rollback(key, fingerprint, previousFingerprint)`。遇到 `STALE` 时，重新读取并请用户再次确认。

只读解析可用 decodeCharacterPack。已审查的同源目录可用 @loie-ui/characters/directory 的 previewDirectoryRelease。指纹可用于比对内容，不能证明作者身份或许可。

## 错误与恢复

按异常的 code 选择提示。CharacterPackError 还提供 field。对用户展示原因与下一步，把原始错误码留在诊断详情。未知错误保留当前工作区，并提示用户核对来源和版本。

[character-errors.json](../character-errors.json) · [ThemeProvider](./ThemeProvider.md) · [DeskCompanion](./DeskCompanion.md)

### 文件与配色

| 错误码 | 原因 | 如何处理 |
| --- | --- | --- |
| `MAGIC` | 文件头或容器版本无法识别。 | 确认选择了 .aur，并向作者核对适用的读取器版本。 |
| `FORMAT` | 清单格式标识不匹配。 | 使用兼容的角色包导出器重新导出。 |
| `SCHEMA` | 清单版本不支持当前内容。 | 检查读取器与所需功能对应的版本。 |
| `CHECKSUM` | 文件校验和不匹配。 | 停止导入，从可信来源重新获取文件。 |
| `LENGTH` | 文件被截断或含多余字节。 | 核对完整文件长度并重新下载。 |
| `SIZE` | 文件、清单或缓冲区超出允许范围。 | 单文件最多 16 MiB。减小资源并使用非共享缓冲区。 |
| `CRYPTO` | 当前环境无法完成摘要校验。 | 保留原文件，检查安全上下文和摘要能力。换站点后可能需要重新导入。 |
| `UTF8` | 清单不是有效的 UTF-8。 | 使用 UTF-8 重新导出。 |
| `JSON` | 清单中的 JSON 不合法或使用了不支持的值。 | 检查清单结构并重新导出。 |
| `DEPTH` | 清单嵌套层级过多。 | 按当前清单结构移除多余层级。 |
| `DUPLICATE` | 清单存在重复字段。 | 同一对象中每个字段只保留一个。 |
| `FIELDS` | 对象含未知、缺少或无效字段。 | 检查 field 指向的对象，只传允许的数据属性。 |
| `ARRAY` | 列表格式或长度不符。 | 检查条目数和空缺索引。 |
| `ENUM` | 选项值超出允许范围。 | 使用当前类型列出的值。 |
| `ID` | 发布方或包标识不合法。 | 检查标识格式和保留名称。 |
| `VERSION` | 内容版本格式不正确。 | 使用三段数字版本，例如 1.0.0。 |
| `TEXT` | 显示文本不符合字符、长度或语言要求。 | 按字段限制修正文本和双语名称。 |
| `REQUIRED` | 读取器不认识某个必需能力。 | 升级读取器，或请作者导出兼容版本。 |
| `CAPABILITY` | 功能声明缺失、重复或与资源不符。 | 核对 required、optional 与实际资源。 |
| `SLOTS` | 立绘或动作的资源槽与声明不一致。 | 检查两种比例的配对资源及其依赖。 |
| `COLOR` | 色值格式无效。 | 使用六位十六进制颜色 #RRGGBB。 |
| `CONTRAST` | 色对对比度不足。 | 调整对应前景和底色，普通文字至少 4.5∶1，焦点至少 3∶1。 |
| `POLARITY` | 正文亮暗方向与模式不匹配。 | 浅色模式用深字，深色模式用浅字。 |
| `VIVID_PAIR` | 高饱和红蓝色搭配影响阅读。 | 降低饱和度，检查实际文字与背景。 |
| `RADIUS` | 基础圆角超出范围。 | 使用 2 至 20 的整数像素值。 |
| `DIMENSIONS` | 图像或动作尺寸不合规。 | 核对当前读取器的宽、高和像素预算。 |
| `PIXELS` | 像素数据不符合声明。 | 核对 RGBA 通道和字节长度。 |
| `TRANSPARENT` | 立绘或动作帧完全透明。 | 检查每一帧都有可见内容。 |
| `MOTION_IDLE` | 动作轨道缺少待机片段。 | 给每条轨道提供 idle，或移除空轨道。 |
| `MOTION_TIMING` | 动作帧数或帧率不合规。 | 按动作限制调整 frames 和 fps。 |
| `MOTION_PALETTE` | 动作调色板结构不合法。 | 核对调色板格式和透明色项。 |
| `MOTION_INDICES` | 索引帧数据长度不正确。 | 核对帧数、宽高与索引数据。 |

### 本地集合

| 错误码 | 原因 | 如何处理 |
| --- | --- | --- |
| `STORAGE_UNAVAILABLE` | 本地存储不可用。 | 检查浏览器权限和可用空间，保留原件再重读。 |
| `STORAGE_INVALID` | 存储选项或本地目录无效。 | 核对存储选项。仅从内存集合转存，目录损坏时保留原件并检查备份。 |
| `BROWSER_CONFLICT` | 浏览器已有不同的角色包、备份或搭配，未覆盖。 | 保留当前页面，可先导出本次使用的包，再单独核对浏览器中的记录。 |
| `LIMIT` | 本地仓库或待处理数据达到限制。 | 等待当前操作完成，核对总容量和包数。 |
| `STALE` | 预览之后内容或所选版本已变。 | 重新读取、预览，再请用户确认。 |
| `VERSION_CONFLICT` | 同一版本已有不同内容。 | 核对来源和摘要，请作者发布新版本。 |
| `DOWNGRADE` | 安装目标早于已装版本。 | 检查是否有可回退版本，向用户确认。 |
| `NOT_FOUND` | 请求的记录不存在。 | 重新读取清单并核对 publisher/id。 |
| `NO_COMPANION` | 所选包没有可用桌宠。 | 改为仅配色、关闭桌宠或选择另一份立绘。 |
| `NO_ROLLBACK` | 没有可用的上一版本。 | 保留当前版本，核实其他备份。 |
| `REVOKED` | 该摘要已被宿主停用。 | 停止应用，向发布方取得获准的新版本。 |
| `CLOSED` | 本地集合已关闭。 | 由宿主为新会话重新创建集合。 |

### 同源目录

| 错误码 | 原因 | 如何处理 |
| --- | --- | --- |
| `CANCELLED` | 本次预览已取消。 | 保留原主题，等待用户再次操作。 |
| `DIRECTORY_ENTRY` | 目录条目或超时配置不合法。 | 核对固定版本、字节数、指纹和超时时间。 |
| `DIRECTORY_CONTEXT` | 当前环境不支持同源目录预览。 | 检查安全上下文与同源部署。 |
| `DIRECTORY_UNAVAILABLE` | 站点未提供可用的包文件。 | 核对部署和响应状态，保留现有主题。 |
| `DIRECTORY_LENGTH` | 下载长度和目录记录不同。 | 停止导入并核对目录与文件。 |
| `DIRECTORY_TIMEOUT` | 读取目录文件超时。 | 检查网络，在用户要求时重试预览。 |
| `DIRECTORY_CHANGED` | 下载内容与固定版本不一致。 | 停止安装，重新核实目录和摘要。 |
