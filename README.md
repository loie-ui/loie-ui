# Loie UI

**不做千篇一律，做你自己喜欢的组件库。**

[在线体验](https://loie-ui.github.io/loie-ui/) · [11 位桌宠轮播](https://loie-ui.github.io/loie-ui/#/welcome/companions) · [角色包](https://github.com/loie-ui/loie-ui-packs) · [English](README.en.md) · [组件索引](packages/ui/ai/llms.txt) · [图表](packages/charts/README.md) · [模板清单](site/template-index.ts) · [接入 Skill](skills/loie-ui/SKILL.md) · [版本说明](CHANGELOG.md) · [GitHub Pages](docs/github-pages.md)

用 React 和 TypeScript 搭建多语言应用。124 个基础组件负责表格、表单、弹窗、快捷键和 AI 对话。外观可以单独换，页面状态留在应用里。12 套应用模板可直接试用，另有 8 个可选的 Apache ECharts 图表组件。

## 快速安装

```sh
npm install @loie-ui/react@1.0.0 @loie-ui/themes@1.0.0
```

[角色包来源、使用条件和移除申请](https://github.com/loie-ui/loie-ui-packs#licenses)与代码许可分开。

## 在本机试用

克隆仓库后，可在本地构建组件和文档。使用 Node.js 22.12 或更新的兼容版本。

```sh
npm ci
npm run build
npm run preview:offline
npm run pack:local
```

打开 `artifacts/preview/index.html`。右下角的小白瓷使用标准版半身动作。点击打招呼，拖动可换边，点减号收起，点蝴蝶结唤回。进入联动区时，角落桌宠先让位。

点「试试桌宠联动」。聚焦演示密码框，小白瓷会捂眼。试着空提交一次，再写一条灵感并添加。切换配色时草稿仍然保留。也可以运行 `npm run dev`。从模板中选择提示词实验室、项目看板、日程、素材库或模型用量分析，下载源文件和样式。模板的模型响应与数据均为本地演示。

## 接入已有工程

在 React 18.2 或 19 应用里使用同一版本的包。

```sh
npm install @loie-ui/themes@1.0.0 @loie-ui/react@1.0.0
```

将所需的 tgz 文件从 `artifacts/` 复制到已有的 React 18.2 或 19 工程里。先装主题和控件，再按需选择扩展。

```sh
npm install ./loie-ui-themes-1.0.0.tgz ./loie-ui-react-1.0.0.tgz
```

```tsx
import { Button, ThemeProvider } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function App() {
  return (
    <ThemeProvider theme="neutral" locale="zh-CN">
      <Button variant="primary">开始使用</Button>
    </ThemeProvider>
  )
}
```

| 包 | 用途 |
| --- | --- |
| [@loie-ui/react](packages/ui/README.md) | 交互、状态、可访问性、类型、图标和版本匹配的 AI 清单 |
| [@loie-ui/themes](packages/themes/README.md) | 中性外观、配色、局部主题、明暗模式与样式 |
| [@loie-ui/markdown](packages/markdown/README.md) | 增量 Markdown 和打字机回显 |
| [@loie-ui/charts](packages/charts/README.md) | 8 种 ECharts 图表与 6 套风格 |
| [@loie-ui/characters](packages/characters/README.md) | 独立读取和校验 .aur，安装、存储、回退 |
| [@loie-ui/wardrobe](packages/wardrobe/README.md) | 预览和混搭外观，确认后才应用 |

## 交给编码助手

[Loie UI Skill](skills/loie-ui/SKILL.md) 会根据任务选择对应的签名和示例。也可以打开离线站点的「AI 开发」，选择换装、聊天或表格，复制给编码助手。组件本身不会调用模型，业务请求和权限由应用控制。

例如，给已有页面加换装入口时，可以直接描述想保留的行为。

> 请用 Loie UI 给这个页面加一个角色选择入口。先预览，确认后换装，也要能恢复。保留我已经填好的表单，在窄屏检查桌宠有没有盖住按钮。

在已安装的 `@loie-ui/react/ai` 目录中，可以从 [角色选择](packages/ui/ai/examples/pack-switcher.tsx) 或 [流式问答和选项](packages/ui/ai/examples/stream-and-choose.tsx) 开始。找其他组件时先看 `context.json` 和对应的中文指南。对照原有业务测试输入、取消、重试和移动端触控。

## 外观与作品

官网展示 Loie UI 看板娘小白瓷，附标准版和 Q 版联动示例。另有 11 位桌宠的[录屏演示](https://loie-ui.github.io/loie-ui/#/welcome/companions)，每位 8 秒。点头像可直接跳转。视频中的角色不一定有可下载的角色包，详见[来源与使用范围](NOTICE.md#companions)。立绘与动作只随网站提供。应用安装组件包后，默认使用轻量的 CSS 桌宠。可在本机导入自己有权使用的 `.aur` 文件，或者先试暖阳、松林和蓝港三种配色。配套数据仓库名为 `loie-ui-packs`，见[查找与校验](docs/character-pick.md)。

### 给自己生成离线试用页

完成本地构建后，准备一份有权使用的角色包。运行下面的命令，把文件路径替换成你的路径。

```sh
npm run preview:personal -- "/path/to/companion.aur"
```

打开 `artifacts/personal-previews/personal/index.html`，点「角色包」预览。工具会把原文件放进该页面，打开页面不会自动安装。再次生成时加 `--name my-second-look` 可保留上一份。个人预览独立于 `artifacts/preview` 和 `dist`。请勿将个人目录发布或部署。

自有软件及配套使用文档采用 [MIT](LICENSE)。小白瓷可按[美术许可](XIAOBAICI-LICENSE.md)集成进收费产品或免费分享署名二创，单独售卖须另获许可。外部作品和依赖的范围见 [NOTICE](NOTICE.md)。[参与贡献](CONTRIBUTING.md) · [安全反馈（公开 Issue）](SECURITY.md)
