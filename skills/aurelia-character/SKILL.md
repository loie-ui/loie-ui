---
name: aurelia-character
description: 为 Loie UI 设计本地角色卡、可选桌宠外观和动作图集。适用于从获准使用的参考图、原创人物、真实空间、物件或风格描述制作双语卡片、日夜主题、Q 版与标准版形象及反馈文案。仅处理本地可信创作稿，搭配同级 aurelia-theme，不执行第三方包或安装脚本。
---

# 制作角色卡 / Author a character card

产出是一个受信本地创作目录。基座管理交互与业务，卡片提供可重复使用的视觉与反馈数据。只需给现有项目加颜色时使用同级 [aurelia-theme](../aurelia-theme/SKILL.md)。不要把内部规格、业务数据、模型对话、工具指令、绝对路径或来源证明原件写进包。

## 1. 锁定参考

- 确认用途是个人试作、公开展示还是商用。创作稿默认填 `private-preview`。有明确依据的非商业同方式共享作品也可填 `CC-BY-NC-SA-4.0`，导出时必须署名。核对文件的真实路径，去重，检查画面。用户只给一句话时从任务、形状、光线与材质中建立方向。无需强行增加人物或生图。
- 对指定形象先列出不能丢的识别点，如头发与渐变、眼睛、头饰位置、服装版本和道具。两张图存在镜像时指定以哪张为准。人物设定与作者推断分开写在交接里。不能用相似替身冒充指定人物。无授权不要上传私人资料。
- 性格通过轮廓、反馈节奏和简短语句表达。亲近感可借助共同场景、眼神、问候与轻声鼓励。避免命令、催促、内疚或让人误解系统结果。不要从真人外貌推断性格。

## 2. 生成数据

读[本地格式](references/local-card.md)和[参数与性格](../aurelia-theme/references/parameters.md)。先写一段设计依据，再生成 `card.json` 和 `theme.json`。**不要添加 details.css。** 角色卡场景放在 `media/day.png` 和 `media/dusk.png`，可以是竖图。常规主题工具要求的 day/night 横幅不适用于这里。创作笔记和来源记录放到目录外。确保亮暗两套各自可读，密集工作场景也能去掉人物与发光装饰。对比度、几何与遮挡按[可读性](../aurelia-theme/references/readability.md)和[操作等价](../aurelia-theme/references/interaction.md)复核。

反馈包括招呼、校验失败、暂时不可用、保存成功。文案只表达已发生的事。保存成功只响应宿主确认，不承诺已发送、过审、支付或同步。中英文都要自然简短。需要第二套形态时另写更适合它的语气。卡片文本按普通文字显示，不参与模型指令、权限或工具审批。

## 3. 形象与素材

日景与暮景可取授权图片或各自创作。Q 版应有明确的大头短身比例和简化轮廓。正常版保持原身材比例与衣着。分别制作完整静态透明立绘，不靠缩放同一张图假装两种比例。只给原设定中确有变身的角色准备装甲。对这类角色单独核对轮廓、头盔、胸甲、配色和两个比例对应的立绘。普通角色应省略装甲和变身专属文案。没有适合的素材就记录缺项，保留无人物或仅配色版本。静态图不等于已交付角色动画。

图像必须逐一检查缩略图、透明边、肢体、姿势、衣装与识别点。角色包不附画面脚本、CSS、第三方 SVG、下载地址、字体、程序、压缩包或模型。不要把未审查的陌生目录交给本地工具。

有动作需求时读[动作图集与反馈](references/motion.md)，用 v2 逐比例声明经过检查的动作。没有合适的动作素材时保留静态 v1，不把位移整张立绘称为角色表演。按角色特点选择可选的牵手或提袖，统一锚点按两套比例逐帧检查。静态稿也能移动。桌宠在正常工作时少打扰，收起后只留恢复徽记，用户完全关闭时不自行出现。

想做两种造型各 24 段时，可给每种造型安排 5 个基础动作和 19 个扩展动作。按角色删减即可，声明动作的造型保留 `idle`。每个动作使用一张透明 PNG 图集，文件名和字段见[动作字典](references/motion.md)。在角色预览页选中实际提供的动作点播，再导出并用真实宿主检查一次。兼容旧版时另存一个版本，交接时列清哪些动作未带出。

For an animated card, use local schema 2. A full set of 24 per style combines five basic actions with the 19 named extensions. Keep `idle` for each animated style. Choose only the actions that fit the character. Armor and grip clips are independent options. Preview the PNG sheets, then verify the exported file in the host. For a legacy export, give the file a separate content version and report every omitted clip.

想让角色偶尔整理领结、接花瓣，或在进入密码框时捂眼，可以从[动作字典](references/motion.md)补选 20 个日常动作和 10 个联动动作。每档仍保留基础 `idle`。图集只提供画面，随机顺序、间隔和触发条件由宿主控制。密码场景只使用焦点状态，不读取或记录密码、长度、按键、剪贴板和表单值。先验静态回退，再用模拟数据复核授权、离屏和中断。选择旧版导出时向用户列出省略的动作。

For occasional idle variations or feedback, select from 20 daily actions and 10 reactions in the [action list](references/motion.md). Keep the base `idle`. The host controls timing, random selection and triggers. Password feedback uses focus state only. Never collect values, lengths, keys or clipboard data. Test consent, visibility and interruption with synthetic inputs.

需要更明显的点播动作时，可单选 `hearing` 侧耳倾听、`sidestep` 闪身步，或准备 `routine01` 到 `routine10`。每段只存画面，最多 8 秒。想做 30 秒舞蹈时，为同一比例准备十段各 3 秒的图集，检查相邻舞段的落脚和节拍。宿主根据用户点播串联，创作稿中不要添加 `routine` 键、播放顺序、音频或回调。

For an on-demand performance choose `hearing`, `sidestep` or any of `routine01` through `routine10`. Use ten three-second sheets for a 30-second dance in one style. Check foot placement and timing across cuts. Keep each clip within eight seconds. The host sequences the clips. Leave `routine`, playlists, audio and callbacks out of the draft.

## 4. 检查和交接

`<skill>` 为本文件所在目录。使用本地 Node.js 20.19+。草稿允许还没画完的图。只有完整检查成功，才能称作本地样本完整。

```sh
node <skill>/scripts/check.mjs <folder> --draft
node <skill>/scripts/check.mjs <folder>
```

检查器依赖相邻的 `aurelia-theme/scripts`，两套技能保持同级。报告中的 `theme.minima` 分模式列出各前景色对比度最低的组合。需要跨项目复用时，按[导出说明](references/local-card.md)把已通过的稿件转为独立数据文件。在体积预算里同时计入上一版，多个包一起导入时检查总量。导出前可选 256–512 像素的立绘长边上限，原稿不变。照片、人物和动作分别确认分享范围。需要承接署名许可时保留创作链、出处与改动说明，不能把一个角色的许可推广到整个组件库。完整创作稿还需在真实工作台复核显示、焦点、窄屏、桌宠关闭、切换与结果反馈。报告实际做完的形态、使用的素材、命令、未测项和可用范围。不要借此安装、发布、上传或修改用户的全局设置。
