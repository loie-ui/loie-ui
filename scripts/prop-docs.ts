// Only declarations from the public entry point determine which props are published.
// A shared explanation describes one behaviour. Reused names with different
// contracts (native onChange, picker values, table queries) get local wording.
type Copy = readonly [zh: string, en: string]
type Glossary = Record<string, Copy>
export type DefaultKind =
  'literal' | 'inherited' | 'derived' | 'uncontrolled' | 'native' | 'required' | 'omitted'
export interface PropHelp {
  descZh: string
  descEn: string
  defaultKind: DefaultKind
  defaultZh?: string
  defaultEn?: string
}

const common: Glossary = {
  id: [
    '元素 ID。用于关联标签和说明，同一文档内保持唯一。',
    'Element ID for labels and descriptions. Keep it unique in the document.',
  ],
  className: [
    '附加的 CSS 类名，保留组件自身的样式类。',
    'Adds CSS classes alongside the built-in classes.',
  ],
  style: [
    '局部 React 内联样式。尺寸或定位覆盖可能影响布局。',
    'Local React styles. Width and positioning overrides can change layout.',
  ],
  title: ['标题内容。', 'Heading displayed for this section.'],
  tabIndex: [
    '控制键盘焦点顺序。-1 允许代码聚焦并跳过 Tab 遍历。',
    'Controls tab order. Use -1 for programmatic focus outside the tab sequence.',
  ],
  'aria-label': [
    '无障碍名称。没有可见标签时说明控件用途。',
    'Accessible name describing the control when no visible label is available.',
  ],
  'aria-describedby': [
    '描述文本的元素 ID，多个 ID 用空格分隔。',
    'Space-separated IDs of elements that describe the control.',
  ],
  'aria-labelledby': [
    '提供无障碍名称的一个或多个元素 ID。',
    'IDs of the elements that label the control.',
  ],
  'aria-invalid': [
    '向辅助技术说明当前值未通过校验。',
    'Indicates a validation error to assistive technology.',
  ],
  'aria-expanded': [
    '向辅助技术说明关联区域是否展开。',
    'Reports whether the associated region is expanded.',
  ],
  'aria-pressed': [
    '向辅助技术说明按钮是否按下，mixed 表示混合状态。',
    'Reports a toggle button state. Use mixed for a partial state.',
  ],
  onClick: ['接收 React 点击事件。', 'Receives the React click event.'],
  onKeyDown: [
    '键盘按下时触发，使用 event.key 识别按键。',
    'Handles key presses. Check event.key for the key name.',
  ],
  onFocus: [
    '元素或内部控件获得焦点时触发。',
    'Fires when the element or one of its descendants gains focus.',
  ],
  onBlur: [
    '元素或内部控件失去焦点时触发。',
    'Fires when the element or one of its descendants loses focus.',
  ],
  onScroll: [
    '滚动位置变化时触发，高频操作应限制更新频率。',
    'Receives scroll updates. Throttle expensive work.',
  ],
  children: ['放入组件内部的内容。', 'Content rendered inside the component.'],
  ref: [
    '获取底层元素，用于聚焦、测量或表单操作。',
    'Access the underlying element to focus, measure or manage the form field.',
  ],
  name: ['提交表单时使用的字段名。', 'Field name used when submitting a form.'],
  value: [
    '受控值。将 onChange 的新值写回状态。',
    'Controlled value. Store the next value from onChange and pass it back.',
  ],
  defaultValue: [
    '非受控初值。与 value 二选一。',
    'Initial uncontrolled value. Use either defaultValue or value.',
  ],
  onChange: [
    '用户修改后返回新值。受控用法需要写回 value。',
    'Receives the new value after user input. Update value in controlled mode.',
  ],
  disabled: ['禁用用户操作。', 'Prevents user interaction.'],
  checked: [
    '受控勾选状态。与 defaultChecked 二选一。',
    'Controlled checked state. Use instead of defaultChecked.',
  ],
  defaultChecked: ['非受控时的初始勾选状态。', 'Initial checked state when uncontrolled.'],
  form: [
    '关联表单的 ID，可用于表单外的控件。',
    'ID of the owning form, including for controls rendered outside it.',
  ],
  required: ['要求提供有效值，表单提交前会检查。', 'Requires a valid value when the form is submitted.'],
  readOnly: [
    '允许读取和提交当前值，禁止用户修改。',
    'Keeps the value readable and submittable while preventing edits.',
  ],
  placeholder: [
    '未输入或未选择时的提示文字，仍需为控件提供标签。',
    'Hint for an empty field. Provide a separate label for the control.',
  ],
  autoFocus: ['首次挂载时请求焦点。', 'Requests focus when the control mounts.'],
  autoComplete: [
    '给浏览器的自动填充提示，具体行为取决于浏览器。',
    'Autofill hint interpreted by the browser.',
  ],
  min: ['允许的最小值，格式与输入类型一致。', 'Lower bound in the format of the input type.'],
  max: ['允许的最大值，格式与输入类型一致。', 'Upper bound in the format of the input type.'],
  minLength: ['用户输入的最短长度，按 UTF-16 码元计。', 'Minimum input length in UTF-16 code units.'],
  maxLength: ['用户输入的最长长度，按 UTF-16 码元计。', 'Maximum input length in UTF-16 code units.'],
  step: [
    '数字、日期或时间的有效步长，单位取决于输入类型。',
    'Allowed increment in the units of the numeric, date or time control.',
  ],
  pattern: [
    '供支持此属性的输入类型进行整值校验的正则表达式。',
    'Regular expression matching the entire value for supported input types.',
  ],
  multiple: ['允许用户在同一次操作中选择多项。', 'Allows more than one selection at a time.'],
  inputMode: [
    '提示移动设备显示哪种键盘，输入格式仍须校验。',
    'Requests a mobile keyboard layout. Validate the actual value separately.',
  ],
  action: ['原生表单提交的目标地址。', 'Destination for native form submission.'],
  method: ['原生表单发送数据的 HTTP 方法。', 'HTTP method for native form submission.'],
  onReset: [
    '表单重置事件。需要保留当前值时可取消默认重置。',
    'Form reset event. Prevent the default action to keep current values.',
  ],
  noValidate: ['提交时跳过浏览器的原生表单约束校验。', 'Skips native constraint validation on submit.'],
  href: ['链接跳转地址。', 'Destination URL of the link.'],
  target: ['指定打开链接的浏览上下文，例如 _blank。', 'Browsing context for the link, such as _blank.'],
  rel: [
    '链接与当前页的关系。打开新标签页时可限制来源信息。',
    'Link relationship. Can restrict referrer information for a new tab.',
  ],
  download: [
    '请求下载链接资源，可指定建议文件名。',
    'Requests a download and optionally suggests a filename.',
  ],
  dir: [
    '内容方向。rtl 让支持的布局及方向键从右向左工作。',
    'Text direction. rtl also affects supported layout and arrow-key navigation.',
  ],
  type: [
    '原生输入类型，影响键盘、取值和浏览器校验。',
    'Native input type controlling input UI and validation.',
  ],
  size: [
    '局部尺寸，覆盖当前 ThemeProvider 的控件尺寸。',
    'Overrides the control size inherited from ThemeProvider.',
  ],
  label: ['标注控件用途，供用户识别操作或数据。', 'Identifies the control or the data it presents.'],
  description: ['补充标题或主消息的说明。', 'Supporting detail for the heading or message.'],
  height: ['可视区域高度。数字表示 CSS 像素。', 'Viewport height. A number is in CSS pixels.'],
  width: ['内容区域宽度。数字表示 CSS 像素。', 'Content width. A number is in CSS pixels.'],
  gap: [
    '子项间距。数字表示像素，也可传 CSS gap 值。',
    'Space between children in pixels or a CSS gap value.',
  ],
  icon: ['放在内容前的图标节点。', 'Icon rendered before the content.'],
  variant: [
    '按钮外观，solid 与 primary 均使用实心填充。',
    'Button appearance. Both solid and primary use a filled background.',
  ],
  tone: [
    '按钮语义色，可与 variant 组合表示成功、警告、危险或信息。',
    'Semantic colour for success, warning, danger or information, independent of variant.',
  ],
  block: ['让按钮占满容器的可用宽度。', 'Makes the button fill the available width.'],
  loading: ['显示加载状态。', 'Shows a loading indicator.'],
  actions: ['操作区中的控件。', 'Controls in the action area.'],
  collapsed: [
    '控制桌面侧栏是否收起，与手机抽屉分别维护。',
    'Controls the desktop sidebar independently from the mobile drawer.',
  ],
  defaultCollapsed: ['非受控时是否初始收起。', 'Initial collapsed state when uncontrolled.'],
  onCollapsedChange: [
    '桌面侧栏请求收起或展开时返回目标状态。',
    'Receives the requested desktop sidebar state.',
  ],
  mobileOpen: ['控制窄屏下导航抽屉是否打开。', 'Controls the navigation drawer on narrow screens.'],
  defaultMobileOpen: [
    '手机导航抽屉的非受控初始开关。',
    'Initial uncontrolled state of the mobile drawer.',
  ],
  onMobileOpenChange: [
    '导航抽屉请求打开或关闭时返回目标状态。',
    'Receives the requested mobile drawer state.',
  ],
  first: ['分隔条之前的面板内容。', 'Content of the pane before the divider.'],
  second: ['分隔条之后的面板内容。', 'Content of the pane after the divider.'],
  keys: [
    '按显示顺序列出快捷键。实际按键绑定由应用处理。',
    'Key labels in display order. Bind the shortcut in the application.',
  ],
  as: [
    '用于渲染文本的 HTML 标签，按文档结构选择标题层级。',
    'HTML text element. Choose headings according to document structure.',
  ],
  muted: ['使用次要文字色显示辅助信息。', 'Displays supporting text in the muted colour.'],
  text: ['复制到剪贴板的纯文本。', 'Plain text to copy to the clipboard.'],
  onCopy: ['文本成功写入剪贴板后触发。', 'Runs after the clipboard write succeeds.'],
  onError: [
    '复制失败时接收原始异常，适合提供手动复制入口。',
    'Receives a clipboard failure so the host can offer manual copying.',
  ],
  pressed: ['受控的按下状态。', 'Controls whether the toggle is pressed.'],
  defaultPressed: ['按钮的非受控初始按下状态。', 'Initial pressed state for an uncontrolled toggle.'],
  onPressedChange: ['返回切换后的按下状态。', 'Receives the next pressed state.'],
  direction: ['Flex 主轴方向和排列顺序。', 'Direction and order along the flex axis.'],
  align: ['子项在交叉轴上的对齐方式。', 'Alignment of children on the cross axis.'],
  justify: ['子项在主轴上的分布方式。', 'Distribution of children along the main axis.'],
  wrap: ['可用宽度不足时允许子项换行。', 'Wraps children onto another line when space runs out.'],
  vertical: ['在并排内容之间显示竖直分隔线。', 'Shows a vertical rule between adjacent items.'],
  maxWidth: [
    '限制居中容器的最大宽度。数字表示像素。',
    'Maximum width of the centred container. Numeric values are pixels.',
  ],
  ratio: ['宽度与高度之比，例如 16 / 9。', 'Width divided by height, for example 16 / 9.'],
  header: ['顶部栏中导航按钮旁的内容。', 'Header content next to the navigation button.'],
  nav: [
    '桌面侧栏和窄屏抽屉共用的导航。切换布局时由宿主保留导航状态。',
    'Navigation shared by the sidebar and drawer. Lift navigation state into the host across layout changes.',
  ],
  aside: [
    '工作区旁的辅助面板，在较窄的容器内换行。',
    'Supplementary panel that wraps under the workspace in narrow containers.',
  ],
  breadcrumbs: [
    '按层级排列的路径项，末项代表当前页面。',
    'Path from parent pages to the current page, listed last.',
  ],
  onBack: [
    '提供后显示返回按钮，导航行为由回调处理。',
    'Adds a back button. Handle navigation in this callback.',
  ],
  backLabel: ['返回按钮的无障碍名称。', 'Accessible name for the back button.'],
  separator: ['两级面包屑之间的分隔内容。', 'Content between breadcrumb levels.'],
  position: ['标签栏相对内容面板的位置。', 'Position of the tab list relative to the panels.'],
  destroyInactive: [
    '切走时卸载隐藏面板，面板内部的输入状态会丢失。',
    'Unmounts inactive panels and discards their local state.',
  ],
  orientation: ['导航项的排列方向。', 'Visual orientation of the navigation items.'],
  total: [
    '记录总数，和 pageSize 一起决定页数。页码从 1 开始。',
    'Number of records. Combined with pageSize to determine the number of pages.',
  ],
  pageSize: ['每页包含的记录数。', 'Number of records on each page.'],
  offset: [
    '判断当前段落时预留的顶部距离，单位为像素。',
    'Top offset in pixels for detecting the current section.',
  ],
  threshold: [
    '滚过多少像素后显示按钮。传 0 可常驻显示。',
    'Scroll distance in pixels before showing the button. Zero keeps it visible.',
  ],
  shortcut: [
    '启用 Ctrl/Cmd+K。一个文档只给一个命令面板绑定。',
    'Registers Ctrl/Cmd+K. Enable the shortcut on one palette per document.',
  ],
  open: [
    '受控开关。用 onOpenChange 接收打开或关闭请求。',
    'Controlled visibility. Handle visibility requests in onOpenChange.',
  ],
  defaultOpen: ['非受控时是否默认打开。', 'Initial visibility when uncontrolled.'],
  onOpenChange: [
    '请求显示或隐藏时返回目标状态。传了 open 时需由父级更新。',
    'Receives visibility requests. Update open in the parent when controlled.',
  ],
  trigger: ['用于打开面板的按钮内容。', 'Button content used to open the panel.'],
  invalid: [
    '标记输入无效并设置 aria-invalid。校验规则由应用提供。',
    'Marks the field as invalid via aria-invalid. Supply validation logic separately.',
  ],
  indeterminate: [
    '显示半选状态。提交值仍由实际勾选状态决定。',
    'Shows a partial selection. Form submission still follows checked.',
  ],
  options: [
    '可选项及其显示文案。使用稳定的 value 标识每项。',
    'Choices and visible labels. Give each choice a stable value.',
  ],
  allowClear: [
    '提供清空入口。清空后按控件的值类型通知变更。',
    'Offers a clear button and reports an empty selection.',
  ],
  showSearch: ['展开后提供搜索框筛选候选项。', 'Adds a search field to filter the open list.'],
  onSearch: [
    '接收新的搜索文字，异步加载和取消请求由宿主处理。',
    'Receives the search text. Fetch and cancel remote results in the host.',
  ],
  optionRender: [
    '自定义每个选项的显示内容，仍用 value 识别选项。',
    'Customizes the visible option content without changing its value.',
  ],
  emptyText: ['没有匹配记录时显示的内容。', 'Content displayed when there are no matching records.'],
  maxCount: [
    '多选数量上限。超限的整批选择会被忽略，原来选中的项仍可取消。',
    'Maximum selections in multiple mode. An over-limit batch is ignored. Existing selections may still be removed.',
  ],
  maxTagCount: [
    '多选框收起时最多显示多少个标签，不改变选中数量。',
    'Maximum visible tags in multiple mode. Hidden tags remain selected.',
  ],
  changeOnSelect: [
    '选中中间层时也提交当前路径，关闭时仅叶子可提交。',
    'Allows a partial path to be committed at an intermediate level. Otherwise only leaves commit.',
  ],
  fields: [
    '可筛选字段及各自选项。更换字段会清除上一字段的值。',
    'Filter fields with their options. Changing the field clears previous values.',
  ],
  length: ['验证码期望的字符数。', 'Expected number of verification code characters.'],
  onComplete: [
    '输入达到指定长度且内容发生变化时接收完整验证码。',
    'Receives a changed code when it reaches the required length.',
  ],
  accept: [
    '文件选择器的类型提示。文件内容还需由应用与服务器核验。',
    'File picker hint. Validate the actual file contents in the app and on the server.',
  ],
  maxSize: [
    '单个文件上限，单位为字节。任一文件超限会拒绝本批选择。',
    'Per-file byte limit. An oversized file rejects the whole selection.',
  ],
  onReject: ['每个超限文件各调用一次，接收相应 File。', 'Receives each oversized File individually.'],
  error: ['字段错误说明，并将错误状态关联到子控件。', 'Validation message linked to the field control.'],
  hint: ['输入提示，与子控件的无障碍说明关联。', 'Help text associated with the input.'],
  onAdd: [
    '接收选中的文件。宿主负责分配 ID、上传和中止。',
    'Receives chosen files. The host assigns IDs, uploads and aborts requests.',
  ],
  onMention: ['插入提及后返回被选择的选项。', 'Receives the chosen option when a mention is inserted.'],
  showSelectAll: [
    '显示全选入口，忽略不可选项并遵守选择上限。',
    'Adds a select-all control that skips disabled choices and respects the cap.',
  ],
  ornament: ['控制卡片本身的装饰，不影响其他组件。', 'Toggles decorative details on this card only.'],
  color: [
    '使用语义色名称或受信 CSS 颜色。自定义时检查文字对比度。',
    'Semantic colour name or trusted CSS colour. Check contrast for custom colours.',
  ],
  src: ['图片地址。加载失败时显示备用内容。', 'Image URL. The fallback is shown on load failure.'],
  alt: [
    '图片的替代文字。纯装饰图片可传空字符串。',
    'Image alternative. Pass an empty string for a purely decorative image.',
  ],
  preview: ['允许点击缩略图打开大图预览。', 'Lets a thumbnail open an enlarged preview.'],
  fallback: ['图片无法显示时的备用内容。', 'Content shown when the image is unavailable.'],
  code: ['按纯文本显示和复制的代码字符串。', 'Source displayed and copied as plain text.'],
  language: ['代码块顶部显示的语言名称。', 'Language label displayed above the code.'],
  copyable: ['显示复制代码按钮。', 'Shows the copy button for the code.'],
}

const stateAndData: Glossary = {
  theme: ['选择已注册的主题标识。', 'Selects a registered theme ID.'],
  pack: [
    '已校验的 ThemePack。优先于 theme。外部 .aur 先用角色包读取器解码和转换。',
    'Validated ThemePack overriding theme. Decode and adapt external .aur files before passing them here.',
  ],
  locale: [
    'BCP 47 语言标签。zh 开头使用中文文案，其他语言回退到英语。',
    'BCP 47 locale. Chinese locales use Chinese copy. Other locales fall back to English.',
  ],
  tokens: [
    '覆盖本层视觉变量。修改 primary 时也检查 on-primary 的文字对比度。',
    'Overrides visual tokens in this scope. Check on-primary contrast after changing primary.',
  ],
  messages: [
    '以组件内置英文文案为键补充译文。内层切换语言时不继承上一语言的字典。',
    'Translations keyed by built-in English copy. Changing locale starts a separate dictionary.',
  ],
  mode: [
    '单选使用字符串，多选使用字符串数组。多选时传 mode="multiple"。',
    'Use a string for single selection. For an array of values set mode="multiple".',
  ],
  columns: [
    '列定义。计算列或重复字段需要独立且稳定的 key。',
    'Column definitions. Give computed columns and repeated fields their own stable keys.',
  ],
  rows: ['骨架屏中的占位行数。', 'Number of placeholder rows in the skeleton.'],
  virtual: [
    '普通扁平列表超过 200 项时自动分段渲染。分组、描述和自定义渲染会关闭此优化。',
    'Plain lists over 200 items are windowed automatically. Grouping, descriptions or custom rendering disable windowing.',
  ],
  onCancel: ['用户取消操作时调用。', 'Called when the user cancels.'],
  onClose: ['用户请求关闭时通知宿主。', 'Notifies the host when dismissal is requested.'],
  onRetry: ['用户请求重试时通知宿主。', 'Asks the host to retry the operation.'],
  onRemove: ['通知宿主移除对应 ID 的附件。', 'Asks the host to remove the attachment with this ID.'],
  extra: ['标题旁的附加操作或说明。', 'Supplementary actions or notes beside the title.'],
  footer: ['正文下方的操作或说明区域。', 'Actions or notes below the main content.'],
  dataSource: [
    '表格行数据。远程模式只传当前页，排序和筛选由服务端完成。',
    'Rows to display. In remote mode pass only the current, already sorted and filtered page.',
  ],
  rowKey: [
    '稳定且唯一的行标识。使用字段名或返回键的函数，不能用页内索引代替。',
    'Unique, stable field or key function. Use the same key across pages and queries.',
  ],
  rowSelection: [
    '配置行勾选、禁用规则和跨页选中键。受控时回写 selectedRowKeys。',
    'Configures row selection and disabled rows. Store selectedRowKeys across pages when controlled.',
  ],
  activeRowKey: [
    '高亮当前查看的行，与批量勾选的行分开。',
    'Highlights the current row independently of bulk selection.',
  ],
  onRowClick: [
    '点击数据行时接收记录和行索引。使用 rowKey 保存选择。',
    'Receives the record and index on a row click. Keep persistent selection by row key.',
  ],
  onSortChange: [
    '用户排序后接收列键和方向，方向为 null 时清除排序。',
    'Receives the column key and requested order. A null order clears sorting.',
  ],
  remote: [
    '数据已在服务端分页、排序和筛选。通过 pagination.total 告知总数。',
    'The server supplies the prepared page. Set pagination.total to the full count.',
  ],
  sort: [
    '受控排序。传 null 明确取消排序，省略时由表格管理。',
    'Controlled sort. Pass null for no sort or omit to use internal state.',
  ],
  filters: [
    '按列键设置受控筛选值，传空对象清除条件。',
    'Controlled filters keyed by column. Pass an empty object to clear all filters.',
  ],
  onFilterChange: [
    '用户更改筛选时返回下一组列筛选条件。',
    'Receives the next set of column filters after a user change.',
  ],
  onQueryChange: [
    '一次操作返回一次合并查询和变更原因，加载远程数据时从这里发起请求。',
    'Receives one combined query and reason per interaction. Fetch remote data here.',
  ],
  pagination: [
    '开启分页或配置页码、每页条数和总数。表头全选仅选择本页可选行。',
    'Enables paging or configures page, page size and total. Header selection covers eligible rows on this page.',
  ],
  rowHeight: [
    '固定行高，单位为像素。虚拟滚动要求实际行高一致。',
    'Fixed row height in pixels. Keep virtualized rows at this exact height.',
  ],
  overscan: [
    '可见范围外额外渲染的行数，增大会同时挂载更多节点。',
    'Extra rows rendered outside the viewport. Larger values mount more elements.',
  ],
  onRemoveFilter: [
    '接收要移除的筛选键和页码 1，按新条件一次刷新。',
    'Receives the removed key and page 1. Refresh once with the updated filters.',
  ],
  onClearFilters: [
    '清空筛选时返回页码 1。由宿主更新条件和数据。',
    'Receives page 1 on clearing filters. Update filters and data in the host.',
  ],
  selectedKeys: [
    '完整的跨页选中键，包含当前页以外的记录。',
    'All selected keys, including records on other pages.',
  ],
  onClearSelection: [
    '请求清除全部选中键，包括其他页。',
    'Requests clearing the selection across all pages.',
  ],
  itemKey: [
    '按记录返回唯一且稳定的 React 键，重排时保持同一项身份。',
    'Returns a stable React key so reordered entries keep their identity.',
  ],
  renderItem: ['接收数据项和索引，返回该行内容。', 'Renders a row from its item and index.'],
  onActivate: [
    '点击行或按回车时接收激活项及其索引。',
    'Receives the item and index activated by click or Enter.',
  ],
  shape: ['头像轮廓。', 'Avatar outline.'],
  count: ['要显示的消息数或记录数。', 'Count displayed on the badge.'],
  overflowCount: [
    '超过此值后使用上限和加号显示。',
    'Larger counts display this limit followed by a plus sign.',
  ],
  showZero: ['数量为零时也显示角标。', 'Keeps the badge visible when the count is zero.'],
  dot: ['仅显示提示圆点，隐藏具体数字。', 'Shows a dot in place of the numeric count.'],
  formatOptions: [
    '传给 Intl.NumberFormat 的数值格式，按当前 locale 显示。',
    'Intl.NumberFormat options used with the active locale.',
  ],
  prefix: ['放在数值前的符号或内容。', 'Symbol or content before the value.'],
  suffix: ['放在数值后的单位或内容。', 'Unit or content after the value.'],
  percent: ['百分比进度，使用 0 至 100 的数值。', 'Progress as a percentage between 0 and 100.'],
  showInfo: ['在进度条旁显示进度数值。', 'Displays the numeric progress next to the bar.'],
  status: [
    '结果的语义状态，用于决定图标和颜色。',
    'Semantic outcome used to choose the status icon and colour.',
  ],
  empty: ['列表没有数据时显示的内容。', 'Content displayed when the list is empty.'],
  ordered: ['使用带编号的有序列表。', 'Uses a numbered, ordered list.'],
  expanded: ['受控的展开节点 ID 集合。', 'Controlled list of expanded node IDs.'],
  defaultExpanded: ['非受控模式初始展开的节点 ID。', 'Initially expanded node IDs when uncontrolled.'],
  onExpand: [
    '展开或折叠节点后返回新的展开 ID 集合。',
    'Receives the list of expanded IDs after toggling a node.',
  ],
  activeKeys: ['受控的已展开面板 ID 集合。', 'Controlled list of open panel IDs.'],
  defaultActiveKeys: ['非受控模式初始展开的面板 ID。', 'Initially open panel IDs when uncontrolled.'],
  accordion: ['展开新面板时收起其他面板。', 'Closes other panels when a new panel opens.'],
  index: ['受控的当前页索引，从 0 开始。', 'Controlled zero-based slide index.'],
  defaultIndex: [
    '非受控轮播初始显示的索引，从 0 开始。',
    'Initial zero-based slide index when uncontrolled.',
  ],
  firstDayOfWeek: [
    '周起始日。0 为周日，1 为周一。',
    'Start of the week. Use 0 for Sunday or 1 for Monday.',
  ],
  disabledDate: [
    '传入 YYYY-MM-DD 字符串，返回 true 会禁用该日期。',
    'Return true to disable the given YYYY-MM-DD date.',
  ],
  reverse: ['以相反的顺序展示时间线。', 'Displays the timeline in reverse order.'],
  onSelect: ['选择后返回该项的 ID。', 'Receives the chosen item ID.'],
  onOk: [
    '确认时调用。返回 false 保持弹窗打开，Promise 被拒绝后允许重试。',
    'Runs on confirmation. Return false to stay open. A rejected promise allows another attempt.',
  ],
  okText: ['确认操作的按钮文案。', 'Label of the confirm button.'],
  cancelText: ['取消操作的按钮文案。', 'Label of the cancel button.'],
  maskClosable: ['点击弹窗外的遮罩是否可取消。', 'Allows a click on the backdrop to dismiss the dialog.'],
  placement: ['浮层相对触发控件的首选位置。', 'Preferred position relative to the trigger.'],
  content: ['浮层中显示的正文。', 'Content shown inside the popover.'],
  onConfirm: [
    '用户点击确认后调用。实际业务操作由宿主执行。',
    'Runs on confirmation. The host performs the business action.',
  ],
  message: ['提示的主要内容。', 'Main text of the notice.'],
  closable: ['是否提供手动关闭入口。', 'Shows a dismiss button.'],
  duration: [
    '显示时长，单位为毫秒。0 表示常驻。排队时不计时，悬停或聚焦结束后重新计满。',
    'Milliseconds on screen. Zero keeps it open. Waiting notices do not expire. Leaving hover or focus restarts the timer.',
  ],
  animated: ['启用骨架屏的加载动画。', 'Enables the skeleton loading animation.'],
}

const conversation: Glossary = {
  question: ['展示在选项上方的提问内容。', 'Question shown above the available answers.'],
  allowOther: [
    '提供自填答案入口。自填文字不能与已有选项 ID 冲突。',
    'Offers a free-text answer. Avoid a value equal to an existing option ID.',
  ],
  otherPlaceholder: ['自填答案为空时的输入提示。', 'Placeholder for a custom answer.'],
  submitLabel: ['多选模式下确认提交的按钮文案。', 'Label of the multiple-choice submit button.'],
  submitted: [
    '受控的已回答状态。提交后由父级确认，省略时成功后由组件记录。',
    'Controls whether the answer was recorded. Omit to let the component record success.',
  ],
  defaultSubmitted: [
    '未传 submitted 时的初始已回答状态。',
    'Initial answered state when submitted is omitted.',
  ],
  onSubmittedChange: [
    '处理函数接受回答后通知父级确认已回答状态。',
    'Notifies the parent after the submit handler accepts an answer.',
  ],
  allowReselect: [
    '处理函数结束 5 秒后仍未确认时才允许手动重选。涉及写入时可关闭。',
    'Allows manual reselection five seconds after the handler finishes without confirmation. Disable for side effects.',
  ],
  onReselect: [
    '用户主动重选时使旧请求失效，避免迟到的结果覆盖新答案。',
    'Invalidate the old request when the reader reopens the question.',
  ],
  onSubmit: [
    '接收答案数组。抛错、拒绝 Promise 或返回 false 时保留输入并允许重试。',
    'Receives an array of answers. Throw, reject or return false to keep the draft for a retry.',
  ],
  followThreshold: [
    '距离底部多少像素内恢复自动跟随。',
    'Distance in pixels from the bottom that resumes auto-follow.',
  ],
  historyPageSize: [
    '先显示最后 N 条消息。展开完本地内容后才请求较早的记录。',
    'Starts with the most recent N messages. Older local rows are revealed before requesting history.',
  ],
  showScrollHint: [
    '视口上方还有内容时显示查看上文的入口。',
    'Offers navigation to previous content above the viewport.',
  ],
  onFollowChange: ['仅在自动跟随状态发生变化时返回新状态。', 'Notifies only when auto-follow changes.'],
  hasMore: ['是否仍有更早的远程消息可加载。', 'Indicates that the host has earlier messages to load.'],
  onLoadOlder: [
    '请求更早的消息。把数据加到数组前面，保持已有消息 ID 不变。',
    'Requests earlier messages. Prepend them without changing IDs of existing messages.',
  ],
  result: [
    '省略仅在本地回显。传 null 等待结果，只有 ID 匹配的决定才会显示为已确认。',
    'Omit for local echo. Pass null to await a verdict. Only a matching decision confirms the request.',
  ],
  pending: [
    '已提交但尚未得到确认，保持锁定以防重复操作。',
    'Keeps an already submitted request locked while awaiting confirmation.',
  ],
  reason: [
    '受控的审批理由。切换会话时按审批 ID 保存。',
    'Controlled reason. Store it by request ID across conversations.',
  ],
  onReasonChange: ['理由输入变化时返回最新文本。', 'Receives the current text as the reason changes.'],
  onDecision: [
    '提交待确认的决定。授权、去重和执行由服务端负责。',
    'Submits a proposed decision. The server authorizes, deduplicates and executes it.',
  ],
  busy: [
    '已有操作正在处理，暂时禁止重复触发。',
    'Marks an operation as in progress to prevent duplicate actions.',
  ],
  onRegenerate: [
    '请求为当前分支生成替代回复，宿主负责更新分支列表。',
    'Requests an alternative reply for the visible branch. Update items in the host.',
  ],
  role: [
    '消息在对话中的身份，影响布局和样式。',
    'Conversation role used for message placement and styling.',
  ],
  avatar: ['消息旁展示的头像节点。', 'Avatar displayed beside the message.'],
  streaming: [
    '标记消息仍在生成。增量正文由宿主传入。',
    'Marks an in-progress reply. Supply cumulative content from the host.',
  ],
  onSend: [
    '发送去掉首尾空白的非空消息。受控模式下由父级清空或恢复草稿。',
    'Receives a trimmed, non-empty message. Clear or restore controlled drafts in the parent.',
  ],
  onStop: [
    '请求停止当前生成。回调中应同步中止实际连接。',
    'Requests stopping generation. Abort the underlying connection here.',
  ],
  submitOn: [
    '选择回车、Ctrl/Cmd+Enter 或仅按钮提交。输入法组字期间不会提交。',
    'Chooses Enter, Ctrl/Cmd+Enter or button-only submission. Composition does not submit.',
  ],
  autoSize: [
    '随消息增高。传 true 时为 1–6 行，可用 minRows 和 maxRows 设限。',
    'Grows with the message. True uses 1–6 rows. Configure minRows and maxRows to change the bounds.',
  ],
  used: ['当前上下文已使用的令牌数。', 'Number of tokens already consumed.'],
  limit: [
    '上下文令牌预算，和 used 一起计算使用比例。',
    'Token budget for computing the fraction consumed.',
  ],
  dragEffect: [
    '悬浮拖动时的握持姿态。auto 左侧牵手、右侧提袖，缺姿态时仍能移动。',
    'Held pose while dragging. Auto uses a hand on the left or a sleeve on the right when available.',
  ],
  skin: [
    '受信任的本地 PNG 资源或宿主已校验的像素皮肤。',
    'Trusted local PNG assets or a pixel skin validated by the host.',
  ],
  motion: [
    '像素皮肤显式开启后才播放动作。系统减少动态效果始终优先。',
    'Opt in to playback for pixel skins. System reduced motion always takes precedence.',
  ],
  scope: [
    '仅监听指定区域内的组件反馈和焦点。密码反馈只看聚焦与离开，不读取输入、按键或内容长度。',
    'Scope for local feedback and focus. Password reactions use focus changes only. They never inspect values, lengths or keystrokes.',
  ],
  mecha: [
    '受控的机甲形态开关，需要皮肤提供对应立绘。',
    'Controlled armour mode. The skin must provide the matching artwork.',
  ],
  defaultMecha: ['未传 mecha 时是否以机甲形态出现。', 'Initial armour mode when mecha is omitted.'],
  onMechaChange: ['用户请求切换形态时返回目标状态。', 'Receives the requested armour state.'],
  collapsible: [
    '能否收起桌宠。关闭时保持展开并隐藏收起入口。',
    'Allows minimizing the companion. False keeps it expanded and removes that control.',
  ],
  steps: [
    '任务步骤及状态，未传 value 时使用每步的 done 初始化。',
    'Quest steps. Each done flag seeds the initial selection when value is omitted.',
  ],
  image: ['藏品封面地址。', 'Cover image URL for the collectible.'],
  imageAlt: ['封面的替代文字。', 'Text alternative for the cover.'],
  rarity: ['藏品稀有度级别。', 'Rarity tier of the collectible.'],
  bookmarked: ['受控收藏状态。', 'Controls whether the item is bookmarked.'],
  defaultBookmarked: [
    '未传 bookmarked 时的初始收藏状态。',
    'Initial bookmark state when bookmarked is omitted.',
  ],
  onBookmark: ['收藏或取消收藏时接收新状态。', 'Receives the requested bookmark state.'],
  unlocked: ['是否显示为已解锁。', 'Shows the achievement as unlocked.'],
  speaker: ['说话者名称。', 'Name of the speaker.'],
  progress: ['当前进度，达到相应里程碑后可领取奖励。', 'Current progress toward the reward milestones.'],
  claimed: ['由宿主维护的已领取奖励 ID。', 'Reward IDs already claimed, controlled by the host.'],
  defaultClaimed: [
    '未传 claimed 时初始已领取的奖励 ID。',
    'Initial claimed IDs when claimed is omitted.',
  ],
  onClaim: [
    '用户领取时返回奖励 ID，实际发放和持久化由宿主负责。',
    'Receives the requested reward ID. Grant and persist rewards in the host.',
  ],
  date: ['日历日期、ISO 时间字符串或 Date 对象。', 'Calendar day, ISO timestamp or Date object.'],
  location: ['条目显示的地点名称。', 'Place name displayed with the entry.'],
}

const itemLists: Glossary = {
  Breadcrumb: [
    '从上一级到当前页的路径，末项标记为当前页。',
    'Path from ancestors to the current page. The last item is current.',
  ],
  Tabs: [
    '用 value 关联标签与面板，children 放该页内容。',
    'Pairs each tab and panel by value. Its children hold the panel content.',
  ],
  Menu: [
    '菜单项。用稳定的 value 对应当前页面。',
    'Menu entries with stable values for matching the current page.',
  ],
  Dropdown: ['下拉操作列表，禁用项不可选。', 'Menu actions. Disabled entries cannot be chosen.'],
  Steps: [
    '有序步骤。以 value 标识步骤，description 放说明。',
    'Ordered steps identified by value with optional descriptions.',
  ],
  Anchor: [
    '目标区域的 ID 和标签。ID 不含开头的 #。',
    'Section IDs without the leading hash and their navigation labels.',
  ],
  CommandPalette: [
    '命令、显示名和搜索关键词。用 onChange 分派选中的命令。',
    'Commands with labels and search keywords. Dispatch a chosen command from onChange.',
  ],
  UploadQueue: [
    '由宿主维护的文件队列。重试时增加 attempt，防止旧进度覆盖新进度。',
    'Host-managed uploads. Increment attempt on retry to distinguish late progress events.',
  ],
  VirtualList: [
    '完整数据列表，仅渲染视口及预留范围内的行。',
    'Full dataset. Only the visible rows and buffer are mounted.',
  ],
  Descriptions: ['每项提供一对标签和对应内容。', 'Pairs each field label with its displayed value.'],
  List: ['传给 renderItem 的原始数据。', 'Source entries passed to renderItem.'],
  Tree: [
    '树形节点。用唯一 ID 区分各层中同名的节点。',
    'Tree nodes. Use unique IDs to disambiguate labels across levels.',
  ],
  Collapse: [
    '面板标题和可展开的内容，通过面板 ID 控制开关。',
    'Panel headings and collapsible content identified by panel ID.',
  ],
  Carousel: ['按展示顺序排列的轮播页。', 'Slides in display order.'],
  Timeline: ['按事件顺序排列的时间线内容。', 'Timeline entries in event order.'],
  ChatTranscript: [
    '每条消息使用稳定的 id 和 children。增量更新沿用原 id，较早消息加在前面。',
    'Messages with stable IDs and children. Reuse the ID for deltas and prepend older messages.',
  ],
  RunTimeline: [
    '工具运行阶段及状态。重试和取消按阶段 ID 处理。',
    'Run steps and statuses. Target retries and cancellations by step ID.',
  ],
  MessageBranches: [
    '同一问题的多个回答版本，每版提供独立 ID 和内容。',
    'Alternative replies to one question, each with a distinct ID and content.',
  ],
  ConversationList: ['按 ID 切换的会话及标题。', 'Conversation IDs and their display titles.'],
  PromptList: [
    '可快速选择的提问项。点击后按 ID 通知应用。',
    'Suggested prompts. Selecting a prompt reports its ID.',
  ],
  AttachmentList: [
    '附件 ID、文件名、字节大小和可选的可访问地址。',
    'Attachment IDs, names, byte counts and optional URLs.',
  ],
  InventoryGrid: [
    '物品 ID、名称、数量和预览信息。',
    'Items identified by ID with names, quantities and preview details.',
  ],
  StatPanel: [
    '数值和单位。数值项传正数 max 后可以展示进度。',
    'Values and units. A positive max enables a progress bar for numeric entries.',
  ],
  RewardTrack: ['带有领取门槛和独立 ID 的奖励。', 'Rewards with IDs and progress thresholds.'],
  SkillTree: [
    '技能节点及前置依赖。每项 ID 应稳定且唯一。',
    'Skill nodes and prerequisites. Give each node a distinct, stable ID.',
  ],
  PartyPicker: ['可加入队伍的成员，选中项按 ID 识别。', 'Eligible party members identified by ID.'],
}

const button: Glossary = {
  value: ['表单提交按钮的值。和 name 一起使用。', 'Submit button value, used together with name.'],
  type: [
    '原生按钮行为。表单提交需显式设置 submit。',
    'Native button behaviour. Set submit explicitly to submit a form.',
  ],
  loading: [
    '显示加载图标并禁止点击，按钮文案仍保留。',
    'Replaces the icon with a spinner and disables clicks while keeping the label.',
  ],
}
const pixels: Copy = ['以 CSS 像素指定显示尺寸。', 'Display size in CSS pixels.']
const choiceValue: Copy = [
  '选中的 value 数组。单选也使用数组，最多一项。',
  'Array of selected values, with at most one entry in single mode.',
]
const choiceChange: Copy = [
  '返回更新后的选中值数组，与提交答案是独立事件。',
  'Receives the updated array of selected values.',
]
const choiceMax: Copy = [
  '多选时的数量上限。单选只能选一项。',
  'Cap for multiple selections. Single mode allows one.',
]
const select: Glossary = {
  value: [
    '受控选中值。单选为空字符串时也可匹配同值选项，多选使用数组。',
    'Controlled selection. An empty string can identify a real option. Multiple mode uses an array.',
  ],
  onChange: [
    '返回选项的 value。单选为字符串，多选为字符串数组。',
    'Receives the selected string or an array of strings in multiple mode.',
  ],
  loading: [
    '列表正在加载。异步请求和旧结果丢弃由调用方处理。',
    'Shows that choices are loading. The host fetches data and discards late responses.',
  ],
}
const multi: Glossary = {
  value: [
    '受控的选中值数组。取消单项时保留其余选中项。',
    'Controlled list of selected values. Removing one preserves the rest.',
  ],
  onChange: [
    '返回选中值数组。提供 name 时每项分别写入表单。',
    'Receives the selected values. With name each value is a separate form entry.',
  ],
}
const optionKey: Copy = [
  '受控选项值，与选项的 value 精确匹配。',
  'Controlled selection matched against option values.',
]
const pickerNoWindow: Copy = [
  '该优化仅用于普通扁平列表，此控件保留分层渲染。',
  'Windowing only applies to flat lists. This control keeps its hierarchical layout.',
]
const actions: Glossary = {
  onCancel: [
    '传回文件 ID 和尝试序号。由宿主中止对应上传。',
    'Receives the file ID and attempt. Abort that upload in the host.',
  ],
  onRemove: ['按文件 ID 和尝试序号请求从队列移除。', 'Requests removal by file ID and attempt number.'],
  onRetry: [
    '传回失败文件的 ID 和尝试序号，供宿主开始下一次上传。',
    'Identifies the failed file and attempt so the host can start another upload.',
  ],
}
const edits: Glossary = {
  value: ['受控的输入文本。使用 onChange 写回最新内容。', 'Controlled text. Update it in onChange.'],
  onChange: ['输入变化时接收完整字符串。', 'Receives the full text as it changes.'],
}
const controlledSet: Glossary = {
  value: ['当前选中的 ID 数组，交由父级维护。', 'Controlled array of selected IDs.'],
  onChange: ['接收下一组已选 ID。', 'Receives the next set of selected IDs.'],
}
const triggerChild: Copy = [
  '触发文字或单个能接收焦点和交互事件的 React 元素。',
  'Trigger text or one focusable React element that accepts interaction events.',
]
const byComponent: Record<string, Glossary> = {
  ThemeProvider: {
    mode: [
      '选择浅色、深色或跟随系统。system 服务端先输出浅色。',
      'Light, dark or system preference. System mode starts light on the server.',
    ],
    theme: [
      '当前作用域的注册主题 ID。切换外观时保持应用的 React key 稳定。',
      'Registered theme ID for this scope. Keep the app key stable while switching appearance.',
    ],
    children: [
      '共享此处主题、控件尺寸、语言和方向的内容。',
      'Subtree sharing the theme, control size, locale and direction.',
    ],
    size: [
      '当前作用域的控件尺寸，支持单个组件覆盖。',
      'Control size for this subtree. Individual components can override it.',
    ],
  },
  ElementSeal: {
    size: pixels,
    label: [
      '有含义时传无障碍名称。省略时作为装饰。',
      'Accessible name for a meaningful seal. Omit for a decorative seal.',
    ],
  },
  Icon: {
    size: pixels,
    name: ['图标名称，取自本版本的 iconNames。', 'Icon identifier from the installed iconNames list.'],
  },
  IconButton: {
    ...button,
    name: ['要显示的图标名。', 'Icon to display.'],
    label: [
      '按钮的无障碍操作名称，例如“删除附件”。',
      'Accessible action name, for example “Remove attachment”.',
    ],
  },
  Button: button,
  CopyButton: {
    ...button,
    children: [
      '未复制时的按钮内容，复制后短暂显示操作结果。',
      'Idle button label. A short success or failure message replaces it after copying.',
    ],
  },
  ToggleButton: {
    ...button,
    variant: [
      '指定固定按钮外观。省略时外观随按下状态切换。',
      'Sets a fixed appearance. Omit to let it change with the pressed state.',
    ],
  },
  Grid: {
    columns: [
      '指定列数、CSS 列轨道或各断点的列配置。缺少的断点沿用较小断点的值。',
      'Column count, CSS track list or responsive map. Missing breakpoints inherit the last smaller value.',
    ],
  },
  Splitter: {
    value: ['第一块面板的宽度百分比。', 'Controlled width of the first pane as a percentage.'],
    defaultValue: ['第一块面板的非受控初始宽度百分比。', 'Initial percentage width of the first pane.'],
    onChange: [
      '拖动或用键盘调整时返回宽度百分比。',
      'Receives the width percentage after a drag or keyboard adjustment.',
    ],
    min: ['第一块面板的最小宽度百分比。', 'Minimum width percentage of the first pane.'],
    max: ['第一块面板的最大宽度百分比。', 'Maximum width percentage of the first pane.'],
  },
  PageHeader: { level: ['标题层级，对应 h1、h2 或 h3。', 'Heading level, rendered as h1, h2 or h3.'] },
  Tabs: {
    value: [
      '受控标签值。没有匹配项时显示空状态。命中禁用项仍保留该面板。',
      'Controlled tab value. A missing match shows the empty state. A matching disabled tab keeps its panel.',
    ],
    variant: [
      '标签外观，可用下划线、卡片或胶囊样式。',
      'Visual style of the tab list, such as line, card or pill.',
    ],
    loading: [
      '选项仍在加载且没有匹配标签时显示加载提示，已有匹配面板继续可用。',
      'Shows a loading hint when no tab matches yet. A matching panel stays available.',
    ],
  },
  Menu: {
    value: [
      '受控的当前页。值不在列表时不标记任何页面。',
      'Current page value. An unknown value marks no page as current.',
    ],
  },
  Segmented: { value: optionKey },
  Steps: {
    value: [
      '当前步骤的 value，未匹配时不标记当前或已完成的步骤。',
      'Current step value. An unknown value marks no current or completed step.',
    ],
  },
  Pagination: {
    value: ['受控页码，从 1 开始。', 'Controlled page number, starting at 1.'],
    onChange: ['接收用户请求的页码，从 1 开始。', 'Receives the requested one-based page number.'],
  },
  Anchor: {
    value: [
      '当前段落 ID，省略时根据滚动位置跟踪。',
      'Current section ID. Omit to track the scroll position.',
    ],
  },
  BackTop: {
    target: [
      '目标滚动容器的 ref。省略时滚动当前窗口。',
      'Ref to a scroll container. Omit to scroll the window.',
    ],
  },
  CommandPalette: {
    onChange: [
      '选中命令时接收命令值，由宿主执行对应操作。',
      'Receives a command value. The host performs the action.',
    ],
    value: [
      '受控命令值。入口标签由 trigger 或面板名决定。',
      'Controlled command value. The trigger or palette name labels the entry.',
    ],
  },
  InputNumber: {
    value: ['受控数值，传 null 可清空输入。', 'Controlled number. Pass null to clear the field.'],
    onChange: [
      '接收数字，清空或无法读为数值时为 null。',
      'Receives a number, or null when the field contains no valid number.',
    ],
  },
  AutoComplete: {
    ...edits,
    options: [
      '浏览器可提示的字符串列表，仍允许输入其他内容。',
      'Suggested strings for the native datalist. Other input remains possible.',
    ],
    autoComplete: [
      '此控件指定 off，候选由 options 提供。',
      'The component sets this to off and uses options for suggestions.',
    ],
  },
  SearchInput: {
    onSearch: [
      '用户触发搜索时接收输入框当前文字。',
      'Receives the current text when a search is requested.',
    ],
  },
  Switch: { onChange: ['返回新的布尔开关状态。', 'Receives the next boolean checked state.'] },
  Slider: { onChange: ['拖动后返回数值。', 'Receives the numeric position.'] },
  Rate: {
    value: ['受控评分，0 表示尚未评分。', 'Controlled rating. Zero indicates no rating.'],
    max: ['最高评分，显示 1 到 50 个选项。', 'Maximum rating. Displays 1 to 50 options.'],
  },
  DatePicker: { value: ['受控日期，格式为 YYYY-MM-DD。', 'Controlled date in YYYY-MM-DD format.'] },
  TimePicker: {
    value: ['受控的本地时间字符串，例如 09:30。', 'Controlled local time string, such as 09:30.'],
  },
  ColorPicker: {
    value: ['传入浏览器颜色输入框的颜色字符串。', 'Colour string supplied to the native colour input.'],
  },
  DateRangePicker: {
    name: [
      '可传两个字段名，也可共用一个名称并用 FormData.getAll 读取。',
      'Supply two field names or use one for both endpoints and read it with FormData.getAll.',
    ],
    value: [
      '起止日期组成的二元组，每项使用 YYYY-MM-DD 或空字符串。',
      'Start and end dates, each a YYYY-MM-DD string or an empty string.',
    ],
    onChange: ['接收更新后的完整起止日期。', 'Receives both dates when either endpoint changes.'],
  },
  RadioGroup: { value: optionKey },
  Select: select,
  TreeSelect: {
    ...select,
    virtual: pickerNoWindow,
    options: [
      '按 children 嵌套的选项。节点 value 在整棵树中必须唯一。',
      'Nested options linked by children. Use unique values across the tree.',
    ],
  },
  MultiSelect: { ...select, ...multi },
  Transfer: {
    ...multi,
    value: ['右侧已选列表的值，按数组受控。', 'Controlled list of the values on the right-hand side.'],
  },
  Cascader: {
    ...select,
    virtual: pickerNoWindow,
    options: [
      '用 children 组织分支，完整路径标识一个选项。',
      'Nested branches. A full path identifies a choice.',
    ],
    value: [
      '受控路径，从根到目标节点依次提供 value。',
      'Controlled path of values from the root to the selected node.',
    ],
    onChange: [
      '返回从根开始的完整路径，清空时返回空数组。',
      'Receives the full path from the root, or an empty array when cleared.',
    ],
  },
  AttributeSelect: {
    value: [
      '由字段、操作符和选中值数组组成的完整条件。',
      'Controlled field, operator and selected values.',
    ],
    onChange: [
      '接收完整条件。切换字段时自动清空旧值。',
      'Receives the full condition. Switching fields clears the previous values.',
    ],
  },
  OtpInput: {
    ...edits,
    pattern: [
      '控件根据 length 生成纯数字校验规则，会覆盖传入的 pattern。',
      'The control overrides pattern with a digits-only rule matching length.',
    ],
  },
  Mentions: {
    ...edits,
    options: ['输入 @ 后用于匹配的提及项。', 'Mention candidates matched after typing @.'],
  },
  TagsInput: {
    ...multi,
    onChange: ['返回编辑后的完整标签数组。', 'Receives the full list of edited tags.'],
  },
  CheckboxGroup: { ...multi, max: choiceMax },
  ChoiceGroup: { value: choiceValue, onChange: choiceChange, max: choiceMax },
  ShowChoices: {
    value: choiceValue,
    onChange: choiceChange,
    max: choiceMax,
    busy: [
      '宿主在卡片外重试时传 true。等待期间不可再次提交。恢复为 false 不表示已成功。',
      'Set while the host retries an answer outside this card. Locks input until released. Only submitted confirms the result.',
    ],
  },
  Upload: {
    onChange: [
      '接收本次选择。任一文件超限时清空旧选择并返回空数组。',
      'Receives the selected files. An oversized file clears the prior selection and returns an empty array.',
    ],
    multiple: [
      '允许一次选多个文件，超限仍整批拒绝。',
      'Allows selecting several files at once. The size limit still applies to the entire selection.',
    ],
  },
  UploadQueue: actions,
  Form: {
    onSubmit: [
      '接收原生表单的 React 提交事件。调用 preventDefault 会跳过 onFinish。',
      'Receives the React form event. Calling preventDefault skips onFinish.',
    ],
    onFinish: [
      '校验通过且提交未取消时接收 FormData，提供后将阻止原生页面跳转。',
      'Receives FormData on an uncancelled submit and prevents native navigation.',
    ],
  },
  Field: {
    children: [
      '单个表单控件，接收关联标签、说明和错误状态。',
      'One form control that receives the label, description and error state.',
    ],
    required: [
      '显示必填标记并向子控件传递 required。',
      'Shows the required indicator and passes required to the child.',
    ],
  },
  Tag: {
    onClose: [
      '显示移除按钮。点击后由宿主移除标签。',
      'Adds a remove button. The host removes the tag when clicked.',
    ],
  },
  Table: {
    virtual: [
      '按需渲染可见行和宽表体列。单元格应保持固定高度。',
      'Windows body rows and wide columns. Keep cells at a fixed height.',
    ],
    height: ['表体高度，单位为 CSS 像素，表头另计。', 'Body height in CSS pixels, excluding the header.'],
  },
  TableToolbar: {
    filters: [
      '当前筛选标签的键和名称，实际查询由宿主维护。',
      'Keys and labels of applied filters. Store query state in the host.',
    ],
    actions: [
      '操作节点或接收完整选中键列表的渲染函数。',
      'Controls or a renderer receiving all selected keys.',
    ],
  },
  Progress: { status: ['进度状态，影响进度条的语义提示。', 'Semantic state of the progress bar.'] },
  VirtualList: {
    renderItem: [
      '按数据项和索引渲染固定高度的非交互行。点击或键盘操作用 onActivate。',
      'Renders a fixed-height, non-interactive row. Handle activation with onActivate.',
    ],
  },
  Avatar: {
    name: [
      '显示名称，缺少图片时用于生成首字母。',
      'Display name used to derive initials when there is no image.',
    ],
    size: pixels,
  },
  Statistic: {
    value: [
      '要展示的原始数值，数值格式由 formatOptions 决定。',
      'Value to present. Format numeric values with formatOptions.',
    ],
  },
  Descriptions: { columns: ['每行最多显示的项目数。', 'Maximum entries per row.'] },
  Tree: {
    value: [
      '当前节点 ID，展开状态由 expanded 单独维护。',
      'Selected node ID. Expansion is controlled separately by expanded.',
    ],
  },
  Collapse: { onChange: ['接收当前展开的面板 ID 数组。', 'Receives all expanded panel IDs.'] },
  Carousel: {
    onChange: ['接收新的轮播页索引，从 0 开始。', 'Receives the next zero-based slide index.'],
  },
  Calendar: {
    value: [
      '受控的 YYYY-MM-DD 日历日期，不进行时区换算。',
      'Controlled calendar day in YYYY-MM-DD form, independent of time zones.',
    ],
  },
  Image: { loading: ['传给图片元素的加载策略。', 'Loading strategy passed to the image element.'] },
  Countdown: {
    target: ['截止时刻，传 Date 或 Unix 毫秒时间戳。', 'Deadline as a Date or Unix milliseconds.'],
    onFinish: ['倒计时到期时通知应用。', 'Notifies the host when the countdown expires.'],
  },
  Heatmap: {
    columns: ['按顺序提供热力图列名。', 'Column labels in display order.'],
    rows: [
      '行标题和与列对应的数值，null 表示缺少数据。',
      'Row labels and values in column order. Null represents missing data.',
    ],
    onSelect: [
      '选中时接收行索引、列索引和对应数值。',
      'Receives row index, column index and value on selection.',
    ],
  },
  Modal: {
    footer: [
      '自定义底部操作区。传 null 隐藏默认按钮。',
      'Custom action area. Pass null to hide the default buttons.',
    ],
  },
  Drawer: {
    footer: [
      '抽屉底部的自定义操作区，省略时不渲染。',
      'Custom actions at the bottom. Omit to hide the footer.',
    ],
    placement: ['抽屉从屏幕哪一侧进入。', 'Screen edge where the drawer opens.'],
  },
  Tooltip: { children: triggerChild },
  Popover: { children: triggerChild },
  Popconfirm: { children: triggerChild },
  Alert: { type: ['提示类型，决定图标和配色。', 'Notice type controlling the icon and colour.'] },
  Toast: {
    type: ['轻提示的语义状态。', 'Semantic status of this toast.'],
    onClose: ['手动关闭或计时结束时调用。', 'Runs on dismissal or expiry.'],
  },
  Notification: {
    type: ['通知的语义状态。', 'Semantic status of this notification.'],
    onClose: ['手动关闭或计时结束时调用。', 'Runs on dismissal or expiry.'],
  },
  Spin: { size: pixels },
  Skeleton: { rows: ['骨架屏占位行的数量。', 'Number of placeholder lines.'] },
  Result: { extra: ['结果页的额外操作区。', 'Additional actions for this result.'] },
  LoadingOverlay: {
    loading: [
      '展示遮罩并阻止操作被覆盖的内容。',
      'Shows the loading layer and makes covered content inert.',
    ],
  },
  ChatTranscript: {
    loading: [
      '标记正在加载较早的对话记录，避免重复请求。',
      'Marks a history request in progress to prevent duplicate loads.',
    ],
  },
  ToolApproval: {
    id: [
      '本次调用的唯一编号。每次新请求必须换 ID。',
      'Unique invocation ID. Use a new ID for every request.',
    ],
  },
  RunTimeline: {
    onCancel: ['宿主按阶段 ID 中止对应任务。', 'Aborts the requested step by ID in the host.'],
    onRetry: ['宿主按阶段 ID 重试对应任务。', 'Retries the requested step by ID in the host.'],
  },
  MessageBranches: {
    value: [
      '当前消息版本 ID，未匹配时显示第一版。',
      'Current branch ID. An unmatched value displays the first version.',
    ],
  },
  ChatBubble: { name: ['消息作者的显示名。', 'Display name of the message author.'] },
  Sender: {
    ...edits,
    value: [
      '父级保存的草稿。收到 onSend 后由父级清空。',
      'Draft owned by the parent. Clear it in the parent after onSend.',
    ],
  },
  Citation: {
    index: [
      '展示在来源标题前的引用编号，使用传入值。',
      'Citation number shown as supplied before the source title.',
    ],
    href: ['来源地址。有效链接将在新标签页中打开。', 'Source URL. Valid links open in a new tab.'],
  },
  ThinkingPanel: { pending: ['标记处理仍在进行。', 'Marks the activity as still in progress.'] },
  ToolCall: {
    name: ['给用户看的工具名称。', 'Tool name displayed to the reader.'],
    status: ['工具实际运行状态，由宿主更新。', 'Execution status supplied by the host.'],
  },
  ConversationList: { value: ['受控的当前会话 ID。', 'Controlled ID of the active conversation.'] },
  MessageFeedback: {
    value: ['当前评价。传 null 表示未评价。', 'Current feedback. Null indicates no rating.'],
  },
  DeskCompanion: {
    idleRotation: [
      '随机待机，默认关闭。开启后每隔 15–35 秒选择当前造型可用的日常动作。minDelay 和 maxDelay 使用毫秒，范围 3000–300000。交互或点播优先。',
      'Random idle actions, off by default. When enabled, choose a gesture after 15–35 quiet seconds. minDelay and maxDelay accept 3000–300000 ms. Interactions and manual requests take priority.',
    ],
    actionSet: [
      '内置角色按比例选择的本地图集。只接收受信的相对路径。传入 skin 时忽略，外来包只能使用自身动作。',
      'Local sheets for each built-in proportion. Use trusted relative paths. Ignored when skin is supplied. Imported packs play only their own clips.',
    ],
    action: [
      '点播一次动作，传 name 和 requestId。同一动作再次播放时换一个 requestId。普通重渲染不会重头播放。',
      'Play once by name and requestId. Change requestId to replay the same action. Rendering again does not restart it.',
    ],
    onActionEnd: [
      '点播完成、被打断或资源不可用时返回 name、requestId 和 status。卸载不再通知。',
      'Receives name, requestId and status on completion, interruption or unavailability. Unmount is silent.',
    ],
    playbackPaused: [
      '暂停当前点播或待机帧。解除后从原位置继续。隐藏、收起或减少动效会释放播放器。',
      'Freeze the current performance frame and resume in place. Hiding, minimizing or reducing motion releases playback.',
    ],
    onCollapsedChange: [
      '收起或重新展开时返回收起状态。',
      'Receives the new minimized state after minimizing or reopening.',
    ],
    onSleepChange: [
      '休眠或唤醒时返回休眠状态。',
      'Receives the new sleep state after resting or waking.',
    ],
    mode: [
      '随内容排版或显式悬浮。拖动和贴边仅适用于悬浮模式。',
      'Inline or floating position. Dragging and docking use floating mode.',
    ],
    variant: [
      '省略时优先标准版。只有 Q 版含可用动作的旧皮肤沿用 Q 版。显式选择始终优先。',
      'Prefers classic unless only the chibi style has usable motion. An explicit choice always wins.',
    ],
  },
  QuestCard: controlledSet,
  InventoryGrid: { value: ['当前选中的物品 ID。', 'Controlled ID of the selected item.'] },
  DialogueBox: {
    options: ['可选的回复列表。点击后传回 ID。', 'Available replies. Choosing one reports its ID.'],
  },
  SkillTree: controlledSet,
  PartyPicker: {
    ...controlledSet,
    limit: ['可加入队伍的成员数量上限。', 'Maximum number of party members.'],
  },
  RarityFilter: {
    value: ['当前稀有度等级。0 表示显示全部。', 'Selected rarity tier. Zero includes all tiers.'],
  },
  LevelProgress: {
    value: ['当前等级已经累计的数值。', 'Amount accumulated in the current level.'],
    max: ['升级所需的总量。', 'Target amount for this level.'],
    level: ['当前等级编号。', 'Current level number.'],
  },
}

const native: Glossary = {
  title: [
    '原生 title 提示，不能代替可见标签。',
    'Native title hint. Also provide a visible label where needed.',
  ],
  onChange: [
    '原生字段的 React 事件。从 event.currentTarget.value 读取文本。',
    'React change event. Read text from event.currentTarget.value.',
  ],
  rows: ['文本域可见的行数。', 'Number of visible lines in the text area.'],
  multiple: [
    '仅在对应的原生输入类型支持时允许多值。',
    'Allows multiple values for supported native input types.',
  ],
}
const inputToggle = new Set(['Checkbox', 'Radio', 'Switch'])
const namedSizesOnly = new Set([
  'InputNumber',
  'Checkbox',
  'Switch',
  'Slider',
  'DatePicker',
  'TimePicker',
  'ColorPicker',
])
const textSizes = new Set(['Input', 'PasswordInput', 'SearchInput', 'AutoComplete', 'OtpInput'])
const freeValue = new Set([
  'Statistic',
  'LevelProgress',
  'Button',
  'CopyButton',
  'ToggleButton',
  'IconButton',
  'Checkbox',
  'Radio',
  'Switch',
])
const inputToggleDescription: Glossary = {
  onChange: [
    '接收 React 变更事件，从 event.currentTarget.checked 读取勾选状态。',
    'React change event. Read event.currentTarget.checked for the selection.',
  ],
  value: [
    '勾选时随表单提交的值。勾选状态由 checked 控制。',
    'Form value when checked. Control the selection with checked.',
  ],
  defaultValue: [
    '原生字段的初始表单值。初始勾选状态用 defaultChecked。',
    'Initial form value. Set defaultChecked for the initial selection.',
  ],
}
const fallback = { ...common, ...stateAndData, ...conversation }
function explanation(component: string, key: string, isNative: boolean, source?: string): Copy {
  const specific = byComponent[component]?.[key]
  if (specific) return specific
  if (key === 'items' && itemLists[component]) return itemLists[component]
  if (key === 'size' && namedSizesOnly.has(component))
    return [
      '用 small、medium 或 large 覆盖当前尺寸。数字不能切换控件尺寸。',
      'Use small, medium or large to override the control size. A number cannot select a size.',
    ]
  if (key === 'size' && textSizes.has(component))
    return [
      '字符串覆盖控件尺寸。数字传给输入框的原生 size，只对支持字符宽度的类型有效。',
      'Named sizes override the control size. A number sets the native character width on input types that support it.',
    ]
  if (isNative && inputToggle.has(component) && inputToggleDescription[key])
    return inputToggleDescription[key]
  if (isNative && native[key]) return native[key]
  const pair = fallback[key]
  if (!pair) throw new Error('Missing prop explanation for ' + component + '.' + key)
  // Keep the original public JSDoc where it describes the same contract.
  // Wrapper-specific descriptions above take precedence over base interface docs.
  if (
    source &&
    !isNative &&
    !source.includes('@') &&
    !source.includes('{') &&
    !/[\u0080-\uffff]/.test(source) &&
    source.length < 230 &&
    ![
      'className',
      'size',
      'value',
      'pack',
      'submitted',
      'virtual',
      'duration',
      'rowHeight',
      'trigger',
    ].includes(key)
  )
    return [pair[0], source]
  return pair
}

// Defaults hidden behind a wrapper, a shared helper or a CSS constraint must
// be verified separately. A destructured initializer takes priority.
const pickerDefaults = { defaultOpen: 'false', showSearch: 'false', allowClear: 'false' }
const notices = { type: "'info'", closable: 'true' }
const bubble = { placement: "'top'", defaultOpen: 'false' }
const dialog = { maskClosable: 'true', defaultOpen: 'false' }
const nativeButton = { type: "'button'" }
const extras: Record<string, Record<string, string>> = {
  ThemeProvider: {
    theme: "'neutral'",
    size: "'medium'",
    mode: "'light'",
    locale: "'zh-CN'",
    dir: "'ltr'",
  },
  IconButton: { ...nativeButton, variant: "'ghost'" },
  ToggleButton: nativeButton,
  CopyButton: { ...nativeButton, variant: "'outline'", size: "'small'" },
  Tabs: { destroyInactive: 'false', loading: 'false' },
  TextArea: { rows: '4' },
  Pagination: { defaultValue: '1' },
  PasswordInput: { autoComplete: "'current-password'" },
  Dropdown: { defaultValue: "''", defaultOpen: 'false' },
  CommandPalette: { defaultValue: "''", defaultOpen: 'false', shortcut: 'false' },
  Select: { ...pickerDefaults, mode: "'single'", maxTagCount: '3' },
  MultiSelect: { ...pickerDefaults, maxTagCount: '3' },
  TreeSelect: { ...pickerDefaults, mode: "'single'", maxTagCount: '3' },
  Cascader: { ...pickerDefaults, changeOnSelect: 'false' },
  AutoComplete: { autoComplete: "'off'" },
  DateRangePicker: { defaultValue: "['', '']" },
  Transfer: { defaultValue: '[]' },
  OtpInput: { defaultValue: "''", inputMode: "'numeric'", autoComplete: "'one-time-code'" },
  CheckboxGroup: { showSelectAll: 'false', defaultValue: '[]' },
  ChoiceGroup: { defaultValue: '[]' },
  Table: { overscan: '4', rowHeight: 'small 32/38 · medium 40/48 · large 52/60 (virtual/normal)' },
  Modal: dialog,
  Drawer: dialog,
  Tooltip: bubble,
  Popover: bubble,
  Popconfirm: bubble,
  Alert: { type: "'info'", closable: 'false' },
  Toast: { ...notices, duration: '3000' },
  Notification: { ...notices, duration: '5500' },
  ToolApproval: { pending: 'false' },
}

const provider: Copy = ['继承当前主题配置', 'Inherited from the current provider']
const firstAvailable: Copy = ['首个可用项', 'First enabled item']
const singleInitial: Copy = [
  '单选无占位符时为首个可用项，其他情况为空',
  'First enabled item in single mode without a placeholder, otherwise empty',
]
const virtualDefault: Copy = ['普通列表超过 200 项时启用', 'Plain lists over 200 items']
const noticeInitial: Copy = ['有触发按钮时关闭，否则显示', 'Closed with a trigger, otherwise open']
const behaviours: Record<string, Glossary> = {
  ThemeProvider: {
    pack: ['未指定 theme 时继承父级的 pack', 'Inherit the parent pack when theme is omitted'],
    tokens: ['当前主题与父级的覆盖值', 'Theme with inherited overrides'],
    messages: ['同语言继承父级译文', 'Inherit translations for the same locale'],
  },
  ElementSeal: { theme: provider },
  ToggleButton: { variant: ['按下时 primary，否则 outline', 'primary when pressed, otherwise outline'] },
  CopyButton: { children: ['复制', 'Copy'], icon: ['复制或成功图标', 'Copy or success icon'] },
  Link: { rel: ['_blank 时为 noopener noreferrer', 'noopener noreferrer for _blank'] },
  Card: { ornament: ['neutral 关闭，其他主题开启', 'Off for neutral, on for other themes'] },
  Empty: { description: ['暂无数据', 'No data'] },
  Tabs: { defaultValue: firstAvailable },
  Menu: { defaultValue: firstAvailable },
  Segmented: { defaultValue: firstAvailable },
  Steps: { defaultValue: firstAvailable },
  Anchor: { defaultValue: ['第一项 ID', 'First item ID'] },
  BackTop: { target: ['当前窗口', 'Current window'] },
  CommandPalette: {
    placeholder: ['输入关键词…', 'Search commands…'],
    trigger: ['面板的无障碍名称或“命令面板”', 'Accessible name or “Command palette”'],
  },
  Dropdown: { trigger: ['选中项名称或“更多选项”', 'Selected label or “More options”'] },
  RadioGroup: {
    defaultValue: ['未选择', 'No selection'],
    name: ['组件生成唯一组名', 'Generated group name'],
  },
  Rate: { name: ['组件生成唯一组名', 'Generated group name'] },
  OtpInput: { pattern: ['由 length 决定数字位数', 'Exactly length digits'] },
  Mentions: { placeholder: ['输入 @ 提及成员', 'Type @ to mention someone'] },
  TagsInput: { placeholder: ['输入后按回车', 'Press Enter to add'] },
  InputNumber: { defaultValue: ['空输入框', 'Empty field'] },
  Slider: { defaultValue: ['取 min 的数值', 'Numeric min'] },
  Select: { defaultValue: singleInitial, virtual: virtualDefault },
  TreeSelect: {
    defaultValue: singleInitial,
    virtual: ['层级列表不分段', 'No windowing for hierarchical options'],
  },
  MultiSelect: { defaultValue: ['未选择', 'No selection'], virtual: virtualDefault },
  Cascader: {
    defaultValue: ['空路径', 'No path'],
    virtual: ['级联列表不分段', 'No windowing for cascades'],
  },
  AttributeSelect: { defaultValue: ['首个可用字段、属于、值为空', 'First enabled field, is, no values'] },
  Field: { required: ['沿用子控件 required', 'Child control’s required prop'] },
  Table: {
    rowKey: ['依次使用记录的 key、id', 'Record key, then id'],
    rowHeight: [
      '虚拟/普通行高（px）按小、中、大分别为 32/38、40/48、52/60',
      'Virtual/regular height in px by size: 32/38, 40/48, 52/60',
    ],
    height: ['虚拟模式 480 px，普通模式自适应', '480 px for virtual rows, otherwise auto'],
    rowSelection: ['不显示勾选框', 'No selection column'],
  },
  Upload: {
    children: ['选择文件', 'Choose files'],
    maxSize: ['此控件不限制大小', 'No control-level size limit'],
  },
  Badge: { label: ['数量或“有更新”', 'Count or “New activity”'] },
  Progress: { percent: ['进度不确定', 'Indeterminate progress'], label: ['进度', 'Progress'] },
  Tree: { label: ['目录', 'Directory'] },
  Countdown: { label: ['倒计时', 'Countdown'] },
  Carousel: { label: ['轮播', 'Carousel'] },
  Image: { fallback: ['图片不可用', 'Image unavailable'] },
  CodeBlock: { language: ['代码', 'Code'] },
  List: { empty: ['内置空状态', 'Built-in empty state'], itemKey: ['数组下标', 'Array index'] },
  Calendar: { firstDayOfWeek: ['en-US 为周日，其他语言为周一', 'Sunday for en-US, Monday otherwise'] },
  Modal: {
    width: ['480 px，受视口限制', '480 px within viewport limits'],
    footer: ['取消和确定按钮', 'Cancel and OK buttons'],
  },
  Drawer: {
    width: ['左右 410 px，上下占满可用宽度', '410 px on the sides, full width at top or bottom'],
  },
  Toast: { defaultOpen: noticeInitial },
  Notification: { defaultOpen: noticeInitial },
  ShowChoices: {
    otherPlaceholder: ['其他，请输入', 'Other, please specify'],
    submitLabel: ['确认选择', 'Confirm selection'],
  },
  Sender: { label: ['消息内容', 'Message'], placeholder: ['输入消息…', 'Write a message…'] },
  Popover: { title: ['详情', 'Details'] },
  ThinkingPanel: { title: ['处理记录', 'Activity'] },
  StatPanel: { title: ['属性', 'Attributes'] },
  ChatTranscript: { historyPageSize: ['挂载现有全部消息', 'All supplied messages'] },
  ChatBubble: {
    avatar: ['助手显示徽章，传 null 可隐藏', 'Seal for assistant. Pass null to hide'],
    name: ['根据 role 显示“助手”或“我”', 'Assistant or You according to role'],
  },
  MessageBranches: { defaultValue: ['第一版', 'First branch'] },
  DeskCompanion: {
    variant: ['标准版，兼容只有 Q 版动作的旧皮肤', 'Classic, with a fallback for chibi-only motion'],
    idleRotation: ['关闭随机待机', 'Random idle off'],
    skin: ['内置星点', 'Built-in companion'],
    motion: [
      '像素皮肤关闭，内置和 PNG 开启，遵守减少动态偏好',
      'Off for pixel skins, on for built-in and PNG art, subject to reduced motion',
    ],
  },
}
const uncontrolled: Glossary = {
  value: ['由 defaultValue 初始化', 'Initialized by defaultValue'],
  checked: ['由 defaultChecked 初始化', 'Initialized by defaultChecked'],
  open: ['由 defaultOpen 初始化', 'Initialized by defaultOpen'],
  pressed: ['由 defaultPressed 初始化', 'Initialized by defaultPressed'],
  collapsed: ['由 defaultCollapsed 初始化', 'Initialized by defaultCollapsed'],
  mobileOpen: ['由 defaultMobileOpen 初始化', 'Initialized by defaultMobileOpen'],
  expanded: ['由 defaultExpanded 初始化', 'Initialized by defaultExpanded'],
  activeKeys: ['由 defaultActiveKeys 初始化', 'Initialized by defaultActiveKeys'],
  submitted: ['由 defaultSubmitted 初始化', 'Initialized by defaultSubmitted'],
  bookmarked: ['由 defaultBookmarked 初始化', 'Initialized by defaultBookmarked'],
  claimed: ['由 defaultClaimed 初始化', 'Initialized by defaultClaimed'],
  mecha: ['由 defaultMecha 初始化', 'Initialized by defaultMecha'],
}
const specialUncontrolled: Record<string, Glossary> = {
  ToolApproval: {
    result: ['仅记录本页选择', 'Local choice only'],
    reason: ['本地维护空白理由', 'Local empty reason'],
  },
  Table: {
    sort: ['内部管理，初始无排序', 'Internal, initially unsorted'],
    filters: ['内部管理，初始无筛选', 'Internal, initially unfiltered'],
  },
  Carousel: { index: ['由 defaultIndex 初始化', 'Initialized by defaultIndex'] },
  QuestCard: { value: ['读取 steps 中的 done', 'Initial done flags in steps'] },
}
// Effective behaviour for omitted options. Keep these separate from actual
// initializer values so a caller can still distinguish false from undefined.
const implicit: Glossary = {
  loading: ['不显示加载状态', 'Not loading'],
  disabled: ['不主动禁用', 'No explicit disable'],
  invalid: ['不设置错误标记', 'No invalid marker'],
  indeterminate: ['不显示半选', 'No partial mark'],
  busy: ['没有外部忙碌标记', 'No external busy state'],
  required: ['可选填', 'Optional input'],
  block: ['按内容宽度', 'Intrinsic width'],
  multiple: ['单选', 'Single selection'],
  accordion: ['可展开多项', 'Multiple panels may open'],
  wrap: ['单行', 'Single line'],
  vertical: ['水平分隔线', 'Horizontal divider'],
  reverse: ['按原顺序', 'Original order'],
  streaming: ['不显示生成光标', 'No streaming caret'],
  maxCount: ['不限制数量', 'No selection cap'],
  pending: ['不标记等待', 'Not marked pending'],
  defaultOpen: ['初始收起', 'Initially closed'],
  okText: ['确定', 'OK'],
  cancelText: ['取消', 'Cancel'],
  emptyText: ['没有匹配项', 'No matches'],
}
function omission(
  component: string,
  key: string,
  isNative: boolean,
  required: boolean,
  literal?: string,
): [DefaultKind, Copy?] {
  if (required) return ['required']
  if (component === 'ThemeProvider' && key in extras.ThemeProvider) {
    const first = literal ?? extras.ThemeProvider[key]
    return ['inherited', ['最外层 ' + first + '，内层继承', 'Root ' + first + ', inherited when nested']]
  }
  const controlled =
    specialUncontrolled[component]?.[key] ??
    (key === 'value' && freeValue.has(component) ? undefined : uncontrolled[key])
  if (controlled) return ['uncontrolled', controlled]
  const derived = behaviours[component]?.[key]
  if (derived)
    return [derived === provider || component === 'ThemeProvider' ? 'inherited' : 'derived', derived]
  if (key === 'tone')
    return [
      'derived',
      ['variant 为 danger 时取 danger，否则 default', 'danger for variant="danger", otherwise default'],
    ]
  if (literal !== undefined) return ['literal']
  if (key === 'emptyText' && component === 'Table') return ['derived', ['暂无数据', 'No data']]
  if (key === 'placeholder' && ['Select', 'MultiSelect', 'TreeSelect', 'Cascader'].includes(component))
    return ['derived', ['请选择', 'Select an option']]
  if (key === 'max' && ['ShowChoices', 'CheckboxGroup', 'ChoiceGroup'].includes(component))
    return ['derived', ['多选不限制数量', 'No cap in multiple mode']]
  if (!isNative && implicit[key]) return ['derived', implicit[key]]
  if (key === 'size') return ['inherited', provider]
  return [isNative ? 'native' : 'omitted']
}
export function propHelp(
  component: string,
  key: string,
  {
    native = false,
    required = false,
    initializer,
    jsdoc,
  }: { native?: boolean; required?: boolean; initializer?: string; jsdoc?: string } = {},
): PropHelp & { default?: string } {
  const [descZh, descEn] = explanation(component, key, native, jsdoc)
  const literal = initializer ?? extras[component]?.[key]
  const [defaultKind, copy] = omission(component, key, native, required, literal)
  return {
    descZh,
    descEn,
    defaultKind,
    ...(literal !== undefined ? { default: literal } : {}),
    ...(copy ? { defaultZh: copy[0], defaultEn: copy[1] } : {}),
  }
}
