type Demo = {
  zh: string
  en: string
  descZh: string
  descEn: string
  group: 'layout' | 'forms' | 'data' | 'navigation'
  code: string
}
export const enterpriseExamples: Record<string, Demo> = {
  AppShell: {
    zh: '工作区布局',
    en: 'App shell',
    group: 'layout',
    descZh:
      '桌面侧栏和窄屏抽屉独立开关。调整窗口宽度时，主区保留输入草稿。导航内容如需跨屏保留状态，请把状态放到父组件。',
    descEn:
      'Desktop collapse and mobile drawer state are independent. The workspace keeps drafts across resizes. Lift navigation state to the parent to retain it across breakpoints.',
    code: '<AppShell header={<strong>Workspace</strong>} nav={<Link href="#/themes">Themes</Link>}><Input aria-label="Draft" placeholder="Type a draft, then resize"/></AppShell>',
  },
  PageHeader: {
    zh: '页头',
    en: 'Page header',
    group: 'navigation',
    descZh: '用 breadcrumbs 标出当前位置，onBack 交给应用路由处理。嵌入子页面时调整 level。',
    descEn:
      'Use breadcrumbs to show the current page and connect onBack to your router. Choose a heading level for nested pages.',
    code: '<PageHeader title="Field notes" level={2} breadcrumbs={[{label:"Workspace"},{label:"Field notes"}]} description="Shared with your team" actions={<CopyButton text="Field notes">Copy title</CopyButton>}/>',
  },
  TableToolbar: {
    zh: '表格工具栏',
    en: 'Table toolbar',
    group: 'data',
    descZh:
      '传入跨页选中的全部键。移除筛选时，宿主用回调中的筛选键和第一页页码发起一次查询。左右方向键可以切换操作。',
    descEn:
      'Supply all selected keys across pages. Use the removed key and page 1 from one callback to refresh once. Arrow keys move between actions.',
    code: '<TableToolbar filters={[{key:"team",label:"Design"}]} selectedKeys={["A15","B02"]} actions={keys=><CopyButton text={keys.join(", ")}>Copy IDs</CopyButton>}/>',
  },
  UploadQueue: {
    zh: '上传队列',
    en: 'Upload queue',
    group: 'forms',
    descZh:
      '宿主负责请求和取消。文件 ID 唯一，重试时递增 attempt 并重置进度。用 updateUploadQueue 忽略已取消或过期的事件。',
    descEn:
      'The host owns requests and cancellation. Use unique IDs. Increment attempt and reset progress on retry. Use updateUploadQueue to ignore canceled or stale events.',
    code: '<UploadQueue items={[{id:"f1",name:"notes.pdf",attempt:1,status:"uploading",progress:67},{id:"f2",name:"index.json",attempt:2,status:"success"}]}/>',
  },
  TagsInput: {
    zh: '标签输入',
    en: 'Tags input',
    group: 'forms',
    descZh: '回车确认标签，支持中英文逗号和换行分隔的粘贴。表单对每个已确认的标签提交一次同名字段。',
    descEn:
      'Press Enter to add a tag or paste comma-separated or multiline text. Committed tags submit as repeated form entries.',
    code: '<TagsInput name="topics" defaultValue={["Design","Research"]}/>',
  },
  Mentions: {
    zh: '提及成员',
    en: 'Mentions',
    group: 'forms',
    descZh:
      '输入 @，用上下方向键选择，回车插入，Esc 取消。onChange 接收完整文本，onMention 接收选中的候选项。',
    descEn:
      'Type @, navigate with arrows, press Enter to insert or Escape to dismiss. onChange receives the full text and onMention receives the chosen option.',
    code: '<Mentions options={[{label:"Mira",value:"mira"},{label:"Robin",value:"robin"}]}/>',
  },
  ScrollArea: {
    zh: '滚动区域',
    en: 'Scroll area',
    group: 'layout',
    descZh: '指定高度后，上下边缘阴影提示还有内容可滚动。支持键盘聚焦和原生滚动。',
    descEn:
      'Set a height to reveal shadows at edges with more content. The region supports keyboard focus and native scrolling.',
    code: '<ScrollArea height={124} aria-label="Notes">{Array.from({length:12},(_,i)=><p key={i}>Field note {i+1}</p>)}</ScrollArea>',
  },
  VirtualList: {
    zh: '虚拟列表',
    en: 'Virtual list',
    group: 'data',
    descZh:
      '固定行高，按视口和缓冲区渲染。传稳定键并保持行内无交互控件。方向键、翻页键、Home 和 End 定位，回车触发 onActivate。',
    descEn:
      'Use fixed-height rows with stable keys and non-interactive content. Only visible and buffered options render. Navigate with arrows, Page Up, Page Down, Home and End. Enter calls onActivate.',
    code: '<VirtualList height={176} rowHeight={44} items={Array.from({length:10000},(_,i)=>i+1)} itemKey={id=>id} renderItem={id=><span>Record {id}</span>}/>',
  },
}
