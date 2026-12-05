import { useEffect, useState, type FormEvent } from 'react'
import type { User } from 'firebase/auth'
import { Mail, Pause, Play } from 'lucide-react'
import { API_BASE } from './apiBase'

type DigestPause = { pausedUntil: string | null }
type Change = { action: 'pause'; days: number } | { action: 'resume' }
const formatExpiry = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Sao_Paulo',
})

async function requestPause(user: User, signal?: AbortSignal, change?: Change): Promise<DigestPause> {
  const response = await fetch(API_BASE + '/api/admin/weekly-digest-pause', {
    method: change ? 'POST' : 'GET',
    headers: {
      Authorization: 'Bearer ' + await user.getIdToken(),
      ...(change ? { 'Content-Type': 'application/json' } : {}),
    },
    body: change ? JSON.stringify(change) : undefined,
    cache: 'no-store',
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(12000)]) : AbortSignal.timeout(12000),
  })
  if (!response.ok) throw new Error('Não foi possível consultar ou alterar a pausa. Tente novamente.')
  const data = await response.json()
  if (data?.pausedUntil === null || (typeof data?.pausedUntil === 'string' && Number.isFinite(Date.parse(data.pausedUntil)))) return data
  throw new Error('Não foi possível confirmar o estado dos resumos.')
}

export function WeeklyDigestPauseAdmin({ user }: { user: User }) {
  const [state, setState] = useState<DigestPause>()
  const [days, setDays] = useState('14')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    void requestPause(user, controller.signal).then(data => {
      if (!controller.signal.aborted) setState(data)
    }).catch(() => {
      if (!controller.signal.aborted) setError('Não foi possível consultar a pausa dos resumos.')
    })
    return () => controller.abort()
  }, [user, reload])

  useEffect(() => {
    const pausedUntil = state?.pausedUntil
    if (!pausedUntil) return
    const timer = window.setInterval(() => {
      if (Date.parse(pausedUntil) <= Date.now()) {
        setState(current => current?.pausedUntil === pausedUntil ? { pausedUntil: null } : current)
      }
    }, 30000)
    return () => window.clearInterval(timer)
  }, [state?.pausedUntil])

  async function update(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!state || busy) return
    setBusy(true)
    setError('')
    try {
      setState(await requestPause(user, undefined, state.pausedUntil ? { action: 'resume' } : { action: 'pause', days: Number(days) }))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível atualizar a pausa.')
    } finally { setBusy(false) }
  }

  return <section className="interface-panel agenda-closure-panel digest-pause-panel" aria-labelledby="digest-pause-title">
    <div>
      <h3 id="digest-pause-title"><Mail size={18} aria-hidden="true" /> Resumos semanais por e-mail</h3>
      {state ? <p role="status">{state.pausedUntil
        ? `Envios pausados até ${formatExpiry.format(new Date(state.pausedUntil))} (Brasília).`
        : 'Nenhuma pausa programada.'}</p> : !error && <p role="status">Consultando o estado dos resumos…</p>}
      <p>Os resumos voltam na próxima sexta-feira programada após o fim da pausa.</p>
    </div>
    {state && <form className="agenda-closure-actions digest-pause-form" onSubmit={update} aria-busy={busy}>
      {!state.pausedUntil && <label>Dias de pausa
        <input className="portal-control" type="number" value={days} onChange={event => setDays(event.target.value)}
          min={1} max={365} step={1} required disabled={busy} />
      </label>}
      <button className="portal-control" disabled={busy}>
        {state.pausedUntil ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
        {busy ? 'Salvando…' : state.pausedUntil ? 'Retomar envios' : 'Pausar envios'}
      </button>
    </form>}
    {error && <div className="agenda-closure-feedback">
      <p role="alert">{error}</p>
      {!state && <button type="button" className="portal-control" onClick={() => { setError(''); setReload(value => value + 1) }}>Tentar novamente</button>}
    </div>}
  </section>
}
