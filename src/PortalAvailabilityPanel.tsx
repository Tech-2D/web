import { useEffect, useState } from 'react'
import type { User } from 'firebase/auth'
import { Eye, EyeOff } from 'lucide-react'
import { availabilityRequest, usePortalAvailability, type PortalSection } from './portalAvailability'

const content = {
  agenda: {
    name: 'Agenda',
    details: 'O calendário sai do menu principal e quem abrir a Agenda será encaminhado para Notas. As atividades ficam salvas.',
  },
  teachers: {
    name: 'Professores',
    details: 'Os horários ficam salvos e você pode reativar a página a qualquer momento. Use o painel Recuperação para controlar o período de recuperação.',
  },
}

export function PortalAvailabilityPanel({ user, section }: { user: User; section: PortalSection }) {
  const { update } = usePortalAvailability()
  const { name, details } = content[section]
  const [enabled, setEnabled] = useState<boolean>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [attempt, retry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    void availabilityRequest(section, user, controller.signal).then(value => {
      if (!controller.signal.aborted) setEnabled(value)
    }).catch(() => {
      if (!controller.signal.aborted) setError('Não foi possível consultar a disponibilidade.')
    })
    return () => controller.abort()
  }, [section, user, attempt])

  async function toggle() {
    if (enabled === undefined || busy) return
    setBusy(true)
    setError('')
    try {
      const value = await availabilityRequest(section, user, undefined, !enabled)
      setEnabled(value)
      update(section, value)
    } catch {
      setError('Não foi possível salvar. Tente novamente.')
    } finally { setBusy(false) }
  }

  return <div className="portal-availability-panel">
    <div>
      <strong role="status">{enabled === undefined ? (error ? '' : 'Consultando disponibilidade…')
        : enabled ? `Página ${name} disponível no portal` : `Página ${name} desativada no portal`}</strong>
      <p>{details}</p>
    </div>
    {enabled !== undefined && <button type="button" className="primary-button compact" disabled={busy} onClick={() => void toggle()}>
      {enabled ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
      {busy ? 'Salvando…' : enabled ? `Desativar ${name}` : `Reativar ${name}`}
    </button>}
    {error && <p role="alert">{error}</p>}
    {error && enabled === undefined && <button type="button" className="portal-control" onClick={() => {
      setError('')
      retry(value => value + 1)
    }}>Tentar novamente</button>}
  </div>
}
