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

export default function Pets() {
  const { t, locale } = useTheme()
  const [scope, bind] = useState<HTMLElement | null>(null)
  const [shape, setShape] = useState<CompanionVariant>('classic')
  const [floating, setFloating] = useState(false)
  const guide = (
    <p>
      {t(
        '这里演示内置图形。在换装面板导入自己的角色包，就能在组件页预览。',
        'This demo uses the built-in shape. Import your own artwork through the wardrobe to see it on the components page.',
      )}
    </p>
  )
  const performer = (
    <DeskCompanion mode={floating ? 'floating' : 'inline'} scope={scope} variant={shape} />
  )
  return (
    <main className="page beta-pets" data-floating={floating}>
      <h1>{t('桌宠', 'Companion')}</h1>
      <p>
        {t(
          '星点会随主题换色。点一下打招呼，开启悬浮后可以拖到窗口边角。',
          'Spark follows your colors. Tap to say hello or select Float to drag Spark into a corner.',
        )}
      </p>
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
                onChange={(s) => setShape(s === 'chibi' ? 'chibi' : 'classic')}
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
