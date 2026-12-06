// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { User } from 'firebase/auth'
import { afterEach, expect, it, vi } from 'vitest'
import { AgendaClosureAdmin } from './AgendaClosureAdmin'
import { PortalAvailability } from './portalAvailability'

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

it('changes Agenda availability independently of weekly email', async () => {
  const update = vi.fn()
  let agendaEnabled = true
  let pausedUntil: string | null = null
  const request = vi.fn(async (url: string, options: RequestInit) => {
    if (url.endsWith('agenda-availability')) {
      if (options.method === 'POST') agendaEnabled = JSON.parse(String(options.body)).enabled
      return Response.json({ enabled: agendaEnabled })
    }
    expect(url).toMatch(/weekly-digest-pause$/)
    if (options.method === 'POST') {
      pausedUntil = JSON.parse(String(options.body)).action === 'pause'
        ? new Date(Date.now() + 7 * 86400000).toISOString() : null
    }
    return Response.json({ pausedUntil })
  })
  vi.stubGlobal('fetch', request)
  render(<PortalAvailability.Provider value={{ agenda: true, teachers: true, update }}>
    <AgendaClosureAdmin user={{ uid: 'admin', getIdToken: async () => 'fixture' } as User} />
  </PortalAvailability.Provider>)

  fireEvent.click(await screen.findByRole('button', { name: 'Desativar Agenda' }))
  await screen.findByText('Página Agenda desativada no portal')
  expect(update).toHaveBeenLastCalledWith('agenda', false)
  expect(screen.getByText('Nenhuma pausa programada.')).toBeTruthy()

  fireEvent.click(screen.getByRole('button', { name: 'Pausar envios' }))
  await screen.findByText(/Envios pausados até/)
  expect(screen.getByText('Página Agenda desativada no portal')).toBeTruthy()

  fireEvent.click(screen.getByRole('button', { name: 'Reativar Agenda' }))
  await screen.findByText('Página Agenda disponível no portal')
  expect(update).toHaveBeenLastCalledWith('agenda', true)
  expect(screen.getByText(/Envios pausados até/)).toBeTruthy()
})
