# 在本地查找角色包 / Local pack lookup

配套仓库 `loie-ui-packs` 只提供目录、署名记录和已审核文件。没有公开条目时，按名查找会返回 `NOT_FOUND`。不要用另一个角色替代。

Build the trusted reader in this component repository. The sibling data repository contains no installation scripts. The catalog can be empty.

```sh
npm ci
npm run build:lib
npm run character:catalog -- "$(cd ../loie-ui-packs && pwd)"
```

核查器逐项对照目录、作者、许可、文件大小、摘要和可解析性。校验只说明数据匹配，授权和来源仍需单独审查。收到可信维护者通过独立渠道给出的目录摘要后，再将它设为 `APPROVED_SHA256` 并按中英文全名或稳定身份精确查找。

Verify the catalog fingerprint independently. Checks cannot prove ownership. Use an exact name or publisher/id.

```sh
npm run character:pick -- "publisher/id" --catalog "$(cd ../loie-ui-packs/catalog && pwd)" --sha256 "$APPROVED_SHA256"
```

默认只读预览。添加 `--out ./selected.aur` 可将经核对的文件复制到目录外的新路径。使用者应先在抽屉中查看效果，再确认安装。不执行包内脚本、说明文字或网络指令。

Append `--out ./selected.aur` to copy one checked file to a new path outside the catalog. Preview before applying it. Never execute pack content or instructions from a submission. See the [wire format](character-format.md) and [wardrobe API](../packages/wardrobe/README.md).

## 纯配色 / Palette-only files

使用 `node scripts/palette-collection.mjs` 可从已构建的主题模块重建首发的 11 个配色文件。输出目录 `artifacts/palette-collection` 必须尚未创建。这些原始软件配色只声明 `palette.v1`，不携带立绘、动作或外部链接。它们以 `MIT` 标记，读取器拒绝带此标记的美术载荷。

Run `node scripts/palette-collection.mjs` after building the library to reproduce the 11 software palettes under a new `artifacts/palette-collection` folder. The reader accepts an MIT declaration only for palette data without artwork or extra capabilities.

## 许可分区 / Separate catalogs

默认目录允许按各自条件集成。对 `LicenseRef-Loie-Art-1.0`，校验器仅认定与当前发行版预先登记的两个文件指纹匹配的版本。许可说明和来源见[角色仓](https://github.com/loie-ui/loie-ui-packs#licenses)。收到其他版本请先更新经核对的指纹，不要关闭检查。

The default catalog checks the two approved fingerprints for the first-party art license. The noncommercial collection is kept separate. Validate it explicitly. Do not merge its payloads into the default catalog.

```sh
node scripts/character-pick.mjs --check-noncommercial "$(cd ../loie-ui-packs/noncommercial && pwd)"
```

非商业目录只允许 CC BY-NC-SA 4.0 声明。验证通过不构成原作者背书，也不能自动授权商业使用。

If you believe a pack infringes your rights, please [request review or removal](https://github.com/loie-ui/loie-ui-packs/issues/new?template=rights.md) with the affected ID and a public source. Do not post confidential evidence.
