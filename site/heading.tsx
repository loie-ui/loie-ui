import { themeArtwork, useTheme } from '@loie-ui/react'

export function Heading({ title, subtitle }: { title: string; subtitle: string }) {
  const { theme, resolvedMode } = useTheme()
  return (
    <div className="mini-hero">
      <img className="panorama" src={themeArtwork(theme, resolvedMode)} alt="" />
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
    </div>
  )
}
