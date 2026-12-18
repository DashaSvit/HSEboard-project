import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { createApp } from '../app.js'
import { initDb, pool, query } from '../db.js'

test('Регистрация, вход, доска, доступ, объекты и выход', async () => {
  await initDb()
  const server = createApp().listen(0)
  await once(server, 'listening')
  const url = `http://127.0.0.1:${server.address().port}/api`
  const tag = randomUUID()
  const emails = [`a-${tag}@example.com`, `b-${tag}@example.com`]
  const password = 'password123'
  async function req(path, method = 'GET', body, token, status = 200) {
    const response = await fetch(url + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) })
    const data = await response.json()
    assert.equal(response.status, status, JSON.stringify(data))
    return data
  }
  try {
    const a = await req('/register', 'POST', { email: emails[0], password })
    const b = await req('/register', 'POST', { email: emails[1], password })
    await req('/register', 'POST', { email: emails[0], password }, null, 409)
    await req('/login', 'POST', { email: emails[0], password: 'bad-password' }, null, 401)
    const login = await req('/login', 'POST', { email: emails[0], password })
    assert.equal(login.user.id, a.user.id)
    await req('/boards', 'GET', undefined, null, 401)
    const board = await req('/boards', 'POST', { name: 'Test' }, a.token, 201)
    const path = `/boards/${board.id}`
    const items = path + '/objects'
    await req(items, 'GET', undefined, b.token, 404)
    const item = await req(items, 'POST', { type: 'note', text: 'Idea', color: '#f9df84', x: 10, y: 10, width: 140, height: 100 }, a.token, 201)
    await req(path + '/share', 'POST', { email: emails[1] }, a.token)
    assert.equal((await req('/boards', 'GET', undefined, b.token)).some(x => x.id === board.id), true)
    assert.equal((await req(items, 'GET', undefined, b.token))[0].id, item.id)
    await req(path, 'DELETE', undefined, b.token, 403)
    await req(`${items}/${item.id}`, 'PATCH', { x: 55, text: 'Updated' }, b.token)
    const updated = (await req(items, 'GET', undefined, a.token))[0]
    assert.equal(updated.x, 55); assert.equal(updated.text, 'Updated')
    await req(`${items}/${item.id}`, 'PATCH', { board_id: 42 }, b.token, 400)
    await req(`${items}/${item.id}`, 'DELETE', undefined, a.token)
    assert.equal((await req(items, 'GET', undefined, b.token)).length, 0)
    await req(path, 'PATCH', { name: 'Renamed' }, a.token)
    await req(path, 'DELETE', undefined, a.token)
    await req(items, 'GET', undefined, b.token, 404)
    await req('/logout', 'POST', undefined, a.token)
    await req('/me', 'GET', undefined, a.token, 401)
  } finally {
    await new Promise(resolve => server.close(resolve))
    try { await query('DELETE FROM users WHERE email = ANY($1::text[])', [emails]) }
    finally { await pool.end() }
  }
})
