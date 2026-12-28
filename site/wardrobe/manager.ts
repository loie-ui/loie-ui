import type { WardrobeSample } from '@loie-ui/wardrobe'
import { choices, samplePack } from './presets'

// Stable keys keep previously saved packs accessible after the npm name change.
export const storageKey = 'aurelia.local-characters.v1'
export const samples: WardrobeSample[] = choices.map((item) => ({
  id: item.id,
  name: item.name,
  theme: item.theme,
  load: async () => samplePack(item),
}))
