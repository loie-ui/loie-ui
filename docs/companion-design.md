# 桌宠接入 / Desk companion

`DeskCompanion` 默认在页面内显示简单的主题色图形。自定义立绘请传入宿主校验过的 `skin`。站点没有预装角色原稿或动作文件。示例使用的图集路径是格式说明，使用者应提供有权使用的文件。

- 在容器内用 `scope` 收取局部事件。密码框仅发送焦点状态。不能将用户输入、业务凭据或剪贴板内容传递给动作。
- 拖动需要 `mode="floating"`。请避免遮挡表单、主要按钮和关闭控件。用户或系统选择减少动效时保留静态回退。
- 更换角色、卸载、失去可见性时释放旧资源。不同身份或版本的动作播放许可分开管理。画面不能作为业务提交凭证。

The default companion is a theme-aware shape. Only supply trusted local artwork or verified character data. The host owns motion consent, action timing, placement and business state. See the [reader](../packages/characters/README.md) and [drawer](../packages/wardrobe/README.md).
