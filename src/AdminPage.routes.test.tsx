// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import AdminPage from './AdminPage'
import { loadOrClaimAdminProfile } from './adminAccess'

vi.mock('firebase/auth', async original => ({
  ...await original<typeof import('firebase/auth')>(),
  onAuthStateChanged: (_auth: unknown, callback: (user: object) => void) => {
    callback({ uid: 'fixture', email: 'admin@example.test' })
    return () => {}
  },
}))
vi.mock('./adminAccess', () => ({ loadOrClaimAdminProfile: vi.fn() }))
vi.mock('./dataClient', async original => ({
  ...await original<typeof import('./dataClient')>(),
  onSnapshot: () => () => {},
}))
vi.mock('./AgendaYearResetPanel', () => ({
  AgendaYearResetPanel: () => <h3>Limpeza de virada de ano</h3>,
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  window.history.replaceState(null, '', '/')
})

function renderPanel(path: string) {
  window.history.replaceState(null, '', path)
  return render(<AdminPage publicTurmaId="2° TECH D" classNames={['2° TECH D']}
    quickCreateDate={null} quickEditActivity={null} systemUpdates={[]} onReturnToCalendar={vi.fn()} pendingClassLinks={0} />)
}

it('opens a subsection directly and restores it with browser history', async () => {
  vi.mocked(loadOrClaimAdminProfile).mockResolvedValue({ role: 'superadmin' })
  renderPanel('/central-detwo-7m4/manutencao/virada-de-ano/')
  await screen.findByRole('heading', { name: 'Limpeza de virada de ano' })
  const nav = screen.getByRole('navigation', { name: 'Áreas do painel' })
  expect(within(nav).getByRole('link', { name: 'Virada de ano' }).getAttribute('aria-current')).toBe('page')

  fireEvent.click(within(nav).getByRole('button', { name: 'Agenda da turma' }))
  const link = within(nav).getByRole('link', { name: 'Atividades recorrentes' })
  expect(link.getAttribute('href')).toBe('/central-detwo-7m4/agenda/atividades-recorrentes/')
  fireEvent.click(link)
  expect(location.pathname).toBe('/central-detwo-7m4/agenda/atividades-recorrentes/')
  expect(within(nav).getByRole('link', { name: 'Atividades recorrentes', current: 'page' })).toBeDefined()
  window.history.back()
  await screen.findByRole('heading', { name: 'Limpeza de virada de ano' })
  window.history.forward()
  await within(nav).findByRole('link', { name: 'Atividades recorrentes', current: 'page' })
})

it('shows the representative section when an administrator-only link is opened by a representative', async () => {
  vi.mocked(loadOrClaimAdminProfile).mockResolvedValue({ role: 'representante', turmaId: '2° TECH D' })
  renderPanel('/central-detwo-7m4/manutencao/virada-de-ano/')
  const nav = await screen.findByRole('navigation', { name: 'Áreas do painel' })
  expect(within(nav).getByRole('link', { name: 'Atividades', current: 'page' })).toBeDefined()
  expect(screen.queryByRole('heading', { name: 'Limpeza de virada de ano' })).toBeNull()
})
