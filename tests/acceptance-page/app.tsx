import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Button,
  Card,
  CommandPalette,
  DeskCompanion,
  Dropdown,
  Field,
  Grid,
  Image,
  Input,
  Menu,
  Modal,
  Notification,
  Segmented,
  ShowChoices,
  Steps,
  Switch,
  Table,
  ThemeProvider,
  Toast,
  type Column,
} from '@loie-ui/react'

type Goods = { id: string; name: string; stock: number; price: number }

const goods: Goods[] = [
  { id: 'YS-01', name: '手冲咖啡壶', stock: 24, price: 168 },
  { id: 'YS-02', name: '粗陶马克杯', stock: 60, price: 49 },
  { id: 'YS-03', name: '亚麻围裙', stock: 18, price: 79 },
  { id: 'YS-04', name: '竹编收纳篮', stock: 9, price: 35 },
  { id: 'YS-05', name: '蜂蜡蜡烛', stock: 41, price: 28 },
  { id: 'YS-06', name: '旧式台灯', stock: 3, price: 219 },
]

const reminder = '还没核对，请先打开库存表确认数量，再决定要不要补货。'.repeat(8)
const reminders = ['咖啡壶', '马克杯', '围裙', '收纳篮', '蜡烛'].map((name) => name + reminder)

// Each simulated request has one owner. Ignore completions from a previous
// attempt even if the timer has already been queued when the user starts over.
function useDelayedReply() {
  const timer = useRef<number | undefined>(undefined)
  const revision = useRef(0)
  const cancel = useCallback(() => {
    revision.current++
    window.clearTimeout(timer.current)
    timer.current = undefined
  }, [])
  useEffect(() => cancel, [cancel])
  const schedule = (delay: number, complete: () => void) => {
    cancel()
    const ticket = revision.current
    timer.current = window.setTimeout(() => {
      if (ticket !== revision.current) return
      timer.current = undefined
      complete()
    }, delay)
  }
  return { schedule, cancel }
}

function Shop() {
  const stockRequest = useDelayedReply()
  const removal = useDelayedReply()
  const [page, setPage] = useState('goods')
  const [editing, setEditing] = useState<Goods | null>(null)
  const [failed, setFailed] = useState(false)
  const [listed, setListed] = useState(false)
  const [synced, setSynced] = useState(false)
  const [picked, setPicked] = useState('')
  const [answer, setAnswer] = useState<string[]>([])
  const [received, setReceived] = useState(0)
  const [pet, setPet] = useState(false)
  const [online, setOnline] = useState(false)
  const [done, setDone] = useState('')
  const [photo, setPhoto] = useState('./photo.png')
  const [stale, setStale] = useState(false)
  const [reply, setReply] = useState('normal')
  const [round, setRound] = useState(0)
  const [notes, setNotes] = useState<string[]>([])

  const columns: Column<Goods>[] = [
    { key: 'name', title: '商品', dataIndex: 'name' },
    { key: 'id', title: '货号', dataIndex: 'id' },
    { key: 'stock', title: '库存', dataIndex: 'stock' },
    {
      key: 'action',
      title: '操作',
      render: (_, row) => (
        <Dropdown
          trigger="更多"
          aria-label={'更多操作 ' + row.name}
          value=""
          items={[
            { value: 'view', label: '查看' },
            { value: 'price', label: '改价' },
            { value: 'off', label: '下架' },
          ]}
          onChange={(action) => {
            setPicked(row.name + ' · ' + { view: '查看', price: '改价', off: '下架' }[action])
            if (action === 'price') setEditing(row)
          }}
        />
      ),
    },
  ]

  return (
    <main className="shop">
      <header className="shop-top">
        <h1>云杉杂货铺 · 后台</h1>
        <Menu
          aria-label="主导航"
          orientation="horizontal"
          value={page}
          onChange={setPage}
          items={[
            { value: 'goods', label: '商品' },
            { value: 'orders', label: '订单' },
            { value: 'members', label: '会员' },
          ]}
        />
        <Button variant="text" onClick={() => setPage('settings')}>
          店铺设置
        </Button>
        <Switch checked={online} onChange={setOnline}>
          网络正常
        </Switch>
        <Switch checked={pet} onChange={setPet}>
          显示桌宠
        </Switch>
      </header>

      <p role="status">
        当前页面：{{ goods: '商品', orders: '订单', members: '会员', settings: '店铺设置' }[page]}
      </p>

      <Grid columns={{ xs: 1, lg: 3 }}>
        <Card title="今日订单">36 单</Card>
        <Card title="待发货">8 单</Card>
        <Card title="快缺货">2 件</Card>
      </Grid>

      <section>
        <h2>在售商品</h2>
        <Table aria-label="在售商品" columns={columns} dataSource={goods} rowKey="id" />
        <p role="status">最近一次操作：{picked || '无'}</p>
      </section>

      <section className="shop-row">
        <Button onClick={() => setListed(true)}>全部上架</Button>
        <Button onClick={() => setSynced(true)}>同步库存</Button>
        <Button onClick={() => setNotes(reminders)}>核对提醒</Button>
        <CommandPalette
          aria-label="快捷操作"
          items={[
            { value: '已开单', label: '开单' },
            { value: '已开始盘点', label: '盘点' },
          ]}
          onChange={setDone}
        />
      </section>

      <section>
        <h2>商品照片</h2>
        <div className="shop-row">
          <Image src={photo} alt="手冲咖啡壶" fallback="照片已下架" />
          <Button
            onClick={() =>
              removal.schedule(3000, () => {
                setPhoto('')
                setDone('照片已下架')
              })
            }
          >
            3 秒后下架照片
          </Button>
        </div>
      </section>

      <section>
        <h2>订单进度</h2>
        <Steps
          value={stale ? 'returned' : 'packed'}
          items={[
            { value: 'placed', label: '已下单' },
            { value: 'packed', label: '已打包' },
            { value: 'sent', label: '已发货' },
          ]}
        />
        <div className="shop-row">
          <Segmented
            aria-label="统计范围"
            value={stale ? 'year' : 'week'}
            options={[
              { value: 'day', label: '按日' },
              { value: 'week', label: '按周' },
              { value: 'month', label: '按月' },
            ]}
          />
          <Button onClick={() => setStale(!stale)}>{stale ? '恢复设置' : '换成失效的设置'}</Button>
        </div>
      </section>

      <section>
        <div className="shop-row">
          <Segmented
            aria-label="补货接口"
            value={reply}
            onChange={setReply}
            options={[
              { value: 'normal', label: '正常 0.6 秒' },
              { value: 'slow', label: '很慢 7 秒' },
              { value: 'fail', label: '第一次失败' },
            ]}
          />
          <Button
            onClick={() => {
              stockRequest.cancel()
              setAnswer([])
              setReceived(0)
              setRound((n) => n + 1)
            }}
          >
            重新开始
          </Button>
        </div>
        <ShowChoices
          key={round}
          question="竹编收纳篮快卖完了，什么时候补货？"
          options={[
            { value: 'today', label: '今天补' },
            { value: 'tomorrow', label: '明天补' },
          ]}
          value={answer}
          submitted={answer.length > 0}
          onReselect={stockRequest.cancel}
          onSubmit={(values) => {
            setReceived((n) => n + 1)
            if (reply === 'fail' && !received) return Promise.reject(new Error('offline'))
            stockRequest.schedule(reply === 'slow' ? 7000 : 600, () => setAnswer(values))
          }}
        />
        <p role="status">收到补货请求：{received} 次</p>
      </section>

      {editing && (
        <Modal
          title={'改价 · ' + editing.name}
          open
          okText="保存"
          onCancel={() => setEditing(null)}
          onOk={() => {
            if (!online) {
              setFailed(true)
              return false
            }
            setEditing(null)
            setDone('价格已保存')
          }}
        >
          <Field label="新价格">
            <Input name="price" defaultValue={String(editing.price)} />
          </Field>
        </Modal>
      )}

      <Toast
        type="error"
        message="网络断了，价格没有保存"
        duration={0}
        open={failed}
        onOpenChange={setFailed}
      />
      <Toast
        type="success"
        message="6 件商品已全部上架"
        duration={0}
        open={listed}
        onOpenChange={setListed}
      />
      <Toast
        type="warning"
        message="旧式台灯库存对不上，请核对"
        duration={0}
        open={synced}
        onOpenChange={setSynced}
      />
      <Toast
        type="success"
        message={done}
        duration={0}
        open={!!done}
        onOpenChange={(open) => open || setDone('')}
      />
      {notes.map((text) => (
        <Notification
          key={text}
          type="warning"
          message={text}
          duration={0}
          onClose={() => setNotes((all) => all.filter((note) => note !== text))}
        />
      ))}
      {pet && <DeskCompanion />}
    </main>
  )
}

export function App() {
  return (
    <ThemeProvider theme="clover">
      <Shop />
    </ThemeProvider>
  )
}
