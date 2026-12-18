import express from 'express'
import { query } from './db.js'
import { validEmail, validName, validId } from './helpers.js'
import { requireUser } from './auth.js'
import { objects } from './objects.js'

export const boards = express.Router()
boards.use(requireUser)
boards.get('/', async (req, res) => {
  const result = await query(`SELECT b.* FROM boards b WHERE b.user_id = $1 OR EXISTS
    (SELECT 1 FROM board_members m WHERE m.board_id = b.id AND m.user_id = $1) ORDER BY b.id DESC`, [req.user.id])
  res.json(result.rows)
})
boards.post('/', async (req, res) => {
  const name = req.body?.name
  if (!validName(name)) return res.status(400).json({ error: 'Название должно содержать от 1 до 100 символов' })
  const result = await query('INSERT INTO boards(name, user_id) VALUES ($1, $2) RETURNING *', [name.trim(), req.user.id])
  res.status(201).json(result.rows[0])
})
boards.use('/:id', async (req, res, next) => {
  if (!validId(req.params.id)) return res.status(404).json({ error: 'Доска не найдена' })
  const result = await query(`SELECT b.* FROM boards b WHERE b.id = $1 AND (b.user_id = $2 OR EXISTS
    (SELECT 1 FROM board_members m WHERE m.board_id = b.id AND m.user_id = $2))`, [req.params.id, req.user.id])
  if (!result.rows.length) return res.status(404).json({ error: 'Доска не найдена или нет доступа' })
  req.board = result.rows[0]; next()
})
function owner(req, res, next) {
  if (req.board.user_id !== req.user.id) return res.status(403).json({ error: 'Действие доступно только владельцу' })
  next()
}
boards.patch('/:id', owner, async (req, res) => {
  const name = req.body?.name
  if (!validName(name)) return res.status(400).json({ error: 'Некорректное название' })
  const result = await query('UPDATE boards SET name = $1 WHERE id = $2 RETURNING *', [name.trim(), req.board.id])
  res.json(result.rows[0])
})
boards.delete('/:id', owner, async (req, res) => {
  await query('DELETE FROM boards WHERE id = $1', [req.board.id])
  res.json({ ok: true })
})
boards.post('/:id/share', owner, async (req, res) => {
  const email = req.body?.email
  if (!validEmail(email)) return res.status(400).json({ error: 'Введите корректную почту' })
  const result = await query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()])
  if (!result.rows.length) return res.status(404).json({ error: 'Пользователь не зарегистрирован' })
  if (result.rows[0].id !== req.user.id) await query('INSERT INTO board_members(board_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [req.board.id, result.rows[0].id])
  res.json({ ok: true })
})
boards.use('/:id/objects', objects)
