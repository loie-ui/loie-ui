# 把角色色放到适合阅读的位置 / Readability

**先让人看清任务，再让人认出风格。** 取色时先分清哪些色用于长时间阅读，哪些只作为小面积装饰。把参考图的天空、眼睛或金属反光直接用作整页底色，容易损失文字层次。先做一块正文、一行表格、一条错误和一个主按钮，再扩展整套主题。

## 1. 如何选明暗值

| 用途 | 浅色模式 | 深色模式 |
| --- | --- | --- |
| 页面与面板 | 大面积用低饱和的亮底。正文用深墨色，面板和页面可略有明暗差 | 先选带少许色相的暗底，抬高一层面板亮度，正文用偏亮的字。避免依赖黑色阴影区分层级 |
| 正文、表头、消息 | 文字亮度低于背景，主要信息颜色稳定。辅助信息仍能读清 | 文字亮度高于背景。长文可先用柔白，验证实际对比度。避免把亮底色简单反相 |
| 主按钮、选中、错误 | 深色实心按钮通常配亮字。浅色选中底可配深字 | 亮色主按钮通常配深字。深色错误底可配明亮的浅红文字。局部看实际底色，不强制全页统一字色 |
| 角色特征 | 鲜艳色集中给徽章、图标或主操作，正文附近使用低饱和同色系 | 亮点减小面积，少用强光晕。保留焦点环与错误的辨识度，状态总有文字或图形辅助 |

项目参考了 [IBM Carbon 的分层与语义色](https://carbondesignsystem.com/elements/color/overview/)和 [Vercel Web Interface Guidelines 的焦点、深色与动效检查](https://github.com/vercel-labs/web-interface-guidelines/blob/main/command.md)。深浅模式的明暗方向是本项目对正文的选择。纯黑纯白在高对比需求下可以有用，不做一律禁止。

## 2. 机器检查

执行 `node <skill>/scripts/theme.mjs review <id>`，普通消费应用追加 `--app`。它只读该主题的 `theme.json`，报告 `scope: palette-only`。不读 CSS 和图片，不联网，不改文件。使用受信作者源。形状或字段类型错误先修正，不能把陌生输入当作主题源。

每个模式检查 16 对不透明纯色。`text / muted / success / danger` 分别对 `bg / surface / soft` 共 12 对，加 `on-primary / primary` 一对，都要求至少 4.5∶1。`focus` 分别对三种底色至少 3∶1。双模式共 32 对。正文与辅助字在页面和面板上的相对亮度还要符合上节方向。**不要先四舍五入再判断。** [W3C 普通文字对比度](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [非文字对比度适用范围](https://www.w3.org/TR/WCAG22/#non-text-contrast)

| 退出码或诊断 | 如何处理 |
| --- | --- |
| 0 · `pass` | 纯色色对与本轮建议值无告警，继续运行 `check` 和页面验证 |
| 1 · `LOW_CONTRAST` | 看 `checks` 中对应模式和色对的原始数值，优先调整前景或底色亮度。单纯改色相不保证可读 |
| 1 · `MODE_POLARITY` | 检查是否把两套图层填反，确认为浅底深字或深底亮字。不要仅把整个主题取反 |
| 1 · 源格式错误 | 修复缺键、非法值或无效 ID，再次运行。此时可能只有错误输出 |
| 2 · `RED_BLUE_TEXT` | 即使比值过线，正文也应换用中性墨色或浅色，鲜艳红蓝分开用。错误提示保留图标与文字 |
| 2 · `RADIUS_RANGE / RADIUS_DRIFT` | 看[圆角与形状](parameters.md)。确认两种模式一致，收敛极值或记录理由并做实物验证。不要改写旧包 |

既有错误又有提醒时退出码为 1。`check` 与 `sync` 保持原有的源格式和五组对比度检查。新增 `review` 是独立创作复核，不能替代它们。长段正文与账表关键数字建议争取 7∶1，服务有阅读需求的人群。这是增强目标，参考 [WCAG 1.4.6](https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced.html)。

## 3. 数值过关仍可能刺眼

| 文字 / 背景 | 对比度约值 | 处理建议 |
| --- | --- | --- |
| `#000000 / #000000` | 1.00∶1 | 拒绝，暗色面板改用亮字 |
| `#777777 / #FFFFFF` | 4.48∶1 | 低于 4.5，别把小字再降透明度 |
| `#FF0000 / #0000FF` | 2.15∶1 | 阅读困难，移开强烈的色相对撞 |
| `#FF3030 / #00005A` | 4.98∶1 | 亮度差足够，仍触发红蓝视觉风险。保留蓝底，文字改浅色，红色留给小标记 |
| `#281F1D / #FFFBF3` 与 `#FEF5ED / #281F1D` | 15.60 和 14.95∶1 | 适合作为暖纸与深木色的正文起点，继续在实际场景看层级与舒适度 |

部分读者在鲜艳红蓝相邻时会感觉颜色位于不同深度。[南佛罗里达大学的可读性说明](https://www.usf.edu/innovative-education/news/2021/accessibility-and-design-why-color-matters.aspx) 本工具的提醒是窄范围经验规则，只检查文字色对中两色的 HSV 饱和度均 ≥ 72%、8 位通道最大差均 ≥ 80、色相一个在红区 345°–15°、另一个在蓝区 210°–255° 的情况。它不属于 WCAG 合规判定，也不能识别所有不适组合。必要时降低饱和度，扩大中性色区域，把两种鲜色隔开。

## 4. 人在浏览器里还要看

1. 在浅、深、跟随系统模式分别打开表格、表单和消息流。检查普通、悬浮、按下、关闭、等待、选中、禁用、错误、焦点、链接、占位文字、代码高亮、引用和选区。低对比禁用状态虽有规范例外，仍要能理解为什么不可用。
2. 按最终背景核算，含祖先透明度、半透明蒙层、渐变、背景图和状态叠加。图片上文字看**文字实际覆盖区域内最差的背景**。不能确定时给文字加稳定实底或让文字与图片分区，重新测。不要拿抗锯齿边缘像素当设计前景。
3. 模拟色觉差异和系统强制颜色，检查成功、错误、待处理和 AI 工具审批离开彩色仍可辨认。不要覆盖系统高对比偏好。看中英文长段正文、200% 文字缩放、320px 回流，确认没有裁切或挡住主操作。见[操作等价检查](interaction.md)。
4. 报告具体模式、控件、状态、前景、最终底色、比值、调整与未测项。不同明暗模式不能互相抵消。纯色通过不能写成整页合规。

## English quick reference

Use dark body text on light surfaces and light text on dark surfaces. Evaluate buttons against their local fill. Reserve saturated pairs for small accents and communicate meaning with a label or icon too. Run `review <id>` before `check` and `sync`. Exit 0 means the 32 opaque color pairs and the extra heuristics passed, 1 means a hard error, 2 requests manual review. Do not round ratios before comparing. Check the actual state, image, overlay, focus, selected row and final computed colors in a browser. An automated palette result does not certify page accessibility.
