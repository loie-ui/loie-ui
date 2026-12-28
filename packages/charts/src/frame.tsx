import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useTheme } from '@loie-ui/react'
import {
  format as ecFormat,
  init,
  use,
  type ECElementEvent,
  type ECharts,
  type EChartsCoreOption,
  type ElementEvent,
} from 'echarts/core'
import { LegendScrollComponent, TooltipComponent, type TooltipComponentOption } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { appearance, type Appearance } from './appearance.js'
import type { ChartProps, ChartSelection } from './types.js'

type Kind = 'line' | 'area' | 'bar' | 'pie' | 'donut' | 'scatter' | 'radar' | 'gauge'
export type Rows<T> = (ChartSelection<T> | undefined)[][]
export type Plot = Appearance & {
  width: number
  height: number
  top: number
  compact: (value: number) => string
  format: (value: number) => string
  selectedFor: (seriesIndex?: number) => number
}
interface FrameProps<T> {
  kind: Kind
  props: ChartProps<T>
  rows: Rows<T>
  modules: Parameters<typeof use>[0]
  build: (plot: Plot) => EChartsCoreOption
  describe?: (point: ChartSelection<T>, format: Plot['format']) => string
}

function useSize() {
  const ref = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ width: 0, height: 0 })
  useEffect(() => {
    const element = ref.current!
    function measure() {
      const { clientWidth: width, clientHeight: height } = element
      setBox((old) => (old.width === width && old.height === height ? old : { width, height }))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure)
      return () => window.removeEventListener('resize', measure)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return { ref, box }
}

// A line has no clickable elements between its symbols. Use ECharts' own axis
// mapping for the entire date column, including the points hidden at high density.
function listen<T>(
  chart: ECharts,
  rows: Rows<T>,
  kind: Kind,
  select: (point: ChartSelection<T>) => void,
) {
  const zr = kind === 'line' || kind === 'area' ? chart.getZr() : null
  const hits = new WeakSet<ElementEvent>()
  const column = (e: ElementEvent) => Math.round(chart.convertFromPixel({ xAxisIndex: 0 }, e.offsetX))
  let active = true
  function selectItem(payload: unknown) {
    const { componentType, seriesIndex, dataIndex, event } = payload as ECElementEvent
    if (componentType !== 'series' || seriesIndex == null) return
    const index = dataIndex ?? (zr && event ? column(event) : -1)
    const point = rows[seriesIndex]?.[index]
    if (!point) return
    if (event) hits.add(event)
    select(point)
  }
  function selectColumn(event: ElementEvent) {
    // A single pointer click can fire both ECharts and ZRender events.
    // Defer the fallback so a direct hit on a comparison line always wins.
    queueMicrotask(() => {
      if (
        !active ||
        hits.has(event) ||
        !chart.containPixel({ gridIndex: 0 }, [event.offsetX, event.offsetY])
      )
        return
      const index = column(event)
      const point = rows.find((row) => row[index])?.[index]
      if (point) select(point)
    })
  }
  chart.on('click', selectItem)
  zr?.on('click', selectColumn)
  return () => {
    active = false
    if (chart.isDisposed()) return
    chart.off('click', selectItem)
    zr?.off('click', selectColumn)
  }
}

export function Frame<T>({ kind, props, rows, modules, build, describe }: FrameProps<T>) {
  const { t, tokens, resolvedMode, locale, size: themeSize } = useTheme()
  const {
    className,
    style,
    formatValue,
    loading,
    error,
    disabled,
    emptyText,
    selectedIndex,
    selectedSeriesIndex,
    onSelect,
    preset = 'theme',
    size = themeSize,
    height,
  } = props
  const { ref, box } = useSize()
  const chart = useRef<ECharts | null>(null)
  const legendPage = useRef(0)
  const readout = useRef<HTMLSpanElement>(null)
  const id = useId()
  const [cursor, setCursor] = useState<number>()
  const [keyboard, setKeyboard] = useState(false)
  const points = useMemo(() => rows.flat().filter((p): p is ChartSelection<T> => !!p), [rows])
  const empty = points.length === 0
  const status = loading
    ? t('加载中…', 'Loading…')
    : error || (empty ? emptyText || t('暂无数据', 'No data') : '')
  const ready = !status && box.width > 0 && box.height > 0
  const axis = kind === 'area' || kind === 'line' || kind === 'bar'
  const legend =
    kind !== 'gauge' &&
    (props.legend ?? (kind === 'pie' || kind === 'donut' || kind === 'radar' || rows.length > 1))
  const legendCount =
    kind === 'pie' || kind === 'donut' || kind === 'radar' ? (rows[0]?.length ?? 0) : rows.length
  const skin = useMemo(
    () => appearance(preset, tokens, resolvedMode === 'dark', size),
    [preset, tokens, resolvedMode, size],
  )
  const format = useMemo(
    () => formatValue ?? new Intl.NumberFormat(locale, { maximumSignificantDigits: 12 }).format,
    [formatValue, locale],
  )
  const compact = useMemo(
    () => new Intl.NumberFormat(locale, { notation: 'compact', maximumSignificantDigits: 3 }).format,
    [locale],
  )
  const read = useMemo(
    () => (point: ChartSelection<T>) => {
      if (describe) return describe(point, format)
      const label =
        point.seriesName && point.seriesName !== point.name
          ? point.seriesName + ' · ' + point.name
          : point.name
      return label + '  ' + format(Number(point.value))
    },
    [describe, format],
  )

  const selectedFor = useCallback(
    (seriesIndex = 0) =>
      selectedSeriesIndex === undefined || selectedSeriesIndex === seriesIndex
        ? (selectedIndex ?? -1)
        : -1,
    [selectedIndex, selectedSeriesIndex],
  )
  const selected = useMemo(
    () =>
      selectedIndex == null || selectedIndex < 0
        ? -1
        : points.findIndex((point) => point.index === selectedFor(point.seriesIndex)),
    [points, selectedIndex, selectedFor],
  )
  const position = cursor != null && points[cursor] ? cursor : Math.max(0, selected)
  const current = points[position]
  const enabled = !disabled && !status
  const option = useMemo(() => {
    if (!ready) return
    const { paper, text, muted, font, fontSize, colors, radius } = skin
    const tooltip: TooltipComponentOption = {
      show: !disabled,
      trigger: axis ? 'axis' : 'item',
      renderMode: 'richText',
      confine: true,
      padding: [7, 10],
      backgroundColor: paper,
      borderColor: muted,
      borderWidth: 1,
      borderRadius: Math.min(8, radius),
      shadowBlur: 6,
      shadowOffsetY: 2,
      shadowColor: 'rgba(0,0,0,.12)',
      textStyle: { color: text, fontFamily: font, fontSize },
      transitionDuration: 0,
      axisPointer: { lineStyle: { color: muted }, label: { show: false } },
      formatter(params) {
        const lines: string[] = []
        for (const item of Array.isArray(params) ? params : [params]) {
          const point = rows[item.seriesIndex ?? 0]?.[item.dataIndex]
          if (point) lines.push(read(point))
        }
        // The tooltip is painted by ECharts. Treat labels as text, never as
        // HTML or user-defined rich-text styles.
        const content = lines.join('\n').replaceAll('{', '｛').split('\n')
        const capacity = Math.max(1, Math.floor((box.height - 20) / 22))
        if (content.length > capacity) content.splice(capacity - 1, content.length, '…')
        return content
          .map((line) => {
            const separator = line.lastIndexOf('  ')
            const label = separator < 0 ? line : line.slice(0, separator)
            const value = line.slice(label.length)
            const available = box.width - 32 - ecFormat.getTextRect(value, '12px sans-serif').width
            return ecFormat.truncateText(label, available, '12px sans-serif', '…') + value
          })
          .join('\n')
      },
    }
    return {
      animation: false,
      darkMode: skin.dark,
      color: colors,
      textStyle: { color: text, fontFamily: font, fontSize },
      tooltip,
      legend: legend
        ? {
            type: 'scroll',
            selectedMode: false,
            top: 4,
            left: 8,
            right: 8,
            textStyle: {
              color: text,
              fontFamily: font,
              fontSize,
              width: Math.max(42, box.width / 2 - 52),
              overflow: 'truncate',
            },
            pageTextStyle: { color: muted },
            pageIconColor: text,
            pageIconInactiveColor: muted,
            itemWidth: 14,
            itemHeight: 9,
            itemGap: 14,
            pageIconSize: 11,
          }
        : undefined,
      ...build({ ...skin, ...box, format, compact, selectedFor, top: legend ? fontSize + 25 : 10 }),
    }
  }, [axis, box, build, compact, disabled, format, legend, read, ready, rows, selectedFor, skin])

  useEffect(() => {
    if (!ready) return
    use([CanvasRenderer, TooltipComponent, LegendScrollComponent])
    use(modules)
    const instance = init(ref.current!, undefined, { renderer: 'canvas' })
    chart.current = instance
    // Persist only the scroll position, without cloning large datasets via
    // getOption() or merging stale series when data is replaced.
    instance.on('legendscroll', (event: unknown) => {
      const { scrollDataIndex } = event as { scrollDataIndex: number }
      if (Number.isInteger(scrollDataIndex)) legendPage.current = scrollDataIndex
    })
    return () => {
      chart.current = null
      instance.dispose()
    }
  }, [ready, modules, ref])
  useEffect(() => {
    const instance = chart.current
    if (!instance || !option) return
    if (box.width !== instance.getWidth() || box.height !== instance.getHeight())
      instance.resize({ ...box, silent: true })
    if (legendPage.current >= legendCount) legendPage.current = 0
    const next =
      option.legend && legendPage.current > 0
        ? { ...option, legend: { ...option.legend, scrollDataIndex: legendPage.current } }
        : option
    instance.setOption(next, { notMerge: true, silent: true })
  }, [option, box, legendCount])
  useEffect(() => {
    const instance = chart.current
    if (!instance || !onSelect || !enabled) return
    return listen(instance, rows, kind, (point) => {
      setKeyboard(false)
      setCursor(points.indexOf(point))
      onSelect(point)
    })
  }, [ready, enabled, kind, onSelect, points, rows])
  useEffect(() => {
    const instance = chart.current
    if (!instance || !enabled || !current || !keyboard) return
    const item = { seriesIndex: current.seriesIndex, dataIndex: current.index }
    instance.dispatchAction({ type: 'highlight', ...item })
    return () => {
      if (!instance.isDisposed()) instance.dispatchAction({ type: 'downplay', ...item })
    }
  }, [option, keyboard, enabled, current])

  function keyDown(event: KeyboardEvent) {
    if (!enabled || event.altKey || event.ctrlKey || event.metaKey) return
    let next = position
    switch (event.key) {
      case 'Home':
        next = 0
        break
      case 'End':
        next = points.length - 1
        break
      case 'ArrowLeft':
        next--
        break
      case 'ArrowRight':
        next++
        break
      case 'ArrowUp':
      case 'ArrowDown': {
        const direction = event.key === 'ArrowUp' ? -1 : 1
        if (rows.length === 1) next += direction
        else {
          for (let i = current.seriesIndex + direction; i >= 0 && i < rows.length; i += direction) {
            const point = rows[i][current.index] ?? rows[i].find(Boolean)
            if (point) {
              next = points.indexOf(point)
              break
            }
          }
        }
        break
      }
      case 'Escape':
        if (!keyboard) return
        setKeyboard(false)
        setCursor(undefined)
        event.stopPropagation()
        event.preventDefault()
        return
      case 'PageUp':
      case 'PageDown': {
        const panel = readout.current
        if (!keyboard || !panel || panel.scrollHeight <= panel.clientHeight) return
        panel.scrollTop += (event.key === 'PageUp' ? -1 : 1) * Math.max(1, panel.clientHeight - 24)
        event.preventDefault()
        return
      }
      case 'Enter':
      case ' ':
        if (!onSelect) return
        if (!event.repeat) onSelect(current)
        break
      default:
        return
    }
    event.preventDefault()
    setKeyboard(true)
    setCursor(Math.min(points.length - 1, Math.max(0, next)))
  }
  const hint =
    t('方向键浏览，Home 和 End 跳到首尾。', 'Use the arrow keys to browse, Home and End to jump.') +
    t('长读数可用 Page Up 和 Page Down 翻页。', ' Use Page Up or Page Down for longer values.') +
    (onSelect ? t('按回车或空格选择。', ' Press Enter or Space to select.') : '')
  const preferred = size === 'small' ? 216 : size === 'large' ? 316 : 260
  const optionId = id + '-value-' + position
  return (
    <div
      className={['au-chart', className].filter(Boolean).join(' ')}
      style={{
        height: height && Number.isFinite(height) && height > 0 ? height : preferred,
        color: skin.text,
        backgroundColor: skin.paper,
        fontFamily: skin.font,
        fontSize: skin.fontSize,
        ...style,
      }}
      role={status ? 'group' : 'listbox'}
      aria-label={props['aria-label']}
      aria-busy={loading}
      aria-disabled={disabled}
      aria-readonly={(!status && !onSelect) || undefined}
      aria-describedby={enabled ? id : undefined}
      aria-activedescendant={enabled ? optionId : undefined}
      data-chart={kind}
      data-preset={preset}
      data-size={size}
      tabIndex={enabled ? 0 : undefined}
      onKeyDown={keyDown}
      onFocus={(e) => setKeyboard(e.currentTarget.matches(':focus-visible'))}
      onPointerMove={(e) => {
        if (e.target !== readout.current) setKeyboard(false)
      }}
      onBlur={() => {
        setKeyboard(false)
        setCursor(undefined)
      }}
    >
      <div ref={ref} aria-hidden="true" className="au-chart__plot" />
      {status ? (
        <div className="au-chart__status" role={error && !loading ? 'alert' : 'status'}>
          {status}
        </div>
      ) : (
        <>
          <span id={id} className="au-chart__sr">
            {hint}
          </span>
          <span
            key={optionId}
            ref={readout}
            id={optionId}
            role="option"
            aria-posinset={position + 1}
            aria-setsize={points.length}
            aria-selected={current.index === selectedFor(current.seriesIndex)}
            className={keyboard && enabled ? 'au-chart__readout' : 'au-chart__sr'}
          >
            {read(current)}
          </span>
        </>
      )}
    </div>
  )
}
