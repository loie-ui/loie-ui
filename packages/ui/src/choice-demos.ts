export const choiceExamples: Record<
  string,
  {
    zh: string
    en: string
    descZh: string
    descEn: string
    group: 'forms' | 'ai'
    code: string
  }
> = {
  Radio: {
    group: 'forms',
    zh: '单选按钮',
    en: 'Radio',
    descZh: '相同 name 的单选按钮共享选中状态。监听原生 change 事件。',
    descEn: 'Radios with a shared name are mutually exclusive and emit native change events.',
    code: '<Space><Radio name="pace" value="slow" defaultChecked>Slow</Radio><Radio name="pace" value="fast">Fast</Radio></Space>',
  },
  CheckboxGroup: {
    group: 'forms',
    zh: '复选框组',
    en: 'Checkbox group',
    descZh: '用字符串数组控制勾选状态。全选操作会跳过禁用项并遵守选择上限。',
    descEn: 'Bind an array of values. Select all skips disabled items and observes the limit.',
    code: '<CheckboxGroup label="Topics" name="topics" showSelectAll defaultValue={["trails"]} options={[{label:"Trails",value:"trails"},{label:"Museums",value:"museums"},{label:"Food",value:"food"}]}/>',
  },
  ChoiceGroup: {
    group: 'forms',
    zh: '卡片选择',
    en: 'Choice cards',
    descZh: '用图标和说明帮助判断选项。默认单选，multiple 可多选，选中结果均为数组。',
    descEn: 'Add icons and descriptions to a single or multiple choice. The value is always an array.',
    code: '<ChoiceGroup label="View" defaultValue={["map"]} options={[{label:"Map",value:"map",icon:<Icon name="map"/>,description:"Explore nearby places"},{label:"List",value:"list",icon:<Icon name="list"/>,description:"Sort by distance"}]}/>',
  },
  ShowChoices: {
    group: 'ai',
    zh: '交互问答卡',
    en: 'Show choices',
    descZh:
      '单选即答，多选后确认。allowOther 可接收自由文本。onSubmit 抛错、拒绝 Promise 或返回 false 时保留输入并允许重试。受控模式由父级用 submitted 确认。请求进行中请返回对应 Promise，等待不会自动解锁。处理函数结束后 5 秒仍未确认才可手动重选。用 onReselect 取消旧请求或忽略迟到的结果，换题时也请清理。审批等操作建议设置 allowReselect={false}，先查询处理结果。',
    descEn:
      'Single choices submit immediately. Confirm multiple selections together. Set allowOther for free text. Throw, reject or return false from onSubmit to keep the draft for retry. In controlled mode confirm with submitted. Return the pending promise to keep choices locked. Five seconds after the handler settles without confirmation, the user may explicitly choose again. Cancel the previous request or ignore stale results in onReselect and on question changes. For approvals set allowReselect={false} and check the outcome first.',
    code: '<ShowChoices question="What should I include in your itinerary?" multiple max={2} allowOther options={[{label:"Nature",value:"nature",icon:<Icon name="leaf"/>},{label:"Art",value:"art",icon:<Icon name="palette"/>},{label:"Food",value:"food",icon:<Icon name="heart"/>}]}/>',
  },
}
