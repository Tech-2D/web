import { createContext, useContext } from 'react'
import type { User } from 'firebase/auth'
import { API_BASE } from './apiBase'

export const TeachersAvailability = createContext<{ enabled: boolean; update: (enabled: boolean) => void }>({
  enabled: true, update: () => {},
})
export const useTeachersAvailability = () => useContext(TeachersAvailability)

export async function teachersAvailabilityRequest(user: User, signal?: AbortSignal, enabled?: boolean): Promise<boolean> {
  const writing = enabled !== undefined
  const response = await fetch(API_BASE + '/api/admin/teachers-availability', {
    method: writing ? 'POST' : 'GET',
    headers: {
      Authorization: 'Bearer ' + await user.getIdToken(),
      ...(writing ? { 'Content-Type': 'application/json' } : {}),
    },
    body: writing ? JSON.stringify({ enabled }) : undefined,
    cache: 'no-store',
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(12000)]) : AbortSignal.timeout(12000),
    redirect: 'error',
  })
  if (!response.ok) throw new Error('Não foi possível consultar ou alterar a disponibilidade de Professores.')
  const data = await response.json()
  if (typeof data?.enabled !== 'boolean') throw new Error('Não foi possível confirmar a disponibilidade de Professores.')
  return data.enabled
}
