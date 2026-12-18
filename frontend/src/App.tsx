import { useEffect, useState } from 'react'
import Login from './Login'
import Boards from './Boards'
import Board from './Board'
import { api, getToken, clearToken } from './api'
import type { User, BoardInfo } from './types'
import './App.css'

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [board, setBoard] = useState<BoardInfo | null>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let active = true
    if (getToken()) {
      api<User>('/me').then(u => { if (active) setUser(u) }).catch(() => { if (active) clearToken() }).finally(() => { if (active) setLoading(false) })
    } else { Promise.resolve().then(() => { if (active) setLoading(false) }) }
    return () => { active = false }
  }, [])
  async function logout() {
    try { await api('/logout', 'POST') } finally { clearToken(); setUser(null); setBoard(null) }
  }
  if (loading) return <p className="loading">Загрузка HSEboard…</p>
  if (!user) return <Login onLogin={setUser} />
  return <div className="app"><header className="header"><button className="brand" onClick={() => setBoard(null)}>HSEboard<span>.</span></button><div className="account"><span>{user.email}</span><button onClick={() => { void logout().catch(() => {}) }}>Выйти</button></div></header>
    {board ? <Board key={board.id} board={board} user={user} back={() => setBoard(null)} /> : <Boards user={user} open={setBoard} />}
  </div>
}
