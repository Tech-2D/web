import { useEffect, useState } from 'react'
import type { User } from 'firebase/auth'
import { Eye, EyeOff } from 'lucide-react'
import { teachersAvailabilityRequest, useTeachersAvailability } from './teachersAvailability'

export function TeachersAvailabilityPanel({ user }: { user: User }) {
  const { update } = useTeachersAvailability()
  const [enabled, setEnabled] = useState<boolean>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [attempt, retry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    void teachersAvailabilityRequest(user, controller.signal).then(value => {
      if (!controller.signal.aborted) setEnabled(value)
    }).catch(() => {
      if (!controller.signal.aborted) setError('Não foi possível consultar a disponibilidade de Professores.')
    })
    return () => controller.abort()
  }, [user, attempt])

  async function toggle() {
    if (enabled === undefined || busy) return
    setBusy(true)
    setError('')
    try {
      const value = await teachersAvailabilityRequest(user, undefined, !enabled)
      setEnabled(value)
      update(value)
    } catch {
      setError('Não foi possível salvar. Tente novamente.')
    } finally { setBusy(false) }
  }

  return <div className="teachers-availability-panel">
    <div>
      <strong role="status">{enabled === undefined ? (error ? '' : 'Consultando disponibilidade…')
        : enabled ? 'Página Professores disponível no portal' : 'Página Professores desativada no portal'}</strong>
      <p>Os horários ficam salvos e você pode reativar a página a qualquer momento. Use o painel Recuperação para controlar o período de recuperação.</p>
    </div>
    {enabled !== undefined && <button type="button" className="primary-button compact" disabled={busy} onClick={() => void toggle()}>
      {enabled ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
      {busy ? 'Salvando…' : enabled ? 'Desativar Professores' : 'Reativar Professores'}
    </button>}
    {error && <p role="alert">{error}</p>}
    {error && enabled === undefined && <button type="button" className="portal-control" onClick={() => {
      setError('')
      retry(value => value + 1)
    }}>Tentar novamente</button>}
  </div>
}
