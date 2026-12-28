# 接入与复核 / Host guide

把完整的 aurelia-theme 目录放进项目中，保留 scripts 下的文件。Claude Code、Codex、Cursor、WorkBuddy 若支持项目技能，可以按对应宿主的技能发现方式引用。没有技能入口时，把下列文字交给具备本地文件和终端能力的编码助手，路径按实际位置填写。不要复制到全局目录。没有授权时不要上传本机参考素材。

> 请先读 ./skills/aurelia-theme/SKILL.md，按该技能为当前项目制作原创的“夜行列车”主题，深蓝、琥珀、压印车票和短促光轨。生成日夜两套配色、徽章、光标和控件，默认走无生图模式。运行 review 核对明暗色对与圆角，处理后再运行 check 和 sync，并给出实际预览和未通过项。不要改其他主题。

Keep the entire folder together. In any coding host with local file and terminal access, ask the agent to read the SKILL.md path explicitly if it is not discovered automatically. The script uses Node built-ins. It has no login, network or installer. The output application needs Loie UI with ThemeProvider pack support.

## 两种项目

选参数前读[范围与取值理由](references/parameters.md)，交付前按[尺寸、遮挡和交互检查](references/interaction.md)复核。下面示例中的 `FluidCursor` 是可选项，低干扰工作台可同时省略它的导入与挂载。将 `trail` 的火花数设为零仍会显示指针。

- Loie UI 源码仓库内运行时，新增主题源在 theme-packs 下。sync 会汇总所有本地扩展，生成主题注册表、样式和横幅。指定 id 的作用是确保目标存在。任一包不合规都不会进入写入阶段。
- 已有 React 工程中运行时，在所有命令末尾加 --app。生成目录为 aurelia-themes/<id>/generated。将下面的示例放到实际应用里，使用相对路径适配你的文件布局。

```tsx
import { ThemeProvider, Button, ElementSeal, FluidCursor } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'
import pack from './aurelia-themes/night-rail/generated/theme'
import './aurelia-themes/night-rail/generated/style.css'

export function Example() {
  return (
    <ThemeProvider pack={pack} mode="system" locale="zh-CN">
      <FluidCursor />
      <ElementSeal />
      <Button variant="primary">出发</Button>
    </ThemeProvider>
  )
}
```

## 选择器和边界

| 部位 | 项目选择器 | 核对内容 |
| --- | --- | --- |
| 普通主操作 | `:scope .au-button.au-primary[data-tone='default']:not(.au-icon-only)` | 保留点击范围与焦点，避开图标和文字 |
| 输入与搜索 | `.au-input`、`.au-inline-input` | 不覆盖单选箭头的背景图和尾部留白 |
| 表格和菜单 | `.au-table-row[data-selected] td:first-child`、`.au-pick-popup [role='option'][aria-selected='true']` | 保留选中、当前编辑和焦点区别 |
| 开关 | `.au-switch:checked::before` | RTL 状态和值同步 |
| 挂签 | `.au-charm svg` | 宿主绘制 charm 后在中心覆盖 glyph。给中心留空间，避免挡住关闭按钮 |
| 动效 | `--au-glide`、`--au-sway`、`--au-mark-tilt` | 遵守减少动态效果，用控件内图形传达状态 |

## 输出自检

1. 先检查现有仓库的类型和基线错误。独立会话若复制了并行开发的中间快照，先核实错误归属，不要通过删除测试或排除文件解决。
2. 不接生图时，横幅以同一山湖邮车构图生成。风格变化来自前景纹章、配色和光效。需要独立全新构图时使用成对的 PNG。生成器校验颜色和路径语法，不证明布局和画面合格。
3. 源码模式运行 npm run build、npm run preview:offline，然后 node tests/site/theme-studio.mjs <id>。在 320、375、1152、1200、1260、1280、1440 像素检查两种语言的页头。对照三档尺寸、焦点、方向键、长标题、挂签与弹层。使用浏览器的 reduced motion 模拟，避免修改用户系统设置。
4. 这是一套可信本地设计脚本。不要执行陌生人发来的 JS、安装脚本或未经审查的 CSS。站点横幅和角色素材在公开分享前还需单独核实权利。
