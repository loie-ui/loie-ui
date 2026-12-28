# ThemeProvider

放在应用或局部区域外层。每个实例渲染一个 div，子树通过 React 上下文和 CSS 变量接收配置。下表默认值适用于最外层，嵌套时未指定的配置继承父级。

```tsx
import { ThemeProvider, Button } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Preferences() {
  return (
    <ThemeProvider theme="lyre" mode="system" locale="en-US">
      <Button variant="primary">Save</Button>
      <ThemeProvider theme="amber" tokens={{ radius: '8px' }}>
        <Button>Preview</Button>
      </ThemeProvider>
    </ThemeProvider>
  )
}
```

## 属性

表中列出自定义属性和常用原生属性。完整类型请查看随包发布的声明文件。

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `ComponentSize` | 否 | 最外层 'medium'，内层继承 | 当前作用域的控件尺寸，支持单个组件覆盖。 |
| `theme` | `"clover" \| "lyre" \| "amber" \| "cloudbell" \| "sakura" \| "verdant" \| "thunder" \| "tide" \| "glowpost" \| "neutral"` | 否 | 最外层 'neutral'，内层继承 | 当前作用域的注册主题 ID。切换外观时保持应用的 React key 稳定。 |
| `pack` | `ThemePack` | 否 | 未指定 theme 时继承父级的 pack | 已校验的 ThemePack。优先于 theme。外部 .aur 先用角色包读取器解码和转换。 |
| `mode` | `Mode` | 否 | 最外层 'light'，内层继承 | 选择浅色、深色或跟随系统。system 服务端先输出浅色。 |
| `locale` | `LocaleCode` | 否 | 最外层 'zh-CN'，内层继承 | BCP 47 语言标签。zh 开头使用中文文案，其他语言回退到英语。 |
| `tokens` | `Partial<Palette>` | 否 | 当前主题与父级的覆盖值 | 覆盖本层视觉变量。修改 primary 时也检查 on-primary 的文字对比度。 |
| `messages` | `Readonly<Record<string, string>>` | 否 | 同语言继承父级译文 | 以组件内置英文文案为键补充译文。内层切换语言时不继承上一语言的字典。 |
| `className` | `string` | 否 | `''` | 附加的 CSS 类名，保留组件自身的样式类。 |
| `dir` | `string` | 否 | 最外层 'ltr'，内层继承 | 内容方向。rtl 让支持的布局及方向键从右向左工作。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `tabIndex` | `number` | 否 | — | 控制键盘焦点顺序。-1 允许代码聚焦并跳过 Tab 遍历。 |
| `title` | `string` | 否 | — | 原生 title 提示，不能代替可见标签。 |
| `aria-describedby` | `string` | 否 | — | 描述文本的元素 ID，多个 ID 用空格分隔。 |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | 否 | — | 向辅助技术说明当前值未通过校验。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `aria-labelledby` | `string` | 否 | — | 提供无障碍名称的一个或多个元素 ID。 |
| `children` | `React.ReactNode` | 否 | — | 共享此处主题、控件尺寸、语言和方向的内容。 |
| `onFocus` | `React.FocusEventHandler<HTMLDivElement>` | 否 | — | 元素或内部控件获得焦点时触发。 |
| `onBlur` | `React.FocusEventHandler<HTMLDivElement>` | 否 | — | 元素或内部控件失去焦点时触发。 |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLDivElement>` | 否 | — | 键盘按下时触发，使用 event.key 识别按键。 |
| `onClick` | `React.MouseEventHandler<HTMLDivElement>` | 否 | — | 接收 React 点击事件。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
type ComponentSize = 'small' | 'medium' | 'large'

interface ThemePack {
  id: string
  /** Predefined shape from a validated character manifest. No CSS or drawing instructions. */
  motif?: 'wave' | 'wing' | 'spark' | 'leaf'
  labels: readonly [string, string]
  light: Palette
  dark: Palette
  gem: readonly [string, string, string]
  frame: string
  glyph: string
  nib: string
  charm: string
  trail: readonly [number, number, number]
  effect: 'leaf' | 'feather' | 'ginkgo' | 'crystal' | 'petal' | 'bubble' | 'firefly'
  art?: 'svg' | 'png'
}

type Palette = {
  primary: string
  text: string
  muted: string
  bg: string
  surface: string
  line: string
  soft: string
  gold: string
  radius: string
  'on-primary': string
  success: string
  danger: string
  focus: string
  accent: string
}

type Mode = 'light' | 'dark' | 'system'

type LocaleCode = 'zh-CN' | 'en-US' | (string & {})
```

显式指定 mode 为 light、dark 或 system。system 在服务端先渲染浅色，客户端监听系统偏好。切换主题时保留同一个组件树，避免用主题名作为应用根节点的 key。

通过 tokens 覆盖颜色和圆角。通过 messages 补充译文。手动挂载在作用域外的浮层需要传递主题样式。

[i18n](./i18n.md) · [主题](./themes.md) · [导入角色包](./characters.md)
