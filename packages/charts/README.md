# @loie-ui/charts

[MIT License](LICENSE) · [许可说明 / Notices](NOTICE.md)

Loie UI 的可选 React 图表包，基于 Apache ECharts 6.1。八种图表共用六套外观，自动读取最近的 ThemeProvider 的语言、尺寸和明暗模式。数据、筛选条件和业务操作由应用管理。

Optional React charts for Loie UI, powered by Apache ECharts 6.1. Eight components share six presets. They inherit the nearest ThemeProvider's locale, size and light or dark mode. The host owns its data, filters and actions.

## 接入 / Setup

在已有 React 18.2 或 19 的项目中，使用同一版本的组件包。Use matching package versions in a React 18.2 or 19 project.

```sh
npm install @loie-ui/themes@1.0.0 @loie-ui/react@1.0.0 @loie-ui/charts@1.0.0
```

点击趋势图中的一天，或按方向键后回车。环形图会切换到当天的数据。Click a day or use the arrow keys and Enter to update the breakdown.

```tsx
import { useState } from 'react'
import { ThemeProvider } from '@loie-ui/react'
import { AreaChart, DonutChart } from '@loie-ui/charts'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'
import '@loie-ui/charts/style.css'

const categories = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
const series = [
  { name: 'Web', data: [24, 32, 28, 48, 38] },
  { name: 'Mobile', data: [18, 15, 22, 28, 19] },
]

export default function Requests() {
  const [day, setDay] = useState(2)
  const data = series.map(({ name, data }) => ({ name, value: data[day] }))
  return (
    <ThemeProvider mode="system" locale="en-US">
      <AreaChart aria-label="Requests by day" categories={categories} series={series}
        selectedIndex={day} onSelect={({ index }) => setDay(index)} />
      <DonutChart aria-label="Channels" data={data} centerLabel={categories[day]} />
    </ThemeProvider>
  )
}
```

## 图表与数据 / Components and data

| 导出 / Export | 数据 / Input |
| --- | --- |
| LineChart, AreaChart, BarChart | `categories: string[]`，`series: { name: string, data: (number \| null)[] }[]`。按分类下标对齐，缺值留空。Missing values leave gaps. |
| PieChart, DonutChart | `data: { name: string, value: number }[]`。数据非负，至少一项大于零。Non-negative parts with a positive total. DonutChart 支持 `centerLabel` 和 `centerValue`，默认显示合计。The optional center text defaults to the total. |
| ScatterChart | `series: { name: string, data: [number, number][] }[]`。每点为 [x, y]。Each point has two coordinates. |
| RadarChart | `indicators: { name: string, max: number }[]`，`series: { name: string, data: number[] }[]`。至少三个指标，逐项对应，取值从 0 到各项正上限。Supply one in-range value per indicator, with at least three indicators. |
| GaugeChart | `value: number \| null`，`min` 默认 0、`max` 默认 100，`unit` 可选。Defaults to 0–100 with an optional unit suffix. |

对比两个时段时，折线、面积和柱状图可给每条序列传入 `pointNames`。例如横轴为 `categories={['12/13', '12/14']}`，上期序列为 `{ name: '上期', data: [1268, 1437], pointNames: ['11/29', '11/30'] }`。点击上期第一点，提示、键盘读数和回调的 `name` 都是 11/29，横轴保持 12/13。缺少的名称回退到相应分类。

For comparison periods, set `ChartSeries.pointNames` to the actual dates for that series. Tooltips, keyboard readouts and the selection payload use the point name when present. The shared axis keeps its original categories. A click on an empty part of a line or area chart selects the first available series in that column.

## 共用属性 / Shared props

- 必填 `aria-label`。每张图都要有清晰名称。Provide an accessible name for every chart.
- `preset` 默认为 `theme`，跟随主题。另有 `cute` 可爱、`geek` 极客、`minimal` 极简、`ink` 水墨、`retro` 复古。Use the `chartPresets` tuple and `ChartPreset` type to build a switcher. Presets vary typography, marks, line weights and shapes.
- `size` 继承 small / medium / large，默认高度分别为 216 / 260 / 316 像素。Set `height` in CSS pixels, with a minimum of 156. The width follows its container. Use `className` and `style` for layout.
- `legend` 控制图例，仪表图不显示图例。Use `formatValue` to format individual numbers in tooltips and keyboard readouts.
- `loading`、`error`、`emptyText` 依次处理加载、错误和无数据。空数据和无法表示的比例、维度或仪表范围显示空态。Invalid ranges, incomplete radar series and unusable proportions show the empty state. Pass `disabled` to block interaction.
- `selectedIndex` 是受控的原始数据下标，传 -1 或省略可清除。选择时触发 `onSelect({ index, name, value, seriesIndex, seriesName })`。Selection stays with the host. The index identifies a category, point, slice, radar polygon or the single gauge value. Pass -1 or omit the prop to clear the highlight.
- 多序列图默认高亮同一列。只想高亮一个点时，同时传 `selectedSeriesIndex` 和 `selectedIndex`，取值对应回调的 `seriesIndex` 和 `index`。Pass both zero-based indices to select one point, or omit `selectedSeriesIndex` to highlight the whole column.
- Tab 聚焦，方向键浏览，Home / End 跳到首尾，Enter / Space 选择，Esc 收起提示。长读数可用 Page Up / Page Down 翻页。超过八个指标时，雷达图使用编号，读数保留编号、全名和数值。Use Tab to focus, arrows to browse, Home / End to jump, Enter / Space to select and Escape to dismiss. Page Up / Page Down scroll long readouts. Radar charts with more than eight axes show numbers linked to the full indicator names in the readout.

服务端输出可读名称和当前数据，客户端在容器有实际尺寸后启动 ECharts。大数据请复用未变的数组和格式化函数，数据更新时传入新数组。SSR provides the accessible label and current datum. The browser initializes ECharts once the plot has a non-zero size. Reuse unchanged arrays and formatters and replace arrays when values change.

跟随主题时，图表接受三位或六位十六进制色值以及不透明的整数 RGB 颜色。其他格式或对比不足的颜色会使用可读的备用色。The theme preset reads three- or six-digit hex and opaque integer RGB colors. Unsupported or low-contrast colors get readable fallbacks.

三个样式入口可统一换成 `layered.css`。For layered CSS, switch all three style imports to `layered.css`.
