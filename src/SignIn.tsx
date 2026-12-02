import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { BookOpen, Eye, EyeOff, FilePenLine, FileText, FolderOpen, LogIn, ShieldCheck } from 'lucide-react'
import { Accessibility } from './Accessibility'
import { initialCatalog, latest } from './catalog'
import uleamLogo from './uleam.png'

export const profiles = {
  admin: { name: 'Alex', label: 'Superadministrador', icon: ShieldCheck },
  editor: { name: 'Daniela', label: 'Gestor de unidad', icon: FilePenLine },
  reader: { name: 'Camila', label: 'Usuario institucional', icon: BookOpen },
}

export type Role = keyof typeof profiles
export const demoUnit = 'Facultad de Ciencias Informáticas'
export const sessionKey = 'uleam-demo-profile'
const demoAccounts: Record<Role, string> = { admin: 'admin', editor: 'editor', reader: 'lector' }
const demoPassword = 'UleamDemo2026'
const catalogExamples = initialCatalog.filter(item => item.status === 'Publicado').slice(0, 3)

export function readDemoRole(): Role | undefined {
  try {
    const role = sessionStorage.getItem(sessionKey)
    return role && Object.hasOwn(profiles, role) ? role as Role : undefined
  } catch { return undefined }
}

export function SignIn({ onEnter }: { onEnter: (role: Role) => void }) {
  const [showLogin, setShowLogin] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(false)
  const submitButton = useRef<HTMLButtonElement>(null)
  const screen = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    screen.current?.focus()
  }, [showLogin])

  function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const account = (Object.keys(demoAccounts) as Role[]).find(role => demoAccounts[role] === username.trim().toLowerCase())
    if (account && password === demoPassword) onEnter(account)
    else setError(true)
  }

  return <>
    <header className="topbar"><div className="shell header-inner">
      <div className="brand"><img src={uleamLogo} alt="ULEAM" width={1642} height={1181} /><span className="brand-divider" /><span className="brand-name">Plantillas institucionales</span></div>
      <Accessibility />
    </div></header>
    <main key={String(showLogin)} ref={screen} tabIndex={-1} className="shell sign-in sign-in-screen" aria-labelledby={showLogin ? 'signin-title' : 'welcome-title'}>
      {!showLogin ? (
        <section className="sign-in-intro" aria-labelledby="welcome-title">
          <div className="welcome-copy">
            <p className="welcome-university">Universidad Laica Eloy Alfaro de Manabí</p>
            <h1 id="welcome-title">Repositorio de plantillas ULEAM</h1>
            <p>Consulta los formatos vigentes de las unidades académicas y administrativas y revisa su historial de versiones.</p>
            <button className="button primary welcome-action" onClick={() => setShowLogin(true)}><LogIn size={19} aria-hidden="true" /> Iniciar sesión</button>
          </div>
          <aside className="welcome-visual" aria-label="Ejemplos del catálogo">
            <div className="welcome-preview">
              <div className="preview-heading"><FolderOpen size={22} aria-hidden="true" /><h2>Plantillas publicadas</h2></div>
              <ul>{catalogExamples.map(item => <li key={item.id}>
                <span className={'file-icon ' + item.format.toLowerCase()}><FileText size={18} aria-hidden="true" /></span>
                <span className="preview-document"><strong>{item.name}</strong><small>{item.category} · {item.format}</small></span>
                <span className="preview-version">v{latest(item).version}</span>
              </li>)}</ul>
            </div>
          </aside>
        </section>
      ) : <>
        <button className="text-button welcome-back" onClick={() => { setError(false); setShowPassword(false); setShowLogin(false) }}>Volver a la bienvenida</button>
        <div className="login-layout">
        <section className="sign-in-form" aria-labelledby="signin-title">
          <h1 id="signin-title">Iniciar sesión</h1>
          <p>Usa una de las cuentas de prueba de abajo.</p>
          <form className="form" onSubmit={signIn}>
            <label>Usuario<input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required value={username} onChange={event => { setUsername(event.target.value); setError(false) }} /></label>
            <div><label htmlFor="signin-password">Contraseña</label>
              <div className="signin-password">
                <input id="signin-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={event => { setPassword(event.target.value); setError(false) }} />
                <button type="button" className="icon-button" aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
                </button>
              </div>
            </div>
            {error && <p className="signin-error" role="alert">El usuario o la contraseña de prueba es incorrecto.</p>}
            <button ref={submitButton} type="submit" className="button primary">Entrar al repositorio</button>
          </form>
        </section>
      <section className="test-accounts" aria-labelledby="accounts-title">
        <h2 id="accounts-title">Cuentas de prueba</h2>
        <p>Selecciona una cuenta para completar el formulario. Contraseña común <code>{demoPassword}</code></p>
        <div className="sign-in-profiles">
        {(Object.keys(profiles) as Role[]).map(role => {
          const { label, icon: Icon } = profiles[role]
          return <button key={role} className="sign-in-profile" onClick={() => {
            setUsername(demoAccounts[role]); setPassword(demoPassword); setError(false); submitButton.current?.focus()
          }}>
            <span className="notice-symbol"><Icon size={21} aria-hidden="true" /></span>
            <span><strong>{label}</strong><span>{demoAccounts[role]}</span></span>
          </button>
        })}
        </div>
      </section>
      </div>
      </>}
    </main>
  </>
}
