// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import type { User } from 'firebase/auth'
import { afterEach, expect, it, vi } from 'vitest'
import App from './App'
import { PortalAvailability } from './portalAvailability'
import { redirectToNotes } from './sitePaths'

vi.mock('./KanbanPage', () => ({ default: () => <h1>Meu Kanban</h1> }))
vi.mock('./AdminPage', () => ({ default: () => <h1>Painel de administração</h1> }))
vi.mock('./sitePaths', async original => ({
  ...await original<typeof import('./sitePaths')>(),
  redirectToNotes: vi.fn(),
}))
afterEach(() => { cleanup(); vi.clearAllMocks(); window.history.replaceState(null, '', '/') })

it('redirects the closed calendar to Notas and keeps Kanban accessible', async () => {
  const renderApp = () => render(<PortalAvailability.Provider value={{ agenda: false, teachers: true, update: vi.fn() }}>
    <App user={{ uid: 'fixture' } as User} session={{ profile: null, classLink: {
      classes: [], link: null, availableAt: null, canChange: true,
    } }} onClassSaved={vi.fn()} />
  </PortalAvailability.Provider>)

  const calendar = renderApp()
  expect(redirectToNotes).toHaveBeenCalledTimes(1)
  expect(screen.getByRole('link', { name: 'Ir para Notas' }).getAttribute('href')).toBe('/notas/')
  expect(screen.queryByRole('link', { name: 'Agenda' })).toBeNull()
  calendar.unmount()

  window.history.replaceState(null, '', '/#kanban')
  const kanban = renderApp()
  await screen.findByRole('heading', { name: 'Meu Kanban' })
  kanban.unmount()

  window.history.replaceState(null, '', '/central-detwo-7m4/manutencao/virada-de-ano/')
  renderApp()
  await screen.findByRole('heading', { name: 'Painel de administração' })
  expect(redirectToNotes).toHaveBeenCalledTimes(1)
})
