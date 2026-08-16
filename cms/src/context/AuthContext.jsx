import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import api, { registerUnauthorizedHandler } from '../api/client'

const AuthContext = createContext()

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // ignore — clearing local state regardless
    }
    setUser(null)
  }, [])

  useEffect(() => {
    registerUnauthorizedHandler(() => setUser(null))
  }, [])

  useEffect(() => {
    let cancelled = false
    api
      .get('/auth/me')
      .then((res) => {
        if (!cancelled) setUser(res.data)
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

  const login = async (username, password) => {
    const res = await api.post('/auth/login', { username, password })
    setUser(res.data)
  }

  return (
    <AuthContext.Provider value={{ user, checkingSession, login, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
