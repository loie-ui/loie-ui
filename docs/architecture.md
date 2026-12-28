# 设计与工程约定 / Design and engineering

## 中文

**分包。** `packages/themes` 提供中性默认、八套插画调色板及本地主题扩展、明暗变量和按主题独立加载的装饰样式。`packages/ui` 提供原生 DOM 上的 React 控件、受控状态、键盘处理、SVG 图标及上下文。主题包无运行依赖，组件包以 React 与 React DOM 为 peer。React 核心包只从这两项和主题包导入运行依赖。示例应用、插画和组件演示不进入库的 JS。

**可选包。** `@loie-ui/characters` 处理单文件校验和版本集合，不依赖 React。`@loie-ui/wardrobe` 提供[换装抽屉](../packages/wardrobe/README.md)，由应用选择本机命名空间、同源目录和桌宠显示位置。基础组件不引用上述两个包。Markdown 解析和 [Apache ECharts 图表](../packages/charts/README.md)分别安装。图表通过 ThemeProvider 获取外观，分类、数据序列和选中状态由业务页面管理。跨期对比使用实际日期作为点名称，选择和导出均按序列与下标定位。所有含 CSS 的包均提供普通与[分层入口](layered-styles.md)，选其中一组使用。

**公共 API。** 透传原生属性的输入框保留浏览器事件。组合控件用 value、defaultValue 和 onChange，布尔控件优先用 checked 和 defaultChecked。Button 的 type 控制原生提交，variant 控制视觉。受控弹窗同时绑定 open 与 onOpenChange。过滤或保存导致原触发器消失时，应用应在关闭后把焦点移动到仍存在的搜索或列表入口。

**主题。** 一个 ThemeProvider 对应一个 DOM 作用域。颜色与圆角由 CSS 自定义属性控制，细节由主题样式和原创徽章表现。用稳定组件树保留输入和焦点。系统模式通过 useSyncExternalStore 订阅媒体查询，服务端和初始水合采用浅色。默认不注入全局字体、发起网络请求或持久化偏好。文档站自行维护偏好。

**响应式。** Grid 支持移动优先的响应式列数。xs、sm、md、lg、xl、xxl 的宽度起点为 0、576、768、992、1200、1600 CSS 像素。useMediaQuery 支持自定义条件。弹窗使用视口限制和内部滚动。模板优先根据容器宽度折叠分栏，宽表保留内部滚动。为每一行提供稳定 rowKey，虚拟模式下内容须适配固定行高。

**文档生成。** 从 `packages/ui/src/index.ts` 导出组件并在对应分组登记双语说明和 JSX。生成器用 TypeScript Compiler API 抽取属性、关联类型及静态译文，校验 JSX 和独立文档片段，输出 manifest、Markdown 和站点目录。新增组件时同步更新生成器与消费测试中的目录基线。演示在编译期转换，站点不解析或执行用户传入的任意代码。

## English

The theme package supplies typed palettes, scoped decoration styles and individual CSS entrypoints. The UI package uses native elements and React composition. The core UI build permits external runtime imports only from React, React DOM and the local theme package. Site artwork and template source stay out of the library runtime.

The optional `@loie-ui/characters` reader validates data without React. The [wardrobe](../packages/wardrobe/README.md) provides a separate UI. Each app owns its namespace, catalog and companion placement. Markdown and [Apache ECharts](../packages/charts/README.md) are independent optional packages. Charts inherit the current theme. The host owns series, categories and interactive selections. Use a consistent set of plain or [layered styles](layered-styles.md).

Native input handlers receive events. Compound controls generally expose value, defaultValue and onChange. Boolean controls use checked. Button type is for form semantics and variant for visual styling. Connect both open and onOpenChange for controlled dialogs. When a trigger disappears, direct focus to another persistent control.

ThemeProvider writes custom properties on a local root. Keep the tree mounted while changing themes. System mode uses a media-query subscription and a light server snapshot. Preferences belong to the host application. Grid uses mobile-first breakpoints at 0, 576, 768, 992, 1200 and 1600 CSS pixels. Templates adapt to their containers. Tables scroll internally and require stable keys and fixed-height virtual rows.

Export components through the public barrel and supply bilingual metadata plus a JSX example. The TypeScript generator extracts props, referenced types and literal messages. It checks examples at build time, produces the agent manifest, Markdown and catalog, and rejects mismatched entries. Update the inventory check when expanding the library. The site never evaluates input as code.

## 应用接入 / Application integration

使用 [context.json](../packages/ui/ai/context.json) 核对安装版本和组件名，再从 [recipes.json](../packages/ui/ai/recipes.json) 选择实际场景。手记、工单、上传和工具审批的数据源归宿主应用。组件本身不读取用户密钥。表格的 remote 模式接收已查询的当前页，组件仅发出查询变化，防止再次切片。受控的跨页 keys 对应完整选择，回调中的 records 只代表当前页面能解析的记录。

Use the versioned context file and recipe index to find actual runnable examples. The application owns transport, access control, upload attempts and persistence. In remote mode the table displays a server page directly. The host stores selected IDs across pages. Only records available in the current data source can be returned.

[Markdown 接入与安全边界 / Markdown integration](../packages/markdown/README.md) · [视觉与动效 / Themes](visual-language.md)
