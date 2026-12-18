import type { Item } from './types'

type Props = { add: (type: Item['type']) => void; selected: Item | undefined; change: (data: Partial<Item>) => void; remove: () => void; busy: boolean }
export default function Toolbar({ add, selected, change, remove, busy }: Props) {
  return <aside className="toolbar" aria-label="Инструменты доски">
    <button disabled={busy} title="Стикер" onClick={() => add('note')}>▣ <span>Стикер</span></button>
    <button disabled={busy} title="Текст" onClick={() => add('text')}>T <span>Текст</span></button>
    <button disabled={busy} title="Прямоугольник" onClick={() => add('rect')}>□ <span>Блок</span></button>
    <button disabled={busy} title="Круг" onClick={() => add('circle')}>○ <span>Круг</span></button>
    <hr />
    <label className="color-label">Цвет<input aria-label="Цвет объекта" type="color" disabled={!selected || busy} value={selected?.color || '#f9df84'} onChange={e => change({ color: e.target.value })} /></label>
    <button disabled={!selected || busy} onClick={() => change({ width: Math.min(500, (selected?.width || 140) + 20), height: Math.min(500, (selected?.height || 100) + 20) })}>+ <span>Размер</span></button>
    <button disabled={!selected || busy} onClick={() => change({ width: Math.max(50, (selected?.width || 140) - 20), height: Math.max(40, (selected?.height || 100) - 20) })}>− <span>Размер</span></button>
    <button disabled={!selected || busy} onClick={remove}>× <span>Удалить</span></button>
  </aside>
}
