export type PortalConfirmation = {
  title: string
  description?: string
  confirmLabel: string
  danger?: boolean
}

type PendingConfirmation = PortalConfirmation & { resolve: (confirmed: boolean) => void }
let pending: PendingConfirmation | null = null
const listeners = new Set<() => void>()

export function subscribeToPortalDialog(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export const readPortalDialog = () => pending

export function confirmAction(options: PortalConfirmation): Promise<boolean> {
  if (pending) return Promise.resolve(false)
  return new Promise(resolve => {
    pending = { ...options, resolve }
    listeners.forEach(listener => listener())
  })
}

export function settlePortalDialog(confirmed: boolean) {
  const request = pending
  if (!request) return
  pending = null
  listeners.forEach(listener => listener())
  request.resolve(confirmed)
}
