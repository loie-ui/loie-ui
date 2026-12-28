// Mount the installed recipes in a small scroll container. Reading the DOM
// before any retry click matters: Playwright can otherwise scroll to the action
// and conceal a clipped error message.
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { join } from 'node:path'

const client = `
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ThemeProvider } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'
import '@loie-ui/markdown/style.css'
import { StreamAndChoose } from './stream-and-choose'
import { connectReply } from './read-chat-stream'

let next = 0
const events = window.events = { requests: [], saves: [], taps: [] }
document.addEventListener('pointerdown', e => events.taps.push(e.pointerType))
const options = Array.from({length:6}, (_, i) => ({value: 'choice-'+i,label: 'Plan '+(i+1)}))
function Shell() {
  const [saved, setSaved] = useState('')
  const [id, setId] = useState('')
  return <ThemeProvider locale="zh-CN" theme="neutral">
    <form onSubmit={e=>{e.preventDefault(); setSaved(new FormData(e.target).get('note'))}}>
      <textarea name="note" aria-label="Original note" />
      <button>Keep note</button>
      <output hidden>{saved}</output>
    </form>
    <div id="history" style={{maxHeight:218,overflow:'auto'}}>
      <StreamAndChoose nextId={()=>String(++next)} offer={{messageId:id, options}}
        connect={connectReply((question,signal) => {
          events.requests.push(question)
          setId(String(next))
          return new Promise((resolve,reject) => {
            window.offline=()=>reject(Error('offline'))
            window.partial=()=>resolve(new Response(new ReadableStream({
              start(c){
                const chunk=(sequence,text)=>c.enqueue(new TextEncoder().encode(JSON.stringify({type:'delta',sequence,text})+'\\n'))
                chunk(1,'**Live** '+ 'A longer answer. '.repeat(180))
                window.append=()=>chunk(2,'Another '.repeat(190)+'**Later**.')
              },
              cancel(){events.cancelled=true}
            }),{headers:{'Content-Type':'application/x-ndjson'}}))
            window.answer=()=>resolve(new Response([
              JSON.stringify({type:'delta',sequence:1,text:'**Hello 🌿** ' + 'Notes '.repeat(100)}),
              JSON.stringify({type:'done',sequence:1})
            ].join('\\n'), { headers:{'Content-Type':'application/x-ndjson'}}))
          })
        })}
        choose={(id,value) => {
          events.saves.push({id,value})
          return new Promise(ok=>{window.confirmResult=ok})
        }}
      />
    </div>
  </ThemeProvider>
}
createRoot(document.getElementById('root')).render(<Shell />)
`
async function inView(locator) {
  const record = await locator.evaluate((n) => {
    const panel = document.querySelector('#history').getBoundingClientRect()
    const item = n.getBoundingClientRect()
    const hit = document.elementFromPoint(item.x + item.width / 2, item.y + item.height / 2)
    return {
      height: item.height,
      visibleHeight: Math.max(
        0,
        Math.min(item.bottom, panel.bottom, innerHeight) - Math.max(item.top, panel.top, 0),
      ),
      visibleWidth: Math.max(
        0,
        Math.min(item.right, panel.right, innerWidth) - Math.max(item.left, panel.left, 0),
      ),
      width: item.width,
      center: !!hit && n.contains(hit),
    }
  })
  assert.ok(
    record.height > 0 &&
      record.visibleHeight >= record.height - 1 &&
      record.visibleWidth >= record.width - 1 &&
      record.center,
    JSON.stringify(record),
  )
  return Math.round(record.height)
}

export async function verifyStreamExample(browser, common) {
  const packed = await build({
    ...common,
    stdin: { contents: client, resolveDir: common.absWorkingDir, loader: 'tsx' },
    platform: 'browser',
    format: 'iife',
    write: false,
    minify: true,
    define: { 'process.env.NODE_ENV': '"production"' },
    outdir: join(common.absWorkingDir, 'stream-output'),
  })
  const output = (ext) => packed.outputFiles.find((f) => f.path.endsWith(ext)).text
  for (const [width, height, hasTouch] of [
    [320, 568, true],
    [375, 812, true],
    [1280, 750, false],
  ]) {
    const context = await browser.newContext({
      offline: true,
      serviceWorkers: 'block',
      viewport: { width, height },
      hasTouch,
    })
    try {
      const page = await context.newPage()
      const failures = []
      page.on('pageerror', (e) => failures.push(e.message))
      page.on('request', (r) => failures.push(r.url()))
      page.setDefaultTimeout(5000)
      await page.setContent(
        '<meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div>',
      )
      await page.addStyleTag({ content: output('.css') })
      await page.addScriptTag({ content: output('.js') })
      const press = (locator) => (hasTouch ? locator.tap() : locator.click())
      const button = (name) => page.getByRole('button', { name, exact: true })
      const paint = () =>
        page.evaluate(
          () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
        )
      const note = '记'.repeat(1000) + '末'
      await page.getByRole('textbox', { name: 'Original note' }).fill(note)
      const draft = page.locator('#history textarea')
      const question = '查一下'.repeat(90)
      await draft.fill(question)
      if (hasTouch) await press(button('发送'))
      else await draft.press('Enter')
      const checkWaiting = async () => {
        const status = page.getByText('等待首段回复…')
        await status.waitFor()
        await paint()
        return [await inView(status), await inView(button('停止生成'))]
      }
      const waiting = await checkWaiting()
      await page.evaluate(() => window.offline())
      await button('重新提问').waitFor()
      await paint()
      const beforeRetry = [
        await inView(page.getByText('连接失败，没有收到回复。')),
        await inView(button('重新提问')),
      ]
      await draft.fill('留给下一轮')
      if (hasTouch) await press(button('重新提问'))
      else {
        await draft.press('Shift+Tab')
        assert.ok(await button('重新提问').evaluate((n) => n === document.activeElement))
        await page.keyboard.press('Enter')
      }
      const afterRetry = await checkWaiting()
      if (!hasTouch)
        assert.ok(
          await draft.evaluate((n) => n === document.activeElement),
          'Retry question should restore keyboard focus',
        )
      await page.evaluate(() => window.answer())
      await page.locator('#history strong').filter({ hasText: 'Hello 🌿' }).waitFor()
      await press(button('Plan 1'))
      await page.evaluate(() => window.confirmResult(false))
      const repeat = button('重试所选项')
      await repeat.waitFor()
      await paint()
      const beforeRepeat = [await inView(page.getByRole('alert')), await inView(repeat)]
      const saved = { id: '2', value: 'choice-0' }
      assert.deepEqual(await page.evaluate(() => window.events.saves), [saved])
      await press(repeat)
      const pending = page.getByText('正在等待确认…')
      await pending.waitFor()
      await paint()
      await inView(pending)
      assert.equal(await page.locator('.au-choices').getAttribute('aria-busy'), 'true')
      assert.equal(await page.getByText('点选即可回答').count(), 0)
      await page.evaluate(() => window.confirmResult(true))
      await page.getByText('已回答').waitFor()
      assert.equal(await draft.inputValue(), '留给下一轮')
      const events = await page.evaluate(() => window.events)
      assert.deepEqual(events.requests, [question, question])
      assert.deepEqual(events.saves, [saved, saved])
      assert(
        events.taps.length >= (hasTouch ? 4 : 2) &&
          events.taps.every((k) => k === (hasTouch ? 'touch' : 'mouse')),
      )
      await press(button('发送'))
      await checkWaiting()
      await page.evaluate(() => window.partial())
      await page.getByText('Live', { exact: true }).waitFor()
      await paint()
      const partial = await inView(button('停止生成'))
      if (hasTouch) {
        await draft.tap()
        await draft.fill('writing while live')
        await page.evaluate(() => window.append())
        await page.getByText('Later', { exact: true }).waitFor()
        await paint()
        assert.equal(await draft.inputValue(), 'writing while live')
        assert.ok(await draft.evaluate((n) => n === document.activeElement))
        await inView(button('停止生成'))
      }
      if (!hasTouch) {
        // Deliberately leave the bottom. New chunks must not pull the user back.
        const panel = page.locator('#history')
        const bottom = await panel.evaluate((n) => n.scrollTop)
        assert.ok(bottom > 0)
        await panel.hover()
        await page.mouse.wheel(0, -200)
        await page.waitForFunction((n) => document.getElementById('history').scrollTop < n - 16, bottom)
        await paint()
        const reading = await panel.evaluate((n) => n.scrollTop)
        await page.evaluate(() => window.append())
        await page.getByText('Later', { exact: true }).waitFor()
        await paint()
        assert.equal(await panel.evaluate((n) => n.scrollTop), reading)
      }
      if (hasTouch) await press(button('停止生成'))
      else {
        await draft.focus()
        await page.keyboard.press('Tab')
        assert.ok(await button('停止生成').evaluate((n) => n === document.activeElement))
        await page.keyboard.press('Enter')
      }
      await page.waitForFunction(() => window.events.cancelled === true)
      await page.getByText('已停止。', { exact: true }).waitFor()
      await paint()
      await inView(page.getByText('已停止。', { exact: true }))
      assert.ok(await page.getByText('Live', { exact: true }).count())
      if (!hasTouch)
        assert.ok(
          await draft.evaluate((n) => n === document.activeElement),
          'Stop should restore keyboard focus',
        )
      await press(button('Keep note'))
      assert.equal(await page.locator('form output').textContent(), note)
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1),
        false,
      )
      assert.deepEqual(failures, [])
      console.log('PASS installed stream', {
        width,
        hasTouch,
        waiting,
        afterRetry,
        partial,
        beforeRetry,
        beforeRepeat,
        note: note.length,
      })
    } finally {
      await context.close()
    }
  }
}
