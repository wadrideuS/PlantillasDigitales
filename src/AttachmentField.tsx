import { useEffect, useState, type ChangeEvent } from 'react'
import { Download, FileUp } from 'lucide-react'
import { acceptFormats, detectFormat, exampleFile, maxAttachmentSize, readAttachment } from './attachments'
import type { Template } from './catalog'

export function AttachmentField({ file, onFile }: { file?: File; onFile: (file?: File) => void }) {
  const [error, setError] = useState('')

  function select(event: ChangeEvent<HTMLInputElement>) {
    const candidate = event.target.files?.[0]
    const message = candidate && (!detectFormat(candidate) ? 'Selecciona un archivo DOCX, PPTX, XLSX, PDF o AI.'
      : !candidate.size || candidate.size > maxAttachmentSize ? 'El archivo debe contener datos y pesar hasta 20 MB.' : '')
    setError(message || '')
    if (message) event.target.value = ''
    onFile(message ? undefined : candidate)
  }

  return <div className="attachment-field">
    <label><span><FileUp size={17} aria-hidden="true" /> Archivo de la plantilla</span><input type="file" accept={acceptFormats} required onChange={select} /></label>
    <p>DOCX, PPTX, XLSX, PDF o AI. Máximo 20 MB.</p>
    {file && <p role="status">Formato detectado: <strong>{detectFormat(file)}</strong></p>}
    {error && <p className="signin-error" role="alert">{error}</p>}
  </div>
}

export function VersionAttachment({ item, version }: { item: Template; version: Template['history'][number] }) {
  const [url, setUrl] = useState<string>()
  const [failed, setFailed] = useState(false)
  const attachment = version.attachment
  const sample = !attachment && exampleFile(item, version.version)

  useEffect(() => {
    if (!attachment) return
    let active = true
    let objectUrl: string | undefined
    readAttachment(attachment.key).then(file => {
      if (!active) return
      if (!file) { setFailed(true); return }
      objectUrl = URL.createObjectURL(file)
      setUrl(objectUrl)
    }).catch(() => { if (active) setFailed(true) })
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [attachment])

  if (attachment && !url) return <p className="detail-meta">{failed ? 'El archivo adjunto no está disponible en este navegador.' : 'Cargando archivo adjunto…'}</p>
  if (!attachment && !sample) return <p className="detail-meta">Esta versión no tiene archivo adjunto.</p>
  const name = attachment ? attachment.name : String(sample)
  const href = attachment ? url : import.meta.env.BASE_URL + 'ejemplos/' + sample
  return <div className="attachment-download">
    <p className="detail-meta">{sample ? 'Archivo ficticio de prueba' : name}</p>
    <a className="button secondary" href={href} download={name}><Download size={17} aria-hidden="true" /> Descargar {sample ? 'ejemplo' : 'archivo'}</a>
    {sample && name.endsWith('.pdf') && <a className="text-button" href={href} target="_blank" rel="noopener noreferrer">Ver PDF de ejemplo</a>}
  </div>
}
