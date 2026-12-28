type Demo = { zh: string; en: string; descZh: string; descEn: string; group: 'ai'; code: string }
export const workflowExamples: Record<string, Demo> = {
  ChatTranscript: {
    zh: '对话记录',
    en: 'Chat transcript',
    group: 'ai',
    descZh:
      '按时间顺序传入带稳定 ID 的消息。上滑后按新消息条数提示，逐字更新不重复计数。historyPageSize 控制首次挂载和每次展开的条数，展开完本地历史再调用 onLoadOlder。',
    descEn:
      'Keep stable IDs in chronological order. Scroll up to pause. Appended messages count once, even when streamed. Set historyPageSize to reveal local history in pages before calling onLoadOlder.',
    code: '<ChatTranscript height={190} showScrollHint historyPageSize={3} items={[{id:"1",children:<ChatBubble role="user">When is the reading room open?</ChatBubble>},{id:"2",children:<ChatBubble role="assistant">On weekends it opens at 9 AM.</ChatBubble>},{id:"3",children:<ChatBubble role="user">Can I reserve a seat?</ChatBubble>},{id:"4",children:<ChatBubble role="assistant">Yes, up to one week in advance.</ChatBubble>}]}/>',
  },
  ToolApproval: {
    zh: '工具审批',
    en: 'Tool approval',
    group: 'ai',
    descZh:
      '每次调用使用唯一 id。传 result={null} 等待服务端确认，只有相同 id 的 result 才能显示最终决定。onDecision 成功仅表示已提交，失败可重试。省略 result 时只显示“已记录你的选择”，不会显示已批准。切单时用 pending 保持待确认状态，用 reason 保存理由。授权、幂等和执行均由服务端负责。',
    descEn:
      'Use a unique id and pass result={null} until the server supplies a decision with that id. A resolved onDecision only marks submission. Rejected promises allow retry. Without result the card only says that the choice was recorded, never that it was approved. Keep pending and reason in the host when switching tickets. The server owns authorization, idempotency and execution.',
    code: '<ToolApproval id="plan-42" title="Add route to calendar?" result={null} description="Preview only. Submission waits for server confirmation. The server authorizes and executes the tool." onDecision={()=>Promise.resolve()}/>',
  },
  RunTimeline: {
    zh: '执行时间线',
    en: 'Run timeline',
    group: 'ai',
    descZh:
      '通过 parallel 标识并行组，只传入可公开的步骤和进度。失败项可重试，运行中或排队中的步骤可请求取消，最终状态由宿主更新。',
    descEn:
      'Use parallel to label concurrent steps. Show public progress only. Retry failed steps or request cancellation of queued and running steps. The host supplies final statuses.',
    code: '<RunTimeline items={[{id:"start",title:"Read itinerary",status:"success"},{id:"rail",title:"Look up rail fares",status:"running",parallel:"A"},{id:"bus",title:"Look up bus fares",status:"error",parallel:"A",description:"Request timed out."}]} onRetry={id=>console.log("Retry",id)} onCancel={id=>console.log("Cancel",id)}/>',
  },
  MessageBranches: {
    zh: '消息版本',
    en: 'Message versions',
    group: 'ai',
    descZh: '使用方向键或按钮切换消息版本。onRegenerate 接收当前版本 ID，由应用生成新内容并更新 items。',
    descEn:
      'Use arrow keys or buttons to switch versions. onRegenerate receives the active ID. Generate new content in your app and append it to items.',
    code: '<MessageBranches items={[{id:"walk",children:"Follow the shaded lane to the library."},{id:"tram",children:"Take tram 3 and get off at the library."}]} onRegenerate={id=>console.log("Generate from",id)}/>',
  },
}
