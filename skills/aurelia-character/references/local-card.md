# 本地角色创作稿 v1 / v2

这是可信作者的工作格式。v1 使用静态资源，v2 增加动作图集。分享时另行导出受限的 `.aur`。预览页、工作目录和可导入的数据文件各有用途。示例只给出卡片结构，实际作品需独立设计。除列出的纯数据和 PNG 外，目录中不得放置其他文件。

## card.json

```json
{
  "format": "aurelia.character.local",
  "schemaVersion": 1,
  "id": "paper-cove",
  "version": "0.1.0",
  "rights": "private-preview",
  "name": ["纸湾", "Paper Cove"],
  "subtitle": ["晚风与纸签", "An evening breeze"],
  "description": ["木桌上摆着一叠刚裁好的纸签。", "Freshly cut notes rest on the oak desk."],
  "traits": [["柔和", "Soft"], ["专注", "Focused"], ["安静", "Quiet"]],
  "scenes": {"day": ["晨光", "Daylight"], "dusk": ["傍晚", "Dusk"]},
  "replies": {
    "hello": ["今天想记下什么？", "What shall we keep today?"],
    "invalid": ["这里还差一点。", "One detail needs a look."],
    "disabled": ["这一步暂时用不了。", "This step is unavailable."],
    "saved": ["写好啦。", "Saved."]
  },
  "armorReplies": {
    "hello": ["准备好了。", "Ready."],
    "invalid": ["请核对标记处。", "Check the marked field."],
    "disabled": ["暂不可用。", "Unavailable."],
    "saved": ["保存完成。", "Saved."]
  },
  "media": []
}
```

字符串对依次是中文和英文。名称、短标题、描述、三个特征、两个场景名的单项上限依次为 36、60、240、24、36 个 Unicode 码点。每句反馈中文最多 24，英文最多 56。均为非空纯文本。`id` 遵守主题命名规则。`version` 用三段非负整数。v1 和 v2 都保留 `armorReplies` 字段。没有装甲的角色直接复用 `replies` 里的四句反馈即可，不必构思变身文案。只有对应装甲立绘存在时才显示入口。

## theme.json 与 media

- 用同级 [sample.json](../../aurelia-theme/scripts/sample.json) 对照全部字段和类型。`id` 与卡片一致。`labels` 可用设计名。不要创建 CSS。创作稿允许有界的本地绘图路径，由可信的主题工具检查。导出工具只取允许的颜色、圆角和内置图形选项。
- `media` 可为空。可选组合为 `day` 与 `dusk` 两张场景、`chibi` 与 `classic` 两张常服、`mecha` 与 `mecha-chibi` 两张装甲。每组同时声明或同时省略。装甲要求常服，只有角色自身有相应设定才添加。每个资源是 `media/<标识>.png`。全套时列出六个标识。
- 每份 JSON ≤ 64 KiB。单张 PNG ≤ 12 MiB、长边 ≤ 4096、像素 ≤ 8,388,608。整包文件合计 ≤ 48 MiB、像素 ≤ 32,000,000。使用静态图，人物用真实透明通道。文件头合格仍要实际解码与看图。此预算服务本地高质量原稿，不能沿用为线上包预算。
- 媒体缺失时仅用 `--draft` 做中间检查。检查通过不授予商业许可。目录外另记作品来源、参考与改编范围。

六项全选时使用 `"media": ["day", "dusk", "chibi", "classic", "mecha", "mecha-chibi"]`。这里只写标识。立绘限定为灰度加 alpha 或 RGBA（PNG 色型 4 或 6），带透明色表的索引色 PNG 即使可在浏览器透明显示也需先在创作端导出为 RGBA。若单独运行主题工具，圆角或配色提醒可以人工复核。严格角色稿检查遇到未解决的提醒会停止，请先调整源值。

## 可选动作与导出 / Motion and export

v2 设 `schemaVersion: 2` 并提供 `motion` 和对应的图集。见[动作与反馈](motion.md)。仅有静态图时保留 v1。不要把视频、GIF、模型或 CSS 塞进资源目录。

下列命令在包含配套脚本的 Loie UI 源码工作区运行。已有受信创作稿放在 `artifacts/paper-cove/pack/`。先构建一次，检查并预览。然后按需要选一种导出。本地预览和导入不会验证作品的权利归属。可以在预览命令尾部加 `--author "署名"`，将作者名作为纯文本显示在卡片页脚。

```sh
npm run build:lib
npm run character:check -- artifacts/paper-cove/pack
npm run character:preview -- artifacts/paper-cove

npm run character:export -- artifacts/paper-cove/pack artifacts/cove-colors.aur --motif wave --version 1.0.0
npm run character:export -- artifacts/paper-cove/pack artifacts/cove-stills.aur --motif wave --portraits --version 1.1.0
npm run character:export -- artifacts/paper-cove/pack artifacts/cove-motion.aur --motif wave --portraits --motion --version 1.2.0
npm run character:export -- artifacts/paper-cove/pack artifacts/cove-legacy.aur --motif wave --portraits --motion --legacy-motion --version 1.2.1
npm run character:wrap -- artifacts/cove-motion.aur artifacts/carriers
```

- 默认只导出双语名称、作者等必要信息与颜色和形状，不带私人场景、作者绘图路径或对话。`--motif` 可选 `wing / leaf / spark / wave`，预设形状由基座提供。`--publisher`、`--author` 标注身份，不能证明来源。
- `rights` 默认用 `private-preview`。只有在确有依据时才声明 `CC-BY-NC-SA-4.0`。此时导出必须显式传入真实 `--author` 署名。另附来源、许可链接和改动说明，不把链接放进作者字段，不通过重命名改换许可。
- 需要匹配的 Playwright Chromium 或独立 headless shell 才能导出人物。加 `--portraits` 前确认两种常服齐全。加 `--motion` 前确认有效动作并同时传 `--portraits`。接收侧默认不播放动作。单文件上限 16 MiB，过大先减少帧或适当降低分辨率。
- 多个包一起使用时，给升级前的回退版本留出空间。样例仓库最多 32 个身份，当前版与每个身份的一份上一版共享 64 MiB。`--portraits --portrait-edge 480` 将导出立绘的最长边限制为 480 像素。只接受 256–512 的十进制整数，默认 512，不放大小图，不修改作者原图。动作另按整包字节预算计算。发行内容有变更须用不同版本号。
- 开启动作时，导出器按下面的表选择容器。旧宿主只读容器 2 时，用 `--portraits --motion --legacy-motion` 单独导出。检查报告中的 `omitted` 列出每个被省略的 `比例.动作名`。仍会检查完整原稿的文件、尺寸、格式和预算。这个选项不改变许可。旧宿主可能不认识新的许可标识，需要升级读取器。
- `--version` 设置作品的内容版本，与本地稿版本和容器版本相互独立。兼容版另取版本号和文件名。不要用相同版本标记不同内容，不要把多个并行发行线伪装成彼此的更新。输出文件放在 `artifacts/` 下、创作稿外，用短英文、数字和连字符命名。用新文件名保留旧文件以便复核。
- 可选的开发者载体只有四项，分别为 `character.aur`、`package.json`、`README.md` 和 `NOTICE.md`。接收页面不安装软件或解包目录。在受信开发流程中检查依赖与脚本再取字节，网页导入使用同一份 `.aur`。
- 复验导入、预览、应用、跨页、关闭、更新、回退和卸载。检查草稿及选择保留、旧版不误触、文件里没有业务数据。工具提示通过与可公开发布是两件需要分别核实的事。

| 实际导出的内容 | 容器 | 交换清单 | 动作能力 |
| --- | --- | --- | --- |
| 配色，或配色和静态立绘 | 1 | 1.0 | 无 |
| 只有基础动作 | 2 | 1.1 | `motion.v1` |
| 有 `lift` 或 `tug`，没有其他扩展 | 3 | 1.2 | `motion.v1`、`carry.v1` |
| 有第 4 代扩展动作，没有日常、联动或表演动作 | 4 | 1.3 | `motion.v1`、`repertoire.v1`，仅在有 `lift` 或 `tug` 时再加 `carry.v1` |
| 至少一个日常、联动或表演动作 | 5 | 1.4 | `motion.v1`、`ambient.v1`，仅在实际含第 4 代扩展或提起动作时分别声明 `repertoire.v1` 或 `carry.v1` |

本地稿仍用 `schemaVersion: 2`。例如只给 Q 版增加 `ribbon` 和 `password`，另保留 `idle` 和成对立绘，即可导出第 5 代。使用 `--legacy-motion` 会保留基础 `idle`，并在 `omitted` 中报告 `chibi.ribbon`、`chibi.password`。降级只过滤导出的动作，完整本地稿的校验和总预算仍然有效。

表演动作 `hearing`、`sidestep`、`routine01` 至 `routine10` 也各自启用第 5 代。单独提供 `classic.idle` 和 `classic.routine10` 合法。只有同一比例的十个舞段齐全时，示例宿主才提供整舞点播。创作稿无需编排播放顺序。降级时会逐一列出每个省略的舞段。

Use local schema 1 for stills and 2 for PNG sheets. Keep both reply fields. For characters without armor, reuse the four regular replies in `armorReplies`. Preview the actions supplied for each style before exporting. `--portrait-edge` accepts whole numbers from 256 through 512 and never enlarges a smaller source. The default is 512.

With `--portraits --motion`, a daily variation, reaction or show clip selects container 5, manifest 1.4 and `ambient.v1`. Otherwise a repertoire action selects container 4, manifest 1.3 and `repertoire.v1`. Grip clips without other extensions use container 3. In all cases, `carry.v1` and `repertoire.v1` follow the actual clips. For a host limited to container 2, add `--legacy-motion`. The report lists every omitted grip, repertoire and ambient clip in `omitted`, including each dropped show segment. An individual segment such as `classic.routine10` is valid alongside `classic.idle`. Only a complete set of ten for the same variant enables the example host’s full dance. The checker still validates the full local draft. Use a distinct output file and content version. Keep the original license and provide an explicit `--author` credit, sources, terms and changes for an authorized `CC-BY-NC-SA-4.0` adaptation.
