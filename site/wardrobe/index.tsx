import { useTheme } from '@loie-ui/react'
import { hostArt } from './host-art'
import { localPreview } from './local-preview'
import { CharacterWardrobe, type WardrobeCatalogProps, type WardrobeLook } from '@loie-ui/wardrobe'
import { Directory, reviewEntry } from './directory'
import { hasCatalog } from './releases'
import published from '../cast/catalog.json'
import { samples, storageKey } from './manager'
import registry from './releases.json'
import '../../packages/wardrobe/src/style.css'
import './style.css'

const examples = typeof document === 'undefined' ? samples : [...localPreview(document), ...samples]

function Gallery({ disabled, selected, preview }: WardrobeCatalogProps) {
  return (
    <Directory
      shared={selected === 'collection' ? undefined : selected}
      disabled={disabled}
      onReview={(entry, trigger) =>
        preview((reader, signal) => reviewEntry(reader, entry, signal), trigger)
      }
    />
  )
}

export default function Wardrobe(props: {
  open: boolean
  onOpenChange: (value: boolean) => void
  onApply: (look: WardrobeLook) => void
  reset: number
  shared?: string
}) {
  const { t } = useTheme()
  return (
    <CharacterWardrobe
      defaultCompanionName={t('小白瓷', 'Xiaobaici')}
      artwork={hostArt}
      namespace="aurelia-site-demo"
      preferenceKey={storageKey}
      drawerTheme="glowpost"
      samples={examples}
      catalog={hasCatalog || registry.entries.length || props.shared ? Gallery : undefined}
      selectedEntry={props.shared ?? (hasCatalog ? 'collection' : undefined)}
      revokedFingerprints={hasCatalog ? published.revoked : registry.revoked}
      open={props.open}
      onOpenChange={props.onOpenChange}
      onApply={props.onApply}
      resetKey={props.reset}
    />
  )
}
