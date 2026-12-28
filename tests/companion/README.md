# 桌宠浏览器测试 / Companion tests

在干净源码目录中运行。测试使用临时资料目录和离线浏览器，不需要个人浏览器或登录态。

```sh
npm ci
npm run build
npx playwright install --only-shell chromium
npx --no-install vitest run tests/companion
npm run test:companion
```

可以用 `AU_HEADLESS_SHELL` 指定独立的 Chromium Headless Shell，设置 `AU_COMPANION_ARTIFACTS` 保存截图。

- [页面和表单](browser.mjs)用实际页面、主题和控件检查校验、禁用、焦点、保存后的反馈、收起、休眠、触摸、减少动态效果和卸载。在 320 像素宽的页面滚至底部，检查输入框和两个按钮的左、中、右是否都能点到。内置星点由 CSS 绘制，切换标准版和 Q 版不请求人物图片。
- [拖动](drag-browser.mjs)覆盖边角拉出、键盘和触摸、拖动取消、短距离松手、窗口变化、事件风暴和资源回收。自定义动作使用[本地合成数据](art-fixture.mjs)，不需要下载任何人物素材。
- [待机和反馈](ambient-browser.mjs)、[动作切换](performance-browser.mjs)和[分段播放](routine-browser.mjs)检查暂停、优先级、资源释放和帧切换。

The browser suite runs offline with isolated synthetic tracks. The default companion uses CSS and no external art. These tests exercise interaction and cleanup in Chromium. Verify devices and other browsers separately before making compatibility claims.
