import { createContext, useContext } from 'react'
import type { User } from '@/lib/types'

export interface AuthContextValue {
  user: User | null
  /** true while the saved token is being checked on app start */
  loading: boolean
  /** Atelier slug of the last login, to prefill the login form. */
  tenant: string | null
  signInWithPassword: (tenant: string, email: string, password: string) => Promise<void>
  signOut: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
