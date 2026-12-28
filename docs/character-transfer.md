# 角色包实验传输副本 · Experimental pack transfer

把一份已通过读取器检查的 `.aur` 压成 `.aurz`，传输后再还原到新文件。**请保留原件。** 浏览器、角色包目录和 npm 数据载体仍使用 `.aur`。直接改扩展名无法还原文件。

Compress one validated `.aur` file into an experimental `.aurz` copy and restore it to a new file. **Keep the original.** Browsers, catalogs and npm data carriers still use `.aur`. Restore the file before importing it.

## 本地使用 · Local use

在已安装依赖的项目根目录运行。示例使用 Node 22。输入和输出文件夹要先建好，输出文件名必须未使用。第 5 代需要支持 [896 字节头部](character-format.md) 的本地读取器。遇到 `READER` 时先重新构建。

Run from the project root with dependencies installed. The example uses Node 22. Choose existing local directories and unused output names. Container 5 needs a local reader that supports the [896-byte header](character-format.md). Rebuild the reader on `READER`.

```sh
npm run build:lib
node scripts/character-transfer.mjs pack input.aur copy.aurz
node scripts/character-transfer.mjs restore copy.aurz restored.aur
node scripts/character-transfer.mjs --help
```

命令只处理一个本地文件，不联网，也不安装或执行包内容。成功时输出 JSON，记录原容器代际和两份文件的字节数。小文件可能变大。失败时返回非零退出码和双语错误提示。

Each command handles a single local file without network access, installation or execution of pack contents. Success prints JSON with the source container version and both file sizes. Small files can grow. Failure returns a nonzero status and bilingual diagnostics.

| 错误 / Error           | 处理 / Recovery                                                                                                                                                                         |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `READER`               | 重新构建本仓库的角色包读取器。Rebuild the local reader with `npm run build:lib`.                                                                                                        |
| `EXISTS`、`PATH`、`IO` | 选择可写、支持硬链接的本地目录，换用新的文件名，避开符号链接、网络地址和 `..`。Choose a writable local folder with hard link support and a new filename. Avoid symlinks, URLs and `..`. |
| `FORMAT`、`PACK`       | 检查命令方向和文件版本。仅支持原容器 1 至 5。Check the operation and file version. Only source containers 1 through 5 are supported.                                                    |
| 其他 / Other           | 保留原件，向可信来源重新取得完整副本。Keep the original and obtain a complete copy from a trusted source.                                                                               |

## 完整性与限制 · Integrity and limits

还原过程不重新编码角色包，逐字节保留原文件及其指纹。摘要用于检测损坏，不能证明作者身份、许可或来源。文件没有加密。使用自己控制的本地目录，避免其他程序同时替换目录。工具先写同目录临时文件，刷盘后通过硬链接发布，已有目标不会被覆盖。

Restoration preserves the original bytes and fingerprint without re-encoding. Digests detect corruption. Verify authorship, permission and origin independently. The file is unencrypted. Use local directories under your control. The tool flushes a temporary file in the destination directory, then creates a hard link without replacing existing files.

实验头固定 84 字节，整数采用小端序。此格式仅供本地工具试用。The experimental local format uses an 84-byte header and little-endian integers.

| 偏移 / Offset   | 字段 / Field                                                                                  |
| --------------- | --------------------------------------------------------------------------------------------- |
| 0–7             | ASCII `AURZXFER`                                                                              |
| 8–11            | 版本 1，算法 1，两个保留字节为 0 / Version 1, codec 1, two zero bytes                         |
| 12–15           | 原始长度上限 16 MiB / Original length up to 16 MiB                                            |
| 16–19           | 压缩数据上限 16 MiB 加 64 KiB / Compressed length up to 16 MiB plus 64 KiB                    |
| 20–51           | 原始文件的 SHA-256 / SHA-256 of original bytes                                                |
| 52–83           | 偏移 0–51 后接压缩数据的 SHA-256 / SHA-256 over bytes 0–51 followed by the compressed payload |
| 84 起 / From 84 | 一条无字典的 raw deflate 流 / One raw deflate stream without a dictionary                     |

封装不含文件名、路径或归档成员。还原时先核对长度和外层摘要，再按声明长度限制解压，检查压缩数据全部用完，核对原始摘要，并由原读取器复验。遇到截断、额外数据或未知版本时不生成目标文件。

The envelope carries no filenames, paths or archive members. Restoration checks sizes and the outer digest before bounded inflation. It then requires full input consumption, the exact output length, the original digest and acceptance by the existing reader. Truncated streams, trailing data and unknown versions fail before publication.
