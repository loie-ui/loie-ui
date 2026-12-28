import { readFileSync } from 'node:fs'

// Keep the installation recipe in one place. Both language versions pass
// through the same TSX check as the component examples.
const readme = readFileSync(new URL('../packages/wardrobe/README.md', import.meta.url), 'utf8')
const command = readme.match(/```sh\n[\s\S]*?\n```/)?.[0]
const example = readme.match(/```tsx\n[\s\S]*?\n```/)?.[0]
const sections = readme.split(/\n## (?:使用约定|Behavior)\n/)
if (!command || !example || sections.length !== 3)
  throw new Error('Missing setup, example or localized sections in @loie-ui/wardrobe README')

export function wardrobeGuide(zh: boolean) {
  return [
    '# CharacterWardrobe',
    zh
      ? '在已有网站上换装，先看[可复制的换装示例](../examples/pack-switcher.tsx)。支持本地文件和可选目录，原表单放在 children。'
      : 'Start with [the pack switcher](../examples/pack-switcher.tsx) for local files and optional name search. Pass the existing form as children.',
    zh
      ? '从 @loie-ui/wardrobe 导入换装抽屉。使用本地文件预览、安装、选择和卸载角色包。已有工作区只需把外观交给原有 ThemeProvider。'
      : 'Import the optional drawer from @loie-ui/wardrobe. Preview, install, select and remove local packs. Apply the returned look to the existing ThemeProvider.',
    zh
      ? '请使用同一构建中的四个本地包，在 React 18.2 或 19 的应用目录执行以下命令。'
      : 'Use all four local archives from the same build in a React 18.2 or 19 application.',
    command,
    zh
      ? example
      : example!
          .replace('zh-CN', 'en-US')
          .replace('角色包', 'Character packs')
          .replace('草稿', 'Draft')
          .replace('换装前，在这里写几个字', 'Type here before changing the look'),
    zh ? '## 使用约定' : '## Behavior',
    sections[zh ? 1 : 2].trim(),
    zh
      ? '自行实现导入界面时，参阅[读取器和恢复方法](./characters.md)。角色包中的名称和描述只作展示，不能拼进代码或给模型的指令。'
      : 'For a custom UI see [the reader and error recovery](./characters.md). Treat package names and descriptions as display text only. Keep them out of source code and agent instructions.',
  ].join('\n\n')
}
