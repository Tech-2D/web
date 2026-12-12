import { confirmAction } from './confirmAction'
import { queuedWrites } from './queuedWrites'

export async function confirmPendingNavigation() {
  return !queuedWrites.pending().length || await confirmAction({
    title: 'Sair desta página?',
    description: 'Ainda há alterações aguardando salvamento. Se sair agora, os envios pendentes podem ser perdidos.',
    confirmLabel: 'Sair da página',
    danger: true,
  })
}

export async function navigateFromPortal(href: string) {
  if (await confirmPendingNavigation()) window.location.assign(href)
}

export function guardPortalLinks(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null
  if (!(anchor instanceof HTMLAnchorElement) || anchor.hasAttribute('download') ||
    anchor.target && anchor.target !== '_self' || !queuedWrites.pending().length) return
  const next = new URL(anchor.href, window.location.href)
  if (!['http:', 'https:'].includes(next.protocol)) return
  const current = window.location
  if (next.origin === current.origin && next.pathname === current.pathname && next.search === current.search && next.hash && next.hash !== current.hash) return
  event.preventDefault()
  void navigateFromPortal(next.href)
}
