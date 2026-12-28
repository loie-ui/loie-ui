import { useState, type ReactNode } from 'react'
import { Button, DeskCompanion, ThemeProvider, useI18n } from '@loie-ui/react'
import { CharacterWardrobe, type WardrobeLook } from '@loie-ui/wardrobe'
import type { createWardrobeDirectory } from '@loie-ui/wardrobe/directory'

// Import the React, themes and wardrobe stylesheets once in your app.
// For name search, createWardrobeDirectory(reviewedIndex) once outside render.
// In an existing provider, use its props and add pack={look.pack} there.
export function PackSwitcher({
  namespace,
  directory,
  locale = 'zh-CN',
  children,
}: {
  namespace: string
  directory?: ReturnType<typeof createWardrobeDirectory>
  locale?: 'zh-CN' | 'en-US'
  children: ReactNode
}) {
  const [look, setLook] = useState<WardrobeLook>({ restoring: true })
  const [open, setOpen] = useState(false)
  const [reset, setReset] = useState(0)
  const [scope, setScope] = useState<HTMLDivElement | null>(null)

  return (
    <ThemeProvider theme="neutral" mode="system" locale={locale} pack={look.pack}>
      <Controls open={() => setOpen(true)} reset={look.pack ? () => setReset((n) => n + 1) : undefined} />
      <div ref={setScope}>{children}</div>
      {/* Reserve natural height for both the artwork and its controls. Only
        the companion can remount when a different revision is selected. */}
      {look.companion && !look.restoring && look.companionMode !== 'off' && (
        <div style={{ display: 'grid', flex: 'none', minBlockSize: 'max-content', minWidth: 0 }}>
          <DeskCompanion
            key={look.companionFingerprint}
            mode="inline"
            scope={scope}
            skin={look.companion}
            variant={look.variant}
            motion={look.motion}
          />
        </div>
      )}
      <CharacterWardrobe
        {...directory}
        namespace={namespace}
        open={open}
        onOpenChange={setOpen}
        onApply={setLook}
        resetKey={reset}
      />
    </ThemeProvider>
  )
}

function Controls({ open, reset }: { open: () => void; reset?: () => void }) {
  const { t } = useI18n()
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBlockEnd: 12 }}>
      <Button type="button" onClick={open}>
        {t('选择角色', 'Choose character')}
      </Button>
      {reset && (
        <Button type="button" variant="outline" onClick={reset}>
          {t('换回原配色', 'Restore colors')}
        </Button>
      )}
    </div>
  )
}
