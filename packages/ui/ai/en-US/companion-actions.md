# Companion actions

The player uses either trusted local sheets or indexed frames in the current pack. It loads the requested action only when visible and permitted. Never build asset paths from model output.

## Local sheets

Omit variant to prefer classic. A legacy skin with motion only in its chibi style starts in chibi. Set variant="classic" or variant="chibi" to lock the selection. Use defaultCompanionVariant(skin, actionSet) to keep a selector in sync. This does not grant permission to play animations.

Supply your own licensed local action sheets and pass them as a typed action set for each style.

Example entry for classic.heart is { src: "./my-motion/classic-heart.webp", columns: 8, rows: 6, frames: 48, fps: 18 }. Use local ./ paths with .webp or .png. Each still sheet uses equal cells, left to right then top to bottom. Cell sides are 32–512 px. Sheet sides are at most 4096 with at most 8388608 total pixels. Use 1–10 rows and columns, 2–64 frames, 6–24 fps and at most 8 seconds.

```tsx
import { useRef, useState } from 'react'
import {
  Alert,
  Button,
  DeskCompanion,
  PasswordInput,
  Switch,
  ThemeProvider,
  type CompanionAction,
  type CompanionActionSet,
} from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Player({ set }: { set: CompanionActionSet }) {
  const next = useRef(0)
  const [action, play] = useState<CompanionAction>()
  const [paused, pause] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const [scope, setScope] = useState<HTMLDivElement | null>(null)
  const [rotate, setRotate] = useState(true)
  const [warning, setWarning] = useState(0)
  return (
    <ThemeProvider locale="en-US">
      <DeskCompanion
        actionSet={set}
        action={action}
        idleRotation={rotate}
        scope={scope}
        playbackPaused={paused}
        onActionEnd={(result) => {
          if (result.requestId !== next.current) return
          setUnavailable(result.status === 'unavailable')
        }}
      />
      <Switch checked={rotate} onChange={setRotate}>
        Random idle
      </Switch>
      <div ref={setScope}>
        <PasswordInput
          aria-label="Demo field. Do not enter a real password."
          autoComplete="off"
        />
        <Button onClick={() => setWarning((n) => n + 1)}>Show warning</Button>
        {warning > 0 && (
          <Alert
            key={warning}
            type="warning"
            closable
            message="The sample task is due soon."
          />
        )}
      </div>
      <Button
        onClick={() => {
          pause(false)
          setUnavailable(false)
          play({ name: 'heart', requestId: ++next.current })
        }}
      >
        Heart
      </Button>
      <Button onClick={() => pause(!paused)}>{paused ? 'Resume' : 'Pause'}</Button>
      {unavailable && <p role="status">Check the local files and motion preferences.</p>}
    </ThemeProvider>
  )
}
```

## Special performances

Replace heart with hearing to lean in, sidestep for a flash step, or routine for Petal Dance. The player handles routine as one request. Assets contain routine01 through routine10 for the same style. Missing segments or more than 60 seconds in total return unavailable. Pause, resume and completion apply to the entire routine. Random idle never starts a performance.

## Random idle

idleRotation is off by default. Set it to true to play one available idle gesture after 15–35 quiet seconds, then return to rest. Alternatively pass { minDelay: 8000, maxDelay: 16000 } in milliseconds. Bounds are clamped to 3000–300000, defaulted when missing or non-finite, and sorted. Each style shuffles its available idle clips without immediate repeats when at least two exist. Input, manual actions, dragging and rest take priority. No new draws while paused, hidden, minimized or in reduced motion.

## Component feedback and password focus

Bind scope to a form or workspace element. The nearest bound area receives a fixed event for Alert, Result, a visible Toast or Notification, including the holder of useNotification. Progress reacts only to explicit success or error. Spin, LoadingOverlay, a loading Button and Empty can respond too. CopyButton reports copied only after a successful write and error on failure. UploadQueue needs the same pending attempt to transition to success. File selection and 100% progress alone do not confirm an upload. After confirming a download, call notifyCompanion(scope, "download").

PasswordInput, native password fields and a data-au-sensitive region use focus changes only. The companion does not read values, lengths or keystrokes. It plays once, holds the covered pose and releases it on blur. Do not send password to notifyCompanion. Keep secrets out of events, logs and action props. A manual password clip previews only the artwork.

## Trusted local PNG artwork

For trusted local drafts, provide PNG sheets on skin.motion. A proportion needs a valid extended clip to accept manual requests. Older tracks keep their event-based behavior. Supplying skin bypasses actionSet. Never pass untrusted paths, styles, callbacks or model output to skin.

## Playback and interruptions

Send a new requestId with the name for each play. Outcomes are finished, interrupted and unavailable. Missing assets fall back to idle or a still portrait. Dragging, resting, minimizing and leaving the viewport interrupt active playback. Pause preserves the frame. Disabling motion or requesting reduced motion releases it. Pass scope for form feedback. Call notifyCompanion(scope, "saved") only after a successful save. Playback never saves or validates a form.

## Character packs

Version 4 supports manual actions. Version 5 adds gesture and reaction slots. Pass the skin and motion permission from [the wardrobe](./wardrobe.md) to DeskCompanion. When managing imports yourself, check the fingerprint and obtain consent for this revision before setting motion={true}. With a skin, actionSet is ignored. Older files remain readable. Older readers can use a still pack or upgrade. Armor requires dedicated artwork for that proportion.

## Supported action IDs

| Group | Label | Request name |
| --- | --- | --- |
| Greetings | Wave | `hello` |
| Greetings | Thumbs up | `nod` |
| Greetings | Bow | `bow` |
| Greetings | Heart | `heart` |
| Greetings | Peace sign | `peace` |
| Greetings | Wink | `wink` |
| Focus | Type | `typing` |
| Focus | Ponder | `think` |
| Focus | Take notes | `write` |
| Focus | Read | `read` |
| Focus | Point | `point` |
| Focus | Paper plane | `send` |
| Reactions | Jump | `saved` |
| Reactions | Facepalm | `invalid` |
| Reactions | No, thanks | `disabled` |
| Reactions | Clap | `applause` |
| Reactions | Idea | `idea` |
| Reactions | Surprise | `surprise` |
| Break | Idle | `idle` |
| Break | Listen | `headphones` |
| Break | Stretch | `stretch` |
| Break | Tea | `tea` |
| Break | Yawn | `yawn` |
| Break | Dance | `dance` |
| Daily | Straighten bow | `ribbon` |
| Daily | Smooth hair | `hair` |
| Daily | Adjust tie | `tie` |
| Daily | Tidy a cuff | `cuffs` |
| Daily | Spin a button | `button` |
| Daily | Catch a breeze | `breeze` |
| Daily | Look into the distance | `skyline` |
| Daily | Find balance | `balance` |
| Daily | Gentle sway | `sway` |
| Daily | Tap a toe | `shoes` |
| Daily | Daydream | `daydream` |
| Daily | Nod off | `drowsy` |
| Daily | Little shiver | `shiver` |
| Daily | Cool off | `fan` |
| Daily | Flex fingers | `hands` |
| Daily | Listen closely | `listen` |
| Daily | Catch a petal | `petal` |
| Daily | Little visitor | `bird` |
| Daily | Paint porcelain | `painting` |
| Daily | Blow a bubble | `bubbles` |
| Signals | Peeking through fingers | `password` |
| Signals | Error | `error` |
| Signals | Warning | `warning` |
| Signals | Success | `success` |
| Signals | New message | `info` |
| Signals | Working | `loading` |
| Signals | No results | `empty` |
| Signals | Copied | `copied` |
| Signals | Uploaded | `upload` |
| Signals | Downloaded | `download` |
| Encore | Listen up | `hearing` |
| Encore | Flash step | `sidestep` |
| Encore | Petal dance | `routine` |
