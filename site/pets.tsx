import { useId, useState } from 'react'
import {
  Button,
  DeskCompanion,
  Icon,
  Input,
  Segmented,
  notifyCompanion,
  useTheme,
  type CompanionVariant,
} from '@loie-ui/react'
import { useWardrobeSkin } from '@loie-ui/wardrobe'
import { CastStrip } from './cast/Picker'
import { demoSkin, primary, type SiteLook } from './cast/roles'
import { hostArt } from './wardrobe/host-art'
import { verifiedFrame } from './wardrobe/companion'
import './companion-demo.css'

function Note({
  bind,
  scope,
}: {
  bind?: (form: HTMLFormElement | null) => void
  scope: HTMLElement | null
}) {
  const { t } = useTheme()
  const field = useId()
  const [invalid, setInvalid] = useState(false)
  const [saved, setSaved] = useState('')
  return (
    <form
      ref={bind}
      className="pet-form"
      onSubmit={(event) => {
        event.preventDefault()
        const form = event.currentTarget
        setSaved(String(new FormData(form).get('note')).trim())
        setInvalid(false)
        notifyCompanion(scope ?? form, 'saved')
      }}
    >
      <h2>
        <Icon name="edit" size={20} />
        {t('一起写便签', 'Write a note together')}
      </h2>
      <p>
        {t(
          '打几个字，看看桌宠的反应。也可以留空保存，或点一下禁用的“分享”。',
          'Watch your companion as you type. Try saving an empty note or pressing the disabled Share button.',
        )}
      </p>
      <label htmlFor={field}>{t('今天的小目标', 'Today’s goal')}</label>
      <Input
        id={field}
        name="note"
        required
        pattern={String.raw`.*\S.*`}
        maxLength={60}
        autoComplete="off"
        invalid={invalid}
        aria-describedby={field + '-status'}
        placeholder={t('例如，读十页书', 'Read ten pages')}
        onInvalid={() => setInvalid(true)}
        onInput={() => {
          if (invalid) setInvalid(false)
          if (saved) setSaved('')
        }}
      />
      <div className="pet-form-actions">
        <Button type="submit" variant="primary" icon={<Icon name="check" />}>
          {t('保存便签', 'Save note')}
        </Button>
        <Button disabled icon={<Icon name="lock" />}>
          {t('分享', 'Share')}
        </Button>
      </div>
      <div className="pet-status" role="status" id={field + '-status'} data-invalid={invalid}>
        {invalid ? (
          t('先写点内容，再保存吧。', 'Write something before saving.')
        ) : saved ? (
          <>
            {t('已保存', 'Saved')} · <bdi>{saved}</bdi>
          </>
        ) : (
          t('便签只留在当前页面。', 'Notes stay on this page only.')
        )}
      </div>
    </form>
  )
}

export default function Pets({
  look,
  covered,
  manage,
}: { look?: SiteLook; covered?: boolean; manage?: () => void } = {}) {
  const { t, locale } = useTheme()
  const [scope, bind] = useState<HTMLElement | null>(null)
  const [selection, setSelection] = useState<{ identity: string; variant: CompanionVariant }>()
  const identity = look?.companionFingerprint ?? 'host'
  const shape: CompanionVariant =
    selection?.identity === identity ? selection.variant : (look?.variant ?? 'classic')
  const disabled =
    look?.restoring ||
    look?.companionMode === 'off' ||
    (look?.companionMode === 'pinned' && !look.companion)
  const installed = useWardrobeSkin({ ...look, variant: shape }, hostArt, !disabled && !covered)
  const skin =
    installed ?? look?.demo ?? (look && !disabled ? demoSkin(primary, locale === 'en-US') : undefined)
  const display = look?.companion?.name ?? skin?.name
  const motion = !covered && !disabled && (!look?.companion || look.motion === true)
  const [floating, setFloating] = useState(false)
  const guide = look ? (
    <p>
      {disabled ? t('桌宠已关闭。', 'Companion off.') : display}
      {' · '}
      {!disabled &&
        (!skin?.motion
          ? t('静态立绘', 'Still portrait')
          : !motion
            ? t('动作未开启', 'Motion off')
            : t('点击角色打招呼，或试着保存便签。', 'Greet the character or save a note.'))}{' '}
      <button className="cast-try" type="button" onClick={manage}>
        {t('管理角色包', 'Manage packs')}
      </button>
    </p>
  ) : (
    <p>
      {t(
        '这里演示内置图形。在换装面板导入自己的角色包，就能在组件页预览。',
        'This demo uses the built-in shape. Import your own artwork through the wardrobe to see it on the components page.',
      )}
    </p>
  )
  const performer = disabled ? (
    <button type="button" className="cast-try" onClick={manage}>
      {t('在角色包里开启桌宠', 'Turn on a companion in Packs')}
    </button>
  ) : (
    <DeskCompanion
      key={identity}
      mode={floating ? 'floating' : 'inline'}
      scope={covered ? null : scope}
      variant={shape}
      skin={skin}
      motion={motion}
    />
  )
  return (
    <main
      className="page beta-pets"
      data-floating={floating}
      data-half={
        (look && (!look.companion || verifiedFrame(look.companionFingerprint) === 'half')) || undefined
      }
    >
      <h1>{t('桌宠', 'Companion')}</h1>
      {look ? (
        <CastStrip />
      ) : (
        <p>
          {t(
            '星点会随主题换色。点一下打招呼，开启悬浮后可以拖到窗口边角。',
            'Spark follows your colors. Tap to say hello or select Float to drag Spark into a corner.',
          )}
        </p>
      )}
      <a className="pet-film-link" href="#/welcome/companions">
        {t('看 11 位桌宠的标准版和 Q 版演示', 'Watch 11 companions in Classic and Chibi styles')}
        <span aria-hidden="true"> · 01:28 →</span>
      </a>
      <section className="pet-stage" data-style={shape}>
        <div className="beta-player">
          <div className="pet-stage-head">
            <div className="pet-player-heading">
              <Segmented
                value={shape}
                aria-label={t('造型', 'Style')}
                onChange={(s) => setSelection({ identity, variant: s === 'chibi' ? 'chibi' : 'classic' })}
                options={[
                  { value: 'classic', label: t('标准版', 'Classic') },
                  { value: 'chibi', label: t('Q 版', 'Chibi') },
                ]}
              />
            </div>
            <Button
              size="small"
              aria-pressed={floating}
              variant="outline"
              onClick={() => setFloating((v) => !v)}
            >
              {floating ? t('关闭悬浮', 'Dock') : t('开启悬浮', 'Float')}
            </Button>
          </div>
          {floating ? (
            <p>
              {t(
                '拖到左下角或右下角可探头，按 Esc 返回原位。',
                'Drag to a lower corner to peek. Press Escape to return.',
              )}
            </p>
          ) : (
            performer
          )}
          {floating && guide}
        </div>
        <Note scope={scope} bind={bind} />
      </section>
      <footer>
        {!floating && guide}
        <a href="#/components/DeskCompanion">{t('组件用法', 'Component API')}</a>
        <a href={'./ai/' + locale + '/companion-actions.md'}>{t('动作图集说明', 'Motion guide')}</a>
      </footer>
      {floating && performer}
    </main>
  )
}
