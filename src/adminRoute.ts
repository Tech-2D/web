import { sitePaths } from './sitePaths'
import { adminSectionPaths, type AdminTabId } from './adminSections'

const sectionsByPath = new Map<string, AdminTabId>((Object.keys(adminSectionPaths) as AdminTabId[])
  .map(tab => [adminSectionPaths[tab], tab]))

export function adminTabUrl(tab: AdminTabId) {
  return sitePaths.admin + adminSectionPaths[tab] + '/'
}

export function readAdminTab(pathname: string): AdminTabId | null {
  if (pathname.replace(/\/$/, '') === sitePaths.admin.slice(0, -1)) return 'activities'
  if (!pathname.startsWith(sitePaths.admin)) return null
  return sectionsByPath.get(pathname.slice(sitePaths.admin.length).replace(/\/$/, '')) ?? null
}

export function legacyAdminUrl(location: Pick<Location, 'pathname' | 'search' | 'hash'>) {
  if (location.pathname.replace(/\/$/, '') !== sitePaths.agenda.replace(/\/$/, '')) return null
  if (location.hash === '#admin') return sitePaths.admin + location.search
  if (location.hash !== '#representante') return null
  const params = new URLSearchParams(location.search)
  params.set('acesso', 'solicitar')
  return `${sitePaths.admin}?${params}`
}

export function isAdminRoute(pathname: string) {
  return readAdminTab(pathname) !== null
}
