import { useState } from 'react'
import type { FormEvent } from 'react'
import { api, message, saveToken } from './api'
import type { User } from './types'
import './Login.css'

export default function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const [register, setRegister] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const [invalid, setInvalid] = useState<string[]>([])
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState(false)
  const [info, setInfo] = useState('')

  function clearError() {
    setError('')
    setInvalid([])
  }

  function showError(text: string, fields: string[]) {
    setError(text)
    setInvalid(fields)
    setAttempt(n => n + 1)
  }

  function changeMode() {
    setRegister(!register)
    setPassword('')
    setConfirm('')
    setShow(false)
    clearError()
    setInfo('')
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    clearError()
    if (!email.trim()) {
      showError('Введите электронную почту', ['email'])
      return
    }
    if (email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      showError('Введите корректную электронную почту', ['email'])
      return
    }
    if (!password) {
      showError('Введите пароль', ['password'])
      return
    }
    if (password.length < 8 || password.length > 128) {
      showError('Пароль должен содержать от 8 до 128 символов', ['password'])
      return
    }
    if (register && !confirm) {
      showError('Повторите пароль', ['confirm'])
      return
    }
    if (register && password !== confirm) {
      showError('Пароли не совпадают', ['password', 'confirm'])
      return
    }
    setBusy(true)
    try {
      const data = await api<{ user: User; token: string }>(register ? '/register' : '/login', 'POST', { email: email.trim(), password })
      saveToken(data.token, remember)
      onLogin(data.user)
    } catch (e) {
      const text = message(e)
      showError(text, text === 'Неверная почта или пароль' ? ['email', 'password'] : text === 'Пользователь уже зарегистрирован' ? ['email'] : [])
    }
    finally { setBusy(false) }
  }

  return <div className="auth-page">
    <header className="auth-header">
      <span className="brand">HSEboard<span>.</span></span>
      <span className="auth-header-text">Пространство для командной работы</span>
    </header>
    <main className="auth-main">
      <div className="auth-content">
        <form className={`auth-card ${attempt % 2 ? 'auth-attempt-odd' : 'auth-attempt-even'}`} onSubmit={submit} noValidate aria-labelledby="auth-title">
          <h1 id="auth-title">{register ? 'Регистрация' : 'Вход в аккаунт'}</h1>
          <p className="muted">{register ? 'Создайте аккаунт и начните работу на доске.' : 'Войдите, чтобы продолжить работу с досками.'}</p>
          <div className="auth-field">
            <label htmlFor="auth-email">Электронная почта</label>
            <input id="auth-email" type="email" placeholder="name@example.com" value={email} onChange={e => { setEmail(e.target.value); clearError() }} aria-invalid={invalid.includes('email')} aria-describedby={invalid.includes('email') ? 'auth-error' : undefined} required maxLength={254} autoComplete="email" disabled={busy} />
          </div>
          <div className="auth-field">
            <label htmlFor="auth-password">Пароль</label>
            <div className="auth-password">
              <input id="auth-password" type={show ? 'text' : 'password'} placeholder="Введите пароль" value={password} onChange={e => { setPassword(e.target.value); clearError() }} aria-invalid={invalid.includes('password')} required minLength={8} maxLength={128} autoComplete={register ? 'new-password' : 'current-password'} disabled={busy} aria-describedby={[register ? 'auth-password-hint' : '', invalid.includes('password') ? 'auth-error' : ''].filter(Boolean).join(' ') || undefined} />
              <button type="button" className="auth-show" onClick={() => setShow(!show)} aria-controls="auth-password" aria-pressed={show}>{show ? 'Скрыть' : 'Показать'}</button>
            </div>
            {register && <small id="auth-password-hint">Не менее 8 символов</small>}
          </div>
          {register && <div className="auth-field">
            <label htmlFor="auth-confirm">Повторите пароль</label>
            <input id="auth-confirm" type={show ? 'text' : 'password'} placeholder="Повторите пароль" value={confirm} onChange={e => { setConfirm(e.target.value); clearError() }} aria-invalid={invalid.includes('confirm')} aria-describedby={invalid.includes('confirm') ? 'auth-error' : undefined} required minLength={8} maxLength={128} autoComplete="new-password" disabled={busy} />
          </div>}
          <label className="auth-remember"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} disabled={busy} /> Оставаться в системе</label>
          {error && <p id="auth-error" role="alert" className="error">{error}</p>}
          <button type="submit" className="primary auth-submit" disabled={busy}>{busy ? 'Подождите…' : register ? 'Зарегистрироваться' : 'Войти'}</button>
        </form>
        <p className="auth-switch">{register ? 'Уже есть аккаунт?' : 'Нет аккаунта?'} <button type="button" className="auth-link" onClick={changeMode} disabled={busy}>{register ? 'Войти' : 'Зарегистрироваться'}</button></p>
      </div>
    </main>
    <footer className="auth-footer">
      <span>HSEboard</span>
      <button type="button" className="auth-link" aria-expanded={info === 'help'} onClick={() => setInfo(info === 'help' ? '' : 'help')}>Помощь</button>
      <button type="button" className="auth-link" aria-expanded={info === 'privacy'} onClick={() => setInfo(info === 'privacy' ? '' : 'privacy')}>Конфиденциальность</button>
      {info && <p className="auth-info" role="status">{info === 'help' ? 'Для входа используйте почту и пароль, указанные при регистрации. Восстановление пароля по почте пока не подключено.' : 'Пароли хранятся на сервере в виде хешей. В браузере сохраняется только токен сессии, а не пароль. Доступ к доске имеют её владелец и приглашённые пользователи.'}</p>}
    </footer>
  </div>
}
