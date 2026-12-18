import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'
const derive = promisify(scrypt)

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  const key = await derive(password, salt, 64)
  return salt + ':' + key.toString('hex')
}
export async function verifyPassword(password, hash) {
  const [salt, key] = hash.split(':')
  const actual = await derive(password, salt, 64)
  const expected = Buffer.from(key, 'hex')
  return expected.length === actual.length && timingSafeEqual(actual, expected)
}
export const hashToken = token => createHash('sha256').update(token).digest('hex')
export const newToken = () => randomBytes(32).toString('hex')
export const validEmail = email => typeof email === 'string' && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
export const validPassword = p => typeof p === 'string' && p.length >= 8 && p.length <= 128
export const validName = n => typeof n === 'string' && n.trim().length >= 1 && n.trim().length <= 100
export const validId = n => /^\d+$/.test(String(n)) && Number(n) > 0 && Number(n) <= 2147483647
export const fields = ['type', 'text', 'color', 'x', 'y', 'width', 'height']
export function validObject(data, partial = false) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false
  const keys = Object.keys(data)
  if (!keys.length || keys.some(k => !fields.includes(k))) return false
  if (!partial && fields.some(k => !keys.includes(k))) return false
  const int = (v, min, max) => Number.isInteger(v) && v >= min && v <= max
  const rules = {
    type: v => ['note', 'text', 'rect', 'circle'].includes(v),
    text: v => typeof v === 'string' && v.length <= 2000,
    color: v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v),
    x: v => int(v, 0, 1550), y: v => int(v, 0, 960),
    width: v => int(v, 50, 500), height: v => int(v, 40, 500),
  }
  return keys.every(k => rules[k](data[k]))
}
