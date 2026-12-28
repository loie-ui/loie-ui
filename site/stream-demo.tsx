import { useEffect, useState } from 'react'
import { Button, Space, useI18n } from '@loie-ui/react'
import { AIMessage } from '@loie-ui/markdown'
import '../packages/markdown/src/style.css'

const answers = [
  [
    '### 行前清单 🌿',
    '',
    '预计途中有 **两段山路**，建议在出发前检查装备。',
    '',
    '| 装备 | 数量 | 状态 |',
    '| --- | ---: | --- |',
    '| 登山杖 | 2 | 已备齐 |',
    '| 保温瓶 | 1 | 需补充 |',
    '',
    '> 入夜后山顶温度很低，请带上外套。',
    '',
    '```ts',
    'const todo = items.filter(item => item.stock < item.required)',
    '```',
  ].join('\n'),
  [
    '### Packing notes 🌿',
    '',
    'The route includes **two mountain passes**. Check your pack before leaving.',
    '',
    '| Item | Qty | Status |',
    '| --- | ---: | --- |',
    '| Trekking pole | 2 | Ready |',
    '| Flask | 1 | Missing |',
    '',
    '> Pack a jacket for chilly nights on the ridge.',
    '',
    '```ts',
    'const todo = items.filter(item => item.stock < item.required)',
    '```',
  ].join('\n'),
] as const

type Phase = 'live' | 'paused' | 'drain' | 'done' | 'stopped'
export function StreamDemo() {
  const { t } = useI18n()
  const source = t(...answers)
  const [run, setRun] = useState(0)
  const [phase, setPhase] = useState<Phase>('done')
  const [cursor, setCursor] = useState(source.length)
  const [instant, setInstant] = useState(false)
  const live = phase === 'live' || phase === 'paused'
  const running = live || phase === 'drain'
  useEffect(() => {
    if (phase !== 'live') return
    const id = window.setInterval(() => setCursor((n) => Math.min(source.length, n + 12)), 140)
    return () => window.clearInterval(id)
  }, [phase, source, run])
  useEffect(() => {
    if (phase === 'live' && cursor >= source.length) setPhase('drain')
  }, [phase, cursor, source])
  useEffect(() => {
    setCursor(source.length)
    setPhase('done')
    setInstant(false)
  }, [source])
  function play() {
    setInstant(false)
    setCursor(0)
    setRun((n) => n + 1)
    setPhase('live')
  }
  function stop() {
    setPhase('stopped')
    setInstant(true)
  }
  function finish() {
    setCursor(source.length)
    setInstant(true)
    setPhase('done')
  }
  return (
    <section aria-label={t('Markdown 流式演示', 'Markdown streaming demo')} style={{ minWidth: 0 }}>
      <div
        style={{
          display: 'flex',
          gap: 14,
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          marginBlock: '16px 20px',
        }}
      >
        <Space gap={10}>
          <Button variant="primary" onClick={play}>
            {run === 0 ? t('播放流式回复', 'Play stream') : t('重新播放', 'Replay')}
          </Button>
          <Button disabled={!live} onClick={() => setPhase(phase === 'paused' ? 'live' : 'paused')}>
            {phase === 'paused' ? t('继续', 'Resume') : t('暂停', 'Pause')}
          </Button>
          <Button disabled={!running} onClick={stop}>
            {t('停止', 'Stop')}
          </Button>
          <Button disabled={!running} onClick={finish}>
            {t('显示全文', 'Show all')}
          </Button>
        </Space>
        <small role="status" style={{ color: 'var(--au-muted)' }}>
          {phase === 'paused'
            ? t('已暂停', 'Paused')
            : phase === 'stopped'
              ? t('已停止', 'Stopped')
              : running
                ? t('正在接收…', 'Receiving…')
                : t('本地示例 · 无模型请求', 'Local example · No model calls')}
        </small>
      </div>
      <AIMessage
        name={t('行程助手', 'Trail guide')}
        messageId={run}
        content={source.slice(0, cursor).replace(/[\uD800-\uDBFF]$/, '')}
        streaming={live}
        incomplete={phase === 'stopped' && cursor < source.length}
        paused={phase === 'paused'}
        instant={instant}
        speed={66}
        onComplete={() => setPhase((status) => (status === 'drain' ? 'done' : status))}
      />
    </section>
  )
}
