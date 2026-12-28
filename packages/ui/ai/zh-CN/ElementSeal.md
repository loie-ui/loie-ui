# ElementSeal · 元素徽章

跟随当前主题，或单独指定图案。提供 label 即可作为信息图像。

## 使用示例

```tsx
import { ThemeProvider, Space, ElementSeal } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Space>
        <ElementSeal theme="clover" />
        <ElementSeal theme="lyre" />
        <ElementSeal theme="amber" />
        <ElementSeal theme="cloudbell" />
        <ElementSeal theme="sakura" />
        <ElementSeal theme="verdant" />
        <ElementSeal theme="thunder" />
        <ElementSeal theme="tide" />
        <ElementSeal theme="glowpost" />
        <ElementSeal theme="neutral" />
      </Space>
    </ThemeProvider>
  )
}
```

## 属性

表中列出自定义属性和常用原生属性。完整类型请查看随包发布的声明文件。

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `theme` | `"clover" \| "lyre" \| "amber" \| "cloudbell" \| "sakura" \| "verdant" \| "thunder" \| "tide" \| "glowpost" \| "neutral"` | 否 | 继承当前主题配置 | 选择已注册的主题标识。 |
| `size` | `number` | 否 | `40` | 以 CSS 像素指定显示尺寸。 |
| `label` | `string` | 否 | — | 有含义时传无障碍名称。省略时作为装饰。 |
| `ref` | `React.Ref<SVGSVGElement>` | 否 | — | 获取底层元素，用于聚焦、测量或表单操作。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `tabIndex` | `number` | 否 | — | 控制键盘焦点顺序。-1 允许代码聚焦并跳过 Tab 遍历。 |
| `aria-describedby` | `string` | 否 | — | 描述文本的元素 ID，多个 ID 用空格分隔。 |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | 否 | — | 向辅助技术说明当前值未通过校验。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `aria-labelledby` | `string` | 否 | — | 提供无障碍名称的一个或多个元素 ID。 |
| `children` | `React.ReactNode` | 否 | — | 放入组件内部的内容。 |
| `onFocus` | `React.FocusEventHandler<SVGSVGElement>` | 否 | — | 元素或内部控件获得焦点时触发。 |
| `onBlur` | `React.FocusEventHandler<SVGSVGElement>` | 否 | — | 元素或内部控件失去焦点时触发。 |
| `onKeyDown` | `React.KeyboardEventHandler<SVGSVGElement>` | 否 | — | 键盘按下时触发，使用 event.key 识别按键。 |
| `onClick` | `React.MouseEventHandler<SVGSVGElement>` | 否 | — | 接收 React 点击事件。 |

## 使用建议

- 用有意义的文字标识操作。图标和色彩只能作为辅助线索。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
