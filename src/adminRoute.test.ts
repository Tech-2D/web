import { describe, expect, it, vi } from 'vitest'

describe.each(['/', '/web/'])('painel publicado em %s', base => {
  it('abre as subseções no caminho novo e mantém o atalho de solicitação de representante', async () => {
    vi.stubEnv('BASE_URL', base)
    vi.resetModules()
    try {
      const { adminTabUrl, isAdminRoute, legacyAdminUrl, readAdminTab } = await import('./adminRoute')
      const { adminPanelPath, adminSectionPaths } = await import('./adminSections')
      const panel = `${base}${adminPanelPath}`
      expect(isAdminRoute(`${panel}/`)).toBe(true)
      expect(isAdminRoute(panel)).toBe(true)
      expect(isAdminRoute(`${panel}/extra`)).toBe(false)
      expect(isAdminRoute(`${base}admin/`)).toBe(false)
      expect(isAdminRoute(`${base}admin/manutencao/virada-de-ano/`)).toBe(false)
      expect(readAdminTab(`${panel}/`)).toBe('activities')
      expect(adminTabUrl('yearReset')).toBe(`${panel}/manutencao/virada-de-ano/`)
      for (const [tab, path] of Object.entries(adminSectionPaths)) {
        expect(readAdminTab(`${panel}/${path}/`)).toBe(tab)
        expect(readAdminTab(`${panel}/${path}`)).toBe(tab)
        expect(isAdminRoute(`${panel}/${path}/`)).toBe(true)
      }
      expect(legacyAdminUrl({ pathname: base, hash: '#admin', search: '' })).toBeNull()
      expect(legacyAdminUrl({ pathname: base, hash: '#representante', search: '?turma=2D' })).toBe(`${panel}/?turma=2D&acesso=solicitar`)
      expect(legacyAdminUrl({ pathname: `${base}professores/`, hash: '#admin', search: '' })).toBeNull()
    } finally {
      vi.unstubAllEnvs()
      vi.resetModules()
    }
  })
})
