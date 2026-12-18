import { initDb } from './db.js'
import { createApp } from './app.js'
if (!process.env.DATABASE_URL) throw new Error('Укажите DATABASE_URL в backend/.env')
await initDb()
const port = Number(process.env.PORT || 3001)
createApp().listen(port, () => console.log(`HSEboard: http://localhost:${port}`))
