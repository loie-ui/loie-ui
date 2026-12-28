import { useMemo, useState, type Key } from 'react'
import { Button, Input, Modal, Select, Table, useTheme, type Column } from '@loie-ui/react'

interface Item {
  sku: string
  name: [string, string]
  location: string
  units: number
  cents: number
  custom?: boolean
}

const catalog: [string, string, string, number, number][] = [
  ['BP-142', '帆布背包', 'Canvas backpack', 1280, 4800],
  ['CP-036', '黄铜罗盘', 'Brass compass', 762, 2650],
  ['TJ-008', '旅行手记', 'Travel journal', 535, 1800],
  ['FL-204', '折叠提灯', 'Folding lantern', 260, 3600],
  ['DC-079', '防水文件袋', 'Waterproof document case', 128, 2200],
  ['EC-061', '搪瓷杯', 'Enamel cup', 84, 1250],
  ['MH-113', '地图夹', 'Map holder', 12, 1400],
  ['PT-037', '单筒望远镜', 'Pocket telescope', 5, 9600],
  ['LS-029', '皮革绑带', 'Leather strap', 0, 800],
  ['PP-051', '油纸伞', 'Paper parasol', 30, 1480],
  ['FW-902', '羽毛笔', 'Feather pen', 170, 900],
  ['FN-033', '野外手册', 'Field guide', 59, 1380],
  ['HS-348', '徒步杖', 'Hiking staff', 31, 3600],
  ['PB-077', '便携画板', 'Pocket easel', 63, 5600],
  ['LT-058', '行李牌', 'Luggage tag', 92, 700],
  ['TS-619', '钛勺', 'Titanium spoon', 14, 1300],
  ['SK-089', '写生本', 'Sketchbook', 21, 1750],
  ['WB-773', '水壶', 'Water bottle', 54, 1600],
  ['NN-329', '捕虫网', 'Butterfly net', 30, 900],
  ['FC-675', '折叠椅', 'Folding chair', 19, 2700],
  ['SP-384', '邮票册', 'Stamp album', 58, 1290],
  ['HB-672', '登山靴', 'Hiking boots', 145, 7900],
  ['SL-703', '遮阳帽', 'Sun hat', 106, 1700],
  ['RQ-199', '调色盘', 'Paint palette', 12, 800],
  ['LP-041', '皮质钱包', 'Leather pouch', 7, 3750],
  ['PU-984', '印章', 'Rubber stamp', 66, 800],
  ['RT-095', '雨衣', 'Raincoat', 1, 2680],
]
const warehouses = ['north', 'east', 'west']
const initial: Item[] = catalog.map(([sku, zh, en, units, cents], index) => ({
  sku,
  name: [zh, en],
  location: warehouses[index % 3],
  units,
  cents,
}))
const empty: Item = { sku: '', name: ['', ''], location: 'north', units: 0, cents: 0 }
const status = (n: number) => (n === 0 ? 'empty' : n < 20 ? 'low' : 'ready')

function exportJson(rows: Item[]) {
  const url = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify(
          rows.map(({ name, cents, ...rest }) => ({
            ...rest,
            zh: name[0],
            en: name[1],
            unitPriceUSD: cents / 100,
          })),
          null,
          2,
        ),
      ],
      { type: 'application/json' },
    ),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = 'inventory.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function Inventory() {
  const { t, locale, number } = useTheme()
  const itemName = (item: Item) =>
    item.custom ? item.name[/^zh\b/i.test(locale) ? 0 : 1] : t(...item.name)
  const [items, setItems] = useState(initial)
  const [warehouse, setWarehouse] = useState('')
  const [stock, setStock] = useState('')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Key[]>([])
  const [editing, setEditing] = useState<Item | null>(null)
  const [page, setPage] = useState(1)
  const [saved, setSaved] = useState('')
  const [error, setError] = useState<'duplicate' | 'required' | null>(null)
  const money = useMemo(
    () => new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD' }),
    [locale],
  )
  const places = [t('北仓', 'North'), t('东仓', 'East'), t('西仓', 'West')]
  const locationLabel = (id: string) => places[warehouses.indexOf(id)]
  const stockLabels = { ready: t('充足', 'Ready'), low: t('偏低', 'Low'), empty: t('缺货', 'Empty') }
  const visible = items.filter(
    (item) =>
      (!warehouse || warehouse === item.location) &&
      (!stock || stock === status(item.units)) &&
      [item.sku, ...item.name].join(' ').toLowerCase().includes(query.toLowerCase().trim()),
  )
  const selectedItems = items.filter((item) => selected.includes(item.sku))
  const exportRows = selected.length ? selectedItems : visible
  const edit = (item: Item) => {
    setEditing(item)
    setError(null)
    setSaved('')
  }
  const columns: Column<Item>[] = [
    {
      key: 'item',
      title: t('物品', 'Item'),
      fixed: 'left',
      width: 175,
      sorter: (a, b) => itemName(a).localeCompare(itemName(b), locale),
      render: (_, row) => (
        <button type="button" className="ax-item" title={itemName(row)} onClick={() => edit(row)}>
          {itemName(row)}
        </button>
      ),
    },
    { dataIndex: 'sku', title: 'SKU', width: 106, sorter: true },
    { dataIndex: 'location', title: t('仓库', 'Location'), width: 115, render: locationLabel },
    {
      dataIndex: 'units',
      title: t('库存', 'In stock'),
      width: 125,
      sorter: true,
      align: 'right',
      render: (n) => number(n),
    },
    {
      dataIndex: 'cents',
      title: t('单价', 'Unit price'),
      width: 144,
      sorter: true,
      align: 'right',
      render: (n) => money.format(n / 100),
    },
    {
      key: 'status',
      title: t('状态', 'Status'),
      width: 109,
      render: (_, row) => (
        <span className="ax-status" data-status={status(row.units)}>
          {stockLabels[status(row.units)]}
        </span>
      ),
    },
    {
      key: 'edit',
      title: t('操作', 'Action'),
      width: 94,
      align: 'center',
      render: (_, row) => (
        <button
          type="button"
          className="ax-edit"
          onClick={() => edit(row)}
          aria-label={t('编辑', 'Edit') + ' ' + row.sku}
        >
          {t('编辑', 'Edit')}
        </button>
      ),
    },
  ]
  return (
    <section className="ax ax-stock">
      <header className="ax-tools">
        <h2>{t('库存管理', 'Inventory')}</h2>
        <div className="ax-row">
          <Button variant="outline" disabled={!exportRows.length} onClick={() => exportJson(exportRows)}>
            {selected.length ? t('导出已选', 'Export selected') : t('导出结果', 'Export results')} · JSON
          </Button>
          <Button variant="primary" onClick={() => edit(empty)}>
            ＋ {t('新增物品', 'Add item')}
          </Button>
        </div>
      </header>
      <div className="ax-panel">
        <div className="ax-stock-filters">
          <Input
            aria-label={t('搜索物品', 'Search items')}
            placeholder={t('输入物品名称或 SKU', 'Search items or SKU')}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setPage(1)
            }}
          />
          <Select
            aria-label={t('按仓库筛选', 'Filter by location')}
            value={warehouse}
            onChange={(v) => {
              setWarehouse(v)
              setPage(1)
            }}
            options={[
              { value: '', label: t('全部仓库', 'All locations') },
              ...warehouses.map((value) => ({ value, label: locationLabel(value) })),
            ]}
          />
          <Select
            aria-label={t('按库存筛选', 'Filter by stock')}
            value={stock}
            onChange={(v) => {
              setStock(v)
              setPage(1)
            }}
            options={[
              { value: '', label: t('所有状态', 'All statuses') },
              ...Object.entries(stockLabels).map(([value, label]) => ({ value, label })),
            ]}
          />
        </div>
        <Table<Item>
          aria-label={t('库存清单', 'Inventory list')}
          columns={columns}
          dataSource={visible}
          rowKey="sku"
          activeRowKey={editing?.sku}
          onRowClick={edit}
          pagination={{ current: page, pageSize: 9, onChange: setPage }}
          rowSelection={{ selectedRowKeys: selected, onChange: setSelected }}
        />
        <div className="ax-tools">
          <span>
            {t('跨页已选', 'Selected across pages')} <strong>{number(selected.length)}</strong> ·{' '}
            {t('总值', 'Value')}{' '}
            {money.format(selectedItems.reduce((sum, item) => sum + item.cents * item.units, 0) / 100)}
          </span>
          {selected.length > 0 && (
            <Button variant="ghost" onClick={() => setSelected([])}>
              {t('清空选择', 'Clear selection')}
            </Button>
          )}
          <span role="status">{saved && t('已保存', 'Saved') + ' ' + saved}</span>
        </div>
        <small>
          {t(
            '示例数据仅保留至离开本页。库存低于 20 件时提示偏低。',
            'Edits stay in this example until you leave. Fewer than 20 units counts as low stock.',
          )}
        </small>
      </div>
      <Modal
        open={!!editing}
        onCancel={() => setEditing(null)}
        title={editing?.sku ? t('编辑物品', 'Edit item') : t('新增物品', 'Add item')}
        footer={null}
      >
        {editing && (
          <form
            key={editing.sku}
            className="ax ax-fields"
            onSubmit={(e) => {
              e.preventDefault()
              const data = new FormData(e.currentTarget)
              const read = (key: string) => String(data.get(key) ?? '').trim()
              const sku = read('sku').toUpperCase()
              const name = read('zh') || read('en')
              if (!sku || !name) {
                setError('required')
                return
              }
              if (!editing.sku && items.some((row) => row.sku === sku)) {
                setError('duplicate')
                return
              }
              const next: Item = {
                custom: true,
                sku,
                name: [read('zh') || name, read('en') || name],
                units: Number(read('units')),
                cents: Math.round(Number(read('price')) * 100),
                location: read('location'),
              }
              setItems(
                editing.sku ? items.map((item) => (item.sku === sku ? next : item)) : [next, ...items],
              )
              if (!editing.sku) {
                setPage(1)
                setWarehouse('')
                setQuery('')
                setStock('')
              }
              setSaved(sku)
              setEditing(null)
            }}
          >
            <label>
              SKU
              <Input
                required
                name="sku"
                pattern="[a-zA-Z0-9_\-]+"
                maxLength={24}
                defaultValue={editing.sku}
                readOnly={!!editing.sku}
              />
            </label>
            <label>
              {t('中文名称', 'Chinese name')}
              <Input name="zh" maxLength={70} defaultValue={editing.name[0]} />
            </label>
            <label>
              {t('英文名称', 'English name')}
              <Input name="en" maxLength={70} defaultValue={editing.name[1]} />
            </label>
            <div className="ax-pair">
              <label>
                {t('库存', 'In stock')}
                <Input
                  name="units"
                  type="number"
                  required
                  min={0}
                  max={999999}
                  step={1}
                  defaultValue={editing.units}
                />
              </label>
              <label>
                {t('单价', 'Unit price')} (USD)
                <Input
                  name="price"
                  required
                  type="number"
                  min={0}
                  max={999999}
                  step={0.01}
                  defaultValue={editing.cents / 100}
                />
              </label>
            </div>
            <label>
              {t('仓库', 'Location')}
              <Select
                name="location"
                defaultValue={editing.location}
                options={warehouses.map((value) => ({ value, label: locationLabel(value) }))}
              />
            </label>
            {error && (
              <span role="alert">
                {error === 'duplicate'
                  ? t('此 SKU 已存在。', 'SKU already exists.')
                  : t('请填写 SKU 和至少一个名称。', 'Enter a SKU and at least one name.')}
              </span>
            )}
            <div className="ax-tools">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                {t('取消', 'Cancel')}
              </Button>
              <Button variant="primary" type="submit">
                {t('保存', 'Save')}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </section>
  )
}
export default Inventory
