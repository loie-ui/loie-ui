import '../packages/markdown/src/style.css'
import { memo, useEffect, useId, useMemo, useRef, useState, type Key } from 'react'
import {
  Button,
  ChatBubble,
  ChatTranscript,
  Checkbox,
  Citation,
  Dropdown,
  Icon,
  Input,
  Sender,
  ShowChoices,
  Switch,
  Table,
  ToolApproval,
  ToolCall,
  useMediaQuery,
  useTheme,
  type Column,
  type SortOrder,
} from '@loie-ui/react'
import { AIMessage } from '@loie-ui/markdown'
import {
  empty,
  tickets,
  useTicketSession,
  type CopilotAdapter,
  type Intent,
  type Ticket,
  type Turn,
} from './copilot-session.js'
import './copilot.css'

type Session = ReturnType<typeof useTicketSession>

function Simulation({ session }: { session: Session }) {
  const { t } = useTheme()
  const { simulate, thread, busy } = session
  const { fault, delay, queryError } = thread.simulation
  return (
    <div className="cp-options">
      <Switch
        disabled={busy}
        checked={fault === 'fail'}
        onChange={(value) => simulate({ fault: value ? 'fail' : undefined })}
      >
        {t('模拟下次读取失败', 'Fail next read')}
      </Switch>
      <Checkbox
        disabled={busy}
        checked={fault === 'interrupt'}
        onChange={(e) => simulate({ fault: e.currentTarget.checked ? 'interrupt' : undefined })}
      >
        {t('模拟中途断流', 'Interrupt next stream')}
      </Checkbox>
      <Checkbox checked={!!delay} onChange={(e) => simulate({ delay: e.currentTarget.checked })}>
        {t('延迟审批和转交回执', 'Delay approval and transfer receipts')}
      </Checkbox>
      <Checkbox
        checked={!!queryError}
        onChange={(e) => simulate({ queryError: e.currentTarget.checked })}
      >
        {t('模拟下次转交查询失败', 'Fail next transfer lookup')}
      </Checkbox>
    </div>
  )
}

function Assignment({ turn, session, local }: { turn: Turn; session: Session; local: boolean }) {
  const { t } = useTheme()
  const { operation, editReason, ticket } = session
  const { assignment, unconfirmed } = turn
  const team = t(...ticket.team)
  const unknown = assignment === 'unknown'
  return (
    <div className="cp-assignment">
      {unconfirmed ? (
        <div className="cp-retry">
          <span role="alert">
            {t(
              '审批结果未确认。重试将沿用原决定和编号。',
              'Decision unconfirmed. Retry with the same decision and ID.',
            )}{' '}
            {unconfirmed.id}
          </span>
          <Button size="small" onClick={() => void operation(turn, unconfirmed)}>
            {t('重试原决定', 'Retry decision')}
          </Button>
        </div>
      ) : (
        <ToolApproval
          id={turn.stream.messageId}
          title={t('转交给', 'Assign to ') + team}
          description={
            local
              ? t(
                  '仅更新本地工单的处理组，不发送通知。',
                  'Only the local assignment changes. No notifications are sent.',
                )
              : t(
                  '审批与转交分别确认，请核对处理组。',
                  'Approval and assignment are separate. Check the destination.',
                )
          }
          result={turn.decision ?? null}
          pending={turn.submitting}
          reason={turn.reason ?? ''}
          onReasonChange={(value) => editReason(turn, value)}
          onDecision={(decision) => operation(turn, decision)}
        />
      )}
      {assignment && (
        <div className="cp-outcome">
          <ToolCall
            name={
              assignment === 'assigned'
                ? t('已转交至', 'Assigned to ') + team
                : unknown
                  ? t('无法确认转交结果', 'Unable to verify the transfer')
                  : assignment === 'failed'
                    ? t('转交未生效', 'Transfer failed')
                    : t('等待转交结果', 'Awaiting transfer')
            }
            status={
              assignment === 'assigned'
                ? 'success'
                : unknown || assignment === 'failed'
                  ? 'error'
                  : 'pending'
            }
          />
          {(unknown || assignment === 'pending') && (
            <Button
              size="small"
              onClick={() => void operation(turn)}
              icon={<Icon name="refresh" size={14} />}
            >
              {t('重新查询', 'Check again')}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

function ResponseActions({ turn, session, local }: { turn: Turn; session: Session; local: boolean }) {
  const { t } = useTheme()
  const { ticket, thread, busy, ask, transfer } = session
  const { phase, sequence, error } = turn.stream
  const { intent, question } = turn.input
  if (phase === 'streaming') return null
  if (phase !== 'done') {
    const interrupted = phase === 'interrupted'
    const restartable = !(intent === 'transfer' && transfer)
    return (
      <div className="cp-retry">
        <span role={phase === 'stopped' ? 'status' : 'alert'}>
          {interrupted
            ? t('连接中断，已保留前 ' + sequence + ' 段', 'Interrupted. Kept ' + sequence + ' chunks.')
            : phase === 'stopped'
              ? t('已停止生成', 'Generation stopped')
              : error === 'limit'
                ? t('回答过长，已停止接收', 'Answer length limit reached')
                : error === 'invalid'
                  ? t('收到的消息格式有误', 'Invalid response')
                  : local
                    ? t('读取预案失败', 'Playbook unavailable')
                    : t('读取回答失败', 'Could not read the answer')}
        </span>
        {interrupted && session.supportsResume && restartable && (
          <Button
            size="small"
            variant="soft"
            disabled={busy}
            onClick={() => ask(question, intent, { previous: turn, resume: true })}
          >
            {t('继续接收', 'Resume')}
          </Button>
        )}
        {restartable && (
          <Button size="small" disabled={busy} onClick={() => ask(question, intent, { previous: turn })}>
            {phase === 'failed' ? t('重试', 'Retry') : t('重新生成', 'Regenerate')}
          </Button>
        )}
      </div>
    )
  }
  if (intent === 'transfer') return <Assignment turn={turn} session={session} local={local} />
  const choices = [
    { value: 'reply', label: t('帮我拟一份回复', 'Prepare a response') },
    { value: 'transfer', label: t('申请转交处理组', 'Request a transfer'), disabled: !!transfer },
  ]
  return (
    <div className="cp-next">
      {local && (
        <Citation index={1} title={t(...ticket.guide)}>
          {t(...ticket.rule)}
        </Citation>
      )}
      {intent === 'steps' && (turn.choice || turn === thread.turns.at(-1)) && (
        <ShowChoices
          size="small"
          question={t('下一步怎么处理？', 'What should happen next?')}
          options={choices}
          submitted={!!turn.choice}
          allowReselect={false}
          value={turn.choice ? [turn.choice] : []}
          disabled={!turn.choice && busy}
          onSubmit={([value]) =>
            (value === 'reply' || value === 'transfer') &&
            ask(choices.find((option) => option.value === value)!.label, value, { choiceFor: turn })
          }
        />
      )}
    </div>
  )
}

// Selection and internal notes belong to the table. A token received while
// typing in a row must not force a render of its editor.
const TicketTable = memo(function TicketTable({
  activeId,
  onOpen,
}: {
  activeId: string
  onOpen: (item: Ticket) => void
}) {
  const { t } = useTheme()
  const [selected, setSelected] = useState<Key[]>([])
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [search, setSearch] = useState('')
  const records = useMemo(() => {
    const query = search.trim().toLowerCase()
    return tickets.filter((item) =>
      [item.id, ...item.title].some((field) => field.toLowerCase().includes(query)),
    )
  }, [search])
  const narrow = useMediaQuery('(max-width: 680px)')
  // The same keyed cell owns the editor on both sides of the breakpoint.
  // The ID sort moves to the combined header without changing its direction.
  const [order, setOrder] = useState<SortOrder | null>(null)
  const table = useRef<HTMLElement>(null)
  const sortFocused = useRef(false)
  useEffect(() => {
    const host = table.current
    // Only the header button moves. Preserve a keyboard user's place without
    // focusing the table when the user has already moved to another field.
    if (host && sortFocused.current && host.ownerDocument.activeElement === host.ownerDocument.body)
      host.querySelector<HTMLButtonElement>('thead button')?.focus({ preventScroll: true })
  }, [narrow])
  const columns: Column<Ticket>[] = [
    { title: t('工单', 'Ticket'), dataIndex: 'id', width: 102, sorter: true, hidden: narrow },
    {
      title: t('问题', 'Subject'),
      dataIndex: 'title',
      width: 190,
      hidden: narrow,
      render: (title) => t(...title),
    },
    {
      key: 'note',
      title: narrow ? t('工单与备注', 'Ticket and note') : t('内部备注', 'Internal note'),
      dataIndex: 'id',
      width: narrow ? 184 : 240,
      sorter: narrow,
      render: (id, item) => (
        <div className={narrow ? 'cp-cell' : undefined}>
          {narrow && (
            <strong>
              {t(...item.title)} <span className="cp-number">· {id}</span>
            </strong>
          )}
          <Input
            size="small"
            aria-label={id + t(' 内部备注', ' internal note')}
            value={notes[id] ?? ''}
            placeholder={t('仅本地保留', 'Local only')}
            onChange={(e) => {
              const next = e.currentTarget.value
              setNotes((prior) => ({ ...prior, [id]: next }))
            }}
          />
        </div>
      ),
    },
  ]
  return (
    <section
      ref={table}
      className="cp-table"
      aria-label={t('工单表格', 'Ticket table')}
      onFocusCapture={(event) => {
        sortFocused.current = event.target.matches('thead button')
      }}
      onBlurCapture={() => {
        sortFocused.current = false
      }}
    >
      <div className="cp-table-tools">
        <Input
          size="small"
          value={search}
          onChange={(e) => setSearch(e.currentTarget.value)}
          aria-label={t('筛选工单', 'Filter tickets')}
          placeholder={t('按单号或问题筛选', 'Ticket ID or subject')}
        />
        <span>
          {t('已勾选', 'Selected')} {selected.length}
        </span>
        <Button size="small" variant="ghost" disabled={!selected.length} onClick={() => setSelected([])}>
          {t('清空勾选', 'Clear selection')}
        </Button>
      </div>
      <Table
        columns={columns}
        rowKey="id"
        dataSource={records}
        sort={order && { key: narrow ? 'note' : 'id', order }}
        onSortChange={(_, next) => setOrder(next)}
        rowSelection={{ selectedRowKeys: selected, onChange: setSelected }}
        activeRowKey={activeId}
        onRowClick={onOpen}
      />
      <small>
        {t(
          '点击工单行切换对话。勾选和备注仅保留在本页。',
          'Click a row to switch chats. Selections and notes stay on this page.',
        )}
      </small>
    </section>
  )
})

function TicketQueue({ session }: { session: Session }) {
  const { t } = useTheme()
  const { ticket, threads, switchTo } = session
  return (
    <div className="cp-queue" role="group" aria-label={t('工单队列', 'Ticket queue')}>
      <strong>
        <Icon name="list" size={16} />
        {t('工单队列', 'Ticket queue')}
      </strong>
      {tickets.map((item) => {
        const { turns, draft } = threads[item.id] ?? empty
        const assigned = turns.some((turn) => turn.assignment === 'assigned')
        const waiting = turns.some(
          (turn) =>
            turn.submitting ||
            turn.unconfirmed ||
            (turn.decision?.decision === 'approved' && turn.assignment !== 'failed'),
        )
        const review = turns.some(
          (turn) => turn.input.intent === 'transfer' && turn.stream.phase === 'done' && !turn.decision,
        )
        const status = assigned
          ? t('已转交', 'Assigned')
          : waiting
            ? t('待确认', 'Pending')
            : review
              ? t('待审批', 'Review')
              : draft.trim()
                ? t('草稿', 'Draft')
                : turns.length
                  ? t('跟进中', 'Active')
                  : t('待处理', 'Open')
        const showDraft = !!draft.trim() && (assigned || waiting || review)
        const name = t(...item.title)
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={ticket.id === item.id}
            aria-label={
              item.id + ' ' + name + ' · ' + status + (showDraft ? t(' · 草稿', ' · Draft') : '')
            }
            title={name}
            onClick={() => switchTo(item)}
          >
            <b>{name}</b>
            <span>
              {item.id}
              {showDraft && <Icon name="edit" size={12} />}
            </span>
            <small data-attention={waiting || review || undefined}>{status}</small>
          </button>
        )
      })}
    </div>
  )
}

function Prompts({ session }: { session: Session }) {
  const { t } = useTheme()
  const compact = useMediaQuery('(max-width: 640px)')
  const { ask, busy, transfer, assigned } = session
  const prompts = {
    steps: t('建议如何排查？', 'Suggest next steps'),
    reply: t('起草客户回复', 'Draft a reply'),
    transfer: !transfer
      ? t('转交工单', 'Transfer ticket')
      : assigned
        ? t('已转交', 'Assigned')
        : transfer.decision || transfer.submitting || transfer.unconfirmed
          ? t('等待确认', 'Awaiting confirmation')
          : t('等待审批', 'Awaiting approval'),
  }
  const action = (kind: Intent) => (
    <Button
      size="small"
      variant={kind === 'steps' ? 'soft' : 'outline'}
      disabled={busy || (kind === 'transfer' && !!transfer)}
      icon={<Icon size={14} name={kind === 'steps' ? 'spark' : kind === 'reply' ? 'edit' : 'arrow'} />}
      onClick={() => ask(prompts[kind], kind)}
    >
      {prompts[kind]}
    </Button>
  )
  return (
    <div className="cp-prompts">
      {action('steps')}
      {compact ? (
        <Dropdown
          disabled={busy}
          trigger={t('更多', 'More')}
          value=""
          items={[
            { value: 'reply', label: prompts.reply },
            { value: 'transfer', label: prompts.transfer, disabled: !!transfer },
          ]}
          onChange={(value) => {
            if (value === 'reply' || value === 'transfer') ask(prompts[value], value)
          }}
        />
      ) : (
        <>
          {action('reply')}
          {action('transfer')}
        </>
      )}
    </div>
  )
}

export default function Copilot({ adapter }: { adapter?: CopilotAdapter } = {}) {
  const { t } = useTheme()
  const session = useTicketSession(adapter)
  const { ticket, thread, assigned, busy, setDraft, ask, stop, invalidId } = session
  const { draft, turns, simulation } = thread
  const [open, setOpen] = useState(false)
  const [table, setTable] = useState<boolean | undefined>(undefined)
  const touch = useMediaQuery('(hover: none) and (pointer: coarse)')
  const optionId = useId()
  const assistant = t('工单 AI 助手', 'Ticket copilot')
  const items = [
    {
      id: 'customer',
      children: (
        <div className="cp-original">
          <strong>{t('客户留言', 'Customer message')}</strong>
          <p>{t(...ticket.customer)}</p>
        </div>
      ),
    },
    ...(turns.length || adapter
      ? []
      : [{ id: 'hint', children: <AIMessage name={assistant} content={t(...ticket.rule)} /> }]),
    ...turns.flatMap((turn) => [
      { id: 'q' + turn.key, children: <ChatBubble role="user">{turn.input.question}</ChatBubble> },
      {
        id: 'a' + turn.key,
        children: (
          <AIMessage
            name={assistant}
            content={turn.stream.content}
            messageId={turn.stream.messageId}
            streaming={turn.stream.phase === 'streaming'}
            incomplete={turn.stream.phase !== 'streaming' && turn.stream.phase !== 'done'}
            instant
            footer={<ResponseActions turn={turn} session={session} local={!adapter} />}
          />
        ),
      },
    ]),
  ]
  return (
    <section className="au-copilot" aria-label={assistant}>
      <div className="cp-heading">
        <div>
          <h3>{assistant}</h3>
          {!adapter && (
            <p>
              {t(
                '本地模拟 · 按工单匹配预案，不请求模型，刷新后清空。',
                'Local simulation · Ticket playbooks only. No model calls. Reload to reset.',
              )}
            </p>
          )}
        </div>
        <div className="cp-header-actions">
          <Button
            size="small"
            variant="ghost"
            icon={<Icon name={table ? 'list' : 'grid'} size={16} />}
            onClick={() => setTable(!table)}
          >
            {table ? t('队列视图', 'Queue') : t('表格视图', 'Table')}
          </Button>
          {!adapter && (
            <Button
              variant="ghost"
              size="small"
              aria-expanded={open}
              aria-controls={optionId}
              onClick={() => setOpen(!open)}
              icon={<Icon name="settings" size={16} />}
            >
              {t('模拟设置', 'Simulate')}
            </Button>
          )}
        </div>
      </div>
      {!adapter && (
        <div id={optionId} hidden={!open}>
          <Simulation session={session} />
        </div>
      )}
      {!adapter && (simulation.fault || simulation.queryError || simulation.delay) && (
        <div className="cp-notice" role="status">
          <Icon name="info" size={16} />
          {ticket.id}
          {simulation.fault && (
            <span>
              {simulation.fault === 'fail'
                ? t('下次读取将失败', 'Next read will fail')
                : t('下次回答将中断', 'Next answer will be interrupted')}
            </span>
          )}
          {simulation.delay && <span>{t('审批与转交将延迟', 'Receipts delayed')}</span>}
          {simulation.queryError && (
            <span>{t('下次转交查询将失败', 'The next transfer lookup will fail')}</span>
          )}
        </div>
      )}
      {invalidId && (
        <p role="alert">
          {t('无法创建唯一的消息编号，未发送。', 'Could not create a unique message ID. Nothing sent.')}
        </p>
      )}
      {/* Mount on first use and retain selection when returning to the queue. */}
      {table !== undefined && (
        <div hidden={!table}>
          <TicketTable activeId={ticket.id} onOpen={session.switchTo} />
        </div>
      )}
      <div className="cp-workspace" data-table={table || undefined}>
        {!table && <TicketQueue session={session} />}
        <div className="cp-chat">
          <ChatTranscript
            key={ticket.id}
            height={turns.length ? 'var(--cp-window)' : 'auto'}
            historyPageSize={16}
            showScrollHint
            items={items}
            aria-label={
              t(...ticket.title) + ' · ' + ticket.id + (assigned ? ' · ' + t(...ticket.team) : '')
            }
          />
          <Prompts session={session} />
          <Sender
            key={'draft-' + ticket.id}
            autoSize={{ minRows: 1, maxRows: 5 }}
            submitOn={touch ? 'button' : 'enter'}
            value={draft}
            busy={busy}
            onStop={stop}
            onChange={setDraft}
            onSend={(message) =>
              ask(message, /回复|回信|reply|respond/i.test(message) ? 'reply' : 'steps', {
                clearDraft: true,
              })
            }
            placeholder={t('询问排查步骤或拟回复…', 'Ask or draft a reply…')}
          />
        </div>
      </div>
    </section>
  )
}
