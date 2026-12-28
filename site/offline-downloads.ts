import { useEffect } from 'react'

// Browsers can treat neighboring file: URLs as different origins and ignore
// download, navigating away from an unsaved demo. The offline builder supplies
// only reviewed text assets. The web build keeps ordinary same-origin links.
declare const __LOIE_LOCAL_DOWNLOADS__: Record<string, string> | undefined

export function useOfflineDownloads(stage: HTMLElement | null) {
  useEffect(() => {
    if (!stage || location.protocol !== 'file:' || typeof __LOIE_LOCAL_DOWNLOADS__ === 'undefined') return
    const files = __LOIE_LOCAL_DOWNLOADS__
    const pending = new WeakSet<HTMLAnchorElement>()
    const urls = new Map<string, number>()
    let active = true
    function release(url: string) {
      window.clearTimeout(urls.get(url))
      urls.delete(url)
      URL.revokeObjectURL(url)
    }
    function clean() {
      for (const url of urls.keys()) release(url)
    }
    async function download(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey
      )
        return
      const link =
        event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[download]')
      if (!link) return
      const path = link.getAttribute('href')
      if (!path || !Object.hasOwn(files, path)) return
      event.preventDefault()
      if (pending.has(link)) return
      pending.add(link)
      try {
        const bytes = Uint8Array.from(atob(files[path]), (c) => c.charCodeAt(0))
        const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
        const content = await new Response(stream).blob()
        if (!active || !link.isConnected) return
        const url = URL.createObjectURL(content)
        const save = document.createElement('a')
        save.href = url
        save.download = path.split('/').at(-1)!
        save.hidden = true
        document.body.append(save)
        try {
          save.click()
        } finally {
          save.remove()
          urls.set(
            url,
            window.setTimeout(() => release(url), 1500),
          )
        }
      } catch {
        if (!active || !link.isConnected) return
        const note = document.createElement('span')
        note.setAttribute('role', 'alert')
        note.textContent =
          (document.documentElement.lang.startsWith('zh')
            ? '无法下载，请在离线目录中打开 '
            : 'Open this file in the offline folder: ') + path
        if (!link.nextElementSibling?.hasAttribute('data-offline-note')) {
          note.dataset.offlineNote = ''
          link.after(note)
        }
      } finally {
        pending.delete(link)
      }
    }
    stage.addEventListener('click', download)
    window.addEventListener('pagehide', clean)
    return () => {
      active = false
      stage.removeEventListener('click', download)
      window.removeEventListener('pagehide', clean)
      clean()
    }
  }, [stage])
}
