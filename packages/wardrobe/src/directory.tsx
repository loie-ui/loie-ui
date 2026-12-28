'use client'

import { useState } from 'react'
import { Button, Input, useTheme } from '@loie-ui/react'
import { CharacterPackError, MAX_PACK_BYTES } from '@loie-ui/characters'
import { previewDirectoryRelease, type DirectoryRelease } from '@loie-ui/characters/directory'
import type { WardrobeCatalogProps } from './types'

/** A build-time snapshot reviewed by the host. There is no URL field. */
export interface WardrobeDirectory {
  entries: readonly (DirectoryRelease & { name: readonly string[] })[]
  revoked: readonly string[]
}

function requireEntry(valid: unknown): asserts valid {
  if (!valid)
    throw new CharacterPackError('DIRECTORY_ENTRY', 'directory', 'Check the reviewed directory snapshot')
}
const digest = (value: unknown) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
const normalized = (s: string) => s.normalize('NFKC').trim().toLowerCase()
function label(value: unknown) {
  return (
    typeof value === 'string' &&
    value === value.trim() &&
    !!value &&
    value.length <= 72 &&
    [...value].length <= 36 &&
    !/[<>\p{C}\p{Default_Ignorable_Code_Point}]/u.test(value)
  )
}

// Copy only the fields the directory uses. A mutation of the app's source
// object after the review UI was built cannot repoint a later preview.
function takeSnapshot(index: WardrobeDirectory) {
  requireEntry(
    index &&
      Array.isArray(index.entries) &&
      index.entries.length <= 64 &&
      Array.isArray(index.revoked) &&
      index.revoked.length <= 256,
  )
  const revoked = new Set<string>()
  for (const id of index.revoked) {
    requireEntry(digest(id) && !revoked.has(id))
    revoked.add(id)
  }
  const keys = new Set<string>(),
    files = new Set<string>()
  const entries = Array.from(index.entries, (raw: WardrobeDirectory['entries'][number]) => {
    requireEntry(raw && typeof raw === 'object')
    const { key, version, bytes, fingerprint, name } = raw
    requireEntry(
      typeof key === 'string' &&
        key.length <= 97 &&
        key.split('/').length === 2 &&
        key
          .split('/')
          .every(
            (part) =>
              part.length <= 48 &&
              /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(part) &&
              part !== 'constructor' &&
              part !== 'prototype',
          ) &&
        !keys.has(key),
    )
    requireEntry(
      typeof version === 'string' &&
        /^(?:0|[1-9]\d{0,8})(?:\.(?:0|[1-9]\d{0,8})){2}$/.test(version) &&
        Number.isSafeInteger(bytes) &&
        bytes > 0 &&
        bytes <= MAX_PACK_BYTES &&
        digest(fingerprint) &&
        !files.has(fingerprint) &&
        !revoked.has(fingerprint),
    )
    requireEntry(Array.isArray(name) && name.length === 2 && label(name[0]) && label(name[1]))
    keys.add(key)
    files.add(fingerprint)
    const title = [name[0], name[1]] as const
    return { key, version, bytes, fingerprint, title, terms: [key, ...title].map(normalized) }
  })
  return { entries, revokedFingerprints: Object.freeze([...revoked]) }
}

/** Call once outside render. Spread the returned props on CharacterWardrobe.
 * Matching and navigation are local. Only a preview click may fetch a file.
 * The drawer owns cancellation, verification and the separate install action.
 */
export function createWardrobeDirectory(index: WardrobeDirectory) {
  const { entries, revokedFingerprints } = takeSnapshot(index)

  function Catalog({ disabled, selected, preview }: WardrobeCatalogProps) {
    const { t } = useTheme()
    const [filter, setFilter] = useState('')
    const [linked, setLinked] = useState(!!selected)
    const query = normalized(filter)
    const results = linked
      ? entries.filter((item) => item.fingerprint === selected)
      : entries.filter((item) => item.terms.some((s) => s.includes(query)))

    return (
      <div className="wardrobe-directory">
        {linked ? (
          <Button
            type="button"
            size="small"
            variant="text"
            disabled={disabled}
            onClick={() => setLinked(false)}
          >
            {t('浏览全部角色包', 'Browse all packs')}
          </Button>
        ) : (
          <Input
            type="search"
            readOnly={disabled}
            aria-label={t('搜索角色包', 'Find a pack')}
            placeholder={t('搜索中文名、英文名或发布者/标识', 'Search by name or publisher/id')}
            value={filter}
            maxLength={128}
            onChange={(event) => setFilter(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.preventDefault()
            }}
          />
        )}
        {!results.length && (
          <p role="status">
            {linked
              ? t('这个版本不在当前目录中。', 'This version is not in the current catalog.')
              : entries.length
                ? t('没有找到匹配的角色包。', 'No matching packs.')
                : t(
                    '目录里还没有角色包。你仍可导入本地文件。',
                    'No packs are listed yet. You can import a local file.',
                  )}
          </p>
        )}
        {results.map((entry) => {
          const name = t(...entry.title)
          return (
            <div key={entry.fingerprint} className="wardrobe-directory-item">
              <div>
                <strong>
                  <bdi>{name}</bdi>
                </strong>
                <p>
                  <bdi>{entry.key}</bdi> · {entry.version} · {Math.ceil(entry.bytes / 1024)} KiB
                </p>
              </div>
              <Button
                type="button"
                size="small"
                variant="outline"
                disabled={disabled}
                aria-label={t('预览 ' + name, 'Preview ' + name) + ' · ' + entry.key}
                onClick={(event) =>
                  preview(async (reader, signal) => {
                    const pack = await previewDirectoryRelease(reader, entry, { signal })
                    if (pack.content.manifest.name.some((part, i) => part !== entry.title[i]))
                      throw new CharacterPackError(
                        'DIRECTORY_CHANGED',
                        'directory',
                        'The display name changed',
                      )
                    return pack
                  }, event.currentTarget)
                }
              >
                {t('预览', 'Preview')}
              </Button>
            </div>
          )
        })}
      </div>
    )
  }

  return Object.freeze({ catalog: Catalog, revokedFingerprints })
}
