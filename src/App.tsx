import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Archive, BookOpen, ChevronDown, CircleCheck, Clock, FileText, FolderOpen, LayoutGrid, List, LogOut, Plus, Search, X } from 'lucide-react'
import { Notifications, playNotificationSound, type Notice } from './Notifications'
import { NoticeToast } from './NoticeToast'
import { AttachmentField, VersionAttachment } from './AttachmentField'
import { detectFormat, removeAttachments, storeAttachment } from './attachments'
import { Accessibility } from './Accessibility'
import uleamLogo from './uleam.png'
import { demoUnit, profiles, readDemoRole, sessionKey, SignIn, type Role } from './SignIn'
import { displayDate, documentTypes, formats, initialCatalog, latest, matchesSearch, migrateCatalog, states, today, transitions, unitGroup, unitGroups, type Status, type Template } from './catalog'

const navigation = [
  { label: 'Repositorio', icon: FolderOpen },
  { label: 'En revisión', icon: Clock },
  { label: 'Archivo', icon: Archive },
] as const

const emptyFilters = { group: '', unit: '', category: '', status: '', format: '', version: '', from: '', to: '' }
const catalogKey = 'uleam-catalog-v1'
const noticeKey = 'uleam-notices-v1'

function isRecipient(notice: Notice, role?: Role) {
  if (notice.recipient) return notice.recipient === role
  return role === 'admin' || (role === 'editor' && notice.unit === demoUnit)
}

const statusInfo: Record<Status, string> = {
  Borrador: 'Todavía se está preparando para enviarla a revisión.',
  'En revisión': 'Está pendiente de una decisión del Superadministrador.',
  Aprobado: 'La revisión terminó. La plantilla está lista para publicar.',
  Rechazado: 'Necesita ajustes antes de enviarla de nuevo a revisión.',
  Publicado: 'Esta es la versión disponible en el catálogo institucional.',
  Obsoleto: 'La plantilla está archivada y se conserva para consulta histórica.',
}

const actionLabels: Record<Status, string> = {
  'En revisión': 'Enviar a revisión', Aprobado: 'Aprobar', Rechazado: 'Rechazar',
  Publicado: 'Publicar', Obsoleto: 'Archivar', Borrador: 'Volver a borrador',
}

function Dialog({ title, children, onClose, className }: { title: string; children: ReactNode; onClose: () => void; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog ref={ref} className={className} aria-labelledby={titleId} onClose={onClose}>
    <div className="dialog-title"><h2 id={titleId}>{title}</h2><button className="icon-button" aria-label="Cerrar" onClick={() => ref.current?.close()}><X size={20} /></button></div>
    {children}
  </dialog>
}

export function App() {
  const [role, setRole] = useState(readDemoRole)
  const [catalog, setCatalog] = useState<Template[]>(() => {
    try { return migrateCatalog(JSON.parse(localStorage.getItem(catalogKey) ?? 'null') ?? initialCatalog) }
    catch { return initialCatalog }
  })
  const [page, setPage] = useState<typeof navigation[number]['label']>('Repositorio')
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState(emptyFilters)
  const [advanced, setAdvanced] = useState(false)
  const [list, setList] = useState(false)
  const [selected, setSelected] = useState<string>()
  const [creating, setCreating] = useState(false)
  const [draftFile, setDraftFile] = useState<File>()
  const [versionFile, setVersionFile] = useState<File>()
  const [confirmation, setConfirmation] = useState<{ title: string; label: string; description: string; danger?: boolean; run: () => void | Promise<void> }>()
  const [confirmationError, setConfirmationError] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [activities, setActivities] = useState<Notice[]>(() => {
    try { return JSON.parse(localStorage.getItem(noticeKey) ?? '[]') }
    catch { return [] }
  })
  const [toast, setToast] = useState<Notice>()
  const dismissToast = useCallback(() => setToast(undefined), [])
  const [sound, setSound] = useState(() => {
    try { return localStorage.getItem('uleam-notice-sound') !== 'off' }
    catch { return true }
  })
  const [versionReason, setVersionReason] = useState('')
  const [selectedVersion, setSelectedVersion] = useState<number>()
  const [storageError, setStorageError] = useState(false)
  const scopedCatalog = catalog.filter(entry => role === 'admin' || entry.status === 'Publicado'
    || (role === 'editor' && entry.unit === demoUnit))
  const canCreate = role === 'admin' || role === 'editor'
  const item = scopedCatalog.find(entry => entry.id === selected)
  const canEditItem = Boolean(item && (role === 'admin' || (role === 'editor' && item.unit === demoUnit)))
  const availableTransitions = item && canEditItem ? transitions[item.status].filter(status =>
    role === 'admin' || status === 'En revisión' || status === 'Borrador' || status === 'Obsoleto') : []
  const notices = activities.filter(notice => isRecipient(notice, role))
  const previewVersion = item?.history.find(entry => entry.version === selectedVersion) ?? (item && latest(item))
  const isHistorical = Boolean(item && previewVersion && previewVersion.version !== latest(item).version)
  useEffect(() => {
    try { localStorage.setItem('uleam-notice-sound', sound ? 'on' : 'off') }
    catch { setStorageError(true) }
  }, [sound])

  useEffect(() => {
    function receive(event: StorageEvent) {
      if (event.storageArea !== localStorage) return
      try {
        if (event.key === catalogKey) setCatalog(migrateCatalog(JSON.parse(event.newValue ?? 'null') ?? initialCatalog))
        if (event.key !== noticeKey) return
        const next: Notice[] = JSON.parse(event.newValue ?? '[]')
        const known = new Set((JSON.parse(event.oldValue ?? '[]') as Notice[]).map(notice => notice.id))
        setActivities(next)
        const incoming = next.find(notice => notice.recipient === role && notice.title && !notice.read && !known.has(notice.id))
        if (incoming) {
          setToast(incoming)
          if (sound) void playNotificationSound().catch(() => {})
        }
      } catch { setStorageError(true) }
    }
    window.addEventListener('storage', receive)
    return () => window.removeEventListener('storage', receive)
  }, [role, sound])

  const base = scopedCatalog.filter(entry => page === 'Repositorio' ? entry.status !== 'Obsoleto' : entry.status === (page === 'Archivo' ? 'Obsoleto' : 'En revisión'))
  const visible = base.filter(entry => {
    const version = latest(entry)
    return matchesSearch(entry, query)
      && (!filters.group || unitGroup(entry.unit) === filters.group)
      && (!filters.unit || entry.unit === filters.unit)
      && (!filters.category || entry.category === filters.category)
      && (!filters.status || entry.status === filters.status)
      && (!filters.format || entry.format === filters.format)
      && (!filters.version || version.version === Number(filters.version))
      && (!filters.from || version.date >= filters.from)
      && (!filters.to || version.date <= filters.to)
  }).sort((a, b) => latest(b).date.localeCompare(latest(a).date))
  const units = [...new Set(scopedCatalog.map(entry => entry.unit))].sort((a, b) => a.localeCompare(b, 'es'))
  const availableUnits = filters.group ? units.filter(unit => unitGroup(unit) === filters.group) : units

  function clearFilters() { setQuery(''); setFilters(emptyFilters) }
  function changePage(next: typeof page) { setPage(next); clearFilters() }
  function changeStored<T>(key: string, current: T, change: (previous: T) => T, commit: (value: T) => void) {
    let next: T | undefined
    try {
      next = change(JSON.parse(localStorage.getItem(key) ?? 'null') ?? current)
      localStorage.setItem(key, JSON.stringify(next))
    } catch { setStorageError(true) }
    commit(next ?? change(current))
  }
  function changeRole(next?: Role) {
    try {
      if (next) sessionStorage.setItem(sessionKey, next)
      else sessionStorage.removeItem(sessionKey)
    } catch { /* The profile can still be used in the current page. */ }
    setSelected(undefined)
    setCreating(false)
    setDraftFile(undefined)
    setConfirmation(undefined)
    dismissToast()
    changePage('Repositorio')
    setRole(next)
  }
  function update(entry: Template, message: string) {
    changeStored(catalogKey, catalog, previous => previous.map(current => current.id === entry.id ? entry : current), setCatalog)
    notify(entry, message)
  }
  function notify(entry: Template, message: string) {
    if (!role) return
    const notice: Notice = {
      id: crypto.randomUUID(), templateId: entry.id, name: entry.name, unit: entry.unit,
      status: entry.status, version: latest(entry).version, message, date: new Date().toISOString(), read: false,
      recipient: role, category: entry.category,
    }
    const actor = profiles[role].name
    let received: Notice | undefined
    if (role === 'editor' && entry.status === 'En revisión') {
      notice.message = `Enviaste «${entry.name}» a revisión. Tipo de documento: ${entry.category}.`
      received = {
        ...notice, id: crypto.randomUUID(), recipient: 'admin', actor, title: 'Nueva solicitud de revisión',
        message: `${actor}, de ${entry.unit}, envió «${entry.name}» a revisión. Tipo de documento: ${entry.category}.`,
      }
    }
    const decisions = { Aprobado: 'aprobó', Rechazado: 'rechazó', Publicado: 'publicó' } as const
    if (role === 'admin' && entry.unit === demoUnit && (entry.status === 'Aprobado' || entry.status === 'Rechazado' || entry.status === 'Publicado')) {
      received = {
        ...notice, id: crypto.randomUUID(), recipient: 'editor', actor, title: `Resultado de la revisión · ${entry.status}`,
        message: `${actor} ${decisions[entry.status]} «${entry.name}». Tipo de documento: ${entry.category}.`,
      }
    }
    const additions = received ? [notice, received] : [notice]
    changeStored(noticeKey, activities, previous => [...additions, ...previous], setActivities)
    setToast(notice)
    if (sound) void playNotificationSound().catch(() => {})
  }
  function markRead(id?: string) {
    changeStored(noticeKey, activities, previous => previous.map(notice =>
      !notice.read && isRecipient(notice, role) && (!id || notice.id === id) ? { ...notice, read: true } : notice), setActivities)
  }
  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const read = (name: string) => String(form.get(name) ?? '').trim()
    const unit = role === 'admin' ? read('unit') : demoUnit
    const format = draftFile && detectFormat(draftFile)
    if (!role || !canCreate || !units.includes(unit) || !read('name') || !read('tags') || !draftFile || !format) return
    const entry: Template = {
      id: 'DEMO-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
      name: read('name'), unit, category: read('category'), format,
      tags: read('tags').split(',').map(tag => tag.trim()).filter(Boolean), status: 'Borrador',
      history: [{ version: 1, date: today(), author: profiles[role].name, reason: 'Registro inicial' }],
    }
    if (!entry.tags.length) return
    ask({
      title: '¿Guardar como borrador?', label: 'Sí, guardar borrador',
      description: `Se guardará «${entry.name}» con el archivo «${draftFile.name}». Podrás enviarla a revisión después.`,
      run: async () => {
        entry.history[0].attachment = await storeAttachment(draftFile)
        changeStored(catalogKey, catalog, previous => [...previous, entry], setCatalog)
        notify(entry, 'Se registró como borrador.')
        closeDraft()
        changePage('Repositorio')
        openDetail(entry.id)
      },
    })
  }
  function closeDraft() { setCreating(false); setDraftFile(undefined) }
  function openDetail(id: string) { setSelected(id); setSelectedVersion(undefined); setVersionReason(''); setVersionFile(undefined) }
  function addVersion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const format = versionFile && detectFormat(versionFile)
    if (!role || !item || !canEditItem || item.status === 'Obsoleto' || !versionReason.trim() || !versionFile || !format) return
    const version = latest(item).version + 1
    ask({
      title: '¿Guardar la nueva versión?', label: 'Guardar nueva versión',
      description: `Se guardará la versión ${version} de «${item.name}» en borrador. Las versiones anteriores quedarán en el historial.`,
      run: async () => {
        const attachment = await storeAttachment(versionFile)
        update({ ...item, format, status: 'Borrador', history: [{ version, date: today(), author: profiles[role].name, reason: versionReason.trim(), attachment }, ...item.history] }, 'Se creó una nueva versión en borrador.')
        setSelectedVersion(version)
        setVersionReason('')
        setVersionFile(undefined)
      },
    })
  }
  function ask(request: NonNullable<typeof confirmation>) {
    setConfirmationError('')
    setConfirmation(request)
  }
  async function confirmAction() {
    if (!confirmation || confirming) return
    setConfirming(true)
    setConfirmationError('')
    try {
      await confirmation.run()
      setConfirmation(undefined)
    } catch {
      setConfirmationError('No se pudo completar la operación en este navegador. Inténtalo de nuevo.')
    } finally { setConfirming(false) }
  }
  function requestTransition(entry: Template, status: Status) {
    const label = actionLabels[status]
    ask({
      title: `¿${label}?`, label, danger: status === 'Rechazado' || status === 'Obsoleto',
      description: `«${entry.name}» cambiará al estado «${status}».`,
      run: () => update({ ...entry, status }, 'Cambió al estado «' + status + '».'),
    })
  }
  function requestDeletion(entry: Template) {
    ask({
      title: '¿Eliminar la plantilla?', label: 'Eliminar definitivamente', danger: true,
      description: `Se eliminarán «${entry.name}», su historial y sus archivos guardados en este navegador. Esta acción es irreversible.`,
      run: async () => {
        await removeAttachments(entry)
        changeStored(catalogKey, catalog, previous => previous.filter(record => record.id !== entry.id), setCatalog)
        changeStored(noticeKey, activities, previous => previous.filter(notice => notice.templateId !== entry.id), setActivities)
        setSelected(undefined)
        dismissToast()
      },
    })
  }

  function selectFilter(key: 'group' | 'unit' | 'category' | 'status' | 'format', label: string, options: readonly string[]) {
    return <label>{label}<span className="select-wrap"><select value={filters[key]} onChange={event => setFilters({ ...filters, ...(key === 'group' ? { unit: '' } : {}), [key]: event.target.value })}>
      <option value="">Todas las opciones</option>{options.map(option => <option key={option}>{option}</option>)}
    </select><ChevronDown size={15} aria-hidden="true" /></span></label>
  }

  if (!role) return <SignIn onEnter={changeRole} />
  const toastView = toast && <NoticeToast key={toast.id} notice={toast} onDismiss={dismissToast} />

  return <>
    <a href="#contenido" className="skip">Saltar al contenido</a>
    <header className="topbar"><div className="shell header-inner">
      <button className="brand" onClick={() => changePage('Repositorio')} aria-label="ULEAM, ir al repositorio"><img src={uleamLogo} alt="" width={1642} height={1181} /><span className="brand-divider" /><span className="brand-name">Plantillas institucionales</span></button>
      <div className="header-actions"><span className="greeting">¡Hola, {profiles[role].name}! <small>{profiles[role].label}</small></span><Accessibility />{role !== 'reader' && <Notifications notices={notices} sound={sound} onSoundChange={() => setSound(!sound)} onRead={markRead} onOpenTemplate={openDetail} />}<button className="icon-button" aria-label="Cerrar sesión" title="Cerrar sesión" onClick={() => changeRole()}><LogOut size={19} aria-hidden="true" /></button></div>
    </div></header>
    <div className="nav-band"><nav className="shell nav" aria-label="Navegación principal">{navigation.filter(entry => role !== 'reader' || entry.label === 'Repositorio').map(({ label, icon: Icon }) =>
      <button key={label} aria-current={page === label ? 'page' : undefined} onClick={() => changePage(label)}><Icon size={18} />{label}</button>)}</nav></div>
    <main key={page} className="shell main" id="contenido">
      <section className="hero" aria-labelledby="page-title">
        <div className="hero-art" aria-hidden="true"><BookOpen strokeWidth={0.8} /></div>
        <div className="hero-copy"><h1 id="page-title">{page === 'Repositorio' ? 'Repositorio de plantillas' : page === 'Archivo' ? 'Archivo histórico' : 'Plantillas en revisión'}</h1>
        <p>{page === 'Repositorio' ? 'Encuentra los formatos de las unidades académicas y administrativas de la ULEAM.' : page === 'Archivo' ? 'Consulta las plantillas obsoletas y su historial de versiones.' : 'Consulta las plantillas pendientes de aprobación antes de su publicación.'}</p></div>
        {page === 'Repositorio' && canCreate && <button className="button hero-button" onClick={() => setCreating(true)}><Plus size={19} /> Nueva plantilla</button>}
      </section>
      {storageError && <p role="status">El navegador no pudo guardar los cambios. Los datos de esta sesión se conservan mientras la página siga abierta.</p>}
      <section className="stats grid grid-cols-1 sm:grid-cols-3" aria-label="Resumen del repositorio">
        {([{ label: 'Publicadas', status: 'Publicado', icon: CircleCheck, tone: 'green' }, { label: 'En revisión', status: 'En revisión', icon: Clock, tone: 'amber' }, { label: 'Archivadas', status: 'Obsoleto', icon: Archive, tone: 'gray' }] as const).map(({ label, status, icon: Icon, tone }) =>
          <div className="stat" key={label}><span className={'stat-icon ' + tone}><Icon size={22} /></span><div><strong>{scopedCatalog.filter(entry => entry.status === status).length}</strong><span>{label}</span></div></div>)}
      </section>
      <section className="catalog" aria-labelledby="catalog-title">
        <div className="section-heading"><div><h2 id="catalog-title">{page === 'Repositorio' ? 'Catálogo de plantillas' : page === 'Archivo' ? 'Plantillas archivadas' : 'Pendientes de aprobación'}</h2><p>Explora los registros de demostración.</p></div>
          <div className="view-switch" aria-label="Vista del catálogo"><button aria-label="Cuadrícula" aria-pressed={!list} onClick={() => setList(false)}><LayoutGrid size={18} /></button><button aria-label="Lista" aria-pressed={list} onClick={() => setList(true)}><List size={20} /></button></div>
        </div>
        <div className="filter-box">
          <div className="filter-row">
            <label className="search-label">Buscar plantilla<span className="search-wrap"><Search size={18} /><input type="search" placeholder="Nombre, código o palabra clave" value={query} onChange={event => setQuery(event.target.value)} /></span></label>
            {selectFilter('group', 'Grupo de unidad', [...unitGroups, ...(units.some(unit => unitGroup(unit) === 'Sin clasificar') ? ['Sin clasificar'] : [])])}
            {selectFilter('unit', 'Unidad emisora', availableUnits)}
            {selectFilter('category', 'Tipo de documento', [...new Set([...documentTypes, ...scopedCatalog.map(entry => entry.category)])])}
          </div>
          <div className="filter-actions"><button className="text-button" aria-expanded={advanced} onClick={() => setAdvanced(!advanced)}>{advanced ? 'Ocultar filtros adicionales' : 'Más filtros'} <ChevronDown size={16} /></button>
            {(query || Object.values(filters).some(Boolean)) && <button className="text-button" onClick={clearFilters}>Limpiar filtros</button>}</div>
          {advanced && <div className="advanced grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5">
            {page === 'Repositorio' && selectFilter('status', 'Estado', states.filter(status => status !== 'Obsoleto'))}
            {selectFilter('format', 'Formato', formats)}
            <label>Versión<input type="number" min="1" value={filters.version} onChange={event => setFilters({ ...filters, version: event.target.value })} /></label>
            <label>Desde<input type="date" value={filters.from} onChange={event => setFilters({ ...filters, from: event.target.value })} /></label>
            <label>Hasta<input type="date" value={filters.to} onChange={event => setFilters({ ...filters, to: event.target.value })} /></label>
          </div>}
        </div>
        <p className="result-count" role="status">{visible.length} {visible.length === 1 ? 'plantilla encontrada' : 'plantillas encontradas'}</p>
        {visible.length ? <div className={list ? 'cards grid grid-cols-1 list-view' : 'cards grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}>{visible.map(entry => <article key={entry.id} className="card">
          <div className="card-top"><span className={'file-icon ' + entry.format.toLowerCase()}><FileText size={22} /></span><span className={'status ' + entry.status.toLowerCase().replace(' ', '-')}>{entry.status}</span></div>
          <div className="card-title"><span>{entry.category} · {entry.id}</span><h3>{entry.name}</h3><p>{entry.unit}</p></div>
          <div className="card-footer"><span>{entry.format} · v{latest(entry).version} · {displayDate(latest(entry).date)}</span><button className="text-button" aria-label={'Ver detalle de ' + entry.name} onClick={() => openDetail(entry.id)}>Ver detalle</button></div>
        </article>)}</div> : <div className="empty"><FolderOpen size={30} /><h3>No hay plantillas para mostrar</h3><p>Prueba con otros términos o filtros.</p></div>}
      </section>
    </main>
    <footer><div className="shell">Universidad Laica Eloy Alfaro de Manabí <span>Proyecto de titulación</span></div></footer>
    {creating && <Dialog title="Nueva plantilla" onClose={closeDraft}>
      <form className="form" onSubmit={create}>
        <p>Registra los metadatos de una plantilla de demostración.</p>
        <label>Nombre<input name="name" required maxLength={120} /></label>
        <label>Unidad emisora{role === 'admin' ? <select name="unit">{units.map(unit => <option key={unit}>{unit}</option>)}</select> : <input value={demoUnit} readOnly />}</label>
        <label>Tipo de documento<select name="category">{documentTypes.map(type => <option key={type}>{type}</option>)}</select></label>
        <AttachmentField file={draftFile} onFile={setDraftFile} />
        <label>Etiquetas separadas por comas<input name="tags" required maxLength={150} /></label>
        <div className="dialog-actions"><button className="button secondary" type="button" onClick={closeDraft}>Cancelar</button><button className="button primary" type="submit">Guardar borrador</button></div>
      </form>
      {toastView}
    </Dialog>}
    {item && previewVersion && <Dialog title={item.name} className="template-dialog" onClose={() => setSelected(undefined)}>
      <div className="template-meta"><span>{item.unit}</span><span>{item.category}</span><span>{item.format}</span><span>{item.id}</span></div>
      <p className="detail-meta">Etiquetas: {item.tags.join(', ')}</p>
      <div className={'template-state ' + (['Aprobado', 'Publicado'].includes(item.status) ? 'template-positive' : ['Rechazado', 'Obsoleto'].includes(item.status) ? 'template-caution' : '')} role="status">
        {['Aprobado', 'Publicado'].includes(item.status) ? <CircleCheck size={21} aria-hidden="true" /> : <Clock size={21} aria-hidden="true" />}
        <div><strong>{item.status}</strong><p>{statusInfo[item.status]}</p></div>
      </div>
      <div className="template-sections">
        <section className="template-panel" aria-labelledby="version-preview-title">
          <h3 id="version-preview-title">Detalle de la versión</h3>
          <div key={previewVersion.version} className="version-preview" aria-live="polite">
            <span className={'version-label ' + (isHistorical || item.status === 'Obsoleto' ? 'template-caution' : item.status === 'Publicado' ? 'template-positive' : '')}>
              {isHistorical ? 'Histórica' : item.status === 'Publicado' ? 'Vigente' : item.status === 'Obsoleto' ? 'Archivada' : 'Más reciente'}
            </span>
            <strong>Versión {previewVersion.version}</strong>
            <p>{displayDate(previewVersion.date)} · {previewVersion.author}</p>
            <p>{previewVersion.reason}</p>
          </div>
          {isHistorical && <div className="version-link"><p>{item.status === 'Obsoleto' ? 'Esta plantilla está archivada.' : 'Estás consultando una versión anterior.'}</p><button className="text-button" onClick={() => setSelectedVersion(latest(item).version)}>{item.status === 'Publicado' ? 'Ir a la versión vigente' : 'Ir a la última versión'}</button></div>}
          <VersionAttachment key={previewVersion.version} item={item} version={previewVersion} />
        </section>
        <section className="template-panel" aria-labelledby="version-history-title">
          <h3 id="version-history-title">Historial de versiones</h3>
          <p className="detail-meta">Selecciona una versión para consultar su detalle.</p>
          <ul className="version-list">{item.history.map(entry => <li key={entry.version}><button aria-pressed={previewVersion.version === entry.version} onClick={() => setSelectedVersion(entry.version)}>
            <FileText size={17} aria-hidden="true" /><span><strong>Versión {entry.version}</strong><small>{displayDate(entry.date)}</small></span>
            {previewVersion.version === entry.version && <CircleCheck className="version-selected" size={17} aria-hidden="true" />}
          </button></li>)}</ul>
        </section>
      </div>
      {(availableTransitions.length > 0 || (role === 'admin' && ['Borrador', 'Rechazado'].includes(item.status))) && <section className="workflow"><h3>Acciones disponibles</h3><div className="flex flex-wrap gap-2">{availableTransitions.map(status => <button key={status} className={'button ' + (status === 'Aprobado' || status === 'Publicado' ? 'template-positive' : 'secondary')} onClick={() => requestTransition(item, status)}>{actionLabels[status]}</button>)}
      {role === 'admin' && ['Borrador', 'Rechazado'].includes(item.status) && <button className="button secondary" onClick={() => requestDeletion(item)}>Eliminar plantilla</button>}</div></section>}
      {canEditItem && item.status !== 'Obsoleto' && <form className="form workflow" onSubmit={addVersion}><h3>Nueva versión</h3><AttachmentField key={latest(item).version} file={versionFile} onFile={setVersionFile} /><label>¿Qué cambió en la plantilla?<input required value={versionReason} onChange={event => setVersionReason(event.target.value)} maxLength={240} /></label><button className="button secondary">Crear versión en borrador</button></form>}
      {toastView}
    </Dialog>}
    {!item && !creating && toastView}
    {confirmation && <dialog className="confirm-dialog" ref={node => { if (node && !node.open) node.showModal() }} aria-labelledby="confirm-title" onCancel={event => { event.preventDefault(); if (!confirming) setConfirmation(undefined) }}>
      <h2 id="confirm-title">{confirmation.title}</h2>
      <p>{confirmation.description}</p>
      {confirmationError && <p role="alert" className="signin-error">{confirmationError}</p>}
      <div className="dialog-actions">
        <button className="button secondary" autoFocus disabled={confirming} onClick={() => setConfirmation(undefined)}>Cancelar</button>
        <button className={'button ' + (confirmation.danger ? 'primary' : 'template-positive')} disabled={confirming} onClick={() => void confirmAction()}>{confirming ? 'Guardando…' : confirmation.label}</button>
      </div>
    </dialog>}
  </>
}
