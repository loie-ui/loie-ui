# DeskCompanion · 桌宠

默认在页内显示主题色图形。你可以传入已校验的 skin，或提供自己有权使用的本地图集 actionSet。悬浮需显式设置 mode="floating"。像素包播放动作需要用户对当前版本单独确认。

## 使用示例

```tsx
import { ThemeProvider, DeskCompanion } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <DeskCompanion />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `variant` | `CompanionVariant` | 否 | 标准版，兼容只有 Q 版动作的旧皮肤 | 省略时优先标准版。只有 Q 版含可用动作的旧皮肤沿用 Q 版。显式选择始终优先。 |
| `mode` | `"inline" \| "floating"` | 否 | `'inline'` | 随内容排版或显式悬浮。拖动和贴边仅适用于悬浮模式。 |
| `dragEffect` | `CompanionDragEffect` | 否 | `'auto'` | 悬浮拖动时的握持姿态。auto 左侧牵手、右侧提袖，缺姿态时仍能移动。 |
| `skin` | `CompanionSkin \| CompanionPixelSkin` | 否 | 内置星点 | 受信任的本地 PNG 资源或宿主已校验的像素皮肤。 |
| `motion` | `boolean` | 否 | 像素皮肤关闭，内置和 PNG 开启，遵守减少动态偏好 | 像素皮肤显式开启后才播放动作。系统减少动态效果始终优先。 |
| `actionSet` | `Partial<Record<CompanionVariant, Readonly<Record<string, CompanionAtlas>>>>` | 否 | — | 内置角色按比例选择的本地图集。只接收受信的相对路径。传入 skin 时忽略，外来包只能使用自身动作。 |
| `action` | `CompanionAction` | 否 | — | 点播一次动作，传 name 和 requestId。同一动作再次播放时换一个 requestId。普通重渲染不会重头播放。 |
| `onActionEnd` | `((result: CompanionActionResult) => void)` | 否 | — | 点播完成、被打断或资源不可用时返回 name、requestId 和 status。卸载不再通知。 |
| `playbackPaused` | `boolean` | 否 | `false` | 暂停当前点播或待机帧。解除后从原位置继续。隐藏、收起或减少动效会释放播放器。 |
| `idleRotation` | `IdleRotation` | 否 | 关闭随机待机 | 随机待机，默认关闭。开启后每隔 15–35 秒选择当前造型可用的日常动作。minDelay 和 maxDelay 使用毫秒，范围 3000–300000。交互或点播优先。 |
| `scope` | `HTMLElement \| null` | 否 | — | 仅监听指定区域内的组件反馈和焦点。密码反馈只看聚焦与离开，不读取输入、按键或内容长度。 |
| `mecha` | `boolean` | 否 | 由 defaultMecha 初始化 | 受控的机甲形态开关，需要皮肤提供对应立绘。 |
| `defaultMecha` | `boolean` | 否 | `false` | 未传 mecha 时是否以机甲形态出现。 |
| `onMechaChange` | `((mecha: boolean) => void)` | 否 | — | 用户请求切换形态时返回目标状态。 |
| `collapsible` | `boolean` | 否 | `true` | 能否收起桌宠。关闭时保持展开并隐藏收起入口。 |
| `defaultCollapsed` | `boolean` | 否 | `false` | 非受控时是否初始收起。 |
| `onCollapsedChange` | `((collapsed: boolean) => void)` | 否 | — | 收起或重新展开时返回收起状态。 |
| `onSleepChange` | `((sleeping: boolean) => void)` | 否 | — | 休眠或唤醒时返回休眠状态。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
type CompanionVariant = 'chibi' | 'classic'

type CompanionDragEffect = 'auto' | CompanionGrip | 'none'

type CompanionGrip = 'lift' | 'tug'

interface CompanionSkin {
  name: string
  chibi: string
  classic: string
  /** Armor portrait for the classic variant. */
  mecha?: string
  /** Armor portrait for the chibi variant. */
  mechaChibi?: string
  replies?: Partial<Record<Reaction, string>>
  armorReplies?: Partial<Record<Reaction, string>>
  /** Optional local PNG sprite sheets, independently selected per proportion. */
  motion?: Partial<Record<CompanionVariant, CompanionTrack>>
  /** Same revision's validated image planes, used if a local PNG is missing.
   * With a fallback, motion always requires explicit consent. */
  pixelFallback?: CompanionPixelSkin
}

type Reaction = CompanionEvent | 'hello'

type CompanionEvent = "invalid" | "disabled" | "saved" | "error" | "warning" | "success" | "info" | "loading" | "empty" | "copied" | "upload" | "download"

type CompanionTrack = Partial<Record<MotionName, CompanionAtlas>>

type MotionName = "idle" | "hello" | "guard" | "saved" | "invalid" | "disabled" | "equip" | "sleep" | "peek" | "lift" | "tug" | "typing" | "nod" | "bow" | "heart" | "peace" | "wink" | "think" | "write" | "read" | "point" | "send" | "applause" | "idea" | "surprise" | "headphones" | "stretch" | "tea" | "yawn" | "dance" | "ribbon" | "hair" | "tie" | "cuffs" | "button" | "breeze" | "skyline" | "balance" | "sway" | "shoes" | "daydream" | "drowsy" | "shiver" | "fan" | "hands" | "listen" | "petal" | "bird" | "painting" | "bubbles" | "password" | "error" | "warning" | "success" | "info" | "loading" | "empty" | "copied" | "upload" | "download" | "hearing" | "sidestep" | "routine01" | "routine02" | "routine03" | "routine04" | "routine05" | "routine06" | "routine07" | "routine08" | "routine09" | "routine10"

interface CompanionAtlas {
  src: string
  columns: number
  rows: number
  frames: number
  fps: number
}

interface CompanionPixelSkin {
  kind: 'pixels'
  /** Keep bytes immutable and change this ID when replacing any portrait or clip. */
  id: string
  name: string
  chibi: CompanionPixelPortrait
  classic: CompanionPixelPortrait
  mecha?: CompanionPixelPortrait
  mechaChibi?: CompanionPixelPortrait
  /** Static by default. The host must explicitly enable motion. */
  motion?: Partial<Record<'chibi' | 'classic', Partial<Record<MotionName, CompanionIndexedClip>>>>
}

interface CompanionPixelPortrait {
  width: number
  height: number
  pixels: Uint8Array
}

interface CompanionIndexedClip {
  /** Width and height of a single frame, each 32–256 px. */
  width: number
  height: number
  /** 2–64 frames at 6–24 frames per second, up to 8 seconds. */
  frames: number
  fps: number
  /** 256 RGBA8 entries, including alpha at every index. */
  palette: Uint8Array
  /** Row-major pixel indices, consecutive frames, one byte per pixel. */
  indices: Uint8Array
}

type Row<T> = { key: React.Key; data: T }

interface CompanionAction {
  name: string
  /** Replace the ID to replay a completed action. */
  requestId: string | number
}

interface CompanionActionResult extends CompanionAction {
  status: 'finished' | 'interrupted' | 'unavailable'
}

type IdleRotation = boolean | { minDelay?: number; maxDelay?: number }
```

## 使用建议

- 业务状态由应用管理。插图需使用可分发的资源。
- 点播动作请参阅 [动作接入](./companion-actions.md)。[角色包导入](./characters.md)需要单独确认是否播放，不在界面启动时自动授权。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
