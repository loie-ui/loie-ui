import { useCallback, useMemo } from 'react'
import { color, format as ecFormat, graphic } from 'echarts/core'
import {
  BarChart as Bar,
  GaugeChart as Gauge,
  LineChart as Line,
  PieChart as Pie,
  RadarChart as Radar,
  ScatterChart as Scatter,
  type BarSeriesOption,
  type GaugeSeriesOption,
  type LineSeriesOption,
  type PieSeriesOption,
  type RadarSeriesOption,
  type ScatterSeriesOption,
} from 'echarts/charts'
import {
  GridComponent,
  MarkPointComponent,
  TitleComponent,
  type RadarComponentOption,
} from 'echarts/components'
import { Frame, type Plot, type Rows } from './frame.js'
import type {
  CartesianChartProps,
  ChartSelection,
  DonutChartProps,
  GaugeChartProps,
  PieChartProps,
  RadarChartProps,
  ScatterChartProps,
  ScatterPoint,
} from './types.js'

// Registration happens in Frame after the first non-zero measurement. Keep
// separate module lists so importing a single chart can drop the other engines.
const lines = [Line, GridComponent, MarkPointComponent]
const bars = [Bar, GridComponent]
const scatter = [Scatter, GridComponent]
const donuts = [Pie, TitleComponent]

function gradient(hue: string, start: number, end: number) {
  return new graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: color.modifyAlpha(hue, start) },
    { offset: 1, color: color.modifyAlpha(hue, end) },
  ])
}

function axes(p: Plot, categories?: readonly string[], bar = false) {
  const { width, height, top, font, fontSize, preset, muted, compact, rule } = p
  const narrow = width < 360
  const splitLine = {
    lineStyle: {
      color: color.modifyAlpha(muted, preset === 'minimal' ? 0.15 : 0.24),
      type: rule,
      width: preset === 'cute' ? 1.6 : 1,
    },
  }
  const base = {
    axisTick: { show: false },
    axisLine: { show: false },
    axisLabel: { color: muted, fontFamily: font, fontSize, hideOverlap: true, margin: 8 },
  }
  const numeric = {
    ...base,
    type: 'value',
    splitLine,
    splitNumber: height - top < 185 ? 3 : 4,
    axisLabel: { ...base.axisLabel, formatter: compact },
  }
  return {
    grid: {
      left: narrow ? 8 : 14,
      right: narrow ? 8 : 16,
      bottom: 10,
      top: top + 4,
      outerBoundsMode: 'same',
    },
    xAxis: categories
      ? {
          ...base,
          type: 'category',
          boundaryGap: bar,
          data: [...categories],
          splitLine: { ...splitLine, show: preset === 'geek' && categories.length <= 24 },
          axisLabel: {
            ...base.axisLabel,
            width: Math.min(120, Math.max(45, width / 4)),
            overflow: 'truncate',
          },
        }
      : { ...numeric, splitNumber: narrow ? 3 : 5 },
    yAxis: numeric,
  }
}

function useCategories({ series, categories }: CartesianChartProps) {
  return useMemo<Rows<number>>(
    () =>
      series.map(({ name: seriesName, data, pointNames }, seriesIndex) =>
        categories.map((category, index) => {
          const value = data[index]
          const name = pointNames?.[index] ?? category
          return value != null && Number.isFinite(value)
            ? { name, index, value, seriesName, seriesIndex }
            : undefined
        }),
      ),
    [series, categories],
  )
}

function Trend({ props, area }: { props: CartesianChartProps; area: boolean }) {
  const rows = useCategories(props)
  const { categories, series } = props
  const interactive = !!props.onSelect
  const build = useCallback(
    (p: Plot) => {
      const charts = rows.map<LineSeriesOption>((row, i) => {
        const hue = p.color(i)
        const selectedIndex = p.selectedFor(i)
        const selected = row[selectedIndex]
        const ink = p.preset === 'ink'
        const cute = p.preset === 'cute'
        const minimal = p.preset === 'minimal'
        const symbols = !minimal && row.length <= p.width / 22
        // A point bounded by gaps has no line segment. Keep it visible even
        // when regular marks are suppressed on a narrow or minimal chart.
        const isolated = (index: number) => !!row[index] && !row[index - 1] && !row[index + 1]
        const gaps = !symbols && row.some((_, index) => isolated(index))
        return {
          type: 'line',
          triggerEvent: 'line',
          name: series[i].name,
          data: row.map((point) => point?.value ?? '-'),
          smooth: p.smooth,
          smoothMonotone: 'x',
          connectNulls: false,
          showSymbol: symbols || gaps,
          showAllSymbol: true,
          symbol: gaps ? (_, item) => (isolated(item.dataIndex) ? p.symbol : 'none') : p.symbol,
          symbolSize: cute ? 9 : 6,
          sampling: row.length > p.width * 4 && !interactive && row.every(Boolean) ? 'lttb' : 'none',
          itemStyle: { color: hue, borderWidth: cute ? 2.5 : 1.5, borderColor: cute ? hue : p.paper },
          lineStyle: {
            color: hue,
            width: p.line,
            type: minimal && i % 2 ? 'dashed' : 'solid',
            shadowBlur: ink ? 7 : cute ? 5 : 0,
            shadowColor: color.modifyAlpha(hue, 0.22),
            shadowOffsetY: ink || cute ? 2 : 0,
          },
          areaStyle: area
            ? { color: gradient(hue, ink ? 0.42 : minimal ? 0.14 : 0.3, 0.01), opacity: 1 }
            : undefined,
          markPoint: selected
            ? {
                silent: true,
                symbol: 'circle',
                symbolSize: 13,
                label: { show: false },
                itemStyle: { color: p.paper, borderColor: hue, borderWidth: 3 },
                data: [{ name: selected.name, coord: [selectedIndex, selected.value] }],
              }
            : undefined,
        }
      })
      return { ...axes(p, categories), series: charts }
    },
    [rows, series, interactive, area, categories],
  )
  return <Frame kind={area ? 'area' : 'line'} props={props} rows={rows} modules={lines} build={build} />
}

export function LineChart(props: CartesianChartProps) {
  return <Trend props={props} area={false} />
}

export function AreaChart(props: CartesianChartProps) {
  return <Trend props={props} area />
}

export function BarChart(props: CartesianChartProps) {
  const rows = useCategories(props)
  const { categories, series } = props
  const build = useCallback(
    (p: Plot) => {
      const charts = rows.map<BarSeriesOption>((row, i) => {
        const hue = p.color(i)
        const selectedIndex = p.selectedFor(i)
        const retro = p.preset === 'retro'
        return {
          type: 'bar',
          name: series[i].name,
          barMaxWidth: 50,
          barGap: '16%',
          barCategoryGap: p.preset === 'minimal' ? '44%' : '28%',
          itemStyle: {
            color: p.preset === 'ink' ? gradient(hue, 1, 0.57) : hue,
            borderRadius: [p.radius, p.radius, 0, 0],
            borderWidth: retro ? 1.5 : 0,
            borderColor: p.text,
          },
          data: row.map((point, index) => {
            if (!point) return '-'
            const { value } = point
            if (index !== selectedIndex && value >= 0) return value
            return {
              value,
              itemStyle: {
                borderWidth: index === selectedIndex ? 3 : undefined,
                borderRadius: value < 0 ? [0, 0, p.radius, p.radius] : undefined,
              },
            }
          }),
        }
      })
      return { ...axes(p, categories, true), series: charts }
    },
    [rows, series, categories],
  )
  return <Frame kind="bar" props={props} rows={rows} modules={bars} build={build} />
}

function describePoint({ name, value }: ChartSelection<ScatterPoint>, format: Plot['format']) {
  return name + '  (' + format(value[0]) + ', ' + format(value[1]) + ')'
}
export function ScatterChart(props: ScatterChartProps) {
  const { series } = props
  const interactive = !!props.onSelect
  const rows = useMemo<Rows<ScatterPoint>>(
    () =>
      series.map(({ name, data }, seriesIndex) =>
        data.map((value, index) =>
          value?.length === 2 && value.every(Number.isFinite)
            ? { index, name, value, seriesName: name, seriesIndex }
            : undefined,
        ),
      ),
    [series],
  )
  const build = useCallback(
    (p: Plot) => {
      const charts = rows.map<ScatterSeriesOption>((row, i) => {
        const selectedIndex = p.selectedFor(i)
        const size = row.length > 1000 ? 4 : p.preset === 'cute' ? 14 : 10
        const hue = p.color(i)
        return {
          type: 'scatter',
          name: series[i].name,
          symbol: i % 2 ? 'triangle' : p.symbol,
          symbolSize: size,
          itemStyle: { color: hue, opacity: 0.88, borderColor: p.paper, borderWidth: 1 },
          large: row.length > 4000 && !interactive && selectedIndex < 0,
          data: row.map((point, index) => {
            if (!point) return ['-', '-']
            const value = [...point.value]
            return index === selectedIndex
              ? { value, symbolSize: size + 5, itemStyle: { borderColor: p.text, borderWidth: 2 } }
              : value
          }),
        }
      })
      return { ...axes(p), series: charts }
    },
    [rows, series, interactive],
  )
  return (
    <Frame
      kind="scatter"
      props={props}
      rows={rows}
      modules={scatter}
      build={build}
      describe={describePoint}
    />
  )
}

function Parts({ props, donut }: { props: DonutChartProps; donut: boolean }) {
  const { data, centerLabel, centerValue } = props
  const rows = useMemo<Rows<number>>(() => {
    if (data.some((d) => !Number.isFinite(d.value) || d.value < 0) || !data.some((d) => d.value > 0))
      return []
    return [
      data.map(({ name, value }, index) => ({ name, value, index, seriesName: '', seriesIndex: 0 })),
    ]
  }, [data])
  const build = useCallback(
    (p: Plot) => {
      const selectedIndex = p.selectedFor()
      const radius = Math.min(p.width, p.height - p.top) * 0.435
      const inner = radius * (p.preset === 'minimal' ? 0.78 : p.preset === 'cute' ? 0.59 : 0.67)
      const cy = (p.height + p.top) / 2
      const value = centerValue ?? p.compact(data.reduce((total, d) => total + d.value, 0))
      const labelSize = Math.max(
        11,
        Math.min(26, (inner * 1.3) / Math.max(3, String(value).length * 0.62)),
      )
      const titleHeight = labelSize + (centerLabel ? p.fontSize + 3 : 0)
      const pie: PieSeriesOption = {
        type: 'pie',
        radius: [donut ? inner : 0, radius],
        center: ['50%', cy],
        label: { show: false },
        labelLine: { show: false },
        stillShowZeroSum: false,
        emphasis: { scaleSize: 4 },
        itemStyle: {
          borderWidth: p.preset === 'cute' ? 4 : 2,
          borderColor: p.paper,
          borderRadius: Math.min(10, p.radius),
        },
        data: data.map(({ name, value }, i) => ({
          name,
          value,
          itemStyle: {
            color: p.color(i),
            ...(i === selectedIndex ? { borderColor: p.text, borderWidth: 3 } : undefined),
          },
        })),
      }
      return {
        ...(donut && {
          title: {
            text: String(value),
            subtext: centerLabel,
            left: 'center',
            top: cy - titleHeight / 2,
            padding: 0,
            itemGap: 3,
            textStyle: {
              color: p.text,
              fontFamily: p.font,
              fontSize: labelSize,
              width: inner * 1.55,
              overflow: 'truncate',
            },
            subtextStyle: {
              color: p.muted,
              fontFamily: p.font,
              fontSize: p.fontSize,
              width: inner * 1.55,
              overflow: 'truncate',
            },
          },
        }),
        series: [pie],
      }
    },
    [data, centerLabel, centerValue, donut],
  )
  return (
    <Frame
      kind={donut ? 'donut' : 'pie'}
      props={props}
      rows={rows}
      modules={donut ? donuts : Pie}
      build={build}
    />
  )
}

export function PieChart(props: PieChartProps) {
  return <Parts props={props} donut={false} />
}

export function DonutChart(props: DonutChartProps) {
  return <Parts props={props} donut />
}

export function RadarChart(props: RadarChartProps) {
  const { series, indicators } = props
  const numbered = indicators.length > 8
  const rows = useMemo<Rows<readonly number[]>>(() => {
    if (
      indicators.length < 3 ||
      indicators.some((i) => !Number.isFinite(i.max) || i.max <= 0) ||
      series.some(
        (s) =>
          s.data.length !== indicators.length ||
          s.data.some((v, i) => !Number.isFinite(v) || v < 0 || v > indicators[i].max),
      )
    )
      return []
    return [
      series.map(({ name, data: value }, index) => ({
        index,
        name,
        value,
        seriesIndex: 0,
        seriesName: name,
      })),
    ]
  }, [series, indicators])
  const describe = useCallback(
    ({ name, value }: ChartSelection<readonly number[]>, format: Plot['format']) =>
      name +
      '\n' +
      value
        .map((v, i) => (numbered ? i + 1 + '. ' : '') + indicators[i].name + '  ' + format(v))
        .join('\n'),
    [indicators, numbered],
  )
  const build = useCallback(
    (p: Plot) => {
      const selectedIndex = p.selectedFor()
      const gap = numbered ? 24 : Math.max(32, Math.min(p.width * 0.22, 72))
      const radius = Math.max(
        8,
        Math.min(p.width / 2 - gap - 10, (p.height - p.top) / 2 - p.fontSize - 13),
      )
      const rule = { color: color.modifyAlpha(p.muted, 0.4), type: p.rule }
      const radar: RadarComponentOption = {
        indicator: indicators.map(({ name, max }, i) => ({
          name: numbered
            ? String(i + 1)
            : ecFormat.truncateText(name, gap, p.fontSize + 'px ' + p.font, '…'),
          max,
          min: 0,
        })),
        radius,
        center: ['50%', (p.height + p.top) / 2],
        shape: p.preset === 'cute' ? 'circle' : 'polygon',
        splitNumber: 4,
        axisNameGap: 6,
        axisName: {
          color: p.text,
          fontSize: p.fontSize,
          fontFamily: p.font,
          width: gap,
          overflow: 'truncate',
        },
        splitArea: {
          show: p.preset !== 'minimal',
          areaStyle: { color: ['transparent', color.modifyAlpha(p.muted, 0.045)] },
        },
        splitLine: { lineStyle: rule },
        axisLine: { lineStyle: rule },
      }
      const chart: RadarSeriesOption = {
        type: 'radar',
        symbol: p.symbol,
        symbolSize: 6,
        data: series.map(({ name, data }, i) => ({
          name,
          value: [...data],
          itemStyle: { color: p.color(i) },
          lineStyle: {
            width: p.line + (selectedIndex === i ? 1.5 : 0),
            type: i % 2 ? 'dashed' : 'solid',
          },
          areaStyle: { opacity: selectedIndex === i ? 0.32 : 0.12 },
        })),
      }
      return { radar, series: [chart] }
    },
    [indicators, series, numbered],
  )
  return (
    <Frame kind="radar" props={props} rows={rows} modules={Radar} build={build} describe={describe} />
  )
}

export function GaugeChart(props: GaugeChartProps) {
  const { value, min = 0, max = 100, unit = '' } = props
  const name = props['aria-label']
  const rows = useMemo<Rows<number>>(
    () =>
      value != null &&
      [min, max, value].every(Number.isFinite) &&
      max > min &&
      value >= min &&
      value <= max
        ? [[{ name, value, index: 0, seriesName: name, seriesIndex: 0 }]]
        : [],
    [value, min, max, name],
  )
  const describe = useCallback(
    (point: ChartSelection<number>, format: Plot['format']) => name + '  ' + format(point.value) + unit,
    [name, unit],
  )
  const build = useCallback(
    (p: Plot) => {
      const selected = p.selectedFor() === 0
      const radius = Math.min(p.width * 0.44, p.height * 0.51)
      const width = Math.max(
        5,
        Math.round(radius * (p.preset === 'minimal' ? 0.065 : p.preset === 'cute' ? 0.21 : 0.13)),
      )
      const round = p.radius >= 4
      const detailed = p.preset === 'geek' || p.preset === 'retro'
      const gauge: GaugeSeriesOption = {
        type: 'gauge',
        min,
        max,
        startAngle: 210,
        endAngle: -30,
        radius,
        center: ['50%', '58%'],
        splitNumber: 10,
        axisLine: {
          roundCap: round,
          lineStyle: { width, color: [[1, color.modifyAlpha(p.muted, 0.18)]] },
        },
        progress: { show: true, roundCap: round, width, itemStyle: { color: p.color(0) } },
        splitLine: {
          show: detailed,
          length: width,
          distance: -width,
          lineStyle: { width: 2, color: p.paper },
        },
        axisTick: { show: detailed, length: 3, distance: 5, lineStyle: { color: p.muted } },
        axisLabel: {
          show: true,
          distance: width + 10,
          fontFamily: p.font,
          fontSize: p.fontSize,
          color: p.muted,
          formatter: (n) => (n === min || n === max ? p.compact(n) : ''),
        },
        pointer: { show: detailed, width: 4, length: '62%', itemStyle: { color: p.color(1) } },
        anchor: { show: detailed, size: 9, itemStyle: { color: p.color(1) } },
        title: { show: false },
        detail: {
          formatter: (n) => p.format(n) + unit,
          offsetCenter: [0, detailed ? '27%' : '-5%'],
          fontFamily: p.font,
          fontSize: Math.max(12, Math.min(36, radius * 0.3)),
          color: selected ? p.paper : p.text,
          backgroundColor: selected ? p.text : 'transparent',
          borderRadius: p.radius,
          padding: selected ? [2, 4] : 0,
          width: radius * 1.32,
          overflow: 'truncate',
        },
        data: [{ name, value: value! }],
      }
      return { series: [gauge] }
    },
    [max, min, name, unit, value],
  )
  return (
    <Frame kind="gauge" props={props} rows={rows} modules={Gauge} build={build} describe={describe} />
  )
}
