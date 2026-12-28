# 尺寸、遮挡与操作等价 / Interaction checks

用同一份虚构数据、同一组控件，分别在默认外观、候选外观和撤销后完成同一个任务。**换包不能改变哪些操作可用、谁收到输入、提交了什么、提交几次。** 把一个能勾选和保存的工作台拿来试，比只看封面更有效。此表是创作与验收指南，`theme.mjs check` 不运行浏览器。

## 1. 什么大小由谁决定

| 项目 | 1.0.0 的参照值或检查方法 | 角色包的边界 |
| --- | --- | --- |
| 普通按钮 | 小、中、大默认最小高度 31 / 40 / 52 CSS px。逐项核对可点范围，文字换行可撑高 | 只能在内部留白画纹理和圆角。别靠缩放整颗按钮、负边距或改变边框厚度实现悬浮 |
| 常规输入框 | 基础高度变量 34 / 42 / 50，基础字号 13 / 15 / 17。粗指针下部分输入至少 44px 高、16px 字 | 使用最终计算值。不要修改 `--au-field-h`、字号、字距、行高和宿主尺寸来塞下装饰 |
| 选择与清空 | 常规单选箭头 16px，距逻辑末边 14px，末端内边距 44px。有清空按钮的对应选择框保留 68px。RTL 左右互换 | 箭头、清空和选项文字各有位置。不要用 `background` 简写抹掉控件图标。长值截断时仍能确认完整选择，窄屏展开不能被卡片剪掉 |
| 表格 | 虚拟行默认 32 / 40 / 52，普通行默认 38 / 48 / 60。调用方传入的有效 `rowHeight` 优先 | 不覆盖行高、列宽、粘性定位、滚动或层级。选中纹理用不挤占布局的内阴影等方式。首行、中段、末行实测 |
| 挂件与徽章 | 装饰在预留区域内，先量标题、操作和内边距。没有可用空间就缩小、移入自己的行或隐藏 | 纯装饰无 Tab 焦点，不参与读屏和鼠标命中，建议 `pointer-events: none`。即使点击能穿透，遮住文字也算失败 |
| 弹层与桌宠 | 控制区域、贴边、安全区、软键盘和层级由宿主及引擎维护 | 桌宠只在自己的操作区域收事件。出现弹窗、输入法、菜单、移动端底栏时避让或收起。不得通过提升全局层级抢处理权 |
| 悬浮与轨迹 | 基础样式中短反馈 115ms、滑动 195ms。局部创作建议滑动 140–250ms，挂件摆幅绝对值 ≤ 14°，标记转角绝对值 ≤ 12° | 建议值不属于 JSON 字段。只动装饰，按钮位置、有效面积、文字和焦点保持不动。减少动效时无持续装饰运动 |

表内数字只用于识别变化，遇到新版本先读实际组件与宿主覆盖。新作优先为操作预留 24×24 CSS px，触控主操作尽量做到 44×44。小图标与可点击面积分别测量，规范还定义了间距、等效控件、行内文本等例外。[W3C 指针目标尺寸](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)

## 2. 一次试穿怎么做

1. **准备基线。** 用一个真实组件页面，留一条未发出的消息，选择两行，滚到中段，打开抽屉内的确认框。记录角色、可访问名称、选中键、焦点、行高、滚动锚点和业务回调次数。使用测试数据与模拟服务，不发真实消息或审批。
2. **原位换包。** 通过受控测试宿主更改外观，保留原组件树。不要以主题 ID 为 React key。未经交互，提交、查询、发送、重试、审批回调增量均为 0。程序化切换时焦点不丢，使用可见切换器时按它的正常焦点规则返回。
3. **找遮挡。** 滚动到可操作区域，定位保存、取消、关闭、清空、下拉、审批与最后一列操作。测中心及左右内侧点（宽度 25%、50%、75%，高度 50%），再抽查上下内侧。命中应落在控件、合法子元素或关联标签。避开圆角透明区。使用真实指针点击和键盘确认，观察业务结果。禁止强制点击、直接调用事件处理器或先移除遮挡再判通过。
4. **查可见性。** 在普通、悬浮中、聚焦、禁用、等待、错误、成功、选中状态看文字和图标。半透明装饰、渐变、裁剪和图片都可能覆盖内容。比较截图和计算样式，尤其是焦点圈、选项菜单、窗体底栏、滚动条和复制按钮。见[可读性](readability.md)。
5. **做一次真实任务。** Esc 只退最上层，焦点回到可用入口。清空不误开下拉，滚动不穿到背景。输入法选词不误发。保存只触发一次，禁用不触发。关掉桌宠后也能看到业务错误。切换到其他主题再切回，草稿、选中状态和滚动锚点保留。
6. **检查混搭与释放。** 把候选主题分别放在顶层、另一主题内部、弹层和与不同桌宠组合的页面。复核 `Sender` 圆角、描边和 `DialogueBox` 标题分隔线有稳定默认值。同一时刻不重复挂光标。离屏、隐藏、收起、卸载后检查监听器、计时器、帧循环和资源释放。

优先做 320px 窄屏、常规桌面、英文长标题和三档尺寸。再查 375 / 768 / 1152 / 1200 / 1260 / 1280 / 1440、RTL、昼夜、触控、键盘、强制颜色、减少动效和浏览器文字放大 200%。页面不出现意料外横滚，宽表可在自己的容器内双向滚动。检查键盘焦点时本项目要求关键动作和焦点提示完整可见。标准的适用条件见 [WCAG 重排](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)、[文字缩放](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html)、[焦点不被遮挡](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html)。

## 3. 发现问题怎么收尾

- **候选包引起**。先移除或收窄那块装饰，保留基座的尺寸和语义，再复测原用例。禁止隐藏错误、缩小文字、禁用焦点或改业务回调来迁就美术。
- **默认包也存在**。记录基座问题、版本和最小复现。避免把问题伪装成这个角色的专属 CSS 修复。
- **证据不够**。测试选择器误命中、控件被替换、只看静态图或未启浏览器，结论分别标注“误判待复核”或“未测”。业务不能完成时不推荐应用。
- **交付记录**。列出版本、分辨率、语言、主题、尺寸、步骤、期望和实际结果、证据与未测项。控制命中和视觉遮挡要分别报告。源码目录与普通应用的执行方式见[宿主指南](../HOSTS.md)。

## English checklist

Use the same fixture before, during and after a theme switch. Preserve the host's sizes, hit areas, scroll anchors, row heights, draft, selection and keyboard focus. Switching alone must emit zero business actions. Exercise a real pointer and keyboard, including clear buttons, nested dialogs, confirmations and the last table column. Sample hit targets inside each control and verify visible text separately. Transparent decoration can still obscure labels. Never force a click to prove usability.

Check the three sizes, Chinese and English, both modes, RTL, reduced motion, forced colors, touch, 320px reflow and 200% text resizing. Compare standalone and nested styles. Fix the decoration when the baseline works. Report a base defect separately when both fail. Record untested states. A source check alone cannot prove a working page.
