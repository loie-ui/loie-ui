# PageHeader · 页头

用 breadcrumbs 标出当前位置，onBack 交给应用路由处理。嵌入子页面时调整 level。

## 使用示例

```tsx
import { ThemeProvider, PageHeader, CopyButton } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <PageHeader
        title="Field notes"
        level={2}
        breadcrumbs={[{ label: 'Workspace' }, { label: 'Field notes' }]}
        description="Shared with your team"
        actions={<CopyButton text="Field notes">Copy title</CopyButton>}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | `React.ReactNode` | 是 | — | 标题内容。 |
| `breadcrumbs` | `readonly { label: string; href?: string; onClick?: () => void; }[]` | 否 | — | 按层级排列的路径项，末项代表当前页面。 |
| `description` | `React.ReactNode` | 否 | — | 补充标题或主消息的说明。 |
| `actions` | `React.ReactNode` | 否 | — | 操作区中的控件。 |
| `onBack` | `(() => void)` | 否 | — | 提供后显示返回按钮，导航行为由回调处理。 |
| `backLabel` | `string` | 否 | — | 返回按钮的无障碍名称。 |
| `level` | `1 \| 2 \| 3` | 否 | `1` | 标题层级，对应 h1、h2 或 h3。 |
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

- 保留键盘焦点与当前项标记。切换语言时保持选项标识稳定。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
