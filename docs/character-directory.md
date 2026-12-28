# 目录接入 / Serving a catalog

网页只读经过构建期审核的同源文件。目录默认留空。本地试色按钮即时生成预览数据，使用者也可以选择自己已有的文件。

1. 先用[本地目录校验](character-pick.md)检查批准的快照，单独确认署名、权利及来源。保留撤回清单。
2. 在受信应用里将 `catalog/releases.json` 提供给 `site/wardrobe/releases.json`，只将列出的 `<fingerprint>.aur` 文件放进 `site/public/character-packs/`。不要从未审核的投稿目录构建。
3. 运行 `npm run build`。核对同源预览、错误、取消、独立授权和回退。离线版本在构建时嵌入选中的数据。不要将私人收藏作为站点发布。

Applications must pin an approved snapshot. Review its license, source and revocations before copying listed files. The browser fetches a same-origin file only after a user action. Never evaluate code, remote media or untrusted CSS from a pack. Offline previews must follow the same review requirements.
