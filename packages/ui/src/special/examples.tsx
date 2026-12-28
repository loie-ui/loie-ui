/** One JSX expression per example so the docs and agent snippets compile identically. */
export const examples: Record<
  string,
  {
    zh: string
    en: string
    descZh: string
    descEn: string
    group: 'ai' | 'fantasy'
    code: string
  }
> = {
  ChatBubble: {
    group: 'ai',
    zh: '消息气泡',
    en: 'Chat bubble',
    descZh: '区分用户和助手消息。通过 streaming 标识尚未完成的回复，footer 用于反馈或引用。',
    descEn:
      'Distinguish assistant and user messages. Set streaming until a reply is complete and put actions in footer.',
    code: '<ChatBubble role="assistant" name="Sol">The archive opens at nine.</ChatBubble>',
  },
  Sender: {
    group: 'ai',
    zh: '消息发送器',
    en: 'Message composer',
    descZh:
      '默认 Enter 发送，Shift + Enter 换行。submitOn 可切换到 Ctrl / ⌘ + Enter 或仅点按钮发送。autoSize 可限制输入行数。输入法选词和长按回车不会重复发送。受控草稿由应用清空。',
    descEn:
      'Use submitOn for Enter, Ctrl / Cmd + Enter, or button-only submission. autoSize bounds the visible rows. IME composition and key repeat never send. The host clears a controlled draft.',
    code: '<Sender autoSize={{minRows:1,maxRows:5}} maxLength={500} onSend={message => console.log(message)} />',
  },
  Citation: {
    group: 'ai',
    zh: '来源引用',
    en: 'Citation',
    descZh: '提供编号和标题。添加 children 显示可展开的原文摘要，href 可指向来源。',
    descEn:
      'Link a numbered source. Supply children for an expandable excerpt and href for the original.',
    code: '<Citation index={1} title="Travel notes" defaultOpen>West gate, 09:00–18:00.</Citation>',
  },
  ThinkingPanel: {
    group: 'ai',
    zh: '处理进度',
    en: 'Activity panel',
    descZh: '用折叠面板展示公开进度和检索摘要，仅显示应用传入的内容。',
    descEn: 'Show user-facing progress and retrieval summaries supplied by the application.',
    code: '<ThinkingPanel defaultOpen>3 documents matched.</ThinkingPanel>',
  },
  ToolCall: {
    group: 'ai',
    zh: '工具调用',
    en: 'Tool activity',
    descZh: '显示工具名称、状态和结果。仅在失败且提供 onRetry 时展示重试按钮。',
    descEn:
      'Show an operation, its status and output. A retry is offered only on failure when onRetry is supplied.',
    code: '<ToolCall name="search.notes" status="success" defaultOpen>5 results</ToolCall>',
  },
  ConversationList: {
    group: 'ai',
    zh: '会话列表',
    en: 'Conversations',
    descZh: '按稳定的会话 ID 切换当前项，支持次要描述和禁用状态。',
    descEn: 'Navigate by stable conversation IDs with optional descriptions and disabled items.',
    code: '<ConversationList defaultValue="lake" items={[{id:"lake",title:"Lake map"},{id:"walk",title:"Forest trail"}]} />',
  },
  PromptList: {
    group: 'ai',
    zh: '建议提问',
    en: 'Suggested prompts',
    descZh: '将常见提问展示为可点击选项，onSelect 返回所选 ID。',
    descEn: 'Render shortcuts for frequent questions. onSelect receives the selected ID.',
    code: '<PromptList items={[{id:"pack",title:"What should I pack?"},{id:"train",title:"Find a train"}]} onSelect={id => console.log(id)} />',
  },
  AttachmentList: {
    group: 'ai',
    zh: '消息附件',
    en: 'Message attachments',
    descZh: '展示文件名和大小。size 使用字节，移除时由调用方更新 items。',
    descEn: 'Display file names and sizes in bytes. Update items when handling onRemove.',
    code: '<AttachmentList items={[{id:"map",name:"Map.pdf",size:8192},{id:"list",name:"Notes.md",size:1024}]} />',
  },
  MessageFeedback: {
    group: 'ai',
    zh: '回答反馈',
    en: 'Response feedback',
    descZh: '有帮助和没帮助互斥，再次点击已选项可清除评分。',
    descEn: 'Choose one reaction or press the selected action again to clear the vote.',
    code: '<MessageFeedback onChange={value => console.log(value)} />',
  },
  TokenMeter: {
    group: 'ai',
    zh: '上下文用量',
    en: 'Token usage',
    descZh: '展示应用传入的用量与上限，超出上限时保留实际读数并给出提示。',
    descEn:
      'Display supplied token counts. Over-limit usage retains the actual reading and adds a warning.',
    code: '<TokenMeter used={12160} limit={32000} />',
  },
  QuestCard: {
    group: 'fantasy',
    zh: '任务卡',
    en: 'Quest checklist',
    descZh: '勾选任务步骤更新整体进度。初始状态读取 done，受控模式传入已完成 ID。',
    descEn:
      'Check quest steps to advance progress. Seed with done or control the completed IDs via value.',
    code: '<QuestCard title="River survey" steps={[{id:"1",title:"Find the bridge",done:true},{id:"2",title:"Record the tide"}]} />',
  },
  InventoryGrid: {
    group: 'fantasy',
    zh: '背包',
    en: 'Inventory',
    descZh: '显示物品数量和星级，选择物品后展开说明。',
    descEn: 'Show inventory quantities and rarity. Select a slot to read its description.',
    code: '<InventoryGrid defaultValue="a" items={[{id:"a",name:"Sunstone",count:3,rarity:4,description:"A warm glow."},{id:"b",name:"Flint",count:8,rarity:2}]} />',
  },
  CollectibleCard: {
    group: 'fantasy',
    zh: '收藏卡',
    en: 'Collectible',
    descZh: '展示一件藏品的图片、说明与星级。使用 onBookmark 持久化收藏状态。',
    descEn: 'Show an item image, description and rarity. Persist favorite changes with onBookmark.',
    code: '<CollectibleCard title="First light" rarity={5} description="A memento from the east ridge." />',
  },
  StatPanel: {
    group: 'fantasy',
    zh: '属性面板',
    en: 'Attributes',
    descZh: '按名称排列数值和单位。数字项设置正数 max 后增加进度条。',
    descEn:
      'Present named values with optional units. Add a positive max to display a numeric progress bar.',
    code: '<StatPanel items={[{label:"Stamina",value:80,max:100},{label:"Speed",value:12,unit:" km/h"}]} />',
  },
  AchievementBadge: {
    group: 'fantasy',
    zh: '成就徽章',
    en: 'Achievement',
    descZh: '以徽章和文字同时区分未解锁与已解锁状态。',
    descEn: 'Communicate achievement status with both a medal and a text label.',
    code: '<AchievementBadge title="Wayfinder" description="Visit all five gates." unlocked />',
  },
  DialogueBox: {
    group: 'fantasy',
    zh: '剧情对话',
    en: 'Dialogue',
    descZh: '展示说话人、对白和分支选项。通过 onSelect 驱动下一段剧情。',
    descEn: 'Render a speaker, dialogue and branching options. Use onSelect to advance the scene.',
    code: '<DialogueBox speaker="Guide" options={[{id:"walk",title:"Take the trail"},{id:"wait",title:"Wait until dawn"}]} onSelect={id => console.log(id)}>Shall we go?</DialogueBox>',
  },
  RewardTrack: {
    group: 'fantasy',
    zh: '阶段奖励',
    en: 'Milestone rewards',
    descZh: '达到阈值后允许领取。涉及实际权益时，由服务端校验领取条件并控制 claimed。',
    descEn:
      'Enable claiming at each threshold. For real rewards, validate eligibility on the server and control claimed.',
    code: '<RewardTrack progress={20} items={[{id:"a",title:"Compass",threshold:10},{id:"b",title:"Lantern",threshold:30}]} />',
  },
  SkillTree: {
    group: 'fantasy',
    zh: '技能树',
    en: 'Skill tree',
    descZh: '用 requires 指定前置技能 ID 列表，先解除依赖项才能取消前置项。',
    descEn: 'List prerequisite IDs in requires. Remove dependent skills before removing a prerequisite.',
    code: '<SkillTree items={[{id:"read",title:"Read maps"},{id:"chart",title:"Chart routes",requires:["read"]}]} />',
  },
  PartyPicker: {
    group: 'fantasy',
    zh: '队伍选择',
    en: 'Party picker',
    descZh: '通过复选框选择队友。达到人数上限后仍可取消已选成员。',
    descEn:
      'Choose party members with checkboxes. You can still deselect members when the party is full.',
    code: '<PartyPicker limit={2} defaultValue={["a"]} items={[{id:"a",title:"Sol"},{id:"b",title:"Iris"},{id:"c",title:"Reed"}]} />',
  },
  RarityFilter: {
    group: 'fantasy',
    zh: '星级筛选',
    en: 'Rarity filter',
    descZh: '星级为 1 至 5，选择全部时值为 0。可通过方向键切换。',
    descEn: 'Use arrow keys to select a tier from 1 to 5. A value of 0 includes all tiers.',
    code: '<RarityFilter defaultValue={3} />',
  },
  LevelProgress: {
    group: 'fantasy',
    zh: '等级进度',
    en: 'Level progress',
    descZh: '显示等级及当前阶段累计值，进度条以 max 为上限。',
    descEn: 'Show a level and its accumulated points. The bar is capped at max.',
    code: '<LevelProgress level={12} value={1200} max={1600} />',
  },
  JournalEntry: {
    group: 'fantasy',
    zh: '手记条目',
    en: 'Journal entry',
    descZh: '使用 YYYY-MM-DD 或带时区的时间戳。按 UTC 日历日期和当前语言显示。',
    descEn:
      'Pass YYYY-MM-DD or a timestamp with a time zone. Dates use the UTC calendar in the active locale.',
    code: '<JournalEntry title="Wind over the hill" date="2026-06-18" location="North ridge">The first windmill appeared at dawn.</JournalEntry>',
  },
}
