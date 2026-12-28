# MessageBranches · 消息版本

使用方向键或按钮切换消息版本。onRegenerate 接收当前版本 ID，由应用生成新内容并更新 items。

## 使用示例

```tsx
import { ThemeProvider, MessageBranches } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <MessageBranches
        items={[
          { id: 'walk', children: 'Follow the shaded lane to the library.' },
          { id: 'tram', children: 'Take tram 3 and get off at the library.' },
        ]}
        onRegenerate={(id) => console.log('Generate from', id)}
      />
    </ThemeProvider>
  )
}
```

## 属性

表中列出自定义属性和常用原生属性。完整类型请查看随包发布的声明文件。

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `items` | `readonly TranscriptItem[]` | 是 | — | 同一问题的多个回答版本，每版提供独立 ID 和内容。 |
| `busy` | `boolean` | 否 | 没有外部忙碌标记 | 已有操作正在处理，暂时禁止重复触发。 |
| `onRegenerate` | `((id: string) => Operation)` | 否 | — | 请求为当前分支生成替代回复，宿主负责更新分支列表。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `value` | `string` | 否 | 由 defaultValue 初始化 | 当前消息版本 ID，未匹配时显示第一版。 |
| `defaultValue` | `string` | 否 | 第一版 | 非受控初值。与 value 二选一。 |
| `onChange` | `((value: string) => void)` | 否 | — | 用户修改后返回新值。受控用法需要写回 value。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
interface TranscriptItem {
  /** Unique stable key; preserve existing IDs when loading older messages. */
  id: string
  children: ReactNode
}

type Operation = void | Promise<void>
```

## 使用建议

- 组件只处理界面交互。检索、模型调用、权限和存储由应用负责。
- 受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
