// @vitest-environment jsdom
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { SiteNavigation } from './SiteNavigation'
import { PortalAvailability } from './portalAvailability'
import { classLinkRequest } from './classLink'
import type { User } from 'firebase/auth'

const { getDoc, account } = vi.hoisted(() => ({ getDoc: vi.fn(), account: { currentUser: null as { uid: string; getIdToken?: () => Promise<string> } | null } }))
vi.mock('./firebase', async importOriginal => ({ ...await importOriginal<typeof import('./firebase')>(), auth: account }))
vi.mock('./dataClient', async importOriginal => ({ ...await importOriginal<typeof import('./dataClient')>(), getDoc, onSnapshot: () => () => {} }))

afterEach(() => {
  cleanup()
  account.currentUser = null
  getDoc.mockReset()
  vi.unstubAllGlobals()
  sessionStorage.clear()
})

it('flags pending class changes in administration and clears the alert after a decision', async () => {
  const user = { uid: 'owner', getIdToken: async () => 'fixture' }
  account.currentUser = user
  const request = vi.fn()
    .mockResolvedValueOnce(Response.json({ pending: 1 }))
    .mockResolvedValueOnce(Response.json({}, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ ok: true }))
    .mockResolvedValueOnce(Response.json({ pending: 0 }))
  vi.stubGlobal('fetch', request)
  render(<SiteNavigation active="agenda" role="superadmin" showProfileReminder={false} />)
  const pending = await screen.findByRole('link', { name: 'Administração, há pendências' })
  expect(pending.classList.contains('site-navigation-admin-pending')).toBe(true)
  expect(request.mock.calls[0][0]).toMatch(/\/api\/admin\/class-links\?summary=1$/)
  await classLinkRequest(user as User, true, { action: 'approve' })
  await screen.findByRole('link', { name: 'Administração' })
  expect(request.mock.calls[1][1].body).toBe(request.mock.calls[2][1].body)
  expect(request).toHaveBeenCalledTimes(4)
})

it('connects all pages on the same origin and identifies the current page', () => {
  for (const active of ['agenda', 'professores', 'pegaki', 'kanban', 'profile'] as const) {
    const html = renderToStaticMarkup(createElement(SiteNavigation, { active }))
    expect(html).toContain('href="/"')
    expect(html).toContain('href="/professores/"')
    expect(html).toContain('href="/notas/"')
    expect(html).not.toContain('href="/pegaki/"')
    expect(html).toContain('>Notas</a>')
    expect(html).toContain('lucide-clipboard-list')
    expect(html).toContain('href="/#kanban"')
    expect(html).toContain('aria-label="Abrir menu" aria-haspopup="dialog" aria-expanded="false"')
    expect(html).not.toContain('target=')
    expect(html.match(/aria-current="page"/g)).toHaveLength(1)
    const paths = { agenda: '/', kanban: '/#kanban', profile: '/perfil/', professores: '/professores/', pegaki: '/notas/' }
    const currentLink = [...html.matchAll(/<a\b[^>]*>/g)].find(([tag]) => tag.includes('aria-current="page"'))?.[0]
    expect(currentLink).toContain(`href="${paths[active]}"`)
  }
})

it('shows the direct management link for the current Agenda role', () => {
  const navigation = (role?: 'representante' | 'superadmin', active: 'agenda' | 'professores' | 'pegaki' | 'admin' = 'pegaki') =>
    renderToStaticMarkup(createElement(SiteNavigation, { active, role }))

  expect(navigation()).not.toContain('href="/central-detwo-7m4/"')
  expect(navigation('representante')).toMatch(/href="\/central-detwo-7m4\/"[^]*?>Representante<\/a>/)
  expect(navigation('superadmin')).toMatch(/href="\/central-detwo-7m4\/"[^]*?>Administração<\/a>/)
  expect(navigation('superadmin', 'admin')).toContain('href="/central-detwo-7m4/" aria-current="page"')
  expect(navigation('superadmin', 'admin')).toContain('aria-label="Abrir menu"')
})

it('moves keyboard focus into the current view without replacing its fragment', () => {
  window.history.replaceState(null, '', '/#kanban')
  const scrollIntoView = vi.fn()
  try {
    render(<><SiteNavigation active="kanban" /><main id="inicio" tabIndex={-1}>Quadro</main></>)
    const content = screen.getByRole('main')
    content.scrollIntoView = scrollIntoView
    fireEvent.click(screen.getByRole('link', { name: 'Ir para o conteúdo' }))
    expect(document.activeElement).toBe(content)
    expect(window.location.hash).toBe('#kanban')
    expect(scrollIntoView).toHaveBeenCalledOnce()
  } finally {
    window.history.replaceState(null, '', '/')
  }
})

it('omits Professores from the shared navigation while the page is disabled', () => {
  render(<PortalAvailability.Provider value={{ agenda: true, teachers: false, update: vi.fn() }}>
    <SiteNavigation active="agenda" />
  </PortalAvailability.Provider>)
  expect(screen.queryByRole('link', { name: 'Professores' })).toBeNull()
  expect(screen.getByRole('link', { name: 'Agenda' })).toBeDefined()
  expect(screen.getByRole('link', { name: 'Notas' })).toBeDefined()
})

it('offers a direct link for an incomplete profile and remembers dismissal for the session', async () => {
  account.currentUser = { uid: 'student' }
  getDoc.mockResolvedValue({ data: () => ({ displayName: 'Lucas', className: ' ' }) })
  const first = render(<SiteNavigation active="agenda" />)
  const link = await screen.findByRole('link', { name: 'Completar perfil' })
  expect(link.getAttribute('href')).toBe('/perfil/#profiles-edit-title')
  expect(screen.getByText('Adicione seu nome completo e sua turma ao seu perfil.')).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: 'Dispensar lembrete de perfil' }))
  expect(screen.queryByText('Complete seu perfil')).toBeNull()
  first.unmount()
  render(<SiteNavigation active="pegaki" />)
  expect(getDoc).toHaveBeenCalledTimes(1)
  expect(screen.queryByText('Complete seu perfil')).toBeNull()
})

it('does not show the reminder for a saved name and class, even when optional fields are blank', async () => {
  account.currentUser = { uid: 'student' }
  const data = vi.fn(() => ({ displayName: 'Lucas Silva', className: '2° Tec D' }))
  getDoc.mockResolvedValue({ data })
  render(<SiteNavigation active="agenda" />)
  await waitFor(() => expect(data).toHaveBeenCalled())
  expect(screen.queryByText('Complete seu perfil')).toBeNull()
})

it('hides the Agenda while keeping other portal links available', () => {
  render(<PortalAvailability.Provider value={{ agenda: false, teachers: true, update: vi.fn() }}>
    <SiteNavigation active="kanban" />
  </PortalAvailability.Provider>)
  expect(screen.queryByRole('link', { name: 'Agenda' })).toBeNull()
  expect(screen.getByRole('link', { name: 'Professores' })).toBeDefined()
  expect(screen.getByRole('link', { name: 'Kanban' })).toBeDefined()
  expect(screen.getByRole('link', { name: 'Tech 2D, início' }).getAttribute('href')).toBe('/notas/')
})
