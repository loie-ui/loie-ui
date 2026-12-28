# DeskCompanion · Desk companion

The default inline companion follows your theme. Pass a validated skin or your own local actionSet. Set mode="floating" to enable dragging. Ask for permission before playing motion from a pixel pack.

## Usage

```tsx
import { ThemeProvider, DeskCompanion } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <DeskCompanion />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `variant` | `CompanionVariant` | No | Classic, with a fallback for chibi-only motion | Prefers classic unless only the chibi style has usable motion. An explicit choice always wins. |
| `mode` | `"inline" \| "floating"` | No | `'inline'` | Inline or floating position. Dragging and docking use floating mode. |
| `dragEffect` | `CompanionDragEffect` | No | `'auto'` | Auto picks hand on the left and sleeve on the right. Only uses supplied poses. None keeps plain repositioning and corner placement. |
| `skin` | `CompanionSkin \| CompanionPixelSkin` | No | Built-in companion | Trusted local PNG skin or a host-validated RGBA view. |
| `motion` | `boolean` | No | Off for pixel skins, on for built-in and PNG art, subject to reduced motion | Pixel skins require explicit true. Local PNG and built-in art default to motion. Reduced motion always wins. |
| `actionSet` | `Partial<Record<CompanionVariant, Readonly<Record<string, CompanionAtlas>>>>` | No | — | Local sheets for each built-in proportion. Use trusted relative paths. Ignored when skin is supplied. Imported packs play only their own clips. |
| `action` | `CompanionAction` | No | — | Play once by name and requestId. Change requestId to replay the same action. Rendering again does not restart it. |
| `onActionEnd` | `((result: CompanionActionResult) => void)` | No | — | Receives name, requestId and status on completion, interruption or unavailability. Unmount is silent. |
| `playbackPaused` | `boolean` | No | `false` | Freeze the current performance frame and resume in place. Hiding, minimizing or reducing motion releases playback. |
| `idleRotation` | `IdleRotation` | No | Random idle off | Random idle actions, off by default. When enabled, choose a gesture after 15–35 quiet seconds. minDelay and maxDelay accept 3000–300000 ms. Interactions and manual requests take priority. |
| `scope` | `HTMLElement \| null` | No | — | The only element whose validation, disabled controls and messages are observed. |
| `mecha` | `boolean` | No | Initialized by defaultMecha | Only available on skins that supply a separate armor portrait for this variant. |
| `defaultMecha` | `boolean` | No | `false` | Initial armour mode when mecha is omitted. |
| `onMechaChange` | `((mecha: boolean) => void)` | No | — | Receives the requested armour state. |
| `collapsible` | `boolean` | No | `true` | Set false to keep the companion expanded and omit minimize controls. |
| `defaultCollapsed` | `boolean` | No | `false` | Initial collapsed state when uncontrolled. |
| `onCollapsedChange` | `((collapsed: boolean) => void)` | No | — | Receives the new minimized state after minimizing or reopening. |
| `onSleepChange` | `((sleeping: boolean) => void)` | No | — | Receives the new sleep state after resting or waking. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
type CompanionVariant = 'chibi' | 'classic'

type CompanionDragEffect = 'auto' | CompanionGrip | 'none'

type CompanionGrip = 'lift' | 'tug'

interface CompanionSkin {
  name: string
  chibi: string
  classic: string
  /** Armor portrait for the classic variant. */
  mecha?: string
  /** Armor portrait for the chibi variant. */
  mechaChibi?: string
  replies?: Partial<Record<Reaction, string>>
  armorReplies?: Partial<Record<Reaction, string>>
  /** Optional local PNG sprite sheets, independently selected per proportion. */
  motion?: Partial<Record<CompanionVariant, CompanionTrack>>
  /** Same revision's validated image planes, used if a local PNG is missing.
   * With a fallback, motion always requires explicit consent. */
  pixelFallback?: CompanionPixelSkin
}

type Reaction = CompanionEvent | 'hello'

type CompanionEvent = "invalid" | "disabled" | "saved" | "error" | "warning" | "success" | "info" | "loading" | "empty" | "copied" | "upload" | "download"

type CompanionTrack = Partial<Record<MotionName, CompanionAtlas>>

type MotionName = "idle" | "hello" | "guard" | "saved" | "invalid" | "disabled" | "equip" | "sleep" | "peek" | "lift" | "tug" | "typing" | "nod" | "bow" | "heart" | "peace" | "wink" | "think" | "write" | "read" | "point" | "send" | "applause" | "idea" | "surprise" | "headphones" | "stretch" | "tea" | "yawn" | "dance" | "ribbon" | "hair" | "tie" | "cuffs" | "button" | "breeze" | "skyline" | "balance" | "sway" | "shoes" | "daydream" | "drowsy" | "shiver" | "fan" | "hands" | "listen" | "petal" | "bird" | "painting" | "bubbles" | "password" | "error" | "warning" | "success" | "info" | "loading" | "empty" | "copied" | "upload" | "download" | "hearing" | "sidestep" | "routine01" | "routine02" | "routine03" | "routine04" | "routine05" | "routine06" | "routine07" | "routine08" | "routine09" | "routine10"

interface CompanionAtlas {
  src: string
  columns: number
  rows: number
  frames: number
  fps: number
}

interface CompanionPixelSkin {
  kind: 'pixels'
  /** Keep bytes immutable and change this ID when replacing any portrait or clip. */
  id: string
  name: string
  chibi: CompanionPixelPortrait
  classic: CompanionPixelPortrait
  mecha?: CompanionPixelPortrait
  mechaChibi?: CompanionPixelPortrait
  /** Static by default. The host must explicitly enable motion. */
  motion?: Partial<Record<'chibi' | 'classic', Partial<Record<MotionName, CompanionIndexedClip>>>>
}

interface CompanionPixelPortrait {
  width: number
  height: number
  pixels: Uint8Array
}

interface CompanionIndexedClip {
  /** Width and height of a single frame, each 32–256 px. */
  width: number
  height: number
  /** 2–64 frames at 6–24 frames per second, up to 8 seconds. */
  frames: number
  fps: number
  /** 256 RGBA8 entries, including alpha at every index. */
  palette: Uint8Array
  /** Row-major pixel indices, consecutive frames, one byte per pixel. */
  indices: Uint8Array
}

type Row<T> = { key: React.Key; data: T }

interface CompanionAction {
  name: string
  /** Replace the ID to replay a completed action. */
  requestId: string | number
}

interface CompanionActionResult extends CompanionAction {
  status: 'finished' | 'interrupted' | 'unavailable'
}

type IdleRotation = boolean | { minDelay?: number; maxDelay?: number }
```

## Notes

- Keep business state in your app. Use artwork that you may redistribute.
- For on-demand playback see [Companion actions](./companion-actions.md). [Character packs](./characters.md) need separate permission before playing.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
