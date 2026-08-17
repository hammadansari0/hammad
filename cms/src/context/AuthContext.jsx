import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import api, { registerUnauthorizedHandler } from '../api/client'

const AuthContext = createContext()

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [expiresAt, setExpiresAt] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // ignore — clearing local state regardless
    }
    setUser(null)
    setExpiresAt(null)
  }, [])

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      setUser(null)
      setExpiresAt(null)
    })
  }, [])

  useEffect(() => {
    let cancelled = false
    api
      .get('/auth/me')
      .then((res) => {
        if (!cancelled) {
          setUser(res.data)
          setExpiresAt(res.data.expiresAt ?? null)
        }
      })
      .catch(() => {
        if (!cancelled) setUser(null)
      })
      .finally(() => {
        if (!cancelled) setCheckingSession(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Log the user out the moment their JWT expires, instead of waiting for
  // the next API call to fail with 401.
  useEffect(() => {
    if (!expiresAt) return
    const delay = expiresAt - Date.now()
    if (delay <= 0) {
      logout()
      return
    }
    const timer = setTimeout(logout, delay)
    return () => clearTimeout(timer)
  }, [expiresAt, logout])

  const login = async (username, password) => {
    const res = await api.post('/auth/login', { username, password })
    setUser(res.data)
    setExpiresAt(res.data.expiresAt ?? null)
  }

  return (
    <AuthContext.Provider value={{ user, checkingSession, login, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
