import { useState, type FormEvent } from 'react'
import { LogoMark } from '@/components/AppLogo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '@/auth/context'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function LoginPage() {
  const { user, signInWithPassword, tenant: lastTenant } = useAuth()
  const navigate = useNavigate()
  const [tenant, setTenant] = useState(lastTenant ?? '')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to="/" replace />

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await signInWithPassword(tenant.trim().toLowerCase(), email.trim(), password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="bg-background bg-glow flex min-h-svh flex-col items-center justify-center gap-8 p-4">
      <div className="flex flex-col items-center gap-3 text-center">
        <LogoMark className="size-12" />
        <div>
          <div className="text-2xl font-semibold tracking-[0.08em]">ALBON</div>
          <div className="text-muted-foreground text-sm">Controle de produção</div>
        </div>
      </div>
      <Card className="w-full max-w-sm shadow-xl shadow-black/5">
        <CardHeader>
          <CardTitle className="text-lg">Entrar</CardTitle>
          <CardDescription>Use o código do atelier, o e-mail e a senha que você recebeu.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="grid gap-2">
              <Label htmlFor="tenant">Atelier</Label>
              <Input
                id="tenant"
                autoComplete="organization"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="ex.: labella"
                required
                value={tenant}
                onChange={(e) => setTenant(e.target.value)}
                className="h-11"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11"
              />
            </div>
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <Button type="submit" size="lg" className="h-11" disabled={submitting}>
              {submitting ? 'Entrando…' : 'Entrar'}
            </Button>
          </form>
        </CardContent>
      </Card>
      <div className="flex items-center gap-1">
        <ThemeToggle />
      </div>
    </main>
  )
}
