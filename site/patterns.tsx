import { useState } from 'react'
import {
  Button,
  Card,
  Drawer,
  Modal,
  Input,
  Tabs,
  TreeSelect,
  MultiSelect,
  Field,
  Select,
  ShowChoices,
  ChoiceGroup,
  CheckboxGroup,
  AttributeSelect,
  Tag,
  Space,
  RadioGroup,
  Icon,
  Slider,
  useTheme,
  type AttributeValue,
} from '@loie-ui/react'
import { RemoteTableDemo } from './remote-table'
export function LayerDemo({ drawer }: { drawer: boolean }) {
  const { t } = useTheme()
  const [parent, setParent] = useState(false),
    [child, setChild] = useState(false)
  const [project, setProject] = useState('Atlas'),
    [tier, setTier] = useState('read'),
    [draft, setDraft] = useState(tier)
  const name = t('编辑项目', 'Edit project'),
    permissions = t('配置权限', 'Set access')
  const tiers = [
    { label: t('仅读取', 'Read only'), value: 'read' },
    { label: t('允许编辑', 'Can edit'), value: 'edit' },
    { label: t('管理员', 'Administrator'), value: 'owner' },
  ]
  const detail = (
    <div className="case-demo">
      <Field label={t('项目名称', 'Project name')}>
        <Input value={project} onChange={(e) => setProject(e.target.value)} />
      </Field>
      <Space>
        <Tag>{tiers.find((o) => o.value === tier)?.label}</Tag>
        <Button
          onClick={() => {
            setDraft(tier)
            setChild(true)
          }}
        >
          {permissions}
        </Button>
      </Space>
      <Modal
        open={child}
        title={permissions}
        onCancel={() => setChild(false)}
        onOk={() => {
          setTier(draft)
          setChild(false)
        }}
      >
        <Field label={t('访问权限', 'Access level')}>
          <Select options={tiers} value={draft} onChange={setDraft} />
        </Field>
      </Modal>
    </div>
  )
  function end() {
    setChild(false)
    setParent(false)
  }
  return (
    <section className="case-demo">
      <h3>{t('嵌套与焦点返回', 'Nested surfaces and focus return')}</h3>
      <p>
        {t(
          '打开编辑器，再打开权限设置。按 Esc 逐层返回，保留外层输入。',
          'Open the editor, then set access. Press Escape to return one layer at a time.',
        )}
      </p>
      <div>
        <Button variant="primary" onClick={() => setParent(true)}>
          {drawer ? t('打开抽屉', 'Open drawer') : t('打开弹窗', 'Open dialog')}
        </Button>
      </div>
      {drawer ? (
        <Drawer title={name} open={parent} onClose={end}>
          {detail}
        </Drawer>
      ) : (
        <Modal title={name} open={parent} onCancel={end} onOk={end}>
          {detail}
        </Modal>
      )}
    </section>
  )
}

export function ButtonExamples() {
  const { t } = useTheme()
  const tones = ['default', 'success', 'warning', 'danger', 'info'] as const
  const variants = ['solid', 'outline', 'soft', 'dashed', 'text', 'link'] as const
  const text = [
    t('默认', 'Default'),
    t('成功', 'Success'),
    t('警告', 'Warning'),
    t('错误', 'Error'),
    t('信息', 'Info'),
  ]
  const variantsText = [
    t('实心', 'Solid'),
    t('描边', 'Outline'),
    t('浅色', 'Soft'),
    t('虚线', 'Dashed'),
    t('文字', 'Text'),
    t('链接', 'Link'),
  ]
  const [last, set] = useState('')
  return (
    <section className="case-demo">
      <h3>{t('语义与外观', 'Tone and appearance')}</h3>
      {variants.map((v, i) => (
        <div key={v} className="case-row">
          <b>{variantsText[i]}</b>
          {tones.map((tone, j) => (
            <Button key={tone} variant={v} tone={tone} onClick={() => set(v + ' · ' + tone)}>
              {text[j]}
            </Button>
          ))}
          <Button disabled variant={v}>
            {t('禁用', 'Disabled')}
          </Button>
        </div>
      ))}
      <div className="case-row">
        <b>{t('尺寸', 'Size')}</b>
        {(['small', 'medium', 'large'] as const).map((s) => (
          <Button key={s} variant="primary" size={s} icon={<Icon name="check" />} onClick={() => set(s)}>
            {s}
          </Button>
        ))}
      </div>
      <output className="case-result">
        {last || t('点击任一按钮查看搭配', 'Choose a button to inspect its settings')}
      </output>
    </section>
  )
}
function AttributeDemo() {
  const { t } = useTheme()
  const fields = [
    {
      label: t('状态', 'Status'),
      value: 'status',
      options: [
        { label: t('在线', 'Online'), value: 'online' },
        { label: t('离线', 'Offline'), value: 'offline' },
      ],
    },
    {
      label: t('类型', 'Type'),
      value: 'type',
      options: [
        { label: t('对话', 'Chat'), value: 'chat' },
        { label: t('推理', 'Reasoning'), value: 'reasoning' },
      ],
    },
  ]
  const records = [
    { name: 'Atlas', type: 'chat', status: 'online' },
    { name: 'Solis', type: 'reasoning', status: 'online' },
    { name: 'Mira', type: 'chat', status: 'offline' },
  ]
  const [v, set] = useState<AttributeValue>({ field: 'status', operator: 'is', values: [] })
  const filtered = records.filter(
    (r) =>
      !v.values.length ||
      v.values.includes(v.field === 'status' ? r.status : r.type) === (v.operator === 'is'),
  )
  return (
    <section className="case-demo">
      <h3>{t('筛选模型', 'Filter models')}</h3>
      <AttributeSelect value={v} onChange={set} fields={fields} />
      <div className="case-row">
        <Button size="small" onClick={() => set({ field: 'status', operator: 'is', values: [] })}>
          {t('清除筛选', 'Reset filters')}
        </Button>
        <output>
          {t('结果', 'Results')} · {filtered.length}
        </output>
      </div>
      {filtered.map((r) => (
        <div key={r.name} className="case-row">
          <b>{r.name}</b>
          {fields.map((f) => (
            <Tag key={f.value}>
              {f.options.find((o) => o.value === (f.value === 'status' ? r.status : r.type))?.label}
            </Tag>
          ))}
        </div>
      ))}
    </section>
  )
}
export function QuestionDemo() {
  const { t } = useTheme()
  const [reset, set] = useState(0)
  return (
    <div className="case-demo">
      <ShowChoices
        key={reset}
        question={t('本次分析的重点是什么？', 'What should I investigate?')}
        allowOther
        options={[
          {
            value: 'response',
            label: t('响应时间', 'Response time'),
            description: t('按小时比较延迟', 'Compare latency by hour'),
          },
          {
            value: 'cost',
            label: t('调用成本', 'Token costs'),
            description: t('按模型汇总用量', 'Group usage by model'),
          },
        ]}
      />
      <div>
        <Button size="small" onClick={() => set(reset + 1)}>
          {t('重新选择', 'Choose again')}
        </Button>
      </div>
    </div>
  )
}
export function GroupDemo() {
  const { t } = useTheme()
  const options = [
    { label: t('告警', 'Alerts'), value: 'alerts' },
    { label: t('日志', 'Logs'), value: 'logs' },
    { label: t('追踪', 'Traces'), value: 'traces' },
  ]
  return (
    <section className="case-demo">
      <h3>{t('配置监控', 'Monitoring preferences')}</h3>
      <RadioGroup
        aria-label={t('频率', 'Interval')}
        defaultValue="hour"
        options={[
          { label: t('每小时', 'Hourly'), value: 'hour' },
          { label: t('每天', 'Daily'), value: 'day' },
        ]}
      />
      <CheckboxGroup label={t('数据源', 'Sources')} options={options} showSelectAll />
      <ChoiceGroup
        label={t('展示方式', 'Presentation')}
        options={[
          { label: t('列表', 'List'), value: 'list', icon: <Icon name="list" /> },
          { label: t('网格', 'Grid'), value: 'grid', icon: <Icon name="grid" /> },
        ]}
      />
    </section>
  )
}
export function ExtraDemo({ name }: { name: string }) {
  if (['Select', 'TreeSelect', 'MultiSelect'].includes(name)) return <SelectionExamples />
  if (name === 'Tabs') return <TabExamples />
  if (name === 'Button') return <ButtonExamples />
  if (name === 'Table')
    return (
      <>
        <RemoteTableDemo />
        <a className="footlink" href="./templates/remote-table.tsx" download>
          TSX ↓
        </a>{' '}
        ·{' '}
        <a href="./templates/remote-table.css" download>
          CSS ↓
        </a>
      </>
    )
  if (name === 'Modal' || name === 'Drawer') return <LayerDemo drawer={name === 'Drawer'} />
  if (name === 'AttributeSelect') return <AttributeDemo />
  if (['Radio', 'RadioGroup', 'Checkbox', 'CheckboxGroup', 'ChoiceGroup'].includes(name))
    return <GroupDemo />
  if (name === 'ShowChoices') return <QuestionDemo />
  return null
}
export function CursorDemo() {
  const { t } = useTheme()
  return (
    <Card title={t('光标与轨道', 'Cursors and tracks')} ornament={false}>
      <div className="cursor-matrix">
        {[
          ['default', '普通', 'Default'],
          ['pointer', '指向', 'Action'],
          ['text', '输入', 'Text'],
          ['wait', '等待', 'Wait'],
          ['progress', '执行中', 'Working'],
          ['help', '帮助', 'Help'],
          ['not-allowed', '禁止', 'Blocked'],
          ['grab', '抓取', 'Grab'],
          ['grabbing', '拖动', 'Dragging'],
          ['move', '移动', 'Move'],
          ['ew-resize', '调整宽度', 'Resize'],
          ['zoom-in', '放大', 'Zoom'],
        ].map(([key, zh, en]) => (
          <span key={key} data-au-cursor={key}>
            {t(zh, en)}
          </span>
        ))}
      </div>
      <Slider aria-label={t('滑块演示', 'Slider sample')} defaultValue={62} />
    </Card>
  )
}

function TabExamples() {
  const { t } = useTheme()
  const tabItems = [
    {
      label: t('待处理', 'Open'),
      value: 'open',
      children: (
        <Input
          aria-label={t('暂存备注', 'Draft note')}
          placeholder={t('切换选项卡后保留输入', 'Your draft stays when switching tabs')}
        />
      ),
    },
    { label: t('处理中', 'Active'), value: 'active', children: t('3 个任务', '3 jobs') },
    { label: t('归档', 'Archive'), value: 'done', disabled: true },
  ]
  return (
    <section className="case-demo">
      <h3>{t('卡片、胶囊和纵向导航', 'Card, pill and vertical tabs')}</h3>
      <Tabs variant="card" items={tabItems} />
      <Tabs variant="pill" items={tabItems} />
      <Tabs variant="card" position="left" items={tabItems} />
    </section>
  )
}

function SelectionExamples() {
  const { t } = useTheme()
  return (
    <section className="case-demo">
      <h3>{t('快速查找与多选', 'Search and multiple selection')}</h3>
      <Field label={t('模型服务', 'Model services')}>
        <MultiSelect
          showSearch
          allowClear
          maxCount={3}
          placeholder={t('最多选三项', 'Choose up to three')}
          options={[
            {
              value: 'rag',
              label: t('知识检索', 'Retrieval'),
              description: t('在团队资料中搜索', 'Search your workspace'),
              keywords: ['RAG'],
              group: t('知识服务', 'Knowledge'),
            },
            { value: 'embed', label: t('向量化', 'Embeddings'), group: t('知识服务', 'Knowledge') },
            { value: 'chat', label: t('对话', 'Chat'), group: t('推理服务', 'Inference') },
            { value: 'vision', label: t('图像理解', 'Vision'), group: t('推理服务', 'Inference') },
            {
              value: 'soon',
              label: t('微调 · 无权限', 'Fine-tuning · No access'),
              group: t('推理服务', 'Inference'),
              disabled: true,
            },
          ]}
        />
      </Field>
      <Field label={t('可访问的项目', 'Accessible projects')}>
        <TreeSelect
          mode="multiple"
          showSearch
          allowClear
          placeholder={t('展开分组后选择', 'Expand groups to select')}
          options={[
            {
              value: 'internal',
              label: t('内部', 'Internal'),
              children: [
                { value: 'kb', label: t('文档中心', 'Docs') },
                { value: 'portal', label: t('工作台', 'Workspace') },
              ],
            },
            {
              value: 'external',
              label: t('外部', 'External'),
              children: [
                { value: 'site', label: t('官网', 'Website') },
                { value: 'help', label: t('帮助中心', 'Help center') },
              ],
            },
          ]}
        />
      </Field>
    </section>
  )
}
