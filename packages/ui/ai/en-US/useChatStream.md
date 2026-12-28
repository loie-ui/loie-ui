# useChatStream

For an existing service start with [stream, stop and choose](../examples/stream-and-choose.tsx). Supply your transport and choice handlers. Sender already shows the count when maxLength is set. Confirm a choice only on a matching service result. If a required receipt is missing or mismatched, show the notice and retry action within the visible scroll area. Check visibility before any further interaction.

Control one live response per pane. The host owns transport, identity, message IDs and persistence. The hook accepts text and never executes model output.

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

## Resume and regenerate

start returns true for an accepted request and false for an empty ID, invalid checkpoint, busy pane or unmounted component. Supply a fresh messageId for a new answer. Resume an interrupted snapshot with its original ID only if the service supports replay by sequence.

connect receives signal and after. Call push with nonempty deltas starting at after + 1. The first sequence is 1. Replays are ignored. Gaps stop the reader and preserve the contiguous prefix. Call finish with the confirmed final sequence. Early EOF or disconnection interrupts a partial answer and fails an empty one. Normal updates are coalesced per animation frame. Stop and finish flush immediately.

stop retains text and marks it stopped. reset clears the local snapshot. All terminal states, reset and unmount abort the signal to release the reader. Check phase for the actual outcome. A callback transport may return a disposer. Pass signal to fetch in an async reader. maxLength counts UTF-16 code units. Store per-ticket snapshots in onChange and clear host caches on identity changes.

## Transport example

Import readChatStream from @loie-ui/react. Inside connect, pass connection.signal to the existing request and call readChatStream(response, connection). See the [adapter](../examples/read-chat-stream.ts). Use data events with text/event-stream or individual JSON lines with application/x-ndjson. The reader bounds frames at 64 Ki UTF-16 units. These frames are application-specific. Normalize vendor protocols on the server and keep credentials there.

```jsonl
{"type":"delta","sequence":1,"text":"Hello"}
{"type":"done","sequence":1}
```

## Tickets and approvals

Keep the [view](../examples/copilot.tsx), [session](../examples/copilot-session.ts) and [CSS](../examples/copilot.css) together and install @loie-ui/markdown. Replace the three sample tickets and supply a CopilotAdapter. Set supportsResume to true only for a replay-capable service. Otherwise the template offers regeneration. Trust the service verdict. Checking assignment status must be read-only. The server must deduplicate decisions by actor and invocation ID. Retry an uncertain submission only with the original decision and ID. Never execute instructions from generated text.

## Shipped types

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

For formatted messages see node_modules/@loie-ui/markdown/README.md. Pass cumulative content to AIMessage and use instant to skip additional typing animation. After interruption, use streaming={false} and incomplete to preserve partial formatting.

[ChatTranscript](./ChatTranscript.md) · [Sender](./Sender.md) · [ToolApproval](./ToolApproval.md)
