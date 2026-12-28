# ToolApproval · 工具审批

每次调用使用唯一 id。传 result={null} 等待服务端确认，只有相同 id 的 result 才能显示最终决定。onDecision 成功仅表示已提交，失败可重试。省略 result 时只显示“已记录你的选择”，不会显示已批准。切单时用 pending 保持待确认状态，用 reason 保存理由。授权、幂等和执行均由服务端负责。

## 使用示例

```tsx
import { ThemeProvider, ToolApproval } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <ToolApproval
        id="plan-42"
        title="Add route to calendar?"
        result={null}
        description="Preview only. Submission waits for server confirmation. The server authorizes and executes the tool."
        onDecision={() => Promise.resolve()}
      />
    </ThemeProvider>
  )
}
```

## 属性

表中列出自定义属性和常用原生属性。完整类型请查看随包发布的声明文件。

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | `string` | 是 | — | 本次调用的唯一编号。每次新请求必须换 ID。 |
| `title` | `React.ReactNode` | 是 | — | 标题内容。 |
| `description` | `React.ReactNode` | 否 | — | 补充标题或主消息的说明。 |
| `result` | `ApprovalDecision \| null` | 否 | 仅记录本页选择 | 省略仅在本地回显。传 null 等待结果，只有 ID 匹配的决定才会显示为已确认。 |
| `pending` | `boolean` | 否 | `false` | 已提交但尚未得到确认，保持锁定以防重复操作。 |
| `reason` | `string` | 否 | 本地维护空白理由 | 受控的审批理由。切换会话时按审批 ID 保存。 |
| `onReasonChange` | `((reason: string) => void)` | 否 | — | 理由输入变化时返回最新文本。 |
| `disabled` | `boolean` | 否 | 不主动禁用 | 禁用用户操作。 |
| `onDecision` | `((result: ApprovalDecision) => Operation)` | 否 | — | 提交待确认的决定。授权、去重和执行由服务端负责。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
interface ApprovalDecision {
  id: string
  decision: 'approved' | 'rejected'
  reason: string
}

type Operation = void | Promise<void>
```

## 使用建议

- 组件只处理界面交互。检索、模型调用、权限和存储由应用负责。
- [useChatStream](./useChatStream.md) · [工单示例](../examples/copilot.tsx)

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
