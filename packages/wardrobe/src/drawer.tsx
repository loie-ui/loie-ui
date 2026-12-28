import { useEffect, useRef, useState } from 'react'
import {
  Button,
  Drawer,
  ElementSeal,
  Icon,
  Modal,
  Segmented,
  Select,
  Switch,
  ThemeProvider,
  useMediaQuery,
  useTheme,
} from '@loie-ui/react'
import { PackPreview } from './preview'
import { failure } from './messages'
import type { CharacterSummary } from '@loie-ui/characters/collection'
import { useWardrobe, type UnavailablePack } from './manager'
import type { CharacterWardrobeProps } from './types'

export function CharacterWardrobe(props: CharacterWardrobeProps) {
  const scope = JSON.stringify([props.namespace, props.preferenceKey, props.revokedFingerprints ?? []])
  return <WardrobeSession key={scope} {...props} />
}

function WardrobeSession(props: CharacterWardrobeProps) {
  const { catalog: Catalog, selectedEntry, samples } = props
  const { t, locale } = useTheme()
  const mgr = useWardrobe(props, locale)
  const [browsing, browse] = useState(Boolean(Catalog && selectedEntry))
  const review = useRef<HTMLElement>(null)
  const previewButton = useRef<HTMLElement | null>(null)
  const failures = useRef<HTMLDivElement>(null)
  const restoreResult = useRef(false)
  const { cancel } = mgr
  useEffect(() => {
    cancel()
    browse(Boolean(Catalog && selectedEntry))
  }, [selectedEntry, Catalog, cancel])
  const { items, applied, candidate, problem, storage, busy } = mgr
  const shelfError = typeof mgr.shelf === 'object' ? mgr.shelf.error : ''
  const messages = [...new Set([shelfError, problem].filter(Boolean))]
  useEffect(() => {
    if (!props.open) {
      previewButton.current = null
      restoreResult.current = false
      return
    }
    if (busy) return
    if (restoreResult.current) {
      // The source may have been hidden while the preview was open.
      const trigger = previewButton.current
      previewButton.current = null
      restoreResult.current = false
      if (trigger?.isConnected) {
        trigger.focus({ preventScroll: true })
        trigger.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
      }
      return
    }
    // All preview sources share the same scrollable drawer. The title or
    // error may be far above a clicked row, especially on narrow screens.
    const next =
      problem || mgr.needsRefresh
        ? failures.current?.querySelector<HTMLElement>(
            '.wardrobe-error[role="alert"],.wardrobe-error [role="alert"]',
          )
        : candidate
          ? review.current
          : null
    if (next) {
      next.focus({ preventScroll: true })
      const body = next.closest('.au-dialog-body')
      if (body) body.scrollTop += next.getBoundingClientRect().top - body.getBoundingClientRect().top - 12
    }
  }, [candidate, props.open, busy, problem, mgr.needsRefresh])
  function cancelPreview() {
    // Restore focus only once React has made the search results visible.
    restoreResult.current = true
    cancel()
  }
  const { selection } = applied
  const fallbackName = props.defaultCompanionName?.trim()
  const showReset = !!fallbackName && !!(selection.theme || selection.companion !== 'follow')
  const [pending, setPending] = useState<
    { item: CharacterSummary; action: 'rollback' | 'remove' } | { item: UnavailablePack; action: 'purge' }
  >()
  const name = (item: CharacterSummary) => t(...item.manifest.name)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  return (
    <ThemeProvider
      theme={props.drawerTheme ?? 'neutral'}
      size="medium"
      className="wardrobe-owner au-wardrobe"
    >
      <Drawer
        title={t('角色包', 'Character packs')}
        width={569}
        open={props.open}
        onOpenChange={(open) => {
          if (!open) {
            setPending(undefined)
            cancel()
          }
          props.onOpenChange(open)
        }}
        className="wardrobe-drawer"
      >
        <div className="wardrobe-body" ref={failures}>
          <p>
            {t(
              '先预览，确认后再应用。输入内容不会写入角色包。',
              'Preview before applying. Your page content never becomes part of a pack.',
            )}
          </p>
          {Catalog && (
            <Segmented
              aria-label={t('获取方式', 'Pack source')}
              value={browsing ? 'catalog' : 'local'}
              onChange={(value) => {
                previewButton.current = null
                mgr.cancel()
                browse(value === 'catalog')
              }}
              options={[
                { value: 'local', label: t('本地试用', 'Local') },
                { value: 'catalog', label: t('精选目录', 'Catalog') },
              ]}
            />
          )}
          {mgr.preparing && (
            <div className="wardrobe-loading">
              <span role="status">{t('正在读取角色包…', 'Reading pack…')}</span>
              <Button type="button" size="small" variant="outline" onClick={cancelPreview}>
                {t('取消读取', 'Cancel loading')}
              </Button>
            </div>
          )}
          {browsing && Catalog ? (
            <div hidden={!!candidate}>
              <Catalog
                key={selectedEntry ?? 'all'}
                selected={selectedEntry}
                disabled={busy}
                preview={(load, trigger) => {
                  previewButton.current = trigger
                  void mgr.preview('directory', (repo, signal) =>
                    load({ inspectFile: (file) => repo.inspectFile(file) }, signal),
                  )
                }}
              />
            </div>
          ) : (
            <>
              {!!samples?.length && (
                <div className="wardrobe-chooser">
                  {samples.map((item) => (
                    <Button
                      key={item.id}
                      variant="outline"
                      disabled={busy}
                      onClick={(e) => {
                        previewButton.current = e.currentTarget
                        void mgr.preview(
                          item.source === 'file' ? 'file' : 'sample',
                          async (repo, signal) => {
                            const data = await item.load(signal)
                            if (signal.aborted) return
                            return data instanceof Uint8Array
                              ? repo.inspect(data)
                              : repo.inspectFile(data)
                          },
                        )
                      }}
                    >
                      <ElementSeal theme={item.theme} size={33} />
                      <span>{t(item.name[0], item.name[1])}</span>
                    </Button>
                  ))}
                </div>
              )}
              <label className="wardrobe-file">
                <Icon name="upload" size={18} />
                {t('导入本地文件', 'Import local file')}
                <span>.aur · ≤ 16 MiB</span>
                <input
                  type="file"
                  disabled={busy}
                  accept=".aur"
                  aria-label={t('导入角色包', 'Import a character pack')}
                  onChange={(e) => {
                    const file = e.currentTarget.files?.[0]
                    e.currentTarget.value = ''
                    if (file) {
                      previewButton.current = e.currentTarget
                      void mgr.inspectFile(file)
                    }
                  }}
                />
              </label>
            </>
          )}
          {mgr.reading && <p role="status">{t('正在核对数据…', 'Checking the data…')}</p>}
          {mgr.preferenceFailed && (
            <div className="wardrobe-preference">
              <p role="alert">
                {storage === 'indexeddb'
                  ? t(
                      '角色包已保存在此浏览器，但刷新后可能不会自动打开。请允许此站点保存偏好，再重试。',
                      'Your packs were saved, but they may not open automatically after a reload. Allow site preferences and try again.',
                    )
                  : t(
                      '本页已切到临时使用。浏览器未能记住这个选择，刷新后可能重新打开收藏。',
                      'This page is in session mode. Your browser may reopen the saved collection after a reload.',
                    )}
              </p>
              <Button size="small" disabled={busy} onClick={mgr.retryPreference}>
                {t('重试保存偏好', 'Retry preference')}
              </Button>
            </div>
          )}
          {mgr.needsRefresh ? (
            <p className="wardrobe-error" role="alert" tabIndex={-1}>
              {t(
                '操作已提交，但没能读回最新列表。请重新读取，无需重复提交。',
                'The change was committed, but the list could not be refreshed. Reload the list without repeating the change.',
              )}
            </p>
          ) : (
            messages.map((code) => (
              <div className="wardrobe-error" key={code}>
                <p role="alert" tabIndex={-1}>
                  {failure(code, t)}
                </p>
                <details>
                  <summary>{t('诊断信息', 'Diagnostics')}</summary>
                  <code>{code}</code>
                </details>
              </div>
            ))
          )}
          {(mgr.needsRefresh ||
            shelfError ||
            ['STORAGE_UNAVAILABLE', 'STORAGE_INVALID'].includes(problem)) && (
            <div className="wardrobe-buttons">
              <Button size="small" disabled={mgr.reading} onClick={() => void mgr.retry()}>
                {t('重新读取', 'Refresh list')}
              </Button>
            </div>
          )}
          <PackPreview
            mgr={mgr}
            artwork={props.artwork}
            review={review}
            cancelPreview={cancelPreview}
            reduced={reduced}
          />
          {!mgr.offerStorage && (
            <div className="wardrobe-block">
              <h3>{t('保存位置', 'Storage')}</h3>
              <Switch
                disabled={!mgr.canChangeStorage}
                checked={storage === 'indexeddb'}
                onChange={mgr.chooseStorage}
              >
                {t('在此浏览器保留', 'Keep on this browser')}
              </Switch>
              <p>
                {shelfError
                  ? t(
                      '读回已安装列表后才能更换保存位置。',
                      'Read the installed list before switching storage.',
                    )
                  : storage === 'memory' && items.length
                    ? t(
                        '目前仅本次使用，刷新后会移除。开启后会保存本页全部角色包、备份和搭配。共用设备上的其他人也能看到。',
                        'These packs will be cleared on reload. Enable storage to keep all packs, backups and selections on this site. Others using this browser can see them.',
                      )
                    : items.length || mgr.unavailable.length
                      ? t(
                          '已保存在此站点，刷新后可恢复。移除所有已装包后可切回临时使用。',
                          'Saved for this site and restored on reload. Remove all installed packs before switching back to session mode.',
                        )
                      : storage === 'indexeddb'
                        ? t('之后安装的包会保存在此站点。', 'New packs will be saved for this site.')
                        : t(
                            '默认仅本次使用。开启后会打开此站点已保存的角色包，并保留之后安装的包。',
                            'Session only by default. Enable to open existing packs on this site and keep new ones.',
                          )}
              </p>
            </div>
          )}
          <div className="wardrobe-block">
            <h3>
              {t('已安装', 'Installed')} ·{' '}
              {shelfError
                ? t('暂时读不到', 'unreadable')
                : mgr.shelf === 'loading'
                  ? t('正在读取…', 'Loading…')
                  : items.length}
            </h3>
            {showReset && !candidate && !shelfError && (
              <div className="wardrobe-host-reset">
                <span>
                  {selection.companion === 'off'
                    ? t('桌宠已关闭', 'Companion off')
                    : applied.companion?.content.manifest.name
                      ? t(...applied.companion.content.manifest.name)
                      : fallbackName}
                </span>
                <Button
                  variant="outline"
                  size="small"
                  disabled={busy}
                  onClick={() => void mgr.restoreDefault()}
                >
                  {t('恢复默认搭配', 'Restore defaults')} · {fallbackName}
                </Button>
              </div>
            )}
            {(items.length > 0 || selection.companion === 'off' || fallbackName) && (
              <div className="wardrobe-selects">
                <Select
                  aria-label={t('当前配色', 'Active palette')}
                  disabled={busy}
                  value={selection.theme ?? 'builtin'}
                  options={[
                    { label: t('内置配色', 'Built-in colors'), value: 'builtin' },
                    ...items.map((item) => ({
                      label: name(item) + ' · ' + item.manifest.publisher,
                      value: item.key,
                    })),
                  ]}
                  onChange={(value) =>
                    void mgr.select(value === 'builtin' ? null : value, selection.companion)
                  }
                />
                <Select
                  aria-label={t('桌宠搭配', 'Companion selection')}
                  disabled={busy}
                  value={selection.companion}
                  options={[
                    { label: t('跟随配色', 'Follow palette'), value: 'follow' },
                    { label: t('关闭桌宠', 'Off'), value: 'off' },
                    ...items
                      .filter((x) => x.hasCompanion)
                      .map((item) => ({
                        label: name(item) + ' · ' + item.manifest.publisher,
                        value: item.key,
                      })),
                  ]}
                  onChange={(value) => void mgr.select(selection.theme, value)}
                />
              </div>
            )}
            {applied.companion && (
              <div className="wardrobe-controls">
                <Segmented
                  aria-label={t('当前桌宠比例', 'Active proportions')}
                  value={mgr.petSize}
                  onChange={(value) => mgr.setPetSize(value === 'classic' ? 'classic' : 'chibi')}
                  options={[
                    { label: t('Q 版', 'Chibi'), value: 'chibi', disabled: busy },
                    { label: t('标准', 'Classic'), value: 'classic', disabled: busy },
                  ]}
                />
                {applied.companion.content.motion && (
                  <Switch
                    disabled={reduced || busy}
                    checked={!reduced && mgr.permission === applied.companion.fingerprint}
                    onChange={(v) => mgr.allowMotion(v ? applied.companion?.fingerprint : undefined)}
                  >
                    {reduced
                      ? t('系统已减少动效', 'Reduced motion')
                      : t('本次播放动作', 'Play in this session')}
                  </Switch>
                )}
              </div>
            )}
            {items.map((item) => (
              <div key={item.key} className="wardrobe-record">
                <div>
                  <b>{name(item)}</b> <small>{item.manifest.version}</small>
                  <p>
                    {item.key} ·{' '}
                    {item.hasCompanion ? t('含桌宠', 'Companion') : t('仅配色', 'Palette only')}
                  </p>
                  {item.recovered && (
                    <p role="status">
                      {t('当前版本不可用，已恢复上一个可用版本。', 'Restored the previous working copy.')}
                    </p>
                  )}
                </div>
                <div className="wardrobe-buttons">
                  <Button
                    variant="text"
                    size="small"
                    disabled={busy}
                    onClick={(e) => {
                      previewButton.current = e.currentTarget
                      void mgr.preview('local', (repo) => repo.get(item.key))
                    }}
                  >
                    {t('查看', 'View')}
                  </Button>
                  {item.canRollback && (
                    <Button
                      variant="text"
                      size="small"
                      disabled={busy}
                      onClick={() => setPending({ item, action: 'rollback' })}
                    >
                      {t('回退', 'Restore')} {item.previousVersion}
                    </Button>
                  )}
                  <Button
                    variant="text"
                    tone="danger"
                    size="small"
                    disabled={busy}
                    onClick={() => setPending({ item, action: 'remove' })}
                  >
                    {t('卸载', 'Uninstall')}
                  </Button>
                </div>
              </div>
            ))}
            {mgr.unavailable.map((record) => (
              <div key={record.key} className="wardrobe-record">
                <div>
                  <b>{t('不可用', 'Unavailable')}</b>
                  <p>{record.key}</p>
                </div>
                <Button
                  variant="text"
                  tone="danger"
                  size="small"
                  disabled={busy}
                  onClick={() => setPending({ item: record, action: 'purge' })}
                >
                  {t('清除不可用包', 'Remove unusable pack')}
                </Button>
              </div>
            ))}
            {!items.length && !mgr.unavailable.length && mgr.shelf === 'ready' && (
              <p>
                {samples?.length
                  ? t('可先选上方小样，或导入你信任的文件。', 'Choose a sample or import a trusted file.')
                  : t(
                      '导入一份你信任的 .aur 文件，先试用再决定是否安装。',
                      'Import a trusted .aur file and try it before installing.',
                    )}
              </p>
            )}
          </div>
          {pending && (
            <Modal
              open
              title={
                pending.action !== 'rollback'
                  ? t('卸载角色包', 'Uninstall pack')
                  : t('恢复上一版', 'Restore previous version')
              }
              onOpenChange={(v) => {
                if (!v) setPending(undefined)
              }}
              onOk={async () => {
                if (pending.action === 'purge') await mgr.purge(pending.item)
                else await mgr.change(pending.item, pending.action)
                setPending(undefined)
              }}
            >
              <p>
                {pending.action === 'purge'
                  ? pending.item.key
                  : name(pending.item) + ' · ' + pending.item.manifest.version}
                {pending.action === 'rollback' && ' → ' + pending.item.previousVersion}
              </p>
              {pending.action !== 'rollback'
                ? t(
                    '本地版本和备份都会移除。工作台中的记录不会删除。',
                    'Removes this local pack and its backup. Your records stay intact.',
                  )
                : t(
                    '只恢复外观内容，工作台数据保持不变。',
                    'Only the appearance changes. Your data stays in place.',
                  )}
            </Modal>
          )}
        </div>
      </Drawer>
    </ThemeProvider>
  )
}
