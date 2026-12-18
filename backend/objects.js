import express from 'express'
import { query } from './db.js'
import { validObject, validId, fields } from './helpers.js'

export const objects = express.Router()
objects.get('/', async (req, res) => {
  const result = await query('SELECT * FROM objects WHERE board_id = $1 ORDER BY id', [req.board.id])
  res.json(result.rows)
})
objects.post('/', async (req, res) => {
  const data = req.body
  if (!validObject(data)) return res.status(400).json({ error: 'Некорректные данные объекта' })
  const result = await query(`INSERT INTO objects(board_id, type, text, color, x, y, width, height)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`, [req.board.id, ...fields.map(k => data[k])])
  res.status(201).json(result.rows[0])
})
objects.patch('/:objectId', async (req, res) => {
  if (!validId(req.params.objectId) || !validObject(req.body, true)) return res.status(400).json({ error: 'Некорректные данные объекта' })
  const keys = fields.filter(k => Object.hasOwn(req.body, k))
  const values = keys.map(k => req.body[k])
  const set = keys.map((k, i) => `${k} = $${i + 1}`).join(', ')
  // Названия столбцов берём только из заранее заданного списка fields.
  const result = await query(`UPDATE objects SET ${set} WHERE id = $${keys.length + 1} AND board_id = $${keys.length + 2} RETURNING *`, [...values, req.params.objectId, req.board.id])
  if (!result.rows.length) return res.status(404).json({ error: 'Объект не найден' })
  res.json(result.rows[0])
})
objects.delete('/:objectId', async (req, res) => {
  if (!validId(req.params.objectId)) return res.status(400).json({ error: 'Некорректный ID' })
  const result = await query('DELETE FROM objects WHERE id = $1 AND board_id = $2 RETURNING id', [req.params.objectId, req.board.id])
  if (!result.rows.length) return res.status(404).json({ error: 'Объект не найден' })
  res.json({ ok: true })
})
