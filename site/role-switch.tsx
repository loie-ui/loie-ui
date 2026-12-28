import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type MouseEvent,
  type RefObject,
} from 'react'
import { Icon, useMediaQuery, useTheme } from '@loie-ui/react'
import { ReelLink } from './companion-reel'
import timings from './switch-times.json'
import './role-switch.css'

const route = '#/welcome/switch'
const posterStrip = './companion-reel/classic-chapters-v1.webp'
const clock = (n: number) => '0:' + String(Math.floor(n)).padStart(2, '0')
type Format = 'desktop' | 'mobile'
export interface SwitchHandle {
  play: () => void
}
function useRecording() {
  const { locale } = useTheme()
  const small = useMediaQuery('(max-width: 640px) and (orientation: portrait)')
  const format: Format = small ? 'mobile' : 'desktop'
  const language = locale === 'zh-CN' ? 'zh' : 'en'
  return { format, language } as const
}
function Face({ whale = false }: { whale?: boolean }) {
  return (
    <i
      aria-hidden="true"
      className="switch-face"
      style={{
        backgroundImage: 'url(' + posterStrip + ')',
        backgroundPosition: (whale ? 40 : 10) + '% center',
      }}
    />
  )
}

export function SwitchLink({ player }: { player: RefObject<SwitchHandle | null> }) {
  const { t } = useTheme()
  const { format, language } = useRecording()
  const duration = timings[`${format}-${language}`].duration
  function launch(e: MouseEvent<HTMLAnchorElement>) {
    if (e.button !== 0 || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return
    player.current?.play()
  }
  return (
    <a className="switch-teaser" href={route} onClick={launch}>
      <span className="switch-pair">
        <Face />
        <Icon name="arrow" size={13} />
        <Face whale />
      </span>
      <Icon name="play" size={16} />
      {t('看角色切换实录', 'Watch a pack switch')}
      <span className="reel-length">{clock(Math.round(duration))}</span>
    </a>
  )
}

export const RoleSwitch = forwardRef<SwitchHandle, { linked: boolean; covered: boolean }>(
  function RoleSwitch({ linked, covered }, ref) {
    const { t } = useTheme()
    const { format, language } = useRecording()
    const [loaded, setLoaded] = useState<Format>()
    // Keep the same recording through resizes and full screen. The portrait and
    // landscape takes have independent timings, so a resize must not seek or reload.
    const selected = loaded ?? format
    const id = `${selected}-${language}` as const
    const { chapters, duration } = timings[id]
    const path = './role-switch/' + id + '-v1'
    const media = useRef<HTMLVideoElement>(null)
    const section = useRef<HTMLElement>(null)
    const shell = useRef<HTMLDivElement>(null)
    const heading = useRef<HTMLHeadingElement>(null)
    const seek = useRef<number | null>(null)
    const [time, setTime] = useState(0)
    const [playing, setPlaying] = useState(false)
    const [failed, setFailed] = useState(false)
    const [full, setFull] = useState(false)
    const [busy, setBusy] = useState(false)
    const finished = time >= duration - 0.05
    const name = failed
      ? t('重新加载', 'Retry')
      : playing
        ? t('暂停', 'Pause')
        : finished
          ? t('重播', 'Replay')
          : t('播放换装实录', 'Play demo')
    const captions = [
      t('小白瓷 · 写待办', 'Start a draft'),
      t('预览角色包', 'Preview pack'),
      t('换成 DeepSeek', 'Apply DeepSeek'),
      t('切回小白瓷', 'Restore Xiaobaici'),
    ]
    const current = chapters.reduce((i, n, j) => (n <= time ? j : i), 0)
    function reveal() {
      const block = section.current
      const target = block && block.offsetHeight <= window.innerHeight ? block : shell.current
      target?.scrollIntoView({ block: 'center', behavior: 'instant' })
      heading.current?.focus({ preventScroll: true })
    }
    useEffect(() => {
      if (linked) reveal()
    }, [linked])
    useEffect(() => {
      if (covered) media.current?.pause()
    }, [covered])
    useEffect(() => {
      const video = media.current!
      const pause = () => video.pause()
      const visibility = () => {
        if (document.hidden) pause()
      }
      const toggle = () => setFull(document.fullscreenElement === shell.current)
      const observer =
        typeof IntersectionObserver === 'undefined'
          ? null
          : new IntersectionObserver(([entry]) => {
              if (!entry.isIntersecting && !document.fullscreenElement) pause()
            })
      observer?.observe(video)
      window.addEventListener('pagehide', pause)
      document.addEventListener('visibilitychange', visibility)
      document.addEventListener('fullscreenchange', toggle)
      return () => {
        window.removeEventListener('pagehide', pause)
        document.removeEventListener('visibilitychange', visibility)
        document.removeEventListener('fullscreenchange', toggle)
        observer?.disconnect()
        pause()
        if (video.hasAttribute('src')) {
          video.removeAttribute('src')
          video.load()
        }
      }
    }, [])
    function start(at?: number, run = true) {
      const video = media.current
      if (!video || covered) return
      if (at !== undefined) {
        seek.current = at
        setTime(at)
      }
      if (!video.hasAttribute('src') || failed) {
        setFailed(false)
        setLoaded(selected)
        setBusy(true)
        video.preload = 'auto'
        video.src = path + (video.canPlayType('video/mp4; codecs="avc1.640028"') ? '.mp4' : '.webm')
      }
      if (seek.current !== null && video.readyState >= 1) {
        video.currentTime = seek.current
        seek.current = null
      }
      if (run)
        void video.play().catch((error) => {
          if (media.current !== video || error.name === 'AbortError') return
          setPlaying(false)
          setBusy(false)
          if (video.error) setFailed(true)
        })
    }
    useImperativeHandle(ref, () => ({
      play() {
        reveal()
        start(0)
      },
    }))
    const togglePlay = () => {
      if (playing) media.current?.pause()
      else start(finished ? 0 : undefined)
    }
    const fullscreen = () => {
      const container = shell.current
      const video = media.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null
      if (!container || !video) return
      if (document.fullscreenElement) {
        void document.exitFullscreen()
        return
      }
      if (container.requestFullscreen)
        void container.requestFullscreen().catch(() => video.webkitEnterFullscreen?.())
      else video.webkitEnterFullscreen?.()
    }
    return (
      <section
        ref={section}
        className="switch-film"
        aria-labelledby="switch-title"
        data-format={selected}
      >
        <div className="switch-layout">
          <div className="switch-heading">
            <div className="welcome-kicker">
              <Icon name="video" size={19} />
              {t('角色切换实录', 'Character pack demo')}
            </div>
            <h2 id="switch-title" ref={heading} tabIndex={-1}>
              {t('换个角色，', 'New look. ')}
              <br />
              {t('草稿还在。', 'Same draft.')}
            </h2>
            <p>
              {t(
                '小白瓷换成 DeepSeek，暖红变成海蓝。草稿和两项勾选都保留。',
                'Watch the corner companion and colors change. The draft and two checked tasks stay put.',
              )}
            </p>
          </div>
          <div className="switch-player" ref={shell} data-corner-clear="">
            <div className="switch-screen">
              <video
                ref={media}
                playsInline
                muted
                preload="none"
                poster={path + '.webp'}
                aria-label={t(
                  '小白瓷切换到 DeepSeek，再恢复原来的待办页面',
                  'Switch from Xiaobaici to DeepSeek and restore the original look',
                )}
                aria-describedby="switch-credits"
                onLoadedMetadata={(e) => {
                  if (seek.current !== null) {
                    e.currentTarget.currentTime = seek.current
                    seek.current = null
                  }
                }}
                onTimeUpdate={(e) => {
                  if (seek.current === null && e.currentTarget.readyState >= 1)
                    setTime(e.currentTarget.currentTime)
                }}
                onWaiting={() => setBusy(true)}
                onCanPlay={() => setBusy(false)}
                onPlay={() => setPlaying(true)}
                onPlaying={() => setBusy(false)}
                onPause={() => {
                  setPlaying(false)
                  setBusy(false)
                }}
                onEnded={() => {
                  setPlaying(false)
                  setTime(duration)
                }}
                onError={(e) => {
                  if (e.currentTarget.hasAttribute('src')) {
                    setPlaying(false)
                    setBusy(false)
                    setFailed(true)
                  }
                }}
              />
              <button className="switch-hit" type="button" aria-label={name} onClick={togglePlay}>
                {(!loaded || failed || finished || busy) && (
                  <span>
                    <Icon name={busy ? 'video' : finished ? 'refresh' : 'play'} size={20} />
                    {busy ? t('加载中', 'Loading') : name}
                  </span>
                )}
              </button>
            </div>
            <div className="switch-bar">
              <button type="button" aria-label={name} title={name} onClick={togglePlay}>
                <Icon name={playing ? 'pause' : finished ? 'refresh' : 'play'} size={19} />
              </button>
              <time>{clock(finished ? Math.round(duration) : time)}</time>
              <input
                aria-label={t('播放进度', 'Video position')}
                type="range"
                min={0}
                max={duration}
                step="0.05"
                value={Math.min(time, duration)}
                aria-valuetext={clock(time) + ' / ' + clock(Math.round(duration))}
                onChange={(e) => start(e.currentTarget.valueAsNumber, playing)}
              />
              <time>{clock(Math.round(duration))}</time>
              <button
                type="button"
                onClick={fullscreen}
                aria-label={full ? t('退出全屏', 'Exit full screen') : t('全屏观看', 'Full screen')}
              >
                <Icon name={full ? 'close' : 'expand'} size={19} />
              </button>
            </div>
            {failed && (
              <p role="alert">
                {t(
                  '视频加载失败，点重新加载再试一次。',
                  'Unable to load the recording. Select Retry to try again.',
                )}
              </p>
            )}
          </div>
          <div
            className="switch-chapters"
            role="group"
            aria-label={t('跳转到切换步骤', 'Jump to a step')}
          >
            {chapters.map((from, i) => (
              <button
                key={i}
                type="button"
                aria-current={current === i ? 'step' : undefined}
                onClick={() => {
                  start(from)
                  const r = shell.current?.getBoundingClientRect()
                  if (r && (r.top < 0 || r.bottom > window.innerHeight))
                    shell.current?.scrollIntoView({ block: 'nearest' })
                }}
              >
                {i === 1 ? (
                  <span className="switch-step-icon">
                    <Icon name="palette" size={20} />
                  </span>
                ) : (
                  <Face whale={i === 2} />
                )}
                <span>{captions[i]}</span>
                <time>{clock(from)}</time>
              </button>
            ))}
          </div>
          <div className="switch-notes">
            <p id="switch-credits">
              {t(
                '实录使用已导入的 DeepSeek 半身包和本地高清图集。',
                'Recorded with the DeepSeek half portrait installed and local HD sheets.',
              )}{' '}
              <a href="https://github.com/loie-ui/loie-ui/blob/main/NOTICE.md#companions">
                {t('来源与条款', 'Credits and terms')}
              </a>
            </p>
            <ReelLink />
          </div>
        </div>
      </section>
    )
  },
)
