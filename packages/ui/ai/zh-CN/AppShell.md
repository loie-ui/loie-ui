# AppShell · 工作区布局

桌面侧栏和窄屏抽屉独立开关。调整窗口宽度时，主区保留输入草稿。导航内容如需跨屏保留状态，请把状态放到父组件。

## 使用示例

```tsx
import { ThemeProvider, AppShell, Link, Input } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <AppShell
        header={<strong>Workspace</strong>}
        nav={<Link href="#/themes">Themes</Link>}
      >
        <Input aria-label="Draft" placeholder="Type a draft, then resize" />
      </AppShell>
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `nav` | `React.ReactNode` | 是 | — | 桌面侧栏和窄屏抽屉共用的导航。切换布局时由宿主保留导航状态。 |
| `children` | `React.ReactNode` | 是 | — | 放入组件内部的内容。 |
| `header` | `React.ReactNode` | 否 | — | 顶部栏中导航按钮旁的内容。 |
| `aside` | `React.ReactNode` | 否 | — | 工作区旁的辅助面板，在较窄的容器内换行。 |
| `collapsed` | `boolean` | 否 | 由 defaultCollapsed 初始化 | 控制桌面侧栏是否收起，与手机抽屉分别维护。 |
| `defaultCollapsed` | `boolean` | 否 | `false` | 非受控时是否初始收起。 |
| `onCollapsedChange` | `((collapsed: boolean) => void)` | 否 | — | 桌面侧栏请求收起或展开时返回目标状态。 |
| `mobileOpen` | `boolean` | 否 | 由 defaultMobileOpen 初始化 | 控制窄屏下导航抽屉是否打开。 |
| `defaultMobileOpen` | `boolean` | 否 | `false` | 手机导航抽屉的非受控初始开关。 |
| `onMobileOpenChange` | `((open: boolean) => void)` | 否 | — | 导航抽屉请求打开或关闭时返回目标状态。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `size` | `ComponentSize` | 否 | 继承当前主题配置 | 局部尺寸，覆盖当前 ThemeProvider 的控件尺寸。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
type ComponentSize = 'small' | 'medium' | 'large'
```

## 使用建议

- 使用长标题和窄屏测试换行。避免依赖固定内容高度。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
