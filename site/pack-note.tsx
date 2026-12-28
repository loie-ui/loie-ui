import { useTheme } from '@loie-ui/react'

export function PackNote({ external }: { external: boolean }) {
  const { locale, t } = useTheme()
  if (!external) return null
  return (
    <p className="pack-note">
      {t(
        '当前外观来自角色包。请安装 @loie-ui/characters，将用户选择的 .aur 文件作为 bytes 传入。',
        'This example uses a character pack. Install @loie-ui/characters and pass the selected .aur file as bytes.',
      )}{' '}
      <a href={'./ai/' + locale + '/characters.md'}>
        {t('查看完整接入方法', 'Read the integration guide')} ↗
      </a>
    </p>
  )
}
