import { useEffect, useState } from 'react'
import type { User } from 'firebase/auth'
import { API_BASE, retryTransientRequest } from './apiBase'

export type ClassLink = { className: string; changedAt: string; requestedClass: string | null; requestedAt: string | null }
export type ClassStatus = { link: ClassLink | null; canChange: boolean; availableAt: string | null }
export type ClassCatalog = ClassStatus & { classes: string[] }

const ADMIN_PATH = '/api/admin/class-links'
const CLASS_REQUESTS_CHANGED = 'tech-2d:class-requests-changed'

async function requestClassLink<T>(path: string, user: User, input?: object, signal?: AbortSignal): Promise<T> {
  const token = await user.getIdToken()
  const timeout = AbortSignal.timeout(input ? 25000 : 15000)
  const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout
  const send = () => fetch(API_BASE + path, {
    method: input ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + token, ...(input && { 'Content-Type': 'application/json' }) },
    body: input ? JSON.stringify(input) : undefined,
    cache: 'no-store', redirect: 'error',
    signal: requestSignal,
  })
  const retry = !input || path === ADMIN_PATH && 'action' in input && input.action === 'approve'
  const response = await (retry ? retryTransientRequest(send, requestSignal) : send())
  const result = await response.json().catch(() => null)
  if (!response.ok) throw Object.assign(Error(result?.message ?? 'Não foi possível consultar o vínculo de turma.'), { status: response.status })
  return result
}

export async function classLinkRequest<T>(user: User, admin = false, input?: object, signal?: AbortSignal): Promise<T> {
  const result = await requestClassLink<T>(admin ? ADMIN_PATH : '/api/profile/class', user, input, signal)
  if (input) window.dispatchEvent(new Event(CLASS_REQUESTS_CHANGED))
  return result
}

export function usePendingClassLinks(user: User | null) {
  const [state, setState] = useState<{ uid: string; count: number }>()
  useEffect(() => {
    if (!user) return
    let current: AbortController | undefined
    const refresh = () => {
      if (document.hidden) return
      current?.abort()
      const controller = new AbortController()
      current = controller
      void requestClassLink<{ pending: number }>(ADMIN_PATH + '?summary=1', user, undefined, controller.signal).then(({ pending }) => {
        if (!controller.signal.aborted) setState({ uid: user.uid, count: pending })
      }).catch(error => {
        if (!controller.signal.aborted && [401, 403].includes(error.status)) setState(undefined)
      })
    }
    const timer = window.setInterval(refresh, 30_000)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener(CLASS_REQUESTS_CHANGED, refresh)
    refresh()
    return () => {
      current?.abort()
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener(CLASS_REQUESTS_CHANGED, refresh)
    }
  }, [user])
  return user && state?.uid === user.uid ? state.count : 0
}

export function useClassLink(user: User | null) {
  const [state, setState] = useState<{ uid: string; data?: ClassCatalog; error?: string }>()
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    if (!user) return
    const controller = new AbortController()
    void classLinkRequest<ClassCatalog>(user, false, undefined, controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ uid: user.uid, data })
    }).catch(error => {
      if (!controller.signal.aborted) setState({ uid: user.uid, error: error.message })
    })
    return () => controller.abort()
  }, [user, retry])

  function update(next: ClassStatus) {
    setState(current => current?.uid === user?.uid && current?.data
      ? { ...current, data: { ...current.data, ...next } } : current)
  }
  function reload() {
    setState(undefined)
    setRetry(value => value + 1)
  }
  const current = state?.uid === user?.uid ? state : undefined
  return { data: current?.data, error: current?.error, update, reload }
}
