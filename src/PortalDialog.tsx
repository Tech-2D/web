import { useId, useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { CircleHelp, TriangleAlert } from 'lucide-react'
import { readPortalDialog, settlePortalDialog, subscribeToPortalDialog, type PortalConfirmation } from './confirmAction'
import './portalDialog.css'

export function PortalDialog({ title, description, confirmLabel, danger, busy, disabled, error, onCancel, onConfirm }: PortalConfirmation & {
  busy?: boolean
  disabled?: boolean
  error?: string
  onCancel: () => void
  onConfirm: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const cancelButton = useRef<HTMLButtonElement>(null)
  const titleId = useId()
  const descriptionId = useId()
  const Icon = danger ? TriangleAlert : CircleHelp

  useLayoutEffect(() => {
    const element = dialog.current
    element?.showModal()
    cancelButton.current?.focus()
    return () => element?.close()
  }, [])

  return createPortal(<dialog ref={dialog} className="portal-confirmation" data-danger={danger || undefined}
    aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined} aria-busy={busy}
    onKeyDown={event => event.stopPropagation()}
    onCancel={event => { event.preventDefault(); if (!busy) onCancel() }}>
    <div className="portal-confirmation-content">
      <span className="portal-confirmation-icon"><Icon size={23} aria-hidden="true" /></span>
      <div>
        <h2 id={titleId}>{title}</h2>
        {description && <p id={descriptionId}>{description}</p>}
        {error && <p className="portal-confirmation-error" role="alert">{error}</p>}
      </div>
    </div>
    <div className="portal-confirmation-actions">
      <button ref={cancelButton} type="button" disabled={busy} onClick={onCancel}>Cancelar</button>
      <button type="button" disabled={busy || disabled} onClick={onConfirm}>{busy ? 'Aguarde…' : confirmLabel}</button>
    </div>
  </dialog>, document.body)
}

export function PortalDialogHost() {
  const request = useSyncExternalStore(subscribeToPortalDialog, readPortalDialog, () => null)
  if (!request) return null
  const { title, description, confirmLabel, danger } = request
  return <PortalDialog title={title} description={description} confirmLabel={confirmLabel} danger={danger}
    onCancel={() => settlePortalDialog(false)} onConfirm={() => settlePortalDialog(true)} />
}
