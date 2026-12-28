import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useTheme, useMediaQuery, type ThemeName, themePacks } from '@loie-ui/react'

// Each plane is composited independently. No animated layout or per-frame React state.
const accents: Partial<Record<ThemeName, [string, string, string]>> = {
  neutral: ['crystal', '#f2f8ff', '#7a9fcf'],
  clover: ['leaf', '#f7ffb3', '#79ac36'],
  lyre: ['feather', '#fffbd7', '#54dbbf'],
  amber: ['ginkgo', '#ffed97', '#d98628'],
  cloudbell: ['crystal', '#fdfdff', '#9dd4ff'],
  sakura: ['petal', '#fff6fa', '#f687ad'],
  verdant: ['leaf', '#f0ff90', '#77ad35'],
  thunder: ['petal', '#ecd7ff', '#a374ea'],
  tide: ['bubble', '#dbfaff', '#72d9ff'],
}
function Motif({ theme }: { theme: ThemeName }) {
  const pack = useTheme().pack ?? themePacks[theme]
  const [kind, front, back] = pack ? [pack.effect, pack.gem[0], pack.gem[1]] : accents[theme]!
  if (kind === 'firefly')
    return (
      <svg viewBox="0 0 32 32">
        <circle cx="16" cy="16" r="14" fill={back} opacity=".24" />
        <path d="M16 1Q18 14 31 16Q18 18 16 31Q14 18 1 16Q14 14 16 1Z" fill={front} />
        <circle cx="16" cy="16" r="4" fill="#fff" />
      </svg>
    )
  if (kind === 'bubble')
    return (
      <svg viewBox="0 0 32 32">
        <circle cx="16" cy="16" r="14" fill={back} fillOpacity=".15" stroke={front} />
        <path d="M6 14Q11 2 19 5" fill="none" stroke="white" strokeWidth="2.5" />
        <path d="M14 28Q26 27 28 16" fill="none" stroke="#ebc1fc" strokeWidth="2" />
      </svg>
    )
  if (kind === 'crystal')
    return (
      <svg viewBox="0 0 32 32">
        {Array.from({ length: 6 }, (_, k) => (
          <path
            key={k}
            d="M16 2V16M11 5L16 10L21 5"
            stroke={front}
            fill="none"
            strokeWidth="2"
            transform={'rotate(' + k * 60 + ' 16 16)'}
          />
        ))}
      </svg>
    )
  const outline =
    kind === 'ginkgo'
      ? 'M3 29Q10 18 4 11Q13 2 19 3L18 12L22 5L30 10Q31 20 15 22Z'
      : kind === 'petal'
        ? 'M5 28Q-2 12 21 2L20 9L27 6Q30 29 5 28Z'
        : kind === 'feather'
          ? 'M3 30Q7 6 31 2L27 11L20 14L25 14Q19 22 9 24Z'
          : 'M3 29C2 6 20 9 29 2C28 15 23 29 3 29Z'
  return (
    <svg viewBox="0 0 32 32">
      <path d={outline} fill={back} stroke={front} strokeWidth=".65" />
      <path d="M4 28Q13 10 26 6Q18 18 4 28" fill={front} opacity=".87" />
    </svg>
  )
}
const specks = Array.from({ length: 19 }, (_, i) => ({
  x: 25 + ((i * 37.2) % 72),
  y: 6 + ((i * 47.5) % 88),
  r: 2 + ((i * 5.3) % 6),
  delay: -(i * 1.41),
  length: 4.7 + (i % 6),
}))
export function Panorama({ src }: { src: string }) {
  const { theme, t } = useTheme()
  const reduce = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [paused, setPaused] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const running = !paused && !reduce
  useEffect(() => {
    const scene = stage.current!,
      host = scene.parentElement!
    const planes = Array.from(scene.querySelectorAll<HTMLElement>('[data-depth]'))
    if (!running) return
    const fine = window.matchMedia('(hover:hover) and (pointer:fine)')
    let tx = 0,
      ty = 0,
      px = 0,
      py = 0,
      scroll = 0,
      travel = 0,
      frame = 0,
      last = 0,
      inView = true
    function tick(now: number) {
      frame = 0
      const easing = 1 - Math.exp(-Math.min(48, now - (last || now - 16)) / 93)
      last = now
      px += (tx - px) * easing
      py += (ty - py) * easing
      travel += (scroll - travel) * easing
      for (const layer of planes) {
        const d = Number(layer.dataset.depth)
        layer.style.transform =
          'translate3d(' +
          (px * d).toFixed(2) +
          'px,' +
          (py * d * 0.54 + travel * (d < 0 ? 16 : -d * 0.52)).toFixed(2) +
          'px,0)'
      }
      if (Math.abs(tx - px) + Math.abs(ty - py) + Math.abs(scroll - travel) > 0.002) wake()
    }
    function wake() {
      if (!frame && inView && !document.hidden) frame = requestAnimationFrame(tick)
    }
    function pointer(e: PointerEvent) {
      if (!fine.matches || e.pointerType === 'touch') return
      const r = host.getBoundingClientRect()
      tx = (2 * (e.clientX - r.left)) / r.width - 1
      ty = (2 * (e.clientY - r.top)) / r.height - 1
      wake()
    }
    function leave() {
      tx = ty = 0
      wake()
    }
    function move() {
      if (!inView) return
      const r = host.getBoundingClientRect()
      scroll = Math.min(1, Math.max(0, -r.top / r.height))
      wake()
    }
    function visibility() {
      scene.dataset.still = String(!inView || document.hidden)
      if (!inView || document.hidden) {
        cancelAnimationFrame(frame)
        frame = 0
      } else move()
    }
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting
            visibility()
          })
    observer?.observe(host)
    host.addEventListener('pointermove', pointer, { passive: true })
    host.addEventListener('pointerleave', leave)
    window.addEventListener('scroll', move, { passive: true })
    window.addEventListener('resize', move)
    document.addEventListener('visibilitychange', visibility)
    move()
    return () => {
      cancelAnimationFrame(frame)
      observer?.disconnect()
      host.removeEventListener('pointermove', pointer)
      host.removeEventListener('pointerleave', leave)
      window.removeEventListener('scroll', move)
      window.removeEventListener('resize', move)
      document.removeEventListener('visibilitychange', visibility)
      for (const plane of planes) plane.style.removeProperty('transform')
    }
  }, [running])
  return (
    <>
      <div className="scene" ref={stage} data-motion={running} aria-hidden>
        <div className="land" data-depth="-10">
          {/* Keep the current image painted while the browser decodes a new
              scene. Remounting on every theme change exposed a blank layer. */}
          <img className="panorama" fetchPriority="high" alt="" src={src} />
        </div>
        <div className="haze" data-depth="12" />
        <div className="motes" data-depth="21">
          {specks.map((p, i) => (
            <i
              key={i}
              style={{
                top: p.y + '%',
                left: p.x + '%',
                width: p.r,
                height: p.r,
                animationDelay: p.delay + 's',
                animationDuration: p.length + 's',
              }}
            />
          ))}
        </div>
        <div className="near" data-depth="37">
          {specks.slice(0, 7).map((p, i) => (
            <span
              key={i}
              style={
                {
                  top: p.y + '%',
                  left: p.x + '%',
                  width: 10 + 3 * (i % 4),
                  animationDelay: p.delay + 's',
                  animationDuration: 9 + i * 0.86 + 's',
                  '--spin': i % 2 ? '-1' : '1',
                } as CSSProperties
              }
            >
              <Motif theme={theme} />
            </span>
          ))}
        </div>
      </div>
      {!reduce && (
        <button
          className="scene-toggle"
          type="button"
          onClick={() => setPaused(!paused)}
          aria-label={paused ? t('恢复动效', 'Resume effects') : t('暂停动效', 'Pause effects')}
          title={paused ? t('恢复动效', 'Resume effects') : t('暂停动效', 'Pause effects')}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
            <path d={paused ? 'M4 2L14 8L4 14Z' : 'M4 3H7V13H4ZM9 3H12V13H9Z'} />
          </svg>
        </button>
      )}
    </>
  )
}
