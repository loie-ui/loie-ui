# 许可说明 / Notice

本包的自有代码及配套使用文档采用 [MIT 许可证](LICENSE)。第三方依赖及外部作品保留各自的许可。

The original software in this package and its accompanying usage documentation are covered by the [MIT License](LICENSE). Third-party dependencies and external works retain their own licenses.

应用中渲染的内容按原作者的授权使用。

Content rendered by the application remains subject to its own terms.

## 外部依赖 / External dependencies

React、React DOM 和本工作区的 @loie-ui/react 由使用方提供。运行时通过 npm 加载 [markdown-it](https://github.com/markdown-it/markdown-it) 15.2.1（MIT）和 [remend](https://github.com/vercel/streamdown) 1.5.3（Apache-2.0）。打包脚本不把这两个模块的源码合入组件。再分发应用时请一并核对实际锁定的传递依赖和相应许可文本。

React, React DOM and @loie-ui/react are peer dependencies. markdown-it and remend remain external to the library bundle. Check the complete application dependency graph and retain applicable license texts and notices before redistributing an application.

### markdown-it 15.2.1

Copyright (c) 2014 Vitaly Puzrin, Alex Kocharin.

Permission is hereby granted, free of charge, to any person
obtaining a copy of this software and associated documentation
files (the "Software"), to deal in the Software without
restriction, including without limitation the rights to use,
copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the
Software is furnished to do so, subject to the following
conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT
HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR
OTHER DEALINGS IN THE SOFTWARE.

### remend 1.5.3

Copyright 2023 Vercel, Inc.

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.