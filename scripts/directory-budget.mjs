// Bound the entire base64 source before the first read. Larger catalogs
// may keep selected releases web-only via the reviewed host registry.
export const offlineLimit = 16 * 1024 * 1024
export function offlineEntries(entries) {
  const chosen = entries.filter((item) => item.offline !== false)
  let size = 0
  for (const item of chosen) {
    if (!Number.isSafeInteger(item.bytes) || item.bytes < 1 || item.bytes > offlineLimit - size)
      throw new Error('Offline directory exceeds 16 MiB. Mark web-only entries with offline: false.')
    size += item.bytes
  }
  return chosen
}
