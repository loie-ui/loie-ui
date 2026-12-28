# @loie-ui/markdown

[MIT License](LICENSE) · [许可说明 / Notices](NOTICE.md)

在 React 组件库之外按需安装。支持本地或外部流式文本、逐字显示、表格、代码复制、引用、列表和受限链接。消息组件不请求模型。使用方负责传输、鉴权、来源核实和中断请求。

The optional package renders Markdown in an existing React 18.2 or 19 application. It accepts cumulative text from a local iterator or a remote stream. The host application manages transport, authentication, citations and cancellation.

## 接入 / Setup

```sh
npm install @loie-ui/themes@1.0.0 @loie-ui/react@1.0.0 @loie-ui/markdown@1.0.0
```

以下完整示例接收纯文本片段。每轮问答传入新的 requestId 和新创建的异步迭代器，并在业务请求层使用 AbortController 取消上游请求。对于 SSE 或 JSON 协议，先解码事件，提取文本增量。不要把整个事件对象拼到正文里。

Feed decoded text deltas to the example below. Supply a fresh request ID for each answer. Keep the stream factory stable between renders. Decode SSE or JSON frames before passing their text to the component. The request layer must honor the supplied AbortSignal.

```tsx
import { useEffect, useState } from 'react'
import { Button, ThemeProvider } from '@loie-ui/react'
import { AIMessage } from '@loie-ui/markdown'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'
import '@loie-ui/markdown/style.css'

type Props = {
  requestId: string
  receive: (signal: AbortSignal) => AsyncIterable<string>
}

function Answer({ requestId, receive }: Props) {
  const [content, setContent] = useState('')
  const [streaming, setStreaming] = useState(true)
  const [paused, setPaused] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    async function consume() {
      try {
        for await (const delta of receive(signal)) {
          if (signal.aborted) break
          setContent(text => text + delta)
        }
      } catch {
        if (!signal.aborted) setFailed(true)
      } finally {
        if (!signal.aborted) setStreaming(false)
      }
    }
    void consume()
    return () => controller.abort()
  }, [requestId, receive])

  return (
    <>
      <AIMessage messageId={requestId} streaming={streaming}
        content={content} paused={paused} speed={42} />
      <Button onClick={() => setPaused(value => !value)}>
        {paused ? 'Resume' : 'Pause'}
      </Button>
      {failed && <p role="alert">Connection interrupted</p>}
    </>
  )
}

export function Reply(props: Props) {
  return (
    <ThemeProvider theme="tide" mode="system" locale="en-US">
      <Answer key={props.requestId} {...props} />
    </ThemeProvider>
  )
}
```

## API

| 导出 / Export | 行为 / Behavior |
| --- | --- |
| Markdown | 静态内容，支持服务端渲染。Static Markdown and SSR. |
| StreamingMarkdown | 增量显示，不带消息外框。Display streamed text inside a custom layout. |
| AIMessage | 组合 ChatBubble 和流式渲染，支持 role、name、avatar、footer。Adds the themed bubble and sender metadata. |
| useTypewriter(content, options) | 返回可见文本 text 和生成标记 isTyping。Returns the displayed text and an activity flag. |

| 属性 / Prop | 默认 / Default | 用法 / Usage |
| --- | --- | --- |
| content | 必填 / Required | 当前消息的全部已收文本。Pass the entire accumulated Markdown string. |
| breaks | true | 保留普通换行。Preserve soft line breaks. |
| disableLinks | false | 所有链接仅显示文字。Display links as plain text. |
| className | — | 样式扩展。AIMessage applies this to the outer bubble. |
| sources | — | 按 ID 提供标题、可选链接与摘要。Host-owned source records keyed by ID. |
| renderCitation | — | 自定义行内引用节点。Render a resolved citation as inline React content. |
| streaming | false | 收到增量时为 true，结束后改为 false，已有队列继续显示。Set false at end of input to drain the visible backlog. |
| incomplete | false | 仅用于 StreamingMarkdown 和 AIMessage。手动停止或连接中断时保留末段排版修复。Set on partial answers to preserve unfinished formatting after playback stops. |
| paused | false | 暂停显示，外层仍可接收数据。Freeze the displayed prefix without aborting transport. |
| instant | false | 跳过逐字动画。设 streaming=false、paused=false、instant=true 可立即显示已收全文。Skip typing. Use with an unpaused, completed stream to flush. |
| speed | 48 | 每秒约 1–300 个字素，积压时自动追赶。Approximate graphemes per second. Large bursts can skip intermediate frames. |
| messageId | — | 唯一的字符串或数字。Change this ID and reset content to start another stream. |
| onComplete | — | 仅表示已收到的文字完成显示。Fires once after typing drains. It does not signal transport or application success. |

流式播放选项可通过 useTypewriter 或两个流式组件配置。Markdown 只接受前六项。AIMessage 的 role 默认为 assistant，也可以使用 user。

收到上游的停止或断流通知后，设置 `streaming={false} incomplete instant`。已收到的原文全部交给渲染器，末段仍按部分内容排版，关闭打字指示，暂时禁用末段代码块的复制。续传时继续使用原始累计文字，恢复 `streaming`。确认完整后移除 `incomplete`。不要保存排版修复产生的标记。

The first six rows apply to static Markdown. The streaming components and hook also accept the playback options. AIMessage defaults to the assistant role and also accepts user.

On interruption use `streaming={false} incomplete instant`. Playback stops and the final partial block keeps its formatting. Copying code in that block remains disabled. Resume with the original cumulative source and streaming enabled. Remove incomplete after confirmed completion. Never store display repairs as message content.

**完成与取消。** useTypewriter 的 onComplete 只指打字输出结束。网络失败或用户取消后，如果调用方把 streaming 设为 false，剩余文字显示完也会触发回调。静态消息初次渲染不触发。请求成功、失败和取消请分别跟踪。

**Completion and cancellation.** useTypewriter calls onComplete when the displayed text catches up after streaming turns false, even if the application closed the stream after an error or an abort. Track the request outcome separately. Static messages never fire it on initial render.

## 行内来源 / Inline citations

在普通文本中写入 `[[cite:ID]]`。宿主根据当前用户的读取权限准备 `sources`，不要直接信任回复中声称的来源或 URL。键按大小写精确匹配，允许 1–128 个字母、数字、组合符、下划线、连字符、点或冒号。ID 可以使用中文。

Use `[[cite:ID]]` in plain text. Supply only sources that the current viewer may access. Treat IDs in the reply as untrusted references. IDs are case sensitive, with 1–128 letters, combining marks, digits, underscores, hyphens, dots or colons.

```tsx
import { AIMessage, type CitationSource } from '@loie-ui/markdown'

const sources: Record<string, CitationSource> = {
  'book.1': { title: '行程手册', excerpt: '周末从北门入馆。' },
}

export function Note() {
  return <AIMessage content="周末从北门入馆 [[cite:book.1]]。" sources={sources} />
}
```

- `CitationSource` 包含 `title: string`、`href?: string`、`excerpt?: string`。默认显示标题，只有安全的显式 HTTP(S) 地址才生成链接，禁止预取，组件不会自行查找来源或抓取网页。缺少来源、标题为空或标记不完整时保留原文。代码块、行内代码、转义标记和已有链接的文字不解析行内引用。
- 来源晚到时传入新的 sources 对象。已显示的文字无需重播。重复出现的标记分别呈现，始终指向同一条记录。
- 可选 `renderCitation` 接收带 id 的 `InlineCitation`，返回可放进段落的行内 React 节点。地址被拦截或 disableLinks 为 true 时，传入的 href 为 undefined。自定义渲染由宿主负责，请避免自行加载外部资源或将字符串直接解析成 HTML。

The default marker shows the title and optionally its excerpt as a tooltip. A valid explicit HTTP(S) href makes it a link. The renderer never fetches sources or preloads images. Unknown, empty-title and incomplete references stay literal. Code, escapes and existing links stay intact. Pass a new sources object to resolve late metadata. Duplicate markers reuse the same source and render at each position. A custom renderCitation receives the source plus its ID and a validated href, omitted if links are disabled or unsafe. Return trusted inline React nodes without fetching external content or interpreting arbitrary HTML.

```tsx
import { Markdown, type InlineCitation } from '@loie-ui/markdown'

function localSource({ id, title }: InlineCitation) {
  return <sup title={title}>[{id}]</sup>
}

export function Reference() {
  return (
    <Markdown content="Read the guide [[cite:1]]."
      sources={{ '1': { title: 'Trail guide' } }}
      renderCitation={localSource} />
  )
}
```

## 行为边界 / Limits

- 使用 Intl.Segmenter 按字素推进，流式过程中暂存末尾一个字素，避免拼接到一半的组合符和 emoji。偏好减弱动效时直接追上最新完整字素。旧浏览器没有 Segmenter 时按分片更新，复杂字素边界仅尽力处理。
- 每次只维护一个显示计时器。积压超过 8192 个 UTF-16 单位时直接追赶。切分时检查顶层区块，复用稳定内容；普通引用定义会回退到整篇解析。展示层不限制业务消息长度，长文应在上游限制输入总量和刷新频率。
- 输入结束后以原文为准。仅在流式尾段不超过 32768 个 UTF-16 单位且无围栏时，用 remend 临时修复语法，未闭合代码围栏交由 markdown-it 本身处理。
- 只渲染允许的 React 节点。原始 HTML 显示为文字，图片只显示替代文字，不自动拉取远程资源。仅显式的 HTTP(S) 链接可以打开，不含用户密码。此组件不提供任意 HTML、公式或 Mermaid 执行能力。

Typing uses Intl.Segmenter where available, holding the final cluster until the next delta or end of input. Reduced motion bypasses animation. Older browsers update in chunks with best-effort Unicode boundaries. A single timer drains pending text. Backlogs above 8192 UTF-16 units are flushed. Stable top-level blocks are memoized. Reference definitions can require full-document parsing. Bound upstream input size and refresh cadence for long responses.

Incomplete inline markup is repaired only in the active tail up to 32768 UTF-16 units. Fences are handled by the Markdown parser. Completion returns to the original source. HTML is text. Images never trigger automatic network requests. Only explicit HTTP(S) links without embedded credentials are clickable. Disable links for stricter use cases.

## 选型 / Rendering choices

[Streamdown](https://streamdown.ai/docs) 的独立 [remend](https://streamdown.ai/docs/termination) 适合补全输入中的半截标记。[markdown-it](https://github.com/markdown-it/markdown-it) 负责词法分析和嵌套结构，自研渲染层只映射允许的标记。对比过 [react-markdown](https://github.com/remarkjs/react-markdown) 的插件链，本包选择直接控制渲染的 React 节点和资源请求边界。

The package uses remend for transient inline recovery and markdown-it for nested tokens. Its own React renderer controls the allowed elements and link policy.
