import { useState } from 'react'
import { login as apiLogin } from '../api/client'

export function useAuth() {
  const [token, setToken] = useState(() => localStorage.getItem('token'))
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const doLogin = async (username, password) => {
    setLoading(true)
    setError(null)
    try {
      const res = await apiLogin(username, password)
      const t = res.data.access_token
      localStorage.setItem('token', t)
      setToken(t)
      return true
    } catch (err) {
      setError(err.response?.data?.detail || 'Login gagal')
      return false
    } finally {
      setLoading(false)
    }
  }

  const doLogout = () => {
    localStorage.removeItem('token')
    setToken(null)
  }

  return { token, loading, error, doLogin, doLogout }
}
