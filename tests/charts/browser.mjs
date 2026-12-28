// node tests/charts/browser.mjs [optional screenshot directory]
// Source-only, isolated Playwright headless shell. No web server or external assets.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { build, stop } from 'esbuild'
import { chromium } from 'playwright'

const root = fileURLToPath(new URL('../../', import.meta.url))
const shell = process.env.AU_HEADLESS_SHELL
if (shell)
  assert.match(basename(await realpath(shell)), /^(?:chrome-headless-shell|headless_shell)(\.exe)?$/)
const output = process.argv[2]
if (output) await mkdir(output, { recursive: true })
const app = `
import {createRoot} from 'react-dom/client'
import {flushSync} from 'react-dom'
import {StrictMode,useState} from 'react'
import {getInstanceByDom} from 'echarts/core'
import {ThemeProvider} from '@loie-ui/react'
import {AreaChart, LineChart, BarChart, PieChart, DonutChart, GaugeChart, RadarChart, ScatterChart,chartPresets} from './packages/charts/src/index'
import './packages/ui/src/base.css'
import './packages/charts/src/style.css'
import frozen from './tests/portable/fixtures/consumer-0.3'

const root=createRoot(document.getElementById('app'))
const observers=new Set()
window.ResizeObserver=class extends ResizeObserver {
  observe(el) { observers.add(this); super.observe(el) }
  disconnect() { super.disconnect(); observers.delete(this) }
}
const events=window.events=[]
window.presets=chartPresets
const sample=[20,50,38,70,35,48,39,78,56,91,72,74]
const references = new Set()
function Gallery({count, selectedIndex, loading, error, disabled, preset, mode, size, locale, single, legacy, hide, silent, dir, long, standalone, sparse, compare}) {
  const common={preset,selectedIndex,loading,error,disabled}
  const shared = (name)=>({...common,'aria-label':name,onSelect: silent ? undefined : point=>events.push({kind:name,...point})})
  const categories=Array.from({length:count??12},(_,i)=>long?'A very long label '+i:'12/'+String(i+1).padStart(2,'0'))
  const trend={categories,series:[
    {name:'输入',data:categories.map((_,i)=>sample[i%12])},
    {name:long?'Output from the second series with a very long label':'输出',data:categories.map((_,i)=>sample[(i+3)%12]/2)}
  ]}
  const pieces=[{name:'本地',value:48},{name:'远程',value:24},{name:'批量',value:17},{name:'缓存',value:11}]
  if(sparse) trend.series=[{name:'Only',data:[null,50,null,30,20]}]
  if(compare) trend.series[1].pointNames=categories.map((_,i)=>'11/'+String(i+1).padStart(2,'0'))
  const content = <ThemeProvider theme="neutral" pack={legacy?frozen:undefined} size={size} mode={mode} locale={locale} dir={dir}>
    <main style={{display:hide?'none':'grid'}}>
    <AreaChart {...shared('area')} {...trend}/>
    {!single && <>
      <LineChart {...shared('line')} {...trend}/>
      <BarChart {...shared('bar')} categories={categories.slice(0,6)} series={trend.series}/>
      <ScatterChart {...shared('scatter')} series={trend.series.map(({name,data})=>({name,data:data.map((y,x)=>[x+1,y])}))}/>
      <PieChart {...shared('pie')} data={pieces}/>
      <DonutChart {...shared('donut')} data={pieces} centerValue="155K" centerLabel="调用总量"/>
      <RadarChart {...shared('radar')} indicators={['质量','吞吐量','数据覆盖','可用性','响应','成本'].map(name=>({name,max:100}))}
        series={[{name:'项目 A',data:[80,75,64,95,77,88]},{name:'项目 B',data:[55,92,82,68,66,71]}]}/>
      <GaugeChart {...shared('gauge')} value={72} unit="%"/>
    </>}
    </main>
  </ThemeProvider>
  return standalone ? content : <ThemeProvider theme="clover">{content}</ThemeProvider>
}
window.show=(props)=>flushSync(()=>root.render(<StrictMode><Gallery {...props}/></StrictMode>))
const stable={
  line:{categories:Array.from({length:50000},(_,i)=>'Cat'+i),series:[{name:'Temperature',data:Array.from({length:50000},(_,i)=>Math.sin(i/1000)+10)}]},
  donut:{data:Array.from({length:20},(_,i)=>({name:'Category '+i,value:i+1}))},
  radar:{height:216,indicators:Array.from({length:16},(_,i)=>({name:'Reliability and throughput of service '+i,max:10})),
    series:[{name:'Full service score',data:Array.from({length:16},(_,i)=>i%7+1)}]},
  gauge:{value:76,unit:'%'},
  scatter:{series:[{name:'In',data:[[1,5],[2,1],[3,2]]},{name:'Out',data:[[1,3],[2,4],[3,5]]}]},
}
function WithSibling({kind,selectedIndex,selectedSeriesIndex}){
  const [value,setValue]=useState('')
  const Component={line:LineChart,donut:DonutChart,radar:RadarChart,scatter:ScatterChart,gauge:GaugeChart}[kind]
  return <main style={{width:300,padding:0,display:'block'}}>
    <Component aria-label={kind} {...stable[kind]} selectedIndex={selectedIndex} selectedSeriesIndex={selectedSeriesIndex}/>
    <input aria-label="Sibling" value={value} onChange={e=>setValue(e.target.value)}/>
  </main>
}
window.audit=({mode,tokens,...props})=>flushSync(()=>root.render(<ThemeProvider mode={mode} tokens={tokens}><WithSibling {...props}/></ThemeProvider>))
window.chart=kind=>getInstanceByDom(document.querySelector('[data-chart="'+kind+'"] .au-chart__plot'))
window.inspect=()=>Array.from(document.querySelectorAll('.au-chart__plot'),plot=>{
  const instance=getInstanceByDom(plot)
  if(!instance) return null
  references.add(instance)
  const canvas=plot.querySelector('canvas')
  const copy=new OffscreenCanvas(canvas.width,canvas.height).getContext('2d',{willReadFrequently:true})
  copy.drawImage(canvas,0,0)
  const data=copy.getImageData(0,0,canvas.width,canvas.height).data
  let filled=0
  for(let i=3;i<data.length;i+=4) if(data[i]>32) filled++
  const {series}=instance.getOption()
  return {id:instance.id, filled, size:[instance.getWidth(),instance.getHeight()], expected:[plot.clientWidth,plot.clientHeight], type:series[0].type}
})
window.release=()=>{
  flushSync(()=>root.render(null))
  const result={instances:references.size,disposed:[...references].every(c=>c.isDisposed()),observers:observers.size,canvases:document.querySelectorAll('canvas').length}
  references.clear()
  return result
}
`
const bundle = await build({
  stdin: { contents: app, resolveDir: root, loader: 'tsx' },
  absWorkingDir: root,
  jsx: 'automatic',
  bundle: true,
  define: { 'process.env.NODE_ENV': '"development"' },
  outdir: 'in-memory',
  write: false,
  metafile: true,
}).finally(stop)
const source = (ext) => bundle.outputFiles.find((file) => file.path.endsWith(ext)).text
const profile = await mkdtemp(join(tmpdir(), 'au-charts-'))
const owned = () =>
  process.platform === 'win32'
    ? []
    : execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' })
        .split('\n')
        .filter((line) => line.includes('--user-data-dir=' + profile))
        .map((line) => Number(line.trim().split(/\s+/)[0]))
let context
try {
  context = await chromium.launchPersistentContext(profile, {
    headless: true,
    executablePath: shell,
    offline: true,
    serviceWorkers: 'block',
    hasTouch: true,
    reducedMotion: 'reduce',
    viewport: { width: 1440, height: 820 },
  })
  console.log(
    new Date().toISOString(),
    process.pid,
    profile,
    owned(),
    context.browser().version(),
    'offline pipe',
  )
  const page = context.pages()[0]
  const problems = []
  page.setDefaultTimeout(5000)
  page.on('pageerror', (e) => {
    problems.push(e.message)
    console.error(e.stack)
  })
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) {
      problems.push(m.text())
      console.error(m.text())
    }
  })
  page.on('request', (r) => {
    if (!r.url().startsWith('data:')) problems.push('Unexpected request ' + r.url().slice(0, 80))
  })
  await page.setContent(
    '<!doctype html><style>' +
      source('.css') +
      'body {margin:0}main{padding:12px;display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,315px),1fr))}</style><div id="app"></div>',
  )
  await page.addScriptTag({ content: source('.js') })
  const show = async (props) => {
    await page.evaluate((data) => window.show(data), props)
    await page.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done))),
        ),
    )
    const states = await page.evaluate(() => window.inspect())
    if (!props.hide && !props.error && !props.loading)
      for (const state of states) {
        assert.ok(state?.filled > 100, JSON.stringify({ props, state }))
        assert.deepEqual(state.size, state.expected)
      }
    assert.equal(await page.evaluate(() => document.body.scrollWidth <= window.innerWidth), true)
    return states
  }
  const snap = async (name) => {
    if (output) await page.locator('main').screenshot({ path: join(output, name + '.png') })
  }
  const release = async () => {
    const result = await page.evaluate(() => window.release())
    console.log('release', result)
    assert.ok(result.instances > 0)
    assert.equal(result.disposed, true)
    assert.equal(result.observers, 0)
    assert.equal(result.canvases, 0)
  }
  const presets = await page.evaluate(() => window.presets)
  const gallery = await show({ selectedIndex: 2 })
  assert.deepEqual(
    gallery.map((s) => s.type),
    ['line', 'line', 'bar', 'scatter', 'pie', 'pie', 'radar', 'gauge'],
  )
  const area = page.getByRole('listbox', { name: 'area' })
  await page.keyboard.press('Tab')
  await page.keyboard.press('ArrowRight')
  for (const preset of presets)
    for (const mode of ['light', 'dark']) {
      const next = await show({ preset, mode, selectedIndex: 2 })
      assert.deepEqual(
        next.map((s) => s.id),
        gallery.map((s) => s.id),
      )
      assert.ok(await area.evaluate((el) => el === document.activeElement))
      assert.match(await area.getByRole('option').innerText(), /12\/04/)
      await page.keyboard.press('Escape')
      await snap(preset + '-' + mode)
      await page.keyboard.press('ArrowRight')
    }
  assert.equal(await page.evaluate(() => window.events.length), 0)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  assert.deepEqual(await page.evaluate(() => window.events.splice(0)), [
    { kind: 'area', index: 3, name: '12/04', seriesIndex: 1, seriesName: '输出', value: 19.5 },
  ])
  for (const kind of ['line', 'bar', 'pie', 'donut', 'scatter', 'radar', 'gauge']) {
    const control = page.getByRole('listbox', { name: kind })
    await control.press('End')
    await control.press('Space')
  }
  assert.deepEqual(await page.evaluate(() => window.events.splice(0).map((e) => [e.kind, e.index])), [
    ['line', 11],
    ['bar', 5],
    ['pie', 3],
    ['donut', 3],
    ['scatter', 11],
    ['radar', 1],
    ['gauge', 0],
  ])
  console.log('6 presets × 2 modes × 8 charts, persistent focus, keyboard and live ECharts instances')
  // Exercise real hits on the actual ECharts series. Never call the listener directly.
  await show({ preset: 'theme' })
  for (const kind of ['area', 'line', 'bar', 'scatter', 'pie', 'donut', 'radar', 'gauge']) {
    const position = await page.evaluate((kind) => {
      const instance = window.chart(kind)
      const chart = instance.getOption().series[0]
      const cx = instance.getWidth() / 2
      if (kind === 'gauge')
        return { x: cx, y: instance.getHeight() * 0.58 - chart.radius + chart.progress.width / 2 }
      if (kind === 'radar') return { x: cx + 2, y: instance.getOption().radar[0].center[1] + 3 }
      if (kind === 'pie' || kind === 'donut')
        return { x: cx + chart.radius[1] * 0.85, y: chart.center[1] - 2 }
      const [x, y] = instance.convertToPixel({ seriesIndex: 0 }, [kind === 'scatter' ? 4 : 3, 70])
      if (kind === 'bar') {
        const step = x - instance.convertToPixel({ xAxisIndex: 0 }, 2)
        return { x: x - step * 0.2, y: y + 5 }
      }
      return { x, y }
    }, kind)
    const control = page.getByRole('listbox', { name: kind })
    await control.click({ position })
    await control.tap({ position })
    const results = await page.evaluate(() => window.events.splice(0))
    assert.equal(results.length, 2, kind + ' mouse and touch')
    for (const result of results) {
      assert.equal(result.kind, kind)
      if (kind !== 'radar')
        assert.equal(result.index, ['pie', 'donut', 'gauge'].includes(kind) ? 0 : 3, kind)
    }
    if (kind === 'radar') await snap('radar-pointer')
  }
  console.log('Pointer and touch hits on all eight charts, one callback per action')
  await page.mouse.move(1, 1)
  const capture = () => page.locator('main').screenshot()
  for (const mode of ['light', 'dark']) {
    const options = { legacy: true, mode }
    await show({ ...options, standalone: true })
    const top = await capture()
    await show(options)
    assert.ok(top.equals(await capture()), 'legacy ' + mode + ' is pixel-identical inside a clover scope')
  }
  console.log('Top-level and nested legacy pack match in both modes')
  for (const width of [320, 375, 768])
    for (const size of ['small', 'medium', 'large']) {
      await page.setViewportSize({ width, height: 750 })
      await show({
        legacy: true,
        mode: size === 'large' ? 'dark' : 'light',
        locale: 'en-US',
        size,
        dir: size === 'medium' ? 'rtl' : 'ltr',
        long: size === 'large',
      })
      if (width === 320) await snap('legacy-320-' + size)
    }
  await release()
  console.log('Frozen 0.3 pack, 3 widths × 3 sizes, nested themes, RTL and long labels')

  const point = (kind, index, value) =>
    page.evaluate(
      ({ kind, index, value }) => {
        const c = window.chart(kind)
        return {
          x: c.convertToPixel({ xAxisIndex: 0 }, index),
          y: c.convertToPixel({ yAxisIndex: 0 }, value),
        }
      },
      { kind, index, value },
    )
  await page.setViewportSize({ width: 420, height: 700 })
  const dense = { preset: 'minimal', count: 31, single: true }
  for (const preset of ['theme', 'minimal']) {
    await show({ ...dense, count: 12, compare: true, preset })
    const axis = await page.evaluate(() => window.chart('area').getOption().xAxis[0].data)
    assert.equal(axis[3], '12/04')
    const position = await point('area', 3, 19.5)
    await area.click({ position })
    await area.tap({ position })
    const previous = {
      kind: 'area',
      seriesIndex: 1,
      seriesName: '输出',
      name: '11/04',
      index: 3,
      value: 19.5,
    }
    assert.deepEqual(await page.evaluate(() => window.events.splice(0)), [previous, previous])
    await snap('comparison-' + preset)
    await area.click({ position: await point('area', 3, 5) })
    assert.deepEqual(await page.evaluate(() => window.events.splice(0)), [
      { kind: 'area', seriesIndex: 0, seriesName: '输入', name: '12/04', index: 3, value: 70 },
    ])
  }
  console.log('Named comparison dates, direct line hits with and without symbols, blank column fallback')
  await show({ ...dense, count: 5, sparse: true })
  assert.equal(await page.evaluate(() => window.chart('area').getOption().series[0].showSymbol), true)
  await snap('sparse')
  await area.click({ position: await point('area', 2, 20) })
  assert.deepEqual(await page.evaluate(() => window.events.splice(0)), [])
  await area.click({ position: await point('area', 1, 50) })
  assert.deepEqual(await page.evaluate(() => window.events.splice(0).map((e) => e.index)), [1])
  console.log('Sparse categories keep isolated points and skip empty date columns')
  await show(dense)
  assert.equal(await page.evaluate(() => window.chart('area').getOption().series[0].showSymbol), false)
  for (const index of [0, 1, 13, 29, 30]) {
    const position = await point('area', index, 98)
    if (index === 0) position.x += 1
    if (index === 30) position.x -= 1
    await area.click({ position })
    await area.tap({ position })
    assert.deepEqual(await page.evaluate(() => window.events.splice(0).map((e) => e.index)), [
      index,
      index,
    ])
  }
  await show({ ...dense, disabled: true })
  assert.equal(await area.isDisabled(), true)
  const rect = await area.boundingBox()
  await page.mouse.click(rect.x + 100, rect.y + 120)
  await page.keyboard.press('Enter')
  assert.deepEqual(await page.evaluate(() => window.events.splice(0)), [])
  console.log('Dense date columns, pointer and touch, disabled')
  await show({ ...dense, selectedIndex: 7 })
  assert.deepEqual(
    await page.evaluate(() =>
      window
        .chart('area')
        .getOption()
        .series.map((s) => s.markPoint.data[0].coord[0]),
    ),
    [7, 7],
  )
  for (const selectedIndex of [-1, undefined]) {
    await show({ ...dense, selectedIndex })
    assert.equal(
      await page.evaluate(() =>
        window
          .chart('area')
          .getOption()
          .series.some((s) => s.markPoint?.data?.length),
      ),
      false,
    )
  }
  const seen = await show({ ...dense, hide: true })
  assert.deepEqual(seen, [null])
  await show({ ...dense, loading: true })
  assert.equal(await page.getByRole('status').innerText(), '加载中…')
  await show({ ...dense, error: 'Failed' })
  assert.equal(await page.getByRole('alert').innerText(), 'Failed')
  await show({ ...dense, mode: 'system', count: 50000, silent: true })
  assert.equal(await page.evaluate(() => window.chart('area').getOption().series[0].data.length), 50000)
  await area.press('End')
  assert.match(await area.getByRole('option').innerText(), /12\/50000/)
  await show({ ...dense, count: 3 })
  assert.equal(await page.evaluate(() => window.chart('area').getOption().series[0].data.length), 3)
  await area.press('Home')
  await area.press('Enter')
  assert.deepEqual(await page.evaluate(() => window.events.splice(0).map((e) => e.index)), [0])
  await release()
  console.log('Selected marks, display:none, status recovery and 2 × 50,000 points → 2 × 3')
  const audit = async (props) => {
    await page.evaluate((data) => window.audit(data), props)
    await page.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done))),
        ),
    )
    const [state] = await page.evaluate(() => window.inspect())
    assert.ok(state.filled > 100, props.kind)
  }
  await page.mouse.move(370, 400)
  await audit({
    kind: 'line',
    tokens: { surface: 'rgb(255,255,255)', text: 'rgb(40,40,40)', muted: 'rgb(90,90,90)' },
  })
  assert.equal(
    await page.getByRole('listbox').evaluate((el) => getComputedStyle(el).color),
    'rgb(40, 40, 40)',
  )
  await page.evaluate(() => {
    const c = window.chart('line')
    const set = c.setOption.bind(c)
    window.redraws = 0
    c.setOption = (...args) => {
      window.redraws++
      return set(...args)
    }
  })
  await page.getByRole('textbox').pressSequentially('reviewtext')
  assert.equal(await page.evaluate(() => window.redraws), 0)
  await audit({ kind: 'donut' })
  await page.evaluate(() =>
    window.chart('donut').dispatchAction({ type: 'legendScroll', scrollDataIndex: 2 }),
  )
  const offset = () => page.evaluate(() => window.chart('donut').getOption().legend[0].scrollDataIndex)
  assert.equal(await offset(), 2)
  await page.getByRole('textbox').fill('Input')
  assert.equal(await offset(), 2)
  await audit({ kind: 'donut', mode: 'dark' })
  assert.equal(await offset(), 2)
  await audit({ kind: 'radar' })
  const radar = page.getByRole('listbox', { name: 'radar' })
  await snap('radar-16')
  await radar.press('Home')
  const panel = radar.getByRole('option')
  assert.ok(
    await panel.evaluate(
      (el) => el.getBoundingClientRect().bottom <= el.parentElement.getBoundingClientRect().bottom,
    ),
  )
  assert.match(await panel.innerText(), /Reliability and throughput of service 15/)
  const scroll = () => panel.evaluate((el) => [el.scrollTop, el.scrollHeight - el.clientHeight])
  const [first, last] = await scroll()
  assert.ok(first === 0 && last > 0)
  for (let i = 0; i < 10 && (await scroll())[0] < last; i++) await radar.press('PageDown')
  assert.ok(Math.abs((await scroll())[0] - last) < 1)
  await snap('radar-16-page-down')
  await radar.press('PageUp')
  assert.ok((await scroll())[0] < last)
  await audit({ kind: 'gauge' })
  const beforeGauge = await page.locator('canvas').screenshot()
  await audit({ kind: 'gauge', selectedIndex: 0 })
  assert.ok(!beforeGauge.equals(await page.locator('canvas').screenshot()))
  await audit({ kind: 'scatter', selectedIndex: 1, selectedSeriesIndex: 1 })
  const scatterBox = page.getByRole('listbox', { name: 'scatter' })
  assert.match(await scatterBox.getByRole('option').innerText(), /Out/)
  assert.deepEqual(
    await page.evaluate(() =>
      window
        .chart('scatter')
        .getOption()
        .series.map((s) => !!s.data[1].symbolSize),
    ),
    [false, true],
  )
  await scatterBox.press('ArrowUp')
  assert.equal(await scatterBox.getByRole('option').getAttribute('aria-selected'), 'false')
  await release()
  console.log(
    'RGB, 50k point series + 10 keystrokes without redraw, retained legend, bounded 16-axis keyboard paging, gauge and scoped series selection',
  )
  assert.deepEqual(problems, [])
  console.log('PASS')
} finally {
  await context?.close()
  for (const delay of [250, 500]) {
    await pause(delay)
    console.log('remaining headless shell after', delay, owned())
    assert.deepEqual(owned(), [])
  }
  await rm(profile, { recursive: true, force: true })
}
