import { useState } from 'react'

// Backs a useState with sessionStorage so CMS navigation (active tab, open
// section/message) survives a page refresh without persisting indefinitely
// across unrelated browser sessions.
export function useSessionState(key, initialValue) {
  const [state, setState] = useState(() => {
    try {
      const stored = sessionStorage.getItem(key)
      return stored != null ? JSON.parse(stored) : initialValue
    } catch {
      return initialValue
    }
  })

  const setPersistedState = (value) => {
    setState((prev) => {
      const next = typeof value === 'function' ? value(prev) : value
      try {
        if (next === null || next === undefined) {
          sessionStorage.removeItem(key)
        } else {
          sessionStorage.setItem(key, JSON.stringify(next))
        }
      } catch {
        // storage unavailable (private mode, quota) — state still works in-memory
      }
      return next
    })
  }

  return [state, setPersistedState]
}
