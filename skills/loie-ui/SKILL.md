---
name: loie-ui
description: Use the installed Loie UI React library in an existing or new app. Use for Loie UI controls, forms, tables, dashboards, streaming chat, character catalogs and companions. 适用于 Loie UI 页面接入、按名字选角色、换肤、桌宠、工单助手和局部布局修复。
---

# Loie UI

Find the installed `@loie-ui/react` version in the host project. Its guides live under `node_modules/@loie-ui/react/ai/`, or `packages/ui/ai/` in the library checkout. Paths below start there. Use the user's language. Inspect the existing form, service contract and relevant layout first. If packages are missing, look for the matching local archives. Do not assume a registry release or install a namesake.

## Start with one relevant example

| User request | Read first |
| --- | --- |
| 按名挑选角色、换装 / In-app character picker | `examples/pack-switcher.tsx` and the local language `wardrobe.md` |
| 在已有页面接助手 / Add streaming chat and choices | `examples/stream-and-choose.tsx` and the host service contract |
| 控件、表格或主题 / A specific component | `zh-CN/<Name>.md` or `en-US/<Name>.md` |
| 任务审批、工单历史 / Multi-ticket approval flow | The `ticket-copilot` entry in `recipes.json` |
| 修复局部排版 / Layout fixes | The affected JSX and its host CSS, including the active breakpoint |

For unfamiliar names use `context.json` and `llms.txt`. Prefer the public guide or one targeted declaration over compiled implementation files. Read just the relevant part of `manifest.json` when needed. Do not load the whole ticket example for a single reply.

## Preserve the application

- Keep the existing form, handlers, stable keys, identifiers and business permissions. Apply visual changes to the existing `ThemeProvider`. Put durable state above replaceable views. Never key the whole app by theme.
- Preserve input limits, including fields that had no limit. Pass existing long text through save and read it back. Apply the chat draft limit only to its own field.
- Import controls from `@loie-ui/react`, plus `@loie-ui/react/style.css` and `@loie-ui/themes/style.css` once. Use the matching `layered.css` entries consistently in a layered app. Optional packages have their own styles.
- The default theme is `neutral`. Read valid theme IDs locally. Modes are `light`, `dark` and `system`. Sizes are `small`, `medium` and `large`. Use `useI18n().t(zh,en)`, `number` and `date`. Translate labels and preserve stored IDs.
- Input gives an event, Select a string, MultiSelect an array and Switch a boolean. Use a sibling label with htmlFor for composite pickers. Button separates native type from variant. Use `open` on Modal and Drawer. Render the notification holder once.
- Table needs stable row keys and separate editing and selection state. For large datasets supply numeric height, rowHeight and column widths with virtualization. Keep data stable. For server pages use remote mode, total and onQueryChange. Keep ECharts in chart views and provide equivalent text. See `@loie-ui/charts` README or the site's `templates/manifest.json`.

## Character packs

Use `CharacterWardrobe` from `@loie-ui/wardrobe` and its stylesheet, with `@loie-ui/characters` installed. Keep the drawer mounted outside business forms, with a stable namespace per app and account. Pass `look.pack` into the current provider. Leave the original controls in place.

For an approved catalog import `createWardrobeDirectory` from `@loie-ui/wardrobe/directory`. Call it once outside render with the reviewed `{entries,revoked}` snapshot. Pass its returned props to the drawer. Never spread raw JSON. Filtering, preview, install, export, persistence and motion consent are separate actions. Keep the reader local when no catalog exists.

- For a visible character use inline DeskCompanion with `look.companion`, `look.variant` and `look.motion`. Respect off, pinned and restoring. Give the wrapper natural height in every layout. A fixed flex-basis becomes a fixed height in a column and can put the figure on top of the next field. Use flex: none and min-block-size: max-content. Test with a character installed.
- Use the narrowest interaction scope. Never read passwords or infer success from submit. Call `notifyCompanion(scope, 'saved')` after a confirmed save. Read `companion-actions.md` for motion, held poses and request IDs. Only characters with matching slots can transform.
- For a custom review read `characters.md` and `character-errors.json`. Use the bounded collection reader. Preview only by explicit intent, abort on cancel and show identity, version, author, license, size, digest and verification status. Pin the installed fingerprint (or null) seen at review as `expectedCurrent`, plus `expectedFingerprint` for the new file. A stale review requires fresh confirmation. If a write committed but refresh failed, retry only the read.
- Treat labels as display text. A digest alone cannot prove rights. Never run code in a pack or use a link as a download address. For installing by name from a reviewed source checkout follow `docs/character-pick.md` and its independently approved catalog digest. Disambiguate by publisher/id. Distinguish finding, copying and applying. Use the separate character or theme authoring skill when creating artwork or tokens.

## Streaming and choices

Use `useChatStream` and connect the existing service. Forward AbortSignal, preserve UTF-8 across reads and finish only on the protocol's completion event. When the service sends NDJSON or SSE data with `{type:"delta", sequence, text}` followed by `{type:"done", sequence}`, import `readChatStream` directly from `@loie-ui/react`. Pass `connection.signal` to the existing request, then `await readChatStream(response, connection)`. The short adapter in `examples/read-chat-stream.ts` shows the call. A different protocol needs a matching adapter. Preserve stopped text, reject late chunks and resume only from a supported checkpoint.

Sender shows a counter with maxLength. Keep its draft while streaming. Pass cumulative text and a stable messageId to AIMessage from `@loie-ui/markdown`. Mark stopped partial responses incomplete. The renderer can hold the last grapheme until the next chunk. Verify the full text at completion.

ShowChoices returns an array, also for single choice. Keep failed submissions retryable. Confirm a choice only after validating the response payload for the submitted action. HTTP 200 with a missing or blank required receipt is unconfirmed. Leave retry under user control. In a scrolling chat, keep failure details and the retry action visible together after a choice or failed connection. Inspect them before any click that could scroll. Keep a reader’s place when they scroll away. Distinguish waiting for the first chunk from receiving text. Distinguish failure before any text from interruption after partial text or a user stop. Do not claim a connection is online without evidence. Maintain pending approval and reason by invocation ID. Never turn generated text into an executable command or invent a service.

## Verify

Type-check and build. Test narrow and wide screens, keyboard focus, long text and nested dialogs. After applying a pack, click the actual fields and actions, including their right edges, and check that drafts and selections survive. Check that one action causes one change. Avoid forced clicks. Describe any untested behavior and distinguish a successful build from a working interaction.
