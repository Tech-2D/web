import { confirmAction } from './confirmAction'
import {signOut as nativeSignOut,type Auth} from 'firebase/auth'
import {queuedWrites} from './queuedWrites'
export async function signOut(auth:Auth) {
  const pending=queuedWrites.pending()
  if (pending.length && !await confirmAction({
    title: 'Sair da conta?', description: 'Ainda há alterações aguardando salvamento. Sair agora cancela os envios que ainda não começaram.',
    confirmLabel: 'Sair da conta', danger: true,
  })) return
  await nativeSignOut(auth)
}
