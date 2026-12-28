# ShowChoices · 交互问答卡

单选即答，多选后确认。allowOther 可接收自由文本。onSubmit 抛错、拒绝 Promise 或返回 false 时保留输入并允许重试。受控模式由父级用 submitted 确认。请求进行中请返回对应 Promise，等待不会自动解锁。处理函数结束后 5 秒仍未确认才可手动重选。用 onReselect 取消旧请求或忽略迟到的结果，换题时也请清理。审批等操作建议设置 allowReselect={false}，先查询处理结果。

## 使用示例

```tsx
import { ThemeProvider, ShowChoices, Icon } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <ShowChoices
        question="What should I include in your itinerary?"
        multiple
        max={2}
        allowOther
        options={[
          { label: 'Nature', value: 'nature', icon: <Icon name="leaf" /> },
          { label: 'Art', value: 'art', icon: <Icon name="palette" /> },
          { label: 'Food', value: 'food', icon: <Icon name="heart" /> },
        ]}
      />
    </ThemeProvider>
  )
}
```

## 属性

表中列出自定义属性和常用原生属性。完整类型请查看随包发布的声明文件。

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `question` | `React.ReactNode` | 是 | — | 展示在选项上方的提问内容。 |
| `options` | `readonly ChoiceOption[]` | 是 | — | 可选项及其显示文案。使用稳定的 value 标识每项。 |
| `busy` | `boolean` | 否 | `false` | 宿主在卡片外重试时传 true。等待期间不可再次提交。恢复为 false 不表示已成功。 |
| `multiple` | `boolean` | 否 | `false` | 允许用户在同一次操作中选择多项。 |
| `allowOther` | `boolean` | 否 | `false` | 提供自填答案入口。自填文字不能与已有选项 ID 冲突。 |
| `otherPlaceholder` | `string` | 否 | 其他，请输入 | 自填答案为空时的输入提示。 |
| `submitLabel` | `React.ReactNode` | 否 | 确认选择 | 多选模式下确认提交的按钮文案。 |
| `submitted` | `boolean` | 否 | 由 defaultSubmitted 初始化 | 受控的已回答状态。提交后由父级确认，省略时成功后由组件记录。 |
| `defaultSubmitted` | `boolean` | 否 | `false` | 未传 submitted 时的初始已回答状态。 |
| `onSubmittedChange` | `((submitted: boolean) => void)` | 否 | — | 处理函数接受回答后通知父级确认已回答状态。 |
| `allowReselect` | `boolean` | 否 | `true` | 处理函数结束 5 秒后仍未确认时才允许手动重选。涉及写入时可关闭。 |
| `onReselect` | `(() => void)` | 否 | — | 用户主动重选时使旧请求失效，避免迟到的结果覆盖新答案。 |
| `onSubmit` | `((values: string[]) => void \| boolean \| Promise<void \| boolean>)` | 否 | — | 接收答案数组。抛错、拒绝 Promise 或返回 false 时保留输入并允许重试。 |
| `value` | `readonly string[]` | 否 | 由 defaultValue 初始化 | 选中的 value 数组。单选也使用数组，最多一项。 |
| `defaultValue` | `readonly string[]` | 否 | `[]` | 非受控初值。与 value 二选一。 |
| `onChange` | `((values: string[]) => void)` | 否 | — | 返回更新后的选中值数组，与提交答案是独立事件。 |
| `max` | `number` | 否 | 多选不限制数量 | 多选时的数量上限。单选只能选一项。 |
| `required` | `boolean` | 否 | `true` | 要求提供有效值，表单提交前会检查。 |
| `disabled` | `boolean` | 否 | 不主动禁用 | 禁用用户操作。 |
| `name` | `string` | 否 | — | 提交表单时使用的字段名。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `form` | `string` | 否 | — | 关联表单的 ID，可用于表单外的控件。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `size` | `ComponentSize` | 否 | 继承当前主题配置 | 局部尺寸，覆盖当前 ThemeProvider 的控件尺寸。 |
| `aria-describedby` | `string` | 否 | — | 描述文本的元素 ID，多个 ID 用空格分隔。 |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | 否 | — | 向辅助技术说明当前值未通过校验。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `aria-labelledby` | `string` | 否 | — | 提供无障碍名称的一个或多个元素 ID。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
interface ChoiceOption extends Option {
  icon?: ReactNode
  description?: string
}

type Option = { label: string; value: string; disabled?: boolean }

type ComponentSize = 'small' | 'medium' | 'large'
```

## 使用建议

- 组件只处理界面交互。检索、模型调用、权限和存储由应用负责。
- 受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
