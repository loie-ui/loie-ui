# RewardTrack · 阶段奖励

达到阈值后允许领取。涉及实际权益时，由服务端校验领取条件并控制 claimed。

## 使用示例

```tsx
import { ThemeProvider, RewardTrack } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <RewardTrack
        progress={20}
        items={[
          { id: 'a', title: 'Compass', threshold: 10 },
          { id: 'b', title: 'Lantern', threshold: 30 },
        ]}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `progress` | `number` | 是 | — | 当前进度，达到相应里程碑后可领取奖励。 |
| `items` | `readonly RewardItem[]` | 是 | — | 带有领取门槛和独立 ID 的奖励。 |
| `claimed` | `string[]` | 否 | 由 defaultClaimed 初始化 | 由宿主维护的已领取奖励 ID。 |
| `defaultClaimed` | `string[]` | 否 | `[]` | 未传 claimed 时初始已领取的奖励 ID。 |
| `onClaim` | `((id: string) => void)` | 否 | — | 用户领取时返回奖励 ID，实际发放和持久化由宿主负责。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
interface RewardItem extends ChoiceItem {
  threshold: number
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
