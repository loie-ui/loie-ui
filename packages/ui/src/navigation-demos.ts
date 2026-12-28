export const navigationExamples: Record<
  string,
  { zh: string; en: string; descZh: string; descEn: string; group: 'navigation'; code: string }
> = {
  Breadcrumb: {
    group: 'navigation',
    zh: '面包屑',
    en: 'Breadcrumb',
    descZh: '按层级传入链接或操作。最后一项标识当前页面。',
    descEn: 'Supply links or actions in hierarchical order. The final item identifies the current page.',
    code: '<Breadcrumb items={[{label:"Archive",href:"./"},{label:"Field notes"}]} />',
  },
  Tabs: {
    group: 'navigation',
    zh: '选项卡',
    en: 'Tabs',
    descZh:
      '用方向键、Home 和 End 切换。未指定初始值时显示首个可用面板。value 匹配不到标签时不选中任何一项，显示“没有匹配的内容”。设 loading 可在等待匹配时显示加载提示。value 指向禁用标签时仍显示它的内容，键盘跳过该标签。隐藏面板默认保留草稿，destroyInactive 可卸载其内容。',
    descEn:
      'Use arrow keys, Home and End. With no initial value, the first enabled tab opens. An unknown controlled value shows “No matching content” with no tab selected. Set loading to show progress while waiting for a match. If value names a disabled tab its panel stays visible and keyboard navigation skips it. Hidden panels retain drafts unless destroyInactive is enabled.',
    code: '<Tabs items={[{label:"Map",value:"map",children:"Northern shore"},{label:"Notes",value:"notes",children:"Meet at sunrise."}]} />',
  },
  Menu: {
    group: 'navigation',
    zh: '导航菜单',
    en: 'Navigation menu',
    descZh:
      '通过 value 指定当前页面，不在菜单里的值不会选中任何一项。垂直菜单使用上下键，水平菜单使用左右键。',
    descEn:
      'Use value for the current page. A value outside the menu marks nothing. Navigate with up and down in vertical menus or left and right in horizontal menus.',
    code: '<Menu items={[{value:"overview",label:"Overview"},{value:"library",label:"Library"},{value:"drafts",label:"Drafts",disabled:true}]} />',
  },
  Dropdown: {
    group: 'navigation',
    zh: '下拉菜单',
    en: 'Dropdown',
    descZh: '下拉选项支持方向键和 Esc。open 控制展开，value 控制当前选项。',
    descEn:
      'Browse options with arrow keys or dismiss with Escape. Control visibility with open and selection with value.',
    code: '<Dropdown defaultValue="recent" items={[{value:"recent",label:"Newest first"},{value:"early",label:"Oldest first"}]} />',
  },
  Pagination: {
    group: 'navigation',
    zh: '分页',
    en: 'Pagination',
    descZh: 'total 为记录总数，pageSize 为每页条数。页码从 1 开始。',
    descEn: 'Set total records and pageSize. Page numbers start at 1.',
    code: '<Pagination total={72} pageSize={12} defaultValue={2} />',
  },
  Steps: {
    group: 'navigation',
    zh: '步骤条',
    en: 'Steps',
    descZh:
      '用稳定的 value 标明当前步骤，不在列表里的值不会标出任何一步。可添加说明文字，禁用尚不可进入的步骤。',
    descEn:
      'Identify each step by its stable value. A value outside the list marks no step. Add descriptions or disable steps that are not yet available.',
    code: '<Steps defaultValue="review" items={[{value:"draft",label:"Write"},{value:"review",label:"Review"},{value:"publish",label:"Publish"}]} />',
  },
  Segmented: {
    group: 'navigation',
    zh: '分段选择',
    en: 'Segmented control',
    descZh: '一组互斥选项。支持受控值和方向键选择。受控值不在选项里时不选中任何一项。',
    descEn:
      'Choose one option with a pointer or the arrow keys. A controlled value outside the options selects nothing.',
    code: '<Segmented options={[{value:"list",label:"List"},{value:"grid",label:"Grid"}]} />',
  },
  Anchor: {
    group: 'navigation',
    zh: '页内导航',
    en: 'On-page links',
    descZh: '使用目标元素的 id，不带井号。offset 留出固定页头的空间。',
    descEn: 'Provide element IDs without hash marks. Use offset to account for a sticky header.',
    code: '<div><Anchor items={[{id:"trail-start",label:"Start"},{id:"trail-end",label:"Finish"}]} /><p id="trail-start">Forest gate</p><p id="trail-end">Lake</p></div>',
  },
  BackTop: {
    group: 'navigation',
    zh: '回到顶部',
    en: 'Back to top',
    descZh: '滚动超过 threshold 像素后显示。默认滚动窗口，可通过 target 传入容器的 ref。',
    descEn:
      'Appears at the specified scroll threshold. Set target to a scroll container ref to use it instead of the window.',
    code: '<BackTop threshold={0} />',
  },
  CommandPalette: {
    group: 'navigation',
    zh: '命令面板',
    en: 'Command palette',
    descZh:
      '按标签或关键词检索，用方向键选择，回车确认，通过 onChange 得到命令。入口按钮的名称固定，可用 trigger 自定。可在单个实例启用 Ctrl 或 Cmd + K 快捷键。',
    descEn:
      'Search labels and keywords. Navigate with the arrows and confirm with Enter. The command arrives in onChange. The button keeps its name, or the one you pass as trigger. Enable the Ctrl or Cmd + K shortcut on one instance per page.',
    code: '<CommandPalette items={[{label:"New entry",value:"create",keywords:["draft"]},{label:"Search archive",value:"search"}]} />',
  },
}
