import assert from 'node:assert/strict'
import test from 'node:test'
import {
  calculateStorageUsage,
  formatStorageSize,
  formatStorageUsage,
} from '../src/lib/storage-usage.ts'

test('sums known document sizes and flags unknown sizes', () => {
  assert.deepEqual(
    calculateStorageUsage([{ file_size: 1200 }, { file_size: 800 }, { file_size: null }]),
    { totalBytes: 2000, hasUnknownSizes: true },
  )
})

test('returns a complete zero usage for an empty document list', () => {
  assert.deepEqual(calculateStorageUsage([]), { totalBytes: 0, hasUnknownSizes: false })
})

test('formats bytes using B, KB, MB and GB units with at most two decimal places', () => {
  assert.equal(formatStorageSize(512), '512 B')
  assert.equal(formatStorageSize(1024), '1 KB')
  assert.equal(formatStorageSize(1600), '1.56 KB')
  assert.equal(formatStorageSize(1024 * 1024), '1 MB')
  assert.equal(formatStorageSize(1024 * 1024 * 1024), '1 GB')
})

test('shows a small increase at GB scale to two decimal places', () => {
  assert.equal(formatStorageSize(1024 ** 3 + 10 * 1024 ** 2), '1.01 GB')
})

test('keeps the byte sum exact and formats the displayed usage', () => {
  const usage = calculateStorageUsage([
    { file_size: 1024 ** 3 },
    { file_size: 10 * 1024 ** 2 },
  ])

  assert.deepEqual(usage, { totalBytes: 1_084_227_584, hasUnknownSizes: false })
  assert.equal(formatStorageUsage(usage), '1.01 GB בשימוש')
})

test('shows at least when one or more document sizes are unknown', () => {
  const usage = calculateStorageUsage([{ file_size: 2048 }, { file_size: null }])

  assert.equal(formatStorageUsage(usage), 'לפחות 2 KB בשימוש')
})
