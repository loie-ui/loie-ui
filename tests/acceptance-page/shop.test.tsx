import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { App } from './app'

beforeEach(() => {
  vi.useFakeTimers()
  render(<App />)
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const pick = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const speed = (name: string) => fireEvent.click(screen.getByRole('radio', { name }))
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
const answer = () => document.querySelector('.au-answer')?.textContent

it.each(['重新选择', '重新开始'])('ignores an old reply after %s and a fast answer', async (action) => {
  speed('很慢 7 秒')
  pick('今天补')
  await wait(action === '重新选择' ? 5200 : 200)
  pick(action)
  speed('正常 0.6 秒')
  pick('明天补')
  await wait(610)
  expect(answer()).toContain('明天补')
  await wait(7500)
  expect(answer()).toContain('明天补')
  expect(screen.getByText('收到补货请求：' + (action === '重新选择' ? 2 : 1) + ' 次')).toBeTruthy()
})

it('cancels the old answer as soon as the user reopens the question', async () => {
  speed('很慢 7 秒')
  pick('今天补')
  await wait(5200)
  pick('重新选择')
  await wait(3000)
  expect(answer()).toBeUndefined()
  expect(screen.getByRole<HTMLButtonElement>('button', { name: '明天补' }).disabled).toBe(false)
})

it('cancels outstanding shop timers on unmount', () => {
  speed('很慢 7 秒')
  pick('今天补')
  pick('3 秒后下架照片')
  cleanup()
  expect(vi.getTimerCount()).toBe(0)
})
