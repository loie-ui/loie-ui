type Demo = {
  zh: string
  en: string
  descZh: string
  descEn: string
  group: 'feedback'
  code: string
}
function item(zh: string, en: string, descZh: string, descEn: string, code: string): Demo {
  return { zh, en, descZh, descEn, group: 'feedback', code }
}
export const feedbackExamples: Record<string, Demo> = {
  Modal: item(
    '对话框',
    'Modal',
    '在当前页确认操作，可等待异步提交。',
    'Ask for a decision and optionally await a save operation.',
    '<Modal title="Save changes?" trigger="Save journal">The new version replaces your draft.</Modal>',
  ),
  Drawer: item(
    '抽屉',
    'Drawer',
    '从页面边缘展开详情，关闭后回到原位置。',
    'Inspect details from the edge of the screen.',
    '<Drawer title="Route" trigger="View route"><p>Harbor → West bridge → Summit</p></Drawer>',
  ),
  Tooltip: item(
    '文字提示',
    'Tooltip',
    '鼠标悬停或键盘聚焦时说明控件用途。',
    'Describe a control on hover or keyboard focus.',
    '<Tooltip title="Save a copy to this device"><Button>Export</Button></Tooltip>',
  ),
  Popover: item(
    '气泡卡片',
    'Popover',
    '在触发器附近展开补充信息。',
    'Display additional context next to a trigger.',
    '<Popover title="North camp" content="Open from May to October.">Camp hours</Popover>',
  ),
  Popconfirm: item(
    '气泡确认',
    'Popconfirm',
    '在执行操作前就地二次确认。',
    'Request confirmation next to the action.',
    '<Popconfirm title="Remove bookmark?" okText="Remove">Remove</Popconfirm>',
  ),
  Alert: item(
    '提示条',
    'Alert',
    '让提示信息留在当前内容附近。',
    'Keep a message near the content it describes.',
    '<Alert type="success" message="All changes saved" closable />',
  ),
  Toast: item(
    '轻提示',
    'Toast',
    '短暂显示操作结果。空间不足时排队，显示后才计时。悬停或聚焦时暂停，离开后重新计时。父组件重绘时，相同文字不会延长显示时间。要再次提示相同内容，可以换一个 key。提示跟随同一文档内最上层的弹窗，保留原有主题。',
    'Show a brief update. The timer starts when there is room, pauses on hover or focus and restarts on leave or blur. Rerendering the same text does not extend its lifetime. Change the key to repeat a message. Each toast keeps its theme above the topmost dialog in its document.',
    '<Toast trigger="Show toast" type="success" message="Copied to clipboard" />',
  ),
  Notification: item(
    '通知',
    'Notification',
    '在页面一角显示带详情的通知，长文可滚动。与同一文档里的 Toast 一起排队。嵌入预览中的通知留在预览内。',
    'Show a message in a page corner with scrollable details. Notifications share the toast queue in their own document. Messages in an embedded preview stay inside the preview.',
    '<Notification trigger="Show report" message="Report ready" description="18 journal entries exported." />',
  ),
  Spin: item(
    '加载指示',
    'Spin',
    '表示当前操作仍在进行。',
    'Indicate work in progress.',
    '<Spin label="Saving…" />',
  ),
  Skeleton: item(
    '骨架屏',
    'Skeleton',
    '在正文加载前预留布局空间。',
    'Reserve space before content loads.',
    '<Skeleton rows={3} width={240} />',
  ),
  Result: item(
    '结果页',
    'Result',
    '概括操作结果，并可提供后续入口。',
    'Summarize an outcome and offer next steps.',
    '<Result status="success" title="Trip planned" description="Your route is in the journal." />',
  ),
  LoadingOverlay: item(
    '加载遮罩',
    'Loading overlay',
    '加载期间阻止操作下层内容并提示进度。',
    'Disable covered controls while waiting for data.',
    '<LoadingOverlay label="Syncing…"><div style={{width:240,padding:24}}>Journal entries</div></LoadingOverlay>',
  ),
}
