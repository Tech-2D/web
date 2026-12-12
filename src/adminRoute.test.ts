import { describe, expect, it, vi } from 'vitest'

describe.each(['/', '/web/'])('painel publicado em %s', base => {
  it('preserva o acesso direto e encaminha os links antigos para a página certa', async () => {
    vi.stubEnv('BASE_URL', base)
    vi.resetModules()
    try {
      const { adminTabUrl, isAdminRoute, legacyAdminUrl, readAdminTab } = await import('./adminRoute')
      const { adminSectionPaths } = await import('./adminSections')
      expect(isAdminRoute(`${base}admin/`)).toBe(true)
      expect(isAdminRoute(`${base}admin`)).toBe(true)
      expect(isAdminRoute(`${base}admin/extra`)).toBe(false)
      expect(readAdminTab(`${base}admin/`)).toBe('activities')
      expect(adminTabUrl('yearReset')).toBe(`${base}admin/manutencao/virada-de-ano/`)
      for (const [tab, path] of Object.entries(adminSectionPaths)) {
        expect(readAdminTab(`${base}admin/${path}/`)).toBe(tab)
        expect(readAdminTab(`${base}admin/${path}`)).toBe(tab)
        expect(isAdminRoute(`${base}admin/${path}/`)).toBe(true)
      }
      expect(legacyAdminUrl({ pathname: base, hash: '#admin', search: '' })).toBe(`${base}admin/`)
      expect(legacyAdminUrl({ pathname: base, hash: '#representante', search: '?turma=2D' })).toBe(`${base}admin/?turma=2D&acesso=solicitar`)
      expect(legacyAdminUrl({ pathname: `${base}professores/`, hash: '#admin', search: '' })).toBeNull()
    } finally {
      vi.unstubAllEnvs()
      vi.resetModules()
    }
  })
})
