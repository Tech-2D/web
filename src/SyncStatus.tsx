import {useEffect,useRef,useState} from 'react'
import {onAuthStateChanged} from 'firebase/auth'
import {CloudUpload,TriangleAlert} from 'lucide-react'
import {auth} from './firebase'
import {queuedWrites,resetQueuedSession} from './queuedWrites'
import type {QueueView} from './writeQueue'
import {confirmAction} from './confirmAction'

export function SyncStatus() {
  const [items,setItems]=useState<QueueView[]>([]),[notice,setNotice]=useState('')
  const actor=useRef(auth.currentUser)
  useEffect(()=>{
    const publish=()=>setItems(queuedWrites.pending())
    const stop=queuedWrites.subscribe(publish);publish()
    const account=onAuthStateChanged(auth,user=>{if(user?.uid!==actor.current?.uid){actor.current=user;resetQueuedSession();setNotice('')}})
    const online=()=>{for(const item of queuedWrites.pending())if(item.failed?.retryable)queuedWrites.retry(item.key)}
    window.addEventListener('online',online)
    return()=>{stop();account();window.removeEventListener('online',online)}
  },[])
  if(!items.length)return null
  const failed=items.filter(i=>i.failed),count=items.reduce((n,i)=>n+i.pending,0)
  async function reload() {
    if(items.some(i=>i.sending)){setNotice('Espere a tentativa atual terminar antes de recarregar.');return}
    if (!await confirmAction({
      title: 'Descartar as alterações pendentes?',
      description: 'A página será recarregada com os dados já salvos no servidor.',
      confirmLabel: 'Descartar e recarregar', danger: true,
    })) return
    const pending = queuedWrites.pending()
    if(pending.some(i=>i.sending)){setNotice('Espere a tentativa atual terminar antes de recarregar.');return}
    for(const item of pending)queuedWrites.discard(item.key)
    window.location.reload()
  }
  return <aside className={`sync-status${failed.length ? ' sync-status-failed' : ''}`} aria-label="Salvamento em segundo plano">
    <div role="status" aria-live="polite">{failed.length ? <TriangleAlert size={18}/> : <CloudUpload size={18}/>}<span><strong>{failed.length ? 'Há alterações não confirmadas' : `${count} ${count===1 ? 'envio pendente' : 'envios pendentes'}`}</strong><small>{failed.length ? failed[0].failed!.message : 'Você pode continuar usando a Agenda. Mantenha esta página aberta até terminar.'}</small></span></div>
    <details>
      <summary>Ver fila de salvamento</summary>
      <ul>{items.map(item=><li key={item.key}><span>{item.label}</span><small>{item.failed ? 'Revisão necessária' : item.sending ? 'Enviando…' : 'Na fila'}</small>{item.failed?.retryable && <button className="kb-link" onClick={()=>queuedWrites.retry(item.key)}>Tentar novamente</button>}</li>)}</ul>
      <div className="sync-actions"><button onClick={reload}>Descartar e recarregar</button></div>
      {notice && <p role="status">{notice}</p>}
    </details>
  </aside>
}
