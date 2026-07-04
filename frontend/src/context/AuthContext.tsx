import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import type { ReactNode } from 'react'
import api from '../services/api'

export interface AuthUser {
  id: string
  name: string
  email: string
  role: 'USER' | 'ADMIN' | 'SUPER_ADMIN'
  photo: string | null
  bio?: string | null
  location?: string | null
  isVerified: boolean
  isProvider: boolean
  providerStatus: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED'
  trustScore?: { score: number; riskLevel: string } | null
}

interface AuthContextValue {
  user: AuthUser | null
  loading: boolean
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  register: (data: { name: string; email: string; password: string; location?: string; registerAsProvider?: boolean }) => Promise<{ success: boolean; error?: string }>
  logout: () => void
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    const res = await api.get<AuthUser>('/api/auth/me')
    if (res.success) {
      setUser(res.data)
    } else {
      api.clearToken()
      setUser(null)
    }
  }, [])

  useEffect(() => {
    const token = localStorage.getItem('hh_token')
    if (token) {
      refreshUser().finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [refreshUser])

  const login = async (email: string, password: string) => {
    const res = await api.post<{ user: AuthUser; token: string }>('/api/auth/login', { email, password })
    if (res.success) {
      api.setToken(res.data.token)
      setUser(res.data.user)
      return { success: true }
    }
    return { success: false, error: (res as any).error || 'Login failed' }
  }

  const register = async (data: { name: string; email: string; password: string; location?: string }) => {
    const res = await api.post<{ user: AuthUser; token: string }>('/api/auth/register', data)
    if (res.success) {
      api.setToken(res.data.token)
      setUser(res.data.user)
      return { success: true }
    }
    return { success: false, error: (res as any).error || 'Registration failed' }
  }

  const logout = () => {
    api.clearToken()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
