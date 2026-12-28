# ChatTranscript · 对话记录

按时间顺序传入带稳定 ID 的消息。上滑后按新消息条数提示，逐字更新不重复计数。historyPageSize 控制首次挂载和每次展开的条数，展开完本地历史再调用 onLoadOlder。

## 使用示例

```tsx
import { ThemeProvider, ChatTranscript, ChatBubble } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <ChatTranscript
        height={190}
        showScrollHint
        historyPageSize={3}
        items={[
          {
            id: '1',
            children: <ChatBubble role="user">When is the reading room open?</ChatBubble>,
          },
          {
            id: '2',
            children: (
              <ChatBubble role="assistant">On weekends it opens at 9 AM.</ChatBubble>
            ),
          },
          {
            id: '3',
            children: <ChatBubble role="user">Can I reserve a seat?</ChatBubble>,
          },
          {
            id: '4',
            children: (
              <ChatBubble role="assistant">Yes, up to one week in advance.</ChatBubble>
            ),
          },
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
| `items` | `readonly TranscriptItem[]` | 是 | — | 每条消息使用稳定的 id 和 children。增量更新沿用原 id，较早消息加在前面。 |
| `height` | `Property.Height<string \| number>` | 否 | `360` | 可视区域高度。数字表示 CSS 像素。 |
| `followThreshold` | `number` | 否 | `28` | 距离底部多少像素内恢复自动跟随。 |
| `historyPageSize` | `number` | 否 | 挂载现有全部消息 | 先显示最后 N 条消息。展开完本地内容后才请求较早的记录。 |
| `showScrollHint` | `boolean` | 否 | `false` | 视口上方还有内容时显示查看上文的入口。 |
| `onFollowChange` | `((following: boolean) => void)` | 否 | — | 仅在自动跟随状态发生变化时返回新状态。 |
| `hasMore` | `boolean` | 否 | `true` | 是否仍有更早的远程消息可加载。 |
| `loading` | `boolean` | 否 | `false` | 标记正在加载较早的对话记录，避免重复请求。 |
| `onLoadOlder` | `(() => Operation)` | 否 | — | 请求更早的消息。把数据加到数组前面，保持已有消息 ID 不变。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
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
- [useChatStream](./useChatStream.md) · [工单示例](../examples/copilot.tsx)
- 切换会话时以会话编号作为 React key。只更新正文时沿用原消息 ID。historyPageSize 是渐进展开，已经出现的行会保留，长期运行时仍要由应用限制历史条数。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
