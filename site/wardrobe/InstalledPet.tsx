import { useEffect, useRef, useState } from 'react'
import {
  Button,
  DeskCompanion,
  defaultCompanionVariant,
  Icon,
  Modal,
  useMediaQuery,
  useTheme,
  type CompanionPixelSkin,
  type CompanionVariant,
} from '@loie-ui/react'
import { PackCompanion } from '../../examples/personal-workbench/PackActions'
import './installed-pet.css'

interface InstalledPetProps {
  skin: CompanionPixelSkin
  scope?: HTMLElement | null
  motion?: boolean
  covered?: boolean
  variant?: CompanionVariant
}

// A downloaded portrait stays in its own lane. Floating is opt-in, in a
// separate, host-owned dialog with no business actions or active drafts.
export function InstalledPet({
  skin,
  motion,
  covered,
  variant = defaultCompanionVariant(skin),
  scope,
}: InstalledPetProps) {
  const { t } = useTheme()
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const clips = skin.motion?.[variant]
  const canTry = Boolean(motion && !reduced && (clips?.lift || clips?.tug))
  const lane = useRef<HTMLElement>(null)
  const trialFocus = useRef(false)
  const [show, setShow] = useState(false)
  const open = canTry && show
  useEffect(() => {
    if (canTry) return
    if (show) setShow(false)
    // Revoking consent removes both the dialog and its return target.
    // Don't override a different control that already received focus.
    const host = lane.current
    if (!host || !trialFocus.current) return
    trialFocus.current = false
    if (host.ownerDocument.activeElement === host.ownerDocument.body) {
      host
        .querySelector<HTMLButtonElement>('.au-companion[data-placement=inline] button')
        ?.focus({ preventScroll: true })
    }
  }, [canTry, show])
  return (
    <aside
      ref={lane}
      className="site-local-pet"
      aria-label={t('角色搭档', 'Companion')}
      onFocusCapture={(event) => {
        trialFocus.current = !!event.target.closest('.pet-trial-open, .pet-trial')
      }}
      onBlurCapture={(event) => {
        if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget))
          trialFocus.current = false
      }}
    >
      <PackCompanion
        skin={skin}
        variant={variant}
        motion={motion}
        covered={covered || open}
        scope={motion && !open && !covered ? scope : undefined}
      />
      {canTry && (
        <Button
          className="pet-trial-open"
          size="small"
          variant="soft"
          icon={<Icon name="expand" />}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setShow(true)}
        >
          {t('试试拖动', 'Try dragging')}
        </Button>
      )}
      <Modal
        className="pet-trial"
        open={open}
        onOpenChange={setShow}
        title={t('拖动搭档', 'Move your companion')}
        footer={null}
        maskClosable={false}
        width="100%"
      >
        <div className="pet-trial-note">
          <span aria-hidden="true">✧</span>
          <h3>
            {clips?.lift && clips?.tug
              ? t('左边牵手，右边提袖', 'Hold hands on the left, lift a sleeve on the right')
              : clips?.lift
                ? t('牵着手，换个位置', 'Hold hands and move together')
                : t('轻轻提起衣袖', 'Gently lift a sleeve')}
          </h3>
          <p>
            {t(
              '按住人物拖动，松开后停在最近的一侧。也可以聚焦人物后按方向键移动。',
              'Drag the portrait and release to dock at the nearest edge. You can also focus the portrait and use the arrow keys.',
            )}
          </p>
          {clips?.peek && (
            <p>
              {t(
                '在左下角或右下角松手可以趴窗，再按住人物直接拖出来。',
                'Drop in either bottom corner to peek. Drag straight out to return.',
              )}
            </p>
          )}
        </div>
        <div
          className="pet-trial-surface"
          onPointerDownCapture={(event) => {
            // A corner drop should let Escape restore the companion before
            // it closes this dialog. Never move focus on the working page.
            if (event.isPrimary && event.button === 0 && event.target instanceof Element) {
              event.target.closest('button')?.focus({ preventScroll: true })
            }
          }}
        >
          <DeskCompanion mode="floating" variant={variant} skin={skin} motion collapsible={false} />
        </div>
      </Modal>
    </aside>
  )
}
