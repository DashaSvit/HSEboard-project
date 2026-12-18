import express from 'express'
import { query } from './db.js'
import { hashPassword, verifyPassword, hashToken, newToken, validEmail, validPassword } from './helpers.js'

export const auth = express.Router()
async function session(res, user) {
  const token = newToken()
  await query('INSERT INTO sessions(token_hash, user_id) VALUES ($1, $2)', [hashToken(token), user.id])
  res.json({ token, user: { id: user.id, email: user.email } })
}
auth.post('/register', async (req, res) => {
  const { email, password } = req.body || {}
  if (!validEmail(email) || !validPassword(password)) return res.status(400).json({ error: 'Введите корректную почту и пароль от 8 до 128 символов' })
  const hash = await hashPassword(password)
  const result = await query('INSERT INTO users(email, password_hash) VALUES ($1, $2) ON CONFLICT(email) DO NOTHING RETURNING id, email', [email.toLowerCase(), hash])
  if (!result.rows.length) return res.status(409).json({ error: 'Пользователь уже зарегистрирован' })
  await session(res, result.rows[0])
})
auth.post('/login', async (req, res) => {
  const { email, password } = req.body || {}
  if (!validEmail(email) || !validPassword(password)) return res.status(401).json({ error: 'Неверная почта или пароль' })
  const result = await query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()])
  const user = result.rows[0]
  if (!user || !await verifyPassword(password, user.password_hash)) return res.status(401).json({ error: 'Неверная почта или пароль' })
  await session(res, user)
})
export async function requireUser(req, res, next) {
  const token = req.get('Authorization')?.match(/^Bearer ([0-9a-f]{64})$/)?.[1]
  if (!token) return res.status(401).json({ error: 'Войдите в аккаунт' })
  const tokenHash = hashToken(token)
  const result = await query('SELECT u.id, u.email FROM users u JOIN sessions s ON s.user_id = u.id WHERE s.token_hash = $1 AND s.expires_at > NOW()', [tokenHash])
  if (!result.rows.length) return res.status(401).json({ error: 'Сессия истекла, войдите снова' })
  req.user = result.rows[0]; req.tokenHash = tokenHash
  next()
}
auth.get('/me', requireUser, (req, res) => res.json(req.user))
auth.post('/logout', requireUser, async (req, res) => {
  await query('DELETE FROM sessions WHERE token_hash = $1', [req.tokenHash])
  res.json({ ok: true })
})
