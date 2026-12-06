// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import type { User } from 'firebase/auth'
import { afterEach, expect, it, vi } from 'vitest'
import App from './App'
import { PortalAvailability } from './portalAvailability'

vi.mock('./KanbanPage', () => ({ default: () => <h1>Meu Kanban</h1> }))
afterEach(() => { cleanup(); window.history.replaceState(null, '', '/') })

it('shows the closed calendar notice while Kanban still opens on the same entry point', async () => {
  const renderApp = () => render(<PortalAvailability.Provider value={{ agenda: false, teachers: true, update: vi.fn() }}>
    <App user={{ uid: 'fixture' } as User} session={{ profile: null, classLink: {
      classes: [], link: null, availableAt: null, canChange: true,
    } }} onClassSaved={vi.fn()} />
  </PortalAvailability.Provider>)

  const calendar = renderApp()
  expect(screen.getByRole('heading', { name: 'A Agenda está indisponível' })).toBeDefined()
  expect(screen.queryByRole('link', { name: 'Agenda' })).toBeNull()
  calendar.unmount()

  window.history.replaceState(null, '', '/#kanban')
  renderApp()
  await screen.findByRole('heading', { name: 'Meu Kanban' })
})
