import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { api, message } from './api'
import type { BoardInfo, Item, User } from './types'
import Toolbar from './Toolbar'
import './Board.css'

type Drag = { item: Item; startX: number; startY: number; x: number; y: number }
const W = 1600, H = 1000
export default function Board({ board, user, back }: { board: BoardInfo; user: User; back: () => void }) {
  const [items, setItems] = useState<Item[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [zoom, setZoom] = useState(1)
  const [editing, setEditing] = useState<number | null>(null)
  const [draft, setDraft] = useState('')
  const editingRef = useRef<number | null>(null)
  const drag = useRef<Drag | null>(null)
  const saving = useRef(false)
  const generation = useRef(0)
  const base = `/boards/${board.id}/objects`

  useEffect(() => {
    let active = true
    async function refresh() {
      if (drag.current || saving.current || editingRef.current !== null) return
      const g = generation.current
      try {
        const data = await api<Item[]>(base)
        if (active && !drag.current && !saving.current && editingRef.current === null && generation.current === g) setItems(data)
      } catch (e) { if (active) setError(message(e)) }
    }
    void refresh()
    const timer = window.setInterval(refresh, 2000)
    return () => { active = false; window.clearInterval(timer) }
  }, [base])

  async function save<T>(task: () => Promise<T>): Promise<T | undefined> {
    if (saving.current) return
    saving.current = true; generation.current++; setBusy(true); setError(''); setNotice('')
    try { const result = await task(); setItems(await api<Item[]>(base)); return result }
    catch (e) { setError(message(e)); try { setItems(await api<Item[]>(base)) } catch { /* повторит автообновление */ } }
    finally { saving.current = false; generation.current++; setBusy(false) }
  }
  async function add(type: Item['type']) {
    if (editingRef.current !== null || saving.current) return
    const text = type === 'note' ? 'Новая идея' : type === 'text' ? 'Текст' : ''
    const color = type === 'note' ? '#f9df84' : type === 'text' ? '#25344b' : '#b9d1ff'
    const n = items.length % 8
    const item = await save(() => api<Item>(base, 'POST', { type, text, color, x: 120 + n * 25, y: 80 + n * 25, width: 140, height: type === 'circle' ? 140 : type === 'text' ? 50 : 100 }))
    if (!item) return
    setSelected(item.id)
    if (type === 'text' || type === 'note') edit(item)
  }
  function change(data: Partial<Item>) {
    if (selected === null || editingRef.current !== null) return
    void save(async () => { await api(`${base}/${selected}`, 'PATCH', data) })
  }
  function remove() {
    if (selected === null || editingRef.current !== null) return
    void save(async () => { await api(`${base}/${selected}`, 'DELETE'); setSelected(null) })
  }
  function edit(item: Item) {
    if (saving.current || editingRef.current !== null) return
    generation.current++
    editingRef.current = item.id
    setSelected(item.id)
    setDraft(item.text)
    setEditing(item.id)
  }
  function finishEdit(item: Item, text: string, commit = true) {
    if (editingRef.current !== item.id) return
    editingRef.current = null
    setEditing(null)
    if (commit && text !== item.text) {
      setItems(old => old.map(i => i.id === item.id ? { ...i, text } : i))
      void save(async () => { await api(`${base}/${item.id}`, 'PATCH', { text }) })
    }
  }
  function start(e: PointerEvent<HTMLDivElement>, item: Item) {
    if (e.button !== 0 || saving.current || editingRef.current !== null) return
    e.stopPropagation(); setSelected(item.id); generation.current++
    drag.current = { item, startX: e.clientX, startY: e.clientY, x: item.x, y: item.y }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d) return
    d.x = Math.round(Math.max(0, Math.min(W - d.item.width, d.item.x + (e.clientX - d.startX) / zoom)))
    d.y = Math.round(Math.max(0, Math.min(H - d.item.height, d.item.y + (e.clientY - d.startY) / zoom)))
    setItems(old => old.map(i => i.id === d.item.id ? { ...i, x: d.x, y: d.y } : i))
  }
  function end() {
    const d = drag.current
    drag.current = null
    if (!d || (d.x === d.item.x && d.y === d.item.y)) return
    void save(async () => { await api(`${base}/${d.item.id}`, 'PATCH', { x: d.x, y: d.y }) })
  }
  function cancel() {
    const d = drag.current; drag.current = null
    if (d) setItems(old => old.map(i => i.id === d.item.id ? d.item : i))
  }
  async function share() {
    const email = window.prompt('Почта зарегистрированного пользователя')?.trim()
    if (!email) return
    try { await api(`/boards/${board.id}/share`, 'POST', { email }); setNotice('Доступ предоставлен. Доска появится у пользователя.'); setError('') }
    catch (e) { setError(message(e)); setNotice('') }
  }
  return <main className="editor">
    <div className="editor-head"><button onClick={back}>← Мои доски</button><h2>{board.name}</h2><span className="sync">{busy ? 'Сохранение…' : 'Автообновление каждые 2 сек.'}</span>{board.user_id === user.id && <button className="primary" onClick={share}>Поделиться</button>}</div>
    {error && <p role="alert" className="error editor-message">{error}</p>}{notice && <p role="status" className="notice editor-message">{notice}</p>}
    <div className="editor-body">
      <Toolbar add={add} selected={items.find(i => i.id === selected)} change={change} remove={remove} busy={busy || editing !== null} />
      <div className="canvas-scroll"><div style={{ width: W * zoom, height: H * zoom, overflow: 'hidden' }}><div className="canvas" style={{ width: W, height: H, transform: `scale(${zoom})` }} onPointerDown={() => setSelected(null)}>
        {items.map(i => <div key={i.id} role={editing === i.id ? undefined : "button"} tabIndex={editing === i.id ? undefined : 0} aria-label={editing === i.id ? undefined : `${i.type}: ${i.text || 'объект'}`} className={`item ${i.type} ${selected === i.id ? 'selected' : ''} ${editing === i.id ? 'editing' : ''}`} style={{ left: i.x, top: i.y, width: i.width, height: i.height, background: i.type === 'text' ? 'transparent' : i.color, color: i.type === 'text' ? i.color : '#243249' }} onPointerDown={e => start(e, i)} onPointerMove={move} onPointerUp={end} onPointerCancel={cancel} onDoubleClick={() => edit(i)} onKeyDown={e => { if (editing === i.id) return; if (e.key === 'Enter') { setSelected(i.id); edit(i) } else if (e.key === ' ') { e.preventDefault(); setSelected(i.id) } }} >{editing === i.id ? <textarea
          className="item-input"
          aria-label="Текст объекта"
          value={draft}
          maxLength={2000}
          autoFocus
          onFocus={e => e.currentTarget.select()}
          onChange={e => setDraft(e.target.value)}
          onPointerDown={e => e.stopPropagation()}
          onDoubleClick={e => e.stopPropagation()}
          onBlur={e => finishEdit(i, e.currentTarget.value)}
          onKeyDown={e => {
            e.stopPropagation()
            if (e.key === 'Escape') { e.preventDefault(); finishEdit(i, e.currentTarget.value, false) }
            else if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); finishEdit(i, e.currentTarget.value) }
          }}
        /> : i.text}</div>)}
      </div></div></div>
      <div className="zoom"><button onClick={() => setZoom(z => Math.max(.5, Math.round((z - .1) * 10) / 10))}>−</button><span>{Math.round(zoom * 100)}%</span><button onClick={() => setZoom(z => Math.min(1.5, Math.round((z + .1) * 10) / 10))}>+</button></div>
    </div>
    <footer className="hint">Перетащите объект мышью. Двойной щелчок — изменить текст. Enter — сохранить, Shift+Enter — новая строка, Esc — отменить.</footer>
  </main>
}
