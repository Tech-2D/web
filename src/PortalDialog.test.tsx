// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { PortalDialogHost } from './PortalDialog'
import { confirmAction, settlePortalDialog } from './confirmAction'
import { guardPortalLinks } from './portalNavigation'
import { RetentionPanel } from './RetentionPanel'

const { setDoc, pending } = vi.hoisted(() => ({ setDoc: vi.fn(), pending: vi.fn(() => [{ pending: 1 }]) }))
vi.mock('./queuedWrites', () => ({ queuedWrites: { pending } }))
vi.mock('./dataClient', async original => ({
  ...await original<typeof import('./dataClient')>(),
  setDoc,
  onSnapshot: (_ref: unknown, report: (snapshot: object) => void) => {
    report({ data: () => ({ days: 30 }) })
    return () => {}
  },
}))

beforeEach(() => {
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value: function (this: HTMLDialogElement) { this.open = true } },
    close: { configurable: true, value: function (this: HTMLDialogElement) { this.open = false } },
  })
})

afterEach(() => {
  settlePortalDialog(false)
  cleanup()
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
  vi.restoreAllMocks()
  setDoc.mockReset()
})

it('opens the portal confirmation with safe initial focus and saves the cleanup rule only after acceptance', async () => {
  render(<><RetentionPanel turmaId="2° TECH D" userId="admin" activityDates={['2000-01-01']} /><PortalDialogHost /></>)
  fireEvent.click(screen.getByRole('checkbox', { name: 'Ativar limpeza automática' }))
  const save = screen.getByRole('button', { name: 'Salvar regra' })
  fireEvent.click(save)
  const dialog = screen.getByRole('dialog', { name: /exclusão de atividades antigas/i })
  expect(within(dialog).getByText(/Após 24 horas/)).toBeDefined()
  expect(document.activeElement).toBe(within(dialog).getByRole('button', { name: 'Cancelar' }))
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
  expect(setDoc).not.toHaveBeenCalled()

  fireEvent.click(save)
  fireEvent.click(screen.getByRole('button', { name: 'Ativar exclusão automática' }))
  await waitFor(() => expect(setDoc).toHaveBeenCalledTimes(1))
  expect(setDoc.mock.calls[0][1]).toMatchObject({ turmaId: '2° TECH D', days: 30, enabled: true })
})

it('cancels on Escape and does not replace a confirmation in progress', async () => {
  render(<PortalDialogHost />)
  const options = { title: 'Excluir item?', confirmLabel: 'Excluir' }
  let result!: Promise<boolean>
  act(() => { result = confirmAction(options) })
  await expect(confirmAction(options)).resolves.toBe(false)
  fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
  await expect(result).resolves.toBe(false)
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('holds navigation when the save queue is pending and allows cancelling in the portal', () => {
  render(<><a href="/perfil/">Perfil</a><PortalDialogHost /></>)
  document.addEventListener('click', guardPortalLinks)
  try {
    expect(fireEvent.click(screen.getByRole('link', { name: 'Perfil' }))).toBe(false)
    const dialog = screen.getByRole('dialog', { name: 'Sair desta página?' })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  } finally { document.removeEventListener('click', guardPortalLinks) }
})
