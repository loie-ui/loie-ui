import { readChatStream, type ChatStreamConnection } from '@loie-ui/react'

// Existing consumers can keep importing readChatStream from this file.
export { readChatStream }

// Inject the application's request function, including its auth and payload.
// Use this adapter only for NDJSON lines or SSE data events in this format:
// {"type":"delta","sequence":1,"text":"Hello"}
// {"type":"done","sequence":1}
export function connectReply(request: (question: string, signal: AbortSignal) => Promise<Response>) {
  return async (question: string, connection: ChatStreamConnection) => {
    const response = await request(question, connection.signal)
    await readChatStream(response, connection)
  }
}
