import { FirebaseError } from 'firebase/app'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { auth } from './firebase'

const ENDPOINT = 'https://tech-2d-consultas.tech-2d-auth-email.workers.dev/api/register'
const MESSAGE = 'Não foi possível criar a conta com os dados informados.'
const CODES = new Set(['auth/too-many-requests', 'auth/email-already-in-use', 'auth/weak-password', 'registration/full-name', 'registration/class'])

export function isFullName(value: string) {
  return value.trim().length <= 80 && value.trim().split(/\s+/u).filter(part => /\p{L}/u.test(part)).length >= 2
}

export async function getRegistrationClasses(signal: AbortSignal): Promise<string[]> {
  const response = await fetch(`${ENDPOINT}/classes`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]), redirect: 'error',
  })
  if (!response.ok) throw new Error('Não foi possível carregar as turmas.')
  const { classes } = await response.json()
  return classes
}

export async function registerAccount(email: string, password: string, displayName: string, className: string) {
  const address = email.trim()
  let response: Response
  try {
    response = await fetch(ENDPOINT, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: address, password, displayName, className }), signal: AbortSignal.timeout(35000), redirect: 'error',
    })
  } catch { throw new FirebaseError('auth/network-request-failed', MESSAGE) }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new FirebaseError(CODES.has(body.code) ? body.code : 'auth/registration-failed', MESSAGE)
  }
  return signInWithEmailAndPassword(auth, address, password)
}
