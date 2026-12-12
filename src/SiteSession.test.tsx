// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { SiteSession } from './SiteSession'
import type { User } from 'firebase/auth'
import type { AgendaSession } from './agendaSession'

const account = vi.hoisted(() => ({ uid: 'fixture', getIdToken: async () => 'fixture-token' }))
const authState = vi.hoisted(() => ({ signedIn: true }))
vi.mock('./firebase', async importOriginal => ({ ...await importOriginal<typeof import('./firebase')>(), auth: { currentUser: account } }))
vi.mock('firebase/auth', async importOriginal => ({ ...await importOriginal<typeof import('firebase/auth')>(),
  onAuthStateChanged: (_auth: unknown, callback: (user: typeof account | null) => void) => {
    callback(authState.signedIn ? account : null)
    return () => {}
  },
}))

afterEach(() => { cleanup(); vi.unstubAllGlobals(); authState.signedIn = true })

it('requires a complete name and a class from the catalog before requesting signup', async () => {
  authState.signedIn = false
  const request = vi.fn().mockResolvedValue(Response.json({ classes: ['2° TECH D'] }))
  vi.stubGlobal('fetch', request)
  render(<SiteSession destination="a Agenda"><p>Conteúdo protegido</p></SiteSession>)
  fireEvent.click(await screen.findByRole('button', { name: 'Criar conta' }))
  await screen.findByRole('option', { name: '2° TECH D' })
  const submit = screen.getByRole<HTMLButtonElement>('button', { name: 'Criar conta' })
  expect(submit.disabled).toBe(true)
  fireEvent.change(screen.getByLabelText('Turma'), { target: { value: '2° TECH D' } })
  fireEvent.change(screen.getByLabelText('Nome e sobrenome'), { target: { value: 'Daniel' } })
  fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'student@example.test' } })
  fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'password' } })
  fireEvent.click(submit)
  expect((await screen.findByRole('alert')).textContent).toBe('Informe seu nome e sobrenome.')
  expect(request).toHaveBeenCalledTimes(1)
})

it('offers a manual retry after temporary failures and renders only after access is confirmed', async () => {
  let finishRetry!: (response: Response) => void
  const request = vi.fn()
    .mockResolvedValueOnce(Response.json({}, { status: 503 }))
    .mockResolvedValueOnce(Response.json({}, { status: 503 }))
    .mockImplementationOnce(() => new Promise<Response>(resolve => { finishRetry = resolve }))
  vi.stubGlobal('fetch', request)
  render(<SiteSession destination="a Agenda"><p>Conteúdo protegido</p></SiteSession>)

  await screen.findByRole('heading', { name: 'Não foi possível verificar seu acesso' })
  expect(screen.queryByText('Conteúdo protegido')).toBeNull()
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Verificar novamente' })) })
  expect(screen.getByRole('status').textContent).toContain('Verificando sua sessão')
  expect(screen.queryByText('Conteúdo protegido')).toBeNull()
  expect(request).toHaveBeenCalledTimes(3)
  finishRetry(new Response(null, { status: 204 }))
  await screen.findByText('Conteúdo protegido')
})

it('recovers a temporary access failure before showing the error screen', async () => {
  const request = vi.fn()
    .mockResolvedValueOnce(Response.json({}, { status: 503 }))
    .mockResolvedValueOnce(new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', request)
  render(<SiteSession destination="a área de Notas"><p>Conteúdo protegido</p></SiteSession>)

  expect(screen.queryByText('Conteúdo protegido')).toBeNull()
  await screen.findByText('Conteúdo protegido')
  expect(request).toHaveBeenCalledTimes(2)
  expect(screen.queryByRole('heading', { name: 'Não foi possível verificar seu acesso' })).toBeNull()
})

it('shows separate instructions for a confirmed account block', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ code: 'agenda-access-blocked' }, { status: 403 })))
  render(<SiteSession destination="a Agenda"><p>Conteúdo protegido</p></SiteSession>)

  await screen.findByRole('heading', { name: 'Acesso ao portal bloqueado' })
  expect(screen.getByText('Fale com a administração do portal para obter ajuda.')).toBeDefined()
  expect(screen.queryByText('Conteúdo protegido')).toBeNull()
})

it('hides protected content when the browser preserves the page for back navigation', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 204 })))
  const view = render(<SiteSession destination="a Agenda"><p>Conteúdo protegido</p></SiteSession>)
  await screen.findByText('Conteúdo protegido')

  window.dispatchEvent(Object.assign(new Event('pagehide'), { persisted: false }))
  expect(document.documentElement.hasAttribute('data-site-restore-pending')).toBe(false)
  window.dispatchEvent(Object.assign(new Event('pagehide'), { persisted: true }))
  expect(document.documentElement.hasAttribute('data-site-restore-pending')).toBe(true)
  view.unmount()
  expect(document.documentElement.hasAttribute('data-site-restore-pending')).toBe(false)
})

it('waits for the Agenda context returned by the same bearer request', async () => {
  let finish!: (response: Response) => void
  const request = vi.fn(() => new Promise<Response>(resolve => { finish = resolve }))
  vi.stubGlobal('fetch', request)
  const content = vi.fn((_user: User, session: AgendaSession) => <p>{session.profile?.role} da turma {session.classLink.link?.className}</p>)

  await act(async () => {
    render(<SiteSession destination="a Agenda">{content}</SiteSession>)
  })
  expect(content).not.toHaveBeenCalled()
  expect(request).toHaveBeenCalledTimes(1)
  expect(request).toHaveBeenCalledWith(expect.stringMatching(/\/api\/session\/access\?agenda=1$/),
    expect.objectContaining({ headers: { Authorization: 'Bearer fixture-token' } }))

  finish(Response.json({
    profile: { role: 'representante', turmaId: '2° TECH D' },
    classLink: { classes: ['2° TECH D'], link: { className: '2° TECH D' }, canChange: false, availableAt: null },
    screen: null,
  }))
  await screen.findByText('representante da turma 2° TECH D')
})

it('keeps the direct Professores route closed until the session reports it enabled', async () => {
  const fetchAccess = vi.fn()
    .mockResolvedValueOnce(new Response(null, { status: 204, headers: { 'X-Portal-Teachers': 'disabled', 'X-Portal-Agenda': 'enabled' } }))
    .mockResolvedValueOnce(new Response(null, { status: 204, headers: { 'X-Portal-Teachers': 'enabled' } }))
  vi.stubGlobal('fetch', fetchAccess)
  render(<SiteSession destination="Professores" teachersPage><p>Grade de horários</p></SiteSession>)

  await screen.findByRole('heading', { name: 'A página Professores está indisponível' })
  expect(screen.queryByText('Grade de horários')).toBeNull()
  expect(screen.getByRole('link', { name: 'Voltar à Agenda' }).getAttribute('href')).toBe('/')
  await act(async () => { window.dispatchEvent(new Event('focus')) })
  await screen.findByText('Grade de horários')
})

it('offers a direct link to Notas when Professores and Agenda are unavailable', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204, headers: {
    'X-Portal-Teachers': 'disabled', 'X-Portal-Agenda': 'disabled',
  } })))
  render(<SiteSession destination="Professores" teachersPage><p>Grade de horários</p></SiteSession>)
  expect((await screen.findByRole('link', { name: 'Ir para Notas' })).getAttribute('href')).toBe('/notas/')
  expect(screen.queryByText('Grade de horários')).toBeNull()
})
