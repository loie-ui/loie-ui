import { useCallback, useEffect, useRef, useState } from 'react'
import {
  useChatStream,
  useTheme,
  type ApprovalDecision,
  type ChatStreamConnection,
  type ChatStreamRequest,
  type ChatStreamSnapshot,
} from '@loie-ui/react'

export type Ticket = { id: string } & Record<
  'title' | 'customer' | 'guide' | 'rule' | 'steps' | 'reply' | 'team',
  readonly [string, string]
>
export const tickets: readonly Ticket[] = [
  {
    id: 'T-404',
    title: ['导出缺少附件', 'Missing attachments'],
    customer: [
      '导出巡检记录时勾选了附件，但压缩包里只有一张表。',
      'I selected attachments when exporting inspection logs, but the archive only contains a spreadsheet.',
    ],
    guide: ['导出手册 § 3.2', 'Export guide § 3.2'],
    rule: [
      '导出只包含当前账号可下载的文件。附件打包失败时，任务详情会列出跳过的文件。',
      'Only files the account can download are included. The export job lists files skipped during packaging.',
    ],
    steps: [
      '先看**任务详情**，确认是否有跳过的文件。\n\n1. 用原账号试下载其中一项。\n2. 如果单独下载正常，记录任务编号并检查打包日志。',
      'Check **job details** for skipped files.\n\n1. Try downloading one file with the original account.\n2. If that works, note the job ID and check the packaging log.',
    ],
    reply: [
      '您好，能否提供导出任务编号，并确认原记录里的附件能否单独下载？我们会据此核对打包记录，无需发送附件内容。',
      'Could you share the export job ID and check whether you can download a single attachment? We’ll check the packaging log. There’s no need to send the files.',
    ],
    team: ['数据服务组', 'Data services'],
  },
  {
    id: 'T-401',
    title: ['预约时间冲突', 'Booking conflict'],
    customer: [
      '会议结束后已经归还设备，下一位同事还是无法预约。',
      'The device was returned after our meeting, but the next person still cannot book it.',
    ],
    guide: ['预约手册 § 2.1', 'Booking guide § 2.1'],
    rule: [
      '归还登记完成后，设备还需经过 15 分钟的检查才能再次预约。',
      'Devices become available for booking after a 15-minute inspection following check-in.',
    ],
    steps: [
      '先核对**归还登记时间**。\n\n1. 若不满 15 分钟，告知预计可用时间。\n2. 若超过 15 分钟，核对设备编号和检查记录。',
      'Check the **return timestamp**.\n\n1. Within 15 minutes, give the expected release time.\n2. After 15 minutes, verify the device ID and inspection log.',
    ],
    reply: [
      '您好，设备归还后需检查 15 分钟。如果现在仍不能预约，麻烦提供设备编号和归还时间，我们会核对检查记录。',
      'Devices need a 15-minute inspection after return. If booking is still unavailable, please send the device ID and return time so we can check the inspection log.',
    ],
    team: ['设备管理组', 'Equipment desk'],
  },
  {
    id: 'T-407',
    title: ['成员未同步', 'Member sync delay'],
    customer: [
      '早上新加入的同事在团队里可见，但项目成员列表里找不到。',
      'A new teammate appears in our team directory but is missing from the project roster.',
    ],
    guide: ['成员手册 § 4.1', 'Membership guide § 4.1'],
    rule: [
      '项目成员从关联的团队同步。手动维护的项目需由管理员邀请成员。',
      'Projects sync members from a linked team. In manually managed projects, an admin must invite new members.',
    ],
    steps: [
      '先检查**成员来源**。\n\n1. 自动同步时，核对关联团队与最近同步时间。\n2. 手动维护时，请项目管理员发出邀请。',
      'Check the **membership source**.\n\n1. For synced projects, verify the linked team and last sync.\n2. For manual projects, ask the project admin to send an invitation.',
    ],
    reply: [
      '您好，请提供项目编号。我们会核查项目关联的团队和同步记录，确认是否需要管理员单独邀请。',
      'Could you share the project ID? We’ll check the linked team and sync history to see whether an admin invitation is needed.',
    ],
    team: ['协作支持组', 'Collaboration support'],
  },
] as const

export type Intent = 'steps' | 'reply' | 'transfer'
export type TicketQuestion = {
  ticketId: string
  question: string
  intent: Intent
  locale: string
}
type Invocation = { ticketId: string; id: string; signal: AbortSignal }

/** The host authenticates the actor and authorizes every operation. No model
 * output is interpreted as a decision, a tool name, or executable parameters. */
export interface CopilotAdapter {
  /** Opt in only when the service can replay this message by sequence. */
  supportsResume?: boolean
  /** Unique across reloads. Map this ID to a server request in the host. */
  createId(): string
  connect(input: TicketQuestion, stream: ChatStreamConnection): ReturnType<ChatStreamRequest['connect']>
  /** Deduplicate by invocation ID. Return the authoritative verdict. */
  decide(input: Invocation & { decision: ApprovalDecision }): Promise<ApprovalDecision>
  /** Read only. This must not execute the transfer. */
  readAssignment(input: Invocation): Promise<{
    id: string
    ticketId: string
    status: 'pending' | 'assigned' | 'failed'
  }>
}

type Simulation = { fault?: 'fail' | 'interrupt'; delay?: boolean; queryError?: boolean }
export type Turn = {
  key: number
  input: TicketQuestion
  example: string
  stream: ChatStreamSnapshot
  choice?: string
  reason?: string
  submitting?: boolean
  unconfirmed?: ApprovalDecision
  decision?: ApprovalDecision
  assignment?: 'checking' | 'pending' | 'assigned' | 'failed' | 'unknown'
}
type Thread = { draft: string; simulation: Simulation; turns: Turn[] }
export const empty: Thread = { draft: '', simulation: {}, turns: [] }

function streamLocal(answer: string, fault: Simulation['fault'], stream: ChatStreamConnection) {
  const units = Array.from(answer)
  const step = Math.ceil(units.length / 16)
  let cursor = stream.after
  const timer = window.setInterval(() => {
    if (fault === 'fail' || (fault === 'interrupt' && cursor >= stream.after + 5)) {
      stream.fail()
      return
    }
    const chunk = units.slice(cursor * step, (cursor + 1) * step)
    if (chunk.length) stream.push(++cursor, chunk.join(''))
    if (cursor * step >= units.length) stream.finish(cursor)
  }, 130)
  return () => window.clearInterval(timer)
}

function delay(signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const finish = () => {
      window.clearTimeout(timer)
      signal.removeEventListener('abort', finish)
      resolve()
    }
    const timer = window.setTimeout(finish, 1400)
    signal.addEventListener('abort', finish, { once: true })
  })
}

export function useTicketSession(adapter?: CopilotAdapter) {
  const { t, locale } = useTheme()
  const text = (pair: readonly [string, string]) => t(...pair)
  const [ticket, select] = useState<Ticket>(tickets[0])
  const [threads, setThreads] = useState<Record<string, Thread>>({})
  const [invalidId, setInvalidId] = useState(false)
  const operations = useRef(new Map<string, AbortController>())
  const nextKey = useRef(0)
  const { start, stop } = useChatStream()
  const supportsResume = !adapter || adapter.supportsResume === true
  const thread = threads[ticket.id] ?? empty
  const { turns, simulation } = thread
  const busy = turns.some((turn) => turn.stream.phase === 'streaming')
  const transfer = turns.find(
    (turn) =>
      turn.input.intent === 'transfer' &&
      turn.stream.phase === 'done' &&
      turn.decision?.decision !== 'rejected' &&
      turn.assignment !== 'failed',
  )
  const assigned = transfer?.assignment === 'assigned'
  useEffect(() => {
    const active = operations.current
    return () => {
      for (const operation of active.values()) operation.abort()
      active.clear()
    }
  }, [])

  // Every callback captures the ticket at dispatch, including after awaits.
  function update(change: (state: Thread) => Thread) {
    setThreads((all) => ({ ...all, [ticket.id]: change(all[ticket.id] ?? empty) }))
  }
  function patch(turn: Turn, values: Partial<Turn>) {
    update((state) => ({
      ...state,
      turns: state.turns.map((item) =>
        item.stream.messageId === turn.stream.messageId ? { ...item, ...values } : item,
      ),
    }))
  }
  function simulate(values: Simulation) {
    update((state) => ({ ...state, simulation: { ...state.simulation, ...values } }))
  }

  /** Returns false when nothing was sent, so a choice card can be used again. */
  function ask(
    question: string,
    intent: Intent,
    options: {
      previous?: Turn
      resume?: boolean
      choiceFor?: Turn
      clearDraft?: boolean
    } = {},
  ): boolean {
    if (busy || (intent === 'transfer' && transfer)) return false
    const { previous, clearDraft, choiceFor } = options
    if (options.resume && (!supportsResume || previous?.stream.phase !== 'interrupted')) return false
    const resume = options.resume ? previous?.stream : undefined
    const serial = ++nextKey.current
    const key = previous?.key ?? serial
    let messageId: string
    try {
      messageId = resume?.messageId ?? (adapter ? adapter.createId() : ticket.id + '/' + serial)
    } catch {
      setInvalidId(true)
      return false
    }
    if (
      typeof messageId !== 'string' ||
      !messageId.trim() ||
      (!resume &&
        Object.values(threads).some((session) =>
          session.turns.some((entry) => entry.stream.messageId === messageId),
        ))
    ) {
      setInvalidId(true)
      return false
    }
    setInvalidId(false)
    // Resuming after a locale switch must use the original answer and cursor.
    const input = resume && previous ? previous.input : { ticketId: ticket.id, question, intent, locale }
    const example = adapter
      ? ''
      : resume && previous
        ? previous.example
        : intent === 'transfer'
          ? t('建议将本单转交给', 'I suggest routing this ticket to ') +
            '**' +
            text(ticket.team) +
            '**' +
            t('，请确认。', '. Please confirm.')
          : intent === 'reply'
            ? t('**回复草稿**', '**Draft reply**') + '\n\n' + text(ticket.reply)
            : text(ticket.steps)

    let initial = true
    return start({
      messageId,
      resume,
      maxLength: 128 * 1024,
      connect: (connection) =>
        adapter
          ? adapter.connect({ ...input }, connection)
          : streamLocal(example, simulation.fault, connection),
      onChange(stream) {
        const turn = { key, stream, input, example }
        if (!initial) {
          patch(turn, { stream })
          return
        }
        initial = false
        update((state) => ({
          ...state,
          draft: clearDraft ? '' : state.draft,
          simulation: { ...state.simulation, fault: undefined },
          turns: previous
            ? state.turns.map((item) => (item.key === key ? turn : item))
            : [
                ...state.turns.map((item) =>
                  item.key === choiceFor?.key ? { ...item, choice: intent } : item,
                ),
                turn,
              ],
        }))
      },
    })
  }

  // The same lock covers the proposed verdict and its first status read.
  // Subsequent checks are read-only and cannot submit another approval.
  async function operation(turn: Turn, proposal?: ApprovalDecision) {
    const id = turn.stream.messageId
    if (
      operations.current.has(id) ||
      turn.input.ticketId !== ticket.id ||
      turn.input.intent !== 'transfer' ||
      turn.stream.phase !== 'done' ||
      (proposal && (proposal.id !== id || turn.decision)) ||
      (!proposal &&
        (turn.decision?.decision !== 'approved' ||
          !['unknown', 'pending'].includes(turn.assignment ?? '')))
    )
      return
    const controller = new AbortController()
    const { signal } = controller
    const invocation = { ticketId: ticket.id, id, signal }
    operations.current.set(id, controller)
    try {
      if (proposal) {
        patch(turn, { submitting: true, unconfirmed: undefined })
        try {
          if (!adapter && simulation.delay) await delay(signal)
          if (signal.aborted) return
          const receipt = adapter
            ? await adapter.decide({ ...invocation, decision: { ...proposal } })
            : await Promise.resolve(proposal)
          if (signal.aborted) return
          if (
            receipt.id !== id ||
            typeof receipt.reason !== 'string' ||
            (receipt.decision !== 'approved' && receipt.decision !== 'rejected')
          )
            throw Error()
          patch(turn, { submitting: false, decision: { ...receipt } })
          if (receipt.decision !== 'approved') return
        } catch {
          // The server may already have accepted the submission. A retry must
          // replay the exact proposal with the same idempotency key.
          if (!signal.aborted) patch(turn, { submitting: false, unconfirmed: proposal })
          return
        }
      }
      patch(turn, { assignment: 'checking' })
      if (!adapter && simulation.delay) await delay(signal)
      if (signal.aborted) return
      if (!adapter && simulation.queryError) {
        simulate({ queryError: false })
        patch(turn, { assignment: 'unknown' })
        return
      }
      const receipt = adapter
        ? await adapter.readAssignment(invocation)
        : await Promise.resolve({ id, ticketId: ticket.id, status: 'assigned' as const })
      if (signal.aborted) return
      const matching =
        receipt.id === id &&
        receipt.ticketId === ticket.id &&
        ['assigned', 'failed', 'pending'].includes(receipt.status)
      patch(turn, { assignment: matching ? receipt.status : 'unknown' })
    } catch {
      if (!signal.aborted) patch(turn, { assignment: 'unknown' })
    } finally {
      if (operations.current.get(id) === controller) operations.current.delete(id)
    }
  }

  const switchTo = useCallback(
    (item: Ticket) => {
      if (item.id === ticket.id) return
      stop()
      setInvalidId(false)
      select(item)
    },
    [ticket.id, stop],
  )
  return {
    ticket,
    threads,
    thread,
    transfer,
    assigned,
    busy,
    supportsResume,
    invalidId,
    ask,
    stop,
    simulate,
    operation,
    switchTo,
    setDraft: (draft: string) => update((state) => ({ ...state, draft })),
    editReason: (turn: Turn, reason: string) => patch(turn, { reason }),
  }
}
