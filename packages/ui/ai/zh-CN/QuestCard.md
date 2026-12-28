# QuestCard · 任务卡

勾选任务步骤更新整体进度。初始状态读取 done，受控模式传入已完成 ID。

## 使用示例

```tsx
import { ThemeProvider, QuestCard } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <QuestCard
        title="River survey"
        steps={[
          { id: '1', title: 'Find the bridge', done: true },
          { id: '2', title: 'Record the tide' },
        ]}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | `string` | 是 | — | 标题内容。 |
| `steps` | `readonly QuestStep[]` | 是 | — | 任务步骤及状态，未传 value 时使用每步的 done 初始化。 |
| `value` | `string[]` | 否 | 读取 steps 中的 done | 当前选中的 ID 数组，交由父级维护。 |
| `onChange` | `((ids: string[]) => void)` | 否 | — | 接收下一组已选 ID。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
interface QuestStep extends ChoiceItem {
  done?: boolean
}

interface ChoiceItem {
  id: string
  title: string
  description?: ReactNode
  icon?: ReactNode
  disabled?: boolean
}
```

## 使用建议

- 业务状态由应用管理。插图需使用可分发的资源。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
