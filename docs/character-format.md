# 角色包二进制格式 · Character pack wire format

`.aur` 只携带受限清单、可选静态像素和可选动作。读取器同步校验完整文件。版本号、身份和指纹分别描述格式、作品与字节内容。实验传输副本 `.aurz` 需要[先还原](character-transfer.md)。

A single `.aur` contains a bounded manifest and optional portrait and motion data. The synchronous reader validates the entire file. Restore an experimental `.aurz` [before import](character-transfer.md).

## 共同头部 · Common header

下表使用从零开始的字节偏移。多字节整数均为无符号小端序。Offsets start at zero. All multi-byte integers are unsigned and little-endian.

| 偏移 / Offset | 字段 / Field                                                                                   |
| ------------- | ---------------------------------------------------------------------------------------------- |
| 0–6           | ASCII `AURPACK`                                                                                |
| 7             | 容器版本 1–5 / Container version 1–5                                                           |
| 8–11          | UTF-8 JSON 清单长度，1–65,536 字节 / Manifest length in bytes                                  |
| 12–15         | IEEE CRC32，覆盖 0–11 及 16 到末尾 / CRC32 over bytes 0–11 followed by byte 16 through the end |
| 16–31         | 四组宽高，每个数为 16 位 / Four width-height pairs of 16-bit values                            |

静帧顺序固定为 `chibi`、`classic`、`mecha`、`mecha-chibi`。两个数均为零表示缺省，存在时边长各为 1–1024 像素。常服和机甲均需两种比例成对出现，机甲还需要常服。每份立绘按行存储非预乘的 sRGB RGBA8，至少一个像素可见。

Portrait order is `chibi`, `classic`, `mecha`, `mecha-chibi`. Two zeros omit a portrait. Each populated side is 1–1024 pixels. Provide both variants for each outfit. Armor also needs both base portraits. Use row-major straight-alpha sRGB RGBA8 with at least one visible pixel.

## 动作表 · Motion table

| 容器 / Version | 头部字节 / Header bytes | 排列 / Order                                                                                                             |
| -------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| 1              | 32                      | 无动作表 / No animation                                                                                                  |
| 2              | 140                     | Q 版 9 项，标准版 9 项 / 9 chibi, 9 classic                                                                              |
| 3              | 164                     | Q 版 11 项，标准版 11 项 / 11 chibi, 11 classic                                                                          |
| 4              | 392                     | 保留第 3 代全部 22 项，再追加 Q 版 19 项和标准版 19 项 / The original 22 slots, then 19 extra chibi and 19 extra classic |
| 5              | 896                     | 保留原 60 项，追加两档各 30 项，再追加两档各 12 项 / Keep 60 slots, then 30 chibi, 30 classic, 12 chibi and 12 classic   |

每项占 6 字节。宽与高各占 2 字节，帧数和每秒帧数各占 1 字节。六个零表示空槽。头部之后依次为清单、全部已声明的静帧、按槽位顺序排列的非空动作。空槽不消耗动作数据。文件内没有偏移指针、路径或任意动作名。

Each slot stores 16-bit width and height followed by 8-bit frame count and fps. Six zero bytes omit the slot. The header is followed by JSON, all present portraits and then all populated clips in table order. No user-defined offsets, paths or action names are permitted.

| 动作组 / Group         | 固定顺序 / Fixed order                                                                                                                                                                        |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 基础 / Base            | `idle`, `hello`, `guard`, `saved`, `invalid`, `disabled`, `equip`, `sleep`, `peek`                                                                                                            |
| 提起 / Carry           | `lift`, `tug`                                                                                                                                                                                 |
| 扩展 / Repertoire      | `typing`, `nod`, `bow`, `heart`, `peace`, `wink`, `think`, `write`, `read`, `point`, `send`, `applause`, `idea`, `surprise`, `headphones`, `stretch`, `tea`, `yawn`, `dance`                  |
| 日常 / Idle variations | `ribbon`, `hair`, `tie`, `cuffs`, `button`, `breeze`, `skyline`, `balance`, `sway`, `shoes`, `daydream`, `drowsy`, `shiver`, `fan`, `hands`, `listen`, `petal`, `bird`, `painting`, `bubbles` |
| 联动 / Reactions       | `password`, `error`, `warning`, `success`, `info`, `loading`, `empty`, `copied`, `upload`, `download`                                                                                         |
| 表演 / Show            | `hearing`, `sidestep`, `routine01`, `routine02`, `routine03`, `routine04`, `routine05`, `routine06`, `routine07`, `routine08`, `routine09`, `routine10`                                       |

第 4 代的两个基础加提起区分别从偏移 32、98 开始，扩展区分别从 164、278 开始。最后一项 `classic.dance` 位于 386–391。可以使用 `REPERTOIRE_ACTIONS` 和 `REPERTOIRE_HEADER_BYTES` 检查顺序与预算。

In v4 the two base-and-carry blocks start at 32 and 98. Extension blocks start at 164 and 278. The last slot, `classic.dance`, occupies 386–391. The package exports the frozen `REPERTOIRE_ACTIONS` array and `REPERTOIRE_HEADER_BYTES`.

第 5 代保留前 60 项的偏移。先排 Q 版的 20 个日常动作和 10 个联动动作，再排标准版的同两组。这四组分别从 392、512、572、692 开始。`classic.download` 占 746–751。最后放两组表演动作，Q 版从 752 开始，标准版从 824 开始，末项 `classic.routine10` 占 890–895。共 144 项。每组可以留空，但整个新增区域至少有一段动作。每个有动作的比例仍需原来的 `idle`。

`SHOW_ACTIONS` 的后十项也是 `ROUTINE_ACTIONS`。每段独立校验，可以单独提供。文件中没有 `routine` 槽、播放顺序或跳转指令。用户点播时，宿主可将同一比例下齐全的十段按编号播放。每段 3 秒可组成 30 秒表演，每段仍受 8 秒上限约束。

Version 5 keeps the first 60 slots unchanged. Append 20 idle variations and 10 reactions for chibi, then repeat for classic. Blocks start at 392, 512, 572 and 692. After `classic.download` at 746–751, append 12 show slots for chibi at 752 and 12 for classic at 824. Slot 144, `classic.routine10`, occupies 890–895. At least one new slot must contain a clip. Keep the original `idle` for each animated variant. Use `IDLE_ACTIONS`, `REACTION_ACTIONS`, `SHOW_ACTIONS` and `AMBIENT_HEADER_BYTES` to verify the layout.

The last ten show slots form `ROUTINE_ACTIONS`. Each is optional and validated independently. The file has no `routine` slot, playlist or jumps. On request the host may play all ten numbered clips for one variant in sequence. Ten three-second clips make a 30-second performance. Each clip still has an eight-second limit.

## 校验和兼容 · Validation and compatibility

- 每个非空动作占 `1024 + width × height × frames` 字节。前 1024 字节是 256 色 RGBA8 调色板，其余字节按帧、按行存储颜色索引。调色板至少有一项透明色，透明色 RGB 必须全零。每帧均须有可见像素。
- 每个有动作的比例必须提供 `idle`，同一比例内所有动作尺寸一致。每边 32–256 像素，每段 2–64 帧，6–24 fps，最长 8 秒。`guard` 和 `equip` 需要对应机甲立绘。头部、清单、静帧和全部动作合计不超过 16 MiB，长度必须精确相等。
- 清单主版本为 1，`palette.v1` 必填。所有动作包都声明 `portrait.v1`、`motion.v1`，次版本至少为 1。包含 `lift` 或 `tug` 时才声明 `carry.v1`，次版本至少为 2。第 4 代还要求次版本至少为 3、声明 `repertoire.v1` 并实际提供至少一个扩展动作。只有扩展动作、不含提起时可以省略 `carry.v1`。
- 第 5 代要求次版本至少为 4，声明 `ambient.v1`，且至少有一段日常、联动或表演动作。只在实际含第 4 代扩展动作时声明 `repertoire.v1`。提起能力同样按实际动作判断。单比例仅有 `idle` 和 `password`，或仅有 `idle` 和 `routine10`，均可使用第 5 代。
- 容器 1–4 仅在 `optional` 中声明 `ambient.v1` 时仍报告未知可选能力。容器 1–3 仅在 `optional` 中声明 `repertoire.v1` 时同理。旧读取器不识别新代际时，应用保留在用版本。另行提供兼容版本时要使用新的内容版本及指纹。
- 随机轮换、事件触发和冷却属于宿主。`password` 仅指定捂眼画面，不带密码、长度、输入内容或监听器。`hearing` 不录音。角色包无法触发复制、上传或下载。
- 动作只定义像素。由宿主决定什么时候可以播放。需要先取得本次、当前指纹的许可，尊重关闭选项和系统减少动效设置。CRC32 与 SHA-256 均无法认证作者身份。

Each clip uses a 1,024-byte RGBA8 palette and one index per pixel in frame-major, row-major order. Require a transparent entry, zero RGB on transparent entries and at least one visible pixel per frame. An animated variant needs `idle` and a consistent grid. Each side is 32–256 pixels. Each clip has 2–64 frames at 6–24 fps for at most eight seconds. Armor is required for `guard` and `equip`. Count every byte against the 16 MiB limit. Reject trailing bytes.

The manifest uses major version 1 and requires `palette.v1`. Animation needs minor version 1 or later, `portrait.v1` and `motion.v1`. Declare `carry.v1` exactly when a grip clip exists, with minor version 2 or later. Container 4 needs minor version 3 or later, `repertoire.v1` and at least one extension clip. A legacy file with an optional extension marker keeps its warning.

Container 5 needs minor version 4 or later and `ambient.v1`. Include `repertoire.v1` and `carry.v1` independently, each exactly when the associated slots contain clips. An optional `ambient.v1` marker in versions 1–4 keeps its warning. The host controls scheduling, triggers and cooldowns. The `password` clip carries no credentials, lengths, events or form values. Clips cannot record audio, access the clipboard or transfer files.

If an older reader rejects a newer container, preserve the current look. Give compatible alternatives distinct content versions and fingerprints. The host determines playback after consent for this session and fingerprint. Respect opt-out and reduced motion. Neither CRC32 nor SHA-256 authenticates the author.
