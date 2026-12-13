import { ThumbsDown, ThumbsUp } from 'lucide-react'
import { useRef, useState } from 'react'

type Score = 0 | 1

export function AssistantFeedback({ token, score, submit, onSaved }: {
  token: string
  score: Score | undefined
  submit: (token: string, score: Score) => Promise<Score>
  onSaved: (score: Score) => void
}) {
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const submitting = useRef(false)

  async function vote(value: Score) {
    if (submitting.current || score !== undefined) return
    submitting.current = true
    setPending(true)
    setFailed(false)
    try {
      onSaved(await submit(token, value))
    } catch {
      setFailed(true)
    } finally {
      submitting.current = false
      setPending(false)
    }
  }

  return <div className="assistant-feedback" role="group" aria-label="Avaliar resposta do D2">
    <button type="button" aria-label="Gostei" title="Gostei" aria-pressed={score === 1}
      disabled={pending || score !== undefined} onClick={() => void vote(1)}>
      <ThumbsUp size={16} aria-hidden="true" />
    </button>
    <button type="button" aria-label="Não gostei" title="Não gostei" aria-pressed={score === 0}
      disabled={pending || score !== undefined} onClick={() => void vote(0)}>
      <ThumbsDown size={16} aria-hidden="true" />
    </button>
    <span role="status">{pending ? 'Enviando…' : score !== undefined ? 'Avaliação enviada' : failed ? 'Não foi possível enviar. Tente novamente.' : ''}</span>
  </div>
}
