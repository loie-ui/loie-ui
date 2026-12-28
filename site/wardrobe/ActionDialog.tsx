import { useEffect, useMemo, useState } from 'react'
import { Modal, defaultCompanionVariant, useMediaQuery, useTheme } from '@loie-ui/react'
import { useWardrobeSkin } from '@loie-ui/wardrobe'
import type { SiteLook as WardrobeLook } from '../cast/roles'
import { PackCompanion, playableGroups } from '../../examples/personal-workbench/PackActions'
import { hostArt } from './host-art'
import './actions.css'

/** Keep a reliable entry in the page header even while the floating
 * companion yields to an input. A different revision must never inherit
 * the previous selection, a paused frame or an action in progress. */
export function useActionViewer(look: WardrobeLook, enabled: boolean, route: string) {
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)', true)
  const [rotate, setRotate] = useState(true)
  const [requested, select] = useState<string>()
  const skin = look.companion ?? look.demo
  const variant = look.variant ?? defaultCompanionVariant(skin)
  const track = enabled && !reduced && look.motion && skin ? skin.motion?.[variant] : undefined
  const available = useMemo(() => playableGroups(track).length > 0, [track])
  const key =
    available && look.companionFingerprint
      ? look.companionFingerprint + '/' + variant + '/' + route
      : undefined
  const open = !!key && requested === key
  useEffect(() => {
    if (!open && requested) select(undefined)
  }, [open, requested])
  return {
    open,
    rotate,
    setRotate,
    variant,
    show: key ? () => select(key) : undefined,
    close: () => select(undefined),
  }
}

export function ActionDialog({
  look,
  viewer,
}: {
  look: WardrobeLook
  viewer: ReturnType<typeof useActionViewer>
}) {
  const { t } = useTheme()
  const active = look.companion ?? look.demo
  const installed = useWardrobeSkin(look, hostArt, viewer.open)
  const skin = look.demo ?? installed
  if (!viewer.open || !active || !skin || !look.motion) return null
  const square =
    skin !== active ||
    !look.companion ||
    look.companion[viewer.variant].width === look.companion[viewer.variant].height
  return (
    <Modal
      open
      title={t('动作点播', 'Companion actions')}
      className="site-actions-dialog"
      footer={null}
      width={650}
      onOpenChange={(next) => {
        if (!next) viewer.close()
      }}
    >
      <div className="site-actions-body" data-bust={square || undefined}>
        <PackCompanion
          skin={active}
          motion={look.motion}
          variant={viewer.variant}
          viewer={{ presentation: skin, rotate: viewer.rotate, onRotate: viewer.setRotate }}
        />
      </div>
      <p className="site-actions-note">
        {t(
          '只演示动作，不会提交表单或更改业务数据。',
          'Preview only. Playing an action does not submit forms or change app data.',
        )}
      </p>
    </Modal>
  )
}
