const tokenKey = 'hse-token'

export function getToken() {
  return sessionStorage.getItem(tokenKey) || localStorage.getItem(tokenKey)
}

export function clearToken() {
  sessionStorage.removeItem(tokenKey)
  localStorage.removeItem(tokenKey)
}

export function saveToken(token: string, remember: boolean) {
  clearToken()
  const storage = remember ? localStorage : sessionStorage
  storage.setItem(tokenKey, token)
}

export async function api<T>(url: string, method = 'GET', body?: unknown): Promise<T> {
  const token = getToken()
  const res = await fetch('/api' + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await res.json().catch(() => { throw new Error('Сервер недоступен или вернул неверный ответ') })
  if (!res.ok) throw new Error(data.error || 'Ошибка сервера')
  return data as T
}
export function message(e: unknown) {
  return e instanceof Error ? e.message : 'Неизвестная ошибка'
}
