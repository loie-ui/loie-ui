import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const executablePath = process.env.AU_HEADLESS_SHELL
if (executablePath)
  assert.match(basename(executablePath), /^(chrome-headless-shell|headless_shell)(\.exe)?$/)
const profile = await mkdtemp(join(tmpdir(), 'au-tickets-'))
const owned = () =>
  process.platform === 'win32'
    ? []
    : execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' })
        .split('\n')
        .filter((row) => row.includes('--user-data-dir=' + profile))
        .map((row) => Number(row.trim().split(/\s+/)[0]))
let context
try {
  context = await chromium.launchPersistentContext(profile, {
    executablePath,
    offline: true,
    headless: true,
    serviceWorkers: 'block',
    hasTouch: true,
    viewport: { width: 375, height: 784 },
  })
  console.log(
    new Date().toISOString(),
    process.pid,
    owned(),
    profile,
    context.browser().version(),
    'offline pipe',
  )
  const page = context.pages()[0]
  const errors = []
  page.setDefaultTimeout(6000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (request) => {
    if (!/^(file|data|blob):/.test(request.url())) errors.push('External request')
  })
  const b = (name) => page.getByRole('button', { name, exact: true })
  const input = page.locator('.au-x-sender textarea')
  const log = page.getByRole('log')
  const receipt = page.locator('.au-approval')
  const size = async (width) => {
    await page.setViewportSize({ width, height: width <= 375 ? 720 : 865 })
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    )
  }
  const inside = (locator, selector) =>
    locator.evaluate((element, parentSelector) => {
      const el = element.getBoundingClientRect()
      const area = element.closest(parentSelector).getBoundingClientRect()
      return (
        el.width >= 40 &&
        el.height >= 28 &&
        el.left >= area.left - 1 &&
        el.right <= area.right + 1 &&
        el.right <= innerWidth + 1 &&
        el.left >= -1 &&
        element.scrollWidth <= element.clientWidth + 1
      )
    }, selector)
  const noOverflow = async (label) => {
    const bad = await page.evaluate(() => {
      const failures = []
      if (document.documentElement.scrollWidth > innerWidth + 1) failures.push('page')
      for (const item of document.querySelectorAll(
        '.cp-heading,.cp-workspace,.au-transcript-log,.cp-options,.cp-table-tools,.au-table-scroll,.cp-actions,.au-approval,.au-question,.au-choice-grid,.au-x-sender',
      )) {
        if (item.clientWidth && item.scrollWidth > item.clientWidth + 1) failures.push(item.className)
      }
      return failures
    })
    assert.deepEqual(bad, [], label)
  }
  await page.goto(pathToFileURL(resolve('artifacts/preview/chat.html')).href)
  await input.waitFor()
  assert.equal(await input.getAttribute('enterkeyhint'), 'enter')
  await input.fill('第一行')
  await input.press('End')
  await input.press('Enter')
  assert.equal(await input.inputValue(), '第一行\n')
  const line = await input.evaluate((e) => parseFloat(getComputedStyle(e).lineHeight))
  await input.fill('接下来\n'.repeat(10))
  const max = await input.evaluate((e) => [e.clientHeight, e.scrollHeight])
  assert.ok(max[0] >= line * 5 && max[0] < line * 6 && max[1] > max[0])
  await input.fill('下一问草稿')
  assert.ok((await input.evaluate((e) => e.clientHeight)) < line * 2)
  await b('模拟设置').tap()
  await page.getByRole('checkbox', { name: '模拟中途断流' }).check()
  await b('模拟设置').tap()
  await b('建议如何排查？').tap()
  await b('继续接收').waitFor()
  const first = await log.locator('.au-md p').first().innerText()
  assert.ok(first.includes('任务详情'))
  await b('继续接收').tap()
  await b('帮我拟一份回复').waitFor()
  assert.equal(await log.locator('.au-md p').first().innerText(), first)
  assert.equal(await log.locator('.au-md ol > li').count(), 2)
  for (const width of [320, 375, 430, 768, 1280]) {
    await size(width)
    await noOverflow('choices ' + width)
    for (const label of ['帮我拟一份回复', '申请转交处理组'])
      assert.ok(await inside(b(label), '.au-question'), 'clipped choice at ' + width + ' ' + label)
  }
  await size(375)
  await b('向上翻一屏').tap()
  await b('回到最新消息').waitFor()
  await b('回到最新消息').tap()
  assert.equal(await log.evaluate((el) => el === document.activeElement), true)
  await b('帮我拟一份回复').tap()
  await log.getByText('回复草稿', { exact: true }).waitFor()
  await b('停止生成').waitFor({ state: 'hidden' })
  assert.equal(await input.inputValue(), '下一问草稿')
  assert.equal(await log.locator('[data-speaker="user"]').count(), 2)
  await b('更多').tap()
  await page.getByRole('menuitemradio', { name: '转交工单' }).tap()
  await receipt.waitFor()
  const approvalReason = receipt.getByRole('textbox')
  await approvalReason.fill('等待客户补充')
  await page.getByRole('button', { name: /^T-401 / }).tap()
  await page.getByRole('button', { name: /^T-404 .*待审批/ }).tap()
  assert.equal(await approvalReason.inputValue(), '等待客户补充')
  await page.locator('.open-packs').tap()
  await b('蓝港').tap()
  await b('安装并应用').tap()
  await page.locator('.wardrobe-drawer[open]').waitFor({ state: 'detached' })
  assert.equal(
    await page.locator('.site-root').getAttribute('data-theme'),
    'external--loie-example--harbour',
  )
  assert.equal(await input.inputValue(), '下一问草稿')
  assert.equal(await approvalReason.inputValue(), '等待客户补充')
  for (const width of [320, 1280]) {
    await size(width)
    await noOverflow('approval ' + width)
    for (const label of ['拒绝', '批准']) {
      assert.ok(await inside(b(label), '.au-approval'))
      assert.ok((await b(label).boundingBox()).width >= 60, 'approval lost its padding')
    }
  }
  // Keep a live note on its original row across both sides of the compact
  // layout, including when the sort control moves into the combined header.
  const row = (id) => page.locator('[data-row-key="' + id + '"]')
  const selected = row('T-401').getByRole('checkbox')
  const note = row('T-401').getByRole('textbox')
  await b('表格视图').tap()
  await selected.check()
  await note.fill('跨宽度继续编辑')
  const order = page.locator('.cp-table .au-table-order')
  await order.focus()
  for (const width of [680, 681]) {
    await size(width)
    assert.equal(await order.evaluate((el) => el === document.activeElement), true)
  }
  await order.evaluate((el) => el.blur())
  await size(680)
  assert.equal(await order.evaluate((el) => el === document.activeElement), false)
  await size(681)
  const keys = () =>
    page.locator('.cp-table [data-row-key]').evaluateAll((rows) => rows.map((row) => row.dataset.rowKey))
  const checkResize = async (widths, direction, expected) => {
    await order.tap()
    await note.focus()
    await note.evaluate((el) => el.setSelectionRange(1, 5, 'backward'))
    for (const width of widths) {
      await size(width)
      assert.deepEqual(
        await note.evaluate((el) => [
          el === document.activeElement,
          el.selectionStart,
          el.selectionEnd,
          el.selectionDirection,
          el.value,
        ]),
        [true, 1, 5, 'backward', '跨宽度继续编辑'],
        'Editor lost focus, selection or content at ' + width,
      )
      assert.equal(await page.locator('.cp-table th[data-column]').count(), width <= 680 ? 1 : 3)
      assert.equal(await page.locator('.cp-table th[aria-sort]').getAttribute('aria-sort'), direction)
      assert.deepEqual(await keys(), expected)
      assert.equal(await row('T-404').getAttribute('aria-current'), 'true')
      assert.equal(await selected.isChecked(), true)
      assert.equal(await approvalReason.inputValue(), '等待客户补充')
      assert.equal(await input.inputValue(), '下一问草稿')
    }
  }
  await checkResize([681, 680, 320], 'ascending', ['T-401', 'T-404', 'T-407'])
  await checkResize([680, 681, 1280], 'descending', ['T-407', 'T-404', 'T-401'])
  await order.tap()
  assert.deepEqual(await keys(), ['T-404', 'T-401', 'T-407'])
  await b('队列视图').tap()
  await b('拒绝').tap()
  await log.getByText('已拒绝', { exact: true }).waitFor()
  await b('表格视图').tap()
  assert.equal(await selected.isChecked(), true)
  await row('T-407').getByText('成员未同步').tap()
  await b('建议如何排查？').tap()
  await note.fill('切换外观也要保留')
  await note.focus()
  await note.evaluate((el) => el.setSelectionRange(1, 3))
  await log.getByText('成员来源', { exact: true }).waitFor()
  assert.deepEqual(
    await note.evaluate((el) => [el === document.activeElement, el.selectionStart, el.selectionEnd]),
    [true, 1, 3],
  )
  await b('停止生成').tap()
  assert.equal(await row('T-407').getAttribute('aria-current'), 'true')
  assert.equal(await selected.isChecked(), true)
  await page.locator('.open-packs').tap()
  await b('松林').tap()
  await b('安装并应用').tap()
  await page.locator('.wardrobe-drawer[open]').waitFor({ state: 'detached' })
  assert.equal(
    await page.locator('.site-root').getAttribute('data-theme'),
    'external--loie-example--grove',
  )
  for (const width of [320, 375, 768, 1280]) {
    await size(width)
    await noOverflow('table ' + width)
    assert.equal(await row('T-407').getAttribute('aria-current'), 'true')
    assert.equal(await selected.isChecked(), true)
    assert.equal(await note.inputValue(), '切换外观也要保留')
    assert.ok(await inside(note, '.au-table-scroll'))
  }
  await page.evaluate(() =>
    localStorage.setItem(
      'aurelia.prefs.v1',
      JSON.stringify({ theme: 'tide', locale: 'en-US', size: 'large', mode: 'dark' }),
    ),
  )
  await page.reload()
  await size(320)
  await b('Table').tap()
  assert.equal(await input.getAttribute('enterkeyhint'), 'enter')
  await noOverflow('English large')
  await b('Queue').tap()
  await b('Suggest next steps').tap()
  await b('Prepare a response').waitFor()
  for (const label of ['Prepare a response', 'Request a transfer'])
    assert.ok(await inside(b(label), '.au-question'))
  await noOverflow('English follow-up')
  assert.deepEqual(errors, [])
  console.log(
    'PASS touch Enter, 1–5 rows, continuation, Markdown, visible choices, reading, nested approval, live editing across breakpoints, sorting and role swaps · 320–1280px',
  )
} finally {
  await context?.close()
  for (const ms of [240, 480]) {
    await pause(ms)
    assert.deepEqual(owned(), [])
    console.log('Remaining browser processes 0')
  }
  await rm(profile, { recursive: true, force: true })
}
