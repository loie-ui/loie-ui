# Loie UI

**不做千篇一律，做你自己喜欢的组件库。**

[在线体验](https://loie-ui.github.io/loie-ui/) · [看角色切换](https://loie-ui.github.io/loie-ui/#/welcome/switch) · [组件文档](https://loie-ui.github.io/loie-ui/#/components) · [应用模板](https://loie-ui.github.io/loie-ui/#/templates) · [角色包](https://github.com/loie-ui/loie-ui-packs) · [11 位桌宠轮播](https://loie-ui.github.io/loie-ui/#/welcome/companions) · [English](README.en.md)

Loie UI 是一套面向开发者和 AI 编码助手的 React 组件库。用同一套表格、表单和对话组件搭页面，换个角色包就能换配色和桌宠。切换外观时，写到一半的草稿和勾选的任务还在。

<a href="https://loie-ui.github.io/loie-ui/"><picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/reactions-zh-CN.webp">
  <img alt="小白瓷在密码框聚焦时捂眼、空提交时提醒，添加成功后庆祝，随后切换为标准版" src="docs/previews/reactions-zh-CN.gif" width="100%">
</picture></a>

在[官网](https://loie-ui.github.io/loie-ui/)点「试试桌宠联动」。聚焦只读密码框，小白瓷会捂眼。空着提交，她会提醒你。写下一条安排再添加，她就会庆祝。

## 快速安装

已有 React 18.2 或 19 项目时，先安装组件和主题两个包。

```sh
npm install @loie-ui/react@1.0.0 @loie-ui/themes@1.0.0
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

基础安装包含 124 个组件。要用图表、流式 Markdown 或角色包，按需引入对应的扩展。桌宠立绘和动作不随 npm 包下载。

## 看看工单助手怎么工作

在[工单助手](https://loie-ui.github.io/loie-ui/#/templates/copilot)中，先写一条草稿，再点「建议如何排查？」。回复逐段出现，引用和下一步选项跟在正文后。选择「帮我拟一份回复」，原来的草稿仍留在输入框。示例使用本地模拟数据，无需 API 密钥。

<a href="https://loie-ui.github.io/loie-ui/#/templates/copilot"><picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/copilot-zh-CN.webp">
  <img alt="工单助手逐步给出排查步骤和引用，用户选择拟写回复，输入框中的草稿保持不变" src="docs/previews/copilot-zh-CN.gif" width="100%">
</picture></a>

## 从实际页面开始

点图片进入对应的模板。全部 [12 套应用模板](https://loie-ui.github.io/loie-ui/#/templates) 都提供源码和样式，也可以在模板页复制给 AI 的接入说明。

| <a href="https://loie-ui.github.io/loie-ui/#/templates/kanban"><picture><source media="(prefers-color-scheme: dark)" srcset="site/public/template-previews/kanban-zh-CN-dark.webp"><img alt="项目看板" src="site/public/template-previews/kanban-zh-CN-light.webp" width="460"></picture></a><br>[项目看板](https://loie-ui.github.io/loie-ui/#/templates/kanban) | <a href="https://loie-ui.github.io/loie-ui/#/templates/analytics"><picture><source media="(prefers-color-scheme: dark)" srcset="site/public/template-previews/analytics-zh-CN-dark.webp"><img alt="模型用量分析" src="site/public/template-previews/analytics-zh-CN-light.webp" width="460"></picture></a><br>[模型用量分析](https://loie-ui.github.io/loie-ui/#/templates/analytics) |
| :---: | :---: |
| <a href="https://loie-ui.github.io/loie-ui/#/templates/playground"><picture><source media="(prefers-color-scheme: dark)" srcset="site/public/template-previews/playground-zh-CN-dark.webp"><img alt="提示词实验室" src="site/public/template-previews/playground-zh-CN-light.webp" width="460"></picture></a><br>[提示词实验室](https://loie-ui.github.io/loie-ui/#/templates/playground) | <a href="https://loie-ui.github.io/loie-ui/#/templates/inventory"><picture><source media="(prefers-color-scheme: dark)" srcset="site/public/template-previews/inventory-zh-CN-dark.webp"><img alt="库存管理" src="site/public/template-previews/inventory-zh-CN-light.webp" width="460"></picture></a><br>[库存管理](https://loie-ui.github.io/loie-ui/#/templates/inventory) |

[查看模板清单](site/template-index.ts) · [体验 8 种 ECharts 图表](https://loie-ui.github.io/loie-ui/#/charts) · [图表文档](packages/charts/README.md)

## 交给编码助手

[Loie UI Skill](skills/loie-ui/SKILL.md) 会根据任务选择对应的签名和示例。也可以打开离线站点的「AI 开发」，选择换装、聊天或表格，复制给编码助手。组件本身不会调用模型，业务请求和权限由应用控制。

例如，给已有页面加换装入口时，可以直接描述想保留的行为。

> 请用 Loie UI 给这个页面加一个角色选择入口。先预览，确认后换装，也要能恢复。保留我已经填好的表单，在窄屏检查桌宠有没有盖住按钮。

在已安装的 `@loie-ui/react/ai` 目录中，可以从 [角色选择](packages/ui/ai/examples/pack-switcher.tsx) 或 [流式问答和选项](packages/ui/ai/examples/stream-and-choose.tsx) 开始。找其他组件时先看 `context.json` 和对应的中文指南。对照原有业务测试输入、取消、重试和移动端触控。

## 软件包与开发资料

| 包 | 用途 |
| --- | --- |
| [@loie-ui/react](packages/ui/README.md) | 交互、状态、可访问性、类型、图标和版本匹配的 AI 清单 |
| [@loie-ui/themes](packages/themes/README.md) | 中性外观、配色、局部主题、明暗模式与样式 |
| [@loie-ui/markdown](packages/markdown/README.md) | 增量 Markdown 和打字机回显 |
| [@loie-ui/charts](packages/charts/README.md) | 8 种 ECharts 图表与 6 套风格 |
| [@loie-ui/characters](packages/characters/README.md) | 独立读取和校验 .aur，安装、存储、回退 |
| [@loie-ui/wardrobe](packages/wardrobe/README.md) | 预览和混搭外观，确认后才应用 |

[组件索引](packages/ui/ai/llms.txt) · [AI 开发指南](https://loie-ui.github.io/loie-ui/#/ai) · [版本说明](CHANGELOG.md) · [GitHub Pages](docs/github-pages.md)

## 在本机试用

克隆仓库后，可在本地构建组件和文档。使用 Node.js 22.12 或更新的兼容版本。

```sh
npm ci
npm run build
npm run preview:offline
npm run pack:local
```

打开 `artifacts/preview/index.html`。右下角的小白瓷使用标准版半身动作。点击打招呼，拖动可换边，点减号收起，点蝴蝶结唤回。进入联动区时，角落桌宠先让位。

也可以运行 `npm run dev`。从模板中选择提示词实验室、项目看板、日程、素材库或模型用量分析，下载源文件和样式。模板的模型响应与数据均为本地演示。

如果要验证本地构建或离线安装，将 `artifacts/` 里的两个 TGZ 复制到目标项目，改用下面的命令。已经从 npm 安装的项目可跳过。

```sh
npm install ./loie-ui-themes-1.0.0.tgz ./loie-ui-react-1.0.0.tgz
```

## 外观与作品

在[官网](https://loie-ui.github.io/loie-ui/)点小白瓷、流萤、绫华、甘雨或 DeepSeek 的头像，配色、首页立绘和右下角桌宠会一起切换。点「全部」按名字和作品选其他角色。24 位角色共有 25 套造型，11 套有动作，14 套为静态立绘。已关闭或固定桌宠时，继续保留你的选择。

想带到自己的应用里，在「角色包 → 精选目录」选半身或全身，点「预览」再安装。也可以从[角色仓](https://github.com/loie-ui/loie-ui-packs)下载 .aur，用「本地试用」导入。官网试用不会替你安装角色或授权文件播放。小白瓷和 DeepSeek 另有[完整半身高清图集](https://github.com/loie-ui/loie-ui-packs/releases/tag/v1.1.0)，应用需按包内示例接入。

[切换实录](https://loie-ui.github.io/loie-ui/#/welcome/switch)和 [11 位桌宠的动作轮播](https://loie-ui.github.io/loie-ui/#/welcome/companions)也可单独观看。组件包只带轻量 CSS 桌宠。官网的同人改绘仅供非商业使用。部署自己的站点前请先阅读[来源与使用范围](NOTICE.md#companions)。[查找与校验角色包](docs/character-pick.md)

### 给自己生成离线试用页

完成本地构建后，准备一份有权使用的角色包。运行下面的命令，把文件路径替换成你的路径。

```sh
npm run preview:personal -- "/path/to/companion.aur"
```

打开 `artifacts/personal-previews/personal/index.html`，点「角色包」预览。工具会把原文件放进该页面，打开页面不会自动安装。再次生成时加 `--name my-second-look` 可保留上一份。个人预览独立于 `artifacts/preview` 和 `dist`。请勿将个人目录发布或部署。

角色包的[来源、许可与移除申请](https://github.com/loie-ui/loie-ui-packs#licenses)按作品分别管理。自有软件及配套使用文档采用 [MIT](LICENSE)。小白瓷可按[美术许可](XIAOBAICI-LICENSE.md)集成进收费产品或免费分享署名二创，单独售卖须另获许可。外部作品和依赖的范围见 [NOTICE](NOTICE.md)。[参与贡献](CONTRIBUTING.md) · [安全反馈（公开 Issue）](SECURITY.md)
