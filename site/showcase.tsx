import { useId, useState, type CSSProperties, type RefObject } from 'react'
import {
  Button,
  Checkbox,
  DeskCompanion,
  Icon,
  Input,
  Progress,
  Segmented,
  ThemeProvider,
  notifyCompanion,
  useTheme,
  useMediaQuery,
  type CompanionActionSet,
  type CompanionVariant,
} from '@loie-ui/react'
import { useWardrobeSkin } from '@loie-ui/wardrobe'
import type { SiteLook as WardrobeLook } from './cast/roles'
import { hostArt } from './wardrobe/host-art'
import tracks from './home-tracks.json'
import './showcase.css'

const actions: CompanionActionSet = tracks
const tasks = [
  ['试一套新配色', 'Try a new palette'],
  ['写下第一条灵感', 'Capture an idea'],
  ['送出周末邀请', 'Send a weekend invite'],
] as const

interface Props {
  section: RefObject<HTMLElement | null>
  look: WardrobeLook
  covered: boolean
  openPacks: () => void
}

// Only the controls inside this panel can trigger the demo. The password
// field is focus-only, outside the form, with no state, name or value.
export function Showcase({ section, openPacks, look, covered }: Props) {
  const { t } = useTheme()
  const id = useId()
  const [scope, setScope] = useState<HTMLDivElement | null>(null)
  const pet = look.companion ?? look.demo
  const disabled =
    look.restoring || look.companionMode === 'off' || (look.companionMode === 'pinned' && !pet)
  const [choice, setChoice] = useState<{ source: string; style: CompanionVariant }>()
  const source = (look.companionFingerprint ?? 'host') + '-' + (look.variant ?? 'classic')
  const style = choice?.source === source ? choice.style : ((pet ? look.variant : undefined) ?? 'classic')
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const installed = useWardrobeSkin({ ...look, variant: style }, hostArt, !disabled && !covered)
  const presentation = look.demo ?? installed
  const available = !disabled && !reduced && (!pet || look.motion === true)
  const canReact = available && (!pet || !!pet.motion?.[style]?.password)
  const noteFeedback =
    available && (!pet || !!(pet.motion?.[style]?.saved && pet.motion?.[style]?.invalid))
  const [checked, setChecked] = useState([true, true, false])
  const [draft, setDraft] = useState('')
  const [notes, setNotes] = useState<{ text: string; checked: boolean }[]>([])
  const [invalid, setInvalid] = useState(false)
  const done = checked.filter(Boolean).length + notes.filter((n) => n.checked).length
  const total = tasks.length + notes.length
  const name = pet?.name ?? t('小白瓷', 'Xiaobaici')
  // A custom property used in an external stylesheet resolves relative image
  // URLs against the CSS file. Anchor the two local poses to the page instead.
  const standIn = new URL('./loie-home/' + style + '-still.webp', document.location.href).href
  return (
    <section className="welcome-live" ref={section} aria-labelledby={id + '-title'}>
      <div className="welcome-live-copy">
        <div className="welcome-kicker">
          <Icon name="spark" size={19} />
          {t('组件与桌宠联动', 'Live component reactions')}
        </div>
        <h2 id={id + '-title'}>
          {look.restoring
            ? t('正在恢复搭配', 'Restoring companion')
            : disabled
              ? t('桌宠已关闭', 'Companion off')
              : pet || !canReact
                ? name
                : t('点进密码框，小白瓷就捂眼。', 'Focus the password field. She looks away.')}
        </h2>
        <p>
          {disabled
            ? t(
                '在角色包里恢复搭配，输入的内容会保留。',
                'Restore your companion in the wardrobe without losing your draft.',
              )
            : reduced
              ? t(
                  '系统已开启减少动态效果，当前显示静态立绘。',
                  'Reduced motion is on. A still portrait is shown.',
                )
              : pet && !pet.motion
                ? t('当前搭档使用静态立绘。', 'This companion has a still portrait.')
                : pet && !look.motion
                  ? t(
                      '当前显示静态立绘。可在角色包里开启本次动作。',
                      'Showing a still. You can enable motion in the wardrobe.',
                    )
                  : noteFeedback
                    ? t(
                        '空着提交，她会提醒。记下灵感，她会庆祝。',
                        'Leave the idea blank for a reminder. Add a note and she celebrates.',
                      )
                    : t('可用的回应取决于当前造型的动作。', 'Reactions depend on the selected style.')}
        </p>
      </div>
      <div className="welcome-live-stage">
        <div className="welcome-cast">
          {disabled ? (
            <Button onClick={openPacks}>{t('调整桌宠搭配', 'Choose companion')}</Button>
          ) : (
            <>
              <ThemeProvider
                className="welcome-cast-host"
                messages={{ Spark: name }}
                style={{ '--stand-in': 'url("' + standIn + '")' } as CSSProperties}
              >
                <DeskCompanion
                  key={look.companionFingerprint ?? 'host'}
                  className="welcome-actor"
                  skin={presentation}
                  motion={!covered && (!pet || look.motion === true)}
                  mode="inline"
                  variant={style}
                  scope={covered ? null : scope}
                  actionSet={pet ? undefined : actions}
                  collapsible={false}
                />
              </ThemeProvider>
              <Segmented
                value={style}
                aria-label={t('桌宠造型', 'Companion style')}
                options={[
                  { label: t('标准版', 'Classic'), value: 'classic' },
                  { label: t('Q 版', 'Chibi'), value: 'chibi' },
                ]}
                onChange={(v) => setChoice({ source, style: v === 'chibi' ? 'chibi' : 'classic' })}
              />
            </>
          )}
        </div>
        <div ref={setScope} className="beta-planner">
          <div className="live-secret">
            <label htmlFor={id + '-demo'}>{t('密码框演示', 'Password demo')}</label>
            <Input
              id={id + '-demo'}
              readOnly
              inputMode="none"
              type="password"
              data-au-sensitive=""
              autoComplete="off"
              aria-describedby={id + '-demo-help'}
              placeholder={
                canReact ? t('点这里看她捂眼睛', 'Focus to try it') : t('只读演示', 'Read-only demo')
              }
            />
            <small id={id + '-demo-help'}>{t('无需输入密码。', 'No password needed.')}</small>
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              const value = draft.trim()
              if (!value) return
              // Clear the browser's own :user-invalid history as well as the
              // controlled draft. The checklist is outside this small form.
              event.currentTarget.reset()
              setNotes((prev) => [{ text: value, checked: false }, ...prev])
              setDraft('')
              setInvalid(false)
              if (scope) notifyCompanion(scope, 'saved')
            }}
          >
            <div className="live-task-head">
              <label htmlFor={id + '-draft'}>{t('今天的安排', 'Today’s plans')}</label>
              <span>
                {done} / {total}
              </span>
            </div>
            <div className="live-add">
              <Input
                id={id + '-draft'}
                value={draft}
                maxLength={60}
                required
                pattern={String.raw`.*\S.*`}
                autoComplete="off"
                onInvalid={(event) => {
                  event.preventDefault()
                  setInvalid(true)
                  event.currentTarget.focus({ preventScroll: true })
                }}
                onChange={(event) => {
                  setInvalid(false)
                  setDraft(event.currentTarget.value)
                }}
                invalid={invalid}
                aria-describedby={invalid ? id + '-error' : undefined}
                aria-label={t('灵感草稿', 'Idea draft')}
                placeholder={t('随手记下灵感…', 'Capture an idea…')}
              />
              <Button type="submit" variant="primary">
                {t('添加', 'Add')}
              </Button>
            </div>
            {invalid && (
              <div id={id + '-error'} className="live-error" role="alert">
                {t('先写下一条灵感吧。', 'Write down an idea first.')}
              </div>
            )}
          </form>
          <div className="live-checklist">
            <Progress label={t('完成进度', 'Progress')} percent={Math.round((100 * done) / total)} />
            <div className="beta-tasklist">
              <ul aria-live="polite">
                {notes.map((note, i) => (
                  <li key={'note-' + (notes.length - i)}>
                    <Checkbox
                      checked={note.checked}
                      onChange={(event) => {
                        const selected = event.currentTarget.checked
                        setNotes((current) =>
                          current.map((item) => (item === note ? { ...item, checked: selected } : item)),
                        )
                      }}
                    >
                      <bdi data-done={note.checked}>{note.text}</bdi>
                    </Checkbox>
                  </li>
                ))}
              </ul>
              {tasks.map(([zh, en], i) => (
                <Checkbox
                  key={en}
                  checked={checked[i]}
                  onChange={(event) => {
                    const next = event.currentTarget.checked
                    setChecked((items) => items.map((v, j) => (i === j ? next : v)))
                  }}
                >
                  <span data-done={checked[i]}>{t(zh, en)}</span>
                </Checkbox>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="live-foot">
        <button type="button" aria-haspopup="dialog" onClick={openPacks}>
          <Icon name="palette" size={18} />
          {t('换个角色包', 'Try a character pack')}
          <Icon name="arrow" size={18} />
        </button>
        <a href="#/components/DeskCompanion">
          {t('查看联动代码', 'View the API')}
          <Icon name="code" size={18} />
        </a>
      </div>
    </section>
  )
}

export function QuickTour({ openPacks }: { openPacks: () => void }) {
  const { t } = useTheme()
  return (
    <section className="beta-tour" aria-label={t('探索 Loie UI', 'Explore Loie UI')}>
      <a href="#/templates">
        <Icon name="grid" />
        <strong>{t('12 套应用模板', '12 app templates')}</strong>
        <Icon name="arrow" />
      </a>
      <a href="#/charts">
        <Icon name="chart-line" />
        <strong>{t('8 种交互图表', '8 interactive charts')}</strong>
        <Icon name="arrow" />
      </a>
      <button type="button" onClick={openPacks} aria-haspopup="dialog">
        <Icon name="palette" />
        <strong>{t('导入角色包', 'Import a pack')}</strong>
        <Icon name="arrow" />
      </button>
    </section>
  )
}
