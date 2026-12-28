# useChatStream

已有服务时先看[流式回复、停止和选择](../examples/stream-and-choose.tsx)。只需要单条回复时可以直接复用，按你的协议实现连接和提交。Sender 的 maxLength 已带字数显示。仅在服务确认当前操作后标记已回答。若约定返回确认编号，空编号或编号不匹配时要让用户看到提示和重试入口。提示应在原来的滚动区域内可见。检查时先看当前位置，再操作重试。

在同一会话面板里控制一条回复。宿主负责连接、身份、消息编号和持久化。这个 Hook 只接收文本，不会执行回复中的指令。

```tsx
import { useChatStream, Button, type ChatStreamRequest } from '@loie-ui/react'

export function Reply({
  request,
}: {
  request: Pick<ChatStreamRequest, 'messageId' | 'connect'>
}) {
  const { snapshot, start, stop } = useChatStream()
  const busy = snapshot?.phase === 'streaming'
  const canResume =
    snapshot?.phase === 'interrupted' && request.messageId === snapshot.messageId
  return (
    <section>
      <p>{snapshot?.content}</p>
      {busy ? (
        <Button onClick={stop}>Stop</Button>
      ) : canResume ? (
        <Button onClick={() => start({ ...request, resume: snapshot })}>Resume</Button>
      ) : (
        <Button
          disabled={snapshot?.messageId === request.messageId}
          onClick={() => start(request)}
        >
          Read reply
        </Button>
      )}
    </section>
  )
}
```

## 续传与重新生成

start 接受请求时返回 true。空编号、无效断点、已有活跃连接或组件卸载后返回 false。开始一条全新回答时由应用生成新 messageId。继续接收只适用于 interrupted，使用原 messageId 和原回复快照。只有服务端支持按序号回放时才提供这个入口。

connect 获得 signal 和 after。传输层从 after + 1 开始以非空增量调用 push，首段编号为 1。重复的编号会忽略，缺段时保留连续前缀并停止。finish 接收服务端确认的末段编号。没有结束帧的异步返回和连接异常视为断流，无正文时进入 failed。停止与结束时立即提交最后一段，其余更新按绘制帧合并。

stop 保留文字并标为 stopped。reset 清空本地快照。结束、停止、重置和卸载都会中止 signal 以释放读取器。根据 phase 判断结果。回调式连接可返回清理函数。异步读取应把 signal 交给 fetch。maxLength 的单位是 UTF-16 码元。用 onChange 按工单保存快照，身份切换时清除外部缓存。

## 传输示例

从 @loie-ui/react 直接导入 readChatStream。在 connect 里把 connection.signal 传给原有请求函数，再调用 readChatStream(response, connection)。参阅[接入示例](../examples/read-chat-stream.ts)。响应使用 text/event-stream 的 data 事件或 application/x-ndjson 的逐行 JSON。单帧上限为 64 Ki 个 UTF-16 码元。以下示例使用应用自定义格式。请在服务端适配供应商协议，保留鉴权信息和密钥。

```jsonl
{"type":"delta","sequence":1,"text":"Hello"}
{"type":"done","sequence":1}
```

## 工单与审批

将 [界面](../examples/copilot.tsx)、[会话](../examples/copilot-session.ts) 和 [样式](../examples/copilot.css) 放在同一目录。安装可选的 @loie-ui/markdown 包。默认使用三个内存工单。接入时传入 CopilotAdapter 并替换示例工单。连接支持按序号重放时才设 supportsResume 为 true，未声明时只提供重新生成。审批以服务端回执为准，查询转交进度只读。重复请求由服务端根据身份和调用编号去重。审批超时时只允许按原编号和原决定重试。不要用模型回复构造可执行操作。

## 随包类型

```ts
interface ChatStreamRequest {
  messageId: string
  /** A checkpoint from an interrupted stream with the same message ID. */
  resume?: ChatStreamSnapshot
  /** Optional per-answer budget, in UTF-16 code units. */
  maxLength?: number
  /**
   * Callback-based transports can return a disposer. An async reader must call
   * finish before it resolves. Always pass signal to your network client.
   */
  connect(connection: ChatStreamConnection): void | (() => void) | Promise<void>
  /** Coalesced while streaming. Terminal states flush immediately. */
  onChange?(snapshot: ChatStreamSnapshot): void
}

interface ChatStreamSnapshot {
  /** Stable across reconnections. Generate a new ID for a new answer. */
  readonly messageId: string
  /** Last contiguous packet, starting at 1. Zero means nothing received. */
  readonly sequence: number
  readonly content: string
  readonly phase: ChatStreamPhase
  readonly error?: ChatStreamError
}

type ChatStreamPhase = 'streaming' | 'stopped' | 'interrupted' | 'failed' | 'done'

type ChatStreamError = 'connection' | 'gap' | 'invalid' | 'limit'

interface ChatStreamConnection {
  readonly messageId: string
  /** Resume strictly after this sequence, in the same message. */
  readonly after: number
  readonly signal: AbortSignal
  /** Deliver a nonempty text delta. Replays are ignored. */
  push(sequence: number, text: string): void
  /** Confirm the last packet number from the service, including on resume. */
  finish(lastSequence: number): void
  /** Transport failed or ended without a completion frame. Malformed input cannot resume. */
  fail(reason?: 'connection' | 'invalid' | 'limit'): void
}
```

需要把回复显示成带格式的消息时，参阅 node_modules/@loie-ui/markdown/README.md。AIMessage 接受完整的累计文字，instant 可以跳过额外的打字动画。停止或断流时设 streaming 为 false、incomplete 为 true，保留末段排版。

[ChatTranscript](./ChatTranscript.md) · [Sender](./Sender.md) · [ToolApproval](./ToolApproval.md)
