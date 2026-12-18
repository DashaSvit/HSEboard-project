import test from 'node:test'
import assert from 'node:assert/strict'
import { validEmail, validPassword, validName, validId, validObject, hashPassword, verifyPassword, newToken, hashToken } from '../helpers.js'

test('Проверка почты, пароля и названия', () => {
  assert.equal(validEmail('user@example.com'), true)
  assert.equal(validEmail('user@'), false)
  assert.equal(validPassword('1234567'), false)
  assert.equal(validPassword('12345678'), true)
  assert.equal(validName('  '), false)
  assert.equal(validName('Проект'), true)
  assert.equal(validId('1;DROP'), false)
})
test('Валидация данных доски', () => {
  assert.equal(validObject({ type: 'note', text: 'Idea', color: '#ff0000', x: 10, y: 20, width: 140, height: 100 }), true)
  assert.equal(validObject({ x: -1 }, true), false)
  assert.equal(validObject({ color: 'red' }, true), false)
  assert.equal(validObject({ board_id: 3 }, true), false)
  assert.equal(validObject({ x: 33, y: 45 }, true), true)
  assert.equal(validObject({}, true), false)
})
test('Хеширование пароля и токена', async () => {
  const hash = await hashPassword('password123')
  assert.notEqual(hash, 'password123')
  assert.equal(await verifyPassword('password123', hash), true)
  assert.equal(await verifyPassword('wrong', hash), false)
  assert.notEqual(hash, await hashPassword('password123'))
  const token = newToken()
  assert.equal(token.length, 64)
  assert.notEqual(token, hashToken(token))
})
