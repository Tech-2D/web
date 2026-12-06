import { createContext, useContext } from 'react'
import type { User } from 'firebase/auth'
import { API_BASE } from './apiBase'

export type PortalSection = 'agenda' | 'teachers'
export const PortalAvailability = createContext<{
  agenda: boolean; teachers: boolean; update: (section: PortalSection, enabled: boolean) => void
}>({
  agenda: true, teachers: true, update: () => {},
})
export const usePortalAvailability = () => useContext(PortalAvailability)

export async function availabilityRequest(section: PortalSection, user: User, signal?: AbortSignal, enabled?: boolean): Promise<boolean> {
  const writing = enabled !== undefined
  const response = await fetch(API_BASE + '/api/admin/' + section + '-availability', {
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
  if (!response.ok) throw new Error('Não foi possível consultar ou alterar a disponibilidade.')
  const data = await response.json()
  if (typeof data?.enabled !== 'boolean') throw new Error('Não foi possível confirmar a disponibilidade.')
  return data.enabled
}
