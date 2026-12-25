import assert from 'node:assert/strict'
import test from 'node:test'
import {
  applyTheme,
  DEFAULT_THEME,
  getThemeStorageKey,
  loadThemePreference,
  saveThemePreference,
} from '../src/theme/theme-preference.ts'

function createStorage() {
  const values = new Map()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  }
}

test('uses light mode when a user has no saved preference', () => {
  assert.equal(loadThemePreference('user-a', createStorage()), DEFAULT_THEME)
})

test('persists a theme per user and restores it', () => {
  const storage = createStorage()
  saveThemePreference('user-a', 'dark', storage)
  saveThemePreference('user-b', 'light', storage)

  assert.equal(loadThemePreference('user-a', storage), 'dark')
  assert.equal(loadThemePreference('user-b', storage), 'light')
  assert.equal(getThemeStorageKey('user-a'), 'docusmart:theme:user-a')
})

test('falls back to light mode for an invalid saved value', () => {
  const storage = createStorage()
  storage.setItem(getThemeStorageKey('user-a'), 'system')

  assert.equal(loadThemePreference('user-a', storage), 'light')
})

test('applies the selected theme through the data-theme attribute', () => {
  const root = { dataset: {} }
  applyTheme('dark', root)

  assert.deepEqual(root.dataset, { theme: 'dark' })
})
