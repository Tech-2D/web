import { useRef, useState } from 'react'
import { PortalDialog } from './PortalDialog'

export function KanbanDeleteDialog({ titles, shared, disabled, onCancel, onConfirm }: {
  titles: string[]
  shared: boolean
  disabled: boolean
  onCancel: () => void
  onConfirm: () => Promise<boolean | void>
}) {
  const saving = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)

  async function confirm() {
    if (disabled || saving.current) return
    saving.current = true
    setBusy(true)
    setError(false)
    try {
      if (await onConfirm() === false) setError(true)
      else onCancel()
    } catch {
      setError(true)
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  const scope = shared ? ' para todos os participantes.' : ' deste quadro.'
  const description = titles.length === 1 ? `“${titles[0]}” será excluído${scope}` : `Os cartões selecionados serão excluídos${scope}`
  return <PortalDialog title={titles.length === 1 ? 'Excluir cartão?' : `Excluir ${titles.length} cartões?`}
    description={description} confirmLabel={titles.length === 1 ? 'Excluir cartão' : 'Excluir cartões'} danger
    disabled={disabled} busy={busy} error={error ? 'A exclusão não foi enviada. Confira o quadro e tente novamente.' : undefined}
    onCancel={onCancel} onConfirm={() => void confirm()} />
}
