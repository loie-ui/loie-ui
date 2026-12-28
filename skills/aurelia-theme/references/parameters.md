# 从参考到参数 / From a reference to usable controls

适用版本为 Loie UI 1.0.0 的本地主题源。写入 [sample.json 对应的字段](../scripts/sample.json)前，先确定使用场景、两三个可见线索和用户想要的感觉。**性格帮助选值，组件决定怎么显示，校验器决定能否接收。** 这些词无需写进 JSON。

## 1. 先解释选择 / Choose with reasons

| 用户给的线索 | 建议基础圆角 | 轨迹示例 [毫秒, 弯曲, 火花数] | 放在控件上怎样看 |
| --- | --- | --- | --- |
| 石刻、印章、沉稳、有秩序 | 2–5px | `[115,0,1]` | 卡片窄双线，主按钮切角，选中行左侧短线。快速收住 |
| 金属笔、轻快利落、精确 | 6–9px | `[125,-2,1]` | 按钮有干净折线，输入框细边，表格分组只用短标记 |
| 木桌、纸张、亲切、平静 | 10–13px | `[150,1.5,1]` | 卡片和输入框柔和，主操作像纸签，保存时轻亮一次 |
| 柔软布料、漂浮、温和舒展 | 14–17px | `[175,3,2]` | 卡片更圆，饰物小幅摆动，长消息保持平整 |
| 圆泡、玩心、活泼热烈 | 18–20px | `[155,4,3]` | 重点按钮偏圆，角饰短弹。只在一处活跃，列表里收敛 |

这些区间是起点。圆角主要表达**轮廓的软硬**，速度表达节奏，弯曲方向呼应线条走向，火花数体现活跃程度。沉稳也可以柔和。若用户要“温柔但高效”，试 14px 配 115ms，别把所有参数一起调大。没有方向时先用 10px 和 `[150,0,1]`，以现有主题的配色为可读性基线。不可从真人面貌、性别、年龄推断性格。

**现场取舍。** 教师说“像午后的榉木教室，批改时别分心”。取木窗直线和道具纸边，圆角 10px，暮色下保留同样轮廓，铜色只给徽章，深墨字放在暖纸上。课堂工作台不挂载桌宠和流光指针。若同一主题给个人手记用，允许启用 `[140,1,1]`。二者共用同一份源，宿主控制开关。无需画出教室或把师生照片打包。

**冲突示例。** 用户想要“每个按钮都像大软糖，圆角 999px，审批页也一样”。提议基础值 18px，圆形图标和胶囊标签沿用控件本身的形状。在小号审批按钮上先检查文字、焦点和危险操作。向用户说明取舍，不能把 999px 移到 `details.css` 绕过限制。

## 2. 哪些今天就会拦截 / What check enforces today

以 [theme.mjs](../scripts/theme.mjs) 的 `check` 为准。下表第三列是创作建议或人工检查。它们没有全部自动执行。

| 字段 | 1.0.0 本地检查 | 选择依据与复核 |
| --- | --- | --- |
| `id`、`labels` | ID 为 2–30 个字符，小写字母开头，后接小写字母、数字、连字符，避开保留名。中英各一个简短非空名称，每个最多 36 个 JS 字符串长度单位，不含尖括号 | 名称简洁，窄屏和英文下都要读得全。不要冒充官方或把身份、路径写进名称 |
| `light`、`dark` | 两套各 14 个固定键。13 个颜色值是 `#RRGGBB`，另有 `radius`。不能增删字段 | 先选 `bg/surface/soft` 区分底、面与选中填充，再定 `text/muted/line`。`primary/on-primary` 给主操作，`gold/accent` 取材质高光，`success/danger/focus` 优先传达结果和位置 |
| `radius` | 两种模式分别接受 `"0px"` 到 `"28px"` 的整数字符串，无负数、小数、百分比或表达式 | **新作通常取 2–20px**。九套现有值在 3–18px。保持明暗几何一致，换色时控件不应变形。超出建议带但仍合法的旧作逐项复核，保留原件 |
| 配色对比度 | 每套 `text/surface`、`text/bg`、`muted/surface`、`on-primary/primary`、`text/soft` 各 ≥ 4.5∶1 | 不足时先调字色或底色的亮度，再考虑换色。实测悬浮、选中、错误、禁用和焦点。避免只用颜色说明结果 |
| `gem` | 三个六位十六进制颜色 | 取同一材质从亮到暗的三个层次。缩小后检查白色图记能否看清 |
| `frame/glyph/charm/nib` | 每段以 `M` 开头，最长 4096，检查命令、参数数量、圆弧标志、参数绝对值 ≤ 512 | 只画几何路径。推荐绝对坐标。坐标参数合规仍可能累计越界，需检查实际外接框。64×64 徽章中图记约居 x=17–47、y=16–46，指针印记在原点附近 5px 内 |
| `effect` | `leaf / feather / ginkgo / crystal / petal / bubble / firefly` 之一 | 选与场景相关的现有图形。和场景不搭时页面可以不展示横幅特效。无需硬塞卡通形象 |
| `trail` | 三个有限数值。寿命 90–210ms，弯曲 −7 到 7，火花为 0–6 的整数。端点可取 | 低干扰界面优先 100–150ms、绝对弯曲 ≤ 2、0–1 颗。手记可稍放宽。0 颗只关闭火花，关闭整个光标由宿主控制 |
| 日夜图 | 同时省略或同时提供 `day.png`、`night.png`。现有检查读取文件头、宽 ≥ 1440、宽高比 2.65–3.25 | 建议约 2160×720。核对来源、裁切、压缩、隐私和真实解码结果。旧脚本没有安全上传所需的总字节和解码上限 |
| `details.css` | 受信源码，检查部分语法和禁用项 | 只调主题作用域内的装饰。禁止盖住操作、改变行高、覆盖焦点、伪装成功或隐藏错误。陌生 CSS 不能交给此工具代审 |

实际验收还要看叠加材质和透明度后的对比度。普通正文以 4.5∶1 为目标，识别操作所需的非文字边界和状态标记以相邻颜色 3∶1 为目标，适用条件与例外见 [WCAG 2.2 正文对比度](https://www.w3.org/TR/WCAG22/#contrast-minimum)、[非文本对比度](https://www.w3.org/TR/WCAG22/#non-text-contrast)和[色彩使用](https://www.w3.org/TR/WCAG22/#use-of-color)。通过上表五对颜色检查不代表整页符合标准。

## 3. 如何判断越界 / Bounds and fallbacks

对新作品先运行单包 [review 可读性检查](readability.md)。它还会提醒两种模式圆角不同、超出创作建议带和红蓝文字等问题。原有 check 的硬约束仍然保留。

- 草拟时可以提出替代值，说明原请求、限制、建议和视觉代价。把说明写在交付记录中。数值缺单位、非数、颜色格式不符或越出硬范围时修正源并重跑 `check`。不要静默改写用户现有包。
- 合法值也要看实物。对普通矩形控件，**试验性评审上限**为 `min(基础圆角, floor(短边 × 0.4))`，取 CSS 像素。18px 基础值放在短边 32px 的按钮上可试 12px，短边 80px 的卡片可保留 18px。此公式用于设计复核，当前组件没有统一执行。圆形头像、单选点、胶囊和结构性表格单元格遵循组件几何。不要为此加布局测量循环。
- 本地 `theme.json` 分别写 `light.radius` 与 `dark.radius`，例如 `"10px"`。要导出为共享的 `.aur` 时，两种模式使用相同的 2–20px 整数值，导出器会映射为 `appearance.radiusPx`。不要在本地主题源中加这个字段、脚本、URL 或桌宠动作。导出的配色只能携带预设图形选项，不附带本地 CSS、绘图路径或模板 SVG。导入别人分享的 `.aur` 时使用角色包读取器。
- 交付时简记四件事。给出“木桌纸签 → 10px → 焦点内外留白可见 → 已查小号和暗色”这样的依据。没有实测就写“待测”。切换主题前留一个未发送的草稿，确认长标签、焦点和内容都还在。

## English authoring notes

Derive softness from visible geometry or an explicit mood, tempo from the task and energy from motion. Do not infer personality from a real person's appearance. The five rows above move from cut stone to soft round shapes. For a calm, efficient desk, try a 10px radius and a trail of `[140,1,1]`. A host may skip the banner, pointer overlay and pet. No portrait, image generator or network is required.

For new work try 2–20px, with matching geometry in both modes. The current local checker still accepts 0–28px integer strings. Ordinary rectangular controls can use 40% of the short side as a review cap. This is a design heuristic. Preserve the built-in geometry of circles, pills and table cells. Keep movement away from the target. Check the five color pairs above in both modes and review focus and selection on the rendered background. Explain adjustments, preserve the original and report untested states. Local CSS and vector paths require human review. For portable .aur export, use the same 2–20px integer radius in both local palettes. The exporter maps these CSS pixel strings to appearance.radiusPx. Keep CSS and custom paths in the authoring project. Only the character reader accepts external .aur files.
