import { useId, useMemo, useState, type Ref } from 'react'
import {
  Button,
  DeskCompanion,
  defaultCompanionVariant,
  ElementSeal,
  Icon,
  Input,
  RadioGroup,
  Segmented,
  Switch,
  ThemeProvider,
  useTheme,
  type CompanionVariant,
} from '@loie-ui/react'
import { toCharacterSkin, toCharacterTheme } from '@loie-ui/characters/theme'
import type { CharacterPreview } from '@loie-ui/characters/collection'
import type { WardrobeManager } from './manager'
import type { WardrobeArtwork } from './types'
import { useWardrobeSkin } from './artwork'

function download(preview: CharacterPreview) {
  const data = preview.content.manifest
  const url = URL.createObjectURL(
    new Blob([new Uint8Array(preview.bytes)], { type: 'application/octet-stream' }),
  )
  try {
    const link = document.createElement('a')
    link.href = url
    link.download = data.publisher + '-' + data.id + '-' + data.version + '.aur'
    link.click()
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}

export function PackPreview({
  mgr,
  artwork,
  review,
  cancelPreview,
  reduced,
}: {
  mgr: WardrobeManager
  artwork?: WardrobeArtwork
  review: Ref<HTMLElement>
  cancelPreview: () => void
  reduced: boolean
}) {
  const { t, locale } = useTheme()
  const { candidate, origin, current, busy } = mgr
  const [dark, setDark] = useState(false)
  const [choice, setChoice] = useState<{ fingerprint: string; variant: CompanionVariant }>()
  const [draft, setDraft] = useState('')
  const { playing, setPlaying } = mgr
  const data = candidate?.content.manifest
  const pet = useMemo(() => candidate && toCharacterSkin(candidate.content, locale), [candidate, locale])
  const preference =
    choice && choice.fingerprint === candidate?.fingerprint ? choice.variant : mgr.preferredVariant
  const variant = preference ?? defaultCompanionVariant(pet)
  const sampleTheme = useMemo(() => candidate && toCharacterTheme(candidate.content), [candidate])
  const candidateName = data && t(...data.name)
  const installed = candidate && current?.fingerprint === candidate.fingerprint
  const allowCandidate = Boolean(candidate && candidate.fingerprint === playing)
  const presented = useWardrobeSkin(
    { companion: pet, companionFingerprint: candidate?.fingerprint, variant, motion: allowCandidate },
    artwork,
  )
  const userSource = origin !== 'sample'
  const scopeHint = useId()
  if (!candidate || !data) return null
  return (
    <section ref={review} tabIndex={-1} className="wardrobe-try" aria-label={t('试用预览', 'Preview')}>
      <header>
        <strong>{candidateName}</strong>
        <small>{data.version}</small>
        <Button
          size="small"
          variant="text"
          onClick={() => setDark(!dark)}
          icon={<Icon name={dark ? 'sun' : 'moon'} size={15} />}
        >
          {dark ? t('浅色', 'Light') : t('深色', 'Dark')}
        </Button>
      </header>
      <ThemeProvider mode={dark ? 'dark' : 'light'} pack={sampleTheme} className="wardrobe-sample">
        <div className="wardrobe-demo">
          <div>
            <ElementSeal size={40} />
            <h3>{t('草稿预览', 'Draft preview')}</h3>
            <Input
              aria-label={t('试用输入', 'Sample input')}
              value={draft}
              maxLength={48}
              placeholder={t('切换小样试试', 'Try another pack')}
              onChange={(e) => setDraft(e.target.value)}
            />
            <div className="wardrobe-buttons">
              <Button
                size="small"
                variant="primary"
                onClick={() => setDraft(t('今天的海风', 'Ocean breeze'))}
              >
                {t('填入示例', 'Try text')}
              </Button>
              <Button size="small" disabled={!draft} onClick={() => setDraft('')}>
                {t('清空', 'Clear')}
              </Button>
            </div>
          </div>
          {pet && (
            <div>
              <DeskCompanion
                skin={presented}
                mode="inline"
                variant={variant}
                motion={allowCandidate}
                collapsible={false}
              />
              <Segmented
                aria-label={t('立绘比例', 'Portrait proportions')}
                value={variant}
                onChange={(x) =>
                  setChoice({
                    fingerprint: candidate.fingerprint,
                    variant: x === 'chibi' ? 'chibi' : 'classic',
                  })
                }
                options={[
                  { label: t('Q 版', 'Chibi'), value: 'chibi', disabled: busy },
                  { label: t('标准', 'Classic'), value: 'classic', disabled: busy },
                ]}
              />
            </div>
          )}
        </div>
      </ThemeProvider>
      {pet && !candidate.content.motion && (
        <p className="wardrobe-meta">
          {t(
            '这份角色包提供静态立绘，不含动作。',
            'This pack includes still portraits without animations.',
          )}
        </p>
      )}
      {candidate.content.motion && (
        <Switch
          disabled={reduced || busy}
          checked={allowCandidate && !reduced}
          onChange={(v) => setPlaying(v ? candidate.fingerprint : undefined)}
        >
          {reduced
            ? t('系统已减少动效', 'System motion reduction is on')
            : t('本次允许播放此版本的动作', 'Allow motion for this version in this session')}
        </Switch>
      )}
      <p className="wardrobe-meta">
        {t('作者标注', 'Author label')} · {data.author} ·{' '}
        {data.license === 'private-preview' ? (
          t('仅限私人预览', 'Private preview')
        ) : data.license === 'LicenseRef-Loie-Art-1.0' ? (
          <a
            rel="noopener noreferrer"
            target="_blank"
            href="https://github.com/loie-ui/loie-ui-packs#licenses"
          >
            {t(
              'Loie 美术许可 1.0 · 请核对官方清单和指纹',
              'Loie Artwork 1.0 · verify the official listing and fingerprint',
            )}
          </a>
        ) : data.license === 'CC-BY-NC-SA-4.0' ? (
          <a
            rel="noopener noreferrer"
            target="_blank"
            href="https://creativecommons.org/licenses/by-nc-sa/4.0/"
          >
            {t('署名 · 非商业性使用 · 相同方式共享 4.0', 'Attribution · NonCommercial · ShareAlike 4.0')}{' '}
            (CC BY-NC-SA)
          </a>
        ) : (
          data.license
        )}{' '}
        · {Math.ceil(candidate.bytes.byteLength / 1024)} KiB
      </p>
      <details className="wardrobe-meta">
        <summary>
          <bdi>{candidate.key}</bdi> · {t('核对文件指纹', 'Inspect fingerprint')}
        </summary>
        <code>SHA-256 {candidate.fingerprint}</code>
        <small>
          {candidate.bytes.byteLength} {t('字节', 'bytes')}
        </small>
      </details>
      {origin === 'directory' && (
        <p className="wardrobe-meta">
          {t(
            '文件与本站目录中的版本和指纹一致。',
            'The file matches the version and fingerprint listed by this site.',
          )}
        </p>
      )}
      {userSource && (
        <p className="wardrobe-caution">
          {t(
            '来源与授权未经认证。仅在信任作者时应用。',
            'Unverified publisher and rights. Only apply if you trust this source.',
          )}
        </p>
      )}
      {candidate.content.warnings.length > 0 && (
        <p className="wardrobe-caution">
          {t('忽略了可选能力', 'Skipped optional features')} · {candidate.content.warnings.join(', ')}
        </p>
      )}
      {current && !installed && (
        <p>
          {t('已装版本', 'Installed version')} {current.manifest.version} → {data.version} ·{' '}
          {t('更新会替换较早的备份。', 'The earlier backup will be replaced.')}
        </p>
      )}
      {mgr.offerStorage && (
        <div className="wardrobe-save">
          <RadioGroup
            aria-label={t('保存位置', 'Storage')}
            aria-describedby={scopeHint}
            value={mgr.savePreview ? 'browser' : 'session'}
            disabled={busy}
            onChange={(value) => mgr.setSavePreview(value === 'browser')}
            options={[
              { value: 'session', label: t('仅本次使用', 'This session only') },
              { value: 'browser', label: t('在此浏览器保留', 'Keep on this browser') },
            ]}
          />
          <p id={scopeHint}>
            {mgr.savePreview
              ? t(
                  '应用后，本页所有已装包和搭配都会保存在此站点，刷新后可恢复。共用设备请谨慎。',
                  'Applying saves all packs and selections for this site, including after a reload. Take care on shared devices.',
                )
              : t(
                  '刷新或关闭页面后会移除。稍后也能在“保存位置”里保留。',
                  'Packs are cleared when you reload or close this page. You can save them later under Storage.',
                )}
          </p>
        </div>
      )}
      <div className="wardrobe-buttons">
        <Button
          variant="primary"
          disabled={busy || mgr.shelf !== 'ready'}
          onClick={() => void mgr.applyPreview(preference, reduced)}
        >
          {installed
            ? t('应用', 'Apply')
            : current
              ? t('更新并应用', 'Update and apply')
              : t('安装并应用', 'Install and apply')}
        </Button>
        <Button
          disabled={busy}
          onClick={() => download(candidate)}
          icon={<Icon name="download" size={16} />}
        >
          {t('导出', 'Export')}
        </Button>
        <Button variant="text" disabled={busy} onClick={cancelPreview}>
          {t('取消预览', 'Cancel preview')}
        </Button>
      </div>
    </section>
  )
}
