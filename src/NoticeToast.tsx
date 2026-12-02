import { useEffect, useState } from 'react'
import { Archive, CircleCheck, CircleX, FileText, Send, X } from 'lucide-react'
import type { Notice } from './Notifications'

const appearances = {
  Borrador: { title: 'Borrador guardado', icon: FileText, tone: 'neutral' },
  'En revisión': { title: 'Enviada a revisión', icon: Send, tone: 'neutral' },
  Aprobado: { title: 'Plantilla aprobada', icon: CircleCheck, tone: 'positive' },
  Rechazado: { title: 'Plantilla rechazada', icon: CircleX, tone: 'caution' },
  Publicado: { title: 'Plantilla publicada', icon: CircleCheck, tone: 'positive' },
  Obsoleto: { title: 'Plantilla archivada', icon: Archive, tone: 'caution' },
} as const

export function NoticeToast({ notice, onDismiss }: { notice: Notice; onDismiss: () => void }) {
  const [leaving, setLeaving] = useState(false)
  const [paused, setPaused] = useState(false)
  const { title, icon: Icon, tone } = appearances[notice.status]

  useEffect(() => {
    if (paused || leaving) return
    const timer = window.setTimeout(() => setLeaving(true), 6000)
    return () => window.clearTimeout(timer)
  }, [paused, leaving])

  useEffect(() => {
    if (!leaving) return
    const timer = window.setTimeout(onDismiss, 180)
    return () => window.clearTimeout(timer)
  }, [leaving, onDismiss])

  return <div className={`notice-toast toast-${tone}`} data-leaving={leaving}
    onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
    onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
    <span className="toast-symbol"><Icon size={20} aria-hidden="true" /></span>
    <div className="toast-copy" role="status"><strong>{notice.title ?? title}</strong><p>{notice.title ? notice.message : `${notice.name} · v${notice.version}`}</p></div>
    <button type="button" className="icon-button" aria-label="Cerrar aviso" onClick={() => setLeaving(true)}><X size={17} aria-hidden="true" /></button>
  </div>
}
