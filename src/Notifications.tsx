import { useEffect, useRef, useState } from 'react'
import { Bell, Check, CheckCheck, ChevronLeft, ChevronRight, FileText, Volume2, VolumeX, X } from 'lucide-react'
import type { Status } from './catalog'
import type { Role } from './SignIn'

export type Notice = {
  id: string
  templateId: string
  name: string
  unit: string
  status: Status
  version: number
  message: string
  date: string
  read: boolean
  recipient?: Role
  actor?: string
  category?: string
  title?: string
}

let audio: AudioContext | undefined

export async function playNotificationSound() {
  audio ??= new AudioContext()
  const context = audio
  if (context.state === 'suspended') await context.resume()
  const now = context.currentTime
  const note = context.createOscillator()
  const volume = context.createGain()
  note.type = 'sine'
  note.frequency.setValueAtTime(1046.5, now)
  volume.gain.setValueAtTime(0.001, now)
  volume.gain.exponentialRampToValueAtTime(0.12, now + 0.015)
  volume.gain.exponentialRampToValueAtTime(0.001, now + 0.25)
  note.connect(volume).connect(context.destination)
  note.start(now)
  note.stop(now + 0.26)
}

const dateFormat = new Intl.DateTimeFormat('es-EC', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Guayaquil',
})

type Props = {
  notices: Notice[]
  sound: boolean
  onSoundChange: () => void
  onRead: (id?: string) => void
  onOpenTemplate: (id: string) => void
}

export function Notifications({ notices, sound, onSoundChange, onRead, onOpenTemplate }: Props) {
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState<string>()
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const detail = useRef<HTMLHeadingElement>(null)
  const item = notices.find(notice => notice.id === selected)
  const unread = notices.filter(notice => !notice.read).length

  useEffect(() => {
    if (!open) return
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  useEffect(() => { if (open && selected) detail.current?.focus() }, [open, selected])

  function close() { setOpen(false); trigger.current?.focus() }

  return <div className="notice-anchor" ref={root} onKeyDown={event => {
    if (open && event.key === 'Escape') { event.stopPropagation(); close() }
  }}>
    <button ref={trigger} className="icon-button notice-trigger" aria-label={unread ? `Notificaciones (${unread} sin leer)` : 'Notificaciones'} aria-expanded={open} aria-controls={open ? 'notice-panel' : undefined} onClick={() => { setSelected(undefined); setOpen(!open) }}>
      <Bell size={19} aria-hidden="true" />
      {unread > 0 && <span className="notice-count" aria-hidden="true">{unread > 99 ? '99+' : unread}</span>}
    </button>
    {open && <section id="notice-panel" className="notice-panel" aria-labelledby="notice-title">
      <div className="notice-header">
        <div><h2 id="notice-title">Notificaciones</h2><p aria-live="polite">{unread ? `${unread} sin leer` : 'Todo al día'}</p></div>
        <div className="flex gap-2">
          <button className="icon-button" aria-label="Sonido de notificaciones" aria-pressed={sound} title={sound ? 'Silenciar sonido' : 'Activar sonido'} onClick={onSoundChange}>
            {sound ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}
          </button>
          <button className="icon-button" aria-label="Cerrar notificaciones" onClick={close}><X size={17} aria-hidden="true" /></button>
        </div>
      </div>
      {item ? <div className="notice-detail">
        <button className="text-button" onClick={() => { setSelected(undefined); trigger.current?.focus() }}><ChevronLeft size={17} aria-hidden="true" /> Todas las notificaciones</button>
        <h3 tabIndex={-1} ref={detail}>{item.name}</h3>
        <p>{item.message}</p>
        <dl>
          <div><dt>Unidad</dt><dd>{item.unit}</dd></div>
          {item.category && <div><dt>Tipo de documento</dt><dd>{item.category}</dd></div>}
          {item.actor && <div><dt>{item.status === 'En revisión' ? 'Enviado por' : 'Acción realizada por'}</dt><dd>{item.actor}</dd></div>}
          <div><dt>Estado del evento</dt><dd>{item.status}</dd></div>
          <div><dt>Versión</dt><dd>v{item.version}</dd></div>
          <div><dt>Fecha</dt><dd>{dateFormat.format(new Date(item.date))}</dd></div>
        </dl>
        <button className="button secondary" onClick={() => { close(); onOpenTemplate(item.templateId) }}>Abrir plantilla</button>
      </div> : notices.length ? <>
        <ul className="notice-list">{notices.map(notice => <li key={notice.id} className={notice.read ? '' : 'notice-unread'}>
          <button className="notice-row" aria-label={`${notice.name}: ${notice.message}${notice.read ? '' : ' (sin leer)'}`} onClick={() => { onRead(notice.id); setSelected(notice.id) }}>
            <span className="notice-symbol"><FileText size={18} aria-hidden="true" /></span>
            <span className="notice-summary"><strong>{notice.title ?? notice.name}</strong><span>{notice.message}</span><time dateTime={notice.date}>{dateFormat.format(new Date(notice.date))}</time></span>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
          {!notice.read && <button className="icon-button notice-read" aria-label={`Marcar como leída: ${notice.name}`} title="Marcar como leída" onClick={() => { onRead(notice.id); trigger.current?.focus() }}><Check size={17} aria-hidden="true" /></button>}
        </li>)}</ul>
        {unread > 0 && <div className="notice-actions"><button className="text-button" onClick={() => { onRead(); trigger.current?.focus() }}><CheckCheck size={17} aria-hidden="true" /> Marcar todas como leídas</button></div>}
      </> : <div className="notice-empty"><span className="notice-symbol"><Bell size={21} aria-hidden="true" /></span><h3>Aún no hay avisos</h3><p>Aquí aparecerán las novedades de las plantillas.</p></div>}
    </section>}
  </div>
}
