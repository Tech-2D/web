import type { User } from 'firebase/auth'
import { afterEach, expect, it, vi } from 'vitest'
import { classLinkRequest, type ClassCatalog } from './classLink'

const user = { getIdToken: async () => 'test-token' } as User
afterEach(() => vi.unstubAllGlobals())

it.each([502, 503, 504])('recovers the class link after HTTP %s', async status => {
  const catalog: ClassCatalog = { classes: ['2° TECH D'], link: null, availableAt: null, canChange: true }
  const request = vi.fn().mockResolvedValueOnce(Response.json({}, { status }))
    .mockResolvedValueOnce(Response.json(catalog))
  vi.stubGlobal('fetch', request)

  await expect(classLinkRequest<ClassCatalog>(user)).resolves.toEqual(catalog)
  expect(request).toHaveBeenCalledTimes(2)
  for (const [, options] of request.mock.calls) {
    expect(options).toMatchObject({ method: 'GET', headers: { Authorization: 'Bearer test-token' } })
  }
})

it('does not repeat forbidden reads or failed writes', async () => {
  const request = vi.fn().mockResolvedValueOnce(Response.json({ message: 'Acesso recusado' }, { status: 403 }))
    .mockResolvedValueOnce(Response.json({ message: 'Falha ao salvar' }, { status: 503 }))
  vi.stubGlobal('fetch', request)

  await expect(classLinkRequest(user)).rejects.toThrow('Acesso recusado')
  expect(request).toHaveBeenCalledTimes(1)
  await expect(classLinkRequest(user, false, { action: 'save', className: '2° TECH D' })).rejects.toThrow('Falha ao salvar')
  expect(request).toHaveBeenCalledTimes(2)
})
