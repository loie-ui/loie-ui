# 桌宠动作设计 / Companion motion

先确定角色是在安静陪伴、响应用户，还是由用户点播。分别从正常比例和 Q 版的静态剪影开始。定好人物的身高、脚底线、左右配饰、视线、衣装和道具。用独立原画或有权使用的动作片段制作姿势。画面有换装时先核对首尾形态。不得通过反复缩放或扭曲整张人物图冒充肢体动作。

## 动作字典

| 名称 | 触发与播放 | 如何画 |
| --- | --- | --- |
| idle | 该比例声明动作时必需，循环 | 呼吸、眨眼、头发和衣饰轻微跟随，双脚固定。别让待机像连续求关注 |
| hello | 点击或键盘问候，单次 | 眼睛亮起来，抬手，手腕摆动再放下。小尺寸也看得清手掌 |
| saved | 宿主明确报告已保存，单次 | 抱紧信件或点头，收尾回到站姿。缺该动作时可用 hello |
| invalid | 表单校验失败，单次 | 歪头检查、指向纸面或点头提醒。保留控件错误文字和焦点 |
| disabled | 尝试操作禁用控件，单次 | 可稍鼓脸，两前臂在胸前组成清楚的 X，别挡住眼睛。动作不能导致提交 |
| equip | 装甲开关正放或倒放 | 以胸口、徽记或其他稳定点衔接，首尾分别匹配原立绘和装甲。快速反向应从当前帧返回 |
| guard | 装甲待机循环 | 点亮面罩、展开护翼、轻微致意。避免反馈时突然切回常服 |
| sleep | 休眠时只显示最后一帧 | 用闭眼或休息姿态。没有持续帧更新，醒来再恢复待机 |
| lift | 悬浮常服被牵起，按住时循环 | 伸出一只手。锚点对准手指与掌心的接点。让另一只手、衣摆和腿对受力作出回应 |
| tug | 悬浮常服提袖，按住时循环 | 抓点选肩头提起的一小段布料，另一侧肩膀与手自然下垂。手部、脸部和配饰不要互相穿透 |
| peek | 悬浮时拖至任一下角或选择眼睛图标，循环 | 用独立探头姿势。手肘贴齐帧底，头发和手保持遮挡顺序。建议 3∶4 帧且上部留空。按住可直接拖出。点击、回车或 Esc 也可恢复 |

可以增加人物动作幅度，命中区域和旁边的业务控件保持原位。普通待机可从 9–12 帧/秒开始，问候与换装从 14–18 帧/秒开始。按实际原画节奏调整，不能用加速代替动作设计。避免强光闪烁、反复整屏爆闪。浏览器减少动态效果、暂停、休眠、不可见、收起和关闭都应停止不必要的工作。启用动画时也要有静态立绘兜底。

## 19 个可选扩展动作 / Optional actions

下表依照 `REPERTOIRE_ACTIONS` 的固定顺序排列。只用自己画好的名称，不需要填满空位。以每种造型 24 个动作为例，保留 `idle`、`hello`、`saved`、`invalid`、`disabled`，再加下表 19 个动作。只有 `equip` 和 `guard` 依赖装甲。牵手、提袖和趴窗也能各自省略。

| 动作名 | 表演 / Pose |
| --- | --- |
| `typing` | 敲键盘，视线在屏幕和按键之间移动 / Type and glance at the screen |
| `nod` | 点头赞同 / Nod in agreement |
| `bow` | 鞠躬致谢 / Bow to say thanks |
| `heart` | 双手比心 / Make a heart with both hands |
| `peace` | 举手比耶 / Give a peace sign |
| `wink` | 俏皮地眨一只眼 / Wink |
| `think` | 托腮思考 / Pause to think |
| `write` | 拿笔记下几行 / Write a note |
| `read` | 打开书，翻一页 / Read and turn a page |
| `point` | 朝旁边指方向 / Point to one side |
| `send` | 抛出一架纸飞机 / Toss a paper plane |
| `applause` | 拍手鼓励 / Clap |
| `idea` | 恍然大悟，举起食指 / Raise a finger with an idea |
| `surprise` | 惊讶地捂嘴 / Cover the mouth in surprise |
| `headphones` | 轻扶耳机 / Adjust the headphones |
| `stretch` | 伸个懒腰 / Stretch |
| `tea` | 喝一口茶 / Sip tea |
| `yawn` | 揉眼打哈欠 / Yawn |
| `dance` | 跟着节拍跳两步 / Take a few dance steps |

动作名只选画面。`send` 不发送消息，`saved` 不写入数据。点播时仅展示相应反应。自动反馈由宿主决定，输入联动无需读取用户输入内容。创作页分别切换 Q 版、标准版，从当前造型的列表选择已有动作点播。再用导出的文件复验授权、暂停、收起与换装。

## 日常动作与联动 / Idle variations and reactions

日常动作首尾应回到同一档的 `idle`。选择与角色服装、习惯和场景相符的几段即可，不必填满。宿主从实际存在的图集中选择，并决定何时轮换。勿在卡片内加入定时器、播放权重或事件监听。在收起、休眠、离屏或用户未同意播放时保持安静。

Use the same start and end pose as the base `idle`. Pick only gestures that fit the character. The host chooses from available clips. Omit timers, weights and event listeners from the card. Respect minimization, rest, visibility and consent.

下表按 `IDLE_ACTIONS` 编号。The numbers follow the fixed wire order.

| 顺序 | 日常动作 / Idle variation | 顺序 | 日常动作 / Idle variation |
| --- | --- | --- | --- |
| 1 | `ribbon` 整理发饰 / Adjust a ribbon | 11 | `daydream` 出神片刻 / Daydream |
| 2 | `hair` 拢起耳边碎发 / Tuck hair behind the ear | 12 | `drowsy` 困得点头 / Nod off |
| 3 | `tie` 扶正领带 / Straighten a tie | 13 | `shiver` 轻轻打个寒战 / Shiver |
| 4 | `cuffs` 整理袖口 / Smooth the cuffs | 14 | `fan` 给自己扇风 / Fan oneself |
| 5 | `button` 看看纽扣 / Check a button | 15 | `hands` 交握双手活动手腕 / Stretch the wrists |
| 6 | `breeze` 风吹发梢 / Feel a breeze | 16 | `listen` 侧耳听听 / Listen closely |
| 7 | `skyline` 远眺 / Look into the distance | 17 | `petal` 接住花瓣 / Catch a petal |
| 8 | `balance` 单脚站稳 / Balance on one foot | 18 | `bird` 小鸟落到指尖 / Welcome a bird |
| 9 | `sway` 轻轻摇摆 / Sway | 19 | `painting` 给瓷器点花 / Paint porcelain |
| 10 | `shoes` 低头看鞋 / Check shoes | 20 | `bubbles` 吹泡泡 / Blow bubbles |

联动动作按 `REACTION_ACTIONS` 顺序排列。动作表达情绪，操作与结果提示仍由宿主负责。仅向角色提供动作名，不传入字段内容、文件名、消息、错误栈或下载地址。

The following clips use `REACTION_ACTIONS` order. The host performs operations and explains their outcomes. Supply only an action name. Keep field contents, filenames, messages, traces and URLs out of the animation.

| 动作名 | 画面 / Pose |
| --- | --- |
| `password` | 密码框获得焦点时双手捂眼，可从指缝短暂偷瞄，离开后恢复。只用焦点状态，禁止读取密码、长度和按键。Cover the eyes on password focus. Use focus state only, never the value, length or keystrokes. |
| `error` | 拿起叉号牌，轻轻摇头 / Show a cross and shake the head |
| `warning` | 举起三角牌，抬掌示意稍等 / Raise a warning sign and a hand |
| `success` | 举起对勾并点头 / Nod with a check mark |
| `info` | 展示封好的信封 / Offer a sealed envelope |
| `loading` | 翻转沙漏 / Turn an hourglass |
| `empty` | 用放大镜找一找 / Search with a magnifying glass |
| `copied` | 将一张空白卡片变为两张 / Duplicate a blank card |
| `upload` | 托起一朵云 / Lift a cloud |
| `download` | 双手接住文件夹 / Catch a folder |

`idle`、`ribbon`、`password` 即可组成一档最小的日常加联动示例。为这三段使用相同的单帧尺寸。单独演示捂眼时，点播即可，无须输入真实凭据。使用空白道具，不画真实按钮、个人文件或账号信息。每个动作仍只有 `columns`、`rows`、`frames`、`fps` 四个数字。

For a minimal mixed example, use `idle`, `ribbon` and `password` with equal frame dimensions. Preview the gesture without real credentials. Keep props generic and free of personal data. Each local clip still contains only `columns`, `rows`, `frames` and `fps`.

## 点播表演 / On-demand performances

| 动作 / Clip | 画面和衔接 / Poses and transitions |
| --- | --- |
| `hearing` | 侧耳倾听。向前探身，掌心拢在耳边，停一下再回正。与轻微的日常 `listen` 区分。无需录音。 / Lean forward, cup one ear and hold the pose. Make this more expressive than the idle `listen` gesture. No microphone is involved. |
| `sidestep` | 闪身步。屈膝蓄力，侧移重心，落地站稳。两侧留出空余，不移动宿主控件。 / Bend the knees, shift weight sideways and land. Keep the movement inside the frame. |
| `routine01`–`routine10` | 十段独立舞步。编号始终两位，文件示例为 `motion/chibi-routine01.png` 和 `motion/classic-routine10.png`。 / Ten separate dance clips. Always use two digits. |

可以只做某一段，例如 `idle` 和 `routine03`。示例宿主会在同一比例下十段齐全时提供整舞点播。每段按 6 列、3 行、18 帧、6 fps 制作，即每段 3 秒，十段共 30 秒。逐段检查脚底线、肩膀朝向、手势和节奏，上一段的落脚应能接到下一段的起势。结尾回到可自然切入 `idle` 的姿势。舞段之间不要重复停姿，也不要为了凑时长复制静帧。

单段仍不得超过 8 秒。给每个独立段名填写四个数即可。顺序和是否续播由宿主决定，包内不接受 `routine`、`next`、`sequence`、音乐或事件处理器。分别检查单段、整舞、暂停、中断、换比例和关闭。缺段时跳过整舞入口，其他动作仍可用。

Any segment is valid with `idle`. The example host offers a full dance when all ten exist for the same variant. For a 30-second performance, use ten sheets with six columns, three rows, 18 frames and 6 fps each. Match the planted foot, upper body and tempo across cuts. Finish near the idle pose. Each segment still has an eight-second limit. The host controls playback. Exclude `routine`, `next`, `sequence`, music and handlers from the draft. Test pause, interruption, switching styles and missing segments.

## 牵手和提袖要对准哪里

用 240 × 320 作为参考画板。左上角是原点，向右、向下为正。两种比例的 `lift` 都将手掌接点放在 (60, 42)。`tug` 的衣料接点在 Q 版 (64, 128)，正常比例 (82, 96)。优先使用 3∶4 画格。横幅、方幅或其他比例按 (x ÷ 240, y ÷ 320) 分别乘以真实格宽、格高。绘制时保持图格比例，水平居中、底部对齐。例如 256 × 128 的牵手格内接点为 (64, 16.8)。伸手、头顶与鞋底要留出透明边距。检查整段循环的接点偏差，尤其是首尾衔接。不要用逐帧跟随脸部的位置对齐抬起的手。

- 同时提供两种姿态时，默认从画面左半边牵手、右半边提袖。仅提供一种时可在两侧使用。两个动作都能省略。缺少宿主指定的姿态时保持普通拖动。
- 贴边、回落、角度和指针归基座控制。包里没有偏移量、弹簧参数或监听器。按住跨越阈值时先看手是否跟住指针，再检查窗口四边、松手与中途按 Esc。边缘空间不足时，基座会用细线示意握点。
- 佩戴装甲、休眠、暂停或系统降低动效时不表演提起。保留普通移动、方向键和静态回退。完整动作还要测关闭、换肤、按住失焦、第二根手指加入和拖至两个下角。手势取消不得补发一次问候。特别要检查趴窗后从露出的头部或手臂直接拖出，不能先点一下再拖。短距离释放也应脱离原角，向对侧下角拖动仍可停靠。

## 格式及资源

从本地 v1 升级时把 `schemaVersion` 设为 2，新增 `motion` 对象。下面仅示范该字段。至少一个比例有动作，每个声明比例都必须有 idle。可以只有 Q 版播放，正常比例用静态。若有动作，普通立绘仍需成对。装甲动作需要对应装甲立绘。

```json
{
  "motion": {
    "chibi": {
      "idle": {"columns": 8, "rows": 5, "frames": 40, "fps": 10},
      "hello": {"columns": 8, "rows": 5, "frames": 40, "fps": 16},
      "heart": {"columns": 6, "rows": 4, "frames": 24, "fps": 12},
      "peek": {"columns": 6, "rows": 5, "frames": 30, "fps": 9},
      "lift": {"columns": 7, "rows": 4, "frames": 28, "fps": 11},
      "tug": {"columns": 7, "rows": 4, "frames": 28, "fps": 11}
    }
  }
}
```

- 文件名固定为 `motion/<chibi 或 classic>-<动作名>.png`。上例有六张图集，依次为 `chibi-idle.png`、`chibi-hello.png`、`chibi-heart.png`、`chibi-peek.png`、`chibi-lift.png` 和 `chibi-tug.png`。使用普通单帧透明 PNG，每格是一个完整帧，从左到右再向下读。没有单独脚本或 URL。
- 行列各 1–10，2–64 帧，6–24 帧/秒，单段最长 8 秒。最后一行至少有一帧，不用的格子留空。整张宽高能整除列行，每格两边各 32–512，同一比例各动作格宽格高一致。全部图片共用 48 MiB 和 3200 万像素的本地预算。
- 先按整张图集计算像素，未使用的格子也计入本地预算。例如每格 96 × 128 像素，8 列 6 行，两个造型各 24 张图集，共 28,311,552 像素。还要给静态立绘和场景图留空间。便携文件另有 16 MiB 总上限，导出时会在预算内等比缩小每格。
- 包含整舞时，按所有独立片段计算总量。两档各 66 段，其中 56 段各 12 帧，10 个舞段各 18 帧，每帧 80 × 104 时，索引和调色板占 14,312,448 字节。还要留出 896 字节头部、清单和立绘的空间。动作稀少时可优先保证分辨率。缺少某段素材时直接省略，不要填充重复帧。
- 出现毛边、绿边、闪烁、肢体数量变化、动作从中途跳回或字幕遮脸时，先重做该素材或修正对齐。问候不能盖住错误，错误与禁用反馈不读输入内容。检查手指和按钮接近时哪个会收到点击。
- 便携版在可信创作端重新采样，打包每段的调色板和逐帧索引，尺寸与内存上限独立于本地稿。接收端由引擎读帧。默认静态，需要明确开启该版本。安装文件与本机作者稿不能混用。

Use complete illustrated frames, consistent foot positions and a still fallback. Idle and guard loop. A greeting, save, validation or disabled reaction plays once. Equip reverses on exit. Sleep holds the final frame. Drop the floating companion into a bottom corner or choose the eye icon to start peek. Pull straight out of either corner with one press. Tap or press Escape while focused to return without dragging. For the two optional carry loops, use a 240 × 320 artboard. Pin the hand at (60, 42) for lift and the fabric at (64, 128) for chibi tug or (82, 96) for classic tug. For other aspect ratios, scale x by the cell width divided by 240 and y by the cell height divided by 320. The complete cell fits uniformly with its bottom edge centered. In Auto, the left side holds the hand and the right side lifts the sleeve. A sole pose works on both sides. Test both proportions, including a press cancelled with Escape before moving. See the [local authoring format](local-card.md) for packaging.

Use the fixed names above in a local v2 draft. Pair both regular portraits and supply `idle` for each animated style. One style may stay static. Each sheet uses `motion/<style>-<action>.png`, with transparent 32–512 px cells of a consistent size per style, 2–64 frames at 6–24 fps and up to eight seconds. Count the full sheets, including unused cells, within 32 million pixels and 48 MiB across the local folder. Only `equip` and `guard` need armor. Select a supplied action for each style in the studio, then check the exported pack separately. Playing `send` or `saved` cannot perform a real operation.
