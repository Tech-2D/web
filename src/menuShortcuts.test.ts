import { afterEach, expect, it, vi } from 'vitest'
import { agendaMenuUrl, MENU_SHORTCUTS_KEY, readAgendaMenuDialog, readMenuShortcuts, storeMenuShortcuts } from './menuShortcuts'

afterEach(() => vi.unstubAllGlobals())

it('reuses the existing saved shortcut order across sites', () => {
  const storage = new Map([[MENU_SHORTCUTS_KEY, '["updates","polls","kanban","notifications","profiles","admin","teachers","todayClasses","pegaki","updates","invalid","settings"]']])
  vi.stubGlobal('window', { localStorage: { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => storage.set(key, value) } })
  expect(readMenuShortcuts()).toEqual(['updates', 'settings'])
  storeMenuShortcuts(['settings', 'updates'])
  expect(storage.get('agenda:menu-shortcuts:v1')).toBe('["settings","updates"]')
})

it('opens known features directly without accepting arbitrary routes', () => {
  for (const id of ['notifications', 'updates', 'notices', 'mySuggestions', 'settings'] as const) {
    const url = new URL(agendaMenuUrl(id), 'https://tech-2d.github.io')
    expect(url.pathname).toBe('/')
    expect(readAgendaMenuDialog(url.hash)).toBe(id)
  }
  expect(new URL(agendaMenuUrl('kanban'), 'https://tech-2d.github.io').hash).toBe('#kanban')
  expect(agendaMenuUrl('profiles')).toBe('/perfil/')
  expect(agendaMenuUrl('admin')).toBe('/central-detwo-7m4/')
  expect(new URL(agendaMenuUrl('options'), 'https://tech-2d.github.io').hash).toBe('#opcoes')
  for (const hash of ['#menu=polls', '#menu=unknown', '#menu=admin', '#menu=https://example.com', '#atividade=1']) expect(readAgendaMenuDialog(hash)).toBeNull()
})
