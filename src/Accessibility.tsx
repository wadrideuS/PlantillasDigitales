import { useEffect, useRef, useState } from 'react'
import { Accessibility as AccessibilityIcon, X } from 'lucide-react'

const defaults = { theme: 'system', textSize: '100', contrast: false, reducedMotion: false }
const storageKey = 'uleam-accessibility-v1'

function loadPreferences() {
  try { return { ...defaults, ...JSON.parse(localStorage.getItem(storageKey) ?? 'null') } as typeof defaults }
  catch { return defaults }
}

export function Accessibility() {
  const [preferences, setPreferences] = useState(loadPreferences)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = preferences.theme
    root.dataset.textSize = preferences.textSize
    root.dataset.contrast = String(preferences.contrast)
    root.dataset.reducedMotion = String(preferences.reducedMotion)
    try { localStorage.setItem(storageKey, JSON.stringify(preferences)) }
    catch { /* The preferences still apply during this visit. */ }
  }, [preferences])

  return <>
    <button className="icon-button" aria-label="Accesibilidad" aria-haspopup="dialog" title="Accesibilidad" onClick={() => dialog.current?.showModal()}>
      <AccessibilityIcon size={21} aria-hidden="true" />
    </button>
    <dialog ref={dialog} className="access-dialog" aria-labelledby="access-title">
      <div className="dialog-title">
        <h2 id="access-title">Accesibilidad</h2>
        <button className="icon-button" aria-label="Cerrar accesibilidad" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true" /></button>
      </div>
      <div className="form">
        <label>Apariencia<select value={preferences.theme} onChange={event => setPreferences({ ...preferences, theme: event.target.value })}>
          <option value="system">Usar ajuste del sistema</option>
          <option value="light">Modo claro</option>
          <option value="dark">Modo oscuro</option>
        </select></label>
        <label>Tamaño del texto<select value={preferences.textSize} onChange={event => setPreferences({ ...preferences, textSize: event.target.value })}>
          <option value="100">Predeterminado (100 %)</option>
          <option value="125">Grande (125 %)</option>
          <option value="150">Muy grande (150 %)</option>
        </select></label>
        <label className="access-toggle"><input type="checkbox" checked={preferences.contrast} onChange={event => setPreferences({ ...preferences, contrast: event.target.checked })} /> Aumentar el contraste</label>
        <label className="access-toggle"><input type="checkbox" checked={preferences.reducedMotion} onChange={event => setPreferences({ ...preferences, reducedMotion: event.target.checked })} /> Reducir el movimiento</label>
        <button className="button secondary" onClick={() => setPreferences(defaults)}>Restablecer preferencias</button>
      </div>
    </dialog>
  </>
}
