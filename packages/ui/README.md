# @loie-ui/react

[MIT](LICENSE) · [Notices](NOTICE.md)

Loie UI 的自研 React 组件，带中文和英文文案、独立主题、类型声明及随包提供的 AI 参考资料。

Loie UI components with Chinese and English strings, companion themes, type declarations and packaged AI references. See [NOTICE.md](NOTICE.md) for licensing.

## 安装 / Installation

在 React 18.2 或 19 项目中安装同一版本的主题和组件包。

Install matching versions of the themes and components in your React 18.2 or 19 app.

```sh
npm install @loie-ui/themes@1.0.0 @loie-ui/react@1.0.0
```

```tsx
import { Button, Card, ThemeProvider } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Journal() {
  return (
    <ThemeProvider theme="clover" mode="system" locale="en-US">
      <Card title="Journal">
        <Button variant="primary">New note</Button>
      </Card>
    </ThemeProvider>
  )
}
```

先引入组件样式，再引入主题样式。在框架中把这两行 CSS 导入放在客户端样式入口。组件采用 ESM，支持命名导入。服务端直接使用 Node 时，仅导入 JavaScript，CSS 交给应用构建工具。

Import component CSS first and theme CSS second through your application's style entry. The ESM modules support named imports. For native Node server rendering, load JavaScript only and leave CSS to the application's bundler.

## 外观、通知与换装 / Appearance, notifications and character packs

最外层 ThemeProvider 默认使用 `neutral`，内层继承。保持旧版外观请显式写 `theme="clover"`。参阅[属性与默认值](ai/zh-CN/ThemeProvider.md)和[更新通知](ai/zh-CN/useNotification.md)。可选的 [CharacterWardrobe](ai/zh-CN/wardrobe.md) 来自 `@loie-ui/wardrobe`，需要独立的[角色包读取器](ai/zh-CN/characters.md)。校验失败时查看[错误码与恢复方法](ai/character-errors.json)。

The root ThemeProvider defaults to `neutral`. Nested providers inherit. Specify `theme="clover"` for the previous look. See [props and defaults](ai/en-US/ThemeProvider.md) and [notifications](ai/en-US/useNotification.md). Install the optional [CharacterWardrobe](ai/en-US/wardrobe.md) from `@loie-ui/wardrobe` with the separate [character pack reader](ai/en-US/characters.md). See [error recovery](ai/character-errors.json).

使用 CSS 层时，先在宿主声明层序，例如 `@layer reset, loie, app;`。将组件、主题和其他已用样式包的入口统一换成 `layered.css`。请勿同时加载普通和分层入口。

For CSS layers, declare your layer order in the app, for example `@layer reset, loie, app;`. Switch each styled package to `layered.css` and omit its ordinary stylesheet.

## 工单助手 / Ticket copilot

如果服务返回文档约定的 NDJSON 或 SSE 消息，可从 `@loie-ui/react` 导入 `readChatStream`，把响应交给当前连接。见[接入示例](ai/examples/read-chat-stream.ts)。

For the documented NDJSON or SSE frames, import `readChatStream` from `@loie-ui/react` and pass the response to the current connection. See [the adapter](ai/examples/read-chat-stream.ts).

阅读 [useChatStream](ai/zh-CN/useChatStream.md) 了解按序号续传与取消。一次下载 [React 界面](ai/examples/copilot.tsx)、[会话逻辑](ai/examples/copilot-session.ts) 和 [样式](ai/examples/copilot.css)，安装同版的可选 Markdown 包后即可试用本地预案。完成审批不等于转交成功，宿主需单独查询处理组。

Read the [stream guide](ai/en-US/useChatStream.md) for cancellation and replay by sequence. Copy [the view](ai/examples/copilot.tsx), [session](ai/examples/copilot-session.ts) and [CSS](ai/examples/copilot.css) together, then install the matching optional Markdown package. The sample starts with local playbooks. Check assignment separately after approval.

## 动作点播 / Companion actions

`DeskCompanion` 默认使用标准版。需要 Q 版时传 `variant="chibi"`。旧皮肤只有 Q 版有可用动作时，省略比例会自动选择 Q 版。用 `defaultCompanionVariant(skin, actionSet)` 可以同步应用里的造型选择器。选择比例不授予动作播放权限。

`DeskCompanion` prefers classic. Set `variant="chibi"` to keep chibi. If only the chibi style has motion, an omitted variant selects it automatically. Use `defaultCompanionVariant(skin, actionSet)` to match the initial style in your own selector. This does not enable motion.

为星点传入受信的本地图集 `actionSet`，用 `action` 点播。本包不含人物立绘或动作文件。导入的角色包只能播放自身已授权的动作。见[动作名和 React 示例](ai/zh-CN/companion-actions.md)。

Supply trusted local sheets via `actionSet` and request a performance with `action`. Supply your own authorized artwork. No character portraits or animation sheets are included. Imported packs can play only their own approved clips. See [action IDs and a React example](ai/en-US/companion-actions.md).

## 本地化与参考 / Localization and references

使用 `locale="zh-CN"` 或 `locale="en-US"`。传入其他有效的语言标记时，可用 `messages` 按英文原文覆盖内置文案。通过 `useI18n()` 访问 `t(中文, English)`、`number` 与 `date`。应用自己的标题和数据需要由调用方翻译。

Choose `zh-CN` or `en-US` with the provider's locale prop. Pass another valid locale and use the English message strings as keys in `messages` to override labels. The `useI18n()` hook exposes `t`, `number` and `date`. Translate your own titles and records in your application.

查看 `@loie-ui/react/manifest.json` 获取组件、属性、示例和对应版本。安装目录的 `ai/zh-CN` 和 `ai/en-US` 提供分组件文档。

Read `@loie-ui/react/manifest.json` for versioned props, component names and examples. Per-component guides are available in the installed package's `ai/zh-CN` and `ai/en-US` directories.
