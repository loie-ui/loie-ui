# 参与开发 / Contributing

使用 Node.js 22.12 或兼容的更新版本。保留 lockfile，安装模块后先编译。公开控件要有类型、中英示例与独立验证。不要提交真实用户数据、私人文件、本地凭据或权属不明的作品。

```sh
npm ci
npm run build
npm test
npm run lint
npm run pack:local
npm run test:public
npm run preview:offline
npx playwright install --only-shell chromium
node scripts/markdown-consumer.mjs --browser
npm run test:release
npm run test:pages
npm run test:theme-app
npm run test:companion
npm run test:corner
npm run test:template-consumer
```

浏览器检查使用 Playwright 安装的独立 Chromium。以上命令的 `--browser` 会实际验证流式消息、等待提示、停止、重试和键盘焦点。无此选项且未设置专用浏览器路径时，只运行安装包、类型和构建检查。

The browser checks use Playwright's headless Chromium. The `--browser` flag requires live playback, stop, retry and keyboard checks. Without this flag or a dedicated shell path the command runs static checks only.

Use the typed components and semantic tokens. Verify both locales, day and night, keyboard navigation, touch targets and narrow screens. Use the project headless browser in a disposable context. Rebuild after changing examples. To refresh the 48 template screenshots locally, run `npm run docs:template-previews` after building the offline site. Check the new images before including them.

角色包是数据，应用掌管交互。角色仓仅接收有来源、版本、署名和使用范围的作品。修改导入路径时请保留旧包兼容、拒绝异常输入、取消时回到原页面、换肤时保留草稿。不要修改预览文件中的许可标签来绕过审核。

如怀疑有安全问题，请在 GitHub Issues 中使用[公开摘要](SECURITY.md)，不要附敏感信息或利用步骤。

Use GitHub Issues with the [public security summary](SECURITY.md). Omit sensitive information and exploit details. [MIT](LICENSE) covers original software and documentation. Third-party works retain their own terms.
