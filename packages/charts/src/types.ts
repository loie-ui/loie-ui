import type { ComponentSize } from '@loie-ui/react'
import type { CSSProperties } from 'react'

export const chartPresets = ['theme', 'cute', 'geek', 'minimal', 'ink', 'retro'] as const
export type ChartPreset = (typeof chartPresets)[number]

/** The original zero-based index in the host's data. Missing values are never renumbered. */
export interface ChartSelection<Value = number | readonly number[]> {
  index: number
  name: string
  value: Value
  seriesIndex: number
  seriesName: string
}

export interface ChartProps<Value = number> {
  'aria-label': string
  className?: string
  style?: CSSProperties
  preset?: ChartPreset
  size?: ComponentSize
  /** Height of the plot including the legend, in CSS pixels. */
  height?: number
  legend?: boolean
  loading?: boolean
  emptyText?: string
  error?: string
  disabled?: boolean
  /** The host owns the selection. Omit it or pass -1 to clear the highlight. */
  selectedIndex?: number
  /** Restrict the highlight to one series. Omit for an entire category. */
  selectedSeriesIndex?: number
  onSelect?: (point: ChartSelection<Value>) => void
  /** Format a single scalar for tooltips and keyboard navigation. */
  formatValue?: (value: number) => string
}

export interface ChartSeries {
  name: string
  data: readonly (number | null)[]
  /** Labels for the actual observations, e.g. dates in a comparison period.
   * Does not change the shared horizontal axis. */
  pointNames?: readonly string[]
}

export interface CartesianChartProps extends ChartProps {
  categories: readonly string[]
  series: readonly ChartSeries[]
}

export interface ChartSlice {
  name: string
  value: number
}

export interface PieChartProps extends ChartProps {
  data: readonly ChartSlice[]
}

export interface DonutChartProps extends PieChartProps {
  centerLabel?: string
  centerValue?: string | number
}

export type ScatterPoint = readonly [x: number, y: number]

export interface ScatterChartProps extends ChartProps<ScatterPoint> {
  series: readonly { name: string; data: readonly ScatterPoint[] }[]
}

export interface RadarChartProps extends ChartProps<readonly number[]> {
  indicators: readonly { name: string; max: number }[]
  series: readonly { name: string; data: readonly number[] }[]
}

export interface GaugeChartProps extends ChartProps {
  value: number | null
  min?: number
  max?: number
  unit?: string
}
