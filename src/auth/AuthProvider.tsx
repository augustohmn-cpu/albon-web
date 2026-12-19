import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, SESSION_EXPIRED_EVENT, tenantSlug, userToken } from '@/lib/api'
import type { TokenResponse, User } from '@/lib/types'
import { AuthContext, type AuthContextValue } from './context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(() => userToken.read() !== null)
  const [tenant, setTenant] = useState(() => tenantSlug.read())

  // On app start: check whether the saved token is still valid
  useEffect(() => {
    if (!userToken.read()) return
    api<User>('/auth/session')
      .then(setUser)
      .catch(() => userToken.write(null))
      .finally(() => setLoading(false))
  }, [])

  const signOut = useCallback(() => {
    userToken.write(null)
    setUser(null)
    queryClient.clear()
  }, [queryClient])

  // The API rejected the token (expired or user deactivated)
  useEffect(() => {
    window.addEventListener(SESSION_EXPIRED_EVENT, signOut)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, signOut)
  }, [signOut])

  const signInWithPassword = useCallback(
    async (slug: string, email: string, password: string) => {
      const previousTenant = tenantSlug.read()
      tenantSlug.write(slug)
      try {
        const { accessToken } = await api<TokenResponse>('/auth/token', {
          method: 'POST',
          body: { email, password },
        })
        queryClient.clear()
        userToken.write(accessToken)
        setUser(await api<User>('/auth/session'))
        setTenant(slug)
      } catch (error) {
        userToken.write(null)
        tenantSlug.write(previousTenant)
        throw error
      }
    },
    [queryClient],
  )

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, tenant, signInWithPassword, signOut }),
    [user, loading, tenant, signInWithPassword, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
