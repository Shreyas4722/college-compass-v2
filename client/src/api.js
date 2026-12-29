import { useCallback, useEffect, useState } from 'react'

const BASE = import.meta.env.VITE_API_URL || ''

export async function api(path, { token, ...options } = {}) {
  let res
  try {
    res = await fetch(`${BASE}/api${path}`, {
      ...options,
      headers: {
        ...(options.body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    })
  } catch (err) {
    if (err.name === 'AbortError') throw err
    throw new Error('Can’t reach the server. Check your connection and try again.')
  }
  if (res.status === 204) return null
  const body = await res.json().catch(() => null)
  if (!res.ok) {
    const message = body?.details?.[0]?.message || body?.error || 'The server isn’t responding. Try again in a minute.'
    throw Object.assign(new Error(message), { status: res.status })
  }
  return body
}

/** Loads a path. Pass null to load nothing. `slow` turns true after four seconds. */
export function useApi(path) {
  const [state, setState] = useState({ path: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!path) return
    const abort = new AbortController()
    setState({ path })
    const timer = setTimeout(() => setState((s) => (s.data || s.error ? s : { ...s, slow: true })), 4000)
    api(path, { signal: abort.signal })
      .then((data) => setState({ path, data }))
      .catch((error) => error.name !== 'AbortError' && setState({ path, error }))
      .finally(() => clearTimeout(timer))
    return () => { abort.abort(); clearTimeout(timer) }
  }, [path, attempt])

  const reload = useCallback(() => setAttempt((n) => n + 1), [])
  // Never hand back the previous path's result while a new one is loading.
  const current = path && state.path === path ? state : {}
  return { ...current, loading: Boolean(path) && !current.data && !current.error, reload }
}
