import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import {
  Drawer,
  Icon,
  themes,
  themeLabels,
  themeNames,
  useMediaQuery,
  useTheme,
  type ThemeName,
} from '@loie-ui/react'
import { CastPortrait, CastStrip } from './cast/Picker'
import { primary, useCast, sealRole, labelOf } from './cast/roles'
import { CompanionReel } from './companion-reel'
import { RoleSwitch, SwitchLink, type SwitchHandle } from './role-switch'
import type { WardrobeLook } from '@loie-ui/wardrobe'
import { Showcase, QuickTour } from './showcase'

export function WelcomeNavigation({ children }: { children: ReactNode }) {
  const compact = useMediaQuery('(max-width: 1050px)')
  if (!compact) return children
  return <MobileMenu>{children}</MobileMenu>
}

function MobileMenu({ children }: { children: ReactNode }) {
  const { t } = useTheme()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className="welcome-menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={t('打开导航', 'Open navigation')}
        onClick={() => setOpen(true)}
      >
        <Icon name="menu" size={23} />
      </button>
      <Drawer
        title={t('导航', 'Navigation')}
        open={open}
        onOpenChange={setOpen}
        className="welcome-drawer"
      >
        {children}
      </Drawer>
    </>
  )
}

type ChangeTheme = (name: ThemeName) => void

function Colors({ setTheme }: { setTheme: ChangeTheme }) {
  const { t, theme, themeId, pack, locale } = useTheme()
  const { selected } = useCast()
  const label = t(...(pack?.labels ?? themeLabels[theme]))
  return (
    <div className="welcome-colors">
      <div className="welcome-themes" role="group" aria-label={t('主题切换', 'Change theme')}>
        {themeNames.map((name) => (
          <button
            key={name}
            type="button"
            aria-label={t(...themeLabels[name])}
            aria-pressed={themeId === name}
            title={
              sealRole(name)
                ? labelOf(sealRole(name)!, locale === 'en-US') + ' · ' + t(...themeLabels[name])
                : t(...themeLabels[name])
            }
            onClick={() => setTheme(name)}
          >
            <span
              style={{
                backgroundColor: themes[name].light.primary,
                color: themes[name].light['on-primary'],
              }}
            >
              {themeId === name && <Icon name="check" size={12} />}
            </span>
          </button>
        ))}
      </div>
      <span className="welcome-current" aria-live="polite">
        {selected && selected !== primary && !pack ? labelOf(selected, locale === 'en-US') + ' · ' : ''}
        {label}
      </span>
    </div>
  )
}

// Only the illustration responds to movement. A single frame samples the
// latest pointer/scroll position. Idle, offscreen and reduced-motion pages sleep.
function useDepth(stage: RefObject<HTMLElement | null>) {
  const reduce = useMediaQuery('(prefers-reduced-motion: reduce)')
  useEffect(() => {
    const target = stage.current
    if (!target || reduce) return
    const backdrop = target.querySelector<HTMLElement>('.welcome-backdrop')!
    const fine = window.matchMedia('(hover:hover) and (pointer:fine)')
    let pending = 0
    let visible = true
    let point: { x: number; y: number } | undefined
    function draw() {
      pending = 0
      const box = target!.getBoundingClientRect()
      const x = point ? (point.x - box.left) / box.width - 0.5 : 0
      const y = point ? (point.y - box.top) / box.height - 0.5 : 0
      const progress = Math.max(0, Math.min(1, -box.top / box.height))
      backdrop.style.setProperty('--drift-x', (x * 28).toFixed(2) + 'px')
      backdrop.style.setProperty('--drift-y', (y * 20 + progress * 65).toFixed(2) + 'px')
    }
    function request() {
      if (!pending && !document.hidden && visible) pending = requestAnimationFrame(draw)
    }
    function reset() {
      point = undefined
      request()
    }
    function move(event: PointerEvent) {
      if (event.pointerType === 'touch' || !fine.matches) return
      point = { x: event.clientX, y: event.clientY }
      request()
    }
    function stop() {
      cancelAnimationFrame(pending)
      pending = 0
    }
    function refresh() {
      if (!visible || document.hidden) stop()
      else reset()
    }
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting
            refresh()
          })
    observer?.observe(target)
    target.addEventListener('pointermove', move, { passive: true })
    target.addEventListener('pointerleave', reset)
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', reset)
    document.addEventListener('visibilitychange', refresh)
    request()
    return () => {
      observer?.disconnect()
      target.removeEventListener('pointermove', move)
      target.removeEventListener('pointerleave', reset)
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', reset)
      document.removeEventListener('visibilitychange', refresh)
      stop()
      backdrop.style.removeProperty('--drift-x')
      backdrop.style.removeProperty('--drift-y')
    }
  }, [stage, reduce])
}

function Portrait() {
  const { selected } = useCast()
  const { t, resolvedMode } = useTheme()
  // A missing size should fall back to the other size in the same mode.
  // A damaged offline copy can still show the mark without a request loop.
  const [unavailable, mark] = useState<string[]>([])
  function candidates(file: string) {
    return [file + '-small.webp', file + '.webp'].filter((name) => !unavailable.includes(name))
  }
  const day = candidates('loie'),
    night = candidates('loie-night')
  const [preferred, alternate] = resolvedMode === 'dark' ? [night, day] : [day, night]
  const files = preferred.length ? preferred : alternate
  const source = files.length ? './loie-home/' + files.at(-1) : './branding/loie.svg'
  return (
    <div className="welcome-backdrop">
      <svg
        className="welcome-ribbon"
        viewBox="0 0 900 900"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id="loie-ribbon"
            gradientUnits="userSpaceOnUse"
            x1="132"
            y1="880"
            x2="823"
            y2="74"
          >
            <stop stopColor="currentColor" stopOpacity=".04" />
            <stop offset=".4" stopColor="currentColor" stopOpacity=".44" />
            <stop offset=".87" stopColor="currentColor" stopOpacity=".10" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M-120 776C302 846 351 79 796 33C1037 6 1073 413 615 658C413 766 59 795 -120 776Z"
          fill="url(#loie-ribbon)"
        />
        <path
          d="M-68 754C278 795 374 66 785 22C1058 -7 1057 429 609 671C401 783 47 812 -87 811"
          stroke="currentColor"
          strokeOpacity=".36"
          strokeWidth="1.25"
        />
      </svg>
      {selected && selected !== primary ? (
        <CastPortrait key={selected.id} role={selected} />
      ) : (
        <img
          className="welcome-portrait"
          src={source}
          onError={
            files.length
              ? (event) => {
                  const failed = (event.currentTarget.currentSrc || event.currentTarget.src)
                    .split('/')
                    .pop()
                  if (failed && files.includes(failed))
                    mark((prev) => (prev.includes(failed) ? prev : [...prev, failed]))
                }
              : undefined
          }
          fetchPriority="high"
          alt={
            files.length
              ? t('戴着耳机的小白瓷', 'Xiaobaici wearing headphones')
              : t('Loie UI 标志', 'Loie UI logo')
          }
          data-fallback={!files.length || undefined}
          srcSet={
            files.length === 2 ? './loie-home/' + files[0] + ' 736w, ' + source + ' 1122w' : undefined
          }
          sizes="(max-width: 600px) 100vw, 960px"
          width={1122}
          height={1402}
        />
      )}
      <svg
        className="welcome-wind"
        viewBox="0 0 900 900"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id="loie-wind"
            x1="40"
            y1="768"
            x2="875"
            y2="683"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="currentColor" stopOpacity="0" />
            <stop offset=".34" stopColor="currentColor" stopOpacity=".85" />
            <stop offset=".65" stopColor="currentColor" stopOpacity=".33" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".72" />
          </linearGradient>
        </defs>
        <path d="M8 667C233 893 636 887 1017 482C719 820 244 1010 8 667Z" fill="url(#loie-wind)" />
        <path
          d="M68 738C310 975 711 835 1029 459"
          stroke="currentColor"
          strokeWidth="2"
          strokeOpacity=".64"
        />
        <path d="M85 694C326 878 721 807 968 542" stroke="#fff" strokeWidth="1.4" strokeOpacity=".86" />
        <g fill="currentColor">
          <path
            transform="translate(38 -84)"
            d="M134 306Q138 329 161 334Q138 339 134 362Q130 339 107 334Q130 329 134 306Z"
          />
        </g>
        <g fill="var(--welcome-gold)">
          <path d="M706 76Q710 100 734 104Q710 108 706 132Q702 108 678 104Q702 100 706 76Z" />
        </g>
      </svg>
    </div>
  )
}

export function Welcome({
  linked,
  switching,
  setTheme,
  openPacks,
  look,
  covered,
}: {
  linked: boolean
  switching: boolean
  setTheme: ChangeTheme
  openPacks: () => void
  look: WardrobeLook
  covered: boolean
}) {
  const { t, locale } = useTheme()
  const hero = useRef<HTMLElement>(null)
  const movie = useRef<SwitchHandle>(null)
  const shortPhone = useMediaQuery('(max-width:780px) and (max-height:700px)')
  const demo = useRef<HTMLElement>(null)
  const reduce = useMediaQuery('(prefers-reduced-motion: reduce)')
  useDepth(hero)
  const tryReactions = () => {
    const panel = demo.current
    panel?.querySelector<HTMLElement>('input[type=password]')?.focus({ preventScroll: true })
    // Do not scrub past a whole movie before showing the password reaction.
    const far = (panel?.getBoundingClientRect().top ?? 0) > window.innerHeight
    panel?.scrollIntoView({ block: 'start', behavior: reduce || far ? 'instant' : 'smooth' })
  }
  return (
    <main className="welcome">
      <section className="welcome-hero" ref={hero} aria-labelledby="welcome-title">
        <div className="welcome-intro">
          <div className="welcome-kicker">
            <Icon name="spark" size={18} />
            {t('AI 原生 React 组件库', 'AI-first React components')}
          </div>
          <h1 id="welcome-title">
            {locale === 'zh-CN' ? (
              <>
                <span>不做千篇一律，</span>
                <span>
                  做你<em>自己喜欢</em>的组件库。
                </span>
              </>
            ) : (
              <>
                <span>Skip the default.</span>
                <span>
                  Build a UI <em>you love.</em>
                </span>
              </>
            )}
          </h1>
          <p>
            {t(
              '一个角色包，换配色、换桌宠，还能和组件联动。',
              'Pick a character pack. Change the colors and watch your companion react to the form.',
            )}
          </p>
          <div className="welcome-actions">
            <a className="welcome-primary" href="#/components">
              {t('开始使用', 'Get started')}
              <Icon name="arrow" size={20} />
            </a>
            <button type="button" className="welcome-watch" onClick={tryReactions}>
              <Icon name="spark" size={18} />
              {t('试试桌宠联动', 'Try reactions')}
            </button>
          </div>
          <CastStrip />
          {!shortPhone && <Colors setTheme={setTheme} />}
          <SwitchLink player={movie} />
        </div>
        <Portrait />
        {shortPhone && <Colors setTheme={setTheme} />}
      </section>
      <RoleSwitch key={locale} ref={movie} linked={switching} covered={covered} />
      <Showcase section={demo} openPacks={openPacks} look={look} covered={covered} />
      <CompanionReel covered={covered} linked={linked} />
      <QuickTour openPacks={openPacks} />
      <footer className="welcome-footer">
        <a href="#/components">{t('组件文档', 'Components')}</a>
        <a href="#/ai">{t('交给 AI 接入', 'Set up with AI')}</a>
        <a href="#/templates">{t('试用模板', 'Try a template')}</a>
        <span>Loie UI</span>
      </footer>
    </main>
  )
}
