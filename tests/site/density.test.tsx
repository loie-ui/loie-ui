import { fireEvent, render, screen, cleanup } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { Button, Input, Table, ThemeProvider, Tabs, Card } from '@loie-ui/react'
afterEach(cleanup)
it('honors provider, nested density and explicit control sizes in the same view', () => {
  const view = render(
    <ThemeProvider size="large">
      <Button>add</Button>
      <Button size="small">quick</Button>
      <ThemeProvider size="small">
        <Input size="medium" aria-label="title" />
        <Button>more</Button>
      </ThemeProvider>
      <Table virtual dataSource={[{ id: 'r1' }]} columns={[{ dataIndex: 'id', title: 'ID' }]} />
    </ThemeProvider>,
  )
  expect(screen.getByText('add').classList.contains('au-large')).toBe(true)
  expect(screen.getByText('quick').classList.contains('au-small')).toBe(true)
  expect(screen.getByText('more').classList.contains('au-small')).toBe(true)
  expect(screen.getByRole('textbox').dataset.size).toBe('medium')
  expect(view.container.querySelector('.au-table')?.getAttribute('data-size')).toBe('large')
  expect(view.container.querySelector('.au-table')?.getAttribute('style')).toContain('52px')
})
it('preserves native action type and blocks disabled, busy and stale actions', () => {
  const click = vi.fn()
  render(
    <ThemeProvider>
      <Button variant="soft" tone="danger" onClick={click}>
        remove
      </Button>
      <Button disabled tone="info" onClick={click}>
        info
      </Button>
      <Button loading onClick={click}>
        busy
      </Button>
    </ThemeProvider>,
  )
  for (const name of ['remove', 'info', 'busy']) fireEvent.click(screen.getByText(name))
  expect(click).toHaveBeenCalledTimes(1)
  expect(screen.getByText('remove').getAttribute('type')).toBe('button')
  expect(screen.getByText('remove').dataset.tone).toBe('danger')
})
it('keeps draft fields when navigating vertical tabs with keys and removes ornaments locally', () => {
  const view = render(
    <ThemeProvider theme="amber">
      <Card ornament={false} title="Account">
        <Tabs
          position="left"
          variant="card"
          items={[
            { value: 'a', label: 'Edit', children: <Input /> },
            { value: 'b', label: 'Review', children: 'Preview' },
          ]}
        />
      </Card>
    </ThemeProvider>,
  )
  expect(view.container.querySelector('.au-corners,.au-charm')).toBeNull()
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'draft' } })
  fireEvent.keyDown(screen.getByText('Edit'), { key: 'ArrowDown' })
  expect(document.activeElement).toBe(screen.getByText('Review'))
  fireEvent.keyDown(screen.getByText('Review'), { key: 'ArrowUp' })
  expect(screen.getByDisplayValue('draft')).toBeTruthy()
})
