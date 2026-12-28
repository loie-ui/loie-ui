// This file is copied into an empty application, outside the workspace.
import { useState } from 'react'
import { Button, DeskCompanion, Input, ThemeProvider } from '@loie-ui/react'
import { CharacterWardrobe, type WardrobeLook } from '@loie-ui/wardrobe'

export function App({ namespace = 'test-app' }: { namespace?: string }) {
  const [open, setOpen] = useState(false)
  const [look, setLook] = useState<WardrobeLook>({})
  const [reset, setReset] = useState(0)
  return (
    <ThemeProvider id="workspace" pack={look.pack} theme="neutral" locale="zh-CN">
      <Input id="draft" aria-label="业务草稿" />
      <Button onClick={() => setOpen(true)}>换装</Button>
      <Button onClick={() => setReset((value) => value + 1)}>恢复默认</Button>
      {look.companion && (
        <aside id="pet">
          <DeskCompanion skin={look.companion} variant={look.variant} motion={look.motion} />
        </aside>
      )}
      <CharacterWardrobe
        open={open}
        onOpenChange={setOpen}
        onApply={setLook}
        namespace={namespace}
        resetKey={reset}
      />
    </ThemeProvider>
  )
}
