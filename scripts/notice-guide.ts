/** Keep both examples executable. The generator type-checks the fenced TSX. */
export function noticeGuide(zh: boolean) {
  const t = (chinese: string, english: string) => (zh ? chinese : english)
  const example = `import { Button, useNotification } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function SaveButton({ save }: { save: () => Promise<void> }) {
  const { holder, open, update } = useNotification({ maxCount: 3 })
  async function handleSave() {
    const key = open({ message: '${t('正在保存…', 'Saving…')}', duration: 0 })
    try {
      await save()
      update(key, { type: 'success', message: '${t('已保存', 'Saved')}', duration: 3000 })
    } catch {
      update(key, { type: 'error', message: '${t('保存失败，请重试', 'Could not save. Please retry.')}' })
    }
  }
  return (
    <>
      {holder}
      <Button onClick={handleSave}>${t('保存', 'Save')}</Button>
    </>
  )
}`
  return [
    '# useNotification',
    t(
      '保存或导出时，先显示进度，再用返回的键更新同一条通知。每个异步任务保留自己的键，避免迟到的结果改掉其他任务的提示。',
      'Open a progress notice, then update it with the result. Keep a key for each pending operation so a late response cannot change the message for another task.',
    ),
    t(
      '在组件内调用 Hook，把 `{holder}` 渲染一次，放在需要的 ThemeProvider 下。通知沿用挂载处的主题、语言、尺寸和所属文档。服务端渲染不会新建浏览器节点。',
      'Call the hook inside a component. Render `{holder}` once under the appropriate ThemeProvider. It inherits the theme, language, size and document there. Server rendering creates no browser nodes.',
    ),
    ['```tsx', example, '```'].join('\n'),
    t('## 方法', '## Methods'),
    [
      t('| 调用 | 行为 |', '| Call | Behavior |'),
      '| --- | --- |',
      t(
        '| `open(options)` | 返回字符串键。传入已有 key 会原位替换整条通知。 |',
        '| `open(options)` | Returns a string key. Passing an existing key replaces the entire notice in place. |',
      ),
      t(
        '| `update(key, patch)` | 只修改指定属性。已关闭或不存在的键会被忽略。 |',
        '| `update(key, patch)` | Changes only the supplied fields. Missing and dismissed keys are ignored. |',
      ),
      t(
        '| `close(key)` | 关闭这个实例中对应的通知。 |',
        '| `close(key)` | Dismisses one notice owned by this hook. |',
      ),
      t(
        '| `closeAll()` | 清除此实例已显示和等待中的通知。 |',
        '| `closeAll()` | Clears visible and waiting notices for this hook. |',
      ),
    ].join('\n'),
    t('## 选项和时机', '## Options and timing'),
    t(
      '`open` 接受 `NotificationOptions`。必填 `message`，可选 `key`、`kind`、`description`、`type`、`duration`、`closable`、`onClose` 和 `className`。状态 type 支持 info、success、warning 和 error。',
      '`open` takes `NotificationOptions`. Supply `message` and optionally `key`, `kind`, `description`, `type`, `duration`, `closable`, `onClose` and `className`. Supported status types are info, success, warning and error.',
    ),
    t(
      '`kind` 默认 notification，在一角显示 5500 毫秒。toast 居中显示 3000 毫秒。`duration: 0` 保持显示。等候显示的时间不计入时长。文字、状态或时长改变时重新计时。同样文字的重复渲染不延长时间。悬停和聚焦会暂停，离开后重新计时。',
      '`kind` defaults to notification, displayed in a corner for 5500 ms. A toast appears in the center for 3000 ms. Pass `duration: 0` to keep it open. Time waiting for space does not count. Text, status or duration changes restart the timer. Rendering identical text does not. Hover and focus pause the timer, which restarts on exit.',
    ),
    t(
      '`maxCount` 默认 5，含等待项。有限数取整后限制在 1 至 100，其他值回退到默认数量。超过上限先移除最早的一条。可见通知与同一文档的其他提示共享空间，弹窗打开时进入最上层。',
      '`maxCount` defaults to 5, including waiting notices. Finite values are truncated and clamped to 1–100. Other values use the default. The oldest item leaves first when full. Notices share space in the current document and appear inside its topmost dialog.',
    ),
    t(
      '显示时保留当前焦点。聚焦可关闭的通知后按 Esc 关闭并尝试返回原控件。`closable: false` 隐藏关闭按钮，仍能调用 close。关闭、超时和因数量上限被移除时调用最后设置的 onClose 一次。原位替换和组件卸载不调用。卸载后到达的结果会被忽略。',
      'Opening preserves focus. When a dismissible notice has focus, Escape dismisses it and returns focus when possible. With `closable: false`, close it programmatically. Dismissal, expiry and eviction each fire the latest onClose once. Replacement and unmount do not. Late calls after unmount are ignored.',
    ),
    '[Notification](./Notification.md) · [Toast](./Toast.md) · [ThemeProvider](./ThemeProvider.md)',
  ].join('\n\n')
}
