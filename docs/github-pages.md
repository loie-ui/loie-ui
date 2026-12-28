# 官网部署到 GitHub Pages

官网使用组织仓库 `loie-ui/loie-ui`，默认项目路径为 `https://loie-ui.github.io/loie-ui/`。实际地址以 Pages 返回值为准。若更改仓库名或自定义域名，记得同步检查六个包的链接和子路径测试。

官网与 npm 包分开发布。在组件仓的 Settings → Pages 中选 GitHub Actions。检查 main 分支的 CI 通过后，由维护者在 Actions 中选择 Deploy Loie UI docs，手动运行。普通推送和拉取请求不部署。

工作流只上传通过核对的 `dist/`，不上传维护目录、个人试用、开发缓存、角色仓和 npm 安装包。站点使用相对路径和哈希路由，支持项目子路径。部署完成后访问工作流返回的网址，检查首页、组件页、AI 示例、换装抽屉、刷新和文件下载。打开 [11 位桌宠轮播](https://loie-ui.github.io/loie-ui/#/welcome/companions)，确认点击前不下载视频，点头像可跳转且标准版和 Q 版进度一致。只允许网站清单中的成片和缩略图，详见[署名与条款](../NOTICE.md#companions)。

提交前可以执行下面的本机检查。脚本使用独立的测试浏览器与临时回环端口，不会部署网站。

```sh
npm ci --ignore-scripts
npm run build
npm run pack:local
npm run test:public
npx playwright install --only-shell chromium
npm run test:pages
```

## English

Select GitHub Actions under Settings → Pages. After the checks on main pass, run Deploy Loie UI docs manually from that branch. Only the verified `dist/` directory is deployed. The workflow has no npm publication step. Test deep links, reloads, code downloads and wardrobe controls at the actual site URL.

[GitHub Pages workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
