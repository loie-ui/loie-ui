// An independent host compiled against the optional public entry point.
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Button, DeskCompanion, Input, ThemeProvider } from '@loie-ui/react'
import { CharacterWardrobe, type WardrobeLook } from '@loie-ui/wardrobe'
import { createWardrobeDirectory, type WardrobeDirectory } from '@loie-ui/wardrobe/directory'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'
import '@loie-ui/wardrobe/style.css'

const snapshot: WardrobeDirectory = JSON.parse(document.getElementById('catalog')!.textContent!)
const directory = createWardrobeDirectory(snapshot)
const selectedEntry = location.hash.slice(1) || undefined

function DirectoryApp() {
  const [open, setOpen] = useState(false)
  const [english, setEnglish] = useState(false)
  const [look, setLook] = useState<WardrobeLook>({ restoring: true })
  return (
    <ThemeProvider id="workspace" theme="neutral" locale={english ? 'en-US' : 'zh-CN'} pack={look.pack}>
      <Input id="draft" aria-label="Draft" />
      <Button onClick={() => setEnglish(!english)}>{english ? '中文' : 'English'}</Button>
      <Button disabled={look.restoring} onClick={() => setOpen(true)}>
        {english ? 'Open packs' : '换装'}
      </Button>
      {look.companion && (
        <aside id="pet">
          <DeskCompanion skin={look.companion} variant={look.variant} motion={look.motion} />
        </aside>
      )}
      <CharacterWardrobe
        {...directory}
        namespace="directory-consumer"
        selectedEntry={selectedEntry}
        open={open}
        onOpenChange={setOpen}
        onApply={setLook}
      />
    </ThemeProvider>
  )
}

createRoot(document.getElementById('root')!).render(<DirectoryApp />)
