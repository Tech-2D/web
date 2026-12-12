import { adminPanelPath } from './adminSections'

const base = import.meta.env.BASE_URL
export const siteLogoUrl = `${base}tech-2d-logo.svg?v=2`

export const sitePaths = {
  agenda: base,
  kanban: `${base}#kanban`,
  profile: `${base}perfil/`,
  signature: `${base}assinatura/`,
  admin: `${base}${adminPanelPath}/`,
  professores: `${base}professores/`,
  pegaki: `${base}notas/`,
}

export function redirectToNotes() {
  window.location.replace(sitePaths.pegaki)
}
