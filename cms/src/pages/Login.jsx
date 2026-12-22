import { useState } from 'react'
import { motion } from 'framer-motion'
import { Lock, User, Loader2, ShieldAlert, Sun, Moon } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import api from '../api/client'
import PasswordInput from '../components/PasswordInput'
import MouseReactiveBackground from '../components/MouseReactiveBackground'

export default function Login() {
  const { login } = useAuth()
  const { isDarkMode, toggleDarkMode } = useTheme()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [forgot, setForgot] = useState(false)
  const [notice, setNotice] = useState('')

  const switchMode = () => {
    setForgot((v) => !v)
    setError('')
    setNotice('')
  }

  const handleForgot = async (e) => {
    e.preventDefault()
    if (!username.trim()) {
      setError('Please enter your username.')
      return
    }
    setError('')
    setNotice('')
    setLoading(true)
    try {
      await api.post('/auth/forgot-password', { username: username.trim() })
      setNotice('If that username exists, a reset link has been sent to the recovery email.')
    } catch (err) {
      setError(err.response?.data?.error ?? 'Could not send the reset email.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!username.trim() || !password) {
      setError('Please enter both username and password.')
      return
    }
    setError('')
    setLoading(true)
    try {
      await login(username.trim(), password)
    } catch {
      setError('Invalid username or password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-white dark:bg-gray-950 text-gray-900 dark:text-white flex items-center justify-center px-4">
      <MouseReactiveBackground isDarkMode={isDarkMode} />

      <button
        type="button"
        onClick={toggleDarkMode}
        className="absolute top-4 right-4 sm:top-6 sm:right-6 z-10 p-2.5 rounded-full backdrop-blur-xl bg-black/5 dark:bg-white/10 border border-black/10 dark:border-white/15 hover:bg-black/10 dark:hover:bg-white/20 transition-colors"
        title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
      </button>

      <motion.form
        onSubmit={forgot ? handleForgot : handleSubmit}
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative w-full max-w-sm sm:max-w-md p-8 sm:p-10 rounded-3xl backdrop-blur-2xl bg-white/70 dark:bg-white/5 border border-black/10 dark:border-white/10 shadow-[0_20px_80px_rgba(0,0,0,0.15)] dark:shadow-[0_20px_80px_rgba(0,0,0,0.45)] space-y-6"
      >
        <div className="text-center space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 bg-clip-text text-transparent">
            {forgot ? 'Forgot password' : 'CMS Login'}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {forgot ? 'We will email you a reset link' : 'Sign in to manage the portfolio'}
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2 text-sm text-red-500 dark:text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
            <ShieldAlert size={16} />
            {error}
          </div>
        )}

        {notice && (
          <p role="status" className="text-sm text-green-600 dark:text-green-400 bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-3">
            {notice}
          </p>
        )}

        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Username</label>
          <div className="relative">
            <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              className="w-full rounded-2xl pl-11 pr-4 py-3.5 bg-gray-100 dark:bg-white/5 border border-gray-300 dark:border-white/15 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
              placeholder="admin"
            />
          </div>
        </div>

        {!forgot && (
          <div className="space-y-2">
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Password</label>
            <div className="relative">
              <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <PasswordInput
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className="w-full rounded-2xl pl-11 py-3.5 bg-gray-100 dark:bg-white/5 border border-gray-300 dark:border-white/15 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                placeholder="••••••••"
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 text-white font-medium shadow-lg hover:shadow-purple-500/30 hover:-translate-y-0.5 transition-all disabled:opacity-60 disabled:cursor-not-allowed disabled:translate-y-0"
        >
          {loading ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              {forgot ? 'Sending...' : 'Signing in...'}
            </>
          ) : forgot ? (
            'Send reset link'
          ) : (
            'Sign In'
          )}
        </button>

        <button
          type="button"
          onClick={switchMode}
          className="block mx-auto text-sm text-purple-600 dark:text-purple-300 hover:underline"
        >
          {forgot ? 'Back to sign in' : 'Forgot password?'}
        </button>
      </motion.form>
    </div>
  )
}
