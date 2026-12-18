import express from 'express'
import { fileURLToPath } from 'node:url'
import { auth } from './auth.js'
import { boards } from './boards.js'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: '100kb' }))
  app.get('/api/health', (req, res) => res.json({ ok: true }))
  app.use('/api', auth)
  app.use('/api/boards', boards)
  app.use('/api', (req, res) => res.status(404).json({ error: 'Адрес не найден' }))
  app.use(express.static(fileURLToPath(new URL('../frontend/dist', import.meta.url))))
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err)
    if (err.status === 400 || err.status === 413) return res.status(err.status).json({ error: 'Некорректный запрос' })
    console.error(err.message)
    res.status(500).json({ error: 'Ошибка сервера' })
  })
  return app
}
