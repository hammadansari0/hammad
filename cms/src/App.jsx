import { useState } from 'react'
import { useAuth } from './context/AuthContext'
import ResetPassword from './pages/ResetPassword'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'

function App() {
  const { user, checkingSession, logout } = useAuth()
  const [resetToken, setResetToken] = useState(() => window.location.hash.match(/^#reset=([a-f0-9]+)$/)?.[1] ?? null)

  const finishReset = () => {
    window.history.replaceState(null, '', window.location.pathname)
    setResetToken(null)
    logout()
  }

  if (resetToken) return <ResetPassword token={resetToken} onDone={finishReset} />

  if (checkingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-gray-950">
        <div className="w-12 h-12 rounded-full border-4 border-purple-500/30 border-t-purple-500 animate-spin" />
      </div>
    )
  }

  return user ? <Dashboard /> : <Login />
}

export default App
