# 表格基准 / Table benchmark

本库使用原生表格语义。虚拟化使用固定行高，默认 40 CSS 像素，上下缓冲各 4 行。键盘焦点在可视范围外时最多保留一行。宽表按视口裁剪表体列，保留表头、固定列和聚焦列。数据须使用稳定、唯一的 rowKey，数据与列变更应提供新的数组。表头复选框选中当前筛选结果中的可选行，开启分页时仅选中当页。排序与筛选在浏览器执行，虚拟化限制 DOM 数量，完整数据仍在内存中。

The table keeps native semantics and keyboard-accessible headers. Virtualization requires a fixed row height and uses four rows of overscan on either side by default. It can retain one extra focused row and an off-screen focused column. Pinned columns stay mounted. Use stable unique row keys and immutable arrays. The header checkbox selects eligible filtered rows on the current page or across all filtered results when pagination is disabled. Local filtering and sorting keep all source records in memory.

## 容器宽度 / Container width

当表格需要横向滚动，且固定列与勾选列占用后可用宽度不足 128 CSS 像素时，只有勾选列维持固定。业务列随表体横滚，表头仍贴顶。容器再次变宽时恢复固定。浏览器快速检查覆盖 320 像素下末尾操作可见且可点击、焦点与列顺序保留、恢复至 1200 像素，以及带勾选列和不带勾选列的临界宽度。测试表含三列 140 像素的固定列，临界点分别为 592 和 548 像素。

When a horizontally overflowing table has less than 128 CSS pixels left after pinned columns, only the selection column stays pinned. The header remains vertically sticky. Widening the container restores the other pins. The quick browser check verifies a clickable final action at 320 px, preserved focus and column order, restoration at 1200 px, and exact breakpoints with and without checkboxes. Three 140 px pinned columns give thresholds of 592 and 548 px in this fixture.

## 选择与排序 / Selection and sorting

- 非受控模式把传入的 dataSource 当作完整数据集。数据替换后移除已经不存在的选中键，重新加载同名键也不会恢复旧选择。内置筛选、排序和本地分页保留选择。
- 后端分页、远程搜索或外部过滤只提供部分数据时，请传入 rowSelection.selectedRowKeys。已知键由调用方保管，跨页操作会保留当前页之外的键。onChange(keys, records) 的 keys 按选择顺序排列，records 仅包含当前 dataSource 内对应的对象并按数据源顺序排列。按 rowKey 关联，避免用下标配对。组件不跨页缓存记录，也不持有已移除的对象。
- 用户操作排序表头时触发 onSortChange(key, order)。依次为 ascend、descend 和 null。切换主题或语言不会主动触发该回调。

Uncontrolled selection treats dataSource as the full dataset and discards absent keys on replacement. Sorting, internal filters and local pagination preserve checks. For a partial or remote dataset, control rowSelection.selectedRowKeys in the parent. onChange(keys, records) keeps keys in selection order, including external keys from other pages. Records are limited to the supplied dataSource in source order. Associate them by rowKey, never by array index. The table does not cache records from previous pages. The sort header emits onSortChange(key, order) with ascend, descend and null in sequence. Locale and theme updates do not fire this callback.

## 复测 / Reproduce

在项目根目录安装依赖和独立的 Playwright Chromium Headless Shell。

Run from the repository root after installing dependencies. Use a dedicated Playwright Chromium Headless Shell.

```sh
npx playwright install --only-shell chromium
node tests/table/benchmark.mjs --quick
node tests/table/benchmark.mjs --snapshots
```

可设置 AU_HEADLESS_SHELL 指向独立测试浏览器可执行文件。默认写入统计与样本至 artifacts/table/benchmark.json，加 --snapshots 后保存压缩堆快照。堆快照可能包含本机信息，请勿提交或公开。测试使用独立临时浏览器目录，离线运行。退出时关闭浏览器、检查进程并清理临时目录。

Set AU_HEADLESS_SHELL to override the bundled shell with a standalone test binary. The runner creates an isolated profile and loads its production fixture offline without a network server. Use --quick for correctness checks only. A full run writes artifacts/table/benchmark.json. The optional --snapshots flag retains compressed heap snapshots locally. Never publish snapshots since they can contain local information.

## 本地实测 / Local measurements

本轮包含表单重置同步、筛选、排序通知及窄屏固定列保护。仅测量本地生产模式基准页。

This run includes native reset synchronization, selection and sorting updates, and responsive column pinning. Results are for the local production-mode fixture.

[原始样本 / Raw samples](baseline.json) · Apple M5 Pro · macOS arm64 · React 19.3.1 · Playwright 1.66.1 · Headless Chromium 158.0.8127.18

固定 1200 × 480 表体、40 像素行高和 140 像素列宽，左右分别固定两列与一列。使用预加载的确定性数值数据，每个规模先预热一次，再测五轮并取中位数。表中耗时记录从触发操作到第二次 requestAnimationFrame，包含等待渲染机会的时间，约有两帧的测量下限。切换列同时变更主题、明暗和语言。每轮合成滚动往返 24 步。此处不推断业务页面的真实响应时间、INP 或显示器掉帧率。

The fixed 1200 × 480 body contains 40 px rows and 140 px columns with two pinned left columns and one pinned right column. Each workload uses deterministic preloaded numeric records, one warm-up and five measured runs. Median timings in milliseconds include two animation-frame boundaries. The appearance sample changes theme, mode and locale together. Each synthetic scroll takes 24 steps. These timings have a roughly two-frame floor and do not establish field INP or compositor frame loss.

| 行 × 列 / Rows × cols | 挂载 Mount | 选择 Select | 排序 Sort | 筛选 Filter | 切换 Appearance | 滚动帧间隔 p95 / Frame interval |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1,000 × 10 | 32.2 | 34.4 | 34.4 | 32.8 | 33.3 | 16.7 |
| 10,000 × 10 | 32.7 | 33.5 | 34.2 | 33.4 | 33.6 | 16.7 |
| 100,000 × 10 | 32.3 | 34.7 | 66.0 | 34.6 | 49.9 | 16.7 |
| 10,000 × 60 | 33.7 | 34.1 | 32.7 | 33.7 | 32.2 | 16.7 |

正确性检查覆盖 1,000 行虚拟与非虚拟模式下的选择、排序、筛选与恢复。长表采样最多挂载 20 行，宽表每个采样行最多 18 个单元格，含勾选列和跨列占位。固定列位置、行数据、键盘焦点保留和 36 种主题、语言及明暗组合通过检查。

Checks cover selection, sort, filter and restoration with and without virtualization at 1,000 rows. Long tables mounted at most 20 rows at the sampled positions. The wide table mounted up to 18 cells per sampled row including placeholders and the selection column. The script verifies pinned coordinates, cell values, keyboard focus and 36 combinations of theme, language and appearance.

## 卸载与内存 / Unmount and memory

10,000 × 60 宽表先验证挂载中能找到回调哨兵对象，再预热三轮。每轮重新挂载、滚动、切换主题和语言、启用跟随系统、卸载。每批 10 轮后强制垃圾回收并采集堆快照。检查测试回调保留、分离原生对象、DOM 和监听器持续增长。

The 10,000 × 60 memory test confirms that a mounted callback sentinel can be found before three warm-ups. Each cycle mounts, scrolls, changes themes and locales, enables system appearance and unmounts. Garbage collection and snapshots follow each batch of ten. Retained callback sentinels or successive growth of detached native objects, DOM nodes or JS listeners fail the run.

| 轮次 Cycles | JS heap B | DOM | Listeners | Detached native | Callback leases | Blink MediaQuerySet |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 20,415,204 | 11 | 31 | 0 | 0 | 105 |
| 10 | 20,424,648 | 11 | 31 | 0 | 0 | 135 |
| 20 | 20,425,868 | 11 | 31 | 0 | 0 | 165 |
| 30 | 20,438,636 | 11 | 31 | 0 | 0 | 195 |

本次未观察到表格回调、分离节点或监听器累积。JS 堆净增 23,432 字节。快照中 Blink 样式引擎保留的 MediaQuerySet 每轮增加 3 个。基准额外打开独立空白页，仅用原生表格、每轮三次布局复测。10 次只有 tbody 的对照增加 0 个，10 次只有 thead 的对照增加 30 个。该现象可在没有组件代码的浏览器中复现，保留为观测项。有限轮次与单一浏览器无法保证其他环境下没有内存问题。

No table callback accumulation, detached native growth or listener growth was observed. The JS heap grew by 23,432 bytes. Blink's style engine retained three additional MediaQuerySet records per cycle. A blank page with only native markup and three layout passes per cycle reproduced this pattern. Ten tbody-only cycles added zero and ten thead-only cycles added 30. This is tracked separately because native markup alone reproduces the growth. A bounded run in one browser cannot rule out other memory issues.
