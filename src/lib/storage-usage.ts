export interface StorageSizedDocument {
  file_size: number | null
}

export interface StorageUsage {
  totalBytes: number
  hasUnknownSizes: boolean
}

export function calculateStorageUsage(documents: readonly StorageSizedDocument[]): StorageUsage {
  let totalBytes = 0
  let hasUnknownSizes = false

  for (const document of documents) {
    if (document.file_size === null) {
      hasUnknownSizes = true
    } else {
      totalBytes += document.file_size
    }
  }

  return { totalBytes, hasUnknownSizes }
}

export function formatStorageSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`

  const units = ['KB', 'MB', 'GB']
  let size = bytes
  let unitIndex = -1

  do {
    size /= 1024
    unitIndex += 1
  } while (size >= 1024 && unitIndex < units.length - 1)

  const formattedSize = size.toFixed(2).replace(/\.?0+$/, '')
  return `${formattedSize} ${units[unitIndex]}`
}

export function formatStorageUsage(usage: StorageUsage): string {
  const sizeLabel = `${usage.hasUnknownSizes ? 'לפחות ' : ''}${formatStorageSize(usage.totalBytes)} בשימוש`
  return sizeLabel
}
