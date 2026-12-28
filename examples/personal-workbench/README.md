# 我的待办

[English](README.en.md)

一个可以独立打开的 React 个人工作台。添加任务、勾选完成、按状态筛选，也可以删除任务或撤销上一次改动。页面初始为空，无需登录或配置接口。

**直接试用**　解压后双击 `preview.html`，无需安装依赖或启动服务。某些浏览器限制本地文件存储，无法保存时请按下文启动工程。这份预览对应打包时的代码，修改源码后请使用开发服务器查看。

## 运行

准备 Node.js 22.12+ 和 npm。请把示例解压到独立目录，确认以下两个本地包与 `package.json` 在同一层。

- `loie-ui-react-1.0.0.tgz`
- `loie-ui-themes-1.0.0.tgz`

从源码复制示例时，请使用配套版本生成的两个包。首次安装可能需要联网下载 React、Vite 等常规依赖。

```sh
npm install
npm run dev
```

打开终端显示的本机地址。输入一件事，按回车提交。勾选后切换到“已完成”，再写一条草稿但不提交。更换主题、明暗模式或语言，清单、筛选条件和草稿都会保留。

`npm run build` 会检查类型并构建静态文件。`npm run preview` 能预览构建结果。预览服务可能使用不同的端口，因此有自己的任务清单。

## 放进已有项目

使用相同版本的两个包。复制 [Workbench.tsx](Workbench.tsx) 和 [workbench.css](workbench.css) 到同一目录，在应用现有的 `ThemeProvider` 里渲染 `<Workbench />`。入口样式只需导入一次。

```tsx
import { ThemeProvider } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'
import Workbench from './Workbench'

export default function App() {
  return (
    <ThemeProvider locale="zh-CN" mode="system">
      <Workbench />
    </ThemeProvider>
  )
}
```

独立入口的外观设置见 [main.tsx](main.tsx)。切换主题时保持组件位置和 key 不变。

## 保存在哪里

- 已提交的任务保存在当前浏览器、当前站点的 `localStorage`，键为 `loie.personal-workbench.tasks.v1`。页面没有同步接口，任务不会上传。共用设备上的同站点页面能看到这些内容，请勿存放敏感资料。
- 草稿、筛选条件和上一步撤销记录只留在当前页面。刷新或离开时不会保存它们。
- 读取失败可以重试或仅在本页临时使用。写入失败时请留在当前页，恢复存储权限或空间后点“重试保存”。
- 保存前发现其他页已经改动清单时，本页暂停写入。先复制需要保留的内容再刷新。示例不合并并发编辑。
