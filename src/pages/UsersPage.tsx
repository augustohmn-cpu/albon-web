import { useMutation } from '@tanstack/react-query'
import { CircleCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { FormField, NativeSelect } from '@/components/FormField'
import { PageHeader } from '@/components/PageHeader'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'
import { ROLE_LABELS, ROLES, type Role } from '@/lib/types'

/** POST /users */
interface CreatedUser {
  id: string
  name: string
  email: string
}

/**
 * Registers people in this atelier. The API only creates users for now: listing, editing and
 * deactivating come with the routes for them.
 */
export function UsersPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<Role>('PRODUCTION')
  const [password, setPassword] = useState('')
  const [created, setCreated] = useState<(CreatedUser & { role: Role })[]>([])

  const save = useMutation({
    mutationFn: () =>
      api<CreatedUser>('/users', {
        method: 'POST',
        body: { name: name.trim(), email: email.trim(), role, password },
      }),
    onSuccess: (user) => {
      setCreated((list) => [{ ...user, role }, ...list])
      toast.success(`${user.name} cadastrado`)
      setName('')
      setEmail('')
      setPassword('')
    },
  })

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate()
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Usuários"
        description="Cadastre quem usa o ALBON neste atelier. Cada pessoa entra com o próprio e-mail e senha."
        backTo="/settings"
        backLabel="Voltar para ajustes"
      />

      <Card className="max-w-xl">
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <FormField id="name" label="Nome">
              <Input
                id="name"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </FormField>
            <FormField id="email" label="E-mail">
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </FormField>
            <FormField id="role" label="Perfil">
              <NativeSelect id="role" value={role} onChange={(e) => setRole(e.target.value as Role)}>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            <FormField id="password" label="Senha" hint="Pelo menos 8 caracteres.">
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </FormField>

            {save.error && (
              <Alert variant="destructive">
                <AlertDescription>{save.error.message}</AlertDescription>
              </Alert>
            )}

            <Button type="submit" size="lg" className="h-10 self-start" disabled={save.isPending}>
              {save.isPending ? 'Salvando…' : 'Cadastrar usuário'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {created.length > 0 && (
        <section aria-labelledby="created-title" className="max-w-xl">
          <h2 id="created-title" className="text-muted-foreground mb-2 text-sm font-medium">
            Cadastrados agora
          </h2>
          <ul className="bg-card divide-y rounded-xl border">
            {created.map((user) => (
              <li key={user.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <CircleCheck className="size-4 shrink-0 text-green-600 dark:text-green-400" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{user.name}</span>
                  <span className="text-muted-foreground block truncate">{user.email}</span>
                </span>
                <span className="text-muted-foreground">{ROLE_LABELS[user.role]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
