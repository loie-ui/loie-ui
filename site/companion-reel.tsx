import { useEffect, useRef, useState } from 'react'
import { Icon, useTheme } from '@loie-ui/react'
import './companion-reel.css'

const chapters = [
  ['流萤', 'Firefly'],
  ['小白瓷', 'Xiaobaici'],
  ['神里绫华', 'Ayaka'],
  ['甘雨', 'Ganyu'],
  ['DeepSeek', 'DeepSeek'],
  ['雷电将军', 'Raiden'],
  ['GPT', 'GPT'],
  ['Gemini', 'Gemini'],
  ['Claude', 'Claude'],
  ['Grok', 'Grok'],
  ['GLM', 'GLM'],
] as const
const seconds = 8
const packs = 'https://github.com/loie-ui/loie-ui-packs'
const sources = 'https://github.com/loie-ui/loie-ui/blob/main/NOTICE.md#companions'
const hash = '#/welcome/companions'
type Edition = 'classic' | 'chibi'
const file = (edition: Edition, suffix: string) => './companion-reel/' + edition + suffix
const at = (time: number) => Math.min(chapters.length - 1, Math.floor(time / seconds))
const timecode = (i: number) =>
  [Math.floor((i * seconds) / 60), (i * seconds) % 60].map((n) => String(n).padStart(2, '0')).join(':')

function visitReel() {
  const heading = document.getElementById('reel-title')
  heading?.focus({ preventScroll: true })
  heading?.closest('section')?.scrollIntoView({ block: 'start' })
}

export function ReelLink() {
  const { t } = useTheme()
  return (
    <a
      className="reel-link"
      href={hash}
      onClick={() => {
        if (location.hash === hash) visitReel()
      }}
    >
      <span className="reel-faces" aria-hidden="true">
        {[0, 4, 2].map((i) => (
          <i
            key={i}
            style={{
              backgroundImage: 'url(' + file('classic', '-chapters-v1.webp') + ')',
              backgroundPosition: i * 10 + '% center',
            }}
          />
        ))}
      </span>
      <Icon name="play" size={16} />
      {t('看 11 位桌宠轮播', 'Watch 11 companions')}
      <span className="reel-length">01:28</span>
    </a>
  )
}

// This is a film, not an installer. No pack data, account or third-party requests.
export function CompanionReel({ covered, linked }: { covered: boolean; linked: boolean }) {
  const { t } = useTheme()
  const player = useRef<HTMLVideoElement>(null)
  const [edition, setEdition] = useState<Edition>('classic')
  const [chapter, setChapter] = useState(0)
  const [state, setState] = useState<'poster' | 'active' | 'failed'>('poster')
  const seek = useRef<number | null>(null)
  const [zh, en] = chapters[chapter]
  const current = t(zh, en)
  const classic = t('标准版', 'Classic')
  const chibi = t('Q 版', 'Chibi')
  const style = edition === 'classic' ? classic : chibi
  useEffect(() => {
    if (linked) visitReel()
  }, [linked])
  useEffect(() => {
    if (covered) player.current?.pause()
  }, [covered])
  useEffect(() => {
    const video = player.current!
    const hidden = () => {
      if (document.hidden) video.pause()
    }
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting && !document.fullscreenElement) video.pause()
          })
    observer?.observe(video)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', hidden)
      video.pause()
      if (video.hasAttribute('src')) {
        video.removeAttribute('src')
        video.load()
      }
    }
  }, [])

  function load(next: Edition, time: number, play: boolean) {
    const video = player.current!
    seek.current = time
    setChapter(at(time))
    if (state !== 'active' || next !== edition) {
      // Set the URL only inside the user gesture. Both formats contain the same timeline.
      const mp4 = video.canPlayType('video/mp4; codecs="avc1.64001f"')
      video.src = file(next, mp4 ? '-v1.mp4' : '-v1.webm')
      video.preload = 'auto'
      setState('active')
    } else if (video.readyState >= 1) {
      video.currentTime = time
      seek.current = null
    }
    if (play) {
      const box = video.getBoundingClientRect()
      if (box.top < 0 || box.bottom > innerHeight) video.scrollIntoView({ block: 'nearest' })
      void video.play().catch((error) => {
        // Pausing, switching sources or leaving the page can interrupt play().
        if (
          error.name !== 'AbortError' &&
          error.name !== 'NotAllowedError' &&
          player.current === video &&
          video.error
        )
          setState('failed')
      })
    }
  }

  function switchEdition(next: Edition) {
    if (next === edition) return
    const video = player.current!
    if (state === 'active') load(next, seek.current ?? video.currentTime, !video.paused)
    else setState('poster')
    setEdition(next)
  }
  return (
    <section className="companion-reel" aria-labelledby="reel-title">
      <div className="reel-layout">
        <div className="reel-heading">
          <div className="welcome-kicker">
            <Icon name="play" size={17} />
            {t('桌宠轮播', 'Companion reel')}
            <span aria-hidden="true">·</span>01:28
          </div>
          <h2 id="reel-title" tabIndex={-1}>
            {t('今天想见谁？', 'Who’s joining you?')}
          </h2>
          <p>
            {t(
              '每 8 秒换一位，点头像从喜欢的角色开始。',
              'A new face every 8 seconds. Pick a portrait to start there.',
            )}
          </p>
        </div>
        <div className="reel-stage" data-corner-clear="">
          <div className="reel-screen">
            <video
              ref={player}
              width={512}
              height={512}
              poster={file(edition, '-poster-v1.webp')}
              controls={state === 'active'}
              muted
              playsInline
              loop
              preload="none"
              aria-label={t('11 位桌宠动作演示，', 'Eleven companion demos, ') + style}
              aria-describedby="reel-description"
              onLoadedMetadata={(e) => {
                if (seek.current !== null) {
                  e.currentTarget.currentTime = seek.current
                  seek.current = null
                }
              }}
              onTimeUpdate={(e) => {
                if (seek.current === null && e.currentTarget.readyState >= 1) {
                  const i = at(e.currentTarget.currentTime)
                  if (i !== chapter) setChapter(i)
                }
              }}
              onError={(e) => {
                if (e.currentTarget.hasAttribute('src')) setState('failed')
              }}
            />
            {state !== 'active' && (
              <button
                className="reel-start"
                type="button"
                onClick={() => load(edition, chapter * seconds, true)}
              >
                <span>
                  <Icon name="play" size={20} />
                  {state === 'failed' ? t('重新播放', 'Retry') : t('播放视频', 'Play video')}
                </span>
              </button>
            )}
          </div>
          <div className="reel-caption">
            <strong>
              <small>{String(chapter + 1).padStart(2, '0')} / 11</small>
              {current}
            </strong>
            <div role="group" aria-label={t('视频版本', 'Video edition')}>
              {(['classic', 'chibi'] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={edition === id}
                  onClick={() => switchEdition(id)}
                >
                  {id === 'classic' ? classic : chibi}
                </button>
              ))}
            </div>
          </div>
          {state === 'failed' && (
            <p role="alert">
              {t(
                '视频未能加载，请检查网络后重试。',
                'Could not load this video. Check your connection and retry.',
              )}
            </p>
          )}
        </div>
        <div className="reel-index" role="group" aria-label={t('按角色播放', 'Play from a character')}>
          {chapters.map(([zh, en], i) => {
            const name = t(zh, en)
            return (
              <button
                type="button"
                key={en}
                aria-current={i === chapter ? 'true' : undefined}
                title={timecode(i) + ' · ' + name}
                aria-label={t('从' + name + '开始播放', 'Play from ' + name) + ' · ' + timecode(i)}
                onClick={() => load(edition, i * seconds, true)}
              >
                <span
                  aria-hidden="true"
                  className="reel-face"
                  style={{
                    backgroundImage: 'url(' + file(edition, '-chapters-v1.webp') + ')',
                    backgroundPosition: i * 10 + '% center',
                  }}
                />
                {name}
              </button>
            )
          })}
          <button type="button" className="reel-restart" onClick={() => load(edition, 0, true)}>
            <span className="reel-face">
              <Icon name="play" size={24} />
            </span>
            {t('从头播放', 'Play all')}
          </button>
        </div>
        <div className="reel-notes">
          <details>
            <summary>{t('录屏来源与使用范围', 'Credits and terms')}</summary>
            <p id="reel-description">
              {t(
                'Loie UI 旧版桌宠实机录屏，重新剪辑。画面包括挥手、比心、输密码时捂眼和操作反馈。仅供免费官网展示，角色与素材各有使用条款。',
                'Edited Loie UI demo footage showing waves, hand hearts, covered eyes on password entry and form feedback. Artwork terms are separate from the software license.',
              )}
            </p>
            <p>
              {t(
                '小白瓷为 Loie UI 原创。流萤出自《崩坏：星穹铁道》，神里绫华、甘雨和雷电将军出自《原神》，均为非官方同人。其他 AI 拟人参考 ZipZipPipe 的创作。',
                'Xiaobaici is a Loie UI original. Firefly (Honkai: Star Rail), Ayaka, Ganyu and Raiden (Genshin Impact) are unofficial fan depictions. The AI characters reference ZipZipPipe’s designs.',
              )}
            </p>
            <p>
              {t(
                'DeepSeek 鲸鱼娘原设上善无形，女仆二设 ZipZipPipe，Loie UI 改绘。仅限非商业使用，遵循 ',
                'DeepSeek whale by 上善无形, maid design by ZipZipPipe, redrawn by Loie UI. Noncommercial only under ',
              )}
              <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>
              {t('。', '.')}
            </p>
            <a href={sources}>
              {t('完整署名、来源及侵权删除联系', 'Full credits, sources and removal requests')}
            </a>
          </details>
          <a href={packs}>
            {t('查看可下载的角色包', 'Available character packs')}
            <Icon name="arrow" size={15} />
          </a>
        </div>
      </div>
    </section>
  )
}
