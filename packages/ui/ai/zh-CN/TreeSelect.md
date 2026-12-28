# TreeSelect · 树形选择

展开分支，按完整路径检索。上下移动，左右展开或折叠。

## 使用示例

```tsx
import { ThemeProvider, TreeSelect } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <TreeSelect
        showSearch
        allowClear
        placeholder="Choose a service"
        aria-label="Service"
        options={[
          {
            label: 'Production',
            value: 'prod',
            children: [
              { label: 'Chat', value: 'prod-chat' },
              { label: 'Tools', value: 'prod-tools' },
            ],
          },
          {
            label: 'Sandbox',
            value: 'test',
            children: [
              { label: 'Chat', value: 'test-chat' },
              { label: 'Search', value: 'test-search' },
            ],
          },
        ]}
      />
    </ThemeProvider>
  )
}
```

## 属性

表中列出自定义属性和常用原生属性。完整类型请查看随包发布的声明文件。

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `options` | `readonly TreeOption[]` | 是 | — | 按 children 嵌套的选项。节点 value 在整棵树中必须唯一。 |
| `placeholder` | `string` | 否 | 请选择 | 未输入或未选择时的提示文字，仍需为控件提供标签。 |
| `virtual` | `boolean` | 否 | 层级列表不分段 | 该优化仅用于普通扁平列表，此控件保留分层渲染。 |
| `showSearch` | `boolean` | 否 | `false` | 展开后提供搜索框筛选候选项。 |
| `allowClear` | `boolean` | 否 | `false` | 提供清空入口。清空后按控件的值类型通知变更。 |
| `open` | `boolean` | 否 | 由 defaultOpen 初始化 | 受控开关。用 onOpenChange 接收打开或关闭请求。 |
| `defaultOpen` | `boolean` | 否 | `false` | 非受控时是否默认打开。 |
| `onOpenChange` | `((open: boolean) => void)` | 否 | — | 请求显示或隐藏时返回目标状态。传了 open 时需由父级更新。 |
| `onSearch` | `((value: string) => void)` | 否 | — | 接收新的搜索文字，异步加载和取消请求由宿主处理。 |
| `loading` | `boolean` | 否 | 不显示加载状态 | 列表正在加载。异步请求和旧结果丢弃由调用方处理。 |
| `size` | `ComponentSize` | 否 | 继承当前主题配置 | 局部尺寸，覆盖当前 ThemeProvider 的控件尺寸。 |
| `emptyText` | `React.ReactNode` | 否 | 没有匹配项 | 没有匹配记录时显示的内容。 |
| `optionRender` | `((item: TreeOption) => React.ReactNode)` | 否 | — | 自定义每个选项的显示内容，仍用 value 识别选项。 |
| `value` | `string \| string[]` | 否 | 由 defaultValue 初始化 | 受控选中值。单选为空字符串时也可匹配同值选项，多选使用数组。 |
| `defaultValue` | `string \| string[]` | 否 | 单选无占位符时为首个可用项，其他情况为空 | 非受控初值。与 value 二选一。 |
| `onChange` | `((value: string) => void) \| ((value: string[]) => void)` | 否 | — | 返回选项的 value。单选为字符串，多选为字符串数组。 |
| `mode` | `"multiple" \| "single"` | 否 | `'single'` | 单选使用字符串，多选使用字符串数组。多选时传 mode="multiple"。 |
| `maxCount` | `number` | 否 | 不限制数量 | 多选数量上限。超限的整批选择会被忽略，原来选中的项仍可取消。 |
| `maxTagCount` | `number` | 否 | `3` | 多选框收起时最多显示多少个标签，不改变选中数量。 |
| `disabled` | `boolean` | 否 | — | 禁用用户操作。 |
| `form` | `string` | 否 | — | 关联表单的 ID，可用于表单外的控件。 |
| `name` | `string` | 否 | — | 提交表单时使用的字段名。 |
| `autoFocus` | `boolean` | 否 | — | 首次挂载时请求焦点。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `tabIndex` | `number` | 否 | — | 控制键盘焦点顺序。-1 允许代码聚焦并跳过 Tab 遍历。 |
| `title` | `string` | 否 | — | 原生 title 提示，不能代替可见标签。 |
| `inputMode` | `"text" \| "none" \| "search" \| "tel" \| "url" \| "email" \| "numeric" \| "decimal"` | 否 | — | 提示移动设备显示哪种键盘，输入格式仍须校验。 |
| `aria-describedby` | `string` | 否 | — | 描述文本的元素 ID，多个 ID 用空格分隔。 |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | 否 | — | 向辅助技术说明当前值未通过校验。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `aria-labelledby` | `string` | 否 | — | 提供无障碍名称的一个或多个元素 ID。 |
| `onFocus` | `React.FocusEventHandler<HTMLSelectElement>` | 否 | — | 元素或内部控件获得焦点时触发。 |
| `onBlur` | `React.FocusEventHandler<HTMLSelectElement>` | 否 | — | 元素或内部控件失去焦点时触发。 |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLSelectElement>` | 否 | — | 键盘按下时触发，使用 event.key 识别按键。 |
| `onClick` | `React.MouseEventHandler<HTMLSelectElement>` | 否 | — | 接收 React 点击事件。 |
| `autoComplete` | `string` | 否 | — | 给浏览器的自动填充提示，具体行为取决于浏览器。 |
| `required` | `boolean` | 否 | — | 要求提供有效值，表单提交前会检查。 |
| `ref` | `React.Ref<HTMLSelectElement>` | 否 | — | 获取底层元素，用于聚焦、测量或表单操作。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
interface TreeOption extends Option {
  children?: readonly TreeOption[]
  group?: string
  keywords?: string[]
  description?: string
}

type Option = { label: string; value: string; disabled?: boolean }

type ComponentSize = 'small' | 'medium' | 'large'
```

## 使用建议

- 为输入控件关联可见标签。提交表单时给原生字段设置 name。
- Select 和 TreeSelect 传 mode="multiple" 使用字符串数组多选。单选和树选择的值必须全局唯一，级联选择要求同级唯一。普通无分组、无描述、无自定义渲染的平面选项超过 200 条后默认启用固定行高虚拟化。通过 virtual={false} 保留完整原生选项。
- 受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
