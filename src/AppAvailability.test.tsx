// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { User } from 'firebase/auth'
import { afterEach, expect, it, vi } from 'vitest'
import App from './App'
import { PortalAvailability } from './portalAvailability'
import { redirectToNotes } from './sitePaths'
import { observeCatalog } from './publicQueries'

vi.mock('./KanbanPage', () => ({ default: () => <h1>Meu Kanban</h1> }))
vi.mock('./AdminPage', () => ({ default: () => <h1>Painel de administração</h1> }))
vi.mock('./publicQueries', () => ({ observeCatalog: vi.fn() }))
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

  window.history.replaceState(null, '', '/#opcoes')
  const options = renderApp()
  expect(screen.getByRole('link', { name: 'Ir para Notas' }).getAttribute('href')).toBe('/notas/')
  expect(screen.queryByRole('button', { name: 'Voltar para a Agenda' })).toBeNull()
  options.unmount()

  window.history.replaceState(null, '', '/central-detwo-7m4/manutencao/virada-de-ano/')
  renderApp()
  await screen.findByRole('heading', { name: 'Painel de administração' })
  expect(redirectToNotes).toHaveBeenCalledTimes(1)
})

it('retrieves the class agenda again after a catalog error', () => {
  const unsubscribe = vi.fn()
  const catalog = vi.mocked(observeCatalog)
  catalog.mockImplementationOnce((_resource, _change, error) => {
    error()
    return unsubscribe
  }).mockImplementationOnce((_resource, change) => {
    const agenda = { activities: [], updates: [], meta: { generatedAt: '', stale: false } }
    change(agenda)
    return vi.fn()
  })
  render(<PortalAvailability.Provider value={{ agenda: true, teachers: false, update: vi.fn() }}>
    <App user={{ uid: 'fixture' } as User} session={{ profile: null, classLink: {
      classes: ['2° TECH D'],
      link: { className: '2° TECH D', changedAt: '', requestedClass: null, requestedAt: null },
      availableAt: null,
      canChange: true,
    } }} onClassSaved={vi.fn()} />
  </PortalAvailability.Provider>)

  expect(screen.getByRole('alert').textContent).toContain('Não foi possível carregar')
  fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
  expect(unsubscribe).toHaveBeenCalled()
  expect(catalog).toHaveBeenCalledTimes(2)
  expect(catalog.mock.calls[1][3]).toBe('2° TECH D')
  expect(screen.queryByRole('alert')).toBeNull()
})
