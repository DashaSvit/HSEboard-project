import { useEffect, useState } from 'react'
import { api, message } from './api'
import type { BoardInfo, User } from './types'

export default function Boards({ user, open }: { user: User; open: (board: BoardInfo) => void }) {
  const [boards, setBoards] = useState<BoardInfo[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let active = true
    api<BoardInfo[]>('/boards').then(data => { if (active) setBoards(data) }).catch(e => { if (active) setError(message(e)) })
    return () => { active = false }
  }, [])

  async function create() {
    const name = window.prompt('Название доски', 'Новая доска')?.trim()
    if (!name) return
    setBusy(true); setError('')
    try { open(await api<BoardInfo>('/boards', 'POST', { name })) }
    catch (e) { setError(message(e)) }
    finally { setBusy(false) }
  }
  async function remove(board: BoardInfo) {
    if (!window.confirm(`Удалить доску «${board.name}»?`)) return
    setBusy(true); setError('')
    try { await api(`/boards/${board.id}`, 'DELETE'); setBoards(old => old.filter(b => b.id !== board.id)) }
    catch (e) { setError(message(e)) }
    finally { setBusy(false) }
  }
  async function rename(board: BoardInfo) {
    const name = window.prompt('Новое название', board.name)?.trim()
    if (!name) return
    setBusy(true); setError('')
    try { const updated = await api<BoardInfo>(`/boards/${board.id}`, 'PATCH', { name }); setBoards(old => old.map(b => b.id === updated.id ? updated : b)) }
    catch (e) { setError(message(e)) }
    finally { setBusy(false) }
  }
  return <main className="dashboard">
    <div className="section-head"><div><p className="eyebrow">РАБОЧЕЕ ПРОСТРАНСТВО</p><h1>Мои доски</h1><p className="muted">Создавайте доски и работайте над проектами вместе.</p></div></div>
    {error && <p role="alert" className="error">{error}</p>}
    <div className="boards">
      {boards.map(b => <article className="board-card" key={b.id}>
        <button className="board-preview" onClick={() => open(b)} aria-label={'Открыть ' + b.name}><span className="mini-note"/><span className="mini-shape"/><span className="mini-text"/></button>
        <div className="board-details"><button className="board-name" onClick={() => open(b)}>{b.name}</button><small>{b.user_id === user.id ? 'Моя доска' : 'Общая доска'}</small>
          {b.user_id === user.id && <div className="actions"><button disabled={busy} onClick={() => rename(b)}>Переименовать</button><button disabled={busy} onClick={() => remove(b)}>Удалить</button></div>}
        </div>
      </article>)}
      <button className="new-board" disabled={busy} onClick={create}><span>+</span>Создать доску</button>
    </div>
  </main>
}
