import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { DeskCompanion, ThemeProvider, useTheme } from '@loie-ui/react'
import { useWardrobeSkin } from '@loie-ui/wardrobe'
import type { SiteLook as WardrobeLook } from './cast/roles'
import { hostArt } from './wardrobe/host-art'
import { verifiedFrame } from './wardrobe/companion'
import { actionClearance, nearestFreeTop, type ActionRegion } from './corner-space'
import actions from './corner-tracks.json'
import './site-companion.css'

const preference = 'loie-ui.website.companion.collapsed.v1'

function initialFold() {
  try {
    return localStorage.getItem(preference) === 'true'
  } catch {
    return false
  }
}

function rememberFold(folded: boolean) {
  try {
    if (folded) localStorage.setItem(preference, 'true')
    else localStorage.removeItem(preference)
  } catch {
    // The component keeps its own in-memory preference in private browsing.
  }
}

const controls =
  'a[href],button,input,textarea,select,[contenteditable=true],[role=button],[role=tab],[role=combobox],[role=switch],[role=checkbox]'
const textAreas = 'p,h1,h2,h3,h4,[role=toolbar]'
const compactSize = 78
// Treat composite controls as one area. A virtual table contributes a single
// rectangle, not a listener or layout read per row or cell.
const groups =
  'pre,table:not(.au-table *),.au-table,.cp-queue,.au-x-sender,.au-approval,.au-choices,[data-corner-clear]'
const protectedAreas =
  groups +
  ',:is(' +
  controls +
  ',label,summary,' +
  textAreas +
  '):not(table *,.au-table *,.cp-queue *,.au-approval *,.au-x-sender *,.au-choices *)'

function controlRegions(stage: HTMLElement, box: DOMRect, bottom: number, limit: number) {
  const regions: (ActionRegion & { soft: boolean })[] = []
  const ceiling = bottom - box.width - 46 - limit
  const near = (r: DOMRect) =>
    r.width &&
    r.height &&
    r.right > box.left &&
    r.left < box.right &&
    r.top < bottom + 6 &&
    r.bottom > ceiling
  // Read the geometry once per settled interaction. Sampling screen pixels
  // forced several expensive hit tests over every large table behind the dock.
  for (const node of stage.querySelectorAll(protectedAreas)) {
    const rect = node.getBoundingClientRect()
    if (!near(rect)) continue
    const clip = node.closest('.au-transcript-log')?.getBoundingClientRect()
    const soft = node.matches(textAreas) && !node.matches(controls)
    const include = (r: DOMRect) => {
      const top = Math.max(r.top, clip?.top ?? 0)
      const end = Math.min(r.bottom, clip?.bottom ?? innerHeight)
      if (end > top) regions.push({ top, end, right: r.right, soft })
    }
    if ((soft && node.matches('p,h1,h2,h3,h4')) || node.matches('pre')) {
      // Match the actual lines of code rather than the full width of the
      // code block. A short example can leave a large, empty right margin.
      if (node.matches('pre') && (node.textContent?.length ?? 0) > 8192) {
        include(rect)
        continue
      }
      const range = document.createRange()
      range.selectNodeContents(node)
      for (const part of range.getClientRects())
        if (near(part) && part.left < rect.right && part.top < rect.bottom && part.bottom > rect.top)
          include(part)
    } else include(rect)
  }
  return regions.sort((a, b) => b.end - a.end)
}

function useCornerSpace(stage: HTMLElement | null, route: string) {
  const host = useRef<HTMLDivElement>(null)
  const [covered, setCovered] = useState(false)
  const [yielding, setYielding] = useState(false)
  useEffect(() => {
    const container = host.current
    if (!container || !stage) return
    const dock = container
    const page = stage
    const win = window
    const viewport = win.visualViewport
    let frame = 0
    let inDemo = false
    // A new route or orientation can put a different control under an old
    // position. Preserve the chosen side whenever it is still usable.
    let checkPlacement = true
    let offset = 0
    let timer: number | undefined
    const current = dock.querySelector<HTMLElement>('.site-buddy')
    if (!current) return
    const panel = current
    // The engine owns position. Mirror just the settled side for the toolbar
    // without subscribing to every pointer move or CSS transform.
    function side() {
      dock.toggleAttribute(
        'data-docked-left',
        panel.style.getPropertyValue('--au-pet-x').trim() === '0px',
      )
    }
    function position() {
      frame = 0
      const focused = document.activeElement
      const keyboard = !!(
        viewport &&
        win.innerHeight - viewport.height > 100 &&
        focused?.matches('input,textarea,[contenteditable=true]')
      )
      setCovered(inDemo || keyboard)
      if (
        inDemo ||
        keyboard ||
        document.hidden ||
        panel.dataset.dragging ||
        panel.dataset.peek ||
        panel.style.transform
      )
        return
      const moved = !!(
        panel.style.getPropertyValue('--au-pet-x') || panel.style.getPropertyValue('--au-pet-y')
      )
      const box = panel.getBoundingClientRect()
      if (!box.width || !box.height) return
      const area =
        panel.querySelector<HTMLElement>('.au-companion-figure')?.getBoundingClientRect() ?? box
      const badge = panel.dataset.collapsed === 'true'
      const limit = Math.max(0, Math.min(154, win.innerHeight * 0.24, win.innerHeight - box.width - 70))
      const atEnd = window.scrollY + win.innerHeight >= document.documentElement.scrollHeight - 1
      const drop = (checkPlacement || atEnd) && moved && !badge
      // A previously compact buddy expands as it settles. Fit its final
      // height now so it cannot disappear on the next ResizeObserver tick.
      const height = drop ? box.width + 40 : box.height
      const bottom = moved ? box.top + height : box.bottom + offset
      checkPlacement = false
      const all = controlRegions(
        page,
        box,
        drop ? win.innerHeight : bottom,
        drop ? win.innerHeight : limit,
      )
      const regions = all.filter((area) => !area.soft)
      let blocked = false
      let compact = false
      let rise = 0
      if (moved || badge) {
        const needed = actionClearance(regions, box.left, height, bottom)
        if (drop && needed > 0) {
          const header =
            page.parentElement?.querySelector('.top, .welcome-top')?.getBoundingClientRect().bottom ?? 0
          const free = nearestFreeTop(
            regions,
            box.top,
            height,
            Math.max(8, header + 6),
            win.innerHeight - 14,
          )
          if (free === undefined) {
            // Neither hiding the drag handle nor shifting the page would give
            // the user a route back. Retry the compact default corner.
            panel.style.removeProperty('--au-pet-x')
            panel.style.removeProperty('--au-pet-y')
            side()
          } else panel.style.setProperty('--au-pet-y', free + 'px')
          dock.removeAttribute('data-compact')
          schedule()
          return
        }
        blocked = moved ? needed > 0 : needed > limit
        if (!blocked) rise = needed
      } else {
        // Prefer blank space, then allow a compact portrait over static text.
        // Interactive regions and the currently focused field always win.
        const fit = (width: number, left: number, allowText: boolean) => {
          const rise = actionClearance(all, left, width + 40, bottom)
          if (rise <= limit) return rise
          if (!allowText) return null
          const safe = actionClearance(regions, left, width + 40, bottom)
          return safe <= limit ? safe : null
        }
        const small = Math.min(box.width, compactSize)
        const full = fit(box.width, box.left, small === box.width)
        compact = full === null && box.width > small
        const safe = compact ? fit(small, box.right - small - 4, true) : full
        blocked = safe === null
        rise = safe ?? 0
      }
      const focusRect =
        focused && !dock.contains(focused) && focused.matches(controls)
          ? focused.getBoundingClientRect()
          : null
      const overlaps =
        !!focusRect &&
        focusRect.bottom > bottom - area.height - rise &&
        focusRect.top < bottom - rise &&
        focusRect.left < area.right &&
        focusRect.right > area.left
      if (offset !== rise) {
        offset = rise
        dock.style.setProperty('--site-rise', rise + 'px')
      }
      dock.toggleAttribute('data-compact', compact)
      setYielding(overlaps || blocked)
    }
    function schedule() {
      if (!frame && !document.hidden) frame = requestAnimationFrame(position)
    }
    function afterScroll() {
      // Coalesce scroll events without measuring the page on every frame.
      if (timer !== undefined) win.clearTimeout(timer)
      timer = win.setTimeout(schedule, 110)
    }
    // CSS translations change hit rectangles without resizing anything.
    // Measure the settled intro once instead of polling its animation.
    const intro = page.querySelector('.welcome-intro')
    function settled(event: Event) {
      if (event.target === intro) schedule()
    }
    intro?.addEventListener('animationend', settled)
    intro?.addEventListener('animationcancel', settled)
    // On short screens both demos can intersect. Keep the corner clear until both leave.
    const demos = stage.querySelectorAll('.welcome-actor, .welcome-film, .reel-stage, .switch-player')
    const visibleDemos = new Set<Element>()
    // A sliver of the next section may appear below the portrait. Let the
    // normal control collision check place the companion above that poster.
    // Once the visitor starts playback, always keep the whole frame clear.
    const movie = stage.querySelector<HTMLVideoElement>('.switch-player video')
    let movieVisible = false
    const refresh = () => {
      inDemo = visibleDemos.size > 0 || !!(movieVisible && movie && !movie.paused)
      setCovered(inDemo)
      schedule()
    }
    movie?.addEventListener('play', refresh)
    movie?.addEventListener('pause', refresh)
    const observer =
      demos.length && typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                const isMovie = entry.target.classList.contains('switch-player')
                if (isMovie) movieVisible = entry.isIntersecting
                if (entry.isIntersecting && (!isMovie || entry.intersectionRatio >= 0.22))
                  visibleDemos.add(entry.target)
                else visibleDemos.delete(entry.target)
              }
              refresh()
            },
            { threshold: [0, 0.22] },
          )
        : null
    demos.forEach((demo) => observer?.observe(demo))
    const size = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule)
    size?.observe(panel)
    if (intro) size?.observe(intro)
    // .site-stage uses display: contents. Observe the application shell and
    // the direct page replacement, so a lazy route can never leave us resting
    // on controls which did not exist during the first paint.
    if (stage.parentElement) size?.observe(stage.parentElement)
    const pageChanges = new MutationObserver(() => {
      // A lazy route can replace its loading placeholder after the first
      // measurement. Recheck a previous manual position against the real form.
      checkPlacement = true
      schedule()
    })
    pageChanges.observe(stage, { childList: true })
    function placed() {
      if (panel.dataset.settling) {
        // A user can normally catch the companion mid-flight. When it is
        // crossing a real action, let the first tap through to the page.
        const box = panel.getBoundingClientRect()
        const hits = controlRegions(page, box, box.bottom + 10, 20).filter((area) => !area.soft)
        dock.toggleAttribute(
          'data-crossing',
          actionClearance(hits, box.left, Math.max(box.height, box.width + 40) + 20, box.bottom + 10) > 0,
        )
      } else dock.removeAttribute('data-crossing')
      checkPlacement = !panel.dataset.dragging && !panel.dataset.settling && !panel.dataset.peek
      side()
      if (checkPlacement) {
        // Resolve a drop in the same paint that clears the drag transform.
        // A deferred frame left the link underneath blocked after settling.
        cancelAnimationFrame(frame)
        position()
      } else schedule()
    }
    function movedByKey(event: KeyboardEvent) {
      if (event.key.startsWith('Arrow') && event.defaultPrevented) placed()
    }
    function released() {
      // Catching a settling pet and releasing without dragging clears the
      // transient transform, but does not cause a new data-dragging change.
      if (
        !panel.dataset.settling &&
        (panel.style.getPropertyValue('--au-pet-x') || panel.style.getPropertyValue('--au-pet-y'))
      ) {
        checkPlacement = true
        schedule()
      }
    }
    function resized() {
      checkPlacement = true
      schedule()
    }
    const placement = new MutationObserver(placed)
    placement.observe(panel, {
      attributes: true,
      attributeFilter: ['data-dragging', 'data-peek', 'data-settling'],
    })
    dock.addEventListener('keydown', movedByKey)
    dock.addEventListener('lostpointercapture', released)
    side()
    win.addEventListener('resize', resized)
    stage.addEventListener('click', schedule)
    document.addEventListener('scroll', afterScroll, { capture: true, passive: true })
    document.addEventListener('focusin', schedule)
    document.addEventListener('focusout', schedule)
    document.addEventListener('visibilitychange', schedule)
    viewport?.addEventListener('resize', schedule)
    schedule()
    return () => {
      cancelAnimationFrame(frame)
      observer?.disconnect()
      movie?.removeEventListener('play', refresh)
      movie?.removeEventListener('pause', refresh)
      size?.disconnect()
      pageChanges.disconnect()
      intro?.removeEventListener('animationend', settled)
      intro?.removeEventListener('animationcancel', settled)
      placement.disconnect()
      dock.removeEventListener('keydown', movedByKey)
      dock.removeEventListener('lostpointercapture', released)
      stage.removeEventListener('click', schedule)
      win.removeEventListener('resize', resized)
      document.removeEventListener('scroll', afterScroll, true)
      win.clearTimeout(timer)
      document.removeEventListener('focusin', schedule)
      document.removeEventListener('focusout', schedule)
      document.removeEventListener('visibilitychange', schedule)
      viewport?.removeEventListener('resize', schedule)
      dock.style.removeProperty('--site-rise')
      dock.removeAttribute('data-crossing')
      dock.removeAttribute('data-compact')
    }
  }, [route, stage])
  return { host, covered, yielding }
}

interface SiteCompanionProps {
  stage: HTMLElement | null
  route: string
  modalOpen: boolean
  rotate: boolean
  look: WardrobeLook
}

// An unavailable idle sheet must not make its own fallback disappear. On
// the landing page reuse the exact responsive image the browser selected,
// including any recovery by Portrait. Never use a path supplied by a pack.
function useSitePoster(stage: HTMLElement | null, route: string, dark: boolean, enabled: boolean) {
  const [ready, setReady] = useState<{ dark: boolean; path: string }>()
  useEffect(() => {
    if (!stage || !enabled) return
    const portrait = stage.querySelector<HTMLImageElement>('.welcome-portrait')
    if (!portrait) return
    function painted() {
      if (!portrait?.complete || !portrait.naturalWidth) return
      const file = (portrait.currentSrc || portrait.src).split('/').at(-1)
      if (file && /^loie(?:-night)?(?:-small)?\.webp$/.test(file))
        setReady({ dark, path: './loie-home/' + file })
    }
    portrait.addEventListener('load', painted)
    painted()
    return () => portrait.removeEventListener('load', painted)
  }, [dark, enabled, stage, route])
  if (ready?.dark === dark) return ready.path
  return route.startsWith('welcome/')
    ? './branding/loie-mini.svg'
    : './loie-home/loie' + (dark ? '-night' : '') + '-small.webp'
}

export function SiteCompanion({ stage, route, modalOpen, look, rotate }: SiteCompanionProps) {
  const { t, resolvedMode, locale } = useTheme()
  const skin = look.companion ?? look.demo
  const frame = skin ? verifiedFrame(look.companionFingerprint) : 'half'
  const identity = skin ? (look.companionFingerprint ?? skin.id) : 'site'
  // Localized films remount on language changes. Observe the replacement,
  // otherwise a stale player could keep the corner empty after navigation.
  const { host, covered, yielding } = useCornerSpace(stage, route + '|' + identity + '|' + locale)
  const [folded, setFolded] = useState(initialFold)
  const fold = (value: boolean) => {
    setFolded(value)
    rememberFold(value)
  }
  const hidden = covered || modalOpen
  // Keep the box measurable during collision avoidance, but release image
  // decoders, timers and the interaction scope just as for a closed drawer.
  const active = !hidden && !yielding && !folded
  const installed = useWardrobeSkin(look, hostArt, active)
  const presentation = look.demo ?? installed
  const poster = useSitePoster(stage, route, resolvedMode === 'dark', !skin && active)
  const url = (path: string) => 'url("' + new URL(path, document.location.href).href + '")'
  const name = skin?.name ?? t('小白瓷', 'Xiaobaici')
  return (
    <div
      className="site-corner"
      ref={host}
      hidden={hidden}
      data-avoid-focus={yielding || undefined}
      data-mark={(!skin && poster.endsWith('.svg')) || undefined}
      data-portrait={presentation && presentation !== skin ? 'half' : frame}
      data-source={look.demo ? 'demo' : skin ? 'pack' : 'default'}
      data-identity={look.companionFingerprint}
      style={
        {
          '--corner-still': skin || !active ? undefined : url(poster),
          '--corner-logo': url('./branding/loie-mini.svg'),
        } as CSSProperties
      }
    >
      <ThemeProvider
        className="site-corner-theme"
        messages={{
          Spark: name,
          'Minimize companion': t('收起桌宠', 'Minimize companion'),
          'Show companion': t('展开桌宠', 'Show companion'),
          'Minimize Spark': t('收起小白瓷', 'Minimize Xiaobaici'),
          'Show Spark': t('展开小白瓷', 'Show Xiaobaici'),
        }}
      >
        <DeskCompanion
          key={identity}
          className="site-buddy"
          mode="floating"
          variant={skin ? look.variant : 'classic'}
          skin={presentation}
          actionSet={skin ? undefined : actions}
          scope={active ? stage : null}
          motion={active && (!skin || look.motion === true)}
          idleRotation={!!skin && look.motion === true && active && rotate}
          defaultCollapsed={folded}
          onCollapsedChange={fold}
        />
      </ThemeProvider>
    </div>
  )
}
